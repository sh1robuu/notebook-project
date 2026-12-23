import { expect, test } from "@playwright/test";
import { openBoard, saved, exported } from "./helpers.ts";
for (const id of ["cell-atlas", "periodic"])
  test("Tra cứu, chèn và mở lại " + id, async ({ page: p }) => {
    await openBoard(p);
    const b = (name: string) => p.getByRole("button", { name, exact: true });
    await b("Phòng khoa học").click();
    await b(id === "periodic" ? "Hóa học" : "Sinh học").click();
    await p.locator("[data-tool=" + id + "]").click();
    for (const width of [320, 390, 768, 1366]) {
      await p.setViewportSize({ width, height: 820 });
      expect(
        await p
          .locator(".sc-body")
          .evaluate((x) => x.scrollWidth - x.clientWidth),
      ).toBeLessThanOrEqual(2);
    }
    if (id === "cell-atlas") {
      await b("Động vật").click();
      await expect(p.locator(".cell-numbers button")).toHaveCount(5);
      await b("Thực vật").click();
      await b("Ẩn tất cả tên").click();
      await b("Vị trí 7").click();
      await b("Hiện đáp án").click();
      await expect(p.locator(".cell-notes h3")).toContainText("Lục lạp");
      await p.screenshot({ path: "tmp/s16/cell.png" });
      await b("Chèn vào trang").click();
    } else {
      await p.getByLabel("Tìm nguyên tố").fill("sat");
      await p.screenshot({ path: "tmp/s16/chem.png" });
      await b("Chèn vào bảng").click();
    }
    await expect(p.locator(".science-room")).toBeHidden();
    await saved(p);
    const data = JSON.stringify((await exported(p)).document);
    expect(data).toContain(id === "periodic" ? "Z = 26" : "cell-atlas");
    if (id === "cell-atlas") {
      await p.reload();
      await saved(p);
      const box = (await p.getByTestId("board").boundingBox())!;
      await b("Chọn").click();
      await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await b("Sửa thí nghiệm").click();
      await expect(p.locator(".cell-notes h3")).toContainText("Lục lạp");
      await b("Hiện tất cả tên").click();
      await b("Cập nhật hình").click();
      await expect(p.locator(".science-room")).toBeHidden();
    }
  });
