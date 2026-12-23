import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { FormEvent } from "react";
import {
  participationEnabled,
  quizEnabled,
  s12Enabled,
} from "../../config/classroom.ts";
import {
  ClassroomError,
  classroomApi,
  classroomError,
  invitationCode,
  invitationFromLocation,
} from "../../modules/classroom/api.ts";
import type { ParticipantRoom } from "../../modules/classroom/api.ts";
import {
  useCommittedCommand,
  useLiveRoom,
} from "../../modules/classroom/state.ts";
import {
  ClassroomFrame,
  CommandNotice,
  RoomConnectionStatus,
  roomMode,
  roomState,
} from "./ClassroomFrame.tsx";

const StudentParticipation = lazy(() => import("./StudentParticipation.tsx"));
const StudentActivities = lazy(() => import("./StudentActivities.tsx"));
const StudentTutor = lazy(() => import("./s12/StudentTutor.tsx"));
const StudentAssessment = lazy(() => import("./s12/StudentAssessment.tsx"));

type State =
  | { kind: "checking" }
  | { kind: "form"; note?: string }
  | { kind: "joined"; room: ParticipantRoom }
  | { kind: "error"; message: string };

export function StudentJoin() {
  const [hasInvitation] = useState(() =>
    new URLSearchParams(location.hash.slice(1)).has("code"),
  );
  const [code, setCode] = useState(() => invitationFromLocation(location.hash));
  const [state, setState] = useState<State>(
    hasInvitation ? { kind: "form" } : { kind: "checking" },
  );
  const request = useRef<AbortController | null>(null);
  const check = useCallback(() => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setState({ kind: "checking" });
    void classroomApi.participantRoom(controller.signal).then(
      ({ room }) => {
        if (!controller.signal.aborted) setState({ kind: "joined", room });
      },
      (error) => {
        if (controller.signal.aborted) return;
        if (
          error instanceof ClassroomError &&
          (error.unauthorized || error.status === 404)
        )
          setState({ kind: "form" });
        else setState({ kind: "error", message: classroomError(error) });
      },
    );
  }, []);
  useEffect(() => {
    const readInvitation = () => {
      if (!new URLSearchParams(location.hash.slice(1)).has("code")) return;
      request.current?.abort();
      const invitation = invitationFromLocation(location.hash);
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
      setCode(invitation);
      setState({
        kind: "form",
        note: invitation
          ? undefined
          : "Mã mời trong liên kết không hợp lệ. Hãy xin giáo viên mã mới.",
      });
    };
    if (hasInvitation) readInvitation();
    else check();
    window.addEventListener("hashchange", readInvitation);
    let channel: BroadcastChannel | undefined;
    try {
      channel = new BroadcastChannel("lessonboard-classroom-session");
      channel.onmessage = ({ data }) => {
        if (data === "session-changed") check();
      };
    } catch {
      // Visibility checks still verify the server session before showing an old view.
    }
    return () => {
      request.current?.abort();
      channel?.close();
      window.removeEventListener("hashchange", readInvitation);
    };
  }, [check, hasInvitation]);
  useEffect(() => {
    // Switching apps to copy a code must not unmount a partially filled form.
    if (state.kind === "form") return;
    const visible = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", visible);
    return () => document.removeEventListener("visibilitychange", visible);
  }, [check, state.kind]);
  const expired = useCallback(() => {
    setState({
      kind: "form",
      note: "Phiên học sinh đã hết hoặc bị thu hồi. Hãy xin giáo viên mã mời để vào lại.",
    });
  }, []);
  return (
    <ClassroomFrame student>
      <div className="classroom-join">
        <div className="classroom-title">
          <h1>Vào lớp</h1>
        </div>
        {state.kind === "checking" && (
          <p role="status">Đang kiểm tra phiên tham gia…</p>
        )}
        {state.kind === "error" && (
          <section className="classroom-panel">
            <h2>Chưa vào được lớp</h2>
            <p role="alert">{state.message}</p>
            <div className="classroom-actions">
              <button type="button" onClick={check}>
                Kiểm tra lại
              </button>
              <button type="button" onClick={() => setState({ kind: "form" })}>
                Nhập mã mời
              </button>
            </div>
          </section>
        )}
        {state.kind === "form" && (
          <JoinForm
            key={code}
            initialCode={code}
            note={state.note}
            onJoined={(room) => setState({ kind: "joined", room })}
          />
        )}
        {state.kind === "joined" && (
          <StudentRoom
            key={state.room.self.id}
            initial={state.room}
            expired={expired}
            changeRoom={() => {
              setCode("");
              setState({ kind: "form" });
            }}
          />
        )}
      </div>
    </ClassroomFrame>
  );
}

function JoinForm({
  initialCode,
  note,
  onJoined,
}: {
  initialCode: string;
  note?: string;
  onJoined: (room: ParticipantRoom) => void;
}) {
  const mutation = useCommittedCommand(() => {}, "join");
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const code = invitationCode(String(form.get("code") ?? ""));
    const displayName = String(form.get("name") ?? "").trim();
    if (!code || !displayName) {
      setError(
        !code
          ? "Mã mời cần từ 12 đến 128 ký tự, chỉ gồm chữ cái không dấu, chữ số, dấu gạch ngang hoặc gạch dưới."
          : "Vui lòng nhập tên hiển thị.",
      );
      event.currentTarget
        .querySelector<HTMLInputElement>(!code ? "[name=code]" : "[name=name]")
        ?.focus();
      return;
    }
    setError("");
    mutation.run(async (key, signal) => {
      const { room } = await classroomApi.join(
        { code, displayName },
        key,
        signal,
      );
      if (!signal.aborted) onJoined(room);
    });
  }
  return (
    <section className="classroom-panel classroom-join-panel">
      <h2>Mã mời của giáo viên</h2>
      <p>
        Nhập mã mời và tên của bạn để giáo viên nhận ra bạn trong danh sách lớp.
      </p>
      {note && <p role="alert">{note}</p>}
      <form className="classroom-form" onSubmit={submit}>
        <label>
          Mã mời
          <input
            name="code"
            defaultValue={initialCode}
            maxLength={128}
            required
            disabled={mutation.busy}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
        </label>
        <label>
          Tên hiển thị
          <input
            name="name"
            maxLength={80}
            required
            disabled={mutation.busy}
            autoComplete="off"
          />
        </label>
        <button
          className="classroom-primary"
          type="submit"
          disabled={mutation.busy}
        >
          Vào lớp
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      <CommandNotice
        {...mutation}
        retry={mutation.canRetry ? mutation.retry : undefined}
      />
      <p className="classroom-muted">
        Bạn không cần tài khoản Google để tham gia.
      </p>
    </section>
  );
}

function StudentRoom({
  initial,
  expired,
  changeRoom,
}: {
  initial: ParticipantRoom;
  expired: () => void;
  changeRoom: () => void;
}) {
  const live = useLiveRoom(
    classroomApi.participantRoom,
    "/participant/events",
    expired,
    initial,
  );
  const room = live.room;
  if (!room) return null;
  return (
    <section className="classroom-panel classroom-join-panel classroom-private">
      <div className="classroom-section-heading">
        <h2>{room.title}</h2>
        <RoomConnectionStatus state={live.connection} />
      </div>
      <dl className="classroom-student-details">
        <div>
          <dt>Tên của bạn</dt>
          <dd>{room.self.displayName}</dd>
        </div>
        <div>
          <dt>Hình thức</dt>
          <dd>{roomMode[room.mode]}</dd>
        </div>
        <div>
          <dt>Trạng thái phòng</dt>
          <dd>{roomState[room.state]}</dd>
        </div>
        <div className="classroom-student-group">
          <dt>Nhóm của bạn</dt>
          <dd>{room.self.group?.name ?? "Chưa vào nhóm"}</dd>
        </div>
      </dl>
      {quizEnabled && (
        <Suspense fallback={null}>
          <StudentActivities
            key={"s11:" + room.id + ":" + room.self.id}
            room={room}
            onDenied={expired}
          />
        </Suspense>
      )}
      {participationEnabled && (
        <Suspense fallback={null}>
          <StudentParticipation
            key={room.id + ":" + room.self.id}
            room={room}
            onDenied={expired}
          />
        </Suspense>
      )}
      {s12Enabled && (
        <Suspense fallback={null}>
          <StudentTutor
            key={`s12:tutor:${room.id}:${room.self.id}`}
            room={room}
            onDenied={expired}
          />
          <StudentAssessment
            key={`s12:assessment:${room.id}:${room.self.id}`}
            room={room}
            onDenied={expired}
          />
        </Suspense>
      )}
      {live.error && (
        <div className="classroom-notice">
          <p role="alert">{live.error} Đang hiện dữ liệu gần nhất.</p>
          <button
            type="button"
            onClick={live.refresh}
            disabled={live.refreshing}
          >
            Tải lại trạng thái
          </button>
        </div>
      )}
      <button type="button" onClick={changeRoom}>
        Vào lớp khác
      </button>
    </section>
  );
}
