import { test, expect } from "@playwright/test";
import { openBoard, draw, saved, exported } from "./helpers.ts";

test("Chèn khoảng trống giữ nguyên phần trên và hoàn tác cả trang", async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const start = async () => {
    await button("Cài đặt trang").click();
    await button("Chèn khoảng trống").click();
  };
  const state = async () => {
    const doc = await exported(page);
    const records = Object.values(doc.document.store);
    return {
      ys: records
        .flatMap((r) => (r.typeName === "shape" ? [r.y] : []))
        .sort((a, b) => a - b),
      heights: records
        .flatMap((r) =>
          r.typeName === "page"
            ? [(r.meta.paper as { height: number }).height]
            : [],
        )
        .sort(),
    };
  };
  await openBoard(page);
  await button("Bút viết").click();
  await draw(page);
  await draw(page, 260);
  await saved(page);
  const before = await state();
  expect(before.ys).toHaveLength(2);
  await start();
  const band = page.locator(".gap-target");
  await expect(band).toBeVisible();
  const box = (await band.boundingBox())!;
  await page.mouse.move(box.x + 300, box.y + 320);
  await page.mouse.down();
  await page.mouse.move(box.x + 300, box.y + 430, { steps: 10 });
  await page.mouse.up();
  const distance = Number(await page.getByLabel("Chiều cao (px)").inputValue());
  expect(distance).toBe(110);
  await expect(page.locator(".page-gap [role=status]")).toContainText(
    "Dời 1 đối tượng",
  );
  await page.screenshot({ path: "tmp/s17-space/preview.png" });
  await button("Chèn").click();
  await saved(page);
  const after = {
    ys: [before.ys[0], before.ys[1] + distance],
    heights: [before.heights[0] + distance],
  };
  expect(await state()).toEqual(after);
  await button("Hoàn tác").click();
  expect(await state()).toEqual(before);
  await button("Làm lại").click();
  expect(await state()).toEqual(after);
  await saved(page);
  await page.reload();
  await saved(page);
  expect(await state()).toEqual(after);
  await start();
  await page.getByLabel("Chiều cao (px)").fill("100000");
  await expect(button("Chèn")).toBeDisabled();
  await page.keyboard.press("Escape");
  expect(await state()).toEqual(after);
});
test("Chỉ nới rộng trang hiện tại", async ({ page }) => {
  await openBoard(page);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Bút viết").click();
  await draw(page);
  await button("Thêm trang").first().click();
  await button("Cài đặt trang").click();
  await button("Chèn khoảng trống").click();
  await page.getByLabel("Từ đầu trang (px)").fill("0");
  await page.getByLabel("Chiều cao (px)").fill("128");
  await expect(page.locator(".page-gap [role=status]")).toContainText(
    "Dời 0 đối tượng",
  );
  await button("Chèn").click();
  await saved(page);
  const records = Object.values((await exported(page)).document.store);
  const pages = records.filter((r) => r.typeName === "page");
  expect(pages).toHaveLength(2);
  const ink = records.find((r) => r.typeName === "shape")!;
  expect(pages.find((p) => p.id === ink.parentId)?.meta.paper).toMatchObject({
    height: 960,
  });
  expect(pages.find((p) => p.id !== ink.parentId)?.meta.paper).toMatchObject({
    height: 1088,
  });
});
