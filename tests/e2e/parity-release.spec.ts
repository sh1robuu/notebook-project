import { test, expect, type Page } from "@playwright/test";
import { PDFDocument } from "@cantoo/pdf-lib";
import { openBoard, draw, saved, downloaded, exported } from "./helpers.ts";
import { decodeArchive } from "../../src/modules/workspace/archive-core.ts";
import { randomUUID } from "node:crypto";

const btn = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
async function documentCommand(page: Page, name: string) {
  const command = btn(page, name);
  if (!(await command.isVisible())) {
    const menu = btn(page, "Bài giảng và chế độ xem");
    if (
      (await menu.isVisible()) &&
      (await menu.getAttribute("aria-expanded")) === "false"
    )
      await menu.click();
    if (!(await command.isVisible())) await btn(page, "Tài liệu").click();
  }
  await command.click();
}

test("durable ink, real PDF and editable graph survive reload and archive restore", async ({
  page,
}) => {
  await openBoard(page);
  await draw(page);
  await saved(page);
  const ink = await downloaded(page);
  const original = await decodeArchive(ink);
  await page.reload();
  await saved(page);
  await expect(page.getByTestId("stroke-count")).toHaveText("1 nét");
  const pdf = await PDFDocument.create();
  pdf.addPage().drawText("Noteboard release fixture");
  await documentCommand(page, "Nhập PDF");
  await page
    .getByLabel("Tệp PDF", { exact: true })
    .setInputFiles({
      name: "lesson.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(await pdf.save()),
    });
  await btn(page, "Thêm các trang PDF vào cuối").click();
  await expect(page.locator('[data-pdf-render="ready"]')).toBeVisible();
  if (!(await btn(page, "Công cụ toán").isVisible()))
    await btn(page, "Bút và công cụ giảng dạy").click();
  await btn(page, "Công cụ toán").click();
  await btn(page, "Đồ thị hàm số").click();
  await page.getByLabel("Biểu thức hàm số", { exact: true }).fill("x^2+3");
  await btn(page, "Chèn đồ thị").click();
  await saved(page);
  const lesson = await exported(page);
  expect(Object.values(lesson.document.store)).toContainEqual(
    expect.objectContaining({
      type: "math-figure",
      props: expect.objectContaining({
        figure: expect.objectContaining({
          expression: expect.objectContaining({ source: "x^2+3" }),
        }),
      }),
    }),
  );
  await page
    .getByLabel("Tệp bài giảng")
    .setInputFiles({
      name: "old.teachboard",
      mimeType: "application/zip",
      buffer: Buffer.from(ink),
    });
  await btn(page, "Mở bài giảng đã kiểm tra").click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await saved(page);
  expect((await exported(page)).document).toEqual(original.document);
});

test("passive HTML previews isolate external content", async ({ page }) => {
  await openBoard(page);
  const requests: string[] = [];
  await page.route("https://fixture.invalid/**", async (r) => {
    requests.push(r.request().url());
    await r.abort();
  });
  await documentCommand(page, "Chèn mô phỏng");
  const dialog = page.getByRole("dialog", { name: "Chèn mô phỏng" });
  await dialog
    .getByLabel("Tệp mô phỏng")
    .setInputFiles({
      name: "demo.html",
      mimeType: "text/html",
      buffer: Buffer.from(
        '<h1>Lesson demo</h1><img src="https://fixture.invalid/test.png">',
      ),
    });
  await btn(page, "Xem trước").click();
  await expect(dialog.frameLocator("iframe").getByRole("heading")).toHaveText(
    "Lesson demo",
  );
  await expect(dialog).toContainText("Đã chặn tài nguyên ngoài");
  await btn(page, "Chèn vào bảng").click();
  await saved(page);
  await page.reload();
  await expect(page.getByTestId("interactive-object")).toHaveCount(1);
  expect(requests).toEqual([]);
});

import { mkdir } from "node:fs/promises";
import { type Locator } from "@playwright/test";

const fixture = "http://127.0.0.1:8797";
const output = "tmp/s13/release";
const button = (page: Page | Locator, name: string) =>
  page.getByRole("button", { name, exact: true });
async function openRoom(page: Page) {
  await mkdir(output, { recursive: true });
  const subject = randomUUID();
  expect(
    (
      await page.request.post(fixture + "/test/oidc", { data: { subject } })
    ).ok(),
  ).toBe(true);
  await page.goto("/api/classroom/auth/google");
  await page.waitForURL("**/classroom");
  expect(
    (
      await page.request.post(fixture + "/test/entitle", { data: { subject } })
    ).ok(),
  ).toBe(true);
  await page.reload();
  await button(page, "Tạo phòng").click();
  await page.getByLabel("Tên phòng", { exact: true }).fill("S12 — Lớp thử");
  await button(page, "Lưu phòng mới").click();
  await button(page, "Mở phòng").click();
  await button(page, "Tạo mã mời").click();
  return await page
    .getByLabel("Liên kết tham gia", { exact: true })
    .inputValue();
}

test("fixture tutor requires teacher approval and keeps criteria private on phones", async ({
  page,
  browser,
}) => {
  const link = await openRoom(page);
  await button(page, "Gia sư AI").click();
  const panel = page.getByRole("region", { name: "Gia sư AI", exact: true });
  await panel.getByLabel("Tên hoạt động", { exact: true }).fill("Ôn phép cộng");
  await panel.getByLabel("Chủ đề", { exact: true }).fill("Toán");
  await panel.getByLabel("Mục tiêu học tập").fill("Thực hiện phép cộng");
  await panel.getByLabel("Số câu mỗi lượt").fill("1");
  await panel
    .getByLabel("Câu hỏi", { exact: true })
    .fill("Một cộng một bằng mấy?");
  await panel
    .getByLabel("Đáp án hoặc tiêu chí riêng")
    .fill("PRIVATE_TEACHER_CRITERION: 2");
  await expect(button(panel, "Xuất bản hoạt động")).toBeDisabled();
  await panel.getByLabel("Nhận dạng chữ trong ảnh").check();
  const approve = panel.getByLabel("Tôi đã kiểm tra các câu hỏi");
  const consent = panel.getByLabel("Tôi được phép gửi câu hỏi");
  await approve.check();
  await consent.check();
  await panel.getByLabel("Mục tiêu học tập").fill("Cộng hai số tự nhiên");
  await expect(approve).not.toBeChecked({ timeout: 1500 });
  await expect(consent).not.toBeChecked();
  await expect(button(panel, "Xuất bản hoạt động")).toBeDisabled();
  await approve.check();
  await panel.getByLabel("Tôi được phép gửi câu hỏi").check();
  await panel.screenshot({ path: `${output}/tutor-setup.png` });
  await button(panel, "Xuất bản hoạt động").click();
  await button(panel, "Mở gia sư").click();
  await expect(button(panel, "Tắt gia sư")).toBeVisible();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  try {
    const student = await context.newPage();
    await student.goto(link);
    await student
      .getByLabel("Tên hiển thị", { exact: true })
      .fill("Học sinh fixture");
    await button(student, "Vào phòng").click();
    await expect(button(student, "Bắt đầu lượt học")).toBeVisible();
    await button(student, "Bắt đầu lượt học").click();
    await expect(
      student.getByRole("heading", { name: "Một cộng một bằng mấy?" }),
    ).toBeVisible();
    await expect(student.locator("body")).not.toContainText(
      "PRIVATE_TEACHER_CRITERION",
    );
    expect(
      await student.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await mkdir(output, { recursive: true });
    await student.screenshot({
      path: `${output}/student-tutor-390.png`,
      fullPage: true,
    });
    const mode = student.getByLabel("Dạng câu trả lời");
    await mode.selectOption("math");
    await student
      .getByLabel("Câu trả lời", { exact: true })
      .fill("\\frac{1}{2}+x_1^2\n=0,5+x_1^2");
    const preview = student.getByLabel("Xem trước công thức");
    await expect(preview.locator("math")).toHaveCount(2);
    await student
      .getByRole("region", { name: "Gia sư của bạn" })
      .screenshot({ path: `${output}/tutor-math.png` });
    await mode.selectOption("image");
    const file = student.getByLabel("Ảnh lời giải");
    const photo = {
      name: "photo.png",
      mimeType: "image/png",
      buffer: await student
        .getByRole("heading", { name: "Một cộng một bằng mấy?" })
        .screenshot(),
    };
    await file.setInputFiles(photo);
    await button(student, "Dùng ảnh này để nhận dạng").click();
    const editor = student.getByLabel("Sửa nội dung đã nhận dạng");
    await expect(editor).toHaveValue("0,12");
    await editor.fill("2");
    await student
      .getByRole("region", { name: "Gia sư của bạn" })
      .screenshot({ path: `${output}/tutor-photo.png` });
    await file.setInputFiles({ ...photo, name: "next.png" });
    await expect(editor).toHaveCount(0);
    await expect(button(student, "Xác nhận và gửi nội dung")).toBeDisabled();
    await button(student, "Dùng ảnh này để nhận dạng").click();
    await expect(editor).toHaveValue("0,12");
    await editor.fill("2");
    await button(student, "Xác nhận và gửi nội dung").click();
    await button(panel, "Kết quả gia sư").click();
    const job = panel
      .locator("details")
      .filter({ hasText: "Học sinh fixture" })
      .filter({ hasText: "Trả lời: 2" });
    await expect(job.locator("summary")).toContainText("Đã xử lý");
    await job.locator("summary").click();
    await expect(job).toContainText("Trả lời: 2");
    await job.getByLabel("Quyết định", { exact: true }).selectOption("revise");
    await job.getByLabel("Đạt tiêu chí hiện tại").check();
    await job
      .getByLabel("Phản hồi của giáo viên")
      .fill("Đúng, em đã cộng chính xác.");
    await job
      .getByLabel("Lý do duyệt hoặc sửa")
      .fill("Đối chiếu phép cộng với tiêu chí.");
    await panel.screenshot({ path: `${output}/tutor-results.png` });
    await button(job, "Lưu đánh giá").click();
    await expect(job).toContainText("Lịch sử duyệt");
    await expect(student.locator("body")).not.toContainText(
      "Đúng, em đã cộng chính xác.",
    );
    await job.locator("summary").click();
    await job.getByLabel("Quyết định", { exact: true }).selectOption("revise");
    await job.getByLabel("Đạt tiêu chí hiện tại").check();
    await job
      .getByLabel("Phản hồi của giáo viên")
      .fill("Đúng, em đã cộng chính xác.");
    await job.getByLabel("Lý do duyệt hoặc sửa").fill("Công bố sau kiểm tra.");
    await job.getByLabel("Công bố phản hồi cho người học").check();
    await button(job, "Lưu đánh giá").click();
    await expect(
      student.getByText("Đúng, em đã cộng chính xác.", { exact: true }),
    ).toBeVisible();
    await student.screenshot({
      path: `${output}/student-tutor-released-390.png`,
      fullPage: true,
    });
  } finally {
    await context.close();
  }
});

test("citations, manual grades and moderated peer feedback remain scoped to their owners", async ({
  page,
  browser,
}) => {
  test.setTimeout(120_000);
  const link = await openRoom(page);
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
  ]);
  try {
    const students = await Promise.all(contexts.map((c) => c.newPage()));
    for (const [i, student] of students.entries()) {
      await student.goto(link);
      await student
        .getByLabel("Tên hiển thị", { exact: true })
        .fill(`Người học ${i + 1}`);
      await button(student, "Vào phòng").click();
    }
    for (const title of ["Bài có nguồn", "Bài khác"]) {
      await button(page, "Bài tập mới").click();
      const dialog = page
        .locator("form")
        .filter({ has: page.getByLabel("Tên bài tập", { exact: true }) });
      await dialog.getByLabel("Tên bài tập", { exact: true }).fill(title);
      await dialog
        .getByLabel("Hướng dẫn", { exact: true })
        .fill("Nộp lời giải và trích dẫn nguồn.");
      await button(dialog, "Giao bài tập").click();
      await expect(dialog).not.toBeVisible();
    }
    await button(page, "Dữ liệu lớp").click();
    const data = page.getByRole("region", { name: "Dữ liệu lớp", exact: true });
    await data.getByLabel("Bài có nguồn", { exact: true }).check();
    await data.getByLabel("Bài khác", { exact: true }).check();
    await button(data, "Lưu quyền hiển thị").click();
    const student = students[0];
    await student
      .getByRole("combobox", { name: "Bài tập", exact: true })
      .selectOption({ label: "Bài có nguồn" });
    await student
      .getByLabel("Nguồn bài làm (bắt buộc)", { exact: true })
      .fill("Nguồn cũ không được gửi");
    await student
      .getByRole("combobox", { name: "Bài tập", exact: true })
      .selectOption({ label: "Bài khác" });
    await expect(
      student.getByLabel("Nguồn bài làm (bắt buộc)", { exact: true }),
    ).toHaveValue("");
    await student
      .getByRole("combobox", { name: "Bài tập", exact: true })
      .selectOption({ label: "Bài có nguồn" });
    await student
      .getByRole("combobox", { name: "Cách nộp", exact: true })
      .selectOption("link");
    await student
      .getByLabel("Liên kết bài làm", { exact: true })
      .fill("https://example.org/student-work");
    await student.getByLabel("Mô tả ngắn").fill("Bài nộp có nguồn");
    await student
      .getByLabel("Nguồn bài làm (bắt buộc)", { exact: true })
      .fill("Sách Toán, trang 12");
    await button(student, "Nộp bài").click();
    await expect(
      student.getByRole("status").filter({ hasText: "Đã nộp" }),
    ).toBeVisible();
    await expect(student.getByText("Nguồn: Sách Toán, trang 12")).toBeVisible();
    await button(page, "Bài làm").click();
    await page
      .getByRole("button", { name: /Người học 1 Cá nhân · Bài nộp có nguồn/ })
      .click();
    await expect(page.getByText("Nguồn: Sách Toán, trang 12")).toBeVisible();
    await button(page, "Chấm và nhận xét").click();
    const assessment = page.getByRole("region", {
      name: "Chấm và nhận xét",
      exact: true,
    });
    await button(assessment, "Tạo tiêu chí chấm").click();
    await assessment.getByLabel("Tên bộ tiêu chí").fill("Rubric fixture");
    for (let i = 1; i <= 3; i++) {
      await assessment
        .getByLabel(`Tên tiêu chí ${i}`, { exact: true })
        .fill(`Tiêu chí ${i}`);
      await assessment
        .getByLabel(`Mô tả tiêu chí ${i}`, { exact: true })
        .fill(`Yêu cầu ${i}`);
      await assessment
        .getByLabel(`Điểm tối đa ${i}`, { exact: true })
        .fill("3");
    }
    await assessment.screenshot({ path: `${output}/rubric.png` });
    await button(assessment, "Lưu bản nháp tiêu chí").click();
    await button(assessment, "Xuất bản tiêu chí").click();
    await assessment
      .getByLabel("Bài tập cần gán")
      .selectOption({ label: "Bài có nguồn" });
    await button(assessment, "Gán tiêu chí").click();
    await button(assessment, "Chấm bài").click();
    for (let i = 1; i <= 3; i++) {
      await assessment
        .getByRole("spinbutton", { name: new RegExp(`^Tiêu chí ${i} \\(`) })
        .fill(String(i));
    }
    await assessment
      .getByLabel("Nhận xét của giáo viên")
      .fill("Lập luận đã được kiểm tra.");
    await assessment
      .getByLabel("Lý do ghi điểm")
      .fill("Đối chiếu từng tiêu chí.");
    await button(assessment, "Lưu điểm").click();
    await expect(assessment).toContainText("Điểm hiện tại: 6/9 · chưa công bố");
    await student.reload();
    const ownerAssessment = student.getByRole("region", {
      name: "Điểm và nhận xét của bạn",
      exact: true,
    });
    await expect(ownerAssessment).toContainText(
      "Chưa có điểm hoặc lượt nhận xét được giao.",
    );
    await expect(ownerAssessment).not.toContainText(
      "Lập luận đã được kiểm tra.",
    );
    await assessment
      .getByLabel("Lý do ghi điểm")
      .fill("Công bố sau khi rà soát.");
    await assessment.getByLabel("Công bố điểm cho người nộp").check();
    await button(assessment, "Lưu điểm").click();
    await expect(assessment).toContainText("Điểm hiện tại: 6/9 · đã công bố");
    await expect(ownerAssessment).toContainText("Rubric fixture · bản 1: 6/9");
    await expect(ownerAssessment).toContainText("Lập luận đã được kiểm tra.");
    await assessment
      .locator("summary")
      .filter({ hasText: "Lịch sử chấm" })
      .click();
    await expect(assessment).toContainText("Công bố sau khi rà soát.");
    const reviewer = students[1];
    await reviewer.reload();
    const reviewerAssessment = reviewer.getByRole("region", {
      name: "Điểm và nhận xét của bạn",
      exact: true,
    });
    await expect(reviewerAssessment).toContainText(
      "Chưa có điểm hoặc lượt nhận xét được giao.",
    );
    await expect(reviewerAssessment).not.toContainText(
      "Lập luận đã được kiểm tra.",
    );
    await button(assessment, "Nhận xét chéo").click();
    await assessment
      .getByRole("combobox", { name: "Người nhận xét", exact: true })
      .selectOption({ label: "Người học 2" });
    await button(assessment, "Giao nhận xét").click();
    await expect(
      assessment.locator("summary").filter({ hasText: "Người học 2" }),
    ).toContainText("Đã giao");
    const peer = reviewerAssessment
      .locator("details")
      .filter({ hasText: "Bài nộp có nguồn" });
    await expect(peer.locator("summary")).toContainText("Đã giao");
    await peer.locator("summary").click();
    for (let i = 1; i <= 3; i++) {
      await peer
        .getByRole("spinbutton", { name: new RegExp(`^Tiêu chí ${i} \\(`) })
        .fill("2");
    }
    await peer
      .getByLabel("Phản hồi cho bạn học")
      .fill("Nhận xét riêng chờ giáo viên duyệt.");
    await button(peer, "Gửi nhận xét để giáo viên duyệt").click();
    await expect(peer.locator("summary")).toContainText("Chờ duyệt");
    await expect(ownerAssessment).not.toContainText(
      "Nhận xét riêng chờ giáo viên duyệt.",
    );
    const moderation = assessment
      .locator("details")
      .filter({ hasText: "Người học 2" });
    await expect(moderation.locator("summary")).toContainText("Chờ duyệt");
    await moderation.locator("summary").click();
    await moderation
      .getByLabel("Ghi chú duyệt")
      .fill("Bổ sung dẫn chứng trước khi công bố.");
    await button(moderation, "Yêu cầu sửa").click();
    await expect(peer.locator("summary")).toContainText("Cần sửa");
    await peer.locator("summary").click();
    await peer
      .getByLabel("Phản hồi cho bạn học")
      .fill("Lời giải nêu đủ bước và có dẫn nguồn sách trang 12.");
    await button(peer, "Gửi nhận xét để giáo viên duyệt").click();
    await expect(moderation.locator("summary")).toContainText("Chờ duyệt");
    await moderation.locator("summary").click();
    await moderation
      .getByLabel("Ghi chú duyệt")
      .fill("Đã kiểm tra tính phù hợp.");
    await button(moderation, "Công bố nhận xét").click();
    await expect(ownerAssessment).toContainText(
      "Lời giải nêu đủ bước và có dẫn nguồn sách trang 12.",
    );
    await expect(ownerAssessment).toContainText(
      "không phải điểm cuối của giáo viên",
    );
    await expect(ownerAssessment).toContainText("Rubric fixture · bản 1: 6/9");
    const download = page.waitForEvent("download");
    await assessment.getByRole("link", { name: "Xuất bảng điểm XLSX" }).click();
    const exported = await download;
    expect(exported.suggestedFilename()).toMatch(/\.xlsx$/);
    await exported.saveAs(`${output}/grades.xlsx`);
    expect(await exported.failure()).toBeNull();
    for (const width of [1440, 1024, 390]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await page.screenshot({
        path: `${output}/assessment-peer-${width}.png`,
        fullPage: true,
      });
    }
  } finally {
    for (const context of contexts) await context.close();
  }
});

import { zipSync, strToU8 } from "fflate";
import AxeBuilder from "@axe-core/playwright";
async function login(page: Page) {
  const subject = randomUUID();
  expect(
    (
      await page.request.post(fixture + "/test/oidc", { data: { subject } })
    ).ok(),
  ).toBe(true);
  await page.goto("/api/classroom/auth/google");
  await page.waitForURL("**/classroom");
  expect(
    (
      await page.request.post(fixture + "/test/entitle", { data: { subject } })
    ).ok(),
  ).toBe(true);
  await page.reload();
  await expect(button(page, "Tạo phòng")).toBeVisible();
}
async function room(page: Page, title: string) {
  await button(page, "Tạo phòng").click();
  await page.getByLabel("Tên phòng", { exact: true }).fill(title);
  await button(page, "Lưu phòng mới").click();
  await button(page, "Mở phòng").click();
  await button(page, "Tạo mã mời").click();
  await expect(
    page.getByRole("img", { name: "Mã QR vào lớp", exact: true }),
  ).toHaveAttribute("src", /^data:image\/png;base64,/);
  return await page
    .getByLabel("Liên kết tham gia", { exact: true })
    .inputValue();
}
async function join(page: Page, link: string, name: string) {
  await page.goto(link);
  await page.getByLabel("Tên hiển thị", { exact: true }).fill(name);
  await button(page, "Vào phòng").click();
  await expect(
    page.getByRole("heading", { name: "Bài tập và bài nộp", exact: true }),
  ).toBeVisible();
}
function docx() {
  const xml = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
  const p = (s: string) => "<w:p><w:r><w:t>" + xml(s) + "</w:t></w:r></w:p>";
  const body = [
    "Câu 1. Thủ đô Việt Nam?",
    "A. Hà Nội B. Huế C. Đà Nẵng D. Cần Thơ",
    "Câu 2. [số] Tính xác suất.",
    "Câu 3. [tự luận] Giải thích cách làm.",
    "Lời giải: PRIVATE-TEACHER-SOLUTION",
    "ĐÁP ÁN",
    "1. A",
  ]
    .map(p)
    .join("");
  return Buffer.from(
    zipSync({
      "[Content_Types].xml": strToU8(
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
      ),
      "_rels/.rels": strToU8(
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
      ),
      "word/document.xml": strToU8(
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
          body +
          "</w:body></w:document>",
      ),
    }),
  );
}
async function question(editor: Locator, index: number) {
  await editor
    .getByRole("navigation", { name: "Danh sách câu hỏi" })
    .getByRole("button", { name: new RegExp("^Câu " + index + "\\b") })
    .click();
}
async function accepted(form: Locator, revision = 1) {
  await expect(form.locator(".quiz-receipt")).toContainText(
    "Lần sửa " + revision,
  );
}
async function axe(page: Page, selector: string) {
  const result = await new AxeBuilder({ page })
    .include(selector)
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    result.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => n.target),
    })),
  ).toEqual([]);
}

test("manual quiz authoring preserves stable questions across reorder, deletion, save and review", async ({
  page,
}) => {
  await login(page);
  await room(page, "S11 soạn tay " + randomUUID().slice(0, 8));
  await button(page, "Kiểm tra trực tiếp").click();
  await button(page, "Soạn đề mới").click();
  const editor = page.getByRole("region", {
    name: "Soạn bộ câu hỏi",
    exact: true,
  });
  await editor
    .getByLabel("Tên bộ câu hỏi", { exact: true })
    .fill("Ôn tập viết tay");
  await editor
    .getByRole("textbox", { name: "Nội dung câu hỏi", exact: true })
    .fill("Chọn số chẵn");
  await editor.getByLabel("Phương án A", { exact: true }).fill("2");
  await editor.getByLabel("Phương án B", { exact: true }).fill("3");
  await editor.getByLabel("Đáp án A", { exact: true }).check();
  await editor
    .getByLabel("Đã kiểm tra nội dung và đáp án", { exact: true })
    .check();
  await button(editor, "Thêm câu hỏi").click();
  await editor
    .getByRole("combobox", { name: "Loại câu", exact: true })
    .selectOption("boolean");
  await editor
    .getByRole("textbox", { name: "Nội dung câu hỏi", exact: true })
    .fill("Hai lớn hơn một");
  await editor
    .getByRole("combobox", { name: "Đáp án đúng/sai", exact: true })
    .selectOption("true");
  await editor
    .getByLabel("Đã kiểm tra nội dung và đáp án", { exact: true })
    .check();
  await button(editor, "Đưa câu lên").click();
  await expect(
    editor.getByRole("textbox", { name: "Nội dung câu hỏi", exact: true }),
  ).toHaveValue("Hai lớn hơn một");
  await button(editor, "Đưa câu xuống").click();
  await button(editor, "Xóa câu này").click();
  await expect(
    editor.getByRole("textbox", { name: "Nội dung câu hỏi", exact: true }),
  ).toHaveValue("Chọn số chẵn");
  await editor
    .getByLabel("Tệp câu hỏi Word")
    .setInputFiles({
      name: "hong.docx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      buffer: Buffer.from("not a valid ZIP file"),
    });
  await expect(editor.getByRole("alert")).toBeVisible();
  await expect(
    editor.getByRole("textbox", { name: "Nội dung câu hỏi", exact: true }),
  ).toHaveValue("Chọn số chẵn");
  await button(editor, "Lưu bản nháp").click();
  await expect(editor).toHaveCount(0);
  await page.reload();
  await button(page, "Kiểm tra trực tiếp").click();
  await button(page, "Sửa đề").click();
  await expect(
    editor.getByRole("textbox", { name: "Nội dung câu hỏi", exact: true }),
  ).toHaveValue("Chọn số chẵn");
  await editor
    .getByLabel("Đã kiểm tra nội dung và đáp án", { exact: true })
    .check();
  await button(editor, "Xác nhận sẵn sàng").click();
  await expect(button(page, "Xuất bản đề")).toBeEnabled();
});

test("DOCX review leads to a real quiz with two students, receipts, reconnect, locked scoring and private manual grading", async ({
  page,
  browser,
}) => {
  await mkdir(output, { recursive: true });
  const contexts = await Promise.all([
    browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    }),
    browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    }),
    browser.newContext(),
    browser.newContext(),
  ]);
  try {
    const [a, b, teacherB, outsider] = await Promise.all(
      contexts.map((context) => context.newPage()),
    );
    await login(page);
    const invitation = await room(
      page,
      "S11 kiểm tra " + randomUUID().slice(0, 8),
    );
    await join(a, invitation, "Minh Anh");
    await join(b, invitation, "Thu Hà");
    await login(teacherB);
    const otherLink = await room(
      teacherB,
      "S11 phòng khác " + randomUUID().slice(0, 8),
    );
    await join(outsider, otherLink, "Ngoài phòng");
    await button(page, "Kiểm tra trực tiếp").click();
    await button(page, "Soạn đề mới").click();
    const editor = page.getByRole("region", {
      name: "Soạn bộ câu hỏi",
      exact: true,
    });
    await editor
      .getByLabel("Tệp câu hỏi Word")
      .setInputFiles({
        name: "de-kiem-tra.docx",
        mimeType:
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        buffer: docx(),
      });
    await expect(
      page.getByRole("region", { name: "Rà soát bản nhập" }),
    ).toContainText("3 câu hỏi");
    await button(editor, "Dùng bản nhập để rà soát").click();
    await editor
      .getByLabel("Tên bộ câu hỏi", { exact: true })
      .fill("Bài kiểm tra đã duyệt");
    await expect(
      editor.getByLabel("Đã kiểm tra nội dung và đáp án", { exact: true }),
    ).not.toBeChecked();
    await button(editor, "Xác nhận sẵn sàng").click();
    await expect(editor).toBeVisible();
    await editor
      .getByLabel("Đã kiểm tra nội dung và đáp án", { exact: true })
      .check();
    await question(editor, 2);
    await expect(
      editor.getByRole("combobox", { name: "Loại câu", exact: true }),
    ).toHaveValue("numeric");
    await editor.getByLabel("Đáp án số", { exact: true }).fill("0,12");
    await editor
      .getByLabel("Đã kiểm tra nội dung và đáp án", { exact: true })
      .check();
    await question(editor, 3);
    await expect(
      editor.getByRole("combobox", { name: "Loại câu", exact: true }),
    ).toHaveValue("essay");
    await editor
      .getByLabel("Đã kiểm tra nội dung và đáp án", { exact: true })
      .check();
    await button(editor, "Xác nhận sẵn sàng").click();
    await expect(editor).toBeVisible();
    await editor
      .getByLabel(
        "Đã đối chiếu bản gốc và xử lý hoặc chấp nhận các phần chưa nhập được",
        { exact: true },
      )
      .check();
    await editor.screenshot({ path: output + "/quiz-import-review-1440.png" });
    await button(editor, "Xác nhận sẵn sàng").click();
    await expect(editor).toHaveCount(0);
    await button(page, "Xuất bản đề").click();
    await expect(button(page, "Tạo lượt làm bài")).toBeVisible();
    await page.getByLabel("Thời gian làm bài (giây)").fill("600");
    await button(page, "Tạo lượt làm bài").click();
    await button(page, "Mở phòng chờ").click();
    const qa = a.getByRole("region", { name: "Bài kiểm tra của bạn", exact: true }),
      qb = b.getByRole("region", { name: "Bài kiểm tra của bạn", exact: true });
    await expect(qa).toContainText("Chờ giáo viên bắt đầu");
    await expect(qa.locator(".quiz-student-question")).toHaveCount(0);
    await button(page, "Bắt đầu kiểm tra").click();
    await expect(qa.locator(".quiz-student-question")).toHaveCount(3);
    await expect(qb.locator(".quiz-student-question")).toHaveCount(3);
    const studentView = await a.request.get("/api/classroom/participant/quiz");
    const body = await studentView.text();
    expect(body).not.toContain("PRIVATE-TEACHER-SOLUTION");
    expect(body).not.toContain('"key"');
    const view = JSON.parse(body).quiz,
      session = view.sessions.at(-1);
    const roomId = view.roomId;
    expect(
      (
        await teacherB.request.get("/api/classroom/rooms/" + roomId + "/quiz")
      ).status(),
    ).toBe(404);
    expect(
      (
        await a.request.get("/api/classroom/rooms/" + roomId + "/quiz")
      ).status(),
    ).toBe(401);
    const outside = (
      await (
        await outsider.request.get("/api/classroom/participant/quiz")
      ).json()
    ).quiz;
    expect(outside.sessions).toHaveLength(0);
    await button(page, "Trình chiếu câu hỏi").click();
    const projection = page.getByRole("dialog", {
      name: "Trình chiếu câu hỏi",
    });
    await expect(projection).toContainText("Thủ đô Việt Nam");
    await button(projection, "Đóng trình chiếu").click();
    const forms = qa.locator(".quiz-student-question");
    await forms
      .nth(0)
      .getByRole("radio", { name: "Hà Nội", exact: true })
      .check();
    await button(forms.nth(0), "Gửi câu trả lời").click();
    await accepted(forms.nth(0));
    await forms.nth(1).getByLabel("Đáp số", { exact: true }).fill("0,12");
    await button(forms.nth(1), "Gửi câu trả lời").click();
    await accepted(forms.nth(1));
    await forms
      .nth(2)
      .getByLabel("Bài tự luận", { exact: true })
      .fill("Bài tự luận riêng của Minh Anh");
    await button(forms.nth(2), "Gửi câu trả lời").click();
    await accepted(forms.nth(2));
    await qb
      .locator(".quiz-student-question")
      .nth(0)
      .getByRole("radio", { name: "Huế", exact: true })
      .check();
    await button(
      qb.locator(".quiz-student-question").nth(0),
      "Gửi câu trả lời",
    ).click();
    await accepted(qb.locator(".quiz-student-question").nth(0));
    expect(await qb.innerText()).not.toContain(
      "Bài tự luận riêng của Minh Anh",
    );
    await contexts[0].setOffline(true);
    await forms.nth(1).getByLabel("Đáp số", { exact: true }).fill("0.12");
    await button(forms.nth(1), "Gửi câu trả lời đã sửa").click();
    await expect(
      qa.getByRole("button", { name: "Thử gửi lại", exact: true }),
    ).toBeVisible();
    await contexts[0].setOffline(false);
    await button(qa, "Thử gửi lại").click();
    await accepted(forms.nth(1), 2);
    await a.reload();
    await accepted(
      a
        .getByRole("region", { name: "Bài kiểm tra của bạn" })
        .locator(".quiz-student-question")
        .nth(1),
      2,
    );
    await a.screenshot({
      path: output + "/quiz-student-390.png",
      fullPage: true,
    });
    await axe(a, ".student-activities");
    await button(page, "Khóa trả lời").click();
    await expect(
      button(
        a.locator(".quiz-student-question").nth(0),
        "Gửi câu trả lời đã sửa",
      ),
    ).toBeDisabled();
    const current = (
      await (await a.request.get("/api/classroom/participant/quiz")).json()
    ).quiz;
    const csrf = (
      await (await a.request.get("/api/classroom/participant/quiz")).json()
    ).csrfToken;
    const late = await a.request.post(
      "/api/classroom/participant/quiz/commands",
      {
        headers: {
          Origin: "http://127.0.0.1:5277",
          "x-classroom-csrf": csrf,
          "Idempotency-Key": randomUUID(),
        },
        data: {
          type: "answer",
          sessionId: session.id,
          versionId: session.versionId,
          epoch: session.epoch,
          questionId: session.definition.questions[0].id,
          expectedAnswerRevision: 1,
          answer: {
            kind: "choices",
            optionIds: [session.definition.questions[0].options[1].id],
          },
        },
      },
    );
    expect(late.status()).toBe(409);
    expect(current.grades).toEqual([]);
    await button(page, "Kết thúc kiểm tra").click();
    await expect(
      page
        .getByRole("region", { name: "Kiểm tra trực tiếp", exact: true })
        .locator(".quiz-countdown"),
    ).toHaveCount(0);
    await expect(
      a
        .getByRole("region", { name: "Bài kiểm tra của bạn", exact: true })
        .locator(".quiz-countdown"),
    ).toHaveCount(0);
    await page
      .getByText("Câu trả lời và chấm tự luận", { exact: true })
      .click();
    const essay = page
      .locator(".quiz-answer-review")
      .filter({ hasText: "Bài tự luận riêng của Minh Anh" });
    await expect(essay).toContainText("Chưa chấm");
    await essay.getByLabel("Điểm tự luận", { exact: true }).fill("1");
    await essay.getByLabel("Nhận xét", { exact: true }).fill("Diễn đạt rõ");
    await essay.getByLabel("Lý do chấm hoặc sửa điểm").fill("Đọc bài");
    await button(essay, "Lưu điểm và lý do").click();
    await expect(essay).toContainText("1 / 1");
    await button(page, "Công bố điểm").click();
    await expect(a.getByText("Điểm: 1 / 1", { exact: false })).toHaveCount(3);
    const released = (
      await (await a.request.get("/api/classroom/participant/quiz")).json()
    ).quiz;
    expect(released.grades).toHaveLength(3);
    expect(
      released.responses.every(
        (x: any) => x.participantId === released.responses[0].participantId,
      ),
    ).toBe(true);
    expect(
      (await (await b.request.get("/api/classroom/participant/quiz")).json())
        .quiz.grades,
    ).toHaveLength(1);
    const teacherRegion = page.getByRole("region", {
      name: "Kiểm tra trực tiếp",
      exact: true,
    });
    await teacherRegion.screenshot({ path: output + "/quiz-report-1440.png" });
    await axe(page, ".s11-activity");
    await page.setViewportSize({ width: 1024, height: 900 });
    await teacherRegion.screenshot({ path: output + "/quiz-report-1024.png" });
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});

test("end and delete revoke participant access and record a cleanup request", async ({
  page,
  browser,
}) => {
  const link = await openRoom(page);
  const student = await browser.newPage();
  try {
    await join(student, link, "Lan fixture");
    const path = "/api/classroom/participant/quiz";
    const before = await student.request.get(path);
    expect((await before.json()).quiz.grades).toEqual([]);
    await button(page, "Kết thúc phòng").click();
    await button(page.getByRole("dialog"), "Kết thúc phòng").click();
    await button(page, "Dữ liệu lớp").click();
    const panel = page.getByRole("region", {
      name: "Dữ liệu lớp",
      exact: true,
    });
    await expect(panel).toContainText("Đã kết thúc");
    await panel.getByText("Kết thúc và xóa phòng", { exact: true }).click();
    const remove = button(panel, "Yêu cầu xóa phòng");
    const confirmation = panel.getByLabel("Nhập đúng tên phòng để xác nhận");
    await confirmation.fill("wrong");
    await expect(remove).toBeDisabled();
    await confirmation.fill("S12 — Lớp thử");
    const receipt = page.waitForResponse(
      (r) =>
        r.url().endsWith("/data/commands") && r.request().method() === "POST",
    );
    await remove.click();
    const data = (await (await receipt).json()).data;
    expect(["deleting", "deleted"]).toContain(data.state);
    expect(data.cleanup).not.toBe("none");
    expect((await student.request.get(path)).status()).toBe(401);
  } finally {
    await student.close();
  }
});
