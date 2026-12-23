# S15 — Trình biên tập bảng

Kiểm tra cục bộ tại `/app` bằng Playwright và Chrome headless trên Windows, cổng 5262. Các kích thước nhỏ dùng mô phỏng cảm ứng. Không chạy build, không triển khai.

## Kết quả

| Hạng mục | Quan sát và kiểm tra lại |
| --- | --- |
| Thanh dưới | Ở 320 × 568, thanh dưới tràn ngang 4 px. Số trang rút gọn ở chiều rộng đến 410 px, giữ lời đọc đầy đủ cho trình đọc màn hình. Độ tràn đo lại bằng 0 px với một trang. |
| Hình vẽ | Ở 844 × 390, menu kết thúc tại y = 423. Sau sửa, đáy ở y = 382 và menu có thể cuộn. Ở 667 × 320, đáy ở y = 312. |
| Công cụ và trình chiếu | Tại 320 × 568, 667 × 320, 844 × 390 và 1440 × 900, mở được Hình vẽ, cài đặt và bảng màu phụ. Alt+P từng đổi Chọn sang Bút viết, nay giữ nguyên Chọn. Escape thoát trình chiếu. |
| Menu | Kiểm tra vị trí của cài đặt trang, tài liệu, hiển thị và menu chuột phải ở 320, 390, 768, 844 px. Các khung nằm trong màn hình, nội dung dài cuộn dọc. Trên máy tính, nhấn End rồi Tab rời menu chuột phải đã đóng menu. |
| Vẽ | Vẽ một nét bằng chuột, Ctrl+Z và Ctrl+Y lần lượt cho số nét 1, 0, 1. |
| Xuất và nhập | Xóa rồi nhập lại chiều rộng vùng xuất, tránh đưa NaN vào ô số. Chuyển sang xuất trang hiện tại. Đã tải và kiểm tra chữ ký PNG (115747 byte) và PDF (1508 byte). Nhập nối PDF vừa xuất, số trang tăng từ 1 lên 2. |

## Giới hạn

Máy chủ Vite ban đầu có lần tải chậm, các lần kiểm tra nét vẽ không ổn định và một lần lỗi 504 khi tải thư viện. Chạy lại với cache Vite riêng và tắt theo dõi thay đổi tệp đã xuất và nhập thành công. Chưa đối chiếu từng điểm ảnh, thử PDF có mật khẩu, tài liệu lớn, máy đọc màn hình, thiết bị thật hay trình duyệt khác. Các kịch bản thử cục bộ nằm trong `tmp/s15-editor/`.
