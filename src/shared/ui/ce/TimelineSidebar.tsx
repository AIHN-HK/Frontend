import type { ReactNode } from 'react';
import { Link } from 'react-router';
import styles from './TimelineSidebar.module.css';

type Step = { id:string; title:string; description:string; status:'pending'|'active'|'completed'; to?:string };
export function TimelineSidebar({ steps, radar, radarTitle = 'Hồ sơ RIASEC của bạn', compact = false, title }: { steps: readonly Step[]; radar?: ReactNode; radarTitle?: string; compact?: boolean; title?: string }) {
  return <aside className={`${styles.sidebar} ${compact ? styles.compact : ''}`} aria-label="Tiến trình">
    {title && <h2 className={styles.heading}>{title}</h2>}
    <ol className={styles.track}>{steps.map(step => {
      const clickable = Boolean(step.to && step.status !== 'active');
      const content = <>
        <span className={styles.node} data-ce-node="" aria-hidden="true">{step.status === 'completed' ? '✓' : compact ? steps.indexOf(step) + 1 : step.status === 'active' ? '•' : ''}</span>
        <div className={styles.body}>
          <p className={styles.title}>{step.title}{clickable && <span className={styles.arrow} aria-hidden="true">→</span>}</p>
          <p className={styles.description}>{step.description}</p>
        </div>
      </>;
      return <li key={step.id} className={`${styles.step} ${styles[step.status]}`} aria-current={step.status === 'active' ? 'step' : undefined}>
        {clickable ? <Link className={styles.stepLink} to={step.to!}>{content}</Link> : content}
      </li>;
    })}</ol>
    {radar && <section className={styles.radar}><h2>{radarTitle}</h2>{radar}</section>}
  </aside>;
}
