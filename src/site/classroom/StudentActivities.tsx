import { useCallback, useEffect, useState } from "react";
import type { ParticipantRoom } from "../../modules/classroom/api.ts";
import { ClassroomError } from "../../modules/classroom/api.ts";
import { activityApi } from "../../modules/classroom/activity-api.ts";
import type {
  QuizAnswer,
  PublicQuizQuestion,
} from "../../modules/quiz/types.ts";
import type {
  QuizResponse,
  StudentQuizCommand,
  StudentQuizView,
} from "../../modules/classroom/quiz-types.ts";
import type {
  StudentPredictionCommand,
  StudentPredictionView,
} from "../../modules/classroom/prediction-types.ts";
import { QuizContentView } from "../../app/classroom/QuizContent.tsx";
import { useParticipation } from "./ParticipationState.ts";
import {
  ActivityNotice,
  QuizCountdown,
  useActivityAction,
} from "./ActivityState.tsx";
import { PredictionCounts } from "./PredictionCounts.tsx";
import "./quiz.css";
import { quizAccepting } from "../../modules/classroom/activity-clock.ts";

export default function StudentActivities({
  room,
  onDenied,
}: {
  room: ParticipantRoom;
  onDenied: () => void;
}) {
  return (
    <div className="student-activities">
      <StudentQuiz room={room} onDenied={onDenied} />
      <StudentPrediction room={room} onDenied={onDenied} />
    </div>
  );
}

function StudentQuiz({
  room,
  onDenied,
}: {
  room: ParticipantRoom;
  onDenied: () => void;
}) {
  const read = useCallback(async (signal: AbortSignal) => {
    const result = await activityApi.studentQuiz(signal);
    return { participation: result.quiz, csrfToken: result.csrfToken };
  }, []);
  const live = useParticipation<StudentQuizView>(read, room.revision, onDenied);
  const view = live.data?.participation;
  const action = useActivityAction<
    StudentQuizCommand,
    { quiz: StudentQuizView }
  >(
    `s11:participant:${room.id}:${room.self.id}:quiz`,
    (command, key, signal) =>
      activityApi.answer(command, live.data?.csrfToken ?? "", key, signal),
    (result) => live.apply({ participation: result.quiz }),
    onDenied,
  );
  const [selected, setSelected] = useState("");
  const [monotonicNow, setMonotonicNow] = useState(() => performance.now());
  useEffect(() => {
    const id = setInterval(() => setMonotonicNow(performance.now()), 500);
    return () => clearInterval(id);
  }, []);
  if (live.unsupported) return null;
  if (!view)
    return (
      <section className="s11-activity">
        <h3>Kiểm tra trực tiếp</h3>
        <p role={live.error ? "alert" : "status"}>
          {live.error || "Đang tìm lượt làm bài…"}
        </p>
        {live.error && (
          <button type="button" onClick={live.refresh}>
            Tải lại
          </button>
        )}
      </section>
    );
  const sessions = [...view.sessions].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
  const session =
    sessions.find((item) => item.id === selected) ?? sessions.at(-1);
  return (
    <section className="s11-activity" aria-label="Bài kiểm tra của bạn">
      <header className="participation-heading">
        <h3>Kiểm tra trực tiếp</h3>
        {session?.state === "RUNNING" && (
          <QuizCountdown deadline={session.deadline} clock={live.clock} />
        )}
      </header>
      <ActivityNotice action={action} />
      {live.error && (
        <p role="alert">
          {live.error}{" "}
          <button type="button" onClick={live.refresh}>
            Tải lại
          </button>
        </p>
      )}
      {!session ? (
        <p>Giáo viên chưa mở bài kiểm tra.</p>
      ) : (
        <>
          {sessions.length > 1 && (
            <label>
              Lượt làm bài của bạn
              <select
                value={session.id}
                onChange={(event) => setSelected(event.target.value)}
              >
                {sessions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.definition.title} ·{" "}
                    {new Date(item.createdAt).toLocaleTimeString("vi-VN")}
                  </option>
                ))}
              </select>
            </label>
          )}
          <h4>{session.definition.title}</h4>
          <p>{session.definition.instructions}</p>
          <p role="status">
            {session.state === "LOBBY"
              ? "Bạn đã vào phòng chờ. Giáo viên sẽ bắt đầu bài kiểm tra."
              : session.state === "RUNNING"
                ? "Đang nhận câu trả lời. Bạn có thể sửa trước khi khóa hoặc hết giờ."
                : ["LOCKED", "FINISHED", "REVIEWED"].includes(session.state)
                  ? "Đã đóng nhận câu trả lời."
                  : "Lượt làm bài chưa mở."}
          </p>
          {session.definition.questions.map((question, index) => {
            const response = view.responses.find(
              (item) =>
                item.sessionId === session.id &&
                item.questionId === question.id,
            );
            const grade = response
              ? view.grades.find((item) => item.answerId === response.id)
              : undefined;
            return (
              <div key={session.id + ":" + question.id}>
                <StudentAnswer
                  question={question}
                  index={index}
                  accepting={quizAccepting(
                    session.state,
                    session.deadline,
                    live.clock.current,
                    monotonicNow,
                  )}
                  response={response}
                  busy={action.busy}
                  submit={(answer) =>
                    action.run({
                      type: "answer",
                      sessionId: session.id,
                      versionId: session.versionId,
                      epoch: session.epoch,
                      questionId: question.id,
                      expectedAnswerRevision: response?.revision ?? 0,
                      answer,
                    })
                  }
                />
                {grade && (
                  <p className="quiz-own-grade">
                    {grade.status === "ungraded"
                      ? "Chưa chấm tự luận"
                      : `Điểm: ${grade.points} / ${grade.maxPoints}`}
                    {grade.comment ? " · " + grade.comment : ""}
                  </p>
                )}
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}

function StudentAnswer({
  question,
  index,
  accepting,
  response,
  busy,
  submit,
}: {
  question: PublicQuizQuestion;
  index: number;
  accepting: boolean;
  response?: QuizResponse;
  busy: boolean;
  submit: (answer: QuizAnswer) => Promise<void>;
}) {
  const [draft, setDraft] = useState<QuizAnswer | undefined>();
  const [dirty, setDirty] = useState(false),
    [sending, setSending] = useState(false),
    [localError, setLocalError] = useState("");
  const [rejected, setRejected] = useState(false);
  const answer = dirty ? draft : response?.answer;
  const editable = accepting;
  function change(value: QuizAnswer) {
    setDraft(value);
    setDirty(true);
    setLocalError("");
    setRejected(false);
  }
  const state = sending
    ? "SUBMITTING"
    : response && !dirty
      ? "ACCEPTED"
      : !editable
        ? "EXPIRED"
        : rejected
          ? "REJECTED"
          : dirty
            ? "EDITING"
            : "NOT_ANSWERED";
  return (
    <form
      className="quiz-student-question"
      data-answer-state={state}
      onSubmit={(event) => {
        event.preventDefault();
        if (!answer) {
          setLocalError("Chọn hoặc nhập câu trả lời trước khi gửi.");
          return;
        }
        setSending(true);
        setRejected(false);
        void submit(answer)
          .then(
            () => {
              setDirty(false);
              setLocalError("");
            },
            (failure) => {
              setRejected(
                failure instanceof ClassroomError && !failure.retryable,
              );
              setLocalError(
                "Chưa có xác nhận cho lần gửi này. Nội dung đang được giữ để kiểm tra hoặc thử lại.",
              );
            },
          )
          .finally(() => setSending(false));
      }}
    >
      <h4>
        Câu {index + 1}{" "}
        <span className="classroom-muted">· {question.points} điểm</span>
      </h4>
      <QuizContentView content={question.content} />
      <fieldset disabled={!editable || busy}>
        <legend className="sr-only">Câu trả lời câu {index + 1}</legend>
        {(question.type === "single" || question.type === "multiple") &&
          question.options.map((option) => (
            <label className="quiz-answer-choice" key={option.id}>
              <input
                type={question.type === "single" ? "radio" : "checkbox"}
                name={question.id}
                value={option.id}
                checked={
                  answer?.kind === "choices" &&
                  answer.optionIds.includes(option.id)
                }
                onChange={(event) => {
                  const old =
                    answer?.kind === "choices" ? answer.optionIds : [];
                  change({
                    kind: "choices",
                    optionIds:
                      question.type === "single"
                        ? [option.id]
                        : event.target.checked
                          ? [...old.filter((id) => id !== option.id), option.id]
                          : old.filter((id) => id !== option.id),
                  });
                }}
              />
              <QuizContentView content={{ text: option.text }} />
            </label>
          ))}
        {question.type === "boolean" &&
          [true, false].map((value) => (
            <label className="quiz-answer-choice" key={String(value)}>
              <input
                type="radio"
                name={question.id}
                checked={answer?.kind === "boolean" && answer.value === value}
                onChange={() => change({ kind: "boolean", value })}
              />
              {value ? "Đúng" : "Sai"}
            </label>
          ))}
        {question.type === "boolean-group" &&
          question.subitems.map((item) => (
            <fieldset className="quiz-boolean-item" key={item.id}>
              <legend>
                <QuizContentView content={{ text: item.text }} />
              </legend>
              {[true, false].map((value) => (
                <label key={String(value)}>
                  <input
                    type="radio"
                    name={question.id + item.id}
                    checked={
                      answer?.kind === "boolean-group" &&
                      answer.values[item.id] === value
                    }
                    onChange={() =>
                      change({
                        kind: "boolean-group",
                        values: {
                          ...(answer?.kind === "boolean-group"
                            ? answer.values
                            : {}),
                          [item.id]: value,
                        },
                      })
                    }
                  />
                  {value ? "Đúng" : "Sai"}
                </label>
              ))}
            </fieldset>
          ))}
        {["text", "numeric", "essay"].includes(question.type) && (
          <label>
            {question.type === "numeric"
              ? "Đáp số"
              : question.type === "essay"
                ? "Bài tự luận"
                : "Câu trả lời ngắn"}
            {question.type === "essay" ? (
              <textarea
                rows={5}
                maxLength={10000}
                value={answer?.kind === "essay" ? answer.text : ""}
                onChange={(event) =>
                  change({ kind: "essay", text: event.target.value })
                }
              />
            ) : (
              <input
                type="text"
                inputMode={question.type === "numeric" ? "decimal" : "text"}
                maxLength={question.type === "numeric" ? 100 : 2000}
                value={
                  answer &&
                  (answer.kind === "text" || answer.kind === "numeric")
                    ? answer.text
                    : ""
                }
                onChange={(event) =>
                  change({
                    kind: question.type === "numeric" ? "numeric" : "text",
                    text: event.target.value,
                  })
                }
              />
            )}
          </label>
        )}
        {question.type === "numeric" && (
          <p className="classroom-muted">
            Có thể dùng dấu phẩy hoặc dấu chấm thập phân, ví dụ 0,12.
          </p>
        )}
        <button
          type="submit"
          disabled={!editable || busy || (!dirty && !!response)}
        >
          {sending
            ? "Đang gửi…"
            : response
              ? "Gửi câu trả lời đã sửa"
              : "Gửi câu trả lời"}
        </button>
      </fieldset>
      {localError && <p role="alert">{localError}</p>}
      {response && (
        <p className="quiz-receipt" role="status">
          Đã nhận · {new Date(response.acceptedAt).toLocaleTimeString("vi-VN")}{" "}
          · Lần sửa {response.revision}
          {dirty ? " · Có thay đổi chưa gửi" : ""}
        </p>
      )}
      {!response && !dirty && (
        <p className="classroom-muted">
          {editable ? "Chưa trả lời" : "Chưa có câu trả lời được nhận."}
        </p>
      )}
      {!editable && dirty && (
        <p role="status">
          Đã hết giờ hoặc khóa trả lời. Nội dung chưa gửi vẫn đang được giữ
          trong ô nhập.
        </p>
      )}
    </form>
  );
}

function StudentPrediction({
  room,
  onDenied,
}: {
  room: ParticipantRoom;
  onDenied: () => void;
}) {
  const read = useCallback(async (signal: AbortSignal) => {
    const result = await activityApi.studentPrediction(signal);
    return { participation: result.prediction, csrfToken: result.csrfToken };
  }, []);
  const live = useParticipation<StudentPredictionView>(
      read,
      room.revision,
      onDenied,
    ),
    view = live.data?.participation;
  const action = useActivityAction<
    StudentPredictionCommand,
    { prediction: StudentPredictionView }
  >(
    `s11:participant:${room.id}:${room.self.id}:prediction`,
    (command, key, signal) =>
      activityApi.vote(command, live.data?.csrfToken ?? "", key, signal),
    (result) => live.apply({ participation: result.prediction }),
    onDenied,
  );
  const [choice, setChoice] = useState<{
    round: number;
    predictionId: string;
    optionId: string;
  }>();
  const prediction = view?.prediction;
  if (live.unsupported) return null;
  if (!view)
    return (
      <section className="s11-activity">
        <h3>Dự đoán</h3>
        <p role={live.error ? "alert" : "status"}>
          {live.error || "Đang tìm dự đoán…"}
        </p>
        {live.error && (
          <button type="button" onClick={live.refresh}>
            Tải lại
          </button>
        )}
      </section>
    );
  if (!prediction) return null;
  const selected =
    choice?.predictionId === prediction.id && choice.round === prediction.round
      ? choice.optionId
      : view.vote?.optionId;
  return (
    <section className="s11-activity" aria-label="Dự đoán của bạn">
      <h3>Dự đoán · Vòng {prediction.round}</h3>
      <QuizContentView content={{ text: prediction.prompt }} />
      <ActivityNotice action={action} />
      {live.error && <p role="alert">{live.error}</p>}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (selected)
            action.act({
              type: "vote",
              predictionId: prediction.id,
              round: prediction.round,
              optionId: selected,
              expectedVoteRevision: view.vote?.revision ?? 0,
            });
        }}
      >
        <fieldset disabled={prediction.state !== "OPEN" || action.busy}>
          <legend>Lựa chọn của bạn</legend>
          {prediction.options.map((option) => (
            <label className="quiz-answer-choice" key={option.id}>
              <input
                type="radio"
                name={"prediction-" + prediction.id}
                checked={selected === option.id}
                onChange={() =>
                  setChoice({
                    predictionId: prediction.id,
                    round: prediction.round,
                    optionId: option.id,
                  })
                }
              />
              {option.text}
            </label>
          ))}
          <button
            type="submit"
            disabled={
              !selected ||
              prediction.state !== "OPEN" ||
              action.busy ||
              selected === view.vote?.optionId
            }
          >
            {action.busy
              ? "Đang gửi…"
              : view.vote
                ? "Đổi dự đoán"
                : "Gửi dự đoán"}
          </button>
        </fieldset>
      </form>
      <p role="status">
        {view.vote
          ? `Đã nhận dự đoán · Lần sửa ${view.vote.revision}`
          : "Chưa gửi dự đoán"}
        {prediction.state !== "OPEN" ? " · Đã đóng nhận dự đoán" : ""}
      </p>
      {view.tally && prediction.state === "REVEALED" && (
        <PredictionCounts prediction={prediction} tally={view.tally} />
      )}
      {prediction.state === "REVEALED" && prediction.observation && (
        <p>Quan sát: {prediction.observation}</p>
      )}
    </section>
  );
}
