import { test, expect, type Page } from "@playwright/test";
import { PDFDocument, rgb } from "@cantoo/pdf-lib";
import { openBoard, exported, saved } from "./helpers.ts";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function openPdf(p: Page) {
  const doc = await PDFDocument.create();
  doc.addPage().drawText("Not the selected page");
  const second = doc.addPage([400, 600]);
  second.drawRectangle({
    x: 0,
    y: 300,
    width: 400,
    height: 300,
    color: rgb(1, 0, 0),
  });
  second.drawRectangle({
    x: 0,
    y: 0,
    width: 400,
    height: 300,
    color: rgb(0, 0, 1),
  });
  if (!(await button(p, "Tài liệu").isVisible()))
    await button(p, "Bài giảng và chế độ xem").click();
  await button(p, "Tài liệu").click();
  await button(p, "Nhập PDF").click();
  await p
    .getByLabel("Tệp PDF", { exact: true })
    .setInputFiles({
      name: "De.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(await doc.save()),
    });
  await expect(p.locator('.pdf-choose-file')).toContainText('De.pdf');
  await button(p, "Trang PDF sau").click();
  await expect(p.getByLabel("Xem trước trang 2")).toBeVisible();
}
test("Chèn vùng trang 2 với khoảng viết, ghi chú và mở lại", async ({
  page: p,
}) => {
  await openBoard(p);
  await openPdf(p);
  const preview = p.getByLabel("Xem trước trang 2"),
    box = (await preview.boundingBox())!;
  await p.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.8);
  await p.mouse.down();
  await p.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.2, {
    steps: 8,
  });
  await p.mouse.up();
  await p.getByLabel("Chừa khoảng viết").check();
  await p.getByRole("slider", { name: /Khoảng viết/ }).press("ArrowRight");
  await p.screenshot({ path: "tmp/s17-pdf/preview.png" });
  await button(p, "Chèn vào bảng hiện tại").click();
  await expect(p.getByRole("dialog")).toBeHidden();
  const imgs = p.locator('.tl-shape[data-shape-type="image"]');
  await expect(imgs).toHaveCount(2);
  await p.keyboard.press("Control+z");
  await expect(imgs).toHaveCount(0);
  await p.keyboard.press("Control+Shift+z");
  await expect(imgs).toHaveCount(2);
  const a = (await imgs.first().boundingBox())!,
    b = (await imgs.last().boundingBox())!;
  const gap = Math.abs(b.y - a.y) - a.height;
  expect(gap / a.width).toBeCloseTo(0.3, 2);
  await p.mouse.move(a.x + 30, a.y + 35);
  await p.mouse.down();
  await p.mouse.move(a.x + 120, a.y + 70, { steps: 10 });
  await p.mouse.up();
  await saved(p);
  await p.screenshot({ path: "tmp/s17-pdf/board.png" });
  const lesson = await exported(p);
  expect(Object.keys(lesson.pdfSources)).toHaveLength(0);
  const records = Object.values(lesson.document.store);
  expect(records.filter((r) => r.typeName === "page")).toHaveLength(1);
  expect(
    records.filter((r) => r.typeName === "shape" && r.type === "draw"),
  ).toHaveLength(1);
  await p.reload();
  await expect(imgs).toHaveCount(2);
  await saved(p);
});
test("Giữ luồng thêm cả tài liệu", async ({ page: p }) => {
  await openBoard(p);
  await openPdf(p);
  await button(p, "Thêm các trang PDF vào cuối").click();
  await expect(p.locator('[data-pdf-render="ready"]')).toBeVisible();
});
test("Màn hình hẹp, chèn cả trang rồi hoàn tác", async ({ page: p }) => {
  await openBoard(p);
  await p.setViewportSize({ width: 390, height: 844 });
  await openPdf(p);
  const dialog = p.getByRole("dialog", { name: "Nhập PDF" });
  expect(
    await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  ).toBeTruthy();
  await p.screenshot({ path: "tmp/s17-pdf/mobile.png" });
  await button(p, "Chèn vào bảng hiện tại").click();
  await expect(dialog).toBeHidden();
  const img = p.locator('.tl-shape[data-shape-type="image"]');
  await expect(img).toHaveCount(1);
  await p.keyboard.press("Control+z");
  await expect(img).toHaveCount(0);
});
