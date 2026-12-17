import { Link, useSearchParams } from 'react-router';
import { paths } from '@/routes/paths';
import { formatVietnamDate } from '../../model/format';
import { Button } from '@/shared/ui/Button';
import { useAdminQuery } from '../../api/admin.api';
import { AdminDataState } from '../../components/AdminDataState';
import { AdminHeading } from '../../components/AdminHeading';
import { Pagination } from '../../components/Pagination';
import { readListParams, studentsPageSchema, writeListParams } from '../model/student.types';

export function StudentsPage() {
  const [params, setParams] = useSearchParams();
  const criteria = readListParams(params);
  const search = writeListParams(criteria);
  const query = useAdminQuery(['students', criteria], `/api/v1/admin/students?${search}`, studentsPageSchema);
  return (
    <div className="adm-page">
      <AdminHeading title="Học sinh" description="Xem thông tin tài khoản và kết quả Holland của từng em." />
      <form
        key={criteria.q}
        className="adm-filters"
        onSubmit={(event) => {
          event.preventDefault();
          const q = String(new FormData(event.currentTarget).get('q') ?? '').trim();
          setParams(writeListParams({ ...criteria, q, page: 1 }));
        }}
      >
        <label>
          Tìm học sinh
          <input name="q" maxLength={100} defaultValue={criteria.q} placeholder="Tên hoặc email" />
        </label>
        <Button type="submit" variant="secondary">
          Tìm kiếm
        </Button>
        {criteria.q && (
          <Button variant="ghost" onClick={() => setParams(writeListParams({ ...criteria, q: '', page: 1 }))}>
            Xóa tìm kiếm
          </Button>
        )}
      </form>
      <AdminDataState query={query}>
        {(data) => (
          <>
            {data.items.length ? (
              <div className="adm-table" role="region" tabIndex={0} aria-label="Học sinh">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Học sinh</th>
                      <th scope="col">Lớp</th>
                      <th scope="col">Điện thoại</th>
                      <th scope="col">Ngày đăng ký</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((row) => (
                      <tr key={row.id}>
                        <th scope="row">
                          <Link to={`${paths.adminStudent(row.id)}?${new URLSearchParams({ list: search.toString() })}`}>
                            {row.fullname}
                          </Link>
                          <small>{row.email}</small>
                        </th>
                        <td>{row.class ?? 'Chưa có'}</td>
                        <td>{row.phone ?? 'Chưa có'}</td>
                        <td>{formatVietnamDate(row.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>Chưa tìm thấy học sinh. Thử tên hoặc email khác.</p>
            )}
            <footer className="adm-pager">
              <span>{data.total} học sinh</span>
              <Pagination
                page={data.page}
                total={data.total}
                limit={data.limit}
                busy={query.isFetching}
                onPage={(page) => setParams(writeListParams({ ...criteria, page }))}
              />
            </footer>
          </>
        )}
      </AdminDataState>
    </div>
  );
}
