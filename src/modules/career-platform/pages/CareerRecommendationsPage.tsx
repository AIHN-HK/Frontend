import { formatVietnamDateTime } from '@/shared/format/vietnam-time';
import { formatAttemptLabel, OwnedRiasecSummary, useAssessmentHistoryQuery } from '@/modules/assessment';
import { useSession } from '@/shared/session/session';
import { useState } from 'react';
import { TimelineSidebar } from '@/shared/ui/ce/TimelineSidebar';
import styles from './CareerRecommendationsPage.module.css';
import { Link, useParams, useSearchParams } from "react-router";
import { paths } from "@/routes/paths";
import { Button } from "@/shared/ui/ce/Button";
import { CountUp } from '@/shared/ui/CountUp';
import { ShinyText } from '@/shared/ui/ShinyText';
import { SpotlightCard } from '@/shared/ui/SpotlightCard';
import { CareerFitReason } from '../components/CareerFitReason';
import { usePlatformCommand, usePlatformQuery } from "../api/platform.api";
import { profileSchema, runSchema, componentLabels, hollandRecommendationVersion } from "../model/contracts";
import type { RecommendationRun } from "../model/contracts";
import {
  PlatformFrame,
  ReadState,
  SourceNote,
  CommandState,
} from "../components/PlatformUI";
export function CareerRecommendationsPage() {
  const [filter,setFilter] = useState<'all'|'scored'|'missing'>('all');
  const { recommendationId } = useParams(),
    [searchParams] = useSearchParams(),
    history = useAssessmentHistoryQuery(),
    command = usePlatformCommand<RecommendationRun>();
  const requestedCareerId = searchParams.get('career');
  const result = usePlatformQuery(
    "recommendations",
    recommendationId
      ? `/api/v1/career/recommendations/${encodeURIComponent(recommendationId)}`
      : "/api/v1/career/recommendations/latest",
    runSchema.nullable(),
    true,
  );
  const profile = usePlatformQuery(
    "profile",
    "/api/v1/career/profile",
    profileSchema,
    true,
  );
  const latest = history.data?.[0];
  const current = useSession();
  const run = result.data && result.data.userId === current.user?.id && (!recommendationId || result.data.id === recommendationId) ? result.data : null;
  const mismatched = Boolean(result.data && !run);
  const scores = Object.values(run?.input.normalized ?? {});
  const flatResult = run?.algorithmVersion === hollandRecommendationVersion &&
    run.items.length === 0 && scores.length === 6 && scores.every(score => score === scores[0]);
  const alreadyGeneratedForLatest = Boolean(latest && run && run.attemptId === latest.attemptId);
  return (
    <PlatformFrame title="Những nghề nên tìm hiểu thêm" className={styles.page} animationKey={run?.id} sidebar={<TimelineSidebar steps={[
        {id:'result',title:'Holland',description:'Kết quả đầu vào',status:run?'completed':'pending',to:run?paths.assessmentResult(run.attemptId):paths.assessment},
        {id:'recommendations',title:'Gợi ý nghề',description:'Tìm hiểu và so sánh',status:'active'},
        {id:'target',title:'Chọn mục tiêu',description:'Chọn và lưu trong hồ sơ',status:'pending',to:paths.careerProfile},
        {id:'roadmap',title:'Lộ trình',description:'Phát triển kỹ năng',status:'pending',to:paths.roadmap},
      ]} radar={run ? <OwnedRiasecSummary attemptId={run.attemptId} compact /> : <p>Xem biểu đồ RIASEC trong kết quả Holland.</p>}/>}>
      <p>
        Kết quả Holland giúp bạn tìm nghề có nhóm sở thích tương đồng. Hồ sơ kỹ năng cho biết bạn đã chuẩn bị đến đâu.
      </p>
      <ReadState
        pending={result.isPending}
        error={result.isError}
        retry={() => void result.refetch()}
      />
      {!recommendationId && (
        <section className={`platform-card ${styles.createPanel}`}>
          <h2>Dùng kết quả gần nhất</h2>
          {history.isPending ? (
            <p>Đang tải kết quả Holland…</p>
          ) : history.isError ? (
            <p role="alert">
              Chưa tải được kết quả Holland.{" "}
              <Button
                variant="secondary"
                onClick={() => void history.refetch()}
              >
                Tải lại kết quả
              </Button>
            </p>
          ) : latest ? (
            <>
              <p>
                {formatAttemptLabel(latest.attemptId, latest.attemptNumber)} · {formatVietnamDateTime(latest.finishAt)}
              </p>
              {!(flatResult && run?.attemptId === latest.attemptId) && <Button
                disabled={command.isPending || result.isPending || alreadyGeneratedForLatest}
                onClick={() =>
                  command.mutate({
                    method: "post",
                    url: "/api/v1/career/recommendations",
                    body: { attemptId: latest.attemptId },
                    schema: runSchema,
                  })
                }
              >
                <ShinyText>Xem nghề phù hợp</ShinyText>
              </Button>}
              {alreadyGeneratedForLatest && !flatResult && (
                <p className={styles.alreadyGeneratedNote}>
                  Đã tạo gợi ý cho lần làm gần nhất. Làm bài trắc nghiệm mới để tạo gợi ý mới.
                </p>
              )}
            </>
          ) : (
            <>
              <p>Làm trắc nghiệm Holland để xem gợi ý nghề.</p>
              <Link to={paths.assessment}>Làm trắc nghiệm</Link>
            </>
          )}
          <Link to={paths.careerProfile}>Cập nhật kỹ năng và mục tiêu</Link>
          <CommandState error={command.error} success={Boolean(command.data?.items.length)} />
        </section>
      )}
      {Boolean(run?.items.length) && (() => {
        const hasMissing = run!.items.some(item => item.missing.length > 0);
        const options = hasMissing
          ? ([['all','Tất cả'],['scored','Có điểm xếp hạng'],['missing','Cần bổ sung dữ liệu']] as const)
          : ([['all','Tất cả'],['scored','Có điểm xếp hạng']] as const);
        return <div className={styles.filters} aria-label="Lọc gợi ý">{options.map(([value,label]) => <Button key={value} variant="secondary" aria-pressed={filter===value} onClick={() => setFilter(value)}>{label}</Button>)}</div>;
      })()}
      {mismatched && <p role="alert">Bản gợi ý này không thuộc tài khoản hoặc đường dẫn đang mở.</p>}
      {run && run.items.length > 0 && !run.items.some(item => filter==='all'||(filter==='scored'&&item.score!==null)||(filter==='missing'&&item.missing.length>0)) && <p role="status">Thử mở rộng bộ lọc một chút.</p>}
      {result.isSuccess && !run && !mismatched && <p>Chưa có gợi ý nào. Dùng kết quả Holland để bắt đầu.</p>}
      {run && (
        <ExplainedRun
          run={run}
          currentRevision={profile.data?.revision}
          filter={filter}
          flatResult={flatResult}
          showPermalink={!recommendationId}
          requestedCareerId={requestedCareerId}
        />
      )}
      <footer className={styles.sourceFooter}><SourceNote /></footer>
    </PlatformFrame>
  );
}
function ExplainedRun({
  run,
  currentRevision,
  filter,
  flatResult,
  showPermalink,
  requestedCareerId,
}: {
  run: RecommendationRun;
  currentRevision: number | undefined;
  filter: 'all'|'scored'|'missing';
  flatResult: boolean;
  showPermalink: boolean;
  requestedCareerId: string | null;
}) {
  const holland = run.algorithmVersion === hollandRecommendationVersion;
  const matchedRequested = requestedCareerId
    ? run.items.find((item) => item.careerId === requestedCareerId)
    : undefined;
  return (
    <>
      <section className={`platform-card ${styles.runSummary}`}>
        <h2>Bản gợi ý đã lưu</h2>
        <p>
          {formatAttemptLabel(run.attemptId, run.attemptNumber)} ·{" "}
          {formatVietnamDateTime(run.createdAt)}
        </p>
        <p>{holland ? 'Xếp hạng theo mức tương đồng của sáu nhóm Holland.' : 'Bản lưu dùng phương pháp xếp hạng kết hợp trước đây.'}</p>
        <p>
          Dựa trên hồ sơ phiên bản {run.input.profileRevision}{" "}
          {currentRevision !== undefined &&
            currentRevision !== run.input.profileRevision &&
            "· Hồ sơ kỹ năng đã cập nhật sau lượt gợi ý này."}
        </p>
        {requestedCareerId && (
          <p role="status">
            {matchedRequested ? (
              <>
                Nghề bạn đang xem (<strong>{matchedRequested.title}</strong>) có trong bản gợi ý này.{" "}
                <Link to={`${paths.recommendation(run.id)}?careerId=${encodeURIComponent(matchedRequested.careerId)}`}>
                  Xem lý do gợi ý
                </Link>
              </>
            ) : (
              <>Nghề mã {requestedCareerId} hiện không nằm trong danh sách gợi ý hàng đầu của lượt này.</>
            )}
          </p>
        )}
        {showPermalink && <Link to={`/recommendations/${run.id}`}>Liên kết bản gợi ý</Link>}
      </section>
      {run.items.length === 0 ? (
        <section className="platform-card">
          <h2>Chưa có gợi ý nghề cho lượt này</h2>
          <p role="status">{flatResult
            ? 'Tỷ lệ trả lời Có bằng nhau ở cả sáu nhóm Holland. Kết quả này chưa cho thấy nhóm sở thích nào nổi bật để xếp hạng nghề.'
            : 'Dữ liệu của lượt này chưa đủ để xếp hạng nghề.'}</p>
          <div><Link to={paths.careers}>Khám phá danh mục nghề</Link></div>
          {flatResult && <div><Link to={paths.assessment}>Làm lại trắc nghiệm Holland</Link></div>}
        </section>
      ) : <div className={`platform-grid ${styles['rec-grid']}`}>
        {run.items.map((item, index) => (
          (filter==='all'||(filter==='scored'&&item.score!==null)||(filter==='missing'&&item.missing.length>0)) && <SpotlightCard className={`platform-card ${styles['career-card']}`} key={item.careerId}>
            <h2>
              {index === 0 && item.score !== null ? <ShinyText className={styles.featuredTitle}>{index + 1}. {item.title}</ShinyText> : <>{index + 1}. {item.title}</>}
            </h2>
            <p>
              <strong>
                {item.score === null
                  ? "Cần thêm thông tin"
                  : <CountUp value={item.score} decimals={1} suffix=" / 100" />}
              </strong>{" "}
              · {holland ? 'điểm tương đồng Holland' : 'điểm xếp hạng'}
            </p>
            {holland && <p>Mức sẵn sàng theo kỹ năng: {item.components.skills === null ? 'Chưa xác định' : `${item.components.skills.toFixed(1)} / 100`}</p>}
            <p>
              Kỹ năng đã tự đánh giá:{" "}
              {(item.skillCoverage * 100).toFixed(0)}%
            </p>
            <CareerFitReason>{holland ? <p>So sánh hình dạng của sáu điểm RIASEC trong bài Holland và hồ sơ sở thích của nghề.</p> : <><p>Những tín hiệu có trong bản gợi ý đã lưu:</p><ul>
              {item.contributions.map((c) => (
                <li key={c.key}>
                  {componentLabels[c.key]}: {c.value.toFixed(1)} ×{" "}
                  {(c.weight * 100).toFixed(1)}% = {c.contribution.toFixed(1)}{" "}
                  điểm
                </li>
              ))}
            </ul></>}</CareerFitReason>
            {!holland && item.missing.length > 0 && (
              <p>
                Thông tin chưa dùng:{" "}
                {item.missing
                  .map(
                    (k) =>
                      componentLabels[k as keyof typeof componentLabels] ?? k,
                  )
                  .join(", ")}
                .
              </p>
            )}
            <p>{item.sourceVersion}</p>
            <Link to={`/careers/${item.careerId}`}>
              Tìm hiểu thêm
            </Link>
            {item.sourceUrl && <a href={item.sourceUrl} target="_blank" rel="noreferrer">Nguồn tham khảo của gợi ý</a>}
            <Link to={`${paths.careerProfile}?target=${encodeURIComponent(item.careerId)}`}>
              Chọn làm mục tiêu
            </Link>
            <Link className={styles.detailLink} to={`${paths.recommendation(run.id)}?careerId=${encodeURIComponent(item.careerId)}`}>Xem lý do gợi ý</Link>
            <details>
              <summary>Kỹ năng cần rèn khi tạo gợi ý</summary>
              <ul>
                {item.gaps.map((g) => (
                  <li key={g.skillId}>
                    {g.name ?? g.skillId}:{" "}
                    {g.current === null
                      ? "Chưa tự đánh giá"
                      : g.gap !== null && g.gap > 0
                        ? `${g.current.toFixed(1)} / mức tham khảo ${g.level.toFixed(1)} · cần rèn thêm ${g.gap.toFixed(1)}`
                        : `${g.current.toFixed(1)} / mức tham khảo ${g.level.toFixed(1)} · đã đạt mức tham khảo`}
                  </li>
                ))}
              </ul>
            </details>
          </SpotlightCard>
        ))}
      </div>}
    </>
  );
}
