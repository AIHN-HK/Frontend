import { expect, test } from '@playwright/test';
import { resultFixture } from './result.fixture';

test('live chart follows five-point answers and leaves "Không rõ" unscored', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await resultFixture(page, { workflow: true, completed: false });
  await page.goto('/assessment');
  await page.getByRole('button', { name: 'Bắt đầu làm bài', exact: true }).click();
  await page.getByLabel('Tự chuyển câu').uncheck();
  await page.getByText(/^Xem biểu đồ sở thích tạm thời/).click();
  const summary = page.locator('[data-live-riasec]');
  await expect(summary.locator('[data-radar-observed]')).toHaveCount(0);
  await page.getByRole('radio', { name: 'Rất thích', exact: true }).check();
  await expect(summary.getByRole('img')).toHaveAccessibleDescription(/I: 100%/);
  await page.getByRole('radio', { name: 'Không thích', exact: true }).check();
  await expect(summary.getByRole('img')).toHaveAccessibleDescription(/I: 25%/);
  await page.getByRole('radio', { name: 'Không rõ', exact: true }).check();
  await expect(summary.locator('[data-radar-observed]')).toHaveCount(0);
  await expect(page.getByText('Xem biểu đồ sở thích tạm thời (1/3)')).toBeVisible();
});
