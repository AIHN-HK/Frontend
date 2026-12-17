import { Navigate } from 'react-router';
import type { RouteObject } from 'react-router';
import { NotFoundRoute } from './RouteStates';
import { paths } from './paths';

export const publicRoutes: RouteObject[] = [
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
