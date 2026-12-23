import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useId,
} from "react";
import type { BoardEngine } from "../modules/board/engine.ts";
import { quickMath } from "../modules/math/quickMath.ts";
import { useQuickMath } from "./math/useQuickMath.ts";
export function EquationDialog({ engine }: { engine: BoardEngine }) {
  const enabled = useQuickMath();
  const id = useId();
  const c = engine.editing,
    state = useSyncExternalStore(c.subscribe, c.getSnapshot),
    dialog = useRef<HTMLDialogElement>(null),
    [source, setSource] = useState("");
  const answer = enabled ? quickMath(source) : null;
  useEffect(() => {
    if (state.equation) {
      setSource(state.equation.source);
      dialog.current?.showModal();
    } else dialog.current?.close();
  }, [state.equation]);
  return (
    <dialog
      ref={dialog}
      className="context-panel context-panel-edge equation-panel"
      aria-labelledby={id + "-title"}
      onCancel={(e) => {
        e.preventDefault();
        c.closeEquation();
      }}
    >
      <header className="context-panel-heading">
        <h2 id={id + "-title"}>Công thức toán học</h2>
      </header>
      <label htmlFor={id + "-source"}>Mã LaTeX</label>
      <textarea
        id={id + "-source"}
        aria-label="Mã LaTeX"
        value={source}
        onChange={(e) => setSource(e.target.value)}
        maxLength={4000}
        rows={5}
        spellCheck={false}
        autoFocus
      />
      {answer && (
        <div className="equation-answer">
          <output>
            Kết quả <strong>{answer.display}</strong>
          </output>
          <button
            type="button"
            onClick={() => setSource(source.trimEnd() + answer.suffix)}
          >
            Thêm kết quả
          </button>
        </div>
      )}
      <p>
        Bạn có thể sửa mã sau khi lưu. Nếu KaTeX không hỗ trợ một lệnh, bảng sẽ
        giữ lại mã và báo lỗi hiển thị.
      </p>
      {state.message ? <p role="status">{state.message}</p> : null}
      <div className="dialog-actions">
        <button onClick={() => c.closeEquation()}>Hủy</button>
        <button className="primary" onClick={() => c.saveEquation(source)}>
          Lưu công thức
        </button>
      </div>
    </dialog>
  );
}
