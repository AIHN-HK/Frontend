import { StudentLayout } from '@/layouts/StudentLayout';
import { AccountControls } from '@/modules/auth';
import { useHasCompletedAssessment } from '@/modules/assessment';
import { Link } from 'react-router';
import { useSession } from '@/shared/session/session';
import { paths } from './paths';

export function CareerWorkspaceRoute() {
  const current = useSession();
  const { hasCompleted, isLoading } = useHasCompletedAssessment();
  const advisorLocked = current.status === 'authenticated' && !isLoading && !hasCompleted;

  return (
    <StudentLayout
      brandTo={paths.home}
      advisorLocked={advisorLocked}
      account={
        current.status === 'anonymous' ? (
          <Link className="btn btn-secondary" to={paths.login}>
            Đăng nhập
          </Link>
        ) : (
          <AccountControls />
        )
      }
    />
  );
}
