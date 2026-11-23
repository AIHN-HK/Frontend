import { useState } from "react";
import { z } from "zod";
import { Button } from "@/shared/ui/Button";
import { usePlatformCommand, usePlatformQuery } from "../api/platform.api";
import { careerSchema, catalogSchema, skillSchema } from "../model/contracts";
import { CareerEditor } from '../components/CareerEditor';
import {
  PlatformFrame,
  SourceNote,
  ReadState,
  CommandState,
} from "../components/PlatformUI";
const statistics = z.object({
  careers: z.number(),
  skills: z.number(),
  recommendations: z.number(),
  goals: z.number(),
  completedTasks: z.number(),
  totalTasks: z.number(),
  distribution: z.array(
    z.object({ topCode: z.string(), _count: z.object({ _all: z.number() }) }),
  ),
});

function CareerEditorPane({ id, skills, close }: {
  id: string;
  skills: { id: string; name: string }[];
  close(): void;
}) {
  const [recordId, setRecordId] = useState(id);
  const [reset, setReset] = useState(0);
  const detail = usePlatformQuery('admin-career', `/api/v1/admin/career-data/${encodeURIComponent(recordId)}`,
    careerSchema, true, Boolean(recordId));
  const career = detail.data?.id === recordId ? detail.data : null;
  return <PlatformFrame title="Dữ liệu nghề" showTitle={false}>
    <div className="platform-controls">
      <Button variant="secondary" onClick={close}>Về danh sách nghề</Button>
    </div>
    {(id || reset) && !career ? <ReadState pending={detail.isPending} error={!detail.isPending}
      retry={() => void detail.refetch()} /> : <CareerEditor key={reset} initial={id || reset ? career : null}
      skills={skills} loading={detail.isRefetching && reset > 0} onSaved={item => setRecordId(item.id)}
      reload={recordId ? () => void detail.refetch().then(result => {
        if (result.isSuccess && result.data.id === recordId) setReset(value => value + 1);
      }) : undefined} />}
    {detail.isRefetchError && <p role="alert">Chưa tải được bản mới. Hãy thử tải lại.</p>}
  </PlatformFrame>;
}

export function AdminCareerDataPage() {
  const [q, setQ] = useState(""),
    [page, setPage] = useState(1),
    [editing, setEditing] = useState<string | null>(null),
    command = usePlatformCommand();
  const data = usePlatformQuery(
      "admin-data",
      `/api/v1/admin/career-data?q=${encodeURIComponent(q)}&page=${page}&limit=12`,
      catalogSchema,
      true,
    ),
    stats = usePlatformQuery(
      "admin-analytics",
      "/api/v1/admin/career-analytics",
      statistics,
      true,
    ),
    skills = usePlatformQuery(
      "admin-skills",
      "/api/v1/admin/career-data/skills",
      z.array(skillSchema),
      true,
    );
  if (editing !== null) return <CareerEditorPane key={editing} id={editing} skills={skills.data ?? []} close={() => setEditing(null)} />;
  return (
    <PlatformFrame title="Dữ liệu nghề và thống kê">
      <SourceNote />
      <ReadState
        pending={data.isPending}
        error={data.isError}
        retry={() => void data.refetch()}
      />
      {stats.data && (
        <section className="platform-card">
          <h2>Số liệu tổng hợp</h2>
          <p>
            {stats.data.careers} nghề đang xuất bản · {stats.data.skills} kỹ
            năng · {stats.data.recommendations} bản gợi ý · {stats.data.goals}{" "}
            mục tiêu
          </p>
          <p>
            Nhiệm vụ người dùng xác nhận đã xong: {stats.data.completedTasks}/
            {stats.data.totalTasks}
          </p>
          <h3>Phân bố mã Holland của các kết quả</h3>
          <ul>
            {stats.data.distribution.map((d) => (
              <li key={d.topCode}>
                {d.topCode}: {d._count._all}
              </li>
            ))}
          </ul>
        </section>
      )}
      <ReadState
        pending={stats.isPending}
        error={stats.isError}
        retry={() => void stats.refetch()}
      />
      <Button onClick={() => setEditing('')}>Thêm nghề</Button>
      <form
        className="platform-controls"
        onSubmit={(e) => {
          e.preventDefault();
          setQ(String(new FormData(e.currentTarget).get("q") ?? ""));
          setPage(1);
        }}
      >
        <label>
          Tìm nghề để quản lý
          <input name="q" maxLength={120} />
        </label>
        <Button type="submit">Tìm kiếm</Button>
      </form>
      <CommandState error={command.error} success={command.isSuccess} />
      {data.data && (
        <>
          <p>
            {data.data.total} bản ghi · trang {page}
          </p>
          {!data.data.items.length && <p>Chưa có nghề khớp với từ khóa.</p>}
          <div className="platform-grid">
            {data.data.items.map((c) => (
              <article className="platform-card" key={c.id}>
                <h2>{c.title}</h2>
                <p>
                  {c.id} · {c.sourceVersion} · phiên bản {c.revision}
                </p>
                <p>{c.active ? "Đang xuất bản" : "Đã ẩn khỏi gợi ý mới"}</p>
                {c.sourceUrl ? <a href={c.sourceUrl} target="_blank" rel="noreferrer">Kiểm tra nguồn nghề</a> : <p>Nội dung biên tập nội bộ</p>}
                <div className="platform-controls">
                <Button variant="secondary" disabled={command.isPending} onClick={() => setEditing(c.id)}>Chỉnh sửa</Button>
                <Button
                  variant="secondary"
                  disabled={command.isPending}
                  onClick={() =>
                    command.mutate({
                      method: "patch",
                      url: `/api/v1/admin/career-data/${c.id}`,
                      body: { revision: c.revision, active: !c.active },
                      schema: careerSchema,
                    })
                  }
                >
                  {c.active ? "Ẩn nghề" : "Xuất bản nghề"}
                </Button>
                </div>
                <details>
                  <summary>Kỹ năng và yêu cầu</summary>
                  <ul>
                    {c.skills.map((s) => (
                      <li key={s.skillId}>
                        {s.skill.name}: {s.level.toFixed(2)}/5 · tầm quan trọng{" "}
                        {s.importance.toFixed(2)}/5
                      </li>
                    ))}
                  </ul>
                </details>
              </article>
            ))}
          </div>
          <nav
            className="platform-controls"
            aria-label="Phân trang dữ liệu nghề"
          >
            <Button
              variant="secondary"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Trang trước
            </Button>
            <Button
              variant="secondary"
              disabled={page * 12 >= data.data.total}
              onClick={() => setPage((p) => p + 1)}
            >
              Trang sau
            </Button>
          </nav>
        </>
      )}
      <section className="platform-card">
        <h2>Danh mục kỹ năng từ nguồn</h2>
        <ReadState
          pending={skills.isPending}
          error={skills.isError}
          retry={() => void skills.refetch()}
        />
        <ul>
          {skills.data?.map((s) => (
            <li key={s.id}>
              {s.id}: {s.name}
            </li>
          ))}
        </ul>
        <p>
          Danh mục kỹ năng dùng chung cho việc biên tập nghề và đánh giá mức sẵn sàng.
        </p>
      </section>
    </PlatformFrame>
  );
}
