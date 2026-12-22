import type { TutorJobStatus, TutorLevel, TutorProviderStatus } from "../../../modules/classroom/tutor-types.ts";

export const levels: Record<TutorLevel, string> = { KNOW: "Biết", UNDERSTAND: "Hiểu", APPLY: "Vận dụng" };
export const jobStates: Record<TutorJobStatus, string> = { QUEUED: "Đang chờ", RUNNING: "Đang xử lý", COMPLETED: "Đã xử lý", FAILED: "Không hoàn tất", CANCELLED: "Đã hủy", EXPIRED: "Đã hết hạn" };
export const providerStates: Record<TutorProviderStatus, string> = { UNCONFIGURED: "Chưa cấu hình nhà cung cấp", CHECKING: "Đang kiểm tra mô hình", READY: "Mô hình sẵn sàng", RATE_LIMITED: "Nhà cung cấp đang giới hạn yêu cầu", UNAVAILABLE: "Mô hình chưa dùng được", DISABLED: "AI đang tắt" };
