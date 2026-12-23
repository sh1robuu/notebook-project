# S17 · Chèn khoảng trống trên trang bảng

Đối chiếu mục 32 trong bản hướng dẫn NoteRenderer lưu ở `tmp/s14/guide.txt`. Trong **Cài đặt trang → Chèn khoảng trống**, chọn đường chèn, kéo xuống hoặc nhập số px rồi xác nhận. Khoảng màu là phần sẽ để trống. Dịch cả nhóm theo tọa độ trang. Tăng chiều cao giấy trong cùng một bước hoàn tác. Lệnh không cắt hình hay tách nét. Nếu đường chèn đi qua đối tượng, tách liên kết hoặc phải dịch đối tượng khóa, người dùng cần chọn lại vị trí. Giữ nguyên khổ trang nhập PDF và PowerPoint. Giới hạn chiều cao 100.000 px.

## Kiểm chứng

- `node --test tests/unit/page-gap.test.ts` đạt 3/3. Bao gồm đường chèn tiếp giáp, đối tượng bị khóa, liên kết, giới hạn, loại trang và dữ liệu giấy.
- `node node_modules/@playwright/test/cli.js test -c tmp/s17-space/playwright.config.ts` đạt 2/2 trên Chrome cài trên Windows, Vite cổng 5283. So sánh dữ liệu bài xuất trước và sau khi kéo 110 px giữa hai nét. Kiểm tra hoàn tác, làm lại, tải lại, hủy và chèn vào trang thứ hai mà không đổi trang một. Ảnh xem trước ở `tmp/s17-space/preview.png`, kết quả trong `tmp/s17-space/browser.log` và `tmp/s17-space/unit.log`.
- `node --check` trên module và hai tệp kiểm thử. `node node_modules/typescript/bin/tsc --noEmit` không báo lỗi.

Chưa thử bút cảm ứng hay màn hình cảm ứng vật lý. Các thư mục `tests` và `docs` được dự án bỏ qua trong Git.
