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

export const adminNavigation: NavigationItem[] = [
  { label: 'Tổng quan', path: paths.admin, icon: 'home', group: 'Quản trị hệ thống' },
  { label: 'Ngân hàng câu hỏi', path: paths.adminQuestions, icon: 'library', group: 'Trắc nghiệm Holland' },
  { label: 'Cấu hình chấm điểm', path: paths.adminScoring, icon: 'compass', group: 'Trắc nghiệm Holland' },
  { label: 'Nội dung Holland', path: paths.adminHollandContent, icon: 'library', group: 'Trắc nghiệm Holland' },
  { label: 'Dữ liệu nghề nghiệp', path: paths.adminCareers, icon: 'search', group: 'Dữ liệu & Người dùng' },
  { label: 'Quản lý học sinh', path: paths.adminStudents, icon: 'user', group: 'Dữ liệu & Người dùng' },
];
