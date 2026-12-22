import writeExcelFile, { type Row } from "write-excel-file/node";
import type { PoolClient } from "pg";
import type {
  CriterionScore,
  RubricCriterion,
} from "../../src/modules/classroom/assessment-types.ts";
import type { ParticipationActor } from "../rooms/participation-auth.ts";
import { missingAssessment } from "./model.ts";

type Cell = string | number | null;
export const workbookMime =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Explicit cell types keep participant-controlled strings inert in Excel. */
function workbook(rows: Cell[][]) {
  const data: Row[] = rows.map((row) =>
    row.map((value) => {
      if (value === null) return null;
      if (typeof value === "number") {
        if (!Number.isFinite(value)) throw new Error("Non-finite grade total.");
        return { type: Number, value, format: "0.##" };
      }
      // Replace malformed Unicode, which is not legal XML. The maintained writer
      // handles XML escaping and literal Excel escape sequences itself.
      return {
        type: String,
        value: Buffer.from(value, "utf8").toString("utf8"),
        format: "@",
      };
    }),
  );
  return writeExcelFile(data, { sheet: "Điểm và nhận xét" }).toBuffer();
}

type ReportRow = {
  id: string;
  display_name: string;
  group_name: string | null;
  task_title: string;
  version: number;
  rubric_title: string;
  criteria: RubricCriterion[];
  scores: CriterionScore[] | null;
  total: string | null;
  max_points: string | null;
  comment: string | null;
  released: boolean | null;
  approved: number;
  assigned: number;
};
export async function gradeWorkbook(db: PoolClient, actor: ParticipationActor) {
  if (actor.kind !== "teacher" || actor.roomState === "archived")
    return missingAssessment();
  const { rows } = await db.query<ReportRow>(
    `SELECT p.id,p.display_name,p.group_name,t.title AS task_title,v.version,v.title AS rubric_title,v.criteria,
    g.scores,g.total,g.max_points,g.comment,g.released,
    (SELECT count(*)::int FROM public.classroom_assessment_reviews r WHERE r.room_id=p.room_id AND r.product_id=p.id AND r.state='approved') AS approved,
    (SELECT count(*)::int FROM public.classroom_assessment_reviews r WHERE r.room_id=p.room_id AND r.product_id=p.id AND r.state NOT IN ('revoked','rejected')) AS assigned
    FROM public.classroom_products p JOIN public.classroom_tasks t ON t.room_id=p.room_id AND t.id=p.task_id
    JOIN public.classroom_assessment_task_rubrics a ON a.room_id=t.room_id AND a.task_id=t.id
    LEFT JOIN public.classroom_assessment_grades g ON g.room_id=p.room_id AND g.product_id=p.id
    JOIN public.classroom_assessment_versions v ON v.room_id=a.room_id AND v.id=coalesce(g.version_id,a.version_id)
    WHERE p.room_id=$1 AND p.removed_at IS NULL ORDER BY t.published_at,t.id,p.accepted_at,p.id LIMIT 600`,
    [actor.roomId],
  );
  const columns: Cell[] = [
    "Học sinh",
    "Nhóm",
    "Bài tập",
    "Mã bài nộp",
    "Bộ tiêu chí",
    "Phiên bản",
    "Tiêu chí 1",
    "Điểm 1",
    "Tiêu chí 2",
    "Điểm 2",
    "Tiêu chí 3",
    "Điểm 3",
    "Tiêu chí 4",
    "Điểm 4",
    "Tiêu chí 5",
    "Điểm 5",
    "Tổng điểm",
    "Điểm tối đa",
    "Trạng thái",
    "Nhận xét giáo viên",
    "Nhận xét đã duyệt",
    "Lượt nhận xét",
  ];
  return workbook([
    columns,
    ...rows.map((row) => {
      const items = new Map(row.scores?.map((s) => [s.criterionId, s.points]));
      const marks = Array.from({ length: 5 }, (_, i) => {
        const c = row.criteria[i];
        return c ? [c.name, items.get(c.id) ?? null] : [null, null];
      }).flat();
      return [
        row.display_name,
        row.group_name,
        row.task_title,
        row.id,
        row.rubric_title,
        row.version,
        ...marks,
        row.total === null ? null : Number(row.total),
        row.max_points === null ? null : Number(row.max_points),
        row.total === null
          ? "Chưa chấm"
          : row.released
            ? "Đã công bố"
            : "Chờ công bố",
        row.comment,
        row.approved,
        row.assigned,
      ];
    }),
  ]);
}
