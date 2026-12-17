import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router';
import { paths } from '@/routes/paths';
import { ApiError } from '@/shared/api/api-error';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { AdminDataState } from '../../components/AdminDataState';
import { AdminHeading } from '../../components/AdminHeading';
import { knowledgeErrorMessage, useCategories, useDocuments, useKnowledgeCommands } from '../api/knowledge.api';
import { DocumentStatusChip } from '../components/DocumentStatusChip';
import { formatFileSize, MAX_UPLOAD_MB, uploadExtensions, uploadProblem } from '../model/knowledge.types';
import type { DocumentStatus } from '../model/knowledge.types';

const nextStep: Record<DocumentStatus, string> = {
  processing: 'Đang đọc và chia đoạn. Bạn có thể rời trang, hệ thống vẫn chạy tiếp.',
  draft: 'Đã xử lý xong. Đọc lại rồi đăng để AIHN dùng.',
  published: 'AIHN đang dùng tài liệu này.',
  failed: 'Chưa xử lý được.',
};
const everything = { status: '', category: '', source_type: '', q: '', page: 1 };

export function UploadPage() {
  const categories = useCategories();
  const recent = useDocuments(everything, 5);
  const commands = useKnowledgeCommands();
  const [file, setFile] = useState<File | null>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  // Remounts the uncontrolled fields, including the file input, after a successful upload.
  const [round, setRound] = useState(0);

  function choose(next: File | undefined) {
    if (!next) return;
    const problem = uploadProblem(next);
    setError(problem ?? '');
    setNotice('');
    setFile(problem ? null : next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (commands.busy) return;
    const fields = new FormData(event.currentTarget);
    const category = String(fields.get('category') ?? '');
    if (!file || !category) {
      setError(file ? 'Chọn nhóm cho tài liệu.' : 'Chọn file cần tải lên.');
      return;
    }
    const form = new FormData();
    form.set('file', file);
    form.set('category', category);
    for (const name of ['title', 'tags']) {
      const value = String(fields.get(name) ?? '').trim();
      if (value) form.set(name, value);
    }
    setError('');
    setNotice('');
    try {
      const doc = await commands.upload(form);
      setNotice(`Đã nhận file. "${doc.title}" đang được xử lý.`);
      setFile(null);
      setRound((value) => value + 1);
    } catch (cause) {
      setError(
        cause instanceof ApiError && cause.status === 409
          ? 'File này đã có trong kho.'
          : cause instanceof ApiError && cause.outcomeUnknown
            ? 'Chưa rõ file đã lên chưa. Xem danh sách bên cạnh trước khi thử lại.'
            : knowledgeErrorMessage(cause),
      );
    }
  }

  return (
    <div className="adm-page">
      <AdminHeading
        back={{ to: paths.adminKnowledge, label: 'Kho tài liệu' }}
        title="Thêm tài liệu"
        description="Tài liệu mới luôn là bản nháp. AIHN chỉ dùng sau khi bạn đọc lại và đăng."
      />
      <div className="adm-columns">
        <form className="adm-card" key={round} onSubmit={(event) => void submit(event)}>
          <label
            className="adm-drop"
            data-over={over}
            onDragEnter={() => setOver(true)}
            onDragLeave={() => setOver(false)}
            onDrop={() => setOver(false)}
          >
            <Icon name="upload" />
            <strong>{file ? file.name : 'Kéo file vào đây hoặc bấm để chọn'}</strong>
            <span>
              {file
                ? `${formatFileSize(file.size)}. Bấm để chọn file khác.`
                : `PDF, Word, TXT, MD, MP3, WAV, M4A, MP4 hoặc JSON. Tối đa ${MAX_UPLOAD_MB} MB.`}
            </span>
            <input
              type="file"
              aria-label="Chọn file tài liệu"
              accept={uploadExtensions.join(',')}
              disabled={commands.busy}
              onChange={(event) => choose(event.target.files?.[0])}
            />
          </label>
          <label>
            Tên tài liệu
            <input name="title" maxLength={300} disabled={commands.busy} placeholder="Để trống sẽ lấy theo tên file" />
          </label>
          <label>
            Nhóm
            <select name="category" defaultValue="" disabled={commands.busy}>
              <option value="">Chọn nhóm</option>
              {categories.items.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Từ khóa, cách nhau bằng dấu phẩy
            <input name="tags" maxLength={500} disabled={commands.busy} placeholder="Ví dụ: tuyển sinh, học bổng" />
          </label>
          {error && (
            <p className="adm-alert" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="adm-success" role="status">
              {notice}
            </p>
          )}
          <div className="adm-actions">
            <Button type="submit" disabled={commands.busy}>
              {commands.busy ? 'Đang tải lên…' : 'Tải lên'}
            </Button>
            <Link className="btn btn-secondary" to={paths.adminKnowledge}>
              Về kho tài liệu
            </Link>
          </div>
        </form>
        <section className="adm-card">
          <h2>Tải lên gần đây</h2>
          <AdminDataState query={recent} errorTitle="Chưa tải được danh sách">
            {(data) =>
              data.items.length ? (
                <ul className="adm-rows">
                  {data.items.map((doc) => (
                    <li key={doc.id} className="adm-form">
                      <div className="adm-row">
                        <div>
                          <Link className="adm-link" to={paths.adminDocument(doc.id)}>
                            {doc.title}
                          </Link>
                        </div>
                        <DocumentStatusChip status={doc.status} />
                      </div>
                      <p>{doc.status === 'failed' && doc.error ? doc.error : nextStep[doc.status]}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Chưa có tài liệu nào.</p>
              )
            }
          </AdminDataState>
        </section>
      </div>
    </div>
  );
}
