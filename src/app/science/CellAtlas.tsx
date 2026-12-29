import type { Values } from "../../modules/science/types.ts";
import { CellPlate } from "./CellPlate.tsx";
import "./cell-atlas.css";
type Part = [
  name: string,
  detail: string,
  x: number,
  y: number,
  left: boolean,
  labelY: number,
];
function parts(plant: boolean): Part[] {
  return [
    [
      "Màng tế bào",
      "Kiểm soát các chất đi vào và ra khỏi tế bào.",
      plant ? 258 : 281,
      plant ? 167 : 175,
      true,
      151,
    ],
    [
      "Nhân",
      "Chứa phần lớn vật chất di truyền của tế bào.",
      plant ? 319 : 432,
      plant ? 277 : 260,
      true,
      273,
    ],
    [
      "Tế bào chất",
      "Nằm giữa màng tế bào và nhân, chứa các bào quan và là nơi diễn ra nhiều phản ứng hóa học.",
      plant ? 316 : 392,
      plant ? 413 : 418,
      true,
      417,
    ],
    [
      "Ti thể",
      "Tạo phần lớn ATP cho tế bào trong quá trình hô hấp hiếu khí.",
      plant ? 712 : 655,
      plant ? 345 : 372,
      false,
      355,
    ],
    [
      "Bộ máy Golgi",
      "Biến đổi, phân loại và đóng gói các sản phẩm của tế bào.",
      plant ? 594 : 655,
      plant ? 458 : 196,
      false,
      plant ? 458 : 168,
    ],
    ...(plant
      ? ([
          [
            "Thành tế bào",
            "Lớp bao cứng bên ngoài màng, giàu cellulose, giúp nâng đỡ và bảo vệ tế bào.",
            302,
            56,
            true,
            56,
          ],
          [
            "Lục lạp",
            "Chứa diệp lục và là nơi diễn ra quang hợp ở tế bào lá.",
            600,
            104,
            false,
            83,
          ],
          [
            "Không bào",
            "Khoang lớn chứa dịch, giúp duy trì sức trương của tế bào thực vật.",
            574,
            252,
            false,
            252,
          ],
        ] as Part[])
      : []),
  ];
}
export function CellAtlas({
  p,
  set,
}: {
  p: Values;
  set: (next: Values) => void;
}) {
  const plant = p.plant === 1,
    items = parts(plant),
    title = plant ? "Tế bào lá cây" : "Tế bào động vật";
  const hidden = (i: number) => Boolean(p.mask & (1 << i));
  const pick = (index: number) => set({ ...p, index });
  const flip = (index: number) =>
    set({ ...p, index, mask: p.mask ^ (1 << index) });
  const [name, description] = items[p.index];
  return (
    <div className="cell-atlas">
      <div className="cell-controls">
        {["Động vật", "Thực vật"].map((label, i) => (
          <button
            key={label}
            aria-pressed={p.plant === i}
            onClick={() => {
              if (p.plant !== i) set({ ...p, plant: i, index: 1, mask: 0 });
            }}
          >
            {label}
          </button>
        ))}
        <button
          onClick={() =>
            set({ ...p, mask: p.mask ? 0 : (1 << items.length) - 1 })
          }
        >
          {p.mask ? "Hiện tất cả tên" : "Ẩn tất cả tên"}
        </button>
      </div>
      <div className="cell-content">
        <div>
          <svg
            data-scene=""
            viewBox="0 0 1024 576"
            role="img"
            aria-label={title}
            fontFamily="Google Sans, sans-serif"
          >
            <rect width="1024" height="576" fill="white" />
            <CellPlate plant={plant} />
            {items.map(([label, , x, y, left, ly], i) => {
              const color = p.index === i ? "#bc1936" : "#31445b",
                tx = left ? 211 : 813;
              return (
                <g
                  key={label}
                  onClick={() => pick(i)}
                  style={{ cursor: "pointer" }}
                >
                  <path
                    d={`M${tx} ${ly} H${left ? 226 : 798} L${x} ${y}`}
                    fill="none"
                    stroke={color}
                    strokeWidth={2}
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r={p.index === i ? 9 : 6}
                    fill={color}
                    stroke="white"
                    strokeWidth="2"
                  />
                  <rect
                    x={left ? 4 : 812}
                    y={ly - 24}
                    width="208"
                    height="48"
                    rx="12"
                    fill={p.index === i ? "#ffeaee" : "#f2f6fa"}
                  />
                  <text
                    x={left ? 108 : 916}
                    textAnchor="middle"
                    y={ly + 7}
                    fill={color}
                    fontWeight="600"
                    className="cell-full-name"
                    fontSize="20"
                  >
                    {i + 1}. {hidden(i) ? "…" : label}
                  </text>
                  <text
                    className="cell-index"
                    display="none"
                    x={left ? 108 : 916}
                    textAnchor="middle"
                    y={ly + 16}
                    fontWeight="700"
                    fill={color}
                    fontSize="46"
                  >
                    {i + 1}
                  </text>
                </g>
              );
            })}
          </svg>
          <p>{title} · Sơ đồ minh họa, không theo tỉ lệ thực.</p>
        </div>
        <div className="cell-notes">
          <strong>Chọn số trên hình</strong>
          <div className="cell-numbers">
            {items.map(([label], i) => (
              <button
                key={i}
                aria-pressed={p.index === i}
                aria-label={
                  "Vị trí " + (i + 1) + (hidden(i) ? "" : " · " + label)
                }
                onClick={() => pick(i)}
              >
                {i + 1}
                <span className="cell-key">
                  {hidden(i) ? " · …" : " · " + label}
                </span>
              </button>
            ))}
          </div>
          <div aria-live="polite">
            <h3>
              {p.index + 1}. {hidden(p.index) ? "Đây là bộ phận nào?" : name}
            </h3>
            <p>
              {hidden(p.index)
                ? "Hãy thử nêu tên và chức năng của bộ phận được đánh dấu."
                : description}
            </p>
          </div>
          <button onClick={() => flip(p.index)}>
            {hidden(p.index) ? "Hiện đáp án" : "Ẩn tên này"}
          </button>
        </div>
      </div>
    </div>
  );
}
