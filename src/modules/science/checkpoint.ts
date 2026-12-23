import { sampleLimit, type Sample } from "./measurements.ts";
import type { Diagram } from "./diagram.ts";
import { isDiagram } from "./diagram.ts";
import type { View, Values } from "./types.ts";
// Workspace validation never imports the heavy solver/renderer registry.
export type Checkpoint = {
  version: 1;
  id: string;
  p: Values;
  time: number;
  speed: number;
  view: View;
  graph: boolean;
  diagram?: Diagram;
  samples?: Sample[];
  notes: { question: string; explanation: string; yes: number; no: number };
};
const obj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const range = (n: unknown, lo: number, hi: number) =>
  typeof n === "number" && Number.isFinite(n) && n >= lo && n <= hi;
const keys = (v: Record<string, unknown>, allowed: string[]) =>
  Object.keys(v).every((k) => allowed.includes(k));
// Unknown future versions retain their bounded, inert preview. Editing requires exact v1 validation.
export function bounded(v: unknown) {
  if (!obj(v) || !Number.isSafeInteger(v.version) || Number(v.version) < 1)
    return false;
  try {
    return JSON.stringify(v).length <= 32768;
  } catch {
    return false;
  }
}
export function checkpoint(v: unknown): v is Checkpoint {
  if (
    !obj(v) ||
    !bounded(v) ||
    v.version !== 1 ||
    !keys(v, [
      "version",
      "id",
      "p",
      "time",
      "speed",
      "view",
      "graph",
      "diagram",
      "samples",
      "notes",
    ]) ||
    typeof v.id !== "string" ||
    !/^[-a-zA-Z0-9]{1,48}$/.test(v.id) ||
    !obj(v.p) ||
    Object.keys(v.p).length > 48 ||
    !Object.entries(v.p).every(
      ([k, n]) =>
        /^[a-zA-Z][a-zA-Z0-9_]{0,39}$/.test(k) &&
        !["constructor", "prototype"].includes(k) &&
        range(n, -1e12, 1e12),
    ) ||
    !range(v.time, 0, 1e6) ||
    ![0.5, 1, 2].includes(Number(v.speed)) ||
    typeof v.speed !== "number" ||
    typeof v.graph !== "boolean"
  )
    return false;
  if (v.id === "cell-atlas") {
    const { plant, index, mask } = v.p;
    if (
      !keys(v.p, ["plant", "index", "mask"]) ||
      !(plant === 0 || plant === 1) ||
      !Number.isInteger(index) ||
      !range(index, 0, plant ? 7 : 4) ||
      !Number.isInteger(mask) ||
      !range(mask, 0, plant ? 255 : 31) ||
      v.samples !== undefined
    )
      return false;
  }
  if (v.samples !== undefined) {
    const p = v.p;
    if (
      ["constants", "circuit", "apparatus"].includes(v.id) ||
      !Array.isArray(v.samples) ||
      v.samples.length > sampleLimit ||
      !Array.from(v.samples).every(
        (s) =>
          obj(s) &&
          keys(s, ["p", "time"]) &&
          range(s.time, 0, 1e6) &&
          obj(s.p) &&
          Object.keys(s.p).length === Object.keys(p).length &&
          Object.entries(s.p).every(
            ([k, n]) => Object.hasOwn(p, k) && range(n, -1e12, 1e12),
          ),
      )
    )
      return false;
  }
  const c = v.view,
    n = v.notes;
  return (
    obj(c) &&
    keys(c, ["yaw", "pitch", "x", "y", "zoom", "contrast"]) &&
    range(c.yaw, -360, 360) &&
    range(c.pitch, -85, 85) &&
    range(c.zoom, 0.5, 3) &&
    range(c.x, -8, 8) &&
    range(c.y, -4.5, 4.5) &&
    typeof c.contrast === "boolean" &&
    obj(n) &&
    keys(n, ["question", "explanation", "yes", "no"]) &&
    [n.question, n.explanation].every(
      (q) => typeof q === "string" && q.length <= 500,
    ) &&
    [n.yes, n.no].every((i) => Number.isInteger(i) && range(i, 0, 9999)) &&
    (["circuit", "apparatus"].includes(v.id)
      ? isDiagram(v.diagram)
      : v.diagram === undefined)
  );
}
