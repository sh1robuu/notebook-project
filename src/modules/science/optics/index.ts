import type { Field, Model, Values } from "../types.ts";
import { boundaryScene, lensScene } from "./rays.ts";
import { electricScene, magneticScene } from "./fields.ts";
import { handScene } from "./hand.ts";
import {
  direction,
  electricAt,
  interfaceRay,
  magneticAt,
  motor,
  sources,
  thinLens,
} from "./physics.ts";

const field = (
  key: string,
  label: string,
  unit: string,
  min: number,
  max: number,
  step: number,
  initial: number,
): Field => ({ key, label, unit, min, max, step, initial });
const select = (
  key: string,
  label: string,
  options: string[],
  initial = 0,
): Field => ({
  ...field(key, label, "", 0, options.length - 1, 1, initial),
  options,
});
const read = (label: string, value: number | string, unit = "") => ({
  label,
  value,
  unit,
});
const signed = (n: number, axis: string) => (n > 0 ? "+" : "−") + axis;
const current = field("current", "Cường độ I", "A", 0.1, 10, 0.1, 2);
const reverse = select("reverse", "Chiều dòng điện", ["Thuận", "Đảo chiều"]);
const radius = field("radius", "Khoảng đo r từ trục / tâm", "m", 1, 3, 0.1, 2);
const group = "Điện từ học";

function diagram(model: Omit<Model, "duration">): Model {
  return {
    ...model,
    duration: () => 0,
    validate(p: Values) {
      for (const f of model.fields) {
        const x = p[f.key];
        if (
          !Number.isFinite(x) ||
          x < f.min ||
          x > f.max ||
          (f.options && !Number.isInteger(x))
        )
          return `${f.label} phải nằm trong khoảng ${f.min} đến ${f.max} ${f.unit}.`;
      }
      return model.validate?.(p);
    },
  };
}

export const optics: Model[] = [
  diagram({
    id: "refraction",
    title: "Phản xạ và khúc xạ",
    group: "Quang học",
    objective: "Thay đổi góc tới để tìm điều kiện phản xạ toàn phần.",
    assumptions:
      "Góc đo từ pháp tuyến N. Mặt phân cách phẳng, hai môi trường trong suốt, đồng nhất. Bỏ qua cường độ và phân cực. Gương lí tưởng chỉ phản xạ.",
    formula: "i′ = i · n₁ sin i = n₂ sin r · i₍gh₎ = arcsin(n₂/n₁) khi n₁ > n₂",
    fields: [
      select("mirror", "Mặt phân cách", ["Hai môi trường", "Gương phẳng"]),
      field("angle", "Góc tới i", "°", 0, 89, 1, 45),
      field("n1", "Chiết suất n₁", "", 1, 2.5, 0.01, 1),
      field("n2", "Chiết suất n₂", "", 1, 2.5, 0.01, 1.5),
    ],
    solve(p) {
      const { reflected, transmitted, total, critical } = interfaceRay(p);
      const readings = [
        read("Góc tới", p.angle, "°"),
        reflected === null
          ? read("Tia phản xạ", "Không có")
          : read("Góc phản xạ", reflected, "°"),
      ];
      if (!p.mirror) {
        if (transmitted !== null)
          readings.push(read("Góc khúc xạ", transmitted, "°"));
        if (critical !== null)
          readings.push(read("Góc giới hạn", critical, "°"));
        readings.push(
          read(
            "Hiện tượng",
            total
              ? "Phản xạ toàn phần"
              : transmitted === 90
                ? "Tia khúc xạ sát mặt phân cách"
                : p.n1 === p.n2 || !p.angle
                  ? "Truyền thẳng"
                  : "Khúc xạ",
          ),
        );
      }
      return { readings };
    },
    scene: boundaryScene,
  }),
  diagram({
    id: "lens",
    title: "Thấu kính mỏng",
    group: "Quang học",
    objective: "So sánh ảnh thật và ảnh ảo khi di chuyển vật qua tiêu điểm F.",
    assumptions:
      "Tia sáng đi từ trái sang phải, gần trục. Vật thật d > 0. Hội tụ f > 0, phân kì f < 0. Ảnh thật ở phải d′ > 0, ảnh ảo ở trái d′ < 0. Nét đứt chỉ phần kéo dài. Hình dạng kính minh họa.",
    formula: "1/f = 1/d + 1/d′ · k = h′/h = −d′/d",
    fields: [
      select("diverging", "Thấu kính", ["Hội tụ", "Phân kì"]),
      field("focal", "Độ lớn tiêu cự |f|", "cm", 5, 30, 1, 10),
      field("distance", "Khoảng vật d", "cm", 4, 60, 1, 25),
      field("height", "Chiều cao vật h", "cm", 1, 8, 0.5, 5),
      field("axis", "Dịch trục trên hình", "", -0.6, 0.6, 0.1, 0),
    ],
    solve(p) {
      const { f, image } = thinLens(p);
      const readings = [
        read("Tiêu cự", f, "cm"),
        read("Vị trí ảnh", image?.x ?? "Ở vô cực", image ? "cm" : ""),
      ];
      if (image)
        readings.push(
          read("Chiều cao h′", image.y, "cm"),
          read("Độ phóng đại k", image.m),
          read(
            "Tính chất",
            image.virtual ? "Ảnh ảo, cùng chiều" : "Ảnh thật, ngược chiều",
          ),
        );
      return { readings };
    },
    scene: lensScene,
  }),
  diagram({
    id: "electric",
    title: "Đường sức điện",
    group,
    objective:
      "Đo vectơ E tại M và xác định chiều đường sức khi đổi dấu điện tích.",
    assumptions:
      "Điện tích điểm trong chân không, cùng độ lớn. Tích phân RK4 theo chiều dài cung, bước 3,5 cm, dừng gần nguồn. Mũi tên chỉ hướng, mật độ đường mang tính minh họa. Hai bản phẳng lí tưởng bỏ qua hiệu ứng mép.",
    formula: "E = Σ k q r / |r|³ · E giữa hai bản = U/d",
    fields: [
      select("mode", "Nguồn", [
        "Một điện tích",
        "Hai điện tích trái dấu",
        "Hai điện tích cùng dấu",
        "Hai bản song song",
      ]),
      select("reverse", "Nguồn đầu / bản trái", ["Dương", "Âm"]),
      field("charge", "Độ lớn |q|", "nC", 1, 10, 0.5, 4),
      field("separation", "Khoảng cách hai nguồn d", "m", 2, 6, 0.2, 4),
      field("x", "Tọa độ x của M", "m", -5, 5, 0.1, 2),
      field("y", "Tọa độ y của M", "m", -2.5, 2.5, 0.1, 1),
      field("voltage", "Điện áp giữa hai bản U", "V", 1, 100, 1, 12),
    ],
    validate(p) {
      if (
        p.mode !== 3 &&
        sources(p).some((c) => Math.hypot(p.x - c.x, p.y) < 0.35)
      )
        return "Điểm đo M quá gần điện tích. Hãy dịch M ra ngoài nguồn.";
    },
    solve(p) {
      const e =
        p.mode === 3
          ? [(direction(p.reverse) * p.voltage) / p.separation, 0]
          : electricAt(sources(p), [p.x, p.y]);
      if (!e)
        return { readings: [read("Điện trường", "Không xác định tại nguồn")] };
      return {
        readings: [
          read("|E|", Math.hypot(...e), "V/m"),
          read("Eₓ", e[0], "V/m"),
          read("Eᵧ", e[1], "V/m"),
        ],
      };
    },
    scene: electricScene,
  }),
  diagram({
    id: "magnetic",
    title: "Đường sức từ",
    group,
    objective:
      "So sánh chiều và độ lớn của B khi đảo dòng điện hoặc đảo cực từ.",
    assumptions:
      "Trong chân không, μ₀ ≈ 4π × 10⁻⁷ H/m. Dây vô hạn dọc z, đo trên +x. Ống dây dài dọc x, chỉ xét bên trong, số vòng vẽ quy ước. Nam châm cầu từ hóa đều, đo ngoài cầu trên +x. Mũi tên chỉ chiều.",
    formula: "Dây B = μ₀I/(2πr) · Ống B = μ₀nI · Trục nam châm B = μ₀2m/(4πr³)",
    fields: [
      select("mode", "Nguồn", ["Dây thẳng", "Ống dây dài", "Nam châm cầu"]),
      select("reverse", "Chiều dòng / cực từ", ["Thuận", "Đảo chiều"]),
      current,
      radius,
      field("density", "Mật độ vòng n", "vòng/m", 100, 400, 20, 200),
      field("moment", "Mômen từ m", "A·m²", 1, 100, 1, 40),
    ],
    solve(p) {
      const b = magneticAt(p);
      return {
        readings: [
          read("|B|", Math.abs(b), "µT"),
          read("Chiều B", signed(b, p.mode === 0 ? "y" : "x")),
          read("Vị trí đo", p.mode === 1 ? "Trong ống" : `x = ${p.radius} m`),
        ],
      };
    },
    scene: magneticScene,
  }),
  diagram({
    id: "hand",
    title: "Quy tắc bàn tay 3D",
    group,
    objective:
      "Đảo chiều dòng điện và đối chiếu các ngón tay với vectơ lực hoặc từ trường.",
    assumptions:
      "Tay trái đón B vào lòng bàn tay, bốn ngón theo I, ngón cái theo lực F. Tay phải nắm dây thẳng dài, ngón cái theo I, bốn ngón theo B. Vectơ chỉ hướng, hệ trục thuận.",
    formula: "Tay trái F = I ℓ × B với ℓ ⟂ B · Tay phải B = μ₀I/(2πr)",
    fields: [
      select("mode", "Quy tắc", ["Bàn tay trái", "Nắm tay phải"]),
      reverse,
      select("flip", "Từ trường ngoài (tay trái)", [
        "Vào lòng tay (−z)",
        "Đảo chiều (+z)",
      ]),
      current,
      field("field", "Từ trường ngoài B", "T", 0.1, 2, 0.1, 0.5),
      field("length", "Đoạn dây ℓ", "m", 0.1, 2, 0.1, 1),
      radius,
      select("vectors", "Vectơ", ["Ẩn", "Hiện"], 1),
      select("axes", "Hệ trục", ["Ẩn", "Hiện"], 1),
    ],
    solve(p) {
      const { i, b, forceX } = motor(p);
      const readings = [read("Chiều I", signed(i, "y"))];
      if (p.mode)
        readings.push(
          read("Chiều B tại +x", signed(-i, "z")),
          read("|B|", Math.abs(magneticAt({ ...p, mode: 0 })), "µT"),
        );
      else
        readings.push(
          read("Chiều B", signed(b, "z")),
          read("Chiều F", signed(forceX, "x")),
          read("|F|", Math.abs(forceX), "N"),
        );
      return { readings };
    },
    scene: handScene,
  }),
];
