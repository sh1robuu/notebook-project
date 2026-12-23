import { calculate } from "./calculator.ts";

// Only numeric lines are candidates. In particular, keep x as a variable unless
// it sits between two numeric operands. Never run user code or a CAS here.
export function quickMath(input: string) {
  if (input.length > 192) return null;
  const line = input.trim();
  const expression = line
    .replace(/=\s*$/, "")
    .trim()
    .replace(/\\(?:times|cdot)\b/g, "×")
    .replace(/\\div\b/g, "÷")
    .replace(/\\(?:d?frac)\{([^{}]+)\}\{([^{}]+)\}/g, "(($1)/($2))")
    .replace(/\\sqrt\{([^{}]+)\}/g, "sqrt($1)")
    .replace(/\^\{([^{}]+)\}/g, "^($1)")
    .replace(/(?<=[\d)])\s*[xX]\s*(?=[\d(])/g, "×")
    .replaceAll(":", "÷")
    .replaceAll("*", "×")
    .replaceAll("−", "-")
    .replaceAll("·", "×");
  if (
    !/\d/.test(expression) ||
    /[^\d., \t+\-×÷/^!%()]/.test(expression.replaceAll("sqrt(", "(")) ||
    !/(?:[\d)%!][ \t]*[+\-×÷/^]|[!%]|sqrt\()/.test(expression) ||
    /\d\s+\d/.test(expression) ||
    /\d{16}/.test(expression)
  )
    return null;
  const value = calculate(expression, "RAD");
  if (
    value.status !== "supported" ||
    !Number.isFinite(value.value.value) ||
    Math.abs(value.value.value) > Number.MAX_SAFE_INTEGER
  )
    return null;
  const display = value.value.display.replace(".", ",");
  return {
    expression,
    display,
    equals: line.endsWith("="),
    suffix: (line.endsWith("=") ? "" : "= ") + display,
  };
}
