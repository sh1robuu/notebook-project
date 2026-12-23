# S16 — Nhiều hàm số trên một hệ trục

Trong Công cụ toán, chọn Đồ thị hàm số rồi Thêm hàm số. Mỗi hình chứa tối đa sáu hàm với màu riêng và chú giải trên hình. Các hàm dùng chung hệ số a, b, c, m, k trong khoảng từ −10 đến 10. Có thể nhập số thập phân hoặc kéo thanh trượt với bước 0,01, 0,1, 0,5 hoặc 1. Đổi bước sẽ làm tròn giá trị hiện tại theo bước mới.

Hình một hàm vẫn dùng cấu trúc phiên bản 1. Các trường tùy chọn `additionalCurves` và `parameterSteps` lưu phần mở rộng. Khi nhập, chương trình kiểm tra từng biểu thức, hệ số, màu và dữ liệu lấy mẫu. Bản cũ chưa hỗ trợ các trường mở rộng có thể từ chối hình mới.

## Kiểm chứng tại máy

- `node --test tests/unit/s16-graphs.test.ts tests/unit/s15-math.test.ts` đạt 5/5, gồm kiểm tra dữ liệu giả mạo ở đường thứ hai và tương thích hình một hàm.
- Playwright dùng Google Chrome với Vite tại cổng 5271, chạy `tests/e2e/s15-graphs.spec.ts` và `tests/e2e/s16-graphs.spec.ts` đạt 2/2 trong lần chạy lại. Lần chạy đầu mất ô nhập ở bài S15. Bài S16 kiểm tra lỗi biểu thức, hai màu nét, chú giải, hệ số, xuất và đọc dữ liệu bài giảng, sửa và xóa hàm đầu. Hộp thoại không tràn ngang ở chiều rộng 320, 390, 768 và 1440 px.
- Chưa tự đánh dấu hoặc tính tọa độ giao điểm. Chưa kiểm tra riêng đầu ra PDF hay PNG.
