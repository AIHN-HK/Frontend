import { Navigate, Outlet, useSearchParams } from 'react-router';
import { useSession } from '@/shared/session/session';
import { postLoginPath } from '@/modules/auth';
import { useHasCompletedAssessment } from '@/modules/assessment';
import { AsyncState } from '@/shared/ui/AsyncState';
import { paths } from '../paths';

export function GuestOnly() {
  const current = useSession();
  const [params] = useSearchParams();
  const returnTo = params.get('returnTo');
  const { isLoading, hasCompleted, isError } = useHasCompletedAssessment();

  if (current.status === 'loading') {
    return <AsyncState state="loading" title="Đang mở tài khoản…" />;
  }
  if (current.status === 'anonymous') {
    return <Outlet />;
  }

  const resolved = postLoginPath(current.user!, returnTo);
  const needsAssessmentCheck =
    current.user!.role !== 'ADMIN' && !returnTo && resolved === paths.advisor;

  if (needsAssessmentCheck) {
    if (isLoading) {
      return <AsyncState state="loading" title="Đang kiểm tra kết quả Holland…" />;
    }
    if (!isError && !hasCompleted) {
      return <Navigate to={paths.assessment} replace />;
    }
  }

  return <Navigate to={resolved} replace />;
}
