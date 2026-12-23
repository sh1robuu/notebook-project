import { useMemo } from "react";
import type { Model } from "../../modules/science/types.ts";
import { fmt } from "../../modules/science/types.ts";
import type { Sample } from "../../modules/science/measurements.ts";
import {
  measurementTable,
  measurementsCsv,
  sampleLimit,
} from "../../modules/science/measurements.ts";

export default function Measurements({
  model,
  samples,
  blocked,
  record,
  restore,
  remove,
}: {
  model: Model;
  samples: Sample[];
  blocked: boolean;
  record: () => void;
  restore: (s: Sample) => void;
  remove: (index: number) => void;
}) {
  const table = useMemo(
    () => measurementTable(model, samples),
    [model, samples],
  );
  function download() {
    const link = document.createElement("a");
    const url = URL.createObjectURL(
      new Blob([measurementsCsv(table)], { type: "text/csv;charset=utf-8" }),
    );
    link.href = url;
    link.download = `noteboard-${model.id}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  return (
    <section className="sc-log" aria-label="Bảng đo">
      <div className="sc-flex">
        <button
          disabled={blocked || samples.length >= sampleLimit}
          onClick={record}
        >
          Ghi số đo
        </button>
        <span role="status">
          {samples.length}/{sampleLimit} lần đo
        </span>
        {samples.length > 0 && <button onClick={download}>Tải CSV</button>}
      </div>
      {samples.length > 0 && (
        <>
          <p>
            Chọn số thứ tự để xem lại điều kiện đo. Dùng “Chèn vào trang” hoặc
            “Cập nhật hình” để lưu bảng đo cùng mô hình.
          </p>
          <div
            className="sc-table"
            tabIndex={0}
            role="region"
            aria-label="Các lần đo"
          >
            <table>
              <thead>
                <tr>
                  <th scope="col">Lần đo</th>
                  {table.headers.map((h) => (
                    <th scope="col" key={h}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, i) => (
                  <tr key={i}>
                    <th scope="row">
                      <button
                        onClick={() => restore(samples[i])}
                        aria-label={`Xem lại lần đo ${i + 1}`}
                      >
                        {i + 1}
                      </button>{" "}
                      <button
                        onClick={() => remove(i)}
                        aria-label={`Xóa lần đo ${i + 1}`}
                      >
                        ×
                      </button>
                    </th>
                    {row.map((v, j) => (
                      <td key={table.headers[j]}>{fmt(v) || "—"}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
