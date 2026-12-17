import { Link, Outlet } from 'react-router';
import { paths } from '@/routes/paths';
import { SiteHeader } from '@/shared/ui/SiteHeader';
import './public.css';

export function PublicLayout() {
  return (
    <div className="public-shell">
      <a className="skip-link" href="#main-content">Bỏ qua điều hướng</a>
      <SiteHeader variant="public" />
      <main id="main-content" className="public-content" tabIndex={-1} style={{ paddingTop: '92px' }}>
        <Outlet />
      </main>
      <footer className="home-footer">
        <div className="home-footer-inner">
          <div className="home-footer-brand">
            <span className="brand-logo-icon" aria-hidden="true">AI</span>
            <strong>AIHN Career</strong>
          </div>
          <p>© 2026 AIHN. Cùng bạn hiểu mình và chọn nghề.</p>
          <Link to={paths.home}>Về trang chủ</Link>
        </div>
      </footer>
    </div>
  );
}
