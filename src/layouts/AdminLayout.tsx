import type { ReactNode } from 'react';
import { Outlet, useOutletContext } from 'react-router';
import { WorkspaceShell } from './components/WorkspaceShell';
import { adminNavigation } from './navigation';
import '@/shared/styles/admin.css';

export function AdminLayout() {
  const context = useOutletContext<{ account?: ReactNode } | null>();
  return (
    <WorkspaceShell admin items={adminNavigation} account={context?.account}>
      <Outlet />
    </WorkspaceShell>
  );
}
