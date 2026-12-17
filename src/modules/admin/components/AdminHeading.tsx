import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon } from '@/shared/ui/Icon';

export function AdminHeading({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { to: string; label: string };
}) {
  return (
    <header className="adm-heading">
      <div>
        {back && <BackLink {...back} />}
        <h1>{title}</h1>
        {typeof description === 'string' ? <p>{description}</p> : description}
      </div>
      {actions && <div className="adm-actions">{actions}</div>}
    </header>
  );
}

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link className="adm-back" to={to}>
      <Icon name="back" />
      {label}
    </Link>
  );
}
