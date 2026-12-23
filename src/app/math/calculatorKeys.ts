export type Key = {
  label: string;
  action: string;
  name?: string;
  shift?: [string, string, string?];
  alpha?: [string, string];
};
export const functions: Key[] = [
  { label: "OPTN", action: "options", name: "Tùy chọn" },
  { label: "CALC", action: "calculate", name: "Tính với giá trị x" },
  { label: "∫", action: "integral", name: "Tích phân xác định" },
  { label: "𝒙", action: "x", name: "Biến x", shift: ["%", "%", "Phần trăm"] },
  { label: "▭", action: "fraction", name: "Phân số" },
  {
    label: "√",
    action: "sqrt(",
    name: "Căn bậc hai",
    shift: ["³√", "cubeRoot", "Căn bậc ba"],
  },
  {
    label: "𝒙²",
    action: "^2",
    name: "Bình phương",
    shift: ["x³", "^3", "Lập phương"],
  },
  {
    label: "𝒙ⁿ",
    action: "^",
    name: "Lũy thừa",
    shift: ["ⁿ√", "root(", "Căn bậc n"],
  },
  {
    label: "log",
    action: "log(",
    name: "Lôgarit cơ số 10",
    shift: ["10ˣ", "10^(", "Lũy thừa của 10"],
  },
  { label: "ln", action: "ln(", shift: ["eˣ", "exp(", "Hàm mũ"] },
  { label: "(−)", action: "negative", name: "Dấu âm", alpha: ["A", "A"] },
  { label: "° ′ ″", action: "dms", name: "Độ, phút, giây", alpha: ["B", "B"] },
  {
    label: "𝒙⁻¹",
    action: "inverse",
    name: "Nghịch đảo",
    shift: ["x!", "!", "Giai thừa"],
    alpha: ["C", "C"],
  },
  ...["sin", "cos", "tan"].map((fn, i): Key => ({
    label: fn,
    action: fn + "(",
    shift: [fn + "⁻¹", "a" + fn + "(", "a" + fn],
    alpha: ["DEF"[i], "DEF"[i]],
  })),
  {
    label: "STO",
    action: "store",
    name: "Lưu vào bộ nhớ",
    shift: ["RECALL", "recall", "Gọi bộ nhớ"],
  },
  {
    label: "ENG",
    action: "eng",
    name: "Ký hiệu kỹ thuật",
    shift: ["EXP", "exp(", "Hàm mũ"],
  },
  {
    label: "(",
    action: "(",
    shift: ["Abs", "abs(", "Giá trị tuyệt đối"],
    alpha: ["x", "x"],
  },
  { label: ")", action: ")", shift: [";", ";", "Dấu phân cách đối số"] },
  { label: "S⇔D", action: "format", name: "Phân số hoặc thập phân" },
  {
    label: "M+",
    action: "add",
    name: "Cộng vào bộ nhớ",
    shift: ["M−", "subtract", "Trừ khỏi bộ nhớ"],
    alpha: ["M", "M"],
  },
];
export const numbers: Key[] = [
  ...["7", "8", "9"].map(digit),
  { label: "DEL", action: "delete", name: "Xóa ký tự" },
  {
    label: "AC",
    action: "clear",
    name: "Xóa hết",
    shift: ["OFF", "close", "Tắt máy tính"],
  },
  ...["4", "5", "6"].map(digit),
  { label: "×", action: "×", name: "Nhân" },
  { label: "÷", action: "÷", name: "Chia" },
  ...["1", "2", "3"].map(digit),
  { label: "+", action: "+", name: "Cộng" },
  { label: "−", action: "−", name: "Trừ" },
  digit("0"),
  { label: ".", action: ".", name: "Dấu thập phân" },
  {
    label: "×10ˣ",
    action: "e",
    name: "Ký hiệu khoa học",
    shift: ["π", "π", "Pi"],
    alpha: ["e", "euler"],
  },
  {
    label: "Ans",
    action: "answer",
    name: "Kết quả trước",
    shift: ["Ans²", "answerSquare", "Bình phương kết quả trước"],
  },
  { label: "=", action: "equals", name: "Tính" },
];
function digit(label: string): Key {
  return { label, action: label };
}

export function formatResult(
  value: number,
  format: "fraction" | "eng" | "dms" | "decimal",
  fallback: string,
) {
  if (format === "fraction" && !Number.isInteger(value)) {
    for (let d = 2; d <= 1000; d++) {
      const n = Math.round(value * d);
      if (
        n !== 0 &&
        Number.isSafeInteger(n) &&
        Math.abs(n / d - value) <= Math.abs(value) * Number.EPSILON * 3
      )
        return n + "/" + d;
    }
  }
  if (format === "eng" && value !== 0) {
    const exponent = Math.floor(Math.log10(Math.abs(value)) / 3) * 3;
    const [coefficient, exp] = value.toExponential(14).split("e");
    return (
      Number(
        (Number(coefficient) * 10 ** (Number(exp) - exponent)).toPrecision(15),
      ) +
      "×10^" +
      exponent
    );
  }
  if (format === "dms") {
    const millis = Math.round(Math.abs(value) * 3600000);
    if (Number.isSafeInteger(millis))
      return (
        (value < 0 ? "−" : "") +
        Math.floor(millis / 3600000) +
        "° " +
        (Math.floor(millis / 60000) % 60) +
        "′ " +
        (millis % 60000) / 1000 +
        "″"
      );
  }
  return fallback;
}
