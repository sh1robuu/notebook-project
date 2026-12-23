import { mathText } from "../../modules/math/mathText.ts";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { defaultFigureStyle } from "../../modules/math/descriptor.ts";
import type { MathFigure } from "../../modules/math/descriptor.ts";
import { FigureSvg, mathFigurePng } from "../../modules/math/figure-svg.tsx";
import type { MathWorkerClient } from "../../modules/math/worker-client.ts";
import { useMathJob } from "./useMathJob.ts";

type Variation = Extract<MathFigure, { kind: "variation" }>;
const examples = [
  "x^3 - 3x",
  "1/x",
  "ln(x)",
  "x^3",
  "(x^2 - 1)/(x - 1)",
  "sqrt(x)",
  "abs(2x - 6)",
];
const trendLabels = {
  increasing: "Đồng biến",
  decreasing: "Nghịch biến",
  constant: "Không đổi",
};

export function VariationDialog({
  worker,
  original,
  editing,
  onSave,
}: {
  worker: MathWorkerClient;
  original?: Variation;
  editing: boolean;
  onSave: (figure: Variation, dimensions: { w: number; h: number }) => boolean;
}) {
  const id = useId();
  const [source, setSource] = useState(
    original?.expression.source ?? "x^3 - 3x",
  );
  const [style, setStyle] = useState(original?.style ?? defaultFigureStyle);
  const [exportBackground, setExportBackground] = useState<
    "white" | "transparent"
  >("white");
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState("");
  const task = useRef<AbortController | undefined>(undefined);
  useEffect(() => () => task.current?.abort(), []);
  const reuseOriginal = original && source === original.expression.source;
  const job = useMemo(
    () =>
      source.trim() && !reuseOriginal
        ? { kind: "variation" as const, source }
        : null,
    [source, reuseOriginal],
  );
  const completed = useMathJob(worker, job);
  const result = reuseOriginal
    ? {
        status: "supported" as const,
        value: { expression: original.expression, data: original.data },
        warnings: [],
      }
    : completed;
  const figure: Variation | undefined =
    result?.status === "supported"
      ? { kind: "variation", schemaVersion: 1, ...result.value, style }
      : undefined;
  const analysis = figure?.data;
  const width = Math.max(
      640,
      140 +
        (analysis?.intervals.length ?? 1) * 132 +
        (analysis?.points.length ?? 0) * 104,
    ),
    height = 252;
  async function download() {
    if (!figure || task.current) return;
    const controller = new AbortController();
    task.current = controller;
    setExporting(true);
    setNotice("");
    try {
      const scale = Math.min(3, 4095 / width);
      const blob = await mathFigurePng({
        figure,
        width,
        height,
        scale,
        background: exportBackground,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      const url = URL.createObjectURL(blob);
      try {
        const link = document.createElement("a");
        link.href = url;
        link.download = "variation-table.png";
        link.click();
        setNotice(
          `Đã tạo ảnh PNG (${Math.ceil(width * scale)} × ${Math.ceil(height * scale)} px).`,
        );
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (error) {
      if (!controller.signal.aborted)
        setNotice(
          error instanceof Error ? error.message : "Không xuất được ảnh PNG.",
        );
    } finally {
      task.current = undefined;
      if (!controller.signal.aborted) setExporting(false);
    }
  }
  return (
    <div className="math-panel-body">
      <label className="math-source" htmlFor={id}>
        Biểu thức hàm số
      </label>
      <input
        className="math-input"
        id={id}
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
        Dùng đa thức bậc 3 trở xuống, phân thức bậc thấp hoặc lôgarit, căn bậc
        hai, giá trị tuyệt đối của biểu thức dạng ax + b.
      </p>
      <label className="math-inline">
        Ví dụ{" "}
        <select
          aria-label="Ví dụ"
          value=""
          onChange={(event) => {
            if (event.target.value) {
              setSource(event.target.value);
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
      <p role="status" className="math-feedback">
        {!source.trim()
          ? "Nhập hàm số để phân tích."
          : !result
            ? "Đang phân tích hàm số…"
            : result.status !== "supported"
              ? result.message
              : "Đã phân tích xong."}
      </p>
      {figure && analysis ? (
        <>
          <dl className="math-analysis" aria-label="Khảo sát hàm số">
            <div>
              <dt>Tập xác định</dt>
              <dd>{analysis.domain}</dd>
            </div>
            <div>
              <dt>Đạo hàm</dt>
              <dd>{mathText(analysis.derivative)}</dd>
            </div>
            <div>
              <dt>Phương pháp</dt>
              <dd>{mathText(analysis.method)}</dd>
            </div>
          </dl>
          <div
            className="math-table-preview"
            tabIndex={0}
            aria-label="Xem trước bảng biến thiên"
          >
            <FigureSvg figure={figure} width={width} height={height} />
          </div>
          <details className="math-inspection">
            <summary>Điểm tới hạn, dấu và giới hạn</summary>
            <ul>
              {analysis.points.map((point) => (
                <li key={point.x.label}>
                  <strong>x = {point.x.label}</strong> ·{" "}
                  {point.kind === "excluded"
                    ? `Ngoài tập xác định${point.discontinuity ? ` (${point.discontinuity === "hole" ? "gián đoạn có thể khử" : "cực"})` : ""}`
                    : point.kind === "endpoint"
                      ? "Điểm biên"
                      : point.kind === "nondifferentiable"
                        ? "Điểm không khả vi"
                        : "Điểm dừng"}
                  {point.derivativeZero
                    ? " · đạo hàm bằng 0"
                    : point.derivativeUndefined
                      ? " · đạo hàm không xác định"
                      : ""}
                  {point.extremum !== "none"
                    ? ` · cực ${point.extremum === "maximum" ? "đại" : "tiểu"}`
                    : ""}
                  {point.value
                    ? ` · f(x) ${point.value.exact ? "=" : "≈"} ${point.value.label.replace(/^≈\s*/, "")}`
                    : ""}
                  {point.leftLimit
                    ? ` · giới hạn trái ${point.leftLimit.label}`
                    : ""}
                  {point.rightLimit
                    ? ` · giới hạn phải ${point.rightLimit.label}`
                    : ""}
                </li>
              ))}
            </ul>
            <ul>
              {analysis.intervals.map((interval) => (
                <li key={interval.left.label}>
                  {trendLabels[interval.trend]} trên ({interval.left.label},{" "}
                  {interval.right.label}) · đạo hàm{" "}
                  {interval.sign > 0 ? "+" : interval.sign < 0 ? "−" : "0"}
                </li>
              ))}
            </ul>
            <p>
              Giới hạn hai đầu: {analysis.leftLimit.label},{" "}
              {analysis.rightLimit.label}.
            </p>
            {analysis.notes.map((note) => (
              <p key={note}>{mathText(note)}</p>
            ))}
          </details>
          <div className="math-table-options">
            <label>
              Màu chữ
              <input
                type="color"
                value={style.stroke}
                onChange={(event) =>
                  setStyle({ ...style, stroke: event.target.value })
                }
              />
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
                      .value as Variation["style"]["background"],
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
              Nền ảnh PNG
              <select
                aria-label="Nền ảnh PNG"
                value={exportBackground}
                onChange={(event) =>
                  setExportBackground(
                    event.target.value as typeof exportBackground,
                  )
                }
              >
                <option value="white">Trắng</option>
                <option value="transparent">Trong suốt</option>
              </select>
            </label>
          </div>
        </>
      ) : null}
      <div className="dialog-actions">
        <button
          type="button"
          disabled={!figure || exporting}
          onClick={() => void download()}
        >
          {exporting ? "Đang tạo ảnh PNG…" : "Tải bảng dạng PNG"}
        </button>
        <button
          type="button"
          className="primary"
          disabled={!figure}
          onClick={() => {
            if (
              figure &&
              !onSave(figure, { w: Math.min(width, 1000), h: height })
            )
              setNotice(
                "Không lưu được bảng vào trang này. Hãy mở lại công cụ và thử lại.",
              );
          }}
        >
          {editing ? "Lưu bảng biến thiên" : "Chèn bảng biến thiên"}
        </button>
      </div>
      {notice ? <p role="status">{notice}</p> : null}
    </div>
  );
}
