// name, terminals, displayed unit, initial value, minimum and maximum
export const symbols = {
  cell: ["Pin", 2, "V", 1.5],
  battery: ["Bộ pin", 2, "V", 6],
  source: ["Nguồn một chiều", 2, "V", 12],
  resistor: ["Điện trở", 2, "Ω", 100],
  variable: ["Biến trở", 2, "Ω", 50],
  lamp: ["Bóng đèn", 2, "W", 3],
  switch: ["Công tắc", 2],
  ammeter: ["Ampe kế", 2, "A", 0],
  voltmeter: ["Vôn kế", 2, "V", 0],
  capacitor: ["Tụ điện", 2, "µF", 10],
  inductor: ["Cuộn cảm", 2, "mH", 2],
  diode: ["Điốt", 2],
  fuse: ["Cầu chì", 2, "A", 1],
  junction: ["Nút nối", 1],
  ground: ["Nối đất", 1],
  beaker: ["Cốc thủy tinh", 0, "%", 55, 0, 100],
  tube: ["Ống nghiệm", 0, "%", 40, 0, 100],
  flask: ["Bình tam giác", 0, "%", 32, 0, 100],
  thermometer: ["Nhiệt kế", 0, "°C", 25, -10, 110],
  cylinder: ["Ống đong", 0, "mL", 60, 0, 100],
  balance: ["Cân điện tử", 0, "g", 25],
  force: ["Lực kế", 0, "N", 2, 0, 10],
  watch: ["Đồng hồ bấm giây", 0, "s", 10],
  gate: ["Cổng quang", 0],
  pulley: ["Ròng rọc", 0],
  spring: ["Lò xo", 0],
  ruler: ["Thước kẻ", 0],
  lens: ["Thấu kính", 0, "cm", 10],
  mirror: ["Gương phẳng", 0],
  scope: ["Máy hiện sóng", 0],
  compass: ["La bàn", 0, "°", 30, 0, 360],
  magnet: ["Nam châm", 0],
} satisfies Record<
  string,
  [string, number, string?, number?, number?, number?]
>;
export type Kind = keyof typeof symbols;
export const library = (lab: boolean) =>
  (Object.keys(symbols) as Kind[]).filter((k) =>
    lab
      ? !symbols[k][1] ||
        ["battery", "ammeter", "voltmeter", "junction"].includes(k)
      : symbols[k][1],
  );
export type Point = { x: number; y: number };
export type Part = Point & {
  id: number;
  kind: Kind;
  label: string;
  angle: number;
  size: number;
  reading: number;
  closed: boolean;
  color: string;
};
export type Pin = { id: number; index: number };
export type Diagram = { parts: Part[]; wires: { a: Pin; b: Pin }[] };
export function part(
  id: number,
  kind: Kind,
  x: number,
  y: number,
  label = "",
): Part {
  return {
    id,
    kind,
    x,
    y,
    label,
    angle: 0,
    size: 1,
    reading: symbols[kind][3] ?? 0,
    closed: false,
    color: "#47c8cf",
  };
}
export function newDiagram(apparatus: boolean): Diagram {
  if (apparatus)
    return {
      parts: [
        part(1, "beaker", 200, 230, "Cốc nước"),
        part(2, "flask", 400, 230, "Bình tam giác"),
        part(3, "cylinder", 600, 230, "Ống đong"),
      ].map((p) => ({ ...p, size: 1.65 })),
      wires: [],
    };
  return {
    parts: [
      part(1, "battery", 400, 340, "E"),
      part(2, "resistor", 400, 110, "R"),
      { ...part(3, "switch", 160, 220, "K"), angle: 90 },
      { ...part(4, "ammeter", 640, 220, "A"), angle: 90 },
    ],
    wires: [
      [1, 0, 3, 1],
      [3, 0, 2, 0],
      [2, 1, 4, 0],
      [4, 1, 1, 1],
    ].map(([i, j, k, l]) => ({
      a: { id: i, index: j },
      b: { id: k, index: l },
    })),
  };
}
export function limits(kind: Kind) {
  const desc: [string, number, string?, number?, number?, number?] =
    symbols[kind];
  return [desc[4] ?? -1e9, desc[5] ?? 1e9];
}
export function pin(p: Part, index: number) {
  const d = (index ? 1 : -1) * 50 * p.size * (symbols[p.kind][1] === 2 ? 1 : 0),
    a = (p.angle * Math.PI) / 180;
  return {
    x: p.x + d * Math.round(Math.cos(a)),
    y: p.y + d * Math.round(Math.sin(a)),
  };
}
export function path(p: Part, i: number, q: Part, j: number) {
  const a = pin(p, i),
    b = pin(q, j),
    x = (a.x + b.x) / 2,
    y = (a.y + b.y) / 2;
  const vertical = p.angle % 180 !== 0,
    other = q.angle % 180 !== 0;
  const turn =
    vertical === other
      ? vertical
        ? `V${y}H${b.x}`
        : `H${x}V${b.y}`
      : vertical
        ? `V${b.y}`
        : `H${b.x}`;
  return `M${a.x} ${a.y}${turn}L${b.x} ${b.y}`;
}
export function same(a: Pin, b: Pin) {
  return a.id === b.id && a.index === b.index;
}
export function connect(d: Diagram, a: Pin, b: Pin) {
  if (
    a.id === b.id ||
    d.wires.length >= 150 ||
    d.wires.some(
      (w) => (same(w.a, a) && same(w.b, b)) || (same(w.b, a) && same(w.a, b)),
    )
  )
    return d;
  return { ...d, wires: [...d.wires, { a, b }] };
}
export function remove(d: Diagram, id: number) {
  return {
    parts: d.parts.filter((p) => p.id !== id),
    wires: d.wires.filter((w) => w.a.id !== id && w.b.id !== id),
  };
}
export function isDiagram(value: unknown): value is Diagram {
  const d = value as Diagram;
  if (
    !d ||
    !Array.isArray(d.parts) ||
    !Array.isArray(d.wires) ||
    d.parts.length > 80 ||
    d.wires.length > 150
  )
    return false;
  const ids = new Map<number, number>();
  for (const p of d.parts) {
    if (
      !p ||
      typeof p.kind !== "string" ||
      !Object.hasOwn(symbols, p.kind) ||
      !Number.isSafeInteger(p.id) ||
      p.id < 1 ||
      p.id > 1e9 ||
      ids.has(p.id) ||
      ![p.x, p.y, p.size, p.reading].every(Number.isFinite) ||
      p.x < 0 ||
      p.x > 800 ||
      p.y < 0 ||
      p.y > 450 ||
      p.size < 0.5 ||
      p.size > 2 ||
      ![0, 90, 180, 270].includes(p.angle) ||
      typeof p.label !== "string" ||
      p.label.length > 40 ||
      typeof p.closed !== "boolean" ||
      typeof p.color !== "string" ||
      !/^#[a-f0-9]{6}$/i.test(p.color)
    )
      return false;
    const [min, max] = limits(p.kind);
    if (p.reading < min || p.reading > max) return false;
    ids.set(p.id, symbols[p.kind][1]);
  }
  const valid = (p: Pin) =>
    !!p &&
    Number.isInteger(p.index) &&
    p.index >= 0 &&
    p.index < (ids.get(p.id) ?? 0);
  let check: Diagram = { parts: d.parts, wires: [] };
  for (const w of d.wires) {
    if (!w || !valid(w.a) || !valid(w.b)) return false;
    const next = connect(check, w.a, w.b);
    if (check === next) return false;
    check = next;
  }
  return true;
}

export function circuitExample(parallel: boolean): Diagram {
  const parts = [
    part(1, "source", 400, 350, "E"),
    { ...part(2, "resistor", parallel ? 400 : 275, 90, "R₁"), reading: 100 },
    {
      ...part(3, "resistor", parallel ? 400 : 525, parallel ? 215 : 90, "R₂"),
      reading: 200,
    },
    { ...part(4, "junction", 145, 215), angle: 90 },
    { ...part(5, "junction", 655, 215), angle: 90 },
  ];
  const links = [
    [1, 0, 4, 0],
    [1, 1, 5, 0],
    [2, 0, 4, 0],
    [3, 1, 5, 0],
    ...(parallel
      ? [
          [2, 1, 5, 0],
          [3, 0, 4, 0],
        ]
      : [[2, 1, 3, 0]]),
  ];
  return {
    parts,
    wires: links.map(([i, j, k, l]) => ({
      a: { id: i, index: j },
      b: { id: k, index: l },
    })),
  };
}
