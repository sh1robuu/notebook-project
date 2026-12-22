import type { PoolClient } from "pg";
import type {
  QuizDefinition,
  PublicQuizDefinition,
} from "../../src/modules/quiz/types.ts";
import type {
  QuizDraft,
  QuizSession,
  QuizVersion,
  QuizResponse,
  QuizGrade,
  TeacherQuizView,
  StudentQuizView,
  QuizReport,
} from "../../src/modules/classroom/quiz-types.ts";
import type {
  Prediction,
  PredictionOption,
  PredictionTally,
  PredictionVote,
  TeacherPredictionView,
  StudentPredictionView,
} from "../../src/modules/classroom/prediction-types.ts";
import type { ParticipationActor } from "../rooms/participation-auth.ts";
import { missing } from "./model.ts";
type SessionRow = {
  id: string;
  version_id: string;
  state: QuizSession["state"];
  revision: number;
  epoch: number;
  duration_seconds: number;
  deadline: Date | null;
  created_at: Date;
  results_released: boolean;
  header: PublicQuizDefinition;
  public_definition: PublicQuizDefinition | null;
};
export async function clock(db: PoolClient) {
  const {
    rows: [row],
  } = await db.query<{ now: Date }>("SELECT clock_timestamp() AS now");
  return row.now;
}
async function meta(db: PoolClient, roomId: string) {
  const {
    rows: [r],
  } = await db.query<{ revision: number }>(
    "SELECT revision FROM classroom_rooms WHERE id=$1",
    [roomId],
  );
  return {
    roomId,
    revision: r.revision,
    serverTime: (await clock(db)).toISOString(),
  };
}
export async function quizSessions(
  db: PoolClient,
  roomId: string,
): Promise<QuizSession[]> {
  const { rows } = await db.query<SessionRow>(
    `SELECT s.*,v.public_definition FROM classroom_quiz_sessions s LEFT JOIN classroom_quiz_versions v ON v.room_id=s.room_id AND v.id=s.version_id WHERE s.room_id=$1 ORDER BY s.created_at,s.id`,
    [roomId],
  );
  return rows.map((r) => ({
    id: r.id,
    quizId: r.header.id,
    versionId: r.version_id,
    definition:
      (!["DRAFT", "LOBBY"].includes(r.state) && r.public_definition) ||
      r.header,
    state: r.state,
    revision: r.revision,
    epoch: r.epoch,
    durationSeconds: r.duration_seconds,
    deadline: r.deadline?.toISOString() ?? null,
    createdAt: r.created_at.toISOString(),
    resultsReleased: r.results_released,
  }));
}
export async function sessionRow(db: PoolClient, roomId: string, id: string) {
  const {
    rows: [r],
  } = await db.query<SessionRow>(
    "SELECT * FROM classroom_quiz_sessions WHERE room_id=$1 AND id=$2",
    [roomId, id],
  );
  return r ?? missing();
}
export async function responses(
  db: PoolClient,
  roomId: string,
): Promise<QuizResponse[]> {
  const { rows } = await db.query<{
    id: string;
    attempt_id: string;
    session_id: string;
    participant_id: string;
    question_id: string;
    revision: number;
    answer: QuizResponse["answer"];
    receipt_id: string;
    accepted_at: Date;
  }>(
    `SELECT DISTINCT ON(session_id,participant_id,question_id) * FROM classroom_quiz_answers WHERE room_id=$1 ORDER BY session_id,participant_id,question_id,revision DESC`,
    [roomId],
  );
  return rows.map((r) => ({
    id: r.id,
    attemptId: r.attempt_id,
    sessionId: r.session_id,
    questionId: r.question_id,
    participantId: r.participant_id,
    answer: r.answer,
    revision: r.revision,
    acceptedAt: r.accepted_at.toISOString(),
    receiptId: r.receipt_id,
  }));
}
export async function grades(
  db: PoolClient,
  roomId: string,
  answers: QuizResponse[],
): Promise<QuizGrade[]> {
  if (!answers.length) return [];
  const { rows } = await db.query<{
    answer_id: string;
    points: string | null;
    max_points: string;
    status: QuizGrade["status"];
    correct: boolean | null;
    revision: number;
    comment: string;
  }>(
    `SELECT * FROM classroom_quiz_grades WHERE room_id=$1 AND answer_id=ANY($2::uuid[])`,
    [roomId, answers.map((a) => a.id)],
  );
  return rows.map((r) => ({
    answerId: r.answer_id,
    points: r.points === null ? null : Number(r.points),
    maxPoints: Number(r.max_points),
    status: r.status,
    correct: r.correct,
    revision: r.revision,
    comment: r.comment,
  }));
}
export async function teacherQuizView(
  db: PoolClient,
  actor: ParticipationActor,
): Promise<TeacherQuizView> {
  const roomId = actor.roomId;
  const base = await meta(db, roomId);
  const drafts: QuizDraft[] = (
    await db.query<{
      definition: QuizDefinition;
      revision: number;
      updated_at: Date;
    }>(
      "SELECT * FROM classroom_quiz_drafts WHERE room_id=$1 ORDER BY updated_at,id",
      [roomId],
    )
  ).rows.map((r) => ({
    definition: r.definition,
    revision: r.revision,
    updatedAt: r.updated_at.toISOString(),
  }));
  const versions: QuizVersion[] = (
    await db.query<{
      id: string;
      quiz_id: string;
      version: number;
      definition: QuizDefinition;
      published_at: Date;
    }>(
      `SELECT v.*,k.definition FROM classroom_quiz_versions v JOIN classroom_quiz_version_keys k USING(room_id,id) WHERE v.room_id=$1 ORDER BY v.published_at,v.id`,
      [roomId],
    )
  ).rows.map((r) => ({
    id: r.id,
    quizId: r.quiz_id,
    number: r.version,
    definition: r.definition,
    publishedAt: r.published_at.toISOString(),
  }));
  const sessions = await quizSessions(db, roomId),
    answers = await responses(db, roomId),
    marks = await grades(db, roomId, answers);
  const members = (
    await db.query<{ id: string; display_name: string }>(
      "SELECT id,display_name FROM classroom_participants WHERE room_id=$1 AND removed_at IS NULL ORDER BY position,id",
      [roomId],
    )
  ).rows;
  const reports: QuizReport[] = sessions.map((s) => {
    const own = answers.filter((a) => a.sessionId === s.id),
      g = marks.filter((g) => own.some((a) => a.id === g.answerId));
    const full = versions.find((v) => v.id === s.versionId)!.definition;
    return {
      sessionId: s.id,
      responses: own,
      grades: g,
      participants: members.map((p) => {
        const a = own.filter((a) => a.participantId === p.id),
          scores = g.filter((m) => a.some((a) => a.id === m.answerId));
        return {
          id: p.id,
          displayName: p.display_name,
          answered: a.length,
          missing: full.questions.length - a.length,
          points: scores.reduce((n, g) => n + (g.points ?? 0), 0),
          maxPoints: full.questions.reduce((n, q) => n + q.points, 0),
          ungraded: scores.filter((s) => s.status === "ungraded").length,
        };
      }),
    };
  });
  return { ...base, drafts, versions, sessions, reports };
}
export async function studentQuizView(
  db: PoolClient,
  actor: ParticipationActor,
): Promise<StudentQuizView> {
  const base = await meta(db, actor.roomId),
    sessions = await quizSessions(db, actor.roomId),
    answers = await responses(db, actor.roomId);
  return {
    ...base,
    sessions,
    responses: answers,
    grades: await grades(db, actor.roomId, answers),
  };
}
type PredictionRow = {
  id: string;
  round: number;
  revision: number;
  prompt: string;
  options: PredictionOption[];
  state: Prediction["state"];
  observation: string;
};
export async function predictionRow(
  db: PoolClient,
  roomId: string,
  id?: string,
) {
  const {
    rows: [p],
  } = await db.query<PredictionRow>(
    `SELECT p.*,coalesce(m.observation,'') AS observation FROM classroom_predictions p LEFT JOIN classroom_prediction_manual m ON m.room_id=p.room_id AND m.prediction_id=p.id AND m.round=p.round WHERE p.room_id=$1 ${id ? "AND p.id=$2" : ""} ORDER BY p.created_at DESC,p.id DESC LIMIT 1`,
    id ? [roomId, id] : [roomId],
  );
  return p;
}
function publicPrediction(p: PredictionRow): Prediction {
  return {
    id: p.id,
    round: p.round,
    revision: p.revision,
    prompt: p.prompt,
    options: p.options,
    state: p.state,
    observation: p.observation,
  };
}
export async function tally(
  db: PoolClient,
  roomId: string,
  p: PredictionRow,
): Promise<PredictionTally[]> {
  const { rows } = await db.query<{ option_id: string; count: number }>(
    `SELECT option_id,count(*)::integer AS count FROM classroom_prediction_votes WHERE room_id=$1 AND prediction_id=$2 AND round=$3 GROUP BY option_id`,
    [roomId, p.id, p.round],
  );
  const {
    rows: [manual],
  } = await db.query<{ counts: { optionId: string; count: number }[] }>(
    "SELECT counts FROM classroom_prediction_manual WHERE room_id=$1 AND prediction_id=$2 AND round=$3",
    [roomId, p.id, p.round],
  );
  return p.options.map((o) => {
    const online = rows.find((r) => r.option_id === o.id)?.count ?? 0,
      m = manual?.counts.find((r) => r.optionId === o.id)?.count ?? 0;
    return { optionId: o.id, online, manual: m, total: online + m };
  });
}
export async function teacherPredictionView(
  db: PoolClient,
  actor: ParticipationActor,
): Promise<TeacherPredictionView> {
  const base = await meta(db, actor.roomId),
    p = await predictionRow(db, actor.roomId);
  const counts = p ? await tally(db, actor.roomId, p) : [];
  return {
    ...base,
    prediction: p ? publicPrediction(p) : null,
    tally: counts,
    responseCount: counts.reduce((n, c) => n + c.online, 0),
  };
}
export async function studentPredictionView(
  db: PoolClient,
  actor: ParticipationActor,
): Promise<StudentPredictionView> {
  const base = await meta(db, actor.roomId),
    p = await predictionRow(db, actor.roomId);
  if (!p) return { ...base, prediction: null, vote: null, tally: null };
  const {
    rows: [v],
  } = await db.query<{
    option_id: string;
    revision: number;
    receipt_id: string;
    accepted_at: Date;
  }>(
    "SELECT * FROM classroom_prediction_votes WHERE room_id=$1 AND prediction_id=$2 AND round=$3",
    [actor.roomId, p.id, p.round],
  );
  const vote: PredictionVote | null = v
    ? {
        predictionId: p.id,
        round: p.round,
        optionId: v.option_id,
        revision: v.revision,
        acceptedAt: v.accepted_at.toISOString(),
        receiptId: v.receipt_id,
      }
    : null;
  const {
    rows: [result],
  } = await db.query<{ tally: PredictionTally[]; observation: string }>(
    "SELECT tally,observation FROM classroom_prediction_results WHERE room_id=$1 AND prediction_id=$2 AND round=$3",
    [actor.roomId, p.id, p.round],
  );
  return {
    ...base,
    prediction: publicPrediction({
      ...p,
      observation: result?.observation ?? "",
    }),
    vote,
    tally: result?.tally ?? null,
  };
}
