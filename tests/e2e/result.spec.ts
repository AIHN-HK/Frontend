import { expect, test } from '@playwright/test';
import { analysisData, resultData, resultFixture, snapshotData } from './result.fixture';
import type { ResultOptions } from './result.fixture';

const topCode = 'TopCode: ISC';
test('direct ID/reload loads owned scores and normalizes from its historical snapshot', async ({ page }) => {
  const calls = await resultFixture(page); await page.goto('/assessment/results/812');
  await expect(page.getByText(topCode, { exact: true })).toBeVisible(); await expect(page.getByRole('img', { name: 'Biểu đồ mức yêu thích theo 6 nhóm RIASEC' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Sáu nhóm sở thích' })).toContainText('75% · 8 câu');
  await expect(page.getByRole('region', { name: 'Sáu nhóm sở thích' })).toContainText('0% · 2 câu');
  await expect(page.getByRole('heading', { name: 'Phân tích nhóm I', exact: true })).toBeVisible();
  await page.reload(); await expect(page.getByText(topCode, { exact: true })).toBeVisible();
  expect(calls.filter(c => c.path === '/api/v1/result/812')).toHaveLength(2); expect(calls.filter(c => c.path.endsWith('/question'))).toHaveLength(0);
});
for (const id of ['0', '-1', 'abc', '1.5', '1e3', '9007199254740992']) test(`invalid result ID '${id}' never requests personal results`, async ({ page }) => {
  const calls = await resultFixture(page); await page.goto(`/assessment/results/${id}`); await expect(page.getByRole('heading', { name: 'Đường dẫn kết quả chưa đúng' })).toBeVisible();
  expect(calls.filter(c => c.path.includes('/result/'))).toHaveLength(0); await expect(page.getByText(topCode, { exact: true })).toHaveCount(0);
});
test('result entry opens the latest owned attempt instead of reporting an invalid ID', async ({ page }) => {
  await resultFixture(page);
  await page.goto('/assessment/results');
  await expect(page).toHaveURL(/\/assessment\/results\/812$/);
  await expect(page.getByText(topCode, { exact: true })).toBeVisible();
});
test('result entry without completed attempts shows the assessment action without requesting a result', async ({ page }) => {
  const calls = await resultFixture(page);
  await page.route('**/api/v1/test-session/history-by-user*', route => route.fulfill({
    json: { status: 200, data: { formattedHistory: [], pageInfo: { hasNext: false, nextCursor: null } } },
  }));
  await page.goto('/assessment/results');
  await expect(page.getByRole('heading', { name: 'Chưa có kết quả Holland' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Làm trắc nghiệm', exact: true })).toHaveAttribute('href', '/assessment');
  expect(calls.filter(c => c.path.includes('/result/'))).toHaveLength(0);
});
test('failed latest-result lookup stays recoverable and never guesses an attempt ID', async ({ page }) => {
  const calls = await resultFixture(page);
  let status = 503;
  await page.route('**/api/v1/test-session/history-by-user*', async route => {
    if (status === 200) await route.fallback();
    else await route.fulfill({ status, json: { message: 'fixture unavailable' } });
  });
  await page.goto('/assessment/results');
  await expect(page.getByRole('heading', { name: 'Không tải được lịch sử kết quả' })).toBeVisible();
  expect(calls.filter(c => c.path.includes('/result/'))).toHaveLength(0);
  status = 200;
  await page.getByRole('button', { name: 'Thử lại lịch sử kết quả' }).click();
  await expect(page).toHaveURL(/\/assessment\/results\/812$/);
  await expect(page.getByText(topCode, { exact: true })).toBeVisible();
});
for (const status of [404, 403, 503]) test(`result ${status} is honest and never reveals stale or fabricated scores`, async ({ page }) => {
  const calls = await resultFixture(page, { resultStatus: status }); await page.goto('/assessment/results/812');
  await expect(page.getByRole('heading', { name: status === 404 || status === 403 ? 'Không tìm thấy kết quả' : 'Chưa tải được kết quả' })).toBeVisible();
  await expect(page.getByText(topCode, { exact: true })).toHaveCount(0); await expect(page.getByRole('img', { name: 'Biểu đồ mức yêu thích theo 6 nhóm RIASEC' })).toHaveCount(0);
  expect(calls.filter(c => c.path.includes('/analyze-result/') || c.path.includes('/attempt/snapshots/'))).toHaveLength(0);
});
test('partial scores or mismatched attempt ID are errors, not zero-filled results', async ({ page }) => {
  const options: ResultOptions = { result: { ...resultData(), scores: { I: 4 } } }; await resultFixture(page, options); await page.goto('/assessment/results/812'); await expect(page.getByRole('heading', { name: 'Chưa tải được kết quả' })).toBeVisible();
  options.result = resultData(999); await page.getByRole('button', { name: 'Thử lại kết quả' }).click(); await expect(page.getByRole('heading', { name: 'Chưa tải được kết quả' })).toBeVisible(); await expect(page.getByText(topCode, { exact: true })).toHaveCount(0);
  options.result = resultData(); await page.getByRole('button', { name: 'Thử lại kết quả' }).click(); await expect(page.getByText(topCode, { exact: true })).toBeVisible();
});
test('all zeros produce finite radar points and keep server TopCode', async ({ page }) => {
  await resultFixture(page, { zero: true }); await page.goto('/assessment/results/812'); const radar = page.getByRole('img', { name: 'Biểu đồ mức yêu thích theo 6 nhóm RIASEC' }); await expect(radar).toBeVisible();
  await expect(page.getByText(topCode, { exact: true })).toBeVisible(); const points = await radar.locator('[data-radar-values]').getAttribute('points'); expect(points).not.toMatch(/NaN|Infinity/); expect(points?.split(' ').every(point => point === '75,75')).toBe(true);
});
for (const failure of ['missing', 'malformed', 'legacy', 'mismatch'] as const) test(`snapshot ${failure} keeps the saved scores without a chart`, async ({ page }) => {
  const snapshot = snapshotData(); if (failure === 'legacy') snapshot.snapshot.questions[0]!.answerValue = 5; if (failure === 'mismatch') snapshot.snapshot.questions.find(q => q.type === 'I')!.answerValue = 0;
  const options: ResultOptions = { snapshotStatus: failure === 'missing' ? 404 : 200, snapshot: failure === 'malformed' ? {} : snapshot }; await resultFixture(page, options); await page.goto('/assessment/results/812');
  await expect(page.getByText(topCode, { exact: true })).toBeVisible(); await expect(page.getByText('Chưa hiển thị được biểu đồ.', { exact: true })).toBeVisible(); await expect(page.getByRole('region', { name: 'Sáu nhóm sở thích' })).toContainText('75%');
  await expect(page.getByRole('img', { name: 'Biểu đồ mức yêu thích theo 6 nhóm RIASEC' })).toHaveCount(0); await expect(page.getByRole('region', { name: 'Sáu nhóm sở thích' })).not.toContainText('câu');
});
test('analysis failure, empty and partial data keep the actual main result', async ({ page }) => {
  const options: ResultOptions = { analysisStatus: 503 }; await resultFixture(page, options); await page.goto('/assessment/results/812'); await expect(page.getByText(topCode, { exact: true })).toBeVisible(); await expect(page.getByText('Chưa tải được phần diễn giải.', { exact: true })).toBeVisible();
  options.analysisStatus = 200; options.analysis = { finishAt: '14/10/2026', analyzeResult: [] }; await page.getByRole('button', { name: 'Tải lại phần diễn giải' }).click(); await expect(page.getByText('Chưa có phần diễn giải cho bài này.', { exact: true })).toBeVisible();
  options.analysis = { ...analysisData(), analyzeResult: [analysisData().analyzeResult[0]] }; await page.getByRole('button', { name: 'Tải lại phần diễn giải' }).click(); await expect(page.getByRole('heading', { name: 'Phân tích nhóm I', exact: true })).toBeVisible();
  await expect(page.getByText('Chưa có nội dung phân tích cho nhóm S.', { exact: true })).toBeVisible(); await expect(page.getByText('Chưa có nội dung phân tích cho nhóm C.', { exact: true })).toBeVisible();
});
test('special analysis case stays a case and does not masquerade as three personal traits', async ({ page }) => {
  const analysis = analysisData(); await resultFixture(page, { analysis: { ...analysis, analyzeResult: [{ ...analysis.analyzeResult[0], code: 'ALL_HIGH', title: 'NĂNG LỰC TOÀN DIỆN' }] } }); await page.goto('/assessment/results/812');
  await expect(page.getByRole('heading', { name: 'NĂNG LỰC TOÀN DIỆN' })).toBeVisible(); await expect(page.getByRole('heading', { name: 'Phân tích nhóm I', exact: true })).toHaveCount(0); await expect(page.getByText(topCode, { exact: true })).toBeVisible();
});
test('real route links, unknown career/advisor features and no sample matching promises', async ({ page }) => {
  const calls = await resultFixture(page); await page.goto('/assessment/results/812'); await expect(page.getByText(topCode, { exact: true })).toBeVisible();
  await expect(page.getByText('Xem nghề được gợi ý hoặc cùng AIHN trao đổi từ kết quả này.', { exact: true })).toBeVisible(); await expect(page.getByText(/92%|89%|85%|12 nghề|44\/50|60\/60|Hoàng Nam/)).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Cập nhật hồ sơ', exact: true })).toHaveAttribute('href', '/career-profile'); await expect(page.getByRole('link', { name: 'Làm trắc nghiệm', exact: true })).toHaveAttribute('href', '/assessment');
  expect(calls.filter(c => /chat|advisor|recommendation|career/.test(c.path))).toHaveLength(0);
  await page.getByRole('link', { name: 'Về Trang của tôi', exact: true }).click(); await page.getByRole('link', { name: 'Xem kết quả gần nhất', exact: true }).click(); await expect(page.getByText(topCode, { exact: true })).toBeVisible();
});
test('changing attempt ID discards old result and analysis while new result loads', async ({ page }) => {
  const options: ResultOptions = {}; await resultFixture(page, options); await page.goto('/assessment/results/812'); await expect(page.getByText(topCode, { exact: true })).toBeVisible();
  let release!: () => void; options.resultGate = new Promise<void>(resolve => { release = resolve; }); options.result = resultData(813, { R: 2, I: 0, A: 3, S: 0, E: 1, C: 0 }, 'ARE');
  await page.evaluate(() => { history.pushState({}, '', '/assessment/results/813'); window.dispatchEvent(new PopStateEvent('popstate')); }); await expect(page.getByText(topCode, { exact: true })).toHaveCount(0); await expect(page.getByRole('heading', { name: 'Đang tải kết quả…' })).toBeVisible(); release(); await expect(page.getByText('TopCode: ARE', { exact: true })).toBeVisible();
});
test('pending old analysis cannot leak after logout and login B', async ({ page }) => {
  let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; }), options: ResultOptions = { analysisGate: gate }; await resultFixture(page, options); await page.goto('/assessment/results/812'); await expect(page.getByText(topCode, { exact: true })).toBeVisible();
  await page.getByRole('banner').getByRole('button', { name: 'Học sinh 71', exact: true }).click(); await page.getByRole('menuitem', { name: 'Đăng xuất', exact: true }).click(); await expect(page).toHaveURL(/\/login/); options.owner = 72; options.analysisGate = undefined; options.resultStatus = 404;
  await page.getByLabel('Email').fill('b@example.test'); await page.getByLabel('Mật khẩu', { exact: true }).fill('Password123!'); await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click(); release(); await page.goto('/assessment/results/812');
  await expect(page.getByRole('heading', { name: 'Không tìm thấy kết quả' })).toBeVisible(); await expect(page.getByText(topCode, { exact: true })).toHaveCount(0); await expect(page.getByRole('heading', { name: 'Phân tích nhóm I', exact: true })).toHaveCount(0);
});
for (const width of [320, 390, 768, 769, 1024, 1025, 1440]) test(`radar labels, long server text and touch controls fit ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: width === 768 ? 1024 : 900 }); await resultFixture(page, { long: true }); await page.goto('/assessment/results/812'); const radar = page.getByRole('img', { name: 'Biểu đồ mức yêu thích theo 6 nhóm RIASEC' }); await expect(radar).toBeVisible(); await expect(page.getByRole('heading', { name: /Phân tích nhóm I/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await radar.evaluate(svg => Array.from(svg.querySelectorAll('text')).every(text => { const box = text.getBBox(); return box.x >= 0 && box.y >= 0 && box.x + box.width <= 150 && box.y + box.height <= 150; }))).toBe(true);
  for (const control of await page.locator('.assessment-result-page a:visible, .assessment-result-page button:visible').all()) { const box = await control.boundingBox(); expect(box?.height).toBeGreaterThanOrEqual(44); }
});

test('Test -> Result -> result card -> reopen Result completes the assessment route flow', async ({ page }) => {
  const calls = await resultFixture(page, { workflow: true, completed: false }); await page.goto('/assessment'); await page.getByRole('button', { name: 'Bắt đầu làm bài', exact: true }).click(); await page.getByLabel('Tự chuyển câu').uncheck();
  for (let index = 0; index < 3; index++) { await page.getByRole('radio', { name: 'Rất thích', exact: true }).check(); if (index < 2) await page.getByRole('button', { name: 'Tiếp theo', exact: true }).click(); }
  await page.getByRole('button', { name: /^(Xem kết quả →|Nộp bài)$/ }).click(); await expect(page).toHaveURL(/\/assessment\/results\/812$/); await expect(page.getByText(topCode, { exact: true })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Biểu đồ mức yêu thích theo 6 nhóm RIASEC' })).toBeVisible(); await expect(page.getByRole('region', { name: 'Sáu nhóm sở thích' })).toContainText('100% · 1 câu');
  await expect(page.getByRole('region', { name: 'Sáu nhóm sở thích' })).toContainText('Chưa rõ');
  expect(await page.evaluate(() => localStorage.getItem('aihn.assessment.likert5.v2.71'))).toBeNull(); await page.reload(); await expect(page.getByText(topCode, { exact: true })).toBeVisible();
  await page.goto('/assessment'); await page.getByRole('link', { name: 'Xem kết quả', exact: true }).click(); await expect(page.getByText(topCode, { exact: true })).toBeVisible(); expect(calls.filter(c => c.path.endsWith('/answer/submit'))).toHaveLength(1);
});
test('analysis loading and retry never replace or alter the saved TopCode and scores', async ({ page }) => {
  let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; }), calls = await resultFixture(page, { analysisGate: gate }); await page.goto('/assessment/results/812');
  await expect(page.getByText(topCode, { exact: true })).toBeVisible(); await expect(page.getByText('Đang tải phần diễn giải…', { exact: true })).toBeVisible(); await expect(page.getByRole('img', { name: 'Biểu đồ mức yêu thích theo 6 nhóm RIASEC' })).toBeVisible(); release(); await expect(page.getByRole('heading', { name: 'Phân tích nhóm I', exact: true })).toBeVisible();
  expect(calls.filter(c => c.path === '/api/v1/result/812')).toHaveLength(1);
});

test('holland showcase carousel has centered SVG chevrons, pagination dots, and arrow-key support', async ({ page }) => {
  await resultFixture(page);
  await page.goto('/assessment/results/812');
  const carousel = page.getByRole('region', { name: 'Giới thiệu bài Holland' });
  const prevBtn = carousel.getByRole('button', { name: 'Nội dung giới thiệu trước' });
  const nextBtn = carousel.getByRole('button', { name: 'Nội dung giới thiệu tiếp theo' });
  await expect(prevBtn).toBeVisible();
  await expect(nextBtn).toBeVisible();
  await expect(prevBtn.locator('svg')).toHaveCount(1);
  await expect(nextBtn.locator('svg')).toHaveCount(1);
  const prevBox = (await prevBtn.boundingBox())!;
  const prevSvgBox = (await prevBtn.locator('svg').boundingBox())!;
  expect(Math.abs(prevBox.x + prevBox.width / 2 - (prevSvgBox.x + prevSvgBox.width / 2))).toBeLessThanOrEqual(1.5);
  expect(Math.abs(prevBox.y + prevBox.height / 2 - (prevSvgBox.y + prevSvgBox.height / 2))).toBeLessThanOrEqual(1.5);
  await expect(carousel.getByRole('button', { name: /Chuyển đến mục/ })).toHaveCount(3);
  await expect(carousel.getByText('Mục 1 trên 3')).toBeAttached();
  await prevBtn.click();
  await expect(carousel.getByRole('heading')).toHaveText('Thử một bước nhỏ về phía mình muốn đến.');
  await expect(carousel.getByRole('button', { name: 'Chuyển đến mục 3' })).toHaveAttribute('aria-current', 'step');
  await nextBtn.focus();
  await page.keyboard.press('ArrowRight');
  await expect(carousel.getByRole('heading')).toHaveText('Bắt đầu từ điều bạn thích.');
});
