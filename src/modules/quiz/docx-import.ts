import { inspectDocx } from "../documents/import.ts";
import { quizFromDocument } from "./import.ts";
import type { QuizDefinition } from "./types.ts";
export async function inspectQuizDocx(
  file: File,
  signal: AbortSignal,
  progress: (message: string) => void,
): Promise<QuizDefinition> {
  const imported = await inspectDocx(file, signal, progress);
  signal.throwIfAborted();
  progress("Đang nhận dạng câu hỏi và đáp án…");
  const candidate = await quizFromDocument(imported);
  signal.throwIfAborted();
  return candidate;
}
