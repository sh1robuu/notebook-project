import { test, expect } from "@playwright/test";
import { openBoard, draw, saved, exported, downloaded } from "./helpers.ts";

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

test("Desmos opens on demand and keeps expressions within the board session", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  let requests = 0;
  await page.route("https://www.desmos.com/**", async (route) => {
    requests++;
    await route.fulfill({
      contentType: "text/html",
      body: '<input aria-label="Expression">',
    });
  });
  await openBoard(page);
  const pen = page.getByRole("button", { name: "Bút viết", exact: true });
  await pen.click();
  const math = page.getByRole("button", { name: "Công cụ toán" });
  const desmos = page.getByRole("button", { name: /Desmos/i });
  await math.click();
  await expect(desmos).toBeVisible();
  expect(requests).toBe(0);
  await desmos.click();

  const dialog = page.locator("dialog[open]");
  const frame = dialog.locator("iframe[title]");
  await expect(frame).toBeVisible();
  await expect(frame).toHaveAttribute("title", /Desmos/i);
  await expect(frame).toHaveAttribute(
    "src",
    "https://www.desmos.com/calculator?lang=vi",
  );
  const input = frame.contentFrame().getByRole("textbox");
  await input.pressSequentially("t=x^2");
  await expect(input).toHaveValue("t=x^2");
  await dialog.getByRole("button", { name: /Đóng/ }).click();
  await expect(dialog).toBeHidden();
  await expect(pen).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("board")).not.toContainText("t=x^2");

  await math.click();
  await desmos.click();
  await expect(input).toHaveValue("t=x^2");
  expect(requests).toBe(1);
});

test("Desmos can be opened offline and retried after reconnecting on mobile", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("https://www.desmos.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<input>" }),
  );
  await openBoard(page);
  await context.setOffline(true);
  await page.getByRole("button", { name: "Bút và công cụ giảng dạy" }).click();
  await page.getByRole("button", { name: "Công cụ toán" }).click();
  await page.getByRole("button", { name: "Desmos", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Desmos" });
  await expect(dialog.getByRole("status")).toContainText("kết nối Internet");
  await expect(dialog.locator("iframe")).toHaveCount(0);
  await context.setOffline(false);
  await dialog.getByRole("button", { name: "Thử lại" }).click();
  await expect(
    dialog.frameLocator("iframe").getByRole("textbox"),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Đóng Desmos" }).press("Escape");
  await expect(dialog).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Công cụ toán" }),
  ).toBeFocused();
});

test("Di chuyển tiêu điểm qua các trang ngoài vùng xem và mở trang bằng Enter", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1140, height: 680 });
  await openBoard(page);
  const rail = page.locator(".page-rail");
  for (let n = 1; n < 10; n++)
    await rail.getByRole("button", { name: "Thêm trang" }).click();
  const item = (n: number) => rail.locator(`[aria-posinset="${n}"] button`);
  await item(10).focus();
  for (const [key, n] of [
    ["Home", 1],
    ["ArrowDown", 2],
    ["End", 10],
    ["ArrowUp", 9],
  ] as const) {
    await page.keyboard.press(key);
    await expect(item(n)).toBeFocused();
    await expect(item(n)).toBeInViewport();
  }
  await expect(page.locator(".page-position-full")).toContainText("10 trên 10");
  await page.keyboard.press("Enter");
  await expect(item(9)).toHaveAttribute("aria-current", "page");
});
test("Bảng nháp và tùy chọn giấy không che nút điều khiển của nhau", async ({
  page,
}) => {
  await openBoard(page);
  await page.locator(".scratch-command button").click();
  await page.getByRole("button", { name: "Bảng chính", exact: true }).click();
  for (const [width, height] of [
    [1050, 740],
    [901, 630],
    [756, 770],
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    const menu = page.locator(".page-settings");
    await page.locator(".page-options summary").click();
    await expect(menu).toBeVisible();
    await expect
      .poll(() =>
        menu.evaluate((el) => {
          const b = el.getBoundingClientRect();
          return [0.1, 0.95].every((x) =>
            [0.1, 0.55, 0.93].every((y) =>
              el.contains(
                document.elementFromPoint(
                  b.x + b.width * x,
                  b.y + b.height * y,
                ),
              ),
            ),
          );
        }),
      )
      .toBe(true);
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    for (const row of await page
      .locator(".board-footer:visible,.surface-controls:visible,.drawing-bar")
      .all())
      await expect
        .poll(() => row.evaluate((el) => el.scrollWidth - el.clientWidth))
        .toBeLessThanOrEqual(1);
  }
});

test.describe("Vietnamese labels on touch screens", () => {
  test.use({ hasTouch: true });

  test("landscape menus show the final action without scrolling", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 568, height: 320 });
    await openBoard(page);
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    for (const [group, menu, last, role] of [
      ["Bài giảng và chế độ xem", "Tài liệu", "Xuất", "button"],
      ["Bút và công cụ giảng dạy", "Hình vẽ", "Mũi tên", "button"],
      [
        "Bút và công cụ giảng dạy",
        "Công cụ toán",
        "Tự tính trên bảng",
        "switch",
      ],
    ] as const) {
      await button(group).click();
      if (group === "Bút và công cụ giảng dạy")
        await expect(button("Cài đặt vẽ")).toBeInViewport({ ratio: 1 });
      await button(menu).click();
      await expect(
        page.getByRole(role, { name: last, exact: true }),
      ).toBeInViewport({ ratio: 1 });
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
    }
  });

  test("graph preview fits a narrow phone with an incomplete expression", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await openBoard(page);
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await button("Bút và công cụ giảng dạy").click();
    await button("Công cụ toán").click();
    await button("Đồ thị hàm số").click();
    const dialog = page.getByRole("dialog", { name: "Đồ thị hàm số" });
    await dialog.getByLabel("Nền", { exact: true }).selectOption("transparent");
    await dialog.locator(".graph-source .math-input").first().fill("x+");
    await expect(dialog.locator(".math-empty-preview")).toBeVisible();
    await expect
      .poll(() => dialog.evaluate((el) => el.scrollWidth - el.clientWidth))
      .toBe(0);
  });

  test("calculator stays inside the tablet viewport after rotation", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await openBoard(page);
    await page.getByRole("button", { name: "Công cụ toán" }).click();
    await page
      .getByRole("button", { name: "Máy tính khoa học", exact: true })
      .click();
    const dialog = page.getByRole("dialog", { name: "Máy tính khoa học" });
    for (const [width, height] of [
      [1024, 768],
      [768, 1024],
      [844, 390],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await expect(dialog).toBeInViewport({ ratio: 1 });
      const insert = dialog.getByRole("button", {
        name: "Chèn kết quả",
        exact: true,
      });
      await insert.scrollIntoViewIfNeeded();
      await expect(insert).toBeInViewport({ ratio: 1 });
    }
  });
});

test("Tách lời giải theo lớp và kiểm tra bản sao", async ({ page: p }) => {
  await openBoard(p);
  await draw(p);
  await saved(p);
  const file = await downloaded(p);
  const open = () => p.locator(".workspace-trigger").click();
  const d = p.locator(".workspace-tools");
  await open();
  await d
    .getByLabel("Kiểm tra tệp", { exact: true })
    .setInputFiles({
      name: "test.teachboard",
      mimeType: "application/octet-stream",
      buffer: Buffer.from(file),
    });
  await expect(p.getByText(/Tệp hợp lệ và khớp/)).toBeVisible();
  await p.keyboard.press("Escape");
  for (const label of ["10A", "10B"]) {
    await open();
    const item = d.locator("li").filter({ hasText: "Đang mở" });
    await item.locator("summary").click();
    await item.getByLabel("Tên lớp").fill(label);
    await item.getByText("Tạo bản dạy").click();
    await expect(d).toBeHidden();
    await saved(p);
    const lesson = await exported(p);
    expect(lesson.title).toContain(label);
    expect(
      Object.values(lesson.document.store).filter(
        (x) => x.typeName === "shape",
      ),
    ).toHaveLength(1);
    await draw(p, 70);
    await saved(p);
    await p.reload();
    await saved(p);
    expect(
      Object.values((await exported(p)).document.store).filter(
        (x) => x.typeName === "shape",
      ),
    ).toHaveLength(2);
  }
  await open();
  await d.getByRole("searchbox").fill("10A");
  await d.getByText("Ghim", { exact: true }).click();
  await expect(d.getByText("Bỏ ghim")).toBeVisible();
});
test("Tùy chọn công cụ, tệp khác bài và màn hình hẹp", async ({ page: p }) => {
  await openBoard(p);
  await draw(p);
  await saved(p);
  const file = await downloaded(p);
  await draw(p, 70);
  await saved(p);
  const open = () => p.locator(".workspace-trigger").click();
  const d = p.locator(".workspace-tools");
  await open();
  await d
    .getByLabel("Kiểm tra tệp", { exact: true })
    .setInputFiles({
      name: "old.teachboard",
      mimeType: "application/octet-stream",
      buffer: Buffer.from(file),
    });
  await expect(p.getByText(/chưa xác nhận khớp/)).toBeVisible();
  await expect(p.getByText("Mở bài giảng đã kiểm tra")).toHaveCount(0);
  await p.keyboard.press("Escape");
  await open();
  await d.getByText("Cài đặt", { exact: true }).first().click();
  await d.getByLabel("Ngưỡng lực bút").selectOption("0.86");
  await d.locator("fieldset").getByText("Di chuyển", { exact: true }).click();
  await d.getByText("Lưu tùy chọn").click();
  await p.reload();
  await saved(p);
  await open();
  for (const width of [768, 360]) {
    await p.setViewportSize({ width, height: 760 });
    await expect
      .poll(() => d.evaluate((el) => el.scrollWidth - el.clientWidth))
      .toBeLessThanOrEqual(1);
  }
  await d.getByText("Cài đặt", { exact: true }).first().click();
  await expect(d.getByLabel("Ngưỡng lực bút")).toHaveValue("0.86");
  await expect(
    d.locator("fieldset").getByLabel("Di chuyển", { exact: true }),
  ).toBeChecked();
});
