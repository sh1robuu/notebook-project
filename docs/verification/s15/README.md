# S15 · Noteboard đã làm được gì so với NoteRenderer?

Đối chiếu [hướng dẫn NoteRenderer 1.4.9](https://noterenderer.io.vn/huong-dan), [danh mục chức năng](../../research/noterenderer-feature-catalog.md) và mã Noteboard. Các nhóm dưới đây tổng hợp nhiều thao tác. Mở được một mục trong trình đơn chỉ xác nhận có lối vào. “Có” ghi nhận thao tác chính. “Một phần” nêu rõ phần chưa làm được. Không suy ra độ tương đương của hai sản phẩm bằng cách cộng số hàng.

## Bảng giảng và Toán

| Mã | Mức | Đối chiếu thao tác |
|---|---|---|
| NR-NB-001 | Một phần | Đặt tên, lưu trên máy và khôi phục .teachboard. Chưa có thư mục dự án và đồng bộ Drive. |
| NR-NB-002 | Có | Chia trang, đổi trang, chọn giấy, khổ, màu, hướng và bảng nháp. |
| NR-NB-003 | Có | Bút, đánh dấu, nét đứt, tẩy nét, tẩy một phần, laser. Chưa thử độ nhạy bút trên thiết bị thật. |
| NR-NB-004 | Một phần | Có nhận dạng hình và chọn hình. Chưa xác nhận hết các kiểu nét giữ để nắn hình. |
| NR-NB-005 | Có | Chọn, di chuyển, đổi kích thước, ảnh, hoàn tác và làm lại. Cắt ảnh chưa thử lại trong đợt này. |
| NR-NB-006 | Một phần | Ghi nhớ công cụ khoa học yêu thích và gần đây. Chưa có bố cục thanh công cụ tùy môn. |
| NR-NB-007 | Một phần | Có trình chiếu. Chưa có quy trình ghi vùng bảng kèm micrô tương đương. |
| NR-NB-008 | Có | Nhập tài liệu PDF, Word và PowerPoint, viết lên trang, xuất PNG/PDF. Có giới hạn khi chuyển đổi tài liệu phức tạp. |
| NR-NB-009 | Một phần | Có bảng tài liệu, hình và đường nối. Thiếu bảng tự do cùng khung chú thích liên kết đầy đủ. |
| NR-NB-010 | Một phần | Các công cụ hình và căn chỉnh chưa bao phủ tô vùng kín, căn hàng chữ viết tay và nhãn dán. |
| NR-MATH-001 | Một phần | Có nhập và hiển thị LaTeX. Chưa có kho công thức phân môn tương đương. |
| NR-MATH-002 | Một phần | Đồ thị một biến, bảng biến thiên, tham số a, b, c, m, k. Chưa có tô miền nghiệm hệ bất phương trình. |
| NR-MATH-003 | Một phần | Có hình cơ bản và nội dung GeoGebra nhúng. Chưa có bộ dựng hình động phụ thuộc và quỹ tích nội bộ. |
| NR-MATH-004 | Thiếu | Chưa có công cụ riêng cho thiết diện và khai triển khối. |
| NR-MATH-005 | Một phần | Máy tính khoa học có lượng giác và tích phân số. Thiếu thống kê, xác suất và lời giải theo bước. |

## Phòng khoa học và các môn khác

| Mã | Mức | Đối chiếu thao tác |
|---|---|---|
| NR-PHY-001 | Một phần | Sắp xếp linh kiện và nối dây. Chưa giải mạch và đo điện áp, dòng điện. |
| NR-PHY-002 | Một phần | Có lực trên mặt phẳng nghiêng. Thiếu dựng hệ lực tự do. |
| NR-PHY-003 | Một phần | Có khúc xạ, phản xạ và thấu kính. Thiếu bàn quang học nhiều linh kiện. |
| NR-PHY-004 | Một phần | Có đồ thị theo mô hình, bảng ghi số đo và CSV. Chưa ghép chuỗi tùy ý và khớp đường thực nghiệm. |
| NR-PHY-005 | Một phần | Có sóng truyền, sóng dừng. Chưa có trình vẽ các sóng chồng nhau tự do. |
| NR-PHY-006 | Một phần | Có trường điện và từ. Thiếu phối hợp nhiều nguồn tùy ý. |
| NR-PHY-007 | Một phần | Có bàn tay 3D. Chưa kiểm đủ bộ quy tắc theo mọi góc nhìn. |
| NR-PHY-008 | Một phần | Tra cứu hằng số, chọn độ chính xác và chèn vào bài. Danh mục ngắn. |
| NR-PHY-009 | Một phần | Có dụng cụ, nhãn và bố trí. Chưa phủ toàn bộ thiết bị. |
| NR-PHY-010 | Một phần | Có chạy, dừng, bước thời gian, lưu hình và số đo. Thiếu giải thích từng giai đoạn. |
| NR-PHY-011–052 | Xem [42 dòng chi tiết](science.md) | 2 có thao tác cốt lõi, 11 một phần, 29 thiếu. Đây là phạm vi danh mục Vật lí S14. Hướng dẫn 1.4.9 mục 25.4 nêu 104 thí nghiệm cho cả ba môn. |
| NR-CHEM-001–004 | Thiếu | Chưa có cân bằng phương trình, bảng tra chuyên môn, cấu trúc phân tử, thí nghiệm phản ứng riêng. Bộ lọc Hóa hiển thị khí, hằng số và dụng cụ dùng chung. |
| NR-BIO-001–004 | Thiếu | Chưa có các công cụ riêng về di truyền, tế bào, sinh thái và thí nghiệm. Bộ lọc Sinh hiện chỉ có dụng cụ chung. |
| NR-LANG-001 | Thiếu | Chưa có thẻ nghe và tra thuật ngữ tích hợp. |

## Kiểm chứng trên máy

- [Trang công khai và lớp học](public.md) · [Trình biên tập](editor.md) · [Phòng khoa học](science.md) · [Kế hoạch thực hiện](../../superpowers/plans/2026-12-23-s15-website-audit.md).
- Bản dựng npm run build thành công sau khi tách bộ nhớ đệm dựng tĩnh và tắt theo dõi tệp ở bước SSR. Còn cảnh báo tách gói và NODE_ENV. Không triển khai.
- 290 kiểm thử Node đạt. Chrome đạt 26/26 ca chọn lọc trên bản dựng, gồm 16 công cụ và 10 ca máy tính, biên tập, đồ thị, khoa học. Trang chủ qua 6 độ rộng. Kiểm thử lưu mẫu trên bảng, tải lại, mở lại đúng một mẫu, tải CSV thành công. Có thử thêm ngoài bộ kiểm thử của từng nhóm.
- Thử liên tiếp 186 giá trị m trong biểu thức có 5 tham số. Giá trị cuối 8,5 được đưa vào bài. Ngắt mạng và tải lại /app qua service worker thành công, còn hình và trạng thái đã lưu. Chưa kiểm thử đầy đủ trường hợp cập nhật giữa hai phiên bản hoặc xung đột nhiều thiết bị.
- Tích phân số trước đây có thể trở thành 1 cho cos²(128πx) trên [0,1]. Kiểm tra bổ sung trên các lưới lệch nhau đã cho 0,5. Đây vẫn là phép gần đúng, không đảm bảo mọi hàm dao động nhanh đều được tính đúng.
- Chưa dùng phòng học thật, tài khoản thật, thiết bị cảm ứng vật lý, Safari hay Firefox. Chưa đo lại hiệu năng bảng lớn và độ trễ lớp học. Phần đối chiếu ngoài các ca đã ghi dựa trên mã và tài liệu. Một số tệp kiểm thử mới và tài liệu bị Git bỏ qua theo cấu hình hiện hành.
