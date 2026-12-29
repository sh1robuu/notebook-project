import { objectLabel } from "./objectLabel.ts";
import { useState, useSyncExternalStore } from "react";
import type { BoardEngine } from "../modules/board/engine.ts";
import type { TLDefaultFontStyle, TLDefaultFillStyle } from "tldraw";
import { requestInteractive } from "../modules/interactive/InteractiveShape.tsx";
export function ObjectProperties({ engine }: { engine: BoardEngine }) {
  const c = engine.editing,
    state = useSyncExternalStore(c.subscribe, c.getSnapshot),
    [lock, setLock] = useState(true),
    selected = state.selected,
    single = selected.length === 1 ? selected[0] : null,
    bounds = c.bounds();
  if (!selected.length && !state.isTextEditing) return null;
  const text = single?.type === "text" ? single : null;
  return (
    <section className="object-properties" aria-label="Thuộc tính đối tượng">
      <h2>
        {selected.length === 1
          ? objectLabel(
              single!.type === "geo" ? single!.props.geo : single!.type,
            )
          : `Đã chọn ${selected.length} đối tượng`}
      </h2>
      <div className="object-actions">
        {single?.type === "image" && !!single.meta.science && (
          <button
            disabled={single.isLocked}
            onClick={() =>
              engine.pages.editor
                .getContainer()
                .dispatchEvent(
                  new CustomEvent("science-edit", { detail: single.id }),
                )
            }
          >
            Sửa thí nghiệm
          </button>
        )}
        <button onClick={() => c.duplicate()} aria-label="Nhân bản">
          Nhân bản
        </button>
        <button onClick={() => c.delete()} aria-label="Xóa">
          Xóa
        </button>
        {selected.length > 1 ? (
          <button onClick={() => c.group()}>Nhóm</button>
        ) : null}
        {single?.type === "group" ? (
          <button onClick={() => c.ungroup()}>Bỏ nhóm</button>
        ) : null}
      </div>
      {bounds ? (
        <div className="geometry-fields">
          {(
            [
              ["x", "Tọa độ X", bounds.x],
              ["y", "Tọa độ Y", bounds.y],
              ["w", "Chiều rộng đối tượng", bounds.w],
              ["h", "Chiều cao đối tượng", bounds.h],
              [
                "rotation",
                "Góc xoay (độ)",
                single ? (single.rotation * 180) / Math.PI : 0,
              ],
            ] as const
          ).map(([key, label, value]) => (
            <NumberField
              key={`${selected.map((s) => s.id).join()}:${key}:${value}`}
              label={label}
              value={value}
              commit={(n) => c.geometry(key, n, lock)}
            />
          ))}
        </div>
      ) : null}
      {selected.some((s) => s.type === "image") ? (
        <label className="image-aspect-ratio">
          <input
            className="editor-switch"
            type="checkbox"
            checked={lock}
            onChange={(e) => setLock(e.target.checked)}
          />{" "}
          Giữ tỉ lệ ảnh
        </label>
      ) : null}
      <label>
        Độ hiển thị
        <select
          aria-label="Độ hiển thị của đối tượng"
          value={single?.opacity ?? 1}
          onChange={(e) => c.setOpacity(Number(e.target.value))}
        >
          {[1, 0.75, 0.5, 0.25].map((v) => (
            <option key={v} value={v}>
              {v * 100}%
            </option>
          ))}
        </select>
      </label>
      {selected.some((s) => s.type === "geo") ? (
        <>
          <label>
            Kiểu tô
            <select
              aria-label="Kiểu tô hình"
              value={single?.type === "geo" ? single.props.fill : "none"}
              onChange={(e) => c.setFill(e.target.value as TLDefaultFillStyle)}
            >
              <option value="none">Không tô</option>
              <option value="solid">Tô đặc</option>
              <option value="semi">Tô nhạt</option>
              <option value="pattern">Họa tiết</option>
            </select>
          </label>
          <label>
            Màu tô
            <input
              aria-label="Màu tô"
              type="color"
              defaultValue={String(single?.meta.fillColor ?? "#e1f0ec")}
              onChange={(e) => c.setFillColor(e.target.value)}
            />
          </label>
        </>
      ) : null}
      {text || state.isTextEditing ? (
        <>
          <div
            className="format-controls"
            role="group"
            aria-label="Định dạng văn bản"
          >
            {(["bold", "italic", "underline", "highlight"] as const).map(
              (mark) => (
                <button
                  key={mark}
                  aria-label={
                    mark === "highlight"
                      ? "Màu nền văn bản"
                      : {
                          bold: "In đậm",
                          italic: "In nghiêng",
                          underline: "Gạch chân",
                        }[mark]
                  }
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => c.format(mark)}
                >
                  {mark === "bold"
                    ? "B"
                    : mark === "italic"
                      ? "I"
                      : mark === "underline"
                        ? "U"
                        : "Tô sáng"}
                </button>
              ),
            )}
          </div>
          <label>
            Phông chữ
            <select
              aria-label="Phông chữ"
              value={text?.props.font ?? "sans"}
              onChange={(e) => c.setFont(e.target.value as TLDefaultFontStyle)}
            >
              <option value="sans">Không chân</option>
              <option value="serif">Có chân</option>
              <option value="mono">Đơn cách</option>
              <option value="draw">Viết tay</option>
            </select>
          </label>
          <NumberField
            key={`font:${text?.props.scale}:${text?.props.size}`}
            label="Cỡ chữ"
            value={
              text
                ? { s: 18, m: 24, l: 36, xl: 44 }[text.props.size] *
                  text.props.scale
                : 24
            }
            commit={(v) => c.setFontSize(v)}
          />
          <label>
            Căn lề
            <select
              aria-label="Căn lề văn bản"
              value={text?.props.textAlign ?? "start"}
              onChange={(e) =>
                c.setTextAlign(e.target.value as "start" | "middle" | "end")
              }
            >
              <option value="start">Trái</option>
              <option value="middle">Giữa</option>
              <option value="end">Phải</option>
            </select>
          </label>
        </>
      ) : null}
      {single?.type === "math-figure" ? (
        <button onClick={() => c.editMathFigure()}>Sửa hình toán học</button>
      ) : null}
      {single?.type === "interactive" ? (
        <button
          type="button"
          onClick={() => requestInteractive(engine.pages.editor, single.id)}
        >
          Mở mô phỏng
        </button>
      ) : null}
      {single?.type === "equation" ? (
        <button onClick={() => c.editEquation()} aria-label="Sửa công thức">
          Sửa công thức
        </button>
      ) : null}
      {single?.type === "draw" ? (
        <button onClick={() => c.straighten()}>Nắn thẳng nét</button>
      ) : null}
      {selected.length > 1 ? (
        <div className="object-actions">
          <button onClick={() => c.align("left")}>Căn trái</button>
          <button onClick={() => c.align("top")}>Căn trên</button>
        </div>
      ) : null}
      <p className="property-note">
        Giữ Shift và nhấp để chọn thêm hoặc bỏ chọn. Giữ Alt và kéo để khoanh
        vùng tự do. Giữ Shift khi kéo để giới hạn hướng hoặc giữ tỉ lệ.
      </p>
    </section>
  );
}
function NumberField({
  label,
  value,
  commit,
}: {
  label: string;
  value: number;
  commit: (n: number) => void;
}) {
  return (
    <label>
      {label}
      <input
        aria-label={label}
        type="number"
        step="any"
        defaultValue={Math.round(value * 100) / 100}
        onBlur={(e) => {
          if (
            e.currentTarget.value.trim() &&
            Number(e.currentTarget.value) !== value
          )
            commit(Number(e.currentTarget.value));
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          }
        }}
      />
    </label>
  );
}
