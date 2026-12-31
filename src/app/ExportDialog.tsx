import { Icon } from "./Icon.tsx";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useValue } from "tldraw";
import type { BoardEngine } from "../modules/board/engine.ts";
import type { ExportOptions } from "../modules/pdf/export.ts";
import { InteractiveExportWarning } from "../modules/pdf/export-contract.ts";
import { checkAbort } from "../modules/pdf/runtime.ts";
import { validatePaper } from "../modules/workspace/lesson-view.ts";
import { playbackKey } from "./pptx/SlideCanvas.tsx";
import { beginOperation } from "../modules/workspace/activity.ts";
const defaults: ExportOptions = {
  format: "png",
  scope: "current",
  range: "1",
  includeScratch: false,
  background: true,
  annotations: true,
  scale: 2,
  region: { x: 0, y: 0, w: 640, h: 480 },
  selected: [],
};
export function ExportDialog({ engine }: { engine: BoardEngine }) {
  const session = engine.session;
  const editor = engine.pages.editor;
  const paper = useValue(
    "export current paper",
    () => validatePaper(editor.getCurrentPage().meta.paper),
    [editor],
  );
  const [open, setOpen] = useState(false),
    [options, setOptions] = useState(defaults),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [progress, setProgress] = useState(""),
    [currentBuild, setCurrentBuild] = useState(false),
    [missingPreviews, setMissingPreviews] = useState<readonly string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null),
    abort = useRef<AbortController | null>(null);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);
  useEffect(() => () => abort.current?.abort(), []);
  const [original, setOriginal] = useState(false),
    [classLabel, setClassLabel] = useState("");
  useEffect(() => {
    let active = true;
    setOriginal(false);
    setClassLabel("");
    if (open)
      void session.workspace.teachingInfo().then(
        (info) => {
          if (active) setClassLabel(info?.className ?? "");
        },
        () => {
          if (active) setError("Chưa đọc được thông tin lớp.");
        },
      );
    return () => {
      active = false;
    };
  }, [open, session]);
  function cancel() {
    abort.current?.abort();
    setBusy(false);
    setOpen(false);
    setProgress("");
  }
  async function prepare(allowInteractivePlaceholders = false) {
    if (busy) return;
    const finish = beginOperation("Xuất bảng");
    const job = new AbortController();
    abort.current = job;
    setBusy(true);
    setError("");
    setProgress("Đang ghi lại nội dung bài giảng…");
    try {
      for (const e of session.engines.values()) e.cancel();
      const lesson = original
        ? await session.workspace.teachingOriginal()
        : session.getLesson();
      const snapshot = {
        ...lesson,
        document: structuredClone(lesson.document),
        scratchpad: structuredClone(lesson.scratchpad),
        view: structuredClone(lesson.view),
      };
      const selected = [
        ...(session.engines.get("main")?.pages.editor.getSelectedShapeIds() ??
          []),
      ];
      const passwords = Object.fromEntries(
        Object.keys(lesson.pdfSources).flatMap((id) => {
          const p = session.pdf.password(id);
          return p === undefined ? [] : [[id, p]];
        }),
      );
      const frame = session.slides.getSnapshot();
      const slideFrame =
        currentBuild &&
        paper.kind === "pptx" &&
        frame.key === playbackKey(snapshot.pageId, paper.sourceId!)
          ? { pageId: snapshot.pageId, hiddenIds: [...frame.hidden] }
          : undefined;
      const { createExport } = await import("../modules/pdf/export.ts");
      checkAbort(job.signal);
      const result = await createExport(
        snapshot,
        original
          ? {
              ...defaults,
              format: "pdf",
              scope: "all",
              allowInteractivePlaceholders,
            }
          : { ...options, selected, slideFrame, allowInteractivePlaceholders },
        passwords,
        job.signal,
        setProgress,
      );
      checkAbort(job.signal);
      setMissingPreviews([]);
      const blob = new Blob([new Uint8Array(result.bytes).buffer], {
          type: result.mime,
        }),
        url = URL.createObjectURL(blob);
      try {
        const a = document.createElement("a");
        a.href = url;
        a.download =
          (lesson.title.trim() || "Bài giảng")
            .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
            .slice(0, 100) +
          (original ? " - Đề gốc" : "") +
          "." +
          result.extension;
        a.click();
        setProgress(
          `Tệp đã sẵn sàng (${result.bytes.length.toLocaleString("vi-VN")} byte). Hãy mở tệp để kiểm tra trước khi chia sẻ.`,
        );
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
    } catch (e) {
      if (!job.signal.aborted) {
        if (e instanceof InteractiveExportWarning) {
          setMissingPreviews(e.titles);
          setProgress("");
          return;
        }
        setError(
          e instanceof Error ? e.message : "Không thể chuẩn bị tệp xuất.",
        );
        setProgress("");
      }
    } finally {
      finish();
      if (abort.current === job) setBusy(false);
    }
  }
  function update(value: Partial<ExportOptions>) {
    setOptions((old) => ({ ...old, ...value }));
    setError("");
    setProgress("");
    setMissingPreviews([]);
  }
  return (
    <>
      <button
        onClick={() => {
          setOpen(true);
          setError("");
          setProgress("");
          setMissingPreviews([]);
        }}
      >
        <Icon name="download" />
        Xuất
      </button>
      {createPortal(
        <dialog
          ref={dialog}
          className="context-panel context-panel-edge export-panel"
          aria-labelledby="export-title"
          onCancel={(ev) => {
            ev.preventDefault();
            cancel();
          }}
        >
          <header className="context-panel-heading">
            <h2 id="export-title">Xuất bảng</h2>
          </header>
          {classLabel && (
            <label>
              Bản xuất
              <select
                disabled={busy}
                value={original ? "original" : "current"}
                onChange={(e) => {
                  setOriginal(e.target.value === "original");
                  setMissingPreviews([]);
                  setError("");
                }}
              >
                <option value="current">Bảng lớp {classLabel}</option>
                <option value="original">Đề gốc lúc tạo lớp</option>
              </select>
            </label>
          )}
          {original ? (
            <p>
              PDF gồm toàn bộ bảng chính lúc tạo lớp, kể cả chữ viết khi đó.
              Bảng nháp và các thay đổi sau này được bỏ qua.
            </p>
          ) : (
            <div className="export-fields">
              <label>
                Định dạng
                <select
                  aria-label="Định dạng xuất"
                  value={options.format}
                  disabled={busy}
                  onChange={(ev) =>
                    update({
                      format: ev.target.value as "png" | "pdf",
                      scope: "current",
                    })
                  }
                >
                  <option value="png">Ảnh PNG</option>
                  <option value="pdf">Tài liệu PDF</option>
                </select>
              </label>
              <label>
                Phạm vi
                <select
                  aria-label="Phạm vi xuất"
                  value={options.scope}
                  disabled={busy}
                  onChange={(ev) =>
                    update({ scope: ev.target.value as ExportOptions["scope"] })
                  }
                >
                  <option value="current">
                    Toàn bộ trang hiện tại trên bảng chính
                  </option>
                  {options.format === "pdf" ? (
                    <>
                      <option value="range">
                        Một số trang trên bảng chính
                      </option>
                      <option value="all">
                        Tất cả các trang trên bảng chính
                      </option>
                    </>
                  ) : (
                    <>
                      <option value="selection">
                        Đối tượng đã chọn trên bảng chính
                      </option>
                      <option value="region">
                        Vùng theo tọa độ trên bảng chính
                      </option>
                    </>
                  )}
                  <option value="scratchpad">Chỉ bảng nháp</option>
                </select>
              </label>
              {options.scope === "range" ? (
                <label>
                  Các trang cần xuất
                  <input
                    aria-label="Các trang cần xuất"
                    value={options.range}
                    disabled={busy}
                    onChange={(ev) => update({ range: ev.target.value })}
                  />
                </label>
              ) : null}
              {options.scope === "region" ? (
                <fieldset>
                  <legend>Tọa độ trên bảng</legend>
                  {(["x", "y", "w", "h"] as const).map((key) => (
                    <label key={key}>
                      {
                        {
                          x: "Tọa độ X",
                          y: "Tọa độ Y",
                          w: "Chiều rộng",
                          h: "Chiều cao",
                        }[key]
                      }
                      <input
                        type="number"
                        value={
                          Number.isFinite(options.region[key])
                            ? options.region[key]
                            : ""
                        }
                        disabled={busy}
                        onChange={(ev) =>
                          update({
                            region: {
                              ...options.region,
                              [key]: ev.target.valueAsNumber,
                            },
                          })
                        }
                      />
                    </label>
                  ))}
                </fieldset>
              ) : null}
              {options.format === "pdf" && options.scope !== "scratchpad" ? (
                <label>
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={options.includeScratch}
                    onChange={(ev) =>
                      update({ includeScratch: ev.target.checked })
                    }
                  />
                  Thêm bảng nháp vào cuối
                </label>
              ) : null}
              <label>
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={options.background}
                  onChange={(ev) => update({ background: ev.target.checked })}
                />
                {paper.kind === "pptx"
                  ? "Giữ nền trang chiếu hoặc màu giấy"
                  : "Giữ nền PDF hoặc màu giấy"}
              </label>
              <label>
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={options.annotations}
                  onChange={(ev) => update({ annotations: ev.target.checked })}
                />
                Kèm các ghi chú đã thêm
              </label>
              {options.format === "png" ? (
                <label>
                  Độ phân giải
                  <select
                    aria-label="Độ phân giải khi xuất"
                    value={options.scale}
                    disabled={busy}
                    onChange={(ev) =>
                      update({ scale: Number(ev.target.value) })
                    }
                  >
                    <option value={1}>1 điểm ảnh mỗi đơn vị</option>
                    <option value={2}>2 điểm ảnh mỗi đơn vị</option>
                    <option value={3}>3 điểm ảnh mỗi đơn vị</option>
                  </select>
                </label>
              ) : null}
              {paper.kind === "pptx" &&
              options.background &&
              options.scope !== "scratchpad" ? (
                <label>
                  Hiệu ứng PowerPoint
                  <select
                    disabled={busy}
                    value={currentBuild ? "current" : "all"}
                    onChange={(event) =>
                      setCurrentBuild(event.target.value === "current")
                    }
                  >
                    <option value="all">
                      Hiện tất cả nội dung được hỗ trợ
                    </option>
                    <option value="current">
                      Giữ bước hiện tại trên trang chiếu đang mở
                    </option>
                  </select>
                </label>
              ) : null}
            </div>
          )}
          <p>
            Tệp ghi lại nội dung khi bạn chọn Chuẩn bị xuất, bỏ qua các nút điều
            khiển và dấu laser. Ảnh PNG có nền đặc. Tệp xuất không được mã hóa
            và không giữ chữ ký hay quyền truy cập của bản gốc. Các trang Word
            gồm cả phần chưa trình bày. Hãy lưu tệp .teachboard để chỉnh sửa
            sau. Chưa hỗ trợ xuất DOCX.
          </p>
          {paper.kind === "pptx" ? (
            <p>
              Các trang chiếu PowerPoint được xuất thành ảnh tĩnh. Các trang
              chiếu khác trong phạm vi đã chọn sẽ hiện tất cả nội dung được hỗ
              trợ.
            </p>
          ) : null}
          {options.format === "pdf" ? (
            <p>
              Bạn vẫn có thể tìm kiếm văn bản gốc trên các trang PDF được hỗ
              trợ. Văn bản mới, công thức, một số hình vẽ và một số trang có ghi
              chú sẽ chuyển thành ảnh. Tệp xuất không kèm biểu mẫu, liên kết hay
              mã lệnh và không nhận dạng chữ trong bản quét.
            </p>
          ) : null}
          {progress ? <p role="status">{progress}</p> : null}
          {missingPreviews.length ? (
            <div role="alert">
              <p>
                Chưa có ảnh tĩnh cho {missingPreviews.length} mô phỏng. Bạn có
                thể xuất với thẻ tên, hoặc quay lại để thêm ảnh minh họa.
              </p>
              <ul>
                {missingPreviews.slice(0, 8).map((title, index) => (
                  <li key={index}>{title}</li>
                ))}
                {missingPreviews.length > 8 ? (
                  <li>Và {missingPreviews.length - 8} mô phỏng khác</li>
                ) : null}
              </ul>
            </div>
          ) : null}
          {error ? (
            <p className="dialog-error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="dialog-actions">
            <button onClick={cancel}>{busy ? "Hủy xuất" : "Đóng"}</button>
            <button
              className="primary"
              disabled={busy}
              onClick={() => void prepare(missingPreviews.length > 0)}
            >
              {busy
                ? "Đang chuẩn bị…"
                : missingPreviews.length
                  ? "Xuất với thẻ tên"
                  : "Chuẩn bị xuất"}
            </button>
          </div>
        </dialog>,
        engine.pages.editor.getContainer().closest(".workspace") ??
          document.body,
      )}
    </>
  );
}
