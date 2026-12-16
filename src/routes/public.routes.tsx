import { Navigate } from 'react-router';
import type { RouteObject } from 'react-router';
import { NotFoundRoute } from './RouteStates';
import { paths } from './paths';

export const publicRoutes: RouteObject[] = [
  {
    lazy: async () => ({ Component: (await import('./CareerWorkspaceRoute')).CareerWorkspaceRoute }),
    children: [
      {
        path: paths.careers,
        lazy: async () => ({ Component: (await import('@/modules/career-platform/pages/CareerCatalogPage')).CareerCatalogPage }),
      },
      {
        path: '/careers/:careerId',
        lazy: async () => ({ Component: (await import('@/modules/career-platform/pages/CareerRuntimeDetailPage')).CareerRuntimeDetailPage }),
      },
      {
        path: paths.assessment,
        lazy: async () => ({ Component: (await import('@/modules/assessment/guest/pages/AssessmentEntryPage')).AssessmentEntryPage }),
      },
      {
        path: paths.guestAssessmentResult,
        lazy: async () => ({ Component: (await import('@/modules/assessment/guest/pages/GuestResultPage')).GuestResultPage }),
      },
    ],
  },
  {
    path: paths.home,
    lazy: async () => ({ Component: (await import('@/modules/public/pages/HomePage')).HomePage }),
  },
  { path: '/about', element: <Navigate to={paths.home} replace /> },
  { path: '/preview/home', element: <Navigate to={paths.home} replace /> },
  {
    lazy: async () => ({ Component: (await import('@/layouts/PublicLayout')).PublicLayout }),
    children: [{ path: '*', Component: NotFoundRoute }],
  },
];
