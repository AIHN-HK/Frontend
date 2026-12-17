import { useParams, useSearchParams } from 'react-router';
import { z } from 'zod';
import { paths } from '@/routes/paths';
import { ApiError } from '@/shared/api/api-error';
import { formatVietnamDateTime } from '@/shared/format/vietnam-time';
import { useAdminQuery } from '../../api/admin.api';
import { AdminDataState } from '../../components/AdminDataState';
import { AdminHeading, BackLink } from '../../components/AdminHeading';
import { Pagination } from '../../components/Pagination';
import { idSchema, resultSchema } from '../../model/contracts';
import { formatVietnamDate } from '../../model/format';
import { riasecCodes, riasecLabels } from '../../model/riasec';
import { readListParams, readStudentId, studentSchema, writeListParams } from '../model/student.types';

const genderLabels: Record<string, string> = { MALE: 'Nam', FEMALE: 'Nữ', OTHER: 'Khác' };
const attemptSchema = z.object({
  id: idSchema,
  finishAt: z.string(),
  totalQuestions: z.number().int().nonnegative(),
  result: resultSchema,
});
const attemptsSchema = z.object({
  items: z.array(attemptSchema),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
});

function AttemptMeta({ attempt }: { attempt: z.infer<typeof attemptSchema> }) {
  return (
    <span className="adm-note">
      {formatVietnamDateTime(attempt.finishAt)} · {attempt.totalQuestions} câu
    </span>
  );
}

function ResultBars({ result }: { result: z.infer<typeof resultSchema> }) {
  const scores = riasecCodes
    .map((code) => ({ code, score: result[`score${code}`] }))
    .sort((a, b) => b.score - a.score);
  return (
    <ul className="adm-bars">
      {scores.map(({ code, score }) => (
        <li key={code} data-code={code}>
          <span className="adm-code">{riasecLabels[code]}</span>
          <span className="adm-track" aria-hidden="true">
            <span style={{ width: `${Math.min(100, Math.max(0, score))}%` }} />
          </span>
          <output>{score}%</output>
        </li>
      ))}
    </ul>
  );
}

export function StudentDetailPage() {
  const { studentId } = useParams();
  const id = readStudentId(studentId);
  const [params, setParams] = useSearchParams();
  const pageNumber = readListParams(params).page;
  const list = writeListParams(readListParams(new URLSearchParams(params.get('list') ?? '')));
  const query = useAdminQuery(
    ['student', id, pageNumber],
    `/api/v1/admin/students/${id ?? 0}?page=${pageNumber}&limit=20`,
    z
      .object({ student: studentSchema, attempts: attemptsSchema })
      .refine((data) => data.student.id === id, 'Unexpected student ID'),
    { enabled: id !== null },
  );
  const back = { to: `${paths.adminStudents}?${list}`, label: 'Danh sách học sinh' };
  const missing =
    id === null
      ? 'Mã học sinh không hợp lệ'
      : query.error instanceof ApiError && query.error.status === 404
        ? 'Không tìm thấy học sinh'
        : null;
  if (missing)
    return (
      <div className="adm-page">
        <BackLink {...back} />
        <section className="async-state">
          <h1>{missing}</h1>
        </section>
      </div>
    );
  return (
    <div className="adm-page">
      {!query.data && <BackLink {...back} />}
      <AdminDataState query={query}>
        {({ student, attempts }) => {
          // Newest first: only the first page starts with the current result.
          const latest = attempts.page === 1 ? attempts.items[0] : undefined;
          const earlier = latest ? attempts.items.slice(1) : attempts.items;
          return (
            <>
              <AdminHeading
                back={back}
                title={student.fullname}
                description={attempts.total ? 'Đã làm trắc nghiệm Holland.' : 'Chưa làm trắc nghiệm Holland.'}
              />
              <div className="adm-columns">
                <div className="adm-stack">
                  {latest && (
                    <section className="adm-card">
                      <div className="adm-card-head">
                        <h2>Kết quả Holland: {latest.result.topCode}</h2>
                        <AttemptMeta attempt={latest} />
                      </div>
                      <ResultBars result={latest.result} />
                    </section>
                  )}
                  {earlier.length > 0 && (
                    <section className="adm-card">
                      <h2>Các lần làm trước</h2>
                      <ul className="adm-rows">
                        {earlier.map((attempt) => (
                          <li key={attempt.id}>
                            <details className="adm-more">
                              <summary>
                                <span>{attempt.result.topCode}</span>
                                <AttemptMeta attempt={attempt} />
                              </summary>
                              <ResultBars result={attempt.result} />
                            </details>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                  {!attempts.items.length && (
                    <section className="adm-card">
                      <h2>Kết quả Holland</h2>
                      <p>Chưa có bài trắc nghiệm hoàn thành.</p>
                    </section>
                  )}
                  {attempts.total > attempts.limit && (
                    <footer className="adm-pager">
                      <span>{attempts.total} lần làm</span>
                      <Pagination
                        page={attempts.page}
                        limit={attempts.limit}
                        total={attempts.total}
                        busy={query.isFetching}
                        onPage={(page) => {
                          const next = new URLSearchParams(params);
                          next.set('page', String(page));
                          setParams(next);
                        }}
                      />
                    </footer>
                  )}
                </div>
                <section className="adm-card">
                  <h2>Thông tin tài khoản</h2>
                  <dl className="adm-facts">
                    {[
                      ['Email', student.email],
                      ['Lớp', student.class],
                      ['Điện thoại', student.phone],
                      ['Địa chỉ', student.address],
                      ['Giới tính', student.gender ? (genderLabels[student.gender] ?? student.gender) : null],
                      ['Ngày sinh', formatVietnamDate(student.yob)],
                      ['Đăng ký', formatVietnamDate(student.createdAt)],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value ?? 'Chưa cung cấp'}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              </div>
            </>
          );
        }}
      </AdminDataState>
    </div>
  );
}
