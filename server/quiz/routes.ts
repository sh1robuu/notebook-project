import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { cookieHash } from "../auth/sessions.ts";
import { uuid } from "../rooms/model.ts";
import { transaction } from "../rooms/store.ts";
import { authorizeParticipation } from "../rooms/participation-auth.ts";
import { parseQuiz, parsePrediction } from "./model.ts";
import { activityCommand } from "./commands.ts";
import {
  teacherQuizView,
  studentQuizView,
  teacherPredictionView,
  studentPredictionView,
} from "./store.ts";
export function registerQuizRoutes(
  app: FastifyInstance,
  { pool, origin }: { pool: Pool; origin: string },
) {
  const teacherLimit = {
    max: 600,
    timeWindow: "1 minute",
    keyGenerator: (request: Parameters<typeof cookieHash>[0]) =>
      cookieHash(request, origin, "teacher") ?? request.ip,
  };
  const studentLimit = {
    max: 600,
    timeWindow: "1 minute",
    keyGenerator: (request: Parameters<typeof cookieHash>[0]) =>
      cookieHash(request, origin, "participant") ?? request.ip,
  };
  for (const kind of ["quiz", "prediction"] as const) {
    app.get<{ Params: { id: string } }>(
      `/api/classroom/rooms/:id/${kind}`,
      { config: { rateLimit: teacherLimit } },
      async (request) =>
        transaction(
          pool,
          async (db) => {
            const actor = await authorizeParticipation(db, request, origin, {
              roomId: uuid(request.params.id),
            });
            return {
              [kind]:
                kind === "quiz"
                  ? await teacherQuizView(db, actor)
                  : await teacherPredictionView(db, actor),
            };
          },
          true,
        ),
    );
    app.post<{ Params: { id: string } }>(
      `/api/classroom/rooms/:id/${kind}/commands`,
      { bodyLimit: 2_100_000, config: { rateLimit: teacherLimit } },
      async (request) => {
        const roomId = uuid(request.params.id),
          key = uuid(request.headers["idempotency-key"]);
        const command =
          kind === "quiz"
            ? parseQuiz(request.body, true)
            : parsePrediction(request.body, true);
        return transaction(pool, async (db) => {
          const actor = await authorizeParticipation(db, request, origin, {
            roomId,
            mutation: true,
          });
          const receipt = await activityCommand(db, actor, key, kind, command);
          return {
            receipt,
            [kind]:
              kind === "quiz"
                ? await teacherQuizView(db, actor)
                : await teacherPredictionView(db, actor),
          };
        });
      },
    );
    app.get(
      `/api/classroom/participant/${kind}`,
      { config: { rateLimit: studentLimit } },
      async (request) =>
        transaction(
          pool,
          async (db) => {
            const actor = await authorizeParticipation(db, request, origin, {});
            return {
              csrfToken: actor.csrfToken,
              [kind]:
                kind === "quiz"
                  ? await studentQuizView(db, actor)
                  : await studentPredictionView(db, actor),
            };
          },
          true,
        ),
    );
    app.post(
      `/api/classroom/participant/${kind}/commands`,
      { config: { rateLimit: studentLimit } },
      async (request) => {
        const key = uuid(request.headers["idempotency-key"]),
          command =
            kind === "quiz"
              ? parseQuiz(request.body, false)
              : parsePrediction(request.body, false);
        return transaction(pool, async (db) => {
          const actor = await authorizeParticipation(db, request, origin, {
            mutation: true,
          });
          const receipt = await activityCommand(db, actor, key, kind, command);
          return {
            receipt,
            [kind]:
              kind === "quiz"
                ? await studentQuizView(db, actor)
                : await studentPredictionView(db, actor),
          };
        });
      },
    );
  }
}
