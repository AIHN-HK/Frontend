import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { useHttpClient } from '@/shared/api/api-context';
import { ApiError } from '@/shared/api/api-error';
import { useSession } from '@/shared/session/session';
import { useAdminQuery } from '../../api/admin.api';
import { useAdminCommand } from '../../api/useAdminCommand';
import {
  categoriesSchema,
  chunksSchema,
  documentPageSchema,
  documentSchema,
  hitsSchema,
  knowledgeUrl,
  PAGE_SIZE,
  statsSchema,
  writeDocumentFilters,
} from '../model/knowledge.types';
import type { DocumentFilters, KnowledgeDocument } from '../model/knowledge.types';

const UPLOAD_TIMEOUT = 5 * 60_000;
// The embedding call behind a search is slower than a database read.
const SEARCH_TIMEOUT = 30_000;

const processing = (doc: KnowledgeDocument) => doc.status === 'processing';
const documentUrl = (id: string) => `${knowledgeUrl}/documents/${encodeURIComponent(id)}`;

export function useKnowledgeStats() {
  return useAdminQuery(['knowledge', 'stats'], `${knowledgeUrl}/stats`, statsSchema, {
    pollWhile: (stats) => (stats.by_status.processing ?? 0) > 0,
  });
}

export function useCategories() {
  const query = useAdminQuery(['knowledge', 'categories'], `${knowledgeUrl}/categories`, categoriesSchema);
  const label = (code: string) => query.data?.find((item) => item.code === code)?.label ?? code;
  return { items: query.data ?? [], label };
}

export function useDocuments(filters: DocumentFilters, size = PAGE_SIZE) {
  const params = writeDocumentFilters(filters);
  params.set('page', String(filters.page));
  params.set('size', String(size));
  return useAdminQuery(
    ['knowledge', 'documents', filters, size],
    `${knowledgeUrl}/documents?${params}`,
    documentPageSchema,
    { retainPreviousData: true, pollWhile: (page) => page.items.some(processing) },
  );
}

export function useDocument(id: string) {
  return useAdminQuery(
    ['knowledge', 'document', id],
    documentUrl(id),
    documentSchema.refine((doc) => doc.id === id, 'Unexpected document ID'),
    { pollWhile: processing },
  );
}

export function useChunks(doc: KnowledgeDocument, limit: number) {
  return useAdminQuery(
    // processed_at changes when the document is processed again, so old chunks are never shown.
    ['knowledge', 'chunks', doc.id, doc.processed_at, limit],
    `${documentUrl(doc.id)}/chunks?offset=0&limit=${limit}`,
    chunksSchema,
    { enabled: !processing(doc) && doc.chunks_count > 0, retainPreviousData: true },
  );
}

export function useKnowledgeCommands() {
  const command = useAdminCommand();
  const http = useHttpClient();
  const client = useQueryClient();
  const current = useSession();
  // `gone` is a document that was just deleted: reading it again would only answer 404.
  const refresh = (gone?: string) =>
    client.invalidateQueries({
      queryKey: ['admin', current.user?.id ?? 0, current.revision, 'knowledge'],
      predicate: (query) => gone === undefined || !query.queryKey.includes(gone),
    });

  async function change<T>(request: () => Promise<T>) {
    try {
      return await request();
    } finally {
      // Also after a failure: the document may have moved on, or the write may have landed.
      void refresh();
    }
  }
  const same = (id: string) => documentSchema.refine((doc) => doc.id === id, 'Unexpected document ID');

  return {
    busy: command.busy,
    upload: (form: FormData) =>
      change(() => command.send('POST', `${knowledgeUrl}/documents`, form, documentSchema, { timeout: UPLOAD_TIMEOUT })),
    update: (id: string, input: { title: string; description: string; category: string; tags: string[] }) =>
      change(() => command.send('PATCH', documentUrl(id), input, same(id))),
    act: (id: string, action: 'publish' | 'unpublish' | 'reprocess') =>
      change(() => command.send('POST', `${documentUrl(id)}/${action}`, undefined, same(id))),
    async remove(id: string) {
      try {
        await command.send('DELETE', documentUrl(id), undefined, z.object({ id: z.literal(id) }));
      } catch (error) {
        void refresh();
        throw error;
      }
      void refresh(id);
    },
    search: (input: { query: string; top_k: number; category?: string; status: 'published' | null }) =>
      command.send('POST', `${knowledgeUrl}/search`, input, hitsSchema, { timeout: SEARCH_TIMEOUT }),
    async download(doc: KnowledgeDocument) {
      const { data } = await http.get<unknown>(`${documentUrl(doc.id)}/file`, {
        responseType: 'blob',
        timeout: UPLOAD_TIMEOUT,
      });
      if (!(data instanceof Blob)) throw new ApiError('configuration', 'Chưa tải được file gốc.');
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = doc.file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    },
  };
}

/** Plain wording for a failed knowledge write. The status codes are the ETL-Service's own. */
export function knowledgeErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Chưa thực hiện được. Hãy thử lại.';
  if (error.status === 404) return 'Không tìm thấy tài liệu này, hoặc Backend chưa mở phần kho tri thức.';
  if (error.status === 409) return 'Tài liệu vừa thay đổi. Xem lại trạng thái mới rồi thử lại.';
  if (error.status === 413) return 'File vượt quá dung lượng cho phép.';
  if (error.status === 415) return 'Chưa hỗ trợ loại file này.';
  if (error.status === 422) return 'Thông tin chưa hợp lệ. Kiểm tra tên, nhóm và từ khóa.';
  if (error.outcomeUnknown) return 'Chưa rõ thao tác đã xong chưa. Xem lại trạng thái tài liệu trước khi thử lại.';
  return error.message;
}
