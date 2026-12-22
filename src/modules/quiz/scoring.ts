/** Server-only scoring implementation. Student entry points must never import this module. */
import { decimalParts, validateQuizAnswer } from "./model.ts";
import type { QuizQuestion, QuizAnswer, QuizScore } from "./types.ts";
export function scoreAnswer(
  question: QuizQuestion,
  input: QuizAnswer,
): QuizScore {
  const answer = validateQuizAnswer(question, input),
    key = question.key;
  if (question.type === "essay")
    return {
      status: "ungraded",
      points: null,
      maxPoints: question.points,
      correct: null,
    };
  if (!key) throw new Error("Câu hỏi chưa có đáp án được duyệt.");
  let correct = false;
  if (answer.kind === "choices" && key.kind === "choices")
    correct =
      answer.optionIds.length === key.optionIds.length &&
      answer.optionIds.every((id) => key.optionIds.includes(id));
  else if (answer.kind === "boolean" && key.kind === "boolean")
    correct = answer.value === key.value;
  else if (answer.kind === "boolean-group" && key.kind === "boolean-group")
    correct = question.subitems.every(
      (item) => answer.values[item.id] === key.values[item.id],
    );
  else if (answer.kind === "text" && key.kind === "text") {
    const normalized = (value: string) => {
      const text = value.normalize("NFC").trim();
      return key.caseSensitive ? text : text.toLocaleLowerCase("vi");
    };
    correct = key.accepted.some(
      (value) => normalized(value) === normalized(answer.text),
    );
  } else if (answer.kind === "numeric" && key.kind === "numeric") {
    const a = decimalParts(answer.text),
      b = decimalParts(key.value),
      tolerance = decimalParts(key.tolerance);
    if (tolerance.units < 0n) throw new Error("Sai số phải không âm.");
    const scale = Math.max(a.scale, b.scale, tolerance.scale);
    const units = (value: ReturnType<typeof decimalParts>) =>
      value.units * 10n ** BigInt(scale - value.scale);
    const difference = units(a) - units(b);
    correct = (difference < 0n ? -difference : difference) <= units(tolerance);
  } else throw new Error("Đáp án không khớp quy tắc chấm.");
  return {
    status: "scored",
    points: correct ? question.points : 0,
    maxPoints: question.points,
    correct,
  };
}
