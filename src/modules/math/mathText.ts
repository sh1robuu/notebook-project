// Stored v1 figures include English diagnostics in their integrity checks.
const explanations: Record<string, string> = {
  "The curve is outside the visible vertical bounds.":
    "Đường cong nằm ngoài phạm vi trục tung.",
  "Powers must be defined over the real numbers.":
    "Lũy thừa phải xác định trên tập số thực.",
  "Tangent excludes odd multiples of a quarter turn.":
    "Góc phải khác các bội lẻ của π/2.",
  "Roots need a positive integer degree and a real result.":
    "Bậc căn phải nguyên dương và kết quả phải là số thực.",
  "Exact rational coefficients, real roots with multiplicity, and leading terms for limits.":
    "Dùng hệ số hữu tỉ, nghiệm thực kèm bội và số hạng bậc cao nhất để tính giới hạn.",
  "The derivative is zero everywhere on the domain. There are no isolated turning points.":
    "Đạo hàm luôn bằng 0. Không có cực trị cô lập.",
  "A stationary point with the same derivative sign on both sides is not a turning point.":
    "Điểm dừng có đạo hàm cùng dấu ở hai phía không phải điểm cực trị.",
  "Constant function on its real domain.": "Hàm hằng trên tập xác định.",
  "Exact slopes of the two affine pieces and continuity at their common endpoint.":
    "Dùng hệ số góc của hai nhánh và tính liên tục tại điểm chung.",
  "At the minimum the one-sided slopes differ, so the derivative is undefined.":
    "Đạo hàm trái và phải khác nhau tại điểm cực tiểu nên đạo hàm không xác định.",
  "Exact affine domain and derivative sign, with analytic endpoint limits.":
    "Xét tập xác định, dấu đạo hàm và giới hạn tại biên.",
  "The endpoint belongs to the domain. Its one-sided slope is infinite, so it is listed separately from interior critical points.":
    "Điểm biên thuộc tập xác định và có độ dốc vô hạn về một phía nên được liệt kê riêng.",
  "Gaps mark possible discontinuities or boundaries the sampler could not resolve.":
    "Khoảng trống có thể là điểm gián đoạn hoặc biên chưa xác định được.",
  "Some detail could not be drawn at this scale. Zoom in to inspect it.":
    "Phóng to để xem các chi tiết chưa vẽ được ở tỷ lệ này.",
};
export function mathText(value: string) {
  return Object.hasOwn(explanations, value)
    ? explanations[value]
    : value
        .replace(/^Vertical asymptote( at)? /, "Tiệm cận đứng ")
        .replace(/^Horizontal asymptote /, "Tiệm cận ngang ")
        .replace(/^Oblique asymptote /, "Tiệm cận xiên ")
        .replace(/^Removable discontinuity at /, "Gián đoạn có thể khử tại ")
        .replaceAll(" for x ", " khi x ");
}
