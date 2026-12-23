export const SDK_VERSION = "5.6.0";
export const MAX_ARCHIVE_BYTES = 250_000_000;
export const MAX_SHAPES = 20_000;
export const MAX_PAGES = 200;
export const MAX_WORLD_COORDINATE = 1_000_000;
export class WorkspaceError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "WorkspaceError";
    this.code = code;
  }
}
export function storageError(error: unknown): WorkspaceError {
  if (error instanceof WorkspaceError) return error;
  const value = error as { name?: string; inner?: { name?: string } };
  const name = value?.inner?.name ?? value?.name;
  if (name === "QuotaExceededError")
    return new WorkspaceError(
      "quota",
      "Trình duyệt đã hết chỗ lưu. Giữ thẻ này mở và tải bài xuống trước khi dọn dung lượng.",
    );
  if (name === "SecurityError" || name === "InvalidStateError")
    return new WorkspaceError(
      "denied",
      "Không truy cập được bộ nhớ trình duyệt. Kiểm tra quyền lưu và sao lưu bài giảng.",
    );
  if (name === "VersionError")
    return new WorkspaceError(
      "version",
      "Cần cập nhật ứng dụng để mở lại bài. Dữ liệu vẫn còn.",
    );
  if (name === "DatabaseClosedError")
    return new WorkspaceError(
      "closed",
      "Ứng dụng đã ngắt kết nối để cập nhật. Hãy tải bài xuống trước khi mở lại.",
    );
  if (name === "AbortError")
    return new WorkspaceError(
      "aborted",
      "Quá trình lưu bị gián đoạn. Bản lưu trước vẫn còn.",
    );
  return new WorkspaceError(
    "storage",
    error instanceof Error
      ? error.message
      : "Trình duyệt không lưu được. Hãy giữ thẻ này mở và tải bản sao xuống.",
  );
}
export function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
