import type { Pool } from "pg";
import { transaction } from "./rooms/store.ts";
import { pruneStoredMedia } from "./media/maintenance.ts";
import type { MediaStore } from "./media/store.ts";

export async function pruneClassroomData(
  pool: Pool,
  options: {
    retentionDays: number;
    apply: boolean;
    roomId?: string;
    mediaStore?: MediaStore;
  },
) {
  if (
    !Number.isSafeInteger(options.retentionDays) ||
    options.retentionDays < 1 ||
    options.retentionDays > 3650
  )
    throw new Error("Classroom retention must be between 1 and 3650 days.");
  if (
    options.roomId !== undefined &&
    !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(options.roomId)
  )
    throw new Error("Classroom room ID is invalid.");
  const { eligibleRooms, mediaSchema, dataSchema, expiredRooms } =
    await transaction(
      pool,
      async (db) => {
        const role = await db.query<{
          permitted: boolean;
          media_schema: boolean;
          data_schema: boolean;
        }>(
          `SELECT rolsuper OR rolbypassrls AS permitted,
         to_regclass('public.classroom_media') IS NOT NULL AS media_schema,
         to_regclass('public.classroom_room_deletions') IS NOT NULL AS data_schema
       FROM pg_roles WHERE rolname = current_user`,
        );
        if (role.rows[0]?.permitted !== true)
          throw new Error(
            "A separate privileged maintenance role is required to inspect forced-RLS retention data.",
          );
        const dataSchema = role.rows[0].data_schema;
        let expiredRooms = 0;
        if (dataSchema && options.apply) {
          const expired = await db.query(
            `WITH stale AS (
        SELECT id FROM public.classroom_rooms WHERE state IN ('open','locked')
          AND updated_at<statement_timestamp()-interval '6 hours'
          AND ($1::uuid IS NULL OR id=$1) ORDER BY updated_at,id LIMIT 100 FOR UPDATE SKIP LOCKED
        ), ended AS (
          UPDATE public.classroom_rooms r SET state='ended',revision=r.revision+1,updated_at=statement_timestamp()
          FROM stale WHERE r.id=stale.id RETURNING r.id,r.revision
        ) INSERT INTO public.classroom_room_events(room_id,revision) SELECT id,revision FROM ended`,
            [options.roomId ?? null],
          );
          expiredRooms = expired.rowCount ?? 0;
        }
        if (dataSchema && options.apply)
          await db.query(
            `WITH stale AS (
      SELECT id FROM public.classroom_rooms WHERE state='ended'
        AND updated_at<statement_timestamp()-($1::int*interval '1 day')
        AND ($2::uuid IS NULL OR id=$2) ORDER BY updated_at,id LIMIT 100 FOR UPDATE SKIP LOCKED
    ) UPDATE public.classroom_rooms r SET state='archived' FROM stale WHERE r.id=stale.id`,
            [options.retentionDays, options.roomId ?? null],
          );
        const eligible = await db.query<{ id: string }>(
          `
      SELECT id FROM public.classroom_rooms
      WHERE ((state='archived' ${dataSchema && !options.apply ? "OR state='ended'" : ""})
        AND updated_at<statement_timestamp()-($1::int*interval '1 day')
        ${dataSchema ? "OR (state='archived' AND s12_deletion_requested_at IS NOT NULL)" : ""})
        AND ($2::uuid IS NULL OR id = $2)
      ORDER BY updated_at, id LIMIT 100
    `,
          [options.retentionDays, options.roomId ?? null],
        );
        return {
          eligibleRooms: eligible.rows.map((row) => row.id),
          mediaSchema: role.rows[0].media_schema,
          dataSchema,
          expiredRooms,
        };
      },
      !options.apply,
    );

  if (!options.apply)
    return {
      eligibleRooms,
      purgeableRooms: eligibleRooms.length,
      purgedRooms: 0,
      deletedMedia: 0,
      deferredMedia: 0,
      expiredRooms,
    };
  const media = mediaSchema
    ? await pruneStoredMedia(pool, {
        archivedRooms: eligibleRooms,
        roomId: options.roomId,
        store: options.mediaStore,
      })
    : { deletedMedia: 0, deferredMedia: 0 };
  const purgedRooms = await transaction(pool, async (db) => {
    const { rows } = await db.query<{ id: string }>(
      `
      SELECT r.id FROM public.classroom_rooms r
      WHERE r.id=ANY($1::uuid[]) AND ((r.state='archived'
        AND r.updated_at<statement_timestamp()-($2::int*interval '1 day'))
        ${dataSchema ? "OR (r.state='archived' AND r.s12_deletion_requested_at IS NOT NULL)" : ""})
        ${
          mediaSchema
            ? `AND NOT EXISTS (
          SELECT 1 FROM public.classroom_media m WHERE m.room_id=r.id AND m.state<>'deleted'
        )`
            : ""
        }
      ORDER BY r.updated_at,r.id FOR UPDATE OF r SKIP LOCKED
    `,
      [eligibleRooms, options.retentionDays],
    );
    const ids = rows.map((row) => row.id);
    if (ids.length) {
      const {
        rows: [quizSchema],
      } = await db.query<{ available: boolean }>(
        "SELECT to_regclass('public.classroom_quiz_drafts') IS NOT NULL AS available",
      );
      if (quizSchema.available) {
        // S11 history has restrictive FKs so ordinary roster/group edits cannot
        // cascade away assessed work. Only this bounded privileged retention path purges it.
        for (const table of [
          "classroom_quiz_grade_audit",
          "classroom_quiz_grades",
          "classroom_quiz_answers",
          "classroom_quiz_attempts",
          "classroom_quiz_sessions",
          "classroom_quiz_version_keys",
          "classroom_quiz_versions",
          "classroom_quiz_drafts",
          "classroom_prediction_results",
          "classroom_prediction_manual",
          "classroom_prediction_votes",
          "classroom_predictions",
        ])
          await db.query(
            "DELETE FROM public." + table + " WHERE room_id=ANY($1::uuid[])",
            [ids],
          );
      }
      if (mediaSchema) {
        // Products and capture grants cascade to the media references and insertion receipts.
        await db.query(
          "DELETE FROM public.classroom_products WHERE room_id=ANY($1::uuid[])",
          [ids],
        );
        await db.query(
          "DELETE FROM public.classroom_capture_grants WHERE room_id=ANY($1::uuid[])",
          [ids],
        );
        await db.query(
          "DELETE FROM public.classroom_media WHERE room_id=ANY($1::uuid[])",
          [ids],
        );
      }
      for (const table of [
        "classroom_participant_sessions",
        "classroom_participants",
        "classroom_groups",
        "classroom_room_command_receipts",
        "classroom_room_events",
        "classroom_room_invitations",
      ]) {
        await db.query(
          "DELETE FROM " + table + " WHERE room_id = ANY($1::uuid[])",
          [ids],
        );
      }
      await db.query("DELETE FROM classroom_rooms WHERE id = ANY($1::uuid[])", [
        ids,
      ]);
      if (dataSchema)
        await db.query(
          `UPDATE public.classroom_room_deletions SET completed_at=clock_timestamp()
        WHERE room_id=ANY($1::uuid[]) AND completed_at IS NULL`,
          [ids],
        );
    }
    await db.query(
      "DELETE FROM classroom_oauth_attempts WHERE expires_at < statement_timestamp()",
    );
    for (const table of [
      "classroom_sessions",
      "classroom_participant_sessions",
    ]) {
      await db.query(
        "DELETE FROM " +
          table +
          " WHERE expires_at < statement_timestamp() - interval '1 day' OR revoked_at < statement_timestamp() - interval '1 day'",
      );
    }
    return ids.length;
  });
  return {
    eligibleRooms,
    purgeableRooms: eligibleRooms.length,
    purgedRooms,
    ...media,
    expiredRooms,
  };
}
