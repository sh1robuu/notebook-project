import type { PoolClient } from "pg";
import type { ParticipantActor } from "./tutor-types-internal.ts";
import type {
  StudentTutorJob,
  StudentTutorView,
  TeacherTutorJob,
  TeacherTutorView,
  TutorActivity,
  TutorDraft,
  TutorJobKind,
  TutorJobStatus,
  TutorProviderStatus,
  TutorReview,
  TutorSession,
  TutorSuggestion,
} from "../../src/modules/classroom/tutor-types.ts";
import { activeParticipant, roomRow, setScope } from "../rooms/store.ts";
import type { ParticipationActor } from "../rooms/participation-auth.ts";
import { projectActivity, reject } from "./tutor-model.ts";
import type { AiProvider } from "./provider.ts";

export const limits = {
  room: 20,
  teacher: 40,
  global: 120,
  concurrency: 2,
  timeout: 16,
} as const;
export type ActivityRow = {
  id: string;
  revision: number;
  version: number;
  enabled: boolean;
  definition: TutorDraft;
};
export type SessionRow = {
  id: string;
  activity_id: string;
  attempt: number;
  revision: number;
  question_index: number;
  questions_used: number;
  status: TutorSession["status"];
  participant_id: string | null;
  group_id: string | null;
};
export type JobRow = {
  id: string;
  activity_id: string | null;
  session_id: string | null;
  participant_id: string | null;
  question_id: string | null;
  question_index: number | null;
  session_revision: number | null;
  kind: TutorJobKind;
  state: TutorJobStatus;
  revision: number;
  provider_id: string;
  model: string;
  created_at: Date;
  deadline: Date;
  finished_at: Date | null;
  failure: string | null;
  answer: string | null;
  result: TutorSuggestion | null;
  input_tokens: number | null;
  output_tokens: number | null;
  estimated_microusd: string | null;
  transcription_job_id: string | null;
  media_id: string | null;
  expired: boolean;
};
type ReviewRow = {
  job_id: string;
  revision: number;
  decision: TutorReview["decision"];
  criterion_met: boolean;
  feedback: string;
  reason: string;
  released: boolean;
  reviewed_at: Date;
};

export async function ownerScope(db: PoolClient, actor: ParticipationActor) {
  const room = await roomRow(db, actor.roomId);
  if (!room || room.state === "archived") return reject(404, "room_not_found");
  await setScope(db, {
    actor: "teacher",
    actorId: room.owner_id,
    roomId: room.id,
  });
  return room;
}
export async function activity(db: PoolClient, room: string, id?: string) {
  return (
    await db.query<ActivityRow>(
      `SELECT id,version,revision,enabled,definition FROM classroom_tutor_activities WHERE room_id=$1 ${id ? "AND id=$2" : ""} ORDER BY version DESC LIMIT 1`,
      id ? [room, id] : [room],
    )
  ).rows[0];
}
export function toActivity(row: ActivityRow): TutorActivity {
  return {
    ...row.definition,
    id: row.id,
    version: row.version,
    revision: row.revision,
    enabled: row.enabled,
  };
}
export function toSession(row: SessionRow, def: TutorDraft): TutorSession {
  const q = def.questions[row.question_index];
  return {
    id: row.id,
    activityId: row.activity_id,
    attempt: row.attempt,
    revision: row.revision,
    status: row.status,
    question:
      row.status === "ACTIVE" && q
        ? { id: q.id, level: q.level, prompt: q.prompt }
        : null,
  };
}
export async function job(db: PoolClient, room: string, id: string) {
  return (
    await db.query<JobRow>(
      "SELECT *,deadline<=clock_timestamp() AS expired FROM classroom_tutor_jobs WHERE room_id=$1 AND id=$2",
      [room, id],
    )
  ).rows[0];
}
export async function bySession(db: PoolClient, room: string, id: string) {
  return (
    await db.query<SessionRow>(
      "SELECT * FROM classroom_tutor_sessions WHERE room_id=$1 AND id=$2",
      [room, id],
    )
  ).rows[0];
}
export async function audience(
  db: PoolClient,
  actor: ParticipantActor,
  mode: TutorDraft["mode"],
) {
  const self = await activeParticipant(db, actor.roomId, actor.id);
  return mode === "individual"
    ? { person: self.id, group: null }
    : { person: null, group: self.group_id };
}
export async function subjects(
  db: PoolClient,
  room: string,
  a: ActivityRow,
  owner: { person: string | null; group: string | null },
) {
  if (!owner.person && !owner.group) return [];
  return (
    await db.query<SessionRow>(
      `SELECT * FROM classroom_tutor_sessions WHERE room_id=$1 AND activity_id=$2 AND participant_id IS NOT DISTINCT FROM $3::uuid AND group_id IS NOT DISTINCT FROM $4::uuid ORDER BY attempt DESC LIMIT 2`,
      [room, a.id, owner.person, owner.group],
    )
  ).rows;
}
function effectiveState(row: JobRow): TutorJobStatus {
  return row.expired && ["RUNNING", "QUEUED"].includes(row.state)
    ? "EXPIRED"
    : row.state;
}
function toReview(r: ReviewRow): TutorReview {
  return {
    revision: r.revision,
    decision: r.decision,
    criterionMet: r.criterion_met,
    feedback: r.feedback,
    reason: r.reason,
    release: r.released,
    reviewedAt: r.reviewed_at.toISOString(),
  };
}
function teacherJob(r: JobRow, history: TutorReview[]): TeacherTutorJob {
  return {
    id: r.id,
    activityId: r.activity_id,
    sessionId: r.session_id,
    participantId: r.participant_id,
    questionId: r.question_id,
    kind: r.kind,
    state: effectiveState(r),
    revision: r.revision,
    providerId: r.provider_id,
    model: r.model,
    createdAt: r.created_at.toISOString(),
    finishedAt: r.finished_at?.toISOString() ?? null,
    failure: effectiveState(r) === "EXPIRED" ? "timeout" : r.failure,
    answer: r.answer,
    result: r.result,
    usage: {
      inputTokens: r.input_tokens,
      outputTokens: r.output_tokens,
      estimatedMicrousd:
        r.estimated_microusd === null ? null : Number(r.estimated_microusd),
    },
    review: history[0] ?? null,
    history,
  };
}
export async function teacherView(
  db: PoolClient,
  actor: ParticipationActor,
  provider: AiProvider | undefined,
  status: TutorProviderStatus,
): Promise<TeacherTutorView> {
  const room = await ownerScope(db, actor);
  const latest = await activity(db, room.id);
  const {
    rows: [count],
  } = await db.query<{ usage: number }>(
    "SELECT classroom_tutor_usage($1) AS usage",
    [room.id],
  );
  const jobs = (
    await db.query<JobRow>(
      "SELECT *,deadline<=clock_timestamp() AS expired FROM classroom_tutor_jobs WHERE room_id=$1 ORDER BY created_at DESC,id LIMIT 120",
      [room.id],
    )
  ).rows;
  const reviews = (
    await db.query<ReviewRow>(
      "SELECT * FROM classroom_tutor_reviews WHERE room_id=$1 AND job_id=ANY($2::uuid[]) ORDER BY revision DESC",
      [room.id, jobs.map((r) => r.id)],
    )
  ).rows;
  const attempts = (
    await db.query<
      SessionRow & { label: string; version: number; definition: TutorDraft }
    >(
      `SELECT s.*,coalesce(p.display_name,g.name,'Đã rời lớp') AS label,a.version,a.definition FROM classroom_tutor_sessions s JOIN classroom_tutor_activities a ON a.room_id=s.room_id AND a.id=s.activity_id LEFT JOIN classroom_participants p ON p.room_id=s.room_id AND p.id=s.participant_id LEFT JOIN classroom_groups g ON g.room_id=s.room_id AND g.id=s.group_id WHERE s.room_id=$1 ORDER BY s.created_at DESC,s.id LIMIT 120`,
      [room.id],
    )
  ).rows;
  const histories = new Map<string, TutorReview[]>();
  for (const r of reviews) {
    const list = histories.get(r.job_id) ?? [];
    list.push(toReview(r));
    histories.set(r.job_id, list);
  }
  return {
    revision: room.revision,
    enabled:
      !!latest?.enabled &&
      !!provider &&
      ["open", "locked"].includes(room.state),
    activity: latest ? toActivity(latest) : null,
    providers: provider
      ? [
          {
            id: provider.id,
            model: provider.model,
            supportsImages: provider.supportsImages,
            status,
          },
        ]
      : [],
    providerStatus: status,
    attempts: attempts.map((r) => ({
      ...toSession(r, r.definition),
      label: r.label,
      activityVersion: r.version,
    })),
    jobs: jobs.map((r) => teacherJob(r, histories.get(r.id) ?? [])),
    usage: {
      roomRequests: count?.usage ?? 0,
      roomRequestLimit: limits.room,
      teacherRequestLimit: limits.teacher,
      providerRequestLimit: limits.global,
      concurrencyLimit: limits.concurrency,
      timeoutSeconds: limits.timeout,
    },
  };
}
export async function studentView(
  db: PoolClient,
  actor: ParticipantActor,
  provider?: AiProvider,
): Promise<StudentTutorView> {
  const room = await ownerScope(db, actor);
  const latest = await activity(db, room.id);
  const none = {
    revision: room.revision,
    enabled: false,
    activity: null,
    session: null,
    answerJobs: [],
    canStart: false,
  };
  if (!latest || !["open", "locked"].includes(room.state)) return none;
  const owner = await audience(db, actor, latest.definition.mode);
  const attempts = await subjects(db, room.id, latest, owner);
  const current = attempts[0];
  const jobs = current
    ? (
        await db.query<JobRow>(
          "SELECT *,deadline<=clock_timestamp() AS expired FROM classroom_tutor_jobs WHERE room_id=$1 AND session_id=$2 AND participant_id=$3 ORDER BY created_at DESC,id LIMIT 30",
          [room.id, current.id, actor.id],
        )
      ).rows
    : [];
  const reviews = (
    await db.query<ReviewRow>(
      "SELECT DISTINCT ON (job_id) * FROM classroom_tutor_reviews WHERE room_id=$1 AND job_id=ANY($2::uuid[]) ORDER BY job_id,revision DESC",
      [room.id, jobs.map((r) => r.id)],
    )
  ).rows;
  const recent = new Map(reviews.map((r) => [r.job_id, r]));
  const studentJobs = jobs.flatMap((r): StudentTutorJob[] => {
    if (r.kind === "reference") return [];
    const release = recent.get(r.id);
    return [
      {
        id: r.id,
        questionId: r.question_id,
        kind: r.kind,
        state: effectiveState(r),
        failure: effectiveState(r) === "EXPIRED" ? "timeout" : r.failure,
        released: release?.released
          ? { criterionMet: release.criterion_met, feedback: release.feedback }
          : null,
        transcription:
          r.result?.kind === "transcribe"
            ? { text: r.result.text, uncertain: r.result.uncertain }
            : null,
      },
    ];
  });
  const enabled =
    latest.enabled &&
    provider?.id === latest.definition.providerId &&
    provider?.model === latest.definition.model;
  return {
    revision: room.revision,
    enabled,
    activity: projectActivity(toActivity(latest)),
    session: current ? toSession(current, latest.definition) : null,
    answerJobs: studentJobs,
    canStart:
      enabled &&
      !!(owner.person || owner.group) &&
      attempts.length < latest.definition.maxAttempts &&
      current?.status !== "ACTIVE",
  };
}
