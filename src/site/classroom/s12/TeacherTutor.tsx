import { useState } from "react";
import type { Room } from "../../../modules/classroom/api.ts";
import type { TeacherTutorCommand, TeacherTutorJob, TeacherTutorView, TutorActivity, TutorInput, TutorLevel, TutorProvider, TutorViewResponse } from "../../../modules/classroom/tutor-types.ts";
import { QuizText } from "../../../app/classroom/QuizContent.tsx";
import { epochDate, StudyNotice, teacherPath, useStudy } from "./controls.tsx";
import { levels, jobStates, providerStates } from "./tutor-labels.ts";

const unwrap = (raw: unknown) => { const value = raw as TutorViewResponse<TeacherTutorView>; return { view: value.tutor, csrfToken: value.csrfToken }; };
const emptyQuestion = (level: TutorLevel) => ({ id: crypto.randomUUID(), level, prompt: "", criterion: "" });
const identity = (provider: TutorProvider) => provider.id + ":" + provider.model;
type Send = (value: TeacherTutorCommand) => void;

export default function TeacherTutor({ room, csrfToken, onDenied }: { room: Room; csrfToken: string; onDenied: () => void }) {
  const state = useStudy<TeacherTutorView, TeacherTutorCommand>({ path: teacherPath(room.id, "tutor"), key: `s12:teacher:${room.id}:tutor`, revision: room.revision, csrfToken, onDenied, unwrap });
  const view = state.view;
  const [tab, setTab] = useState<"setup" | "results">("setup");
  const active = room.state === "open" || room.state === "locked";
  const busy = state.action.busy || state.separate.busy;
  const suggest = view?.jobs.find((job) => job.kind === "reference" && job.result?.kind === "reference");
  return <section aria-label="Gia sư AI" className="study-panel">
    <h3>Gia sư AI</h3>
    <StudyNotice state={state} />
    {state.separate.error && <p role="alert">{state.separate.error}</p>}
    {view && <>
      <nav className="study-flow" aria-label="Gia sư AI">
        <button type="button" aria-current={tab === "setup" ? "true" : undefined} onClick={() => setTab("setup")}>Thiết lập AI</button>
        <button type="button" aria-current={tab === "results" ? "true" : undefined} onClick={() => setTab("results")}>Kết quả gia sư</button>
      </nav>
      <p className="study-badge">{providerStates[view.providerStatus]}</p>
      {view.activity && <div className="study-flow">
        <strong>{view.activity.title} · bản {view.activity.version}</strong>
        <span>{view.enabled ? "Đang mở" : "Đang tắt"}</span>
        <button type="button" disabled={!active || (view.enabled ? state.separate.busy : busy)} onClick={() => state.separate.act({ type: "setEnabled", enabled: !view.enabled, expectedRevision: view.activity!.revision })}>
          {view.enabled ? "Tắt gia sư" : "Mở gia sư"}
        </button>
      </div>}
      {tab === "setup" ? <TutorSetup key={`${room.id}:${view.activity?.id ?? "new"}:${view.activity?.version ?? 0}`} activity={view.activity} providers={view.providers} revision={view.activity?.revision ?? 0} allowGroup={room.mode === "group"} busy={busy || !active} send={state.action.act} draft={suggest?.result?.kind === "reference" ? suggest.result.draft : ""} /> : <>
        <dl className="classroom-student-details"><div><dt>Lượt tham gia</dt><dd>{view.attempts.length}</dd></div><div><dt>Đã hoàn tất</dt><dd>{view.attempts.filter((attempt) => attempt.status === "COMPLETED").length}</dd></div><div><dt>Đang chờ duyệt</dt><dd>{view.jobs.filter((job) => job.result?.kind === "assess" && !job.review).length}</dd></div></dl>
        {view.attempts.length > 0 && <ul className="study-list">{view.attempts.map((attempt) => <li key={attempt.id}>{attempt.label} · lần {attempt.attempt} · bản {attempt.activityVersion}{attempt.question && ` · ${levels[attempt.question.level]}`}</li>)}</ul>}
        {!view.jobs.length && <p>Chưa có phản hồi để duyệt.</p>}
        {view.jobs.map((job) => <ReviewJob key={`${job.id}:${job.revision}`} job={job} label={view.attempts.find((attempt) => attempt.id === job.sessionId)?.label ?? "Giáo viên"} busy={busy || !active} send={state.action.act} cancel={() => state.separate.act({ type: "cancel", jobId: job.id })} />)}
      </>}
      <details className="study-block">
        <summary>Giới hạn sử dụng</summary>
        <p>Phòng: {view.usage.roomRequests}/{view.usage.roomRequestLimit} yêu cầu; giáo viên: tối đa {view.usage.teacherRequestLimit}; nhà cung cấp: tối đa {view.usage.providerRequestLimit} theo cửa sổ giới hạn của máy chủ. Tối đa {view.usage.concurrencyLimit} tác vụ cùng lúc; mỗi tác vụ chờ tối đa {view.usage.timeoutSeconds} giây.</p>
        <p>Không nhập API key tại đây. Chỉ quản trị viên cấu hình khóa trên máy chủ.</p>
      </details>
    </>}
  </section>;
}

function TutorSetup({ activity, providers, revision, allowGroup, busy, send, draft }: { activity: TutorActivity | null; providers: TutorProvider[]; revision: number; allowGroup: boolean; busy: boolean; send: Send; draft: string }) {
  const [provider, setProvider] = useState(activity ? activity.providerId + ":" + activity.model : "");
  const selected = providers.find((item) => identity(item) === provider) ?? providers[0];
  const [title, setTitle] = useState(activity?.title ?? "");
  const [topic, setTopic] = useState(activity?.topic ?? "");
  const [objective, setObjective] = useState(activity?.objective ?? "");
  const [context, setContext] = useState(activity?.context ?? "");
  const [mode, setMode] = useState<"individual" | "group">(activity?.mode ?? "individual");
  const [maxAttempts, setMaxAttempts] = useState(activity?.maxAttempts ?? 2);
  const [maxQuestions, setMaxQuestions] = useState(activity?.maxQuestions ?? 3);
  const [inputs, setInputs] = useState<TutorInput[]>(activity?.inputs ?? ["text", "math"]);
  const [questions, setQuestions] = useState(() => activity?.questions ?? [emptyQuestion("KNOW")]);
  const [approved, setApproved] = useState(false);
  const [consent, setConsent] = useState(false);
  const edit = (index: number, fields: Partial<(typeof questions)[number]>) => { setApproved(false); setQuestions((items) => items.map((item, position) => position === index ? { ...item, ...fields } : item)); };
  return <form className="study-form" onSubmit={(event) => {
    event.preventDefault();
    if (!approved || !consent || !selected || !inputs.length) return;
    send({ type: "publishActivity", approved: true, expectedRevision: revision, draft: { title, topic, objective, context, consent: true, mode, maxAttempts, maxQuestions, inputs, questions, providerId: selected.id, model: selected.model } });
  }}>
    <fieldset disabled={busy}>
      <legend>Nhà cung cấp và hoạt động</legend>
      <label>Mô hình cho gia sư<select value={selected ? identity(selected) : ""} onChange={(event) => { setProvider(event.target.value); setInputs((v) => v.filter((item) => item !== "image")); }}>
        {!providers.length && <option value="">Chưa cấu hình mô hình</option>}
        {providers.map((item) => <option key={identity(item)} value={identity(item)}>{item.id} · {item.model}{/fixture|mock/i.test(item.id) ? " (giả lập, không đánh giá chất lượng)" : ""}</option>)}
      </select></label>
      {selected && <div className="study-flow"><button type="button" onClick={() => send({ type: "checkProvider", providerId: selected.id, model: selected.model })}>Kiểm tra mô hình</button></div>}
      <div className="study-pair"><label>Tên hoạt động<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} required /></label>
      <label>Chủ đề<input value={topic} onChange={(event) => setTopic(event.target.value)} maxLength={120} required /></label></div>
      <label>Mục tiêu học tập<textarea value={objective} onChange={(event) => setObjective(event.target.value)} maxLength={1000} rows={2} required /></label>
      <label>Ngữ cảnh ngắn<textarea value={context} onChange={(event) => setContext(event.target.value)} maxLength={2000} rows={2} /></label>
      <div className="study-pair"><label>Số câu mỗi lượt<input type="number" min={1} max={5} value={maxQuestions} onChange={(event) => setMaxQuestions(Number(event.target.value))} required /></label>
      <label>Số lượt tối đa<input type="number" min={1} max={2} value={maxAttempts} onChange={(event) => setMaxAttempts(Number(event.target.value))} required /></label></div>
      <label>Hình thức<select value={mode} onChange={(event) => setMode(event.target.value as typeof mode)}><option value="individual">Cá nhân</option>{allowGroup && <option value="group">Theo nhóm đã phân</option>}</select></label>
      <div className="study-flow">
        {(["text", "math", "image"] as const).map((item) => <label key={item} className="study-choice">
          <input type="checkbox" checked={inputs.includes(item)} disabled={item === "image" && !selected?.supportsImages} onChange={(event) => setInputs((items) => event.target.checked ? [...items, item] : items.filter((v) => v !== item))} />
          {{ text: "Văn bản", math: "Công thức", image: "Ảnh để chép lời" }[item]}
        </label>)}
      </div>
    </fieldset>
    {questions.map((question, index) => <fieldset key={question.id} disabled={busy}>
      <legend>Câu {index + 1}</legend>
      <label>Mức độ<select value={question.level} onChange={(event) => edit(index, { level: event.target.value as TutorLevel })}>{Object.entries(levels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label>Câu hỏi<textarea rows={2} value={question.prompt} onChange={(event) => edit(index, { prompt: event.target.value })} maxLength={1500} required /></label>
      <label>Đáp án hoặc tiêu chí riêng<textarea rows={3} value={question.criterion} onChange={(event) => edit(index, { criterion: event.target.value })} maxLength={2000} required /></label>
      <div className="study-flow">
        <button type="button" disabled={!selected || !objective.trim() || !question.prompt.trim()} onClick={() => selected && send({ type: "draftReference", objective, question: question.prompt, providerId: selected.id, model: selected.model })}>Gợi ý đáp án</button>
        {draft && <button type="button" onClick={() => edit(index, { criterion: draft })}>Chép bản gợi ý vào câu này</button>}
        <button type="button" disabled={questions.length === 1} onClick={() => { setApproved(false); setQuestions((items) => items.filter((item) => item.id !== question.id)); }}>Bỏ câu {index + 1}</button>
      </div>
    </fieldset>)}
    {draft && <details className="study-block"><summary>Bản AI gợi ý, chưa duyệt</summary><p className="study-prose"><QuizText text={draft} /></p></details>}
    <div className="study-flow"><button type="button" disabled={busy || questions.length >= 5} onClick={() => { setApproved(false); setQuestions((items) => [...items, emptyQuestion("UNDERSTAND")]); }}>Thêm câu hỏi</button></div>
    <fieldset disabled={busy || !selected}>
      <legend>Duyệt trước khi mở</legend>
      <label className="study-choice"><input type="checkbox" checked={approved} onChange={(event) => setApproved(event.target.checked)} required />Tôi đã kiểm tra các câu hỏi và đáp án hoặc tiêu chí.</label>
      <label className="study-choice"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required />Tôi được phép gửi câu hỏi, tiêu chí và nội dung học sinh gửi trong hoạt động này tới mô hình đã chọn.</label>
      <p className="classroom-muted">Không nhập tên học sinh hay dữ liệu nhận dạng vào đề. Kết quả AI là gợi ý; giáo viên quyết định phản hồi và tiến độ.</p>
      <div className="study-flow"><button type="submit" className="classroom-primary" disabled={!approved || !consent}>Xuất bản hoạt động</button></div>
    </fieldset>
  </form>;
}

function ReviewJob({ job, label, busy, send, cancel }: { job: TeacherTutorJob; label: string; busy: boolean; send: Send; cancel: () => void }) {
  const suggestion = job.result?.kind === "assess" ? job.result : null;
  const [feedback, setFeedback] = useState(job.review?.feedback ?? suggestion?.feedback ?? "");
  const [reason, setReason] = useState("");
  const [met, setMet] = useState(job.review?.criterionMet ?? false);
  const [decision, setDecision] = useState<"approve" | "reject" | "revise">(job.review ? "revise" : "approve");
  const [release, setRelease] = useState(false);
  return <details className="study-block">
    <summary>{label} · {jobStates[job.state]} · {epochDate(job.createdAt)}</summary>
    {job.failure && <p>Không hoàn tất tác vụ ({job.failure}).</p>}
    {job.answer && <p className="study-prose"><strong>Trả lời: </strong><QuizText text={job.answer} /></p>}
    {suggestion && <div className="study-job"><strong>Gợi ý từ AI{suggestion.uncertain ? " · cần kiểm tra" : ""}</strong><p className="study-prose"><QuizText text={suggestion.feedback} /></p><p>{suggestion.explanation}</p></div>}
    {job.result?.kind === "transcribe" && <p className="study-prose">Nội dung nhận dạng{job.result.uncertain ? " (chưa chắc chắn)" : ""}: <QuizText text={job.result.text} /></p>}
    {job.result?.kind === "reference" && <p className="study-prose">Bản đáp án gợi ý: <QuizText text={job.result.draft} /></p>}
    <p className="classroom-muted">Token vào: {job.usage.inputTokens ?? "không báo"}; token ra: {job.usage.outputTokens ?? "không báo"}. {job.usage.estimatedMicrousd === null ? "Không có số chi phí." : `Ước tính: ${(job.usage.estimatedMicrousd / 1_000_000).toFixed(6)} USD.`}</p>
    {(job.state === "RUNNING" || job.state === "QUEUED") && <div className="study-flow"><button type="button" onClick={cancel}>Hủy tác vụ</button></div>}
    {suggestion && <form className="study-form" onSubmit={(event) => { event.preventDefault(); send({ type: "review", jobId: job.id, expectedRevision: job.revision, criterionMet: decision !== "reject" && met, feedback, reason, decision, release }); }}>
      <fieldset disabled={busy}><legend>Quyết định của giáo viên</legend>
        <label>Quyết định<select aria-label="Quyết định" value={decision} onChange={(event) => setDecision(event.target.value as typeof decision)}><option value="approve">Duyệt</option><option value="revise">Sửa đánh giá</option><option value="reject">Bác bỏ gợi ý</option></select></label>
        <label className="study-choice"><input type="checkbox" disabled={decision === "reject"} checked={met && decision !== "reject"} onChange={(event) => setMet(event.target.checked)} />Đạt tiêu chí hiện tại</label>
        <label>Phản hồi của giáo viên<textarea rows={2} value={feedback} maxLength={1800} onChange={(event) => setFeedback(event.target.value)} /></label>
        <label>Lý do duyệt hoặc sửa<textarea rows={2} value={reason} onChange={(event) => setReason(event.target.value)} maxLength={1000} required /></label>
        <label className="study-choice"><input type="checkbox" checked={release} onChange={(event) => setRelease(event.target.checked)} />Công bố phản hồi cho người học</label>
        <div className="study-flow"><button type="submit" className="classroom-primary">Lưu đánh giá</button></div>
      </fieldset>
    </form>}
    {job.history.length > 0 && <><h4>Lịch sử duyệt</h4><ul className="study-list">{job.history.map((item) => <li key={item.revision}>{epochDate(item.reviewedAt)} · {item.criterionMet ? "Đạt" : "Chưa đạt"} · {item.reason}</li>)}</ul></>}
  </details>;
}
