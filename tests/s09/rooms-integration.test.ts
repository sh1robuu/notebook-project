import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import fastify from "fastify";
import cookie from "@fastify/cookie";
import pg from "pg";
import { createTeacherSession } from "../../server/auth/sessions.ts";
import { registerRoomRoutes } from "../../server/rooms/index.ts";
import { digest } from "../../server/rooms/model.ts";
import { setScope, transaction } from "../../server/rooms/store.ts";

const origin = "http://127.0.0.1:17983";
const secret = "room-integration-test-key-with-at-least-thirty-two-bytes";
const pool = new pg.Pool({
  connectionString: process.env.CLASSROOM_DATABASE_URL,
  max: 4,
});
const admin = new pg.Pool({
  connectionString: process.env.CLASSROOM_MIGRATION_URL,
  max: 2,
});
const app = fastify({ logger: false });
type Actor = { id: string; csrfToken: string; cookie: string };
let a: Actor, b: Actor, outsider: Actor;

before(async () => {
  assert(
    process.env.CLASSROOM_DATABASE_URL && process.env.CLASSROOM_MIGRATION_URL,
  );
  await app.register(cookie);
  app.setErrorHandler((error, _request, reply) => {
    const typed = error as Error & { statusCode?: number; code?: string };
    reply
      .code(typed.statusCode ?? 500)
      .send({ error: typed.code ?? "internal", message: typed.message });
  });
  registerRoomRoutes(app, { pool, origin, secret });
  await app.listen({ host: "127.0.0.1", port: 17983 });
  async function teacher(name: string) {
    const id = randomUUID();
    await admin.query(
      "INSERT INTO classroom_users (id, provider_issuer, provider_subject, display_name, entitlement) VALUES ($1,$2,$3,$4,'active')",
      [id, "https://fixture.example.test", id, name],
    );
    const session = await createTeacherSession(pool, id);
    const stored = await admin.query(
      "SELECT csrf_token FROM classroom_sessions WHERE token_hash=$1",
      [digest(session.token)],
    );
    return {
      id,
      csrfToken: stored.rows[0].csrf_token,
      cookie: "lessonboard-local-teacher=" + session.token,
    };
  }
  a = await teacher("Giáo viên A");
  b = await teacher("Giáo viên B");
  outsider = await teacher("Người ngoài");
});

after(async () => {
  await app.close();
  await pool.end();
  await admin.end();
});

function request(
  actor: Actor | null,
  path: string,
  body?: unknown,
  key = randomUUID(),
) {
  return app.inject({
    method: body === undefined ? "GET" : "POST",
    url: "/api/classroom" + path,
    headers: {
      origin,
      "idempotency-key": key,
      ...(actor
        ? { cookie: actor.cookie, "x-classroom-csrf": actor.csrfToken }
        : {}),
    },
    ...(body === undefined ? {} : { payload: body }),
  });
}

async function create(actor: Actor, title = "Lớp toán") {
  const response = await request(actor, "/rooms", { title, mode: "group" });
  assert.equal(response.statusCode, 201, response.body);
  return response.json().room;
}

async function command(
  actor: Actor,
  roomId: string,
  body: unknown,
  key = randomUUID(),
) {
  const response = await request(
    actor,
    "/rooms/" + roomId + "/commands",
    body,
    key,
  );
  assert.equal(response.statusCode, 200, response.body);
  return response.json().room;
}

async function invite(roomId: string) {
  await command(a, roomId, { type: "open" });
  return command(a, roomId, { type: "rotateInvitation" });
}

async function join(code: string, displayName: string, key = randomUUID()) {
  const response = await request(null, "/join", { code, displayName }, key);
  assert.equal(response.statusCode, 201, response.body);
  const cookie = response.headers["set-cookie"];
  assert(cookie);
  const field = (Array.isArray(cookie) ? cookie[0] : cookie).split(";")[0];
  return { ...response.json(), cookie: field };
}

test("room commands commit once, reject contradictory retries and keep teacher ownership scoped", async () => {
  const key = randomUUID();
  const body = { title: "Lớp bền vững", mode: "individual" };
  const results = await Promise.all([
    request(a, "/rooms", body, key),
    request(a, "/rooms", body, key),
  ]);
  assert(
    results.every((result) => result.statusCode === 201),
    results.map((result) => result.body).join("\n"),
  );
  const room = results[0].json().room;
  assert.equal(room.id, results[1].json().room.id);
  assert.equal(
    (await request(a, "/rooms", { ...body, title: "Different" }, key))
      .statusCode,
    409,
  );
  assert.equal((await request(b, "/rooms/" + room.id)).statusCode, 404);
  assert.equal((await request(outsider, "/rooms/" + room.id)).statusCode, 404);
  assert.equal((await request(null, "/rooms/" + room.id)).statusCode, 401);
  const opened = await command(a, room.id, { type: "open" }, randomUUID());
  assert.equal(opened.revision, 2);
  assert.equal(
    (await request(a, "/rooms/" + room.id + "/commands", { type: "open" }))
      .statusCode,
    409,
  );
  assert.equal(
    (await request(b, "/rooms/" + room.id + "/commands", { type: "end" }))
      .statusCode,
    404,
  );
});

test("join retry, groups and reorder preserve identities while participant projections stay private", async () => {
  const room = await invite((await create(a)).id);
  const key = randomUUID();
  const first = await join(room.invitation.code, "Nguyễn Văn An", key);
  const duplicate = await join(room.invitation.code, "Nguyễn Văn An", key);
  assert.equal(first.room.self.id, duplicate.room.self.id);
  assert.notEqual(first.cookie, duplicate.cookie);
  const second = await join(room.invitation.code, "Nguyễn Văn An");
  let updated = await command(a, room.id, {
    type: "createGroup",
    name: "Nhóm một",
  });
  const group = updated.groups[0];
  updated = await command(a, room.id, {
    type: "assignGroup",
    participantId: first.room.self.id,
    groupId: group.id,
  });
  updated = await command(a, room.id, {
    type: "reorderParticipants",
    participantIds: [second.room.self.id, first.room.self.id],
  });
  assert.deepEqual(
    updated.participants.map((participant: { id: string }) => participant.id),
    [second.room.self.id, first.room.self.id],
  );
  const student = {
    id: first.room.self.id,
    csrfToken: first.csrfToken,
    cookie: first.cookie,
  };
  const view = (await request(student, "/participant/room")).json().room;
  assert.equal(view.self.group.id, group.id);
  assert.equal(Object.hasOwn(view, "participants"), false);
  assert.equal(Object.hasOwn(view, "invitation"), false);
  assert.equal(JSON.stringify(view).includes(second.room.self.id), false);
  assert.equal((await request(student, "/rooms/" + room.id)).statusCode, 401);
  assert.equal(
    (await request(student, "/rooms/" + room.id + "/commands", { type: "end" }))
      .statusCode,
    401,
  );
  updated = await command(a, room.id, {
    type: "deleteGroup",
    groupId: group.id,
  });
  assert.equal(
    updated.participants.find(
      (person: { id: string }) => person.id === first.room.self.id,
    ).groupId,
    null,
  );
  assert.equal(updated.participants.length, 2);
  await command(a, room.id, {
    type: "removeParticipant",
    participantId: first.room.self.id,
  });
  assert.equal((await request(student, "/participant/room")).statusCode, 401);
});

test("invitation rotation, locks, expiry and ending are server authoritative", async () => {
  const room = await invite((await create(a)).id);
  const code = room.invitation.code;
  await command(a, room.id, { type: "lock" });
  assert.equal(
    (await request(null, "/join", { code, displayName: "Mới" })).statusCode,
    409,
  );
  await command(a, room.id, { type: "unlock" });
  const rotated = await command(a, room.id, { type: "rotateInvitation" });
  assert.equal(
    (await request(null, "/join", { code, displayName: "Mới" })).statusCode,
    404,
  );
  await admin.query(
    "UPDATE classroom_room_invitations SET expires_at = statement_timestamp() - interval '1 second', created_at = statement_timestamp() - interval '2 days' WHERE code_hash=$1",
    [digest(rotated.invitation.code)],
  );
  assert.equal(
    (
      await request(null, "/join", {
        code: rotated.invitation.code,
        displayName: "Mới",
      })
    ).statusCode,
    404,
  );
  const current = await command(a, room.id, { type: "rotateInvitation" });
  const member = await join(current.invitation.code, "Đã vào");
  await command(a, room.id, { type: "end" });
  assert.equal(
    (
      await request(null, "/join", {
        code: current.invitation.code,
        displayName: "Khác",
      })
    ).statusCode,
    404,
  );
  // Migration 011 revokes participant sessions even if the teacher later reopens.
  const ended = await request(member, "/participant/room");
  assert.equal(ended.statusCode, 401);
  assert.equal(ended.json().error, "session_expired");
  await command(a, room.id, { type: "reopen" });
  assert.equal((await request(member, "/participant/room")).statusCode, 401);
  assert.equal(
    (
      await request(null, "/join", {
        code: current.invitation.code,
        displayName: "Khác",
      })
    ).statusCode,
    404,
  );
});

test("runtime role RLS isolates teachers, participant rows and foreign group writes with a reused pool", async () => {
  const own = await invite((await create(a)).id),
    other = await create(b);
  const member = await join(own.invitation.code, "Chỉ em");
  const added = await command(a, own.id, { type: "createGroup", name: "A" });
  const otherGroup = await command(b, other.id, {
    type: "createGroup",
    name: "B",
  });
  const attributes = (
    await pool.query(
      "SELECT current_user, rolsuper, rolbypassrls FROM pg_roles WHERE rolname=current_user",
    )
  ).rows[0];
  assert.deepEqual(attributes, {
    current_user: "lessonboard_app",
    rolsuper: false,
    rolbypassrls: false,
  });
  assert.equal((await pool.query("SELECT * FROM classroom_rooms")).rowCount, 0);
  await transaction(pool, async (db) => {
    await setScope(db, { actor: "teacher", actorId: a.id });
    assert.equal(
      (await db.query("SELECT id FROM classroom_rooms WHERE id=$1", [other.id]))
        .rowCount,
      0,
    );
    assert.equal(
      (
        await db.query(
          "UPDATE classroom_rooms SET title='intrusion' WHERE id=$1",
          [other.id],
        )
      ).rowCount,
      0,
    );
    await assert.rejects(
      db.query("UPDATE classroom_rooms SET owner_id=$2 WHERE id=$1", [
        own.id,
        b.id,
      ]),
      { code: "42501" },
    );
  }).catch((error) => {
    if (error.code !== "25P02") throw error;
  });
  await assert.rejects(
    transaction(pool, async (db) => {
      await setScope(db, { actor: "teacher", actorId: a.id });
      await db.query(
        "UPDATE classroom_participants SET group_id=$3 WHERE room_id=$1 AND id=$2",
        [own.id, member.room.self.id, otherGroup.groups[0].id],
      );
    }),
    { code: "23503" },
  );
  await transaction(pool, async (db) => {
    await setScope(db, {
      actor: "participant",
      actorId: member.room.self.id,
      roomId: own.id,
    });
    assert.equal(
      (await db.query("SELECT * FROM classroom_participants")).rowCount,
      1,
    );
    assert.equal(
      (await db.query("SELECT * FROM classroom_rooms WHERE id=$1", [other.id]))
        .rowCount,
      0,
    );
    assert.equal(
      (
        await db.query(
          "UPDATE classroom_participants SET display_name='intrusion' WHERE id=$1",
          [member.room.self.id],
        )
      ).rowCount,
      0,
    );
  });
  assert.equal((await pool.query("SELECT * FROM classroom_rooms")).rowCount, 0);
  assert.equal(
    (await pool.query("SELECT public.classroom_scope('actor') AS actor"))
      .rows[0].actor,
    null,
  );
  assert.equal(added.groups.length, 1);
});

test("invitation scope cannot use its room revision privilege to edit teacher configuration", async () => {
  const room = await invite((await create(a)).id);
  await assert.rejects(
    transaction(pool, async (db) => {
      await setScope(db, {
        actor: "invite",
        roomId: room.id,
        inviteHash: digest(room.invitation.code),
        joinKey: randomUUID(),
      });
      await db.query(
        "UPDATE classroom_rooms SET title='intrusion' WHERE id=$1",
        [room.id],
      );
    }),
    { code: "42501" },
  );
  assert.equal(
    (await request(a, "/rooms/" + room.id)).json().room.title,
    room.title,
  );
});

async function readEvents(url: string, cookie: string, cursor?: number) {
  const abort = new AbortController();
  const response = await fetch(url, {
    headers: {
      cookie,
      ...(cursor === undefined ? {} : { "Last-Event-ID": String(cursor) }),
    },
    signal: abort.signal,
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type")!, /text\/event-stream/);
  assert.match(response.headers.get("cache-control")!, /no-store/);
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  return {
    async next(wanted: string) {
      const timer = setTimeout(() => abort.abort(), 6000);
      try {
        while (true) {
          let boundary = buffer.indexOf("\n\n");
          if (boundary < 0) {
            const { done, value } = await reader.read();
            if (done) throw new Error("SSE ended before " + wanted);
            buffer += decoder.decode(value, { stream: true });
            continue;
          }
          const block = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          const fields = Object.fromEntries(
            block
              .split("\n")
              .filter((line) => line.includes(":"))
              .map((line) => {
                const at = line.indexOf(":");
                return [line.slice(0, at), line.slice(at + 1).trim()];
              }),
          );
          if (fields.event === wanted)
            return { id: fields.id, data: JSON.parse(fields.data) };
        }
      } finally {
        clearTimeout(timer);
      }
    },
    close() {
      abort.abort();
    },
  };
}

test("SSE replays committed ordered revisions, scopes participants and closes revoked sessions", async () => {
  const room = await invite((await create(a, "Luồng bền")).id);
  const member = await join(room.invitation.code, "Học sinh A1");
  const own = await request(a, "/rooms/" + room.id);
  const revision = own.json().room.revision;
  const teacher = await readEvents(
    origin + "/api/classroom/rooms/" + room.id + "/events",
    a.cookie,
    revision - 2,
  );
  try {
    const first = await teacher.next("room"),
      second = await teacher.next("room");
    assert.equal(Number(first.id), revision - 1);
    assert.equal(Number(second.id), revision);
    const student = await readEvents(
      origin + "/api/classroom/participant/events",
      member.cookie,
      revision,
    );
    try {
      const changed = await command(a, room.id, {
        type: "configure",
        title: "Bài tiếp theo",
        mode: "individual",
      });
      const event = await student.next("room");
      assert.equal(Number(event.id), changed.revision);
      assert.deepEqual(Object.keys(event.data), ["revision"]);
      assert.equal(
        (await request(member, "/participant/room")).json().room.title,
        "Bài tiếp theo",
      );
      await command(a, room.id, {
        type: "removeParticipant",
        participantId: member.room.self.id,
      });
      assert.deepEqual((await student.next("authorization")).data, {
        error: "session_expired",
      });
    } finally {
      student.close();
    }
  } finally {
    teacher.close();
  }

  const denied = await fetch(
    origin + "/api/classroom/rooms/" + room.id + "/events",
    { headers: { cookie: b.cookie } },
  );
  assert.equal(denied.status, 404);
  const reset = await readEvents(
    origin + "/api/classroom/rooms/" + room.id + "/events",
    a.cookie,
    2147483647,
  );
  try {
    assert((await reset.next("reset")).data.revision > revision);
  } finally {
    reset.close();
  }
});

test("fresh API instance reads durable room state and replay after the original connection ends", async () => {
  const room = await invite((await create(a, "Khởi động lại")).id);
  const member = await join(room.invitation.code, "Học sinh khôi phục");
  const latest = await command(a, room.id, {
    type: "createGroup",
    name: "Nhóm đã lưu",
  });
  const restarted = fastify({ logger: false });
  await restarted.register(cookie);
  registerRoomRoutes(restarted, { pool, origin, secret });
  await restarted.listen({ host: "127.0.0.1", port: 0 });
  try {
    const address = restarted.server.address();
    assert(address && typeof address !== "string");
    const root = "http://127.0.0.1:" + address.port;
    const response = await fetch(root + "/api/classroom/rooms/" + room.id, {
      headers: { cookie: a.cookie },
    });
    assert.equal(response.status, 200);
    const restored = (await response.json()).room;
    assert.deepEqual(restored.groups, latest.groups);
    assert.equal(restored.participants[0].id, member.room.self.id);
    const events = await readEvents(
      root + "/api/classroom/rooms/" + room.id + "/events",
      a.cookie,
      room.revision,
    );
    try {
      assert.equal(Number((await events.next("room")).id), room.revision + 1);
      assert.equal(Number((await events.next("room")).id), latest.revision);
    } finally {
      events.close();
    }
  } finally {
    await restarted.close();
  }
});
