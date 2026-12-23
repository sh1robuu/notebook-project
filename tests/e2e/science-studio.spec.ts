import { test, expect, type Page } from "@playwright/test";
import { openBoard, downloaded, saved } from "./helpers.ts";
import { decodeArchive } from "../../src/modules/workspace/archive-core.ts";
const b = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function enter(p: Page) {
  if (!(await b(p, "Phòng khoa học").isVisible()))
    await b(p, "Bút và công cụ giảng dạy").click();
  await b(p, "Phòng khoa học").click();
  await expect(p.locator(".science-room")).toBeVisible();
}
test("catalog, playback, projection, data and archive", async ({ page: p }) => {
  p.on("pageerror", (e) => console.error(e));
  await openBoard(p);
  await enter(p);
  await p.locator("[data-tool=motion]").click();
  await b(p, "Đặt lại thời gian").click();
  await b(p, "Tiến 0,1 giây").click();
  await b(p, "Ghi số đo").click();
  await expect(p.getByText("1/32 lần đo")).toBeVisible();
  const download = p.waitForEvent("download");
  await b(p, "Tải CSV").click();
  expect((await download).suggestedFilename()).toBe("noteboard-motion.csv");
  await b(p, "Dự đoán · Quan sát · Giải thích").click();
  await p.getByLabel("Câu hỏi dự đoán").fill("Tầm xa thay đổi thế nào?");
  await b(p, "Có · 0").click();
  await p.screenshot({ path: "tmp/s14/motion.png" });
  await b(p, "Chèn vào trang").click();
  await expect(p.locator(".science-room")).toBeHidden();
  await saved(p);
  const data = await downloaded(p);
  const doc = (await decodeArchive(data)).document;
  expect(Object.values(doc.store)).toContainEqual(
    expect.objectContaining({
      type: "image",
      meta: expect.objectContaining({
        science: expect.objectContaining({
          id: "motion",
          time: 0.1,
          notes: expect.objectContaining({ yes: 1 }),
        }),
      }),
    }),
  );
  await p.reload();
  await saved(p);
  await b(p, "Chọn").click();
  const box = (await p.getByTestId("board").boundingBox())!;
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await b(p, "Sửa thí nghiệm").click();
  await expect(p.getByText("1/32 lần đo")).toBeVisible();
  await b(p, "Tiến 0,1 giây").click();
  await b(p, "Cập nhật hình").click();
  await saved(p);
  await p.getByLabel("Tệp bài giảng").setInputFiles({
    name: "studio.teachboard",
    mimeType: "application/zip",
    buffer: Buffer.from(data),
  });
  await b(p, "Mở bài giảng đã kiểm tra").click();
  await saved(p);
});

test("desktop gallery and mobile touch sizing", async ({ page: p }) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await openBoard(p);
  await enter(p);
  const ids = await p
    .locator("[data-tool]")
    .evaluateAll((els) =>
      els
        .map((x) => x.getAttribute("data-tool"))
        .filter((x) => x !== "math" && x !== "periodic"),
    );
  for (const id of ids) {
    await p.locator("[data-tool=" + id + "]").click();
    await expect(p.locator(".science-room [data-scene]")).toBeVisible();
    await expect(p.locator(".science-room [role=alert]")).toHaveCount(0);
    await p.screenshot({ path: "tmp/s14/" + id + "-scene.png" });
    await b(p, "‹ Danh mục").click();
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.locator("[data-tool=gas]").click();
  await p.screenshot({ path: "tmp/s14/mobile.png" });
  expect(
    await p
      .locator(".sc-body")
      .evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(2);
  await p.keyboard.press("Escape");
  expect(errors).toEqual([]);
});
test("circuit checkpoint, undo redo and independent flat copy", async ({
  page: p,
}) => {
  await openBoard(p);
  await enter(p);
  await p.locator("[data-tool=circuit]").click();
  await b(p, "Chèn vào trang").click();
  await expect(p.locator(".science-room")).toBeHidden();
  await b(p, "Hoàn tác").click();
  await b(p, "Làm lại").click();
  await saved(p);
  const box = (await p.getByTestId("board").boundingBox())!;
  await p.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  await expect(p.locator("svg[data-scene]")).toBeVisible();
  await b(p, "Chèn ảnh tĩnh").click();
  await saved(p);
  const shapes = Object.values(
    (await decodeArchive(await downloaded(p))).document.store,
  ).filter((s) => s.typeName === "shape" && s.type === "image");
  expect(shapes).toHaveLength(2);
  expect(shapes.filter((s) => s.meta.science)).toHaveLength(1);
});

test("teacher annotates a paused checkpoint and exports a PDF", async ({
  page: p,
}) => {
  await openBoard(p);
  await enter(p);
  await p.locator("[data-tool=motion]").click();
  await b(p, "Đặt lại thời gian").click();
  const angle = p.locator("[data-param=angle]");
  await angle.fill("95");
  await expect(b(p, "Chèn vào trang")).toBeDisabled();
  await angle.fill("35");
  await b(p, "Chèn vào trang").click();
  await expect(p.locator(".science-room")).toBeHidden();
  await b(p, "Bút viết").click();
  const box = (await p.getByTestId("board").boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await p.mouse.move(x - 90, y - 30);
  await p.mouse.down();
  await p.mouse.move(x + 90, y + 30, { steps: 20 });
  await p.mouse.up();
  await saved(p);
  await p.screenshot({ path: "tmp/s14/annotation.png" });
  const doc = (await decodeArchive(await downloaded(p))).document;
  expect(
    Object.values(doc.store).some(
      (s) => s.typeName === "shape" && s.type === "draw",
    ),
  ).toBeTruthy();
  await b(p, "Tài liệu").click();
  await p
    .getByRole("button", { name: /^(Export|Xuất)/ })
    .first()
    .click();
  await p.getByLabel("Định dạng xuất", { exact: true }).selectOption("pdf");
  const ev = p.waitForEvent("download");
  await b(p, "Chuẩn bị xuất").click();
  const d = await ev;
  await d.saveAs("tmp/s14/annotation.pdf");
  expect(await d.failure()).toBeNull();
});

test("catalog labels stay within their cards at every width", async ({
  page: p,
}) => {
  await openBoard(p);
  await enter(p);
  const room = p.getByRole("dialog", { name: "Phòng khoa học" });
  const cards = room.locator("[data-tool]");
  await expect(cards).toHaveCount(18);
  await p.evaluate(() => document.fonts.ready);
  for (const width of [1263, 1024, 850, 768, 680, 390, 320]) {
    await p.setViewportSize({ width, height: width < 680 ? 740 : 939 });
    const clipped = await room.evaluate((node) =>
      [
        ...node.querySelectorAll<HTMLElement>(
          ".sc-library,.sc-catalog,.sc-item,.sc-item strong,.sc-item span,.sc-item small",
        ),
      ]
        .filter(
          (el) =>
            el.scrollWidth > el.clientWidth + 1 ||
            (el.closest(".sc-item") && el.scrollHeight > el.clientHeight + 1),
        )
        .map(
          (el) =>
            el.closest("[data-tool]")?.getAttribute("data-tool") ||
            el.className,
        ),
    );
    expect(clipped, "width " + width).toEqual([]);
  }
  await expect(cards.locator("svg[aria-hidden=true]")).toHaveCount(18);
  await room.getByRole("searchbox").fill("duong suc");
  await expect(cards).toHaveCount(2);
  await b(p, "Yêu thích Đường sức từ").click();
  await b(p, "Yêu thích").click();
  await expect(cards).toHaveCount(1);
  await expect(cards).toHaveAttribute("data-tool", "magnetic");
});
