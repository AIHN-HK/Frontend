import { useState } from 'react';
import { useAdminQuery } from '../../api/admin.api';
import { AdminDataState } from '../../components/AdminDataState';
import { HollandHeading } from '../../components/HollandHeading';
import { riasecLabels } from '../../model/riasec';
import { ContentEditor } from '../components/ContentEditor';
import { topcodesSchema } from '../model/scoring.schema';

export function HollandContentPage() {
  const query = useAdminQuery(['topcodes'], '/api/v1/admin/topcodes', topcodesSchema);
  const [code, setCode] = useState('R');
  return (
    <div className="adm-page">
      <HollandHeading />
      <AdminDataState query={query}>
        {(data) => {
          const record = data.find((row) => row.code === code);
          return (
            <>
              <div className="adm-pills" role="group" aria-label="Chọn nhóm Holland">
                {data.map((row) => (
                  <button
                    type="button"
                    className="adm-pill"
                    key={row.code}
                    data-code={row.code}
                    aria-pressed={row.code === code}
                    onClick={() => setCode(row.code)}
                  >
                    {row.code} · {riasecLabels[row.code]}
                  </button>
                ))}
              </div>
              {record ? (
                <ContentEditor key={code} record={record} reload={async () => !(await query.refetch()).isError} />
              ) : (
                <p>Chưa có nội dung cho nhóm này.</p>
              )}
            </>
          );
        }}
      </AdminDataState>
    </div>
  );
}
