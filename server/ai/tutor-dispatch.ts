import { randomUUID } from "node:crypto";
import { digest } from "../rooms/model.ts";
import type { Pool, PoolClient } from "pg";
import sharp from "sharp";
import type { MediaStore } from "../media/store.ts";
import type { ParticipationActor } from "../rooms/participation-auth.ts";
import { roomRow, setScope, transaction } from "../rooms/store.ts";
import type { AiProvider, AiRequest } from "./provider.ts";
import { validateSuggestion } from "./tutor-model.ts";
import { activity, audience, bySession, job, limits } from "./tutor-store.ts";
import {
  eventReceipt,
  isOpen,
  lockRoom,
  recheckActor,
} from "./tutor-commands.ts";
import type { Dispatch } from "./tutor-commands.ts";
import type {
  TutorProviderStatus,
  TutorSuggestion,
  TutorUsage,
} from "../../src/modules/classroom/tutor-types.ts";

type Runtime = { pool: Pool; provider: AiProvider; mediaStore?: MediaStore };
const failures = new Set([
  "unavailable",
  "rate_limited",
  "timeout",
  "cancelled",
  "invalid_output",
  "refused",
  "input_limit",
]);
export function safeFailure(error: unknown): string {
  const code =
    error && typeof error === "object" && "code" in error
      ? error.code
      : undefined;
  return typeof code === "string" && failures.has(code) ? code : "unavailable";
}
export function providerState(failure: string | null): TutorProviderStatus {
  return failure === null
    ? "READY"
    : failure === "rate_limited"
      ? "RATE_LIMITED"
      : "UNAVAILABLE";
}
function fail(code: string): never {
  throw Object.assign(
    new Error("Tutor provider did not return an accepted result."),
    { code },
  );
}
function checkedUsage(u: TutorUsage): TutorUsage {
  const valid = (n: unknown, max: number) =>
    typeof n === "number" && Number.isSafeInteger(n) && n >= 0 && n <= max
      ? n
      : null;
  return {
    inputTokens: valid(u?.inputTokens, 2_000_000_000),
    outputTokens: valid(u?.outputTokens, 2_000_000_000),
    estimatedMicrousd: valid(u?.estimatedMicrousd, Number.MAX_SAFE_INTEGER),
  };
}

async function allowed(
  db: PoolClient,
  actor: ParticipationActor,
  id: string,
  provider: AiProvider,
  lock = false,
) {
  if (actor.kind === "capture") return null;
  await setScope(db, {
    actor: actor.kind,
    actorId: actor.id,
    roomId: actor.roomId,
  });
  const room = await roomRow(db, actor.roomId);
  if (!room || !isOpen(room.state)) return null;
  const serialized = lock ? await lockRoom(db, room.id) : null;
  if (lock && (!serialized || !isOpen(serialized.state))) return null;
  if (!(await recheckActor(db, actor))) return null;
  await setScope(db, {
    actor: "teacher",
    actorId: room.owner_id,
    roomId: room.id,
  });
  const row = await job(db, room.id, id);
  if (
    !row ||
    row.state !== "RUNNING" ||
    row.provider_id !== provider.id ||
    row.model !== provider.model
  )
    return null;
  if (row.activity_id && row.session_id) {
    const a = await activity(db, room.id, row.activity_id),
      s = await bySession(db, room.id, row.session_id);
    if (
      !a?.enabled ||
      !s ||
      s.status !== "ACTIVE" ||
      s.revision !== row.session_revision ||
      s.question_index !== row.question_index ||
      actor.kind !== "participant" ||
      row.participant_id !== actor.id
    )
      return null;
    const member = await audience(
      db,
      { ...actor, kind: "participant" },
      a.definition.mode,
    );
    if (s.participant_id !== member.person || s.group_id !== member.group)
      return null;
  }
  return { room, row, serialized };
}
async function imageRequest(
  store: MediaStore | undefined,
  data: { key: string; bytes: number },
  signal: AbortSignal,
): Promise<AiRequest> {
  signal.throwIfAborted();
  if (!store || data.bytes > 2_000_000) return fail("input_limit");
  const object = await store.open(data.key);
  if (!object || object.mime !== "image/jpeg" || object.bytes !== data.bytes) {
    object?.body.destroy();
    return fail("unavailable");
  }
  if (signal.aborted) {
    object.body.destroy();
    signal.throwIfAborted();
  }
  const pieces: Buffer[] = [];
  let size = 0;
  const abort = () => object.body.destroy();
  signal.addEventListener("abort", abort, { once: true });
  try {
    for await (const chunk of object.body) {
      signal.throwIfAborted();
      if (!Buffer.isBuffer(chunk)) return fail("unavailable");
      size += chunk.length;
      if (size > data.bytes) return fail("input_limit");
      pieces.push(chunk);
    }
    if (size !== data.bytes) return fail("unavailable");
    // Strip metadata again and send only a bounded downscale of the selected image.
    const bytes = await sharp(Buffer.concat(pieces, size), {
      limitInputPixels: 5_000_000,
    })
      .timeout({ seconds: 3 })
      .resize({
        width: 1400,
        height: 1400,
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality: 80 })
      .toBuffer();
    signal.throwIfAborted();
    if (!bytes.length || bytes.length > 400_000) return fail("input_limit");
    return { kind: "transcribe", image: { mime: "image/jpeg", bytes } };
  } finally {
    signal.removeEventListener("abort", abort);
    object.body.destroy();
  }
}

// Only the original committing request may dispatch. No restart/resume retries:
// an expired reservation might already have consumed vendor quota.
export async function dispatchTutor(
  runtime: Runtime,
  actor: ParticipationActor,
  dispatch: Dispatch,
) {
  const { pool, provider, mediaStore } = runtime;
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort("timeout"),
    limits.timeout * 1000,
  );
  timeout.unref();
  let poll: NodeJS.Timeout | undefined,
    stopped = false;
  const verify = () =>
    transaction(pool, (db) => allowed(db, actor, dispatch.id, provider), true);
  function monitor() {
    if (stopped || controller.signal.aborted) return;
    poll = setTimeout(() => {
      void verify().then(
        (value) => {
          if (stopped) return;
          if (!value || value.row.expired)
            controller.abort(value?.row.expired ? "timeout" : "cancelled");
          else monitor();
        },
        () => {
          if (!stopped) controller.abort("unavailable");
        },
      );
    }, 900);
    poll.unref();
  }
  let result: TutorSuggestion | null = null;
  let failure: string | null = null;
  let usage: TutorUsage = {
    inputTokens: null,
    outputTokens: null,
    estimatedMicrousd: null,
  };
  try {
    const initial = await verify();
    if (!initial) return "cancelled";
    if (initial.row.expired) return "timeout";
    monitor();
    const request =
      "request" in dispatch
        ? dispatch.request
        : await imageRequest(mediaStore, dispatch.image, controller.signal);
    const fresh = await verify();
    if (!fresh || fresh.row.expired)
      return fresh?.row.expired ? "timeout" : "cancelled";
    controller.signal.throwIfAborted();
    const generated = await Promise.race([
      provider.generate(request, controller.signal),
      new Promise<never>((_resolve, reject) =>
        controller.signal.addEventListener(
          "abort",
          () => reject(new Error("Tutor dispatch stopped.")),
          { once: true },
        ),
      ),
    ]);
    usage = checkedUsage(generated.usage);
    try {
      result = validateSuggestion(initial.row.kind, generated.result);
    } catch {
      failure = "invalid_output";
    }
  } catch (error) {
    failure = controller.signal.aborted
      ? String(controller.signal.reason)
      : safeFailure(error);
  } finally {
    stopped = true;
    clearTimeout(timeout);
    if (poll) clearTimeout(poll);
  }
  await transaction(pool, async (db) => {
    const target = await allowed(db, actor, dispatch.id, provider, true);
    if (!target?.serialized) return;
    const { room, row, serialized } = target;
    if (row.expired) {
      result = null;
      failure = "timeout";
    }
    const state = result
      ? "COMPLETED"
      : failure === "timeout"
        ? "EXPIRED"
        : failure === "cancelled"
          ? "CANCELLED"
          : "FAILED";
    await db.query(
      `UPDATE classroom_tutor_jobs SET state=$3,result=$4,failure=$5,input_tokens=$6,output_tokens=$7,estimated_microusd=$8,revision=revision+1,finished_at=clock_timestamp() WHERE room_id=$1 AND id=$2 AND state='RUNNING'`,
      [
        room.id,
        row.id,
        state,
        result,
        failure,
        usage.inputTokens,
        usage.outputTokens,
        usage.estimatedMicrousd,
      ],
    );
    const teacherActor = {
      kind: "teacher" as const,
      roomId: room.id,
      id: room.owner_id,
      csrfToken: "",
    };
    await eventReceipt(
      db,
      teacherActor,
      randomUUID(),
      serialized,
      row.id,
      digest("S12 tutor settlement"),
    );
  });
  return failure;
}
