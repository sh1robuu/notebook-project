import { classroomRequest, roomPath } from "./api.ts";
import type {
  ActivityReceipt,
  TeacherQuizView,
  StudentQuizView,
  TeacherQuizCommand,
  StudentQuizCommand,
} from "./quiz-types.ts";
import type {
  TeacherPredictionView,
  StudentPredictionView,
  TeacherPredictionCommand,
  StudentPredictionCommand,
} from "./prediction-types.ts";

export const activityApi = {
  teacherQuiz: (roomId: string, signal?: AbortSignal) =>
    classroomRequest<{ quiz: TeacherQuizView }>(roomPath(roomId) + "/quiz", {
      signal,
    }),
  studentQuiz: (signal?: AbortSignal) =>
    classroomRequest<{ quiz: StudentQuizView; csrfToken: string }>(
      "/participant/quiz",
      { signal },
    ),
  teachQuiz: (
    roomId: string,
    body: TeacherQuizCommand,
    csrfToken: string,
    key: string,
    signal?: AbortSignal,
  ) =>
    classroomRequest<{ quiz: TeacherQuizView; receipt: ActivityReceipt }>(
      roomPath(roomId) + "/quiz/commands",
      { body, csrfToken, key, signal },
    ),
  answer: (
    body: StudentQuizCommand,
    csrfToken: string,
    key: string,
    signal?: AbortSignal,
  ) =>
    classroomRequest<{ quiz: StudentQuizView; receipt: ActivityReceipt }>(
      "/participant/quiz/commands",
      { body, csrfToken, key, signal },
    ),
  teacherPrediction: (roomId: string, signal?: AbortSignal) =>
    classroomRequest<{ prediction: TeacherPredictionView }>(
      roomPath(roomId) + "/prediction",
      { signal },
    ),
  studentPrediction: (signal?: AbortSignal) =>
    classroomRequest<{ prediction: StudentPredictionView; csrfToken: string }>(
      "/participant/prediction",
      { signal },
    ),
  teachPrediction: (
    roomId: string,
    body: TeacherPredictionCommand,
    csrfToken: string,
    key: string,
    signal?: AbortSignal,
  ) =>
    classroomRequest<{
      prediction: TeacherPredictionView;
      receipt: ActivityReceipt;
    }>(roomPath(roomId) + "/prediction/commands", {
      body,
      csrfToken,
      key,
      signal,
    }),
  vote: (
    body: StudentPredictionCommand,
    csrfToken: string,
    key: string,
    signal?: AbortSignal,
  ) =>
    classroomRequest<{
      prediction: StudentPredictionView;
      receipt: ActivityReceipt;
    }>("/participant/prediction/commands", { body, csrfToken, key, signal }),
};
