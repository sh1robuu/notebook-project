import type { Model, Values } from "./types.ts";

export type Sample = { p: Values; time: number };
export const sampleLimit = 32;
export type Row = Map<string, string | number>;

function heading(label: string, unit: string) {
  return unit ? `${label} (${unit})` : label;
}

// Keep inputs separate from observations, even when the same quantity occurs in both.
export function measurementTable(model: Model, samples: Sample[]) {
  const columns = new Set<string>();
  const rows = samples.map(({ p, time }) => {
    const row: Row = new Map();
    if (model.duration(p)) row.set("t (s)", time);
    for (const r of model.solve(p, time).readings) {
      row.set(heading(r.label, r.unit), r.value);
    }
    for (const field of model.fields) {
      const value = p[field.key];
      row.set(
        `Đặt · ${heading(field.label, field.unit)}`,
        field.options?.[value - field.min] ?? value,
      );
    }
    for (const key of row.keys()) columns.add(key);
    return row;
  });
  const headers = Array.from(columns);
  return {
    headers,
    rows: rows.map((row) => headers.map((key) => row.get(key) ?? "")),
  };
}

function csvCell(value: string | number) {
  if (typeof value === "number")
    return Number.isFinite(value) ? String(value) : "";
  const safe = /^\s*[=+@-]/.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function measurementsCsv({
  headers,
  rows,
}: ReturnType<typeof measurementTable>) {
  return (
    "\uFEFF" +
    [["Lần đo", ...headers], ...rows.map((row, i) => [i + 1, ...row])]
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n") +
    "\r\n"
  );
}
