import { test, expect } from "@playwright/test";
import { openBoard } from "./helpers.ts";

test("nested keyboard tools dismiss from the inside and preserve focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openBoard(page);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const toggle = button("Bút và công cụ giảng dạy");
  await toggle.press("Enter");
  await button("Hình vẽ").press("Enter");
  await button("Hình tam giác").press("Enter");
  await expect(button("Hình vẽ")).toBeFocused();
  await button("Cài đặt vẽ").press("Enter");
  await page.getByLabel("Tự động căn chỉnh").press("Escape");
  await expect(button("Cài đặt vẽ")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.press("Enter");
  await button("Cài đặt vẽ").focus();
  await page.keyboard.press("Tab");
  await expect(button("Mở bảng nháp")).toBeFocused();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test.describe("tablet palette", () => {
  test.use({ hasTouch: true });
  test("responsive palette keeps the scratchpad reachable and exposes ink where it fits", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 691, height: 900 });
    await openBoard(page);
    for (const width of [691, 756, 768, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      const scratch = page.getByRole("button", {
        name: "Mở bảng nháp",
        exact: true,
      });
      await expect(scratch).toBeInViewport({ ratio: 1 });
      if (width >= 756)
        await expect(
          page.getByRole("button", { name: "Mực xanh dương", exact: true }),
        ).toBeVisible();
    }
  });
});

test("initial text focus preserves the caret between Vietnamese lines", async ({
  page,
}) => {
  await page.clock.install();
  await openBoard(page);
  await page.getByRole("button", { name: "Văn bản", exact: true }).click();
  const board = (await page.getByTestId("board").boundingBox())!;
  const edit = page.getByTestId("rich-text-area").getByRole("textbox");
  // Type before the deferred editor initialization, then press Enter before
  // the SDK's 100 ms focus recovery can hide a misplaced caret.
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
  await page.mouse.click(board.x + 260, board.y + 180);
  await page.keyboard.insertText("Đường tròn");
  await page.clock.runFor(32);
  await page.keyboard.press("Enter");
  await page.clock.runFor(100);
  await page.keyboard.insertText("Bài tập");
  await page.clock.resume();
  await expect(edit.locator("p")).toHaveText(["Đường tròn", "Bài tập"]);
});

test("Bút, giấy và danh sách trang tách riêng khi viết và ẩn khi trình chiếu", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openBoard(page);
  const dock = page.locator(".pen-group");
  const board = page.getByTestId("board");
  const rail = page.locator(".page-rail");
  expect(
    (await dock.boundingBox())!.x + (await dock.boundingBox())!.width,
  ).toBeLessThanOrEqual((await board.boundingBox())!.x);
  expect((await rail.boundingBox())!.x).toBeGreaterThanOrEqual(
    (await board.boundingBox())!.x + (await board.boundingBox())!.width - 1,
  );
  await page.locator(".shapes-disclosure summary").click();
  await page
    .getByRole("button", { name: "Hình tam giác", exact: true })
    .click();
  await expect(page.locator(".shapes-disclosure summary")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page
    .locator(".presentation-commands button:has(.action-label)")
    .click();
  await expect(dock).toBeHidden();
  await expect(rail).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(dock).toBeVisible();
});
test("Thanh bút trên điện thoại và bảng chọn khi xoay ngang", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openBoard(page);
  const dock = page.locator(".pen-group");
  const board = page.getByTestId("board");
  expect((await dock.boundingBox())!.y).toBeGreaterThan(
    (await board.boundingBox())!.y + (await board.boundingBox())!.height - 1,
  );
  await page.locator(".drawing-extra .adaptive-trigger").click();
  await expect(
    page.locator(".subject-tools .action-label").first(),
  ).toBeVisible();
  await page.setViewportSize({ width: 680, height: 320 });
  await page.locator(".drawing-settings summary").click();
  await expect(page.locator(".drawing-settings .tool-flyout")).toBeInViewport({
    ratio: 0.99,
  });
  await page.keyboard.press("Escape");
  await page.locator(".shapes-disclosure summary").click();
  await page
    .getByRole("button", { name: "Hình tam giác", exact: true })
    .click();
  await page.getByRole("button", { name: "Bút viết", exact: true }).click();
});
