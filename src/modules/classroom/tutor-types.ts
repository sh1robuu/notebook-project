import type { ActivityReceipt } from "./quiz-types.ts";

export type TutorLevel = "KNOW" | "UNDERSTAND" | "APPLY";
export type TutorInput = "text" | "math" | "image";
export type TutorProviderStatus = "UNCONFIGURED" | "CHECKING" | "READY" | "RATE_LIMITED" | "UNAVAILABLE" | "DISABLED";
export type TutorProvider = { id: string; model: string; supportsImages: boolean; status: TutorProviderStatus };
export type TutorQuestion = { id: string; level: TutorLevel; prompt: string; criterion: string };
export type TutorDraft = {
  title: string; topic: string; objective: string; context: string;
  mode: "individual" | "group"; maxAttempts: number; maxQuestions: number;
  inputs: TutorInput[]; providerId: string; model: string; consent: true; questions: TutorQuestion[];
};
export type TutorActivity = TutorDraft & { id: string; version: number; revision: number; enabled: boolean };
export type PublicTutorActivity = Pick<TutorActivity, "id" | "title" | "topic" | "objective" | "mode" | "maxAttempts" | "maxQuestions" | "inputs" | "enabled" | "version">;
export type TutorSession = {
  id: string; activityId: string; attempt: number; revision: number; question: Pick<TutorQuestion,"id"|"level"|"prompt"> | null;
  status: "ACTIVE" | "COMPLETED" | "QUESTION_LIMIT" | "ENDED";
};
export type TutorJobStatus = "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED" | "CANCELLED" | "EXPIRED";
export type TutorJobKind = "assess" | "reference" | "transcribe";
export type TutorUsage = { inputTokens: number | null; outputTokens: number | null; estimatedMicrousd: number | null };
export type TutorSuggestion = { kind: "assess"; criterionMet: boolean; feedback: string; explanation: string; uncertain: boolean }
  | { kind: "reference"; draft: string } | { kind: "transcribe"; text: string; uncertain: boolean };
export type TutorReview = {
  revision: number; decision: "approve" | "reject" | "revise"; criterionMet: boolean;
  feedback: string; reason: string; release: boolean; reviewedAt: string;
};
export type TeacherTutorJob = {
  id: string; activityId: string | null; sessionId: string | null; participantId: string | null;
  questionId: string | null; kind: TutorJobKind; state: TutorJobStatus; revision: number;
  providerId: string; model: string; createdAt: string; finishedAt: string | null;
  failure: string | null; answer: string | null; result: TutorSuggestion | null;
  usage: TutorUsage; review: TutorReview | null; history: TutorReview[];
};
export type StudentTutorJob = {
  id: string; questionId: string | null; kind: "assess" | "transcribe"; state: TutorJobStatus;
  failure: string | null; released: { criterionMet: boolean; feedback: string } | null;
  transcription: {text:string; uncertain:boolean} | null;
};
export type TeacherTutorView = {
  revision: number; enabled: boolean; activity: TutorActivity | null; providers: TutorProvider[];
  providerStatus: TutorProviderStatus; attempts: (TutorSession & {label: string; activityVersion: number})[];
  jobs: TeacherTutorJob[];
  usage: {roomRequests:number; roomRequestLimit:number; teacherRequestLimit:number; providerRequestLimit:number; concurrencyLimit:number; timeoutSeconds:number};
};
export type StudentTutorView = {
  revision: number; enabled: boolean; activity: PublicTutorActivity | null; session: TutorSession | null;
  answerJobs: StudentTutorJob[]; canStart: boolean;
};
export type TeacherTutorCommand =
  | {type:"publishActivity"; draft:TutorDraft; approved:true; expectedRevision:number}
  | {type:"setEnabled"; enabled:boolean; expectedRevision:number}
  | {type:"draftReference"; objective:string; question:string; providerId:string; model:string}
  | {type:"checkProvider"; providerId:string; model:string}
  | {type:"review"; jobId:string; expectedRevision:number; decision:TutorReview["decision"]; criterionMet:boolean; feedback:string; reason:string; release:boolean}
  | {type:"cancel"; jobId:string};
export type StudentTutorCommand =
  | {type:"start"; activityId:string}
  | {type:"answer"; sessionId:string; questionId:string; kind:"text"|"math"; text:string; transcriptionJobId?:string}
  | {type:"transcribe"; sessionId:string; questionId:string; mediaId:string}
  | {type:"end"; sessionId:string}
  | {type:"cancel"; jobId:string};
export type TutorViewResponse<T> = {tutor:T; csrfToken:string; receipt?:ActivityReceipt};
