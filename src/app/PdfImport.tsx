import { PdfClip } from "./PdfClip.tsx";
import { Icon } from "./Icon.tsx";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { BoardEngine } from "../modules/board/engine.ts";
import type { PdfSource } from "../modules/pdf/sources.ts";
import { inspectPdf, abortError } from "../modules/pdf/runtime.ts";
import { importedLesson } from "../modules/pdf/import.ts";
import { beginOperation } from "../modules/workspace/activity.ts";
export function PdfImport({ engine }: { engine: BoardEngine }) {
  const session = engine.session,
    ui = useSyncExternalStore(session.subscribe, session.getSnapshot);
  const [open, setOpen] = useState(false),
    [progress, setProgress] = useState(""),
    [error, setError] = useState(""),
    [fileLabel, setFileLabel] = useState(""),
    [busy, setBusy] = useState(false),
    [committing, setCommitting] = useState(false),
    [candidate, setCandidate] = useState<{
      source: PdfSource;
      password?: string;
    }>(),
    [password, setPassword] = useState(""),
    [passwordPrompt, setPasswordPrompt] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    abort = useRef<AbortController | null>(null),
    answer = useRef<((value: string) => void) | null>(null);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);
  useEffect(
    () => () => {
      abort.current?.abort();
      answer.current = null;
    },
    [],
  );
  function cancel() {
    if (committing) return;
    abort.current?.abort();
    answer.current = null;
    setPassword("");
    setPasswordPrompt(false);
    setCandidate(undefined);
    setOpen(false);
    setProgress("");
    setFileLabel("");
    setBusy(false);
  }
  async function choose(file: File) {
    const finish = beginOperation("Kiểm tra PDF");
    setFileLabel(
      file.name + " · " + file.size.toLocaleString("vi-VN") + " byte",
    );
    abort.current?.abort();
    const job = new AbortController();
    abort.current = job;
    const scope = session.scope();
    setOpen(true);
    setCandidate(undefined);
    setError("");
    setBusy(true);
    try {
      const result = await inspectPdf(
        file,
        job.signal,
        setProgress,
        (wrong) =>
          new Promise((resolve, reject) => {
            if (job.signal.aborted) {
              reject(abortError());
              return;
            }
            setError(wrong ? "Mật khẩu PDF chưa đúng. Hãy thử lại." : "");
            setPassword("");
            setPasswordPrompt(true);
            const cancelled = () => reject(abortError());
            answer.current = (value) => {
              job.signal.removeEventListener("abort", cancelled);
              resolve(value);
            };
            job.signal.addEventListener("abort", cancelled, {
              once: true,
            });
          }),
      );
      if (job.signal.aborted || scope !== session.scope()) throw abortError();
      setCandidate(result);
      setProgress("Đã kiểm tra PDF gốc. Bài giảng chưa thay đổi.");
    } catch (e) {
      if (!job.signal.aborted)
        setError(e instanceof Error ? e.message : "Không nhập được PDF.");
    } finally {
      finish();
      if (abort.current === job) {
        setBusy(false);
        setPasswordPrompt(false);
        setPassword("");
        answer.current = null;
        abort.current = null;
      }
    }
  }
  async function commit(mode: "append" | "replace") {
    if (!candidate || committing) return;
    const finish = beginOperation("Lưu PDF vào bài giảng");
    setCommitting(true);
    setError("");
    try {
      for (const e of session.engines.values()) e.cancel();
      const main = session.engines.get("main");
      if (!main) throw new Error("Bảng chính chưa sẵn sàng.");
      const bounds = main.pages.editor.getViewportScreenBounds();
      const next = importedLesson(
        session.getLesson(),
        candidate.source,
        mode,
        bounds,
      );
      await session.restore(
        next,
        candidate.password !== undefined
          ? { [candidate.source.id]: candidate.password }
          : undefined,
      );
      setCandidate(undefined);
      setOpen(false);
      setPassword("");
      setProgress("");
      session.notify(
        "Đã nhập PDF và giữ lại tệp gốc. Bạn có thể sửa ghi chú hoặc quay lại bài giảng trước.",
      );
    } catch (e) {
      setError(
        `${e instanceof Error ? e.message : "Không nhập được PDF."} Bài giảng trước và bảng nháp vẫn được giữ lại.`,
      );
    } finally {
      finish();
      setCommitting(false);
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    window.addEventListener(
      "dragover",
      (ev) => {
        if (
          Array.from(ev.dataTransfer?.items ?? []).some(
            (i) => i.type === "application/pdf",
          )
        )
          ev.preventDefault();
      },
      { capture: true, signal: controller.signal },
    );
    window.addEventListener(
      "drop",
      (ev) => {
        const files = Array.from(ev.dataTransfer?.files ?? []),
          pdf = files.find(
            (f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name),
          );
        if (!pdf) return;
        ev.preventDefault();
        ev.stopImmediatePropagation();
        if (session.workspace.readOnly || session.state.presentation) return;
        if (committing || busy) return;
        if (files.length !== 1) {
          setError("Mỗi lần chỉ thả một tệp PDF.");
          setOpen(true);
          return;
        }
        void choose(pdf);
      },
      { capture: true, signal: controller.signal },
    );
    return () => controller.abort();
  });
  return (
    <>
      <button
        disabled={session.workspace.readOnly || ui.presentation || committing}
        onClick={() => {
          setError("");
          setOpen(true);
        }}
      >
        <Icon name="portrait" />
        Nhập PDF
      </button>
      {createPortal(
        <dialog
          ref={dialog}
          className={
            candidate
              ? "context-panel pdf-clip-panel"
              : "context-panel context-panel-edge document-import-panel"
          }
          aria-labelledby="pdf-import-title"
          onCancel={(ev) => {
            ev.preventDefault();
            cancel();
          }}
        >
          <header className="context-panel-heading">
            <h2 id="pdf-import-title">Nhập PDF</h2>
          </header>
          <p hidden={!!candidate}>
            Chọn hoặc thả một tệp PDF trên thiết bị, tối đa 50 MB và 200 trang.
            Tài liệu được lưu trên thiết bị này.
          </p>
          <label className="pdf-choose-file">
            <span>{candidate ? "Đổi tệp PDF" : "Chọn tệp PDF"}</span>
            <span>{fileLabel || "Chưa chọn tệp"}</span>
            <input
              type="file"
              aria-label="Tệp PDF"
              accept=".pdf,application/pdf"
              disabled={busy || committing}
              onChange={(ev) => {
                const f = ev.target.files?.[0];
                ev.target.value = "";
                if (f) void choose(f);
              }}
            />
          </label>
          {progress && !candidate ? <p role="status">{progress}</p> : null}
          {passwordPrompt ? (
            <form
              onSubmit={(ev) => {
                ev.preventDefault();
                const resolve = answer.current;
                answer.current = null;
                setPasswordPrompt(false);
                resolve?.(password);
                setPassword("");
              }}
            >
              <label>
                Mật khẩu PDF
                <input
                  type="password"
                  autoComplete="off"
                  value={password}
                  onChange={(ev) => setPassword(ev.target.value)}
                  autoFocus
                />
              </label>
              <button type="submit">Mở bằng mật khẩu</button>
            </form>
          ) : null}
          {candidate ? (
            <>
              <PdfClip
                key={candidate.source.id}
                engine={engine}
                source={candidate.source}
                password={candidate.password}
                busy={committing}
                lock={setCommitting}
                done={cancel}
              />
              <p>
                <strong>
                  Nhập toàn bộ {candidate.source.pages.length} trang
                </strong>
              </p>
              <p>
                Bài hiện tại sẽ được lưu trước. Chỉ nhập PDF sau khi kiểm tra và
                lưu thành công. Lịch sử hoàn tác trên bảng chính sẽ bị xóa. Chọn
                Bài giảng trước để quay lại. Nội dung và chế độ xem bảng nháp
                vẫn giữ nguyên.
              </p>
              {candidate.source.pages.some((p) => p.rasterOnly) ? (
                <p>
                  Ghi chú có sẵn trong PDF chỉ hiển thị dưới dạng ảnh tĩnh. Nền
                  của các trang này sẽ được xuất thành ảnh 144 dpi trong PDF.
                </p>
              ) : null}
              {candidate.source.encrypted ? (
                <p>
                  Tệp gốc vẫn được mã hóa. Bạn cần mở khóa lại mỗi khi mở bài
                  giảng. Mật khẩu không được lưu.
                </p>
              ) : null}
            </>
          ) : null}
          {error ? (
            <p role="alert" className="dialog-error">
              {error}
            </p>
          ) : null}
          <div className="dialog-actions">
            <button disabled={committing} onClick={cancel}>
              {busy ? "Hủy nhập" : "Hủy"}
            </button>
            <button
              disabled={!candidate || busy || committing}
              onClick={() => void commit("append")}
            >
              Thêm các trang PDF vào cuối
            </button>
            <button
              className={candidate ? undefined : "primary"}
              disabled={!candidate || busy || committing}
              onClick={() => void commit("replace")}
            >
              {committing ? "Đang lưu…" : "Thay các trang trên bảng chính"}
            </button>
          </div>
        </dialog>,
        engine.pages.editor.getContainer().closest(".workspace") ??
          document.body,
      )}
    </>
  );
}
