import { LatestRiasecSummary } from '@/modules/assessment';
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { z } from "zod";
import { useSession } from "@/shared/session/session";
import { Button, Input } from "antd";
import { TimelineSidebar } from "@/shared/ui/ce/TimelineSidebar";
import { LottieIllustration } from '@/shared/ui/lottie/LottieIllustration';
import { useRoadmapMotion } from '../components/useRoadmapMotion';
import { RoadmapCompletionCard, RoadmapFireworks } from '../components/RoadmapCelebration';
import styles from "./CareerRoadmapPage.module.css";
import { paths } from "@/routes/paths";
import { usePlatformCommand, usePlatformQuery } from "../api/platform.api";
import { careerSchema, careerSourceUrl, gapSchema, goalSchema, profileSchema } from "../model/contracts";
import type { CareerProfile, Goal } from "../model/contracts";
import {
  PlatformFrame,
  SourceNote,
  ReadState,
  CommandState,
} from "../components/PlatformUI";

const gapsSchema = z.object({
  careerId: z.string(),
  profileRevision: z.number(),
  sourceVersion: z.string(),
  sourceUrl: careerSourceUrl,
  gaps: z.array(gapSchema.extend({ name: z.string() })),
});

type GapItem = z.infer<typeof gapsSchema>["gaps"][number];

const deletedGoalSchema = z.object({
  id: z.string(),
  deleted: z.literal(true),
});

const phaseLabels = [
  "Tìm hiểu nghề",
  "Tự đánh giá và thực hành",
  "Dự án minh chứng",
  "Nhận xét và điều chỉnh",
];

function taskPlaceholder(kind: string): string {
  switch (kind) {
    case "explore":
      return "Ghi lại 1–2 đầu việc bạn muốn thử và lý do chọn nghề này…";
    case "assess":
      return "Mô tả ngắn ví dụ bạn đã từng làm để tự chấm mức 0–5 trong hồ sơ…";
    case "practice":
      return "Ghi lại bài thực hành bạn đã làm, tài liệu đã đọc hoặc kết quả tự kiểm tra…";
    case "project":
      return "Mô tả sản phẩm mô phỏng bạn đã thực hiện và dán liên kết (Docs, GitHub, ảnh…)…";
    case "review":
      return "Ghi lại góp ý nhận được từ giáo viên/cố vấn/AIHN và hướng điều chỉnh tiếp theo…";
    default:
      return "Ghi việc đã làm hoặc thêm liên kết sản phẩm…";
  }
}

export function CareerRoadmapPage() {
  const profile = usePlatformQuery(
      "profile",
      "/api/v1/career/profile",
      profileSchema,
      true,
    ),
    goals = usePlatformQuery(
      "goals",
      "/api/v1/career/goals",
      z.array(goalSchema),
      true,
    ),
    command = usePlatformCommand();
  const target = profile.data?.targetCareerId;
  const gaps = usePlatformQuery(
    "gaps",
    `/api/v1/career/gaps/${encodeURIComponent(target ?? "")}`,
    gapsSchema,
    true,
    Boolean(target),
  );
  const targetCareer = usePlatformQuery(
    "roadmap-career",
    `/api/v1/careers/${encodeURIComponent(target ?? "")}`,
    careerSchema,
    false,
    Boolean(target),
  );

  const orderedGoals = goals.data
    ? [...goals.data].sort((a, b) => Number(b.careerId === target) - Number(a.careerId === target))
    : undefined;

  const needPractice = gaps.data?.gaps.filter((g) => g.gap !== null && g.gap > 0).length ?? 0;
  const unratedCount = gaps.data?.gaps.filter((g) => g.current === null).length ?? 0;
  const metCount = gaps.data?.gaps.filter((g) => g.gap !== null && g.gap <= 0).length ?? 0;

  return (
    <PlatformFrame
      title="Con đường phía trước"
      className={styles.page}
      animationKey={goals.data?.map((goal) => goal.id).join(",") ?? "loading"}
      sidebar={
        <TimelineSidebar
          steps={[
            {
              id: "result",
              title: "Holland",
              description: "Kết quả sở thích RIASEC",
              status: "completed",
              to: paths.assessmentResults,
            },
            {
              id: "recommendations",
              title: "Gợi ý nghề",
              description: "Tìm hiểu và so sánh",
              status: "completed",
              to: paths.recommendations,
            },
            {
              id: "target",
              title: "Chọn mục tiêu",
              description: targetCareer.data?.title ?? target ?? "Chọn và lưu trong hồ sơ",
              status: target ? "completed" : "pending",
              to: paths.careerProfile,
            },
            {
              id: "roadmap",
              title: "Lộ trình",
              description: "Bạn xác nhận tiến độ và ghi lại việc đã làm",
              status: "active",
            },
          ]}
          radar={<LatestRiasecSummary compact />}
        />
      }
    >
      <p>
        Lộ trình dựa trên mục tiêu và kỹ năng lúc tạo. Bạn tự xác nhận tiến độ, kèm minh chứng. Đây chưa phải chứng nhận năng lực.
      </p>
      <SourceNote />
      <ReadState
        pending={profile.isPending || goals.isPending}
        error={profile.isError || goals.isError}
        retry={() => {
          void profile.refetch();
          void goals.refetch();
        }}
      />
      {profile.data && !target && (
        <section className={styles.card}>
          <h2>Bạn muốn thử sức với nghề nào?</h2>
          <p>Chọn nghề và cập nhật kỹ năng trong hồ sơ để bắt đầu.</p>
          <div className={styles.actionRow}>
            <Link className="btn btn-primary" to={paths.careerProfile}>Cập nhật hồ sơ</Link>
            <Link className="btn btn-secondary" to={paths.careers}>Tìm hiểu nghề</Link>
          </div>
        </section>
      )}
      {target && (
        <section className={styles.card}>
          <div className={styles.cardHead}>
            <h2>Kỹ năng cần rèn · {targetCareer.data?.title ?? target}</h2>
            <span className={styles.codeBadge}>{target}</span>
          </div>
          <ReadState
            pending={gaps.isPending}
            error={gaps.isError}
            retry={() => void gaps.refetch()}
          />
          {gaps.data && (
            <>
              <p className={styles.metaLine}>
                Hồ sơ phiên bản {gaps.data.profileRevision} · {gaps.data.sourceVersion} · Cần rèn thêm:{" "}
                <strong>{needPractice}</strong> · Chưa tự đánh giá:{" "}
                <strong>{unratedCount}</strong> · Đạt mức tham khảo:{" "}
                <strong>{metCount}</strong>
              </p>
              {targetCareer.data?.education && (
                <p className={styles.contextHint}>
                  <strong>Học vấn tham khảo:</strong> {targetCareer.data.education}
                </p>
              )}
              {targetCareer.data?.tasks.length ? (
                <div className={styles.contextHint}>
                  <strong>Đầu việc thực tế tiêu biểu:</strong>
                  <ul className={styles.taskPreview}>
                    {targetCareer.data.tasks.slice(0, 3).map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Kỹ năng</th>
                      <th>Tự đánh giá</th>
                      <th>Mức tham khảo</th>
                      <th>Khoảng cách</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gaps.data.gaps.map((g) => (
                      <tr key={g.skillId}>
                        <td>{g.name}</td>
                        <td>{g.current ?? "Chưa biết"}</td>
                        <td>{g.level.toFixed(2)}</td>
                        <td>
                          {g.gap === null
                            ? "Chưa tự đánh giá"
                            : g.gap > 0
                              ? `${g.gap.toFixed(2)} (Cần rèn)`
                              : g.gap.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className={styles.actionRow}>
                {goals.data && !goals.data.some((g) => g.careerId === target) && (
                  <Button
                    type="primary"
                    disabled={command.isPending}
                    onClick={() =>
                      command.mutate({
                        method: "post",
                        url: "/api/v1/career/goals",
                        body: { careerId: target },
                        schema: goalSchema,
                      })
                    }
                  >
                    Tạo lộ trình
                  </Button>
                )}
                <Link className="btn btn-secondary" to={paths.careerProfile}>
                  Cập nhật kỹ năng
                </Link>
              </div>
              <CommandState error={command.error} success={command.isSuccess} />
              {command.isPending && <RoadmapProcessing />}
            </>
          )}
        </section>
      )}
      {orderedGoals?.map((goal) => (
        <GoalCard
          key={goal.id}
          goal={goal}
          isPreviousTarget={Boolean(target && goal.careerId !== target)}
          profile={profile.data}
          targetCareerId={target ?? null}
          gaps={goal.careerId === target ? gaps.data?.gaps : undefined}
        />
      ))}
      {goals.isSuccess && !goals.data.length && <p>Chưa có lộ trình. Chọn mục tiêu để bắt đầu.</p>}
    </PlatformFrame>
  );
}

function GoalCard({
  goal,
  isPreviousTarget,
  profile,
  targetCareerId,
  gaps,
}: {
  goal: Goal;
  isPreviousTarget: boolean;
  profile?: CareerProfile;
  targetCareerId: string | null;
  gaps?: GapItem[];
}) {
  const current = useSession(),
    command = usePlatformCommand(),
    removal = usePlatformCommand(),
    [confirmDelete, setConfirmDelete] = useState(false),
    [burstKey, setBurstKey] = useState(0),
    complete = goal.tasks.filter((t) => t.done).length;
  const isCompleted = goal.tasks.length > 0 && complete === goal.tasks.length;
  const timeline = useRoadmapMotion();
  const goalProfileRevision = goal.evidence?.profileRevision;
  const profileUpdated = Boolean(
    profile &&
      goal.careerId === targetCareerId &&
      typeof goalProfileRevision === "number" &&
      profile.revision > goalProfileRevision,
  );
  return (
    <section className={styles.card}>
      <RoadmapFireworks burstKey={burstKey} />
      <div className={styles.cardHead}>
        <div>
          {isPreviousTarget && <span className={styles.codeBadge}>Lộ trình mục tiêu trước · {goal.careerId}</span>}
          <h2>{goal.title}</h2>
        </div>
      </div>
      <p>
        {complete}/{goal.tasks.length} nhiệm vụ hoàn thành · phiên bản {goal.revision}
        {isCompleted && <span className={styles.doneBadge}>✓ Hoàn thành lộ trình</span>}
      </p>
      <progress
        className={styles.progress}
        value={complete}
        max={goal.tasks.length || 1}
        aria-label={`Tiến độ ${goal.title}`}
      />
      {profileUpdated && (
        <div className={styles.syncNotice} role="status">
          Điểm kỹ năng trong hồ sơ (phiên bản {profile!.revision}) mới hơn bản lộ trình này (phiên bản{" "}
          {goalProfileRevision}). Bấm <strong>Cập nhật lộ trình</strong> bên dưới để đồng bộ nhiệm vụ theo
          điểm mới (các nhiệm vụ đã hoàn thành vẫn được giữ nguyên).
        </div>
      )}
      <div className={styles.actionRow}>
        <Button
          type={profileUpdated ? "primary" : "default"}
          disabled={command.isPending || removal.isPending}
          onClick={() =>
            command.mutate({
              method: "post",
              url: `/api/v1/career/goals/${goal.id}/regenerate`,
              body: { revision: goal.revision },
              schema: goalSchema,
            })
          }
        >
          Cập nhật lộ trình
        </Button>
        <Link className="btn btn-secondary" to={paths.career(goal.careerId)}>
          Xem chi tiết nghề
        </Link>
        <Button danger disabled={command.isPending || removal.isPending} onClick={() => setConfirmDelete(true)}>
          Xóa lộ trình
        </Button>
      </div>
      {confirmDelete && (
        <div className={styles.card} role="alertdialog" aria-label={`Xác nhận xóa lộ trình ${goal.title}`}>
          <p>Xóa lộ trình “{goal.title}”? Toàn bộ nhiệm vụ và minh chứng của lộ trình này sẽ bị xóa và không khôi phục được. Kết quả Holland và gợi ý nghề vẫn được giữ.</p>
          <div className={styles.actionRow}>
            <Button disabled={removal.isPending} onClick={() => setConfirmDelete(false)}>Giữ lộ trình</Button>
            <Button danger type="primary" disabled={removal.isPending} onClick={() => {
              void removal.mutateAsync({
                method: "delete",
                url: `/api/v1/career/goals/${encodeURIComponent(goal.id)}?revision=${goal.revision}`,
                body: undefined,
                schema: deletedGoalSchema,
              }).then(() => {
                try {
                  const prefix = `aihn.career.task.v1.${current.user?.id}.${goal.id}.`;
                  for (const key of Object.keys(sessionStorage)) if (key.startsWith(prefix)) sessionStorage.removeItem(key);
                } catch { /* ignore storage errors */ }
              }).catch(() => {});
            }}>
              {removal.isPending ? "Đang xóa…" : "Xóa lộ trình"}
            </Button>
          </div>
          <CommandState error={removal.error} success={false} />
        </div>
      )}
      <p className="platform-evidence">
        Nhiệm vụ đã hoàn thành và minh chứng vẫn được giữ. Hoàn thành giai đoạn trước để mở giai đoạn sau.
      </p>
      <CommandState error={command.error} success={command.isSuccess} />
      {command.isPending && <RoadmapProcessing />}
      {!goal.tasks.length && <p>Lộ trình này chưa có việc cần làm.</p>}
      <div className={styles.timeline} ref={timeline}>
        {phaseLabels.map((phase, index) => {
          const phaseTasks = goal.tasks.filter((t) => t.phase === index);
          const phaseDone = phaseTasks.filter((t) => t.done).length;
          return (
            <section
              key={phase}
              className={styles.phase}
              data-phase-state={
                phaseTasks.length && phaseDone === phaseTasks.length
                  ? "done"
                  : goal.tasks.some((t) => t.phase < index && !t.done)
                    ? "future"
                    : "current"
              }
            >
              <span className={styles.phaseNode} data-roadmap-node="" aria-hidden="true">
                {phaseTasks.length && phaseDone === phaseTasks.length ? "✓" : index + 1}
              </span>
              {index < phaseLabels.length - 1 && (
                <svg
                  className={styles.connector}
                  viewBox="0 0 32 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    data-roadmap-path=""
                    d="M16 0 C16 24 24 28 24 50 S16 76 16 100"
                    pathLength="1"
                    strokeDasharray="1"
                    strokeDashoffset="0"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              )}
              <div className={styles.phaseHead}>
                <h3>
                  {index + 1}. {phase}
                </h3>
                {phaseTasks.length > 0 && (
                  <span className={styles.phaseCount}>
                    {phaseDone}/{phaseTasks.length} xong
                  </span>
                )}
              </div>
              {phaseTasks.map((task) => (
                <TaskForm
                  key={task.id}
                  task={task}
                  goal={goal}
                  profile={profile}
                  gaps={gaps}
                  onCompleted={() => setBurstKey((n) => n + 1)}
                />
              ))}
            </section>
          );
        })}
      </div>
      {isCompleted && (
        <RoadmapCompletionCard
          title={goal.title}
          completed={complete}
          total={goal.tasks.length}
        />
      )}
    </section>
  );
}

function RoadmapProcessing() {
  return (
    <div className={styles.processing} role="status">
      <LottieIllustration kind="advisor" size={56} />
      <p>Đang xây dựng lộ trình từ hồ sơ và nghề mục tiêu…</p>
    </div>
  );
}

function TaskForm({
  task,
  goal,
  profile,
  gaps,
  onCompleted,
}: {
  task: Goal["tasks"][number];
  goal: Goal;
  profile?: CareerProfile;
  gaps?: GapItem[];
  onCompleted?: () => void;
}) {
  const current = useSession(),
    command = usePlatformCommand<Goal>(),
    skillCommand = usePlatformCommand(),
    key = `aihn.career.task.v1.${current.user?.id}.${goal.id}.${task.id}`;
  const [evidence, setEvidence] = useState(() => {
    try {
      return sessionStorage.getItem(key) ?? task.evidence;
    } catch {
      return task.evidence;
    }
  });
  useEffect(() => {
    try {
      if (evidence === task.evidence) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, evidence);
    } catch {
      /* Keep local text. */
    }
  }, [key, evidence, task.evidence]);
  const isSkillTask = Boolean(task.skillId && (task.kind === "assess" || task.kind === "practice"));
  const savedLevel = isSkillTask
    ? (profile?.skills.find((s) => s.skillId === task.skillId)?.level ?? null)
    : null;
  const gapInfo = isSkillTask ? gaps?.find((g) => g.skillId === task.skillId) : undefined;
  const savedValue = savedLevel === null ? "" : String(savedLevel);
  const [draftLevel, setDraftLevel] = useState<string | null>(null);
  const selectedValue = draftLevel ?? savedValue;
  const skillDirty = isSkillTask && selectedValue !== savedValue;

  const saveSkillLevel = async () => {
    if (!profile || !task.skillId || !skillDirty) return;
    const remaining = profile.skills.filter((s) => s.skillId !== task.skillId);
    const nextSkills =
      selectedValue === ""
        ? remaining
        : [...remaining, { skillId: task.skillId, level: Number(selectedValue) }];
    await skillCommand.mutateAsync({
      method: "put",
      url: "/api/v1/career/profile",
      body: {
        revision: profile.revision,
        skills: nextSkills,
        interests: profile.interests,
        targetCareerId: profile.targetCareerId,
      },
      schema: profileSchema,
    });
    setDraftLevel(null);
  };

  const blocked = goal.tasks.some((t) => t.phase < task.phase && !t.done);
  return (
    <form
      className={styles.card}
      onSubmit={(e) => {
        e.preventDefault();
        void (async () => {
          if (!task.done && isSkillTask && skillDirty && profile) {
            await saveSkillLevel();
          }
          const updated = await command.mutateAsync({
            method: "patch",
            url: `/api/v1/career/goals/${goal.id}/tasks/${task.id}`,
            body: { revision: goal.revision, done: !task.done, evidence },
            schema: goalSchema,
          });
          if (!task.done && updated.tasks.length > 0 && updated.tasks.every((t) => t.done)) {
            onCompleted?.();
          }
          try {
            sessionStorage.removeItem(key);
          } catch {
            /* No replay. */
          }
        })().catch(() => {});
      }}
    >
      <p>
        {task.done ? "✓ Đã hoàn thành" : "Chưa hoàn thành"} · {task.title}
      </p>
      {isSkillTask && (
        <div className={styles.skillBox}>
          <div className={styles.skillMeta}>
            <span>
              Điểm hiện tại: <strong>{savedLevel === null ? "Chưa đánh giá" : `${savedLevel} / 5`}</strong>
            </span>
            {gapInfo && (
              <span>
                Mức tham khảo: <strong>{gapInfo.level.toFixed(1)} / 5</strong>
                {gapInfo.gap !== null && gapInfo.gap <= 0 ? " · Đạt mức tham khảo" : ""}
              </span>
            )}
          </div>
          <div className={styles.skillControls}>
            <label className={styles.skillLabel}>
              <span>Tự đánh giá {gapInfo?.name ?? "kỹ năng"} (0–5)</span>
              <select
                className={styles.skillSelect}
                value={selectedValue}
                disabled={!profile || skillCommand.isPending || command.isPending}
                onChange={(e) => setDraftLevel(e.target.value)}
              >
                <option value="">Chưa tự đánh giá</option>
                {[0, 1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={String(n)}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <Button
              disabled={!profile || !skillDirty || skillCommand.isPending || command.isPending}
              onClick={() => {
                void saveSkillLevel().catch(() => {});
              }}
            >
              {skillCommand.isPending ? "Đang lưu…" : "Lưu điểm"}
            </Button>
          </div>
          <CommandState error={skillCommand.error} success={skillCommand.isSuccess && !skillDirty} />
        </div>
      )}
      <label>
        Minh chứng cho {task.title}
        <Input.TextArea
          maxLength={1000}
          value={evidence}
          disabled={blocked && !task.done}
          onChange={(e) => setEvidence(e.target.value)}
          placeholder={taskPlaceholder(task.kind)}
        />
      </label>
      <div className={styles.taskFooter}>
        <Button
          htmlType="submit"
          type={task.done ? "default" : "primary"}
          disabled={
            command.isPending ||
            skillCommand.isPending ||
            (!task.done && (blocked || !evidence.trim()))
          }
        >
          {task.done ? "Mở lại nhiệm vụ" : "Xác nhận hoàn thành"}
        </Button>
        {task.kind === "explore" && (
          <Link to={paths.career(goal.careerId)}>Xem chi tiết nghề →</Link>
        )}
        {task.kind === "review" && <Link to={paths.advisor}>Nhờ Hỏi AIHN góp ý →</Link>}
      </div>
      {blocked && !task.done && <p>Hoàn thành giai đoạn trước để tiếp tục.</p>}
      <CommandState error={command.error} success={command.isSuccess} />
    </form>
  );
}
