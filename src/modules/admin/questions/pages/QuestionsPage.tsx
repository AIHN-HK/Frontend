import { useState } from 'react';
import { useAdminQuery } from '../../api/admin.api';
import { AdminDataState } from '../../components/AdminDataState';
import { questionBankSchema } from '../model/question.schema';
import { QuestionForm } from '../components/QuestionForm';
import '../../components/admin-pages.css';
const dimensionLabels: Record<string, string> = {
  PERSONA: 'Tôi là người',
  ABILITY: 'Tôi có thể',
  INTEREST: 'Tôi thích',
};
export function QuestionsPage() {
  const query = useAdminQuery(['questions'], '/api/v1/admin/questions', questionBankSchema),
    [q, setQ] = useState(''),
    [group, setGroup] = useState(''),
    [selected, setSelected] = useState<number | null | undefined>();
  const reload = async () => {
    const result = await query.refetch();
    return !result.isError;
  };
  return (
    <div className="admin-page">
      <header className="admin-page-heading">
        <div>
          <h1>Ngân hàng câu hỏi Holland</h1>
          <p>Xem và sửa câu hỏi trong bộ đề hiện tại.</p>
        </div>
        <button
          className="btn btn-primary"
          disabled={!query.data}
          onClick={() => setSelected(null)}
        >
          Thêm câu hỏi
        </button>
      </header>
      <AdminDataState query={query}>
        {(data) => {
          const visible = data.items.filter(
              (item) =>
                (!group || item.type === group) &&
                `${item.id} ${item.content}`
                  .toLocaleLowerCase('vi')
                  .includes(q.trim().toLocaleLowerCase('vi')),
            ),
            item = data.items.find((row) => row.id === selected) ?? null;
          return (
            <>
              <p>
                {data.items.length} câu hỏi · {data.activeAttempts} lượt chưa nộp. Mỗi lượt làm dùng bộ câu hỏi tại lúc bắt đầu. Câu hỏi đã có đáp án được khóa sửa.
              </p>
              <div className="admin-toolbar">
                <label>
                  Tìm câu hỏi
                  <input value={q} onChange={(e) => setQ(e.target.value)} />
                </label>
                <label>
                  Nhóm Holland
                  <select value={group} onChange={(e) => setGroup(e.target.value)}>
                    <option value="">Tất cả</option>
                    {['R', 'I', 'A', 'S', 'E', 'C'].map((code) => (
                      <option key={code}>{code}</option>
                    ))}
                  </select>
                </label>
              </div>
              {visible.length ? (
                <div className="admin-table-scroll" role="region" aria-label="Câu hỏi" tabIndex={0}>
                  <table>
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Nội dung</th>
                        <th>Nhóm</th>
                        <th>Khía cạnh</th>
                        <th>Trạng thái</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((row) => (
                        <tr key={row.id}>
                          <td>#{row.id}</td>
                          <td>{row.content}</td>
                          <td>{row.type}</td>
                          <td>{row.dimension ? (dimensionLabels[row.dimension] ?? row.dimension) : 'Chưa xác định'}</td>
                          <td>{row.used ? 'Đã sử dụng' : row.editable ? 'Có thể sửa' : 'Đang khóa'}</td>
                          <td>
                            <button
                              className="btn btn-secondary"
                              aria-label={`Sửa câu hỏi ${row.id}`}
                              disabled={!row.editable}
                              onClick={() => setSelected(row.id)}
                            >
                              Sửa
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>Chưa tìm thấy câu hỏi. Thử đổi bộ lọc.</p>
              )}
              {selected !== undefined && (
                <QuestionForm
                  key={selected ?? 'new'}
                  item={item}
                  locked={selected !== null && !item?.editable}
                  reload={reload}
                  onClose={() => setSelected(undefined)}
                />
              )}
              <section className="admin-panel">
                <h2>Chức năng mở rộng</h2>
                <p>Chưa chỉnh được trọng số, ẩn, xóa, xuất hoặc sửa hàng loạt ở đây.</p>
              </section>
            </>
          );
        }}
      </AdminDataState>
    </div>
  );
}
