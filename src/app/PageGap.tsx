import { useEffect, useRef, useState } from "react";
import { useValue } from "tldraw";
import type { PageController } from "../modules/board/pages.ts";
import { gapLayout, insertGap, planGap } from "../modules/board/page-gap.ts";
import { validatePaper } from "../modules/workspace/lesson-view.ts";
import "./page-gap.css";

export function PageGap({
  pages,
  close,
}: {
  pages: PageController;
  close: () => void;
}) {
  const { editor } = pages;
  const dialog = useRef<HTMLDialogElement>(null);
  const drag = useRef<{
    pointer: number;
    y: number;
    cut: string;
    height: string;
  } | null>(null);
  const page = useValue("gap page", () => editor.getCurrentPage(), [editor]);
  const paper = validatePaper(page.meta.paper);
  const layout = useValue("gap bounds", () => gapLayout(editor), [editor]);
  const view = useValue(
    "gap viewport",
    () => editor.getViewportScreenBounds(),
    [editor],
  );
  const camera = useValue("gap camera", () => editor.getCamera(), [editor]);
  const [cut, setCut] = useState(() =>
    String(
      Math.max(
        0,
        Math.min(
          paper.height,
          Math.round(editor.getViewportPageBounds().center.y),
        ),
      ),
    ),
  );
  const [height, setHeight] = useState(
    paper.pattern === "ruled" ? "112" : "96",
  );
  const [message, setMessage] = useState<string>();
  const plan = planGap(
    paper,
    layout,
    cut === "" ? NaN : Number(cut),
    Number(height),
  );
  const error = "error" in plan ? plan.error : message;
  const line = (Number(cut) + camera.y) * camera.z;
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="page-gap"
      ref={dialog}
      aria-labelledby="gap-title"
      onCancel={close}
    >
      <div
        className="gap-target"
        style={{ left: view.x, top: view.y, width: view.w, height: view.h }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          const at = editor.screenToPage({ x: e.clientX, y: e.clientY });
          if (at.y < 0 || at.y > paper.height || at.x < 0 || at.x > paper.width)
            return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { pointer: e.pointerId, y: e.clientY, cut, height };
          setMessage(undefined);
          setCut(String(Math.round(at.y)));
        }}
        onPointerMove={(e) => {
          if (drag.current?.pointer !== e.pointerId) return;
          const delta = e.clientY - drag.current.y;
          if (delta > 3)
            setHeight(String(Math.max(1, Math.round(delta / camera.z))));
        }}
        onPointerCancel={(e) => {
          if (drag.current?.pointer !== e.pointerId) return;
          setCut(drag.current.cut);
          setHeight(drag.current.height);
          drag.current = null;
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.pointer === e.pointerId) drag.current = null;
        }}
      >
        <div
          className="gap-band"
          data-error={!!error}
          style={{
            left: camera.x * camera.z,
            width: paper.width * camera.z,
            top: line,
            height: Math.max(0, Number(height) * camera.z),
          }}
        />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (error) return;
          const failure = insertGap(
            pages,
            page.id,
            Number(cut),
            Number(height),
          );
          if (failure) setMessage(failure);
          else close();
        }}
      >
        <strong id="gap-title">Chèn khoảng trống</strong>
        <p>Chạm vào trang để chọn vị trí. Kéo xuống để đặt chiều cao.</p>
        <div className="gap-fields">
          <label>
            Từ đầu trang (px)
            <input
              type="number"
              min="0"
              max={paper.height}
              required
              value={cut}
              onChange={(e) => {
                setCut(e.target.value);
                setMessage(undefined);
              }}
            />
          </label>
          <label>
            Chiều cao (px)
            <input
              type="number"
              min="1"
              required
              value={height}
              onChange={(e) => {
                setHeight(e.target.value);
                setMessage(undefined);
              }}
            />
          </label>
        </div>
        <p role="status">
          {"error" in plan
            ? plan.error
            : (message ??
              `Dời ${plan.move.length} đối tượng xuống. Trang sẽ cao ${plan.paper.height} px.`)}
        </p>
        <div className="dialog-actions">
          <button type="button" onClick={close}>
            Hủy
          </button>
          <button type="submit" disabled={!!error}>
            Chèn
          </button>
        </div>
      </form>
    </dialog>
  );
}
