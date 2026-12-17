import { Button } from '@/shared/ui/Button';

export function Pagination({
  page,
  limit,
  total,
  busy,
  onPage,
}: {
  page: number;
  limit: number;
  total: number;
  busy: boolean;
  onPage: (page: number) => void;
}) {
  const count = Math.max(1, Math.ceil(total / limit));
  if (count === 1 && page === 1) return null;
  return (
    <nav className="adm-actions" aria-label="Phân trang">
      <Button variant="secondary" disabled={busy || page <= 1} onClick={() => onPage(page - 1)}>
        Trang trước
      </Button>
      <span>
        Trang {page}/{count}
      </span>
      <Button variant="secondary" disabled={busy || page >= count} onClick={() => onPage(page + 1)}>
        Trang sau
      </Button>
      {page > count && (
        <Button variant="secondary" disabled={busy} onClick={() => onPage(1)}>
          Về trang đầu
        </Button>
      )}
    </nav>
  );
}
