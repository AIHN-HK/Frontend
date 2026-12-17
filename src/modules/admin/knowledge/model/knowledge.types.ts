import { z } from 'zod';

/*
 * Proposed Backend contract. Each route below /api/v1/admin/knowledge is meant to be a
 * pass-through to the same ETL-Service route below /v1, wrapped in the usual
 * { status, data } envelope, ADMIN only:
 *
 *   GET    /stats                          GET    /categories
 *   GET    /documents?status&category&source_type&q&page&size
 *   POST   /documents                      multipart: file, category, title?, tags?, description? → 202
 *   GET    /documents/:id                  PATCH  /documents/:id
 *   DELETE /documents/:id                  → 200 { id } (the ETL answers 204 without a body)
 *   POST   /documents/:id/publish | /unpublish | /reprocess
 *   GET    /documents/:id/chunks?offset&limit
 *   GET    /documents/:id/file             raw file, no envelope
 *   POST   /search                         { query, top_k, category?, status }
 */
export const knowledgeUrl = '/api/v1/admin/knowledge';

export const statusSchema = z.enum(['processing', 'draft', 'published', 'failed']);
export const sourceTypeSchema = z.enum(['pdf', 'docx', 'text', 'audio', 'video', 'faq']);

export const documentSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  description: z.string(),
  source_type: sourceTypeSchema,
  category: z.string(),
  tags: z.array(z.string()),
  status: statusSchema,
  error: z.string().nullable(),
  file: z.object({ name: z.string(), ext: z.string(), size: z.number().nonnegative() }),
  chunks_count: z.number().int().nonnegative(),
  created_at: z.string(),
  updated_at: z.string(),
  processed_at: z.string().nullable(),
});
export const documentPageSchema = z.object({
  items: z.array(documentSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  size: z.number().int().positive(),
});
export const statsSchema = z.object({
  documents: z.number().int().nonnegative(),
  chunks: z.number().int().nonnegative(),
  by_status: z.partialRecord(statusSchema, z.number().int().nonnegative()),
});
export const categoriesSchema = z.array(z.object({ code: z.string(), label: z.string() }));
export const chunksSchema = z.object({
  total: z.number().int().nonnegative(),
  items: z.array(z.object({ chunk_id: z.string(), chunk_index: z.number().int(), content: z.string() })),
});
export const hitsSchema = z.array(
  z.object({
    score: z.number(),
    doc_id: z.string(),
    chunk_id: z.string(),
    chunk_index: z.number().int(),
    title: z.string().nullable(),
    status: statusSchema.nullable(),
    content: z.string(),
  }),
);

export type KnowledgeDocument = z.infer<typeof documentSchema>;
export type DocumentStatus = z.infer<typeof statusSchema>;

export const statusLabels: Record<DocumentStatus, { label: string; tone: 'good' | 'busy' | 'bad' | undefined }> = {
  published: { label: 'Đã đăng', tone: 'good' },
  draft: { label: 'Bản nháp', tone: undefined },
  processing: { label: 'Đang xử lý', tone: 'busy' },
  failed: { label: 'Lỗi', tone: 'bad' },
};
export const sourceTypeLabels: Record<z.infer<typeof sourceTypeSchema>, string> = {
  pdf: 'PDF',
  docx: 'Word',
  text: 'Văn bản',
  audio: 'Ghi âm',
  video: 'Video',
  faq: 'FAQ',
};

export const PAGE_SIZE = 20;
export const MAX_UPLOAD_MB = 200;
export const uploadExtensions = ['.pdf', '.docx', '.txt', '.md', '.mp3', '.wav', '.m4a', '.mp4', '.json'];

/** Returns the reason a file cannot be uploaded, or null when it can. */
export function uploadProblem(file: { name: string; size: number }): string | null {
  const dot = file.name.lastIndexOf('.');
  const extension = dot < 0 ? '' : file.name.slice(dot).toLowerCase();
  if (!uploadExtensions.includes(extension))
    return 'Chưa hỗ trợ loại file này. Chọn PDF, Word, TXT, MD, MP3, WAV, M4A, MP4 hoặc JSON.';
  if (file.size === 0) return 'File này không có nội dung.';
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return `File vượt quá ${MAX_UPLOAD_MB} MB.`;
  return null;
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const [value, unit] = bytes < 1024 * 1024 ? [bytes / 1024, 'KB'] : [bytes / 1024 / 1024, 'MB'];
  return `${value.toLocaleString('vi-VN', { maximumFractionDigits: unit === 'KB' ? 0 : 1 })} ${unit}`;
}

export type DocumentFilters = { status: string; category: string; source_type: string; q: string; page: number };

/** Reads list filters from the address bar, dropping values the API does not know. */
export function readDocumentFilters(params: URLSearchParams): DocumentFilters {
  const page = Number(params.get('page'));
  const status = statusSchema.safeParse(params.get('status'));
  const type = sourceTypeSchema.safeParse(params.get('source_type'));
  return {
    status: status.success ? status.data : '',
    category: (params.get('category') ?? '').slice(0, 50),
    source_type: type.success ? type.data : '',
    q: (params.get('q') ?? '').trim().slice(0, 200),
    page: Number.isSafeInteger(page) && page >= 1 ? page : 1,
  };
}

export function writeDocumentFilters(filters: DocumentFilters) {
  const params = new URLSearchParams();
  for (const key of ['status', 'category', 'source_type', 'q'] as const) if (filters[key]) params.set(key, filters[key]);
  if (filters.page > 1) params.set('page', String(filters.page));
  return params;
}
