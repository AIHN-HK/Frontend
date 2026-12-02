import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useSession } from '@/shared/session/session';
import { paths } from '@/routes/paths';
import { studentNavigation } from '../navigation';
import styles from './AppHeader.module.css';

export function AppHeader({ account, brandTo = paths.dashboard }: { account?: ReactNode; brandTo?: string }) {
  const { status, user } = useSession();
  const isAdmin = status === 'authenticated' && user?.role === 'ADMIN';
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const { key } = useLocation();
  useEffect(() => {
    const media = matchMedia('(min-width: 1025px)');
    const close = () => setOpen(false);
    media.addEventListener('change', close);
    return () => media.removeEventListener('change', close);
  }, []);
  const primaryPaths: readonly string[] = [paths.assessment, paths.recommendations, paths.careers, paths.advisor];
  const navigation = status === 'authenticated'
    ? studentNavigation
    : studentNavigation.filter(item => item.path === paths.assessment || item.path === paths.careers);
  const primary = navigation.filter(item => primaryPaths.includes(item.path));
  return <header className={styles.header} onKeyDown={event => {
    if (event.key === 'Escape' && open) { setOpen(false); opener.current?.focus(); }
  }}>
    <div className={styles.container}>
      <Link to={brandTo} className={styles.brand} aria-label={brandTo === paths.home ? 'AIHN Career · Trang chủ' : 'AIHN Career · Trang của tôi'}>
        aihn career<span aria-hidden="true">.</span>
      </Link>
      <nav className={styles.primary} aria-label="Điều hướng AIHN">
        {primary.map(item => <NavLink key={item.path} to={item.path} className={({ isActive }) => isActive ? styles.active : undefined}>{item.label}</NavLink>)}
        {isAdmin && <NavLink to={paths.admin} className={({ isActive }) => isActive ? styles.active : undefined}>Quản trị</NavLink>}
      </nav>
      <div className={styles.actions}>
        {account}
        <button ref={opener} className={styles.toggle} type="button" aria-label={open ? 'Đóng menu phụ' : 'Mở menu phụ'} aria-expanded={open} aria-controls="career-navigation" onClick={() => setOpen(value => !value)}>☰</button>
      </div>
    </div>
    {open && <nav key={key} id="career-navigation" className={styles.menu} aria-label="Điều hướng bổ sung">{isAdmin && <NavLink to={paths.admin} onClick={() => setOpen(false)}>Quản trị</NavLink>}{navigation.map(item => <NavLink key={item.path} to={item.path} onClick={() => setOpen(false)}>{item.label}</NavLink>)}</nav>}
  </header>;
}
