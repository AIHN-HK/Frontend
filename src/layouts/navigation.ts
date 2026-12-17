import { paths } from '@/routes/paths';
import type { IconName } from '@/shared/ui/Icon';

export type NavigationItem = { label: string; mobileLabel?: string; path: string; icon: IconName; group: string; bottom?: boolean };

export const studentNavigation: NavigationItem[] = [
  { label: 'Trang chủ', mobileLabel: 'Trang chủ', path: paths.home, icon: 'home', group: 'Điều hướng chính', bottom: true },
  { label: 'Trắc nghiệm Holland', mobileLabel: 'Holland', path: paths.assessment, icon: 'compass', group: 'Điều hướng chính', bottom: true },
  { label: 'Trò chuyện AIHN', mobileLabel: 'AIHN', path: paths.advisor, icon: 'chat', group: 'Điều hướng chính', bottom: true },
  { label: 'Tra cứu nghề', mobileLabel: 'Nghề', path: paths.careers, icon: 'search', group: 'Tài nguyên', bottom: true },
  { label: 'Cài đặt', path: paths.settings, icon: 'settings', group: 'Tài khoản' },
];

export type AdminNavigationItem = {
  label: string;
  path: string;
  icon: IconName;
  group: string;
  isActive(pathname: string): boolean;
};

const under = (path: string) => (pathname: string) => pathname === path || pathname.startsWith(`${path}/`);

export const adminNavigation: AdminNavigationItem[] = [
  { label: 'Tổng quan', path: paths.admin, icon: 'home', group: '', isActive: (pathname) => pathname.replace(/\/$/, '') === paths.admin },
  {
    label: 'Kho tài liệu',
    path: paths.adminKnowledge,
    icon: 'library',
    group: 'Tri thức của AIHN',
    isActive: (pathname) => under(paths.adminKnowledge)(pathname) && !under(paths.adminKnowledgeSearch)(pathname),
  },
  { label: 'Thử tra cứu', path: paths.adminKnowledgeSearch, icon: 'search', group: 'Tri thức của AIHN', isActive: under(paths.adminKnowledgeSearch) },
  {
    label: 'Trắc nghiệm Holland',
    path: paths.adminQuestions,
    icon: 'list',
    group: 'Nội dung',
    isActive: (pathname) => [paths.adminQuestions, paths.adminScoring, paths.adminHollandContent].some((path) => under(path)(pathname)),
  },
  { label: 'Dữ liệu nghề', path: paths.adminCareers, icon: 'briefcase', group: 'Nội dung', isActive: under(paths.adminCareers) },
  { label: 'Học sinh', path: paths.adminStudents, icon: 'user', group: 'Người dùng', isActive: under(paths.adminStudents) },
];
