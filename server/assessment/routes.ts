import type { FastifyInstance, FastifyRequest } from "fastify";
import type { Pool } from "pg";
import { cookieHash } from "../auth/sessions.ts";
import { storedMime } from "../media/image.ts";
import type { MediaStore } from "../media/store.ts";
import { RoomError, uuid } from "../rooms/model.ts";
import { authorizeParticipation } from "../rooms/participation-auth.ts";
import { transaction } from "../rooms/store.ts";
import { executeAssessment } from "./commands.ts";
import {
  missingAssessment,
  parseStudentAssessment,
  parseTeacherAssessment,
} from "./model.ts";
import {
  reviewAttachment,
  studentAssessment,
  teacherAssessment,
} from "./store.ts";
import { gradeWorkbook, workbookMime } from "./xlsx.ts";

export function registerAssessmentRoutes(
  app: FastifyInstance,
  { pool, origin, media }: { pool: Pool; origin: string; media?: MediaStore },
) {
  const teacher = "/api/classroom/rooms/:id/assessment",
    student = "/api/classroom/participant/assessment";
  const rate = (role: "teacher" | "participant", max: number) => ({
    config: {
      rateLimit: {
        max,
        timeWindow: "1 minute",
        keyGenerator: (request: FastifyRequest) =>
          cookieHash(request, origin, role) ?? request.ip,
      },
    },
  });
  app.get<{ Params: { id: string } }>(
    teacher,
    rate("teacher", 180),
    async (request) =>
      transaction(
        pool,
        async (db) => {
          const actor = await authorizeParticipation(db, request, origin, {
            roomId: uuid(request.params.id),
          });
          return { assessment: await teacherAssessment(db, actor) };
        },
        true,
      ),
  );
  app.post<{ Params: { id: string } }>(
    teacher + "/commands",
    { ...rate("teacher", 90), bodyLimit: 16_000 },
    async (request) => {
      const command = parseTeacherAssessment(request.body),
        key = uuid(request.headers["idempotency-key"]);
      return transaction(pool, async (db) => {
        const actor = await authorizeParticipation(db, request, origin, {
          roomId: uuid(request.params.id),
          mutation: true,
        });
        const receipt = await executeAssessment(db, actor, key, command);
        return { receipt, assessment: await teacherAssessment(db, actor) };
      });
    },
  );
  app.get(student, rate("participant", 180), async (request) =>
    transaction(
      pool,
      async (db) => {
        const actor = await authorizeParticipation(db, request, origin, {});
        return {
          assessment: await studentAssessment(db, actor),
          csrfToken: actor.csrfToken,
        };
      },
      true,
    ),
  );
  app.post(
    student + "/commands",
    { ...rate("participant", 60), bodyLimit: 8_000 },
    async (request) => {
      const command = parseStudentAssessment(request.body),
        key = uuid(request.headers["idempotency-key"]);
      return transaction(pool, async (db) => {
        const actor = await authorizeParticipation(db, request, origin, {
          mutation: true,
        });
        const receipt = await executeAssessment(db, actor, key, command);
        return { receipt, assessment: await studentAssessment(db, actor) };
      });
    },
  );
  app.get<{ Params: { id: string } }>(
    teacher + "/export",
    rate("teacher", 10),
    async (request, reply) => {
      const bytes = await transaction(
        pool,
        async (db) =>
          gradeWorkbook(
            db,
            await authorizeParticipation(db, request, origin, {
              roomId: uuid(request.params.id),
            }),
          ),
        true,
      );
      return reply
        .type(workbookMime)
        .header(
          "Content-Disposition",
          'attachment; filename="noteboard-grades.xlsx"',
        )
        .header("Cache-Control", "private, no-store")
        .send(bytes);
    },
  );
  app.get<{
    Params: { assignmentId: string; mediaId: string };
    Querystring: { variant?: string };
  }>(
    student + "/reviews/:assignmentId/media/:mediaId",
    rate("participant", 240),
    async (request, reply) => {
      const id = uuid(request.params.assignmentId),
        mediaId = uuid(request.params.mediaId),
        variant = request.query.variant ?? "image";
      if (variant !== "image" && variant !== "thumbnail")
        throw new RoomError(
          400,
          "invalid_media_request",
          "Chọn ảnh hoặc ảnh thu nhỏ.",
        );
      const authorized = () =>
        transaction(
          pool,
          async (db) =>
            reviewAttachment(
              db,
              await authorizeParticipation(db, request, origin, {}),
              id,
              mediaId,
            ),
          true,
        );
      const row = await authorized();
      if (!media) return missingAssessment();
      const key = variant === "image" ? row.object_key : row.thumbnail_key;
      const expected =
        variant === "image" ? row.image_bytes : row.thumbnail_bytes;
      let object;
      try {
        object = await media.open(key);
      } catch {
        throw new RoomError(
          503,
          "media_unavailable",
          "Ảnh chưa mở được. Thử lại sau.",
        );
      }
      if (object?.mime !== storedMime || object.bytes !== expected) {
        object?.body.destroy();
        throw new RoomError(
          503,
          "media_unavailable",
          "Ảnh chưa mở được. Thử lại sau.",
        );
      }
      // Storage access can outlive a concurrent revoke; reauthorize before sending.
      try {
        const current = await authorized();
        if (
          (variant === "image" ? current.object_key : current.thumbnail_key) !==
          key
        )
          return missingAssessment();
      } catch (error) {
        object.body.destroy();
        throw error;
      }
      return reply
        .type(storedMime)
        .header("Content-Length", object.bytes)
        .header("Cache-Control", "private, no-store")
        .send(object.body);
    },
  );
}
