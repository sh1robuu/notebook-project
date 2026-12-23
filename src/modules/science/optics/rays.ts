import * as T from "three";
import type { Values } from "../types.ts";
import { interfaceRay, rad, thinLens } from "./physics.ts";
import { drawing, blue, ink, red, sample, teal, v, violet } from "./drawing.ts";

export function boundaryScene(p: Values) {
  const d = drawing();
  const { transmitted, reflected, total } = interfaceRay(p);
  const polar = (angle: number, r: number, side = 1) =>
    v(r * Math.sin(angle * rad), side * r * Math.cos(angle * rad));
  function endpoint(angle: number, side = 1) {
    return polar(
      angle,
      Math.min(
        3.08 / Math.cos(angle * rad),
        6.3 / Math.abs(Math.sin(angle * rad)),
      ),
      side,
    );
  }
  d.dash(v(0, -3.5, -0.05), v(0, 3.5, -0.05), ink);
  d.label("N", v(0, 3.85));
  d.rod(v(-7, 0, -0.04), v(7, 0, -0.04), ink, 0.035);
  if (p.mirror) {
    d.box(v(0, -0.12, -0.05), v(14, 0.2, 0.8), 0x88abc1);
    for (let i = -13; i <= 13; i++)
      d.rod(v(i / 2, -0.2), v(i / 2 - 0.23, -0.47), ink, 0.017);
    d.label("Gương phẳng", v(-5, -0.96));
  } else {
    d.box(v(0, -1.9, -0.45), v(14, 3.8, 0.72), 0x76c8ee, 0.25);
    d.label(`n₁ = ${p.n1}`, v(-5.94, 3.78));
    d.label(`n₂ = ${p.n2}`, v(-5.65, -3.42));
  }
  const source = endpoint(-p.angle);
  d.sphere(source, 0.112, red);
  d.arrow(source, v(), red, 0.037, 0.61);
  d.label(`Tới ${p.angle}°`, v(-3.15, 3.78), red);
  if (p.angle > 1)
    d.curve(
      sample(40, (u) => polar(-p.angle * u, 1.12)),
      red,
    );
  if (reflected !== null) {
    const shift = p.angle === 0 ? 0.05 : 0;
    d.arrow(
      v(0, 0, shift),
      endpoint(reflected).setZ(shift),
      violet,
      0.031,
      0.72,
    );
    if (reflected > 1)
      d.curve(
        sample(40, (u) => polar(reflected * u, 1.12)),
        violet,
      );
    d.label(`Phản xạ ${reflected}°`, v(4.5, 3.78), violet);
  }
  if (transmitted !== null) {
    d.arrow(v(), endpoint(transmitted, -1), teal, 0.038, 0.57);
    if (transmitted > 1)
      d.curve(
        sample(40, (u) => polar(transmitted * u, 1.12, -1)),
        teal,
      );
    d.label(`Khúc xạ ${Number(transmitted.toFixed(2))}°`, v(4.55, -3.45), teal);
  }
  if (total) d.label("Phản xạ toàn phần", v(3.85, -2.05), violet);
  return d;
}

export function lensScene(p: Values) {
  const d = drawing();
  const { image, f } = thinLens(p);
  const offset = p.axis;
  const limit = 3.12 - Math.abs(offset);
  // Keep one scale for both dimensions and cap the view near the pole d=f.
  const scale = Math.min(
    6.18 /
      Math.max(
        p.distance,
        1.25 * p.focal,
        Math.min(3 * p.focal, Math.abs(image?.x ?? 0)),
      ),
    limit / p.height,
  );
  const at = (x: number, y = 0) => v(scale * x, scale * y + offset);
  const point = at(-p.distance, p.height);
  d.rod(v(-7.2, offset, -0.07), v(7.2, offset, -0.07), ink, 0.016);
  const radius = Math.max(limit * 0.84, p.height * scale + 0.12);
  // A rotationally symmetric lens about x. The principal plane is x=0.
  const profile: T.Vector2[] = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 36; i++) {
      const u = side < 0 ? i / 36 : 1 - i / 36;
      const half = 0.045 + 0.23 * (f > 0 ? 1 - u * u : u * u);
      profile.push(new T.Vector2(radius * u, side * half));
    }
  }
  const glass = d.mesh(
    new T.LatheGeometry(profile, 64),
    at(0),
    0x168dbf,
    0.32,
    true,
  );
  glass.rotation.z = Math.PI / 2;
  glass.material.side = T.DoubleSide;
  d.rod(at(0).add(v(0, -radius)), at(0).add(v(0, radius)), blue, 0.015);
  for (const [x, name] of [
    [-f, "F"],
    [0, "O"],
    [f, "F′"],
  ] as const) {
    d.sphere(at(x), 0.064, ink);
    d.label(name, at(x).add(v(0, -0.34)));
  }
  // The axial and parallel construction rays suffice even at d = f.
  for (const [h, slope, color] of [
    [p.height, -p.height / f, red],
    [0, -p.height / p.distance, blue],
  ]) {
    const hit = at(0, h);
    const x = Math.min(
      6.87 / scale,
      ((Math.sign(slope) * limit) / scale - h) / slope,
    );
    d.arrow(point, hit, color, 0.025, 0.55);
    d.arrow(hit, at(x, h + slope * x), color, 0.025, 0.74);
    if (image?.virtual) {
      const left = Math.max(
        image.x,
        -6.87 / scale,
        ((-Math.sign(slope) * limit) / scale - h) / slope,
      );
      d.dash(hit, at(left, h + slope * left), color);
    }
  }
  d.arrow(at(-p.distance), point, teal, 0.057);
  d.label("Vật", v(point.x, 3.87), teal);
  if (!image) d.label("Tia ló song song", v(4.55, -3.86), blue);
  else if (
    Math.abs(image.x * scale) <= 6.87 &&
    Math.abs(image.y * scale) <= limit
  ) {
    d.arrow(at(image.x), at(image.x, image.y), violet, 0.052, 1, image.virtual);
    d.label(
      image.virtual ? "Ảnh ảo" : "Ảnh thật",
      v(Math.max(-5.95, Math.min(5.95, image.x * scale)), -3.87),
      violet,
    );
  } else
    d.label(
      `Ảnh ${image.virtual ? "ảo bên trái" : "thật bên phải"} ngoài khung`,
      v(0, -3.87),
      violet,
    );
  return d;
}
