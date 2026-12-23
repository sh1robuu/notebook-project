# S17 – Tự nắn hình theo lực bút

- Trong Bài giảng & cài đặt → Cài đặt, tùy chọn **Tự nắn hình khi ấn mạnh bút** mặc định bật, kể cả khi đọc cài đặt cũ. Chỉ áp dụng cho đầu bút ở công cụ Bút viết.
- Lực từ 0,72 trên ít nhất 55% chiều dài nét và ít nhất 4 đoạn có hai đầu đủ lực được tính là ấn mạnh. Nét quá ngắn, quá phức tạp, hở nhiều hoặc không khớp mẫu sẽ được giữ nguyên. Vẽ liền một nét. Hình gần vuông được đưa về hai cạnh bằng nhau. Hỗ trợ thêm chữ nhật, tròn, tam giác cân và đường thẳng.
- Hoàn tác lần đầu trả lại nét tay trong lịch sử phiên hiện tại. Hoàn tác lần hai xóa nét. Làm lại theo thứ tự ngược lại. Sau khi mở lại bài chỉ còn hình đã lưu.

## Kiểm chứng ngày 23/12/2026

- `node --test tests/unit/pressure-shapes.test.ts` đạt 3/3. Kiểm tra năm loại hình, nét ngắn, đè nét, thiếu cạnh, lực nhẹ và lực tăng đột ngột, dữ liệu cài đặt cũ và tắt tính năng.
- `node node_modules/@playwright/test/cli.js test -c tmp/s17-pen/playwright.config.ts` đạt 1/1 trên Google Chrome cổng 5281. Tệp kiểm tra `tests/e2e/s17-pen.spec.ts` dùng CDP gửi sự kiện bút. Kiểm tra dữ liệu bài giảng xuất ra với lực 0,91 tạo hình vuông, hai lần hoàn tác và làm lại giữ nguyên bản ghi, lực 0,27 giữ nét tay, tắt tính năng qua giao diện rồi vẽ lực 0,95 vẫn giữ nét tay.
- Chưa đo trên bút vật lý. Thiết bị chỉ báo mức lực cố định 0,5 sẽ giữ nét tay.
