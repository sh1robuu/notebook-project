import * as T from "three";
import type { Values } from "../types.ts";
import { wave, gasState, tau } from "./state.ts";
import {
  group,
  box,
  rod,
  ball,
  vector,
  ruler,
  steel,
  ink,
  amber,
  blue,
  red,
  teal,
  pale,
} from "./apparatus.ts";
export function stringScene(p: Values, standing: boolean) {
  const root = new T.Group(),
    { at, nodes, peaks } = wave(p, standing),
    L = p.length,
    x = (d: number) => (12 * d) / L - 6;
  ruler(root, 12, 60, -3, 0.4);
  box(root, pale, 0, 0, -0.2, 12, 0.04, 0.05);
  if (standing) {
    for (const side of [-1, 1]) {
      const free = side === 1 && p.boundary;
      rod(root, steel, 6 * side, 0, 0, 0.07, free ? 5.6 : 1.35);
      for (const end of [-1, 1])
        rod(root, ink, 6 * side, end * (free ? 2.78 : 0.6), 0, 0.18, 0.16);
    }
    if (p.markers) {
      for (const d of nodes) ball(root, red, 0.145, x(d), 0, 0.06);
      for (const d of peaks) {
        box(root, pale, x(d), 0, -0.1, 0.032, 5 * p.amplitude, 0.04);
        for (const side of [-1, 1])
          ball(root, teal, 0.1, x(d), side * 2.5 * p.amplitude, 0);
      }
    }
  } else vector(root, teal, -1.5, 3)(3, 0);
  const point = ball(root, amber, 0.185, x(p.probe), 0, 0.15);
  box(root, steel, x(p.probe), 0, -0.3, 0.025, 5.6, 0.025);
  const segments = 300,
    line = new T.InstancedMesh(
      new T.CylinderGeometry(0.052, 0.052, 1, 8),
      new T.MeshStandardMaterial({ color: blue }),
      segments,
    );
  root.add(line);
  line.frustumCulled = false;
  const matrix = new T.Matrix4(),
    step = 12 / segments,
    scale = new T.Vector3();
  return {
    root,
    update(t: number) {
      point.position.y = 2.5 * at(p.probe, t);
      let prev = 2.5 * at(0, t);
      for (let i = 1; i <= segments; i++) {
        const y = 2.5 * at((i * L) / segments, t),
          dy = y - prev;
        matrix
          .makeRotationZ(Math.atan2(-step, dy))
          .scale(scale.set(1, Math.hypot(step, dy) + 0.01, 1))
          .setPosition((i - 0.5) * step - 6, (prev + y) / 2, 0);
        line.setMatrixAt(i - 1, matrix);
        prev = y;
      }
      line.instanceMatrix.needsUpdate = true;
    },
  };
}
export function piston(p: Values) {
  const root = new T.Group(),
    { V } = gasState(p),
    chamber = group(root, -5.5);
  chamber.rotation.z = -Math.PI / 2;
  const h = (9 * V) / 50;
  const glass = rod(chamber, pale, 0, 4.5, 0, 1.85, 9);
  glass.material.transparent = true;
  glass.material.opacity = 0.15;
  glass.material.depthWrite = false;
  rod(chamber, steel, 0, -0.15, 0, 2, 0.3);
  rod(chamber, ink, 0, h + 0.18, 0, 1.82, 0.36);
  rod(chamber, amber, 0, h + 0.18, 0, 1.85, 0.12);
  rod(chamber, steel, 0, (h + 12) / 2, 0, 0.27, 12 - h);
  rod(chamber, ink, 0, 12, 0, 0.8, 0.22);
  for (const side of [-1, 1]) rod(chamber, steel, 1.88 * side, 4.5, 0, 0.05, 9);
  ruler(group(root, -1), 9, 50, -2, 0.5);
  const count = Math.round(p.amount * 60),
    particles = new T.InstancedMesh(
      new T.SphereGeometry(0.095, 12, 10),
      new T.MeshStandardMaterial({
        color: new T.Color(blue).lerp(
          new T.Color(red),
          (p.temperature - 100) / 800,
        ),
      }),
      count,
    );
  particles.frustumCulled = false;
  chamber.add(particles);
  const matrix = new T.Matrix4(),
    speed = Math.sqrt(p.temperature / 300);
  const bounce = (v: number) => 1 - Math.abs((v % 2) - 1);
  return {
    root,
    update(t: number) {
      for (let i = 0; i < count; i++) {
        const phase = tau * i * 0.618034 + t * speed * (i % 2 ? 1 : -1),
          r = 1.68 * Math.sqrt((i * 0.72349) % 1);
        particles.setMatrixAt(
          i,
          matrix.makeTranslation(
            r * Math.cos(phase),
            0.11 +
              (h - 0.22) * bounce(i * 0.353 + (t * speed * (1 + (i % 5))) / h),
            r * Math.sin(phase),
          ),
        );
      }
      particles.instanceMatrix.needsUpdate = true;
    },
  };
}
