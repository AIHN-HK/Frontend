import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { advisorFixture } from './advisor.fixture';
import { careerPlatformFixture } from './career-platform.fixture';

const nav = (page: Page) => page.getByRole('navigation', { name: 'Điều hướng chính', exact: true });

test('guests see only Home and careers, read the catalog and are asked to sign in for the test', async ({ page }) => {
  await careerPlatformFixture(page, { anonymous: true });
  await page.goto('/');
  await expect(nav(page).getByRole('link')).toHaveText(['Trang chủ', 'Tra cứu nghề']);
  await nav(page).getByRole('link', { name: 'Tra cứu nghề', exact: true }).click();
  await expect(page).toHaveURL(/\/careers$/);
  await page.getByRole('article').first().getByRole('link').first().click();
  await expect(page).toHaveURL(/\/careers\/.+/);
  await page.goto('/assessment');
  await expect(page).toHaveURL(/\/login\?returnTo=%2Fassessment$/);
});

test('guests get the same two links in the mobile menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await careerPlatformFixture(page, { anonymous: true });
  await page.goto('/careers');
  await page.getByRole('button', { name: 'Mở menu', exact: true }).click();
  const menu = page.locator('#site-mobile-navigation');
  await expect(menu.getByRole('link', { name: 'Trang chủ', exact: true })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Tra cứu nghề', exact: true })).toBeVisible();
  await expect(menu.getByRole('link', { name: /Trắc nghiệm|Trò chuyện/ })).toHaveCount(0);
});

for (const width of [901, 1040, 1041, 1366]) test(`four student tabs do not touch the brand or account at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  await advisorFixture(page);
  await page.goto('/assessment');
  const links = nav(page).getByRole('link');
  await expect(links).toHaveText(['Trang chủ', 'Trắc nghiệm', 'Trò chuyện AI', 'Tra cứu nghề']);
  await page.evaluate(() => document.fonts.ready);
  const brand = (await page.getByRole('banner').getByRole('link').first().boundingBox())!;
  const account = (await page.getByRole('banner').locator('button[aria-haspopup="menu"]').boundingBox())!;
  const first = (await links.first().boundingBox())!, last = (await links.last().boundingBox())!;
  expect(brand.x + brand.width).toBeLessThanOrEqual(first.x);
  expect(last.x + last.width).toBeLessThanOrEqual(account.x);
});
