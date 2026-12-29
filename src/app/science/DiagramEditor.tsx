import {
  solveCircuit,
  dcNumber,
  meter,
} from "../../modules/science/circuit.ts";
import CircuitResults from "./CircuitResults.tsx";
import { useMemo, useRef, useState, type PointerEvent } from "react";
import {
  circuitExample,
  connect,
  library,
  limits,
  part,
  path,
  pin,
  remove,
  same,
  symbols,
  type Diagram,
  type Part,
  type Pin,
  type Kind,
  type Point,
} from "../../modules/science/diagram.ts";
import "./DiagramEditor.css";

const strokes: Partial<Record<Kind, string>> = {
  cell: "M-50 0H-6M-6 -24V24M6 -11V11M6 0H50M-28 -14h10m-5 -5v10M18 -14h10",
  battery:
    "M-50 0H-14M-14 -22V22M-5 -11V11M5 -22V22M14 -11V11M14 0H50M-33 -14h10m-5 -5v10M23 -14h10",
  resistor: "M-50 0H-28V-11H28V11H-28V0M28 0H50",
  variable:
    "M-50 0H-28V-11H28V11H-28V0M28 0H50M-27 25L27 -25l-4 13m4 -13l-14 3",
  lamp: "M-50 0H-23M23 0H50M-16 -16L16 16M-16 16L16 -16",
  source: "M-50 0H-23M23 0H50M-16 0h10m-5 -5v10M6 0h10",
  capacitor: "M-50 0H-6M-6 -22V22M6 -22V22M6 0H50",
  inductor:
    "M-50 0H-32a8 10 0 0 1 16 0a8 10 0 0 1 16 0a8 10 0 0 1 16 0a8 10 0 0 1 16 0H50",
  diode: "M-50 0H-15V-17L15 0 -15 17V0M15 -17V17M15 0H50",
  fuse: "M-50 0H50M-25 -9H25V9H-25Z",
  ground: "M0 0V19M-19 19H19M-12 26H12M-5 33H5",
  mirror:
    "M-38 0H38M-35 0l-7 10M-20 0l-7 10M-5 0l-7 10M10 0l-7 10M25 0l-7 10M40 0l-7 10",
  spring: "M0 -51v10l-14 5 28 9-28 9 28 9-28 9 28 9-28 9 28 9-28 9 14 5v10",
  lens: "M0 -49Q30 0 0 49Q-30 0 0 -49Z",
};
const vessels = {
  beaker: "M-34 -42H29V38Q29 45 22 45H-22Q-29 45 -29 38V-35Z",
  tube: "M-12 -46H12V34a12 12 0 0 1 -24 0Z",
  flask: "M-10 -48H10V-13L35 35Q39 45 29 45H-29Q-39 45 -35 35L-10 -13Z",
  cylinder: "M-14 -46H14V40H-14Z",
};
function SymbolArt({ p }: { p: Part }) {
  const { kind: k, reading: r } = p,
    ink = "#193549",
    sky = "#d9f5fa",
    red = "#dc5341";
  const disc = (radius: number) => <circle r={radius} fill="white" />;
  const text = (s: string, y = 6, size = 18) => (
    <text y={y} fontSize={size} fill={ink} stroke="none" fontWeight="bold">
      {s}
    </text>
  );
  const marks = (n: number, x: number, y: number, dy: number) =>
    Array.from({ length: n }, (_, i) => (
      <path
        key={i}
        strokeWidth="1.4"
        d={`M${x} ${y + i * dy}h${i % 5 ? 5 : 10}`}
      />
    ));
  if (k === "beaker" || k === "tube" || k === "flask" || k === "cylinder") {
    const shape = vessels[k],
      id = `liquid-${p.id}`;
    return (
      <>
        <clipPath id={id}>
          <path d={shape} />
        </clipPath>
        <path fill="#eefaff" d={shape} />
        <rect
          clipPath={`url(#${id})`}
          x={-40}
          y={(k === "cylinder" ? 40 : 46) - 0.86 * r}
          width={80}
          height={90}
          stroke="none"
          fill={p.color}
        />
        <path d={shape} />
        {k === "cylinder" ? (
          <>
            <path d="M-23 44H23" strokeWidth={6} />
            {marks(11, 3, -46, 8.6)}
          </>
        ) : k === "beaker" ? (
          marks(7, 17, -30, 10)
        ) : (
          <path d="M-15 -46H15" />
        )}
      </>
    );
  }
  switch (k) {
    case "switch":
      return (
        <>
          <path
            d={"M-50 0H-22M22 0H50M-22 0L" + (p.closed ? "22 0" : "16 -22")}
          />
          <circle cx={-22} r={4} fill="white" />
          <circle cx={22} r={4} fill="white" />
        </>
      );
    case "junction":
      return <circle r={7} fill={ink} />;
    case "ammeter":
    case "voltmeter":
      return (
        <>
          <path d="M-50 0H50" />
          {disc(23)}
          <g transform={`rotate(${-p.angle})`}>
            {text(k === "ammeter" ? "A" : "V", 8, 24)}
          </g>
        </>
      );
    case "thermometer":
      return (
        <>
          <rect x={-7} y={-48} width={14} height={88} fill="white" rx={7} />
          <circle cy={39} r={11} fill={red} />
          <path stroke={red} strokeWidth={6} d={`M0 35V${25 - r * 0.6}`} />
          {marks(13, 9, -41, 6)}
        </>
      );
    case "balance":
      return (
        <>
          <path fill={sky} d="M-33 0H33L43 31H-43Z" />
          <path strokeWidth={6} d="M0 0V-12M-36 -12H36" />
          {text(`${r} g`, 21, 12)}
        </>
      );
    case "force":
      return (
        <>
          <path d="M0 -40v-8a5 5 0 1 0 -5 -5M0 23V42a6 6 0 1 1 -6 6" />
          <rect x={-14} y={-40} width={28} height={65} fill={sky} />
          {marks(11, -12, -33, 5)}
          <path stroke={red} d={`M-10 ${-33 + 5 * r}h20`} />
        </>
      );
    case "watch":
      return (
        <>
          <path d="M0 -33V-44M-8 -44H8M23 -24l8 -8" />
          {disc(33)}
          {text(`${r} s`, 5, 14)}
        </>
      );
    case "gate":
      return (
        <>
          <path fill={sky} d="M-35 -31H-20V20H20V-31H35V35H-35Z" />
          <path strokeDasharray="4 4" stroke={red} d="M-20 -20H20" />
        </>
      );
    case "pulley":
      return (
        <>
          <path d="M-32 47V0a32 32 0 0 1 64 0V47" />
          {disc(27)}
          <path d="M0 0V-49" />
          {disc(5)}
        </>
      );
    case "ruler":
      return (
        <>
          <rect x={-50} y={-12} width={100} height={24} fill="#ffecbd" />
          <g transform="rotate(90)">{marks(21, -12, -50, 5)}</g>
        </>
      );
    case "scope":
      return (
        <>
          <rect x={-48} y={-30} width={96} height={60} rx={5} fill={sky} />
          <rect x={-42} y={-23} width={62} height={46} fill={ink} />
          <path stroke="#48eab4" d="M-41 0q15 -35 30 0t30 0" />
          <circle cx={34} cy={-12} r={6} />
          <circle cx={34} cy={12} r={6} />
        </>
      );
    case "compass":
      return (
        <>
          {disc(38)}
          <g transform={`rotate(${r})`} stroke="none">
            <path d="M0 -31L7 0H-7Z" fill={red} />
            <path d="M0 31L7 0H-7Z" fill={ink} />
          </g>
          {text("N", -42, 13)}
        </>
      );
    case "magnet":
      return (
        <>
          <rect x={-48} y={-15} width={96} height={30} fill="#8dc8ff" />
          <path d="M-48 -15H0V15H-48Z" fill="#ff988a" />
          {text("N       S")}
        </>
      );
    default:
      return (
        <>
          {["lamp", "source"].includes(k) && disc(23)}
          <path d={strokes[k]} fill={k === "lens" ? sky : "none"} />
        </>
      );
  }
}
function bounded(p: Part) {
  const r = (p.kind === "junction" ? 9 : 52) * p.size;
  return {
    ...p,
    x: Math.max(r, Math.min(800 - r, p.x)),
    y: Math.max(
      r,
      Math.min(450 - r - (p.label || symbols[p.kind][2] ? 23 : 0), p.y),
    ),
  };
}
export default function DiagramEditor({
  value,
  onChange,
  apparatus,
}: {
  value: Diagram;
  onChange: (d: Diagram) => void;
  apparatus: boolean;
}) {
  const [selection, select] = useState(value.parts[0]?.id ?? 0),
    [wire, setWire] = useState(-1),
    [start, setStart] = useState<Pin>(),
    [kind, setKind] = useState<Kind>(apparatus ? "tube" : "resistor");
  const [draft, setDraft] = useState<Part>();
  const drag = useRef<(Point & { id: number }) | null>(null);
  const before = useRef<Diagram[]>([]),
    after = useRef<Diagram[]>([]);
  const parts = value.parts.map((p) => (p.id === draft?.id ? draft : p)),
    active = parts.find((p) => p.id === selection);
  const result = useMemo(
    () => (apparatus ? undefined : solveCircuit(value)),
    [apparatus, value],
  );
  const unit =
    active && (apparatus || !meter(active)) && symbols[active.kind][2];
  function save(d: Diagram) {
    if (d === value) return;
    before.current = [...before.current.slice(-59), value];
    after.current = [];
    onChange(d);
  }
  function choose(id: number, line = -1) {
    select(id);
    setWire(line);
    setStart(undefined);
  }
  function history(redo: boolean) {
    const next = (redo ? after : before).current.pop();
    if (next) {
      (redo ? before : after).current.push(value);
      choose(0);
      onChange(next);
    }
  }
  function update(p: Part, patch: Partial<Part>) {
    save({
      ...value,
      parts: value.parts.map((item) =>
        item.id === p.id ? bounded({ ...item, ...patch }) : item,
      ),
    });
  }
  function add() {
    let id = 1;
    while (parts.some((p) => p.id === id)) id++;
    const spots = Array.from({ length: 18 }, (_, i) =>
      part(id, kind, 100 + (i % 6) * 120, 85 + Math.floor(i / 6) * 130),
    );
    const p =
      spots.find((s) =>
        parts.every((q) => Math.hypot(s.x - q.x, s.y - q.y) > 105),
      ) ?? part(id, kind, 400, 225);
    choose(id);
    save({ ...value, parts: [...value.parts, p] });
  }
  function terminal(end: Pin) {
    if (start) {
      save(connect(value, start, end));
      choose(end.id);
    } else {
      choose(end.id);
      setStart(end);
    }
  }
  function point(e: PointerEvent<SVGSVGElement | SVGGElement>) {
    const svg = e.currentTarget.ownerSVGElement ?? e.currentTarget;
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.getScreenCTM()!.inverse(),
    );
  }
  function finish() {
    if (draft && drag.current) update(draft, {});
    drag.current = null;
    setDraft(undefined);
  }
  return (
    <div className={apparatus ? "s14-diagram" : "s14-diagram dc-workspace"}>
      <div>
        <div className="diagram-bar">
          <select
            aria-label={apparatus ? "Chọn dụng cụ" : "Chọn linh kiện"}
            value={kind}
            onChange={(e) => setKind(e.target.value as Kind)}
          >
            {library(apparatus).map((k) => (
              <option key={k} value={k}>
                {symbols[k][0]}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="diagram-add"
            disabled={parts.length >= 80}
            onClick={add}
          >
            + Thêm
          </button>
          <button
            type="button"
            disabled={!before.current.length}
            onClick={() => history(false)}
          >
            Hoàn tác
          </button>
          <button
            type="button"
            disabled={!after.current.length}
            onClick={() => history(true)}
          >
            Làm lại
          </button>
          <button
            type="button"
            disabled={!parts.length}
            onClick={() => {
              choose(0);
              save({ parts: [], wires: [] });
            }}
          >
            Xóa hết
          </button>
          {!apparatus &&
            [false, true].map((parallel) => (
              <button
                key={String(parallel)}
                type="button"
                onClick={() => {
                  choose(1);
                  save(circuitExample(parallel));
                }}
              >
                {parallel ? "Mẫu song song" : "Mẫu nối tiếp"}
              </button>
            ))}{" "}
        </div>
        <svg
          data-scene="diagram"
          viewBox="0 0 800 450"
          aria-label={apparatus ? "Sơ đồ dụng cụ" : "Sơ đồ mạch điện"}
          fontFamily="Google Sans, sans-serif"
          textAnchor="middle"
          fill="none"
          stroke="#193549"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const original = value.parts.find((p) => p.id === d.id);
            if (!original) return;
            const pos = point(e);
            setDraft(
              bounded({
                ...original,
                x: Math.round((pos.x - d.x) / 5) * 5,
                y: Math.round((pos.y - d.y) / 5) * 5,
              }),
            );
          }}
          onPointerUp={finish}
          onPointerCancel={() => {
            drag.current = null;
            setDraft(undefined);
          }}
        >
          <rect
            width={800}
            height={450}
            stroke="none"
            fill="white"
            onClick={() => choose(0)}
          />
          {value.wires.map(({ a, b }, i) => {
            const line = path(
              parts.find((p) => p.id === a.id)!,
              a.index,
              parts.find((p) => p.id === b.id)!,
              b.index,
            );
            return (
              <g
                key={i}
                role="button"
                aria-label={`Dây ${i + 1}`}
                aria-pressed={i === wire}
                tabIndex={0}
                onClick={() => choose(0, i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    choose(0, i);
                  }
                }}
              >
                <path d={line} stroke="transparent" strokeWidth={16} />
                <path d={line} stroke="#156e74" />
              </g>
            );
          })}
          {parts.map((p) => {
            const name = symbols[p.kind][0],
              u = symbols[p.kind][2],
              branch =
                result && "branches" in result
                  ? result.branches.find((b) => b.part.id === p.id)
                  : undefined,
              reading =
                !apparatus && meter(p)
                  ? p.kind === "ammeter"
                    ? branch?.current
                    : branch?.voltage
                  : p.reading,
              caption = [
                p.label,
                u &&
                  (reading == null
                    ? "—"
                    : `${apparatus ? reading : dcNumber(meter(p) ? Math.abs(reading) : reading)} ${u}`),
              ]
                .filter(Boolean)
                .join(" · ");
            return (
              <g key={p.id} transform={`translate(${p.x} ${p.y})`}>
                <g
                  role="button"
                  tabIndex={0}
                  aria-pressed={selection === p.id}
                  aria-label={`${name} ${p.id}`}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    choose(p.id);
                    const v = point(e);
                    drag.current = { x: v.x - p.x, y: v.y - p.y, id: p.id };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onKeyDown={(e) => {
                    const step: Record<string, number[]> = {
                      ArrowUp: [0, -5],
                      ArrowDown: [0, 5],
                      ArrowLeft: [-5, 0],
                      ArrowRight: [5, 0],
                    };
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      choose(p.id);
                    } else if (step[e.key]) {
                      e.preventDefault();
                      choose(p.id);
                      const [x, y] = step[e.key];
                      update(p, { x: p.x + x, y: p.y + y });
                    }
                  }}
                >
                  <g transform={`rotate(${p.angle}) scale(${p.size})`}>
                    <rect
                      x={-50}
                      y={-50}
                      width={100}
                      height={100}
                      fill="transparent"
                      stroke="none"
                    />
                    <SymbolArt p={p} />
                  </g>
                  {caption && (
                    <text
                      stroke="none"
                      fill="#193549"
                      fontSize={17}
                      y={
                        p.size *
                          (symbols[p.kind][1] === 2 && p.angle % 180 === 0
                            ? 30
                            : 51) +
                        18
                      }
                    >
                      {caption}
                    </text>
                  )}
                </g>
                {Array.from({ length: symbols[p.kind][1] }, (_, index) => {
                  const end = { id: p.id, index },
                    pos = pin(p, index);
                  return (
                    <g
                      key={index}
                      transform={`translate(${pos.x - p.x} ${pos.y - p.y})`}
                      role="button"
                      aria-label={`Chân ${index + 1} của ${name} ${p.id}`}
                      aria-pressed={!!start && same(start, end)}
                      tabIndex={0}
                      onClick={() => terminal(end)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          terminal(end);
                        }
                      }}
                    >
                      <circle r={13} fill="transparent" stroke="none" />
                      <circle
                        r={p.kind === "junction" ? 6 : 4}
                        stroke="#126967"
                        fill={p.kind === "junction" ? "#126967" : "white"}
                      />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
        <div className="diagram-bar">
          {active && (
            <>
              <strong>{symbols[active.kind][0]}</strong>
              <label>
                Nhãn{" "}
                <input
                  type="text"
                  maxLength={40}
                  value={active.label}
                  onChange={(e) => update(active, { label: e.target.value })}
                />
              </label>
              {unit && (
                <label>
                  Giá trị ({unit}){" "}
                  <input
                    type="number"
                    step="any"
                    min={limits(active.kind)[0]}
                    max={limits(active.kind)[1]}
                    value={active.reading}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v) && e.target.validity.valid)
                        update(active, { reading: v });
                    }}
                  />
                </label>
              )}
              {active.kind === "switch" && (
                <button
                  type="button"
                  onClick={() => update(active, { closed: !active.closed })}
                >
                  {active.closed ? "Mở mạch" : "Đóng mạch"}
                </button>
              )}
              {(unit === "%" || unit === "mL") && (
                <label>
                  Màu{" "}
                  <input
                    type="color"
                    value={active.color}
                    onChange={(e) => update(active, { color: e.target.value })}
                  />
                </label>
              )}
              <button
                type="button"
                onClick={() =>
                  update(active, { angle: (active.angle + 90) % 360 })
                }
              >
                Xoay 90°
              </button>
              <label>
                Cỡ{" "}
                <input
                  type="range"
                  min={0.5}
                  max={2}
                  step={0.05}
                  value={active.size}
                  onChange={(e) =>
                    update(active, { size: Number(e.target.value) })
                  }
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  save(remove(value, active.id));
                  choose(0);
                }}
              >
                Xóa
              </button>
            </>
          )}
          {wire >= 0 && (
            <button
              type="button"
              onClick={() => {
                save({
                  ...value,
                  wires: value.wires.filter((_, i) => i !== wire),
                });
                choose(0);
              }}
            >
              Xóa dây {wire + 1}
            </button>
          )}
        </div>
        <small role="status">
          {start
            ? "Chọn chân tiếp theo để nối dây. Chạm nền để hủy."
            : "Kéo để di chuyển. Chọn hai chân tròn để nối dây."}{" "}
          {apparatus && "Sơ đồ minh họa, số liệu do bạn nhập."}
        </small>
      </div>
      {result && <CircuitResults result={result} select={choose} />}
    </div>
  );
}
