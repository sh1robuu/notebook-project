import type { CriterionScore, RubricVersion } from "../../../modules/classroom/assessment-types.ts";

export const reviewStates = { assigned: "Đã giao", pending: "Chờ duyệt", approved: "Đã công bố", changes: "Cần sửa", rejected: "Đã từ chối", revoked: "Đã thu hồi" };
export const rubricLabel = (version: RubricVersion) => `${version.title} · bản ${version.version}`;

export function CriterionFields({ rubric, values, change }: { rubric: RubricVersion; values: Record<string, string>; change: (id: string, value: string) => void }) {
  return <fieldset><legend>Điểm từng tiêu chí · {rubricLabel(rubric)}</legend>
    {rubric.criteria.map((criterion) => <label key={criterion.id}>
      {criterion.name} (tối đa {criterion.maxPoints})
      {criterion.description && <span className="classroom-muted">{criterion.description}</span>}
      <input type="number" inputMode="decimal" min={0} max={criterion.maxPoints} step="0.01" required value={values[criterion.id] ?? ""} onChange={(event) => change(criterion.id, event.target.value)} />
    </label>)}
  </fieldset>;
}
export function initialScores(scores: CriterionScore[]) { return Object.fromEntries(scores.map(({ criterionId, points }) => [criterionId, String(points)])); }
export function criterionScores(rubric: RubricVersion, values: Record<string, string>) { return rubric.criteria.map(({ id }) => ({ criterionId: id, points: Number(values[id]) })); }
