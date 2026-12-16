import { Navigate } from 'react-router';
import type { RouteObject } from 'react-router';
import { RequireSession } from './guards/RequireSession';
import { paths } from './paths';

export const studentRoutes: RouteObject[] = [
  {
    Component: RequireSession,
    children: [
      {
        lazy: async () => ({ Component: (await import('./CareerWorkspaceRoute')).CareerWorkspaceRoute }),
        children: [
          {
            path: paths.guestAssessmentClaim,
            lazy: async () => ({ Component: (await import('@/modules/assessment/guest/pages/GuestClaimPage')).GuestClaimPage }),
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
