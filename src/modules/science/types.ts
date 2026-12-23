import type { Group } from "three";
export type Values = Record<string, number>;
export type Field = {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  initial: number;
  options?: string[];
};
export type Frame = {
  readings: { label: string; value: number | string; unit: string }[];
  graph?: {
    x: string;
    y: string;
    points: [number, number][];
    cursor: [number, number];
  };
};
export type Model = {
  id: string;
  title: string;
  group: string;
  objective: string;
  assumptions: string;
  formula: string;
  fields: Field[];
  duration: (p: Values) => number;
  solve: (p: Values, t: number) => Frame;
  scene: (p: Values) => { root: Group; update: (t: number) => void };
  validate?: (p: Values) => string | undefined;
};
export type View = {
  yaw: number;
  pitch: number;
  x: number;
  y: number;
  zoom: number;
  contrast: boolean;
};
export const home: View = {
  yaw: 0,
  pitch: 0,
  x: 0,
  y: 0,
  zoom: 1,
  contrast: false,
};
export function defaults(model: Model): Values {
  return Object.fromEntries(model.fields.map((f) => [f.key, f.initial]));
}
export function invalid(model: Model, p: Values) {
  if (Object.keys(p).length !== model.fields.length)
    return "Số lượng tham số không hợp lệ.";
  for (const f of model.fields) {
    const n = p[f.key];
    if (
      !Number.isFinite(n) ||
      n < f.min ||
      n > f.max ||
      ((f.options || Number.isInteger(f.step)) && !Number.isInteger(n))
    )
      return (
        f.label +
        " cần nằm trong khoảng " +
        f.min +
        " – " +
        f.max +
        " " +
        f.unit +
        (Number.isInteger(f.step) ? " (số nguyên)" : "")
      );
  }
  return model.validate?.(p);
}
export function elapsed(
  start: number,
  wallMilliseconds: number,
  speed: number,
  end: number,
) {
  return Math.min(
    end,
    Math.max(0, start + (Math.max(0, wallMilliseconds) * speed) / 1000),
  );
}
export function fmt(n: string | number) {
  return typeof n === "string"
    ? n
    : !Number.isFinite(n)
      ? "—"
      : n === 0
        ? "0"
        : String(Number(n.toPrecision(5)));
}
