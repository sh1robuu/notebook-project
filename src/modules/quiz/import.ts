import type {
  DocumentBlock,
  DocumentImportResult,
  ParagraphBlock,
} from "../documents/model.ts";
import { documentText } from "../documents/model.ts";
import { decimalParts, readQuizDefinition } from "./model.ts";
import type {
  QuizDefinition,
  QuizDiagnostic,
  QuizQuestion,
  QuizQuestionType,
} from "./types.ts";

/** The same immutable source and provenance produce the same IDs, independent of filename. */
async function stableId(seed: string): Promise<string> {
  const bytes = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(seed)),
  );
  const hex = [...bytes.slice(0, 16)]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}
function paragraphText(block: ParagraphBlock) {
  return block.inlines
    .map((inline) =>
      inline.kind === "text"
        ? inline.text
        : inline.kind === "equation"
          ? inline.status === "editable"
            ? `$${inline.source}$`
            : "[Công thức chưa hỗ trợ]"
          : "",
    )
    .join("");
}
function blockText(block: DocumentBlock): string {
  if (block.kind === "paragraph") return paragraphText(block);
  if (block.kind === "table")
    return block.rows
      .map((row) =>
        row.cells
          .map((cell) => cell.blocks.map(blockText).join("\n"))
          .join("\t"),
      )
      .join("\n");
  if (block.kind === "image") return block.alt || "[Ảnh]";
  return `[${block.label}]`;
}
type Candidate = {
  question: QuizQuestion;
  number: string;
  optionLabels: string[];
  subitemLabels: string[];
  answers: string[];
  explicitType?: QuizQuestionType;
  source: DocumentBlock[];
  privateTail: boolean;
};
const privateAnnotation =
  /(?:^|\s)(?:đáp án|đáp số|lời giải|giải thích|trả lời)\s*[:=]\s*/iu;
/** Keep only inlines physically before the private annotation, including images. */
function publicSource(block: DocumentBlock): DocumentBlock {
  if (block.kind !== "paragraph") return block;
  const marker = privateAnnotation.exec(paragraphText(block));
  if (!marker) return block;
  const boundary = marker.index + marker[0].search(/\S/u);
  let offset = 0;
  const inlines: ParagraphBlock["inlines"] = [];
  for (const inline of block.inlines) {
    const size =
      inline.kind === "text"
        ? inline.text.length
        : inline.kind === "equation"
          ? inline.status === "editable"
            ? `$${inline.source}$`.length
            : "[Công thức chưa hỗ trợ]".length
          : 0;
    if (offset < boundary || (offset === boundary && inline.kind === "image")) {
      if (inline.kind === "text")
        inlines.push({
          ...inline,
          text: inline.text.slice(0, boundary - offset),
        });
      else if (size === 0 || offset + size <= boundary) inlines.push(inline);
    }
    offset += size;
  }
  return { ...block, inlines };
}
const questionBoundary = /^(?:Câu\s+)?(\d{1,3})[.:)]\s*([\s\S]*)$/iu;
const trueFalse = (value: string) =>
  /^(?:đúng|đ|true)$/iu.test(value.trim())
    ? true
    : /^(?:sai|s|false)$/iu.test(value.trim())
      ? false
      : undefined;
const answerHeading = /^(?:đáp\s*án|bảng\s*đáp\s*án)\s*[:—-]?$/iu;
const solutionHeading =
  /^(?:lời\s*giải|hướng\s*dẫn\s*giải|lời\s*giải\s*chi\s*tiết)\s*[:—-]?$/iu;
function detectType(text: string): QuizQuestionType | undefined {
  if (
    /\[(?:chọn nhiều|nhiều đáp án|multiple)\]|chọn\s+nhiều\s+(?:đáp án|phương án)/iu.test(
      text,
    )
  )
    return "multiple";
  if (/\[(?:số|numeric)\]|đáp án\s+số/iu.test(text)) return "numeric";
  if (/\[(?:trả lời ngắn|ngắn|text)\]/iu.test(text)) return "text";
  if (/\[(?:tự luận|essay)\]|\btự luận\b/iu.test(text)) return "essay";
  if (/đúng\s*[/–-]\s*sai|\[boolean\]/iu.test(text)) return "boolean";
  return undefined;
}

/** Import is a fresh review candidate. It never changes an existing bank or lesson. */
export async function quizFromDocument(
  result: DocumentImportResult,
): Promise<QuizDefinition> {
  const document = result.document,
    seed = document.sourceId ?? document.id;
  const diagnostics: QuizDiagnostic[] = [],
    candidates: Candidate[] = [];
  const endKeys = new Map<string, string[]>();
  let current: Candidate | undefined,
    mode: "questions" | "keys" | "solutions" = "questions",
    solutionNumber = "";
  const warn = (
    code: string,
    message: string,
    questionId?: string,
    source?: string,
  ) =>
    diagnostics.push({
      code,
      message,
      severity: "warning",
      ...(questionId ? { questionId } : {}),
      ...(source ? { source } : {}),
    });
  function privateAnnotations(raw: string, candidate: Candidate): string {
    const annotations = [
      ...raw.matchAll(
        /(?:^|\s)(đáp án|đáp số|lời giải|giải thích|trả lời)\s*[:=]\s*/giu,
      ),
    ];
    if (!annotations.length) return raw;
    candidate.privateTail = true;
    annotations.forEach((match, index) => {
      const value = raw
        .slice(
          match.index! + match[0].length,
          annotations[index + 1]?.index ?? raw.length,
        )
        .trim();
      if (/^(?:lời giải|giải thích)$/iu.test(match[1]))
        candidate.question.explanation +=
          (candidate.question.explanation ? "\n" : "") + value;
      else candidate.answers.push(value);
    });
    return raw.slice(0, annotations[0].index).trim();
  }
  async function begin(number: string, body: string, block: DocumentBlock) {
    const qid = await stableId(`${seed}:${block.id}:question`);
    if (candidates.some((c) => c.number === number))
      warn(
        "repeated-question-number",
        `Số câu ${number} xuất hiện nhiều lần; cần kiểm tra cách ghép đáp án.`,
        qid,
        block.provenance.path,
      );
    const q: QuizQuestion = {
      id: qid,
      type: "essay",
      content: { text: body },
      options: [],
      subitems: [],
      points: 1,
      key: null,
      explanation: "",
      reviewed: false,
      provenance: {
        part: block.provenance.part,
        path: block.provenance.path,
        number,
        sourceText: blockText(block),
      },
    };
    current = {
      question: q,
      number,
      optionLabels: [],
      subitemLabels: [],
      answers: [],
      explicitType: detectType(body),
      source: [publicSource(block)],
      privateTail: false,
    };
    candidates.push(current);
    body = privateAnnotations(body, current);
    q.content.text = body;
    const inlineChoices = [
      ...body.matchAll(
        /(?:^|\s)([A-H])[.)]\s+([\s\S]*?)(?=\s+[A-H][.)]\s+|$)/g,
      ),
    ];
    if (inlineChoices.length >= 2 && inlineChoices[0][1] === "A") {
      q.content.text = body.slice(0, inlineChoices[0].index).trim();
      for (const match of inlineChoices) {
        if (current.optionLabels.includes(match[1]))
          warn(
            "ambiguous-option",
            `Phương án ${match[1]} bị lặp; cần sửa trước khi xuất bản.`,
            q.id,
          );
        current.optionLabels.push(match[1]);
        q.options.push({
          id: await stableId(`${q.id}:option:${current.optionLabels.length}`),
          text: match[2].trim(),
        });
      }
    }
  }
  function storeEndKey(number: string, answer: string) {
    const existing = endKeys.get(number) ?? [];
    existing.push(answer.trim());
    endKeys.set(number, existing);
  }
  function keyLine(text: string) {
    const matches = [
      ...text.matchAll(
        /(?:^|\s|;)(?:Câu\s*)?(\d{1,3})\s*[.:)=-]\s*([^;]*?)(?=\s+(?:Câu\s*)?\d{1,3}\s*[.:)=-]|;|$)/giu,
      ),
    ];
    if (!matches.length) {
      warn(
        "ambiguous-answer-key",
        "Dòng đáp án chưa nhận dạng được; đối chiếu bản gốc và nhập lại.",
      );
      return;
    }
    for (const match of matches) storeEndKey(match[1], match[2]);
  }
  for (const block of document.blocks) {
    let raw = blockText(block).trim();
    if (
      !raw &&
      block.kind === "paragraph" &&
      !block.inlines.some((i) => i.kind === "image")
    )
      continue;
    if (answerHeading.test(raw)) {
      mode = "keys";
      continue;
    }
    if (solutionHeading.test(raw)) {
      mode = "solutions";
      continue;
    }
    if (mode === "keys") {
      if (block.kind === "table") {
        const rows = block.rows.map((row) =>
          row.cells.map((cell) => cell.blocks.map(blockText).join(" ").trim()),
        );
        const offset =
          rows[0]?.[0] && /^(?:câu|câu hỏi)$/iu.test(rows[0][0]) ? 1 : 0;
        if (
          rows.length === 2 &&
          rows[0].length === rows[1].length &&
          rows[0].slice(offset).every((value) => /^\d{1,3}$/.test(value))
        )
          for (let i = offset; i < rows[0].length; i++)
            storeEndKey(rows[0][i], rows[1][i]);
        else {
          warn(
            "unexpected-table",
            "Bảng đáp án chưa nhận dạng được; giữ bản gốc để kiểm tra.",
          );
        }
      } else keyLine(raw);
      continue;
    }
    if (mode === "solutions") {
      const boundary = questionBoundary.exec(raw);
      if (boundary) solutionNumber = boundary[1];
      const matched = candidates.filter((c) => c.number === solutionNumber);
      if (matched.length === 1) {
        const q = matched[0].question;
        const solution = boundary ? boundary[2] : raw;
        q.explanation +=
          (q.explanation ? "\n" : "") +
          solution.replace(/^Lời giải\s*:\s*/iu, "");
      } else
        warn(
          "ambiguous-solution-key",
          "Phần lời giải chưa ghép được với một câu hỏi duy nhất.",
        );
      continue;
    }
    const boundary =
      block.kind === "paragraph" ? questionBoundary.exec(raw) : null;
    if (boundary) {
      await begin(boundary[1], boundary[2], block);
      continue;
    }
    if (!current) {
      if (
        block.kind === "paragraph" &&
        block.list?.kind === "number" &&
        /^\d+[.)]?$/.test(block.list.label)
      ) {
        await begin(block.list.label.replace(/[.)]/g, ""), raw, block);
        continue;
      }
      continue;
    }
    current.question.provenance!.sourceText +=
      (current.question.provenance!.sourceText ? "\n" : "") + raw;
    if (current.privateTail) {
      current.question.explanation +=
        (current.question.explanation ? "\n" : "") + raw;
      continue;
    }
    if (block.kind !== "paragraph" && privateAnnotation.test(raw)) {
      current.privateTail = true;
      current.question.explanation +=
        (current.question.explanation ? "\n" : "") + raw;
      warn(
        "private-source-layout",
        "Nội dung có dấu hiệu đáp án trong bảng hoặc ảnh được giữ riêng; đối chiếu bản gốc trước khi xuất bản.",
        current.question.id,
      );
      continue;
    }
    current.source.push(publicSource(block));
    if (block.kind === "paragraph") {
      raw = privateAnnotations(raw, current);
      if (!raw) continue;
    }
    const answer = /^(?:đáp án|trả lời|đáp số)\s*[:=]\s*([\s\S]*)$/iu.exec(raw);
    if (answer) {
      current.answers.push(answer[1]);
      continue;
    }
    const explanation = /^(?:lời giải|giải thích)\s*:\s*([\s\S]*)$/iu.exec(raw);
    if (explanation) {
      current.question.explanation +=
        (current.question.explanation ? "\n" : "") + explanation[1];
      continue;
    }
    if (block.kind === "paragraph") {
      const choices = [
        ...raw.matchAll(
          /(?:^|\s)([A-H])[.)]\s+([\s\S]*?)(?=\s+[A-H][.)]\s+|$)/g,
        ),
      ];
      if (choices.length && choices[0].index === 0) {
        for (const match of choices) {
          if (current.optionLabels.includes(match[1]))
            warn(
              "ambiguous-option",
              `Phương án ${match[1]} bị lặp; cần sửa trước khi xuất bản.`,
              current.question.id,
            );
          current.optionLabels.push(match[1]);
          current.question.options.push({
            id: await stableId(
              `${current.question.id}:option:${current.optionLabels.length}`,
            ),
            text: match[2].trim(),
          });
        }
        if (block.inlines.some((i) => i.kind === "text" && i.format.underline))
          warn(
            "underlined-answer-candidate",
            "Có nội dung gạch chân trong phương án. Không tự coi đây là đáp án; giáo viên cần xác nhận.",
            current.question.id,
          );
        continue;
      }
      const subitem = /^([a-l])[.)]\s+([\s\S]*)$/u.exec(raw);
      if (subitem) {
        current.subitemLabels.push(subitem[1]);
        current.question.subitems.push({
          id: await stableId(
            `${current.question.id}:subitem:${current.subitemLabels.length}`,
          ),
          text: subitem[2],
        });
        continue;
      }
    }
    if (block.kind === "table") {
      if (
        block.rows.some((row) =>
          row.cells.some(
            (cell) =>
              cell.colSpan !== 1 ||
              cell.rowSpan !== 1 ||
              cell.blocks.some((b) => b.kind === "table"),
          ),
        )
      )
        warn(
          "unexpected-table",
          "Bảng gộp ô hoặc bảng lồng được giữ dạng ô văn bản; kiểm tra lại bố cục.",
          current.question.id,
        );
      (current.question.content.tables ??= []).push({
        rows: block.rows.map((row) =>
          row.cells.map((cell) => cell.blocks.map(blockText).join("\n")),
        ),
      });
    } else if (raw)
      current.question.content.text +=
        (current.question.content.text ? "\n" : "") + raw;
  }
  if (!candidates.length) {
    const first = document.blocks[0];
    if (!first) throw new Error("Tài liệu không có nội dung câu hỏi.");
    await begin("?", document.blocks.map(blockText).join("\n"), first);
    current!.source = [];
    for (const block of document.blocks) {
      if (block.kind === "paragraph") current!.source.push(publicSource(block));
      else if (!privateAnnotation.test(blockText(block)))
        current!.source.push(block);
      if (privateAnnotation.test(blockText(block))) break;
    }
    warn(
      "missing-question-boundary",
      "Chưa tìm thấy số câu; nội dung được giữ để giáo viên chia câu và chọn loại.",
      current!.question.id,
    );
  }
  for (const candidate of candidates) {
    const q = candidate.question;
    q.type = q.subitems.length
      ? "boolean-group"
      : q.options.length
        ? candidate.explicitType === "multiple"
          ? "multiple"
          : "single"
        : (candidate.explicitType ?? "essay");
    if (q.type === "boolean-group" && !q.content.text.trim())
      warn("missing-true-false-stem", "Câu đúng/sai chưa có đề chung.", q.id);
    if (
      q.subitems.length &&
      new Set(candidate.subitemLabels).size !== candidate.subitemLabels.length
    )
      warn("ambiguous-option", "Ý đúng/sai bị lặp.", q.id);
    if (!candidate.explicitType && !q.options.length && !q.subitems.length)
      warn(
        "unresolved-type",
        "Chưa xác định loại câu. Đang giữ dạng tự luận; giáo viên cần chọn lại nếu cần.",
        q.id,
      );
    const keys = [
      ...candidate.answers,
      ...(endKeys.get(candidate.number) ?? []),
    ];
    if (
      q.type === "numeric" &&
      keys.some((value) => {
        try {
          decimalParts(value);
          return false;
        } catch {
          return true;
        }
      })
    )
      warn(
        "malformed-numeric-answer",
        "Đáp án số không đúng định dạng thập phân; cần nhập lại.",
        q.id,
      );
    const numberMatches = candidates.filter(
      (c) => c.number === candidate.number,
    ).length;
    if (new Set(keys.map((k) => k.trim())).size > 1 || numberMatches > 1) {
      warn(
        "ambiguous-answer-key",
        "Có nhiều đáp án hoặc số câu trùng; không tự chọn đáp án.",
        q.id,
      );
    } else if (keys.length) {
      const value = keys[0].trim();
      if (q.type === "single" || q.type === "multiple") {
        const labels = value
          .toUpperCase()
          .split(/\s*[,;]\s*|\s+/)
          .filter(Boolean);
        const indexes = labels.map((label) =>
          candidate.optionLabels.indexOf(label),
        );
        if (
          labels.length &&
          (q.type === "multiple" || labels.length === 1) &&
          indexes.every((i) => i >= 0) &&
          new Set(labels).size === labels.length &&
          new Set(candidate.optionLabels).size === candidate.optionLabels.length
        )
          q.key = {
            kind: "choices",
            optionIds: indexes.map((i) => q.options[i].id),
          };
      } else if (q.type === "boolean") {
        const answer = trueFalse(value);
        if (answer !== undefined) q.key = { kind: "boolean", value: answer };
      } else if (q.type === "boolean-group") {
        const entries = [
          ...value.matchAll(
            /([a-l])[.)]\s*(đúng|sai|true|false|đ|s)(?=\s|;|,|$)/giu,
          ),
        ];
        const values: Record<string, boolean> = {};
        for (const entry of entries) {
          const index = candidate.subitemLabels.indexOf(entry[1]);
          if (index >= 0) values[q.subitems[index].id] = trueFalse(entry[2])!;
        }
        if (
          entries.length === q.subitems.length &&
          Object.keys(values).length === q.subitems.length
        )
          q.key = { kind: "boolean-group", values };
      } else if (q.type === "numeric") {
        try {
          decimalParts(value);
          q.key = { kind: "numeric", value, tolerance: "0" };
        } catch {
          warn(
            "malformed-numeric-answer",
            "Đáp án số không đúng định dạng thập phân; cần nhập lại.",
            q.id,
          );
        }
      } else if (q.type === "text")
        q.key = { kind: "text", accepted: [value], caseSensitive: false };
      else if (value) q.explanation += (q.explanation ? "\n" : "") + value;
      if (q.type !== "essay" && !q.key)
        warn(
          "ambiguous-answer-key",
          "Đáp án chưa khớp phương án hoặc kiểu câu đã nhận dạng.",
          q.id,
        );
    }
    if (q.type !== "essay" && !q.key)
      warn(
        "missing-answer",
        "Chưa có đáp án xác định. Giáo viên cần bổ sung.",
        q.id,
      );
    for (const block of candidate.source) {
      const imageRefs =
        block.kind === "image"
          ? [block]
          : block.kind === "paragraph"
            ? block.inlines.filter((i) => i.kind === "image")
            : [];
      for (const image of imageRefs) {
        const asset = document.assets[image.assetId],
          source = asset && result.sources[asset.sourceId];
        if (
          !asset ||
          !source ||
          !["image/png", "image/jpeg"].includes(source.mime) ||
          source.bytes.length > 300_000
        ) {
          warn(
            "missing-image",
            "Ảnh bị thiếu, không hỗ trợ hoặc lớn hơn 300 KB. Chuyển thành PNG/JPEG nhỏ và nhập lại.",
            q.id,
          );
          continue;
        }
        let binary = "";
        for (let i = 0; i < source.bytes.length; i += 32768)
          binary += String.fromCharCode(...source.bytes.subarray(i, i + 32768));
        (q.content.images ??= []).push({
          id: await stableId(`${q.id}:image:${image.assetId}`),
          src: `data:${source.mime};base64,${btoa(binary)}`,
          alt: image.alt || asset.alt || "Ảnh trong đề",
        });
      }
      if (
        block.kind === "paragraph" &&
        block.inlines.some(
          (i) => i.kind === "equation" && i.status !== "editable",
        )
      )
        warn(
          "unsupported-equation",
          "Công thức chưa chuyển được; cần nhập LaTeX hoặc sửa trong Word.",
          q.id,
        );
      if (block.kind === "unsupported")
        warn(
          "unsupported-content",
          `Nội dung chưa hỗ trợ: ${block.label}.`,
          q.id,
        );
    }
  }
  for (const diagnostic of document.diagnostics)
    warn(
      /image/.test(diagnostic.code)
        ? "missing-image"
        : /equation|omml|math/.test(diagnostic.code)
          ? "unsupported-equation"
          : "document-" + diagnostic.code,
      diagnostic.message,
      undefined,
      diagnostic.path,
    );
  const def: QuizDefinition = {
    schemaVersion: 1,
    id: await stableId(`${seed}:quiz`),
    title: document.title.replace(/\.docx$/iu, "").slice(0, 160),
    instructions: "",
    questions: candidates.map((c) => c.question),
    reviewState: "NEEDS_REVIEW",
    diagnostics,
    source: {
      name: document.title,
      documentId: document.id,
      sourceId: document.sourceId,
      text: documentText(document),
    },
  };
  return readQuizDefinition(def);
}
