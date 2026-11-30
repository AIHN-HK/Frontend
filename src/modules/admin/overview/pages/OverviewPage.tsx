import { useState } from 'react';
import { Link } from 'react-router';
import { paths } from '@/routes/paths';
import { useAdminQuery } from '../../api/admin.api';
import { overviewSchema } from '../../model/contracts';
import { AdminDataState } from '../../components/AdminDataState';
import '../../components/admin-pages.css';

const METRIC_ITEMS = [
  { key: 'students', label: 'Học sinh', meta: 'Quản lý danh sách', to: paths.adminStudents },
  { key: 'completedTests', label: 'Trắc nghiệm hoàn thành', meta: 'Xem hồ sơ làm bài', to: paths.adminStudents },
  { key: 'chatSessions', label: 'Phiên tư vấn', meta: 'Theo dõi tương tác', to: paths.adminStudents },
  { key: 'questions', label: 'Câu hỏi', meta: 'Ngân hàng RIASEC', to: paths.adminQuestions },
] as const;

function formatAttemptDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const datePart = date.toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  const timePart = date.toLocaleTimeString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart}, ${timePart}`;
}

export function OverviewPage() {
  const [hideDemo, setHideDemo] = useState(false);
  const query = useAdminQuery(['overview', hideDemo], `/api/v1/admin/overview${hideDemo ? '?hideDemo=true' : ''}`, overviewSchema, true, true);

  return (
    <div className="admin-page">
      <header className="admin-page-heading">
        <div>
          <h1>Tổng quan hệ thống</h1>
          <p>Số liệu đang được ghi nhận trong hệ thống.</p>
        </div>
        <button
          className="btn btn-secondary"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          Làm mới dữ liệu
        </button>
      </header>
      <AdminDataState query={query}>
        {(data) => {
          const attempts = hideDemo
            ? data.recentAttempts.filter((item) => !item.user.fullname.includes('[DEMO]'))
            : data.recentAttempts;

          return (
            <>
              <div className="admin-metrics">
                {METRIC_ITEMS.map(({ key, label, meta, to }) => (
                  <Link className="admin-metric-card" key={key} to={to}>
                    <span className="admin-metric-label">{label}</span>
                    <strong data-testid={`count-${key}`}>{data.counts[key]}</strong>
                    <span className="admin-metric-meta">
                      <span>{meta}</span>
                      <span aria-hidden="true">→</span>
                    </span>
                  </Link>
                ))}
              </div>
              <section className="admin-panel">
                <div className="admin-panel-header">
                  <h2>Lần làm gần đây</h2>
                  <div className="admin-panel-actions">
                    <label className="admin-demo-toggle">
                      <input
                        type="checkbox"
                        checked={hideDemo}
                        onChange={(event) => setHideDemo(event.target.checked)}
                      />
                      <span>Ẩn tài khoản demo</span>
                    </label>
                    <Link to={paths.adminStudents} className="admin-panel-link">
                      Xem tất cả →
                    </Link>
                  </div>
                </div>
                {query.isPlaceholderData ? (
                  <p role="status">Đang tải các lần làm gần đây…</p>
                ) : attempts.length ? (
                  <div className="admin-table-scroll" role="region" aria-label="Lần làm gần đây" tabIndex={0}>
                    <table>
                      <thead>
                        <tr>
                          <th>Học sinh</th>
                          <th>Hoàn thành</th>
                          <th>Holland</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attempts.map((item) => (
                          <tr key={item.id}>
                            <td>
                              <Link to={paths.adminStudent(item.user.id)}>{item.user.fullname}</Link>
                            </td>
                            <td>{formatAttemptDate(item.finishAt)}</td>
                            <td>
                              <span className="riasec-chip-row" aria-label={item.result.topCode}>
                                {item.result.topCode.split('').map((dim, idx) => (
                                  <span key={`${item.id}-${dim}-${idx}`} className="riasec-chip" data-dim={dim}>
                                    {dim}
                                  </span>
                                ))}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p>{hideDemo ? 'Không có dữ liệu học sinh ngoài tài khoản demo.' : 'Chưa có lần làm hoàn thành.'}</p>
                )}
              </section>
            </>
          );
        }}
      </AdminDataState>
    </div>
  );
}
