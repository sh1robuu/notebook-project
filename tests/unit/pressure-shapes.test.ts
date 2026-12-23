import { test } from "node:test";
import assert from "node:assert/strict";
import { PenStroke } from "../../src/modules/board/pressure-geometry.ts";
import {
  defaultPreferences,
  validatePreferences,
} from "../../src/modules/workspace/preferences.ts";
function fit(
  vertices: number[][],
  pressure = (i: number) => (i >= 0 ? 0.9 : 0.2),
) {
  const stroke = new PenStroke();
  for (let i = 1; i < vertices.length; i++) {
    const [x, y] = vertices[i - 1],
      [u, v] = vertices[i];
    for (let j = 0; j <= 12; j++)
      stroke.add(
        { x: x + ((u - x) * j) / 12, y: y + ((v - y) * j) / 12 },
        pressure(i * 12 + j),
      );
  }
  return stroke.recognize();
}
const square = [
  [0, 0],
  [99, 1],
  [100, 101],
  [1, 103],
  [0, 2],
];
test("scoped pressure and intent", () => {
  for (const p of [0.2, 0.5, 0.7])
    assert.equal(
      fit(square, () => p),
      undefined,
    );
  assert.equal(
    fit(square, (i) => (i === 17 ? 0.99 : 0.3)),
    undefined,
  );
  assert.equal(fit(square.slice(0, 4)), undefined);
  assert.equal(fit([...square, ...square]), undefined);
  assert.equal(
    fit([
      [0, 0],
      [15, 0],
    ]),
    undefined,
  );
});
test("clean shapes", () => {
  const result = fit(square);
  assert.ok(result?.kind === "rectangle");
  assert.equal(result.w, result.h);
  assert.equal(
    fit([
      [0, 0],
      [200, 0],
      [200, 90],
      [0, 90],
      [0, 0],
    ])?.kind,
    "rectangle",
  );
  assert.equal(
    fit([
      [0, 0],
      [150, 80],
    ])?.kind,
    "line",
  );
  assert.equal(
    fit([
      [0, 0],
      [80, 150],
      [-80, 150],
      [0, 0],
    ])?.kind,
    "triangle",
  );
  assert.equal(
    fit(
      Array.from({ length: 33 }, (_, i) => [
        60 * Math.cos((i * Math.PI) / 16),
        60 * Math.sin((i * Math.PI) / 16),
      ]),
    )?.kind,
    "ellipse",
  );
});
test("legacy settings retain pen color and support opt out", () => {
  const { pressureShapes, ...old } = defaultPreferences;
  assert.deepEqual(validatePreferences({ ...old, penColor: "blue" }), {
    ...defaultPreferences,
    penColor: "blue",
  });
  assert.equal(
    validatePreferences({ ...old, pressureShapes: false }).pressureShapes,
    false,
  );
  assert.throws(() => validatePreferences({ ...old, pressureShapes: "true" }));
});
