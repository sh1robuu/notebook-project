import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { readOwnedMedia } from "../media/records.ts";
import type { MediaStore } from "../media/store.ts";
import { digest } from "../rooms/model.ts";
import type { ParticipationActor } from "../rooms/participation-auth.ts";
import { activeParticipant, setScope } from "../rooms/store.ts";
import type { AiProvider, AiRequest } from "./provider.ts";
import type {
  StudentTutorCommand,
  TeacherTutorCommand,
  TutorJobKind,
} from "../../src/modules/classroom/tutor-types.ts";
import type { ActivityReceipt } from "../../src/modules/classroom/quiz-types.ts";
import { nextQuestion, reject } from "./tutor-model.ts";
import {
  activity,
  audience,
  bySession,
  job,
  limits,
  ownerScope,
  subjects,
} from "./tutor-store.ts";
import type { ActivityRow, SessionRow } from "./tutor-store.ts";

type Command =
  Exclude<TeacherTutorCommand, { type: "checkProvider" }> | StudentTutorCommand;
export type Dispatch =
  | { id: string; request: AiRequest }
  | { id: string; image: { key: string; bytes: number } };
type Context = { provider?: AiProvider; mediaStore?: MediaStore };
type Lock = { state: string; revision: number };
export const isOpen = (state: string) => state === "open" || state === "locked";
export async function lockRoom(
  db: PoolClient,
  room: string,
): Promise<Lock | undefined> {
  return (
    await db.query<Lock>(
      "SELECT state,revision FROM classroom_s10_lock_room($1)",
      [room],
    )
  ).rows[0];
}
export async function recheckActor(db: PoolClient, actor: ParticipationActor) {
  if (actor.kind === "participant") {
    await activeParticipant(db, actor.roomId, actor.id);
    const {
      rows: [valid],
    } = await db.query<{ allowed: boolean }>(
      "SELECT EXISTS(SELECT 1 FROM classroom_participant_sessions WHERE room_id=$1 AND participant_id=$2 AND csrf_token=$3 AND revoked_at IS NULL AND expires_at>clock_timestamp()) AS allowed",
      [actor.roomId, actor.id, actor.csrfToken],
    );
    return valid.allowed;
  }
  if (actor.kind !== "teacher") return false;
  const {
    rows: [valid],
  } = await db.query<{ allowed: boolean }>(
    "SELECT EXISTS(SELECT 1 FROM classroom_sessions s JOIN classroom_users u ON u.id=s.user_id WHERE s.user_id=$1 AND s.csrf_token=$2 AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp() AND u.account_status='active' AND u.entitlement='active') AS allowed",
    [actor.id, actor.csrfToken],
  );
  return valid.allowed;
}
export async function eventReceipt(
  db: PoolClient,
  actor: ParticipationActor,
  key: string,
  lock: Lock,
  resource: string,
  hash: string,
): Promise<ActivityReceipt> {
  const {
    rows: [row],
  } = await db.query<{ accepted_at: Date }>(
    `INSERT INTO classroom_participation_receipts(room_id,actor_kind,actor_id,key,request_hash,revision,resource_id) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING accepted_at`,
    [
      actor.roomId,
      actor.kind,
      actor.id,
      key,
      hash,
      lock.revision + 1,
      resource,
    ],
  );
  await db.query("SELECT classroom_s10_append_change($1,$2)", [
    actor.roomId,
    key,
  ]);
  return {
    id: key,
    resourceId: resource,
    revision: lock.revision + 1,
    acceptedAt: row.accepted_at.toISOString(),
  };
}
export function providerFor(ctx: Context, id: string, model: string) {
  if (!ctx.provider || ctx.provider.id !== id || ctx.provider.model !== model)
    return reject(503, "ai_unconfigured");
  return ctx.provider;
}
async function cancelJobs(
  db: PoolClient,
  room: string,
  activityId: string,
  sessionId?: string,
) {
  await db.query(
    `UPDATE classroom_tutor_jobs SET state='CANCELLED',finished_at=clock_timestamp(),failure='cancelled',revision=revision+1 WHERE room_id=$1 AND activity_id=$2 AND state IN ('QUEUED','RUNNING') ${sessionId ? "AND session_id=$3" : ""}`,
    sessionId ? [room, activityId, sessionId] : [room, activityId],
  );
}
async function reserve(
  db: PoolClient,
  room: string,
  provider: AiProvider,
  data: {
    kind: TutorJobKind;
    row?: SessionRow;
    questionId?: string;
    participant?: string;
    answer?: string;
    mediaId?: string;
    transcriptionId?: string;
  },
) {
  await db.query(
    "UPDATE classroom_tutor_jobs SET state='EXPIRED',finished_at=clock_timestamp(),failure='timeout',revision=revision+1 WHERE room_id=$1 AND state IN ('RUNNING','QUEUED') AND deadline<=clock_timestamp()",
    [room],
  );
  const {
    rows: [running],
  } = await db.query<{ n: number }>(
    "SELECT count(*)::int AS n FROM classroom_tutor_jobs WHERE room_id=$1 AND state IN ('RUNNING','QUEUED')",
    [room],
  );
  if (running.n >= limits.concurrency)
    return reject(429, "ai_concurrency_limit");
  const {
    rows: [budget],
  } = await db.query<{ accepted: boolean }>(
    "SELECT classroom_tutor_reserve($1) AS accepted",
    [room],
  );
  if (!budget.accepted) return reject(429, "ai_budget_limit");
  const id = randomUUID();
  await db.query(
    `INSERT INTO classroom_tutor_jobs(room_id,id,activity_id,session_id,participant_id,question_id,question_index,session_revision,kind,state,provider_id,model,answer,media_id,transcription_job_id,deadline) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'RUNNING',$10,$11,$12,$13,$14,clock_timestamp()+($15::int*interval '1 second'))`,
    [
      room,
      id,
      data.row?.activity_id ?? null,
      data.row?.id ?? null,
      data.participant ?? null,
      data.questionId ?? null,
      data.row?.question_index ?? null,
      data.row?.revision ?? null,
      data.kind,
      provider.id,
      provider.model,
      data.answer ?? null,
      data.mediaId ?? null,
      data.transcriptionId ?? null,
      limits.timeout,
    ],
  );
  return id;
}
export async function tutorCommand(
  db: PoolClient,
  actor: ParticipationActor,
  key: string,
  command: Command,
  ctx: Context,
): Promise<{ receipt: ActivityReceipt; dispatch?: Dispatch }> {
  const room = actor.roomId,
    lock = await lockRoom(db, room);
  if (!lock || lock.state === "archived") return reject(404, "room_not_found");
  if (!(await recheckActor(db, actor))) return reject(401, "session_expired");
  if (actor.kind === "capture") return reject(401, "session_expired");
  if (!isOpen(lock.state) && actor.kind === "participant")
    return reject(409, "room_closed");
  const hash = digest(JSON.stringify(["tutor-v1", command]));
  const {
    rows: [prior],
  } = await db.query<{
    request_hash: string;
    resource_id: string;
    revision: number;
    accepted_at: Date;
  }>(
    "SELECT request_hash,resource_id,revision,accepted_at FROM classroom_participation_receipts WHERE room_id=$1 AND actor_kind=$2 AND actor_id=$3 AND key=$4",
    [room, actor.kind, actor.id, key],
  );
  if (prior) {
    if (prior.request_hash !== hash) return reject(409, "idempotency_conflict");
    return {
      receipt: {
        id: key,
        resourceId: prior.resource_id,
        revision: prior.revision,
        acceptedAt: prior.accepted_at.toISOString(),
      },
    };
  }
  const inspected =
    actor.kind === "participant" && command.type === "transcribe"
      ? await readOwnedMedia(db, actor, command.mediaId)
      : undefined;
  await ownerScope(db, actor);
  const latest = await activity(db, room);
  let resource: string, dispatch: Dispatch | undefined;
  switch (command.type) {
    case "publishActivity": {
      if (actor.kind !== "teacher" || lock.state === "ended")
        return reject(409);
      const provider = providerFor(
        ctx,
        command.draft.providerId,
        command.draft.model,
      );
      if (
        command.draft.inputs.includes("image") &&
        (!provider.supportsImages || !ctx.mediaStore)
      )
        return reject(409, "images_unavailable");
      if (
        (latest?.revision ?? 0) !== command.expectedRevision ||
        (latest?.version ?? 0) >= 100
      )
        return reject(409);
      if (latest) {
        await db.query(
          "UPDATE classroom_tutor_activities SET enabled=false,revision=revision+1 WHERE room_id=$1 AND id=$2",
          [room, latest.id],
        );
        await cancelJobs(db, room, latest.id);
        await db.query(
          "UPDATE classroom_tutor_sessions SET status='ENDED',revision=revision+1 WHERE room_id=$1 AND activity_id=$2 AND status='ACTIVE'",
          [room, latest.id],
        );
      }
      resource = randomUUID();
      await db.query(
        "INSERT INTO classroom_tutor_activities (room_id,id,version,revision,definition) VALUES($1,$2,$3,$4,$5)",
        [
          room,
          resource,
          (latest?.version ?? 0) + 1,
          (latest?.revision ?? 0) + 1,
          command.draft,
        ],
      );
      break;
    }
    case "setEnabled": {
      if (
        actor.kind !== "teacher" ||
        !latest ||
        latest.revision !== command.expectedRevision
      )
        return reject(409);
      if (command.enabled) {
        if (!isOpen(lock.state)) return reject(409, "room_closed");
        providerFor(ctx, latest.definition.providerId, latest.definition.model);
      }
      await db.query(
        "UPDATE classroom_tutor_activities SET enabled=$3,revision=revision+1 WHERE room_id=$1 AND id=$2",
        [room, latest.id, command.enabled],
      );
      if (!command.enabled) {
        // Reference requests can predate activity publication. Disable all pending requests.
        await db.query(
          "UPDATE classroom_tutor_jobs SET state='CANCELLED',finished_at=clock_timestamp(),failure='cancelled',revision=revision+1 WHERE room_id=$1 AND state IN ('RUNNING','QUEUED')",
          [room],
        );
        await db.query(
          "UPDATE classroom_tutor_sessions SET status='ENDED',revision=revision+1 WHERE room_id=$1 AND activity_id=$2 AND status='ACTIVE'",
          [room, latest.id],
        );
      }
      resource = latest.id;
      break;
    }
    case "draftReference": {
      if (actor.kind !== "teacher" || !isOpen(lock.state))
        return reject(409, "room_closed");
      const p = providerFor(ctx, command.providerId, command.model);
      resource = await reserve(db, room, p, { kind: "reference" });
      dispatch = {
        id: resource,
        request: {
          kind: "reference",
          objective: command.objective,
          topic: command.question,
          context: "",
        },
      };
      break;
    }
    case "start": {
      if (
        actor.kind !== "participant" ||
        !latest ||
        latest.id !== command.activityId ||
        !latest.enabled
      )
        return reject(409, "tutor_disabled");
      providerFor(ctx, latest.definition.providerId, latest.definition.model);
      const subject = await audience(
        db,
        { ...actor, kind: "participant" },
        latest.definition.mode,
      );
      if (!subject.person && !subject.group)
        return reject(409, "tutor_group_required");
      const attempts = await subjects(db, room, latest, subject);
      if (attempts[0]?.status === "ACTIVE") {
        resource = attempts[0].id;
        break;
      }
      if (attempts.length >= latest.definition.maxAttempts)
        return reject(409, "tutor_attempt_limit");
      resource = randomUUID();
      await db.query(
        "INSERT INTO classroom_tutor_sessions(room_id,id,activity_id,participant_id,group_id,attempt) VALUES($1,$2,$3,$4,$5,$6)",
        [
          room,
          resource,
          latest.id,
          subject.person,
          subject.group,
          attempts.length + 1,
        ],
      );
      break;
    }
    case "answer":
    case "transcribe":
    case "end": {
      if (actor.kind !== "participant" || !latest || !latest.enabled)
        return reject(409, "tutor_disabled");
      const row = await eligibleSession(db, actor, latest, command.sessionId);
      resource = row.id;
      if (command.type === "end") {
        await db.query(
          "UPDATE classroom_tutor_sessions SET status='ENDED',revision=revision+1 WHERE room_id=$1 AND id=$2",
          [room, row.id],
        );
        await cancelJobs(db, room, latest.id, row.id);
        break;
      }
      const q = latest.definition.questions[row.question_index];
      if (
        !q ||
        q.id !== command.questionId ||
        row.questions_used >= latest.definition.maxQuestions
      )
        return reject(409, "stale_tutor_question");
      const p = providerFor(
        ctx,
        latest.definition.providerId,
        latest.definition.model,
      );
      const {
        rows: [blocked],
      } = await db.query<{ pending: boolean }>(
        `SELECT EXISTS(SELECT 1 FROM classroom_tutor_jobs j WHERE j.room_id=$1 AND j.session_id=$2 AND j.kind='assess' AND j.session_revision=$3 AND (j.state NOT IN ('CANCELLED') AND NOT EXISTS(SELECT 1 FROM classroom_tutor_reviews v WHERE v.room_id=j.room_id AND v.job_id=j.id))) AS pending`,
        [room, row.id, row.revision],
      );
      if (blocked.pending) return reject(409, "tutor_review_pending");
      if (command.type === "answer") {
        if (!latest.definition.inputs.includes(command.kind))
          return reject(409, "tutor_input_disabled");
        if (command.transcriptionJobId) {
          const t = await job(db, room, command.transcriptionJobId);
          if (
            !t ||
            t.session_id !== row.id ||
            t.session_revision !== row.revision ||
            t.question_id !== q.id ||
            t.participant_id !== actor.id ||
            t.kind !== "transcribe" ||
            t.state !== "COMPLETED"
          )
            return reject(404, "transcription_not_found");
        }
        resource = await reserve(db, room, p, {
          kind: "assess",
          row,
          questionId: q.id,
          participant: actor.id,
          answer: command.text,
          transcriptionId: command.transcriptionJobId,
        });
        await db.query(
          "UPDATE classroom_tutor_sessions SET questions_used=questions_used+1 WHERE room_id=$1 AND id=$2",
          [room, row.id],
        );
        dispatch = {
          id: resource,
          request: {
            kind: "assess",
            level: q.level,
            objective: latest.definition.objective,
            question: q.prompt,
            criterion: q.criterion,
            answer: command.text,
          },
        };
      } else {
        if (
          !p.supportsImages ||
          !ctx.mediaStore ||
          !latest.definition.inputs.includes("image")
        )
          return reject(409, "tutor_image_disabled");
        if (
          !inspected?.active ||
          inspected.state !== "finalized" ||
          !inspected.object_key ||
          !inspected.image_bytes ||
          inspected.image_bytes > 2_000_000
        )
          return reject(409, "tutor_image_unavailable");
        resource = await reserve(db, room, p, {
          kind: "transcribe",
          row,
          questionId: q.id,
          participant: actor.id,
          mediaId: command.mediaId,
        });
        dispatch = {
          id: resource,
          image: { key: inspected.object_key, bytes: inspected.image_bytes },
        };
      }
      break;
    }
    case "review": {
      if (actor.kind !== "teacher") return reject(404);
      const row = await job(db, room, command.jobId);
      if (!row || row.kind !== "assess" || !row.session_id || !row.activity_id)
        return reject(404);
      if (
        row.revision !== command.expectedRevision ||
        (!row.expired && ["RUNNING", "QUEUED"].includes(row.state))
      )
        return reject(409);
      if (row.expired && ["RUNNING", "QUEUED"].includes(row.state))
        await db.query(
          "UPDATE classroom_tutor_jobs SET state='EXPIRED',finished_at=clock_timestamp(),failure='timeout' WHERE room_id=$1 AND id=$2",
          [room, row.id],
        );
      const [session, a] = await Promise.all([
        bySession(db, room, row.session_id),
        activity(db, room, row.activity_id),
      ]);
      if (!session || !a) return reject(404);
      if (
        command.decision === "approve" &&
        (row.result?.kind !== "assess" ||
          row.result.uncertain ||
          row.result.criterionMet !== command.criterionMet)
      )
        return reject(409, "review_required");
      await db.query(
        "INSERT INTO classroom_tutor_reviews(room_id,job_id,revision,teacher_id,decision,criterion_met,feedback,reason,released) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
        [
          room,
          row.id,
          row.revision + 1,
          actor.id,
          command.decision,
          command.criterionMet,
          command.feedback,
          command.reason,
          command.release,
        ],
      );
      await db.query(
        "UPDATE classroom_tutor_jobs SET revision=revision+1 WHERE room_id=$1 AND id=$2",
        [room, row.id],
      );
      if (
        isOpen(lock.state) &&
        a.enabled &&
        session.status === "ACTIVE" &&
        session.revision === row.session_revision &&
        session.question_index === row.question_index
      ) {
        const progress = nextQuestion(
          a.definition.questions,
          session.question_index,
          session.questions_used,
          a.definition.maxQuestions,
          command.criterionMet,
        );
        await db.query(
          "UPDATE classroom_tutor_sessions SET question_index=$3,status=$4,revision=revision+1 WHERE room_id=$1 AND id=$2",
          [room, session.id, progress.index, progress.status],
        );
      }
      resource = row.id;
      break;
    }
    case "cancel": {
      const row = await job(db, room, command.jobId);
      if (
        !row ||
        (actor.kind === "participant" && row.participant_id !== actor.id)
      )
        return reject(404);
      if (!["QUEUED", "RUNNING"].includes(row.state)) return reject(409);
      await db.query(
        "UPDATE classroom_tutor_jobs SET state='CANCELLED',finished_at=clock_timestamp(),failure='cancelled',revision=revision+1 WHERE room_id=$1 AND id=$2",
        [room, row.id],
      );
      resource = row.id;
      break;
    }
  }
  await setScope(db, { actor: actor.kind, actorId: actor.id, roomId: room });
  return {
    receipt: await eventReceipt(db, actor, key, lock, resource, hash),
    dispatch,
  };
}

async function eligibleSession(
  db: PoolClient,
  actor: ParticipationActor,
  latest: ActivityRow,
  id: string,
) {
  const row = await bySession(db, actor.roomId, id);
  if (!row || row.activity_id !== latest.id) return reject(404);
  const subject = await audience(
    db,
    { ...actor, kind: "participant" },
    latest.definition.mode,
  );
  if (
    (!subject.person && !subject.group) ||
    row.participant_id !== subject.person ||
    row.group_id !== subject.group
  )
    return reject(404);
  if (row.status !== "ACTIVE") return reject(409);
  return row;
}
