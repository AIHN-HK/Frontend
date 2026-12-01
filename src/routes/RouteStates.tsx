import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigation, useRouteError } from 'react-router';
import { useIsFetching } from '@tanstack/react-query';
import { AsyncState } from '@/shared/ui/AsyncState';
import { Button } from '@/shared/ui/Button';
import { paths } from './paths';
import { AccountControls } from '@/modules/auth';

export function UnavailableRoute() {
  return <AsyncState state="unavailable" description="Nội dung đang được chuẩn bị. Bạn quay lại sau nhé."
    action={<Link className="btn btn-secondary" to={paths.home}>Về trang chủ</Link>} />;
}

export function NotFoundRoute() {
  return <AsyncState state="error" title="Không tìm thấy trang" description="Đường dẫn này không còn hoặc đã thay đổi."
    action={<Link className="btn btn-primary" to={paths.home}>Về trang chủ</Link>} />;
}

export function RouteError() {
  const error = useRouteError();
  console.error('Route could not load', error instanceof Error ? error.message : 'Unknown route error');
  return <main className="route-fallback"><AsyncState state="error" description="Tải lại trang để tiếp tục."
    action={<Button onClick={() => window.location.reload()}>Tải lại trang</Button>} /></main>;
}

export function RoutePending() {
  return <main className="route-fallback" aria-busy="true">
    <div className="async-state" role="status">
      <span className="spinner" aria-hidden="true" />
      <p>Đang tải…</p>
    </div>
  </main>;
}

function TopProgressBar({ active }: { active: boolean }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(active), active ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [active]);

  if (!active || !visible) return null;
  return (
    <div className="route-progress" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Đang tải nội dung…</span>
    </div>
  );
}

export function RootRoute() {
  const navigation = useNavigation();
  const fetching = useIsFetching();
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [pathname, hash]);

  const integratedShell =
    pathname === '/' ||
    /^\/(about|preview\/home|dashboard|career-profile|assessment|history|advisor|careers|recommendations|roadmap|settings|admin)(\/|$)/.test(pathname);
  const loading = navigation.state === 'loading' || fetching > 0;
  return (
    <>
      {!integratedShell && <AccountControls />}
      <TopProgressBar active={loading} />
      <Outlet />
    </>
  );
}
