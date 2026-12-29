import { fmt } from "../../modules/science/types.ts";
import type { Frame } from "../../modules/science/types.ts";
export default function Graph({
  data: g,
}: {
  data: NonNullable<Frame["graph"]>;
}) {
  const ok = ([a, b]: number[]) => Number.isFinite(a) && Number.isFinite(b);
  const pts = g.points.filter(ok);
  if (!pts.length) return null;
  function axis(i: number, origin: number, size: number) {
    const values = pts.map((p) => p[i]),
      min = Math.min(...values),
      max = Math.max(...values);
    const lo = min === max ? min - 1 : min,
      hi = min === max ? max + 1 : max;
    return {
      lo,
      hi,
      at: (n: number) => origin + (size * (n - lo)) / (hi - lo),
      ticks: Array.from({ length: 5 }, (_, j) => lo + ((hi - lo) * j) / 4),
    };
  }
  const x = axis(0, 100, 630),
    y = axis(1, 174, -139);
  let pen = false;
  const line = g.points
    .map((pt) => {
      if (!ok(pt)) {
        pen = false;
        return "";
      }
      const op = pen ? "L" : "M";
      pen = true;
      return op + x.at(pt[0]) + "," + y.at(pt[1]);
    })
    .join(" ");
  return (
    <svg
      data-plot=""
      role="img"
      aria-label={g.y + " theo " + g.x}
      viewBox="0 0 800 235"
      xmlns="http://www.w3.org/2000/svg"
      fontFamily="Google Sans, sans-serif"
      fontSize="15"
      fill="#29485c"
    >
      <rect width="800" height="235" fill="white" />
      {y.ticks.map((v, i) => (
        <g key={i}>
          <path stroke="#d6e3ec" d={"M100 " + y.at(v) + "h630"} />
          <text x="91" y={y.at(v) + 5} textAnchor="end">
            {fmt(v)}
          </text>
        </g>
      ))}
      {x.ticks.map((v, i) => (
        <g key={i}>
          <path stroke="#d6e3ec" d={"M" + x.at(v) + " 35v139"} />
          <text x={x.at(v)} y="196" textAnchor="middle">
            {fmt(v)}
          </text>
        </g>
      ))}
      <path
        d={
          "M100 " +
          y.at(Math.max(y.lo, Math.min(y.hi, 0))) +
          "h630 M" +
          x.at(Math.max(x.lo, Math.min(x.hi, 0))) +
          " 35v139"
        }
        stroke="#617f90"
        strokeWidth="1.5"
      />
      <text x="100" y="20">
        {g.y}
      </text>
      <text x="414" y="222" textAnchor="middle">
        {g.x}
      </text>
      <path strokeWidth="3" stroke="#08796c" fill="none" d={line} />
      {ok(g.cursor) && (
        <circle
          fill="#c64b18"
          cx={x.at(g.cursor[0])}
          cy={y.at(g.cursor[1])}
          r="5"
        />
      )}
    </svg>
  );
}
