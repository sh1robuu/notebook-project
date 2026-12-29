import type { Values } from "../../modules/science/types.ts";
const constants = [
  ["Tốc độ ánh sáng trong chân không", "c", "299 792 458", "m/s", "3,00 × 10⁸"],
  ["Điện tích nguyên tố", "e", "1,602 176 634 × 10⁻¹⁹", "C", "1,60 × 10⁻¹⁹"],
  ["Hằng số Planck", "h", "6,626 070 15 × 10⁻³⁴", "J·s", "6,63 × 10⁻³⁴"],
  ["Hằng số Boltzmann", "k", "1,380 649 × 10⁻²³", "J/K", "1,38 × 10⁻²³"],
  ["Hằng số Avogadro", "Nₐ", "6,022 140 76 × 10²³", "mol⁻¹", "6,02 × 10²³"],
  ["Hằng số khí mol", "R", "8,314 462 618…", "J/(mol·K)", "8,31"],
];
export const constantValues = Object.fromEntries(
  constants.map((_, i) => ["row" + i, 1]),
);
export function References({
  p,
  set,
}: {
  p: Values;
  set: (p: Values) => void;
}) {
  return (
    <>
      <svg
        viewBox="0 0 800 450"
        data-scene=""
        fontFamily="Google Sans, sans-serif"
        fontSize="17"
        fill="#183d49"
        role="img"
        aria-label="Hằng số vật lí"
      >
        <rect width="800" height="450" fill="#f4f8fb" />
        {[
          ["Đại lượng", "Kí hiệu", "SI", "Đơn vị", "Làm tròn"],
          ...constants.filter((_, i) => p["row" + i]),
        ].map((row, i) => (
          <g key={i} transform={"translate(0 " + i * 52 + ")"}>
            <rect
              x="10"
              y="8"
              width="780"
              height="50"
              rx="5"
              fill={i === 0 ? "#136962" : i % 2 ? "#fff" : "#e1efed"}
            />
            {row.map((s, j) => (
              <text
                key={j}
                fill={i === 0 ? "white" : "#143644"}
                x={[20, 262, 334, 536, 640][j]}
                y="39"
                fontWeight={i === 0 || j === 1 ? 700 : 400}
              >
                {s}
              </text>
            ))}
          </g>
        ))}
        <text x="21" y="403">
          NIST · CODATA 2022 · Các giá trị SI chính xác, R hiển thị 10 chữ số có
          nghĩa.
        </text>
        <text x="21" y="430">
          Cột làm tròn dùng 3 chữ số có nghĩa.
        </text>
      </svg>
      <div className="sc-flex">
        {constants.map(([label], i) => (
          <label key={label}>
            <input
              type="checkbox"
              checked={!!p["row" + i]}
              disabled={
                !!p["row" + i] && Object.values(p).filter(Boolean).length === 1
              }
              onChange={(e) => set({ ...p, ["row" + i]: +e.target.checked })}
            />
            {label}
          </label>
        ))}
      </div>
      <a
        href="https://physics.nist.gov/cuu/Constants/Table/allascii.txt"
        target="_blank"
        rel="noreferrer"
      >
        Nguồn · NIST, CODATA 2022
      </a>
    </>
  );
}
