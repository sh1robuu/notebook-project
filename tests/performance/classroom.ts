import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { writeFile, mkdir } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import os from "node:os";
import pg from "pg";
import { buildClassroomApp } from "../../server/app.ts";
import { loadClassroomConfig } from "../../server/config.ts";
import { createTeacherSession } from "../../server/auth/sessions.ts";

function local(name) {
  const value = process.env[name];
  const url = new URL(value);
  assert.equal(url.hostname, "127.0.0.1");
  assert.match(url.pathname, /^\/lessonboard_s12_[0-9a-f]{12}$/);
  return value;
}
const roomCount = Number(process.env.S13_LOAD_ROOMS ?? 20),
  studentCount = Number(process.env.S13_LOAD_STUDENTS ?? 60);
assert(Number.isInteger(roomCount) && roomCount >= 1 && roomCount <= 20);
assert(
  Number.isInteger(studentCount) && studentCount >= 2 && studentCount <= 60,
);
const origin = "http://127.0.0.1:8898";
const owner = new pg.Pool({
  connectionString: local("CLASSROOM_MIGRATION_URL"),
  max: 2,
});
const pool = new pg.Pool({
  connectionString: local("CLASSROOM_DATABASE_URL"),
  max: 12,
});
const app = await buildClassroomApp(
  loadClassroomConfig({
    ...process.env,
    CLASSROOM_ORIGIN: origin,
    CLASSROOM_SERVE_DIST: "false",
    CLASSROOM_S10_ENABLED: "false",
    CLASSROOM_S11_ENABLED: "true",
  }),
  { pool },
);
const feeds = [];
let peakConnections = 0,
  peakWaiters = 0,
  peakRss = 0,
  closedStreams = 0;
const monitor = setInterval(() => {
  peakConnections = Math.max(peakConnections, pool.totalCount);
  peakWaiters = Math.max(peakWaiters, pool.waitingCount);
  peakRss = Math.max(peakRss, process.memoryUsage.rss());
}, 25);
const report = {
  startedAt: new Date().toISOString(),
  rooms: roomCount,
  participantsPerRoom: studentCount,
  participants: roomCount * studentCount,
  simulatedRttMs: 100,
  environment: {
    node: process.version,
    os: os.type() + " " + os.release(),
    cpu: os.cpus()[0]?.model,
  },
  measurement:
    "Real Fastify injection and PostgreSQL commands with 50 ms per simulated REST direction; real loopback SSE, 50 ms per delivered chunk. Room-final projections measure visibility after each room final acknowledgement. Not hosted performance.",
  phases: [],
  passed: false,
};
let stage = "setup";
const sampledErrors = [];
function metrics(samples) {
  const a = samples.toSorted((x, y) => x - y);
  const at = (f) =>
    a.length ? Number(a[Math.ceil(f * a.length) - 1].toFixed(2)) : null;
  return { samples: a.length, p50: at(0.5), p95: at(0.95), max: at(1) };
}
async function rest(path, actor = {}, body, key = randomUUID()) {
  const started = performance.now();
  await delay(50);
  const response = await app.inject({
    url: "/api/classroom" + path,
    method: body === undefined ? "GET" : "POST",
    remoteAddress: actor.ip ?? "127.0.0.1",
    headers: {
      origin,
      ...(actor.cookie && { cookie: actor.cookie }),
      ...(actor.csrfToken && { "x-classroom-csrf": actor.csrfToken }),
      ...(body !== undefined && { "idempotency-key": key }),
    },
    ...(body !== undefined && { payload: body }),
  });
  await delay(50);
  if (response.statusCode >= 400)
    throw Object.assign(new Error("Real API rejected load command"), {
      status: response.statusCode,
      path,
      body: response.json(),
    });
  return {
    data: response.json(),
    latency: performance.now() - started,
    ack: performance.now(),
    cookie: response.cookies.map((c) => c.name + "=" + c.value).join("; "),
  };
}
async function observe(actor, roomId) {
  const controller = new AbortController();
  const result = await fetch(
    origin +
      "/api/classroom" +
      (roomId ? "/rooms/" + roomId + "/events" : "/participant/events"),
    { headers: { Cookie: actor.cookie }, signal: controller.signal },
  );
  assert.equal(result.status, 200);
  let revoked = false,
    latest = 0,
    pending = "";
  const decoder = new TextDecoder();
  const feed = {
    controller,
    expectRevocation: false,
    get revoked() { return revoked; },
    get latest() {
      return latest;
    },
    async waitFor(revision) {
      const end = performance.now() + 45_000;
      while (latest < revision) {
        if (performance.now() > end)
          throw new Error("SSE projection timed out");
        await delay(25);
      }
    },
  };
  feeds.push(feed);
  const reading = (async () => {
    try {
      for await (const bytes of result.body) {
        await delay(50);
        pending += decoder.decode(bytes, { stream: true });
        let boundary;
        while ((boundary = pending.indexOf("\n\n")) >= 0) {
          const frame = pending.slice(0, boundary);
          pending = pending.slice(boundary + 2);
          if (frame.includes("event: authorization")) {
            assert(frame.includes('data: {"error":"session_expired"}'));
            assert(feed.expectRevocation, "unexpected stream authorization loss");
            revoked = true;
          }
          if (frame.includes("event: room") || frame.includes("event: reset")) {
            const data = /^data: (.+)$/m.exec(frame);
            if (data) {
              const payload = JSON.parse(data[1]);
              assert.deepEqual(Object.keys(payload), ["revision"]);
              latest = Math.max(latest, payload.revision);
            }
          }
        }
      }
      if (!controller.signal.aborted && !revoked) closedStreams++;
    } catch (error) {
      if (!controller.signal.aborted) {
        closedStreams++;
        if (sampledErrors.length < 3) sampledErrors.push(error.name);
      }
    }
  })();
  void reading.catch(() => {});
  return feed;
}
try {
  await app.listen({ host: "127.0.0.1", port: 8898 });
  report.environment.postgres = (
    await owner.query("SELECT current_setting('server_version') AS v")
  ).rows[0].v;
  const identity = (
    await pool.query(
      "SELECT rolsuper,rolbypassrls FROM pg_roles WHERE rolname=current_user",
    )
  ).rows[0];
  assert.deepEqual(identity, { rolsuper: false, rolbypassrls: false });
  const rooms = [];
  for (let r = 0; r < roomCount; r++) {
    const userId = randomUUID();
    await owner.query(
      "INSERT INTO classroom_users(id,provider_issuer,provider_subject,display_name,entitlement) VALUES($1::uuid,'https://s11-load.invalid',$1::text,'S11 load teacher','active')",
      [userId],
    );
    const session = await createTeacherSession(pool, userId);
    const teacher = {
      cookie: "lessonboard-local-teacher=" + session.token,
      ip: "10.200." + r + ".1",
    };
    teacher.csrfToken = (await rest("/auth/session", teacher)).data.csrfToken;
    const room = (
      await rest("/rooms", teacher, {
        title: "S11 load room " + r,
        mode: "individual",
      })
    ).data.room;
    const command = "/rooms/" + room.id + "/commands";
    await rest(command, teacher, { type: "open" });
    const invitation = (
      await rest(command, teacher, { type: "rotateInvitation" })
    ).data.room.invitation;
    const actors = await Promise.all(
      Array.from({ length: studentCount }, async (_, i) => {
        const ip = "10." + (r + 1) + ".0." + (i + 1);
        const joined = await rest(
          "/join",
          { ip },
          { code: invitation.code, displayName: "S11 learner " + i },
        );
        return {
          id: joined.data.room.self.id,
          cookie: joined.cookie,
          csrfToken: joined.data.csrfToken,
          ip,
        };
      }),
    );
    const question = {
      id: randomUUID(),
      type: "numeric",
      content: { text: "0,12" },
      options: [],
      subitems: [],
      points: 1,
      key: { kind: "numeric", value: "0.12", tolerance: "0" },
      explanation: "LOAD-PRIVATE-KEY",
      reviewed: true,
    };
    const definition = {
      schemaVersion: 1,
      id: randomUUID(),
      title: "S11 load quiz",
      instructions: "Synthetic only",
      reviewState: "READY",
      questions: [question],
    };
    const quiz = "/rooms/" + room.id + "/quiz/commands";
    await rest(quiz, teacher, {
      type: "saveDraft",
      definition,
      expectedRevision: 0,
    });
    const version = (
      await rest(quiz, teacher, {
        type: "publishQuiz",
        quizId: definition.id,
        expectedRevision: 1,
      })
    ).data.quiz.versions[0];
    let current = (
      await rest(quiz, teacher, {
        type: "createSession",
        versionId: version.id,
        durationSeconds: 14_400,
      })
    ).data.quiz.sessions[0];
    current = (
      await rest(quiz, teacher, {
        type: "openLobby",
        sessionId: current.id,
        expectedRevision: current.revision,
      })
    ).data.quiz.sessions[0];
    current = (
      await rest(quiz, teacher, {
        type: "startQuiz",
        sessionId: current.id,
        expectedRevision: current.revision,
      })
    ).data.quiz.sessions[0];
    const options = [
      { id: randomUUID(), text: "A" },
      { id: randomUUID(), text: "B" },
    ];
    const prediction = "/rooms/" + room.id + "/prediction/commands";
    let p = (
      await rest(prediction, teacher, {
        type: "createPrediction",
        prompt: "Synthetic prediction",
        options,
      })
    ).data.prediction.prediction;
    p = (
      await rest(prediction, teacher, {
        type: "openPrediction",
        predictionId: p.id,
        round: p.round,
        expectedRevision: p.revision,
      })
    ).data.prediction.prediction;
    rooms.push({
      room,
      teacher,
      actors,
      question,
      session: current,
      prediction: p,
      quizCommand: quiz,
      predictionCommand: prediction,
      latestAck: null,
    });
  }
  stage = "SSE subscriptions";
  console.log(
    "Starting " +
      roomCount * studentCount +
      " real student SSE streams and " +
      roomCount +
      " teacher streams.",
  );
  for (const r of rooms) {
    r.teacherFeed = await observe(r.teacher, r.room.id);
    for (let offset = 0; offset < r.actors.length; offset += 10)
      await Promise.all(
        r.actors.slice(offset, offset + 10).map(async (actor) => {
          actor.feed = await observe(actor);
        }),
      );
  }
  report.openStreams = feeds.length;
  async function phase(kind) {
    stage = kind;
    console.log(
      "Submitting " +
        roomCount * studentCount +
        " " +
        kind +
        " commands concurrently.",
    );
    const latency = [];
    const visibility = [];
    await Promise.all(
      rooms.map(async (r) => {
        await Promise.all(
          r.actors.map(async (actor, index) => {
            const command =
              kind === "quiz"
                ? {
                    type: "answer",
                    sessionId: r.session.id,
                    versionId: r.session.versionId,
                    epoch: r.session.epoch,
                    questionId: r.question.id,
                    expectedAnswerRevision: 0,
                    answer: {
                      kind: "numeric",
                      text: index % 2 ? "0.12" : "0,12",
                    },
                  }
                : {
                    type: "vote",
                    predictionId: r.prediction.id,
                    round: r.prediction.round,
                    optionId: r.prediction.options[index % 2].id,
                    expectedVoteRevision: 0,
                  };
            const response = await rest(
              "/participant/" + kind + "/commands",
              actor,
              command,
            );
            assert(!JSON.stringify(response.data).includes("LOAD-PRIVATE-KEY"));
            latency.push(response.latency);
            actor.lastReceipt = response.data.receipt;
            if (
              !r.latestAck ||
              response.data.receipt.revision > r.latestAck.revision
            )
              r.latestAck = {
                revision: response.data.receipt.revision,
                at: response.ack,
              };
          }),
        );
        await r.teacherFeed.waitFor(r.latestAck.revision);
        const projection = await rest(
          "/rooms/" + r.room.id + "/" + kind,
          r.teacher,
        );
        if (kind === "quiz")
          assert.equal(
            projection.data.quiz.reports.find(
              (x) => x.sessionId === r.session.id,
            ).responses.length,
            studentCount,
          );
        else
          assert.equal(projection.data.prediction.responseCount, studentCount);
        visibility.push(Math.max(0, projection.ack - r.latestAck.at));
      }),
    );
    report.phases.push({
      kind,
      acknowledgementMs: metrics(latency),
      roomFinalVisibilityAfterAckMs: metrics(visibility),
      targetP95Ms: 2000,
      targetMet: metrics(visibility).p95 <= 2000,
    });
  }
  await phase("quiz");
  await phase("prediction");
  stage = "reconnect burst";
  const reconnect = rooms
    .map((r) => r.actors.slice(0, 3).map((a) => ({ actor: a, room: r })))
    .flat();
  for (const { actor } of reconnect) actor.feed.controller.abort();
  const start = performance.now();
  await Promise.all(
    reconnect.map(async ({ actor, room }) => {
      const feed = await observe(actor);
      actor.feed = feed;
      await feed.waitFor(room.latestAck.revision);
    }),
  );
  report.reconnectBurst = {
    streams: reconnect.length,
    totalMs: Number((performance.now() - start).toFixed(2)),
  };
  stage = "participant revocation";
  const sample = rooms[0];
  const [victim, peer] = sample.actors;
  await Promise.all([victim, peer].map((a) => a.feed.waitFor(sample.latestAck.revision)));
  victim.feed.expectRevocation = true;
  const before = victim.feed.latest;
  const removed = await rest("/rooms/" + sample.room.id + "/commands", sample.teacher, {
    type: "removeParticipant", participantId: victim.id,
  });
  await peer.feed.waitFor(removed.data.room.revision);
  const end = performance.now() + 5000;
  while (!victim.feed.revoked && performance.now() < end) await delay(25);
  assert.equal(victim.feed.revoked, true);
  assert.equal(victim.feed.latest, before);
  assert.equal(peer.feed.revoked, false);
  report.revokedStreamIsolated = true;
  report.passed =
    report.phases.every((p) => p.targetMet) && closedStreams === 0;
  if (!report.passed) process.exitCode = 1;
} catch (error) {
  report.failure = {
    stage,
    name: error.name,
    status: error.status,
    path: error.path,
    detail: error.status ? error.body?.error : error.message,
  };
  console.error(JSON.stringify(report.failure));
  process.exitCode = 1;
} finally {
  clearInterval(monitor);
  for (const feed of feeds) feed.controller.abort();
  await app.close();
  report.pool = { max: 12, peakConnections, peakWaiters };
  report.peakRssBytes = peakRss;
  report.unexpectedClosedStreams = closedStreams;
  report.sampledStreamErrors = sampledErrors;
  report.finishedAt = new Date().toISOString();
  await pool.end();
  await owner.end();
  await mkdir("tmp/s13", { recursive: true });
  await writeFile(
    `tmp/s13/activity-load-${roomCount}x${studentCount}.json`,
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(JSON.stringify(report));
}
