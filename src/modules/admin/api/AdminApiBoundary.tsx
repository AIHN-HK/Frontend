import { lazy, Suspense } from 'react';
import { Outlet } from 'react-router';

// Only the dev server can turn this on; a production build drops the branch and the mock files.
const MockApi =
  import.meta.env.DEV && import.meta.env.VITE_KNOWLEDGE_MOCK === 'true' ? lazy(() => import('../mock/MockApi')) : null;

export function AdminApiBoundary() {
  if (!MockApi) return <Outlet />;
  return (
    <Suspense>
      <MockApi>
        <Outlet />
      </MockApi>
    </Suspense>
  );
}
