import { test, expect } from "@playwright/test";
import { openBoard, exported, saved } from "./helpers.ts";
test("Đọc nét viết tay và chèn một kết quả có thể hoàn tác", async ({
  page: p,
}) => {
  await openBoard(p);
  const b = (await p.getByTestId("board").boundingBox())!;
  const draw = async (path: number[][]) => {
    for (const [i, [x, y]] of path.entries()) {
      await p.mouse.move(b.x + 180 + x, b.y + 165 + y, { steps: i ? 7 : 1 });
      if (!i) await p.mouse.down();
    }
    await p.mouse.up();
  };
  await draw([
    [0, 16],
    [7, 4],
    [19, 0],
    [35, 2],
    [44, 10],
    [45, 20],
    [38, 31],
    [4, 64],
    [50, 64],
  ]);
  await draw([
    [72, 14],
    [109, 52],
  ]);
  await draw([
    [111, 13],
    [74, 51],
  ]);
  await draw([
    [134, 7],
    [145, 1],
    [165, 0],
    [176, 7],
    [175, 16],
    [167, 24],
    [153, 30],
    [169, 32],
    [177, 42],
    [175, 56],
    [164, 63],
    [144, 62],
    [132, 56],
  ]);
  await expect(p.getByRole("group", { name: "Tính nhanh" })).toContainText(
    "2×3 = 6",
  );
  await p.screenshot({ path: "tmp/s17/ink.png" });
  await p.getByRole("button", { name: "Chèn kết quả vào bảng" }).click();
  await saved(p);
  const lesson = await exported(p);
  expect(JSON.stringify(lesson.document)).toContain("= 6");
  await p.getByRole("button", { name: "Hoàn tác", exact: true }).click();
  await expect(p.getByTestId("stroke-count")).toContainText("4 nét");
});
test("Đang gõ công thức và nội dung thường", async ({ page: p }) => {
  await openBoard(p);
  const button = (name: string) => p.getByRole("button", { name, exact: true });
  await button("Công thức").click();
  await p.getByLabel("Mã LaTeX").fill("2x3");
  await expect(p.locator(".equation-answer")).toContainText("6");
  await button("Thêm kết quả").click();
  await expect(p.getByLabel("Mã LaTeX")).toHaveValue("2x3= 6");
  await button("Hủy").click();
  await button("Văn bản").click();
  const box = (await p.getByTestId("board").boundingBox())!;
  await p.mouse.click(box.x + 250, box.y + 180);
  await p.keyboard.insertText("2x3");
  await expect(p.locator(".quick-math")).toContainText("2×3 = 6");
  await p.keyboard.insertText("+4");
  await expect(p.locator(".quick-math")).toContainText("10");
  await p.keyboard.insertText(" học sinh");
  await expect(p.locator(".quick-math")).toBeHidden();
});

test("Tắt tự tính và mở lại bảng", async ({ page: p }) => {
  await openBoard(p);
  await p.locator(".math-tools summary").click();
  const toggle = p.getByRole("switch", { name: "Tự tính trên bảng" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await p.reload();
  await saved(p);
  await p.getByRole("button", { name: "Công thức", exact: true }).click();
  await p.getByLabel("Mã LaTeX").fill("2x3");
  await expect(p.locator(".equation-answer")).toHaveCount(0);
});
