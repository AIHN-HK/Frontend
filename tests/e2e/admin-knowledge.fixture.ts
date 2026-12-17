import type { Page } from '@playwright/test';
import { adminFixture } from './admin.fixture';

type Status = 'processing' | 'draft' | 'published' | 'failed';
export type KnowledgeOptions = {
  /** Answer every knowledge request with this status instead. */
  status?: number;
  /** Answer only writes with this status. */
  writeStatus?: number;
  /** Adds a document that stays "processing" until the test sets this to false. */
  processing?: boolean;
};

const document = (id: string, title: string, status: Status) => ({
  id,
  title,
  description: '',
  source_type: 'pdf',
  category: 'nghe',
  tags: ['nghề'],
  status,
  error: status === 'failed' ? 'File không có lớp chữ để đọc.' : null,
  file: { name: `${id}.pdf`, ext: '.pdf', size: 2048 },
  chunks_count: status === 'failed' || status === 'processing' ? 0 : 7,
  created_at: '2026-12-01T03:00:00Z',
  updated_at: '2026-12-01T03:00:00Z',
  processed_at: status === 'processing' ? null : '2026-12-01T03:01:00Z',
});

export async function knowledgeFixture(page: Page, options: KnowledgeOptions = {}) {
  await adminFixture(page);
  const requests: { method: string; path: string; search: string; body: string }[] = [];
  let documents = [
    document('doc-live', 'Sổ tay nghề', 'published'),
    document('doc-draft', 'Giới thiệu ngành Marketing', 'draft'),
    document('doc-failed', 'Bản quét bị mờ', 'failed'),
  ];
  if (options.processing) documents.push(document('doc-busy', 'File vừa tải', 'processing'));
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': '*',
  };
  await page.route('http://localhost:3000/api/v1/admin/knowledge/**', async (route) => {
    const request = route.request();
    const method = request.method();
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const url = new URL(request.url());
    const path = url.pathname.replace('/api/v1/admin/knowledge', '');
    requests.push({ method, path, search: url.search, body: request.postDataBuffer()?.toString('utf8') ?? '' });
    const reply = (data: unknown, status = 200) => route.fulfill({ status, headers, json: { status, data } });
    const failed = options.status ?? (method === 'GET' ? undefined : options.writeStatus);
    if (failed) return reply(null, failed);

    const [, resource, id, action] = path.split('/');
    if (resource === 'categories')
      return reply([
        { code: 'nghe', label: 'Nghề' },
        { code: 'ky_nang', label: 'Kỹ năng' },
      ]);
    if (resource === 'stats') {
      const by_status: Record<string, number> = {};
      for (const item of documents) by_status[item.status] = (by_status[item.status] ?? 0) + 1;
      return reply({ documents: documents.length, chunks: 14, by_status });
    }
    if (resource === 'search')
      return reply([
        { score: 0.83, doc_id: 'doc-live', chunk_id: 'c-1', chunk_index: 2, title: 'Sổ tay nghề', status: 'published', content: 'Đoạn tìm được.' },
      ]);
    if (!id && method === 'POST') {
      const created = document('doc-new', 'Tài liệu mới', 'processing');
      documents = [created, ...documents];
      return reply(created, 202);
    }
    if (!id) {
      const status = url.searchParams.get('status');
      const q = (url.searchParams.get('q') ?? '').toLowerCase();
      const items = documents.filter((item) => (!status || item.status === status) && item.title.toLowerCase().includes(q));
      return reply({ items, total: items.length, page: 1, size: Number(url.searchParams.get('size')) });
    }
    const item = documents.find((row) => row.id === id);
    if (!item) return reply(null, 404);
    if (action === 'chunks') {
      const limit = Number(url.searchParams.get('limit'));
      const items = Array.from({ length: 7 }, (_, index) => ({ chunk_id: `c-${index}`, chunk_index: index, content: `Đoạn số ${index + 1}` }));
      return reply({ total: 7, items: items.slice(0, limit) });
    }
    if (method === 'DELETE') {
      documents = documents.filter((row) => row !== item);
      return reply({ id });
    }
    if (method === 'PATCH') Object.assign(item, request.postDataJSON());
    if (action === 'publish') item.status = 'published';
    if (action === 'unpublish') item.status = 'draft';
    if (action === 'reprocess') Object.assign(item, { status: 'processing', chunks_count: 0 });
    if (method === 'GET' && item.status === 'processing' && options.processing === false)
      Object.assign(item, document(item.id, item.title, 'draft'));
    return reply(item, action === 'reprocess' ? 202 : 200);
  });
  return requests;
}
