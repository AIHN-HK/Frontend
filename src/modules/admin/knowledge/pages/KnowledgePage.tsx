import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { paths } from '@/routes/paths';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { AdminDataState } from '../../components/AdminDataState';
import { AdminHeading } from '../../components/AdminHeading';
import { Pagination } from '../../components/Pagination';
import { knowledgeErrorMessage, useCategories, useDocuments, useKnowledgeCommands, useKnowledgeStats } from '../api/knowledge.api';
import { DocumentStatusChip } from '../components/DocumentStatusChip';
import { readDocumentFilters, sourceTypeLabels, statusLabels, writeDocumentFilters } from '../model/knowledge.types';
import type { DocumentFilters, DocumentStatus, KnowledgeDocument } from '../model/knowledge.types';

const statusOrder: DocumentStatus[] = ['published', 'draft', 'processing', 'failed'];
const rowActions = {
  published: { action: 'unpublish', label: 'Gỡ', done: 'Đã gỡ về bản nháp' },
  draft: { action: 'publish', label: 'Đăng', done: 'Đã đăng' },
  failed: { action: 'reprocess', label: 'Thử lại', done: 'Đang xử lý lại' },
} as const;

export function KnowledgePage() {
  const [params, setParams] = useSearchParams();
  const filters = readDocumentFilters(params);
  const query = useDocuments(filters);
  const stats = useKnowledgeStats();
  const categories = useCategories();
  const commands = useKnowledgeCommands();
  const [message, setMessage] = useState<{ text: string; failed: boolean } | null>(null);

  const show = (change: Partial<DocumentFilters>) => setParams(writeDocumentFilters({ ...filters, page: 1, ...change }));

  async function run(doc: KnowledgeDocument, status: keyof typeof rowActions) {
    const { action, done } = rowActions[status];
    setMessage(null);
    try {
      await commands.act(doc.id, action);
      setMessage({ text: `${done}: ${doc.title}.`, failed: false });
    } catch (error) {
      setMessage({ text: `${doc.title}: ${knowledgeErrorMessage(error)}`, failed: true });
    }
  }

  return (
    <div className="adm-page">
      <AdminHeading
        title="Kho tài liệu"
        description="Đây là những gì AIHN đọc khi trả lời học sinh. Chỉ tài liệu đã đăng mới được dùng."
        actions={
          <Link className="btn btn-primary" to={paths.adminKnowledgeNew}>
            <Icon name="plus" />
            Thêm tài liệu
          </Link>
        }
      />
      <div className="adm-pills" role="group" aria-label="Lọc theo trạng thái">
        <button type="button" className="adm-pill" aria-pressed={!filters.status} onClick={() => show({ status: '' })}>
          Tất cả {stats.data && <span>{stats.data.documents}</span>}
        </button>
        {statusOrder.map((status) => (
          <button
            type="button"
            className="adm-pill"
            key={status}
            aria-pressed={filters.status === status}
            onClick={() => show({ status })}
          >
            {statusLabels[status].label} {stats.data && <span>{stats.data.by_status[status] ?? 0}</span>}
          </button>
        ))}
      </div>
      <form
        className="adm-filters"
        key={filters.q}
        onSubmit={(event) => {
          event.preventDefault();
          show({ q: String(new FormData(event.currentTarget).get('q') ?? '').trim() });
        }}
      >
        <label>
          Tìm theo tên
          <input name="q" maxLength={200} defaultValue={filters.q} placeholder="Ví dụ: sổ tay nghề" />
        </label>
        <label>
          Nhóm
          <select value={filters.category} onChange={(event) => show({ category: event.target.value })}>
            <option value="">Tất cả nhóm</option>
            {categories.items.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Loại file
          <select value={filters.source_type} onChange={(event) => show({ source_type: event.target.value })}>
            <option value="">Tất cả loại</option>
            {Object.entries(sourceTypeLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="secondary">
          Tìm kiếm
        </Button>
      </form>
      {message && (
        <p className={message.failed ? 'adm-alert' : 'adm-success'} role={message.failed ? 'alert' : 'status'}>
          {message.text}
        </p>
      )}
      <AdminDataState
        query={query}
        errorTitle="Chưa tải được kho tài liệu"
        errorHint="Kho tri thức có thể đang tắt, hoặc Backend chưa mở phần này."
      >
        {(data) =>
          data.items.length ? (
            <>
              <div
                className="adm-table"
                role="region"
                aria-label="Tài liệu"
                aria-busy={query.isPlaceholderData}
                tabIndex={0}
              >
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Tài liệu</th>
                      <th scope="col">Nhóm</th>
                      <th scope="col">Loại</th>
                      <th scope="col" className="adm-num">
                        Số đoạn
                      </th>
                      <th scope="col">Trạng thái</th>
                      <th scope="col">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((doc) => {
                      const status = doc.status;
                      return (
                        <tr key={doc.id}>
                          <th scope="row">
                            <Link to={paths.adminDocument(doc.id)}>{doc.title}</Link>
                            <small>{doc.file.name}</small>
                          </th>
                          <td>{categories.label(doc.category)}</td>
                          <td>{sourceTypeLabels[doc.source_type]}</td>
                          <td className="adm-num">{doc.chunks_count}</td>
                          <td>
                            <DocumentStatusChip status={status} />
                          </td>
                          <td>
                            {status !== 'processing' && (
                              <Button
                                variant="secondary"
                                className="adm-btn-small"
                                aria-label={`${rowActions[status].label} ${doc.title}`}
                                disabled={commands.busy || query.isPlaceholderData}
                                onClick={() => void run(doc, status)}
                              >
                                {rowActions[status].label}
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <footer className="adm-pager">
                <span>
                  Đang xem {data.items.length} trong {data.total} tài liệu
                  {stats.data && `, cả kho có ${stats.data.chunks} đoạn`}
                </span>
                <Pagination
                  page={data.page}
                  limit={data.size}
                  total={data.total}
                  busy={query.isFetching}
                  onPage={(page) => show({ page })}
                />
              </footer>
            </>
          ) : (
            <section className="async-state">
              <h2>{params.size ? 'Không có tài liệu nào khớp bộ lọc' : 'Kho chưa có tài liệu'}</h2>
              <div className="state-actions">
                {params.size ? (
                  <Button variant="secondary" onClick={() => setParams({})}>
                    Xóa bộ lọc
                  </Button>
                ) : (
                  <Link className="btn btn-secondary" to={paths.adminKnowledgeNew}>
                    Thêm tài liệu đầu tiên
                  </Link>
                )}
              </div>
            </section>
          )
        }
      </AdminDataState>
    </div>
  );
}
