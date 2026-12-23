import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { decodeArchive } from "../../src/modules/workspace/archive-core.ts";
export async function openBoard(page: Page) {
  await page.goto("/app");
  await expect(
    page.getByRole("button", { name: "Bút viết", exact: true }),
  ).toBeEnabled();
  await expect(page.getByTestId("save-status")).toContainText(
    "Đã lưu trên thiết bị",
  );
  await expect(page.getByTestId("board")).toBeVisible();
}
export async function draw(page: Page, offset = 0) {
  await expect(page.getByTestId("board")).toBeVisible();
  const b = (await page.getByTestId("board").boundingBox())!;
  await page.mouse.move(b.x + 250, b.y + 200 + offset);
  await page.mouse.down();
  await page.mouse.move(b.x + 550, b.y + 200 + offset, { steps: 40 });
  await page.mouse.up();
}
export async function saved(page: Page) {
  await expect(page.getByTestId("save-status")).toContainText(
    "Đã lưu trên thiết bị",
  );
}
export async function downloaded(page: Page) {
  const downloadButton = page.getByRole("button", {
    name: "Tải bài giảng",
    exact: true,
  });
  const collapsedMenu = page.getByRole("button", {
    name: "Bài giảng và chế độ xem",
    exact: true,
  });
  await expect(
    downloadButton.or(collapsedMenu).filter({ visible: true }).first(),
  ).toBeVisible();
  if (!(await downloadButton.isVisible())) {
    await collapsedMenu.click();
  }
  const event = page.waitForEvent("download");
  await downloadButton.click();
  const download = await event;
  const path = await download.path();
  return new Uint8Array(await readFile(path!));
}
export async function exported(page: Page) {
  return decodeArchive(await downloaded(page));
}
