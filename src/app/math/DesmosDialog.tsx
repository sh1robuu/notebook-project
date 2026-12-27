import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "../Icon.tsx";
import "../context-tools.css";
import "./desmos.css";

// Desmos's embed view hides the expression editor. Use the full calculator.
const calculator = "https://www.desmos.com/calculator?lang=vi";

export default function DesmosDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [attempt, setAttempt] = useState(() => (navigator.onLine ? 1 : 0));
  const [loading, setLoading] = useState(true);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  useEffect(() => {
    if (!attempt || !loading) return;
    const timeout = window.setTimeout(() => setSlow(true), 12000);
    return () => window.clearTimeout(timeout);
  }, [attempt, loading]);

  return (
    <dialog
      className="context-panel desmos-dialog"
      ref={dialog}
      aria-labelledby={title}
      onClose={onClose}
    >
      <header className="context-panel-heading">
        <h2 id={title}>
          <Icon name="desmos" />
          Desmos
        </h2>
        <span className="desmos-note">Đồ thị không lưu cùng bài giảng.</span>
        <a
          href={calculator}
          target="_blank"
          rel="noopener noreferrer"
          title="Mở máy tính Desmos trống trong tab mới"
        >
          Mở tab mới
          <Icon name="external" />
        </a>
        <button
          type="button"
          className="context-panel-close"
          aria-label="Đóng Desmos"
          title="Đóng Desmos"
          onClick={() => dialog.current?.close()}
        >
          <Icon name="close" />
        </button>
      </header>
      <div className="desmos-content">
        {attempt > 0 && (
          <iframe
            key={attempt}
            src={calculator}
            title="Máy tính đồ thị Desmos"
            referrerPolicy="no-referrer"
            onLoad={() => setLoading(false)}
          />
        )}
        {loading && (
          <div className="desmos-status" role="status">
            <p>
              {!attempt
                ? "Hãy kết nối Internet để mở Desmos."
                : slow
                  ? "Desmos đang tải lâu hơn dự kiến."
                  : "Đang tải Desmos…"}
            </p>
            {(!attempt || slow) && (
              <button
                type="button"
                onClick={() => {
                  setSlow(false);
                  setAttempt((n) => (navigator.onLine ? n + 1 : 0));
                }}
              >
                Thử lại
              </button>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
