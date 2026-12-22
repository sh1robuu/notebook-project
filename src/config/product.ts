/** Central public identity. The existing brand is preserved across site and editor. */
const name = "Noteboard";
export const product = {
  name,
  siteUrl: "https://noteboardbymaikhuyen.vercel.app",
  title: `${name} — Bảng giảng dạy điện tử cho giáo viên`,
  description:
    "Viết trên bảng, vẽ đồ thị và ghi chú lên PDF, Word hoặc PowerPoint. Bảng cá nhân tự lưu trong trình duyệt, không cần đăng nhập.",
} as const;
