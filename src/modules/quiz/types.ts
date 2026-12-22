/** S11 wire contracts. Only teacher routes carry QuizDefinition and answer keys. */
export type QuizContent = {
  text: string;
  images?: { id: string; src: string; alt: string }[];
  tables?: { rows: string[][] }[];
};
export type QuizQuestionType =
  | "single"
  | "multiple"
  | "boolean"
  | "boolean-group"
  | "text"
  | "numeric"
  | "essay";
export type QuizOption = { id: string; text: string };
export type QuizAnswerKey =
  | { kind: "choices"; optionIds: string[] }
  | { kind: "boolean"; value: boolean }
  | { kind: "boolean-group"; values: Record<string, boolean> }
  | { kind: "text"; accepted: string[]; caseSensitive: boolean }
  | { kind: "numeric"; value: string; tolerance: string };
export type QuizAnswer =
  | { kind: "choices"; optionIds: string[] }
  | { kind: "boolean"; value: boolean }
  | { kind: "boolean-group"; values: Record<string, boolean> }
  | { kind: "text" | "numeric" | "essay"; text: string };
export type AnswerPayload = QuizAnswer;
export type QuizDiagnostic = {
  code: string;
  message: string;
  severity: "warning" | "error";
  questionId?: string;
  source?: string;
};
export type QuizQuestion = {
  id: string;
  type: QuizQuestionType;
  content: QuizContent;
  options: QuizOption[];
  subitems: QuizOption[];
  points: number;
  key: QuizAnswerKey | null;
  explanation: string;
  reviewed: boolean;
  provenance?: {
    part: string;
    path: string;
    number?: string;
    sourceText?: string;
  };
};
export type QuizDefinition = {
  schemaVersion: 1;
  id: string;
  title: string;
  instructions: string;
  questions: QuizQuestion[];
  reviewState: "NEEDS_REVIEW" | "READY";
  /** Teacher explicitly handled or accepted every import warning against the source. */
  importReviewed?: boolean;
  diagnostics?: QuizDiagnostic[];
  source?: {
    name: string;
    documentId: string;
    sourceId: string | null;
    text: string;
  };
};
export type PublicQuizQuestion = Pick<
  QuizQuestion,
  "id" | "type" | "content" | "options" | "subitems" | "points"
>;
export type PublicQuizDefinition = Pick<
  QuizDefinition,
  "schemaVersion" | "id" | "title" | "instructions"
> & { questions: PublicQuizQuestion[] };
export type QuizScore = {
  status: "scored" | "ungraded";
  points: number | null;
  maxPoints: number;
  correct: boolean | null;
};
