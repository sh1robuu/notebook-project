import { lazy, Suspense, useCallback, useState } from "react";
import type { Room } from "../../modules/classroom/api.ts";
import { activityApi } from "../../modules/classroom/activity-api.ts";
import type {
  TeacherQuizCommand,
  TeacherQuizView,
  QuizSession,
  QuizResponse,
  QuizGrade,
} from "../../modules/classroom/quiz-types.ts";
import type {
  QuizDefinition,
  PublicQuizQuestion,
} from "../../modules/quiz/types.ts";
import { QuizContentView } from "../../app/classroom/QuizContent.tsx";
import { useParticipation } from "./ParticipationState.ts";
import {
  ActivityNotice,
  QuizCountdown,
  useActivityAction,
} from "./ActivityState.tsx";
import { ActivityProjection } from "./ActivityProjection.tsx";
import "./quiz.css";

const QuizEditor = lazy(() =>
  import("../../app/classroom/QuizEditor.tsx").then((module) => ({
    default: module.QuizEditor,
  })),
);
const states: Record<QuizSession["state"], string> = {
  DRAFT: "Chưa mở",
  LOBBY: "Đang chờ học sinh",
  RUNNING: "Đang làm bài",
  LOCKED: "Đã khóa câu trả lời",
  FINISHED: "Đã kết thúc",
  REVIEWED: "Đã công bố điểm",
};

export default function TeacherQuiz({
  room,
  csrfToken,
  onDenied,
}: {
  room: Room;
  csrfToken: string;
  onDenied: () => void;
}) {
  const read = useCallback(
    async (signal: AbortSignal) => {
      const result = await activityApi.teacherQuiz(room.id, signal);
      return { participation: result.quiz };
    },
    [room.id],
  );
  const live = useParticipation<TeacherQuizView>(read, room.revision, onDenied);
  const action = useActivityAction<
    TeacherQuizCommand,
    { quiz: TeacherQuizView }
  >(
    `s11:teacher:${room.id}:quiz`,
    (command, key, signal) =>
      activityApi.teachQuiz(room.id, command, csrfToken, key, signal),
    (result) => live.apply({ participation: result.quiz }),
    onDenied,
  );
  const [editing, setEditing] = useState<QuizDefinition | null | undefined>();
  const [duration, setDuration] = useState(600);
  const [selected, setSelected] = useState("");
  const [present, setPresent] = useState<PublicQuizQuestion>();
  const [questionIndex, setQuestionIndex] = useState(0);
  const view = live.data?.participation;
  if (live.unsupported) return <p>Máy chủ chưa bật tính năng kiểm tra trực tiếp.</p>;
  if (!view)
    return (
      <div>
        <p role={live.error ? "alert" : "status"}>
          {live.error || "Đang tải đề và lượt làm bài…"}
        </p>
        <button type="button" onClick={live.refresh}>
          Tải lại
        </button>
      </div>
    );
  const sessions = [...view.sessions].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
  const session =
    sessions.find((item) => item.id === selected) ?? sessions.at(-1);
  const report = view.reports.find((item) => item.sessionId === session?.id);
  return (
    <section className="s11-activity" aria-label="Kiểm tra trực tiếp">
      <div className="participation-heading">
        <div>
          <h3>Kiểm tra trực tiếp</h3>
          <p className="classroom-muted">
            Duyệt đề, mở lượt làm bài và nhận câu trả lời theo từng học sinh.
          </p>
        </div>
        <button type="button" onClick={() => setEditing(null)}>
          Soạn đề mới
        </button>
      </div>
      {live.error && (
        <p role="alert">
          {live.error}{" "}
          <button type="button" onClick={live.refresh}>
            Tải lại
          </button>
        </p>
      )}
      <ActivityNotice action={action} />
      {editing !== undefined ? (
        <Suspense fallback={<p role="status">Đang mở trình soạn đề…</p>}>
          <QuizEditor
            initial={editing ?? undefined}
            onClose={() => setEditing(undefined)}
            onSave={async (definition) => {
              const draft = view.drafts.find(
                (item) => item.definition.id === definition.id,
              );
              await action.run({
                type: "saveDraft",
                definition,
                expectedRevision: draft?.revision ?? 0,
              });
              setEditing(undefined);
            }}
          />
        </Suspense>
      ) : (
        <>
          <details open={!session} className="quiz-library">
            <summary>
              Thư viện đề · {view.drafts.length} bản nháp ·{" "}
              {view.versions.length} bản xuất bản
            </summary>
            {!view.drafts.length && !view.versions.length && (
              <p>
                Chưa có đề. Soạn câu hỏi hoặc nhập tệp Word trong trình soạn.
              </p>
            )}
            <ul className="quiz-library-list">
              {view.drafts.map((draft) => (
                <li key={draft.definition.id}>
                  <div>
                    <strong>{draft.definition.title}</strong>
                    <span>
                      {draft.definition.questions.length} câu ·{" "}
                      {draft.definition.reviewState === "READY"
                        ? "Đã duyệt"
                        : "Cần duyệt"}
                    </span>
                  </div>
                  <div className="classroom-actions">
                    <button
                      type="button"
                      disabled={action.busy}
                      onClick={() => setEditing(draft.definition)}
                    >
                      Sửa đề
                    </button>
                    <button
                      type="button"
                      disabled={
                        action.busy || draft.definition.reviewState !== "READY"
                      }
                      onClick={() =>
                        action.act({
                          type: "publishQuiz",
                          quizId: draft.definition.id,
                          expectedRevision: draft.revision,
                        })
                      }
                    >
                      Xuất bản đề
                    </button>
                    <button
                      type="button"
                      disabled={action.busy}
                      onClick={() =>
                        action.act({
                          type: "deleteDraft",
                          quizId: draft.definition.id,
                          expectedRevision: draft.revision,
                        })
                      }
                    >
                      Xóa bản nháp
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <p className="classroom-muted">
              Mỗi lần xuất bản giữ một phiên bản riêng. Sửa bản nháp không thay
              đổi lượt học sinh đang làm.
            </p>
            <label>
              Thời gian làm bài (giây)
              <input
                type="number"
                min="10"
                max="14400"
                step="1"
                value={duration}
                onChange={(event) => setDuration(Number(event.target.value))}
              />
            </label>
            <ul className="quiz-library-list">
              {view.versions.map((version) => (
                <li key={version.id}>
                  <div>
                    <strong>{version.definition.title}</strong>
                    <span>
                      Phiên bản {version.number} ·{" "}
                      {version.definition.questions.length} câu
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={
                      action.busy ||
                      !Number.isInteger(duration) ||
                      duration < 10 ||
                      duration > 14400 ||
                      room.state !== "open"
                    }
                    onClick={() =>
                      action.act({
                        type: "createSession",
                        versionId: version.id,
                        durationSeconds: duration,
                      })
                    }
                  >
                    Tạo lượt làm bài
                  </button>
                </li>
              ))}
            </ul>
          </details>
          {sessions.length > 1 && (
            <label>
              Lượt làm bài
              <select
                value={session?.id ?? ""}
                onChange={(event) => {
                  setSelected(event.target.value);
                  setQuestionIndex(0);
                }}
              >
                {sessions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.definition.title} · {states[item.state]} ·{" "}
                    {new Date(item.createdAt).toLocaleTimeString("vi-VN")}
                  </option>
                ))}
              </select>
            </label>
          )}
          {session && (
            <>
              <header className="participation-heading">
                <h3>{session.definition.title}</h3>
                <p role="status">
                  {states[session.state]}{" "}
                  {session.state === "RUNNING" && (
                    <QuizCountdown
                      deadline={session.deadline}
                      clock={live.clock}
                    />
                  )}
                </p>
              </header>
              <p>{session.definition.instructions}</p>
              <p className="classroom-muted">
                Mỗi học sinh làm riêng, được sửa câu trả lời trước khi khóa hoặc
                hết giờ. Điểm chỉ hiện sau khi bạn công bố.
              </p>
              <div className="classroom-actions">
                {session.state === "DRAFT" && (
                  <button
                    disabled={action.busy}
                    onClick={() =>
                      action.act({
                        type: "openLobby",
                        sessionId: session.id,
                        expectedRevision: session.revision,
                      })
                    }
                  >
                    Mở phòng chờ
                  </button>
                )}
                {session.state === "LOBBY" && (
                  <button
                    disabled={action.busy}
                    onClick={() =>
                      action.act({
                        type: "startQuiz",
                        sessionId: session.id,
                        expectedRevision: session.revision,
                      })
                    }
                  >
                    Bắt đầu kiểm tra
                  </button>
                )}
                {session.state === "RUNNING" && (
                  <button
                    disabled={action.busy}
                    onClick={() =>
                      action.act({
                        type: "lockQuiz",
                        sessionId: session.id,
                        expectedRevision: session.revision,
                      })
                    }
                  >
                    Khóa trả lời
                  </button>
                )}
                {["RUNNING", "LOCKED"].includes(session.state) && (
                  <button
                    disabled={action.busy}
                    onClick={() =>
                      action.act({
                        type: "finishQuiz",
                        sessionId: session.id,
                        expectedRevision: session.revision,
                      })
                    }
                  >
                    Kết thúc kiểm tra
                  </button>
                )}
                {session.state === "FINISHED" && (
                  <button
                    disabled={action.busy}
                    onClick={() =>
                      action.act({
                        type: "releaseResults",
                        sessionId: session.id,
                        expectedRevision: session.revision,
                      })
                    }
                  >
                    Công bố điểm
                  </button>
                )}
                <a href="#classroom-invitation">Mã QR vào lớp</a>
              </div>
              {!!session.definition.questions.length && (
                <div className="quiz-question-preview">
                  <label>
                    Câu trình chiếu
                    <select
                      value={Math.min(
                        questionIndex,
                        session.definition.questions.length - 1,
                      )}
                      onChange={(event) =>
                        setQuestionIndex(Number(event.target.value))
                      }
                    >
                      {session.definition.questions.map((question, index) => (
                        <option value={index} key={question.id}>
                          Câu {index + 1}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setPresent(
                        session.definition.questions[
                          Math.min(
                            questionIndex,
                            session.definition.questions.length - 1,
                          )
                        ],
                      )
                    }
                  >
                    Trình chiếu câu hỏi
                  </button>
                </div>
              )}
              {report && (
                <section aria-label="Kết quả kiểm tra">
                  <h3>Kết quả</h3>
                  <div className="quiz-report-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Học sinh</th>
                          <th>Đã trả lời</th>
                          <th>Còn thiếu</th>
                          <th>Điểm</th>
                          <th>Chưa chấm</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.participants.map((participant) => (
                          <tr key={participant.id}>
                            <td>{participant.displayName}</td>
                            <td>{participant.answered}</td>
                            <td>{participant.missing}</td>
                            <td>
                              {participant.points} / {participant.maxPoints}
                            </td>
                            <td>{participant.ungraded}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <details>
                    <summary>Câu trả lời và chấm tự luận</summary>
                    {report.responses.map((response) => {
                      const question = session.definition.questions.find(
                        (item) => item.id === response.questionId,
                      );
                      const grade = report.grades.find(
                        (item) => item.answerId === response.id,
                      );
                      return (
                        <article
                          className="quiz-answer-review"
                          key={response.id}
                        >
                          <h4>
                            {
                              report.participants.find(
                                (item) => item.id === response.participantId,
                              )?.displayName
                            }{" "}
                            · Câu{" "}
                            {session.definition.questions.findIndex(
                              (item) => item.id === response.questionId,
                            ) + 1}
                          </h4>
                          {question && (
                            <QuizContentView content={question.content} />
                          )}
                          <p>
                            {response.answer.kind === "choices"
                              ? response.answer.optionIds
                                  .map(
                                    (id) =>
                                      question?.options.find(
                                        (option) => option.id === id,
                                      )?.text ?? id,
                                  )
                                  .join("; ")
                              : response.answer.kind === "boolean"
                                ? response.answer.value
                                  ? "Đúng"
                                  : "Sai"
                                : response.answer.kind === "boolean-group"
                                  ? Object.entries(response.answer.values)
                                      .map(
                                        ([id, value]) =>
                                          (question?.subitems.find(
                                            (item) => item.id === id,
                                          )?.text ?? id) +
                                          ": " +
                                          (value ? "Đúng" : "Sai"),
                                      )
                                      .join("; ")
                                  : response.answer.text}
                          </p>
                          <p className="classroom-muted">
                            Máy chủ nhận lúc{" "}
                            {new Date(response.acceptedAt).toLocaleTimeString(
                              "vi-VN",
                            )}{" "}
                            · Lần sửa {response.revision} ·{" "}
                            {grade?.status === "ungraded"
                              ? "Chưa chấm"
                              : `${grade?.points ?? 0} / ${grade?.maxPoints ?? question?.points ?? 0}`}
                          </p>
                          {question?.type === "essay" && grade && (
                            <EssayGrade
                              key={response.id + ":" + grade.revision}
                              response={response}
                              grade={grade}
                              busy={action.busy}
                              save={(values) =>
                                action.act({
                                  type: "gradeEssay",
                                  sessionId: session.id,
                                  answerId: response.id,
                                  expectedRevision: grade.revision,
                                  ...values,
                                })
                              }
                            />
                          )}
                        </article>
                      );
                    })}
                  </details>
                </section>
              )}
            </>
          )}
        </>
      )}
      {present && (
        <QuizPresentation
          question={present}
          close={() => setPresent(undefined)}
        />
      )}
    </section>
  );
}

function EssayGrade({
  response,
  grade,
  busy,
  save,
}: {
  response: QuizResponse;
  grade: QuizGrade;
  busy: boolean;
  save: (values: { points: number; comment: string; reason: string }) => void;
}) {
  return (
    <form
      className="classroom-form quiz-grade-form"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        save({
          points: Number(data.get("points")),
          comment: String(data.get("comment") ?? ""),
          reason: String(data.get("reason") ?? ""),
        });
      }}
    >
      <label>
        Điểm tự luận
        <input
          name="points"
          type="number"
          min="0"
          max={grade.maxPoints}
          step="0.01"
          defaultValue={grade.points ?? ""}
          required
          disabled={busy}
        />
      </label>
      <label>
        Nhận xét
        <textarea
          name="comment"
          defaultValue={grade.comment}
          maxLength={2000}
        />
      </label>
      <label>
        Lý do chấm hoặc sửa điểm
        <input name="reason" required maxLength={1000} />
      </label>
      <button type="submit" disabled={busy || !response.id}>
        Lưu điểm và lý do
      </button>
    </form>
  );
}

export function QuizPresentation({
  question,
  close,
}: {
  question: PublicQuizQuestion;
  close: () => void;
}) {
  return (
    <ActivityProjection label="Trình chiếu câu hỏi" close={close}>
      <QuizContentView content={question.content} />
      <ol>
        {question.options.map((option) => (
          <li key={option.id}>
            <QuizContentView content={{ text: option.text }} />
          </li>
        ))}
      </ol>
      {question.subitems.map((item) => (
        <div key={item.id}>
          <QuizContentView content={{ text: item.text }} />
        </div>
      ))}
    </ActivityProjection>
  );
}
