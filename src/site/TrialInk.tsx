import { useRef, useState } from "react";
import type { PointerEvent } from "react";

const colors = [
  ["#28283a", "đen"],
  ["#dc3044", "đỏ"],
  ["#315be6", "xanh dương"],
] as const;
const tools = [
  ["move", "Kéo đỉnh tam giác", "M4 3l6 18 3-8 8-3zM14 14l6 6"],
  [
    "pen",
    "Viết thử",
    "M4 16 16 4a2.85 2.85 0 0 1 4 4L8 20l-5 1zM14 6l4 4M4 16l4 4",
  ],
  ["marker", "Tô sáng", "m16 3-9 9 5 5 9-9M8 13l-4 4 3 3 4-4M3 21h6m-2-9 5 5"],
] as const;
type Tool = (typeof tools)[number][0];
type Stroke = { color: string; path: string; marker: boolean };

function point(e: PointerEvent<SVGSVGElement>) {
  const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(
    e.currentTarget.getScreenCTM()!.inverse(),
  );
  return `${Math.round(x)} ${Math.round(y)}`;
}

export function TrialInk() {
  const [tool, setTool] = useState<Tool>("move");
  const [color, setColor] = useState<string>(colors[0][0]);
  const [ink, setInk] = useState<Stroke[]>([]);
  const active = useRef<number | null>(null);
  return (
    <>
      <svg
        viewBox="0 0 616 462"
        className="trial-ink"
        aria-hidden="true"
        style={{ pointerEvents: tool === "move" ? "none" : "auto" }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0 || active.current !== null) return;
          active.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          const p = point(e);
          setInk((strokes) => [
            ...strokes,
            { color, marker: tool === "marker", path: `M${p}l0.1 0` },
          ]);
        }}
        onPointerMove={(e) => {
          if (active.current !== e.pointerId) return;
          const p = point(e);
          setInk((strokes) => {
            const last = strokes.at(-1);
            if (!last) return strokes;
            return [
              ...strokes.slice(0, -1),
              { ...last, path: `${last.path}L${p}` },
            ];
          });
        }}
        onLostPointerCapture={() => {
          active.current = null;
        }}
      >
        {ink.map(({ color, marker, path }, i) => (
          <path
            key={i}
            d={path}
            stroke={marker ? "#ffd016" : color}
            opacity={marker ? 0.48 : 1}
            strokeWidth={marker ? 19 : 3.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        ))}
      </svg>
      <div
        className="trial-tools"
        role="group"
        aria-label="Viết thử trên hình minh họa"
      >
        {tools.map(([id, label, path]) => (
          <button
            key={id}
            type="button"
            aria-label={label}
            title={label}
            aria-pressed={tool === id}
            onClick={() => setTool(id)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={path} />
            </svg>
          </button>
        ))}
        <i />
        {colors.map(([c, name]) => (
          <button
            type="button"
            className="trial-color"
            aria-label={`Bút ${name}`}
            title={`Bút ${name}`}
            key={c}
            aria-pressed={tool === "pen" && color === c}
            onClick={() => {
              setColor(c);
              setTool("pen");
            }}
          >
            <span style={{ backgroundColor: c }} />
          </button>
        ))}
        <i />
        <button
          type="button"
          title="Hoàn tác nét vẽ"
          aria-label="Hoàn tác nét vẽ"
          disabled={!ink.length}
          onClick={() => setInk(ink.slice(0, -1))}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 5 3 11l6 6M3 11h11q7 0 7 8" />
          </svg>
        </button>
        <button
          type="button"
          title="Xóa các nét vẽ"
          aria-label="Xóa các nét vẽ"
          disabled={!ink.length}
          onClick={() => setInk([])}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 6h18m-12 0V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7" />
          </svg>
        </button>
      </div>
    </>
  );
}
