import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { paths } from '@/routes/paths';
import { useSession } from '@/shared/session/session';
import styles from '../pages/HomePage.module.css';

export function HomeNavigation() {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const { status, user } = useSession();
  const isAuthenticated = status === 'authenticated';
  const workspacePath = user?.role === 'ADMIN' ? paths.admin : paths.dashboard;
  const workspaceLabel = user?.role === 'ADMIN' ? 'Quản trị' : 'Trang của tôi';

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 901px)');
    const closeOnResize = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener('change', closeOnResize);
    return () => desktop.removeEventListener('change', closeOnResize);
  }, []);

  const close = () => setOpen(false);

  return (
    <header
      className={styles['aihn-header']}
      data-home-header=""
      onKeyDown={event => {
        if (event.key === 'Escape' && open) {
          close();
          opener.current?.focus();
        }
      }}
    >
      <Link to={paths.home} className={styles['aihn-nav-brand']} aria-label="AIHN Career — Trang chủ" onClick={close}>
        aihn career<span>.</span>
      </Link>

      <nav aria-label="Điều hướng chính" className={styles.desktopNavigation}>
        <ul className={styles['aihn-nav-links']}>
          <li><Link to={paths.assessment} className={styles['nav-link']}>Trắc nghiệm</Link></li>
          <li><Link to={paths.careers} className={styles['nav-link']}>Nghề nghiệp</Link></li>
          <li><Link to={paths.about} className={styles['nav-link']}>Về AIHN</Link></li>
          <li><Link to={paths.advisor} className={styles['nav-link']}>Hỏi AIHN</Link></li>
        </ul>
      </nav>

      <div className={styles['aihn-nav-actions']}>
        {isAuthenticated ? (
          <Link to={workspacePath} className={styles['workspace-link']} onClick={close}>{workspaceLabel}</Link>
        ) : (
          <Link to={paths.login} className={styles['nav-link-login']} onClick={close}>Đăng nhập</Link>
        )}
        <Link to={paths.assessment} className={styles['btn-nav-cta']} onClick={close}>Bắt đầu ↗</Link>
        <button
          ref={opener}
          type="button"
          className={styles.menuTrigger}
          aria-label={open ? 'Đóng menu' : 'Mở menu'}
          aria-expanded={open}
          aria-controls="home-mobile-navigation"
          onClick={() => setOpen(value => !value)}
        >
          ☰
        </button>
      </div>

      <nav id="home-mobile-navigation" className={styles.mobileNavigation} aria-label="Điều hướng di động" hidden={!open} key={location.pathname}>
        <Link to={paths.assessment} onClick={close}>Trắc nghiệm</Link>
        <Link to={paths.careers} onClick={close}>Nghề nghiệp</Link>
        <Link to={paths.about} onClick={close}>Về AIHN</Link>
        <Link to={paths.advisor} onClick={close}>Hỏi AIHN</Link>
        {isAuthenticated ? (
          <Link to={workspacePath} onClick={close}>{workspaceLabel}</Link>
        ) : (
          <Link to={paths.login} onClick={close}>Đăng nhập</Link>
        )}
      </nav>
    </header>
  );
}
