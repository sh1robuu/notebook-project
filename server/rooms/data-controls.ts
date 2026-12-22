import type { FastifyInstance, FastifyRequest } from "fastify";
import type { Pool, PoolClient } from "pg";
import { assertMutation, authenticateTeacher } from "../auth/index.ts";
import { cookieHash } from "../auth/sessions.ts";
import { digest, RoomError, uuid } from "./model.ts";
import { expiredSession, missingRoom, setScope, transaction } from "./store.ts";
import type {
  ClassroomData,
  ClassroomDataCommand,
  ClassroomPrivacy,
} from "../../src/modules/classroom/data-controls-types.ts";
export { classroomDisplayName } from "./display-name.ts";

const privacyModes = new Set<ClassroomPrivacy>([
  "full",
  "short",
  "group",
  "alias",
]);
const retentionDays = 30;
function invalid(): never {
  throw new RoomError(
    400,
    "invalid_data_command",
    "Kiểm tra thông tin quyền riêng tư hoặc xác nhận xóa phòng.",
  );
}
function conflict(code: string, message: string): never {
  throw new RoomError(409, code, message);
}
export function parseDataCommand(value: unknown): ClassroomDataCommand {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return invalid();
  const o = value as Record<string, unknown>;
  if (
    o.type === "settings" &&
    Object.keys(o).length === 4 &&
    Number.isSafeInteger(o.expectedRevision) &&
    Number(o.expectedRevision) >= 0 &&
    privacyModes.has(o.privacy as ClassroomPrivacy) &&
    Array.isArray(o.sourceTaskIds) &&
    o.sourceTaskIds.length <= 100
  ) {
    const sourceTaskIds = o.sourceTaskIds.map(uuid);
    if (new Set(sourceTaskIds).size !== sourceTaskIds.length) return invalid();
    return {
      type: o.type,
      expectedRevision: Number(o.expectedRevision),
      privacy: o.privacy as ClassroomPrivacy,
      sourceTaskIds,
    };
  }
  if (
    o.type === "delete" &&
    Object.keys(o).length === 2 &&
    typeof o.confirmTitle === "string" &&
    o.confirmTitle.trim() &&
    o.confirmTitle.length <= 120
  )
    return { type: o.type, confirmTitle: o.confirmTitle.trim() };
  return invalid();
}

type DataRow = {
  title: string;
  state: string;
  s12_privacy: ClassroomPrivacy;
  s12_data_revision: number;
  s12_deletion_requested_at: Date | null;
};
async function controlRow(
  db: PoolClient,
  room: string,
  owner: string,
  lock = false,
) {
  return (
    await db.query<DataRow>(
      `SELECT title,state,s12_privacy,s12_data_revision,s12_deletion_requested_at
    FROM public.classroom_rooms WHERE id=$1 AND owner_id=$2${lock ? " FOR UPDATE" : ""}`,
      [room, owner],
    )
  ).rows[0];
}
async function dataView(
  db: PoolClient,
  room: string,
  owner: string,
): Promise<ClassroomData> {
  const deletion = (
    await db.query<{ completed_at: Date | null }>(
      "SELECT completed_at FROM public.classroom_room_deletions WHERE room_id=$1 AND owner_id=$2",
      [room, owner],
    )
  ).rows[0];
  if (deletion)
    return {
      state: deletion.completed_at ? "deleted" : "deleting",
      privacy: "full",
      sourceTaskIds: [],
      revision: 0,
      cleanup: deletion.completed_at ? "complete" : "pending",
      retentionDays,
    };
  const row = await controlRow(db, room, owner);
  if (!row) return missingRoom();
  const { rows } = await db.query<{ id: string }>(
    "SELECT id FROM public.classroom_tasks WHERE room_id=$1 AND sources_required ORDER BY id",
    [room],
  );
  return {
    state:
      row.state === "ended" || row.state === "archived" ? "ended" : "active",
    privacy: row.s12_privacy,
    sourceTaskIds: rows.map(({ id }) => id),
    revision: row.s12_data_revision,
    cleanup: "none",
    retentionDays,
  };
}

export function registerDataControlRoutes(
  app: FastifyInstance,
  { pool, origin }: { pool: Pool; origin: string },
) {
  const base = "/api/classroom/rooms/:id/data";
  const limit = {
    config: {
      rateLimit: {
        max: 40,
        timeWindow: "1 minute",
        keyGenerator: (r: FastifyRequest) =>
          cookieHash(r, origin, "teacher") ?? r.ip,
      },
    },
  };
  async function actor(
    db: PoolClient,
    request: FastifyRequest,
    room: string,
    mutation = false,
  ) {
    const session = await authenticateTeacher(db, request, origin);
    if (!session) return expiredSession();
    if (session.entitlement !== "active")
      throw new RoomError(
        403,
        "entitlement_required",
        "Tài khoản chưa có quyền quản lý lớp.",
      );
    if (mutation) assertMutation(request, origin, session.csrfToken);
    await setScope(db, { actor: "teacher", actorId: session.id, roomId: room });
    return session;
  }
  app.get<{ Params: { id: string } }>(base, limit, async (request) => {
    const room = uuid(request.params.id);
    return transaction(
      pool,
      async (db) => ({
        data: await dataView(db, room, (await actor(db, request, room)).id),
      }),
      true,
    );
  });
  app.post<{ Params: { id: string } }>(
    base + "/commands",
    limit,
    async (request) => {
      const room = uuid(request.params.id),
        key = uuid(request.headers["idempotency-key"]),
        command = parseDataCommand(request.body);
      return transaction(pool, async (db) => {
        const session = await actor(db, request, room, true),
          row = await controlRow(db, room, session.id, true);
        // A request may have waited for the room lock after its session was revoked.
        await actor(db, request, room, true);
        if (command.type === "delete") {
          const receipt = (
            await db.query<{ request_key: string }>(
              "SELECT request_key FROM public.classroom_room_deletions WHERE room_id=$1 AND owner_id=$2",
              [room, session.id],
            )
          ).rows[0];
          if (receipt)
            return {
              data: await dataView(db, room, session.id),
              receipt: { id: receipt.request_key },
            };
          if (!row) return missingRoom();
          if (command.confirmTitle !== row.title)
            return conflict(
              "confirm_title",
              "Nhập đúng tên phòng trước khi yêu cầu xóa.",
            );
          await db.query(
            "INSERT INTO public.classroom_room_deletions(room_id,owner_id,request_key) VALUES($1,$2,$3)",
            [room, session.id, key],
          );
          await db.query(
            "UPDATE public.classroom_rooms SET state='archived',s12_deletion_requested_at=clock_timestamp(),s12_data_revision=s12_data_revision+1,revision=revision+1,updated_at=clock_timestamp() WHERE id=$1",
            [room],
          );
          return {
            data: await dataView(db, room, session.id),
            receipt: { id: key },
          };
        }
        if (!row || row.s12_deletion_requested_at) return missingRoom();
        if (row.state === "ended" || row.state === "archived")
          return conflict("room_closed", "Phòng đã kết thúc.");
        const requestHash = digest(JSON.stringify(["s12-data", command]));
        const prior = (
          await db.query<{ request_hash: string }>(
            `SELECT request_hash FROM public.classroom_participation_receipts
        WHERE room_id=$1 AND actor_kind='teacher' AND actor_id=$2 AND key=$3`,
            [room, session.id, key],
          )
        ).rows[0];
        if (prior) {
          if (prior.request_hash !== requestHash)
            return conflict(
              "idempotency_conflict",
              "Mã gửi đã được dùng cho thao tác khác.",
            );
          return {
            data: await dataView(db, room, session.id),
            receipt: { id: key },
          };
        }
        if (row.s12_data_revision !== command.expectedRevision)
          return conflict(
            "data_changed",
            "Cài đặt đã thay đổi. Hãy tải lại trước khi lưu.",
          );
        const {
          rows: [tasks],
        } = await db.query<{ count: number }>(
          "SELECT count(*)::int AS count FROM public.classroom_tasks WHERE room_id=$1 AND id=ANY($2::uuid[])",
          [room, command.sourceTaskIds],
        );
        if (tasks.count !== command.sourceTaskIds.length) return invalid();
        await db.query(
          `UPDATE public.classroom_tasks SET sources_required=id=ANY($2::uuid[]),revision=revision+1,updated_at=clock_timestamp()
        WHERE room_id=$1 AND sources_required IS DISTINCT FROM (id=ANY($2::uuid[]))`,
          [room, command.sourceTaskIds],
        );
        const {
          rows: [next],
        } = await db.query<{ revision: number }>(
          "UPDATE public.classroom_rooms SET s12_privacy=$2,s12_data_revision=s12_data_revision+1,revision=revision+1,updated_at=clock_timestamp() WHERE id=$1 RETURNING revision",
          [room, command.privacy],
        );
        await db.query(
          "INSERT INTO public.classroom_room_events(room_id,revision) VALUES($1,$2)",
          [room, next.revision],
        );
        await db.query(
          `INSERT INTO public.classroom_participation_receipts(room_id,actor_kind,actor_id,key,request_hash,revision,resource_id)
        VALUES($1,'teacher',$2,$3,$4,$5,$1)`,
          [room, session.id, key, requestHash, next.revision],
        );
        return {
          data: await dataView(db, room, session.id),
          receipt: { id: key },
        };
      });
    },
  );
  app.post<{ Params: { id: string } }>(
    base + "/heartbeat",
    limit,
    async (request, reply) => {
      const room = uuid(request.params.id);
      await transaction(pool, async (db) => {
        const session = await actor(db, request, room, true),
          row = await controlRow(db, room, session.id);
        if (!row || row.s12_deletion_requested_at) return missingRoom();
        await db.query(
          `UPDATE public.classroom_rooms SET updated_at=clock_timestamp() WHERE id=$1 AND owner_id=$2
        AND state IN ('open','locked') AND updated_at<statement_timestamp()-interval '5 minutes'`,
          [room, session.id],
        );
      });
      return reply.code(204).send();
    },
  );
}
