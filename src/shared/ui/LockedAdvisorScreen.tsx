import { Link } from 'react-router';
import { IsometricCompassArt } from './craft/IsometricCompassArt';
import styles from './LockedAdvisorScreen.module.css';

export function LockedAdvisorScreen({
  assessmentPath = '/assessment',
  homePath = '/',
  imageSrc,
}: {
  assessmentPath?: string;
  homePath?: string;
  imageSrc?: string;
}) {
  return (
    <section className={styles.shell} aria-labelledby="locked-advisor-title">
      <div className={styles.card}>
        <div className={styles.objectWrap} aria-hidden="true">
          {imageSrc ? <img src={imageSrc} alt="" /> : <IsometricCompassArt />}
        </div>
        <span className={styles.badge}>
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
            <rect x="3.2" y="7.2" width="9.6" height="6.6" rx="1.8" stroke="currentColor" strokeWidth="1.4" />
            <path d="M5.4 7.2V5.3C5.4 3.9 6.5 2.8 8 2.8C9.5 2.8 10.6 3.9 10.6 5.3V7.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          HOLLAND RIASEC · 36 CÂU
        </span>
        <h1 id="locked-advisor-title" className={styles.title}>
          Làm trắc nghiệm Holland trước nhé
        </h1>
        <p className={styles.desc}>
          AIHN cần kết quả 6 nhóm sở thích của bạn làm điểm tựa để trò chuyện đúng trọng tâm và gợi mở ngành học phù hợp với riêng bạn.
        </p>
        <Link to={assessmentPath} className={styles.cta}>
          Làm trắc nghiệm Holland →
        </Link>
        <Link to={homePath} className={styles.metaLink}>
          Về trang chủ
        </Link>
      </div>
    </section>
  );
}
