import test from "node:test";
import assert from "node:assert/strict";
import { readiness } from "../../scripts/check-readiness.mjs";
test("429 HTML observes Retry-After and requires the ready payload", async () => {
  let calls = 0;
  const result = await readiness(
    "example.invalid",
    async () =>
      calls++
        ? Response.json({ status: "ready" })
        : new Response("busy", {
            status: 429,
            headers: { "retry-after": "15" },
          }),
    async (ms: number) => assert.ok(ms >= 15000),
  );
  assert.deepEqual(result.history, ["429 non-JSON", "200 JSON"]);
  assert.ok(result.ready);
});
test("long cooldown, HTML success and incorrect status fail closed", async () => {
  for (const r of [
    new Response("busy", { status: 429, headers: { "retry-after": "95" } }),
    new Response("ok"),
    Response.json({ status: "unavailable" }),
  ])
    assert.equal(
      (
        await readiness(
          "example.invalid",
          async () => r,
          async () => assert.fail(),
        )
      ).ready,
      false,
    );
});
