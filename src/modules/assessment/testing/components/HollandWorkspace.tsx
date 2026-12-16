import type { ReactNode } from 'react';
import styles from './HollandWorkspace.module.css';

export function HollandWorkspace({
  children,
}: {
  children: ReactNode;
  radar?: ReactNode;
  started?: boolean;
  stage?: 'test' | 'processing' | 'complete';
}) {
  return (
    <div className={styles.workspace}>
      <div className={styles.inner}>{children}</div>
    </div>
  );
}
