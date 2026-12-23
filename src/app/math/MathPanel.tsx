import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { BoardEngine } from "../../modules/board/engine.ts";
import type { MathPanelRequest } from "../../modules/board/editing.ts";
import { MathWorkerClient } from "../../modules/math/worker-client.ts";
import { GraphDialog } from "./GraphDialog.tsx";
import { VariationDialog } from "./VariationDialog.tsx";
import { Calculator } from "./Calculator.tsx";
import { Icon } from "../Icon.tsx";
import "../context-tools.css";
import "./math.css";

export default function MathPanel({
  engine,
  request,
  readOnly,
}: {
  engine: BoardEngine;
  request: MathPanelRequest;
  readOnly: boolean;
}) {
  const [worker] = useState(() => new MathWorkerClient());
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => engine.editing.closeMath();
  useEffect(() => {
    const node = dialog.current;
    const opener = document.activeElement;
    node?.showModal();
    if (
      request.kind === "calculator" &&
      window.matchMedia("(pointer:coarse)").matches
    )
      return cleanup;
    node
      ?.querySelector<HTMLInputElement>("input.math-input")
      ?.focus({ preventScroll: true });
    return cleanup;
    function cleanup() {
      worker.close();
      if (node?.open) node.close();
      if (opener instanceof HTMLElement && opener.isConnected)
        opener.focus({ preventScroll: true });
    }
  }, [worker, request.kind]);
  let title: string;
  let panel: ReactNode;
  const original = request.shape?.props.figure;
  if (request.kind === "graph") {
    title = request.shape ? "Sửa đồ thị hàm số" : "Đồ thị hàm số";
    panel = (
      <GraphDialog
        worker={worker}
        original={original?.kind === "graph" ? original : undefined}
        editing={!!request.shape}
        onSave={(figure, dimensions) => {
          const saved = engine.editing.saveMath(figure, dimensions);
          if (saved) close();
          return saved;
        }}
      />
    );
  } else if (request.kind === "variation") {
    title = request.shape ? "Sửa bảng biến thiên" : "Bảng biến thiên";
    panel = (
      <VariationDialog
        worker={worker}
        original={original?.kind === "variation" ? original : undefined}
        editing={!!request.shape}
        onSave={(figure, dimensions) => {
          const saved = engine.editing.saveMath(figure, dimensions);
          if (saved) close();
          return saved;
        }}
      />
    );
  } else {
    title = "Máy tính khoa học";
    panel = (
      <Calculator
        worker={worker}
        readOnly={readOnly}
        onClose={close}
        onInsert={(text) => engine.editing.insertCalculation(text)}
      />
    );
  }
  return (
    <dialog
      className={
        request.kind === "calculator"
          ? "context-panel context-panel-edge math-dialog calculator-dialog"
          : "context-panel context-panel-edge math-dialog"
      }
      ref={dialog}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <header className="context-panel-heading math-dialog-header">
        <h2 id={id}>{title}</h2>
        <button
          type="button"
          className="context-panel-close"
          aria-label="Đóng"
          title="Đóng (Esc)"
          onClick={close}
        >
          <Icon name="close" />
        </button>
      </header>
      {panel}
    </dialog>
  );
}
