import type {
  QuizDefinition,
  PublicQuizDefinition,
  QuizAnswer,
} from "../quiz/types.ts";
export type QuizDraft = {
  definition: QuizDefinition;
  revision: number;
  updatedAt: string;
};
export type QuizVersion = {
  id: string;
  quizId: string;
  number: number;
  definition: QuizDefinition;
  publishedAt: string;
};
export type QuizState =
  "DRAFT" | "LOBBY" | "RUNNING" | "LOCKED" | "FINISHED" | "REVIEWED";
export type QuizSession = {
  id: string;
  quizId: string;
  versionId: string;
  definition: PublicQuizDefinition;
  state: QuizState;
  revision: number;
  epoch: number;
  durationSeconds: number;
  deadline: string | null;
  createdAt: string;
  resultsReleased: boolean;
};
export type QuizResponse = {
  id: string;
  attemptId: string;
  sessionId: string;
  questionId: string;
  participantId: string;
  answer: QuizAnswer;
  revision: number;
  acceptedAt: string;
  receiptId: string;
};
export type QuizGrade = {
  answerId: string;
  points: number | null;
  maxPoints: number;
  status: "scored" | "ungraded";
  correct: boolean | null;
  revision: number;
  comment: string;
};
export type QuizReport = {
  sessionId: string;
  participants: {
    id: string;
    displayName: string;
    answered: number;
    missing: number;
    points: number;
    maxPoints: number;
    ungraded: number;
  }[];
  responses: QuizResponse[];
  grades: QuizGrade[];
};
export type TeacherQuizView = {
  roomId: string;
  revision: number;
  serverTime: string;
  drafts: QuizDraft[];
  versions: QuizVersion[];
  sessions: QuizSession[];
  reports: QuizReport[];
};
export type StudentQuizView = {
  roomId: string;
  revision: number;
  serverTime: string;
  sessions: QuizSession[];
  responses: QuizResponse[];
  grades: QuizGrade[];
};
export type ActivityReceipt = {
  id: string;
  resourceId: string;
  revision: number;
  acceptedAt: string;
};
export type TeacherQuizCommand =
  | { type: "saveDraft"; definition: QuizDefinition; expectedRevision: number }
  | { type: "deleteDraft"; quizId: string; expectedRevision: number }
  | { type: "publishQuiz"; quizId: string; expectedRevision: number }
  | { type: "createSession"; versionId: string; durationSeconds: number }
  | {
      type:
        | "openLobby"
        | "startQuiz"
        | "lockQuiz"
        | "finishQuiz"
        | "releaseResults";
      sessionId: string;
      expectedRevision: number;
    }
  | {
      type: "gradeEssay";
      sessionId: string;
      answerId: string;
      expectedRevision: number;
      points: number;
      comment: string;
      reason: string;
    };
export type StudentQuizCommand = {
  type: "answer";
  sessionId: string;
  versionId: string;
  epoch: number;
  questionId: string;
  expectedAnswerRevision: number;
  answer: QuizAnswer;
};
