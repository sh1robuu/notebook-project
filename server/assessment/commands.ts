import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import type {
  StudentAssessmentCommand,
  TeacherAssessmentCommand,
  TaskRubric,
  RubricDraft,
} from "../../src/modules/classroom/assessment-types.ts";
import type { ActivityReceipt } from "../../src/modules/classroom/quiz-types.ts";
import type { ParticipationActor } from "../rooms/participation-auth.ts";
import {
  activeParticipant,
  expiredSession,
  roomRow,
  setScope,
} from "../rooms/store.ts";
import { digest } from "../rooms/model.ts";
import {
  calculateScores,
  conflictAssessment,
  missingAssessment,
} from "./model.ts";
import {
  eligibleReviewer,
  getProduct,
  getVersion,
  gradeView,
  reviewView,
  type GradeRow,
  type ReviewRow,
} from "./store.ts";

type Command = TeacherAssessmentCommand | StudentAssessmentCommand;
function revision(actual: number, expected: number) {
  if (actual !== expected) conflictAssessment("stale_assessment");
}
async function limited(
  db: PoolClient,
  query: string,
  params: unknown[],
  max: number,
) {
  const {
    rows: [{ count }],
  } = await db.query<{ count: number }>(query, params);
  if (count >= max)
    conflictAssessment("assessment_limit", "Phòng đã đạt giới hạn đánh giá.");
}
async function taskRubric(db: PoolClient, room: string, task: string) {
  return (
    await db.query<TaskRubric>(
      'SELECT task_id AS "taskId",version_id AS "versionId",revision FROM public.classroom_assessment_task_rubrics WHERE room_id=$1 AND task_id=$2',
      [room, task],
    )
  ).rows[0];
}
async function assignedVersion(
  db: PoolClient,
  room: string,
  task: string,
  version: string,
) {
  const assignment = await taskRubric(db, room, task);
  if (!assignment || assignment.versionId !== version)
    conflictAssessment(
      "rubric_unassigned",
      "Chọn phiên bản tiêu chí đã gán cho bài tập.",
    );
  return getVersion(db, room, version);
}
async function reviewRow(
  db: PoolClient,
  room: string,
  review: string,
  reviewer?: string,
) {
  const {
    rows: [row],
  } = await db.query<ReviewRow & { expired: boolean }>(
    `SELECT *, (deadline IS NOT NULL AND deadline<=clock_timestamp()) AS expired FROM public.classroom_assessment_reviews WHERE room_id=$1 AND id=$2 AND ($3::uuid IS NULL OR reviewer_id=$3)`,
    [room, review, reviewer ?? null],
  );
  return row ?? missingAssessment();
}

async function applyCommand(
  db: PoolClient,
  actor: ParticipationActor,
  command: Command,
): Promise<string> {
  const room = actor.roomId;
  switch (command.type) {
    case "saveRubric": {
      const {
        rows: [prior],
      } = await db.query<{ revision: number }>(
        "SELECT revision FROM public.classroom_assessment_drafts WHERE room_id=$1 AND id=$2",
        [room, command.rubricId],
      );
      revision(prior?.revision ?? 0, command.expectedRevision);
      if (!prior)
        await limited(
          db,
          "SELECT count(*)::int AS count FROM public.classroom_assessment_drafts WHERE room_id=$1",
          [room],
          40,
        );
      await db.query(
        `INSERT INTO public.classroom_assessment_drafts(room_id,id,revision,title,criteria) VALUES($1,$2,1,$3,$4::jsonb)
      ON CONFLICT(room_id,id) DO UPDATE SET title=excluded.title,criteria=excluded.criteria,revision=classroom_assessment_drafts.revision+1`,
        [
          room,
          command.rubricId,
          command.title,
          JSON.stringify(command.criteria),
        ],
      );
      return command.rubricId;
    }
    case "publishRubric": {
      const {
        rows: [draft],
      } = await db.query<RubricDraft>(
        "SELECT id,revision,title,criteria FROM public.classroom_assessment_drafts WHERE room_id=$1 AND id=$2",
        [room, command.rubricId],
      );
      if (!draft) return missingAssessment();
      revision(draft.revision, command.expectedRevision);
      const {
        rows: [existing],
      } = await db.query<{ id: string }>(
        "SELECT id FROM public.classroom_assessment_versions WHERE room_id=$1 AND rubric_id=$2 AND source_revision=$3",
        [room, draft.id, draft.revision],
      );
      if (existing) return existing.id;
      await limited(
        db,
        "SELECT count(*)::int AS count FROM public.classroom_assessment_versions WHERE room_id=$1",
        [room],
        100,
      );
      const id = randomUUID();
      await db.query(
        `INSERT INTO public.classroom_assessment_versions(room_id,id,rubric_id,version,source_revision,title,criteria)
      SELECT $1,$2,$3,coalesce(max(version),0)+1,$4,$5,$6::jsonb FROM public.classroom_assessment_versions WHERE room_id=$1 AND rubric_id=$3`,
        [
          room,
          id,
          draft.id,
          draft.revision,
          draft.title,
          JSON.stringify(draft.criteria),
        ],
      );
      return id;
    }
    case "assignRubric": {
      if (
        !(
          await db.query(
            "SELECT 1 FROM public.classroom_tasks WHERE room_id=$1 AND id=$2",
            [room, command.taskId],
          )
        ).rowCount
      )
        return missingAssessment();
      await getVersion(db, room, command.versionId);
      const current = await taskRubric(db, room, command.taskId);
      revision(current?.revision ?? 0, command.expectedRevision);
      if (current?.versionId === command.versionId) return command.taskId;
      if (
        current &&
        (
          await db.query(
            `SELECT 1 FROM public.classroom_products p WHERE p.room_id=$1 AND p.task_id=$2 AND (
      EXISTS (SELECT 1 FROM public.classroom_assessment_grades g WHERE g.room_id=p.room_id AND g.product_id=p.id)
      OR EXISTS (SELECT 1 FROM public.classroom_assessment_reviews r WHERE r.room_id=p.room_id AND r.product_id=p.id)) LIMIT 1`,
            [room, command.taskId],
          )
        ).rowCount
      )
        conflictAssessment(
          "rubric_in_use",
          "Bài tập đã được đánh giá với phiên bản này. Hãy dùng bài tập khác cho bộ tiêu chí mới.",
        );
      await db.query(
        `INSERT INTO public.classroom_assessment_task_rubrics(room_id,task_id,version_id,revision) VALUES($1,$2,$3,1)
      ON CONFLICT(room_id,task_id) DO UPDATE SET version_id=excluded.version_id,revision=classroom_assessment_task_rubrics.revision+1`,
        [room, command.taskId, command.versionId],
      );
      return command.taskId;
    }
    case "gradeProduct": {
      const product = await getProduct(db, room, command.productId);
      const version = await assignedVersion(
        db,
        room,
        product.task_id,
        command.versionId,
      );
      const {
        rows: [prior],
      } = await db.query<GradeRow>(
        "SELECT * FROM public.classroom_assessment_grades WHERE room_id=$1 AND product_id=$2",
        [room, product.id],
      );
      revision(prior?.revision ?? 0, command.expectedRevision);
      if (prior && prior.version_id !== version.id)
        conflictAssessment("rubric_in_use");
      const score = calculateScores(version.criteria, command.scores);
      const {
        rows: [next],
      } = await db.query<GradeRow>(
        `INSERT INTO public.classroom_assessment_grades(room_id,product_id,version_id,revision,scores,total,max_points,comment,released) VALUES($1,$2,$3,1,$4::jsonb,$5,$6,$7,$8)
      ON CONFLICT(room_id,product_id) DO UPDATE SET revision=classroom_assessment_grades.revision+1,scores=excluded.scores,total=excluded.total,max_points=excluded.max_points,comment=excluded.comment,released=excluded.released RETURNING *`,
        [
          room,
          product.id,
          version.id,
          JSON.stringify(score.scores),
          score.total,
          score.maxPoints,
          command.comment,
          command.release,
        ],
      );
      await db.query(
        `INSERT INTO public.classroom_assessment_audit(room_id,id,product_id,version_id,teacher_id,revision,previous,next,reason) VALUES($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9)`,
        [
          room,
          randomUUID(),
          product.id,
          version.id,
          actor.id,
          next.revision,
          prior ? JSON.stringify(gradeView(prior)) : null,
          JSON.stringify(gradeView(next)),
          command.reason,
        ],
      );
      return product.id;
    }
    case "assignReview": {
      const product = await getProduct(db, room, command.productId);
      await assignedVersion(db, room, product.task_id, command.versionId);
      if (!(await eligibleReviewer(db, room, product, command.reviewerId)))
        conflictAssessment(
          "ineligible_reviewer",
          "Không thể giao học sinh nhận xét bài của mình hoặc nhóm mình.",
        );
      const {
        rows: [{ valid }],
      } = await db.query<{ valid: boolean }>(
        `SELECT $1::timestamptz IS NULL OR ($1>clock_timestamp() AND $1<=clock_timestamp()+interval '7 days') AS valid`,
        [command.deadline],
      );
      if (!valid)
        conflictAssessment(
          "invalid_review_deadline",
          "Hạn nhận xét phải trong 7 ngày tới.",
        );
      await limited(
        db,
        "SELECT count(*)::int AS count FROM public.classroom_assessment_reviews WHERE room_id=$1 AND reviewer_id=$2 AND state NOT IN ('revoked','rejected')",
        [room, command.reviewerId],
        2,
      );
      await limited(
        db,
        "SELECT count(*)::int AS count FROM public.classroom_assessment_reviews WHERE room_id=$1",
        [room],
        500,
      );
      const {
        rows: [existing],
      } = await db.query(
        "SELECT 1 FROM public.classroom_assessment_reviews WHERE room_id=$1 AND reviewer_id=$2 AND product_id=$3 AND state NOT IN ('revoked','rejected')",
        [room, command.reviewerId, product.id],
      );
      if (existing)
        conflictAssessment(
          "review_exists",
          "Học sinh đã được giao nhận xét bài này.",
        );
      const id = randomUUID();
      await db.query(
        "INSERT INTO public.classroom_assessment_reviews(room_id,id,reviewer_id,product_id,version_id,deadline,revision,state) VALUES($1,$2,$3,$4,$5,$6,1,'assigned')",
        [
          room,
          id,
          command.reviewerId,
          product.id,
          command.versionId,
          command.deadline,
        ],
      );
      return id;
    }
    case "submitReview": {
      const prior = await reviewRow(db, room, command.assignmentId, actor.id);
      if (!["assigned", "changes"].includes(prior.state) || prior.expired)
        conflictAssessment(
          "review_closed",
          "Nhận xét đã gửi, hết hạn hoặc không còn mở.",
        );
      revision(prior.revision, command.expectedRevision);
      const product = await getProduct(db, room, prior.product_id);
      if (!(await eligibleReviewer(db, room, product, actor.id)))
        return missingAssessment();
      const version = await assignedVersion(
        db,
        room,
        product.task_id,
        prior.version_id,
      );
      const { scores } = calculateScores(version.criteria, command.scores);
      await db.query(
        "UPDATE public.classroom_assessment_reviews SET scores=$3::jsonb,feedback=$4,state='pending',revision=revision+1,note='' WHERE room_id=$1 AND id=$2",
        [room, prior.id, JSON.stringify(scores), command.feedback],
      );
      return prior.id;
    }
    case "moderateReview": {
      const prior = await reviewRow(db, room, command.assignmentId);
      revision(prior.revision, command.expectedRevision);
      if (
        command.decision === "revoked"
          ? prior.state === "revoked"
          : prior.state !== "pending"
      )
        conflictAssessment("review_closed");
      if (command.decision !== "revoked") {
        const product = await getProduct(db, room, prior.product_id);
        if (!(await eligibleReviewer(db, room, product, prior.reviewer_id)))
          return missingAssessment();
      }
      const {
        rows: [next],
      } = await db.query<ReviewRow>(
        "UPDATE public.classroom_assessment_reviews SET state=$3,note=$4,revision=revision+1 WHERE room_id=$1 AND id=$2 RETURNING *",
        [room, prior.id, command.decision, command.note],
      );
      await db.query(
        `INSERT INTO public.classroom_assessment_audit(room_id,id,product_id,version_id,teacher_id,revision,review_id,previous,next,reason) VALUES($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10)`,
        [
          room,
          randomUUID(),
          prior.product_id,
          prior.version_id,
          actor.id,
          next.revision,
          prior.id,
          JSON.stringify(reviewView(prior)),
          JSON.stringify(reviewView(next)),
          command.note,
        ],
      );
      return prior.id;
    }
  }
}

export async function executeAssessment(
  db: PoolClient,
  actor: ParticipationActor,
  key: string,
  command: Command,
): Promise<ActivityReceipt> {
  if (
    actor.kind === "capture" ||
    (actor.kind === "participant") !== (command.type === "submitReview")
  )
    return expiredSession();
  const {
    rows: [lock],
  } = await db.query<{ state: string; revision: number }>(
    "SELECT state,revision FROM public.classroom_s10_lock_room($1)",
    [actor.roomId],
  );
  if (!lock) return missingAssessment();
  if (lock.state === "archived") return missingAssessment();
  if (actor.kind === "participant" && !["open", "locked"].includes(lock.state))
    return expiredSession();
  const valid =
    actor.kind === "teacher"
      ? await db.query(
          `SELECT 1 FROM public.classroom_sessions s JOIN public.classroom_users u ON u.id=s.user_id WHERE s.user_id=$1 AND s.csrf_token=$2 AND s.expires_at>clock_timestamp() AND s.revoked_at IS NULL AND u.account_status='active' AND u.entitlement='active'`,
          [actor.id, actor.csrfToken],
        )
      : await db.query(
          `SELECT 1 FROM public.classroom_participant_sessions WHERE room_id=$1 AND participant_id=$2 AND csrf_token=$3 AND expires_at>clock_timestamp() AND revoked_at IS NULL`,
          [actor.roomId, actor.id, actor.csrfToken],
        );
  if (!valid.rowCount) return expiredSession();
  if (actor.kind === "participant")
    await activeParticipant(db, actor.roomId, actor.id);
  const hash = digest(JSON.stringify(["S12", "assessment", command]));
  const {
    rows: [prior],
  } = await db.query<{
    request_hash: string;
    resource_id: string;
    revision: number;
    accepted_at: Date;
  }>(
    `SELECT request_hash,resource_id,revision,accepted_at FROM public.classroom_participation_receipts WHERE room_id=$1 AND actor_kind=$2 AND actor_id=$3 AND key=$4`,
    [actor.roomId, actor.kind, actor.id, key],
  );
  if (prior) {
    if (prior.request_hash !== hash) conflictAssessment("idempotency_conflict");
    return {
      id: key,
      resourceId: prior.resource_id,
      revision: prior.revision,
      acceptedAt: prior.accepted_at.toISOString(),
    };
  }
  if (
    command.type === "assignReview" &&
    !["open", "locked"].includes(lock.state)
  )
    conflictAssessment("room_closed", "Phòng cần mở để giao nhận xét.");
  if (actor.kind === "participant") {
    const room = await roomRow(db, actor.roomId);
    if (!room) return missingAssessment();
    await setScope(db, {
      actor: "teacher",
      actorId: room.owner_id,
      roomId: actor.roomId,
    });
  }
  const resourceId = await applyCommand(db, actor, command);
  if (actor.kind === "participant")
    await setScope(db, {
      actor: "participant",
      actorId: actor.id,
      roomId: actor.roomId,
    });
  const {
    rows: [{ accepted_at }],
  } = await db.query<{ accepted_at: Date }>(
    `INSERT INTO public.classroom_participation_receipts(room_id,actor_kind,actor_id,key,request_hash,revision,resource_id) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING accepted_at`,
    [
      actor.roomId,
      actor.kind,
      actor.id,
      key,
      hash,
      lock.revision + 1,
      resourceId,
    ],
  );
  await db.query("SELECT public.classroom_s10_append_change($1,$2)", [
    actor.roomId,
    key,
  ]);
  return {
    id: key,
    resourceId,
    revision: lock.revision + 1,
    acceptedAt: accepted_at.toISOString(),
  };
}
