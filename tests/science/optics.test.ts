import { test } from "node:test";
import assert from "node:assert/strict";
import { optics } from "../../src/modules/science/optics/index.ts";
import {
  electricAt,
  interfaceRay,
  magneticAt,
  motor,
  thinLens,
  trace,
} from "../../src/modules/science/optics/physics.ts";

const close = (actual: number, expected: number, tolerance = 1e-8) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);
const defaults = (id: string) =>
  Object.fromEntries(
    optics.find((m) => m.id === id)!.fields.map((f) => [f.key, f.initial]),
  );
test("Reflection, Snell, critical equality, TIR, index matching and mirror", () => {
  const ray = (angle: number, n1 = 1, n2 = 1.5, mirror = 0) =>
    interfaceRay({ n1, n2, angle, mirror });
  assert.equal(ray(32).reflected, 32);
  close(ray(30).transmitted!, 19.47122063449);
  close(ray(45, 1.5, 1).critical!, 41.8103148958);
  assert.equal(ray(30, 2, 1).transmitted, 90);
  assert.equal(ray(30, 2, 1).total, false);
  assert.equal(ray(30.0001, 2, 1).total, true);
  assert.equal(ray(60, 1.5, 1).transmitted, null);
  assert.equal(ray(42, 1, 1).reflected, null);
  assert.equal(ray(0, 1, 1, 1).reflected, 0);
  assert.equal(ray(60, 1, 1.5, 1).transmitted, null);
});
test("Real and virtual images, sign convention, pole at focal plane", () => {
  const lens = (distance: number, diverging = 0) =>
    thinLens({ distance, focal: 10, height: 3, diverging }).image;
  assert.deepEqual(lens(20), { x: 20, y: -3, m: -1, virtual: false });
  assert.deepEqual(lens(5), { x: -10, y: 6, m: 2, virtual: true });
  assert.deepEqual(lens(10, 1), { x: -5, y: 1.5, m: 0.5, virtual: true });
  assert.equal(lens(10), null);
  assert.equal(lens(11)?.x, 110);
});
test("Point charge inverse square, null, singularity, dipole and field line direction", () => {
  const q = { q: 1, x: -1 };
  close(electricAt([q], [1, 0])![0], 2.246888, 1e-6);
  assert.equal(electricAt([q], [-1, 0]), null);
  assert.deepEqual(electricAt([q, { q: 1, x: 1 }], [0, 0]), [0, 0]);
  const dipole = [q, { q: -1, x: 1 }];
  close(electricAt(dipole, [0, 0])![0], 17.975104, 1e-6);
  const path = trace(dipole, q, 0);
  assert.ok(path.length > 30 && path.length < 50);
  assert.ok(
    path.every(([x, y], i) => !y && x <= 0.76 && (!i || x > path[i - 1][0])),
  );
  const plate = optics.find((m) => m.id === "electric")!;
  assert.equal(
    plate.solve({ ...defaults("electric"), mode: 3, reverse: 1 }, 0).readings[1]
      .value,
    -3,
  );
});
test("Magnetic field magnitude in microtesla, reversed current, force and grip direction", () => {
  const p = defaults("magnetic");
  close(magneticAt(p), 0.2);
  close(magneticAt({ ...p, mode: 1, reverse: 1 }), -502.654824574);
  close(magneticAt({ ...p, mode: 2 }), 1);
  const h = defaults("hand");
  assert.equal(motor(h).forceX, -1);
  assert.equal(motor({ ...h, flip: 1 }).forceX, 1);
  assert.equal(motor({ ...h, reverse: 1 }).forceX, 1);
  assert.equal(motor({ ...h, reverse: 1, flip: 1 }).forceX, -1);
  assert.equal(
    optics.find((m) => m.id === "hand")!.solve({ ...h, mode: 1 }, 0).readings[1]
      .value,
    "−z",
  );
});
test("Each diagram validates bad parameters, builds finite geometry and keeps static readings", () => {
  for (const m of optics) {
    const p = defaults(m.id);
    assert.equal(m.validate?.(p), undefined);
    assert.equal(m.duration(p), 0);
    assert.deepEqual(m.solve(p, 0), m.solve(p, 100));
    for (const f of m.fields) {
      for (const x of [NaN, Infinity, f.min - 0.01, f.max + 0.01])
        assert.ok(m.validate?.({ ...p, [f.key]: x }));
      if (!f.options) continue;
      for (let i = 0; i < f.options.length; i++) {
        const scene = m.scene({ ...p, [f.key]: i });
        scene.update(0);
        assert.ok(scene.root.children.length);
        scene.root.traverse((obj) => {
          if ("geometry" in obj) {
            const geo = (obj as import("three").Mesh).geometry;
            assert.ok(
              geo.getAttribute("position").array.every(Number.isFinite),
            );
            geo.dispose();
          }
        });
      }
    }
  }
  assert.ok(
    optics
      .find((m) => m.id === "electric")!
      .validate?.({ ...defaults("electric"), x: 0, y: 0 }),
  );
});
