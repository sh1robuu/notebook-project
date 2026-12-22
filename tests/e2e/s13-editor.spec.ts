import { test, expect } from "@playwright/test";
import { openBoard } from "./helpers.ts";

test("nested keyboard tools dismiss from the inside and preserve focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openBoard(page);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const toggle = button("Ink and teaching tools");
  await toggle.press("Enter");
  await button("Shapes").press("Enter");
  await button("Triangle").press("Enter");
  await expect(button("Shapes")).toBeFocused();
  await button("Drawing settings").press("Enter");
  await page.getByLabel("Snapping").press("Escape");
  await expect(button("Drawing settings")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.press("Enter");
  await button("Drawing settings").focus();
  await page.keyboard.press("Tab");
  await expect(button("Open scratchpad")).toBeFocused();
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
        name: "Open scratchpad",
        exact: true,
      });
      await expect(scratch).toBeInViewport({ ratio: 1 });
      if (width >= 756)
        await expect(
          page.getByRole("button", { name: "Blue ink", exact: true }),
        ).toBeVisible();
    }
  });
});
