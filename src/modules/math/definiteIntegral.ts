import { evaluateExpression, parseExpression } from "./expression.ts";
import type { AngleMode, MathResult } from "./types.ts";

// Split only the two outer separators. A nested root(x;3) has its own separator.
export function definiteIntegral(
  source: string,
  mode: AngleMode,
): MathResult<number> {
  const syntax = {
    status: "invalid",
    message: "Nhập hàm số, cận dưới và cận trên theo mẫu ∫(x^2;0;1).",
  } as const;
  if (source.length > 1024 || !source.endsWith(")")) return syntax;
  const parts: string[] = [];
  let start = 2,
    depth = 0;
  for (let i = start; i < source.length - 1; i++) {
    if (source[i] === "(") depth++;
    if (source[i] === ")" && --depth < 0) return syntax;
    if (source[i] === ";" && depth === 0) {
      parts.push(source.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(source.slice(start, -1));
  if (depth !== 0 || parts.length !== 3 || parts.some((p) => !p.trim()))
    return syntax;
  const integrand = parseExpression(parts[0], { angleMode: mode });
  if (integrand.status !== "supported") return integrand;
  const bounds: number[] = [];
  for (const text of parts.slice(1)) {
    const parsed = parseExpression(text, {
      angleMode: mode,
      allowVariable: false,
    });
    if (parsed.status !== "supported") return parsed;
    const bound = evaluateExpression(parsed.value);
    if (bound.status !== "supported") return bound;
    bounds.push(bound.value);
  }
  const [a, b] = bounds;
  const budget = { remaining: 300000 };
  const ok = (value: number): MathResult<number> => ({
    status: "supported",
    value,
    warnings: [],
  });
  // Confirm convergence on two additional grids. Doubling alone can repeatedly sample
  // the same phase of a periodic function, even for a constant-looking trace.
  let candidate: number | undefined;
  let confirming = false;
  let last: number | undefined;
  for (let n = 32; n <= 8192;) {
    const count = candidate === undefined ? n : confirming ? n + 6 : n + 2;
    const step = (b - a) / count;
    let sum = 0;
    for (let i = 0; i <= count; i++) {
      const y = evaluateExpression(
        integrand.value,
        i === count ? b : a + step * i,
        budget,
      );
      if (y.status !== "supported") return y;
      sum += (i === 0 || i === count ? 1 : i % 2 ? 4 : 2) * y.value;
    }
    const area = (sum * step) / 3;
    if (!Number.isFinite(area)) break;
    const close = (v: number) =>
      Math.abs(area - v) <= 1e-10 * Math.max(1, Math.abs(area));
    if (candidate !== undefined) {
      if (close(candidate)) {
        if (confirming) return ok(area);
        confirming = true;
        continue;
      }
      confirming = false;
      candidate = undefined;
    } else {
      if (last !== undefined && close(last)) candidate = area;
      last = area;
      if (candidate !== undefined) continue;
    }
    n *= 2;
  }
  return {
    status: "inconclusive",
    message: "Không ước tính được tích phân. Hãy kiểm tra hàm số và hai cận.",
  };
}
