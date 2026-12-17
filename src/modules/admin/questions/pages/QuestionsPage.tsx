import { useState } from 'react';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { useAdminQuery } from '../../api/admin.api';
import { AdminDataState } from '../../components/AdminDataState';
import { HollandHeading } from '../../components/HollandHeading';
import { riasecCodes, riasecLabels } from '../../model/riasec';
import { QuestionForm } from '../components/QuestionForm';
import { dimensionLabels, questionBankSchema } from '../model/question.schema';

export function QuestionsPage() {
  const query = useAdminQuery(['questions'], '/api/v1/admin/questions', questionBankSchema);
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState('');
  // undefined: editor closed, null: new question, number: editing that question.
  const [selected, setSelected] = useState<number | null | undefined>();
  const reload = async () => !(await query.refetch()).isError;

  return (
    <div className="adm-page">
      <HollandHeading
        actions={
          <Button disabled={!query.data} onClick={() => setSelected(null)}>
            <Icon name="plus" />
            Thêm câu hỏi
          </Button>
        }
      />
      <AdminDataState query={query}>
        {(data) => {
          const needle = search.trim().toLocaleLowerCase('vi');
          const visible = data.items.filter(
            (item) => (!group || item.type === group) && item.content.toLocaleLowerCase('vi').includes(needle),
          );
          const item = data.items.find((row) => row.id === selected) ?? null;
          const list = (
            <div className="adm-stack">
              {visible.length ? (
                <div className="adm-table" role="region" aria-label="Câu hỏi" tabIndex={0}>
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Câu hỏi</th>
                        <th scope="col">Nhóm</th>
                        <th scope="col">Khía cạnh</th>
                        <th scope="col">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((row) => (
                        <tr key={row.id}>
                          <th scope="row">{row.content}</th>
                          <td>
                            <span className="adm-code" data-code={row.type}>
                              {row.type}
                            </span>
                          </td>
                          <td>{row.dimension ? dimensionLabels[row.dimension] : 'Chưa xác định'}</td>
                          <td>
                            <Button
                              variant="secondary"
                              className="adm-btn-small"
                              aria-label={`Sửa câu hỏi ${row.id}`}
                              disabled={!row.editable}
                              onClick={() => setSelected(row.id)}
                            >
                              {row.editable ? (
                                'Sửa'
                              ) : (
                                <>
                                  <Icon name="lock" />
                                  Đã khóa
                                </>
                              )}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>Chưa tìm thấy câu hỏi. Thử đổi bộ lọc.</p>
              )}
              <p className="adm-note">
                {data.items.length} câu hỏi, {data.activeAttempts} lượt đang làm dở. Câu đã có học sinh trả lời thì không
                sửa được, để kết quả cũ không bị sai.
              </p>
            </div>
          );
          return (
            <>
              <div className="adm-filters">
                <label>
                  Tìm câu hỏi
                  <input value={search} onChange={(event) => setSearch(event.target.value)} />
                </label>
              </div>
              <div className="adm-pills" role="group" aria-label="Lọc theo nhóm Holland">
                <button type="button" className="adm-pill" aria-pressed={!group} onClick={() => setGroup('')}>
                  Tất cả
                </button>
                {riasecCodes.map((code) => (
                  <button
                    type="button"
                    className="adm-pill"
                    key={code}
                    data-code={code}
                    aria-pressed={group === code}
                    onClick={() => setGroup(code)}
                  >
                    {code} · {riasecLabels[code]}
                  </button>
                ))}
              </div>
              {selected === undefined ? (
                list
              ) : (
                <div className="adm-columns">
                  {list}
                  <QuestionForm
                    key={selected ?? 'new'}
                    item={item}
                    locked={selected !== null && !item?.editable}
                    reload={reload}
                    onClose={() => setSelected(undefined)}
                  />
                </div>
              )}
            </>
          );
        }}
      </AdminDataState>
    </div>
  );
}
