import { Outlet } from 'react-router';
import type { ReactNode } from 'react';
import { SiteHeader } from '@/shared/ui/SiteHeader';
import { CareerThemeBoundary } from './components/CareerThemeBoundary';

export function StudentLayout({
  account,
  brandTo,
  advisorLocked,
}: {
  account?: ReactNode;
  brandTo?: string;
  advisorLocked?: boolean;
}) {
  return (
    <CareerThemeBoundary>
      <a className="skip-link" href="#main-content">Bỏ qua điều hướng</a>
      <SiteHeader variant="workspace" brandTo={brandTo} account={account} advisorLocked={advisorLocked} />
      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
    </CareerThemeBoundary>
  );
}
