import {
  bindParameters,
  defaults,
  parameterNames,
  type GraphValues,
} from "../../modules/math/parameters.ts";
import { mathText } from "../../modules/math/mathText.ts";
import { useId, useMemo, useRef, useState } from "react";
import type { PointerEvent } from "react";
import {
  graphCurves,
  graphSteps,
  maxGraphCurves,
  defaultFigureStyle,
} from "../../modules/math/descriptor.ts";
import type { MathFigure } from "../../modules/math/descriptor.ts";
import { FigureSvg, graphFrame } from "../../modules/math/figure-svg.tsx";
import type { PlotViewport } from "../../modules/math/types.ts";
import type { MathWorkerClient } from "../../modules/math/worker-client.ts";
import { useGraphPlots } from "./useGraphPlots.ts";

type Graph = Extract<MathFigure, { kind: "graph" }>;
const initialViewport: PlotViewport = { xMin: -5, xMax: 5, yMin: -5, yMax: 10 };
const boundKeys = ["xMin", "xMax", "yMin", "yMax"] as const;
const boundLabels = {
  xMin: "X nhỏ nhất",
  xMax: "X lớn nhất",
  yMin: "Y nhỏ nhất",
  yMax: "Y lớn nhất",
};
const examples = [
  "x^2",
  "ax^2 + bx + c",
  "a(x - b)^2 + c",
  "a*sin(x + b) + c",
  "x^3 - 3x + m",
  "sin(k*x)",
  "x^3 - 3x",
  "1/x",
  "(x^2 - 1)/(x - 1)",
  "sqrt(x)",
  "ln(x)",
  "tan(x)",
  "2^x",
];
const number = (value: string) =>
  value.trim() ? Number(value.replace(",", ".")) : NaN;
const fieldValues = (window: PlotViewport) => ({
  xMin: String(window.xMin),
  xMax: String(window.xMax),
  yMin: String(window.yMin),
  yMax: String(window.yMax),
});
type Point = { x: number; y: number };
type Drag = { id: number; from: Point; to: Point; viewport: PlotViewport };

export function GraphDialog({
  worker,
  original,
  editing,
  onSave,
}: {
  worker: MathWorkerClient;
  original?: Graph;
  editing: boolean;
  onSave: (figure: Graph, dimensions: { w: number; h: number }) => boolean;
}) {
  const id = useId();
  const initial = original ? graphCurves(original) : [];
  const [rows, setRows] = useState(() =>
    initial.length
      ? initial.map((c) => ({
          template: c.parameters?.template ?? c.expression.source,
          stroke: c.stroke,
        }))
      : [{ template: "x^2", stroke: defaultFigureStyle.stroke }],
  );
  const [steps, setSteps] = useState<GraphValues>(
    original?.parameterSteps ?? {},
  );
  const [inputs, setInputs] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.entries(
        Object.assign(
          {},
          defaults,
          ...initial.map((c) => c.parameters?.values),
        ),
      ).map(([k, v]) => [k, String(v)]),
    ),
  );
  const coefficients = Object.fromEntries(
    parameterNames.map((k) => [k, number(inputs[k])]),
  );
  const bound = rows.map((r) => bindParameters(r.template, coefficients));
  const adjustable = parameterNames.filter((k) =>
    bound.some((b) => b.values[k] !== undefined),
  );
  const invalid = adjustable.find(
    (k) =>
      !(
        Math.abs(coefficients[k]) <= 10 &&
        Math.round(coefficients[k] * 100) / 100 === coefficients[k]
      ),
  );
  const empty = rows.findIndex((r) => !r.template.trim());
  const update = (i: number, patch: Partial<(typeof rows)[number]>) => {
    setRows(rows.map((row, j) => (j === i ? { ...row, ...patch } : row)));
    setNotice("");
  };
  const [fields, setFields] = useState(() =>
    fieldValues(original?.viewport ?? initialViewport),
  );
  const [widthInput, setWidth] = useState(
    String(original?.sampleSize.width ?? 640),
  );
  const [heightInput, setHeight] = useState(
    String(original?.sampleSize.height ?? 400),
  );
  const [style, setStyle] = useState(original?.style ?? defaultFigureStyle);
  const [crop, setCrop] = useState(false);
  const [drag, setDrag] = useState<Drag>();
  const [notice, setNotice] = useState("");
  const gesture = useRef<Drag | undefined>(undefined);
  const width = number(widthInput),
    height = number(heightInput);
  const dimensionsOK =
    Number.isInteger(width) &&
    Number.isInteger(height) &&
    width >= 240 &&
    width <= 1200 &&
    height >= 180 &&
    height <= 900;
  const viewport = useMemo<PlotViewport>(
    () => ({
      xMin: number(fields.xMin),
      xMax: number(fields.xMax),
      yMin: number(fields.yMin),
      yMax: number(fields.yMax),
    }),
    [fields],
  );
  const boundsOK =
    Object.values(viewport).every(Number.isFinite) &&
    viewport.xMin < viewport.xMax &&
    viewport.yMin < viewport.yMax;
  const key = JSON.stringify(bound.map((b) => b.source));
  const ready = empty === -1 && !invalid && dimensionsOK && boundsOK;
  const job = useMemo(
    () =>
      ready
        ? { sources: JSON.parse(key) as string[], viewport, width, height }
        : null,
    [ready, key, viewport, width, height],
  );
  const result = useGraphPlots(worker, job, original);
  const plots =
    result?.status === "supported"
      ? result.value.map((plot, i) => ({
          ...plot,
          stroke: rows[i].stroke,
          ...(Object.keys(bound[i].values).length
            ? {
                parameters: {
                  template: rows[i].template,
                  values: bound[i].values,
                },
              }
            : {}),
        }))
      : [];
  const parameterSteps = Object.fromEntries(
    adjustable.filter((k) => steps[k]).map((k) => [k, steps[k]]),
  );
  const figure: Graph | undefined = plots.length
    ? {
        kind: "graph",
        schemaVersion: 1,
        expression: plots[0].expression,
        data: plots[0].data,
        ...(plots[0].parameters ? { parameters: plots[0].parameters } : {}),
        ...(plots.length > 1 ? { additionalCurves: plots.slice(1) } : {}),
        ...(Object.keys(parameterSteps).length ? { parameterSteps } : {}),
        viewport,
        sampleSize: { width, height },
        style: { ...style, stroke: rows[0].stroke },
      }
    : undefined;
  const reset = () => {
    setInputs(
      Object.fromEntries(parameterNames.map((k) => [k, String(defaults[k])])),
    );
    setSteps({});
    setNotice("");
  };
  const setViewport = (next: PlotViewport) => {
    setFields(fieldValues(next));
    setNotice("");
  };
  const shift = (x: number, y: number, scale = 1) => {
    const dx = viewport.xMax - viewport.xMin,
      dy = viewport.yMax - viewport.yMin;
    const cx = viewport.xMin + dx * (0.5 + x),
      cy = viewport.yMin + dy * (0.5 + y);
    setViewport({
      xMin: cx - (dx * scale) / 2,
      xMax: cx + (dx * scale) / 2,
      yMin: cy - (dy * scale) / 2,
      yMax: cy + (dy * scale) / 2,
    });
  };
  const point = (event: PointerEvent<HTMLDivElement>, clamp = false): Point => {
    const box = event.currentTarget.getBoundingClientRect(),
      frame = graphFrame(width, height, rows.length);
    const x =
      (((event.clientX - box.left) * width) / box.width - frame.x) /
      frame.width;
    const y =
      (((event.clientY - box.top) * height) / box.height - frame.y) /
      frame.height;
    return clamp
      ? { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) }
      : { x, y };
  };
  const start = (event: PointerEvent<HTMLDivElement>) => {
    if (!figure || event.button !== 0 || gesture.current) return;
    const from = point(event);
    if (from.x < 0 || from.x > 1 || from.y < 0 || from.y > 1) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { id: event.pointerId, from, to: from, viewport };
    setDrag(gesture.current);
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (gesture.current?.id !== event.pointerId) return;
    gesture.current = { ...gesture.current, to: point(event, crop) };
    setDrag(gesture.current);
  };
  const finish = (event: PointerEvent<HTMLDivElement>) => {
    const state = gesture.current;
    if (state?.id !== event.pointerId) return;
    gesture.current = undefined;
    setDrag(undefined);
    if (event.type !== "pointerup") return;
    const to = point(event, crop),
      { from, viewport: startWindow } = state;
    const xSpan = startWindow.xMax - startWindow.xMin,
      ySpan = startWindow.yMax - startWindow.yMin;
    if (crop) {
      if (Math.abs(to.x - from.x) < 0.015 || Math.abs(to.y - from.y) < 0.015)
        return;
      setViewport({
        xMin: startWindow.xMin + Math.min(from.x, to.x) * xSpan,
        xMax: startWindow.xMin + Math.max(from.x, to.x) * xSpan,
        yMin: startWindow.yMax - Math.max(from.y, to.y) * ySpan,
        yMax: startWindow.yMax - Math.min(from.y, to.y) * ySpan,
      });
      setCrop(false);
    } else {
      const dx = (from.x - to.x) * xSpan,
        dy = (to.y - from.y) * ySpan;
      setViewport({
        xMin: startWindow.xMin + dx,
        xMax: startWindow.xMax + dx,
        yMin: startWindow.yMin + dy,
        yMax: startWindow.yMax + dy,
      });
    }
  };
  const frame = dimensionsOK ? graphFrame(width, height, rows.length) : null;
  const fitVisible = () => {
    if (!figure) return;
    let min = Infinity,
      max = -Infinity;
    for (const curve of plots)
      for (const segment of curve.data.segments)
        for (const sample of segment) {
          min = Math.min(min, sample.y);
          max = Math.max(max, sample.y);
        }
    if (!Number.isFinite(min)) return;
    const pad = Math.max(
      (max - min) * 0.12,
      (viewport.yMax - viewport.yMin) * 0.04,
    );
    setViewport({ ...viewport, yMin: min - pad, yMax: max + pad });
  };
  return (
    <div className="math-panel-body">
      <div className="graph-sources">
        {rows.map(({ template, stroke }, i) => (
          <div key={i} className="graph-source">
            <label htmlFor={id + i}>{"fghpqr"[i]}(x) =</label>
            <input
              type="color"
              aria-label={i ? `Màu nét ${i + 1}` : "Màu nét"}
              value={stroke}
              onChange={(e) => update(i, { stroke: e.target.value })}
            />
            <input
              id={id + i}
              className="math-input"
              aria-label={i ? `Biểu thức hàm số ${i + 1}` : "Biểu thức hàm số"}
              autoFocus={i === 0}
              value={template}
              maxLength={1024}
              spellCheck={false}
              onChange={(e) => update(i, { template: e.target.value })}
            />
            {rows.length > 1 && (
              <button
                type="button"
                aria-label={`Xóa hàm số ${i + 1}`}
                onClick={() => {
                  setRows(rows.filter((_, index) => index !== i));
                  setNotice("");
                }}
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>
      <button
        type="button"
        disabled={rows.length >= maxGraphCurves}
        onClick={() => {
          const stroke = [
            "#dc5037",
            "#009479",
            "#9552c0",
            "#d78a00",
            "#007fbc",
            "#1759b5",
          ].find(
            (color) => !rows.some((r) => r.stroke.toLowerCase() === color),
          )!;
          setRows([...rows, { template: "", stroke }]);
          setNotice("");
          requestAnimationFrame(() =>
            document.getElementById(id + rows.length)?.focus(),
          );
        }}
      >
        Thêm hàm số
      </button>
      <p className="math-hint">
        Dùng <code>x</code> làm biến. Thêm <code>a, b, c, m, k</code> để điều
        chỉnh hệ số. Góc tính bằng radian.
      </p>
      <label className="math-inline">
        Ví dụ cho hàm {"fghpqr"[rows.length - 1]}{" "}
        <select
          aria-label="Ví dụ"
          value=""
          onChange={(event) => {
            if (event.target.value) {
              update(rows.length - 1, { template: event.target.value });
              if (rows.length === 1) reset();
              setNotice("");
            }
          }}
        >
          <option value="">Chọn ví dụ</option>
          {examples.map((example) => (
            <option key={example}>{example}</option>
          ))}
        </select>
      </label>
      {adjustable.length > 0 && (
        <div
          className="graph-parameters"
          role="group"
          aria-label="Tham số đồ thị"
        >
          {adjustable.map((name) => (
            <div className="graph-param" key={name}>
              <b>{name}</b>
              <input
                type="range"
                aria-label={"Hệ số " + name}
                min={-10}
                max={10}
                step={steps[name] ?? 0.1}
                value={
                  Number.isFinite(coefficients[name]) ? coefficients[name] : 0
                }
                onChange={(e) =>
                  setInputs({ ...inputs, [name]: e.target.value })
                }
              />
              <input
                aria-label={"Giá trị " + name}
                inputMode="decimal"
                aria-invalid={invalid === name}
                value={inputs[name]}
                onChange={(e) => {
                  const text = e.target.value;
                  setInputs({ ...inputs, [name]: text });
                  const n = number(text);
                  const quotient = n / (steps[name] ?? 0.1);
                  if (Math.abs(quotient - Math.round(quotient)) > 1e-8)
                    setSteps({ ...steps, [name]: 0.01 });
                }}
              />
              <select
                aria-label={"Bước " + name}
                value={steps[name] ?? 0.1}
                onChange={(e) => {
                  const step = Number(e.target.value);
                  setSteps({ ...steps, [name]: step });
                  if (Number.isFinite(coefficients[name]))
                    setInputs({
                      ...inputs,
                      [name]: String(
                        Number(
                          (
                            Math.round(coefficients[name] / step) * step
                          ).toFixed(2),
                        ),
                      ),
                    });
                }}
              >
                {graphSteps.map((step) => (
                  <option key={step} value={step}>
                    Bước {step.toLocaleString("vi-VN")}
                  </option>
                ))}
              </select>
            </div>
          ))}
          <button type="button" onClick={reset}>
            Đặt lại hệ số
          </button>
        </div>
      )}
      <div className="math-graph-layout">
        <div className="math-graph-area">
          {figure ? (
            <div
              className="math-plot"
              style={{
                aspectRatio: width / height,
                cursor: crop ? "crosshair" : drag ? "grabbing" : "grab",
              }}
              onPointerDown={start}
              onPointerMove={move}
              onPointerUp={finish}
              onPointerCancel={finish}
              onLostPointerCapture={finish}
            >
              <FigureSvg figure={figure} width={width} height={height} />
              {crop && drag && frame ? (
                <div
                  className="math-crop"
                  aria-hidden="true"
                  style={{
                    left: `${((frame.x + Math.min(drag.from.x, drag.to.x) * frame.width) / width) * 100}%`,
                    top: `${((frame.y + Math.min(drag.from.y, drag.to.y) * frame.height) / height) * 100}%`,
                    width: `${((Math.abs(drag.from.x - drag.to.x) * frame.width) / width) * 100}%`,
                    height: `${((Math.abs(drag.from.y - drag.to.y) * frame.height) / height) * 100}%`,
                  }}
                />
              ) : null}
            </div>
          ) : (
            <div
              className="math-empty-preview"
              style={dimensionsOK ? { aspectRatio: width / height } : undefined}
              aria-hidden="true"
            >
              Xem trước đồ thị
            </div>
          )}
          <div
            className="math-view-tools"
            role="group"
            aria-label="Điều hướng đồ thị"
          >
            <button
              type="button"
              onClick={() => shift(0, 0, 0.65)}
              disabled={!boundsOK}
              aria-label="Phóng to đồ thị"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => shift(0, 0, 1.55)}
              disabled={!boundsOK}
              aria-label="Thu nhỏ đồ thị"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => shift(-0.2, 0)}
              disabled={!boundsOK}
              aria-label="Dịch sang trái"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => shift(0.2, 0)}
              disabled={!boundsOK}
              aria-label="Dịch sang phải"
            >
              →
            </button>
            <button
              type="button"
              onClick={() => shift(0, 0.2)}
              disabled={!boundsOK}
              aria-label="Dịch lên"
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => shift(0, -0.2)}
              disabled={!boundsOK}
              aria-label="Dịch xuống"
            >
              ↓
            </button>
            <button type="button" onClick={() => setViewport(initialViewport)}>
              Đặt lại góc nhìn
            </button>
            <button
              type="button"
              onClick={fitVisible}
              disabled={!plots.some((c) => c.data.segments.length)}
            >
              Vừa đường cong
            </button>
            <button
              type="button"
              aria-pressed={crop}
              disabled={!figure}
              onClick={() => setCrop((value) => !value)}
            >
              Chọn vùng
            </button>
          </div>
          <p className="math-hint">
            {crop
              ? "Kéo để chọn vùng hình chữ nhật hoặc nhập bốn giá trị giới hạn."
              : "Kéo đồ thị hoặc dùng các nút mũi tên để di chuyển."}
          </p>
        </div>
        <div className="math-graph-settings">
          <fieldset>
            <legend>Phạm vi đồ thị</legend>
            <div className="math-field-grid">
              {boundKeys.map((key) => (
                <label key={key}>
                  {boundLabels[key]}
                  <input
                    inputMode="decimal"
                    value={fields[key]}
                    onChange={(event) =>
                      setFields({ ...fields, [key]: event.target.value })
                    }
                  />
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Hiển thị</legend>
            <div className="math-field-grid">
              <label>
                Độ dày
                <select
                  aria-label="Độ dày"
                  value={style.strokeWidth}
                  onChange={(event) =>
                    setStyle({
                      ...style,
                      strokeWidth: Number(event.target.value),
                    })
                  }
                >
                  {[1, 2, 2.5, 3, 4, 6].map((size) => (
                    <option key={size}>{size}</option>
                  ))}
                </select>
              </label>
              <label>
                Nền
                <select
                  aria-label="Nền"
                  value={style.background}
                  onChange={(event) =>
                    setStyle({
                      ...style,
                      background: event.target
                        .value as Graph["style"]["background"],
                    })
                  }
                >
                  <option value="white">Trắng</option>
                  <option value="transparent">Trong suốt</option>
                  <option value="dark">Tối</option>
                  <option value="green">Xanh lá</option>
                </select>
              </label>
              <label>
                Vạch chia
                <select
                  aria-label="Vạch chia"
                  value={style.tickDensity}
                  onChange={(event) =>
                    setStyle({
                      ...style,
                      tickDensity: event.target
                        .value as Graph["style"]["tickDensity"],
                    })
                  }
                >
                  <option value="low">Thưa</option>
                  <option value="normal">Vừa</option>
                  <option value="high">Dày</option>
                </select>
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={style.grid}
                  onChange={(event) =>
                    setStyle({ ...style, grid: event.target.checked })
                  }
                />{" "}
                Lưới
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={style.axes}
                  onChange={(event) =>
                    setStyle({ ...style, axes: event.target.checked })
                  }
                />{" "}
                Trục tọa độ
              </label>
            </div>
          </fieldset>
          <fieldset>
            <legend>Kích thước xem trước</legend>
            <div className="math-field-grid">
              <label>
                Chiều rộng
                <input
                  inputMode="numeric"
                  value={widthInput}
                  onChange={(event) => setWidth(event.target.value)}
                />
              </label>
              <label>
                Chiều cao
                <input
                  inputMode="numeric"
                  value={heightInput}
                  onChange={(event) => setHeight(event.target.value)}
                />
              </label>
            </div>
          </fieldset>
        </div>
      </div>
      {plots.some((p) => p.expression.domain.length) ? (
        <details className="math-inspection">
          <summary>Điều kiện xác định</summary>
          <ul>
            {[
              ...new Set(
                plots.flatMap((plot, i) =>
                  plot.expression.domain.map(
                    (r) =>
                      (plots.length === 1 ? "" : `${"fghpqr"[i]}(x) — `) +
                      mathText(r.description),
                  ),
                ),
              ),
            ].map((description) => (
              <li key={description}>{mathText(description)}</li>
            ))}
          </ul>
        </details>
      ) : null}
      <div role="status" className="math-feedback">
        {!dimensionsOK
          ? "Chọn chiều rộng 240–1.200 px và chiều cao 180–900 px."
          : !boundsOK
            ? "Giá trị nhỏ nhất phải nhỏ hơn giá trị lớn nhất trên từng trục."
            : invalid
              ? `Hệ số ${invalid} phải từ −10 đến 10 và có tối đa hai chữ số thập phân.`
              : empty !== -1
                ? "Nhập hàm số để xem đồ thị."
                : !result
                  ? "Đang vẽ đồ thị…"
                  : result.status !== "supported"
                    ? result.message
                    : result.warnings.length
                      ? result.warnings.map(mathText).join(" ")
                      : "Đồ thị đã sẵn sàng."}
        {notice ? <p>{notice}</p> : null}
      </div>
      <div className="dialog-actions">
        <button
          type="button"
          className="primary"
          disabled={!figure}
          onClick={() => {
            if (figure && !onSave(figure, { w: width, h: height }))
              setNotice(
                "Không lưu được đồ thị vào trang này. Hãy mở lại công cụ và thử lại.",
              );
          }}
        >
          {editing ? "Lưu đồ thị" : "Chèn đồ thị"}
        </button>
      </div>
    </div>
  );
}
