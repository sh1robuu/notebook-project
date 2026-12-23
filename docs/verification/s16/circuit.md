# S16 · Mạch điện một chiều

Ngày 23/12/2026, kiểm tra cục bộ với Node 24.19.0 và Chrome tại 127.0.0.1 cổng 5272.

- `node --test tests/science/circuit.test.mjs tests/science/diagram.test.ts` đạt 8/8. Kiểm tra nối tiếp, song song, đổi trị số, xoay, tháo dây, công tắc, đồng hồ, ngắn mạch, linh kiện chưa hỗ trợ, đầu nối rời và dữ liệu không hợp lệ.
- `tests/e2e/circuit.spec.ts` đạt 1/1 trên Chrome với Vite. Mạch mặc định đóng công tắc cho 0,06 A. Mẫu 12 V với 100 Ω và 200 Ω cho 300 Ω khi nối tiếp và 0,18 A khi song song. Đổi điện trở đầu thành 200 Ω cho 0,12 A. Chèn rồi mở lại từ trang giữ đúng 0,12 A. Khung 390 × 844 không tràn ngang. Ảnh cục bộ nằm trong `tmp/s16-circuit/parallel.png`.
- TypeScript kiểm tra riêng `DiagramEditor.tsx` cùng các phụ thuộc ở chế độ strict thành công. Không chạy bản dựng toàn dự án trong bước kiểm tra này.

## Phạm vi

Dùng đúng một nguồn DC lý tưởng có điện áp dương. Dây, nút nối, công tắc đóng và ampe kế lý tưởng nối chung điện thế. Vôn kế lý tưởng không dẫn điện. Điện trở và biến trở nhận từ 0,001 Ω. Bảng hiển thị độ lớn, làm tròn đến sáu chữ số có nghĩa. Kết quả tính lại từ sơ đồ khi mở, không thêm trường vào dữ liệu đã lưu. Các linh kiện chưa có mô hình DC chỉ dùng để vẽ. Không tính quá trình quá độ hay dòng ngắn mạch của nguồn lý tưởng.
