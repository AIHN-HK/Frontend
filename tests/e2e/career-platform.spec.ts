import { expect, test } from "@playwright/test";
import { careerPlatformFixture } from "./career-platform.fixture";
test("public catalog and exact career detail use API provenance without preview fixtures", async ({
  page,
}) => {
  const fixture = await careerPlatformFixture(page);
  await page.goto("/careers");
  await expect(
    page.getByRole("heading", { name: "Software Developers" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Tìm hiểu thêm", exact: true })
    .click();
  await expect(page).toHaveURL(/15-1252.00$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Software Developers",
  );
  await expect(
    page.getByRole("cell", { name: "Programming", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Xem nguồn gốc" }),
  ).toHaveAttribute(
    "href",
    "https://www.onetonline.org/link/summary/15-1252.00",
  );
  expect(fixture.calls.every((c) => c.method === "GET")).toBe(true);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Software Developers",
  );
});
test("profile saves explicit zero ratings and target with revision, then generates an explained run once", async ({
  page,
}) => {
  const fixture = await careerPlatformFixture(page);
  await page.goto("/career-profile?target=15-1252.00");
  await expect(page.getByRole("combobox", { name: "Nghề mục tiêu" })).toHaveValue("Software Developers");
  await page.getByLabel("Mức Programming").selectOption("0");
  await page.getByRole("button", { name: "Lưu kỹ năng và mục tiêu" }).click();
  await expect.poll(() => fixture.profile().revision).toBe(1);
  expect(fixture.profile().skills).toEqual([{ skillId: "2.B.3.e", level: 0 }]);
  await page.goto("/recommendations");
  await page
    .getByRole("button", { name: "Xem nghề phù hợp", exact: true })
    .dblclick();
  await expect(
    page.getByRole("heading", { name: "1. Software Developers" }),
  ).toBeVisible();
  await expect(page.getByText("80.0 / 100", { exact: true })).toBeVisible();
  await page.locator('summary').filter({ hasText: 'Vì sao phù hợp' }).focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByText("Sở thích RIASEC: 80.0 × 100.0% = 80.0 điểm", {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByText("Kỹ năng cần rèn khi tạo gợi ý", { exact: true }).click();
  await expect(page.getByText("Lập trình: Chưa tự đánh giá", { exact: true })).toBeVisible();
  await expect(page.getByRole('link',{name:'Nguồn tham khảo của gợi ý',exact:true})).toHaveAttribute('href','https://www.onetonline.org/link/summary/15-1252.00');
  expect(
    fixture.calls.filter(
      (c) => c.path === "/api/v1/career/recommendations" && c.method === "POST",
    ),
  ).toHaveLength(1);
  await page.getByRole("link", { name: "Liên kết bản gợi ý" }).click();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "1. Software Developers" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Xem lý do gợi ý" }).click();
  await expect(page.getByRole("cell", { name: "Lập trình", exact: true })).toBeVisible();
});
test("equal Holland scores explain the empty result and link to the real catalog", async ({ page }) => {
  await careerPlatformFixture(page);
  await page.route('**/api/v1/career/recommendations/latest', route => route.fulfill({
    json: { data: {
      id: 'flat-run',
      userId: 71,
      attemptId: 812,
      algorithmVersion: 'aihn-riasec-2.0.0',
      createdAt: '2026-12-07T08:37:13.484Z',
      input: { profileRevision: 0, normalized: { R: 100, I: 100, A: 100, S: 100, E: 100, C: 100 } },
      items: [],
    } },
  }));
  await page.goto('/recommendations');
  await expect(page.getByRole('heading', { name: 'Chưa có gợi ý nghề cho lượt này' })).toBeVisible();
  await expect(page.getByText(/Tỷ lệ trả lời Có bằng nhau ở cả sáu nhóm Holland/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Xem nghề phù hợp' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Có điểm xếp hạng' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Làm lại trắc nghiệm Holland' })).toHaveAttribute('href', '/assessment');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link', { name: 'Khám phá danh mục nghề' }).click();
  await expect(page).toHaveURL('/careers');
  await expect(page.getByRole('heading', { name: 'Software Developers' })).toBeVisible();
});

test("failed profile save retains owner draft across reload without replay", async ({
  page,
}) => {
  const fixture = await careerPlatformFixture(page, { failSave: true });
  await page.goto("/career-profile");
  await page.getByRole("button", { name: /Tự đánh giá tất cả kỹ năng/ }).click();
  await page.getByLabel("Mức Programming").selectOption("2");
  await page.getByRole("button", { name: "Lưu kỹ năng và mục tiêu" }).click();
  await expect(page.getByText(/Chưa xác nhận lưu:/)).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /Tự đánh giá tất cả kỹ năng/ }).click();
  await expect(page.getByLabel("Mức Programming")).toHaveValue("2");
  expect(fixture.calls.filter((c) => c.method === "PUT")).toHaveLength(1);
});
test('choosing a career after viewing an unchanged profile fills the new target', async ({ page }) => {
  await careerPlatformFixture(page);
  await page.goto('/career-profile');
  await expect(page.getByRole('combobox', { name: 'Nghề mục tiêu' })).toHaveValue('');
  await page.goto('/careers/15-1252.00');
  await page.getByRole('link', { name: 'Chọn làm mục tiêu' }).click();
  await expect(page.getByRole('combobox', { name: 'Nghề mục tiêu' })).toHaveValue('Software Developers');
});
test('choosing a career preserves edited skills and asks before replacing a draft target', async ({ page }) => {
  await careerPlatformFixture(page);
  await page.goto('/career-profile');
  await page.getByRole('button', { name: /Tự đánh giá tất cả kỹ năng/ }).click();
  await page.getByLabel('Mức Programming').selectOption('2');
  await page.goto('/careers/15-1252.00');
  await page.getByRole('link', { name: 'Chọn làm mục tiêu' }).click();
  await page.getByRole('button', { name: /Tự đánh giá tất cả kỹ năng/ }).click();
  await expect(page.getByLabel('Mức Programming')).toHaveValue('2');
  await expect(page.getByRole('combobox', { name: 'Nghề mục tiêu' })).toHaveValue('');
  await page.getByRole('button', { name: 'Dùng nghề vừa chọn' }).click();
  await expect(page.getByRole('combobox', { name: 'Nghề mục tiêu' })).toHaveValue('Software Developers');
  await expect(page.getByLabel('Mức Programming')).toHaveValue('2');
});
for (const width of [320, 390, 768, 1440])
  test(`sourced career detail fits ${width}px with usable controls`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await careerPlatformFixture(page);
    await page.goto("/careers/15-1252.00");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Software Developers",
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });

test('runtime career detail shows source scales and honest unavailable local context', async ({ page }) => {
  await careerPlatformFixture(page);
  await page.goto('/careers/15-1252.00');
  await expect(page.getByRole('heading', { name: 'Mô tả công việc', exact: true })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Thông tin tham khảo nghề' })).toContainText('I: 7 / 7');
  await expect(page.getByText('Thu nhập tại Việt Nam', { exact: true })).toBeVisible();
  await expect(page.getByText('Chưa có thông tin được xác minh.')).toHaveCount(4);
  await expect(page.getByRole('link', { name: 'Chọn làm mục tiêu', exact: true })).toHaveAttribute('href', '/career-profile?target=15-1252.00');
  await expect(page.getByRole('link', { name: 'Chọn làm mục tiêu', exact: true })).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(page.getByText(/94%|24tr|4 năm|Remote OK/)).toHaveCount(0);
});

test('runtime career detail handles missing, forbidden and invalid records without substituting a career', async ({ page }) => {
  await careerPlatformFixture(page);
  const { sourceCareer } = await import('./career-platform.fixture');
  for (const status of [404, 403, 503]) {
    await page.route('**/api/v1/careers/15-1252.00', route => route.fulfill({ status, json: {} }));
    await page.goto('/careers/15-1252.00');
    await expect(page.getByRole('alert')).toContainText(status === 404 ? 'Chưa tìm thấy nghề' : status === 403 ? 'chưa có quyền' : 'Chưa tải được thông tin nghề');
    await expect(page.getByRole('link', { name: 'Chọn làm mục tiêu' })).toHaveCount(0);
    await expect(page.locator('[data-ce-photo-frame]')).toHaveCount(0);
  }
  await page.route('**/api/v1/careers/15-1252.00', route => route.fulfill({ json: { data: sourceCareer } }));
  await page.getByRole('button', { name: 'Tải lại' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(sourceCareer.title);
  await page.route('**/api/v1/careers/15-1252.00', route => route.fulfill({ json: { data: { ...sourceCareer, id: '15-2051.00', title: 'Wrong career' } } }));
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('không khớp nghề');
  await expect(page.getByRole('heading', { name: 'Wrong career' })).toHaveCount(0);
  await page.goto('/careers/invalid-id');
  await expect(page.getByRole('alert')).toContainText('Đường dẫn nghề chưa đúng.');
});

test('runtime career detail fits long source content and keeps the illustration badge at its edge', async ({ page }) => {
  await careerPlatformFixture(page);
  const { sourceCareer } = await import('./career-platform.fixture');
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const longTitle = 'Source occupation with a very long title '.repeat(4);
  await page.route('**/api/v1/careers/15-1252.00', route => route.fulfill({ json: { data: { ...sourceCareer, title: longTitle, skills: [{ ...sourceCareer.skills[0], skill: { id: '2.B.3.e', name: 'LongSkillName'.repeat(18) } }] } } }));
  await page.goto('/careers/15-1252.00');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(longTitle.trim());
  for (const width of [320, 390, 768, 769, 1024, 1025, 1440, 1600]) {
    await page.setViewportSize({ width, height: width === 768 ? 1024 : 900 });
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('banner')).toHaveCount(1);
    const frame = (await page.locator('[data-ce-photo-frame]').boundingBox())!;
    const badge = (await page.locator('[data-ce-photo-badge]').boundingBox())!;
    expect(badge.y + badge.height).toBeLessThanOrEqual(frame.y + frame.height);
    expect(badge.y).toBeGreaterThan(frame.y + frame.height * .6);
    for (const control of await page.locator('main a, main button').all()) {
      if (await control.isVisible()) expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  }
  await page.route('**/api/v1/careers/15-1252.00', route => route.fulfill({ json: { data: { ...sourceCareer, skills: [] } } }));
  await page.reload();
  await expect(page.getByText('Chưa có thông tin kỹ năng.', { exact: true })).toBeVisible();
  await page.route('**/api/v1/careers/15-1252.00', route => route.fulfill({ json: { data: sourceCareer } }));
  await page.reload();
  await expect(page.getByRole('cell', { name: 'Programming', exact: true })).toBeVisible();
  await expect.poll(() => page.locator('[data-ce-photo-frame] img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  for (const [width, height] of [[390, 844], [768, 1024], [1440, 900]]) {
    await page.setViewportSize({ width: width!, height: height! });
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    await page.screenshot({ path: `.superpowers/ui-sync/P08/implementation-${width}.png`, fullPage: true });
  }
  expect(errors).toEqual([]);
});

test('career photos prefer the uploaded image and fall back to the exact licensed illustration', async ({ page }) => {
  await careerPlatformFixture(page, { anonymous: true });
  const { sourceCareer } = await import('./career-platform.fixture');
  const imageUrl = '/api/v1/careers/15-1252.00/image?v=1';
  await page.route('**/api/v1/careers/15-1252.00', route => route.fulfill({
    json: { data: { ...sourceCareer, imageUrl, imageAlt: 'Ảnh do quản trị viên đăng' } },
  }));
  await page.route(`**${imageUrl}`, route => route.fulfill({
    path: 'public/images/careers/15-1251.00.webp',
  }));
  await page.goto('/careers/15-1252.00');
  await expect(page.getByRole('img', { name: 'Ảnh do quản trị viên đăng' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'CC BY-SA 4.0' })).toHaveCount(0);

  await page.route(`**${imageUrl}`, route => route.fulfill({ status: 404 }));
  await page.reload();
  await expect(page.getByRole('img', { name: /Linus Torvalds/ })).toHaveAttribute('src', '/images/careers/15-1252.00.webp');
  await expect(page.getByRole('link', { name: 'CC BY-SA 4.0' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by-sa/4.0');

  await page.route('**/images/careers/15-1252.00.webp', route => route.fulfill({ status: 404 }));
  await page.reload();
  await expect(page.getByRole('img', { name: /Minh họa tạm thời cho nghề/ })).toBeVisible();
  await expect(page.locator('[data-ce-photo-frame] img')).toHaveCount(0);
});

test('runtime career detail shows delayed source data and keeps late responses out of a new route', async ({ page }) => {
  const { sourceCareer } = await import('./career-platform.fixture');
  await careerPlatformFixture(page);
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/v1/careers/15-1252.00', async route => {
    await held;
    await route.fulfill({ json: { data: sourceCareer } });
  });
  await page.goto('/careers/15-1252.00');
  await expect(page.getByRole('status')).toContainText('Đang tải');
  await expect(page.locator('[data-ce-photo-frame]')).toHaveCount(0);
  await page.getByRole('link', { name: 'Về danh mục nghề', exact: true }).click();
  await expect(page).toHaveURL('/careers');
  release();
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tìm hiểu nghề');
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(sourceCareer.title);
  await expect(page.locator('[data-ce-photo-frame] img')).toBeVisible();
  await expect(page.locator('[data-ce-enter]').first()).toHaveCSS('opacity', '1');
});

for (const [label, destination] of [
  ['Chọn làm mục tiêu', '/career-profile?target=15-1252.00'],
  ['Xem nghề phù hợp', '/recommendations?career=15-1252.00'],
] as const) test(`public career detail requires login for ${label} and preserves the destination`, async ({ page }) => {
  const { resultFixture } = await import('./result.fixture');
  const { sourceCareer } = await import('./career-platform.fixture');
  await resultFixture(page, { authenticated: false });
  const fixture = await careerPlatformFixture(page, { anonymous: true });
  await page.goto('/careers/15-1252.00');
  await expect(page).toHaveURL('/careers/15-1252.00');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(sourceCareer.title);
  await expect(page.getByRole('link', { name: 'AIHN Career — Trang chủ', exact: true })).toHaveAttribute('href', '/');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(sourceCareer.title);
  await page.getByRole('link', { name: label, exact: true }).click();
  await expect(page).toHaveURL(`/login?returnTo=${encodeURIComponent(destination)}`);
  expect(fixture.calls.every(call => call.method === 'GET' && call.path === '/api/v1/careers/15-1252.00')).toBe(true);
  await page.getByLabel('Email').fill('student@example.test');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('password123');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(destination);
});

test('public career detail remains available after logout with a pending source response', async ({ page }) => {
  const { sourceCareer } = await import('./career-platform.fixture');
  await careerPlatformFixture(page);
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/v1/careers/15-1252.00', async route => {
    await held;
    await route.fulfill({ json: { data: sourceCareer } });
  });
  await page.goto('/careers/15-1252.00');
  await expect(page.getByRole('status')).toContainText('Đang tải');
  await page.getByRole('banner').locator('button[aria-haspopup="menu"]').click();
  await page.getByRole('menuitem', { name: 'Đăng xuất', exact: true }).click();
  release();
  await expect(page).toHaveURL('/careers/15-1252.00');
  await expect(page.getByRole('link', { name: 'Đăng nhập', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(sourceCareer.title);
});

for (const [role, options] of [
  ["guest", { anonymous: true }],
  ["student", {}],
  ["admin", { admin: true }],
] as const) {
  test(`career navigation respects the ${role} session on mobile`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await careerPlatformFixture(page, options);
    await page.goto("/careers");
    const toggle = page.getByRole("button", { name: "Mở menu", exact: true });
    await expect(toggle).toBeVisible();
    await toggle.click();

    const menu = page.getByRole("navigation", { name: "Điều hướng di động" });
    await expect(menu.getByRole("link", { name: "Trắc nghiệm", exact: true })).toBeVisible();
    await expect(menu.getByRole("link", { name: "Nghề nghiệp" })).toBeVisible();
    const profile = menu.getByRole("link", { name: "Hồ sơ" });
    const admin = menu.getByRole("link", { name: "Quản trị" });
    if (role === "guest") {
      await expect(menu.getByRole("link", { name: "Đăng nhập" })).toBeVisible();
      await expect(profile).toHaveCount(0);
    } else {
      await expect(profile).toBeVisible();
      await expect(menu.getByRole("button", { name: "Đăng xuất", exact: true })).toBeVisible();
    }
    if (role === "admin") {
      await admin.click();
      await expect(page).toHaveURL(/\/admin$/);
    } else {
      await expect(admin).toHaveCount(0);
    }
  });
}

test("authenticated navigation exposes full web journey on top nav and timeline steps", async ({ page }) => {
  await careerPlatformFixture(page, { seedProfile: true });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/recommendations");

  const desktopNav = page.getByRole("navigation", { name: "Điều hướng chính", exact: true });
  for (const label of [
    "Trắc nghiệm",
    "Nghề phù hợp",
    "Chọn mục tiêu",
    "Lộ trình",
    "Nghề nghiệp",
    "Hỏi AIHN",
  ]) {
    await expect(desktopNav.getByRole("link", { name: label, exact: true })).toBeVisible();
  }
  await expect(desktopNav.getByRole("link", { name: "Trang của tôi", exact: true })).toHaveCount(0);
  await expect(desktopNav.getByRole("link", { name: "Lịch sử", exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  const sidebar = page.getByRole("complementary", { name: "Tiến trình", exact: true });
  await sidebar.getByRole("link", { name: /Chọn mục tiêu/ }).click();
  await expect(page).toHaveURL(/\/career-profile$/);

  await page.goto("/roadmap");
  const roadmapSidebar = page.getByRole("complementary", { name: "Tiến trình", exact: true });
  for (const title of ["Holland", "Gợi ý nghề", "Chọn mục tiêu", "Lộ trình"]) {
    await expect(roadmapSidebar).toContainText(title);
  }
  await roadmapSidebar.getByRole("link", { name: /Gợi ý nghề/ }).click();
  await expect(page).toHaveURL(/\/recommendations$/);
});

test("recommendations generate button stays disabled for same attempt until a new test attempt is completed", async ({ page }) => {
  await careerPlatformFixture(page, { seedProfile: true });
  await page.goto("/recommendations");

  const generateBtn = page.getByRole("button", { name: "Xem nghề phù hợp", exact: true });
  await expect(generateBtn).toBeEnabled();
  await generateBtn.click();

  await expect(page.getByRole("heading", { name: "1. Software Developers", exact: true })).toBeVisible();
  await expect(generateBtn).toBeDisabled();
  await expect(page.getByText(/Đã tạo gợi ý cho lần làm gần nhất/)).toBeVisible();

  await page.reload();
  await expect(generateBtn).toBeDisabled();

  await page.route("**/api/v1/test-session/history-by-user*", async (route) => {
    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "*",
    };
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers });
      return;
    }
    await route.fulfill({
      status: 200,
      headers,
      json: {
        status: 200,
        data: {
          formattedHistory: [
            {
              attemptId: 813,
              attemptNumber: 2,
              finishAt: "15/10/2026",
              analyzeType: "NORMAL",
              primaryAnalyze: { code: "ISC", title: "Phân tích", description: "Mô tả từ lịch sử" },
            },
            {
              attemptId: 812,
              attemptNumber: 1,
              finishAt: "14/10/2026",
              analyzeType: "NORMAL",
              primaryAnalyze: { code: "ISC", title: "Phân tích", description: "Mô tả từ lịch sử" },
            },
          ],
        },
      },
    });
  });
  await page.reload();
  await expect(generateBtn).toBeEnabled();
  await expect(page.getByText(/Đã tạo gợi ý cho lần làm gần nhất/)).toHaveCount(0);
});

test("career detail disables target selection button when career is already the saved target", async ({ page }) => {
  await careerPlatformFixture(page, { seedProfile: true });
  await page.goto("/careers/15-1252.00");
  const selectedBtn = page.getByRole("button", { name: "Đã chọn làm mục tiêu", exact: true });
  await expect(selectedBtn).toBeVisible();
  await expect(selectedBtn).toBeDisabled();
  await expect(page.getByRole("link", { name: "Chọn làm mục tiêu", exact: true })).toHaveCount(0);
});

test("target draft banner distinguishes browser draft from saved DB target and supports discard or quick save", async ({ page }) => {
  const fixture = await careerPlatformFixture(page);
  await page.goto("/careers/15-1252.00");
  await page.getByRole("link", { name: "Chọn làm mục tiêu", exact: true }).click();
  await expect(page).toHaveURL(/\/career-profile\?target=15-1252\.00$/);

  await expect(page.getByText(/mới là bản nháp tạm trên trình duyệt, chưa lưu vào hệ thống/)).toBeVisible();
  await page.getByRole("button", { name: "Hủy thay đổi", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Nghề mục tiêu" })).toHaveValue("");
  await expect(page).toHaveURL(/\/career-profile$/);
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Nghề mục tiêu" })).toHaveValue("");

  await page.goto("/careers/15-1252.00");
  await page.getByRole("link", { name: "Chọn làm mục tiêu", exact: true }).click();
  await page.getByRole("button", { name: "Lưu mục tiêu", exact: true }).click();
  await expect.poll(() => fixture.profile().targetCareerId).toBe("15-1252.00");
  await expect(page.getByText(/mới là bản nháp tạm trên trình duyệt/)).toHaveCount(0);

  await page.goto("/careers/15-1252.00");
  await expect(page.getByRole("button", { name: "Đã chọn làm mục tiêu", exact: true })).toBeDisabled();
});
