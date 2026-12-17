import { useAdminQuery } from '../../api/admin.api';
import { AdminDataState } from '../../components/AdminDataState';
import { HollandHeading } from '../../components/HollandHeading';
import { PriorityEditor } from '../components/PriorityEditor';
import { prioritiesSchema } from '../model/scoring.schema';

export function ScoringConfigPage() {
  const query = useAdminQuery(['priorities'], '/api/v1/priority', prioritiesSchema);
  return (
    <div className="adm-page">
      <HollandHeading />
      <div className="adm-columns">
        <AdminDataState query={query}>
          {(data) => <PriorityEditor initial={data} reload={async () => !(await query.refetch()).isError} />}
        </AdminDataState>
        <section className="adm-card">
          <h2>Cách chấm hiện tại</h2>
          <p>Mỗi câu có 5 mức, từ Rất không thích (0) đến Rất thích (4). Chọn Không rõ thì câu đó không tính vào điểm.</p>
          <p>Điểm mỗi nhóm là phần trăm, từ 0 đến 100. Ba nhóm cao nhất tạo thành mã Holland.</p>
        </section>
      </div>
    </div>
  );
}
