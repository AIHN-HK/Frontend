import { Navigate } from 'react-router';
import type { RouteObject } from 'react-router';
import { RequireSession } from './guards/RequireSession';
import { paths } from './paths';

export const studentRoutes: RouteObject[] = [
  {
    // The career catalog is open to guests.
    lazy: async () => ({ Component: (await import('./CareerWorkspaceRoute')).CareerWorkspaceRoute }),
    children: [
      {
        path: paths.careers,
        lazy: async () => ({
          Component: (await import('@/modules/career-platform/pages/CareerCatalogPage')).CareerCatalogPage,
        }),
      },
      {
        path: '/careers/:careerId',
        lazy: async () => ({
          Component: (await import('@/modules/career-platform/pages/CareerRuntimeDetailPage')).CareerRuntimeDetailPage,
        }),
      },
    ],
  },
  {
    Component: RequireSession,
    children: [
      {
        lazy: async () => ({ Component: (await import('./CareerWorkspaceRoute')).CareerWorkspaceRoute }),
        children: [
          {
            path: paths.assessment,
            lazy: async () => ({ Component: (await import('@/modules/assessment/testing/pages/HollandTestPage')).HollandTestPage }),
          },
          {
            path: `${paths.assessmentResults}/:attemptId`,
            lazy: async () => ({
              Component: (await import('@/modules/assessment/results/pages/AssessmentResultPage')).AssessmentResultPage,
            }),
          },
          {
            path: paths.assessmentResults,
            lazy: async () => ({
              Component: (await import('@/modules/assessment/results/pages/LatestAssessmentResultPage')).LatestAssessmentResultPage,
            }),
          },
          {
            path: paths.advisor,
            lazy: async () => ({
              Component: (await import('@/modules/advisor/pages/AdvisorPage')).AdvisorPage,
            }),
          },
          {
            path: paths.settings,
            lazy: async () => ({
              Component: (await import('@/modules/settings/pages/SettingsPage')).SettingsPage,
            }),
          },
          { path: '/assessment/guest-result', element: <Navigate to={paths.assessment} replace /> },
          { path: '/assessment/claim', element: <Navigate to={paths.assessment} replace /> },
          // Legacy route redirects
          { path: '/dashboard', element: <Navigate to={paths.home} replace /> },
          { path: '/career-profile', element: <Navigate to={paths.settings} replace /> },
          { path: '/history', element: <Navigate to={paths.advisor} replace /> },
          { path: '/recommendations', element: <Navigate to={paths.advisor} replace /> },
          { path: '/recommendations/:recommendationId', element: <Navigate to={paths.advisor} replace /> },
          { path: '/roadmap', element: <Navigate to={paths.advisor} replace /> },
        ],
      },
    ],
  },
];
