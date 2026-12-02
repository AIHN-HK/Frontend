import { expect, test } from '@playwright/test';
import { guestFixture } from './guest-assessment.fixture';
import { careerPlatformFixture } from './career-platform.fixture';

const headline = 'Hiểu mình trước';

test('public editorial Home and its alias render labeled examples without personal requests', async ({ page }) => {
  const personal: string[] = [];
  const errors: string[] = [];
  page.on('request', request => {
    if (['fetch', 'xhr', 'websocket'].includes(request.resourceType())) personal.push(request.url());
  });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(headline);
  await expect(page.getByRole('main')).toHaveCount(1);
  await expect(page.getByRole('banner')).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'Ví dụ kết quả RIASEC', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Ví dụ kết quả RIASEC', exact: true })).toContainText('Dữ liệu minh họa');
  await expect(page.getByRole('region', { name: 'Trợ lý tư vấn AIHN', exact: true })).toContainText('Ví dụ giao diện');
  await expect(page.getByRole('main')).not.toContainText(/60 câu|25 - 55|\+38%|94% MATCH|\+3 Điểm|Hoàng Nam|24\/7/);
  await expect(page.getByRole('link', { name: 'AIHN Career — Trang chủ', exact: true })).toHaveAttribute('href', '/');
  await expect(page).toHaveURL('/');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(headline);
  await page.goto('/preview/home');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(headline);
  expect(personal).toEqual([]);
  expect(errors).toEqual([]);
});

test('Home opens guest assessment, career library and the public AIHN introduction', async ({ page }) => {
  await guestFixture(page);
  await careerPlatformFixture(page, { anonymous: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('link', { name: 'Bắt đầu trắc nghiệm ↗', exact: true }).click();
  await expect(page).toHaveURL('/assessment');
  await expect(page.getByRole('heading', { name: 'Trắc nghiệm Holland RIASEC', exact: true })).toBeVisible();
  await page.goto('/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Nghề nghiệp', exact: true }).click();
  await expect(page).toHaveURL('/careers');
  await expect(page.getByRole('heading', { name: 'Software Developers' })).toBeVisible();
  await page.goto('/');
  await page.getByRole('link', { name: 'AIHN hoạt động thế nào? ↓', exact: true }).click();
  await expect(page).toHaveURL('/#method');
  await page.goto('/');
  await page.getByRole('banner').getByRole('link', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL('/login');
  await page.getByRole('link', { name: 'Đăng ký', exact: true }).click();
  await expect(page).toHaveURL('/signup');
});

test('public Advisor section opens the real Advisor login guard without simulating a reply', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => {
    if (['fetch', 'xhr', 'websocket'].includes(request.resourceType())) requests.push(request.url());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const advisor = page.getByRole('region', { name: 'Trợ lý tư vấn AIHN', exact: true });
  await expect(advisor).toContainText('Không phải phản hồi AI thật');
  await advisor.getByRole('link', { name: 'Hỏi AIHN ↗', exact: true }).click();
  await expect(page).toHaveURL(/\/login\?returnTo=%2Fadvisor$/);
  expect(requests).toEqual([]);
});

for (const width of [320, 390, 768, 769, 900, 901, 1024, 1280, 1440, 1600]) {
  test(`editorial Home remains usable at ${width}px including navigation and touch targets`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(headline);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const opener = page.getByRole('button', { name: 'Mở menu', exact: true });
    const desktop = page.getByRole('navigation', { name: 'Điều hướng chính', exact: true });
    if (width <= 900) {
      await expect(opener).toBeVisible();
      await expect(desktop).toBeHidden();
      await opener.click();
      await expect(page.getByRole('navigation', { name: 'Điều hướng di động', exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Đóng menu', exact: true }).click();
    } else {
      await expect(opener).toBeHidden();
      await expect(desktop).toBeVisible();
    }
    for (const control of await page.locator('a:visible,button:visible').all()) {
      const box = (await control.boundingBox())!;
      expect(Math.round(box.height), await control.innerText()).toBeGreaterThanOrEqual(44);
      expect(Math.round(box.width), await control.innerText()).toBeGreaterThanOrEqual(44);
    }
  });
}

test('mobile menu supports keyboard, same-route close, Escape and resize reset', async ({ page }) => {
  await careerPlatformFixture(page, { anonymous: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const opener = page.getByRole('button', { name: 'Mở menu', exact: true });
  await opener.focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('navigation', { name: 'Điều hướng di động', exact: true });
  await expect(menu).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(menu.getByRole('link', { name: 'Nghề nghiệp', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.click();
  await expect(menu).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(menu).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(menu).toBeHidden();
  await opener.click();
  await menu.getByRole('link', { name: 'Nghề nghiệp', exact: true }).click();
  await expect(page).toHaveURL('/careers');
  await expect(page.getByRole('heading', { name: 'Software Developers' })).toBeVisible();
});

test('keyboard skip link reaches Home main content', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(headline);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Bỏ qua điều hướng', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

test('sample Holland question updates demo radar locally without requests', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => {
    if (['fetch', 'xhr', 'websocket'].includes(request.resourceType())) requests.push(request.url());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const yesBtn = page.getByRole('button', { name: /Có, mình thích\./ });
  const noBtn = page.getByRole('button', { name: /Không, mình không thích\./ });
  await yesBtn.click();
  await expect(yesBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Nhóm Nghiên cứu (I) tăng trong ví dụ minh họa.')).toBeVisible();
  await noBtn.click();
  await expect(noBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(yesBtn).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByText('Câu trả lời minh họa · Không được lưu.')).toBeVisible();
  expect(requests).toEqual([]);
});

test('navigating from Home to Login and back restores clean layout', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 1024, height: 650 });
  await page.goto('/');
  await page.getByRole('banner').getByRole('link', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL('/login');
  await expect(page.getByRole('navigation', { name: 'Điều hướng chính' })).toHaveCount(0);
  await page.getByRole('link', { name: '← Về trang chủ', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(headline);
  expect(errors).toEqual([]);
});

test('editorial Home screenshots use bundled fonts at the three reference viewports', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height] of [[390, 844], [768, 1024], [1440, 900]]) {
    await page.setViewportSize({ width: width!, height: height! });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(headline);
    await page.evaluate(async () => {
      await document.fonts.load('400 40px "AIHN Home Newsreader"');
      await document.fonts.ready;
    });
    expect(await page.evaluate(() => document.fonts.check('400 40px "AIHN Home Newsreader"'))).toBe(true);
    const screenshot = info.outputPath(`home-${width}.png`);
    await page.screenshot({ path: screenshot, fullPage: true });
    await info.attach(`home-${width}`, { path: screenshot, contentType: 'image/png' });
  }
});
