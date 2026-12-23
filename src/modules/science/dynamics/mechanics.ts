import * as T from "three";
import type { Values } from "../types.ts";
import { motionState, slope, oscillation, tau } from "./state.ts";
import {
  group,
  box,
  rod,
  ball,
  vector,
  tube,
  ruler,
  steel,
  ink,
  amber,
  blue,
  red,
  teal,
  pale,
} from "./apparatus.ts";
export function projectile(p: Values) {
  const root = new T.Group(),
    { at, end, airborne, ax, ay } = motionState(p);
  const states = Array.from({ length: 101 }, (_, i) => at((i * end) / 100)),
    xs = states.map((s) => s.x),
    left = Math.min(...xs),
    right = Math.max(...xs),
    height = Math.max(...states.map((s) => s.y));
  const scale = Math.min(
      10.2 / Math.max(0.01, right - left),
      4.2 / Math.max(0.01, height),
    ),
    floor = (-height * scale) / 2;
  const point = (t: number) => {
    const { x, y } = at(t);
    return new T.Vector3(
      (x - (left + right) / 2) * scale,
      floor + y * scale,
      0,
    );
  };
  ruler(root, 13, 60, floor - 0.31, 0.66);
  if (airborne && p.height > 0) {
    const origin = point(0);
    rod(
      root,
      steel,
      origin.x,
      floor - 0.31 + (scale * p.height) / 2,
      0,
      0.1,
      scale * p.height,
    );
    rod(root, teal, origin.x, origin.y - 0.35, 0, 0.4, 0.08);
  }
  for (let i = 0; i <= 20; i++) {
    const v = point((end * i) / 20);
    ball(root, steel, 0.055, v.x, v.y, 0);
  }
  if (airborne) {
    tube(root, pale, 0.022, 100, (u) => point(u * end));
  }
  const body = group(root);
  ball(body, amber, 0.31);
  rod(body, ink, 0, 0, 0.3, 0.095, 0.035).rotation.x = Math.PI / 2;
  const velocity = vector(body, blue),
    accel = vector(body, red),
    vScale =
      1.78 / Math.max(0.01, ...states.map((s) => Math.hypot(s.vx, s.vy)));
  accel(ax * 0.13, ay * 0.1);
  return {
    root,
    update(t: number) {
      const { vx, vy } = at(t);
      body.position.copy(point(t));
      velocity(vx * vScale, vy * vScale);
    },
  };
}
export function ramp(p: Values) {
  const root = new T.Group(),
    { theta, normal, weight, friction, at } = slope(p),
    track = group(root);
  track.rotation.z = theta;
  const length = Math.min(11, 5.3 / Math.max(0.01, Math.sin(theta)));
  ruler(track, length, 40, 0, 0.86);
  for (const side of [-1, 1]) {
    const u = side * (length / 2 - 0.35),
      x = u * Math.cos(theta),
      h = 3.18 + u * Math.sin(theta);
    rod(root, steel, x, -3.45 + h / 2, 0, 0.11, h);
    rod(root, ink, x, -3.48, 0, 0.45, 0.14);
  }
  const cart = group(track, 0, 0.5);
  box(cart, amber, 0, 0, 0, 1.3, 1, 1.3);
  box(cart, ink, 0, -0.37, 0, 1.32, 0.1, 1.32);
  const s = 1.65 / Math.max(weight, p.force);
  vector(cart, red, 0, 0, 0.8)(-weight * Math.sin(theta) * s, -normal * s);
  vector(cart, teal, 0, 0, 0.8)(0, normal * s);
  vector(cart, blue, 0, 0.23, 0.8)(p.force * s, 0);
  vector(cart, ink, 0, -0.4, 0.88)(friction * s, 0);
  return {
    root,
    update(t: number) {
      cart.position.x = (at(t) * (length / 2 - 1.1)) / 4;
    },
  };
}
export function springScene(p: Values) {
  const root = new T.Group(),
    { at } = oscillation(p, false);
  ruler(root, 13, 60, -0.62, 0.9);
  box(root, steel, -6, 0.3, 0, 0.35, 1.9, 1.8);
  box(root, teal, 0, -0.71, 0.95, 0.11, 0.35, 0.06);
  const coil = tube(
    root,
    steel,
    0.05,
    420,
    (u) =>
      new T.Vector3(
        u,
        0.37 * Math.cos(14 * tau * u),
        0.37 * Math.sin(14 * tau * u),
      ),
  );
  coil.position.x = -5.85;
  const mass = group(root);
  box(mass, amber, 0, 0, 0, 1.4, 1.24, 1.35);
  box(mass, ink, 0, 0, 0.69, 0.25, 1.24, 0.035);
  const v = vector(mass, blue, 0, 1, 0.4),
    a = vector(mass, red, 0, 1.55, 0.4);
  return {
    root,
    update(t: number) {
      const state = at(t);
      mass.position.x = state.x * 4;
      coil.scale.x = 5.15 + mass.position.x;
      v(state.v * Math.sqrt(p.mass / p.k) * 2, 0);
      a(((state.a * p.mass) / p.k) * 2, 0);
    },
  };
}
export function pendulumScene(p: Values) {
  const root = new T.Group(),
    { at } = oscillation(p, true),
    pivot = group(root, 0, 3.15),
    arm = group(pivot);
  box(pivot, steel, 0, 0.28, 0, 4, 0.32, 1.25);
  rod(pivot, ink, 0, 0, 0, 0.2, 1).rotation.x = Math.PI / 2;
  rod(arm, steel, 0, -2.95, 0, 0.035, 5.9);
  ball(arm, amber, 0.47, 0, -5.9);
  rod(arm, ink, 0, -5.9, 0, 0.48, 0.1);
  tube(
    pivot,
    teal,
    0.022,
    50,
    (u) =>
      new T.Vector3(
        5.9 * Math.sin((u - 0.5) * 0.5),
        -5.9 * Math.cos((u - 0.5) * 0.5),
        -0.4,
      ),
  );
  for (let i = 1; i < 15; i++)
    box(pivot, pale, 0, -i * 0.4, -0.4, 0.03, 0.25, 0.03);
  return {
    root,
    update(t: number) {
      arm.rotation.z = at(t).x;
    },
  };
}
