import { validateDocumentImages } from "../documents/import.ts";
import {
  MAX_PPTX_BYTES,
  validateSlideDocument,
  type PptxImportResult,
} from "./model.ts";
import { validatePptxSources } from "./sources.ts";

type WorkerMessage =
  | { type: "progress" | "error"; message: string }
  | { type: "result"; result: PptxImportResult };

export async function inspectPptx(
  file: File,
  signal: AbortSignal,
  progress: (message: string) => void,
): Promise<PptxImportResult> {
  signal.throwIfAborted();
  if (!/\.pptx$/i.test(file.name) || !file.size || file.size > MAX_PPTX_BYTES)
    throw new Error(
      "Chọn tệp .pptx có nội dung, tối đa 50 MB. Chưa hỗ trợ tệp PowerPoint cũ hoặc có macro.",
    );
  progress(`Đang đọc ${file.name} (${file.size.toLocaleString()} byte)…`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  signal.throwIfAborted();
  const worker = new Worker(new URL("./import.worker.ts", import.meta.url), {
    type: "module",
  });
  return new Promise<PptxImportResult>((resolve, reject) => {
    let settled = false;
    const finish = (result: PptxImportResult | undefined, error?: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(deadline);
      signal.removeEventListener("abort", cancel);
      worker.terminate();
      if (result) resolve(result);
      else reject(error);
    };
    const cancel = () =>
      finish(
        undefined,
        signal.reason ??
          new DOMException("Đã hủy nhập PowerPoint.", "AbortError"),
      );
    const deadline = setTimeout(() => {
      finish(
        undefined,
        new Error("Kiểm tra PowerPoint quá 60 giây. Hãy dùng tệp nhỏ hơn."),
      );
    }, 60_000);
    signal.addEventListener("abort", cancel, { once: true });
    worker.onerror = (event) => {
      event.preventDefault();
      finish(undefined, new Error("Không mở hoặc đọc được tệp PowerPoint."));
    };
    worker.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
      if (settled) return;
      if (data.type === "progress") return progress(data.message.slice(0, 500));
      if (data.type === "error")
        return finish(undefined, new Error(data.message));
      if (data.type !== "result") return;
      void (async () => {
        try {
          const sources = validatePptxSources(data.result.sources);
          const document = validateSlideDocument(data.result.document, sources);
          progress("Đang kiểm tra ảnh nhúng…");
          await validateDocumentImages(sources, signal);
          signal.throwIfAborted();
          finish({ document, sources });
        } catch (error) {
          finish(undefined, error);
        }
      })();
    };
    if (signal.aborted) return cancel();
    try {
      worker.postMessage({ bytes, name: file.name }, [bytes.buffer]);
    } catch (error) {
      finish(undefined, error);
    }
  });
}
