import { test, expect } from "@playwright/test";
import { openBoard, saved } from "./helpers.ts";
test("DC results track switches, editable presets and saved terminals", async ({
  page: p,
}) => {
  await openBoard(p);
  const b = (name: string) => p.getByRole("button", { name, exact: true });
  if (!(await b("Phòng khoa học").isVisible()))
    await b("Bút và công cụ giảng dạy").click();
  await b("Phòng khoa học").click();
  await p.locator("[data-tool=circuit]").click();
  const result = p.locator(".dc-results");
  await expect(result).toContainText("Mạch hở");
  await b("Công tắc 3").click();
  await b("Đóng mạch").click();
  await expect(result).toContainText("0,06 A");
  await b("Mẫu nối tiếp").click();
  await expect(result).toContainText("300 Ω");
  await b("Mẫu song song").click();
  await expect(result).toContainText("0,18 A");
  await result.getByRole("button", { name: /^Chỉnh sửa R₁ ·/ }).click();
  await p.getByLabel("Giá trị (Ω)").fill("200");
  await expect(result).toContainText("0,12 A");
  await p.screenshot({ path: "tmp/s16-circuit/parallel.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  expect(
    await p
      .locator(".sc-body")
      .evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(2);
  await p.setViewportSize({ width: 1440, height: 900 });
  await b("Chèn vào trang").click();
  await expect(result).toBeHidden();
  await saved(p);
  const box = (await p.getByTestId("board").boundingBox())!;
  await p.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  await expect(result).toContainText("0,12 A");
});
