# S17 · Dùng bút, tính nhẩm và cắt đề bài

[Thứ tự triển khai](plan.md) · [Bút](pen.md) · [Cắt PDF](pdf.md) · [Chèn khoảng trống](space.md)

1. Vẽ một nét bằng đầu bút có cảm biến lực. Nếu ấn đủ mạnh và hình được nhận ra, bảng chuẩn hóa nét khi nhấc bút. Hoàn tác một lần để trở lại nét tay.
2. Viết các chữ số và phép tính cơ bản thành từng ký hiệu riêng trên một dòng. Sau khi dừng viết, kiểm tra cách đọc ngay trên thanh kết quả. Chọn Chèn để đặt đáp số cạnh phép tính và giữ nguyên nét gốc. Khi dùng bàn phím, thử 2x3, (2+3)×4 hoặc 1,5+2. Trong Công thức, có thể nhập cả phân số và căn đơn giản bằng LaTeX. Để tắt, mở Công cụ toán và chọn Tự tính trên bảng.
3. Tài liệu → Nhập PDF → chọn trang → khoanh vùng → Chừa khoảng viết → Chèn vào bảng hiện tại. Nếu muốn tách hai câu, đặt vạch chia giữa chúng. Chọn 100% để viết phía dưới. Có thể cắt nhiều lần hoặc nới thêm chỗ giữa hai ảnh thông qua Cài đặt trang → Chèn khoảng trống trên trang bảng thường.

## Giới hạn

- Nhận diện cục bộ bằng so khớp mẫu nét. Dễ đọc sai chữ số liền nhau hoặc viết chồng. Không giải phương trình, nhận dạng công thức hai chiều hay đọc ảnh đề. Kết quả đã chèn là văn bản tĩnh.
- Khi chọn chèn vùng, vùng chọn trở thành ảnh. Các trang nhập toàn bộ dưới dạng nền tài liệu giữ nguyên khổ.
- Áp lực được mô phỏng bằng Chrome. Chưa có số đo trên bút vật lý.

## Đối chiếu

Đã xem [hướng dẫn NoteRenderer](https://noterenderer.io.vn/huong-dan) về cắt PDF và đưa ảnh lên bảng. Thiết kế khoảng viết lấy theo yêu cầu trong dự án. Chưa xác nhận thao tác giống hệt trên phần mềm gốc.

## Kết quả kiểm tra

Bản dựng đã qua, 311/311 ca Node và 23/23 ca Chrome đạt. Trong đợt đầu hai bài chèn khoảng trống không mở được bảng. Đã sửa thứ tự khởi tạo ô Công thức và kiểm tra lại thành công. Sau khi chỉnh tên tệp PDF, đã dựng lại và chạy lại 9/9 ca cho S17 thành công. Tệp kiểm thử và báo cáo thuộc những thư mục Git bỏ qua.
