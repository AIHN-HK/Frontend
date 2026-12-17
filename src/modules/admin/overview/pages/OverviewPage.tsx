import { useState } from 'react';
import { Link } from 'react-router';
import { paths } from '@/routes/paths';
import { formatVietnamDateTime } from '@/shared/format/vietnam-time';
import { Button } from '@/shared/ui/Button';
import { useAdminQuery } from '../../api/admin.api';
import { AdminDataState } from '../../components/AdminDataState';
import { AdminHeading } from '../../components/AdminHeading';
import { useKnowledgeStats } from '../../knowledge/api/knowledge.api';
import { overviewSchema, servicesSchema } from '../../model/contracts';

export function OverviewPage() {
  const [hideDemo, setHideDemo] = useState(false);
  const overview = useAdminQuery(
    ['overview', hideDemo],
    `/api/v1/admin/overview${hideDemo ? '?hideDemo=true' : ''}`,
    overviewSchema,
    { retainPreviousData: true },
  );
  const knowledge = useKnowledgeStats();
  const services = useAdminQuery(['services'], '/api/v1/admin/services', servicesSchema);

  const drafts = knowledge.data?.by_status.draft ?? 0;
  const failed = knowledge.data?.by_status.failed ?? 0;
  const down = services.data?.filter((service) => service.status !== 'up') ?? [];
  const refresh = () => Promise.all([overview.refetch(), knowledge.refetch(), services.refetch()]);

  return (
    <div className="adm-page">
      <AdminHeading
        title="Tổng quan"
        description="Tình hình hiện tại và những việc cần bạn xử lý."
        actions={
          <Button variant="secondary" disabled={overview.isFetching} onClick={() => void refresh()}>
            Làm mới dữ liệu
          </Button>
        }
      />
      <AdminDataState query={overview}>
        {({ counts, recentAttempts }) => (
          <>
            <div className="adm-stats">
              {[
                { key: 'students', label: 'Học sinh', value: counts.students, hint: 'đã đăng ký', to: paths.adminStudents },
                { key: 'completedTests', label: 'Trắc nghiệm hoàn thành', value: counts.completedTests, hint: 'có kết quả Holland', to: paths.adminStudents },
                {
                  key: 'documents',
                  label: 'Tài liệu đã đăng',
                  value: knowledge.data ? (knowledge.data.by_status.published ?? 0) : '–',
                  hint: knowledge.data ? `${knowledge.data.chunks} đoạn trong kho` : 'chưa tải được',
                  to: paths.adminKnowledge,
                },
                { key: 'questions', label: 'Câu hỏi Holland', value: counts.questions, hint: 'đang dùng', to: paths.adminQuestions },
              ].map((item) => (
                <Link className="adm-stat" key={item.key} to={item.to}>
                  <span>{item.label}</span>
                  <strong data-testid={`count-${item.key}`}>{item.value}</strong>
                  <small>{item.hint}</small>
                </Link>
              ))}
            </div>
            <div className="adm-columns adm-columns-wide">
              <div className="adm-stack">
                <section className="adm-card">
                  <h2>Cần bạn xử lý</h2>
                  {down.length || drafts || failed ? (
                    <ul className="adm-rows">
                      {down.map((service) => (
                        <li className="adm-row" key={service.key}>
                          <div>
                            <h3>{service.label} đang gặp sự cố</h3>
                            <p>{service.detail ?? 'Kiểm tra dịch vụ này.'}</p>
                          </div>
                        </li>
                      ))}
                      {drafts > 0 && (
                        <li className="adm-row">
                          <div>
                            <h3>{drafts} tài liệu chờ đăng</h3>
                            <p>Đã xử lý xong, cần người đọc lại.</p>
                          </div>
                          <Link className="btn btn-secondary" to={`${paths.adminKnowledge}?status=draft`}>
                            Xem bản nháp
                          </Link>
                        </li>
                      )}
                      {failed > 0 && (
                        <li className="adm-row">
                          <div>
                            <h3>{failed} tài liệu bị lỗi</h3>
                            <p>Xem lý do rồi xử lý lại.</p>
                          </div>
                          <Link className="btn btn-secondary" to={`${paths.adminKnowledge}?status=failed`}>
                            Xem lỗi
                          </Link>
                        </li>
                      )}
                    </ul>
                  ) : knowledge.isPending ? (
                    <p>Đang kiểm tra…</p>
                  ) : knowledge.data ? (
                    <p>Không có việc nào đang chờ.</p>
                  ) : (
                    <p>Chưa kiểm tra được kho tài liệu.</p>
                  )}
                </section>
                <section className="adm-card">
                  <div className="adm-card-head">
                    <h2>Vừa làm xong trắc nghiệm</h2>
                    <label className="adm-check">
                      <input type="checkbox" checked={hideDemo} onChange={(event) => setHideDemo(event.target.checked)} />
                      Ẩn tài khoản [DEMO] trong bảng
                    </label>
                  </div>
                  {overview.isPlaceholderData ? (
                    <p role="status">Đang tải các lần làm gần đây…</p>
                  ) : recentAttempts.length ? (
                    <div className="adm-table" role="region" aria-label="Vừa làm xong trắc nghiệm" tabIndex={0}>
                      <table>
                        <thead>
                          <tr>
                            <th scope="col">Học sinh</th>
                            <th scope="col">Mã Holland</th>
                            <th scope="col">Hoàn thành</th>
                          </tr>
                        </thead>
                        <tbody>
                          {recentAttempts.map((item) => (
                            <tr key={item.id}>
                              <th scope="row">
                                <Link to={paths.adminStudent(item.user.id)}>{item.user.fullname}</Link>
                              </th>
                              <td>{item.result.topCode}</td>
                              <td>{formatVietnamDateTime(item.finishAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p>Chưa có lần làm nào hoàn thành.</p>
                  )}
                </section>
              </div>
              <section className="adm-card">
                <h2>Tình trạng dịch vụ</h2>
                {services.data ? (
                  <ul className="adm-rows">
                    {services.data.map((service) => (
                      <li className="adm-row" key={service.key}>
                        <span>{service.label}</span>
                        <span className="adm-chip" data-tone={service.status === 'up' ? 'good' : 'bad'}>
                          {service.status === 'up' ? 'Hoạt động' : 'Gặp sự cố'}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>{services.isPending ? 'Đang kiểm tra…' : 'Chưa xem được tình trạng dịch vụ.'}</p>
                )}
              </section>
            </div>
          </>
        )}
      </AdminDataState>
    </div>
  );
}
