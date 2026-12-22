import type { PoolClient } from "pg";
import type {
  CriterionScore,
  ProductGrade,
  ReviewAssignment,
  ReviewProduct,
  RubricCriterion,
  RubricDraft,
  RubricVersion,
  StudentAssessmentView,
  TeacherAssessmentView,
  TaskRubric,
} from "../../src/modules/classroom/assessment-types.ts";
import type { ParticipationActor } from "../rooms/participation-auth.ts";
import {
  activeParticipant,
  expiredSession,
  roomRow,
  setScope,
} from "../rooms/store.ts";
import { missingAssessment } from "./model.ts";

export type GradeRow = {
  product_id: string;
  version_id: string;
  revision: number;
  scores: CriterionScore[];
  total: string;
  max_points: string;
  comment: string;
  released: boolean;
};
export type ReviewRow = {
  id: string;
  reviewer_id: string;
  product_id: string;
  version_id: string;
  revision: number;
  deadline: Date | null;
  state: ReviewAssignment["state"];
  scores: CriterionScore[];
  feedback: string;
  note: string;
};
type VersionRow = {
  id: string;
  rubric_id: string;
  version: number;
  title: string;
  criteria: RubricCriterion[];
};
export type ProductRow = {
  id: string;
  participant_id: string;
  group_id: string | null;
  audience: string[];
  task_id: string;
  caption: string;
  link: string | null;
  display_name: string;
};
export const gradeView = (g: GradeRow): ProductGrade => ({
  productId: g.product_id,
  versionId: g.version_id,
  revision: g.revision,
  scores: g.scores,
  total: Number(g.total),
  maxPoints: Number(g.max_points),
  comment: g.comment,
  released: g.released,
});
export const versionView = (v: VersionRow): RubricVersion => ({
  id: v.id,
  rubricId: v.rubric_id,
  version: v.version,
  title: v.title,
  criteria: v.criteria,
});
export const reviewView = (r: ReviewRow): ReviewAssignment => ({
  id: r.id,
  reviewerId: r.reviewer_id,
  productId: r.product_id,
  versionId: r.version_id,
  revision: r.revision,
  deadline: r.deadline?.toISOString() ?? null,
  state: r.state,
  scores: r.scores,
  feedback: r.feedback,
  note: r.note,
});

export async function getVersion(db: PoolClient, room: string, id: string) {
  const {
    rows: [row],
  } = await db.query<VersionRow>(
    "SELECT id,rubric_id,version,title,criteria FROM public.classroom_assessment_versions WHERE room_id=$1 AND id=$2",
    [room, id],
  );
  return row ? versionView(row) : missingAssessment();
}
export async function getProduct(db: PoolClient, room: string, id: string) {
  const {
    rows: [row],
  } = await db.query<ProductRow>(
    "SELECT id,participant_id,group_id,audience,task_id,caption,link,display_name FROM public.classroom_products WHERE room_id=$1 AND id=$2 AND removed_at IS NULL",
    [room, id],
  );
  return row ?? missingAssessment();
}
export async function eligibleReviewer(
  db: PoolClient,
  room: string,
  product: ProductRow,
  reviewer: string,
) {
  const {
    rows: [row],
  } = await db.query<{ group_id: string | null }>(
    "SELECT group_id FROM public.classroom_participants WHERE room_id=$1 AND id=$2 AND removed_at IS NULL",
    [room, reviewer],
  );
  return (
    !!row &&
    !product.audience.includes(reviewer) &&
    !(product.group_id !== null && row.group_id === product.group_id)
  );
}
export async function participantAssessmentScope<T>(
  db: PoolClient,
  actor: ParticipationActor,
  fn: () => Promise<T>,
) {
  if (actor.kind !== "participant") return expiredSession();
  const room = await roomRow(db, actor.roomId);
  if (!room || !["open", "locked"].includes(room.state))
    return expiredSession();
  await activeParticipant(db, actor.roomId, actor.id);
  await setScope(db, {
    actor: "teacher",
    actorId: room.owner_id,
    roomId: room.id,
  });
  const result = await fn();
  await setScope(db, {
    actor: "participant",
    actorId: actor.id,
    roomId: actor.roomId,
  });
  return result;
}

export async function teacherAssessment(
  db: PoolClient,
  actor: ParticipationActor,
): Promise<TeacherAssessmentView> {
  if (actor.kind !== "teacher" || actor.roomState === "archived")
    return missingAssessment();
  const room = await roomRow(db, actor.roomId);
  if (!room || room.state === "archived") return missingAssessment();
  const p = [actor.roomId];
  const drafts = (
    await db.query<RubricDraft>(
      "SELECT id,revision,title,criteria FROM public.classroom_assessment_drafts WHERE room_id=$1 ORDER BY title,id",
      p,
    )
  ).rows;
  const versions = (
    await db.query<VersionRow>(
      "SELECT id,rubric_id,version,title,criteria FROM public.classroom_assessment_versions WHERE room_id=$1 ORDER BY rubric_id,version",
      p,
    )
  ).rows.map(versionView);
  const assignments = (
    await db.query<TaskRubric>(
      'SELECT task_id AS "taskId",version_id AS "versionId",revision FROM public.classroom_assessment_task_rubrics WHERE room_id=$1 ORDER BY task_id',
      p,
    )
  ).rows;
  const grades = (
    await db.query<GradeRow>(
      `SELECT g.* FROM public.classroom_assessment_grades g JOIN public.classroom_products p ON p.room_id=g.room_id AND p.id=g.product_id WHERE g.room_id=$1 AND p.removed_at IS NULL ORDER BY p.accepted_at,p.id`,
      p,
    )
  ).rows.map(gradeView);
  const reviews = (
    await db.query<ReviewRow>(
      "SELECT * FROM public.classroom_assessment_reviews WHERE room_id=$1 ORDER BY id",
      p,
    )
  ).rows.map(reviewView);
  const audit = (
    await db.query<{
      id: string;
      productId: string;
      versionId: string;
      revision: number;
      previous: ProductGrade | null;
      next: ProductGrade;
      reason: string;
      created_at: Date;
    }>(
      `SELECT id,product_id AS "productId",version_id AS "versionId",revision,previous,next,reason,created_at FROM public.classroom_assessment_audit WHERE room_id=$1 AND review_id IS NULL ORDER BY created_at DESC,id LIMIT 200`,
      p,
    )
  ).rows.map(({ created_at, ...r }) => ({
    ...r,
    at: created_at.toISOString(),
  }));
  return {
    roomId: room.id,
    revision: room.revision,
    drafts,
    versions,
    assignments,
    grades,
    reviews,
    audit,
  };
}

type ReviewMediaRow = {
  id: string;
  width: number;
  height: number;
  object_key: string;
  thumbnail_key: string;
  image_bytes: number;
  thumbnail_bytes: number;
};
async function readReviewAttachment(
  db: PoolClient,
  room: string,
  productId: string,
  mediaId?: string,
) {
  return (
    await db.query<ReviewMediaRow>(
      `SELECT m.id,m.width,m.height,m.object_key,m.thumbnail_key,m.image_bytes,m.thumbnail_bytes
    FROM public.classroom_product_media j JOIN public.classroom_media m ON m.room_id=j.room_id AND m.id=j.media_id
    WHERE j.room_id=$1 AND j.product_id=$2 AND m.state='finalized' AND m.attached_at IS NOT NULL AND ($3::uuid IS NULL OR m.id=$3) ORDER BY j.position`,
      [room, productId, mediaId ?? null],
    )
  ).rows;
}
function productPreview(
  row: ProductRow,
  assignment: string,
  media: ReviewMediaRow[],
): ReviewProduct {
  return {
    id: row.id,
    caption: row.caption,
    link: row.link,
    media: media.map((m) => {
      const url = `/api/classroom/participant/assessment/reviews/${assignment}/media/${m.id}`;
      return {
        id: m.id,
        width: m.width,
        height: m.height,
        url,
        thumbnailUrl: `${url}?variant=thumbnail`,
      };
    }),
  };
}
export async function reviewAttachment(
  db: PoolClient,
  actor: ParticipationActor,
  assignment: string,
  media: string,
) {
  return participantAssessmentScope(db, actor, async () => {
    const {
      rows: [review],
    } = await db.query<ReviewRow>(
      `SELECT * FROM public.classroom_assessment_reviews WHERE room_id=$1 AND id=$2 AND reviewer_id=$3 AND state IN ('assigned','pending','changes') AND (deadline IS NULL OR deadline>statement_timestamp())`,
      [actor.roomId, assignment, actor.id],
    );
    if (!review) return missingAssessment();
    const product = await getProduct(db, actor.roomId, review.product_id);
    if (!(await eligibleReviewer(db, actor.roomId, product, actor.id)))
      return missingAssessment();
    return (
      (await readReviewAttachment(db, actor.roomId, product.id, media))[0] ??
      missingAssessment()
    );
  });
}
export async function studentAssessment(
  db: PoolClient,
  actor: ParticipationActor,
): Promise<StudentAssessmentView> {
  return participantAssessmentScope(db, actor, async () => {
    const room = (await roomRow(db, actor.roomId))!;
    const p = [actor.roomId, actor.id];
    const { rows: assignments } = await db.query<
      ReviewRow & { can_read: boolean }
    >(
      `SELECT r.*,(r.state IN ('assigned','pending','changes') AND (r.deadline IS NULL OR r.deadline>statement_timestamp())) AS can_read
      FROM public.classroom_assessment_reviews r JOIN public.classroom_products p ON p.room_id=r.room_id AND p.id=r.product_id
      WHERE r.room_id=$1 AND r.reviewer_id=$2 AND r.state<>'revoked' AND p.removed_at IS NULL ORDER BY r.id`,
      p,
    );
    const reviews: StudentAssessmentView["reviews"] = [];
    for (const row of assignments) {
      const product = await getProduct(db, actor.roomId, row.product_id);
      if (!(await eligibleReviewer(db, actor.roomId, product, actor.id)))
        continue;
      const { reviewerId: _, productId: __, ...value } = reviewView(row);
      reviews.push({
        ...value,
        rubric: await getVersion(db, actor.roomId, row.version_id),
        product: row.can_read
          ? productPreview(
              product,
              row.id,
              await readReviewAttachment(db, actor.roomId, product.id),
            )
          : null,
      });
    }
    const { rows: rawGrades } = await db.query<GradeRow>(
      `SELECT g.* FROM public.classroom_assessment_grades g JOIN public.classroom_products p ON p.room_id=g.room_id AND p.id=g.product_id
      WHERE g.room_id=$1 AND g.released AND $2=ANY(p.audience) AND p.removed_at IS NULL ORDER BY p.accepted_at,p.id`,
      p,
    );
    const grades = [];
    for (const grade of rawGrades)
      grades.push({
        ...gradeView(grade),
        rubric: await getVersion(db, actor.roomId, grade.version_id),
      });
    const received = [];
    const { rows: approved } = await db.query<ReviewRow>(
      `SELECT r.* FROM public.classroom_assessment_reviews r JOIN public.classroom_products p ON p.room_id=r.room_id AND p.id=r.product_id
      WHERE r.room_id=$1 AND r.state='approved' AND $2=ANY(p.audience) AND p.removed_at IS NULL ORDER BY r.id`,
      p,
    );
    for (const row of approved)
      received.push({
        id: row.id,
        productId: row.product_id,
        feedback: row.feedback,
        scores: row.scores,
        rubric: await getVersion(db, actor.roomId, row.version_id),
      });
    return {
      roomId: room.id,
      revision: room.revision,
      reviews,
      grades,
      received,
    };
  });
}
