import { useState } from "react";
import type { ParticipantRoom } from "../../../modules/classroom/api.ts";
import type { RubricVersion, StudentAssessmentCommand, StudentAssessmentView, StudentReviewAssignment } from "../../../modules/classroom/assessment-types.ts";
import { externalSubmissionUrl, privateMediaUrl } from "../../../modules/classroom/participation-api.ts";
import { CriterionFields, criterionScores, initialScores, reviewStates, rubricLabel } from "./AssessmentFields.tsx";
import { epochDate, StudyNotice, useStudy } from "./controls.tsx";

const unwrap = (raw: unknown) => { const result = raw as { assessment: StudentAssessmentView; csrfToken?: string }; return { view: result.assessment, csrfToken: result.csrfToken }; };
const scoreText = (rubric: RubricVersion, id: string) => rubric.criteria.find((criterion) => criterion.id === id);

export default function StudentAssessment({ room, onDenied }: { room: ParticipantRoom; onDenied: () => void }) {
  const state = useStudy<StudentAssessmentView, StudentAssessmentCommand>({ path: "/participant/assessment", key: `s12:participant:${room.id}:${room.self.id}:peer`, revision: room.revision, onDenied, unwrap });
  const view = state.view;
  if (state.unsupported) return null;
  return <section className="study-panel" aria-label="Điểm và nhận xét của bạn">
    <h3>Điểm và nhận xét của bạn</h3>
    <StudyNotice state={state} />
    {view && <>
      {!view.grades.length && !view.reviews.length && !view.received.length && <p>Chưa có điểm hoặc lượt nhận xét được giao.</p>}
      {view.grades.length > 0 && <div className="study-block"><h4>Điểm đã công bố</h4><ul className="study-list">{view.grades.map((grade) => <li key={grade.productId}>
        <strong>{rubricLabel(grade.rubric)}: {grade.total}/{grade.maxPoints}</strong>
        <ul>{grade.scores.map((score) => { const criterion = scoreText(grade.rubric, score.criterionId); return <li key={score.criterionId}>{criterion?.name}: {score.points}/{criterion?.maxPoints}</li>; })}</ul>
        {grade.comment && <p className="study-prose">{grade.comment}</p>}
      </li>)}</ul></div>}
      {view.reviews.length > 0 && <div className="study-block"><h4>Lượt nhận xét được giao</h4>{view.reviews.map((review) => <ReviewForm key={`${review.id}:${review.revision}`} review={review} busy={state.action.busy || (room.state !== "open" && room.state !== "locked")} send={state.action.act} />)}</div>}
      {view.received.length > 0 && <div className="study-block"><h4>Nhận xét chéo đã duyệt</h4><ul className="study-list">{view.received.map((review) => <li key={review.id}><strong>{rubricLabel(review.rubric)}</strong><p className="study-prose">{review.feedback}</p><p className="classroom-muted">Đây là nhận xét của bạn học, không phải điểm cuối của giáo viên.</p></li>)}</ul></div>}
    </>}
  </section>;
}

function ReviewForm({ review, busy, send }: { review: StudentReviewAssignment; busy: boolean; send: (command: StudentAssessmentCommand) => void }) {
  const [values, setValues] = useState(() => initialScores(review.scores));
  const [feedback, setFeedback] = useState(review.feedback);
  const link = externalSubmissionUrl(review.product?.link ?? null);
  const mayWrite = review.product && (review.state === "assigned" || review.state === "changes");
  return <details className="study-block"><summary>{review.product?.caption || "Bài làm được giao"} · {reviewStates[review.state]}</summary>
    {review.deadline && <p>Hạn: {epochDate(review.deadline)}</p>}
    {review.note && <p className="study-prose">Ghi chú của giáo viên: {review.note}</p>}
    {link && <div><a href={link} target="_blank" rel="noopener noreferrer">Mở liên kết bài làm được giao</a></div>}
    {review.product?.media.map((media, i) => { const url = privateMediaUrl(media.url); return url && <img key={media.id} className="study-preview" loading="lazy" src={url} alt={`Ảnh ${i + 1} của bài làm được giao`} />; })}
    {mayWrite ? <form className="study-form" onSubmit={(event) => { event.preventDefault(); send({ type: "submitReview", assignmentId: review.id, expectedRevision: review.revision, scores: criterionScores(review.rubric, values), feedback }); }}>
      <fieldset disabled={busy}><legend>Viết nhận xét</legend><p>Giáo viên duyệt trước khi công bố. Không ghi tên hoặc thông tin riêng tư.</p><CriterionFields rubric={review.rubric} values={values} change={(id, value) => setValues((old) => ({ ...old, [id]: value }))} />
        <label>Phản hồi cho bạn học<textarea rows={3} required maxLength={1500} value={feedback} onChange={(event) => setFeedback(event.target.value)} /></label>
        <div className="study-flow"><button type="submit" className="classroom-primary">Gửi nhận xét để giáo viên duyệt</button></div>
      </fieldset>
    </form> : review.feedback && <p className="study-prose">{review.feedback}</p>}
  </details>;
}
