import type { FastifyInstance, FastifyRequest } from "fastify";
import type { Pool } from "pg";
import { cookieHash } from "../auth/sessions.ts";
import type { MediaStore } from "../media/store.ts";
import { uuid } from "../rooms/model.ts";
import { authorizeParticipation } from "../rooms/participation-auth.ts";
import type { ParticipationActor } from "../rooms/participation-auth.ts";
import { transaction } from "../rooms/store.ts";
import type { AiProvider } from "./provider.ts";
import type { TutorProviderStatus } from "../../src/modules/classroom/tutor-types.ts";
import { providerState, safeFailure, dispatchTutor } from "./tutor-dispatch.ts";
import { providerFor, tutorCommand } from "./tutor-commands.ts";
import { parseTutorCommand, reject } from "./tutor-model.ts";
import { teacherView, studentView } from "./tutor-store.ts";

type Dependencies = {
  pool: Pool;
  origin: string;
  provider?: AiProvider;
  mediaStore?: MediaStore;
};
export function registerTutorRoutes(app: FastifyInstance, ctx: Dependencies) {
  const { pool, origin, provider } = ctx;
  let status: TutorProviderStatus = provider
    ? provider.id === "fixture"
      ? "READY"
      : "UNAVAILABLE"
    : "UNCONFIGURED";
  let lastCheck = 0;
  const rate = (kind: "teacher" | "participant", max: number) => ({
    config: {
      rateLimit: {
        max,
        timeWindow: "1 minute",
        keyGenerator: (request: FastifyRequest) =>
          cookieHash(request, origin, kind) ?? request.ip,
      },
    },
  });
  const teacherPath = "/api/classroom/rooms/:id/tutor",
    studentPath = "/api/classroom/participant/tutor";
  const project = async (
    request: FastifyRequest,
    roomId?: string,
    expected?: ParticipationActor,
  ) =>
    transaction(
      pool,
      async (db) => {
        const actor = await authorizeParticipation(db, request, origin, {
          roomId,
        });
        if (
          expected &&
          (actor.roomId !== expected.roomId || actor.id !== expected.id)
        )
          return reject(404);
        if (actor.kind === "teacher")
          return {
            csrfToken: actor.csrfToken,
            tutor: await teacherView(db, actor, provider, status),
          };
        if (actor.kind !== "participant") return reject(401);
        return {
          csrfToken: actor.csrfToken,
          tutor: await studentView(
            db,
            { ...actor, kind: "participant" },
            provider,
          ),
        };
      },
      true,
    );
  app.get<{ Params: { id: string } }>(
    teacherPath,
    rate("teacher", 120),
    (request) => project(request, uuid(request.params.id)),
  );
  app.get(studentPath, rate("participant", 120), (request) => project(request));
  for (const teacher of [true, false]) {
    app.post<{ Params: { id: string } }>(
      (teacher ? teacherPath : studentPath) + "/commands",
      rate(teacher ? "teacher" : "participant", 45),
      async (request) => {
        const roomId = teacher ? uuid(request.params.id) : undefined,
          key = uuid(request.headers["idempotency-key"]);
        const command = teacher
          ? parseTutorCommand(request.body, true)
          : parseTutorCommand(request.body, false);
        if (command.type === "checkProvider") {
          await transaction(
            pool,
            (db) =>
              authorizeParticipation(db, request, origin, {
                roomId,
                mutation: true,
              }),
            true,
          );
          const p = providerFor(ctx, command.providerId, command.model);
          if (Date.now() - lastCheck > 15_000 && status !== "CHECKING") {
            lastCheck = Date.now();
            status = "CHECKING";
            try {
              await p.check?.(AbortSignal.timeout(5000));
              status = "READY";
            } catch (error) {
              status = providerState(safeFailure(error));
            }
          }
          return project(request, roomId);
        }
        const { actor, receipt, dispatch } = await transaction(
          pool,
          async (db) => {
            const actor = await authorizeParticipation(db, request, origin, {
              roomId,
              mutation: true,
            });
            return {
              actor,
              ...(await tutorCommand(db, actor, key, command, ctx)),
            };
          },
        );
        if (dispatch && provider) {
          const failure = await dispatchTutor(
            { ...ctx, provider },
            actor,
            dispatch,
          );
          if (failure !== "cancelled") status = providerState(failure);
        }
        return { ...(await project(request, roomId, actor)), receipt };
      },
    );
  }
}
