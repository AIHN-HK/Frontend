/*
 * Development only: answers the knowledge and services endpoints in memory while the Backend
 * does not have them yet. Everything else still goes to the real Backend.
 * Remove this folder, AdminApiBoundary and VITE_KNOWLEDGE_MOCK once the Backend serves them.
 */
import type { AxiosInstance, AxiosRequestConfig } from 'axios';
import { ApiError } from '@/shared/api/api-error';
import { knowledgeUrl } from '../knowledge/model/knowledge.types';
import type { DocumentStatus, KnowledgeDocument } from '../knowledge/model/knowledge.types';

const servicesUrl = '/api/v1/admin/services';
const PROCESSING_TIME = 6_000;

const categories = [
  { code: 'nghe', label: 'Nghề' },
  { code: 'nganh_truong', label: 'Ngành và trường' },
  { code: 'ky_nang', label: 'Kỹ năng' },
  { code: 'faq', label: 'Câu hỏi thường gặp' },
  { code: 'tu_van_mau', label: 'Tư vấn mẫu' },
  { code: 'khac', label: 'Khác' },
];

type Stored = { doc: KnowledgeDocument; chunks: string[]; readyAt: number };

function seed(): Stored[] {
  const rows: [string, string, KnowledgeDocument['source_type'], string, DocumentStatus, number][] = [
    ['Sổ tay nghề mẫu', 'nghe', 'pdf', 'so-tay-nghe.pdf', 'published', 24],
    ['Giới thiệu ngành Công nghệ thông tin', 'nganh_truong', 'docx', 'nganh-cntt.docx', 'published', 12],
    ['Giới thiệu ngành Marketing', 'nganh_truong', 'docx', 'nganh-marketing.docx', 'published', 9],
    ['Câu hỏi thường gặp về chọn ngành', 'faq', 'faq', 'hoi-dap-chon-nganh.json', 'published', 30],
    ['Kỹ năng giao tiếp cho học sinh', 'ky_nang', 'text', 'ky-nang-giao-tiep.md', 'published', 7],
    ['Buổi tư vấn mẫu: em chưa biết mình thích gì', 'tu_van_mau', 'audio', 'tu-van-mau-01.m4a', 'draft', 15],
    ['Buổi tư vấn mẫu: em và bố mẹ khác ý nhau', 'tu_van_mau', 'audio', 'tu-van-mau-02.m4a', 'draft', 11],
    ['Bản quét bị mờ', 'khac', 'pdf', 'ban-quet.pdf', 'failed', 0],
  ];
  return rows.map(([title, category, source_type, name, status, count], index) => {
    const at = new Date(Date.UTC(2026, 11, 10 - index, 3)).toISOString();
    return {
      readyAt: 0,
      chunks: Array.from({ length: count }, (_, i) => `Nội dung giả, đoạn ${i + 1} của "${title}".`),
      doc: {
        id: `mock-${index + 1}`,
        title,
        description: '',
        source_type,
        category,
        tags: [],
        status,
        error: status === 'failed' ? 'File không có lớp chữ để đọc.' : null,
        file: { name, ext: name.slice(name.lastIndexOf('.')), size: 180_000 * (index + 1) },
        chunks_count: count,
        created_at: at,
        updated_at: at,
        processed_at: status === 'failed' ? null : at,
      },
    };
  });
}

const sourceTypes: Record<string, KnowledgeDocument['source_type']> = {
  '.pdf': 'pdf',
  '.docx': 'docx',
  '.txt': 'text',
  '.md': 'text',
  '.mp3': 'audio',
  '.wav': 'audio',
  '.m4a': 'audio',
  '.mp4': 'video',
  '.json': 'faq',
};

export function createMockClient(real: AxiosInstance): AxiosInstance {
  let stored = seed();
  const fail = (status: number) => new ApiError('http', 'Chưa hoàn tất được yêu cầu.', status);
  const find = (id: string) => {
    const item = stored.find((row) => row.doc.id === id);
    if (!item) throw fail(404);
    return item;
  };
  const change = (item: Stored, values: Partial<KnowledgeDocument>) => {
    item.doc = { ...item.doc, ...values, updated_at: new Date().toISOString() };
    return item.doc;
  };
  const process = (item: Stored) => {
    item.readyAt = Date.now() + PROCESSING_TIME;
    return change(item, { status: 'processing', error: null, chunks_count: 0 });
  };
  const settle = () => {
    for (const item of stored)
      if (item.doc.status === 'processing' && Date.now() >= item.readyAt) {
        if (!item.chunks.length) item.chunks = ['Nội dung giả, đoạn 1.', 'Nội dung giả, đoạn 2.'];
        change(item, { status: 'draft', chunks_count: item.chunks.length, processed_at: new Date().toISOString() });
      }
  };

  function answer(config: AxiosRequestConfig): { status: number; data: unknown } {
    settle();
    const url = new URL(config.url ?? '', 'http://mock');
    const method = (config.method ?? 'GET').toUpperCase();
    if (url.pathname === servicesUrl)
      return {
        status: 200,
        data: [
          { key: 'backend', label: 'Backend', status: 'up' },
          { key: 'chatbot', label: 'Trợ lý AIHN', status: 'up' },
          { key: 'knowledge', label: 'Kho tri thức', status: 'up' },
          { key: 'openai', label: 'OpenAI', status: 'down', detail: 'Tình huống giả: tài khoản hết hạn mức.' },
        ],
      };
    const [resource, id = '', action] = url.pathname
      .slice(knowledgeUrl.length + 1)
      .split('/')
      .map(decodeURIComponent);
    const query = url.searchParams;

    if (resource === 'categories') return { status: 200, data: categories };
    if (resource === 'stats') {
      const by_status: Partial<Record<DocumentStatus, number>> = {};
      for (const { doc } of stored) by_status[doc.status] = (by_status[doc.status] ?? 0) + 1;
      return {
        status: 200,
        data: { documents: stored.length, chunks: stored.reduce((sum, row) => sum + row.doc.chunks_count, 0), by_status },
      };
    }
    if (resource === 'search') {
      const input = config.data as { top_k: number; category?: string; status: string | null };
      return {
        status: 200,
        data: stored
          .filter(
            ({ doc }) =>
              doc.chunks_count > 0 &&
              (!input.category || doc.category === input.category) &&
              (!input.status || doc.status === input.status),
          )
          .slice(0, input.top_k)
          .map(({ doc, chunks }, index) => ({
            score: 0.82 - index * 0.06,
            doc_id: doc.id,
            chunk_id: `${doc.id}-0`,
            chunk_index: 0,
            title: doc.title,
            status: doc.status,
            content: chunks[0] ?? '',
          })),
      };
    }
    if (resource !== 'documents') throw fail(404);
    if (!id && method === 'POST') {
      const form = config.data as FormData;
      const file = form.get('file');
      if (!(file instanceof File)) throw fail(422);
      if (stored.some(({ doc }) => doc.file.name === file.name && doc.file.size === file.size)) throw fail(409);
      const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
      const source_type = sourceTypes[ext];
      if (!source_type) throw fail(415);
      const now = new Date().toISOString();
      const item: Stored = {
        readyAt: 0,
        chunks: [],
        doc: {
          id: crypto.randomUUID(),
          title: String(form.get('title') ?? '') || file.name.slice(0, file.name.lastIndexOf('.')),
          description: '',
          source_type,
          category: String(form.get('category')),
          tags: String(form.get('tags') ?? '').split(',').map((tag) => tag.trim()).filter(Boolean),
          status: 'processing',
          error: null,
          file: { name: file.name, ext, size: file.size },
          chunks_count: 0,
          created_at: now,
          updated_at: now,
          processed_at: null,
        },
      };
      stored = [item, ...stored];
      return { status: 202, data: process(item) };
    }
    if (!id) {
      const page = Number(query.get('page') ?? 1);
      const size = Number(query.get('size') ?? 20);
      const needle = (query.get('q') ?? '').toLocaleLowerCase('vi');
      const matches = stored.filter(
        ({ doc }) =>
          (['status', 'category', 'source_type'] as const).every((key) => !query.get(key) || doc[key] === query.get(key)) &&
          doc.title.toLocaleLowerCase('vi').includes(needle),
      );
      return {
        status: 200,
        data: {
          items: matches.slice((page - 1) * size, page * size).map(({ doc }) => doc),
          total: matches.length,
          page,
          size,
        },
      };
    }
    const item = find(id);
    const status = item.doc.status;
    if (action === 'chunks') {
      const offset = Number(query.get('offset') ?? 0);
      const items = item.chunks
        .map((content, chunk_index) => ({ chunk_id: `${id}-${chunk_index}`, chunk_index, content }))
        .slice(offset, offset + Number(query.get('limit') ?? 20));
      return { status: 200, data: { total: item.chunks.length, items } };
    }
    if (action === 'publish' || action === 'unpublish') {
      if (status !== (action === 'publish' ? 'draft' : 'published')) throw fail(409);
      return { status: 200, data: change(item, { status: action === 'publish' ? 'published' : 'draft' }) };
    }
    if (action === 'reprocess') {
      if (status === 'processing') throw fail(409);
      return { status: 202, data: process(item) };
    }
    if (action) throw fail(404);
    if (method === 'PATCH') return { status: 200, data: change(item, config.data as Partial<KnowledgeDocument>) };
    if (method === 'DELETE') {
      if (status === 'processing') throw fail(409);
      stored = stored.filter((row) => row !== item);
      return { status: 200, data: { id } };
    }
    return { status: 200, data: item.doc };
  }

  const mocked = (url?: string) => url !== undefined && (url.startsWith(`${knowledgeUrl}/`) || url === servicesUrl);
  async function respond(config: AxiosRequestConfig) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    if (config.signal?.aborted) throw new ApiError('cancelled', 'Yêu cầu đã dừng.');
    if (config.responseType === 'blob') return { status: 200, data: new Blob(['Nội dung giả']) };
    const { status, data } = answer(config);
    return { status, data: { status, data } };
  }
  return new Proxy(real, {
    get(target, key) {
      if (key === 'get')
        return (url: string, config?: AxiosRequestConfig) =>
          mocked(url) ? respond({ ...config, url, method: 'GET' }) : target.get(url, config);
      if (key === 'request')
        return (config: AxiosRequestConfig) => (mocked(config.url) ? respond(config) : target.request(config));
      return Reflect.get(target, key) as unknown;
    },
  });
}
