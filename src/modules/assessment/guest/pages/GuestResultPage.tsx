import { useSyncExternalStore } from 'react';
import { Link } from 'react-router';
import { paths } from '@/routes/paths';
import { CountUp } from '@/shared/ui/CountUp';
import { RadarChart } from '@/shared/ui/ce/RadarChart';
import { RiasecBar } from '@/shared/ui/ce/RiasecBar';
import swatchR from '@/assets/craft/swatch-r.jpg';
import swatchI from '@/assets/craft/swatch-i.jpg';
import swatchA from '@/assets/craft/swatch-a.jpg';
import swatchS from '@/assets/craft/swatch-s.jpg';
import swatchE from '@/assets/craft/swatch-e.jpg';
import swatchC from '@/assets/craft/swatch-c.jpg';
import { riasecCodes } from '../../model/assessment.types';
import type { RiasecCode } from '../../model/assessment.types';
import { normalizeAssessmentSnapshot, riasecGroups } from '../../results/model/result.model';
import { guestAssessmentStore } from '../model/guest-assessment';
import { useGuestExpiry } from '../model/useGuestExpiry';
import { useResultEntrance } from '../../results/components/useResultEntrance';
import styles from '../../results/pages/AssessmentResultPage.module.css';

const SWATCH_IMAGES: Record<RiasecCode, string> = {
  R: swatchR,
  I: swatchI,
  A: swatchA,
  S: swatchS,
  E: swatchE,
  C: swatchC,
};

export function GuestResultPage() {
  const draft = useSyncExternalStore(guestAssessmentStore.subscribe, guestAssessmentStore.read);
  const result = draft?.result;
  const root = useResultEntrance(result?.id);
  const expired = useGuestExpiry(result?.expiresAt);

  if (!result) {
    return (
      <div className={styles.page}>
        <div className={styles.content}>
          <section className={styles.heroCard}>
            <h1>Chưa có kết quả trong tab này</h1>
            <p className={styles['ar-archetype-desc']}>
              Bài chưa lưu vào tài khoản. Đóng tab hoặc xóa dữ liệu trình duyệt có thể làm mất bài.
            </p>
            <div className={styles.actions}>
              <Link className={styles.link} to={paths.assessment}>
                Làm trắc nghiệm Holland →
              </Link>
            </div>
          </section>
        </div>
      </div>
    );
  }

  const normalization = normalizeAssessmentSnapshot(result.scores, result.snapshot);
  const dominant = riasecCodes
    .filter((code) => result.topCode.includes(code))
    .sort((a, b) => result.topCode.indexOf(a) - result.topCode.indexOf(b));
  const claimReturnTo = encodeURIComponent(`${paths.guestAssessmentClaim}?target=advisor`);
  const loginToAsk = `${paths.login}?returnTo=${claimReturnTo}`;
  const signupToAsk = `${paths.signup}?returnTo=${claimReturnTo}`;

  return (
    <div className={`assessment-result-page ${styles.page}`} ref={root}>
      <div className={styles.content}>
        <div className={styles.confirmed}>✓ Bài trắc nghiệm tạm · Lưu 24h trong tab</div>

        <section className={styles.heroCard} data-result-enter="">
          <p className={styles['ar-topcode-label']}>Kết quả Holland tạm thời</p>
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
          <h1 className={styles['ar-archetype-title']}>TopCode: {result.topCode}</h1>
          <p className={styles['ar-archetype-desc']}>
            {normalization.totalQuestions} câu hỏi · Kết quả này đang giữ tạm trên trình duyệt, chưa lưu vào tài khoản.
          </p>
        </section>

        <section className={styles.scoresCard} aria-label="Sáu nhóm sở thích" data-result-enter="">
          <div className={styles['ar-scores-section']}>
            <h2 className={styles['ar-section-title']}>Điểm sáu nhóm Holland</h2>
            <div className={styles['ar-score-list']}>
              {riasecCodes.map((code) => (
                <RiasecBar
                  key={code}
                  code={code}
                  label={`${code} · ${riasecGroups[code].name}`}
                  percentage={normalization.percentages[code]}
                  valueLabel={`${result.scores[code]}/${normalization.counts[code]} câu Có`}
                  valueContent={
                    <>
                      <CountUp value={result.scores[code]} />/{normalization.counts[code]} câu Có
                    </>
                  }
                />
              ))}
            </div>
          </div>

          <div className={styles.radarWrap}>
            <RadarChart values={normalization.percentages} />
          </div>
        </section>

        <section className={styles.analysis}>
          <h2>Đọc kết quả</h2>
          {result.analysis.length ? (
            <div
              className={styles.analysisGrid}
              style={result.analysis.length === 1 ? { gridTemplateColumns: 'minmax(0, 1fr)' } : undefined}
            >
              {result.analysis.map((item) => (
                <article className={styles.analysisCard} key={item.code}>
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
                          {item[section.key].map((value, index) => (
                            <li key={index}>{value}</li>
                          ))}
                        </ul>
                      ) : (
                        <p>Chưa có phần này.</p>
                      )}
                    </section>
                  ))}
                </article>
              ))}
            </div>
          ) : (
            <p>Chưa có phần diễn giải. Bạn vẫn xem được điểm sáu nhóm.</p>
          )}
        </section>

        <section className={styles.navyBridge} data-result-enter="">
          <span className={styles.navyBridgePill}>Lưu kết quả &amp; trò chuyện ngay</span>
          <h2>Hỏi AIHN về mã {result.topCode}</h2>
          <p>
            Đăng nhập hoặc tạo tài khoản để giữ kết quả Holland này và bước thẳng vào phòng trò chuyện cùng cố vấn AIHN — không cần làm lại bài.
          </p>
          <div className={styles.bridgeActions}>
            <Link className={styles.bridgePrimary} to={loginToAsk}>
              Đăng nhập để hỏi AIHN →
            </Link>
            <Link className={styles.bridgeSecondary} to={signupToAsk}>
              Tạo tài khoản mới
            </Link>
          </div>
        </section>

        <div className={styles.actions}>
          <Link className={styles.link} to={paths.assessment}>
            Về bài Holland
          </Link>
          <Link className={styles.link} to={paths.careers}>
            Tra cứu nghề
          </Link>
        </div>

        <p className={styles.guestFootnote}>
          {expired
            ? 'Đã quá hạn lưu bài tự động. Bạn vẫn đọc được kết quả ở đây.'
            : 'Kết quả tạm được giữ trong tab này tối đa 24 giờ kể từ lúc bắt đầu bài.'}
        </p>
      </div>
    </div>
  );
}
