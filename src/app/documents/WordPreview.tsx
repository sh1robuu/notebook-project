import { useEffect, useState } from "react";
import DOMPurify from "dompurify";
import type { DocumentModel } from "../../modules/documents/model.ts";
import type { DocumentSources } from "../../modules/documents/sources.ts";
import { DOCX_MIME } from "../../modules/documents/sources.ts";
import { DocumentBlockView } from "../../modules/documents/render.tsx";

type Props = { document: DocumentModel; sources: DocumentSources };
const policy =
  "default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";

/** Semantic preview is a projection of the shared model, not a second model. */
export function WordPreview({ document: model, sources }: Props) {
  const [visible, setVisible] = useState(25);
  const [mode, setMode] = useState<"semantic" | "source">("semantic");
  const source = model.sourceId ? sources[model.sourceId] : undefined;
  useEffect(() => {
    setVisible(25);
    setMode("semantic");
  }, [model.id]);
  return (
    <section className="word-preview" aria-label="Xem trước tài liệu Word">
      <div role="group" aria-label="Kiểu xem trước">
        <button
          type="button"
          aria-pressed={mode === "semantic"}
          onClick={() => setMode("semantic")}
        >
          Bố cục trang dạy
        </button>
        {source?.mime === DOCX_MIME ? (
          <button
            type="button"
            aria-pressed={mode === "source"}
            onClick={() => setMode("source")}
          >
            Bố cục gốc
          </button>
        ) : null}
      </div>
      {mode === "semantic" ? (
        <>
          <p>
            Văn bản tự xuống dòng theo khung xem. Vị trí ngắt trang có thể khác
            trong Word.
          </p>
          <div className="word-preview-blocks">
            {model.blocks.slice(0, visible).map((block, index) => (
              <article
                key={block.id}
                data-word-preview-block={block.id}
                aria-label={`Xem trước khối ${index + 1}`}
              >
                <DocumentBlockView
                  block={block}
                  document={model}
                  sources={sources}
                />
              </article>
            ))}
          </div>
          {visible < model.blocks.length ? (
            <button
              type="button"
              onClick={() =>
                setVisible((n) => Math.min(model.blocks.length, n + 25))
              }
            >
              Hiện thêm 25 khối
            </button>
          ) : null}
          <p>
            {Math.min(visible, model.blocks.length)} / {model.blocks.length}{" "}
            khối đang hiện.
          </p>
        </>
      ) : source ? (
        <SourcePreview bytes={source.bytes} identity={source.id} />
      ) : (
        <p role="alert">Không tìm thấy tệp DOCX gốc.</p>
      )}
    </section>
  );
}

/** Isolated opt-in approximation. No imported markup is attached to app DOM. */
function SourcePreview({
  bytes,
  identity,
}: {
  bytes: Uint8Array;
  identity: string;
}) {
  const [html, setHtml] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    setHtml("");
    setError("");
    void (async () => {
      if (bytes.length > 5_000_000)
        throw new Error(
          "Chỉ xem trước bố cục gốc với tệp DOCX tối đa 5 MB. Hãy chọn Bố cục trang dạy hoặc mở bằng Word.",
        );
      const { readOoxmlPackage, elements, REL } =
        await import("../../modules/documents/package.ts");
      const pkg = readOoxmlPackage(bytes);
      for (const name of Object.keys(pkg.files)) {
        if (/\.(xml|rels)$/i.test(name)) pkg.xml(name);
        if (name.endsWith(".rels"))
          for (const rel of elements(pkg.xml(name).documentElement!))
            if (
              rel.namespaceURI !== REL ||
              rel.localName !== "Relationship" ||
              rel.getAttribute("TargetMode") === "External" ||
              /(?:oleObject|aFChunk)$/i.test(rel.getAttribute("Type") ?? "")
            )
              throw new Error(
                "Không thể hiển thị liên kết hoặc đối tượng nhúng trong tệp này. Hãy chọn Bố cục trang dạy.",
              );
        if (
          /^word\/(?:embeddings|activeX)\//i.test(name) ||
          (/^word\/media\//i.test(name) && !/\.(png|jpe?g)$/i.test(name))
        )
          throw new Error(
            "Chỉ hỗ trợ ảnh PNG và JPEG không có đối tượng nhúng. Với nội dung khác, hãy chọn Bố cục trang dạy.",
          );
      }
      if (!live) return;
      const { renderAsync } = await import("docx-preview");
      if (!live) return;
      const detached = window.document.implementation.createHTMLDocument(
        "Xem trước tài liệu gốc",
      );
      const body = detached.createElement("div"),
        styles = detached.createElement("div");
      await renderAsync(bytes.slice().buffer, body, styles, {
        useBase64URL: true,
        ignoreFonts: true,
        renderAltChunks: false,
        renderComments: false,
        renderChanges: false,
        experimental: false,
        renderHeaders: true,
        renderFooters: true,
        renderFootnotes: true,
        renderEndnotes: true,
        inWrapper: true,
        breakPages: true,
      });
      if (!live) {
        body.replaceChildren();
        styles.replaceChildren();
        return;
      }
      const safe = DOMPurify.sanitize(styles.innerHTML + body.innerHTML, {
        WHOLE_DOCUMENT: true,
        ADD_TAGS: ["style"],
        FORBID_TAGS: [
          "script",
          "iframe",
          "object",
          "embed",
          "link",
          "base",
          "form",
          "input",
          "button",
          "textarea",
          "select",
          "svg",
          "annotation-xml",
          "video",
          "audio",
        ],
        FORBID_ATTR: ["srcset", "href", "xlink:href", "action", "formaction"],
        ALLOW_DATA_ATTR: false,
        ALLOWED_URI_REGEXP: /^data:image\/(?:png|jpeg);base64,/i,
      });
      const cleaned = new DOMParser().parseFromString(safe, "text/html");
      for (const element of cleaned.querySelectorAll("[style],style")) {
        if (element.tagName === "STYLE")
          element.textContent = (element.textContent ?? "")
            .replace(/@import[^;]*;?/gi, "")
            .replace(/url\([^)]*\)/gi, "none");
        else if (
          /url\s*\(|@import|expression\s*\(/i.test(
            element.getAttribute("style") ?? "",
          )
        )
          element.removeAttribute("style");
      }
      for (const image of cleaned.querySelectorAll("img"))
        if (
          !/^data:image\/(?:png|jpeg);base64,/i.test(
            image.getAttribute("src") ?? "",
          )
        )
          image.removeAttribute("src");
      body.replaceChildren();
      styles.replaceChildren();
      setHtml(
        `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="${policy}"><style>body{margin:0;font-family:Arial,sans-serif}img{max-width:100%}</style>${cleaned.head.innerHTML}</head><body>${cleaned.body.innerHTML}</body></html>`,
      );
    })().catch((cause: unknown) => {
      if (live)
        setError(
          cause instanceof Error
            ? cause.message
            : "Không tải được bản xem trước. Tài liệu và tệp DOCX gốc vẫn còn.",
        );
    });
    return () => {
      live = false;
    };
  }, [bytes, identity]);
  return (
    <div>
      <p>
        Vị trí ngắt trang, phông chữ, phương trình và đối tượng có thể khác
        trong Word.
      </p>
      {error ? (
        <p role="alert">{error}</p>
      ) : html ? (
        <iframe
          title="Xem riêng bố cục DOCX gốc"
          sandbox=""
          referrerPolicy="no-referrer"
          srcDoc={html}
          style={{
            width: "100%",
            height: 480,
            border: "1px solid var(--nb-line)",
          }}
        />
      ) : (
        <p role="status">Đang chuẩn bị bản xem trước…</p>
      )}
    </div>
  );
}
