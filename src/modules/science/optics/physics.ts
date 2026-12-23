import type { Values } from "../types.ts";

export const rad = Math.PI / 180;
export const direction = (reverse: number) => (reverse ? -1 : 1);

// Angles from the normal. At the critical angle the limiting ray is tangent.
export function interfaceRay({ angle, n1, n2, mirror }: Values) {
  const sine = (n1 * Math.sin(angle * rad)) / n2;
  const critical = !mirror && n1 > n2 ? Math.asin(n2 / n1) / rad : null;
  const total = critical !== null && angle > critical + 1e-10;
  const transmitted =
    mirror || total
      ? null
      : critical !== null && Math.abs(angle - critical) <= 1e-10
        ? 90
        : Math.asin(Math.min(1, sine)) / rad;
  return {
    critical,
    total,
    transmitted,
    reflected: mirror || n1 !== n2 ? angle : null,
  };
}

export function thinLens({ distance, height, focal, diverging }: Values) {
  const f = focal * direction(diverging);
  if (Math.abs(distance - f) < 1e-10) return { f, image: null };
  const x = (f * distance) / (distance - f);
  const m = -x / distance;
  return { f, image: { x, m, y: m * height, virtual: x < 0 } };
}

export type XY = [number, number];
export type Charge = { x: number; q: number };
export const coulomb = 8.9875517923; // q in nC, distances in m
export function sources({
  mode,
  charge,
  reverse,
  separation,
}: Values): Charge[] {
  const q = charge * direction(reverse);
  if (mode === 0) return [{ x: 0, q }];
  return [
    { x: -separation / 2, q },
    { x: separation / 2, q: mode === 1 ? -q : q },
  ];
}

export function electricAt(charges: Charge[], [x, y]: XY): XY | null {
  let ex = 0,
    ey = 0;
  for (const point of charges) {
    const dx = x - point.x,
      r = Math.hypot(dx, y);
    if (r < 1e-9) return null;
    const factor = (coulomb * point.q) / r ** 3;
    ex += dx * factor;
    ey += y * factor;
  }
  return [ex, ey];
}

// Arc length RK4 on E/|E|. Seed a dipole only once. Reverse the trace
// when integrating backwards from a negative charge. Distances in metres.
export function trace(charges: Charge[], seed: Charge, a: number): XY[] {
  const s = Math.sign(seed.q);
  const h = 0.035;
  const path: XY[] = [[seed.x + 0.28 * Math.cos(a), 0.28 * Math.sin(a)]];
  function velocity(p: XY): XY | null {
    const e = electricAt(charges, p);
    if (!e) return null;
    const norm = Math.hypot(...e);
    if (norm < 1e-9) return null;
    return [(s * e[0]) / norm, (s * e[1]) / norm];
  }
  for (let i = 0; i < 600; i++) {
    const [x, y] = path[i];
    const step = ([u, v]: XY, k: number): XY => [x + k * u, y + k * v];
    const a1 = velocity(path[i]);
    if (!a1) break;
    const a2 = velocity(step(a1, h / 2));
    if (!a2) break;
    const a3 = velocity(step(a2, h / 2));
    if (!a3) break;
    const a4 = velocity(step(a3, h));
    if (!a4) break;
    const next = step(
      [
        a1[0] + 2 * a2[0] + 2 * a3[0] + a4[0],
        a1[1] + 2 * a2[1] + 2 * a3[1] + a4[1],
      ],
      h / 6,
    );
    if (
      Math.abs(next[0]) > 6.7 ||
      Math.abs(next[1]) > 3.25 ||
      charges.some((c) => Math.hypot(next[0] - c.x, next[1]) < 0.24)
    )
      break;
    path.push(next);
  }
  return s > 0 ? path : path.reverse();
}

// B in microtesla. SI values for current, radius, winding density and moment.
export function magneticAt({
  mode,
  current,
  radius,
  density,
  moment,
  reverse,
}: Values) {
  const s = direction(reverse);
  if (mode === 0) return (s * 0.2 * current) / radius; // +y at (r,0,0), wire parallel to z
  if (mode === 1) return s * 0.4 * Math.PI * density * current; // +x inside long solenoid
  return (s * 0.2 * moment) / radius ** 3; // sphere dipole on its +x axis, outside
}

export function motor({ reverse, flip, current, length, field }: Values) {
  const i = direction(reverse),
    b = -direction(flip);
  return { i, b, forceX: i * b * current * length * field };
}
