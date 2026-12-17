import { expect, test } from '@playwright/test';
import { knowledgeFixture } from './admin-knowledge.fixture';

test('document list filters through the API and keeps the filter in the address', async ({ page }) => {
  const requests = await knowledgeFixture(page);
  await page.goto('/admin/knowledge');
  await expect(page.getByRole('heading', { name: 'Kho tài liệu', level: 1 })).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(4);
  await page.getByRole('button', { name: /^Bản nháp/ }).click();
  await expect(page).toHaveURL(/\?status=draft$/);
  await expect(page.getByRole('row')).toHaveCount(2);
  await page.reload();
  await expect(page.getByRole('button', { name: /^Bản nháp/ })).toHaveAttribute('aria-pressed', 'true');
  expect(requests.some((item) => item.path === '/documents' && item.search.includes('status=draft'))).toBe(true);
  await page.getByLabel('Tìm theo tên').fill('không có');
  await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Không có tài liệu nào khớp bộ lọc' })).toBeVisible();
  await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();
  await expect(page.getByRole('row')).toHaveCount(4);
});

test('publishing a draft sends one request and refreshes the row and the counts', async ({ page }) => {
  const requests = await knowledgeFixture(page);
  await page.goto('/admin/knowledge');
  await page.getByRole('button', { name: 'Đăng Giới thiệu ngành Marketing' }).click();
  await expect(page.getByRole('status')).toContainText('Đã đăng');
  await expect(page.getByRole('button', { name: 'Gỡ Giới thiệu ngành Marketing' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Đã đăng 2/ })).toBeVisible();
  expect(requests.filter((item) => item.method === 'POST').map((item) => item.path)).toEqual(['/documents/doc-draft/publish']);
});

test('a Backend without the knowledge API shows an error instead of invented documents', async ({ page }) => {
  await knowledgeFixture(page, { status: 404 });
  await page.goto('/admin/knowledge');
  await expect(page.getByRole('heading', { name: 'Chưa tải được kho tài liệu' })).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(0);
  await page.goto('/admin');
  await expect(page.getByTestId('count-students')).toHaveText('3');
  await expect(page.getByTestId('count-documents')).toHaveText('–');
});

test('upload rejects unsupported files and a missing group before sending anything', async ({ page }) => {
  const requests = await knowledgeFixture(page);
  await page.goto('/admin/knowledge/new');
  const input = page.getByLabel('Chọn file tài liệu');
  await input.setInputFiles({ name: 'anh.png', mimeType: 'image/png', buffer: Buffer.from('x') });
  await expect(page.getByRole('alert')).toContainText('Chưa hỗ trợ loại file này');
  await input.setInputFiles({ name: 'tai-lieu.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF') });
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.getByRole('button', { name: 'Tải lên', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Chọn nhóm');
  expect(requests.filter((item) => item.method === 'POST')).toHaveLength(0);
  await page.getByRole('combobox', { name: 'Nhóm' }).selectOption('nghe');
  await page.getByRole('button', { name: 'Tải lên', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã nhận file' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Tài liệu mới' })).toBeVisible();
  const sent = requests.filter((item) => item.method === 'POST');
  expect(sent).toHaveLength(1);
  expect(sent[0]!.body).toContain('name="category"\r\n\r\nnghe');
  expect(sent[0]!.body).toContain('filename="tai-lieu.pdf"');
});

test('a duplicate upload keeps the chosen file and says why', async ({ page }) => {
  await knowledgeFixture(page, { writeStatus: 409 });
  await page.goto('/admin/knowledge/new');
  await page.getByLabel('Chọn file tài liệu').setInputFiles({ name: 'trung.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF') });
  await page.getByRole('combobox', { name: 'Nhóm' }).selectOption('nghe');
  await page.getByRole('button', { name: 'Tải lên', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('File này đã có trong kho');
  await expect(page.getByText('trung.pdf')).toBeVisible();
});

test('document page shows chunks, saves details and deletes only after confirmation', async ({ page }) => {
  const requests = await knowledgeFixture(page);
  await page.goto('/admin/knowledge/doc-live');
  await expect(page.getByRole('heading', { name: 'Sổ tay nghề', level: 1 })).toBeVisible();
  await expect(page.getByText('Đoạn số 5')).toBeVisible();
  await expect(page.getByText('Đoạn số 6')).toHaveCount(0);
  await page.getByRole('button', { name: 'Xem 2 đoạn tiếp theo' }).click();
  await expect(page.getByText('Đoạn số 7')).toBeVisible();

  await page.getByLabel('Tên tài liệu').fill('Sổ tay nghề 2026');
  await page.getByLabel('Từ khóa, cách nhau bằng dấu phẩy').fill('nghề, sổ tay, nghề');
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.getByRole('heading', { name: 'Sổ tay nghề 2026', level: 1 })).toBeVisible();
  expect(JSON.parse(requests.find((item) => item.method === 'PATCH')!.body)).toEqual({
    title: 'Sổ tay nghề 2026',
    description: '',
    category: 'nghe',
    tags: ['nghề', 'sổ tay'],
  });

  await page.getByRole('button', { name: 'Xóa tài liệu' }).click();
  await page.getByRole('button', { name: 'Giữ lại' }).click();
  expect(requests.some((item) => item.method === 'DELETE')).toBe(false);
  await page.getByRole('button', { name: 'Xóa tài liệu' }).click();
  await page.getByRole('button', { name: 'Xóa hẳn' }).click();
  await expect(page).toHaveURL(/\/admin\/knowledge$/);
  await expect(page.getByRole('link', { name: /Sổ tay nghề/ })).toHaveCount(0);
  const deleted = requests.findIndex((item) => item.method === 'DELETE');
  expect(requests.slice(deleted + 1).filter((item) => item.path.startsWith('/documents/doc-live'))).toEqual([]);
});

test('a document being processed updates by itself and an unknown one is reported', async ({ page }) => {
  const options = { processing: true };
  await knowledgeFixture(page, options);
  await page.goto('/admin/knowledge/doc-busy');
  await expect(page.getByText('Đang đọc và chia đoạn.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Xóa tài liệu' })).toBeDisabled();
  options.processing = false;
  await expect(page.getByRole('button', { name: 'Đăng', exact: true })).toBeVisible({ timeout: 10_000 });
  await page.goto('/admin/knowledge/khong-co');
  await expect(page.getByRole('heading', { name: 'Không tìm thấy tài liệu' })).toBeVisible();
});

test('trial search uses published documents unless drafts are asked for', async ({ page }) => {
  const requests = await knowledgeFixture(page);
  await page.goto('/admin/knowledge/search');
  await page.getByLabel('Câu hỏi của học sinh').fill('Em hợp nghề gì?');
  await page.getByRole('button', { name: 'Tra cứu', exact: true }).click();
  await expect(page.getByText('Đoạn tìm được.')).toBeVisible();
  await page.getByLabel('Tìm cả tài liệu chưa đăng').check();
  await page.getByRole('button', { name: 'Tra cứu', exact: true }).click();
  await expect.poll(() => requests.filter((item) => item.path === '/search').length).toBe(2);
  expect(requests.filter((item) => item.path === '/search').map((item) => JSON.parse(item.body).status)).toEqual(['published', null]);
});

test('a failed trial search explains the likely cause', async ({ page }) => {
  await knowledgeFixture(page, { writeStatus: 500 });
  await page.goto('/admin/knowledge/search');
  await page.getByLabel('Câu hỏi của học sinh').fill('Em hợp nghề gì?');
  await page.getByRole('button', { name: 'Tra cứu', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('hết hạn mức');
});

test('menu marks the current section and reaches every admin page on a phone', async ({ page }) => {
  await knowledgeFixture(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/admin/knowledge/doc-live');
  await page.getByRole('button', { name: 'Mở menu quản trị' }).click();
  const menu = page.getByRole('dialog', { name: 'Điều hướng' });
  await expect(menu.getByRole('link', { name: 'Kho tài liệu' })).toHaveAttribute('aria-current', 'page');
  await expect(menu.getByRole('link', { name: 'Thử tra cứu' })).not.toHaveAttribute('aria-current', 'page');
  await menu.getByRole('link', { name: 'Thử tra cứu' }).click();
  await expect(page.getByRole('heading', { name: 'Thử tra cứu', level: 1 })).toBeVisible();
  await expect(menu).toBeHidden();
  await page.getByRole('button', { name: 'Mở menu quản trị' }).click();
  await expect(menu).toBeVisible();
  await page.setViewportSize({ width: 1200, height: 844 });
  await expect(menu).toBeHidden();
  await expect(page.getByTestId('workspace-sidebar')).toBeVisible();
});

for (const width of [320, 390, 768, 1024, 1440])
  test(`knowledge pages fit ${width}`, async ({ page }) => {
    await knowledgeFixture(page);
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/admin/knowledge', '/admin/knowledge/new', '/admin/knowledge/doc-live', '/admin/knowledge/search']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
    }
  });
