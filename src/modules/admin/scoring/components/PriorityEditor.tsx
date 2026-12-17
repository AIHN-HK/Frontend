import { useState } from 'react';
import { z } from 'zod';
import { useAdminDraft } from '../../model/useAdminDraft';
import { useAdminCommand } from '../../api/useAdminCommand';
import { prioritiesSchema, priorityItem } from '../model/scoring.schema';
export function PriorityEditor({
  initial,
  reload,
}: {
  initial: z.infer<typeof prioritiesSchema>;
  reload: () => Promise<boolean>;
}) {
  const draft = useAdminDraft('priorities', z.array(priorityItem).length(6), initial),
    command = useAdminCommand(),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  return (
    <section className="adm-card">
      <h2>Ưu tiên khi đồng điểm</h2>
      <p>
        Sáu nhóm được lưu cùng lúc. Đối chiếu trước khi lưu. Thay đổi chỉ áp dụng cho kết quả mới.
      </p>
      <form
        className="adm-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (draft.review || command.busy) return;
          const parsed = prioritiesSchema.safeParse(draft.input);
          if (!parsed.success) {
            setError('Xếp đủ sáu nhóm từ 1 đến 6, không trùng thứ tự.');
            return;
          }
          draft.setReview(true);
          setNotice('');
          setError('');
          try {
            await command.send(
              'PUT',
              '/api/v1/admin/priorities',
              { priorities: parsed.data },
              prioritiesSchema.refine(
                (saved) =>
                  saved.every(
                    (row) => parsed.data.find((input) => input.type === row.type)?.priority === row.priority,
                  ),
                'Unexpected priority order',
              ),
            );
            draft.replace(parsed.data);
            setNotice('Đã lưu thứ tự ưu tiên.');
            await reload();
          } catch {
            setError(
              'Chưa xác nhận đã lưu thứ tự. Bản nháp vẫn còn. Tải dữ liệu mới để đối chiếu.',
            );
          }
        }}
      >
        <div className="adm-fields">
          {draft.input.map((row, i) => (
            <label key={row.type}>
              Ưu tiên {row.type}
              <select
                aria-label={`Ưu tiên ${row.type}`}
                disabled={command.busy}
                value={row.priority}
                onChange={(e) =>
                  draft.edit(
                    draft.input.map((item, j) =>
                      i === j ? { ...item, priority: Number(e.target.value) } : item,
                    ),
                  )
                }
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
        {error && <p className="adm-alert" role="alert">{error}</p>}
        {notice && <p className="adm-success" role="status">{notice}</p>}
        {!draft.stored && <p role="alert">Chưa lưu được bản nháp trên thiết bị.</p>}
        {draft.review && (
          <>
            <p>
              Thứ tự đã lưu:{' '}
              {initial
                .slice()
                .sort((a, b) => a.priority - b.priority)
                .map((r) => r.type)
                .join(' → ')}
              . Đối chiếu với bản nháp trước khi lưu lại.
            </p>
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
            Lưu thứ tự ưu tiên
          </button>
        </div>
      </form>
    </section>
  );
}
