import { expect, it } from 'vitest';
import {
  formatFileSize,
  readDocumentFilters,
  uploadProblem,
  writeDocumentFilters,
} from '@/modules/admin/knowledge/model/knowledge.types';
import { adminNavigation } from '@/layouts/navigation';

it('accepts only the file types and sizes the knowledge service can process', () => {
  expect(uploadProblem({ name: 'So-tay.PDF', size: 10 })).toBeNull();
  expect(uploadProblem({ name: 'ghi-am.m4a', size: 200 * 1024 * 1024 })).toBeNull();
  expect(uploadProblem({ name: 'ghi-am.m4a', size: 200 * 1024 * 1024 + 1 })).toContain('200 MB');
  expect(uploadProblem({ name: 'pdf', size: 10 })).toContain('Chưa hỗ trợ');
  expect(uploadProblem({ name: 'rong.txt', size: 0 })).toContain('không có nội dung');
});

it('round-trips list filters and ignores unknown values from the address bar', () => {
  const filters = { status: 'draft', category: 'nghe', source_type: 'pdf', q: 'sổ tay', page: 3 };
  expect(readDocumentFilters(writeDocumentFilters(filters))).toEqual(filters);
  expect(readDocumentFilters(new URLSearchParams('status=hack&source_type=exe&page=-2'))).toEqual({
    status: '',
    category: '',
    source_type: '',
    q: '',
    page: 1,
  });
});

it('shows file sizes in readable units', () => {
  expect([512, 2048, 1_572_864].map(formatFileSize)).toEqual(['512 B', '2 KB', '1,5 MB']);
});

it('marks exactly one admin menu item for every admin address', () => {
  for (const [path, label] of [
    ['/admin', 'Tổng quan'],
    ['/admin/knowledge/abc', 'Kho tài liệu'],
    ['/admin/knowledge/search', 'Thử tra cứu'],
    ['/admin/holland-content', 'Trắc nghiệm Holland'],
    ['/admin/careers', 'Dữ liệu nghề'],
    ['/admin/students/12', 'Học sinh'],
  ])
    expect(adminNavigation.filter((item) => item.isActive(path!)).map((item) => item.label)).toEqual([label]);
});
