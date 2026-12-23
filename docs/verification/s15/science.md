# S15 · Phòng khoa học

Đối chiếu [danh mục](../../research/noterenderer-physics-catalog.md) với `src/modules/science/{dynamics,optics}/index.ts`. Đánh giá phần thí nghiệm riêng theo điều kiện, quan sát và phép kiểm chính. “Có” nghĩa là thực hiện được phần cốt lõi. “Một phần” còn thiếu điều kiện hoặc dụng cụ. “Thiếu” chưa thực hiện được phép đo chính. Giao diện chung NR-PHY-010 còn thiếu bước theo giai đoạn và cảnh thay thế khi WebGL không khả dụng.

| Mã | Mức | Bằng chứng hoặc phần thiếu |
|---|---|---|
|NR-PHY-011|Thiếu|Âm thoa và dao động kí|
|NR-PHY-012|Một phần|refraction có gương, thiếu ảnh nến|
|NR-PHY-013|Thiếu|magnetic chỉ có một nam châm cầu, thiếu cặp và la bàn|
|NR-PHY-014|Thiếu|Ống dây chưa hút và nhả kẹp|
|NR-PHY-015|Một phần|incline có gia tốc và s(t), thiếu đồng hồ cổng|
|NR-PHY-016|Thiếu|Lực đẩy và cân|
|NR-PHY-017|Thiếu|Sơ đồ mạch chưa tính dòng hai đèn|
|NR-PHY-018|Thiếu|Dẫn nhiệt và đối lưu|
|NR-PHY-019|Thiếu|Nở nhiệt|
|NR-PHY-020|Có|refraction cho nhập hai chiết suất, đo góc giới hạn và phản xạ toàn phần|
|NR-PHY-021|Thiếu|Tán sắc lăng kính|
|NR-PHY-022|Một phần|lens tính vị trí ảnh thật, ảo và vô cực, thiếu màn hứng|
|NR-PHY-023|Thiếu|pendulum chưa có thanh năng lượng và lực kéo|
|NR-PHY-024|Thiếu|Đo I theo U|
|NR-PHY-025|Thiếu|Cảm ứng khi di chuyển nam châm|
|NR-PHY-026|Thiếu|Suất điện động khung quay|
|NR-PHY-027|Có|motion có rơi, ném ngang, xiên, đỉnh, tầm và vận tốc. Góc nhập vẫn hiện khi tốc độ bằng 0|
|NR-PHY-028|Thiếu|Xe nối vật treo|
|NR-PHY-029|Một phần|motion có hãm đến nghỉ, thiếu mốc từng giây|
|NR-PHY-030|Một phần|incline có ma sát nghỉ và trượt, chỉ thả từ nghỉ|
|NR-PHY-031|Thiếu|Ròng rọc Atwood|
|NR-PHY-032|Thiếu|Xe phản lực|
|NR-PHY-033|Một phần|incline cho đặt mặt ngang và hệ số, thiếu đường lực cực đại|
|NR-PHY-034|Thiếu|Hai lực và lực kế thứ ba|
|NR-PHY-035|Thiếu|Đòn bẩy|
|NR-PHY-036|Thiếu|Va chạm xe|
|NR-PHY-037|Thiếu|spring mô phỏng dao động, thiếu tải tĩnh và thước đo dãn|
|NR-PHY-038|Một phần|pendulum và spring có chu kì, thiếu ghép lò xo|
|NR-PHY-039|Thiếu|Cộng hưởng cưỡng bức|
|NR-PHY-040|Thiếu|Giao thoa hai nguồn|
|NR-PHY-041|Thiếu|Vân khe đôi|
|NR-PHY-042|Một phần|standing có nút, bụng và bước sóng, thiếu dải 5–30 Hz và hai sóng thành phần|
|NR-PHY-043|Thiếu|Cộng hưởng cột khí|
|NR-PHY-044|Thiếu|Nạp và xả tụ RC|
|NR-PHY-045|Thiếu|Đo điện trở trong|
|NR-PHY-046|Thiếu|Nhiệt nóng chảy|
|NR-PHY-047|Thiếu|Nhiệt dung riêng|
|NR-PHY-048|Thiếu|Hạt khí minh họa chưa mô phỏng Brown|
|NR-PHY-049|Một phần|gas có đẳng nhiệt và đồ thị p(V), xi lanh dùng lít thay vì mL|
|NR-PHY-050|Một phần|gas đo được tỉ lệ V ở 293,15 K và 353,15 K, thiếu xi lanh mL|
|NR-PHY-051|Một phần|hand tính lực từ, chiều dài từ 0,1 m, thiếu cân và đồ thị|
|NR-PHY-052|Thiếu|Phân rã ngẫu nhiên|

**Tổng cộng** 2 có, 11 một phần và 29 thiếu. Ưu tiên bổ sung cổng thời gian, màn hứng ảnh và thước đo trước khi mở rộng sang mạch có số đo.

## Kết quả kiểm chứng cục bộ

- Bảng đo hỗ trợ 12 mô hình, tối đa 32 lần. Lưu tham số và thời điểm trong hình chỉnh sửa được, tính lại số đọc khi mở. CSV xuất số gốc, tách cột điều kiện và quan sát. Hình tĩnh không lưu bảng.
- `node --test tests/science/measurements.test.mjs` đạt 15/15. Đã kiểm tra định dạng lưu, hãm, chuyển động đổi chiều, tỉ lệ khí và các cột khúc xạ.
- Chrome qua Playwright tại cổng 5263 trên Studio chạy riêng đã ghi hai mẫu, tải và đọc CSV, khôi phục và xóa mẫu. Chưa kiểm tra chèn rồi mở lại trên bảng đầy đủ hoặc buộc WebGL mất ngữ cảnh trong lượt này.
