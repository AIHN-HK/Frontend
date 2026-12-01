import { expect, test } from '@playwright/test';
import { advisorFixture } from './advisor.fixture';
import type { AdvisorOptions } from './advisor.fixture';
const connect = (page: import('@playwright/test').Page) => page.getByRole('button', { name: 'Kết nối', exact: true });
const input = (page: import('@playwright/test').Page) => page.getByLabel('Câu hỏi của bạn', { exact: true });
const send = (page: import('@playwright/test').Page) => page.getByRole('button', { name: 'Gửi', exact: true });
const log = (page: import('@playwright/test').Page) => page.getByRole('log', { name: 'Tin nhắn hội thoại' });
test('history deep link hydrates actual messages without a socket or invented context', async ({ page }) => {
  const fixture = await advisorFixture(page); await page.goto('/advisor?sessionId=21'); await expect(page.getByRole('heading', { name: 'Hỏi AIHN', exact: true })).toBeVisible(); await expect(log(page)).toContainText('Câu trả lời đã lưu từ máy chủ.'); expect(fixture.sockets).toHaveLength(0);
  await expect(page.getByText('Bạn đang đọc lại hội thoại đã lưu.', { exact: true })).toBeVisible(); await expect(send(page)).toBeDisabled(); await page.reload(); await expect(log(page)).toContainText('Câu hỏi đã lưu'); expect(fixture.sockets).toHaveLength(0); await expect(page.getByText(/92%|ISC \(I: 88%|Kỹ sư Phần mềm \(92/)).toHaveCount(0);
});
test('explicit connection, blank/double send, server stream/end and reload persistence', async ({ page }) => {
  const fixture = await advisorFixture(page); await page.goto('/advisor'); await expect(connect(page)).toBeVisible(); expect(fixture.sockets).toHaveLength(0); await connect(page).dblclick(); await expect(page).toHaveURL(/sessionId=100/); expect(fixture.handshakes).toEqual([{ token: 'access' }]);
  await input(page).fill('   '); await expect(send(page)).toBeDisabled(); expect(fixture.commands.filter(c => c.event === 'ask')).toHaveLength(0); await input(page).fill('Em cần chuẩn bị gì?'); await send(page).dblclick(); await expect(log(page)).toContainText('Trả lời từ máy chủ.'); expect(fixture.commands.filter(c => c.event === 'ask')).toEqual([{ event: 'ask', data: { sessionId: 100, content: 'Em cần chuẩn bị gì?' } }]);
  await expect(input(page)).toHaveValue(''); await page.reload(); await expect(log(page)).toContainText('Trả lời từ máy chủ.'); expect(fixture.sockets).toHaveLength(1);
});
test('early token waits for correlated queue and wrong session/turn frames never contaminate a reply', async ({ page }) => {
  const fixture = await advisorFixture(page, { mode: 'hold' }); await page.goto('/advisor'); await connect(page).click(); await expect(page).toHaveURL(/sessionId=100/); await input(page).fill('Câu hỏi'); await send(page).click(); await expect(log(page)).toContainText('Trả lời ');
  fixture.emit('answer_token', { sessionId: 21, turnId: 'turn-1', content: 'WRONG SESSION' }); fixture.emit('answer_token', { sessionId: 100, turnId: 'wrong-turn', content: 'WRONG TURN' }); fixture.emit('answer_end', { sessionId: 100, turnId: 'wrong-turn', status: 'completed' }); await expect(send(page)).toBeDisabled(); await expect(log(page)).not.toContainText('WRONG');
  fixture.stored.get(100)!.push({ id: 33, sessionId: 100, role: 'assistant', content: 'Nội dung đã lưu đúng.', createdAt: '2026-10-14T07:00:02Z', checkpoint: 0 }); fixture.emit('answer_end', { ...fixture.current(), status: 'completed' }); await expect(log(page)).toContainText('Nội dung đã lưu đúng.');
});
test('token arriving before queue ack is matched after acknowledgement', async ({ page }) => {
  await advisorFixture(page, { mode: 'early' }); await page.goto('/advisor'); await connect(page).click(); await expect(page).toHaveURL(/sessionId=100/); await input(page).fill('Câu hỏi sớm'); await send(page).click(); await expect(log(page)).toContainText('Trả lời từ máy chủ.'); await expect(input(page)).toHaveValue('');
});
test('failed terminal and duplicate answer_error retain draft, require read review and never replay', async ({ page }) => {
  const options: AdvisorOptions = { mode: 'failed' }, fixture = await advisorFixture(page, options); await page.goto('/advisor'); await connect(page).click(); await expect(page).toHaveURL(/sessionId=100/); await input(page).fill('Câu hỏi cần giữ'); await send(page).click(); await expect(page.getByRole('alert')).toContainText('Câu hỏi vẫn được giữ để kiểm tra.'); await expect(input(page)).toHaveValue('Câu hỏi cần giữ'); await expect(send(page)).toBeDisabled(); expect(fixture.commands.filter(c => c.event === 'ask')).toHaveLength(1);
  await page.getByRole('button', { name: 'Kiểm tra lịch sử', exact: true }).click(); await expect(log(page)).toContainText('Câu hỏi cần giữ'); await page.getByRole('button', { name: 'Đã kiểm tra lịch sử', exact: true }).click(); options.mode = 'complete'; await send(page).click(); await expect(log(page)).toContainText('Trả lời từ máy chủ.'); expect(fixture.commands.filter(c => c.event === 'ask')).toHaveLength(2);
});
test('stop sends one cancellation, keeps draft/partial and rejects late tokens', async ({ page }) => {
  const fixture = await advisorFixture(page, { mode: 'hold' }); await page.goto('/advisor'); await connect(page).click(); await expect(page).toHaveURL(/sessionId=100/); await input(page).fill('Câu hỏi dừng'); await send(page).click(); await expect(log(page)).toContainText('Trả lời '); await page.getByRole('button', { name: 'Dừng trả lời', exact: true }).dblclick(); await expect(page.getByRole('alert')).toContainText('Câu hỏi vẫn được giữ để kiểm tra.'); await expect(input(page)).toHaveValue('Câu hỏi dừng'); fixture.emit('answer_token', { ...fixture.current(), content: 'LATE TOKEN' }); await expect(log(page)).not.toContainText('LATE TOKEN'); expect(fixture.commands.filter(c => c.event === 'stop_generation')).toHaveLength(1); expect(fixture.commands.filter(c => c.event === 'ask')).toHaveLength(1);
});
test('disconnect preserves uncertain question, never reconnects or replays and explicit new connection is separate', async ({ page }) => {
  const fixture = await advisorFixture(page, { mode: 'hold' }); await page.goto('/advisor'); await connect(page).click(); await expect(page).toHaveURL(/sessionId=100/); await input(page).fill('Câu hỏi ngắt kết nối'); await send(page).click(); await expect(log(page)).toContainText('Trả lời '); await fixture.sockets[0]!.close(); await expect(page.getByRole('alert')).toContainText('Câu hỏi vẫn được giữ để kiểm tra.'); await expect(input(page)).toHaveValue('Câu hỏi ngắt kết nối'); expect(fixture.sockets).toHaveLength(1);
  await page.reload(); await expect(input(page)).toHaveValue('Câu hỏi ngắt kết nối'); await expect(send(page)).toBeDisabled(); expect(fixture.sockets).toHaveLength(1); await page.getByRole('button', { name: 'Hội thoại mới', exact: true }).click(); await connect(page).click(); await expect(page).toHaveURL(/sessionId=101/); expect(fixture.sockets).toHaveLength(2); expect(fixture.commands.filter(c => c.event === 'ask')).toHaveLength(1);
});
test('ack timeout leaves bounded sending and draft survives route unmount', async ({ page }) => {
  const fixture = await advisorFixture(page, { mode: 'silent' }); await page.clock.install(); await page.goto('/advisor'); await connect(page).click(); await expect(page).toHaveURL(/sessionId=100/); await input(page).fill('Không nhận được ack'); await send(page).click(); await page.clock.fastForward(16_000); await expect(page.getByRole('alert')).toContainText('Câu hỏi vẫn được giữ để kiểm tra.'); await expect(send(page)).toBeDisabled(); expect(fixture.commands.filter(c => c.event === 'ask')).toHaveLength(1);
  await page.goto('/history'); await page.goto('/advisor?sessionId=100'); await expect(input(page)).toHaveValue('Không nhận được ack'); expect(fixture.sockets).toHaveLength(1);
});
test('session switch cleans socket, keeps records separated and late history does not overwrite selection', async ({ page }) => {
  const fixture = await advisorFixture(page, { mode: 'hold' }); await page.goto('/advisor'); await connect(page).click(); await expect(page).toHaveURL(/sessionId=100/); await input(page).fill('Lượt đang chạy'); await send(page).click(); await expect(log(page)).toContainText('Trả lời '); await page.getByLabel('Phiên tư vấn', { exact: true }).selectOption('21'); await expect(log(page)).toContainText('Câu trả lời đã lưu từ máy chủ.'); await expect(log(page)).not.toContainText('Lượt đang chạy'); await expect.poll(() => fixture.closed.length).toBe(1); expect(fixture.commands.filter(c => c.event === 'stop_generation')).toHaveLength(1);
});
test('missing assessment blocks creation but still allows reading history', async ({ page }) => {
  const fixture = await advisorFixture(page, { assessment: false }); await page.goto('/advisor'); await expect(page.getByText('Làm trắc nghiệm Holland để AIHN có cơ sở trao đổi cùng bạn.', { exact: true })).toBeVisible(); await expect(connect(page)).toHaveCount(0); expect(fixture.sockets).toHaveLength(0); await page.getByLabel('Phiên tư vấn', { exact: true }).selectOption('21'); await expect(log(page)).toContainText('Câu hỏi đã lưu');
});
for (const problem of ['403', 'malformed']) test(`historic ${problem} is an error and retry cannot invent messages`, async ({ page }) => {
  const options: AdvisorOptions = problem === '403' ? { messagesStatus: 403 } : { messages: [{ id: 1, sessionId: 999, role: 'assistant', content: 'Wrong owner', createdAt: '2026-10-14T07:00:00Z' }] }; const fixture = await advisorFixture(page, options); await page.goto('/advisor?sessionId=21'); await expect(page.getByText('Chưa tải được tin nhắn của hội thoại này.', { exact: true })).toBeVisible(); await expect(log(page)).not.toContainText('Wrong owner'); options.messagesStatus = 200; options.messages = undefined; await page.getByRole('button', { name: 'Tải lại tin nhắn', exact: true }).click(); await expect(log(page)).toContainText('Câu trả lời đã lưu từ máy chủ.'); expect(fixture.sockets).toHaveLength(0);
});
test('prompts fill composer without sending; 8000 character bound is enforced', async ({ page }) => {
  const fixture = await advisorFixture(page); await page.goto('/advisor'); await page.getByRole('button', { name: 'Lớp 11 nên chuẩn bị gì để chọn ngành?', exact: true }).click(); await expect(input(page)).toHaveValue('Lớp 11 nên chuẩn bị gì để chọn ngành?'); expect(fixture.commands).toHaveLength(0); await connect(page).click(); await expect(page).toHaveURL(/sessionId=100/); await expect(input(page)).toHaveValue('Lớp 11 nên chuẩn bị gì để chọn ngành?'); await input(page).fill('x'.repeat(8001)); await expect(send(page)).toBeDisabled(); await expect(page.getByText('Tối đa 8.000 ký tự.', { exact: true })).toBeVisible();
});
test('previous-owner stream and draft are never visible after logout/login B', async ({ page }) => {
  const options: AdvisorOptions = { mode: 'hold' }, fixture = await advisorFixture(page, options); await page.goto('/advisor'); await connect(page).click(); await expect(page).toHaveURL(/sessionId=100/); await input(page).fill('Riêng tư của A'); await send(page).click(); await expect(log(page)).toContainText('Trả lời '); await page.getByRole('banner').getByRole('button', { name: 'Học sinh 71', exact: true }).click(); await page.getByRole('menuitem', { name: 'Đăng xuất', exact: true }).click(); await expect(page).toHaveURL(/\/login/); options.owner = 72; options.assessment = false;
  await page.getByLabel('Email').fill('b@example.test'); await page.getByLabel('Mật khẩu', { exact: true }).fill('Password123!'); await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click(); await page.goto('/advisor'); await expect(input(page)).toHaveValue(''); await expect(page.getByText('Riêng tư của A', { exact: true })).toHaveCount(0); await expect(log(page)).not.toContainText('Trả lời '); await expect.poll(() => fixture.closed.length).toBe(1);
});
for (const width of [320,390,768,769,1024,1025,1440]) test(`advisor long history and keyboard composer fit ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: width === 390 ? 844 : width === 768 ? 1024 : 900 }); await advisorFixture(page, { long: true }); await page.goto('/advisor?sessionId=21'); await expect(log(page)).toContainText('Nội dung AI đã lưu'); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Hội thoại mới', exact: true }).click(); await connect(page).click(); await expect(page).toHaveURL(/sessionId=100/); await input(page).focus(); await expect(input(page)).toBeFocused(); await input(page).fill('Dòng một\nDòng hai'); await page.setViewportSize({ width, height: 450 }); await input(page).scrollIntoViewIfNeeded(); const box = await input(page).boundingBox(); expect(box?.height).toBeGreaterThanOrEqual(44); expect(box!.y + box!.height).toBeLessThanOrEqual(450 - (width <= 768 ? 64 : 0));
  for (const control of await page.locator('.advisor-page button:visible, .advisor-page a:visible, .advisor-page select:visible').all()) expect((await control.boundingBox())?.height).toBeGreaterThanOrEqual(44); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('History chat link opens the exact saved session without connecting', async ({ page }) => {
  const fixture = await advisorFixture(page); await page.goto('/history?kind=chats'); await page.getByRole('article', { name: 'Phiên tư vấn #21' }).getByRole('link', { name: 'Đọc lại hội thoại', exact: true }).click(); await expect(page).toHaveURL(/\/advisor\?sessionId=21$/); await expect(log(page)).toContainText('Câu trả lời đã lưu từ máy chủ.'); expect(fixture.sockets).toHaveLength(0);
});
test('expired socket auth renews the same connection and preserves the uncertain question', async ({ page }) => {
  const fixture = await advisorFixture(page, { mode: 'hold' }); await page.goto('/advisor'); await connect(page).click(); await expect(page).toHaveURL(/sessionId=100/); await input(page).fill('Chờ xác thực'); await send(page).click(); await expect(log(page)).toContainText('Trả lời '); fixture.emit('error', { message: 'Session access denied or authentication expired' }); await expect(page.getByRole('alert')).toContainText('Cần xác thực lại');
  await page.getByRole('button', { name: 'Xác thực lại', exact: true }).click(); await expect.poll(() => fixture.commands.filter(c => c.event === 'refresh_auth')).toEqual([{ event: 'refresh_auth', data: { token: 'rotated-access' } }]); expect(fixture.sockets).toHaveLength(1); expect(fixture.commands.filter(c => c.event === 'ask')).toHaveLength(1); await expect(input(page)).toHaveValue('Chờ xác thực'); await expect(send(page)).toBeDisabled();
});
test('late history response cannot cross a changed session selection', async ({ page }) => {
  let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; }), options: AdvisorOptions = { messagesGate: gate }; const fixture = await advisorFixture(page, options); await page.goto('/advisor?sessionId=21'); await expect(page.getByText('Đang tải tin nhắn…', { exact: true })).toBeVisible(); await page.getByRole('button', { name: 'Hội thoại mới', exact: true }).click(); release(); await expect(input(page)).toHaveValue(''); await expect(log(page)).not.toContainText('Câu hỏi đã lưu'); expect(fixture.sockets).toHaveLength(0);
});
test('wrong owner on connection is rejected before composer activation', async ({ page }) => {
  const fixture = await advisorFixture(page, { connectedOwner: 72 }); await page.goto('/advisor'); await connect(page).click(); await expect(page.getByRole('alert')).toContainText('Chưa mở được hội thoại từ kết nối này.'); await expect(send(page)).toBeDisabled(); await expect(page).not.toHaveURL(/sessionId=100/); expect(fixture.commands.filter(c => c.event === 'ask')).toHaveLength(0);
});

test('Enter sends one question and Shift+Enter preserves line breaks', async ({ page }) => {
  const fixture = await advisorFixture(page); await page.goto('/advisor'); await connect(page).click(); await expect(page).toHaveURL(/sessionId=100/); await input(page).fill('Dòng một'); await input(page).press('Shift+Enter'); await input(page).pressSequentially('Dòng hai'); await input(page).press('Enter'); await expect(log(page)).toContainText('Trả lời từ máy chủ.'); expect(fixture.commands.filter(c => c.event === 'ask')).toEqual([{ event: 'ask', data: { sessionId: 100, content: 'Dòng một\nDòng hai' } }]);
});

test('mobile context disclosure leaves messages reachable and opens the actual context description', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await advisorFixture(page); await page.goto('/advisor?sessionId=21'); await expect(log(page)).toContainText('Câu hỏi đã lưu'); const description = page.getByText(/^Nội dung hội thoại, kết quả Holland/); await expect(description).toBeHidden();
  await page.locator('.advisor-context-details summary').click(); await expect(description).toBeVisible(); await page.locator('.advisor-context-details summary').click(); await expect(description).toBeHidden(); expect((await log(page).boundingBox())!.y).toBeLessThan(780);
});

test('Dashboard entry reflects available Advisor and navigation alone creates no conversation', async ({ page }) => {
  const fixture = await advisorFixture(page);
  await page.goto('/dashboard');
  const advisor = page.getByRole('region', { name: 'Hỏi AIHN', exact: true });
  await advisor.getByRole('link', { name: 'Hỏi AIHN', exact: true }).click();
  await expect(page).toHaveURL('/advisor');
  await expect(page.getByRole('heading', { name: 'Hỏi AIHN', exact: true, level: 1 })).toBeVisible();
  await expect(connect(page)).toBeVisible();
  expect(fixture.sockets).toHaveLength(0);
});

test('Reply placeholder covers the first-token wait and is replaced only by the current reply', async ({ page }) => {
  const fixture = await advisorFixture(page, { mode: 'silent' }); await page.goto('/advisor'); await connect(page).click(); await expect(page).toHaveURL(/sessionId=100/); await input(page).fill('Chờ phản hồi'); await send(page).click(); const waiting = page.getByRole('status', { name: 'AIHN đang suy nghĩ', exact: true }); await expect(waiting).toBeVisible(); await expect(waiting.locator('[data-advisor-wait-line]')).toHaveCount(3);
  fixture.emit('queue_joined', { ...fixture.current(), message: 'Đang xử lý' }); await expect(waiting).toBeVisible(); fixture.emit('answer_token', { sessionId: 21, turnId: 'turn-1', content: 'Khác phiên' }); fixture.emit('answer_token', { sessionId: 100, turnId: 'wrong', content: 'Khác lượt' }); await expect(waiting).toBeVisible();
  fixture.emit('answer_token', { ...fixture.current(), content: 'Câu trả lời thật' }); await expect(log(page)).toContainText('Câu trả lời thật'); await expect(waiting).toHaveCount(0);
});
for (const outcome of ['completed', 'failed', 'stop', 'disconnect'] as const) test(`AI Skeleton clears after ${outcome} without receiving a token`, async ({ page }) => {
  const fixture = await advisorFixture(page, { mode: 'waiting' }); await page.goto('/advisor'); await connect(page).click(); await expect(page).toHaveURL(/sessionId=100/); await input(page).fill('Chờ phản hồi'); await send(page).click(); const waiting = page.getByRole('status', { name: 'AIHN đang suy nghĩ', exact: true }); await expect(waiting).toBeVisible();
  if (outcome === 'stop') await page.getByRole('button', { name: 'Dừng trả lời', exact: true }).click(); else if (outcome === 'disconnect') await fixture.sockets[0]!.close(); else fixture.emit('answer_end', { ...fixture.current(), status: outcome });
  await expect(waiting).toHaveCount(0); if (outcome !== 'completed') await expect(input(page)).toHaveValue('Chờ phản hồi'); expect(fixture.commands.filter(c => c.event === 'ask')).toHaveLength(1);
});
test('AI Skeleton does not remain after an acknowledgement timeout', async ({ page }) => {
  await page.clock.install(); await advisorFixture(page, { mode: 'silent' }); await page.goto('/advisor'); await connect(page).click(); await expect(page).toHaveURL(/sessionId=100/); await input(page).fill('Chờ phản hồi'); await send(page).click(); const waiting = page.getByRole('status', { name: 'AIHN đang suy nghĩ', exact: true }); await expect(waiting).toBeVisible(); await page.clock.fastForward(16_000); await expect(waiting).toHaveCount(0); await expect(input(page)).toHaveValue('Chờ phản hồi');
});

test('AI Skeleton fits a narrow viewport and respects reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await advisorFixture(page, { mode: 'waiting' }); await page.goto('/advisor'); await connect(page).click(); await expect(page).toHaveURL(/sessionId=100/); await input(page).fill('Chờ phản hồi'); await send(page).click(); const waiting = page.getByRole('status', { name: 'AIHN đang suy nghĩ', exact: true }); await expect(waiting).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); expect(await waiting.locator('[data-advisor-wait-line]').first().evaluate(node => getComputedStyle(node).animationName)).toBe('none');
});

test('advisor dark workspace keeps saved messages and prompts without opening a socket on navigation', async ({ page }) => {
  const { reviewResponsive } = await import('./ui-sync.fixture');
  const fixture = await advisorFixture(page);
  await page.goto('/advisor?sessionId=21');
  await expect(page.getByRole('log')).toContainText('Câu trả lời đã lưu từ máy chủ.');
  await reviewResponsive(page, 'P10', '.advisor-page');
  expect(fixture.sockets).toHaveLength(0);
});

test('advisor shows privacy retention notice and deletes saved session after confirmation', async ({ page }) => {
  const fixture = await advisorFixture(page);
  await page.goto('/advisor?sessionId=21');
  await expect(page.getByText(/180 ngày/)).toBeVisible();
  await page.getByRole('button', { name: 'Xóa hội thoại này', exact: true }).click();
  await page.getByRole('button', { name: 'Hủy', exact: true }).click();
  expect(fixture.requests.some(req => req.method === 'DELETE')).toBe(false);
  await page.getByRole('button', { name: 'Xóa hội thoại này', exact: true }).click();
  await page.getByRole('button', { name: 'Xác nhận xóa', exact: true }).click();
  await expect(page).toHaveURL(/\/advisor$/);
  expect(fixture.requests.some(req => req.method === 'DELETE' && req.path.endsWith('/chat/sessions/21'))).toBe(true);
});
