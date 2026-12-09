Mã: FD-08
Mạch: FD - Fin Desk trên web
Nối tiếp: FD-06
Người làm: claude
Người soát: codex
Trạng thái: đang-làm
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user:
"Tôi muốn cái credit dashboard full lên trên web." · "Làm đi" (sau khi xem bảng so dashboard cũ với web và sơ đồ tab, 09/12)
Mục tiêu:
Tab Credit Dashboard trên web có đủ mọi thứ dashboard cũ (`web/debtor/`) có: 8 ô số, bộ lọc chung cho mọi mục, trang riêng từng Sales, biểu đồ trong chi tiết khách, phải trả, dòng tiền, đổi kiểu xem từng thẻ, In / Lưu PDF. Số vẫn đọc thẳng báo cáo tuần trên SharePoint như FD-06.
Ngoài phạm vi:
Không sửa động cơ tính công nợ; không đổi tab Tổng quan của Sales (FD-07); không xoá dashboard cũ `web/debtor/`.
Kế thừa:
FD-06: tab Tổng quan đọc báo cáo qua Graph Excel, 5 mục, số khớp luật cũ, đóng-đạt trên W49 thật (67/67 khách, ô tổng khớp tổng bảng).
FD-04: giao diện Control Tower, hai thứ tiếng, đo 1280×720 không cuộn ngang.
Kịch bản test:
1. FIN mở Credit Dashboard: thấy câu tóm tắt và 8 ô số (tổng phải thu, quá hạn, nợ xấu, thu được tuần này, tổng phải trả, đã trả vendor, dòng tiền ròng, số khách còn nợ), ô nào cũng có so tuần trước hoặc chú thích.
2. Chọn một Sales ở thanh lọc trên cùng: biểu đồ và bảng của mọi mục chỉ còn khách của Sales đó; thấy số khách đang lọc và nút Xoá lọc; ô số đầu trang vẫn là số cả công ty và có dòng nói rõ điều đó.
3. Bấm một nhóm tuổi trên biểu đồ tuổi nợ: cả trang lọc theo nhóm tuổi đó; bấm lại thì bỏ lọc.
4. Mục Sales: biểu đồ ai phụ trách bao nhiêu, tuổi nợ theo Sales, bảng Sales. Bấm một Sales mở trang riêng: 4 ô số, khách chia theo tuổi nợ, tuổi nợ phần phụ trách, job đang nợ, khách nợ xấu; có nút quay về danh sách.
5. Bấm một khách: chi tiết có thêm tuổi nợ của khách và ai đang phụ trách; bấm tên Sales ở đó mở trang riêng của Sales.
6. Mục Phải trả: 15 vendor nợ nhiều nhất và nợ vendor tập trung ở đâu (7 lớn nhất + phần còn lại). Mục Dòng tiền: tiền thu theo kênh, 10 khách trả nhiều nhất, 10 vendor đã trả nhiều nhất.
7. Thẻ biểu đồ có nút đổi kiểu xem (Vòng / Cột / Bảng, xu hướng thì Đường / Cột / Bảng); đổi kiểu thì số không đổi.
8. Bấm In / Lưu PDF: bản in có đủ 6 mục, không có thanh nút và ô lọc.
9. Đổi VI/EN: mọi chữ của trang đổi, tên khách và lý do giữ nguyên. Đo 1280×720, 1440, 375: không cuộn ngang, chữ không dưới 11px.
Tuyệt đối không: ghi gì vào báo cáo khi chỉ xem; số tổng khác số của FD-06 trên cùng báo cáo.

## TODO
- [x] Hàm tính thuần trong `credit-model.js`: `filterCustomers`, `isFiltering`, `salesDetail`, `handlers`, `vendorShare` + 4 phép thử Node (đạt)
- [ ] Báo cáo giả `credit-report.json` mỏng (4 khách, 2 Sales, 1 vendor, không khách nhiều Sales): phép thử trang Sales cần dữ liệu dày hơn trước khi coi là đủ
- [ ] Biểu đồ vòng, cột theo tuần, bảng; nút đổi kiểu xem
- [ ] 8 ô số, thanh lọc chung, bấm biểu đồ để lọc
- [ ] Mục Sales và trang riêng từng Sales
- [ ] Chi tiết khách thêm 2 biểu đồ; tách Phải trả và Dòng tiền, đủ thẻ
- [ ] In / Lưu PDF
- [ ] Trang thử, phép thử trình duyệt, làm hỏng thử, ảnh trong `shots/`
- [ ] Kiểm trên báo cáo W49 thật, chỉ đọc

## AUDIT
Báo cáo của người làm:
Giả định kỹ thuật:
Soát:
Kết quả:

## HISTORY
### 2026-12-09
Failure: không.
Báo lỗi giả: không
Lessons: (chưa có)
-- claude - 2026-12-09 21:58 UTC+7
### 2026-12-09 (dừng giữa chừng)
Failure: không. Dừng vì hết lượt dùng; mới xong hàm tính thuần. Chưa đụng `overview-view.js`, `charts.js`, CSS. Kế hoạch giao diện đã chốt trong ĐỀ BÀI; bảng màu phân loại cho biểu đồ vòng đã chạy validate_palette (7 màu slot 1–7 của dataviz, đạt; độ tương phản thấp ở 4 màu nên bắt buộc có chú thích tên và kiểu xem Bảng).
Báo lỗi giả: không
Lessons: (chưa có)
-- claude - 2026-12-09 22:02 UTC+7
