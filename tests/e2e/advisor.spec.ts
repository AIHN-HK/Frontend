import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { advisorFixture, chatHistory, welcomeText } from './advisor.fixture';
import type { AdvisorOptions } from './advisor.fixture';

const input = (page: Page) => page.getByLabel('Câu hỏi của bạn', { exact: true });
const send = (page: Page) => page.getByRole('button', { name: 'Gửi ↑', exact: true });
const log = (page: Page) => page.getByRole('log', { name: 'Tin nhắn hội thoại' });
const ready = (page: Page) => expect(page.getByText('Đã kết nối · Sẵn sàng trò chuyện', { exact: true })).toBeVisible();
const asks = (fixture: Awaited<ReturnType<typeof advisorFixture>>) => fixture.commands.filter(command => command.event === 'ask');
async function open(page: Page, options: AdvisorOptions = {}) {
  const fixture = await advisorFixture(page, options);
  await page.goto('/advisor');
  await ready(page);
  return fixture;
}
async function ask(page: Page, question: string) {
  await input(page).fill(question);
  await send(page).click();
}

test('opening the page connects once to the only chat and old session links select nothing', async ({ page }) => {
  const fixture = await advisorFixture(page);
  await page.goto('/advisor?sessionId=21');
  await ready(page);
  await expect(page).toHaveURL(/\/advisor$/);
  await expect(log(page)).toContainText('Câu trả lời đã lưu từ máy chủ.');
  expect(fixture.handshakes).toEqual([{ token: 'access' }]);
  await expect(page.getByRole('button', { name: /Cuộc trò chuyện mới|Xóa hội thoại/ })).toHaveCount(0);
  expect(fixture.requests.some(request => request.path.includes('/chat/sessions'))).toBe(false);
});

test('first visit shows the server welcome and three prompts; a prompt is sent once', async ({ page }) => {
  const fixture = await open(page, { firstTime: true });
  await expect(page.getByRole('article', { name: 'Lời chào của AIHN' })).toContainText(welcomeText);
  for (const prompt of ['Mình chưa biết mình thích gì', 'Mình phân vân giữa 2 nghề', 'Giải thích kết quả Holland giúp mình'])
    await expect(page.getByRole('button', { name: prompt, exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Mình phân vân giữa 2 nghề', exact: true }).click();
  await expect(log(page)).toContainText('Trả lời từ máy chủ.');
  expect(asks(fixture)).toEqual([{ event: 'ask', data: { sessionId: 100, content: 'Mình phân vân giữa 2 nghề' } }]);
  await expect(page.getByRole('button', { name: 'Mình chưa biết mình thích gì', exact: true })).toHaveCount(0);
  await page.reload();
  await expect(log(page)).toContainText('Trả lời từ máy chủ.');
  await expect(page.getByRole('article', { name: 'Lời chào của AIHN' })).toHaveCount(0);
});

test('a finished turn is added once after saved messages and the chat continues after reload', async ({ page }) => {
  const fixture = await open(page);
  await input(page).fill('   ');
  await expect(send(page)).toBeDisabled();
  await input(page).fill('Em cần chuẩn bị gì?');
  await send(page).dblclick();
  await expect(log(page).getByRole('article')).toHaveCount(4);
  await expect(page.getByRole('article', { name: 'Câu trả lời đang nhận' })).toHaveCount(0);
  await expect(log(page).getByText('Trả lời từ máy chủ.', { exact: true })).toHaveCount(1);
  await expect(log(page).getByText('Em cần chuẩn bị gì?', { exact: true })).toHaveCount(1);
  expect(asks(fixture)).toHaveLength(1);
  await expect(input(page)).toHaveValue('');
  await page.reload();
  await ready(page);
  await expect(log(page).getByRole('article')).toHaveCount(4);
  await ask(page, 'Hỏi tiếp');
  await expect(log(page).getByRole('article')).toHaveCount(6);
});

test('older messages load while scrolling up, keep the reading position and mark each session', async ({ page }) => {
  const fixture = await open(page, { history: chatHistory(70, 40) });
  await expect(log(page).getByRole('article')).toHaveCount(30);
  await expect(log(page).getByText('Trả lời số 70.', { exact: true })).toBeInViewport();
  await expect(log(page).getByText(/^Buổi 2 · 14\/10\/2026$/)).toHaveCount(1);
  await log(page).evaluate(node => { node.scrollTop = 60; });
  await expect(log(page).getByRole('article')).toHaveCount(60);
  // The message that was at the top before loading is still on screen.
  await expect(log(page).getByText('Câu hỏi số 41.', { exact: true })).toBeInViewport();
  await expect(log(page).getByText(/^Buổi 1 · 13\/10\/2026$/)).toHaveCount(1);
  await log(page).evaluate(node => { node.scrollTop = 0; });
  await expect(log(page).getByRole('article')).toHaveCount(70);
  await expect(page.getByRole('button', { name: 'Xem tin nhắn cũ hơn' })).toHaveCount(0);
  const pages = fixture.requests.filter(request => request.path.endsWith('/journey/messages'));
  expect(pages.map(request => request.query.get('before'))).toEqual([null, fixture.stored[40]!.created_at, fixture.stored[10]!.created_at]);
});

test('a failed older page keeps current messages and retries only on request', async ({ page }) => {
  const options: AdvisorOptions = { history: chatHistory(40) }, fixture = await open(page, options);
  await expect(log(page).getByRole('article')).toHaveCount(30);
  options.messagesStatus = 503;
  await log(page).evaluate(node => { node.scrollTop = 0; });
  await expect(page.getByText('Chưa tải được tin nhắn cũ.')).toBeVisible();
  await expect(log(page).getByRole('article')).toHaveCount(30);
  const before = fixture.requests.length;
  for (const top of [40, 10]) await log(page).evaluate((node, value) => new Promise<void>(resolve => {
    node.addEventListener('scroll', () => { requestAnimationFrame(() => { resolve(); }); }, { once: true });
    node.scrollTop = value;
  }), top);
  expect(fixture.requests).toHaveLength(before);
  options.messagesStatus = 200;
  await page.getByRole('button', { name: 'Xem tin nhắn cũ hơn' }).click();
  await expect(log(page).getByRole('article')).toHaveCount(40);
});

for (const problem of ['503', 'malformed']) test(`chat history ${problem} blocks sending until it is loaded again`, async ({ page }) => {
  const options: AdvisorOptions = problem === '503' ? { messagesStatus: 503 } : { messages: [{ role: 'admin', content: 'Sai', created_at: '2026-10-14T07:00:00Z', session_no: 1 }] };
  const fixture = await advisorFixture(page, options);
  await page.goto('/advisor');
  await expect(page.getByText('Chưa tải được cuộc trò chuyện của bạn.')).toBeVisible();
  await input(page).fill('Câu hỏi');
  await expect(send(page)).toBeDisabled();
  options.messagesStatus = undefined; options.messages = undefined;
  await page.getByRole('button', { name: 'Tải lại tin nhắn', exact: true }).click();
  await expect(log(page)).toContainText('Câu trả lời đã lưu từ máy chủ.');
  await expect(send(page)).toBeEnabled();
  expect(asks(fixture)).toHaveLength(0);
});

test('early tokens wait for the acknowledged turn and foreign frames never reach the reply', async ({ page }) => {
  const options: AdvisorOptions = { mode: 'early' }, fixture = await open(page, options);
  await ask(page, 'Câu hỏi sớm');
  await expect(log(page)).toContainText('Trả lời từ máy chủ.');
  options.mode = 'hold';
  await ask(page, 'Câu hỏi sau');
  const reply = page.getByRole('article', { name: 'Câu trả lời đang nhận' });
  await expect(reply).toContainText('Trả lời');
  fixture.emit('answer_token', { sessionId: 21, turnId: 'turn-2', content: 'WRONG SESSION' });
  fixture.emit('answer_token', { sessionId: 100, turnId: 'turn-1', content: 'WRONG TURN' });
  fixture.emit('answer_token', { ...fixture.current(), content: 'đúng lượt' });
  await expect(reply).toContainText('đúng lượt');
  await expect(log(page)).not.toContainText('WRONG');
});

test('a failed turn keeps the question, asks for a review and never replays by itself', async ({ page }) => {
  const options: AdvisorOptions = { mode: 'failed' }, fixture = await open(page, options);
  await ask(page, 'Câu hỏi cần giữ');
  await expect(page.getByRole('alert')).toContainText('Câu hỏi vẫn được giữ để kiểm tra.');
  await expect(input(page)).toHaveValue('Câu hỏi cần giữ');
  await expect(send(page)).toBeDisabled();
  expect(asks(fixture)).toHaveLength(1);
  await page.getByRole('button', { name: 'Kiểm tra lịch sử', exact: true }).click();
  await page.getByRole('button', { name: 'Đã kiểm tra lịch sử', exact: true }).click();
  options.mode = 'complete';
  await send(page).click();
  await expect(log(page)).toContainText('Trả lời từ máy chủ.');
  await expect(log(page).getByText('Câu hỏi cần giữ', { exact: true })).toHaveCount(1);
  expect(asks(fixture)).toHaveLength(2);
});

test('stop sends one cancellation, keeps the question and rejects late tokens', async ({ page }) => {
  const fixture = await open(page, { mode: 'hold' });
  await ask(page, 'Câu hỏi dừng');
  await expect(log(page)).toContainText('Trả lời ');
  await page.getByRole('button', { name: '■ Dừng', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Câu hỏi vẫn được giữ để kiểm tra.');
  await expect(input(page)).toHaveValue('Câu hỏi dừng');
  fixture.emit('answer_token', { ...fixture.current(), content: 'LATE TOKEN' });
  await expect(log(page)).not.toContainText('LATE TOKEN');
  expect(fixture.commands.filter(command => command.event === 'stop_generation')).toHaveLength(1);
  expect(asks(fixture)).toHaveLength(1);
});

test('a lost connection keeps the question and reconnects to the same chat only on request', async ({ page }) => {
  const fixture = await open(page, { mode: 'hold' });
  await ask(page, 'Câu hỏi ngắt kết nối');
  await expect(log(page)).toContainText('Trả lời ');
  await fixture.sockets[0]!.close();
  await expect(page.getByRole('alert')).toContainText('Hội thoại bị mất kết nối.');
  await expect(input(page)).toHaveValue('Câu hỏi ngắt kết nối');
  expect(fixture.sockets).toHaveLength(1);
  await page.getByRole('button', { name: 'Kết nối lại', exact: true }).click();
  await ready(page);
  expect(fixture.sockets).toHaveLength(2);
  expect(asks(fixture)).toHaveLength(1);
  await page.reload();
  await expect(input(page)).toHaveValue('Câu hỏi ngắt kết nối');
  expect(asks(fixture)).toHaveLength(1);
});

test('an unacknowledged question times out and its draft survives leaving the page', async ({ page }) => {
  await page.clock.install();
  const fixture = await open(page, { mode: 'silent' });
  await ask(page, 'Không nhận được ack');
  const waiting = page.getByRole('status', { name: 'AIHN đang suy nghĩ', exact: true });
  await expect(waiting).toBeVisible();
  await page.clock.fastForward(16_000);
  await expect(page.getByRole('alert')).toContainText('Câu hỏi vẫn được giữ để kiểm tra.');
  await expect(waiting).toHaveCount(0);
  await page.goto('/settings');
  await page.goto('/advisor');
  await expect(input(page)).toHaveValue('Không nhận được ack');
  expect(asks(fixture)).toHaveLength(1);
});

test('no assessment locks the chat without a socket', async ({ page }) => {
  const fixture = await advisorFixture(page, { assessment: false });
  await page.goto('/advisor');
  await expect(page.getByRole('heading', { name: 'Làm trắc nghiệm Holland trước nhé' })).toBeVisible();
  expect(fixture.sockets).toHaveLength(0);
});

test('a refused connection locks the chat even when the cached history still has a result', async ({ page }) => {
  const fixture = await advisorFixture(page, { refuse: true });
  await page.goto('/advisor');
  await expect(page.getByRole('heading', { name: 'Làm trắc nghiệm Holland trước nhé' })).toBeVisible();
  expect(fixture.sockets).toHaveLength(1);
});

test('a question over 5000 characters cannot be sent; Enter sends and Shift+Enter breaks the line', async ({ page }) => {
  const fixture = await open(page);
  await input(page).fill('x'.repeat(5001));
  await expect(send(page)).toBeDisabled();
  await expect(page.getByText('Tối đa 5.000 ký tự.', { exact: true })).toBeVisible();
  await input(page).fill('Dòng một');
  await input(page).press('Shift+Enter');
  await input(page).pressSequentially('Dòng hai');
  await input(page).press('Enter');
  await expect(log(page)).toContainText('Trả lời từ máy chủ.');
  expect(asks(fixture)).toEqual([{ event: 'ask', data: { sessionId: 100, content: 'Dòng một\nDòng hai' } }]);
});

test('a question passed in the link fills the box once and is not sent', async ({ page }) => {
  const fixture = await advisorFixture(page);
  await page.goto(`/advisor?prompt=${encodeURIComponent('Nghề này hợp không')}`);
  await expect(input(page)).toHaveValue('Nghề này hợp không');
  await expect(page).toHaveURL(/\/advisor$/);
  await ready(page);
  expect(asks(fixture)).toHaveLength(0);
  await input(page).fill('');
  await page.reload();
  await ready(page);
  await expect(input(page)).toHaveValue('');
});

test('private messages and drafts are gone after another student signs in', async ({ page }) => {
  const options: AdvisorOptions = { mode: 'hold' }, fixture = await open(page, options);
  await ask(page, 'Riêng tư của A');
  await expect(log(page)).toContainText('Trả lời ');
  await page.getByRole('banner').locator('button[aria-haspopup="menu"]').click();
  await page.getByRole('menuitem', { name: 'Đăng xuất', exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
  await expect.poll(() => fixture.closed.length).toBe(1);
  options.owner = 72;
  await page.getByLabel('Email').fill('b@example.test');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('Password123!');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/advisor$/);
  await ready(page);
  await expect(input(page)).toHaveValue('');
  await expect(page.getByText('Riêng tư của A')).toHaveCount(0);
  await expect(page.getByText('Câu hỏi đã lưu')).toHaveCount(0);
});

test('expired socket authentication renews the same connection and keeps the question', async ({ page }) => {
  const fixture = await open(page, { mode: 'hold' });
  await ask(page, 'Chờ xác thực');
  await expect(log(page)).toContainText('Trả lời ');
  fixture.emit('error', { message: 'Session access denied or authentication expired' });
  await expect(page.getByRole('alert').first()).toContainText('Cần xác thực lại');
  await page.getByRole('button', { name: 'Xác thực lại', exact: true }).click();
  await expect.poll(() => fixture.commands.filter(command => command.event === 'refresh_auth')).toEqual([{ event: 'refresh_auth', data: { token: 'rotated-access' } }]);
  expect(fixture.sockets).toHaveLength(1);
  expect(asks(fixture)).toHaveLength(1);
  await expect(input(page)).toHaveValue('Chờ xác thực');
});

test('a connection for another owner is rejected', async ({ page }) => {
  const fixture = await advisorFixture(page, { connectedOwner: 72 });
  await page.goto('/advisor');
  await expect(page.getByRole('alert')).toContainText('Chưa mở được cuộc trò chuyện.');
  await expect(page.getByRole('button', { name: 'Kết nối lại', exact: true })).toBeVisible();
  expect(asks(fixture)).toHaveLength(0);
});

for (const width of [320, 390, 768, 1024, 1440]) test(`long messages and the composer fit ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: width === 768 ? 1024 : 844 });
  await open(page, { long: true });
  await expect(log(page)).toContainText('Nội dung AI đã lưu');
  await input(page).fill('Dòng một\nDòng hai');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await input(page).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await expect(input(page)).toBeInViewport();
  await expect(send(page)).toBeInViewport();
});
