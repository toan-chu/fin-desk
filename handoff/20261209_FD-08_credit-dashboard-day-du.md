Mã: FD-08
Mạch: FD - Fin Desk trên web
Nối tiếp: FD-06
Người làm: claude
Người soát: codex
Trạng thái: chờ-soát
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
- [x] Báo cáo giả `credit-report.json` mỏng (4 khách, 2 Sales, 1 vendor, không khách nhiều Sales): giao diện thử trên trang thử (60 khách, 10 Sales, 12 vendor, 8 khách trả tiền); số của trang Sales đối chiếu trên W49 thật (12 Sales, tổng các Sales = tổng phải thu)
- [x] Biểu đồ vòng, cột theo tuần, cột chồng, bảng; nút đổi kiểu xem (`charts.js`)
- [x] 8 ô số, thanh lọc chung, bấm biểu đồ để lọc
- [x] Mục Sales và trang riêng từng Sales
- [x] Chi tiết khách thêm 2 biểu đồ; tách Phải trả và Dòng tiền, đủ thẻ
- [x] In / Lưu PDF
- [x] Trang thử, phép thử trình duyệt, làm hỏng thử, ảnh trong `shots/`
- [x] Kiểm trên báo cáo W49 thật, chỉ đọc
- [x] Sửa: bản in mất thanh biểu đồ và bảng đè lên mục sau (luật in chung ẩn mọi nút; luật màn hình nằm sau luật in) → luật in đặt cuối `desk.css`
- [x] Sửa: điện thoại bị ép 8 cột ô số (quy tắc 8 ô nằm sau quy tắc điện thoại) → phần co giãn đặt sau cùng

## AUDIT
Báo cáo của người làm:
Đã làm: tab Credit Dashboard (vai Toàn bộ) viết lại thành 6 mục Tổng quan, Khách hàng, Sales, Rủi ro, Phải trả, Dòng tiền; một thanh lọc chung (tìm, Sales, nhóm rủi ro, tuổi nợ, đếm khách, Xoá lọc) áp cho mọi mục, ở Phải trả thì mờ đi và nói lý do; 8 ô số cả công ty, có dòng nhắc khi đang lọc; bấm tuổi nợ hay nhóm rủi ro trên biểu đồ là lọc (bấm lại bỏ lọc); chọn một Sales (ô lọc, bảng, biểu đồ, hoặc ô "Ai đang phụ trách" trong chi tiết khách) mở trang riêng: 4 ô số, khách chia theo tuổi nợ (15 lớn nhất), tuổi nợ phần phụ trách, job đang nợ, khách nợ xấu, nút "← Mọi Sales"; chi tiết khách thêm tuổi nợ của khách và ai đang phụ trách; Phải trả: 4 ô, 15 vendor nợ nhiều nhất, 7 vendor lớn nhất + phần còn lại; Dòng tiền: 4 ô, kênh thu, 10 khách trả nhiều nhất, 10 vendor được trả nhiều nhất; mỗi thẻ biểu đồ có nút Vòng / Cột / Bảng (xu hướng Đường / Cột / Bảng); In / Lưu PDF dựng đủ 6 mục theo bộ lọc đang chọn rồi gọi lệnh in của trình duyệt, in xong tự dọn.
File đổi: `web/app/overview-view.js` (viết lại), `web/app/charts.js` (thêm `donut`, `dataTable`, `stackRows`, `columns`, `viewSwitch`, bảng màu `CAT_COLORS`), `web/app/credit-model.js` + `web/tests/credit-model.test.mjs` (hàm lọc chung, trang Sales, ai phụ trách, nợ vendor tập trung; 4 phép thử), `web/app/desk.css`, `web/tests/desk_browser.py`, `README.md`. Ảnh mới: `shots/20261209_FD-08_01_tong-quan-vi.png` … `07_ban-in-vi.png`; chụp lại FD-05_01..04, FD-07_01..02 vì đầu trang có hàng tab lớn.
Lệnh và kết quả (máy user, 2026-12-10):
```
node --test "web/tests/*.test.mjs"            → ℹ tests 54 · ℹ pass 54 · ℹ fail 0
cd modules/debtor && python -B -m pytest -p no:cacheprovider -o addopts="" -q → 122 passed, 23 skipped
python -B web/tests/desk_browser.py           → exit 0; PASS: FIN 6 flows … Sales 6 flows … in both languages
  Overview vi/en 1280 fits [487, 487] · 1440 fits [667, 667] · Print 6 sections ở cả 6 lần chạy (vi/en × 1280, 1440, 375)
  CPU ×4 hoverToFrameMs 21.3, intervalsOver25ms 1/20
```
Làm hỏng thử (đều đỏ rồi trả lại):
```
filterCustomers bỏ điều kiện tuổi nợ        → Node: ✖ bộ lọc chung … (pass 53, fail 1)
bấm tuổi nợ trên biểu đồ không làm gì       → trình duyệt: AssertionError: Locator expected to have Value '5'
```
W49 thật trên localhost:5500, đăng nhập SSO của user, chỉ đọc (không bấm In, Chạy, Lưu, Gửi, Mở cho Sales; không ghi gì): 67/67 khách; ô Tổng phải thu và ô Quá hạn khớp tổng cột bảng khách; 12 Sales, tổng cột Phụ trách = tổng bảng khách; trang riêng Sales đầu bảng: ô Đang phụ trách = dòng của Sales đó trong bảng; Phải trả 15 vendor, biểu đồ vòng 8 phần; Dòng tiền 10 khách trả, 10 vendor được trả, 2 kênh; cả 6 mục không cuộn ngang; console không lỗi. Số thật không ghi vào đây (repo công khai).
Lệch so với đề bài: (1) kịch bản 1 có "câu tóm tắt": đã bỏ, vì 8 ô mang đúng các số đó và cần chỗ để Tổng quan vừa một màn hình 1280×720; (2) 8 ô của Tổng quan chỉ ghi so với tuần trước, phần giải thích (tỷ lệ trên tổng phải thu, số khách nợ xấu, CEO cần xem, nợ vendor mới…) nằm trong khung nhắc khi rê chuột hoặc Tab tới ô; ô của Phải trả, Dòng tiền vẫn ghi đủ; (3) dòng "cách tính ở sheet Methodology" đặt ở gợi ý mục Rủi ro và đầu bản in.
Câu hỏi còn treo cho user: không.
Giả định kỹ thuật:
[GIẢ ĐỊNH KỸ THUẬT] Trang riêng Sales và bộ lọc Sales là một trạng thái: chọn Sales ở ô lọc cũng mở trang riêng ở mục Sales; mở trang Sales giữ nguyên các điều kiện lọc khác
Vì sao chọn: một nguồn sự thật, thanh lọc luôn cho thấy đúng thứ đang áp, không có hai cách chọn Sales lệch nhau
Sai thì làm lại: tách trạng thái trang Sales khỏi `filter.sales` trong `overview-view.js` và sửa phần Sales của `desk_browser.py`
[GIẢ ĐỊNH KỸ THUẬT] Màu biểu đồ vòng theo Sales: 7 Sales phụ trách nhiều nhất cả công ty trong tuần giữ màu cố định cả tuần (không đổi khi lọc), còn lại gộp "Khác"; bảng màu slot 1–7 của dataviz, đã chạy validate_palette (đạt mù màu; 4 màu dưới 3:1 nên luôn có chú thích tên và kiểu Bảng)
Vì sao chọn: màu theo người, không theo thứ hạng; quá 7 màu thì không phân biệt được
Sai thì làm lại: đổi `CAT_COLORS` và cách gán `salesColors` trong `overview-view.js`
[GIẢ ĐỊNH KỸ THUẬT] Giao diện tái dùng thành phần đã có của FD-04/FD-06 (thẻ, ô số, thanh trượt, bảng), không có artifact Claude Design riêng cho FD-08
Vì sao chọn: giữ một kiểu với phần đã nghiệm thu, không chờ bản vẽ mới
Sai thì làm lại: vẽ lại CSS theo artifact khi có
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
### 2026-12-10
Failure: bản in lần đầu hỏng (thanh biểu đồ bấm được biến mất vì luật in chung ẩn mọi nút; bảng Sales và bảng nợ xấu bị giới hạn chiều cao nên đè lên mục sau, vì luật màn hình nằm sau luật in trong `desk.css`); điện thoại bị ép 8 cột ô số vì quy tắc 8 ô nằm sau quy tắc điện thoại. Cả hai thấy được nhờ chụp ảnh bản in và phép thử 375px, đã sửa bằng cách đặt luật in và luật co giãn ở cuối file.
Báo lỗi giả: không
Lessons: luật CSS cùng độ ưu tiên thì luật đặt sau thắng: luật in và luật co giãn cho khối mới phải nằm sau khối đó; bản in phải chụp lại bằng emulate print rồi nhìn, không chỉ đếm số mục.
-- claude - 2026-12-10 11:01 UTC+7
