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
  const suggest = view?.jobs.find((job) => job.kind === "reference");
  return <section aria-label="Gia sư AI" className="study-panel">
    <h3>Gia sư AI</h3>
    <StudyNotice state={state} />
    {state.separate.error && <p role="alert">{state.separate.error}</p>}
    {view && <>
      <nav className="study-flow" aria-label="Gia sư AI">
        <button type="button" aria-current={tab === "setup" ? "true" : undefined} onClick={() => setTab("setup")}>Thiết lập AI</button>
        <button type="button" aria-current={tab === "results" ? "true" : undefined} onClick={() => setTab("results")}>Kết quả gia sư</button>
      </nav>
      <div className="study-status">
        <div className="study-flow"><strong>{view.enabled ? "Đang mở" : "Gia sư đang tắt"}</strong><span className="study-badge">{providerStates[view.providerStatus]}</span></div>
        {!view.providers.length && <p>Máy chủ chưa cấp mô hình. Chỉ quản trị viên được cấu hình API trong môi trường thử nghiệm. Không nhập khóa tại đây. Bạn vẫn có thể chấm bài thủ công ở Chấm và nhận xét.</p>}
        <label>Yêu cầu của phòng hôm nay · {view.usage.roomRequests}/{view.usage.roomRequestLimit}<progress value={view.usage.roomRequests} max={view.usage.roomRequestLimit}/></label>
        {view.usage.roomRequests >= view.usage.roomRequestLimit && <p role="status">Đã hết hạn mức. Thử lại sau 0 giờ UTC hoặc chấm thủ công.</p>}
        <details><summary>Giới hạn sử dụng</summary>
        <p>Mỗi ngày UTC, tối đa {view.usage.teacherRequestLimit} yêu cầu mỗi giáo viên và {view.usage.providerRequestLimit} toàn hệ thống. Phòng xử lý đồng thời {view.usage.concurrencyLimit} tác vụ, tối đa {view.usage.timeoutSeconds} giây mỗi tác vụ.</p>
        <p>Hạn mức tính theo số yêu cầu. Chi phí và số đơn vị văn bản chưa có giới hạn theo ngày và chỉ hiển thị nếu mô hình cung cấp số liệu.</p></details>
      </div>
      {view.activity && <div className="study-flow">
        <strong>{view.activity.title} · bản {view.activity.version}</strong>
        <span>{view.enabled ? "Đang mở" : "Đang tắt"}</span>
        <button type="button" disabled={!active || (view.enabled ? state.separate.busy : busy || view.providerStatus !== "READY" || view.usage.roomRequests >= view.usage.roomRequestLimit)} onClick={() => state.separate.act({ type: "setEnabled", enabled: !view.enabled, expectedRevision: view.activity!.revision })}>
          {view.enabled ? "Tắt gia sư" : "Mở gia sư"}
        </button>
      </div>}
      {tab === "setup" ? <TutorSetup key={`${room.id}:${view.activity?.id ?? "new"}:${view.activity?.version ?? 0}`} activity={view.activity} providers={view.providers} revision={view.activity?.revision ?? 0} allowGroup={room.mode === "group"} busy={busy || !active} send={state.action.act} draftId={suggest?.id} draft={suggest?.result?.kind === "reference" ? suggest.result.draft : ""} /> : <>
        <dl className="classroom-student-details"><div><dt>Lượt tham gia</dt><dd>{view.attempts.length}</dd></div><div><dt>Đã hoàn tất</dt><dd>{view.attempts.filter((attempt) => attempt.status === "COMPLETED").length}</dd></div><div><dt>Đang chờ duyệt</dt><dd>{view.jobs.filter((job) => job.kind === "assess" && !job.review && !["RUNNING","QUEUED","CANCELLED"].includes(job.state)).length}</dd></div></dl>
        {view.attempts.length > 0 && <ul className="study-list">{view.attempts.map((attempt) => <li key={attempt.id}>{attempt.label} · lần {attempt.attempt} · bản {attempt.activityVersion}{attempt.question && ` · ${levels[attempt.question.level]}`}</li>)}</ul>}
        {!view.jobs.length && <p>Chưa có phản hồi để duyệt.</p>}
        {view.jobs.map((job) => <ReviewJob key={`${job.id}:${job.revision}`} job={job} view={view} label={view.attempts.find((attempt) => attempt.id === job.sessionId)?.label ?? "Giáo viên"} busy={busy || !active} send={state.action.act} cancel={() => state.separate.act({ type: "cancel", jobId: job.id })} />)}
      </>}

    </>}
  </section>;
}

function TutorSetup({ activity, providers, revision, allowGroup, busy, send, draft, draftId }: { activity: TutorActivity | null; providers: TutorProvider[]; revision: number; allowGroup: boolean; busy: boolean; send: Send; draft: string; draftId?:string }) {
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
  const [requested, setRequested] = useState<{ index:number; key:string; previous:string }>();
  const [approval, setApproved] = useState("");
  const [permission, setConsent] = useState("");
  const snapshot = JSON.stringify([revision, selected && identity(selected), title, topic, objective, context, mode, maxAttempts, maxQuestions, inputs, questions]);
  const approved = snapshot === approval;
  const consent = snapshot === permission;
  const order = Object.keys(levels);
  const invalid = !inputs.some(i => i !== "image") ? "Chọn văn bản hoặc công thức để gửi câu trả lời."
    : questions.length > maxQuestions ? "Tăng số câu mỗi lượt hoặc bớt câu hỏi."
    : questions.some((q, i) => { const delta = order.indexOf(q.level) - (i ? order.indexOf(questions[i-1].level) : 0); return i ? delta < 0 || delta > 1 : delta !== 0; }) ? "Bắt đầu ở mức Biết, sau đó giữ nguyên hoặc tăng một mức mỗi câu."
    : selected?.status !== "READY" ? "Cần mô hình sẵn sàng để xuất bản." : "";
  const edit = (index: number, fields: Partial<(typeof questions)[number]>) => { setApproved(""); setConsent(""); setQuestions((items) => items.map((item, position) => position === index ? { ...item, ...fields } : item)); };
  return <form className="study-form" onSubmit={(event) => {
    event.preventDefault();
    if (invalid || !approved || !consent || !selected || !inputs.length) return;
    send({ type: "publishActivity", approved: true, expectedRevision: revision, draft: { title, topic, objective, context, consent: true, mode, maxAttempts, maxQuestions, inputs, questions, providerId: selected.id, model: selected.model } });
  }}>
    <fieldset disabled={busy}>
      <legend>1 · Mô hình và kết nối</legend>
      <label>Mô hình cho gia sư<select value={selected ? identity(selected) : ""} onChange={(event) => { setApproved(""); setConsent(""); setProvider(event.target.value); setInputs((v) => v.filter((item) => item !== "image")); }}>
        {!providers.length && <option value="">Chưa cấu hình mô hình</option>}
        {providers.map((item) => <option key={identity(item)} value={identity(item)}>{item.id} · {item.model}{/fixture|mock/i.test(item.id) ? " (giả lập, không đánh giá chất lượng)" : ""}</option>)}
      </select></label>
      {selected && <div className="study-flow"><button type="button" onClick={() => send({ type: "checkProvider", providerId: selected.id, model: selected.model })}>Kiểm tra mô hình</button></div>}
      </fieldset><fieldset disabled={busy}><legend>2 · Mục tiêu và cách trả lời</legend><div className="study-pair"><label>Tên hoạt động<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} required /></label>
      <label>Chủ đề<input value={topic} onChange={(event) => setTopic(event.target.value)} maxLength={120} required /></label></div>
      <label>Mục tiêu học tập<textarea value={objective} onChange={(event) => setObjective(event.target.value)} maxLength={400} rows={2} required /></label>
      <label>Ngữ cảnh ngắn<textarea value={context} onChange={(event) => setContext(event.target.value)} maxLength={650} rows={2} /></label>
      <div className="study-pair"><label>Số câu mỗi lượt<input type="number" min={1} max={5} value={maxQuestions} onChange={(event) => setMaxQuestions(Number(event.target.value))} required /></label>
      <label>Số lượt tối đa<input type="number" min={1} max={2} value={maxAttempts} onChange={(event) => setMaxAttempts(Number(event.target.value))} required /></label></div>
      <label>Hình thức<select value={mode} onChange={(event) => setMode(event.target.value as typeof mode)}><option value="individual">Cá nhân</option>{allowGroup && <option value="group">Theo nhóm đã phân</option>}</select></label>
      <div className="study-flow">
        {(["text", "math", "image"] as const).map((item) => <label key={item} className="study-choice">
          <input type="checkbox" checked={inputs.includes(item)} disabled={item === "image" && !selected?.supportsImages} onChange={(event) => setInputs((items) => event.target.checked ? [...items, item] : items.filter((v) => v !== item))} />
          {{ text: "Văn bản", math: "Công thức", image: "Nhận dạng chữ trong ảnh" }[item]}
        </label>)}
      </div>
    </fieldset>
    {questions.map((question, index) => <fieldset key={question.id} disabled={busy}>
      <legend>Câu {index + 1}</legend>
      <label>Mức độ<select value={question.level} onChange={(event) => edit(index, { level: event.target.value as TutorLevel })}>{Object.entries(levels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label>Câu hỏi<textarea rows={2} value={question.prompt} onChange={(event) => edit(index, { prompt: event.target.value })} maxLength={650} required /></label>
      <label>Đáp án hoặc tiêu chí riêng<textarea rows={3} value={question.criterion} onChange={(event) => edit(index, { criterion: event.target.value })} maxLength={850} required /></label>
      <div className="study-flow">
        <button type="button" disabled={selected?.status !== "READY" || !objective.trim() || !question.prompt.trim()} onClick={() => { if (selected) {setRequested({index, key:snapshot, previous:draftId ?? ""}); send({ type: "draftReference", objective, question: question.prompt, providerId: selected.id, model: selected.model });} }}>Gợi ý đáp án</button>
        {draft && requested?.key === snapshot && requested.index === index && draftId !== requested.previous && <button type="button" onClick={() => edit(index, { criterion: draft })}>Chép bản gợi ý vào câu này</button>}
        <button type="button" disabled={questions.length === 1} onClick={() => { setApproved(""); setConsent(""); setQuestions((items) => items.filter((item) => item.id !== question.id)); }}>Bỏ câu {index + 1}</button>
      </div>
    </fieldset>)}
    {draft && requested?.key === snapshot && draftId !== requested.previous && <details className="study-block"><summary>Bản AI gợi ý, chưa duyệt</summary><p className="study-prose"><QuizText text={draft} /></p></details>}
    <div className="study-flow"><button type="button" disabled={busy || questions.length >= maxQuestions} onClick={() => { setApproved(""); setConsent(""); setQuestions((items) => [...items, emptyQuestion(items.at(-1)?.level === "APPLY" ? "APPLY" : "UNDERSTAND")]); }}>Thêm câu hỏi</button></div>
    <fieldset disabled={busy || !selected}>
      <legend>3 · Xem trước và duyệt</legend>
      <p className="study-prose"><QuizText text={objective} /></p>{questions.map((q,i) => <p key={q.id} className="study-prose">{i+1}. <QuizText text={q.prompt} /></p>)}{invalid && <p role="status">{invalid}</p>}<label className="study-choice"><input type="checkbox" checked={approved} onChange={(event) => setApproved(event.target.checked ? snapshot : "")} required />Tôi đã kiểm tra các câu hỏi và đáp án hoặc tiêu chí.</label>
      <label className="study-choice"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked ? snapshot : "")} required />Tôi được phép gửi câu hỏi, tiêu chí và nội dung học sinh gửi trong hoạt động này tới mô hình đã chọn.</label>
      <p className="classroom-muted">Không nhập tên học sinh hay dữ liệu nhận dạng vào đề. Kết quả AI là gợi ý; giáo viên quyết định phản hồi và tiến độ.</p>
      <div className="study-flow"><button type="submit" className="classroom-primary" disabled={!!invalid || !approved || !consent}>Xuất bản hoạt động</button></div>
    </fieldset>
  </form>;
}

function ReviewJob({ job, view, label, busy, send, cancel }: { job: TeacherTutorJob; view: TeacherTutorView; label: string; busy: boolean; send: Send; cancel: () => void }) {
  const suggestion = job.result?.kind === "assess" ? job.result : null;
  const attempt = view.attempts.find(a => a.id === job.sessionId);
  const activity = view.activity?.id === job.activityId ? view.activity : null;
  const question = activity?.questions.find(q => q.id === job.questionId);
  const [feedback, setFeedback] = useState(job.review?.feedback ?? suggestion?.feedback ?? "");
  const [reason, setReason] = useState("");
  const [met, setMet] = useState(job.review?.criterionMet ?? suggestion?.criterionMet ?? false);
  const [decision, setDecision] = useState<"approve" | "reject" | "revise">(job.review || !suggestion || suggestion.uncertain ? "revise" : "approve");
  const [release, setRelease] = useState(false);
  return <details className="study-block">
    <summary>{label} · {({assess:"Đánh giá",transcribe:"Đọc ảnh",reference:"Đáp án"})[job.kind]} · {jobStates[job.state]} · {epochDate(job.createdAt)}</summary>
        {attempt && <p>{activity?.title} · Bản {attempt.activityVersion} · Lần {attempt.attempt} {question && `· ${levels[question.level]}`}</p>}
    {activity && <p className="study-prose">Mục tiêu · <QuizText text={activity.objective}/></p>}
    {question && <p className="study-prose"><QuizText text={question.prompt}/></p>}
    {job.failure && <p>Không có gợi ý hợp lệ. {job.kind === "assess" ? "Hãy tự đánh giá câu trả lời." : "Kiểm tra kết nối và thử lại."}</p>}
    {job.answer && <p className="study-prose"><strong>Trả lời: </strong><QuizText text={job.answer} /></p>}
    {suggestion && <div className="study-job"><strong>Gợi ý từ AI · {suggestion.criterionMet ? "Đạt" : "Chưa đạt"}{suggestion.uncertain ? " · cần kiểm tra" : ""}</strong><p className="study-prose"><QuizText text={suggestion.feedback} /></p><p className="study-prose"><QuizText text={suggestion.explanation} /></p></div>}
    {job.result?.kind === "transcribe" && <p className="study-prose">Nội dung nhận dạng{job.result.uncertain ? " (chưa chắc chắn)" : ""}: <QuizText text={job.result.text} /></p>}
    {job.result?.kind === "reference" && <p className="study-prose">Bản đáp án gợi ý: <QuizText text={job.result.draft} /></p>}
    <p className="classroom-muted">Số đơn vị đầu vào: {job.usage.inputTokens ?? "không báo"} · đầu ra: {job.usage.outputTokens ?? "không báo"}. {job.usage.estimatedMicrousd === null ? "Không có số chi phí." : `Ước tính: ${(job.usage.estimatedMicrousd / 1_000_000).toFixed(6)} USD.`}</p>
    {(job.state === "RUNNING" || job.state === "QUEUED") && <div className="study-flow"><button type="button" onClick={cancel}>Hủy tác vụ</button></div>}
    {job.kind === "assess" && !["RUNNING","QUEUED","CANCELLED"].includes(job.state) && <form className="study-form" onSubmit={(event) => { event.preventDefault(); send({ type: "review", jobId: job.id, expectedRevision: job.revision, criterionMet: decision !== "reject" && met, feedback, reason, decision, release }); }}>
      <fieldset disabled={busy}><legend>Quyết định của giáo viên</legend>
        <label>Quyết định<select aria-label="Quyết định" value={decision} onChange={(event) => { setDecision(event.target.value as typeof decision); if(event.target.value === "approve" && suggestion){ setMet(suggestion.criterionMet);setFeedback(suggestion.feedback); } if(event.target.value === "reject") setFeedback(""); }}><option value="approve" disabled={!suggestion || suggestion.uncertain}>Duyệt</option><option value="revise">Sửa đánh giá</option><option value="reject">Bác bỏ gợi ý</option></select></label>
        <label className="study-choice"><input type="checkbox" disabled={decision !== "revise"} checked={met && decision !== "reject"} onChange={(event) => setMet(event.target.checked)} />Đạt tiêu chí hiện tại</label>
        <label>Phản hồi của giáo viên<textarea rows={2} readOnly={decision === "approve"} required={release} value={feedback} maxLength={700} onChange={(event) => setFeedback(event.target.value)} /></label>
        <label>Lý do duyệt hoặc sửa<textarea rows={2} value={reason} onChange={(event) => setReason(event.target.value)} maxLength={600} required /></label>
        <label className="study-choice"><input type="checkbox" checked={release} onChange={(event) => setRelease(event.target.checked)} />Công bố phản hồi cho người học</label>
        <div className="study-flow"><button type="submit" className="classroom-primary">Lưu đánh giá</button></div>
      </fieldset>
    </form>}
    {job.history.length > 0 && <><h4>Lịch sử duyệt</h4><ul className="study-list">{job.history.map((item) => <li key={item.revision}>{epochDate(item.reviewedAt)} · {item.criterionMet ? "Đạt" : "Chưa đạt"} · {item.release ? "Đã công bố" : "Riêng tư"} · {item.reason}</li>)}</ul></>}
  </details>;
}
