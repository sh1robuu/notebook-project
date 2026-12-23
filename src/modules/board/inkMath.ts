// Read small, separated, left-to-right arithmetic on one line. All work is local.
export type InkPoint = { x: number; y: number };
type Stroke = InkPoint[];
const length = (a: InkPoint, b: InkPoint) => Math.hypot(a.x - b.x, a.y - b.y);
function bounds(points: Stroke) {
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (const p of points) {
    left = Math.min(left, p.x);
    top = Math.min(top, p.y);
    right = Math.max(right, p.x);
    bottom = Math.max(bottom, p.y);
  }
  return {
    left,
    top,
    right,
    bottom,
    w: right - left,
    h: bottom - top,
    cx: (left + right) / 2,
    cy: (top + bottom) / 2,
  };
}
// Equally spaced samples remove differences in pen speed. Do not rotate glyphs.
function resample(path: Stroke) {
  const b = bounds(path),
    distance = [0];
  for (let i = 1; i < path.length; i++)
    distance.push(distance[i - 1] + length(path[i - 1], path[i]));
  const total = distance.at(-1)!;
  let i = 1;
  const points = Array.from({ length: 28 }, (_, j) => {
    const d = (j * total) / 27;
    while (i < path.length - 1 && distance[i] < d) i++;
    const f = (d - distance[i - 1]) / (distance[i] - distance[i - 1] || 1);
    const u = path[i - 1],
      v = path[i] ?? u;
    return {
      x: (u.x + (v.x - u.x) * f - b.cx) / Math.max(0.45 * b.h, b.w, 1),
      y: (u.y + (v.y - u.y) * f - b.cy) / Math.max(b.h, 1),
    };
  });
  return { points, aspect: b.w / b.h };
}
const designs: Record<string, string[]> = {
  "0": [
    "40 20 03 07 29 59 78 86 82 60 40",
    "20 02 06 18 39 59 78 85 72 60 30 11",
  ],
  "1": ["03 30 39", "10 19", "04 30 38 18 58"],
  "2": [
    "02 20 50 71 73 64 37 09 79",
    "03 11 30 60 72 65 19 08 27 59 79",
    "02 10 40 61 63 55 08 09 69",
    "02 10 30 51 53 35 07 09 18 58 69",
  ],
  "3": [
    "02 20 50 71 63 34 64 76 68 49 19 08",
    "00 70 34 64 76 68 39 08",
    "01 30 51 53 34 55 57 49 19 08",
    "01 60 34 55 67 49 19 08",
  ],
  "4": ["50 05 85 65 61 69", "50 06 86", "20 05 65", "10 05 65 64 69"],
  "5": [
    "70 10 04 34 65 77 59 29 08",
    "70 20 04 23 53 74 77 69 29 08",
    "00 04 33 54 66 58 39 08",
  ],
  "6": [
    "60 30 13 06 18 39 69 87 75 54 24 05",
    "60 20 03 07 29 59 78 75 54 24 06",
  ],
  "7": ["00 70 44 29", "01 00 70 39", "00 70 18", "02 00 60 39"],
  "8": [
    "40 10 02 14 65 77 59 29 08 06 23 62 60 40",
    "44 13 02 20 50 71 63 14 06 18 49 78 76 54 44",
  ],
  "9": [
    "74 53 23 02 10 40 61 65 49",
    "64 45 15 03 11 30 60 74 69",
    "63 45 15 02 20 50 61 58 39 09",
  ],
};
const templates = Object.entries(designs).flatMap(([label, paths]) =>
  paths.map((s) => ({
    label,
    ...resample(s.split(" ").map((c) => ({ x: +c[0], y: +c[1] }))),
  })),
);
function digit(path: Stroke) {
  const glyph = resample(path);
  let best = 0.155,
    result = "";
  for (const t of templates) {
    const penalty = 0.09 * Math.abs(t.aspect - glyph.aspect);
    let forward = 0,
      reverse = 0;
    for (let i = 0; i < 28; i++) {
      forward += length(t.points[i], glyph.points[i]);
      reverse += length(t.points[i], glyph.points[27 - i]);
    }
    const score = Math.min(forward, reverse) / 28 + penalty;
    if (score < best) {
      best = score;
      result = t.label;
    }
  }
  return result;
}
function lineKind(path: Stroke) {
  const a = path[0],
    z = path.at(-1)!,
    dx = z.x - a.x,
    dy = z.y - a.y,
    d = length(a, z);
  if (
    !d ||
    path.some(
      (p) => Math.abs(dx * (p.y - a.y) - dy * (p.x - a.x)) > 0.135 * d * d,
    )
  )
    return "";
  if (Math.abs(dx) < 0.31 * Math.abs(dy)) return "v";
  if (Math.abs(dy) < 0.3 * Math.abs(dx)) return "h";
  return dy * dx > 0 ? "down" : "up";
}
function symbol(parts: Stroke[], h: number, y: number) {
  const box = bounds(parts.flat()),
    [first, second] = parts.map(lineKind),
    mid = Math.abs(box.cy - y) < h * 0.26;
  const dots = parts
    .map(bounds)
    .filter((b) => b.w < 0.16 * h && b.h < 0.16 * h)
    .sort((a, b) => a.cy - b.cy);
  if (
    dots.length === 2 &&
    mid &&
    dots[1].cy - dots[0].cy > 0.24 * h &&
    Math.abs(dots[0].cx - dots[1].cx) < 0.14 * h &&
    (parts.length === 2 ||
      (parts.length === 3 &&
        parts.some((s) => lineKind(s) === "h" && bounds(s).w > 0.25 * h)))
  )
    return "÷";
  if (parts.length === 2) {
    const [a, b] = parts.map(bounds);
    if (
      first === "h" &&
      second === "h" &&
      mid &&
      Math.abs(a.cx - b.cx) < box.w * 0.23 &&
      box.h < box.w * 0.8 &&
      box.h > box.w * 0.12
    )
      return "=";
    if (
      mid &&
      box.w >= 0.23 * h &&
      box.h >= 0.24 * h &&
      Math.abs(a.cx - b.cx) < 0.29 * box.w &&
      Math.abs(a.cy - b.cy) < 0.29 * box.h
    ) {
      if ([first, second].sort().join() === "h,v") return "+";
      if (
        [first, second].sort().join() === "down,up" &&
        box.w / box.h > 0.4 &&
        box.w / box.h < 2.2
      )
        return "×";
    }
    const i = first === "h" || first === "v" ? 1 : 0,
      other = digit(parts[i]);
    if (
      ((other === "4" && [first, second][1 - i] === "v") ||
        (other === "7" && [first, second][1 - i] === "h") ||
        (other === "5" && [first, second][1 - i] === "h") ||
        (other === "1" && [first, second][1 - i] === "h")) &&
      box.h > 0.62 * h
    )
      return other;
  }
  if (parts.length !== 1) return "";
  if (box.w < 0.16 * h && box.h < 0.2 * h && box.cy - y > h * 0.27) return ".";
  if (!mid) return "";
  if (first === "h" && box.w >= 0.24 * h && box.w <= 1.3 * h) return "-";
  if (box.h < 0.54 * h || box.w > 1.42 * h) return "";
  if (first === "v") return "1";
  if (first === "up" && box.w >= 0.32 * box.h) return "/";
  if (first === "down") return "";
  const p = parts[0];
  if (
    box.w > 0.36 * box.h &&
    length(p[0], p.at(-1)!) < 0.27 * box.h &&
    p.every(
      (v) => Math.hypot((v.x - box.cx) / box.w, (v.y - box.cy) / box.h) > 0.28,
    )
  )
    return "0";
  return digit(p);
}
export function readInk(strokes: Stroke[]) {
  if (
    strokes.length < 3 ||
    strokes.length > 32 ||
    strokes.some(
      (s) =>
        !s.length ||
        s.length > 1200 ||
        s.some((p) => !Number.isFinite(p.x + p.y)),
    )
  )
    return null;
  const sorted = strokes
    .map((path) => ({ path, ...bounds(path) }))
    .sort((a, b) => a.left - b.left);
  const tallest = sorted.reduce((a, b) => (a.h > b.h ? a : b)),
    h = tallest.h;
  if (h < 6) return null;
  let prev = -Infinity,
    group: Stroke[] = [],
    left = 0;
  const chars: string[] = [];
  for (const s of sorted) {
    if (Number.isFinite(prev) && s.left - prev > h * 0.98) return null;
    const pairedDots =
      group.length === 1 &&
      s.w < h * 0.16 &&
      s.h < h * 0.16 &&
      prev - left < h * 0.16 &&
      bounds(group[0]).h < h * 0.16 &&
      s.left - prev < 0.12 * h;
    if (
      group.length &&
      !pairedDots &&
      prev - s.left < Math.max(0.034 * h, 0.18 * Math.min(s.w, prev - left))
    ) {
      chars.push(symbol(group, h, tallest.cy));
      group = [];
    }
    if (!group.length) left = s.left;
    group.push(s.path);
    prev = Math.max(prev, s.right);
  }
  chars.push(symbol(group, h, tallest.cy));
  if (chars.some((c) => !c)) return null;
  const value = chars.join("");
  return /^-?\d+(?:\.\d+)?(?:[+×÷/-]\d+(?:\.\d+)?)+=?$/.test(value)
    ? value
    : null;
}
