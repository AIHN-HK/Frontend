import { expect, test } from '@playwright/test';
import { adminFixture } from './admin.fixture';
import { sourceCareer } from './career-platform.fixture';
test('failed admin dataset read never falls back to sample career records', async ({ page }) => {
  await adminFixture(page);
  const calls: string[] = [];
  page.on('request', (r) => calls.push(r.url()));
  await page.goto('/admin/careers');
  await expect(page.getByRole('heading', { name: 'Dữ liệu nghề và thống kê' })).toBeVisible();
  expect(calls.some((s) => s.includes('catalog-preview'))).toBe(false);
  await expect(page.getByRole('button', { name: /Lưu|Xuất|Đồng bộ/ })).toHaveCount(0);
});
test('sample dataset filters and source drawer remain read only', async ({ page }) => {
  const calls: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/api/')) calls.push(r.url());
  });
  await page.goto('/preview/admin/careers');
  await expect(page.getByRole('heading', { name: 'Dữ liệu nghề · Bản mẫu' })).toBeVisible();
  await page.getByLabel('Tìm nghề mẫu').fill('Phần mềm');
  await expect(page.getByRole('row')).toHaveCount(2);
  await page.getByRole('button', { name: 'Xem nguồn preview-software' }).click();
  await expect(page.getByRole('dialog')).toContainText('Chỉ đọc');
  await expect(page.getByRole('dialog').getByRole('link', { name: /MDN/ })).toHaveAttribute(
    'rel',
    'noopener noreferrer',
  );
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  expect(calls).toEqual([]);
});

test('career editor preserves typed content on a revision conflict until the user reloads', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await adminFixture(page);
  let career = { ...sourceCareer };
  let updates = 0;
  await page.route('**/api/v1/admin/career-data**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (request.method() === 'PATCH') {
      updates++;
      career = { ...career, title: 'Nghề đã được cập nhật', revision: 2 };
      return route.fulfill({ status: 409, headers, json: { message: 'Career changed' } });
    }
    const data = path.endsWith('/skills') ? [career.skills[0]!.skill]
      : path.endsWith(career.id) ? career : { items: [career], total: 1, page: 1, limit: 12 };
    await route.fulfill({ headers, json: { data } });
  });
  await page.goto('/admin/careers');
  await page.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click();
  await expect(page.getByRole('heading', { name: `Chỉnh sửa ${career.title}` })).toBeFocused();
  const title = page.getByLabel('Tên nghề', { exact: true });
  await title.fill('Tên trong bản đang nhập');
  await page.getByRole('button', { name: 'Lưu nội dung' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Nghề đã được cập nhật.' })).toBeVisible();
  await expect(title).toHaveValue('Tên trong bản đang nhập');
  await expect(page.getByRole('button', { name: 'Lưu nội dung' })).toBeDisabled();
  await page.getByRole('button', { name: 'Tải bản mới' }).click();
  await expect(title).toHaveValue('Nghề đã được cập nhật');
  expect(updates).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('finds an already saved draft after an interrupted creation response', async ({ page }) => {
  await adminFixture(page);
  let draft: typeof sourceCareer | undefined;
  let creates = 0;
  await page.route('**/api/v1/admin/career-data**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (request.method() === 'POST') {
      const { draftId, title, description } = request.postDataJSON();
      expect(draftId).toMatch(/^[a-f0-9-]{36}$/);
      creates++;
      draft = { ...sourceCareer, id: draftId, title, description, active: false };
      return route.fulfill({ status: 503, headers, json: { status: 503 } });
    }
    const data = draft && path.endsWith(draft.id)
      ? draft
      : path.endsWith('/skills') ? [] : { items: [], total: 0, page: 1, limit: 12 };
    return route.fulfill({ headers, json: { data } });
  });
  await page.goto('/admin/careers');
  await page.getByRole('button', { name: 'Thêm nghề' }).click();
  await page.getByLabel('Tên nghề', { exact: true }).fill('Nghề mới');
  await page.getByLabel('Mô tả công việc').fill('Nội dung chưa xác nhận');
  await page.getByLabel('Tên và phiên bản nguồn').fill('Tài liệu nội bộ');
  for (const input of await page.locator('input[type=number]').all()) await input.fill('1');
  await page.getByRole('button', { name: 'Lưu nghề nháp' }).click();
  await page.getByRole('button', { name: 'Kiểm tra nghề nháp' }).click();
  await expect(page.getByRole('heading', { name: 'Chỉnh sửa Nghề mới' })).toBeVisible();
  await expect(page.getByLabel('Mô tả công việc')).toHaveValue('Nội dung chưa xác nhận');
  expect(creates).toBe(1);
});
