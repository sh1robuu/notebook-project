import { useEffect, useRef, useState } from "react";
import type { ParticipantRoom } from "../../../modules/classroom/api.ts";
import { classroomImages, participationApi, uploadClassroomImage } from "../../../modules/classroom/participation-api.ts";
import type { DraftImage } from "../../../modules/classroom/participation-api.ts";
import type { PublicTutorActivity, StudentTutorCommand, StudentTutorJob, StudentTutorView, TutorSession, TutorViewResponse } from "../../../modules/classroom/tutor-types.ts";
import { QuizText } from "../../../app/classroom/QuizContent.tsx";
import { participationError } from "../ParticipationState.ts";
import { StudyNotice, useStudy } from "./controls.tsx";
import type { StudyCommand } from "./controls.tsx";
import { jobStates, levels } from "./tutor-labels.ts";

const unwrap = (raw: unknown) => { const value = raw as TutorViewResponse<StudentTutorView>; return { view: value.tutor, csrfToken: value.csrfToken }; };
const sessionState = { ACTIVE: "Đang học", COMPLETED: "Đã hoàn thành lượt", QUESTION_LIMIT: "Đã hết số câu của lượt này", ENDED: "Lượt học đã kết thúc" };
const isPending = (item: StudentTutorJob) => item.state === "QUEUED" || item.state === "RUNNING";
const studentRoomReady = (room: ParticipantRoom) => room.state === "open" || room.state === "locked";

export default function StudentTutor({ room, onDenied }: { room: ParticipantRoom; onDenied: () => void }) {
  const state = useStudy<StudentTutorView, StudentTutorCommand>({ path: "/participant/tutor", key: `s12:participant:${room.id}:${room.self.id}:tutor`, revision: room.revision, onDenied, unwrap });
  const view = state.view;
  const session = view?.session;
  const accepting = studentRoomReady(room) && !!view?.enabled;
  const pending = view?.answerJobs.find(isPending);
  const awaitingReview = view?.answerJobs.some((job) => job.kind === "assess" && job.questionId === session?.question?.id && job.state !== "CANCELLED" && !job.released);
  const refreshRef = useRef(state.refresh);
  refreshRef.current = state.refresh;
  useEffect(() => {
    if (!pending) return;
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") refreshRef.current(); }, 2500);
    return () => window.clearInterval(timer);
  }, [pending?.id]);
  if (state.unsupported) return null;
  return <section className="study-panel" aria-label="Gia sư của bạn">
    <h3>Gia sư của bạn</h3>
    <StudyNotice state={state} />
    {state.separate.error && <p role="alert">{state.separate.error}</p>}
    {view && !view.activity && <p>Giáo viên chưa có hoạt động gia sư.</p>}
    {view?.activity && <>
      <p><strong>{view.activity.title}</strong> · {view.activity.topic}</p>
      <p className="study-prose">Mục tiêu · <QuizText text={view.activity.objective} /></p>
      {!accepting && <p>Gia sư hiện không nhận câu trả lời.</p>}
      {session && <p className="study-badge">Lần {session.attempt}/{view.activity.maxAttempts} · Tối đa {view.activity.maxQuestions} câu · {sessionState[session.status]}</p>}
      {accepting && view.canStart && <div className="study-flow"><button type="button" className="classroom-primary" disabled={state.action.busy} onClick={() => state.action.act({ type: "start", activityId: view.activity!.id })}>Bắt đầu lượt học</button></div>}
      {session?.question && session.status === "ACTIVE" && <>
        <div className="study-job"><span className="study-badge">{levels[session.question.level]}</span><h4 className="study-prose"><QuizText text={session.question.prompt} /></h4></div>
        {awaitingReview && <p>Giáo viên đang xem câu trả lời. Phản hồi chỉ hiện khi được công bố.</p>}
        <AnswerForm key={`${session.id}:${session.revision}:${session.question.id}`} activity={view.activity} session={session} jobs={view.answerJobs} actionsBusy={state.action.busy || !!pending} disabled={!accepting || !!awaitingReview} token={state.csrfToken} send={async (command) => { await state.action.run(command); }} />
      </>}
      {pending && <div className="study-flow"><p role="status">{jobStates[pending.state]}…</p><button type="button" disabled={state.separate.busy} onClick={() => state.separate.act({ type: "cancel", jobId: pending.id })}>Hủy tác vụ</button></div>}
      {view.answerJobs.some((job) => job.released || job.failure) && <div className="study-block"><h4>Phản hồi đã nhận</h4><ul className="study-list">{view.answerJobs.filter((job) => job.released || job.failure).map((job) => <li key={job.id}>
        {job.released ? <><strong>{job.released.criterionMet ? "Đạt tiêu chí" : "Chưa đạt tiêu chí"}</strong><p className="study-prose"><QuizText text={job.released.feedback} /></p></> : <p>{jobStates[job.state]}. Kiểm tra lại nội dung hoặc hỏi giáo viên trước khi gửi yêu cầu mới.</p>}
      </li>)}</ul></div>}
      {accepting && session?.status === "ACTIVE" && <div className="study-flow"><button type="button" disabled={state.separate.busy} onClick={() => state.separate.act({ type: "end", sessionId: session.id })}>Kết thúc lượt học</button></div>}
    </>}
  </section>;
}

function AnswerForm({ activity, session, jobs, actionsBusy, disabled, token, send }: {
  activity: PublicTutorActivity; session: TutorSession; jobs: StudentTutorJob[]; actionsBusy: boolean; disabled: boolean; token?: string; send: StudyCommand<StudentTutorCommand>;
}) {
  const question = session.question!;
  const [kind, setKind] = useState<"text" | "math" | "image">(activity.inputs[0] ?? "text");
  const [text, setText] = useState("");
  const [image, setImage] = useState<DraftImage>();
  const [localPreview, setLocalPreview] = useState("");
  const [transcriptionEdit, setTranscriptionEdit] = useState<{ id: string; text: string }>();
  const [progress, setProgress] = useState<number>();
  const [error, setError] = useState("");
  const [uploaded, setUploaded] = useState<{ requestId: string; id: string }>();
  const upload = useRef<AbortController | null>(null);
  const [storage, setStorage] = useState<boolean>();
  useEffect(() => () => upload.current?.abort(), []);
  useEffect(() => {
    if (!activity.inputs.includes("image")) return;
    const controller = new AbortController();
    void participationApi.capabilities(controller.signal).then((v) => { if (!controller.signal.aborted) setStorage(v.images); }, () => { if (!controller.signal.aborted) setStorage(false); });
    return () => controller.abort();
  }, [activity.id, activity.version]);
  useEffect(() => {
    if (!image) { setLocalPreview(""); return; }
    const url = URL.createObjectURL(image.file);
    setLocalPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);
  const [prior, setPrior] = useState<string[]>([]);
  const transcription = image && uploaded?.requestId === image.requestId ? jobs.find(job => job.questionId === question.id && job.kind === "transcribe" && !prior.includes(job.id)) : undefined;
  const edited = transcriptionEdit?.id === transcription?.id ? transcriptionEdit?.text ?? "" : transcription?.transcription?.text ?? "";
  const busy = actionsBusy || progress !== undefined;
  function chooseImage(input: HTMLInputElement) {
    setError("");
    setImage(undefined);
    setPrior(jobs.map(job => job.id));
    setTranscriptionEdit(undefined);
    try {
      if(!input.files?.length) return;
      const next = classroomImages(Array.from(input.files ?? []))[0];
      if (next.file.size > 2_000_000) throw new Error("Ảnh vượt 2 MB. Hãy cắt gọn trước khi gửi.");
      setImage(next);
    }
    catch (failure) { setError(participationError(failure)); }

  }
  function transcribe() {
    if (!image || !token || upload.current) return;
    const controller = new AbortController();
    upload.current = controller;
    setProgress(0);
    setError("");
    void (async () => {
      const id = uploaded?.requestId === image.requestId ? uploaded.id : await uploadClassroomImage("participant", image, token, (bytes) => setProgress(Math.min(1, bytes / image.file.size)), controller.signal);
      controller.signal.throwIfAborted();
      setUploaded({ requestId: image.requestId, id });
      setProgress(undefined);
      await send({ type: "transcribe", sessionId: session.id, questionId: question.id, mediaId: id });
    })().catch((failure: unknown) => { if (!controller.signal.aborted) setError(participationError(failure)); }).finally(() => { upload.current = null; if (!controller.signal.aborted) setProgress(undefined); });
  }
  return <form className="study-form" onSubmit={(event) => {
    event.preventDefault();
    const value = kind === "image" ? edited : text;
    if (!value.trim() || (kind === "image" && !transcription?.transcription)) return;
    void send({ type: "answer", sessionId: session.id, questionId: question.id, kind: kind === "math" || (kind === "image" && !activity.inputs.includes("text")) ? "math" : "text", text: value, ...(kind === "image" && transcription ? { transcriptionJobId: transcription.id } : {}) }).catch(() => {});
  }}>
    <fieldset disabled={busy || disabled}>
      <legend>Trả lời</legend>
      <label>Dạng câu trả lời<select value={kind} onChange={(event) => setKind(event.target.value as typeof kind)}>{activity.inputs.map((item) => <option value={item} key={item}>{{ text: "Văn bản", math: "Công thức", image: "Ảnh" }[item]}</option>)}</select></label>
      {kind !== "image" ? <>
        <label>Câu trả lời<textarea rows={3} value={text} onChange={(event) => setText(event.target.value)} required maxLength={1200} /></label>
        {kind === "math" && <><p className="classroom-muted">Nhập công thức LaTeX, ví dụ x^2+1. Bản xem trước chỉ kiểm tra cách hiển thị.</p>{text.trim() && <p className="study-prose" aria-label="Xem trước công thức"><QuizText text={text.split("\n").map(line => line.includes("$") || !line.trim() ? line : `$${line}$`).join("\n")} /></p>}</>}
      </> : <>
        <p>Chỉ gửi phần lời giải, tối đa 2 MB. Mô hình có thể đọc sai. So sánh với ảnh gốc và sửa trước khi xác nhận.</p><label>Ảnh lời giải<input type="file" accept="image/jpeg,image/png,image/webp" disabled={storage !== true} onChange={(event) => chooseImage(event.currentTarget)} /></label>
        {storage === false && <p>Kho ảnh chưa dùng được. Có thể gửi văn bản nếu giáo viên cho phép.</p>}
        {localPreview && <><img className="study-preview" alt="Xem trước ảnh bạn đã chọn" src={localPreview} /><div className="study-flow"><button type="button" disabled={!token || !!transcription?.transcription} onClick={transcribe}>Dùng ảnh này để nhận dạng</button></div></>}
        {transcription?.transcription && <div className="study-job">
          <strong>Nội dung nhận dạng</strong>
          {transcription.transcription.uncertain && <p>Ảnh chưa rõ. Hãy sửa chỗ còn thiếu hoặc chọn ảnh khác.</p>}
          <label>Sửa nội dung đã nhận dạng<textarea rows={4} required maxLength={1200} value={edited} onChange={(event) => setTranscriptionEdit({ id: transcription.id, text: event.target.value })} /></label>
          {edited && <p className="study-prose"><QuizText text={edited} /></p>}
        </div>}
      </>}
      <div className="study-flow"><button type="submit" className="classroom-primary" disabled={kind === "image" ? !transcription?.transcription || !edited.trim() : !text.trim()}>{kind === "image" ? "Xác nhận và gửi nội dung" : "Gửi câu trả lời"}</button></div>
    </fieldset>
    {progress !== undefined && <p role="status">Đang tải ảnh… <progress aria-label="Tiến độ tải ảnh" value={progress} max={1} /></p>}
    {error && <p role="alert">{error}</p>}
  </form>;
}
