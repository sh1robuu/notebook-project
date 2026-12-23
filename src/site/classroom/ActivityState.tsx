import { useEffect, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import { ClassroomError, classroomError } from "../../modules/classroom/api.ts";
import { sendParticipationCommand } from "../../modules/classroom/participation-outbox.ts";

export function activityError(error: unknown): string {
  if (error instanceof ClassroomError) {
    if (error.status === 409)
      return "Hoạt động đã thay đổi hoặc đã khóa. Nội dung bạn nhập vẫn được giữ lại. Hãy tải lại hoạt động trước khi gửi lại.";
    if (error.status === 400)
      return "Nội dung chưa hợp lệ. Kiểm tra câu hỏi, đáp án và trạng thái duyệt.";
    if (error.status === 404)
      return "Hoạt động này chưa có hoặc không còn được chia sẻ với bạn.";
    return classroomError(error);
  }
  return error instanceof Error
    ? error.message
    : "Chưa hoàn tất thao tác. Hãy thử lại.";
}

/** Uses the existing durable retry key store; never retries a write with a new key. */
export function useActivityAction<C extends object, R>(
  scope: string,
  send: (command: C, key: string, signal: AbortSignal) => Promise<R>,
  apply: (value: R) => void,
  onDenied: () => void,
) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [retryable, setRetryable] = useState(false);
  const active = useRef<AbortController | null>(null),
    pending = useRef<C | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  async function run(command: C) {
    if (active.current) throw new Error("Đang gửi yêu cầu trước.");
    const controller = new AbortController();
    active.current = controller;
    pending.current = command;
    setBusy(true);
    setError("");
    setNotice("");
    setRetryable(false);
    try {
      const result = await sendParticipationCommand(scope, command, (key) =>
        send(command, key, controller.signal),
      );
      if (!controller.signal.aborted) {
        apply(result);
        pending.current = null;
        setNotice("Máy chủ đã xác nhận.");
      }
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(activityError(failure));
        setRetryable(failure instanceof ClassroomError && failure.retryable);
        if (failure instanceof ClassroomError && failure.unauthorized)
          onDenied();
      }
      throw failure;
    } finally {
      if (active.current === controller) active.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return {
    busy,
    error,
    notice,
    retryable,
    run,
    act: (command: C) => void run(command).catch(() => {}),
    retry: () => {
      if (pending.current) void run(pending.current).catch(() => {});
    },
  };
}

export function ActivityNotice({
  action,
}: {
  action: {
    busy: boolean;
    error: string;
    notice: string;
    retryable: boolean;
    retry: () => void;
  };
}) {
  return (
    <>
      {action.error ? (
        <p role="alert">{action.error}</p>
      ) : (
        <p role="status" className="classroom-muted">
          {action.busy ? "Đang gửi…" : action.notice}
        </p>
      )}
      {action.retryable && (
        <button type="button" disabled={action.busy} onClick={action.retry}>
          Thử gửi lại
        </button>
      )}
    </>
  );
}

export function QuizCountdown({
  deadline,
  clock,
}: {
  deadline: string | null;
  clock: MutableRefObject<{ serverTime: number; observedAt: number }>;
}) {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    const id = setInterval(() => setNow(performance.now()), 500);
    return () => clearInterval(id);
  }, []);
  if (!deadline) return null;
  const seconds = Math.max(
    0,
    Math.ceil(
      (Date.parse(deadline) -
        clock.current.serverTime -
        Math.max(0, now - clock.current.observedAt)) /
        1000,
    ),
  );
  return (
    <span className="quiz-countdown" aria-label="Thời gian còn lại">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
    </span>
  );
}
