import { expect, test } from "@playwright/test";
import { careerPlatformFixture } from "./career-platform.fixture";
test("roadmap requires a target, shows deterministic gaps and tracks evidenced phase completion", async ({
  page,
}) => {
  const fixture = await careerPlatformFixture(page, { seedProfile: true });
  await page.goto("/roadmap");
  await expect(
    page.getByRole("cell", { name: "Programming", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Tạo lộ trình", exact: true })
    .click();
  await expect(
    page.getByText("0/4 nhiệm vụ hoàn thành · phiên bản 1", { exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("button", { name: "Xác nhận hoàn thành", exact: true })
      .nth(1),
  ).toBeDisabled();
  await page
    .getByRole("textbox", {
      name: "Minh chứng cho Fixture roadmap explore",
      exact: true,
    })
    .fill("Đã đọc mô tả công việc và ghi nhận lý do quan tâm.");
  await page
    .getByRole("button", { name: "Xác nhận hoàn thành", exact: true })
    .first()
    .click();
  await expect(
    page.getByText("1/4 nhiệm vụ hoàn thành · phiên bản 2", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Cập nhật lộ trình" })
    .click();
  await expect(
    page.getByText("1/4 nhiệm vụ hoàn thành · phiên bản 3", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("textbox", {
      name: "Minh chứng cho Fixture roadmap explore",
      exact: true,
    }),
  ).toHaveValue("Đã đọc mô tả công việc và ghi nhận lý do quan tâm.");
  expect(fixture.calls.filter((c) => c.method === "PATCH")).toHaveLength(1);
});
test("unknown progress write keeps evidence across reload and does not replay", async ({
  page,
}) => {
  const fixture = await careerPlatformFixture(page, {
    seedProfile: true,
    failTask: true,
  });
  await page.goto("/roadmap");
  await page
    .getByRole("button", { name: "Tạo lộ trình", exact: true })
    .click();
  const input = page.getByRole("textbox", {
    name: "Minh chứng cho Fixture roadmap explore",
    exact: true,
  });
  await input.fill("Evidence draft to review");
  await page
    .getByRole("button", { name: "Xác nhận hoàn thành", exact: true })
    .first()
    .click();
  await expect(page.getByText(/Chưa xác nhận lưu:/)).toBeVisible();
  await page.reload();
  await expect(input).toHaveValue("Evidence draft to review");
  expect(fixture.calls.filter((c) => c.method === "PATCH")).toHaveLength(1);
});
test("dashboard compares snapshot-normalized RIASEC and displays real counts", async ({
  page,
}) => {
  await careerPlatformFixture(page);
  await page.goto("/dashboard");
  const analytics = page.getByRole("region", {
    name: "Nhìn lại các bước đã qua",
  });
  await expect(analytics).toContainText("2 bài hoàn thành");
  await expect(analytics).toContainText("I: +10.0");
  await expect(
    analytics.getByRole("link", { name: "#812", exact: true }),
  ).toHaveAttribute("href", "/assessment/results/812");
});
test("admin publishes or archives by revision and inspects skill and usage provenance", async ({
  page,
}) => {
  const fixture = await careerPlatformFixture(page, { admin: true });
  await page.goto("/admin/careers");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Dữ liệu nghề và thống kê",
  );
  await page.getByRole("button", { name: "Ẩn nghề", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Xuất bản nghề", exact: true }),
  ).toBeVisible();
  expect(fixture.calls.find((c) => c.method === "PATCH")?.body).toEqual({
    revision: 1,
    active: false,
  });
  await expect(
    page.getByText("2.B.3.e: Programming", { exact: true }),
  ).toBeVisible();
});
for (const width of [320, 390, 768, 769, 1024, 1025, 1440])
  test(`progress and analytics remain usable at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await careerPlatformFixture(page, { seedProfile: true });
    await page.goto("/roadmap");
    await page
      .getByRole("button", { name: "Tạo lộ trình", exact: true })
      .click();
    await expect(
      page.getByText("0/4 nhiệm vụ hoàn thành · phiên bản 1", { exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    for (const control of await page
      .locator(
        ".career-platform button:visible,.career-platform textarea:visible,.career-platform a:visible",
      )
      .all())
      expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });

test('roadmap timeline uses confirmed tasks and fits responsive source layouts', async ({ page }) => {
  const { reviewResponsive } = await import('./ui-sync.fixture');
  const fixture = await careerPlatformFixture(page, { seedProfile: true });
  await page.goto('/roadmap');
  await page.getByRole('button', { name: 'Tạo lộ trình', exact: true }).click();
  await expect(page.getByText('0/4 nhiệm vụ hoàn thành · phiên bản 1', { exact: true })).toBeVisible();
  await expect(page.locator('[data-phase-state=done]')).toHaveCount(0);
  await reviewResponsive(page, 'P09', '.career-platform');
  expect(fixture.calls.filter(c => c.method === 'POST')).toHaveLength(1);
});

test('roadmap lets users rate skill level inline, warns when profile is newer, and saves on task completion', async ({ page }) => {
  const fixture = await careerPlatformFixture(page, { seedProfile: true });
  await page.goto('/roadmap');
  await page.getByRole('button', { name: 'Tạo lộ trình', exact: true }).click();
  await expect(page.getByText('0/4 nhiệm vụ hoàn thành · phiên bản 1', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /Cập nhật điểm kỹ năng trong hồ sơ/ })).toHaveCount(0);

  await page.getByLabel('Tự đánh giá Programming (0–5)').selectOption('4');
  await page.getByRole('button', { name: 'Lưu điểm', exact: true }).click();
  await expect.poll(() => fixture.profile().revision).toBe(2);
  expect(fixture.profile().skills).toEqual([{ skillId: '2.B.3.e', level: 4 }]);
  await expect(page.getByRole('cell', { name: '4', exact: true })).toBeVisible();
  await expect(page.getByText('Mức tham khảo: 3.5 / 5 · Đạt mức tham khảo')).toBeVisible();
  await expect(page.getByText(/Điểm kỹ năng trong hồ sơ \(phiên bản 2\) mới hơn bản lộ trình này \(phiên bản 1\)/)).toBeVisible();

  await page.getByRole('button', { name: 'Cập nhật lộ trình', exact: true }).click();
  await expect(page.getByText('0/4 nhiệm vụ hoàn thành · phiên bản 2', { exact: true })).toBeVisible();
  await expect(page.getByText(/mới hơn bản lộ trình này/)).toHaveCount(0);

  await page.getByRole('textbox', { name: 'Minh chứng cho Fixture roadmap explore', exact: true }).fill('Đã tìm hiểu đầu việc thực tế.');
  await page.getByRole('button', { name: 'Xác nhận hoàn thành', exact: true }).first().click();
  await expect(page.getByText('1/4 nhiệm vụ hoàn thành · phiên bản 3', { exact: true })).toBeVisible();

  await page.getByLabel('Tự đánh giá Programming (0–5)').selectOption('5');
  await page.getByRole('textbox', { name: 'Minh chứng cho Fixture roadmap practice', exact: true }).fill('Hoàn thành bài tập lập trình thực tế.');
  await page.getByRole('button', { name: 'Xác nhận hoàn thành', exact: true }).first().click();
  await expect(page.getByText('2/4 nhiệm vụ hoàn thành · phiên bản 4', { exact: true })).toBeVisible();
  await expect.poll(() => fixture.profile().revision).toBe(3);
  expect(fixture.profile().skills).toEqual([{ skillId: '2.B.3.e', level: 5 }]);
});

test('roadmap triggers one-shot fireworks and completion summary card on finishing the final task', async ({ page }) => {
  await careerPlatformFixture(page, { seedProfile: true });
  await page.goto('/roadmap');
  await page.getByRole('button', { name: 'Tạo lộ trình', exact: true }).click();
  await expect(page.getByText('0/4 nhiệm vụ hoàn thành · phiên bản 1', { exact: true })).toBeVisible();

  for (const kind of ['explore', 'practice', 'project', 'review']) {
    await page.getByRole('textbox', { name: `Minh chứng cho Fixture roadmap ${kind}`, exact: true }).fill(`Đã hoàn thành ${kind}`);
    await page.getByRole('button', { name: 'Xác nhận hoàn thành', exact: true }).first().click();
  }

  await expect(page.getByText('4/4 nhiệm vụ hoàn thành · phiên bản 5')).toBeVisible();
  await expect(page.locator('[data-roadmap-fireworks="1"]')).toHaveCount(1);

  const summary = page.getByRole('status', { name: 'Hoàn thành lộ trình Software Developers', exact: true });
  await expect(summary).toBeVisible();
  const advisorCta = summary.getByRole('link', { name: 'Nhờ Hỏi AIHN nhận xét', exact: true });
  await expect(advisorCta).toHaveAttribute('href', '/advisor');
  await expect(advisorCta).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(summary.getByRole('link', { name: 'Khám phá nghề khác', exact: true })).toHaveAttribute('href', '/recommendations');
  await expect(summary.getByRole('link', { name: 'Làm lại trắc nghiệm', exact: true })).toHaveAttribute('href', '/assessment');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.reload();
  await expect(summary).toBeVisible();
  await expect(page.locator('[data-roadmap-fireworks]')).toHaveCount(0);
});
