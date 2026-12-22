import type {
  Prediction,
  PredictionTally,
} from "../../modules/classroom/prediction-types.ts";
export function PredictionCounts({
  prediction,
  tally,
}: {
  prediction: Prediction;
  tally: PredictionTally[];
}) {
  const total = tally.reduce((sum, item) => sum + item.total, 0);
  return (
    <div className="prediction-counts" aria-label="Tổng hợp dự đoán">
      <table>
        <thead>
          <tr>
            <th>Lựa chọn</th>
            <th>Điện thoại</th>
            <th>Đếm trực tiếp</th>
            <th>Tổng</th>
          </tr>
        </thead>
        <tbody>
          {prediction.options.map((option) => {
            const item = tally.find((item) => item.optionId === option.id);
            return (
              <tr key={option.id}>
                <th scope="row">{option.text}</th>
                <td>{item?.online ?? 0}</td>
                <td>{item?.manual ?? 0}</td>
                <td>{item?.total ?? 0}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p>Tổng {total} · Số đếm trực tiếp do giáo viên nhập.</p>
    </div>
  );
}
