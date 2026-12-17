import { useState } from 'react';
import { useAdminDraft } from '../../model/useAdminDraft';
import { useAdminCommand } from '../../api/useAdminCommand';
import { contentDraftSchema, contentSchema, type ContentRecord } from '../model/scoring.schema';
export function ContentEditor({ record, reload }: { record: ContentRecord; reload: () => Promise<boolean> }) {
  const initial = {
      title: record.title,
      personality: record.personality.join('\n'),
      strengths: record.strengths.join('\n'),
      weaknesses: record.weaknesses.join('\n'),
      careers: record.careers.join('\n'),
    },
    draft = useAdminDraft(`topcode.${record.code}`, contentDraftSchema, initial),
    command = useAdminCommand(),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    labels = {
      personality: 'Đặc điểm',
      strengths: 'Thế mạnh',
      weaknesses: 'Điều có thể rèn thêm',
      careers: 'Nghề tham khảo',
    };
  return (
    <section className="adm-card">
      <h2>
        Nội dung nhóm {record.code}
      </h2>
      <form
        className="adm-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (command.busy || draft.review) return;
          const parsed = contentSchema.safeParse({
            code: record.code,
            title: draft.input.title,
            ...Object.fromEntries(
              Object.keys(labels).map((key) => [
                key,
                draft.input[key as keyof typeof labels]
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean),
              ]),
            ),
          });
          if (!parsed.success) {
            setError('Nhập tiêu đề và ít nhất một dòng cho mỗi mục.');
            return;
          }
          setError('');
          setNotice('');
          draft.setReview(true);
          try {
            await command.send(
              'PUT',
              '/api/v1/topcode',
              parsed.data,
              contentSchema.refine((saved) => saved.code === record.code, 'Unexpected Holland code'),
            );
            draft.setReview(false);
            setNotice('Đã lưu nội dung Holland.');
            await reload();
          } catch {
            setError('Chưa xác nhận đã lưu nội dung. Bản nháp vẫn còn. Tải dữ liệu mới để đối chiếu.');
          }
        }}
      >
        <label>
          Tiêu đề nhóm
          <input
            value={draft.input.title}
            required
            disabled={command.busy}
            onChange={(e) => draft.edit({ ...draft.input, title: e.target.value })}
          />
        </label>
        <p>
          Mỗi mục một dòng. Nghề tham khảo ở đây chưa phải nghề đã xuất bản hay gợi ý cho từng người.
        </p>
        {Object.entries(labels).map(([key, label]) => (
          <label key={key}>
            {label}
            <textarea
              required
              disabled={command.busy}
              value={draft.input[key as keyof typeof labels]}
              onChange={(e) => draft.edit({ ...draft.input, [key]: e.target.value })}
            />
          </label>
        ))}
        {error && <p className="adm-alert" role="alert">{error}</p>}
        {notice && <p className="adm-success" role="status">{notice}</p>}
        {draft.review && (
          <>
            <details>
              <summary>Nội dung đã lưu gần nhất</summary>
              <dl>
                <dt>Tiêu đề nhóm</dt>
                <dd>{record.title}</dd>
                <dt>Đặc điểm</dt>
                <dd>{record.personality.join('; ')}</dd>
                <dt>Thế mạnh</dt>
                <dd>{record.strengths.join('; ')}</dd>
                <dt>Điều có thể rèn thêm</dt>
                <dd>{record.weaknesses.join('; ')}</dd>
                <dt>Nghề tham khảo</dt>
                <dd>{record.careers.join('; ')}</dd>
              </dl>
            </details>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={command.busy}
              onClick={async () => {
                if (await reload()) {
                  draft.setReview(false);
                  setError('');
                }
              }}
            >
              Tải dữ liệu để đối chiếu
            </button>
          </>
        )}
        <div>
          <button className="btn btn-primary" disabled={draft.review || command.busy}>
            Lưu nội dung Holland
          </button>
        </div>
      </form>
    </section>
  );
}
