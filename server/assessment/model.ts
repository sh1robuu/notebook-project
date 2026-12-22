import type {
  CriterionScore,
  RubricCriterion,
  StudentAssessmentCommand,
  TeacherAssessmentCommand,
} from "../../src/modules/classroom/assessment-types.ts";
import { RoomError, uuid } from "../rooms/model.ts";

export const invalidAssessment = (): never => {
  throw new RoomError(
    400,
    "invalid_assessment",
    "Kiểm tra thông tin đánh giá và điểm từng tiêu chí.",
  );
};
export const missingAssessment = (): never => {
  throw new RoomError(
    404,
    "assessment_not_found",
    "Không tìm thấy mục đánh giá.",
  );
};
export const conflictAssessment = (
  code: string,
  message = "Đánh giá đã thay đổi. Tải lại để tiếp tục.",
): never => {
  throw new RoomError(409, code, message);
};

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return invalidAssessment();
  return value as Record<string, unknown>;
}
function fields(value: Record<string, unknown>, ...keys: string[]) {
  if (
    Object.keys(value).length !== keys.length ||
    keys.some((k) => !Object.hasOwn(value, k))
  )
    invalidAssessment();
}
function text(value: unknown, max: number, min = 0) {
  if (
    typeof value !== "string" ||
    value.length > max ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(
      value,
    )
  )
    return invalidAssessment();
  const normalized = value.normalize("NFC").trim();
  if (normalized.length < min || normalized.length > max)
    return invalidAssessment();
  return normalized;
}
function revision(value: unknown) {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > 1_000_000
  )
    return invalidAssessment();
  return value;
}
function hundredths(value: unknown, min: number) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < min ||
    value > 100
  )
    return invalidAssessment();
  if (Math.abs(value * 100 - Math.round(value * 100)) > 1e-8)
    return invalidAssessment();
  return Math.round(value * 100);
}
function criteria(value: unknown): RubricCriterion[] {
  if (!Array.isArray(value) || value.length < 3 || value.length > 5)
    return invalidAssessment();
  const parsed = value.map((item) => {
    const c = object(item);
    fields(c, "id", "name", "description", "maxPoints");
    return {
      id: uuid(c.id),
      name: text(c.name, 80, 1),
      description: text(c.description, 1000),
      maxPoints: hundredths(c.maxPoints, 0.01) / 100,
    };
  });
  if (new Set(parsed.map((c) => c.id)).size !== parsed.length)
    return invalidAssessment();
  return parsed;
}
function scores(value: unknown): CriterionScore[] {
  if (!Array.isArray(value) || value.length < 3 || value.length > 5)
    return invalidAssessment();
  const parsed = value.map((item) => {
    const m = object(item);
    fields(m, "criterionId", "points");
    return {
      criterionId: uuid(m.criterionId),
      points: hundredths(m.points, 0) / 100,
    };
  });
  if (new Set(parsed.map((c) => c.criterionId)).size !== parsed.length)
    return invalidAssessment();
  return parsed;
}
function deadline(value: unknown) {
  if (value === null) return null;
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(value) ||
    !Number.isFinite(Date.parse(value))
  )
    return invalidAssessment();
  const iso = new Date(value).toISOString();
  if (iso !== value && iso !== value.replace(/Z$/, ".000Z"))
    return invalidAssessment();
  return iso;
}
export function parseTeacherAssessment(
  value: unknown,
): TeacherAssessmentCommand {
  const v = object(value);
  switch (v.type) {
    case "saveRubric":
      fields(v, "type", "rubricId", "expectedRevision", "title", "criteria");
      return {
        type: v.type,
        rubricId: uuid(v.rubricId),
        expectedRevision: revision(v.expectedRevision),
        title: text(v.title, 120, 1),
        criteria: criteria(v.criteria),
      };
    case "publishRubric":
      fields(v, "type", "rubricId", "expectedRevision");
      return {
        type: v.type,
        rubricId: uuid(v.rubricId),
        expectedRevision: revision(v.expectedRevision),
      };
    case "assignRubric":
      fields(v, "type", "taskId", "versionId", "expectedRevision");
      return {
        type: v.type,
        taskId: uuid(v.taskId),
        versionId: uuid(v.versionId),
        expectedRevision: revision(v.expectedRevision),
      };
    case "gradeProduct":
      fields(
        v,
        "type",
        "productId",
        "versionId",
        "expectedRevision",
        "scores",
        "comment",
        "reason",
        "release",
      );
      if (typeof v.release !== "boolean") return invalidAssessment();
      return {
        type: v.type,
        productId: uuid(v.productId),
        versionId: uuid(v.versionId),
        expectedRevision: revision(v.expectedRevision),
        scores: scores(v.scores),
        comment: text(v.comment, 2000),
        reason: text(v.reason, 1000, 1),
        release: v.release,
      };
    case "assignReview":
      fields(v, "type", "reviewerId", "productId", "versionId", "deadline");
      return {
        type: v.type,
        reviewerId: uuid(v.reviewerId),
        productId: uuid(v.productId),
        versionId: uuid(v.versionId),
        deadline: deadline(v.deadline),
      };
    case "moderateReview":
      fields(v, "type", "assignmentId", "expectedRevision", "decision", "note");
      if (
        v.decision !== "approved" &&
        v.decision !== "changes" &&
        v.decision !== "rejected" &&
        v.decision !== "revoked"
      )
        return invalidAssessment();
      return {
        type: v.type,
        assignmentId: uuid(v.assignmentId),
        expectedRevision: revision(v.expectedRevision),
        decision: v.decision,
        note: text(v.note, 800, v.decision === "changes" ? 1 : 0),
      };
    default:
      return invalidAssessment();
  }
}
export function parseStudentAssessment(
  value: unknown,
): StudentAssessmentCommand {
  const v = object(value);
  fields(v, "type", "assignmentId", "expectedRevision", "scores", "feedback");
  if (v.type !== "submitReview") return invalidAssessment();
  return {
    type: v.type,
    assignmentId: uuid(v.assignmentId),
    expectedRevision: revision(v.expectedRevision),
    scores: scores(v.scores),
    feedback: text(v.feedback, 1500, 1),
  };
}
export function calculateScores(
  criteria: RubricCriterion[],
  input: CriterionScore[],
) {
  const byId = new Map(input.map((p) => [p.criterionId, p.points]));
  if (input.length !== criteria.length || byId.size !== criteria.length)
    return invalidAssessment();
  let total = 0,
    maxPoints = 0;
  const scores = criteria.map((criterion) => {
    const points = hundredths(byId.get(criterion.id), 0),
      max = hundredths(criterion.maxPoints, 0.01);
    if (points > max) return invalidAssessment();
    total += points;
    maxPoints += max;
    return { criterionId: criterion.id, points: points / 100 };
  });
  return { scores, total: total / 100, maxPoints: maxPoints / 100 };
}
