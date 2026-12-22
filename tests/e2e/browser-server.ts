import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { resolve } from "node:path";
import pg from "pg";
import { buildClassroomApp } from "../../server/app.ts";
import { loadClassroomConfig } from "../../server/config.ts";
import { migrateClassroom } from "../../server/migrations.ts";
import { LocalMediaStore } from "../../server/media/store.ts";
import { createFixtureAiProvider } from "../../server/ai/provider.ts";
import {
  startOidcFixture,
  fixtureClientId,
  fixtureClientSecret,
} from "../s09/oidc-fixture.ts";

const origin = "http://127.0.0.1:5277";
const requireLoopback = (name: string) => {
  const url = new URL(process.env[name]!);
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.pathname, "/lessonboard_s09");
  return url;
};
const adminUrl = requireLoopback("CLASSROOM_MIGRATION_URL");
const appUrl = requireLoopback("CLASSROOM_DATABASE_URL");
const admin = new pg.Pool({ connectionString: adminUrl.href, max: 1 });
const name = "lessonboard_s12_browser_" + randomBytes(6).toString("hex");
assert(/^lessonboard_s12_browser_[a-f0-9]{12}$/.test(name));
await admin.query(`CREATE DATABASE ${name}`);
adminUrl.pathname = appUrl.pathname = "/" + name;
const owner = new pg.Pool({ connectionString: adminUrl.href, max: 2 });
const pool = new pg.Pool({ connectionString: appUrl.href, max: 12 });
const provider = await startOidcFixture(
  origin + "/api/classroom/auth/google/callback",
);
const root = resolve("tmp"),
  media = await mkdtemp(resolve(root, "s12-browser-media-"));
let app: Awaited<ReturnType<typeof buildClassroomApp>> | undefined;
let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  await app?.close();
  await provider.close();
  await pool.end();
  await owner.end();
  await admin.query(`DROP DATABASE ${name} WITH (FORCE)`);
  await admin.end();
  assert(media.startsWith(root + "\\") || media.startsWith(root + "/"));
  await rm(media, { recursive: true, force: true });
}
process.once("SIGINT", () => void close());
process.once("SIGTERM", () => void close());
try {
  await migrateClassroom(owner);
  app = await buildClassroomApp(
    {
      ...loadClassroomConfig({
        ...process.env,
        NODE_ENV: "test",
        CLASSROOM_ORIGIN: origin,
        CLASSROOM_S10_ENABLED: "true",
        CLASSROOM_S11_ENABLED: "true",
        CLASSROOM_S12_ENABLED: "true",
        CLASSROOM_SERVE_DIST: "false",
        CLASSROOM_GOOGLE_CLIENT_ID: fixtureClientId,
        CLASSROOM_GOOGLE_CLIENT_SECRET: fixtureClientSecret,
      }),
      s12Enabled: true,
    },
    {
      pool,
      oidcConfiguration: provider.configuration,
      mediaStore: new LocalMediaStore(media),
      aiProvider: createFixtureAiProvider(),
    },
  );
  app.post<{ Body: { subject: string } }>("/test/oidc", async (request) => {
    provider.select(request.body.subject);
    return { ready: true };
  });
  app.post<{ Body: { subject: string } }>("/test/entitle", async (request) => {
    await owner.query(
      "UPDATE classroom_users SET entitlement='active' WHERE provider_subject=$1",
      [request.body.subject],
    );
    return { ready: true };
  });
  await app.listen({ host: "127.0.0.1", port: 8797 });
} catch (error) {
  await close();
  throw error;
}
