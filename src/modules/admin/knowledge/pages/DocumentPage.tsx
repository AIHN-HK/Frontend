import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { paths } from '@/routes/paths';
import { ApiError } from '@/shared/api/api-error';
import { formatVietnamDateTime } from '@/shared/format/vietnam-time';
import { Button } from '@/shared/ui/Button';
import { Dialog } from '@/shared/ui/Dialog';
import { AdminDataState } from '../../components/AdminDataState';
import { AdminHeading, BackLink } from '../../components/AdminHeading';
import { knowledgeErrorMessage, useCategories, useChunks, useDocument, useKnowledgeCommands } from '../api/knowledge.api';
import { DocumentStatusChip } from '../components/DocumentStatusChip';
import { formatFileSize, sourceTypeLabels } from '../model/knowledge.types';
import type { KnowledgeDocument } from '../model/knowledge.types';

const FIRST_CHUNKS = 5;
const ALL_CHUNKS = 200;
const back = { to: paths.adminKnowledge, label: 'Kho tài liệu' };

export function DocumentPage() {
  const { documentId = '' } = useParams();
  const query = useDocument(documentId);
  if (query.error instanceof ApiError && query.error.status === 404)
    return (
      <div className="adm-page">
        <BackLink {...back} />
        <section className="async-state">
          <h1>Không tìm thấy tài liệu</h1>
          <p>Tài liệu có thể đã bị xóa.</p>
        </section>
      </div>
    );
  return (
    <div className="adm-page">
      {!query.data && <BackLink {...back} />}
      <AdminDataState query={query} errorTitle="Chưa tải được tài liệu">
        {(doc) => <DocumentView key={doc.id} doc={doc} />}
      </AdminDataState>
    </div>
  );
}

function DocumentView({ doc }: { doc: KnowledgeDocument }) {
  const commands = useKnowledgeCommands();
  const navigate = useNavigate();
  const [message, setMessage] = useState<{ text: string; failed: boolean } | null>(null);
  const [confirming, setConfirming] = useState(false);

  async function run(request: () => Promise<unknown>, done?: string) {
    setMessage(null);
    try {
      await request();
      if (done) setMessage({ text: done, failed: false });
      return true;
    } catch (error) {
      setMessage({ text: knowledgeErrorMessage(error), failed: true });
      return false;
    }
  }

  return (
    <>
      <AdminHeading
        back={back}
        title={doc.title}
        description={<DocumentStatusChip status={doc.status} />}
        actions={
          <>
            {doc.status === 'draft' && (
              <Button
                disabled={commands.busy}
                onClick={() => void run(() => commands.act(doc.id, 'publish'), 'Đã đăng. AIHN bắt đầu dùng tài liệu này.')}
              >
                Đăng
              </Button>
            )}
            {doc.status === 'published' && (
              <Button
                variant="secondary"
                disabled={commands.busy}
                onClick={() => void run(() => commands.act(doc.id, 'unpublish'), 'Đã gỡ. AIHN không dùng tài liệu này nữa.')}
              >
                Gỡ về bản nháp
              </Button>
            )}
          </>
        }
      />
      {message && (
        <p className={message.failed ? 'adm-alert' : 'adm-success'} role={message.failed ? 'alert' : 'status'}>
          {message.text}
        </p>
      )}
      {doc.status === 'failed' && (
        <p className="adm-alert" role="alert">
          Chưa xử lý được tài liệu. {doc.error ?? 'Hãy thử xử lý lại.'}
        </p>
      )}
      <div className="adm-columns">
        <ChunkList doc={doc} />
        <div className="adm-stack">
          <DetailsForm
            doc={doc}
            busy={commands.busy}
            save={(input) => run(() => commands.update(doc.id, input), 'Đã lưu thông tin tài liệu.')}
          />
          <section className="adm-card">
            <h2>File gốc</h2>
            <dl className="adm-facts">
              {[
                ['Tên file', doc.file.name],
                ['Loại', sourceTypeLabels[doc.source_type]],
                ['Dung lượng', formatFileSize(doc.file.size)],
                ['Xử lý xong', doc.processed_at ? formatVietnamDateTime(doc.processed_at) : 'Chưa xong'],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <div className="adm-actions">
              <Button variant="secondary" onClick={() => void run(() => commands.download(doc))}>
                Tải file gốc
              </Button>
              <Button
                variant="secondary"
                disabled={commands.busy || doc.status === 'processing'}
                onClick={() => void run(() => commands.act(doc.id, 'reprocess'), 'Đang xử lý lại.')}
              >
                Xử lý lại
              </Button>
            </div>
            <p className="adm-note">Xử lý lại xong, tài liệu về bản nháp và cần đăng lại.</p>
          </section>
          <section className="adm-card">
            <h2>Xóa tài liệu</h2>
            <p>Xóa cả các đoạn và file gốc trong kho. Không khôi phục được.</p>
            <div>
              <Button
                variant="secondary"
                className="btn-danger"
                disabled={commands.busy || doc.status === 'processing'}
                onClick={() => setConfirming(true)}
              >
                Xóa tài liệu
              </Button>
            </div>
          </section>
        </div>
      </div>
      <Dialog open={confirming} onOpenChange={setConfirming} title="Xóa tài liệu này?" className="admin-theme">
        <p>"{doc.title}" và file gốc sẽ bị xóa khỏi kho. Không khôi phục được.</p>
        <div className="adm-actions">
          <Button
            variant="secondary"
            className="btn-danger"
            disabled={commands.busy}
            onClick={async () => {
              const removed = await run(() => commands.remove(doc.id));
              if (removed) await navigate(paths.adminKnowledge);
              else setConfirming(false);
            }}
          >
            Xóa hẳn
          </Button>
          <Button variant="secondary" disabled={commands.busy} onClick={() => setConfirming(false)}>
            Giữ lại
          </Button>
        </div>
      </Dialog>
    </>
  );
}

function ChunkList({ doc }: { doc: KnowledgeDocument }) {
  const [limit, setLimit] = useState(FIRST_CHUNKS);
  const query = useChunks(doc, limit);
  const heading = <h2>Nội dung AIHN đọc được</h2>;
  if (doc.status === 'processing')
    return (
      <section className="adm-card" aria-busy="true">
        {heading}
        <p role="status">Đang đọc và chia đoạn. Trang tự cập nhật khi xong.</p>
      </section>
    );
  if (!doc.chunks_count)
    return (
      <section className="adm-card">
        {heading}
        <p>Chưa có đoạn nào.</p>
      </section>
    );
  return (
    <section className="adm-card">
      {heading}
      <p>Hệ thống tự chia tài liệu thành {doc.chunks_count} đoạn. Đọc lướt để chắc chữ không bị lỗi.</p>
      <AdminDataState query={query} errorTitle="Chưa tải được nội dung">
        {(data) => (
          <>
            <ol className="adm-chunks">
              {data.items.map((chunk) => (
                <li key={chunk.chunk_id}>
                  <span>{chunk.chunk_index + 1}</span>
                  <p>{chunk.content}</p>
                </li>
              ))}
            </ol>
            {data.items.length < data.total && limit < ALL_CHUNKS && (
              <div>
                <Button variant="secondary" disabled={query.isFetching} onClick={() => setLimit(ALL_CHUNKS)}>
                  Xem {Math.min(data.total, ALL_CHUNKS) - data.items.length} đoạn tiếp theo
                </Button>
              </div>
            )}
            {limit === ALL_CHUNKS && data.total > data.items.length && !query.isFetching && (
              <p className="adm-note">Chỉ hiện {data.items.length} đoạn đầu. Tải file gốc để đọc đủ.</p>
            )}
          </>
        )}
      </AdminDataState>
    </section>
  );
}

function DetailsForm({
  doc,
  busy,
  save,
}: {
  doc: KnowledgeDocument;
  busy: boolean;
  save(input: { title: string; description: string; category: string; tags: string[] }): Promise<boolean>;
}) {
  const categories = useCategories();
  const [title, setTitle] = useState(doc.title);
  const [description, setDescription] = useState(doc.description);
  const [category, setCategory] = useState(doc.category);
  const [tags, setTags] = useState(doc.tags.join(', '));
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      setError('Nhập tên tài liệu.');
      return;
    }
    setError('');
    await save({
      title: title.trim(),
      description: description.trim(),
      category,
      tags: [...new Set(tags.split(',').map((tag) => tag.trim()).filter(Boolean))],
    });
  }

  return (
    <form className="adm-card" onSubmit={(event) => void submit(event)}>
      <h2>Thông tin tài liệu</h2>
      <label>
        Tên tài liệu
        <input value={title} maxLength={300} disabled={busy} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <label>
        Mô tả
        <textarea
          value={description}
          maxLength={2000}
          disabled={busy}
          placeholder="Tài liệu này nói về gì?"
          onChange={(event) => setDescription(event.target.value)}
        />
      </label>
      <label>
        Nhóm
        <select value={category} disabled={busy} onChange={(event) => setCategory(event.target.value)}>
          {!categories.items.some((item) => item.code === category) && <option value={category}>{category}</option>}
          {categories.items.map((item) => (
            <option key={item.code} value={item.code}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Từ khóa, cách nhau bằng dấu phẩy
        <input value={tags} maxLength={500} disabled={busy} onChange={(event) => setTags(event.target.value)} />
      </label>
      {error && (
        <p className="adm-alert" role="alert">
          {error}
        </p>
      )}
      <div>
        <Button type="submit" disabled={busy}>
          Lưu thay đổi
        </Button>
      </div>
    </form>
  );
}
