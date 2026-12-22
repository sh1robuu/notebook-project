export const classroomEnabled =
  import.meta.env.DEV || import.meta.env.VITE_CLASSROOM_ENABLED === "true";
export const participationEnabled =
  classroomEnabled && import.meta.env.VITE_S10_ENABLED === "true";
export const quizEnabled =
  participationEnabled && import.meta.env.VITE_S11_ENABLED === "true";
