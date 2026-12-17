import { expect, test } from '@playwright/test';
import { adminFixture } from './admin.fixture';
test('admin overview uses server counts and preserves snapshot on failed refresh', async ({ page }) => {
  const options = { overviewStatus: 200 };
  await adminFixture(page, options);
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Tổng quan', exact: true })).toBeVisible();
  await expect(page.getByTestId('count-students')).toHaveText('3');
  options.overviewStatus = 503;
  await page.getByRole('button', { name: 'Làm mới dữ liệu' }).click();
  await expect(page.getByRole('alert')).toContainText('Chưa làm mới được');
  await expect(page.getByTestId('count-students')).toHaveText('3');
});

test('filters demo attempts at the API while keeping keyboard focus during loading', async ({ page }) => {
  const options = { overviewGate: Promise.resolve() };
  await adminFixture(page, options);
  await page.goto('/admin');
  const filter = page.getByRole('checkbox', { name: /Ẩn/ });
  await expect(page.getByRole('link', { name: 'Học sinh thử' })).toBeVisible();
  let release!: () => void;
  options.overviewGate = new Promise<void>(resolve => { release = resolve; });
  try {
    const requested = page.waitForRequest(request => new URL(request.url()).searchParams.get('hideDemo') === 'true');
    await filter.focus();
    await filter.press('Space');
    await requested;
    await expect(filter).toBeFocused();
    await expect(page.getByText('Đang tải các lần làm gần đây…')).toBeVisible();
  } finally {
    release();
  }
  await expect(page.getByRole('link', { name: 'Học sinh thử' })).toBeVisible();
});
