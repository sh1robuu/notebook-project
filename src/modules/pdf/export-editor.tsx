import { createRoot } from "react-dom/client";
import { Tldraw, loadSnapshot } from "tldraw";
import type { Editor, TLStoreSnapshot } from "tldraw";
import {
  shapeUtils,
  textOptions,
  sdkOptions,
  sdkAssetUrls,
} from "../board/sdk-config.ts";
import { abortError, checkAbort } from "./runtime.ts";
import { WordSourcesContext } from "../documents/render.tsx";
import type { DocumentSources } from "../documents/sources.ts";
import { bindWordSources } from "../documents/editor-sources.ts";
import { getEditorLicenseKey } from "../../config/release.ts";
import { bindInteractiveSources } from "../interactive/InteractiveShape.tsx";
import type { InteractiveSources } from "../interactive/sources.ts";
/** A detached native store, never a live editor or a second authored object model. */
export async function exportEditor(
  document: TLStoreSnapshot,
  signal: AbortSignal,
  sources: DocumentSources = {},
  interactiveSources: InteractiveSources = {},
): Promise<{ editor: Editor; close: () => void }> {
  checkAbort(signal);
  const host = window.document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.inert = true;
  Object.assign(host.style, {
    position: "fixed",
    left: "-100000px",
    top: "0",
    width: "1280px",
    height: "960px",
    pointerEvents: "none",
  });
  window.document.body.append(host);
  const root = createRoot(host);
  let releaseSources = () => {};
  let releaseInteractives = () => {};
  const close = () => {
    root.unmount();
    releaseSources();
    releaseInteractives();
    host.remove();
  };
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      close();
      reject(abortError());
    };
    const timer = setTimeout(abort, 15000);
    signal.addEventListener("abort", abort, { once: true });
    root.render(
      <WordSourcesContext.Provider value={sources}>
        <Tldraw
          locale="vi"
          hideUi
          shapeUtils={shapeUtils}
          textOptions={textOptions}
          options={sdkOptions}
          assetUrls={sdkAssetUrls}
          licenseKey={getEditorLicenseKey(
            import.meta.env.VITE_TLDRAW_LICENSE_KEY,
          )}
          onMount={(editor) => {
            clearTimeout(timer);
            signal.removeEventListener("abort", abort);
            try {
              checkAbort(signal);
              releaseSources = bindWordSources(editor, () => sources);
              releaseInteractives = bindInteractiveSources(
                editor,
                () => interactiveSources,
              );
              loadSnapshot(editor.store, { document });
              editor.updateInstanceState({ isReadonly: true });
              resolve({ editor, close });
            } catch (e) {
              queueMicrotask(close);
              reject(e);
            }
          }}
        />
      </WordSourcesContext.Provider>,
    );
  });
}
