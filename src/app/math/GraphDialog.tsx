import { mathText } from "../../modules/math/mathText.ts";
import { useId, useMemo, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { defaultFigureStyle } from "../../modules/math/descriptor.ts";
import type { MathFigure } from "../../modules/math/descriptor.ts";
import { FigureSvg, graphFrame } from "../../modules/math/figure-svg.tsx";
import type { PlotViewport } from "../../modules/math/types.ts";
import type { MathWorkerClient } from "../../modules/math/worker-client.ts";
import { useMathJob } from "./useMathJob.ts";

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
  const [source, setSource] = useState(original?.expression.source ?? "x^2");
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
  const reuseOriginal =
    original &&
    source === original.expression.source &&
    width === original.sampleSize.width &&
    height === original.sampleSize.height &&
    boundKeys.every((key) => viewport[key] === original.viewport[key]);
  const job = useMemo(
    () =>
      source.trim() && dimensionsOK && boundsOK && !reuseOriginal
        ? { kind: "graph" as const, source, viewport, width, height }
        : null,
    [source, dimensionsOK, boundsOK, viewport, width, height, reuseOriginal],
  );
  const completed = useMathJob(worker, job);
  const result = reuseOriginal
    ? {
        status: "supported" as const,
        value: { expression: original.expression, data: original.data },
        warnings: original.data.warnings,
      }
    : completed;
  const figure: Graph | undefined =
    result?.status === "supported"
      ? {
          kind: "graph",
          schemaVersion: 1,
          ...result.value,
          viewport,
          sampleSize: { width, height },
          style,
        }
      : undefined;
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
      frame = graphFrame(width, height);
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
  const frame = dimensionsOK ? graphFrame(width, height) : null;
  const fitVisible = () => {
    if (!figure) return;
    let min = Infinity,
      max = -Infinity;
    for (const segment of figure.data.segments)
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
      <label className="math-source" htmlFor={id}>
        Biểu thức hàm số
      </label>
      <input
        id={id}
        className="math-input"
        autoFocus
        value={source}
        maxLength={1024}
        spellCheck={false}
        onChange={(event) => {
          setSource(event.target.value);
          setNotice("");
        }}
      />
      <p className="math-hint">
        Dùng <code>x</code> làm biến. Đơn vị góc là radian. Thử{" "}
        <code>cos(2x)</code>, <code>ln(x)</code> hoặc <code>sqrt(x)</code>.
      </p>
      <label className="math-inline">
        Ví dụ{" "}
        <select
          aria-label="Ví dụ"
          value=""
          onChange={(event) => {
            if (event.target.value) setSource(event.target.value);
          }}
        >
          <option value="">Chọn ví dụ</option>
          {examples.map((example) => (
            <option key={example}>{example}</option>
          ))}
        </select>
      </label>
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
            <div className="math-empty-preview" aria-hidden="true">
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
              disabled={!figure?.data.segments.length}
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
                Màu nét
                <input
                  type="color"
                  value={style.stroke}
                  onChange={(event) =>
                    setStyle({ ...style, stroke: event.target.value })
                  }
                />
              </label>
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
      {figure?.expression.domain.length ? (
        <details className="math-inspection">
          <summary>Điều kiện xác định</summary>
          <ul>
            {[
              ...new Set(
                figure.expression.domain.map(
                  (restriction) => restriction.description,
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
            : !source.trim()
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
