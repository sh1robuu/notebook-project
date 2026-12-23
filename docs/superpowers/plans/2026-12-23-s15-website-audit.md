# S15 · Rà soát Noteboard và nâng cấp công cụ dạy học

Mốc đối chiếu là 470decb trên main. Thực hiện trên bản cục bộ. Giữ nguyên dữ liệu người dùng, không đưa thay đổi lên máy chủ. Nguồn so sánh là hướng dẫn NoteRenderer 1.4.9, danh mục nghiên cứu S14 và mã hiện có. Không quy đổi số thẻ mở được thành tỷ lệ hoàn thành.

## Thứ tự thực hiện

- [x] P0 · Kiểm tra kết quả tích phân trong src/modules/math/definiteIntegral.ts. Viết ca tái hiện với hàm tuần hoàn, cực, cận đảo và sai miền trước khi sửa. So với giá trị giải tích, từ chối kết quả chưa hội tụ. Chạy lại bộ test máy tính.
- [x] P1 · Kiểm tra src/site và màn hình lớp học ở chiều rộng điện thoại và máy tính. Sửa khả năng đọc, điều hướng, trạng thái trống/lỗi và bàn phím. Ghi bằng chứng vào public.md.
- [x] P1 · Thử từng nhóm điều khiển của bảng trong src/app, từ thanh công cụ đến menu nhỏ, trang, tài liệu và trình chiếu. Sửa lỗi tràn, tiêu điểm, cách gọi công cụ. Ghi lại kích thước và đường thao tác trong editor.md.
- [x] P1 · Bổ sung thanh trượt tham số a, b, c, m, k cho GraphDialog, lưu được công thức và giá trị khi mở lại, giữ tương thích hình cũ. Kiểm tra chữ trong sin, tan, exp, hệ số âm, biến liền nhau, nhập sai, kéo nhanh, chèn và chỉnh lại ngay trên bảng.
- [x] P1 · Rà soát mô hình và thao tác trong src/app/science và src/modules/science. Thêm công cụ khai thác số đo, chạy tests/science và phân loại từng mục Vật lí trong science.md.
- [x] P2 · Đối chiếu các nhóm tính năng trong docs/research với các điểm vào thật của ứng dụng. Ghi khoảng trống, mức kiểm chứng, cách nâng cấp tiếp trong docs/verification/s15/README.md.
- [x] Kiểm tra tích hợp bằng bản dựng Vite, bộ kiểm thử đơn vị, Chrome, kiểm tra lại bố cục hẹp/rộng, lưu và mở lại. Ghi cả lỗi chưa xác minh được. Xem git diff --check và trạng thái Git trước khi bàn giao.

## Kết quả và ưu tiên tiếp theo

Đã thực hiện các đầu việc trên. Xem [báo cáo đối chiếu và bằng chứng](../../verification/s15/README.md). Giữ nguyên phạm vi cục bộ.

1. Kiểm tra lớp học thật trên môi trường thử riêng với hai vai trò. Đo thời gian gửi, nhận bài và khôi phục sau mất mạng. Đo lại bảng 10.000 nét trên máy có bút trước khi kết luận về tốc độ.
2. Mở rộng đồ thị nhiều hàm trên cùng hệ trục. Cho nhập số trực tiếp và đổi bước của từng hệ số. Kiểm tra giao điểm, miền xác định và tệp bài cũ.
3. Thêm công cụ giải mạch điện một chiều cho nối tiếp và song song. So kết quả với bộ bài mẫu, báo mạch hở và ngắn mạch. Ưu tiên các bài Vật lí đang thiếu theo danh sách trong science.md.
4. Bổ sung công cụ chuyên môn riêng cho Hóa và Sinh, bắt đầu từ bảng tuần hoàn và sơ đồ tế bào có nhãn. Rà soát nội dung với giáo viên trước khi mở rộng.
