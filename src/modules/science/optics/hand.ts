import type { Values } from "../types.ts";
import { drawing, blue, ink, red, sample, teal, v, violet } from "./drawing.ts";
import { motor } from "./physics.ts";

// The four articulated digits follow either +y in the palm plane or a
// right-handed cylindrical grip about y. The thumb follows the first metacarpal.
export function handScene(p: Values) {
  const d = drawing();
  const grip = p.mode === 1;
  const { i, b, forceX } = motor(p);
  const skin = 0xdba77a,
    nail = 0xffdac8;
  const hand = drawing();
  d.root.add(hand.root);
  const palm = hand.sphere(grip ? v(-0.75, 0, 0.72) : v(0, -0.64), 1, skin);
  palm.scale.copy(grip ? v(0.67, 1.26, 0.44) : v(1.17, 1.32, 0.42));
  function joint(a: typeof palm.position, b: typeof palm.position, r: number) {
    hand.rod(a, b, skin, r, false, true);
    hand.sphere(b, r, skin);
  }
  const wrist = grip ? v(-2.42, -0.29, 0.35) : v(0, -3.08, -0.14);
  joint(wrist, palm.position, 0.56);
  for (let j = 0; j < 4; j++) {
    const length = [2.08, 2.35, 2.17, 1.66][j];
    const y = 0.81 - j * 0.52;
    const x = (j - 1.5) * 0.51;
    let base = grip ? v(-0.64, y, 0.77) : v(x, 0.12);
    for (const u of [0.43, 0.74, 1]) {
      const a = u * (j === 3 ? 3.27 : 3.8) - 0.64;
      const next = grip
        ? v(0.91 * Math.sin(a), y, 0.91 * Math.cos(a))
        : v(x * (1 + 0.15 * u), 0.12 + length * u, 0.12 * u * u);
      joint(base, next, 0.244 - 0.038 * u);
      base = next;
    }
    if (!grip)
      hand
        .sphere(base.clone().add(v(0, -0.06, -0.178)), 0.12, nail)
        .scale.set(1, 1.28, 0.33);
  }
  const thumb = grip
    ? [v(-1, 0.02, 0.81), v(-0.99, 1.07, 0.69), v(-0.93, 2.1, 0.54)]
    : [v(-0.57, -1.27, 0.14), v(-1.51, -0.64, 0.21), v(-2.53, -0.56, 0.22)];
  joint(thumb[0], thumb[1], 0.34);
  joint(thumb[1], thumb[2], 0.265);
  hand.root.rotation.z = i === 1 ? 0 : Math.PI;
  if (!grip && p.flip) hand.root.rotation.y = Math.PI;
  if (grip) {
    d.rod(v(0, -3.4), v(0, 3.4), 0xad5824, 0.59, false, true);
    if (p.vectors) {
      d.arrow(v(0, -3.55 * i, 0.64), v(0, 3.55 * i, 0.64), red, 0.065);
      d.label("I", v(0.46, 3.45 * i), red);
      for (const y of [-1.63, 1.63]) {
        d.curve(
          sample(96, (u) =>
            v(
              2.18 * Math.sin(2 * Math.PI * u) * i,
              y,
              2.18 * Math.cos(2 * Math.PI * u),
            ),
          ),
          teal,
          0.047,
          [0.05, 0.55],
        );
      }
      d.label("B", v(2.63, 1.6), teal);
    }
    d.root.rotation.x = 0.38;
  } else {
    d.root.rotation.y = -0.48;
    d.root.rotation.x = 0.28;
    if (p.vectors) {
      const s = Math.sign(forceX);
      d.arrow(v(0, -0.56 * i, 0.61), v(0, 3.33 * i, 0.61), red, 0.065);
      d.arrow(
        v(0, -0.56 * i, 0.61),
        v(3.71 * s, -0.56 * i, 0.61),
        violet,
        0.065,
      );
      d.arrow(
        v(0, -0.56 * i, -3.35 * b),
        v(0, -0.56 * i, 3.35 * b),
        blue,
        0.065,
      );
      d.label("I", v(0.44, 3.38 * i, 0.61), red);
      d.label("F", v(4.1 * s, -0.56 * i, 0.61), violet);
      d.label("B", v(0.45, -0.56 * i, 3.42 * b), blue);
    }
  }
  if (p.axes) {
    const o = v(4.86, -2);
    for (const [axis, name, c] of [
      [v(1.49), "x", red],
      [v(0, 1.49), "y", teal],
      [v(0, 0, 1.49), "z", blue],
    ] as const) {
      d.arrow(o, o.clone().add(axis), c, 0.035);
      d.label(name, o.clone().addScaledVector(axis, 1.22), ink, 0.42);
    }
  }
  return d;
}
