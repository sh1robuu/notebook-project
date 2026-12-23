import {
  circuitSummary,
  dcNumber,
  type CircuitResult,
} from "../../modules/science/circuit.ts";
import { symbols } from "../../modules/science/diagram.ts";
import "./CircuitResults.css";

export default function CircuitResults({
  result,
  select,
}: {
  result: CircuitResult;
  select: (id: number) => void;
}) {
  return (
    <section className="dc-results" aria-label="Kết quả mạch một chiều">
      <div role="status">
        <strong>{circuitSummary(result)}</strong>
        {"branches" in result && result.message && <p>{result.message}</p>}
      </div>
      {"branches" in result && result.branches.length > 0 && (
        <>
          <table aria-label="Số đo từng nhánh">
            <thead>
              <tr>
                <th>Linh kiện</th>
                <th>U (V)</th>
                <th>I (A)</th>
              </tr>
            </thead>
            <tbody>
              {result.branches.map(({ part: p, voltage, current }) => (
                <tr key={p.id}>
                  <th scope="row">
                    <button
                      type="button"
                      aria-label={`Chỉnh sửa ${p.label || symbols[p.kind][0]} · linh kiện ${p.id}`}
                      onClick={() => select(p.id)}
                    >
                      {p.label || `${symbols[p.kind][0]} ${p.id}`}
                    </button>
                  </th>
                  <td>
                    {voltage === null ? "—" : dcNumber(Math.abs(voltage))}
                  </td>
                  <td>
                    {current === null ? "—" : dcNumber(Math.abs(current))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <small>Bảng hiển thị độ lớn. Chọn tên linh kiện để chỉnh sửa.</small>
        </>
      )}
      <small>
        DC lý tưởng · I = U / R. Ampe kế mắc nối tiếp, vôn kế mắc song song. Dây
        giao nhau chỉ nối điện khi dùng chung chân hoặc nút nối.
      </small>
    </section>
  );
}
