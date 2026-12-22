import { RoomError, uuid } from "../rooms/model.ts";
import type {
  PublicTutorActivity,
  StudentTutorCommand,
  TeacherTutorCommand,
  TutorActivity,
  TutorDraft,
  TutorJobKind,
  TutorQuestion,
  TutorSession,
  TutorSuggestion,
} from "../../src/modules/classroom/tutor-types.ts";

export function reject(status = 400, code = "invalid_tutor_request"): never {
  const message =
    status === 404
      ? "Không tìm thấy phiên gia sư."
      : status === 429
        ? "Đã đạt giới hạn sử dụng gia sư."
        : status === 503
          ? "Gia sư AI chưa sẵn sàng."
          : status === 409
            ? "Hoạt động đã thay đổi hoặc đã đóng. Hãy tải lại trạng thái."
            : "Dữ liệu gia sư không hợp lệ.";
  throw new RoomError(status, code, message);
}
function record(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return reject();
  return value as Record<string, unknown>;
}
function fields(value: unknown, expected: string[], optional: string[] = []) {
  const row = record(value);
  if (
    Object.keys(row).some(
      (key) => !expected.includes(key) && !optional.includes(key),
    ) ||
    expected.some((key) => !Object.hasOwn(row, key))
  )
    reject();
  return row;
}
function bounded(value: unknown, max: number, canEmpty = false) {
  if (
    typeof value !== "string" ||
    value.length > max ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value) ||
    (!canEmpty && !value.trim())
  )
    return reject();
  return value.trim();
}
function integer(value: unknown, min: number, max: number) {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < min ||
    value > max
  )
    return reject();
  return value;
}
function boolean(value: unknown) {
  if (typeof value !== "boolean") return reject();
  return value;
}
function choice<T extends string>(value: unknown, options: readonly T[]): T {
  if (!options.includes(value as T)) return reject();
  return value as T;
}
const levels = ["KNOW", "UNDERSTAND", "APPLY"] as const;
function parseDraft(value: unknown): TutorDraft {
  const d = fields(value, [
    "title",
    "topic",
    "objective",
    "context",
    "mode",
    "maxAttempts",
    "maxQuestions",
    "inputs",
    "providerId",
    "model",
    "consent",
    "questions",
  ]);
  if (
    d.consent !== true ||
    !Array.isArray(d.inputs) ||
    !Array.isArray(d.questions)
  )
    return reject();
  const maxQuestions = integer(d.maxQuestions, 1, 5);
  const inputs = d.inputs.map((input) =>
    choice(input, ["text", "math", "image"] as const),
  );
  if (
    !inputs.length ||
    inputs.length > 3 ||
    new Set(inputs).size !== inputs.length ||
    (inputs.includes("image") && !inputs.some((x) => x !== "image"))
  )
    return reject();
  if (!d.questions.length || d.questions.length > maxQuestions) return reject();
  const questions = d.questions.map((value): TutorQuestion => {
    const q = fields(value, ["id", "level", "prompt", "criterion"]);
    return {
      id: uuid(q.id),
      level: choice(q.level, levels),
      prompt: bounded(q.prompt, 650),
      criterion: bounded(q.criterion, 850),
    };
  });
  if (
    new Set(questions.map((q) => q.id)).size !== questions.length ||
    questions[0].level !== "KNOW" ||
    questions.some(
      (q, i) =>
        i > 0 &&
        (levels.indexOf(q.level) < levels.indexOf(questions[i - 1].level) ||
          levels.indexOf(q.level) > levels.indexOf(questions[i - 1].level) + 1),
    )
  )
    return reject();
  return {
    title: bounded(d.title, 100),
    topic: bounded(d.topic, 120),
    objective: bounded(d.objective, 400),
    context: bounded(d.context, 650, true),
    mode: choice(d.mode, ["individual", "group"]),
    maxAttempts: integer(d.maxAttempts, 1, 2),
    maxQuestions,
    inputs,
    providerId: bounded(d.providerId, 50),
    model: bounded(d.model, 90),
    consent: true,
    questions,
  };
}
export function parseTutorCommand(
  value: unknown,
  teacher: true,
): TeacherTutorCommand;
export function parseTutorCommand(
  value: unknown,
  teacher: false,
): StudentTutorCommand;
export function parseTutorCommand(
  value: unknown,
  teacher: boolean,
): TeacherTutorCommand | StudentTutorCommand {
  const type = record(value).type;
  if (type === "cancel")
    return { type, jobId: uuid(fields(value, ["type", "jobId"]).jobId) };
  if (teacher) {
    if (type === "publishActivity") {
      const c = fields(value, [
        "type",
        "draft",
        "approved",
        "expectedRevision",
      ]);
      if (c.approved !== true) return reject();
      return {
        type,
        approved: true,
        draft: parseDraft(c.draft),
        expectedRevision: integer(c.expectedRevision, 0, 2_000_000_000),
      };
    }
    if (type === "setEnabled") {
      const c = fields(value, ["type", "enabled", "expectedRevision"]);
      return {
        type,
        enabled: boolean(c.enabled),
        expectedRevision: integer(c.expectedRevision, 1, 2_000_000_000),
      };
    }
    if (type === "draftReference") {
      const c = fields(value, [
        "type",
        "objective",
        "question",
        "providerId",
        "model",
      ]);
      return {
        type,
        objective: bounded(c.objective, 400),
        question: bounded(c.question, 650),
        providerId: bounded(c.providerId, 50),
        model: bounded(c.model, 90),
      };
    }
    if (type === "checkProvider") {
      const c = fields(value, ["type", "providerId", "model"]);
      return {
        type,
        providerId: bounded(c.providerId, 50),
        model: bounded(c.model, 90),
      };
    }
    if (type === "review") {
      const c = fields(value, [
        "type",
        "jobId",
        "expectedRevision",
        "decision",
        "criterionMet",
        "feedback",
        "reason",
        "release",
      ]);
      const decision = choice(c.decision, ["approve", "reject", "revise"]);
      const criterionMet = boolean(c.criterionMet);
      const release = boolean(c.release);
      if (decision === "reject" && criterionMet) return reject();
      return {
        type,
        jobId: uuid(c.jobId),
        expectedRevision: integer(c.expectedRevision, 1, 2_000_000_000),
        decision,
        criterionMet,
        feedback: bounded(c.feedback, 700, !release),
        reason: bounded(c.reason, 600),
        release,
      };
    }
  } else {
    if (type === "start")
      return {
        type,
        activityId: uuid(fields(value, ["type", "activityId"]).activityId),
      };
    if (type === "end")
      return {
        type,
        sessionId: uuid(fields(value, ["type", "sessionId"]).sessionId),
      };
    if (type === "transcribe") {
      const c = fields(value, ["type", "sessionId", "questionId", "mediaId"]);
      return {
        type,
        sessionId: uuid(c.sessionId),
        questionId: uuid(c.questionId),
        mediaId: uuid(c.mediaId),
      };
    }
    if (type === "answer") {
      const c = fields(
        value,
        ["type", "sessionId", "questionId", "kind", "text"],
        ["transcriptionJobId"],
      );
      return {
        type,
        sessionId: uuid(c.sessionId),
        questionId: uuid(c.questionId),
        kind: choice(c.kind, ["text", "math"]),
        text: bounded(c.text, 1200),
        ...(c.transcriptionJobId === undefined
          ? {}
          : { transcriptionJobId: uuid(c.transcriptionJobId) }),
      };
    }
  }
  return reject();
}
export function projectActivity(a: TutorActivity): PublicTutorActivity {
  return {
    id: a.id,
    title: a.title,
    topic: a.topic,
    objective: a.objective,
    mode: a.mode,
    maxAttempts: a.maxAttempts,
    maxQuestions: a.maxQuestions,
    inputs: a.inputs,
    enabled: a.enabled,
    version: a.version,
  };
}
export function nextQuestion(
  questions: readonly Pick<TutorQuestion, "level">[],
  index: number,
  questionsUsed: number,
  maxQuestions: number,
  met: boolean,
): { index: number; status: TutorSession["status"] } {
  if (met && index + 1 === questions.length)
    return { index, status: "COMPLETED" };
  if (questionsUsed >= maxQuestions) return { index, status: "QUESTION_LIMIT" };
  return { index: met ? index + 1 : index, status: "ACTIVE" };
}
export function validateSuggestion(
  kind: TutorJobKind,
  value: unknown,
): TutorSuggestion {
  if (kind === "assess") {
    const r = fields(value, [
      "kind",
      "criterionMet",
      "feedback",
      "explanation",
      "uncertain",
    ]);
    if (r.kind !== kind) return reject();
    return {
      kind,
      criterionMet: boolean(r.criterionMet),
      feedback: bounded(r.feedback, 700),
      explanation: bounded(r.explanation, 700),
      uncertain: boolean(r.uncertain),
    };
  }
  if (kind === "reference") {
    const r = fields(value, ["kind", "draft"]);
    if (r.kind !== kind) return reject();
    return { kind, draft: bounded(r.draft, 850) };
  }
  const r = fields(value, ["kind", "text", "uncertain"]);
  if (r.kind !== kind) return reject();
  const uncertain = boolean(r.uncertain);
  return { kind, text: bounded(r.text, 1200, uncertain), uncertain };
}
