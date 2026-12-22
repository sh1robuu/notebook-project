import { RoomError, uuid } from "../rooms/model.ts";
import { readQuizDefinition } from "../../src/modules/quiz/model.ts";
import type {
  TeacherQuizCommand,
  StudentQuizCommand,
} from "../../src/modules/classroom/quiz-types.ts";
import type {
  TeacherPredictionCommand,
  StudentPredictionCommand,
} from "../../src/modules/classroom/prediction-types.ts";
export function invalid(): never {
  throw new RoomError(400, "invalid_activity", "Kiểm tra dữ liệu hoạt động.");
}
// Imported quiz/question identities are canonical deterministic UUIDs rather
// than server-issued random v4 room, session and request identities.
function contentId(value: unknown): string {
  if(typeof value!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value))return invalid();
  return value;
}
export function conflict(code = "activity_changed"): never {
  throw new RoomError(
    409,
    code,
    "Hoạt động đã thay đổi hoặc không còn nhận câu trả lời. Hãy tải lại.",
  );
}
export function missing(): never {
  throw new RoomError(
    404,
    "activity_not_found",
    "Không tìm thấy hoạt động này.",
  );
}
function object(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return invalid();
  return v as Record<string, unknown>;
}
function fields(v: Record<string, unknown>, names: string[]) {
  if (
    Object.keys(v).length !== names.length ||
    names.some((n) => !Object.hasOwn(v, n))
  )
    invalid();
}
export function integer(v: unknown, min = 0, max = 1_000_000) {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    return invalid();
  return v;
}
export function text(v: unknown, max: number) {
  if (
    typeof v !== "string" ||
    v.length > max ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v)
  )
    return invalid();
  return v.normalize("NFC").trim();
}
export function parseQuiz(
  v: unknown,
  teacher: boolean,
): TeacherQuizCommand | StudentQuizCommand {
  const c = object(v),
    type = c.type;
  if (!teacher) {
    fields(c, [
      "type",
      "sessionId",
      "versionId",
      "epoch",
      "questionId",
      "expectedAnswerRevision",
      "answer",
    ]);
    if (type !== "answer") invalid();
    return {
      type,
      sessionId: uuid(c.sessionId),
      versionId: uuid(c.versionId),
      epoch: integer(c.epoch, 1),
      questionId: contentId(c.questionId),
      expectedAnswerRevision: integer(c.expectedAnswerRevision),
      answer: c.answer as StudentQuizCommand["answer"],
    };
  }
  if (type === "saveDraft") {
    fields(c, ["type", "definition", "expectedRevision"]);
    try {
      return {
        type,
        definition: readQuizDefinition(c.definition),
        expectedRevision: integer(c.expectedRevision),
      };
    } catch (error) {
      if (error instanceof RoomError) throw error;
      return invalid();
    }
  }
  if (type === "deleteDraft" || type === "publishQuiz") {
    fields(c, ["type", "quizId", "expectedRevision"]);
    return {
      type,
      quizId: contentId(c.quizId),
      expectedRevision: integer(c.expectedRevision, 1),
    };
  }
  if (type === "createSession") {
    fields(c, ["type", "versionId", "durationSeconds"]);
    return {
      type,
      versionId: uuid(c.versionId),
      durationSeconds: integer(c.durationSeconds, 0, 14400),
    };
  }
  if (type === "gradeEssay") {
    fields(c, [
      "type",
      "sessionId",
      "answerId",
      "expectedRevision",
      "points",
      "comment",
      "reason",
    ]);
    if (
      typeof c.points !== "number" ||
      !Number.isFinite(c.points) ||
      c.points < 0 ||
      c.points > 1000 ||
      Math.abs(Math.round(c.points * 100) - c.points * 100) > 1e-8
    )
      invalid();
    const reason = text(c.reason, 1000);
    if (!reason) invalid();
    return {
      type,
      sessionId: uuid(c.sessionId),
      answerId: uuid(c.answerId),
      expectedRevision: integer(c.expectedRevision),
      points: c.points as number,
      comment: text(c.comment, 2000),
      reason,
    };
  }
  if (
    [
      "openLobby",
      "startQuiz",
      "lockQuiz",
      "finishQuiz",
      "releaseResults",
    ].includes(String(type))
  ) {
    fields(c, ["type", "sessionId", "expectedRevision"]);
    return {
      type,
      sessionId: uuid(c.sessionId),
      expectedRevision: integer(c.expectedRevision, 1),
    } as TeacherQuizCommand;
  }
  return invalid();
}
export function parsePrediction(
  v: unknown,
  teacher: boolean,
): TeacherPredictionCommand | StudentPredictionCommand {
  const c = object(v),
    type = c.type;
  if (!teacher) {
    fields(c, [
      "type",
      "predictionId",
      "round",
      "optionId",
      "expectedVoteRevision",
    ]);
    if (type !== "vote") invalid();
    return {
      type,
      predictionId: uuid(c.predictionId),
      round: integer(c.round, 1),
      optionId: uuid(c.optionId),
      expectedVoteRevision: integer(c.expectedVoteRevision),
    };
  }
  if (type === "createPrediction") {
    fields(c, ["type", "prompt", "options"]);
    const prompt = text(c.prompt, 2000);
    if (
      !prompt ||
      !Array.isArray(c.options) ||
      c.options.length < 2 ||
      c.options.length > 8
    )
      invalid();
    const options = (c.options as unknown[]).map((o) => {
      const a = object(o);
      fields(a, ["id", "text"]);
      const label = text(a.text, 500);
      if (!label) invalid();
      return { id: uuid(a.id), text: label };
    });
    if (new Set(options.map((o) => o.id)).size !== options.length) invalid();
    return { type, prompt, options };
  }
  const predictionId = uuid(c.predictionId),
    round = integer(c.round, 1),
    expectedRevision = integer(c.expectedRevision, 1);
  if (type === "recordObservation") {
    fields(c, [
      "type",
      "predictionId",
      "round",
      "expectedRevision",
      "observation",
    ]);
    return {
      type,
      predictionId,
      round,
      expectedRevision,
      observation: text(c.observation, 2000),
    };
  }
  if (type === "manualTally") {
    fields(c, ["type", "predictionId", "round", "expectedRevision", "counts"]);
    if (!Array.isArray(c.counts) || c.counts.length > 8) invalid();
    const counts = (c.counts as unknown[]).map((o) => {
      const a = object(o);
      fields(a, ["optionId", "count"]);
      return { optionId: uuid(a.optionId), count: integer(a.count, 0, 10000) };
    });
    if (new Set(counts.map((x) => x.optionId)).size !== counts.length)
      invalid();
    return { type, predictionId, round, expectedRevision, counts };
  }
  if (
    [
      "openPrediction",
      "lockPrediction",
      "revealPrediction",
      "resetPrediction",
    ].includes(String(type))
  ) {
    fields(c, ["type", "predictionId", "round", "expectedRevision"]);
    return {
      type,
      predictionId,
      round,
      expectedRevision,
    } as TeacherPredictionCommand;
  }
  return invalid();
}
