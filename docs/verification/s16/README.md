# S16 · Bốn công cụ dạy học

Đợt này tiếp tục [đối chiếu S15](../s15/README.md) và [kế hoạch S16](plan.md). Các mã dưới đây lấy từ [danh mục NoteRenderer](../../research/noterenderer-feature-catalog.md). Mỗi hàng mới đáp ứng một phần yêu cầu của nhóm.

| Mã | Thao tác để thử | Giới hạn |
|---|---|---|
| NR-MATH-002 | Mở [Đồ thị hàm số](graphs.md), thêm hàm thứ hai và đổi hệ số chung. Có thể đặt tối đa sáu hàm trên cùng một hệ trục, lưu rồi sửa từng hàm. | Chưa tự tìm giao điểm hay tô miền nghiệm hệ bất phương trình. |
| Mạch điện | Chọn [Sơ đồ mạch điện](circuit.md), đóng công tắc, thử hai mẫu nối tiếp và song song rồi sửa giá trị điện trở. | Một nguồn điện một chiều lý tưởng. Không tính mạch xoay chiều hay quá trình quá độ. |
| NR-CHEM-002 | Mở [Bảng tuần hoàn](chemistry.md), tìm Sắt bằng tên, Fe hoặc 26. Chèn thông tin dạng văn bản vào bài. | Có 118 nguyên tố. Bảng chỉ ghi nguyên tử khối chuẩn khi có dữ liệu. Chưa có bảng tính tan. |
| NR-BIO-002 | Vào Phòng khoa học, chọn Cấu tạo tế bào. Đổi giữa tế bào động vật và tế bào lá cây. Ẩn tên để đặt câu hỏi, sau đó mở từng đáp án. | Sơ đồ tĩnh minh họa 5 hoặc 8 bộ phận. Chưa có các giai đoạn phân bào hoặc dịch mã. |

## Kiểm tra trên máy

- Bản dựng cục bộ tại cổng 5276. Đã kiểm tra trang giới thiệu ở chiều rộng 390 và 1440 px.
- Trên màn hình hẹp, sơ đồ tế bào dùng số lớn trên hình và danh sách tên bên dưới. Ảnh chèn từ khung 375 px có kích thước 1440 × 960, giữ nhãn theo trạng thái đang ẩn hoặc hiện. Đã thử tải lại bài, chọn hình rồi bấm Sửa thí nghiệm.
- Bộ thử kiểm tra dữ liệu sơ đồ, từ chối vị trí và trạng thái ẩn tên không hợp lệ. Đã phân biệt tên truy cập của nút chỉnh sửa linh kiện trong bảng kết quả với nút trên sơ đồ.
- Bản dựng, 301/301 bài Node và 30/30 bài Chrome trong lần chạy tích hợp cuối đều đạt. Bộ thử Chrome bao gồm máy tính, trình soạn bài, đồ thị cũ và mới, thư viện công cụ, chỉnh sửa mạch và thao tác chèn vào trang. Đã có lần chạy ban đầu không mở được hình bằng cách nhấp đúp sau khi tải lại. Ca tế bào dùng công cụ Chọn và nút Sửa thí nghiệm để kiểm tra luồng mở lại.
- Đã kiểm tra xuất bài giảng. Chưa kiểm tra riêng từng công cụ mới khi xuất PDF và PNG.

## Phạm vi bàn giao

Thay đổi chỉ có trên máy. Tài liệu trong thư mục này và các tệp kiểm thử mới đang bị bỏ qua theo quy tắc Git của dự án. Khi đóng gói thay đổi cần chọn riêng những tệp này nếu muốn lưu chúng trong kho mã.
