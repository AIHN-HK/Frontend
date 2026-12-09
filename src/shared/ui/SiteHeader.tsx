import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { performRegisteredLogout, useAuthNotice } from '@/shared/session/auth-actions';
import { useCurrentUserAvatarQuery } from '@/shared/session/avatar';
import { session, useSession } from '@/shared/session/session';
import styles from './SiteHeader.module.css';

export type SiteHeaderVariant = 'public' | 'workspace';

const SITE_PATHS = {
  home: '/',
  about: '/about',
  login: '/login',
  dashboard: '/dashboard',
  careerProfile: '/career-profile',
  roadmap: '/roadmap',
  history: '/history',
  settings: '/settings',
  assessment: '/assessment',
  recommendations: '/recommendations',
  careers: '/careers',
  advisor: '/advisor',
  admin: '/admin',
} as const;

function getInitials(fullname?: string | null): string {
  const parts = (fullname ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AI';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

function HeaderAvatarImage({ image }: { image: Blob }) {
  const node = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const element = node.current;
    if (!element) return;
    const url = URL.createObjectURL(image);
    element.src = url;
    return () => {
      element.removeAttribute('src');
      URL.revokeObjectURL(url);
    };
  }, [image]);

  return <img ref={node} alt="" />;
}

function HeaderAvatar({ image, initials }: { image?: Blob | null; initials: string }) {
  if (image) {
    return (
      <span className={`${styles.avatar} ${styles.avatarPhoto}`} aria-hidden="true">
        <HeaderAvatarImage image={image} />
      </span>
    );
  }

  return (
    <span className={styles.avatar} aria-hidden="true">
      {initials}
    </span>
  );
}

export function SiteHeader({
  variant = 'public',
  brandTo,
  onLogout,
}: {
  variant?: SiteHeaderVariant;
  brandTo?: string;
  account?: ReactNode;
  onLogout?: () => Promise<void> | void;
}) {
  const { status, user } = useSession();
  const avatarQuery = useCurrentUserAvatarQuery();
  const authNotice = useAuthNotice();
  const isAuthenticated = status === 'authenticated';
  const isAdmin = isAuthenticated && user?.role === 'ADMIN';
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const accountTriggerRef = useRef<HTMLButtonElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const { key, pathname } = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    close();
    try {
      if (onLogout) {
        await onLogout();
        return;
      }
      if (!(await performRegisteredLogout())) {
        session.clear();
        void navigate(SITE_PATHS.login);
      }
    } catch {
      /* Auth controller notice reports unconfirmed server revocation. */
    }
  };

  useEffect(() => {
    const media = window.matchMedia('(min-width: 901px)');
    const close = () => {
      if (media.matches) setOpen(false);
    };
    media.addEventListener('change', close);
    return () => media.removeEventListener('change', close);
  }, []);

  useEffect(() => {
    if (!accountOpen) return;
    const firstItem = accountMenuRef.current?.querySelector<HTMLElement>('[role="menuitem"]');
    firstItem?.focus();
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        target &&
        !accountMenuRef.current?.contains(target) &&
        !accountTriggerRef.current?.contains(target)
      ) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [accountOpen]);

  const close = () => {
    setOpen(false);
    setAccountOpen(false);
  };

  const resolvedBrandTo = brandTo ?? SITE_PATHS.home;
  const workspacePath = isAdmin ? SITE_PATHS.admin : SITE_PATHS.dashboard;
  const workspaceLabel = isAdmin ? 'Quản trị' : 'Trang của tôi';

  const journeyNavItems = [
    { to: SITE_PATHS.assessment, label: 'Trắc nghiệm' },
    { to: SITE_PATHS.recommendations, label: 'Nghề phù hợp' },
    { to: SITE_PATHS.careerProfile, label: 'Chọn mục tiêu' },
    { to: SITE_PATHS.roadmap, label: 'Lộ trình' },
  ];

  const supportNavItems = [
    { to: SITE_PATHS.careers, label: 'Nghề nghiệp' },
    { to: SITE_PATHS.advisor, label: 'Hỏi AIHN' },
    ...(variant === 'public' ? [{ to: SITE_PATHS.about, label: 'Về AIHN' }] : []),
    ...(isAdmin ? [{ to: SITE_PATHS.admin, label: 'Quản trị' }] : []),
  ];

  const navItems = isAuthenticated
    ? [...journeyNavItems, ...supportNavItems]
    : variant === 'workspace'
      ? [
          { to: SITE_PATHS.assessment, label: 'Trắc nghiệm' },
          { to: SITE_PATHS.recommendations, label: 'Nghề phù hợp' },
          { to: SITE_PATHS.careers, label: 'Nghề nghiệp' },
          { to: SITE_PATHS.advisor, label: 'Hỏi AIHN' },
        ]
      : [
          { to: SITE_PATHS.careers, label: 'Nghề nghiệp' },
          { to: SITE_PATHS.about, label: 'Về AIHN' },
          { to: SITE_PATHS.advisor, label: 'Hỏi AIHN' },
        ];

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      accountMenuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
    );
    if (event.key === 'Escape') {
      event.preventDefault();
      setAccountOpen(false);
      accountTriggerRef.current?.focus();
      return;
    }
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(currentIndex + 1) % items.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    }
  };

  return (
    <header
      className={styles.header}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          close();
          opener.current?.focus();
        }
      }}
    >
      <div className={styles.container}>
        <Link
          to={resolvedBrandTo}
          className={styles.brand}
          aria-label="AIHN Career — Trang chủ"
          onClick={close}
        >
          aihn career<span aria-hidden="true">.</span>
        </Link>

        <nav className={styles.primary} aria-label="Điều hướng chính">
          {isAuthenticated ? (
            <>
              {journeyNavItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => (isActive ? styles.active : undefined)}
                >
                  {item.label}
                </NavLink>
              ))}
              <span className={styles.navDivider} aria-hidden="true" />
              {supportNavItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => (isActive ? styles.active : undefined)}
                >
                  {item.label}
                </NavLink>
              ))}
            </>
          ) : (
            navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => (isActive ? styles.active : undefined)}
              >
                {item.label}
              </NavLink>
            ))
          )}
        </nav>

        <div className={styles.actions}>
          {isAuthenticated ? (
            <div className={styles.accountMenuWrap}>
              <button
                ref={accountTriggerRef}
                type="button"
                className={styles.accountTrigger}
                aria-haspopup="menu"
                aria-expanded={accountOpen}
                aria-controls="site-account-menu"
                onClick={() => setAccountOpen((prev) => !prev)}
              >
                <HeaderAvatar image={avatarQuery.data} initials={getInitials(user?.fullname)} />
                <span className={styles.accountName}>{user?.fullname || 'Tài khoản'}</span>
                <span className={styles.chevron} aria-hidden="true">
                  ▾
                </span>
              </button>
              {accountOpen && (
                <div
                  ref={accountMenuRef}
                  id="site-account-menu"
                  role="menu"
                  className={styles.accountDropdown}
                  onKeyDown={handleMenuKeyDown}
                >
                  <Link
                    role="menuitem"
                    to={workspacePath}
                    aria-current={pathname === workspacePath ? 'page' : undefined}
                    onClick={close}
                  >
                    {workspaceLabel}
                  </Link>
                  <Link
                    role="menuitem"
                    to={SITE_PATHS.careerProfile}
                    aria-current={pathname === SITE_PATHS.careerProfile ? 'page' : undefined}
                    onClick={close}
                  >
                    Hồ sơ
                  </Link>
                  <Link
                    role="menuitem"
                    to={SITE_PATHS.roadmap}
                    aria-current={pathname === SITE_PATHS.roadmap ? 'page' : undefined}
                    onClick={close}
                  >
                    Lộ trình
                  </Link>
                  <Link
                    role="menuitem"
                    to={SITE_PATHS.history}
                    aria-current={pathname === SITE_PATHS.history ? 'page' : undefined}
                    onClick={close}
                  >
                    Lịch sử
                  </Link>
                  <Link
                    role="menuitem"
                    to={SITE_PATHS.settings}
                    aria-current={pathname === SITE_PATHS.settings ? 'page' : undefined}
                    onClick={close}
                  >
                    Cài đặt
                  </Link>
                  <button
                    role="menuitem"
                    type="button"
                    className={styles.logoutMenuItem}
                    onClick={() => {
                      void handleLogout();
                    }}
                  >
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to={SITE_PATHS.login} className={styles.loginLink} onClick={close}>
                Đăng nhập
              </Link>
              <Link to={SITE_PATHS.assessment} className={styles.ctaBtn} onClick={close}>
                Làm trắc nghiệm ↗
              </Link>
            </>
          )}
          <button
            ref={opener}
            type="button"
            className={styles.toggle}
            aria-label={open ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={open}
            aria-controls="site-mobile-navigation"
            onClick={() => setOpen((value) => !value)}
          >
            ☰
          </button>
        </div>
      </div>

      {open && (
        <nav
          key={key}
          id="site-mobile-navigation"
          className={styles.menu}
          aria-label="Điều hướng di động"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? styles.active : undefined)}
              onClick={close}
            >
              {item.label}
            </NavLink>
          ))}
          {isAuthenticated ? (
            <>
              <div className={styles.mobileAccountHeader}>
                <HeaderAvatar image={avatarQuery.data} initials={getInitials(user?.fullname)} />
                <span>{user?.fullname || 'Tài khoản'}</span>
              </div>
              {!navItems.some((item) => item.to === workspacePath) && (
                <Link
                  to={workspacePath}
                  aria-current={pathname === workspacePath ? 'page' : undefined}
                  onClick={close}
                >
                  {workspaceLabel}
                </Link>
              )}
              <Link
                to={SITE_PATHS.careerProfile}
                aria-current={pathname === SITE_PATHS.careerProfile ? 'page' : undefined}
                onClick={close}
              >
                Hồ sơ
              </Link>
              {!navItems.some((item) => item.to === SITE_PATHS.roadmap) && (
                <Link
                  to={SITE_PATHS.roadmap}
                  aria-current={pathname === SITE_PATHS.roadmap ? 'page' : undefined}
                  onClick={close}
                >
                  Lộ trình
                </Link>
              )}
              <Link
                to={SITE_PATHS.history}
                aria-current={pathname === SITE_PATHS.history ? 'page' : undefined}
                onClick={close}
              >
                Lịch sử
              </Link>
              <Link
                to={SITE_PATHS.settings}
                aria-current={pathname === SITE_PATHS.settings ? 'page' : undefined}
                onClick={close}
              >
                Cài đặt
              </Link>
              <button
                type="button"
                className={styles.mobileLogoutBtn}
                onClick={() => {
                  void handleLogout();
                }}
              >
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link to={SITE_PATHS.assessment} onClick={close}>
                Làm trắc nghiệm
              </Link>
              <Link to={SITE_PATHS.login} onClick={close}>
                Đăng nhập
              </Link>
            </>
          )}
        </nav>
      )}
      {authNotice && (
        <p className={styles.authNotice} role="alert">
          {authNotice}
        </p>
      )}
    </header>
  );
}
