import { readImageHeader } from "../media/image-format.ts";
import type {
  PublicQuizDefinition,
  QuizAnswer,
  QuizAnswerKey,
  QuizContent,
  QuizDefinition,
  QuizDiagnostic,
  QuizOption,
  QuizQuestion,
  QuizQuestionType,
} from "./types.ts";

const types: QuizQuestionType[] = [
  "single",
  "multiple",
  "boolean",
  "boolean-group",
  "text",
  "numeric",
  "essay",
];
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const invalid = (message = "Dữ liệu câu hỏi không hợp lệ."): never => {
  throw new Error(message);
};
function object(input: unknown, allowed: string[]): Record<string, unknown> {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).some((key) => !allowed.includes(key))
  )
    return invalid();
  return input as Record<string, unknown>;
}
function text(input: unknown, max = 12000): string {
  if (
    typeof input !== "string" ||
    input.length > max ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(input)
  )
    return invalid("Văn bản không hợp lệ hoặc quá dài.");
  return input;
}
function id(input: unknown): string {
  if (typeof input !== "string" || !uuid.test(input))
    return invalid("Mã câu hỏi không hợp lệ.");
  return input;
}
function list(input: unknown, max: number): unknown[] {
  if (!Array.isArray(input) || input.length > max) return invalid();
  return input;
}
function unique(values: string[]) {
  if (new Set(values).size !== values.length)
    return invalid("Mã lựa chọn hoặc câu hỏi bị trùng.");
}
function options(input: unknown): QuizOption[] {
  const result = list(input, 12).map((value) => {
    const item = object(value, ["id", "text"]);
    return { id: id(item.id), text: text(item.text, 3000) };
  });
  unique(result.map((item) => item.id));
  return result;
}
function content(input: unknown): QuizContent {
  const item = object(input, ["text", "images", "tables"]);
  const result: QuizContent = { text: text(item.text) };
  if (item.images !== undefined)
    result.images = list(item.images, 12).map((value) => {
      const image = object(value, ["id", "src", "alt"]);
      const src = text(image.src, 400_000);
      if (!/^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(src))
        return invalid("Chỉ nhận ảnh PNG hoặc JPEG nhúng đã kiểm tra.");
      let bytes: Uint8Array;
      try {
        bytes = Uint8Array.from(atob(src.slice(src.indexOf(",") + 1)), (char) =>
          char.charCodeAt(0),
        );
      } catch {
        return invalid("Ảnh nhúng không đọc được.");
      }
      const header = readImageHeader(bytes);
      if (
        src.slice(5, src.indexOf(";")) !== header.mime ||
        header.width * header.height > 4_000_000
      )
        return invalid("Ảnh câu hỏi vượt giới hạn.");
      return { id: id(image.id), src, alt: text(image.alt, 500) };
    });
  if (item.tables !== undefined)
    result.tables = list(item.tables, 8).map((value) => {
      const table = object(value, ["rows"]);
      return {
        rows: list(table.rows, 30).map((row) =>
          list(row, 12).map((cell) => text(cell, 3000)),
        ),
      };
    });
  return result;
}
function key(input: unknown): QuizAnswerKey | null {
  if (input === null) return null;
  const value = object(input, [
    "kind",
    "optionIds",
    "value",
    "values",
    "accepted",
    "caseSensitive",
    "tolerance",
  ]);
  switch (value.kind) {
    case "choices": {
      object(input, ["kind", "optionIds"]);
      const ids = list(value.optionIds, 12).map(id);
      unique(ids);
      return { kind: "choices", optionIds: ids };
    }
    case "boolean":
      if (typeof value.value !== "boolean") return invalid();
      object(input, ["kind", "value"]);
      return { kind: "boolean", value: value.value };
    case "boolean-group": {
      object(input, ["kind", "values"]);
      if (
        !value.values ||
        typeof value.values !== "object" ||
        Array.isArray(value.values)
      )
        return invalid();
      const entries = Object.entries(value.values);
      if (
        entries.length > 12 ||
        entries.some(([k, v]) => !uuid.test(k) || typeof v !== "boolean")
      )
        return invalid();
      return {
        kind: "boolean-group",
        values: Object.fromEntries(entries) as Record<string, boolean>,
      };
    }
    case "text": {
      object(input, ["kind", "accepted", "caseSensitive"]);
      if (typeof value.caseSensitive !== "boolean") return invalid();
      return {
        kind: "text",
        accepted: list(value.accepted, 30).map((v) => text(v, 1000)),
        caseSensitive: value.caseSensitive,
      };
    }
    case "numeric":
      object(input, ["kind", "value", "tolerance"]);
      return {
        kind: "numeric",
        value: text(value.value, 100),
        tolerance: text(value.tolerance, 100),
      };
    default:
      return invalid("Kiểu đáp án không được hỗ trợ.");
  }
}
function question(input: unknown): QuizQuestion {
  const item = object(input, [
    "id",
    "type",
    "content",
    "options",
    "subitems",
    "points",
    "key",
    "explanation",
    "reviewed",
    "provenance",
  ]);
  if (
    !types.includes(item.type as QuizQuestionType) ||
    typeof item.reviewed !== "boolean" ||
    typeof item.points !== "number" ||
    !Number.isFinite(item.points) ||
    item.points < 0 ||
    item.points > 1000 ||
    Math.abs(Math.round(item.points * 100) - item.points * 100) > 1e-8
  )
    return invalid();
  const result: QuizQuestion = {
    id: id(item.id),
    type: item.type as QuizQuestionType,
    content: content(item.content),
    options: options(item.options),
    subitems: options(item.subitems),
    points: item.points,
    key: key(item.key),
    explanation: text(item.explanation),
    reviewed: item.reviewed,
  };
  if (item.provenance !== undefined) {
    const p = object(item.provenance, ["part", "path", "number", "sourceText"]);
    result.provenance = {
      part: text(p.part, 300),
      path: text(p.path, 1000),
      ...(p.number !== undefined ? { number: text(p.number, 30) } : {}),
      ...(p.sourceText !== undefined
        ? { sourceText: text(p.sourceText, 20000) }
        : {}),
    };
  }
  return result;
}
export function readQuizDefinition(input: unknown): QuizDefinition {
  const item = object(input, [
    "schemaVersion",
    "id",
    "title",
    "instructions",
    "questions",
    "reviewState",
    "importReviewed",
    "diagnostics",
    "source",
  ]);
  if (
    item.schemaVersion !== 1 ||
    !["NEEDS_REVIEW", "READY"].includes(String(item.reviewState))
  )
    return invalid("Phiên bản bộ câu hỏi không được hỗ trợ.");
  const questions = list(item.questions, 100).map(question);
  unique(questions.map((q) => q.id));
  const result: QuizDefinition = {
    schemaVersion: 1,
    id: id(item.id),
    title: text(item.title, 160),
    instructions: text(item.instructions, 6000),
    questions,
    reviewState: item.reviewState as QuizDefinition["reviewState"],
  };
  if (item.importReviewed !== undefined) {
    if (typeof item.importReviewed !== "boolean") return invalid();
    result.importReviewed = item.importReviewed;
  }
  if (item.diagnostics !== undefined)
    result.diagnostics = list(item.diagnostics, 500).map((value) => {
      const d = object(value, [
        "code",
        "message",
        "severity",
        "questionId",
        "source",
      ]);
      if (d.severity !== "warning" && d.severity !== "error") return invalid();
      return {
        code: text(d.code, 100),
        message: text(d.message, 1000),
        severity: d.severity,
        ...(d.questionId !== undefined ? { questionId: id(d.questionId) } : {}),
        ...(d.source !== undefined ? { source: text(d.source, 1000) } : {}),
      } satisfies QuizDiagnostic;
    });
  if (item.source !== undefined) {
    const source = object(item.source, [
      "name",
      "documentId",
      "sourceId",
      "text",
    ]);
    result.source = {
      name: text(source.name, 180),
      documentId: text(source.documentId, 180),
      sourceId: source.sourceId === null ? null : text(source.sourceId, 180),
      text: text(source.text, 400_000),
    };
  }
  if (JSON.stringify(result).length > 2_000_000)
    return invalid("Bộ câu hỏi vượt giới hạn 2 MB.");
  return result;
}
/** Exact finite decimal notation: no exponent, thousands separator or expression. */
export function decimalParts(input: string): { units: bigint; scale: number } {
  const normalized = input.trim();
  if (normalized.length > 64 || !/^[-+]?\d+(?:[.,]\d+)?$/.test(normalized))
    return invalid(
      "Nhập số thập phân; dùng dấu phẩy hoặc dấu chấm, không dùng biểu thức.",
    );
  const pieces = normalized.replace(",", ".").split(".");
  const fraction = pieces[1] ?? "";
  if (fraction.length > 24 || pieces[0].replace(/^[-+]/, "").length > 30)
    return invalid("Số vượt độ chính xác hỗ trợ.");
  return { units: BigInt(pieces[0] + fraction), scale: fraction.length };
}
function consistentKey(q: QuizQuestion) {
  const k = q.key;
  if (q.type === "essay") {
    if (k !== null) return invalid("Câu tự luận được chấm bởi giáo viên.");
    return;
  }
  if (!k) return invalid("Câu hỏi còn thiếu đáp án.");
  if (q.type === "single" || q.type === "multiple") {
    if (
      k.kind !== "choices" ||
      !k.optionIds.length ||
      (q.type === "single" && k.optionIds.length !== 1) ||
      k.optionIds.some((id) => !q.options.some((o) => o.id === id))
    )
      return invalid("Đáp án lựa chọn không khớp câu hỏi.");
  } else if (q.type === "boolean") {
    if (k.kind !== "boolean") return invalid();
  } else if (q.type === "boolean-group") {
    if (
      k.kind !== "boolean-group" ||
      Object.keys(k.values).length !== q.subitems.length ||
      q.subitems.some((o) => typeof k.values[o.id] !== "boolean")
    )
      return invalid("Cần đáp án cho từng ý đúng/sai.");
  } else if (q.type === "text") {
    if (
      k.kind !== "text" ||
      !k.accepted.length ||
      k.accepted.some((answer) => !answer.trim())
    )
      return invalid("Cần ít nhất một đáp án ngắn.");
  } else if (q.type === "numeric") {
    if (k.kind !== "numeric") return invalid();
    decimalParts(k.value);
    if (decimalParts(k.tolerance).units < 0n)
      return invalid("Sai số phải không âm.");
  }
}
export function validateQuizForPublication(input: QuizDefinition): void {
  const def = readQuizDefinition(input);
  if ((def.source || def.diagnostics?.length) && def.importReviewed !== true)
    return invalid(
      "Đối chiếu bản gốc và xác nhận đã xử lý hoặc chấp nhận các cảnh báo nhập.",
    );
  if (def.reviewState !== "READY" || !def.title.trim() || !def.questions.length)
    return invalid("Đặt tên và kiểm tra bộ câu hỏi trước khi xuất bản.");
  for (const q of def.questions) {
    if (!q.reviewed || !q.content.text.trim() || q.points <= 0)
      return invalid("Xác nhận nội dung, đáp án và điểm của từng câu hỏi.");
    if (
      (q.type === "single" || q.type === "multiple") &&
      (q.options.length < 2 || q.options.some((o) => !o.text.trim()))
    )
      return invalid("Câu lựa chọn cần ít nhất hai phương án.");
    if (
      q.type === "boolean-group" &&
      (q.subitems.length < 2 || q.subitems.some((o) => !o.text.trim()))
    )
      return invalid("Câu đúng/sai nhiều ý cần ít nhất hai ý.");
    if (!["single", "multiple"].includes(q.type) && q.options.length)
      return invalid("Kiểu câu này không dùng phương án lựa chọn.");
    if (q.type !== "boolean-group" && q.subitems.length)
      return invalid("Kiểu câu này không dùng ý đúng/sai.");
    consistentKey(q);
  }
}
export function publicQuiz(input: QuizDefinition): PublicQuizDefinition {
  return {
    schemaVersion: 1,
    id: input.id,
    title: input.title,
    instructions: input.instructions,
    questions: input.questions.map((q) =>
      structuredClone({
        id: q.id,
        type: q.type,
        content: q.content,
        options: q.options,
        subitems: q.subitems,
        points: q.points,
      }),
    ),
  };
}
export function validateQuizAnswer(
  q: QuizQuestion,
  input: unknown,
): QuizAnswer {
  const value = object(input, ["kind", "optionIds", "value", "values", "text"]);
  if (q.type === "single" || q.type === "multiple") {
    object(input, ["kind", "optionIds"]);
    if (value.kind !== "choices")
      return invalid("Đáp án không đúng kiểu câu hỏi.");
    const optionIds = list(value.optionIds, 12).map(id);
    unique(optionIds);
    if (
      !optionIds.length ||
      (q.type === "single" && optionIds.length !== 1) ||
      optionIds.some((id) => !q.options.some((o) => o.id === id))
    )
      return invalid("Phương án không thuộc câu hỏi này.");
    return { kind: "choices", optionIds };
  }
  if (q.type === "boolean") {
    object(input, ["kind", "value"]);
    if (value.kind !== "boolean" || typeof value.value !== "boolean")
      return invalid();
    return { kind: "boolean", value: value.value };
  }
  if (q.type === "boolean-group") {
    object(input, ["kind", "values"]);
    if (
      value.kind !== "boolean-group" ||
      !value.values ||
      typeof value.values !== "object" ||
      Array.isArray(value.values)
    )
      return invalid();
    const values = value.values as Record<string, boolean>;
    if (
      Object.keys(values).length !== q.subitems.length ||
      q.subitems.some((o) => typeof values[o.id] !== "boolean")
    )
      return invalid("Trả lời từng ý đúng/sai.");
    return { kind: "boolean-group", values: { ...values } };
  }
  object(input, ["kind", "text"]);
  if (value.kind !== q.type) return invalid("Đáp án không đúng kiểu câu hỏi.");
  const answer = text(value.text);
  if (!answer.trim()) return invalid("Nhập câu trả lời trước khi gửi.");
  if (q.type === "numeric") decimalParts(answer);
  return { kind: q.type, text: answer };
}
export function newQuizQuestion(
  type: QuizQuestionType = "single",
): QuizQuestion {
  return {
    id: crypto.randomUUID(),
    type,
    content: { text: "" },
    options:
      type === "single" || type === "multiple"
        ? [
            { id: crypto.randomUUID(), text: "" },
            { id: crypto.randomUUID(), text: "" },
          ]
        : [],
    subitems:
      type === "boolean-group"
        ? [
            { id: crypto.randomUUID(), text: "" },
            { id: crypto.randomUUID(), text: "" },
          ]
        : [],
    points: 1,
    key: null,
    explanation: "",
    reviewed: false,
  };
}
export function newQuizDefinition(): QuizDefinition {
  return {
    schemaVersion: 1,
    id: crypto.randomUUID(),
    title: "",
    instructions: "",
    questions: [newQuizQuestion()],
    reviewState: "NEEDS_REVIEW",
    diagnostics: [],
  };
}
