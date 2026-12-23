import type { Model } from "../types.ts";
import {
  choice,
  field,
  graph,
  read as r,
  motionState,
  slope,
  oscillation,
  wave,
  gasState,
  rad,
} from "./state.ts";
import { projectile, ramp, springScene, pendulumScene } from "./mechanics.ts";
import { stringScene, piston } from "./laboratory.ts";
const g = field("g", "Gia tốc trọng trường", "m/s²", 1, 15, 0.01, 9.81),
  mass = field("mass", "Khối lượng", "kg", 0.1, 5, 0.1, 1);
const motion: Model = {
  id: "motion",
  group: "Cơ học",
  title: "Chuyển động",
  objective: "So sánh quỹ đạo, vận tốc (xanh) và gia tốc (đỏ).",
  assumptions:
    "Bỏ qua lực cản. Khi hãm, kết thúc ở lúc dừng hoặc sau 6 giây. Vận tốc tại mặt đất là giá trị ngay trước va chạm. Góc chỉ dùng cho ném xiên, Hãm yêu cầu a âm. Chế độ biến đổi đều cho phép đổi chiều.",
  formula: "x = x₀ + v₀ₓt + aₓt²/2 · y = h + v₀ᵧt − gt²/2 (khi bay)",
  fields: [
    choice(
      "mode",
      "Kiểu chuyển động",
      [
        "Thẳng đều",
        "Biến đổi đều",
        "Rơi tự do",
        "Ném ngang",
        "Ném xiên",
        "Hãm đến khi dừng",
      ],
      4,
    ),
    field("speed", "Tốc độ đầu (trừ rơi tự do)", "m/s", 0, 50, 0.1, 20),
    field("angle", "Góc ném", "°", 0, 90, 1, 45),
    field("height", "Độ cao ban đầu", "m", 0, 50, 0.1, 5),
    field("x0", "Hoành độ đầu", "m", -50, 50, 0.1, 0),
    field("a", "Gia tốc ngang", "m/s²", -10, 10, 0.1, 2),
    g,
  ],
  validate: (p) =>
    p.mode === 5 && (p.a >= 0 || !p.speed)
      ? "Chọn tốc độ đầu dương và gia tốc âm để hãm."
      : p.mode >= 2 && p.mode <= 4 && !motionState(p).end
        ? "Chọn độ cao lớn hơn 0 để vật có thời gian bay."
        : undefined,
  duration: (p) => motionState(p).end,
  scene: projectile,
  solve(p, t) {
    const { at, end, airborne, ax, ay } = motionState(p),
      s = at(t);
    return {
      readings: [
        r("t", s.t, "s"),
        r("x", s.x, "m"),
        r("y", s.y, "m"),
        r("vₓ", s.vx, "m/s"),
        r("vᵧ", s.vy, "m/s"),
        r("aₓ", ax, "m/s²"),
        r("aᵧ", ay, "m/s²"),
        ...(airborne
          ? [
              r("Độ cao cực đại", at(at(0).vy / p.g).y, "m"),
              r("Thời gian bay", end, "s"),
              r("Tầm xa", at(end).x - p.x0, "m"),
            ]
          : [
              r(
                p.mode === 1 ? "Độ dịch chuyển" : "Quãng đường",
                s.x - p.x0,
                "m",
              ),
            ]),
      ],
      graph: graph(airborne ? "y (m)" : "x (m)", end, s.t, (u) =>
        airborne ? at(u).y : at(u).x,
      ),
    };
  },
};
const incline: Model = {
  id: "incline",
  title: "Mặt phẳng nghiêng",
  group: "Cơ học",
  objective: "Tìm lực kéo để vật đứng yên hoặc trượt.",
  assumptions:
    "Thả từ nghỉ, chiều dương lên dốc. Trọng lực đỏ, phản lực xanh lục, lực kéo xanh lam, ma sát đen. Đường trượt tối đa 4 m.",
  formula: "ma = F − mg sin α + f · N = mg cos α · |fₛ| ≤ μₛN · |fₖ| = μₖN",
  fields: [
    field("angle", "Góc nghiêng", "°", 0, 65, 1, 25),
    mass,
    field("force", "Lực kéo lên dốc", "N", 0, 60, 0.1, 0),
    field("muS", "Ma sát nghỉ μₛ", "", 0, 1, 0.01, 0.4),
    field("muK", "Ma sát trượt μₖ", "", 0, 1, 0.01, 0.25),
    g,
  ],
  validate: (p) => (p.muK > p.muS ? "Mô hình yêu cầu μₖ ≤ μₛ." : undefined),
  duration: (p) => slope(p).end,
  scene: ramp,
  solve(p, t) {
    const s = slope(p);
    return {
      readings: [
        r(
          "Trạng thái",
          s.rest ? "Đứng yên" : s.a > 0 ? "Trượt lên" : "Trượt xuống",
        ),
        r("P", s.weight, "N"),
        r("P∥", -s.parallel, "N"),
        r("P⊥", -s.normal, "N"),
        r("N", s.normal, "N"),
        r("f", s.friction, "N"),
        r("a", s.a, "m/s²"),
        r("s", s.at(t), "m"),
        r("v", s.a * t, "m/s"),
      ],
      graph: graph("s (m)", s.end, t, s.at),
    };
  },
};
function oscillator(pend: boolean): Model {
  return {
    id: pend ? "pendulum" : "spring",
    group: "Dao động",
    title: pend ? "Con lắc đơn" : "Con lắc lò xo",
    objective: pend
      ? "Thay đổi chiều dài dây để xem chu kỳ con lắc thay đổi ra sao."
      : "Khảo sát chu kỳ dao động khi thay đổi khối lượng và độ cứng của lò xo.",
    assumptions: pend
      ? "Góc nhỏ ≤ 12°, sai số chu kỳ dưới 0,3%. Không ma sát."
      : "Lực cản tuyến tính, β = b/(2m) < ω₀. Vận tốc xanh, gia tốc đỏ.",
    formula: pend
      ? "θ = θ₀ cos(√(g/ℓ)t)"
      : "x″ + 2βx′ + (k/m)x = 0 · T = 2π/√(k/m − β²)",
    fields: pend
      ? [
          field("length", "Chiều dài", "m", 0.2, 4, 0.1, 1),
          field("angle", "Góc đầu", "°", 1, 12, 1, 12),
          g,
        ]
      : [
          mass,
          field("k", "Độ cứng", "N/m", 2, 60, 0.5, 10),
          field("amplitude", "Biên độ đầu", "m", 0.05, 1, 0.05, 0.8),
          field("damping", "Hệ số β", "s⁻¹", 0, 0.5, 0.01, 0),
        ],
    scene: pend ? pendulumScene : springScene,
    duration: (p) => 4 * oscillation(p, pend).period,
    solve(p, t) {
      const { period, at, A } = oscillation(p, pend),
        s = at(t);
      return {
        readings: [
          r("T", period, "s"),
          r("f", 1 / period, "Hz"),
          r("Biên độ đầu", pend ? A / rad : A, pend ? "°" : "m"),
          r(pend ? "θ" : "x", pend ? s.x / rad : s.x, pend ? "°" : "m"),
          r(pend ? "ω" : "v", s.v, pend ? "rad/s" : "m/s"),
          r(pend ? "α" : "a", s.a, pend ? "rad/s²" : "m/s²"),
        ],
        graph: graph(
          pend ? "θ (°)" : "x (m)",
          4 * period,
          t,
          (u) => at(u).x / (pend ? rad : 1),
        ),
      };
    },
  };
}
function waves(standing: boolean): Model {
  return {
    id: standing ? "standing" : "traveling",
    group: "Sóng",
    title: standing ? "Sóng dừng" : "Sóng truyền",
    objective: standing
      ? "Quan sát vị trí các nút và bụng sóng khi đổi bậc dao động."
      : "Theo dõi điểm màu cam khi sóng truyền dọc theo dây.",
    assumptions: standing
      ? "Nút đỏ, bụng xanh. Đầu trái cố định. Tốc độ sóng thành phần thay đổi theo tần số ở cùng bậc."
      : "Sóng truyền theo chiều +x. Độ lệch pha so với x = 0 là kx. Trục đứng phóng đại.",
    formula: standing
      ? "y = A sin(kx) cos(2πft + φ) · k = 2π/λ · λ = 2L/n (cố định) hoặc 4L/(2n−1) (tự do)"
      : "y = A sin(2πx/λ − 2πft + φ) · v = λf",
    fields: [
      field("amplitude", "Biên độ", "m", 0.05, 1, 0.05, 0.75),
      field("frequency", "Tần số", "Hz", 0.1, 4, 0.1, 0.5),
      ...(standing
        ? [
            choice("boundary", "Đầu phải", ["Cố định", "Tự do"]),
            field("mode", "Bậc n", "", 1, 8, 1, 3),
            choice("markers", "Nút và bụng", ["Ẩn", "Hiện"], 1),
          ]
        : [field("wavelength", "Bước sóng", "m", 1, 12, 0.1, 4)]),
      field("phase", "Pha đầu", "°", -180, 180, 1, 0),
      field("probe", "Vị trí đo", "m", 0, 12, 0.1, 2),
    ],
    duration: (p) => 4 / p.frequency,
    scene: (p) => stringScene({ ...p, length: 12 }, standing),
    solve(p, t) {
      const s = wave({ ...p, length: 12 }, standing),
        y = (u: number) => s.at(p.probe, u);
      return {
        readings: [
          r("λ", s.wavelength, "m"),
          r("v", s.speed, "m/s"),
          r("y", y(t), "m"),
          ...(standing
            ? [r("Số nút", s.nodes.length), r("Số bụng", s.peaks.length)]
            : [r("Δφ", s.k * p.probe, "rad")]),
        ],
        graph: graph("y (m)", 4 / p.frequency, t, y),
      };
    },
  };
}
const gas: Model = {
  id: "gas",
  group: "Nhiệt học",
  title: "Khí lý tưởng",
  objective: "Thay đổi thể tích hoặc nhiệt độ và đọc trạng thái cân bằng.",
  assumptions:
    "Hạt chỉ minh họa. Đẳng áp dùng p để tính V. Các chế độ khác dùng V để tính p. Dung tích xi lanh 5–50 L.",
  formula: "pV = nRT · R ≈ 8,31446 kPa·L/(mol·K)",
  fields: [
    choice("process", "Quá trình", [
      "Đẳng nhiệt · p(V)",
      "Đẳng áp · V(T)",
      "Đẳng tích · p(T)",
    ]),
    field("volume", "Thể tích", "L", 5, 50, 0.1, 25),
    field("temperature", "Nhiệt độ", "K", 100, 900, 0.01, 300),
    field("pressure", "Áp suất đẳng áp", "kPa", 10, 500, 1, 100),
    field("amount", "Lượng khí", "mol", 0.1, 3, 0.1, 1),
  ],
  validate(p) {
    const { V } = gasState(p);
    if (V < 5 || V > 50)
      return "Thể tích ngoài xi lanh 5–50 L. Chỉnh áp suất hoặc nhiệt độ.";
  },
  duration: () => 15,
  scene: piston,
  solve(p) {
    const { V, P, plot } = gasState(p);
    return {
      readings: [
        r("p", P, "kPa"),
        r("V", V, "L"),
        r("T", p.temperature, "K"),
        r("Nhiệt độ", p.temperature - 273.15, "°C"),
        r("n", p.amount, "mol"),
      ],
      graph: plot,
    };
  },
};
export const dynamics: Model[] = [
  motion,
  incline,
  oscillator(false),
  oscillator(true),
  waves(false),
  waves(true),
  gas,
];
