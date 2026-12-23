import { useSyncExternalStore } from "react";
import type { BoardEngine } from "../modules/board/engine.ts";
import { Icon } from "./Icon.tsx";
const savedTime = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
});
export function SaveStatus({ engine }: { engine: BoardEngine }) {
  const status = useSyncExternalStore(
    engine.saving.subscribe,
    engine.saving.getSnapshot,
  );
  const state = useSyncExternalStore(engine.subscribe, engine.getSnapshot);
  return (
    <div
      className={`save-status ${status.phase}`}
      data-testid="save-status"
      role="status"
      aria-live="polite"
    >
      {status.phase === "error" ? (
        <>
          <span className="status-dot" />
          <span className="save-label">Chưa lưu được</span>
        </>
      ) : state.readOnly ? (
        <>
          <span className="status-dot" />
          <span className="save-label">Chỉ xem</span>
        </>
      ) : status.phase === "saved" ? (
        <>
          <Icon name="check" />
          <span className="save-label">Đã lưu trên thiết bị</span>
        </>
      ) : (
        <>
          <span className="status-dot" />
          <span className="save-label">
            {status.pending ? "Đang chờ lưu thay đổi" : "Đang lưu…"}
          </span>
        </>
      )}
      {status.savedAt !== undefined &&
      Number.isFinite(status.savedAt) &&
      Math.abs(status.savedAt) <= 8.64e15 ? (
        <time
          className="save-time"
          dateTime={new Date(status.savedAt).toISOString()}
          aria-label="Lần lưu gần nhất"
        >
          {savedTime.format(status.savedAt)}
        </time>
      ) : null}
    </div>
  );
}
export function SaveError({ engine }: { engine: BoardEngine }) {
  const status = useSyncExternalStore(
    engine.saving.subscribe,
    engine.saving.getSnapshot,
  );
  const state = useSyncExternalStore(engine.subscribe, engine.getSnapshot);
  if (!state.readOnly && !status.error) return null;
  return (
    <div className="save-warning" role="alert">
      <p>
        {status.error
          ? `${status.error} Hãy tải bản phục hồi trước khi đóng thẻ.`
          : state.readOnly
            ? "Quyền chỉnh sửa đã thay đổi hoặc đang thuộc về thẻ khác. Bạn vẫn có thể xem và tải bài giảng ở thẻ này."
            : null}
      </p>
      <div className="workspace-row">
        {!state.readOnly ? (
          <button onClick={() => engine.saving.flush().catch(() => {})}>
            Thử lưu lại
          </button>
        ) : null}
        <button
          onClick={() =>
            window.dispatchEvent(new Event("lessonboard:open-recovery"))
          }
        >
          Mở mục khôi phục
        </button>
      </div>
    </div>
  );
}
