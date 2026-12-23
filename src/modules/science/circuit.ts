import {
  isDiagram,
  symbols,
  type Diagram,
  type Part,
  type Pin,
} from "./diagram.ts";

const source = (p: Part) => ["cell", "battery", "source"].includes(p.kind);
const load = (p: Part) => p.kind === "resistor" || p.kind === "variable";
export const meter = (p: Part) =>
  p.kind === "ammeter" || p.kind === "voltmeter";
const key = ({ id, index }: Pin) => 2 * id + index;
export const dcNumber = (n: number) =>
  Number(n.toPrecision(6)).toString().replace(".", ",");
export type Branch = {
  part: Part;
  voltage: number | null;
  current: number | null;
};
type Failure = { status: "invalid" | "unsupported" | "short"; message: string };
export type CircuitResult =
  | Failure
  | {
      status: "open" | "closed";
      voltage: number;
      current: number;
      resistance: number | null;
      branches: Branch[];
      message: string;
    };

// Only explicitly joined terminals share a potential. Separate an ideal
// ammeter temporarily when computing its current by a Kirchhoff cut.
function networks(d: Diagram, omit?: number) {
  const parent = new Map<number, number>();
  function root(n: number): number {
    const p = parent.get(n);
    if (p === undefined) return n;
    const r = root(p);
    parent.set(n, r);
    return r;
  }
  function join(a: number, b: number) {
    const x = root(a),
      y = root(b);
    if (x !== y) parent.set(x, y);
  }
  for (const { a, b } of d.wires) join(key(a), key(b));
  for (const p of d.parts)
    if (
      (p.kind === "switch" && p.closed) ||
      (p.kind === "ammeter" && p.id !== omit)
    )
      join(2 * p.id, 2 * p.id + 1);
  return (p: Part, i = 0) => root(2 * p.id + i);
}

// Eliminate interior nodes by star-mesh transforms. Each step adds only
// positive conductances. Reverse the steps to recover node voltages.
function reduceNetwork(
  loads: Part[],
  node: ReturnType<typeof networks>,
  supply: Part,
) {
  const high = node(supply),
    low = node(supply, 1);
  const nodes = [
    ...new Set([low, high, ...loads.flatMap((p) => [node(p), node(p, 1)])]),
  ];
  const g = nodes.map(() => new Float64Array(nodes.length));
  function add(i: number, j: number, y: number) {
    if (i !== j) {
      g[i][j] += y;
      g[j][i] += y;
    }
  }
  for (const p of loads)
    add(nodes.indexOf(node(p)), nodes.indexOf(node(p, 1)), 1 / p.reading);
  const sums = new Float64Array(nodes.length);
  for (let k = nodes.length - 1; k >= 2; k--) {
    for (let i = 0; i < k; i++) sums[k] += g[k][i];
    if (!sums[k]) continue;
    for (let i = 0; i < k; i++)
      if (g[k][i])
        for (let j = 0; j < i; j++) add(i, j, g[k][j] * (g[k][i] / sums[k]));
  }
  const v = new Map([
    [low, 0],
    [high, supply.reading],
  ]);
  for (let k = 2; k < nodes.length; k++) {
    let sum = 0,
      grounded = false;
    if (!sums[k]) continue;
    for (let i = 0; i < k; i++) {
      if (g[k][i] && v.has(nodes[i])) grounded = true;
      sum += g[k][i] * (v.get(nodes[i]) ?? 0);
    }
    if (!grounded) continue;
    v.set(nodes[k], sum / sums[k]);
  }
  return { v, y: g[0][1] };
}
export function solveCircuit(d: Diagram): CircuitResult {
  if (!isDiagram(d))
    return {
      status: "invalid",
      message: "Kiểm tra giá trị linh kiện và các đầu dây.",
    };
  const sources = d.parts.filter(source),
    loads = d.parts.filter(load);
  const unknown = d.parts.filter(
    (p) =>
      !source(p) &&
      !load(p) &&
      !meter(p) &&
      !["switch", "junction"].includes(p.kind),
  );
  if (unknown.length)
    return {
      status: "unsupported",
      message: `Chỉ vẽ minh họa. Chưa hỗ trợ tính DC cho ${[...new Set(unknown.map((p) => symbols[p.kind][0]))].join(", ")}.`,
    };
  if (sources.length !== 1)
    return {
      status: "unsupported",
      message: "Cần đúng một nguồn DC. Chọn pin, bộ pin hoặc nguồn một chiều.",
    };
  const supply = sources[0],
    voltage = supply.reading;
  if (voltage <= 0)
    return { status: "invalid", message: "Đặt điện áp nguồn lớn hơn 0 V." };
  const bad = loads.find((p) => p.reading < 0.001);
  if (bad)
    return {
      status: "invalid",
      message: `${bad.label || symbols[bad.kind][0]} cần điện trở từ 0,001 Ω. Dùng dây dẫn để nối tắt.`,
    };
  const node = networks(d);
  if (node(supply) === node(supply, 1))
    return {
      status: "short",
      message:
        "Ngắn mạch nguồn. Kiểm tra dây nối tắt và ampe kế. Dòng điện qua nguồn lý tưởng không xác định.",
    };
  const { v, y } = reduceNetwork(loads, node, supply),
    current = y * voltage;
  const branches: Branch[] = [];
  for (const p of d.parts) {
    if (!load(p) && p.kind !== "voltmeter") continue;
    const a = v.get(node(p)),
      b = v.get(node(p, 1));
    const u = a === undefined || b === undefined ? null : a - b;
    branches.push({
      part: p,
      voltage: u,
      current: load(p) && u !== null ? u / p.reading : 0,
    });
  }
  for (const p of d.parts.filter((p) => p.kind === "ammeter")) {
    const cut = networks(d, p.id),
      side = cut(p);
    const sign = (q: Part) =>
      Number(side === cut(q)) - Number(side === cut(q, 1));
    const amps = branches
      .filter((b) => load(b.part))
      .reduce(
        (sum, b) => sum - sign(b.part) * (b.current ?? 0),
        sign(supply) * current,
      );
    branches.push({
      part: p,
      current: side === cut(p, 1) ? null : amps,
      voltage: 0,
    });
  }

  const message = branches.some((b) => b.current === null || b.voltage === null)
    ? "Dấu — chỉ giá trị chưa xác định. Kiểm tra nhánh rời hoặc dây nối tắt ampe kế."
    : !y
      ? "Kiểm tra công tắc và nối kín hai cực nguồn qua điện trở."
      : "";
  return {
    status: y ? "closed" : "open",
    voltage,
    current,
    resistance: y ? 1 / y : null,
    branches,
    message,
  };
}

export function circuitSummary(r: CircuitResult) {
  if (!("branches" in r)) return r.message;
  return `${r.status === "open" ? "Mạch hở" : "Mạch kín"} · U = ${dcNumber(r.voltage)} V · R tương đương = ${r.resistance === null ? "∞" : dcNumber(r.resistance)} Ω · I = ${dcNumber(r.current)} A`;
}
