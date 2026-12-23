import { SphereGeometry } from "three";
import type { Values } from "../types.ts";
import { blue, drawing, ink, red, sample, teal, v, violet } from "./drawing.ts";
import { direction, electricAt, sources, trace } from "./physics.ts";

export function electricScene(p: Values) {
  const d = drawing();
  const s = direction(p.reverse);
  if (p.mode === 3) {
    for (const side of [-1, 1]) {
      const positive = side * s < 0;
      const x = side * (p.separation / 2 + 0.09);
      d.box(v(x), v(0.18, 6.4, 1.5), positive ? red : blue);
      for (let i = -3; i <= 3; i++)
        d.label(
          positive ? "+" : "−",
          v(x + side * 0.38, i),
          positive ? red : blue,
        );
    }
    for (let j = -5; j <= 5; j++)
      d.arrow(
        v((-s * p.separation) / 2, j * 0.52),
        v((s * p.separation) / 2, j * 0.52),
        teal,
        0.023,
        0.55,
      );
    d.label("E đều", v(0, 3.7), teal);
    return d;
  }
  const charges = sources(p);
  for (const c of charges) {
    const color = c.q > 0 ? red : blue;
    d.sphere(v(c.x), 0.34, color);
    d.label(c.q > 0 ? "+" : "−", v(c.x, 0, 0.35), color, 0.62);
    if (p.mode === 1 && c.q < 0) continue;
    const count = p.mode === 0 ? 20 : 16;
    for (let i = 0; i < count; i++) {
      const angle = ((i + (p.mode === 2 ? 0.5 : 0)) * 2 * Math.PI) / count;
      const path = trace(charges, c, angle).map(([x, y]) => v(x, y));
      d.curve(path, teal, 0.019, path.length > 170 ? [0.22, 0.78] : [0.53]);
    }
  }
  const e = electricAt(charges, [p.x, p.y]);
  if (e) {
    d.sphere(v(p.x, p.y, 0.07), 0.097, violet);
    if (Math.hypot(...e) > 1e-9) {
      const start = v(p.x, p.y, 0.08);
      d.arrow(
        start,
        start.clone().add(
          v(...e)
            .normalize()
            .multiplyScalar(1.14),
        ),
        violet,
        0.05,
      );
    }
    d.label(
      Math.hypot(...e) < 1e-9 ? "E = 0" : "E tại M",
      v(p.x, p.y + 0.04, 0).add(
        v(e[1] > 0 ? -0.62 : 0.62, e[1] > 0 ? -0.43 : 0.43),
      ),
      violet,
    );
  }
  d.label("Đường sức điện", v(-4.75, 3.8), teal);
  return d;
}

export function magneticScene(p: Values) {
  const d = drawing();
  const s = direction(p.reverse);
  if (p.mode === 0) {
    d.rod(v(0, 0, -3), v(0, 0, 3), 0xcc7836, 0.19, false, true);
    d.arrow(v(0, 0, -3 * s), v(0, 0, 3.5 * s), red, 0.095);
    d.label(s > 0 ? "I ⊙ ra" : "I ⊗ vào", v(-4.9, 3.42), red);
    for (const r of [0.8, 1.55, 2.3, 3.05]) {
      d.curve(
        sample(96, (u) =>
          v(r * Math.cos(2 * Math.PI * u), s * r * Math.sin(2 * Math.PI * u)),
        ),
        teal,
        0.024,
        [0.12, 0.38, 0.62, 0.88],
      );
    }
    d.dash(v(), v(p.radius), ink);
    d.label("r", v(p.radius / 2, -0.34));
    d.sphere(v(p.radius), 0.095, violet);
    d.arrow(v(p.radius), v(p.radius, 1.65 * s), violet, 0.05);
    d.label("B", v(p.radius + 0.34, 1.78 * s), violet);
  } else if (p.mode === 1) {
    const turns = Math.round(p.density / 20);
    const winding = sample(turns * 48, (u) =>
      v(
        10 * u - 5,
        1.85 * Math.cos(2 * Math.PI * turns * u),
        s * 1.85 * Math.sin(2 * Math.PI * turns * u),
      ),
    );
    d.curve(winding, 0xc27332, 0.067);
    const top = s > 0 ? 0.25 : 0.75;
    const i = Math.round((Math.floor(turns / 2) + top) * 48);
    d.arrow(winding[i - 2], winding[i + 2], red, 0.063);
    d.label("I", v(winding[i].x + 0.56, 0, 2), red);
    for (const y of [-1.32, -0.66, 0, 0.66, 1.32])
      d.arrow(v(-5 * s, y), v(5 * s, y), teal, 0.031, 0.79);
    d.label("B trong lòng ống", v(0, 3.42), teal);
    d.label("N", v(s * 5.72), red);
    d.label("S", v(-s * 5.72), blue);
  } else {
    // Exact meridians r = L sin²(theta) of a uniformly magnetised sphere.
    // At each intersection with its surface B continues parallel to x inside.
    const a = 0.72;
    for (const side of [-1, 1]) {
      const cap = d.mesh(
        new SphereGeometry(a, 48, 20, 0, 2 * Math.PI, 0, Math.PI / 2),
        v(),
        side * s > 0 ? red : blue,
        0.68,
        true,
      );
      cap.rotation.z = (-side * Math.PI) / 2;
    }
    for (const L of [1.24, 2.12, 3.08]) {
      const theta = Math.asin(Math.sqrt(a / L));
      for (let k = 0; k < 8; k++) {
        const phi = (k * Math.PI) / 4;
        const path = sample(96, (u) => {
          const t = theta + (Math.PI - 2 * theta) * u;
          const r = L * Math.sin(t) ** 2;
          return v(
            s * r * Math.cos(t),
            r * Math.sin(t) * Math.cos(phi),
            r * Math.sin(t) * Math.sin(phi),
          );
        });
        d.curve(path, teal, 0.019, [0.5]);
        d.rod(path[96], path[0], teal, 0.015);
      }
    }
    d.label("N", v(s * 0.4, 0, 0.73), red);
    d.label("S", v(-s * 0.4, 0, 0.73), blue);
    d.dash(v(a), v(p.radius), ink);
    d.sphere(v(p.radius), 0.095, violet);
    d.arrow(v(p.radius), v(p.radius + s * 0.72), violet, 0.046);
    d.label("B", v(p.radius, 0.47), violet);
    d.label("Nam châm cầu", v(-4.96, 3.57));
  }
  return d;
}
