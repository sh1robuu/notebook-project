import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { TLShapeId } from "tldraw";
import { CellAtlas } from "./CellAtlas.tsx";
import { PeriodicTable } from "./PeriodicTable.tsx";
import { circuitSummary, solveCircuit } from "../../modules/science/circuit.ts";
import { CatalogIcon } from "./CatalogIcon.tsx";
import type { BoardEngine } from "../../modules/board/engine.ts";
import { checkpoint } from "../../modules/science/checkpoint.ts";
import type { Checkpoint } from "../../modules/science/checkpoint.ts";
import { newDiagram } from "../../modules/science/diagram.ts";
import { insertScience } from "../../modules/science/board.ts";
import { dynamics } from "../../modules/science/dynamics/index.ts";
import { optics } from "../../modules/science/optics/index.ts";
import {
  defaults,
  invalid,
  elapsed,
  fmt,
  home,
} from "../../modules/science/types.ts";
import type { Values } from "../../modules/science/types.ts";
import { References, constantValues } from "./References.tsx";
import Stage from "./Stage.tsx";
import Measurements from "./Measurements.tsx";
import Graph from "./Graph.tsx";
import DiagramEditor from "./DiagramEditor.tsx";
import { capture } from "./capture.ts";
import "./studio.css";
const models = [...dynamics, ...optics];
const subjects = [
  "Tất cả",
  "Vật lí",
  "Toán học",
  "Hóa học",
  "Sinh học",
  "Yêu thích",
  "Gần đây",
];
const tools = [
  {
    id: "periodic",
    title: "Bảng tuần hoàn",
    group: "Hóa học",
    detail: "Tra 118 nguyên tố theo tên, kí hiệu hoặc số hiệu nguyên tử.",
    subjects: [3],
  },
  {
    id: "cell-atlas",
    title: "Cấu tạo tế bào",
    group: "Sinh học",
    detail: "So sánh tế bào động vật và thực vật. Ẩn tên để tự kiểm tra.",
    subjects: [4],
  },
  ...models.map((m) => ({
    id: m.id,
    title: m.title,
    group: m.group,
    subjects: [1, ...(m.id === "gas" ? [3] : [])],
    detail: m.objective,
  })),
  {
    id: "circuit",
    title: "Sơ đồ mạch điện",
    group: "Điện học",
    subjects: [1],
    detail:
      "Nối mạch điện một chiều, tính điện trở, dòng điện và hiệu điện thế.",
  },
  {
    id: "apparatus",
    title: "Dụng cụ thí nghiệm",
    group: "Phòng thí nghiệm",
    subjects: [1, 3, 4],
    detail: "Sắp xếp và ghi nhãn bộ dụng cụ.",
  },
  {
    id: "constants",
    title: "Hằng số vật lí",
    group: "Tra cứu",
    subjects: [1, 3],
    detail: "Chọn giá trị SI và số làm tròn để chèn vào bài.",
  },
  {
    id: "math",
    title: "Đồ thị hàm số",
    group: "Đại số",
    subjects: [2],
    detail: "Mở công cụ đồ thị của bảng.",
  },
];
const key = "noteboard.science.preferences.1";
const known = (id: unknown) => tools.some((t) => t.id === id);
function prefs(): { subject: number; favorites: string[]; recent: string[] } {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      Number.isInteger(v?.subject) &&
      subjects[v.subject] &&
      Array.isArray(v.favorites) &&
      Array.isArray(v.recent)
    )
      return {
        subject: v.subject,
        favorites: v.favorites.filter(known),
        recent: v.recent.filter(known).slice(0, 6),
      };
  } catch {}
  return { subject: 0, favorites: [], recent: [] };
}
function valid(v: unknown): v is Checkpoint {
  if (!checkpoint(v) || !known(v.id) || v.id === "math") return false;
  const m = models.find((m) => m.id === v.id);
  if (m)
    return [v, ...(v.samples ?? [])].every(
      ({ p, time }) => !invalid(m, p) && time <= m.duration(p),
    );
  if (v.id === "cell-atlas") return true;
  if (v.id === "periodic") return false;
  if (v.id === "constants")
    return (
      Object.keys(v.p).length === 6 &&
      Object.keys(constantValues).every((k) => [0, 1].includes(v.p[k])) &&
      Object.values(v.p).some(Boolean)
    );
  return !Object.keys(v.p).length;
}
function initial(id: string): Checkpoint {
  const model = models.find((m) => m.id === id);
  return {
    version: 1,
    id,
    p:
      id === "cell-atlas"
        ? { plant: 1, index: 1, mask: 0 }
        : model
          ? defaults(model)
          : id === "constants"
            ? constantValues
            : {},
    time: 0,
    speed: 1,
    view: home,
    graph: true,
    notes: { question: "", explanation: "", yes: 0, no: 0 },
    ...(["circuit", "apparatus"].includes(id)
      ? { diagram: newDiagram(id === "apparatus") }
      : {}),
  };
}
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll("đ", "d");
export default function Studio({
  engine,
  request,
  close,
}: {
  engine: BoardEngine;
  request: { scope: string; id?: TLShapeId; state?: unknown };
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    body = useRef<HTMLDivElement>(null),
    [pref, prefer] = useState(prefs),
    [search, query] = useState(""),
    [state, set] = useState<Checkpoint | undefined>(() =>
      valid(request.state) ? request.state : undefined,
    ),
    [playing, play] = useState(false),
    [busy, wait] = useState(false),
    [error, report] = useState(""),
    [draft, change] = useState<Values>(state?.p ?? {}),
    [prediction, predict] = useState(false);
  const model = models.find((m) => m.id === state?.id),
    tool = tools.find((t) => t.id === state?.id),
    duration = model && state ? model.duration(state.p) : 0,
    problem = model ? invalid(model, draft) : "",
    speed = state?.speed ?? 1,
    time = state?.time ?? 0,
    frame = model && state ? model.solve(state.p, time) : null;
  const patch = (v: Partial<Checkpoint>) => set((s) => s && { ...s, ...v });
  const seek = (time: number) => {
    play(false);
    patch({ time: Math.max(0, Math.min(duration, time)) });
  };
  const toggle = () => {
    if (!duration || problem) return;
    if (time >= duration) patch({ time: 0 });
    play(!playing);
  };
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(pref));
    } catch {}
  }, [pref]);
  useEffect(() => {
    if (!playing || !duration) return;
    const base = performance.now(),
      start = time;
    let token = 0;
    function tick(now: number) {
      const t = elapsed(start, now - base, speed, duration);
      patch({ time: t });
      if (t < duration) token = requestAnimationFrame(tick);
      else play(false);
    }
    function visibility() {
      if (document.hidden) play(false);
    }
    document.addEventListener("visibilitychange", visibility);
    token = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(token);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [playing, speed, duration, state?.id]);
  const open = (id: string) => {
    prefer({
      ...pref,
      recent: [id, ...pref.recent.filter((i) => i !== id)].slice(0, 6),
    });
    if (id === "math") {
      close();
      engine.editing.openMath("graph");
      return;
    }
    const s = initial(id);
    set(s);
    change(s.p);
    report("");
    predict(false);
    play(
      !!models.find((m) => m.id === id)?.duration(s.p) &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
    requestAnimationFrame(() =>
      dialog.current?.querySelector<HTMLElement>("h2")?.focus(),
    );
  };
  const setParameters = (p: Values) => {
    play(false);
    if (model?.id === "motion" && p.mode === 5 && draft.mode !== 5 && p.a >= 0)
      p = { ...p, a: -1 };
    change(p);
    if (model && invalid(model, p)) return;
    patch({ p, time: 0 });
  };
  const measurements = frame?.readings
    .map((r) => r.label + " " + fmt(r.value) + " " + r.unit)
    .join("   ·   ");
  async function save(flat: boolean) {
    if (!state || !tool || !body.current || busy || problem) return;
    flushSync(() => {
      play(false);
      wait(true);
      report("");
    });
    try {
      const file = await capture(
        body.current,
        tool.title + (duration ? "    t = " + fmt(time) + " s" : ""),
        state.id === "circuit" && state.diagram
          ? circuitSummary(solveCircuit(state.diagram))
          : state.id === "cell-atlas"
            ? (state.p.plant ? "Tế bào lá cây" : "Tế bào động vật") +
              " · Sơ đồ minh họa, không theo tỉ lệ thực."
            : measurements || tool.detail,
        state.view.contrast,
      );
      await insertScience(
        engine,
        request.scope,
        tool.title,
        file,
        flat ? undefined : state,
        flat ? undefined : request.id,
      );
      close();
    } catch (e) {
      report(e instanceof Error ? e.message : "Không thể lưu hình.");
    } finally {
      wait(false);
    }
  }
  const catalog = tools.filter(
    (t) =>
      (pref.subject === 0 ||
        t.subjects.includes(pref.subject) ||
        (pref.subject === 5 && pref.favorites.includes(t.id)) ||
        (pref.subject === 6 && pref.recent.includes(t.id))) &&
      fold([t.title, t.group, t.detail].join(" ")).includes(
        fold(search.trim()),
      ),
  );
  if (pref.subject === 6)
    catalog.sort(
      (a, b) => pref.recent.indexOf(a.id) - pref.recent.indexOf(b.id),
    );
  return (
    <dialog
      ref={dialog}
      className="science-room"
      aria-labelledby="sc-heading"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (
          e.code === "Space" &&
          !(e.target as HTMLElement).closest(
            'input,select,textarea,button,summary,[role="button"]',
          )
        ) {
          e.preventDefault();
          toggle();
        }
      }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <header>
        <div>
          {state && !request.id && (
            <button
              onClick={() => {
                play(false);
                set(undefined);
                report("");
              }}
              disabled={busy}
            >
              ‹ Danh mục
            </button>
          )}
          <h2 id="sc-heading" tabIndex={-1}>
            {tool?.title ?? "Phòng khoa học"}
          </h2>
        </div>
        <button
          aria-label="Đóng phòng khoa học"
          onClick={close}
          disabled={busy}
        >
          ×
        </button>
      </header>
      {!state ? (
        request.id ? (
          <p role="alert">
            Không hỗ trợ phiên bản hoặc thông số này. Hình đã lưu vẫn được giữ
            trên bảng.
          </p>
        ) : (
          <div className="sc-library">
            <div className="sc-filters">
              <label className="sc-search">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <circle cx="10" cy="10" r="7" />
                  <path d="m15 15 6 6" />
                </svg>{" "}
                <input
                  type="search"
                  aria-label="Tìm công cụ"
                  placeholder="Tìm thí nghiệm, dụng cụ…"
                  value={search}
                  onChange={(e) => query(e.target.value)}
                />
              </label>
              <div
                className="sc-subjects"
                role="group"
                aria-label="Lọc công cụ"
              >
                {subjects.map((s, i) => (
                  <button
                    key={s}
                    aria-pressed={pref.subject === i}
                    onClick={() => prefer({ ...pref, subject: i })}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div className="sc-catalog">
              {catalog.map((t) => {
                const starred = pref.favorites.includes(t.id);
                return (
                  <div key={t.id}>
                    <button
                      className="sc-item"
                      data-tool={t.id}
                      onClick={() => open(t.id)}
                    >
                      <CatalogIcon id={t.id} /> <small>{t.group}</small>
                      <strong>{t.title}</strong>
                      <span>{t.detail}</span>
                    </button>
                    <button
                      className="sc-star"
                      aria-pressed={starred}
                      aria-label={"Yêu thích " + t.title}
                      onClick={() =>
                        prefer({
                          ...pref,
                          favorites: starred
                            ? pref.favorites.filter((i) => i !== t.id)
                            : [...pref.favorites, t.id],
                        })
                      }
                    >
                      <svg
                        aria-hidden="true"
                        width="19"
                        height="19"
                        viewBox="0 0 24 24"
                        fill={starred ? "currentColor" : "none"}
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                      >
                        <path d="m12 2 3 6.4 7 1-5 5 .95 7L12 18l-6 3.4 1-7-5-5 7-1Z" />
                      </svg>
                    </button>
                  </div>
                );
              })}
            </div>
            {!catalog.length && (
              <div className="sc-empty" role="status">
                <p>
                  {search.trim()
                    ? "Không tìm thấy công cụ nào. Thử từ khóa khác hoặc bỏ bộ lọc."
                    : pref.subject === 5
                      ? "Bạn chưa có mục yêu thích. Chọn ngôi sao trên thẻ để lưu công cụ."
                      : "Bạn chưa mở công cụ nào gần đây."}
                </p>
                <button
                  onClick={() => {
                    query("");
                    prefer({ ...pref, subject: 0 });
                  }}
                >
                  Xem tất cả công cụ
                </button>
              </div>
            )}
          </div>
        )
      ) : (
        <>
          <div
            ref={body}
            className={"sc-body" + (model ? " sc-model" : "")}
            key={state.id}
          >
            {state.id === "periodic" ? (
              <PeriodicTable
                onInsert={(text) => {
                  if (engine.editing.insertReference(text, request.scope))
                    close();
                  else
                    report(
                      "Không chèn được nguyên tố. Hãy kiểm tra trang đang mở.",
                    );
                }}
              />
            ) : state.id === "cell-atlas" ? (
              <CellAtlas p={state.p} set={setParameters} />
            ) : model && frame ? (
              <>
                <main>
                  <Stage
                    model={model}
                    p={state.p}
                    time={time}
                    view={state.view}
                    setView={(view) => patch({ view })}
                  />
                  {!!duration && (
                    <div className="sc-transport">
                      <button
                        className="sc-primary"
                        onClick={toggle}
                        disabled={!!problem}
                      >
                        {playing ? "Dừng" : "Chạy"}
                      </button>
                      <button
                        aria-label="Đặt lại thời gian"
                        onClick={() => seek(0)}
                      >
                        ↺
                      </button>
                      <button
                        aria-label="Lùi 0,1 giây"
                        onClick={() => seek(time - 0.1)}
                      >
                        −
                      </button>
                      <input
                        aria-label="Thời gian mô phỏng"
                        type="range"
                        min={0}
                        max={duration}
                        step="any"
                        value={time}
                        onChange={(e) => seek(+e.target.value)}
                      />
                      <button
                        aria-label="Tiến 0,1 giây"
                        onClick={() => seek(time + 0.1)}
                      >
                        +
                      </button>
                      <output>{time.toFixed(2)} s</output>
                      <select
                        aria-label="Tốc độ phát"
                        value={speed}
                        onChange={(e) => patch({ speed: +e.target.value })}
                      >
                        {[0.5, 1, 2].map((n) => (
                          <option key={n} value={n}>
                            {n}×
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="sc-readings">
                    {frame.readings.map((r, i) => (
                      <div key={i}>
                        <span>{r.label}</span>
                        <b>
                          {fmt(r.value)} {r.unit}
                        </b>
                      </div>
                    ))}
                  </div>
                  <Measurements
                    model={model}
                    samples={state.samples ?? []}
                    blocked={busy || !!problem}
                    record={() => {
                      play(false);
                      patch({
                        samples: [
                          ...(state.samples ?? []),
                          { p: state.p, time },
                        ],
                      });
                    }}
                    restore={({ p, time }) => {
                      play(false);
                      change(p);
                      patch({ p, time });
                    }}
                    remove={(index) =>
                      patch({
                        samples: state.samples?.filter((_, i) => i !== index),
                      })
                    }
                  />
                  {frame.graph && state.graph && <Graph data={frame.graph} />}
                </main>
                <aside>
                  <p>{model.objective}</p>
                  <div className="sc-params">
                    {model.fields.map((f) => (
                      <label key={f.key}>
                        <span>
                          {f.label} {f.unit && "(" + f.unit + ")"}
                        </span>
                        {f.options ? (
                          <select
                            data-param={f.key}
                            value={draft[f.key]}
                            onChange={(e) =>
                              setParameters({
                                ...draft,
                                [f.key]: +e.target.value,
                              })
                            }
                          >
                            {f.options.map((o, i) => (
                              <option value={i + f.min} key={o}>
                                {o}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <>
                            <input
                              aria-label={f.label}
                              data-param={f.key}
                              type="number"
                              min={f.min}
                              max={f.max}
                              step={f.step}
                              value={
                                Number.isFinite(draft[f.key])
                                  ? draft[f.key]
                                  : ""
                              }
                              onChange={(e) =>
                                setParameters({
                                  ...draft,
                                  [f.key]: e.target.valueAsNumber,
                                })
                              }
                            />
                            <input
                              type="range"
                              min={f.min}
                              max={f.max}
                              step={f.step}
                              aria-label={"Điều chỉnh " + f.label}
                              value={
                                Number.isFinite(draft[f.key])
                                  ? draft[f.key]
                                  : f.initial
                              }
                              onChange={(e) =>
                                setParameters({
                                  ...draft,
                                  [f.key]: +e.target.value,
                                })
                              }
                            />
                          </>
                        )}
                      </label>
                    ))}
                  </div>
                  {problem && (
                    <p role="alert">
                      {problem} Hình giữ giá trị hợp lệ gần nhất.
                    </p>
                  )}
                  {frame.graph && (
                    <label>
                      <input
                        type="checkbox"
                        checked={state.graph}
                        onChange={(e) => patch({ graph: e.target.checked })}
                      />{" "}
                      Hiện đồ thị
                    </label>
                  )}
                  <p className="sc-formula">{model.formula}</p>
                  <p>{model.assumptions}</p>
                  <button
                    aria-expanded={prediction}
                    onClick={() => {
                      play(false);
                      predict(!prediction);
                    }}
                  >
                    Dự đoán · Quan sát · Giải thích
                  </button>
                  {prediction && (
                    <div className="sc-predict">
                      <label>
                        Câu hỏi dự đoán
                        <textarea
                          maxLength={500}
                          value={state.notes.question}
                          onChange={(e) =>
                            patch({
                              notes: {
                                ...state.notes,
                                question: e.target.value,
                              },
                            })
                          }
                        />
                      </label>
                      <p>
                        Ghi phiếu giơ tay tại lớp. Chạy thí nghiệm để kiểm tra.
                      </p>
                      {(["yes", "no"] as const).map((k, i) => (
                        <button
                          key={k}
                          onClick={() =>
                            patch({
                              notes: {
                                ...state.notes,
                                [k]: Math.min(9999, state.notes[k] + 1),
                              },
                            })
                          }
                        >
                          {i ? "Không" : "Có"} · {state.notes[k]}
                        </button>
                      ))}
                      <button
                        onClick={() =>
                          patch({ notes: { ...state.notes, yes: 0, no: 0 } })
                        }
                      >
                        Xóa phiếu
                      </button>
                      <label>
                        Giải thích
                        <textarea
                          maxLength={500}
                          value={state.notes.explanation}
                          onChange={(e) =>
                            patch({
                              notes: {
                                ...state.notes,
                                explanation: e.target.value,
                              },
                            })
                          }
                        />
                      </label>
                    </div>
                  )}
                </aside>
              </>
            ) : state.diagram ? (
              <DiagramEditor
                value={state.diagram}
                apparatus={state.id === "apparatus"}
                onChange={(diagram) => patch({ diagram })}
              />
            ) : (
              <References p={state.p} set={setParameters} />
            )}
          </div>
          {state.id !== "periodic" ? (
            <footer>
              {error && <span role="alert">{error}</span>}
              <button disabled={busy || !!problem} onClick={() => save(true)}>
                Chèn ảnh tĩnh
              </button>
              <button
                className="sc-primary"
                disabled={busy || !!problem}
                onClick={() => save(false)}
              >
                {request.id ? "Cập nhật hình" : "Chèn vào trang"}
              </button>
            </footer>
          ) : error ? (
            <p role="alert">{error}</p>
          ) : null}
        </>
      )}
    </dialog>
  );
}
