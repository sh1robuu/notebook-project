import { test, expect } from "@playwright/test";
import { openBoard, saved, exported } from "./helpers.ts";
test("Đồ thị có tham số giữ công thức, giá trị, và cho phép chỉnh lại", async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await openBoard(page);
  await button("Công cụ toán").click();
  await button("Đồ thị hàm số").click();
  const source = page.getByLabel("Biểu thức hàm số", { exact: true });
  const a = page.getByRole("slider", { name: "Hệ số a" });
  await source.fill("ax^2 + bx + c");
  await a.fill("-1.5");
  await a.press("ArrowRight");
  await expect(a).toHaveValue("-1.4");
  await expect(button("Chèn đồ thị")).toBeEnabled();
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 850 });
    const dlg = page.locator("dialog.math-dialog");
    expect(
      await dlg.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1);
  }
  await button("Chèn đồ thị").click();
  await saved(page);
  const doc = (await exported(page)).document;
  const shape = Object.values(doc.store).find(
    (r) => r.typeName === "shape" && r.type === "math-figure",
  );
  expect(shape).toMatchObject({
    props: {
      figure: {
        parameters: {
          template: "ax^2 + bx + c",
          values: { a: -1.4, b: 0, c: 0 },
        },
        expression: { source: "(-1.4)x^2 + (0)x + (0)" },
      },
    },
  });
  await button("Sửa hình toán học").click();
  await expect(source).toHaveValue("ax^2 + bx + c");
  await expect(a).toHaveValue("-1.4");
  await button("Đặt lại hệ số").click();
  await expect(a).toHaveValue("1");
  await source.fill("abcxyz");
  await expect(button("Lưu đồ thị")).toBeDisabled();
  await source.fill("cos(x)");
  await expect(a).toHaveCount(0);
  await button("Lưu đồ thị").click();
  await saved(page);
  expect(JSON.stringify((await exported(page)).document)).not.toContain(
    "ax^2 + bx + c",
  );
});
