# S16 · Bảng tuần hoàn

Dữ liệu đối chiếu với [IUPAC CIAAW 2024](https://ciaaw.org/abridged-atomic-weights.htm). Bảng hiển thị giá trị gần đúng của 84 nguyên tử khối chuẩn rút gọn. 34 nguyên tố còn lại không hiển thị giá trị thay thế. Các dãy 57–71 và 89–103 được tách bên dưới, giữ chu kì 6 và 7.

- `node --test tests/science/elements.test.ts` đạt 3/3. Đã kiểm tra số hiệu, kí hiệu, tên, vị trí, tìm kiếm bỏ dấu và văn bản chèn.
- `node --check` đạt với mô-đun dữ liệu và kiểm thử. TypeScript đạt với cấu hình riêng cho thành phần và kiểm thử.
- Chrome thật với Playwright, Vite cổng 5273, 1050 × 780 và 360 × 780 đều đạt. Kiểm tra 118 ô, tra cứu Sắt và Og, khóa nút khi không có kết quả, phím Enter và mũi tên, chuyển Lu sang Lr, chiều rộng trang và nội dung trả về qua `onInsert`.

Phạm vi kiểm thử riêng dừng tại callback. Hộp thoại và thao tác ghi thật vào bảng nằm trong phần tích hợp chung.
