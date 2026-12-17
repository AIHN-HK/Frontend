import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, Outlet, useLocation, useOutletContext } from 'react-router';
import { paths } from '@/routes/paths';
import { Button } from '@/shared/ui/Button';
import { Drawer } from '@/shared/ui/Drawer';
import { Icon } from '@/shared/ui/Icon';
import { BrandDoodleIcon } from '@/shared/ui/craft/AiBadgeMark';
import { adminNavigation } from './navigation';
import '@/shared/styles/admin.css';

const groups = [...new Set(adminNavigation.map((item) => item.group))];

function AdminBrand() {
  return (
    <Link className="adm-brand" to={paths.home} aria-label="AIHN Quản trị, về trang chủ">
      <BrandDoodleIcon />
      <strong>AIHN</strong>
      <span aria-hidden="true">×</span>
      <span>Quản trị</span>
    </Link>
  );
}

function AdminNavigation({ onNavigate }: { onNavigate?: () => void }) {
  const { pathname } = useLocation();
  return (
    <nav className="adm-nav" aria-label="Điều hướng quản trị">
      {groups.map((group) => (
        <div className="adm-nav-group" key={group}>
          {group && <p>{group}</p>}
          {adminNavigation
            .filter((item) => item.group === group)
            .map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={onNavigate}
                aria-current={item.isActive(pathname) ? 'page' : undefined}
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </Link>
            ))}
        </div>
      ))}
    </nav>
  );
}

export function AdminLayout() {
  const context = useOutletContext<{ account?: ReactNode } | null>();
  const { pathname } = useLocation();
  // The menu belongs to the page it was opened on, so any navigation closes it.
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuOpen = menuPath === pathname;
  useEffect(() => {
    // Same width as the sidebar breakpoint in admin.css.
    const desktop = window.matchMedia('(min-width: 901px)');
    const close = () => {
      if (desktop.matches) setMenuPath(null);
    };
    desktop.addEventListener('change', close);
    return () => desktop.removeEventListener('change', close);
  }, []);
  return (
    <div className="admin-theme adm-shell" data-testid="workspace-shell">
      <a className="skip-link" href="#main-content">
        Bỏ qua điều hướng
      </a>
      <header className="adm-topbar">
        <AdminBrand />
        <Button
          variant="ghost"
          aria-label="Mở menu quản trị"
          aria-expanded={menuOpen}
          onClick={() => setMenuPath(pathname)}
        >
          <Icon name="menu" />
        </Button>
      </header>
      <aside className="adm-sidebar" data-testid="workspace-sidebar">
        <AdminBrand />
        <AdminNavigation />
        {context?.account}
      </aside>
      <main id="main-content" className="adm-main" tabIndex={-1}>
        <Outlet />
      </main>
      <Drawer
        open={menuOpen}
        onOpenChange={(open) => setMenuPath(open ? pathname : null)}
        title="Điều hướng"
        className="admin-theme"
      >
        {menuOpen && (
          <>
            <AdminNavigation onNavigate={() => setMenuPath(null)} />
            {context?.account}
          </>
        )}
      </Drawer>
    </div>
  );
}
