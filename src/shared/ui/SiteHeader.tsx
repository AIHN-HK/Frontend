import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { performRegisteredLogout, useAuthNotice } from '@/shared/session/auth-actions';
import { useCurrentUserAvatarQuery } from '@/shared/session/avatar';
import { session, useSession } from '@/shared/session/session';
import { BrandDoodleIcon } from './craft/AiBadgeMark';
import styles from './SiteHeader.module.css';

export type SiteHeaderVariant = 'public' | 'workspace';

const SITE_PATHS = {
  home: '/',
  login: '/login',
  signup: '/signup',
  assessment: '/assessment',
  advisor: '/advisor',
  careers: '/careers',
  settings: '/settings',
  admin: '/admin',
} as const;

function resolvePageContext(pathname: string, explicit?: string): string {
  if (explicit) return explicit;
  if (pathname.startsWith('/assessment')) return 'Trắc nghiệm Holland';
  if (pathname.startsWith('/advisor')) return 'Trò chuyện AIHN';
  if (pathname.startsWith('/careers')) return 'Tra cứu nghề';
  if (pathname.startsWith('/settings')) return 'Cài đặt';
  return 'Hướng nghiệp';
}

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

function LockGlyph() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={styles.lockGlyph}
      aria-label="Cần làm Holland trước"
    >
      <rect x="3.2" y="7.2" width="9.6" height="6.6" rx="1.8" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5.4 7.2V5.3C5.4 3.9 6.5 2.8 8 2.8C9.5 2.8 10.6 3.9 10.6 5.3V7.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function SiteHeader({
  brandTo,
  onLogout,
  advisorLocked = false,
  pageContext,
}: {
  variant?: SiteHeaderVariant;
  brandTo?: string;
  account?: ReactNode;
  onLogout?: () => Promise<void> | void;
  advisorLocked?: boolean;
  pageContext?: string;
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

  const close = () => {
    setOpen(false);
    setAccountOpen(false);
  };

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
    const onResize = () => {
      if (media.matches) setOpen(false);
    };
    media.addEventListener('change', onResize);
    return () => media.removeEventListener('change', onResize);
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

  const resolvedBrandTo = brandTo ?? SITE_PATHS.home;
  const contextLabel = resolvePageContext(pathname, pageContext);

  const navItems = [
    { to: SITE_PATHS.assessment, label: 'Trắc nghiệm', locked: false },
    { to: SITE_PATHS.advisor, label: 'Trò chuyện AI', locked: isAuthenticated && advisorLocked },
    { to: SITE_PATHS.careers, label: 'Tra cứu nghề', locked: false },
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
      className={`${styles.headerWrap} ${!isAuthenticated ? styles.guestWrap : ''}`}
      data-home-header=""
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          close();
          opener.current?.focus();
        }
      }}
    >
      <div className={styles.pill}>
        <Link
          to={resolvedBrandTo}
          className={styles.brand}
          aria-label="AIHN Career — Trang chủ"
          onClick={close}
        >
          <BrandDoodleIcon className={styles.brandIcon} />
          <span className={styles.brandName}>AIHN</span>
          <span className={styles.brandTimes} aria-hidden="true">×</span>
          <span className={styles.brandContext}>{contextLabel}</span>
        </Link>

        {isAuthenticated && (
          <nav className={styles.primary} aria-label="Điều hướng chính">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => (isActive ? styles.active : undefined)}
              >
                <span>{item.label}</span>
                {item.locked && <LockGlyph />}
              </NavLink>
            ))}
          </nav>
        )}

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
                    to={SITE_PATHS.settings}
                    aria-current={pathname === SITE_PATHS.settings ? 'page' : undefined}
                    onClick={close}
                  >
                    Cài đặt
                  </Link>
                  {isAdmin && (
                    <Link
                      role="menuitem"
                      to={SITE_PATHS.admin}
                      aria-current={pathname.startsWith(SITE_PATHS.admin) ? 'page' : undefined}
                      onClick={close}
                    >
                      Quản trị
                    </Link>
                  )}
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
              <Link to={SITE_PATHS.signup} className={styles.ctaBtn} onClick={close}>
                Đăng ký
              </Link>
            </>
          )}
          {isAuthenticated && (
            <button
              ref={opener}
              type="button"
              className={styles.toggle}
              aria-label={open ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={open}
              aria-controls="site-mobile-navigation"
              onClick={() => setOpen((value) => !value)}
            >
              {open ? '✕' : '☰'}
            </button>
          )}
        </div>
      </div>

      {isAuthenticated && open && (
        <nav
          key={key}
          id="site-mobile-navigation"
          className={styles.menu}
          aria-label="Điều hướng di động"
        >
          <NavLink
            to={SITE_PATHS.home}
            end
            className={({ isActive }) => (isActive ? styles.active : undefined)}
            onClick={close}
          >
            <span>Trang chủ</span>
          </NavLink>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? styles.active : undefined)}
              onClick={close}
            >
              <span>{item.label}</span>
              {item.locked && <LockGlyph />}
            </NavLink>
          ))}
          {isAuthenticated ? (
            <>
              <div className={styles.mobileAccountHeader}>
                <HeaderAvatar image={avatarQuery.data} initials={getInitials(user?.fullname)} />
                <span>{user?.fullname || 'Tài khoản'}</span>
              </div>
              <Link
                to={SITE_PATHS.settings}
                aria-current={pathname === SITE_PATHS.settings ? 'page' : undefined}
                onClick={close}
              >
                Cài đặt
              </Link>
              {isAdmin && (
                <Link
                  to={SITE_PATHS.admin}
                  aria-current={pathname.startsWith(SITE_PATHS.admin) ? 'page' : undefined}
                  onClick={close}
                >
                  Quản trị
                </Link>
              )}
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
              <Link to={SITE_PATHS.login} onClick={close}>
                Đăng nhập
              </Link>
              <Link to={SITE_PATHS.signup} onClick={close}>
                Đăng ký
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
