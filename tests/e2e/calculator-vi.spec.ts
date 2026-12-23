import { test, expect } from "@playwright/test";
import { openBoard, exported, saved } from "./helpers.ts";
test("Máy tính khoa học — nhập, sửa, đổi dạng, nhớ và chèn", async ({
  page: p,
}) => {
  await openBoard(p);
  const btn = (name: string) => p.getByRole("button", { name, exact: true });
  await btn("Công cụ toán").click();
  await btn("Máy tính khoa học").click();
  const dlg = p.locator(".calculator-dialog"),
    f = dlg.getByLabel("Biểu thức cần tính"),
    o = p.getByTestId("calculator-result");
  const tap = async (...actions: string[]) => {
    for (const a of actions)
      await (
        a.startsWith("@")
          ? dlg.getByRole("button", { name: a.slice(1), exact: true })
          : dlg.locator('[data-action="' + a + '"]')
      ).click();
  };
  await tap("@DEG", "sin(", "3", "0", "equals");
  await expect(o).toHaveText("0.5");
  await tap("format");
  await expect(o).toHaveText("1/2");
  await tap(
    "store",
    "negative",
    "clear",
    "@ALPHA",
    "negative",
    "×",
    "8",
    "equals",
  );
  await expect(o).toHaveText("4");
  await tap("clear", "@SHIFT", "sqrt(", "8", "equals");
  await expect(o).toHaveText("2");
  await tap("clear", "2", "x", "+", "1", "calculate");
  await dlg.getByLabel("Giá trị của x").fill("4");
  await tap("@Tính kết quả");
  await expect(o).toHaveText("9");
  await tap("clear", "x", "^2", "integral", "@Tính kết quả");
  await expect(o).toHaveText("0.333333333333333");
  await tap("@Phép tính trước");
  await expect(o).toHaveText("9");
  await tap("@Phép tính sau");
  await expect(o).toHaveText("0.333333333333333");
  await tap(
    "clear",
    "1",
    "3",
    "@Sang trái",
    "2",
    "@Sang phải",
    "delete",
    "equals",
  );
  await expect(o).toHaveText("12");
  await tap("clear", "@SHIFT", "^", "1", "6", "@SHIFT", ")", "4", "equals");
  await expect(o).toHaveText("2");
  await tap("clear", "2", "e", "−", "3", "equals");
  await expect(o).toHaveText("0.002");
  await tap("clear", "7", "add", "clear", "@ALPHA", "add", "equals");
  await expect(o).toHaveText("7");
  await tap("@RAD");
  await f.fill("∫(cos(128*pi*x)^2;0;1)");
  await f.press("Enter");
  await expect
    .poll(async () => Number(await o.innerText()))
    .toBeCloseTo(0.5, 9);
  await f.fill("1/0");
  await f.press("Enter");
  await expect(dlg.getByRole("alert")).toBeVisible();
  await f.fill("1,5+2,5");
  await f.press("Enter");
  await expect(o).toHaveText("4");
  await tap("@Chèn kết quả");
  await expect(dlg.getByText("Đã chèn kết quả.")).toBeVisible();
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [390, 844],
    [320, 640],
    [667, 320],
  ]) {
    await p.setViewportSize({ width, height });
    expect(
      await dlg.evaluate((d) =>
        [d, ...d.querySelectorAll("button")]
          .filter((n) => n.scrollWidth > n.clientWidth + 2)
          .map((e) => e.textContent),
      ),
    ).toEqual([]);
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.keyboard.press("Escape");
  await saved(p);
  expect(JSON.stringify((await exported(p)).document)).toContain("≈ 4");
});
