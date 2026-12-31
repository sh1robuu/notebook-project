import { Icon } from "../Icon.tsx";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import type { BoardEngine } from "../../modules/board/engine.ts";
import { PPTX_MIME } from "../../modules/pptx/model.ts";
import type { PptxImportResult } from "../../modules/pptx/model.ts";
import { missingSlideFonts } from "../../modules/pptx/render.ts";
import { SlideCanvas } from "./SlideCanvas.tsx";
import { SlideWarnings } from "./SlideControls.tsx";
import { beginOperation } from "../../modules/workspace/activity.ts";

const isPptx = (file: File) =>
  file.type === PPTX_MIME || /\.pptx$/i.test(file.name);

export function PptxImport({ engine }: { engine: BoardEngine }) {
  const { session } = engine;
  const ui = useSyncExternalStore(session.subscribe, session.getSnapshot);
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [progress, setProgress] = useState(""),
    [preview, setPreview] = useState(0);
  const [candidate, setCandidate] = useState<{
    scope: string;
    result: PptxImportResult;
  }>();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const job = useRef<AbortController | null>(null);
  const commitInFlight = useRef(false);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else if (dialog.current?.open) {
      dialog.current.close();
      trigger.current?.focus();
    }
  }, [open]);
  useEffect(() => () => job.current?.abort(), []);
  const choose = useCallback(
    async (file: File) => {
      if (
        commitInFlight.current ||
        session.workspace.readOnly ||
        session.state.presentation
      )
        return;
      const finish = beginOperation("Kiểm tra PowerPoint");
      job.current?.abort();
      const next = new AbortController();
      job.current = next;
      const scope = session.scope();
      setOpen(true);
      setError("");
      setCandidate(undefined);
      setPreview(0);
      setBusy(true);
      setProgress("Đang đọc " + file.name + "…");
      try {
        const { inspectPptx } = await import("../../modules/pptx/import.ts");
        next.signal.throwIfAborted();
        const result = await inspectPptx(file, next.signal, setProgress);
        next.signal.throwIfAborted();
        if (session.scope() !== scope)
          throw new Error("Bài giảng đã thay đổi khi kiểm tra tệp.");
        setCandidate({ scope, result });
        setProgress(
          "Có thể nhập tệp. Hãy xem trước và kiểm tra các lưu ý về tương thích.",
        );
      } catch (e) {
        if (!next.signal.aborted) {
          setError(
            e instanceof Error ? e.message : "Không nhập được PowerPoint.",
          );
          setProgress("");
        }
      } finally {
        finish();
        if (job.current === next) {
          job.current = null;
          setBusy(false);
        }
      }
    },
    [session],
  );
  useEffect(() => {
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    window.addEventListener(
      "dragover",
      (event) => {
        if (
          Array.from(event.dataTransfer?.items ?? []).some(
            (item) => item.type === PPTX_MIME,
          )
        )
          event.preventDefault();
      },
      options,
    );
    window.addEventListener(
      "drop",
      (event) => {
        const files = Array.from(event.dataTransfer?.files ?? []);
        const file = files.find(isPptx);
        if (!file) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (
          commitInFlight.current ||
          session.workspace.readOnly ||
          session.state.presentation
        )
          return;
        if (files.length === 1) void choose(file);
        else {
          job.current?.abort();
          setCandidate(undefined);
          setProgress("");
          setError("Mỗi lần chỉ thả một tệp PowerPoint.");
          setOpen(true);
        }
      },
      options,
    );
    return () => controller.abort();
  }, [choose, session]);
  function close() {
    if (commitInFlight.current) return;
    job.current?.abort();
    job.current = null;
    setBusy(false);
    setOpen(false);
    setCandidate(undefined);
    setProgress("");
    setError("");
  }
  async function confirm() {
    if (!candidate || commitInFlight.current) return;
    const finish = beginOperation("Lưu trang chiếu");
    commitInFlight.current = true;
    setSaving(true);
    setError("");
    try {
      const { importedSlideLesson } =
        await import("../../modules/pptx/lesson-import.ts");
      if (
        session.scope() !== candidate.scope ||
        session.workspace.readOnly ||
        session.state.presentation
      )
        throw new Error(
          "Bài giảng đã thay đổi. Hãy kiểm tra lại tệp PowerPoint.",
        );
      for (const e of session.engines.values()) e.cancel();
      const viewport = engine.pages.editor.getViewportScreenBounds();
      const next = importedSlideLesson(
        session.getLesson(),
        candidate.result,
        "append",
        viewport,
      );
      await session.restore(next);
      session.notify(
        "Đã nhập PowerPoint và lưu tệp gốc trên thiết bị. Bạn có thể sửa ghi chú.",
      );
      setOpen(false);
      setCandidate(undefined);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Không lưu được các trang chiếu.",
      );
    } finally {
      finish();
      commitInFlight.current = false;
      setSaving(false);
    }
  }
  const deck = candidate?.result.document;
  const slide = deck?.slides[preview];
  const fonts = useMemo(() => (slide ? missingSlideFonts(slide) : []), [slide]);
  return (
    <>
      <button
        ref={trigger}
        disabled={session.workspace.readOnly || ui.presentation}
        onClick={() => setOpen(true)}
      >
        <Icon name="slides" />
        Nhập PowerPoint
      </button>
      {createPortal(
        <dialog
          ref={dialog}
          className="context-panel context-panel-edge document-import-panel pptx-import"
          aria-labelledby="pptx-import-title"
          onCancel={(event) => {
            event.preventDefault();
            close();
          }}
        >
          <header className="context-panel-heading">
            <h2 id="pptx-import-title">Nhập PowerPoint</h2>
          </header>
          <p>
            Chọn hoặc thả tệp .pptx vào đây. Nội dung được lưu trên thiết bị
            này.
          </p>
          <label>
            Chọn tệp PPTX
            <input
              type="file"
              accept={".pptx," + PPTX_MIME}
              disabled={saving}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) void choose(file);
              }}
            />
          </label>
          {progress ? <p role="status">{progress}</p> : null}
          {candidate && deck && slide ? (
            <>
              <label>
                Xem trước trang chiếu
                <select
                  value={preview}
                  onChange={(event) => setPreview(Number(event.target.value))}
                >
                  {deck.slides.map((s, i) => (
                    <option key={s.id} value={i}>
                      {i + 1} · {s.title}
                      {s.hidden ? " (ẩn)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <p>
                {deck.slides.length} trang chiếu · {Math.round(deck.width)} ×{" "}
                {Math.round(deck.height)} đơn vị trang chiếu. Bản xem trước hiển
                thị tất cả các bước được hỗ trợ.
              </p>
              <div
                className="pptx-preview"
                style={{
                  maxWidth: Math.min(480, (230 * deck.width) / deck.height),
                }}
              >
                <SlideCanvas
                  key={slide.id}
                  deck={deck}
                  slide={slide}
                  sources={candidate.result.sources}
                />
              </div>
              {deck.diagnostics.length > 0 && (
                <div>
                  <p>
                    Kiểm tra các trang có cảnh báo trước khi dạy. Nếu cần giữ
                    nguyên bố cục, hãy xuất PDF từ PowerPoint rồi nhập PDF vào
                    bảng.
                  </p>
                  {deck.slides.map((item, i) =>
                    deck.diagnostics.some((d) => d.slideId === item.id) ? (
                      <button
                        key={item.id}
                        aria-pressed={preview === i}
                        onClick={() => setPreview(i)}
                      >
                        Trang {i + 1}
                      </button>
                    ) : null,
                  )}
                  {deck.diagnostics
                    .filter((d) => d.slideId === slide.id)
                    .map((d, i) => (
                      <p key={i}>{d.message}</p>
                    ))}
                </div>
              )}
              <SlideWarnings
                diagnostics={deck.diagnostics}
                missingFonts={fonts}
              />
            </>
          ) : null}
          {error ? (
            <p role="alert" className="dialog-error">
              {error}
            </p>
          ) : null}
          <div className="dialog-actions">
            <button disabled={saving} onClick={close}>
              {busy ? "Hủy nhập" : "Đóng"}
            </button>
            <button
              className="primary"
              disabled={!candidate || busy || saving}
              onClick={() => void confirm()}
            >
              {saving ? "Đang lưu trang chiếu…" : "Thêm trang chiếu"}
            </button>
          </div>
        </dialog>,
        engine.pages.editor.getContainer().closest(".workspace") ??
          document.body,
      )}
    </>
  );
}
