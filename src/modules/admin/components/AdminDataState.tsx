import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Button } from '@/shared/ui/Button';

/** Loading, first-load failure and stale-data notice for one admin query. */
export function AdminDataState<T>({
  query,
  errorTitle = 'Chưa tải được dữ liệu quản trị',
  errorHint,
  children,
}: {
  query: UseQueryResult<T>;
  errorTitle?: string;
  errorHint?: string;
  children: (data: T) => ReactNode;
}) {
  if (query.data === undefined || query.data === null)
    return (
      <section
        className={`async-state async-state-${query.isError ? 'error' : 'loading'}`}
        aria-busy={!query.isError}
        aria-live="polite"
      >
        {!query.isError && <span className="spinner" aria-hidden="true" />}
        <h2>{query.isError ? errorTitle : 'Đang tải dữ liệu…'}</h2>
        {query.isError && errorHint && <p>{errorHint}</p>}
        {query.isError && (
          <div className="state-actions">
            <Button variant="secondary" onClick={() => void query.refetch()}>
              Thử tải lại
            </Button>
          </div>
        )}
      </section>
    );
  return (
    <>
      {query.isError && (
        <p className="adm-alert" role="alert">
          Chưa làm mới được. Bạn đang xem dữ liệu lần tải trước.
        </p>
      )}
      {children(query.data)}
    </>
  );
}
