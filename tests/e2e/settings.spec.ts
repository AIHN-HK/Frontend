import { expect, test } from '@playwright/test';
import { advisorFixture } from './advisor.fixture';
import { appearanceCustomizationEnabled } from '../../src/shared/appearance/appearance';
test.beforeEach(async ({ page }) => {
  await advisorFixture(page);
});
test('device appearance persists, resets, isolates admin and email is read only', async ({ page }) => {
  test.skip(!appearanceCustomizationEnabled, 'Bộ tùy chỉnh giao diện đang tạm ẩn.');
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Cài đặt tài khoản' })).toBeVisible();
  await page.getByLabel('Giao diện').selectOption('dark');
  await page.getByLabel('Điểm nhấn').selectOption('violet');
  await page.reload();
  await expect(page.getByLabel('Giao diện')).toHaveValue('dark');
  await expect(page.getByLabel('Email')).toHaveAttribute('readonly', '');
  await expect(page.locator('.ce-app')).toHaveCSS('background-color', 'rgb(18, 18, 20)');
  await page.goto('/preview/admin');
  expect(
    await page
      .locator('.workspace-shell')
      .evaluate((el) => getComputedStyle(el).getPropertyValue('--bg-app').trim().toLowerCase()),
  ).toBe('#f8fafc');
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Khôi phục mặc định' }).click();
  await expect(page.getByLabel('Giao diện')).toHaveValue('blue');
});
test('unsupported storage safely uses defaults', async ({ page }) => {
  test.skip(!appearanceCustomizationEnabled, 'Bộ tùy chỉnh giao diện đang tạm ẩn.');
  await page.addInitScript(() =>
    localStorage.setItem('aihn.appearance.v1', '{"version":99,"preset":"alien"}'),
  );
  await page.goto('/settings');
  await expect(page.getByLabel('Giao diện')).toHaveValue('blue');
});
for (const width of [320, 390, 768, 769, 1024, 1025, 1440])
  test(`settings fits ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: 'Cài đặt tài khoản' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
test('blocked preference storage keeps controls usable and reports temporary changes', async ({ page }) => {
  test.skip(!appearanceCustomizationEnabled, 'Bộ tùy chỉnh giao diện đang tạm ẩn.');
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'aihn.appearance.v1') throw new DOMException('blocked', 'SecurityError');
      return original.call(this, key, value);
    };
  });
  await page.goto('/settings');
  await page.getByLabel('Giao diện').selectOption('warm');
  await expect(page.getByRole('status')).toContainText('Đã áp dụng tạm');
  await page.getByRole('button', { name: /Học sinh 71/ }).click();
  await page.getByRole('menuitem', { name: 'Đăng xuất', exact: true }).click();
  await expect(page).toHaveURL(/login/);
});

test('settings keeps account information available and respects appearance visibility', async ({page}) => {
  const {reviewResponsive}=await import('./ui-sync.fixture');
  await page.goto('/settings');
  await expect(page.getByLabel('Email')).toHaveAttribute('readonly', '');
  await expect(page.getByRole('link', {name:'Chỉnh sửa hồ sơ',exact:true})).toBeVisible();
  await expect(page.getByRole('heading', {name:'Tùy chỉnh giao diện',exact:true})).toHaveCount(appearanceCustomizationEnabled ? 1 : 0);
  await expect(page.getByLabel('Giao diện', {exact:true})).toHaveCount(appearanceCustomizationEnabled ? 1 : 0);
  await expect(page.getByRole('button', {name:'Khôi phục mặc định',exact:true})).toHaveCount(appearanceCustomizationEnabled ? 1 : 0);
  await reviewResponsive(page,'P13','.settings-page');
});

test('settings displays retention notice and lets authenticated user delete their account', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Bảo mật và dữ liệu', exact: true })).toBeVisible();
  await expect(page.getByText(/chọn “Làm lại từ đầu” ở trang Trắc nghiệm hoặc xóa tài khoản/)).toBeVisible();
  await page.getByRole('button', { name: 'Xóa tài khoản và toàn bộ dữ liệu', exact: true }).click();
  const confirmBtn = page.getByRole('button', { name: 'Xác nhận xóa vĩnh viễn', exact: true });
  await expect(confirmBtn).toBeDisabled();
  await page.getByLabel('Nhập mật khẩu hiện tại để xác nhận').fill('MatKhau!123');
  await expect(confirmBtn).toBeEnabled();
  const deleteRequestPromise = page.waitForRequest(
    req => req.method() === 'DELETE' && req.url().endsWith('/api/v1/users/me'),
  );
  await confirmBtn.click();
  const deleteRequest = await deleteRequestPromise;
  expect(deleteRequest.postDataJSON()).toEqual({ password: 'MatKhau!123' });
  await expect(page).toHaveURL(/\/(?:login|$)/);
});

test('account menu exposes Settings, Roadmap, and History links and wrong delete password keeps session', async ({ page }) => {
  await page.goto('/dashboard');
  await page.getByRole('banner').getByRole('button', { name: /Học sinh 71/ }).click();
  await expect(page.getByRole('menuitem', { name: 'Lộ trình', exact: true })).toHaveAttribute('href', '/roadmap');
  await expect(page.getByRole('menuitem', { name: 'Lịch sử', exact: true })).toHaveAttribute('href', '/history');
  await page.getByRole('menuitem', { name: 'Cài đặt', exact: true }).click();
  await expect(page).toHaveURL(/\/settings$/);

  await page.route('**/api/v1/users/me', async route => {
    if (route.request().method() === 'DELETE') {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ statusCode: 401, message: 'Mật khẩu xác nhận không đúng.' }),
      });
      return;
    }
    await route.fallback();
  });

  await page.getByRole('button', { name: 'Xóa tài khoản và toàn bộ dữ liệu', exact: true }).click();
  await page.getByLabel('Nhập mật khẩu hiện tại để xác nhận').fill('SaiMatKhau');
  await page.getByRole('button', { name: 'Xác nhận xóa vĩnh viễn', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Mật khẩu xác nhận không đúng.');
  await expect(page).toHaveURL(/\/settings$/);
});
