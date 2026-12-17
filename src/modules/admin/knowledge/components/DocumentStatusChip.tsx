import { statusLabels } from '../model/knowledge.types';
import type { DocumentStatus } from '../model/knowledge.types';

export function DocumentStatusChip({ status }: { status: DocumentStatus }) {
  const { label, tone } = statusLabels[status];
  return (
    <span className="adm-chip" data-tone={tone}>
      {label}
    </span>
  );
}
