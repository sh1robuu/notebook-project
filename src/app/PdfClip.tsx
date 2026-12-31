import { useState, useEffect, useRef, type PointerEvent } from "react";
import type { BoardEngine } from "../modules/board/engine.ts";
import { PdfRuntime } from "../modules/pdf/runtime.ts";
import type { PdfSource } from "../modules/pdf/sources.ts";
import { fullPage, insertClip } from "../modules/pdf/clip.ts";
import { beginOperation } from "../modules/workspace/activity.ts";
import "./pdf-clip.css";

type Props = {
  engine: BoardEngine;
  source: PdfSource;
  password?: string;
  busy: boolean;
  lock: (value: boolean) => void;
  done: () => void;
};
const pct = (v: number) => v * 100 + "%";
export function PdfClip({ engine, source, password, busy, lock, done }: Props) {
  const [index, page] = useState(0),
    [crop, setCrop] = useState(fullPage),
    [split, cut] = useState(50),
    [gap, space] = useState(0),
    [image, setImage] = useState<ImageBitmap>(),
    [error, fail] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null),
    runtime = useRef<PdfRuntime | null>(null),
    job = useRef<AbortController | null>(null),
    start = useRef<{ x: number; y: number; id: number } | null>(null);
  useEffect(() => {
    const pdf = new PdfRuntime();
    runtime.current = pdf;
    pdf.setPassword(source.id, password);
    return () => {
      job.current?.abort();
      pdf.close();
    };
  }, [source, password]);
  useEffect(() => {
    const active = new AbortController(),
      info = source.pages[index];
    setImage(undefined);
    setCrop(fullPage);
    fail("");
    start.current = null;
    runtime
      .current!.paint(
        source,
        index,
        Math.min(
          8192 / Math.max(info.width, info.height),
          Math.max(3, 1800 / Math.max(info.width, info.height)),
        ),
        active.signal,
      )
      .then((bitmap) => {
        if (active.signal.aborted) return;
        const c = canvas.current!;
        c.width = bitmap.width;
        c.height = bitmap.height;
        c.getContext("2d")!.drawImage(bitmap, 0, 0);
        setImage(bitmap);
      })
      .catch(() => {
        if (!active.signal.aborted)
          fail("Không hiển thị được trang này. Hãy thử trang khác.");
      });
    return () => active.abort();
  }, [source, index]);
  function point(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect(),
      clamp = (v: number) => Math.max(0, Math.min(1, v));
    return {
      x: clamp((e.clientX - box.left) / box.width),
      y: clamp((e.clientY - box.top) / box.height),
      id: e.pointerId,
    };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const origin = start.current;
    if (!origin || origin.id !== e.pointerId) return;
    const { x, y } = point(e);
    if (Math.abs(x - origin.x) < 0.01 || Math.abs(y - origin.y) < 0.01) return;
    setCrop({
      left: Math.min(origin.x, x),
      top: Math.min(origin.y, y),
      right: Math.max(origin.x, x),
      bottom: Math.max(origin.y, y),
    });
  }
  async function insert() {
    if (!image || busy) return;
    const finish = beginOperation("Chèn ảnh PDF"),
      controller = new AbortController();
    job.current = controller;
    lock(true);
    fail("");
    try {
      const target = engine.session.engines.get(engine.session.state.active);
      if (!target) throw new Error("Bảng chưa sẵn sàng.");
      await insertClip(
        target,
        image,
        crop,
        split,
        gap,
        source.name.replace(/\.pdf$/i, "").slice(0, 90) +
          " · trang " +
          (index + 1),
        controller.signal,
      );
      done();
    } catch (e) {
      if (!controller.signal.aborted)
        fail(e instanceof Error ? e.message : "Không chèn được ảnh PDF.");
    } finally {
      finish();
      lock(false);
    }
  }
  const info = source.pages[index],
    ratio = info.width / info.height;
  return (
    <fieldset className="pdf-clip" disabled={busy}>
      <div className="pdf-clip-stage">
        <div
          className="pdf-clip-page"
          style={{
            width: `min(100%, ${ratio * 100}cqh)`,
            aspectRatio: String(ratio),
          }}
          hidden={!image}
          onPointerDown={(e) => {
            if (!e.isPrimary || busy || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            start.current = point(e);
          }}
          onPointerMove={move}
          onPointerUp={(e) => {
            move(e);
            if (e.isPrimary) start.current = null;
          }}
          onLostPointerCapture={() => (start.current = null)}
        >
          <canvas ref={canvas} aria-label={"Xem trước trang " + (index + 1)} />
          <div
            className="pdf-clip-box"
            style={{
              left: pct(crop.left),
              top: pct(crop.top),
              width: pct(crop.right - crop.left),
              height: pct(crop.bottom - crop.top),
            }}
          >
            {gap > 0 && <i style={{ top: split + "%" }} />}
          </div>
        </div>
        {!image && !error && <span role="status">Đang mở trang…</span>}
      </div>
      <div className="pdf-clip-options">
        <div className="pdf-clip-nav">
          <button
            aria-label="Trang PDF trước"
            disabled={!index}
            onClick={() => page(index - 1)}
          >
            ‹
          </button>
          <select
            aria-label="Chọn trang PDF"
            value={index}
            onChange={(e) => page(Number(e.target.value))}
          >
            {source.pages.map((_, i) => (
              <option key={i} value={i}>
                Trang {i + 1} / {source.pages.length}
              </option>
            ))}
          </select>
          <button
            aria-label="Trang PDF sau"
            disabled={index === source.pages.length - 1}
            onClick={() => page(index + 1)}
          >
            ›
          </button>
        </div>
        <p>Kéo trên trang để chọn vùng cần cắt. Kéo lại để đổi vùng.</p>
        <button onClick={() => setCrop(fullPage)}>Chọn cả trang</button>
        <label>
          <input
            type="checkbox"
            checked={!!gap}
            onChange={(e) => space(e.target.checked ? 25 : 0)}
          />{" "}
          Chừa khoảng viết
        </label>
        {gap > 0 && (
          <>
            <label>
              Vị trí {split === 100 ? "dưới cùng" : split + "% từ trên xuống"}
              <input
                type="range"
                min="5"
                max="100"
                value={split}
                onChange={(e) => cut(e.target.valueAsNumber)}
              />
            </label>
            <label>
              Khoảng viết bằng {gap}% chiều rộng ảnh
              <input
                type="range"
                min="5"
                max="100"
                step="5"
                value={gap}
                onChange={(e) => space(e.target.valueAsNumber)}
              />
            </label>
          </>
        )}
        <p>
          Chỉ lưu phần ảnh đã chọn vào{" "}
          {engine.session.state.active === "main"
            ? "trang đang mở"
            : "bảng nháp"}
          . Phần cắt là ảnh, không tìm kiếm hay chọn được chữ. Bút viết sẽ bật
          sau khi chèn.
        </p>
        {error && (
          <p className="dialog-error" role="alert">
            {error}
          </p>
        )}
        <button
          className="primary"
          disabled={!image}
          onClick={() => void insert()}
        >
          Chèn vào bảng hiện tại
        </button>
      </div>
    </fieldset>
  );
}
