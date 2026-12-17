import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router';
import type { z } from 'zod';
import { paths } from '@/routes/paths';
import { ApiError } from '@/shared/api/api-error';
import { Button } from '@/shared/ui/Button';
import { AdminHeading } from '../../components/AdminHeading';
import { useCategories, useKnowledgeCommands } from '../api/knowledge.api';
import { DocumentStatusChip } from '../components/DocumentStatusChip';
import type { hitsSchema } from '../model/knowledge.types';

const TOP_K = 5;

export function KnowledgeSearchPage() {
  const categories = useCategories();
  const commands = useKnowledgeCommands();
  const [result, setResult] = useState<{ query: string; hits: z.infer<typeof hitsSchema> } | null>(null);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (commands.busy) return;
    const form = new FormData(event.currentTarget);
    const query = String(form.get('query') ?? '').trim();
    const category = String(form.get('category') ?? '');
    if (!query) {
      setError('Nhập câu hỏi cần thử.');
      return;
    }
    setError('');
    setResult(null);
    try {
      const hits = await commands.search({
        query,
        top_k: TOP_K,
        ...(category ? { category } : {}),
        status: form.get('drafts') ? null : 'published',
      });
      setResult({ query, hits });
    } catch (cause) {
      setError(
        cause instanceof ApiError && cause.status === 404
          ? 'Backend chưa mở phần tra cứu kho tri thức.'
          : cause instanceof ApiError && (cause.status ?? 0) >= 500
            ? 'Chưa tra cứu được. Dịch vụ AI có thể đang tắt hoặc hết hạn mức.'
            : cause instanceof ApiError
              ? cause.message
              : 'Chưa tra cứu được. Hãy thử lại.',
      );
    }
  }

  return (
    <div className="adm-page">
      <AdminHeading
        title="Thử tra cứu"
        description="Gõ câu hỏi như học sinh sẽ hỏi để xem AIHN tìm được đoạn nào trong kho."
      />
      <form className="adm-card" onSubmit={(event) => void submit(event)}>
        <label>
          Câu hỏi của học sinh
          <textarea name="query" maxLength={2000} placeholder="Ví dụ: Em thích sáng tạo nội dung thì hợp nghề gì?" />
        </label>
        <div className="adm-filters">
          <label>
            Nhóm tài liệu
            <select name="category" defaultValue="">
              <option value="">Tất cả nhóm</option>
              {categories.items.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="adm-check">
            <input type="checkbox" name="drafts" />
            Tìm cả tài liệu chưa đăng
          </label>
        </div>
        {error && (
          <p className="adm-alert" role="alert">
            {error}
          </p>
        )}
        <div>
          <Button type="submit" disabled={commands.busy}>
            {commands.busy ? 'Đang tra cứu…' : 'Tra cứu'}
          </Button>
        </div>
      </form>
      {result && (
        <section className="adm-card" aria-live="polite">
          <h2>{result.hits.length ? `${result.hits.length} đoạn gần nhất` : 'Không tìm thấy đoạn nào'}</h2>
          <p>Câu hỏi: {result.query}</p>
          <ol className="adm-rows">
            {result.hits.map((hit) => (
              <li key={hit.chunk_id} className="adm-form">
                <div className="adm-row">
                  <div>
                    <Link className="adm-link" to={paths.adminDocument(hit.doc_id)}>
                      {hit.title ?? 'Tài liệu không tên'}
                    </Link>
                    <span className="adm-note">
                      Đoạn {hit.chunk_index + 1} · Độ khớp {hit.score.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  {hit.status && hit.status !== 'published' && <DocumentStatusChip status={hit.status} />}
                </div>
                <p>{hit.content}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
