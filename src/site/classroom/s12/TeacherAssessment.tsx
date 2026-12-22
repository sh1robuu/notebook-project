import { useState } from "react";
import type { Room } from "../../../modules/classroom/api.ts";
import type { ClassroomProduct, TeacherTask } from "../../../modules/classroom/participation-types.ts";
import type { ProductGrade, ReviewAssignment, RubricCriterion, RubricDraft, RubricVersion, TeacherAssessmentCommand, TeacherAssessmentView } from "../../../modules/classroom/assessment-types.ts";
import { downloadGradesPath, epochDate, StudyNotice, teacherPath, useStudy } from "./controls.tsx";
import type { StudyCommand } from "./controls.tsx";
import { criterionScores, CriterionFields, initialScores, reviewStates, rubricLabel } from "./AssessmentFields.tsx";

const unwrap = (raw: unknown) => ({ view: (raw as { assessment: TeacherAssessmentView }).assessment });
const emptyCriterion = (): RubricCriterion => ({ id: crypto.randomUUID(), name: "", description: "", maxPoints: 1 });
const emptyDraft = (): RubricDraft => ({ id: crypto.randomUUID(), revision: 0, title: "", criteria: Array.from({ length: 3 }, emptyCriterion) });

export default function TeacherAssessment({ room, tasks, products, csrfToken, onDenied }: { room: Room; tasks: TeacherTask[]; products: ClassroomProduct[]; csrfToken: string; onDenied: () => void }) {
  const state = useStudy<TeacherAssessmentView, TeacherAssessmentCommand>({ path: teacherPath(room.id, "assessment"), key: `s12:assessment:${room.id}`, revision: room.revision, csrfToken, onDenied, unwrap });
  const view = state.view;
  const [tab, setTab] = useState<"rubrics" | "grades" | "peer">("rubrics");
  const [editing, setEditing] = useState<RubricDraft>();
  const [selectedTask, setTask] = useState("");
  const [selectedProduct, setProduct] = useState("");
  const [pickedVersion, setPickedVersion] = useState("");
  const busy = state.action.busy || !(room.state === "open" || room.state === "locked");
  const task = tasks.find((item) => item.id === selectedTask) ?? tasks[0];
  const taskRubric = view?.assignments.find((item) => item.taskId === task?.id);
  const product = products.find((item) => item.id === selectedProduct) ?? products[0];
  const existingGrade = view?.grades.find((item) => item.productId === product?.id);
  const productVersion = view?.versions.find((item) => item.id === (existingGrade?.versionId ?? view.assignments.find((v) => v.taskId === product?.taskId)?.versionId));
  const run = async (command: TeacherAssessmentCommand) => { await state.action.run(command); };
  const productName = (id: string) => products.find((item) => item.id === id)?.caption || "Bài làm";
  return <section className="study-panel" aria-label="Chấm và nhận xét">
    <h3>Chấm &amp; nhận xét</h3>
    <StudyNotice state={state} />
    {view && <>
      <nav className="study-flow" aria-label="Chấm và nhận xét">
        <button type="button" aria-current={tab === "rubrics" ? "true" : undefined} onClick={() => setTab("rubrics")}>Tiêu chí chấm</button>
        <button type="button" aria-current={tab === "grades" ? "true" : undefined} onClick={() => setTab("grades")}>Chấm bài</button>
        <button type="button" aria-current={tab === "peer" ? "true" : undefined} onClick={() => setTab("peer")}>Nhận xét chéo</button>
        <a className="classroom-button" href={downloadGradesPath(room.id)} download>Xuất bảng điểm XLSX</a>
      </nav>
      {tab === "rubrics" && <>
        <div className="study-flow"><button type="button" className="classroom-primary" disabled={busy || !!editing} onClick={() => setEditing(emptyDraft())}>Tạo tiêu chí chấm</button></div>
        {editing && <RubricForm key={`${editing.id}:${editing.revision}`} draft={editing} busy={busy} run={run} close={() => setEditing(undefined)} />}
        {view.drafts.length > 0 && <div className="study-block"><h4>Bản nháp</h4><ul className="study-list">{view.drafts.map((draft) => <li key={draft.id}>
          <div className="study-flow"><strong>{draft.title}</strong>
            <button type="button" disabled={busy || !!editing} onClick={() => setEditing(draft)}>Sửa bản nháp</button>
            <button type="button" disabled={busy || !!editing} onClick={() => state.action.act({ type: "publishRubric", rubricId: draft.id, expectedRevision: draft.revision })}>Xuất bản tiêu chí</button>
          </div>
        </li>)}</ul></div>}
        {view.versions.length > 0 && <div className="study-block"><h4>Phiên bản đã xuất bản</h4>{view.versions.map((version) => <details key={version.id}>
          <summary>{rubricLabel(version)}</summary><ul className="study-list">{version.criteria.map((criterion) => <li key={criterion.id}>{criterion.name} · {criterion.maxPoints} điểm — {criterion.description}</li>)}</ul>
          <button type="button" disabled={busy} onClick={() => setEditing({ ...version, id: crypto.randomUUID(), revision: 0, title: `${version.title} (bản sao)`, criteria: version.criteria.map((v) => ({ ...v, id: crypto.randomUUID() })) })}>Nhân bản</button>
        </details>)}</div>}
        {task && view.versions.length > 0 && <form className="study-form" onSubmit={(event) => { event.preventDefault(); const versionId = pickedVersion || taskRubric?.versionId || view.versions[0].id; state.action.act({ type: "assignRubric", taskId: task.id, versionId, expectedRevision: taskRubric?.revision ?? 0 }); }}>
          <fieldset disabled={busy}><legend>Gán tiêu chí cho bài tập</legend>
            <label>Bài tập cần gán<select value={task.id} onChange={(event) => { setTask(event.target.value); setPickedVersion(""); }}>{tasks.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
            <label>Phiên bản tiêu chí<select value={pickedVersion || taskRubric?.versionId || view.versions[0].id} onChange={(event) => setPickedVersion(event.target.value)}>{view.versions.map((item) => <option key={item.id} value={item.id}>{rubricLabel(item)}</option>)}</select></label>
            <div className="study-flow"><button type="submit">Gán tiêu chí</button></div>
          </fieldset>
        </form>}
      </>}
      {tab !== "rubrics" && <>
        {product ? <label>Bài làm<select value={product.id} onChange={(event) => setProduct(event.target.value)}>{products.map((item) => <option key={item.id} value={item.id}>{item.displayName} · {item.caption || "Bài nộp"}</option>)}</select></label> : <p>Chưa có bài làm trong phòng.</p>}
        {product && !productVersion && <p>Gán một phiên bản tiêu chí cho bài tập này trước.</p>}
      </>}
      {tab === "grades" && product && productVersion && <>
        <GradeForm key={`${product.id}:${productVersion.id}:${existingGrade?.revision ?? 0}`} product={product} rubric={productVersion} previous={existingGrade} busy={busy} send={state.action.act} />
        {view.audit.some((entry) => entry.productId === product.id) && <details className="study-block"><summary>Lịch sử chấm</summary><ul className="study-list">{view.audit.filter((entry) => entry.productId === product.id).map((entry) => <li key={entry.id}>{epochDate(entry.at)} · {entry.previous ? `${entry.previous.total} → ` : ""}{entry.next.total}/{entry.next.maxPoints} · {entry.reason}</li>)}</ul></details>}
      </>}
      {tab === "peer" && <>
        {product && productVersion && <PeerAssign key={product.id} product={product} version={productVersion} room={room} busy={busy} send={state.action.act} />}
        <div className="study-block"><h4>Duyệt nhận xét</h4>{!view.reviews.length && <p>Chưa có lượt nhận xét.</p>}{view.reviews.map((review) => <Moderate key={`${review.id}:${review.revision}`} review={review} product={productName(review.productId)} reviewer={room.participants.find((item) => item.id === review.reviewerId)?.displayName ?? "Người nhận xét"} busy={busy} send={state.action.act} />)}</div>
      </>}
    </>}
  </section>;
}

function RubricForm({ draft, busy, run, close }: { draft: RubricDraft; busy: boolean; run: StudyCommand<TeacherAssessmentCommand>; close: () => void }) {
  const [title, setTitle] = useState(draft.title);
  const [criteria, setCriteria] = useState(draft.criteria);
  function edit(id: string, update: Partial<RubricCriterion>) { setCriteria((items) => items.map((item) => item.id === id ? { ...item, ...update } : item)); }
  return <form className="study-form" onSubmit={(event) => { event.preventDefault(); void run({ type: "saveRubric", rubricId: draft.id, expectedRevision: draft.revision, title, criteria }).then(close, () => {}); }}>
    <fieldset disabled={busy}><legend>Soạn tiêu chí chấm</legend><p className="classroom-muted">Chọn 3–5 tiêu chí. Lưu nháp, kiểm tra rồi xuất bản để gán cho bài tập.</p>
      <label>Tên bộ tiêu chí<input value={title} maxLength={120} required onChange={(event) => setTitle(event.target.value)} /></label>
      {criteria.map((criterion, index) => <fieldset key={criterion.id}><legend>Tiêu chí {index + 1}</legend>
        <div className="study-pair"><label>Tên tiêu chí {index + 1}<input required maxLength={80} value={criterion.name} onChange={(event) => edit(criterion.id, { name: event.target.value })} /></label>
        <label>Điểm tối đa {index + 1}<input type="number" min={0.01} max={100} step="0.01" required value={criterion.maxPoints || ""} onChange={(event) => edit(criterion.id, { maxPoints: Number(event.target.value) })} /></label></div>
        <label>Mô tả tiêu chí {index + 1}<textarea rows={2} maxLength={1000} value={criterion.description} onChange={(event) => edit(criterion.id, { description: event.target.value })} /></label>
        {criteria.length > 3 && <div className="study-flow"><button type="button" onClick={() => setCriteria((items) => items.filter((item) => item.id !== criterion.id))}>Bỏ tiêu chí {index + 1}</button></div>}
      </fieldset>)}
      <p>Tổng tối đa: {Number(criteria.reduce((sum, criterion) => sum + criterion.maxPoints, 0).toFixed(2))} điểm.</p>
      <div className="study-flow"><button type="button" disabled={criteria.length >= 5} onClick={() => setCriteria((items) => [...items, emptyCriterion()])}>Thêm tiêu chí</button><button type="submit" className="classroom-primary">Lưu bản nháp tiêu chí</button><button type="button" onClick={close}>Đóng</button></div>
    </fieldset>
  </form>;
}

function GradeForm({ product, rubric, previous, busy, send }: { product: ClassroomProduct; rubric: RubricVersion; previous?: ProductGrade; busy: boolean; send: (command: TeacherAssessmentCommand) => void }) {
  const [values, setValues] = useState(() => initialScores(previous?.scores ?? []));
  const [comment, setComment] = useState(previous?.comment ?? "");
  const [reason, setReason] = useState("");
  const [release, setRelease] = useState(previous?.released ?? false);
  return <form className="study-form" onSubmit={(event) => { event.preventDefault(); send({ type: "gradeProduct", productId: product.id, versionId: rubric.id, expectedRevision: previous?.revision ?? 0, scores: criterionScores(rubric, values), comment, reason, release }); }}>
    <fieldset disabled={busy}><legend>Điểm do giáo viên quyết định</legend>
      {previous && <p>Điểm hiện tại: {previous.total}/{previous.maxPoints}{previous.released ? " · đã công bố" : " · chưa công bố"}</p>}
      <CriterionFields rubric={rubric} values={values} change={(id, value) => setValues((old) => ({ ...old, [id]: value }))} />
      <label>Nhận xét của giáo viên<textarea rows={3} maxLength={2000} value={comment} onChange={(event) => setComment(event.target.value)} /></label>
      <label>Lý do ghi điểm<textarea rows={2} maxLength={1000} required value={reason} onChange={(event) => setReason(event.target.value)} /></label>
      <label className="study-choice"><input type="checkbox" checked={release} onChange={(event) => setRelease(event.target.checked)} />Công bố điểm cho người nộp</label>
      <div className="study-flow"><button type="submit" className="classroom-primary">Lưu điểm</button></div>
    </fieldset>
  </form>;
}

function PeerAssign({ product, version, room, busy, send }: { product: ClassroomProduct; version: RubricVersion; room: Room; busy: boolean; send: (command: TeacherAssessmentCommand) => void }) {
  const [reviewer, setReviewer] = useState("");
  const [deadline, setDeadline] = useState("");
  const reviewers = room.participants.filter((item) => item.id !== product.participantId);
  return <form className="study-form" onSubmit={(event) => { event.preventDefault(); if (reviewers.some((item) => item.id === reviewer)) send({ type: "assignReview", reviewerId: reviewer, productId: product.id, versionId: version.id, deadline: deadline ? new Date(deadline).toISOString() : null }); }}>
    <fieldset disabled={busy}><legend>Giao lượt nhận xét</legend>
      <label>Người nhận xét<select required value={reviewer} onChange={(event) => setReviewer(event.target.value)}><option value="">Chọn học sinh</option>{reviewers.map((item) => <option key={item.id} value={item.id}>{item.displayName}</option>)}</select></label>
      <label>Hạn nhận xét (không bắt buộc)<input type="datetime-local" value={deadline} onChange={(event) => setDeadline(event.target.value)} /></label>
      <div className="study-flow"><button type="submit" disabled={!reviewer}>Giao nhận xét</button></div>
    </fieldset>
  </form>;
}

function Moderate({ review, product, reviewer, busy, send }: { review: ReviewAssignment; product: string; reviewer: string; busy: boolean; send: (command: TeacherAssessmentCommand) => void }) {
  const [note, setNote] = useState("");
  const moderate = (decision: "approved" | "changes" | "rejected" | "revoked") => send({ type: "moderateReview", assignmentId: review.id, expectedRevision: review.revision, decision, note });
  return <details className="study-block"><summary>{reviewer} · {product} · {reviewStates[review.state]}</summary>
    {review.feedback && <p className="study-prose">{review.feedback}</p>}
    {review.note && <p className="classroom-muted">{review.note}</p>}
    {review.state === "pending" && <><label>Ghi chú duyệt (bắt buộc khi yêu cầu sửa)<textarea value={note} rows={2} maxLength={800} onChange={(event) => setNote(event.target.value)} /></label><div className="study-flow">
      <button type="button" disabled={busy} onClick={() => moderate("approved")}>Công bố nhận xét</button><button type="button" disabled={busy || !note.trim()} onClick={() => moderate("changes")}>Yêu cầu sửa</button><button type="button" disabled={busy} onClick={() => moderate("rejected")}>Từ chối nhận xét</button>
    </div></>}
    {["assigned", "pending", "changes"].includes(review.state) && <div className="study-flow"><button type="button" disabled={busy} onClick={() => moderate("revoked")}>Thu hồi lượt nhận xét</button></div>}
  </details>;
}
