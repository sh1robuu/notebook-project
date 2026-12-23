import { test, expect, type Page } from "@playwright/test";
import { openBoard, downloaded, saved } from "./helpers.ts";
import { decodeArchive } from "../../src/modules/workspace/archive-core.ts";
const b = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function enter(p: Page) {
  if (!(await b(p, "Phòng khoa học").isVisible()))
    await b(p, "Ink and teaching tools").click();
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
  await b(p, "Select").click();
  const box = (await p.getByTestId("board").boundingBox())!;
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await b(p, "Sửa thí nghiệm").click();
  await b(p, "Tiến 0,1 giây").click();
  await b(p, "Cập nhật hình").click();
  await saved(p);
  await p.getByLabel("Lesson file").setInputFiles({
    name: "studio.teachboard",
    mimeType: "application/zip",
    buffer: Buffer.from(data),
  });
  await b(p, "Open checked lesson").click();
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
      els.map((x) => x.getAttribute("data-tool")).filter((x) => x !== "math"),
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
  await b(p, "Undo").click();
  await b(p, "Redo").click();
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
