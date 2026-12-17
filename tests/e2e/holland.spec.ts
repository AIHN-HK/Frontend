import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
const questions = [
  { id: 11, content: 'Bạn có thích tìm hiểu một vấn đề mới?', type: 'I', dimension: 'INTEREST' },
  { id: 22, content: 'Bạn có thích giúp đỡ người khác?', type: 'S', dimension: 'INTEREST' },
  { id: 33, content: 'Bạn có thích sắp xếp tài liệu?', type: 'C', dimension: 'INTEREST' },
];
type Options = { owner?: number; failure?: 'network' | 'malformed' | 'wrong-id' | '400' | '503' | '401' | 'timeout'; submitGate?: Promise<void>; empty?: boolean; getError?: boolean; count?: number; result?: boolean; long?: boolean; startFailure?: boolean; discardError?: boolean; completed?: boolean; startCode?: string; submitCode?: string; resetStatus?: number; resetCode?: string };
async function fixture(page: Page, options: Options = {}) {
  const calls: { path: string; method: string; body: unknown }[] = [];
  await page.addInitScript(() => { if (!sessionStorage.getItem('holland.fixture.initialized')) { sessionStorage.setItem('holland.fixture.initialized', 'true'); sessionStorage.setItem('aihn.auth.v1', JSON.stringify({ version: 1, ownerId: 71, rememberMe: false, tokens: { accessToken: 'access', refreshToken: 'refresh' } })); } });
  await page.route('http://localhost:3000/api/v1/**', async route => {
    const req = route.request(), path = new URL(req.url()).pathname, method = req.method();
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };
    if (method === 'OPTIONS') { await route.fulfill({ status: 204, headers }); return; }
    calls.push({ path, method, body: req.postDataJSON() as unknown });
    let code: string | undefined, status = 200, data: unknown = { id: options.owner ?? 71, fullname: `Học sinh ${options.owner ?? 71}`, role: 'USER' };
    if (path.endsWith('/refresh')) { status = 401; data = null; }
    if (path.endsWith('/login')) data = { user: data, accessToken: 'next', refreshToken: 'next-refresh' };
    if (path.endsWith('/question')) { status = options.getError ? 503 : 200; data = { questions: options.empty ? {} : Object.fromEntries(questions.map(q => [q.type, { 'Sở thích': [{ ...q, content: options.long ? q.content.repeat(20) : q.content }] }])) }; }
    if (method === 'DELETE' && path.endsWith('/test-session/mine')) { status = options.resetStatus ?? 200; code = options.resetCode; if (status === 200) options.completed = false; data = { reset: true }; }
    if (path.endsWith('/test-session')) { status = options.startCode ? 409 : options.startFailure ? 503 : 201; code = options.startCode; data = { id: 501, userId: options.owner ?? 71, totalQuestions: options.count ?? questions.length, finishAt: null }; }
    if (method === 'DELETE' && path.endsWith('/test-session/501/draft')) {
      await route.fulfill({ status: options.discardError ? 503 : 204, headers }); return;
    }
    if (path.endsWith('/test-session/501/questions')) data = questions.map(q => ({ ...q, content: options.long ? q.content.repeat(20) : q.content }));
    if (path.endsWith('/answer/submit')) {
      await options.submitGate;
      if (options.failure === 'timeout') await new Promise(resolve => setTimeout(resolve, 11_500));
      if (options.failure === 'network') { await route.abort('failed'); return; }
      code = options.submitCode; status = options.failure === '400' ? 400 : options.failure === '503' ? 503 : options.failure === '401' ? 401 : 201;
      data = options.failure === 'malformed' ? { saved: true } : { attemptId: options.failure === 'wrong-id' ? 999 : 501, score: { R: 0, I: 100, A: 0, S: 0, E: 0, C: 0 }, topCode: 'ISC' };
    }
    if (path.endsWith('/result/501')) { status = options.result ? 200 : 404; data = { attemptId: 501, scores: { R: 0, I: 100, A: 0, S: 0, E: 0, C: 0 }, top_code: 'ISC' }; }
    if (path.endsWith('/me')) data = { fullname: 'Học sinh', phone: null, address: null, gender: null, class: null, email: 'a@example.test' };
    if (path.endsWith('/history-by-user')) data = { formattedHistory: options.completed ? [{ attemptId: 501, finishAt: '2026-10-14T07:00:00.000Z', analyzeType: 'NORMAL', primaryAnalyze: { code: 'I', title: 'Nhóm Nghiên cứu', description: 'Mô tả' } }] : [] };
    await route.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify(code ? { statusCode: status, code, message: code } : { status, data }) });
  }); return calls;
}
const startButton = (page: Page) => page.getByRole('button', { name: 'Bắt đầu làm bài', exact: true });
const level = (page: Page, name: string) => page.getByRole('radio', { name, exact: true });
const high = (page: Page) => level(page, 'Rất thích');
const low = (page: Page) => level(page, 'Rất không thích');
const unknown = (page: Page) => level(page, 'Không rõ');
const next = (page: Page) => page.getByRole('button', { name: 'Tiếp theo', exact: true });
const submitButton = (page: Page) => page.getByRole('button', { name: /^(Xem kết quả →|Nộp bài)$/ });
/** Automatic next-question is switched off so each test controls the position itself. */
async function begin(page: Page) { await startButton(page).click(); await page.getByLabel('Tự chuyển câu').uncheck(); }
async function fill(page: Page, allUnknown = false) {
  await begin(page); await (allUnknown ? unknown(page) : high(page)).check(); await next(page).click();
  await (allUnknown ? unknown(page) : low(page)).check(); await next(page).click(); await unknown(page).check();
}
test('keeps the draft until the server confirms it closed', async ({ page }) => {
  const options = { discardError: true };
  const calls = await fixture(page, options);
  await page.goto('/assessment');
  await begin(page);
  await high(page).check();
  await page.getByRole('button', { name: 'Bỏ bản nháp', exact: true }).click();
  const confirm = page.getByRole('region', { name: 'Xác nhận bỏ bản nháp' }).getByRole('button', { name: 'Bỏ bản nháp', exact: true });
  await confirm.click();
  await expect(page.getByText('Chưa xác nhận đã bỏ bài.', { exact: false })).toBeVisible();
  await expect(high(page)).toBeChecked();
  options.discardError = false;
  await confirm.click();
  await expect(startButton(page)).toBeVisible();
  expect(calls.filter(c => c.method === 'DELETE' && c.path.endsWith('/501/draft'))).toHaveLength(2);
});

test('keeps five-point choices, navigation and owner draft on reload without creating another attempt', async ({ page }) => {
  const calls = await fixture(page); await page.goto('/assessment'); await expect(startButton(page)).toBeVisible();
  expect(calls.filter(c => c.method === 'POST' && (c.path.endsWith('/test-session') || c.path.endsWith('/answer/submit')))).toHaveLength(0); await begin(page);
  await expect(page.getByText('1 / 3', { exact: true })).toBeVisible(); await low(page).check(); await next(page).click(); await high(page).check();
  await page.getByRole('button', { name: 'Câu trước đó', exact: true }).click(); await expect(low(page)).toBeChecked();
  await page.reload(); await expect(low(page)).toBeChecked(); expect(calls.filter(c => c.path.endsWith('/test-session'))).toHaveLength(1);
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '2');
});
test('double submission sends one five-point payload, clears only confirmed draft and navigates with attemptId', async ({ page }) => {
  let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; }); const calls = await fixture(page, { submitGate: gate });
  await page.goto('/assessment'); await fill(page); const submit = submitButton(page); await submit.dblclick();
  await expect.poll(() => calls.filter(c => c.path.endsWith('/answer/submit')).length).toBe(1);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('aihn.assessment.likert5.v2.71')!).needsReview)).toBe(true); release();
  await expect(page).toHaveURL(/\/assessment\/results\/501$/); expect(calls.find(c => c.path.endsWith('/answer/submit'))?.body).toEqual({ attemptId: 501, answers: [{ questionId: 11, value: 4 }, { questionId: 22, value: 0 }, { questionId: 33, value: null }] });
  expect(await page.evaluate(() => localStorage.getItem('aihn.assessment.likert5.v2.71'))).toBeNull();
});
for (const failure of ['network', 'malformed', 'wrong-id', '400', '503', 'timeout'] as const) test(`submit ${failure} preserves draft and never automatically replays`, async ({ page }) => {
  const calls = await fixture(page, { failure }); await page.goto('/assessment'); await fill(page); await submitButton(page).click();
  await expect(page.getByRole('alert')).toBeVisible({ timeout: 15_000 }); await expect(unknown(page)).toBeChecked();
  expect(calls.filter(c => c.path.endsWith('/answer/submit'))).toHaveLength(1); expect(await page.evaluate(() => localStorage.getItem('aihn.assessment.likert5.v2.71'))).not.toBeNull();
  await page.reload(); await expect(unknown(page)).toBeChecked(); expect(calls.filter(c => c.path.endsWith('/answer/submit'))).toHaveLength(1);
});
test('unknown result is reviewed with GET and can be confirmed without another submit', async ({ page }) => {
  const options: Options = { failure: 'network', result: true }, calls = await fixture(page, options); await page.goto('/assessment'); await fill(page); await submitButton(page).click();
  await expect(page.getByRole('alert')).toBeVisible(); await page.getByRole('button', { name: 'Kiểm tra kết quả đã nộp' }).click();
  await expect(page).toHaveURL(/\/assessment\/results\/501$/); expect(calls.filter(c => c.path.endsWith('/answer/submit'))).toHaveLength(1);
  // The explicit confirmation read is followed by T09's independent deep-link read.
  await expect.poll(() => calls.filter(c => c.path.endsWith('/result/501')).length).toBe(2);
});
test('all unknown is explained and not submitted, also when the server finds it first', async ({ page }) => {
  const options: Options = {}, calls = await fixture(page, options); await page.goto('/assessment'); await fill(page, true); await submitButton(page).click();
  await expect(page.getByRole('alert')).toContainText('chưa tính được kết quả'); expect(calls.filter(c => c.path.endsWith('/answer/submit'))).toHaveLength(0);
  await high(page).check(); Object.assign(options, { failure: '400', submitCode: 'ALL_ANSWERS_UNKNOWN' }); await submitButton(page).click();
  await expect.poll(() => calls.filter(c => c.path.endsWith('/answer/submit')).length).toBe(1); await expect(page.getByRole('alert')).toContainText('chưa tính được kết quả');
});
test('changed account never sees the other owner draft', async ({ page }) => {
  const options: Options = {}, calls = await fixture(page, options); await page.goto('/assessment'); await begin(page); await high(page).check();
  await page.getByRole('banner').locator('button[aria-haspopup="menu"]').click();
  await page.getByRole('menuitem', { name: 'Đăng xuất', exact: true }).click(); options.owner = 72;
  await page.goto('/login'); await page.getByLabel('Email').fill('b@example.test'); await page.getByLabel('Mật khẩu', { exact: true }).fill('Password123!'); await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await page.goto('/assessment'); await expect(startButton(page)).toBeVisible(); await expect(high(page)).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('aihn.assessment.likert5.v2.71'))).not.toBeNull(); expect(await page.evaluate(() => localStorage.getItem('aihn.assessment.likert5.v2.72'))).toBeNull();
  await page.getByRole('banner').locator('button[aria-haspopup="menu"]').click();
  await page.getByRole('menuitem', { name: 'Đăng xuất', exact: true }).click(); options.owner = 71;
  await page.goto('/login'); await page.getByLabel('Email').fill('a@example.test'); await page.getByLabel('Mật khẩu', { exact: true }).fill('Password123!'); await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await page.goto('/assessment'); await expect(high(page)).toBeChecked(); expect(calls.filter(c => c.path.endsWith('/test-session'))).toHaveLength(1);
});
for (const width of [320, 390, 768, 769, 1024, 1025, 1440]) test(`long question, keyboard and touch targets at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: width === 768 ? 1024 : 900 }); await fixture(page, { long: true }); await page.goto('/assessment'); await begin(page);
  await high(page).focus(); await page.keyboard.press('Space'); await expect(high(page)).toBeChecked();
  await page.keyboard.press('Enter'); await expect(page.getByText('2 / 3', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  for (const control of await page.locator('.holland-page button:visible, .holland-page a:visible, .holland-choice:visible').all()) { const box = await control.boundingBox(); expect(box?.height).toBeGreaterThanOrEqual(44); }
});

test('GET retry and empty bank do not create attempts', async ({ page }) => {
  const options: Options = { getError: true }, calls = await fixture(page, options); await page.goto('/assessment');
  await expect(page.getByRole('heading', { name: 'Không tải được bộ câu hỏi.' })).toBeVisible(); options.getError = false; options.empty = true;
  await page.getByRole('button', { name: 'Tải lại câu hỏi' }).click(); await expect(page.getByRole('heading', { name: 'Bộ đề chưa có câu hỏi.' })).toBeVisible(); await expect(startButton(page)).toHaveCount(0);
  options.empty = false; await page.getByRole('button', { name: 'Tải lại câu hỏi' }).click(); await expect(startButton(page)).toBeVisible(); expect(calls.filter(c => c.path.endsWith('/test-session'))).toHaveLength(0);
});
test('incompatible version is reported and preserved until explicit discard', async ({ page }) => {
  await fixture(page); await page.goto('/assessment'); await begin(page); await high(page).check();
  const raw = await page.evaluate(() => { const key = 'aihn.assessment.likert5.v2.71', draft = JSON.parse(localStorage.getItem(key)!); draft.version = 3; const raw = JSON.stringify(draft); localStorage.setItem(key, raw); return raw; });
  await page.reload(); await expect(page.getByRole('heading', { name: 'Bản nháp cần kiểm tra lại' })).toBeVisible(); expect(await page.evaluate(() => localStorage.getItem('aihn.assessment.likert5.v2.71'))).toBe(raw);
  await page.getByRole('button', { name: 'Bỏ bản nháp' }).click(); await page.getByRole('button', { name: 'Giữ bản nháp' }).click(); expect(await page.evaluate(() => localStorage.getItem('aihn.assessment.likert5.v2.71'))).toBe(raw);
  await page.getByRole('button', { name: 'Bỏ bản nháp' }).click(); await page.getByRole('region', { name: 'Xác nhận bỏ bản nháp', exact: true }).getByRole('button', { name: 'Bỏ bản nháp', exact: true }).click(); await expect(startButton(page)).toBeVisible();
});
test('changing the public question bank keeps a started draft and its answers', async ({ page }) => {
  const options: Options = {}; await fixture(page, options); await page.goto('/assessment'); await begin(page); await high(page).check();
  const saved = await page.evaluate(() => localStorage.getItem('aihn.assessment.likert5.v2.71')); options.long = true; await page.reload();
  await expect(high(page)).toBeChecked(); expect(await page.evaluate(() => localStorage.getItem('aihn.assessment.likert5.v2.71'))).toBe(saved);
});
test('session count mismatch is reported and starting again reopens the same attempt', async ({ page }) => {
  const options: Options = { count: 4 }, calls = await fixture(page, options); await page.goto('/assessment'); await startButton(page).click();
  await expect(page.getByRole('alert')).toContainText('Chưa khớp bộ câu hỏi'); options.count = undefined; await begin(page);
  await expect(page.getByText('1 / 3', { exact: true })).toBeVisible(); expect(calls.filter(c => c.path.endsWith('/test-session'))).toHaveLength(2);
});
test('failed start can be tried again without a checkpoint screen', async ({ page }) => {
  const options: Options = { startFailure: true }; await fixture(page, options); await page.goto('/assessment'); await startButton(page).click();
  await expect(page.getByRole('alert')).toContainText('Chưa mở được bài'); options.startFailure = false; await page.reload(); await begin(page); await expect(high(page)).toBeVisible();
});
test('an assessment finished elsewhere opens its result card instead of an error', async ({ page }) => {
  const options: Options = { startCode: 'ASSESSMENT_ALREADY_COMPLETED' }; await fixture(page, options); await page.goto('/assessment'); await expect(startButton(page)).toBeVisible();
  options.completed = true; await startButton(page).click(); await expect(page.getByText('Đã có kết quả Holland')).toBeVisible(); await expect(page.getByRole('alert')).toHaveCount(0);
});
test('digit keys choose the six levels in order', async ({ page }) => {
  await fixture(page); await page.goto('/assessment'); await begin(page);
  for (const [key, name] of [['1', 'Rất không thích'], ['2', 'Không thích'], ['3', 'Bình thường'], ['4', 'Thích'], ['5', 'Rất thích'], ['6', 'Không rõ']] as const) { await page.keyboard.press(key); await expect(level(page, name)).toBeChecked(); }
  await page.keyboard.press('7'); await expect(unknown(page)).toBeChecked(); await expect(page.getByRole('radio')).toHaveCount(6);
});
test('result card links to the result and chat; restart needs confirmation and starts clean', async ({ page }) => {
  const options: Options = { completed: true }, calls = await fixture(page, options); await page.goto('/assessment');
  await expect(page.getByText('14/10/2026, 14:00')).toBeVisible(); await expect(page.getByRole('link', { name: 'Xem kết quả', exact: true })).toHaveAttribute('href', '/assessment/results/501');
  await expect(page.getByRole('link', { name: 'Trò chuyện với AIHN →', exact: true })).toHaveAttribute('href', '/advisor'); await expect(startButton(page)).toHaveCount(0);
  const open = page.getByRole('button', { name: 'Làm lại từ đầu', exact: true }), dialog = page.getByRole('dialog', { name: 'Làm lại từ đầu?' });
  await open.click(); await expect(dialog).toContainText('Toàn bộ kết quả trắc nghiệm, Hành trình và lịch sử trò chuyện sẽ bị xóa.');
  await dialog.getByRole('button', { name: 'Giữ kết quả' }).click(); await expect(dialog).toHaveCount(0); expect(calls.filter(c => c.method === 'DELETE')).toHaveLength(0);
  await page.evaluate(() => { sessionStorage.setItem('aihn.advisor.draft.v1.71.chat', '{}'); sessionStorage.setItem('aihn.advisor.draft.v1.72.chat', '{}'); });
  await open.click(); await dialog.getByRole('button', { name: 'Xóa và làm lại' }).click();
  await expect(startButton(page)).toBeVisible(); expect(calls.filter(c => c.method === 'DELETE').map(c => c.path)).toEqual(['/api/v1/test-session/mine']);
  expect(await page.evaluate(() => [sessionStorage.getItem('aihn.advisor.draft.v1.71.chat'), sessionStorage.getItem('aihn.advisor.draft.v1.72.chat')])).toEqual([null, '{}']);
});
for (const [resetStatus, resetCode, text] of [[423, 'CHAT_IN_PROGRESS', 'AIHN đang trả lời, bạn thử lại sau ít giây.'], [503, 'AI_UNAVAILABLE', 'Chưa xóa được, bạn thử lại sau.']] as const) test(`restart refused with ${resetCode} keeps the result`, async ({ page }) => {
  const options: Options = { completed: true, resetStatus, resetCode }, calls = await fixture(page, options); await page.goto('/assessment');
  await page.getByRole('button', { name: 'Làm lại từ đầu', exact: true }).click(); const dialog = page.getByRole('dialog', { name: 'Làm lại từ đầu?' });
  await dialog.getByRole('button', { name: 'Xóa và làm lại' }).click(); await expect(dialog.getByRole('alert')).toHaveText(text);
  await dialog.getByRole('button', { name: 'Giữ kết quả' }).click(); await expect(page.getByText('Đã có kết quả Holland')).toBeVisible(); expect(calls.filter(c => c.method === 'DELETE')).toHaveLength(1);
});
test('storage denial is honest and choices remain usable in the current page', async ({ page }) => {
  await fixture(page); await page.addInitScript(() => {
    const get = Storage.prototype.getItem, set = Storage.prototype.setItem;
    Storage.prototype.getItem = function(key) { if (key.startsWith('aihn.assessment.')) throw new Error('denied'); return get.call(this, key); };
    Storage.prototype.setItem = function(key, value) { if (key.startsWith('aihn.assessment.')) throw new Error('denied'); return set.call(this, key, value); };
  }); await page.goto('/assessment'); await expect(page.getByRole('note')).toContainText('Chưa lưu được trên thiết bị'); await begin(page); await high(page).check();
  await expect(page.getByRole('status')).toHaveText('Chưa lưu trên thiết bị'); await expect(high(page)).toBeChecked();
});
test('unknown 404 preserves the draft and only explicit retry sends another request', async ({ page }) => {
  const options: Options = { failure: 'network' }, calls = await fixture(page, options); await page.goto('/assessment'); await fill(page); await submitButton(page).click();
  await expect(page.getByRole('alert')).toBeVisible(); const retry = page.getByRole('button', { name: 'Nộp lại sau khi kiểm tra' }); await expect(retry).toBeDisabled();
  await page.getByRole('button', { name: 'Kiểm tra kết quả đã nộp' }).click(); await expect(page.getByRole('alert')).toContainText('có thể đang được xử lý'); await expect(retry).toBeEnabled();
  expect(calls.filter(c => c.path.endsWith('/answer/submit'))).toHaveLength(1); options.failure = undefined; await retry.click(); await expect(page).toHaveURL(/\/assessment\/results\/501$/); expect(calls.filter(c => c.path.endsWith('/answer/submit'))).toHaveLength(2);
});
test('pending submission aborted by navigation keeps uncertainty on remount', async ({ page }) => {
  let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; }); const calls = await fixture(page, { submitGate: gate });
  await page.goto('/assessment'); await fill(page); await submitButton(page).click(); await expect(page.getByRole('button', { name: 'Đang nộp…' })).toBeDisabled();
  await page.goto('/dashboard'); release(); await page.goto('/assessment'); await expect(page.getByRole('button', { name: 'Kiểm tra kết quả đã nộp' })).toBeVisible(); await expect(unknown(page)).toBeChecked();
  expect(calls.filter(c => c.path.endsWith('/answer/submit'))).toHaveLength(1); await expect(page).toHaveURL(/\/assessment$/);
});
test('401 with a rejected renewal preserves the owner draft without replay', async ({ page }) => {
  const calls = await fixture(page, { failure: '401' }); await page.goto('/assessment'); await fill(page); await submitButton(page).click();
  await expect(page).toHaveURL(/\/login/); expect(calls.filter(c => c.path.endsWith('/answer/submit'))).toHaveLength(1); expect(calls.filter(c => c.path.endsWith('/refresh'))).toHaveLength(1);
  expect(await page.evaluate(() => localStorage.getItem('aihn.assessment.likert5.v2.71'))).not.toBeNull();
});

test('welcome view loads without starting an attempt and keeps the lowest level as an answer across reload', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const calls = await fixture(page); await page.goto('/assessment');
  await expect(page.getByRole('heading', { name: 'Trắc nghiệm Holland RIASEC', exact: true })).toBeVisible();
  expect(calls.filter(c => c.path.endsWith('/test-session'))).toHaveLength(0);
  await begin(page); await low(page).check();
  await page.reload();
  await expect(low(page)).toBeChecked(); await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  expect(calls.filter(c => c.path.endsWith('/test-session'))).toHaveLength(1);
  await page.getByText(/^Xem biểu đồ sở thích tạm thời/).click();
  await expect(page.locator('[data-live-riasec]').getByRole('img')).toHaveAccessibleDescription(/I: 0%/);
});

for (const width of [390, 768, 1440]) test(`Holland source welcome and question capture at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: width === 768 ? 1024 : 900 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  await fixture(page); await page.goto('/assessment'); await expect(startButton(page)).toBeVisible();
  await page.screenshot({ path: `.superpowers/ui-sync/P21/holland-welcome-${width}.png`, fullPage: true });
  await begin(page); await high(page).check();
  await page.screenshot({ path: `.superpowers/ui-sync/P21/holland-question-${width}.png`, fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
