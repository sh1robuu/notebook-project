import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "../../app/Icon.tsx";
import { product } from "../../config/product.ts";
import type { RoomMode, RoomState } from "../../modules/classroom/api.ts";
import type { RoomConnection } from "../../modules/classroom/events.ts";

export const roomState: Record<RoomState, string> = {
  draft: "Bản nháp",
  open: "Đang nhận học sinh",
  locked: "Đã khóa phòng",
  ended: "Đã kết thúc",
  archived: "Đã lưu trữ",
};
export const roomMode: Record<RoomMode, string> = {
  individual: "Cá nhân",
  group: "Theo nhóm",
};
const connectionLabel: Record<RoomConnection, string> = {
  connecting: "Đang kết nối",
  live: "Đang đồng bộ",
  reconnecting: "Đang kết nối lại",
};

export function ClassroomFrame({
  student = false,
  account,
  children,
}: {
  student?: boolean;
  account?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="classroom" data-student={student ? "" : undefined}>
      <a className="skip-link" href="#classroom-main">
        Đến nội dung chính
      </a>
      <header className="classroom-bar">
        <div className="classroom-brand">
          <a className="wordmark" href="/">
            <img src="/mark.svg" width={22} height={22} alt="" />
            <span>{product.name}</span>
          </a>
          {!student && <h1>Phòng học</h1>}
        </div>
        {(!student || account) && (
          <nav aria-label="Lối tắt">
            {!student && (
              <a href="/app" className="classroom-back">
                <Icon name="previousBuild" />
                Mở bảng
              </a>
            )}
            {account}
          </nav>
        )}
      </header>
      <main id="classroom-main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}

export function ClassroomDisclosure({
  className,
  label,
  accessibleName,
  popover = false,
  children,
}: {
  className?: string;
  label: ReactNode;
  accessibleName?: string;
  popover?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!expanded) return;
    const dismiss = (event: Event) => {
      const menu = ref.current;
      if (menu && event.target instanceof Node && !menu.contains(event.target))
        menu.open = false;
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [expanded]);
  return (
    <details
      ref={ref}
      onToggle={(event) => setExpanded(popover && event.currentTarget.open)}
      className={className}
      onKeyDown={(event) => {
        const disclosure = event.currentTarget;
        if (
          event.key !== "Escape" ||
          event.defaultPrevented ||
          !disclosure.open
        )
          return;
        event.preventDefault();
        event.stopPropagation();
        disclosure.open = false;
        disclosure.querySelector("summary")?.focus();
      }}
    >
      <summary aria-label={accessibleName}>{label}</summary>
      {children}
    </details>
  );
}

export function RoomConnectionStatus({ state }: { state: RoomConnection }) {
  return (
    <p className="classroom-connection" role="status">
      <span aria-hidden="true" data-live={state === "live"} />
      {connectionLabel[state]}
    </p>
  );
}

export function CommandNotice({
  error,
  busy,
  committed,
  retry,
}: {
  error: string;
  busy: boolean;
  committed?: boolean;
  retry?: () => void;
}) {
  if (busy)
    return (
      <p role="status" className="classroom-muted">
        Đang gửi yêu cầu…
      </p>
    );
  if (!error)
    return committed ? (
      <p role="status" className="classroom-muted">
        Đã lưu thay đổi.
      </p>
    ) : null;
  return (
    <div className="classroom-notice">
      <p role="alert">{error}</p>
      {retry && (
        <button type="button" onClick={retry}>
          Gửi lại yêu cầu
        </button>
      )}
    </div>
  );
}
