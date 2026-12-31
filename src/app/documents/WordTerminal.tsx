import { Icon } from "../Icon.tsx";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { BoardEngine } from "../../modules/board/engine.ts";
import {
  emptyDocument,
  walkBlocks,
  documentText,
  validateDocument,
} from "../../modules/documents/model.ts";
import type {
  DocumentModel,
  DocumentImportResult,
  DocumentBlock,
} from "../../modules/documents/model.ts";
import type { DocumentSources } from "../../modules/documents/sources.ts";
import {
  replaceBlock,
  insertParagraph,
  deleteBlock,
} from "../../modules/documents/terminal-model.ts";
import { compileDocument } from "../../modules/documents/layout.ts";
import { beginOperation } from "../../modules/workspace/activity.ts";
import { getWordTeaching } from "../../modules/documents/teaching.ts";
import { BlockEditor } from "./BlockEditor.tsx";
import { WordPreview } from "./WordPreview.tsx";
type ClipboardInput = {
  html?: string;
  text?: string;
  rtf?: string;
  images?: File[];
};
type OpenDetail = {
  document?: DocumentModel;
  blockId?: string;
  clipboard?: ClipboardInput;
};
export function WordTerminal({ engine }: { engine: BoardEngine }) {
  const session = engine.session;
  useSyncExternalStore(session.subscribe, session.getSnapshot);
  const [open, setOpen] = useState(false),
    [model, setModel] = useState<DocumentModel>(
      () => session.getWordDraft() ?? emptyDocument(),
    ),
    [sources, setSources] = useState<DocumentSources>(session.wordSources),
    [sourceText, setSourceText] = useState(""),
    [sourceDirty, setSourceDirty] = useState(false),
    [selected, setSelected] = useState(""),
    [dirty, setDirty] = useState(false),
    [status, setStatus] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [candidate, setCandidate] = useState<DocumentImportResult | null>(null),
    [confirm, setConfirm] = useState<
      "compile" | "replace" | "clear" | "close" | "delete" | null
    >(null),
    [compiled, setCompiled] = useState(false),
    [fileLabel, setFileLabel] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    picker = useRef<HTMLInputElement>(null),
    job = useRef<AbortController | null>(null);
  const blocks = walkBlocks(model),
    block = blocks.find((block) => block.id === selected) ?? blocks[0];
  function load(
    document: DocumentModel,
    nextSources = session.wordSources,
    blockId?: string,
  ) {
    setModel(structuredClone(document));
    setSources(nextSources);
    setSelected(blockId ?? document.blocks[0]?.id ?? "");
    setSourceText(documentText(document));
    setSourceDirty(false);
    setDirty(false);
    setCandidate(null);
    setCompiled(false);
    setError("");
    setStatus("");
    setConfirm(null);
  }
  function show(detail: OpenDetail = {}) {
    load(
      detail.document ?? session.getWordDraft() ?? emptyDocument(),
      session.wordSources,
      detail.blockId,
    );
    setOpen(true);
    if (detail.clipboard) void normalize(detail.clipboard);
  }
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const receive = (event: ClipboardEvent) => {
      if (
        !(event.target instanceof Node) ||
        !dialog.current?.contains(event.target)
      )
        return;
      // Own dialog clipboard events before vendor document handlers import them.
      event.stopImmediatePropagation();
      if (event.type !== "paste") return;
      const data = event.clipboardData;
      if (
        !data ||
        (event.target as Element).getAttribute?.("aria-label") !==
          "Dán nội dung"
      )
        return;
      const html = data.getData("text/html"),
        rtf = data.getData("text/rtf");
      if (html || rtf || data.files.length) {
        event.preventDefault();
        void normalize({
          html,
          text: data.getData("text/plain"),
          rtf,
          images: Array.from(data.files),
        });
      }
    };
    for (const type of ["paste", "copy", "cut"])
      window.addEventListener(type, receive as EventListener, true);
    return () => {
      for (const type of ["paste", "copy", "cut"])
        window.removeEventListener(type, receive as EventListener, true);
    };
  }, [open, sources, model]);
  useEffect(() => {
    const receive = (event: Event) =>
      show((event as CustomEvent<OpenDetail>).detail ?? {});
    const host = engine.pages.editor.getContainer();
    host.addEventListener("lessonboard:word-terminal", receive);
    window.addEventListener("lessonboard:word-terminal", receive);
    return () => {
      host.removeEventListener("lessonboard:word-terminal", receive);
      window.removeEventListener("lessonboard:word-terminal", receive);
      job.current?.abort();
    };
  }, [engine]);
  function stop() {
    job.current?.abort();
    job.current = null;
    setBusy(false);
    setStatus("Đã hủy. Bài giảng vẫn giữ nguyên.");
  }
  function close() {
    if (busy) {
      stop();
      return;
    }
    if (dirty || sourceDirty) {
      setConfirm("close");
      return;
    }
    setOpen(false);
    engine.pages.editor.focus();
  }
  async function normalize(input: ClipboardInput = { text: sourceText }) {
    const finish = beginOperation("Đọc nội dung Word");
    job.current?.abort();
    const task = new AbortController();
    job.current = task;
    const scope = session.scope();
    setBusy(true);
    setError("");
    setStatus("Đang đọc nội dung vừa dán…");
    try {
      const { normalizeClipboard } =
        await import("../../modules/documents/clipboard.ts");
      const result = await normalizeClipboard(input, task.signal);
      if (task.signal.aborted || scope !== session.scope()) return;
      setModel(result.document);
      setSources({ ...session.wordSources, ...sources, ...result.sources });
      setSelected(result.document.blocks[0]?.id ?? "");
      setSourceText(documentText(result.document));
      setSourceDirty(false);
      setDirty(true);
      setCandidate(null);
      setStatus("Đã đọc nội dung. Hãy xem thông báo rồi lưu bản nháp.");
    } catch (reason) {
      if (!task.signal.aborted)
        setError(
          reason instanceof Error
            ? reason.message
            : "Không đọc được nội dung vừa dán.",
        );
    } finally {
      finish();
      if (job.current === task) {
        job.current = null;
        setBusy(false);
      }
    }
  }
  async function choose(file: File) {
    const finish = beginOperation("Kiểm tra DOCX");
    job.current?.abort();
    const task = new AbortController();
    job.current = task;
    const scope = session.scope();
    setOpen(true);
    setBusy(true);
    setError("");
    setCandidate(null);
    setFileLabel(`${file.name} · ${file.size.toLocaleString()} byte`);
    setStatus("Đang đọc DOCX…");
    try {
      const { inspectDocx } = await import("../../modules/documents/import.ts");
      const result = await inspectDocx(file, task.signal, setStatus);
      if (task.signal.aborted || scope !== session.scope()) return;
      setCandidate(result);
      setStatus("Đã đọc DOCX. Hãy kiểm tra trước khi thêm vào bản nháp.");
    } catch (reason) {
      if (!task.signal.aborted) {
        setStatus("");
        setError(
          reason instanceof Error ? reason.message : "Không nhập được DOCX.",
        );
      }
    } finally {
      finish();
      if (job.current === task) {
        job.current = null;
        setBusy(false);
      }
    }
  }
  function accept() {
    if (!candidate) return;
    load(candidate.document, {
      ...session.wordSources,
      ...sources,
      ...candidate.sources,
    });
    setDirty(true);
    setStatus("Đã thêm tài liệu vào bản nháp. Trang dạy vẫn giữ nguyên.");
  }
  async function save() {
    if (sourceDirty) {
      setError("Chọn Xử lý nội dung trước khi lưu phần vừa dán.");
      return false;
    }
    const finish = beginOperation("Lưu bản nháp Word");
    setBusy(true);
    setError("");
    const scope = session.scope();
    try {
      await session.saveWordDraft(model, sources);
      if (scope !== session.scope()) return false;
      setDirty(false);
      setStatus("Đã lưu bản nháp trên thiết bị. Trang dạy vẫn giữ nguyên.");
      return true;
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Không lưu được bản nháp.",
      );
      return false;
    } finally {
      finish();
      setBusy(false);
    }
  }
  async function compile() {
    setConfirm(null);
    if (sourceDirty) {
      setError("Hãy xử lý nội dung đã sửa trước khi tạo trang dạy.");
      return;
    }
    if (!model.blocks.length) {
      setError(
        "Cần ít nhất một khối nội dung đã được kiểm tra để tạo trang dạy.",
      );
      return;
    }
    const finish = beginOperation("Đưa tài liệu Word lên bảng");
    const task = new AbortController();
    job.current = task;
    const scope = session.scope();
    setBusy(true);
    setError("");
    setStatus("Đang lưu bản nháp…");
    const editor = engine.pages.editor;
    let rollback:
      ReturnType<typeof editor.markHistoryStoppingPoint> | undefined;
    try {
      validateDocument(model, sources);
      await session.saveWordDraft(model, sources);
      if (task.signal.aborted || scope !== session.scope()) return;
      const prior = editor.getCurrentPage().meta.word as
        DocumentModel | undefined;
      const required =
        model.blocks.length +
        model.sections.reduce(
          (n, section) => n + section.header.length + section.footer.length,
          0,
        );
      const existing =
        prior?.id === model.id
          ? editor
              .getCurrentPageShapes()
              .filter((shape) => shape.type === "word-block").length
          : 0;
      if (required - existing > session.remainingShapes())
        throw new Error(
          "Vượt giới hạn 20.000 đối tượng. Nội dung trang dạy vẫn giữ nguyên.",
        );
      engine.cancel();
      session.activate("main");
      rollback = editor.markHistoryStoppingPoint(
        "Trước khi tạo trang dạy từ Word",
      );
      setStatus("Đang chuẩn bị trang dạy…");
      const result = await compileDocument(
        editor,
        model,
        sources,
        {
          mode: prior?.id === model.id ? "recompile" : "append",
          allowDetach: true,
        },
        task.signal,
      );
      if (scope !== session.scope()) return;
      session.changed("main", [], engine.editorEpoch);
      await session.saving.flush();
      if (session.saving.status.phase !== "saved")
        throw new Error(
          "Đã tạo trang dạy nhưng chưa lưu được. Hãy thử lưu lại hoặc tải bài giảng xuống.",
        );
      getWordTeaching(editor).stop();
      setDirty(false);
      setCompiled(true);
      setStatus(
        `Đã xử lý ${model.blocks.length} khối. ${result.detachedAnnotations ? `${result.detachedAnnotations} ghi chú trên phần đã xóa vẫn ở vị trí cũ.` : "Bạn vẫn có thể sửa ghi chú."}`,
      );
    } catch (reason) {
      if (rollback && scope === session.scope()) {
        editor.bailToMark(rollback);
        session.saving.request();
        try {
          await session.saving.flush();
        } catch {
          /* Save failure stays visible and recoverable. */
        }
      }
      if (!task.signal.aborted)
        setError(
          (reason instanceof Error
            ? reason.message
            : "Không tạo được trang dạy.") +
            " Trang dạy trước đó vẫn được giữ nguyên.",
        );
    } finally {
      finish();
      if (job.current === task) {
        job.current = null;
        setBusy(false);
      }
    }
  }
  function apply(nextBlock: DocumentBlock) {
    try {
      setModel(replaceBlock(model, nextBlock));
      setDirty(true);
      setCompiled(false);
      setError("");
      setStatus(
        "Đã sửa khối. Hãy lưu bản nháp hoặc cập nhật trang dạy để giữ thay đổi.",
      );
    } catch (reason) {
      setError(String(reason));
    }
  }
  function insert(equation = false) {
    try {
      const next = insertParagraph(
        model,
        model.blocks.some((b) => b.id === block?.id) ? block!.id : null,
        equation ? "" : "Lời giải thích mới",
      );
      if (equation) {
        const p = next.document.blocks.find((b) => b.id === next.blockId)!;
        if (p.kind === "paragraph")
          p.inlines = [
            {
              id: "equation:" + crypto.randomUUID(),
              kind: "equation",
              source: "x^2",
              original: "x^2",
              encoding: "latex",
              status: "editable",
            },
          ];
      }
      setModel(next.document);
      setSelected(next.blockId);
      setDirty(true);
      setCompiled(false);
    } catch (reason) {
      setError(String(reason));
    }
  }
  const shown = candidate?.document ?? model,
    shownSources = candidate ? { ...sources, ...candidate.sources } : sources;
  return (
    <>
      <button onClick={() => show()}>
        <Icon name="pen" />
        Soạn bài từ Word
      </button>
      <button
        disabled={session.workspace.readOnly}
        onClick={() => {
          if (!open) show();
          picker.current?.click();
        }}
      >
        <Icon name="scratch" />
        Nhập DOCX
      </button>
      <input
        ref={picker}
        hidden
        type="file"
        accept=".docx,.doc"
        aria-label="Tệp DOCX"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void choose(file);
        }}
      />
      {createPortal(
        <dialog
          ref={dialog}
          className="context-panel word-dialog"
          aria-label="Soạn bài từ Word"
          onCancel={(event) => {
            event.preventDefault();
            close();
          }}
          onDragOver={(event) => {
            event.preventDefault();
          }}
          onDrop={(event) => {
            event.preventDefault();
            const file = event.dataTransfer.files[0];
            if (file && !busy) void choose(file);
          }}
        >
          <header className="context-panel-heading word-heading">
            <h2>Soạn bài từ Word</h2>
            <button onClick={close}>Đóng trình soạn bài</button>
          </header>
          <div
            className="word-actions word-document-actions"
            role="group"
            aria-label="Thao tác với bản nháp"
          >
            <button
              disabled={busy || session.workspace.readOnly}
              onClick={() => picker.current?.click()}
            >
              Chọn tệp DOCX
            </button>
            <button
              disabled={busy || session.workspace.readOnly}
              onClick={() => void save()}
            >
              Lưu bản nháp
            </button>
            <button
              className="primary"
              disabled={
                busy || session.workspace.readOnly || !model.blocks.length
              }
              onClick={() => setConfirm("compile")}
            >
              Tạo hoặc cập nhật trang dạy
            </button>
            <button
              disabled={busy || session.workspace.readOnly}
              onClick={() => setConfirm("clear")}
            >
              Xóa bản nháp
            </button>
            {compiled ? (
              <button
                onClick={() => {
                  setOpen(false);
                  engine.pages.editor.focus();
                }}
              >
                Đến trang dạy
              </button>
            ) : null}
            {busy ? <button onClick={stop}>Hủy thao tác</button> : null}
          </div>
          <div className="word-draft-status">
            {fileLabel ? <p>{fileLabel}</p> : null}
            <p role="status" data-testid="word-status">
              {status ||
                (dirty || sourceDirty
                  ? "Bạn có thay đổi chưa lưu. Trang dạy vẫn giữ nguyên."
                  : "Nhập hoặc dán nội dung Word rồi tạo trang dạy từ bản nháp.")}
            </p>
          </div>
          {error ? (
            <p role="alert" className="dialog-error">
              {error}
            </p>
          ) : null}
          {confirm ? (
            <div
              className="word-confirm"
              role="group"
              aria-label="Xác nhận thao tác"
            >
              <p>
                {confirm === "compile"
                  ? "Tạo hoặc cập nhật trang dạy từ bản nháp? Ghi chú trên phần đã xóa vẫn ở vị trí cũ. Ngắt trang có thể khác trong Word. Bạn có thể hoàn tác."
                  : confirm === "replace"
                    ? "Thay bản nháp bằng tài liệu vừa nhập? Trang dạy vẫn giữ nguyên."
                    : confirm === "clear"
                      ? "Xóa bản nháp? Các trang dạy và tệp gốc vẫn còn."
                      : confirm === "delete"
                        ? "Xóa khối này? Ghi chú vẫn ở vị trí cũ khi bạn cập nhật trang dạy."
                        : "Bỏ thay đổi chưa lưu và đóng? Bản nháp lưu gần nhất vẫn còn."}
              </p>
              <button onClick={() => setConfirm(null)}>Hủy</button>
              <button
                disabled={busy}
                onClick={() => {
                  if (confirm === "compile") {
                    void compile();
                    return;
                  }
                  if (confirm === "replace") accept();
                  if (confirm === "clear") {
                    load(emptyDocument());
                    setDirty(true);
                  }
                  if (confirm === "close") {
                    setDirty(false);
                    setSourceDirty(false);
                    setOpen(false);
                  }
                  if (confirm === "delete" && block) {
                    try {
                      const next = deleteBlock(model, block.id);
                      setModel(next);
                      setSelected(next.blocks[0]?.id ?? "");
                      setDirty(true);
                      setCompiled(false);
                    } catch (reason) {
                      setError(String(reason));
                    }
                  }
                  setConfirm(null);
                }}
              >
                {confirm === "compile"
                  ? "Xác nhận"
                  : confirm === "replace"
                    ? "Thay bản nháp"
                    : confirm === "clear"
                      ? "Xóa bản nháp"
                      : confirm === "delete"
                        ? "Xóa khối"
                        : "Bỏ thay đổi"}
              </button>
            </div>
          ) : null}
          {candidate ? (
            <div className="word-import-review">
              <h3>Tài liệu đã kiểm tra</h3>
              <p>
                {candidate.document.blocks.length} khối ·{" "}
                {candidate.document.diagnostics.length} thông báo. Đối chiếu với
                Word trước khi dạy. Nếu cần giữ đúng ngắt trang, hãy xuất từ
                Word sang PDF rồi nhập PDF vào bảng. Tệp DOCX gốc sẽ được giữ
                lại.
              </p>
              <button
                onClick={() =>
                  model.blocks.length ? setConfirm("replace") : accept()
                }
              >
                Dùng tài liệu này
              </button>
              <button onClick={() => setCandidate(null)}>
                Giữ bản nháp hiện tại
              </button>
            </div>
          ) : null}
          <div className="word-workspace">
            <section className="word-editor" aria-label="Soạn bản nháp">
              <h3>Sửa bản nháp</h3>
              <label>
                Dán nội dung
                <textarea
                  aria-label="Dán nội dung"
                  value={sourceText}
                  maxLength={500000}
                  rows={5}
                  disabled={busy}
                  onChange={(event) => {
                    setSourceText(event.target.value);
                    setSourceDirty(true);
                  }}
                />
              </label>
              <p>
                Dán từ Word hoặc dán văn bản thuần, cách mỗi đoạn một dòng
                trống. Nếu thiếu công thức hoặc ảnh, hãy nhập tệp DOCX. Chưa hỗ
                trợ RTF.
              </p>
              <button
                disabled={busy || session.workspace.readOnly}
                onClick={() => void normalize()}
              >
                Xử lý nội dung
              </button>
              <label>
                Tên bản nháp
                <input
                  value={model.title}
                  maxLength={120}
                  onChange={(event) => {
                    setModel({
                      ...model,
                      title: event.target.value,
                      revision: model.revision + 1,
                    });
                    setDirty(true);
                  }}
                />
              </label>
              <label>
                Khối tài liệu
                <select
                  aria-label="Khối tài liệu"
                  value={block?.id ?? ""}
                  onChange={(event) => setSelected(event.target.value)}
                  disabled={busy}
                >
                  {blocks.map((block, index) => (
                    <option key={block.id} value={block.id}>
                      {index + 1}.{" "}
                      {
                        {
                          paragraph: "Đoạn văn",
                          table: "Bảng",
                          image: "Ảnh",
                          unsupported: "Chưa hỗ trợ",
                        }[block.kind]
                      }{" "}
                      · {block.id.slice(-16)}
                    </option>
                  ))}
                </select>
              </label>
              <div className="word-actions">
                <button disabled={busy} onClick={() => insert()}>
                  Chèn đoạn phía sau
                </button>
                <button disabled={busy} onClick={() => insert(true)}>
                  Chèn phương trình phía sau
                </button>
                <button
                  disabled={busy || !block}
                  onClick={() => setConfirm("delete")}
                >
                  Xóa khối
                </button>
              </div>
              {block ? (
                <BlockEditor
                  active={open && !busy && !candidate}
                  key={block.id + ":" + model.revision}
                  block={block}
                  document={model}
                  sources={sources}
                  onApply={apply}
                />
              ) : (
                <p>Chưa có khối nội dung.</p>
              )}
            </section>
            <section
              className="word-preview-panel"
              aria-label="Xem trước tài liệu"
            >
              <h3>Xem trước</h3>
              <WordPreview document={shown} sources={shownSources} />
              <details
                className="word-diagnostics"
                open={shown.diagnostics.length > 0}
              >
                <summary>Thông báo ({shown.diagnostics.length})</summary>
                <ul>
                  {shown.diagnostics.map((diagnostic) => (
                    <li key={diagnostic.id}>
                      <strong>
                        {diagnostic.severity}: {diagnostic.code}
                      </strong>{" "}
                      · {diagnostic.message} {diagnostic.recovery}
                      {diagnostic.blockId && !candidate ? (
                        <button
                          onClick={() => {
                            setSelected(diagnostic.blockId!);
                            setStatus(
                              `Đang xem khối liên quan: ${diagnostic.code}`,
                            );
                          }}
                        >
                          Xem khối liên quan
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </details>
            </section>
          </div>
        </dialog>,
        engine.pages.editor.getContainer().closest(".workspace") ??
          document.body,
      )}
    </>
  );
}
