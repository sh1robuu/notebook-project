import { useEffect, useState, useSyncExternalStore } from "react";
import type { LessonSession } from "../modules/board/lesson-session.ts";
import { Icon } from "./Icon.tsx";
export function PresentationControls({ session }: { session: LessonSession }) {
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot);
  useEffect(() => {
    const change = () => {
      if (!document.fullscreenElement) {
        session.engines
          .get(session.state.laser ?? session.state.active)
          ?.stopLaser();
        session.setPresentation(false);
      }
    };
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, [session]);
  const hidden = state.view.hidden;
  const laser = state.laser !== null;
  const toggleLaser = () => {
    if (state.laser !== null) session.engines.get(state.laser)?.stopLaser();
    else session.engines.get(state.active)?.startLaser();
  };
  return (
    <nav
      className="command-group presentation-commands"
      aria-label="Công cụ trình chiếu"
    >
      <button
        type="button"
        aria-label="Bút laser"
        title="Bút laser"
        aria-pressed={laser}
        onClick={toggleLaser}
      >
        <Icon name="laser" />
      </button>
      <button
        type="button"
        aria-label={state.presentation ? "Thoát trình chiếu" : "Trình chiếu"}
        title={state.presentation ? "Thoát trình chiếu" : "Trình chiếu"}
        onClick={() => session.setPresentation(!state.presentation)}
      >
        <Icon name="slides" />
        <span className="action-label">Trình chiếu</span>
      </button>
      <FullscreenControl />
      <details data-tool-disclosure className="tool-disclosure view-disclosure">
        <summary className="chrome-control" title="Hiển thị">
          <Icon name="settings" /> <span className="sr-only">Hiển thị</span>
        </summary>
        <div className="tool-flyout">
          <button
            type="button"
            onClick={() =>
              session.updateView({
                hidden: { ...hidden, pages: !hidden.pages },
              })
            }
          >
            <Icon name="notebook" />
            {hidden.pages ? "Hiện công cụ trang" : "Ẩn công cụ trang"}
          </button>
          <button
            type="button"
            onClick={() =>
              session.updateView({
                hidden: { ...hidden, scratch: !hidden.scratch },
              })
            }
          >
            <Icon name="scratch" />
            {hidden.scratch ? "Hiện công cụ bảng nháp" : "Ẩn công cụ bảng nháp"}
          </button>
        </div>
      </details>
    </nav>
  );
}
export function PresentationExit({ session }: { session: LessonSession }) {
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot);
  return (
    <div
      className="presentation-exit"
      role="group"
      aria-label="Công cụ trình chiếu"
    >
      {state.laser !== null ? (
        <button
          type="button"
          aria-label="Bút laser"
          title="Tắt bút laser"
          aria-pressed="true"
          onClick={() =>
            session.engines.get(state.laser ?? state.active)?.stopLaser()
          }
        >
          <Icon name="laser" />
        </button>
      ) : null}
      {state.presentation ? (
        <button
          type="button"
          aria-label="Thoát trình chiếu"
          title="Thoát trình chiếu"
          onClick={() => session.setPresentation(false)}
        >
          <Icon name="stop" />
        </button>
      ) : null}
      <FullscreenControl />
    </div>
  );
}

function FullscreenControl() {
  const [fullscreen, setFullscreen] = useState(!!document.fullscreenElement);
  const [error, setError] = useState("");
  useEffect(() => {
    const change = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  const label = fullscreen ? "Thoát toàn màn hình" : "Toàn màn hình";
  return (
    <>
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-pressed={fullscreen}
        onClick={async () => {
          setError("");
          try {
            if (document.fullscreenElement) await document.exitFullscreen();
            else if (document.documentElement.requestFullscreen)
              await document.documentElement.requestFullscreen();
            else throw new Error("Không hỗ trợ toàn màn hình");
          } catch {
            setError(
              "Không thể mở toàn màn hình. Bạn vẫn có thể dùng các công cụ trình chiếu.",
            );
          }
        }}
      >
        <Icon name={fullscreen ? "minimize" : "fit"} />
      </button>
      {error ? (
        <span role="status" className="file-message file-error">
          {error}
        </span>
      ) : null}
    </>
  );
}
