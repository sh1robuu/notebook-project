import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { expect, test, type Page, type Locator } from '@playwright/test';

const fixture = 'http://127.0.0.1:8796';
const output = 'docs/verification/s12/browser';
const button = (page: Page | Locator, name: string) => page.getByRole('button', { name, exact: true });
async function openRoom(page: Page) {
  await mkdir(output, { recursive: true });
  const subject = randomUUID();
  expect((await page.request.post(fixture + '/test/oidc', { data: { subject } })).ok()).toBe(true);
  await page.goto('/api/classroom/auth/google');
  await page.waitForURL('**/classroom');
  expect((await page.request.post(fixture + '/test/entitle', { data: { subject } })).ok()).toBe(true);
  await page.reload();
  await button(page, 'Tạo phòng').click();
  await page.getByLabel('Tên phòng', { exact: true }).fill('S12 — Lớp thử');
  await button(page, 'Lưu phòng mới').click();
  await button(page, 'Mở phòng').click();
  await button(page, 'Tạo mã mời').click();
  return await page.getByLabel('Liên kết tham gia', { exact: true }).inputValue();
}

test('teacher opens compact S12 tools and persists privacy settings', async ({ page }) => {
  await openRoom(page);
  await button(page, 'Dữ liệu lớp').click();
  const panel = page.getByRole('region', { name: 'Dữ liệu lớp', exact: true });
  await panel.getByLabel('Tên hiển thị khi chia sẻ').selectOption('alias');
  await button(panel, 'Lưu quyền hiển thị').click();
  await expect(panel.getByRole('status')).toContainText('Đã nhận xác nhận');
  await page.reload();
  await button(page, 'Dữ liệu lớp').click();
  await expect(panel.getByLabel('Tên hiển thị khi chia sẻ')).toHaveValue('alias');
  await mkdir(output, { recursive: true });
  for (const width of [1440, 1024, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(panel).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `${output}/data-controls-${width}.png`, fullPage: true });
  }
});

test('fixture tutor requires teacher approval and keeps criteria private on phones', async ({ page, browser }) => {
  test.skip(process.env.S12_BROWSER_PROVIDER === 'none', 'Requires explicit deterministic fixture');
  const link = await openRoom(page);
  await button(page, 'Gia sư AI').click();
  const panel = page.getByRole('region', { name: 'Gia sư AI', exact: true });
  await panel.getByLabel('Tên hoạt động', { exact: true }).fill('Ôn phép cộng');
  await panel.getByLabel('Chủ đề', { exact: true }).fill('Toán');
  await panel.getByLabel('Mục tiêu học tập').fill('Thực hiện phép cộng');
  await panel.getByLabel('Số câu mỗi lượt').fill('1');
  await panel.getByLabel('Câu hỏi', { exact: true }).fill('Một cộng một bằng mấy?');
  await panel.getByLabel('Đáp án hoặc tiêu chí riêng').fill('PRIVATE_TEACHER_CRITERION: 2');
  await expect(button(panel, 'Xuất bản hoạt động')).toBeDisabled();
  await panel.getByLabel('Ảnh để chép lời').check();
  const approve = panel.getByLabel('Tôi đã kiểm tra các câu hỏi');
  const consent = panel.getByLabel('Tôi được phép gửi câu hỏi');
  await approve.check();
  await consent.check();
  await panel.getByLabel('Mục tiêu học tập').fill('Cộng hai số tự nhiên');
  await expect(approve).not.toBeChecked({ timeout: 1500 });
  await expect(consent).not.toBeChecked();
  await expect(button(panel, 'Xuất bản hoạt động')).toBeDisabled();
  await approve.check();
  await panel.getByLabel('Tôi được phép gửi câu hỏi').check();
  await panel.screenshot({ path: `${output}/tutor-setup.png` });
  await button(panel, 'Xuất bản hoạt động').click();
  await button(panel, 'Mở gia sư').click();
  await expect(button(panel, 'Tắt gia sư')).toBeVisible();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    const student = await context.newPage();
    await student.goto(link);
    await student.getByLabel('Tên hiển thị', { exact: true }).fill('Học sinh fixture');
    await button(student, 'Vào phòng').click();
    await expect(button(student, 'Bắt đầu lượt học')).toBeVisible();
    await button(student, 'Bắt đầu lượt học').click();
    await expect(student.getByRole('heading', { name: 'Một cộng một bằng mấy?' })).toBeVisible();
    await expect(student.locator('body')).not.toContainText('PRIVATE_TEACHER_CRITERION');
    expect(await student.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await mkdir(output, { recursive: true });
    await student.screenshot({ path: `${output}/student-tutor-390.png`, fullPage: true });
    const mode = student.getByLabel('Dạng câu trả lời');
    await mode.selectOption('math');
    await student.getByLabel('Câu trả lời', { exact: true }).fill('\\frac{1}{2}+x_1^2\n=0,5+x_1^2');
    const preview = student.getByLabel('Xem trước công thức');
    await expect(preview.locator('math')).toHaveCount(2);
    await student.getByRole('region', {name:'Gia sư của bạn'}).screenshot({ path: `${output}/tutor-math.png` });
    await mode.selectOption('image');
    const file = student.getByLabel('Ảnh lời giải');
    const photo = { name:'photo.png', mimeType:'image/png', buffer:await student.getByRole('heading', { name:'Một cộng một bằng mấy?' }).screenshot() };
    await file.setInputFiles(photo);
    await button(student,'Dùng ảnh này để nhận dạng').click();
    const editor = student.getByLabel('Sửa nội dung đã nhận dạng');
    await expect(editor).toHaveValue('0,12');
    await editor.fill('2');
    await student.getByRole('region', {name:'Gia sư của bạn'}).screenshot({ path: `${output}/tutor-photo.png` });
    await file.setInputFiles({...photo,name:'next.png'});
    await expect(editor).toHaveCount(0);
    await expect(button(student,'Xác nhận và gửi nội dung')).toBeDisabled();
    await button(student,'Dùng ảnh này để nhận dạng').click();
    await expect(editor).toHaveValue('0,12');
    await editor.fill('2');
    await button(student,'Xác nhận và gửi nội dung').click();
    await button(panel, 'Kết quả gia sư').click();
    const job = panel.locator('details').filter({ hasText: 'Học sinh fixture' }).filter({ hasText: 'Trả lời: 2' });
    await expect(job.locator('summary')).toContainText('Đã xử lý');
    await job.locator('summary').click();
    await expect(job).toContainText('Trả lời: 2');
    await job.getByLabel('Quyết định', { exact: true }).selectOption('revise');
    await job.getByLabel('Đạt tiêu chí hiện tại').check();
    await job.getByLabel('Phản hồi của giáo viên').fill('Đúng, em đã cộng chính xác.');
    await job.getByLabel('Lý do duyệt hoặc sửa').fill('Đối chiếu phép cộng với tiêu chí.');
    await panel.screenshot({ path: `${output}/tutor-results.png` });
    await button(job, 'Lưu đánh giá').click();
    await expect(job).toContainText('Lịch sử duyệt');
    await expect(student.locator('body')).not.toContainText('Đúng, em đã cộng chính xác.');
    await job.locator('summary').click();
    await job.getByLabel('Quyết định', { exact: true }).selectOption('revise');
    await job.getByLabel('Đạt tiêu chí hiện tại').check();
    await job.getByLabel('Phản hồi của giáo viên').fill('Đúng, em đã cộng chính xác.');
    await job.getByLabel('Lý do duyệt hoặc sửa').fill('Công bố sau kiểm tra.');
    await job.getByLabel('Công bố phản hồi cho người học').check();
    await button(job, 'Lưu đánh giá').click();
    await expect(student.getByText('Đúng, em đã cộng chính xác.', { exact: true })).toBeVisible();
    await student.screenshot({ path: `${output}/student-tutor-released-390.png`, fullPage: true });
  } finally { await context.close(); }
});

test('unconfigured provider leaves manual classroom controls available', async ({ page }) => {
  test.skip(process.env.S12_BROWSER_PROVIDER !== 'none', 'Explicit no-provider fixture run');
  await openRoom(page);
  await button(page, 'Gia sư AI').click();
  const panel = page.getByRole('region', { name: 'Gia sư AI', exact: true });
  await expect(panel).toContainText('Chưa cấu hình');
  await expect(button(panel, 'Xuất bản hoạt động')).toBeDisabled();
  await expect(button(panel, 'Kiểm tra mô hình')).toHaveCount(0);
  for (const width of [1440, 1024, 390]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `${output}/provider-unconfigured-${width}.png`, fullPage: true });
  }
  await button(page, 'Chấm & nhận xét').click();
  await expect(button(page, 'Tạo tiêu chí chấm')).toBeEnabled();
});

test('citations, manual grades and moderated peer feedback remain scoped to their owners', async ({ page, browser }) => {
  test.setTimeout(120_000);
  const link = await openRoom(page);
  const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
  try {
    const students = await Promise.all(contexts.map(c => c.newPage()));
    for (const [i, student] of students.entries()) {
      await student.goto(link);
      await student.getByLabel('Tên hiển thị', { exact: true }).fill(`Người học ${i + 1}`);
      await button(student, 'Vào phòng').click();
    }
    for (const title of ['Bài có nguồn', 'Bài khác']) {
      await button(page, 'Bài tập mới').click();
      const dialog = page.locator('form').filter({ has: page.getByLabel('Tên bài tập', { exact: true }) });
      await dialog.getByLabel('Tên bài tập', { exact: true }).fill(title);
      await dialog.getByLabel('Hướng dẫn', { exact: true }).fill('Nộp lời giải và trích dẫn nguồn.');
      await button(dialog, 'Giao bài tập').click();
      await expect(dialog).not.toBeVisible();
    }
    await button(page, 'Dữ liệu lớp').click();
    const data = page.getByRole('region', { name: 'Dữ liệu lớp', exact: true });
    await data.getByLabel('Bài có nguồn', { exact: true }).check();
    await data.getByLabel('Bài khác', { exact: true }).check();
    await button(data, 'Lưu quyền hiển thị').click();
    const student = students[0];
    await student.getByRole('combobox', { name: 'Bài tập', exact: true }).selectOption({ label: 'Bài có nguồn' });
    await student.getByLabel('Nguồn bài làm (bắt buộc)', { exact: true }).fill('Nguồn cũ không được gửi');
    await student.getByRole('combobox', { name: 'Bài tập', exact: true }).selectOption({ label: 'Bài khác' });
    await expect(student.getByLabel('Nguồn bài làm (bắt buộc)', { exact: true })).toHaveValue('');
    await student.getByRole('combobox', { name: 'Bài tập', exact: true }).selectOption({ label: 'Bài có nguồn' });
    await student.getByRole('combobox', { name: 'Cách nộp', exact: true }).selectOption('link');
    await student.getByLabel('Liên kết bài làm', { exact: true }).fill('https://example.org/student-work');
    await student.getByLabel('Mô tả ngắn').fill('Bài nộp có nguồn');
    await student.getByLabel('Nguồn bài làm (bắt buộc)', { exact: true }).fill('Sách Toán, trang 12');
    await button(student, 'Nộp bài').click();
    await expect(student.getByRole('status').filter({ hasText: 'Đã nộp' })).toBeVisible();
    await expect(student.getByText('Nguồn: Sách Toán, trang 12')).toBeVisible();
    await button(page, 'Bài làm').click();
    await page.getByRole('button', { name: /Người học 1 Cá nhân · Bài nộp có nguồn/ }).click();
    await expect(page.getByText('Nguồn: Sách Toán, trang 12')).toBeVisible();
    await button(page, 'Chấm & nhận xét').click();
    const assessment = page.getByRole('region', { name: 'Chấm và nhận xét', exact: true });
    await button(assessment, 'Tạo tiêu chí chấm').click();
    await assessment.getByLabel('Tên bộ tiêu chí').fill('Rubric fixture');
    for (let i = 1; i <= 3; i++) {
      await assessment.getByLabel(`Tên tiêu chí ${i}`, { exact: true }).fill(`Tiêu chí ${i}`);
      await assessment.getByLabel(`Mô tả tiêu chí ${i}`, { exact: true }).fill(`Yêu cầu ${i}`);
      await assessment.getByLabel(`Điểm tối đa ${i}`, { exact: true }).fill('3');
    }
    await assessment.screenshot({ path: `${output}/rubric.png` });
    await button(assessment, 'Lưu bản nháp tiêu chí').click();
    await button(assessment, 'Xuất bản tiêu chí').click();
    await assessment.getByLabel('Bài tập cần gán').selectOption({ label: 'Bài có nguồn' });
    await button(assessment, 'Gán tiêu chí').click();
    await button(assessment, 'Chấm bài').click();
    for (let i = 1; i <= 3; i++) {
      await assessment.getByRole('spinbutton', { name: new RegExp(`^Tiêu chí ${i} \\(`) }).fill(String(i));
    }
    await assessment.getByLabel('Nhận xét của giáo viên').fill('Lập luận đã được kiểm tra.');
    await assessment.getByLabel('Lý do ghi điểm').fill('Đối chiếu từng tiêu chí.');
    await button(assessment, 'Lưu điểm').click();
    await expect(assessment).toContainText('Điểm hiện tại: 6/9 · chưa công bố');
    await student.reload();
    const ownerAssessment = student.getByRole('region', { name: 'Điểm và nhận xét của bạn', exact: true });
    await expect(ownerAssessment).toContainText('Chưa có điểm hoặc lượt nhận xét được giao.');
    await expect(ownerAssessment).not.toContainText('Lập luận đã được kiểm tra.');
    await assessment.getByLabel('Lý do ghi điểm').fill('Công bố sau khi rà soát.');
    await assessment.getByLabel('Công bố điểm cho người nộp').check();
    await button(assessment, 'Lưu điểm').click();
    await expect(assessment).toContainText('Điểm hiện tại: 6/9 · đã công bố');
    await expect(ownerAssessment).toContainText('Rubric fixture · bản 1: 6/9');
    await expect(ownerAssessment).toContainText('Lập luận đã được kiểm tra.');
    await assessment.locator('summary').filter({ hasText: 'Lịch sử chấm' }).click();
    await expect(assessment).toContainText('Công bố sau khi rà soát.');
    const reviewer = students[1];
    await reviewer.reload();
    const reviewerAssessment = reviewer.getByRole('region', { name: 'Điểm và nhận xét của bạn', exact: true });
    await expect(reviewerAssessment).toContainText('Chưa có điểm hoặc lượt nhận xét được giao.');
    await expect(reviewerAssessment).not.toContainText('Lập luận đã được kiểm tra.');
    await button(assessment, 'Nhận xét chéo').click();
    await assessment.getByRole('combobox', { name: 'Người nhận xét', exact: true }).selectOption({ label: 'Người học 2' });
    await button(assessment, 'Giao nhận xét').click();
    await expect(assessment.locator('summary').filter({ hasText: 'Người học 2' })).toContainText('Đã giao');
    const peer = reviewerAssessment.locator('details').filter({ hasText: 'Bài nộp có nguồn' });
    await expect(peer.locator('summary')).toContainText('Đã giao');
    await peer.locator('summary').click();
    for (let i = 1; i <= 3; i++) {
      await peer.getByRole('spinbutton', { name: new RegExp(`^Tiêu chí ${i} \\(`) }).fill('2');
    }
    await peer.getByLabel('Phản hồi cho bạn học').fill('Nhận xét riêng chờ giáo viên duyệt.');
    await button(peer, 'Gửi nhận xét để giáo viên duyệt').click();
    await expect(peer.locator('summary')).toContainText('Chờ duyệt');
    await expect(ownerAssessment).not.toContainText('Nhận xét riêng chờ giáo viên duyệt.');
    const moderation = assessment.locator('details').filter({ hasText: 'Người học 2' });
    await expect(moderation.locator('summary')).toContainText('Chờ duyệt');
    await moderation.locator('summary').click();
    await expect(button(moderation, 'Yêu cầu sửa')).toBeDisabled();
    await moderation.getByLabel('Ghi chú duyệt').fill('Bổ sung dẫn chứng trước khi công bố.');
    await button(moderation, 'Yêu cầu sửa').click();
    await expect(peer.locator('summary')).toContainText('Cần sửa');
    await peer.locator('summary').click();
    await peer.getByLabel('Phản hồi cho bạn học').fill('Lời giải nêu đủ bước và có dẫn nguồn sách trang 12.');
    await button(peer, 'Gửi nhận xét để giáo viên duyệt').click();
    await expect(moderation.locator('summary')).toContainText('Chờ duyệt');
    await moderation.locator('summary').click();
    await moderation.getByLabel('Ghi chú duyệt').fill('Đã kiểm tra tính phù hợp.');
    await button(moderation, 'Công bố nhận xét').click();
    await expect(ownerAssessment).toContainText('Lời giải nêu đủ bước và có dẫn nguồn sách trang 12.');
    await expect(ownerAssessment).toContainText('không phải điểm cuối của giáo viên');
    await expect(ownerAssessment).toContainText('Rubric fixture · bản 1: 6/9');
    const download = page.waitForEvent('download');
    await assessment.getByRole('link', { name: 'Xuất bảng điểm XLSX' }).click();
    const exported = await download;
    expect(exported.suggestedFilename()).toMatch(/\.xlsx$/);
    await exported.saveAs(`${output}/grades.xlsx`);
    expect(await exported.failure()).toBeNull();
    for (const width of [1440, 1024, 390]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: `${output}/assessment-peer-${width}.png`, fullPage: true });
    }
  } finally { for (const context of contexts) await context.close(); }
});
