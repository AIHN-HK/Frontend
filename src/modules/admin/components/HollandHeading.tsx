import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import { paths } from '@/routes/paths';
import { AdminHeading } from './AdminHeading';

const tabs = [
  { to: paths.adminQuestions, label: 'Câu hỏi' },
  { to: paths.adminScoring, label: 'Ưu tiên khi đồng điểm' },
  { to: paths.adminHollandContent, label: 'Mô tả 6 nhóm' },
];

/** Shared title and tabs of the three Holland pages. */
export function HollandHeading({ actions }: { actions?: ReactNode }) {
  return (
    <>
      <AdminHeading
        title="Trắc nghiệm Holland"
        description="Quản lý câu hỏi, cách chấm và phần mô tả học sinh đọc sau khi làm xong."
        actions={actions}
      />
      <nav className="adm-tabs" aria-label="Phần của trắc nghiệm">
        {tabs.map((tab) => (
          <NavLink key={tab.to} to={tab.to}>
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
