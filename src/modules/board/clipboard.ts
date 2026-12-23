import { createShapeId } from "tldraw";
import type {
  Editor,
  TLContent,
  TLShapeId,
  TLImageAsset,
  TLRichText,
  TLShape,
} from "tldraw";
import type { EditingController } from "./editing.ts";
import type { Lesson } from "../workspace/model.ts";
import { validateLesson } from "../workspace/model.ts";
import {
  plainRichText,
  clipboardHtml,
  MAX_CLIPBOARD_CHARS,
} from "./clipboard-html.ts";
import { dataImage, MAX_TOTAL_IMAGE_BYTES } from "../media/image-format.ts";
import { prepareImage } from "../media/images.ts";
import { checkAssetBudget } from "../media/asset-budget.ts";
import { canCreateShapes } from "./capacity.ts";
import { beginOperation } from "../workspace/activity.ts";
const appAttribute = "data-lessonboard-content";
function base64(text: string) {
  const bytes = new TextEncoder().encode(text),
    chunks = [];
  for (let i = 0; i < bytes.length; i += 32768)
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 32768)));
  return btoa(chunks.join(""));
}
function plaintext(rich: TLRichText): string {
  const walk = (n: any): string =>
    n.type === "text"
      ? n.text
      : (n.content ?? []).map(walk).join(n.type === "doc" ? "\n" : "");
  return walk(rich);
}
/** All native paste/drop entry points terminate here, before any SDK importer. */
export class ClipboardController {
  #editor: Editor;
  #editing: EditingController;
  #lesson: () => Lesson;
  #scope: () => string;
  #fallback: string | undefined;
  #copying: Promise<void> = Promise.resolve();
  constructor(
    editor: Editor,
    editing: EditingController,
    lesson: () => Lesson,
    scope: () => string,
  ) {
    this.#editor = editor;
    this.#editing = editing;
    this.#lesson = lesson;
    this.#scope = scope;
  }
  #selectionLesson(): Lesson | null {
    const e = this.#editor,
      content = e.getContentFromCurrentPage(e.getSelectedShapeIds());
    if (!content?.shapes.length) return null;
    if (content.shapes.some((shape) => shape.type === "interactive"))
      throw new Error(
        "Chọn Nhân bản hoặc dùng bản sao bài giảng để giữ tệp nguồn cùng đối tượng tương tác.",
      );
    if (content.shapes.some((shape) => shape.type === "word-block"))
      throw new Error(
        "Dùng công cụ Word để sao chép hoặc chỉnh sửa nội dung có cấu trúc. Tài liệu gốc không được sao chép cùng đối tượng.",
      );
    const original = this.#lesson(),
      ids = new Set(content.shapes.map((s) => s.id)),
      store: Lesson["document"]["store"] = {};
    for (const r of Object.values(original.document.store))
      if (
        r.typeName === "document" ||
        r.typeName === "page" ||
        r.typeName === "user"
      )
        store[r.id] = r;
    for (const s of content.shapes)
      store[s.id] = {
        ...s,
        meta: Object.fromEntries(
          Object.entries(s.meta).filter(
            ([key]) => key !== "wordAnchor" && key !== "wordDetached",
          ),
        ),
        parentId: ids.has(s.parentId as TLShapeId)
          ? s.parentId
          : original.pageId,
      } as TLShape;
    for (const r of [...content.assets, ...(content.bindings ?? [])])
      store[r.id] = r;
    return validateLesson({
      ...original,
      document: { ...original.document, store },
    });
  }
  copy(cut = false): Promise<void> {
    const previous = this.#copying,
      pending = this.#writeCopy(cut, previous);
    this.#copying = Promise.all([previous, pending]).then(() => undefined);
    return this.#copying;
  }
  async #writeCopy(cut: boolean, previous: Promise<void>): Promise<void> {
    const finish = beginOperation(cut ? "Cắt đối tượng" : "Sao chép đối tượng");
    try {
      const lesson = this.#selectionLesson();
      if (!lesson) return;
      const json = JSON.stringify({
        format: "lessonboard.clipboard",
        version: 1,
        lesson,
      });
      if (json.length > MAX_CLIPBOARD_CHARS / 1.4)
        throw new Error(
          "Vùng chọn quá lớn để sao chép. Hãy tải bài giảng về máy.",
        );
      const html = `<div ${appAttribute}="${base64(json)}">Đối tượng ${product.name}</div>`;
      const text = Object.values(lesson.document.store)
        .filter((r) => r.typeName === "shape")
        .map((r) =>
          r.typeName === "shape" && r.type === "text"
            ? plaintext(r.props.richText)
            : r.typeName === "shape" && r.type === "equation"
              ? r.props.source
              : `[Đối tượng ${product.name}]`,
        )
        .join("\n");
      this.#fallback = html;
      const ids = this.#editor.getSelectedShapeIds(),
        scope = this.#scope();
      const copiedRecords = Object.values(lesson.document.store).map(
        (r) => [r.id, this.#editor.store.get(r.id)] as const,
      );
      if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined")
        throw new Error("Không thể truy cập bộ nhớ tạm của hệ thống.");
      await previous;
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": new Blob([html], { type: "text/html" }),
          "text/plain": new Blob([text], { type: "text/plain" }),
        }),
      ]);
      if (cut) {
        if (
          scope !== this.#scope() ||
          ids.join() !== this.#editor.getSelectedShapeIds().join() ||
          copiedRecords.some(
            ([id, before]) => this.#editor.store.get(id) !== before,
          )
        ) {
          this.#editing.notify("Đã hủy cắt vì vùng chọn đã thay đổi.");
          return;
        }
        if (
          !this.#editing.command("cut objects", () =>
            this.#editor.deleteShapes(ids),
          )
        )
          return;
      }
      this.#editing.notify(
        cut
          ? "Đã cắt đối tượng vào bộ nhớ tạm."
          : "Đã sao chép đối tượng vào bộ nhớ tạm.",
      );
    } catch (error) {
      this.#editing.notify(
        `${cut ? "Đã hủy cắt. " : ""}${error instanceof Error ? error.message : "Không có quyền truy cập bộ nhớ tạm."} Nội dung gốc vẫn được giữ lại. ${this.#fallback ? "Bạn vẫn có thể dán trong thẻ này." : ""}`,
      );
    } finally {
      finish();
    }
  }
  async paste(): Promise<void> {
    const finish = beginOperation("Đọc bộ nhớ tạm");
    const scope = this.#scope();
    try {
      await this.#copying;
      if (!navigator.clipboard?.read)
        throw new Error("Không đọc được bộ nhớ tạm.");
      const items = await navigator.clipboard.read();
      let html = "",
        rtf = "",
        text = "";
      const files: File[] = [];
      for (const item of items) {
        if (item.types.includes("text/html"))
          html = await (await item.getType("text/html")).text();
        if (item.types.includes("text/plain"))
          text = await (await item.getType("text/plain")).text();
        if (item.types.includes("text/rtf"))
          rtf = await (await item.getType("text/rtf")).text();
        for (const type of ["image/png", "image/jpeg"])
          if (item.types.includes(type))
            files.push(
              new File([await item.getType(type)], "Ảnh từ bộ nhớ tạm", {
                type,
              }),
            );
      }
      if (scope !== this.#scope()) {
        this.#editing.notify("Đã hủy dán vì bài giảng đang mở đã thay đổi.");
        return;
      }
      await this.insert({ html, text, files, rtf });
    } catch {
      if (scope !== this.#scope()) {
        this.#editing.notify("Đã hủy dán vì bài giảng đang mở đã thay đổi.");
        return;
      }
      if (this.#fallback) {
        if (await this.insert({ html: this.#fallback, text: "", files: [] }))
          this.#editing.notify(
            "Không đọc được bộ nhớ tạm. Đã dán bản sao trong thẻ này.",
          );
      } else
        this.#editing.notify(
          "Không thể truy cập bộ nhớ tạm. Hãy chọn Dán trong trình duyệt, nhấn Ctrl+V hoặc chọn ảnh trên thiết bị.",
        );
    } finally {
      finish();
    }
  }
  install(host: HTMLElement) {
    const abort = new AbortController(),
      opts = { capture: true, signal: abort.signal };
    const editingTarget = (e: Event) =>
      e.target instanceof Element &&
      !!e.target.closest(
        'input,textarea,[contenteditable="true"],[data-pdf-reading]',
      );
    host.addEventListener(
      "paste",
      (e) => {
        if (
          e.target instanceof Element &&
          e.target.closest("input,textarea,[data-pdf-reading]")
        )
          return;
        e.preventDefault();
        e.stopImmediatePropagation();
        const data = e.clipboardData;
        if (data)
          void this.insert({
            html: data.getData("text/html"),
            text: data.getData("text/plain"),
            rtf: data.getData("text/rtf"),
            files: Array.from(data.files),
            inText: editingTarget(e),
          });
      },
      opts,
    );
    host.addEventListener(
      "copy",
      (e) => {
        if (editingTarget(e)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        void this.copy();
      },
      opts,
    );
    host.addEventListener(
      "cut",
      (e) => {
        if (editingTarget(e)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        void this.copy(true);
      },
      opts,
    );
    host.addEventListener(
      "dragover",
      (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
      },
      opts,
    );
    host.addEventListener(
      "drop",
      (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        void this.insert({
          html: "",
          text: "",
          files: Array.from(e.dataTransfer?.files ?? []),
          point: this.#editor.screenToPage({ x: e.clientX, y: e.clientY }),
        });
      },
      opts,
    );
    return () => abort.abort();
  }
  async insert(input: {
    html: string;
    text: string;
    files: File[];
    inText?: boolean;
    point?: { x: number; y: number };
    rtf?: string;
  }): Promise<boolean> {
    if (this.#editor.getIsReadonly()) return false;
    const finish = beginOperation("Dán nội dung");
    const scope = this.#scope(),
      rte = input.inText ? this.#editor.getRichTextEditor() : null;
    const caret = rte
      ? {
          doc: rte.state.doc,
          from: rte.state.selection.from,
          to: rte.state.selection.to,
        }
      : null;
    try {
      if (
        input.html.length > MAX_CLIPBOARD_CHARS ||
        input.text.length > 100000 ||
        input.files.length > 12
      )
        throw new Error("Nội dung đã sao chép vượt giới hạn kích thước.");
      if (
        input.files.reduce((sum, f) => sum + f.size, 0) > MAX_TOTAL_IMAGE_BYTES
      )
        throw new Error("Tổng dung lượng ảnh đã sao chép vượt 50 MB.");
      if (
        !input.html.includes(appAttribute) &&
        (input.rtf ||
          /\bMso|oMath|<\s*math\b|<\s*table\b|\[if[^\]]*mso/i.test(input.html))
      ) {
        if ((input.rtf?.length ?? 0) > MAX_CLIPBOARD_CHARS)
          throw new Error(
            "Nội dung Word đã sao chép quá lớn. Hãy nhập tệp DOCX.",
          );
        window.dispatchEvent(
          new CustomEvent("lessonboard:word-terminal", {
            detail: {
              clipboard: {
                html: input.html,
                text: input.text,
                rtf: input.rtf,
                images: input.files,
              },
            },
          }),
        );
        this.#editing.notify(
          "Đã mở nội dung Word trong trình soạn thảo để kiểm tra cấu trúc. Bảng chưa thay đổi.",
        );
        return true;
      }
      const app = new RegExp(`${appAttribute}="([A-Za-z0-9+/=]+)"`).exec(
        input.html,
      );
      if (app && !rte) {
        const data = JSON.parse(
          new TextDecoder("utf-8", { fatal: true }).decode(
            Uint8Array.from(atob(app[1]), (c) => c.charCodeAt(0)),
          ),
        );
        if (data.format !== "lessonboard.clipboard" || data.version !== 1)
          throw new Error("Không hỗ trợ phiên bản dữ liệu đã sao chép này.");
        const lesson = validateLesson(data.lesson);
        const figures = Object.values(lesson.document.store).flatMap(
          (record) =>
            record.typeName === "shape" && record.type === "math-figure"
              ? [record.props.figure]
              : [],
        );
        if (figures.length) {
          const { MathWorkerClient } = await import("../math/worker-client.ts");
          const checker = new MathWorkerClient();
          try {
            const result = await checker.run({ kind: "verify", figures });
            if (result.status !== "supported") throw new Error(result.message);
          } finally {
            checker.close();
          }
        }
        if (
          Object.values(lesson.document.store).some(
            (record) =>
              record.typeName === "shape" &&
              (record.type === "word-block" ||
                record.meta.wordAnchor !== undefined),
          )
        )
          throw new Error(
            "Không thể dán nội dung Word có cấu trúc thành đối tượng trên bảng. Hãy dùng công cụ Word hoặc mở bản sao bài giảng đầy đủ. Bảng chưa thay đổi.",
          );
        const records = Object.values(lesson.document.store),
          assets = records.filter(
            (r): r is TLImageAsset =>
              r.typeName === "asset" && r.type === "image",
          );
        const remap = new Map<string, TLImageAsset>();
        for (const a of assets) {
          const image = dataImage(a.props.src!);
          remap.set(
            a.id,
            await prepareImage(
              new File([new Uint8Array(image.bytes).buffer], a.props.name, {
                type: image.mime,
              }),
            ),
          );
        }
        if (scope !== this.#scope())
          throw new Error("Đã hủy dán vì bài giảng đang mở đã thay đổi.");
        const shapes = records
          .filter((r): r is TLShape => r.typeName === "shape")
          .map((s) =>
            s.type === "image"
              ? {
                  ...s,
                  props: {
                    ...s.props,
                    assetId: remap.get(s.props.assetId!)?.id ?? s.props.assetId,
                  },
                }
              : s,
          );
        const content: TLContent = {
          schema: lesson.document.schema,
          shapes,
          rootShapeIds: shapes
            .filter((s) => s.parentId === lesson.pageId)
            .map((s) => s.id),
          assets: [...remap.values()],
          bindings: records.filter((r) => r.typeName === "binding"),
        };
        checkAssetBudget(this.#editor, content.assets as TLImageAsset[]);
        if (
          !canCreateShapes(
            this.#editor,
            content.shapes.map((s) => s.id),
          )
        )
          throw new Error(
            "Trang đã đủ số đối tượng. Đã hủy dán và giữ nguyên nội dung.",
          );
        return this.#editing.command("paste objects", () => {
          // These sources were decoded and validated above. Native content paste
          // otherwise stages unseen data URLs as src:null and reimports later.
          this.#editor.createAssets(
            content.assets.filter((a) => !this.#editor.getAsset(a.id)),
          );
          this.#editor.putContentOntoCurrentPage(content, {
            select: true,
            point: input.point,
          });
          this.#editor.setCurrentTool("select");
        });
      }
      let rich: TLRichText = plainRichText(input.text),
        notice = "",
        images: { src: string; alt: string }[] = [];
      if (input.html) {
        try {
          const parsed = clipboardHtml(input.html);
          rich = parsed.richText;
          images = parsed.images;
          notice = parsed.notice;
        } catch (error) {
          if (!input.text) throw error;
          notice =
            "Đã bỏ qua mã HTML không được hỗ trợ và giữ lại văn bản thuần.";
        }
      }
      const assets: TLImageAsset[] = [];
      for (const file of input.files) assets.push(await prepareImage(file));
      if (!input.files.length)
        for (const image of images) {
          const data = dataImage(image.src);
          assets.push(
            await prepareImage(
              new File([new Uint8Array(data.bytes).buffer], image.alt, {
                type: data.mime,
              }),
            ),
          );
        }
      if (
        scope !== this.#scope() ||
        (rte &&
          (rte !== this.#editor.getRichTextEditor() ||
            rte.state.doc !== caret!.doc ||
            rte.state.selection.from !== caret!.from ||
            rte.state.selection.to !== caret!.to))
      )
        throw new Error(
          "Đã hủy dán vì bài giảng hoặc văn bản đang sửa đã thay đổi.",
        );
      checkAssetBudget(this.#editor, assets);
      const text = plaintext(rich),
        point = input.point ?? this.#editor.getViewportPageBounds().center;
      const additions = assets.length + (text && !rte ? 1 : 0);
      if (
        !canCreateShapes(
          this.#editor,
          Array.from({ length: additions }, () => createShapeId()),
        )
      )
        throw new Error(
          "Trang đã đủ số đối tượng. Đã hủy dán và giữ nguyên nội dung.",
        );
      const apply = () => {
        const selected: TLShapeId[] = [];
        if (text) {
          if (rte) {
            if (!input.html && !input.text.includes("\n"))
              rte
                .chain()
                .focus()
                .insertContent({ type: "text", text: input.text })
                .run();
            else
              rte
                .chain()
                .focus()
                .insertContent(rich.content ?? [])
                .run();
          } else {
            const id = createShapeId();
            this.#editor.createShape({
              id,
              type: "text",
              x: point.x - 180,
              y: point.y - 60,
              props: { richText: rich, font: "sans", w: 360, autoSize: false },
            });
            if (!this.#editor.getShape(id))
              throw new Error("Đã hủy dán vì không thể chèn văn bản.");
            selected.push(id);
          }
        }
        this.#editor.createAssets(
          assets.filter((a) => !this.#editor.getAsset(a.id)),
        );
        assets.forEach((a, i) => {
          const id = createShapeId(),
            scale = Math.min(1, 600 / a.props.w, 400 / a.props.h);
          this.#editor.createShape({
            id,
            type: "image",
            x: point.x - 180 + i * 24,
            y: point.y + (text ? 60 : 0) + i * 24,
            props: {
              w: a.props.w * scale,
              h: a.props.h * scale,
              assetId: a.id,
              playing: false,
              altText: a.props.name,
            },
          });
          if (!this.#editor.getShape(id))
            throw new Error("Đã hủy dán vì không thể chèn ảnh.");
          selected.push(id);
        });
        if (!rte && selected.length) {
          this.#editor.setCurrentTool("select");
          this.#editor.select(...selected);
        }
      };
      if (rte) {
        const mark = this.#editor.markHistoryStoppingPoint("paste at caret");
        try {
          this.#editor.run(apply);
          this.#editor.squashToMark(mark);
        } catch (error) {
          this.#editor.bailToMark(mark);
          throw error;
        }
      } else if (!this.#editing.command("paste content", apply)) return false;
      this.#editing.notify(notice || "Đã dán phần nội dung được hỗ trợ.");
      return true;
    } catch (error) {
      this.#editing.notify(
        error instanceof Error
          ? error.message
          : "Không thể dán. Nội dung gốc vẫn được giữ lại.",
      );
      return false;
    } finally {
      finish();
    }
  }
}
import { product } from "../../config/product.ts";
