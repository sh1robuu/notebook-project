import { test, expect } from "@playwright/test";
import { openBoard, exported, saved } from "./helpers.ts";
test("firm stylus shapes, original ink recovery and light pressure", async ({
  page,
}) => {
  await openBoard(page);
  const box = (await page.getByTestId("board").boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  async function square(force: number, offset = 0) {
    const x = box.x + 250 + offset,
      y = box.y + 200;
    const points = [
      [x, y],
      [x + 143, y + 3],
      [x + 140, y + 137],
      [x - 2, y + 140],
      [x, y],
    ];
    for (let i = 0; i <= 64; i++) {
      const j = Math.min(Math.floor(i / 16), 3),
        t = i / 16 - j;
      await cdp.send("Input.dispatchMouseEvent", {
        type: i === 0 ? "mousePressed" : "mouseMoved",
        pointerType: "pen",
        button: "left",
        buttons: 1,
        clickCount: 1,
        x: points[j][0] * (1 - t) + points[j + 1][0] * t,
        y: points[j][1] * (1 - t) + points[j + 1][1] * t,
        force,
      });
    }
    await cdp.send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      pointerType: "pen",
      button: "left",
      buttons: 0,
      clickCount: 1,
      x,
      y,
    });
    await saved(page);
  }
  const shapes = async () =>
    Object.values((await exported(page)).document.store).filter(
      (s) => s.typeName === "shape",
    );
  await square(0.91);
  const [shape] = await shapes();
  expect(shape.type).toBe("geo");
  if (shape.type === "geo") {
    expect(shape.props.geo).toBe("rectangle");
    expect(shape.props.w).toBe(shape.props.h);
  }
  await page.keyboard.press("Control+z");
  const [ink] = await shapes();
  expect(ink.type).toBe("draw");
  await page.keyboard.press("Control+z");
  expect(await shapes()).toHaveLength(0);
  await page.keyboard.press("Control+y");
  expect(await shapes()).toEqual([ink]);
  await page.keyboard.press("Control+y");
  expect(await shapes()).toEqual([shape]);
  await square(0.27, 250);
  expect((await shapes()).map((s) => s.type).sort()).toEqual(["draw", "geo"]);
  await page
    .getByRole("button", { name: "Bài giảng & cài đặt", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Không gian cá nhân",
    exact: true,
  });
  await dialog.getByRole("button", { name: "Cài đặt", exact: true }).click();
  await dialog.getByLabel("Tự nắn hình khi ấn mạnh bút").uncheck();
  await dialog
    .getByRole("button", { name: "Lưu tùy chọn", exact: true })
    .click();
  await dialog.getByRole("button", { name: "Đóng", exact: true }).click();
  await square(0.95, 500);
  expect((await shapes()).map((s) => s.type).sort()).toEqual([
    "draw",
    "draw",
    "geo",
  ]);
});
