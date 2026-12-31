import type { Point } from "./geometry.ts";

export type PressureShape =
  | { kind: "line"; start: Point; end: Point }
  | {
      kind: "rectangle" | "ellipse" | "triangle";
      x: number;
      y: number;
      w: number;
      h: number;
      rotation: number;
    };

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Weight by travel, so lingering on a corner or one pressure spike cannot trigger a conversion.
export class PenStroke {
  readonly threshold: number;
  constructor(threshold = 0.72) {
    this.threshold = threshold;
  }
  points: Point[] = [];
  length = 0;
  private firmLength = 0;
  private firmSamples = 0;
  private previousPressure = 0;
  private overflow = false;
  add(point: Point, pressure: number) {
    const last = this.points.at(-1);
    if (
      this.points.length >= 4096 ||
      !Number.isFinite(point.x + point.y + pressure) ||
      pressure < 0 ||
      pressure > 1
    ) {
      this.overflow = true;
      return;
    }
    if (last) {
      const gap = distance(point, last);
      if (gap < 0.5) return;
      this.length += gap;
      if (Math.min(pressure, this.previousPressure) >= this.threshold) {
        this.firmLength += gap;
        this.firmSamples++;
      }
    }
    this.previousPressure = pressure;
    this.points.push(point);
  }
  recognize(): PressureShape | undefined {
    if (
      this.overflow ||
      this.firmSamples < 4 ||
      this.firmLength < this.length * 0.55 ||
      this.length < 54
    )
      return;
    const start = this.points[0],
      end = this.points.at(-1)!;
    const span = distance(start, end);
    if (
      span > 54 &&
      span >= this.length * 0.96 &&
      this.points.every(
        (p) =>
          Math.abs(
            (p.x - start.x) * (end.y - start.y) -
              (p.y - start.y) * (end.x - start.x),
          ) /
            span <=
          Math.max(3, span * 0.034),
      )
    )
      return { kind: "line", start, end };
    if (span > this.length * 0.051 || this.length < 135) return;
    // Equal spacing makes the fit independent of hand speed and event rate.
    const samples: Point[] = [];
    let travelled = 0;
    for (let i = 1; i < this.points.length; i++) {
      const a = this.points[i - 1],
        b = this.points[i],
        d = distance(a, b);
      while (
        samples.length < 80 &&
        (samples.length * this.length) / 80 <= travelled + d
      ) {
        const t = ((samples.length * this.length) / 80 - travelled) / d;
        samples.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
      }
      travelled += d;
    }
    return fitClosed(samples, this.length + span);
  }
}
// Compare the uniform stroke against ideal outlines at several orientations.
function fitClosed(
  points: Point[],
  perimeter: number,
): PressureShape | undefined {
  let best: PressureShape | undefined,
    score = 0.044;
  const origin = points[0];
  for (let degrees = 0; degrees < 360; degrees += 5) {
    const rotation = (degrees * Math.PI) / 180,
      c = Math.cos(rotation),
      s = Math.sin(rotation);
    const local = points.map((p) => ({
      x: (p.x - origin.x) * c + (p.y - origin.y) * s,
      y: (p.y - origin.y) * c - (p.x - origin.x) * s,
    }));
    const xs = local.map((p) => p.x),
      ys = local.map((p) => p.y),
      left = Math.min(...xs),
      top = Math.min(...ys),
      width = Math.max(...xs) - left,
      height = Math.max(...ys) - top;
    const size = Math.min(width, height),
      ratio = Math.max(width, height) / size;
    if (size < 34 || ratio > 5) continue;
    for (const kind of ["rectangle", "triangle", "ellipse"] as const) {
      if (
        (kind === "rectangle" && degrees >= 90) ||
        (kind === "ellipse" && (degrees !== 0 || ratio > 1.16))
      )
        continue;
      const edge = Math.hypot(width / 2, height);
      const expected =
        kind === "rectangle"
          ? 2 * (width + height)
          : kind === "triangle"
            ? width + 2 * edge
            : (Math.PI * (width + height)) / 2;
      if (Math.abs(perimeter / expected - 1) > 0.12) continue;
      let sum = 0,
        max = 0;
      for (const p of local) {
        const x = Math.abs(p.x - left - width / 2),
          y = p.y - top;
        const error =
          kind === "rectangle"
            ? Math.min(width / 2 - x, y, height - y)
            : kind === "triangle"
              ? Math.min(
                  height - y,
                  Math.abs(x * height - (y * width) / 2) / edge,
                )
              : Math.abs(Math.hypot(x, y - height / 2) - (width + height) / 4);
        sum += error * error;
        max = Math.max(max, error);
      }
      const rms = Math.sqrt(sum / local.length) / size;
      if (rms >= score || max > size * 0.118) continue;
      score = rms;
      const square =
        kind === "ellipse" || (kind === "rectangle" && ratio <= 1.16);
      const w = square ? (width + height) / 2 : width,
        h = square ? w : height;
      const u = left + (width - w) / 2,
        v = top + (height - h) / 2;
      best = {
        kind,
        x: origin.x + u * c - v * s,
        y: origin.y + u * s + v * c,
        w,
        h,
        rotation,
      };
    }
  }
  return best;
}
