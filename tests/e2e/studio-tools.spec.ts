import { test, expect, type Page } from "@playwright/test";
import { openBoard, exported, saved } from "./helpers.ts";

async function enter(page: Page, id: string) {
  await openBoard(page);
  const open = page.getByRole("button", {
    name: "Phòng khoa học",
    exact: true,
  });
  if (!(await open.isVisible()))
    await page
      .getByRole("button", { name: "Bút và công cụ giảng dạy" })
      .click();
  await open.click();
  const room = page.locator(".science-room");
  await room.locator(`[data-tool=${id}]`).click();
  return room;
}

// Independent expected readings at t = 0 unless a time in seconds is supplied.
type Scenario = [
  Record<string, number>,
  Record<string, string> | "invalid",
  number?,
];
const cases: Record<string, Scenario[]> = {
  motion: [
    [
      { g: 10, height: 0, angle: 30 },
      { "Thời gian bay": "2 s", "Tầm xa": "34.641 m", y: "5 m" },
      1,
    ],
    [{ mode: 0 }, { x: "20 m", y: "0 m" }, 1],
    [{ mode: 1, a: -4 }, { x: "18 m", vₓ: "16 m/s" }, 1],
    [{ mode: 2 }, "invalid"],
    [{ height: 20 }, { y: "15 m", x: "0 m" }, 1],
    [{ mode: 3 }, { "Tầm xa": "40 m", y: "0 m" }, 2],
  ],
  incline: [
    [
      { g: 10, angle: 0, force: 4 },
      { "Trạng thái": "Đứng yên", f: "-4 N" },
    ],
    [
      { force: 6 },
      { "Trạng thái": "Trượt lên", a: "3.5 m/s²", s: "1.75 m" },
      1,
    ],
    [{ muK: 0.6 }, "invalid"],
    [
      { muK: 0, force: 0, angle: 30 },
      { "Trạng thái": "Trượt xuống", a: "-5 m/s²" },
    ],
  ],
  spring: [
    [
      { k: 4, amplitude: 1 },
      { T: "3.1416 s", a: "-4 m/s²" },
    ],
    [{ damping: 0.5 }, { T: "3.2446 s" }],
  ],
  pendulum: [
    [
      { g: 9, length: 4, angle: 10 },
      { T: "4.1888 s", θ: "10 °", α: "-0.3927 rad/s²" },
    ],
  ],
  traveling: [
    [
      { frequency: 1, wavelength: 8 },
      { v: "8 m/s", y: "0.75 m", Δφ: "1.5708 rad" },
    ],
    [{}, { y: "-0.75 m" }, 0.5],
  ],
  standing: [
    [{ mode: 2 }, { λ: "12 m", "Số nút": "3", "Số bụng": "2" }],
    [
      { boundary: 1, probe: 12 },
      { λ: "16 m", "Số nút": "2", y: "-0.75 m" },
    ],
  ],
  gas: [
    [{ volume: 10 }, { p: "249.43 kPa" }],
    [{ process: 1, pressure: 10 }, "invalid"],
    [{ pressure: 200 }, { V: "12.472 L" }],
    [
      { process: 2, temperature: 600 },
      { p: "498.87 kPa", "Nhiệt độ": "326.85 °C" },
    ],
  ],
  refraction: [
    [{ angle: 30 }, { "Góc khúc xạ": "19.471 °" }],
    [
      { n1: 1.5, n2: 1, angle: 60 },
      { "Hiện tượng": "Phản xạ toàn phần", "Góc giới hạn": "41.81 °" },
    ],
    [{ mirror: 1 }, { "Góc phản xạ": "60 °" }],
  ],
  lens: [
    [{ distance: 20 }, { "Vị trí ảnh": "20 cm", "Chiều cao h′": "-5 cm" }],
    [{ distance: 10 }, { "Vị trí ảnh": "Ở vô cực" }],
    [
      { diverging: 1 },
      { "Vị trí ảnh": "-5 cm", "Tính chất": "Ảnh ảo, cùng chiều" },
    ],
  ],
  electric: [
    [{ y: 0 }, { Eₓ: "8.9876 V/m" }],
    [{ x: 0 }, "invalid"],
    [{ mode: 1 }, { Eₓ: "17.975 V/m" }],
    [{ mode: 2 }, { "|E|": "0 V/m" }],
    [{ mode: 3, reverse: 1 }, { Eₓ: "-3 V/m" }],
  ],
  magnetic: [
    [{ current: 4 }, { "|B|": "0.4 µT", "Chiều B": "+y" }],
    [
      { mode: 1, reverse: 1 },
      { "|B|": "1005.3 µT", "Chiều B": "−x" },
    ],
    [{ mode: 2 }, { "|B|": "1 µT" }],
  ],
  hand: [
    [{ current: 4 }, { "|F|": "2 N", "Chiều F": "−x" }],
    [{ reverse: 1 }, { "Chiều F": "+x" }],
    [{ flip: 1 }, { "Chiều F": "−x" }],
    [{ mode: 1 }, { "Chiều B tại +x": "+z", "|B|": "0.4 µT" }],
  ],
};
for (const [id, scenarios] of Object.entries(cases))
  test(`Studio ${id} updates the scene, readings and saved checkpoint`, async ({
    page,
  }) => {
    const room = await enter(page, id);
    const button = (name: string) =>
      room.getByRole("button", { name, exact: true });
    const canvas = room.locator("canvas[data-scene]");
    const slider = room.getByLabel("Thời gian mô phỏng");
    const initial = await canvas.evaluate((c: HTMLCanvasElement) =>
      c.toDataURL(),
    );
    const params: Record<string, number> = {};
    for (const [changes, readings, time] of scenarios) {
      for (const [key, n] of Object.entries(changes)) {
        params[key] = n;
        const input = room.locator(`[data-param=${key}]`);
        if (await input.evaluate((el) => el.tagName === "SELECT"))
          await input.selectOption(String(n));
        else await input.fill(String(n));
      }
      if (readings === "invalid") {
        await expect(room.getByRole("alert")).toBeVisible();
        await expect(button("Chèn vào trang")).toBeDisabled();
        continue;
      }
      await expect(room.getByRole("alert")).toHaveCount(0);
      if (time) await slider.fill(String(time));
      for (const [label, value] of Object.entries(readings)) {
        const field = room
          .locator(".sc-readings > div")
          .filter({ has: page.getByText(label, { exact: true }) });
        await expect(field.locator("b")).toHaveText(value);
      }
    }
    const current = await canvas.evaluate((c: HTMLCanvasElement) =>
      c.toDataURL(),
    );
    expect(current !== initial, "scene must redraw").toBe(true);
    if (await slider.count()) {
      await button("Đặt lại thời gian").click();
      await button("Tiến 0,1 giây").click();
      await expect(slider).toHaveValue("0.1");
      await expect(room.locator("[data-plot] circle")).toBeVisible();
      await room.getByLabel("Hiện đồ thị").uncheck();
      await expect(room.locator("[data-plot]")).toHaveCount(0);
    }
    await button("Phóng to").click();
    await expect(button("125%")).toBeVisible();
    await button("Chèn vào trang").click();
    await expect(room).toBeHidden();
    await saved(page);
    const { document } = await exported(page);
    expect(Object.values(document.store)).toContainEqual(
      expect.objectContaining({
        type: "image",
        meta: expect.objectContaining({
          science: expect.objectContaining({
            id,
            p: expect.objectContaining(params),
            view: expect.objectContaining({ zoom: 1.25 }),
          }),
        }),
      }),
    );
  });
for (const id of ["apparatus", "circuit"])
  test(`Studio ${id} adds every symbol and edits the diagram`, async ({
    page,
  }) => {
    const room = await enter(page, id);
    const button = (name: string) =>
      room.getByRole("button", { name, exact: true });
    const picker = room.getByRole("combobox");
    const options = await picker.getByRole("option").allTextContents();
    expect(options.length).toBe(id === "circuit" ? 15 : 21);
    for (const label of options) {
      await picker.selectOption({ label });
      await button("+ Thêm").click();
      const part = button(label + (id === "circuit" ? " 5" : " 4"));
      await expect(part).toBeVisible();
      await button("Xóa").click();
      await expect(part).toHaveCount(0);
    }
    if (id === "circuit") {
      await button("Công tắc 3").click();
      await button("Đóng mạch").click();
      await expect(button("Mở mạch")).toBeVisible();
      await button("Chân 1 của Điện trở 2").click();
      await button("Chân 1 của Bộ pin 1").click();
      await expect(button("Dây 5").locator("path").last()).toHaveAttribute(
        "d",
        "M350 110H350V340L350 340",
      );
      await button("Hoàn tác").click();
      await expect(button("Dây 5")).toHaveCount(0);
      await button("Làm lại").click();
      await expect(button("Dây 5").locator("path").last()).toHaveAttribute(
        "d",
        "M350 110H350V340L350 340",
      );
      const fifth = button("Dây 5");
      await fifth.focus();
      await expect(fifth).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(fifth).toHaveAttribute("aria-pressed", "true");
      await button("Dây 1").press("Space");
      await expect(button("Dây 1")).toHaveAttribute("aria-pressed", "true");
      await expect(fifth).toHaveAttribute("aria-pressed", "false");
      const center = await button("Dây 5").evaluate((wire) => {
        const box = wire.getBoundingClientRect();
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
      });
      await page.mouse.click(center.x, center.y);
      await expect(button("Dây 5")).toHaveAttribute("aria-pressed", "true");
      await button("Điện trở 2").click();
      await room.getByLabel("Giá trị (Ω)").fill("220");
      await expect(button("Điện trở 2")).toContainText("220 Ω");
    } else {
      const cylinder = button("Ống đong 3");
      await cylinder.click();
      await room.getByLabel("Nhãn").fill("Nước");
      await room.getByLabel("Giá trị (mL)").fill("75");
      await expect(cylinder).toContainText("Nước · 75 mL");
      const x = (await cylinder.boundingBox())!.x;
      await cylinder.press("ArrowLeft");
      expect((await cylinder.boundingBox())!.x).toBeLessThan(x);
      await button("Xoay 90°").click();
      await expect(cylinder.locator("g").first()).toHaveAttribute(
        "transform",
        /rotate\(90\)/,
      );
    }
    await button("Chèn vào trang").click();
    await expect(room).toBeHidden();
    await saved(page);
  });
test("Studio constants selects SI rows, retaining at least one", async ({
  page,
}) => {
  const room = await enter(page, "constants");
  const rows = room.getByRole("checkbox");
  const table = room.getByRole("img");
  await expect(rows).toHaveCount(6);
  for (const v of [
    "299 792 458",
    "1,602 176 634",
    "6,626 070 15",
    "1,380 649",
    "6,022 140 76",
    "8,314 462 618",
  ])
    await expect(table).toContainText(v);
  for (let i = 0; i < 5; i++) await rows.nth(i).uncheck();
  await expect(rows.last()).toBeDisabled();
  await expect(table).not.toContainText("299 792 458");
  await expect(table).toContainText("8,31");
  await room.getByRole("button", { name: "Chèn vào trang" }).click();
  await expect(room).toBeHidden();
  await saved(page);
});
test("Studio math shortcut opens the graph editor and inserts a custom function", async ({
  page,
}) => {
  const room = await enter(page, "math");
  await expect(room).toBeHidden();
  const graph = page.getByRole("dialog", { name: "Đồ thị hàm số" });
  await graph.getByLabel("Biểu thức hàm số").fill("x^2+3");
  await graph.getByRole("button", { name: "Chèn đồ thị" }).click();
  await expect(graph).toBeHidden();
  await saved(page);
  const { document } = await exported(page);
  expect(Object.values(document.store)).toContainEqual(
    expect.objectContaining({
      props: expect.objectContaining({
        figure: expect.objectContaining({
          kind: "graph",
          expression: expect.objectContaining({ source: "x^2+3" }),
        }),
      }),
    }),
  );
});
