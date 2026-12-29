import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import type { LessonSession } from "../modules/board/lesson-session.ts";
import { Icon } from "./Icon.tsx";
export function ScratchpadControls({
  session,
  section,
}: {
  session: LessonSession;
  section: "toggle" | "layout";
}) {
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot),
    layout = state.view.layout;
  const [clearing, setClearing] = useState(false),
    dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (clearing) dialog.current?.showModal();
    else dialog.current?.close();
  }, [clearing]);
  const hidden =
    state.view.hidden.scratch || state.presentation || state.laser !== null;
  const update = (value: Partial<typeof layout>) =>
    session.updateView({ layout: { ...layout, ...value } });
  if (section === "toggle")
    return (
      <button
        type="button"
        aria-label={layout.open ? "Đóng bảng nháp" : "Mở bảng nháp"}
        title={layout.open ? "Đóng bảng nháp" : "Mở bảng nháp"}
        aria-pressed={layout.open}
        onClick={() => {
          if (layout.open) {
            session.engines.get("scratchpad")?.cancel();
            session.activate("main");
          }
          update({ open: !layout.open });
          if (!layout.open) session.activate("scratchpad");
        }}
      >
        <Icon name={layout.open ? "scratchClose" : "scratch"} />
        <span className="action-label">Bảng nháp</span>
      </button>
    );
  if (!layout.open) return null;
  return (
    <nav className="surface-controls" aria-label="Các vùng viết">
      <div className="surface-picker">
        <button
          aria-label="Bảng chính"
          title="Bảng chính"
          aria-pressed={state.active === "main"}
          onClick={() => session.activate("main")}
        >
          <Icon name="notebook" />
          <span>Bảng chính</span>
        </button>
        <button
          aria-label="Bảng nháp"
          title="Bảng nháp"
          aria-pressed={state.active === "scratchpad"}
          onClick={() => session.activate("scratchpad")}
        >
          <Icon name="scratch" />
          <span>Bảng nháp</span>
        </button>
      </div>
      {!hidden ? (
        <>
          <label>
            <span>Vị trí</span>
            <select
              aria-label="Vị trí bảng nháp"
              value={layout.dock}
              onChange={(e) =>
                update({ dock: e.target.value as "right" | "bottom" })
              }
            >
              <option value="right">Bên phải</option>
              <option value="bottom">Bên dưới</option>
            </select>
          </label>
          <label>
            <span>Kích thước</span>
            <input
              aria-label="Kích thước bảng nháp (%)"
              type="number"
              min={20}
              max={65}
              step={5}
              value={Math.round(layout.ratio * 100)}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (n >= 20 && n <= 65) update({ ratio: n / 100 });
              }}
            />
            %
          </label>
          <button
            aria-label="Đặt lại chế độ xem bảng nháp"
            title="Đặt lại chế độ xem bảng nháp"
            onClick={() => session.engines.get("scratchpad")?.resetView()}
          >
            <Icon name="restart" />
          </button>
          <button
            className="surface-clear"
            aria-label="Xóa nội dung bảng nháp"
            title="Xóa nội dung bảng nháp"
            disabled={session.workspace.readOnly || state.presentation}
            onClick={() => setClearing(true)}
          >
            <Icon name="trash" />
          </button>
        </>
      ) : null}
      <dialog
        ref={dialog}
        aria-labelledby="clear-scratchpad-title"
        onCancel={() => setClearing(false)}
      >
        <h2 id="clear-scratchpad-title">Xóa nội dung bảng nháp?</h2>
        <p>
          Mọi đối tượng trên bảng nháp sẽ bị xóa. Bảng chính vẫn giữ nguyên. Bạn
          có thể hoàn tác trước khi đóng bài giảng.
        </p>
        <div className="dialog-actions">
          <button onClick={() => setClearing(false)}>Hủy</button>
          <button
            className="danger"
            onClick={() => {
              session.engines.get("scratchpad")?.clearSurface();
              setClearing(false);
            }}
          >
            Xóa nội dung bảng nháp
          </button>
        </div>
      </dialog>
    </nav>
  );
}
export function WorkspaceLayout({
  session,
  children,
}: {
  session: LessonSession;
  children: ReactNode;
}) {
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot),
    layout = state.view.layout,
    ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 1200, height: 800 });
  useEffect(() => {
    const node = ref.current!;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const b = node.getBoundingClientRect();
        setSize((old) =>
          old.width === b.width && old.height === b.height
            ? old
            : { width: b.width, height: b.height },
        );
      });
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  const preferred =
    layout.dock === "right" && size.width >= 648 ? "right" : "bottom";
  const span = (preferred === "right" ? size.width : size.height) - 8;
  const minimum = preferred === "right" ? 320 : 300;
  const split = layout.open && span >= minimum * 2;
  const low = Math.max(0.2, minimum / Math.max(span, 1)),
    high = Math.min(0.65, 1 - minimum / Math.max(span, 1));
  const ratio = split
    ? Math.max(low, Math.min(high, layout.ratio))
    : layout.ratio;
  const change = (next: number) =>
    session.updateView({
      layout: { ...layout, ratio: Math.max(0.2, Math.min(0.65, next)) },
    });
  return (
    <div
      ref={ref}
      className="surface-workspace"
      data-mode={split ? preferred : "single"}
      data-open={layout.open}
      data-active={state.active}
      style={{ "--scratch-ratio": ratio } as React.CSSProperties}
    >
      {children}
      <div
        className="scratch-divider"
        role="separator"
        tabIndex={0}
        aria-label="Đổi kích thước bảng nháp"
        aria-orientation={preferred === "right" ? "vertical" : "horizontal"}
        aria-valuemin={Math.round(low * 100)}
        aria-valuemax={Math.round(high * 100)}
        aria-valuenow={Math.round(ratio * 100)}
        hidden={!split}
        onKeyDown={(e) => {
          const bigger = preferred === "right" ? "ArrowLeft" : "ArrowUp",
            smaller = preferred === "right" ? "ArrowRight" : "ArrowDown";
          if ([bigger, smaller, "Home", "End"].includes(e.key)) {
            e.preventDefault();
            change(
              e.key === "Home"
                ? low
                : e.key === "End"
                  ? high
                  : ratio + (e.key === bigger ? 0.05 : -0.05),
            );
          }
        }}
        onPointerDown={(e) => {
          for (const engine of session.engines.values()) engine.cancel();
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId) || !e.buttons)
            return;
          const b = ref.current!.getBoundingClientRect();
          const n =
            preferred === "right"
              ? (b.right - e.clientX) / b.width
              : (b.bottom - e.clientY) / b.height;
          change(Math.max(low, Math.min(high, n)));
        }}
        onPointerUp={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            e.currentTarget.releasePointerCapture(e.pointerId);
        }}
      >
        <span className="divider-grip" aria-hidden="true" />
      </div>
    </div>
  );
}
