import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

/** Temporary presentation only. Native modal focus returns to the launching control. */
export function ActivityProjection({
  label,
  close,
  children,
}: {
  label: string;
  close: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    heading = useId();
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => {
      if (element?.open) element.close();
    };
  }, []);
  return createPortal(
    <dialog
      ref={dialog}
      aria-labelledby={heading}
      className="quiz-projection"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <header>
        <span id={heading}>{label}</span>
        <button type="button" autoFocus onClick={close}>
          Đóng trình chiếu
        </button>
      </header>
      {children}
      <p className="classroom-muted">
        Đang trình chiếu tạm thời; không thêm vào bài giảng đã lưu.
      </p>
    </dialog>,
    document.body,
  );
}
