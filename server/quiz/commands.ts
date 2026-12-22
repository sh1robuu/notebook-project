import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import type { ParticipationActor } from "../rooms/participation-auth.ts";
import { activeParticipant, roomRow, setScope } from "../rooms/store.ts";
import { digest, RoomError } from "../rooms/model.ts";
import type {
  TeacherQuizCommand,
  StudentQuizCommand,
  ActivityReceipt,
} from "../../src/modules/classroom/quiz-types.ts";
import type {
  TeacherPredictionCommand,
  StudentPredictionCommand,
} from "../../src/modules/classroom/prediction-types.ts";
import type { QuizDefinition } from "../../src/modules/quiz/types.ts";
import {
  publicQuiz,
  validateQuizForPublication,
  validateQuizAnswer,
} from "../../src/modules/quiz/model.ts";
import { scoreAnswer } from "../../src/modules/quiz/scoring.ts";
import { clock, sessionRow, predictionRow, tally } from "./store.ts";
import { conflict, invalid, missing } from "./model.ts";

async function limit(db: PoolClient, sql: string, values: unknown[]) {
  const {
    rows: [r],
  } = await db.query<{ n: number }>(sql, values);
  if (r.n >= 100)
    throw new RoomError(
      409,
      "activity_limit",
      "Phòng đã đạt giới hạn hoạt động.",
    );
}
async function quizCommand(
  db: PoolClient,
  actor: ParticipationActor,
  key: string,
  command: TeacherQuizCommand | StudentQuizCommand,
): Promise<string> {
  const room = actor.roomId;
  if (command.type === "saveDraft") {
    const d = command.definition;
    const {
      rows: [prior],
    } = await db.query<{ revision: number }>(
      "SELECT revision FROM classroom_quiz_drafts WHERE room_id=$1 AND id=$2",
      [room, d.id],
    );
    if ((prior?.revision ?? 0) !== command.expectedRevision)
      conflict("stale_draft");
    if (!prior)
      await limit(
        db,
        "SELECT count(*)::integer AS n FROM classroom_quiz_drafts WHERE room_id=$1",
        [room],
      );
    await db.query(
      `INSERT INTO classroom_quiz_drafts(room_id,id,revision,definition) VALUES($1,$2,1,$3) ON CONFLICT(room_id,id) DO UPDATE SET revision=classroom_quiz_drafts.revision+1,definition=excluded.definition,updated_at=statement_timestamp()`,
      [room, d.id, d],
    );
    return d.id;
  }
  if (command.type === "deleteDraft" || command.type === "publishQuiz") {
    const {
      rows: [draft],
    } = await db.query<{ definition: QuizDefinition; revision: number }>(
      "SELECT * FROM classroom_quiz_drafts WHERE room_id=$1 AND id=$2",
      [room, command.quizId],
    );
    if (!draft) missing();
    if (draft.revision !== command.expectedRevision) conflict("stale_draft");
    if (command.type === "deleteDraft") {
      await db.query(
        "DELETE FROM classroom_quiz_drafts WHERE room_id=$1 AND id=$2",
        [room, command.quizId],
      );
      return command.quizId;
    }
    try {
      validateQuizForPublication(draft.definition);
    } catch {
      return invalid();
    }
    const {
      rows: [next],
    } = await db.query<{ n: number }>(
      "SELECT coalesce(max(version),0)+1 AS n FROM classroom_quiz_versions WHERE room_id=$1 AND quiz_id=$2",
      [room, command.quizId],
    );
    if (next.n > 100) conflict("version_limit");
    const id = randomUUID();
    await db.query(
      "INSERT INTO classroom_quiz_versions(room_id,id,quiz_id,version,public_definition) VALUES($1,$2,$3,$4,$5)",
      [room, id, command.quizId, next.n, publicQuiz(draft.definition)],
    );
    await db.query(
      "INSERT INTO classroom_quiz_version_keys(room_id,id,definition) VALUES($1,$2,$3)",
      [room, id, draft.definition],
    );
    return id;
  }
  if (command.type === "createSession") {
    const {
      rows: [v],
    } = await db.query<{ public_definition: ReturnType<typeof publicQuiz> }>(
      "SELECT public_definition FROM classroom_quiz_versions WHERE room_id=$1 AND id=$2",
      [room, command.versionId],
    );
    if (!v) missing();
    await limit(
      db,
      "SELECT count(*)::integer AS n FROM classroom_quiz_sessions WHERE room_id=$1",
      [room],
    );
    const {
      rows: [active],
    } = await db.query<{ n: number }>(
      "SELECT count(*)::integer AS n FROM classroom_quiz_sessions WHERE room_id=$1 AND state IN ('DRAFT','LOBBY','RUNNING','LOCKED')",
      [room],
    );
    if (active.n) conflict("quiz_active");
    const id = randomUUID(),
      header = { ...v.public_definition, questions: [] };
    await db.query(
      `INSERT INTO classroom_quiz_sessions(room_id,id,version_id,header,state,duration_seconds) VALUES($1,$2,$3,$4,'DRAFT',$5)`,
      [room, id, command.versionId, header, command.durationSeconds],
    );
    return id;
  }
  const s = await sessionRow(db, room, command.sessionId);
  if (command.type === "answer") {
    if (s.version_id !== command.versionId || s.epoch !== command.epoch)
      conflict("stale_quiz");
    if (
      s.state !== "RUNNING" ||
      (s.deadline && (await clock(db)) >= s.deadline)
    )
      conflict("quiz_closed");
    const {
      rows: [version],
    } = await db.query<{ definition: QuizDefinition }>(
      "SELECT definition FROM classroom_quiz_version_keys WHERE room_id=$1 AND id=$2",
      [room, s.version_id],
    );
    if (!version) missing();
    const q = version.definition.questions.find(
      (q) => q.id === command.questionId,
    );
    if (!q) missing();
    let answer;
    try {
      answer = validateQuizAnswer(q, command.answer);
    } catch {
      return invalid();
    }
    const {
      rows: [last],
    } = await db.query<{ revision: number }>(
      "SELECT revision FROM classroom_quiz_answers WHERE room_id=$1 AND session_id=$2 AND participant_id=$3 AND question_id=$4 ORDER BY revision DESC LIMIT 1",
      [room, s.id, actor.id, q.id],
    );
    if ((last?.revision ?? 0) !== command.expectedAnswerRevision)
      conflict("stale_answer");
    if ((last?.revision ?? 0) >= 50) conflict("answer_limit");
    const attemptId = randomUUID();
    const {
      rows: [attempt],
    } = await db.query<{ id: string }>(
      `INSERT INTO classroom_quiz_attempts(room_id,session_id,participant_id,id) VALUES($1,$2,$3,$4) ON CONFLICT(room_id,session_id,participant_id) DO UPDATE SET id=classroom_quiz_attempts.id RETURNING id`,
      [room, s.id, actor.id, attemptId],
    );
    const id = randomUUID(),
      score = scoreAnswer(q, answer);
    if (s.deadline && (await clock(db)) >= s.deadline) conflict("quiz_closed");
    await db.query(
      `INSERT INTO classroom_quiz_answers(room_id,id,attempt_id,session_id,participant_id,question_id,revision,answer,receipt_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        room,
        id,
        attempt.id,
        s.id,
        actor.id,
        q.id,
        command.expectedAnswerRevision + 1,
        answer,
        key,
      ],
    );
    await db.query(
      `INSERT INTO classroom_quiz_grades(room_id,answer_id,session_id,participant_id,points,max_points,correct,status,revision,comment) VALUES($1,$2,$3,$4,$5,$6,$7,$8,0,'')`,
      [
        room,
        id,
        s.id,
        actor.id,
        score.points,
        score.maxPoints,
        score.correct,
        score.status,
      ],
    );
    return id;
  }
  if (command.type === "gradeEssay") {
    if (s.state !== "FINISHED" && s.state !== "REVIEWED")
      conflict("quiz_not_finished");
    const {
      rows: [a],
    } = await db.query<{
      question_id: string;
      participant_id: string;
      revision: number;
    }>(
      `SELECT * FROM classroom_quiz_answers WHERE room_id=$1 AND session_id=$2 AND id=$3`,
      [room, s.id, command.answerId],
    );
    if (!a) missing();
    const {
      rows: [newer],
    } = await db.query<{ n: number }>(
      `SELECT count(*)::integer AS n FROM classroom_quiz_answers WHERE room_id=$1 AND session_id=$2 AND participant_id=$3 AND question_id=$4 AND revision>$5`,
      [room, s.id, a.participant_id, a.question_id, a.revision],
    );
    if (newer.n) conflict("stale_answer");
    const {
      rows: [version],
    } = await db.query<{ definition: QuizDefinition }>(
      "SELECT definition FROM classroom_quiz_version_keys WHERE room_id=$1 AND id=$2",
      [room, s.version_id],
    );
    const question = version.definition.questions.find(
      (q) => q.id === a.question_id,
    );
    if (question?.type !== "essay") invalid();
    const {
      rows: [g],
    } = await db.query<{ revision: number; max_points: string }>(
      "SELECT revision,max_points FROM classroom_quiz_grades WHERE room_id=$1 AND answer_id=$2",
      [room, command.answerId],
    );
    if (!g) missing();
    if (g.revision !== command.expectedRevision) conflict("stale_grade");
    if (command.points > Number(g.max_points)) invalid();
    await db.query(
      `UPDATE classroom_quiz_grades SET points=$3,status='scored',correct=NULL,revision=revision+1,comment=$4 WHERE room_id=$1 AND answer_id=$2`,
      [room, command.answerId, command.points, command.comment],
    );
    await db.query(
      `INSERT INTO classroom_quiz_grade_audit(room_id,id,answer_id,teacher_id,revision,points,comment,reason) VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        room,
        randomUUID(),
        command.answerId,
        actor.id,
        g.revision + 1,
        command.points,
        command.comment,
        command.reason,
      ],
    );
    return command.answerId;
  }
  if (s.revision !== command.expectedRevision) conflict("stale_quiz");
  const states = {
    openLobby: { from: ["DRAFT"], to: "LOBBY" },
    startQuiz: { from: ["LOBBY"], to: "RUNNING" },
    lockQuiz: { from: ["RUNNING"], to: "LOCKED" },
    finishQuiz: { from: ["RUNNING", "LOCKED"], to: "FINISHED" },
    releaseResults: { from: ["FINISHED", "REVIEWED"], to: "REVIEWED" },
  };
  const transition = states[command.type];
  if (!transition.from.includes(s.state)) conflict("invalid_quiz_transition");
  await db.query(
    `UPDATE classroom_quiz_sessions SET state=$3,revision=revision+1,deadline=CASE WHEN $4 THEN CASE WHEN duration_seconds=0 THEN NULL ELSE clock_timestamp()+duration_seconds*interval '1 second' END ELSE deadline END,results_released=CASE WHEN $5 THEN true ELSE results_released END WHERE room_id=$1 AND id=$2`,
    [
      room,
      s.id,
      transition.to,
      command.type === "startQuiz",
      command.type === "releaseResults",
    ],
  );
  return s.id;
}
async function predictionCommand(
  db: PoolClient,
  actor: ParticipationActor,
  key: string,
  command: TeacherPredictionCommand | StudentPredictionCommand,
): Promise<string> {
  const room = actor.roomId;
  if (command.type === "createPrediction") {
    await limit(
      db,
      "SELECT count(*)::integer AS n FROM classroom_predictions WHERE room_id=$1",
      [room],
    );
    const current = await predictionRow(db, room);
    if (current && current.state !== "REVEALED") conflict("prediction_active");
    const id = randomUUID();
    await db.query(
      `INSERT INTO classroom_predictions(room_id,id,round,revision,prompt,options,state) VALUES($1,$2,1,1,$3,$4,'DRAFT')`,
      [room, id, command.prompt, JSON.stringify(command.options)],
    );
    return id;
  }
  const p = await predictionRow(db, room, command.predictionId);
  if (!p) missing();
  const latest = await predictionRow(db, room);
  if (latest?.id !== p.id || p.round !== command.round)
    conflict("stale_prediction");
  if (command.type === "vote") {
    if (p.state !== "OPEN") conflict("prediction_closed");
    if (!p.options.some((o) => o.id === command.optionId)) invalid();
    const {
      rows: [prior],
    } = await db.query<{ revision: number }>(
      "SELECT revision FROM classroom_prediction_votes WHERE room_id=$1 AND prediction_id=$2 AND round=$3 AND participant_id=$4",
      [room, p.id, p.round, actor.id],
    );
    if ((prior?.revision ?? 0) !== command.expectedVoteRevision)
      conflict("stale_vote");
    if ((prior?.revision ?? 0) >= 100) conflict("vote_limit");
    await db.query(
      `INSERT INTO classroom_prediction_votes(room_id,prediction_id,round,participant_id,option_id,revision,receipt_id) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(room_id,prediction_id,round,participant_id) DO UPDATE SET option_id=excluded.option_id,revision=excluded.revision,receipt_id=excluded.receipt_id,accepted_at=clock_timestamp()`,
      [
        room,
        p.id,
        p.round,
        actor.id,
        command.optionId,
        command.expectedVoteRevision + 1,
        key,
      ],
    );
    return p.id;
  }
  if (p.revision !== command.expectedRevision) conflict("stale_prediction");
  if (command.type === "recordObservation") {
    await db.query(
      `INSERT INTO classroom_prediction_manual(room_id,prediction_id,round,counts,observation) VALUES($1,$2,$3,'[]',$4) ON CONFLICT(room_id,prediction_id,round) DO UPDATE SET observation=excluded.observation`,
      [room, p.id, p.round, command.observation],
    );
    if (p.state === "REVEALED")
      await db.query(
        "UPDATE classroom_prediction_results SET observation=$4 WHERE room_id=$1 AND prediction_id=$2 AND round=$3",
        [room, p.id, p.round, command.observation],
      );
    await db.query(
      "UPDATE classroom_predictions SET revision=revision+1 WHERE room_id=$1 AND id=$2",
      [room, p.id],
    );
    return p.id;
  }
  if (command.type === "manualTally") {
    if (
      p.state === "REVEALED" ||
      command.counts.length !== p.options.length ||
      command.counts.some((c) => !p.options.some((o) => o.id === c.optionId))
    )
      invalid();
    await db.query(
      `INSERT INTO classroom_prediction_manual(room_id,prediction_id,round,counts) VALUES($1,$2,$3,$4) ON CONFLICT(room_id,prediction_id,round) DO UPDATE SET counts=excluded.counts`,
      [room, p.id, p.round, JSON.stringify(command.counts)],
    );
    await db.query(
      "UPDATE classroom_predictions SET revision=revision+1 WHERE room_id=$1 AND id=$2",
      [room, p.id],
    );
    return p.id;
  }
  if (command.type === "resetPrediction") {
    if (p.state !== "LOCKED" && p.state !== "REVEALED")
      conflict("prediction_not_locked");
    await db.query(
      `UPDATE classroom_predictions SET round=round+1,revision=revision+1,state='DRAFT' WHERE room_id=$1 AND id=$2`,
      [room, p.id],
    );
    return p.id;
  }
  const states = {
    openPrediction: { from: "DRAFT", to: "OPEN" },
    lockPrediction: { from: "OPEN", to: "LOCKED" },
    revealPrediction: { from: "LOCKED", to: "REVEALED" },
  };
  const transition = states[command.type];
  if (p.state !== transition.from) conflict("invalid_prediction_transition");
  if (command.type === "revealPrediction")
    await db.query(
      "INSERT INTO classroom_prediction_results(room_id,prediction_id,round,tally,observation) VALUES($1,$2,$3,$4,$5)",
      [
        room,
        p.id,
        p.round,
        JSON.stringify(await tally(db, room, p)),
        p.observation,
      ],
    );
  await db.query(
    "UPDATE classroom_predictions SET state=$3,revision=revision+1 WHERE room_id=$1 AND id=$2",
    [room, p.id, transition.to],
  );
  return p.id;
}
export async function activityCommand(
  db: PoolClient,
  actor: ParticipationActor,
  key: string,
  kind: "quiz" | "prediction",
  command:
    | TeacherQuizCommand
    | StudentQuizCommand
    | TeacherPredictionCommand
    | StudentPredictionCommand,
): Promise<ActivityReceipt> {
  const {
    rows: [lock],
  } = await db.query<{ state: string; revision: number }>(
    "SELECT state,revision FROM classroom_s10_lock_room($1)",
    [actor.roomId],
  );
  if (!lock) missing();
  if (actor.kind === "teacher") {
    const {
      rows: [valid],
    } = await db.query<{ allowed: boolean }>(
      `SELECT EXISTS(SELECT 1 FROM classroom_sessions s JOIN classroom_users u ON u.id=s.user_id WHERE s.user_id=$1 AND s.csrf_token=$2 AND s.expires_at>clock_timestamp() AND s.revoked_at IS NULL AND u.account_status='active' AND u.entitlement='active') AS allowed`,
      [actor.id, actor.csrfToken],
    );
    if (!valid.allowed)
      throw new RoomError(
        401,
        "session_expired",
        "Phiên giáo viên đã hết hạn.",
      );
  }
  if (actor.kind === "participant") {
    await activeParticipant(db, actor.roomId, actor.id);
    const {
      rows: [valid],
    } = await db.query<{ allowed: boolean }>(
      "SELECT EXISTS(SELECT 1 FROM classroom_participant_sessions WHERE room_id=$1 AND participant_id=$2 AND expires_at>clock_timestamp() AND revoked_at IS NULL AND csrf_token=$3) AS allowed",
      [actor.roomId, actor.id, actor.csrfToken],
    );
    if (!valid.allowed)
      throw new RoomError(401, "session_expired", "Phiên tham gia đã hết hạn.");
  }
  const hash = digest(JSON.stringify(["S11", kind, command]));
  const {
    rows: [prior],
  } = await db.query<{
    request_hash: string;
    resource_id: string;
    revision: number;
    accepted_at: Date;
  }>(
    "SELECT * FROM classroom_participation_receipts WHERE room_id=$1 AND actor_kind=$2 AND actor_id=$3 AND key=$4",
    [actor.roomId, actor.kind, actor.id, key],
  );
  if (prior) {
    if (prior.request_hash !== hash) conflict("idempotency_conflict");
    return {
      id: key,
      resourceId: prior.resource_id,
      revision: prior.revision,
      acceptedAt: prior.accepted_at.toISOString(),
    };
  }
  if (
    lock.state === "archived" ||
    (actor.kind === "participant" && !["open", "locked"].includes(lock.state))
  )
    conflict("room_closed");
  const room = await roomRow(db, actor.roomId);
  if (!room) missing();
  // Server-only trusted scoring needs the immutable key; participant scope cannot
  // SELECT private keys or write answers/grades. The scope is restored before a receipt or projection.
  await setScope(db, {
    actor: "teacher",
    actorId: room.owner_id,
    roomId: room.id,
  });
  const resourceId =
    kind === "quiz"
      ? await quizCommand(
          db,
          actor,
          key,
          command as TeacherQuizCommand | StudentQuizCommand,
        )
      : await predictionCommand(
          db,
          actor,
          key,
          command as TeacherPredictionCommand | StudentPredictionCommand,
        );
  await setScope(db, {
    actor: actor.kind as "teacher" | "participant",
    actorId: actor.id,
    roomId: actor.roomId,
  });
  const {
    rows: [receipt],
  } = await db.query<{ accepted_at: Date }>(
    `INSERT INTO classroom_participation_receipts(room_id,actor_kind,actor_id,key,request_hash,revision,resource_id) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING accepted_at`,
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
  await db.query("SELECT classroom_s10_append_change($1,$2)", [
    actor.roomId,
    key,
  ]);
  return {
    id: key,
    resourceId,
    revision: lock.revision + 1,
    acceptedAt: receipt.accepted_at.toISOString(),
  };
}
