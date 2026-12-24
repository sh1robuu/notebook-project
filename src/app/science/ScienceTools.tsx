import { lazy, Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useValue } from "tldraw";
import type { TLShapeId } from "tldraw";
import type { BoardEngine } from "../../modules/board/engine.ts";
const Studio = lazy(() => import("./Studio.tsx"));
export function ScienceTools({
  engine,
  readOnly,
}: {
  engine: BoardEngine;
  readOnly: boolean;
}) {
  const ed = engine.pages.editor,
    page = useValue("trang khoa học", () => ed.getCurrentPageId(), [ed]);
  const [req, open] = useState<{
    scope: string;
    id?: TLShapeId;
    state?: unknown;
  }>();
  useEffect(() => {
    const host = ed.getContainer();
    const edit = (event: Event) => {
      if (readOnly) return;
      const id = (event as CustomEvent<TLShapeId>).detail,
        s = ed.getShape(id);
      if (s?.type === "image" && s.meta.science && !s.isLocked)
        open({ id, state: s.meta.science, scope: engine.scope() });
    };
    const dbl = (event: MouseEvent) => {
      if (!ed.isIn("select") || readOnly) return;
      const shape = ed.getShapeAtPoint(
        ed.screenToPage({ x: event.clientX, y: event.clientY }),
        { hitInside: true },
      );
      if (shape?.type === "image" && shape.meta.science && !shape.isLocked) {
        event.preventDefault();
        event.stopPropagation();
        ed.cancel();
        open({
          id: shape.id,
          state: shape.meta.science,
          scope: engine.scope(),
        });
      }
    };
    host.addEventListener("science-edit", edit);
    host.addEventListener("dblclick", dbl, true);
    return () => {
      host.removeEventListener("science-edit", edit);
      host.removeEventListener("dblclick", dbl, true);
    };
  }, [engine, ed, readOnly]);
  useEffect(() => open(undefined), [page]);
  return (
    <>
      <button
        type="button"
        aria-label="Phòng khoa học"
        title="Phòng khoa học · Mô phỏng và dụng cụ"
        disabled={readOnly}
        onClick={() => open({ scope: engine.scope() })}
      >
        <svg
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <path d="M9 3h6m-5 0v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M8 13q2-1 4 0t4 0" />
          <circle cx="13" cy="17" r=".7" />
        </svg>
        <span className="action-label">Khoa học</span>
      </button>
      {req &&
        req.scope === engine.scope() &&
        !readOnly &&
        createPortal(
          <Suspense fallback={<p role="status">Đang mở phòng khoa học…</p>}>
            <Studio
              engine={engine}
              request={req}
              close={() => open(undefined)}
            />
          </Suspense>,
          document.body,
        )}
    </>
  );
}
