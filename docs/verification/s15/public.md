# S15 · Trang công khai và lớp học

Đã chạy Playwright trên Chrome với Vite cục bộ tại cổng 5261 và bật S10. Các yêu cầu ra ngoài máy bị chặn trong trình duyệt thử nghiệm. API lớp học được mô phỏng.

- Tại 1366 × 768 và 320 × 768, cả 16 lượt quét axe trên `/`, `/help`, `/privacy`, `/updates`, `/classroom` (chưa đăng nhập), `/join` (có mã), `/capture` (mã sai) và trang 404 đều không ghi nhận vi phạm tự động hoặc tràn ngang.
- Đã tái hiện lỗi mất tên khi quay lại biểu mẫu vào lớp bằng sự kiện `visibilitychange`. Sau khi sửa, tên vẫn còn. Đã kiểm tra việc đổi mã mời trong cùng tab, gỡ mã khỏi thanh địa chỉ, giữ tham số truy vấn, báo mã sai và đưa con trỏ về ô nhập.
- Tại 640 × 260, đã thử đóng trình đơn bằng Escape, kiểm tra tiêu điểm, mở mục Hỏi đáp và giữ lựa chọn PDF, điều chỉnh chiều cao tam giác bằng phím End. Tất cả đều đạt. Đã giới hạn chiều cao trình đơn, sửa liên kết bỏ qua phần đầu trang lớp học và điều chỉnh hướng dẫn khi tắt phòng học.
- `node --check` cho hai kịch bản kiểm tra và `git diff --check -- src/site` đều đạt.

Chưa kiểm tra tài khoản thật, gửi ảnh, phòng đang hoạt động, cấu hình tắt lớp học trong bản phát hành hoặc trình đọc màn hình. Kiểm tra axe tự động chỉ bao phủ các trạng thái đã nêu.
