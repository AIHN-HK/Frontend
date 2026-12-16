import { formatVietnamDateTime } from '@/shared/format/vietnam-time';
import type { CSSProperties } from 'react';
import { Button } from 'antd';
import { Link, useParams } from 'react-router';
import { paths } from '@/routes/paths';
import { ApiError } from '@/shared/api/api-error';
import { AsyncState } from '@/shared/ui/AsyncState';
import { CountUp } from '@/shared/ui/CountUp';
import { RadarChart } from '@/shared/ui/ce/RadarChart';
import { RiasecBar } from '@/shared/ui/ce/RiasecBar';
import swatchR from '@/assets/craft/swatch-r.jpg';
import swatchI from '@/assets/craft/swatch-i.jpg';
import swatchA from '@/assets/craft/swatch-a.jpg';
import swatchS from '@/assets/craft/swatch-s.jpg';
import swatchE from '@/assets/craft/swatch-e.jpg';
import swatchC from '@/assets/craft/swatch-c.jpg';
import {
  useAssessmentAnalysisQuery,
  useAssessmentNormalizationQuery,
  useAssessmentResultQuery,
} from '../../queries/assessment.queries';
import { riasecCodes } from '../../model/assessment.types';
import type { AssessmentAnalysisItem, RiasecCode } from '../../model/assessment.types';
import { formatAttemptLabel, parseAttemptId, riasecGroups } from '../model/result.model';
import { useResultEntrance } from '../components/useResultEntrance';
import styles from './AssessmentResultPage.module.css';

const SWATCH_IMAGES: Record<RiasecCode, string> = {
  R: swatchR,
  I: swatchI,
  A: swatchA,
  S: swatchS,
  E: swatchE,
  C: swatchC,
};

const trait = (code: RiasecCode): CSSProperties =>
  ({
    '--trait': `var(--ce-${code.toLowerCase()})`,
    '--trait-surface': `var(--ce-${code.toLowerCase()}-subtle)`,
    '--trait-border': `var(--ce-${code.toLowerCase()}-border)`,
  }) as CSSProperties;

function AnalysisCard({ item, code }: { item: AssessmentAnalysisItem; code?: RiasecCode }) {
  return (
    <article className={styles.analysisCard} style={code ? trait(code) : undefined} data-result-enter="">
      <h3>{item.title}</h3>
      {item.description && <p>{item.description}</p>}
      {([
        { key: 'personality', label: 'Đặc điểm' },
        { key: 'strengths', label: 'Thế mạnh' },
        { key: 'weaknesses', label: 'Điều nên cân nhắc' },
      ] as const).map((section) => (
        <section key={section.key}>
          <h4>{section.label}</h4>
          {item[section.key].length ? (
            <ul>
              {item[section.key].map((text, index) => (
                <li key={index}>{text}</li>
              ))}
            </ul>
          ) : (
            <p>Chưa có phần này.</p>
          )}
        </section>
      ))}
    </article>
  );
}

export function AssessmentResultPage() {
  const { attemptId: rawId } = useParams(),
    attemptId = parseAttemptId(rawId);
  const result = useAssessmentResultQuery(attemptId),
    ready = result.isSuccess ? result.data : undefined;
  const snapshot = useAssessmentNormalizationQuery(ready),
    analysis = useAssessmentAnalysisQuery(ready?.attemptId ?? null);
  const root = useResultEntrance(ready?.attemptId);
  const back = (
    <Link className={styles.link} to={paths.assessment}>
      Về trang trắc nghiệm
    </Link>
  );
  if (attemptId === null) {
    return (
      <div className={styles.state}>
        <AsyncState
          state="error"
          title="Đường dẫn kết quả chưa đúng"
          description="Kiểm tra đường dẫn hoặc mở kết quả từ trang trắc nghiệm."
          action={back}
        />
      </div>
    );
  }
  if (result.isPending) {
    return (
      <div className={styles.state}>
        <AsyncState state="loading" title="Đang tải kết quả…" />
      </div>
    );
  }
  if (result.isError || !ready) {
    const missing = result.error instanceof ApiError && (result.error.status === 403 || result.error.status === 404);
    return (
      <div className={styles.state}>
        <AsyncState
          state="error"
          title={missing ? 'Không tìm thấy kết quả' : 'Chưa tải được kết quả'}
          description={missing ? 'Kết quả chưa có hoặc không thuộc tài khoản này.' : 'Chưa đọc được kết quả. Bạn thử lại nhé.'}
          action={
            <>
              {back}
              <Button onClick={() => void result.refetch()}>Thử lại kết quả</Button>
            </>
          }
        />
      </div>
    );
  }
  const normalization = snapshot.isSuccess ? snapshot.data : undefined;
  const dominant = ready.topCode.split('') as RiasecCode[];
  const items = analysis.isSuccess ? analysis.data.items : [];
  const cases = items.filter((item) => !riasecCodes.some((code) => code === item.code));
  const chart = normalization ? <RadarChart values={normalization.percentages} /> : undefined;

  return (
    <div className={`assessment-result-page ${styles.page}`} data-ce-page="result" ref={root}>
      <div className={styles.content}>
        <div className={styles.confirmed}>✓ Bài trắc nghiệm đã lưu vào tài khoản</div>

        <section className={styles.heroCard} data-result-enter="">
          <p className={styles['ar-topcode-label']}>Kết quả sở thích Holland</p>
          <div className={styles['ar-topcode-trio']}>
            {dominant.map((code) => (
              <div key={code} className={styles.swatchBadge} data-result-item="">
                <span className={styles.swatchCircle}>
                  <img src={SWATCH_IMAGES[code]} alt={riasecGroups[code].name} />
                </span>
                <strong>{code}</strong>
                <small>{riasecGroups[code].name}</small>
              </div>
            ))}
          </div>
          <h1 className={styles['ar-archetype-title']}>TopCode: {ready.topCode}</h1>
          <p className={styles['ar-archetype-desc']}>
            Kết quả của {formatAttemptLabel(ready.attemptId, ready.attemptNumber, true)}. Các lựa chọn Có phản ánh những hoạt động bạn hứng thú, làm điểm tựa để trò chuyện cùng AIHN.
          </p>
          <div className={styles.metadata}>
            {normalization && <span>{normalization.totalQuestions} câu hỏi</span>}
            {analysis.isSuccess && <span>Hoàn thành {formatVietnamDateTime(analysis.data.finishAt)}</span>}
          </div>
        </section>

        <section className={styles.scoresCard} aria-label="Sáu nhóm sở thích" data-result-enter="">
          <div className={styles['ar-scores-section']}>
            <h2 className={styles['ar-section-title']}>Điểm sáu nhóm Holland</h2>
            <div className={styles['ar-score-list']}>
              {riasecCodes.map((code) => {
                const percentage = normalization?.percentages[code] ?? null;
                const label = normalization
                  ? percentage === null
                    ? 'Không có câu hỏi'
                    : `${Math.round(percentage)}% · ${ready.scores[code]}/${normalization.counts[code]} câu Có`
                  : `${ready.scores[code]} điểm`;
                const content = normalization ? (
                  percentage === null ? (
                    label
                  ) : (
                    <>
                      <CountUp value={Math.round(percentage)} suffix="%" /> · {ready.scores[code]}/
                      {normalization.counts[code]} câu Có
                    </>
                  )
                ) : (
                  <CountUp value={ready.scores[code]} suffix=" điểm" />
                );
                return (
                  <RiasecBar
                    key={code}
                    code={code}
                    label={`${riasecGroups[code].name} (${riasecGroups[code].english})`}
                    percentage={percentage}
                    valueLabel={label}
                    valueContent={content}
                  />
                );
              })}
            </div>
          </div>

          <div className={styles.radarWrap}>
            {chart ? (
              chart
            ) : snapshot.isPending ? (
              <p role="status">Đang vẽ biểu đồ…</p>
            ) : (
              <div>
                <p>Chưa hiển thị được biểu đồ.</p>
                <Button onClick={() => void snapshot.refetch()}>Tải lại</Button>
              </div>
            )}
          </div>
        </section>

        <section className={styles.analysis}>
          <h2>{cases.length ? 'Góc nhìn từ bài làm' : 'Các nhóm sở thích nổi bật'}</h2>
          {items.length > 0 && <p className={styles.meta}>Phân tích sở thích cá nhân — hãy hỏi AIHN để đối chiếu sâu hơn.</p>}
          {analysis.isPending ? (
            <p role="status">Đang tải phần diễn giải…</p>
          ) : analysis.isError ? (
            <div className={styles.inlineState}>
              <p>Chưa tải được phần diễn giải.</p>
              <Button onClick={() => void analysis.refetch()}>Tải lại phần diễn giải</Button>
            </div>
          ) : items.length === 0 ? (
            <div className={styles.inlineState}>
              <p>Chưa có phần diễn giải cho bài này.</p>
            </div>
          ) : (
            <div className={styles.analysisGrid}>
              {cases.length
                ? cases.map((item) => <AnalysisCard key={item.code} item={item} />)
                : dominant.map((code) => {
                    const item = items.find((entry) => entry.code === code);
                    return item ? (
                      <AnalysisCard key={code} item={item} code={code} />
                    ) : (
                      <article key={code} className={styles.analysisCard}>
                        <h3>
                          {riasecGroups[code].name} ({code})
                        </h3>
                        <p>Chưa có nội dung phân tích cho nhóm {code}.</p>
                      </article>
                    );
                  })}
            </div>
          )}
        </section>

        <section className={styles.navyBridge} data-result-enter="">
          <span className={styles.navyBridgePill}>Bước chính tiếp theo</span>
          <h2>Hỏi AIHN về kết quả {ready.topCode}</h2>
          <p>
            Con số chỉ thực sự có nghĩa khi đặt cạnh câu chuyện và hoàn cảnh của bạn. Vào phòng trò chuyện cùng AIHN để hiểu rõ điểm mạnh, tổ hợp môn và hướng ngành phù hợp.
          </p>
          <div className={styles.bridgeActions}>
            <Link className={styles.bridgePrimary} to={paths.advisor}>
              Trò chuyện với AIHN →
            </Link>
            <Link className={styles.bridgeSecondary} to={paths.careers}>
              Tra cứu 923 nghề
            </Link>
          </div>
        </section>

        <div className={styles.actions}>
          <Button onClick={() => window.print()}>In / lưu PDF</Button>
          {back}
          <Link className={styles.link} to={paths.home}>
            Về trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}
