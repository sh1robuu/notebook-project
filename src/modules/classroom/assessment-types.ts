export type RubricCriterion = {
  id: string;
  name: string;
  description: string;
  maxPoints: number;
};
export type RubricDraft = {
  id: string;
  revision: number;
  title: string;
  criteria: RubricCriterion[];
};
export type RubricVersion = Omit<RubricDraft, "revision"> & {
  rubricId: string;
  version: number;
};
export type TaskRubric = {
  taskId: string;
  versionId: string;
  revision: number;
};
export type CriterionScore = { criterionId: string; points: number };
export type ProductGrade = {
  productId: string;
  versionId: string;
  revision: number;
  scores: CriterionScore[];
  total: number;
  maxPoints: number;
  comment: string;
  released: boolean;
};
export type TeacherGradeAudit = {
  id: string;
  productId: string;
  versionId: string;
  revision: number;
  previous: ProductGrade | null;
  next: ProductGrade;
  reason: string;
  at: string;
};
export type ReviewState =
  "assigned" | "pending" | "approved" | "changes" | "rejected" | "revoked";
export type ReviewAssignment = {
  id: string;
  reviewerId: string;
  productId: string;
  versionId: string;
  revision: number;
  state: ReviewState;
  deadline: string | null;
  scores: CriterionScore[];
  feedback: string;
  note: string;
};
export type ReviewProduct = {
  id: string;
  caption: string;
  link: string | null;
  media: {
    id: string;
    url: string;
    thumbnailUrl: string;
    width: number;
    height: number;
  }[];
};
export type StudentReviewAssignment = Omit<
  ReviewAssignment,
  "reviewerId" | "productId"
> & {
  rubric: RubricVersion;
  product: ReviewProduct | null;
};
export type TeacherAssessmentView = {
  roomId: string;
  revision: number;
  drafts: RubricDraft[];
  versions: RubricVersion[];
  assignments: TaskRubric[];
  grades: ProductGrade[];
  reviews: ReviewAssignment[];
  audit: TeacherGradeAudit[];
};
export type StudentAssessmentView = {
  roomId: string;
  revision: number;
  reviews: StudentReviewAssignment[];
  grades: (ProductGrade & { rubric: RubricVersion })[];
  received: {
    id: string;
    productId: string;
    feedback: string;
    scores: CriterionScore[];
    rubric: RubricVersion;
  }[];
};
export type TeacherAssessmentCommand =
  | {
      type: "saveRubric";
      rubricId: string;
      expectedRevision: number;
      title: string;
      criteria: RubricCriterion[];
    }
  | { type: "publishRubric"; rubricId: string; expectedRevision: number }
  | {
      type: "assignRubric";
      taskId: string;
      versionId: string;
      expectedRevision: number;
    }
  | {
      type: "gradeProduct";
      productId: string;
      versionId: string;
      expectedRevision: number;
      scores: CriterionScore[];
      comment: string;
      reason: string;
      release: boolean;
    }
  | {
      type: "assignReview";
      reviewerId: string;
      productId: string;
      versionId: string;
      deadline: string | null;
    }
  | {
      type: "moderateReview";
      assignmentId: string;
      expectedRevision: number;
      decision: "approved" | "changes" | "rejected" | "revoked";
      note: string;
    };
export type StudentAssessmentCommand = {
  type: "submitReview";
  assignmentId: string;
  expectedRevision: number;
  scores: CriterionScore[];
  feedback: string;
};
