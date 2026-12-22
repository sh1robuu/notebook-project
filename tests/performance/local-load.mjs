import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import pg from "pg";
import { migrateClassroom } from "../../server/migrations.ts";
const supervisor = new URL(process.env.CLASSROOM_MIGRATION_URL),
  runtime = new URL(process.env.CLASSROOM_DATABASE_URL);
for (const url of [supervisor, runtime]) {
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.pathname, "/lessonboard_s09");
}
const suffix = randomBytes(6).toString("hex"),
  name = "lessonboard_s12_" + suffix,
  role = "s12_owner_" + suffix,
  password = randomBytes(24).toString("hex");
const root = new pg.Pool({ connectionString: supervisor.href, max: 1 });
let createdRole = false,
  createdDb = false;
try {
  await root.query(
    `CREATE ROLE ${role} LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD '${password}'`,
  );
  createdRole = true;
  await root.query(`CREATE DATABASE ${name} OWNER ${role}`);
  createdDb = true;
  const ownerUrl = new URL(supervisor);
  ownerUrl.pathname = "/" + name;
  ownerUrl.username = role;
  ownerUrl.password = password;
  runtime.pathname = "/" + name;
  const owner = new pg.Pool({ connectionString: ownerUrl.href, max: 1 });
  try {
    const names = await migrateClassroom(owner);
    assert.equal(names.length, 11);
    assert.deepEqual(await migrateClassroom(owner), names);
    console.log("Local non-superuser migration 001–011 and repeat passed.");
  } finally {
    await owner.end();
  }
  supervisor.pathname = "/" + name;

  const child = spawn(process.execPath, ["tests/performance/classroom.ts"], {
    windowsHide: true,
    stdio: "inherit",
    env: {
      ...process.env,
      NODE_ENV: "test",
      CLASSROOM_DATABASE_URL: runtime.href,
      CLASSROOM_MIGRATION_URL: supervisor.href,
      CLASSROOM_MEDIA_DRIVER: "disabled",
      CLASSROOM_AI_PROVIDER: "off",
    },
  });
  const [code] = await once(child, "exit");
  process.exitCode = code ?? 1;
} finally {
  assert(
    /^lessonboard_s12_[a-f0-9]{12}$/.test(name) &&
      /^s12_owner_[a-f0-9]{12}$/.test(role),
  );
  if (createdDb) await root.query(`DROP DATABASE ${name}`);
  if (createdRole) await root.query(`DROP ROLE ${role}`);
  await root.end();
}
