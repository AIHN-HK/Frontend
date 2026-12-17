import { useState } from 'react';
import { z } from 'zod';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { usePlatformCommand, usePlatformQuery } from '../api/platform.api';
import { CareerEditor } from '../components/CareerEditor';
import { ReadState, SourceNote } from '../components/PlatformUI';
import { careerSchema, catalogSchema, hasOnetSource, skillSchema } from '../model/contracts';
import type { Career } from '../model/contracts';

const careerDataUrl = '/api/v1/admin/career-data';
const PAGE_SIZE = 12;

function CareerEditorPane({ id, skills, close }: {
  id: string;
  skills: { id: string; name: string }[];
  close(): void;
}) {
  const [recordId, setRecordId] = useState(id);
  const [reset, setReset] = useState(0);
  const detail = usePlatformQuery('admin-career', `${careerDataUrl}/${encodeURIComponent(recordId)}`,
    careerSchema, true, Boolean(recordId));
  const career = detail.data?.id === recordId ? detail.data : null;
  return (
    <div className="adm-page">
      <div>
        <button type="button" className="adm-back" onClick={close}>
          <Icon name="back" />
          Về danh sách nghề
        </button>
      </div>
      {(id || reset) && !career ? (
        <ReadState pending={detail.isPending} error={!detail.isPending} retry={() => void detail.refetch()} />
      ) : (
        <CareerEditor
          key={reset}
          initial={id || reset ? career : null}
          skills={skills}
          loading={detail.isRefetching && reset > 0}
          onSaved={(item) => setRecordId(item.id)}
          reload={
            recordId
              ? () =>
                  void detail.refetch().then((result) => {
                    if (result.isSuccess && result.data.id === recordId) setReset((value) => value + 1);
                  })
              : undefined
          }
        />
      )}
      {detail.isRefetchError && (
        <p className="adm-alert" role="alert">
          Chưa tải được bản mới. Hãy thử tải lại.
        </p>
      )}
    </div>
  );
}

export function AdminCareerDataPage() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<string | null>(null);
  const command = usePlatformCommand<Career>();
  const data = usePlatformQuery(
    'admin-data',
    `${careerDataUrl}?q=${encodeURIComponent(q)}&page=${page}&limit=${PAGE_SIZE}`,
    catalogSchema,
    true,
  );
  const skills = usePlatformQuery('admin-skills', `${careerDataUrl}/skills`, z.array(skillSchema), true);

  if (editing !== null)
    return (
      <CareerEditorPane key={editing} id={editing} skills={skills.data ?? []} close={() => setEditing(null)} />
    );

  return (
    <div className="adm-page">
      <header className="adm-heading">
        <div>
          <h1>Dữ liệu nghề</h1>
          <p>Chỉ nghề đang xuất bản mới hiện cho học sinh.</p>
        </div>
        <div className="adm-actions">
          <Button onClick={() => setEditing('')}>
            <Icon name="plus" />
            Thêm nghề
          </Button>
        </div>
      </header>
      <form
        className="adm-filters"
        onSubmit={(event) => {
          event.preventDefault();
          setQ(String(new FormData(event.currentTarget).get('q') ?? '').trim());
          setPage(1);
        }}
      >
        <label>
          Tìm nghề
          <input name="q" maxLength={120} defaultValue={q} />
        </label>
        <Button type="submit" variant="secondary">
          Tìm kiếm
        </Button>
      </form>
      {command.error && (
        <p className="adm-alert" role="alert">
          Chưa xác nhận được thay đổi. {command.error.message} Xem lại trạng thái của nghề trước khi thử lại.
        </p>
      )}
      {command.isSuccess && (
        <p className="adm-success" role="status">
          {command.data.active ? 'Đã xuất bản' : 'Đã ẩn'}: {command.data.title}.
        </p>
      )}
      <ReadState pending={data.isPending} error={data.isError} retry={() => void data.refetch()} />
      {data.data &&
        (data.data.items.length ? (
          <div className="adm-table" role="region" aria-label="Nghề" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th scope="col">Nghề</th>
                  <th scope="col">Nguồn</th>
                  <th scope="col" className="adm-num">
                    Kỹ năng
                  </th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {data.data.items.map((career) => (
                  <tr key={career.id}>
                    <th scope="row">{career.title}</th>
                    <td>
                      {career.sourceUrl ? (
                        <a className="adm-link" href={career.sourceUrl} target="_blank" rel="noreferrer">
                          {career.sourceVersion}
                        </a>
                      ) : (
                        career.sourceVersion
                      )}
                    </td>
                    <td className="adm-num">{career.skills.length}</td>
                    <td>
                      <span className="adm-chip" data-tone={career.active ? 'good' : undefined}>
                        {career.active ? 'Đang xuất bản' : 'Đang ẩn'}
                      </span>
                    </td>
                    <td>
                      <div className="adm-actions">
                        <Button
                          variant="secondary"
                          className="adm-btn-small"
                          aria-label={`Chỉnh sửa ${career.title}`}
                          disabled={command.isPending}
                          onClick={() => setEditing(career.id)}
                        >
                          Chỉnh sửa
                        </Button>
                        <Button
                          variant="secondary"
                          className="adm-btn-small"
                          aria-label={`${career.active ? 'Ẩn' : 'Xuất bản'} ${career.title}`}
                          disabled={command.isPending}
                          onClick={() =>
                            command.mutate({
                              method: 'patch',
                              url: `${careerDataUrl}/${encodeURIComponent(career.id)}`,
                              body: { revision: career.revision, active: !career.active },
                              schema: careerSchema,
                            })
                          }
                        >
                          {career.active ? 'Ẩn' : 'Xuất bản'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>{q ? 'Chưa có nghề khớp với từ khóa.' : 'Chưa có nghề nào.'}</p>
        ))}
      {data.data && (
        <footer className="adm-pager">
          <span>{data.data.total} nghề</span>
          {data.data.total > PAGE_SIZE && (
            <nav className="adm-actions" aria-label="Phân trang dữ liệu nghề">
              <Button variant="secondary" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>
                Trang trước
              </Button>
              <span>
                Trang {page}/{Math.ceil(data.data.total / PAGE_SIZE)}
              </span>
              <Button
                variant="secondary"
                disabled={page * PAGE_SIZE >= data.data.total}
                onClick={() => setPage((value) => value + 1)}
              >
                Trang sau
              </Button>
            </nav>
          )}
        </footer>
      )}
      {data.data?.items.some(hasOnetSource) && <SourceNote />}
    </div>
  );
}
