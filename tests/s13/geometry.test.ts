import test from "node:test";
import assert from "node:assert/strict";
import {
  screenToWorld,
  worldToScreen,
} from "../../src/modules/board/geometry.ts";
test("world to physical pixel coordinates and back stays within 0.01", () => {
  let max = 0;
  for (const dpr of [1, 1.25, 1.5, 2, 3])
    for (const zoom of [0.1, 0.25, 1, 1.75, 4, 8])
      for (const x of [-100000, 0, 1.75, 31415.9]) {
        const c = { left: 41.5, top: 39, x: 125.34, y: -299.29, zoom },
          p = { x, y: -x + 456.78 },
          s = worldToScreen(p, c),
          physical = { x: s.x * dpr, y: s.y * dpr };
        const q = screenToWorld(
          { x: physical.x / dpr, y: physical.y / dpr },
          c,
        );
        max = Math.max(max, Math.hypot(p.x - q.x, p.y - q.y));
      }
  console.log({ max });
  assert.ok(max <= 0.01);
});
