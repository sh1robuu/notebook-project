import { lazy, Suspense, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { BoardEngine } from "../../modules/board/engine.ts";
import type { MathPanelRequest } from "../../modules/board/editing.ts";
import { Icon } from "../Icon.tsx";
import { useQuickMath, toggleQuickMath } from "./useQuickMath.ts";
import DesmosDialog from "./DesmosDialog.tsx";

const MathPanel = lazy(() => import("./MathPanel.tsx"));
const tools = [
  ["graph", "Đồ thị hàm số"],
  ["variation", "Bảng biến thiên"],
  ["calculator", "Máy tính khoa học"],
] as const;

export function MathTools({
  engine,
  request,
  readOnly,
}: {
  engine: BoardEngine;
  request: MathPanelRequest | null;
  readOnly: boolean;
}) {
  const disclosure = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const [desmos, setDesmos] = useState<"open" | "closed" | null>(null);
  const enabled = useQuickMath();
  const editing = engine.editing;
  return (
    <>
      <details className="math-tools" data-tool-disclosure ref={disclosure}>
        <summary
          className="chrome-control"
          ref={summary}
          role="button"
          aria-label="Công cụ toán"
          title="Công cụ toán"
        >
          <Icon name="graph" />
          <span className="action-label">Toán</span>
        </summary>
        <div className="math-tool-list">
          {tools.map(([kind, label]) => (
            <button
              key={kind}
              type="button"
              disabled={readOnly && kind !== "calculator"}
              onClick={() => {
                if (disclosure.current) disclosure.current.open = false;
                summary.current?.focus();
                editing.openMath(kind);
              }}
            >
              <Icon name={kind} />
              {label}
            </button>
          ))}
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => {
              if (disclosure.current) disclosure.current.open = false;
              summary.current?.focus();
              setDesmos("open");
            }}
          >
            <Icon name="desmos" />
            Desmos
          </button>
          <button
            type="button"
            role="switch"
            aria-label="Tự tính trên bảng"
            aria-checked={enabled}
            onClick={toggleQuickMath}
          >
            Tự tính trên bảng<span>{enabled ? "Bật" : "Tắt"}</span>
          </button>
        </div>
      </details>
      {desmos &&
        createPortal(
          <DesmosDialog
            open={desmos === "open"}
            onClose={() => setDesmos("closed")}
          />,
          engine.pages.editor.getContainer().closest(".workspace") ??
            document.body,
        )}
      {request
        ? createPortal(
            <Suspense fallback={<p role="status">Đang mở công cụ toán…</p>}>
              <MathPanel
                key={
                  request.scope +
                  ":" +
                  request.kind +
                  ":" +
                  (request.shape?.id ?? "new")
                }
                request={request}
                engine={engine}
                readOnly={readOnly}
              />
            </Suspense>,
            engine.pages.editor.getContainer().closest(".workspace") ??
              document.body,
          )
        : null}
    </>
  );
}
