import type { ActivityReceipt } from "./quiz-types.ts";
export type PredictionOption = { id: string; text: string };
export type Prediction = {
  id: string;
  round: number;
  revision: number;
  prompt: string;
  options: PredictionOption[];
  state: "DRAFT" | "OPEN" | "LOCKED" | "REVEALED";
  observation: string;
};
export type PredictionTally = {
  optionId: string;
  online: number;
  manual: number;
  total: number;
};
export type PredictionVote = {
  predictionId: string;
  round: number;
  optionId: string;
  revision: number;
  acceptedAt: string;
  receiptId: string;
};
export type TeacherPredictionView = {
  roomId: string;
  revision: number;
  serverTime: string;
  prediction: Prediction | null;
  tally: PredictionTally[];
  responseCount: number;
};
export type StudentPredictionView = {
  roomId: string;
  revision: number;
  serverTime: string;
  prediction: Prediction | null;
  vote: PredictionVote | null;
  tally: PredictionTally[] | null;
};
export type TeacherPredictionCommand =
  | { type: "createPrediction"; prompt: string; options: PredictionOption[] }
  | {
      type:
        | "openPrediction"
        | "lockPrediction"
        | "revealPrediction"
        | "resetPrediction";
      predictionId: string;
      round: number;
      expectedRevision: number;
    }
  | {
      type: "recordObservation";
      predictionId: string;
      round: number;
      expectedRevision: number;
      observation: string;
    }
  | {
      type: "manualTally";
      predictionId: string;
      round: number;
      expectedRevision: number;
      counts: { optionId: string; count: number }[];
    };
export type StudentPredictionCommand = {
  type: "vote";
  predictionId: string;
  round: number;
  optionId: string;
  expectedVoteRevision: number;
};
export type PredictionReceipt = ActivityReceipt;
