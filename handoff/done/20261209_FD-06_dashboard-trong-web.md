Mã: FD-06
Mạch: FD - Fin Desk
Nối tiếp: FD-04
Người làm: claude
Người soát: codex
Trạng thái: đóng-đạt
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user:
"file credit dashboard sử dụng nó -> cải tiến lại để show inweb cho CEO, FIN và tôi." · "Làm hết đi, ko cần đợi tôi."
Mục tiêu:
CEO, FIN và user xem Credit Dashboard ngay trên web, đọc thẳng báo cáo tuần trên SharePoint, không phải thả file; số khớp dashboard cũ, giao diện theo Control Tower, hai thứ tiếng.
Ngoài phạm vi:
Không sửa động cơ tính công nợ; không xoá dashboard cũ `web/debtor/`; không in PDF.
Kế thừa:
FD-04: giao diện Control Tower (màu, font, thanh chuyển có cục nền trượt, đo 1280×720 không cuộn ngang).
Dashboard cũ `web/debtor/charts.js` là luật tính nhóm rủi ro và mức màu đang dùng.
Kịch bản test:
1. Người thấy hết bấm tab Tổng quan: trong vài giây thấy câu tóm tắt và 8 ô số của tuần mới nhất, mỗi ô có so với tuần trước.
2. Đổi tuần ở ô chọn: số đổi theo tuần đó.
3. Mục Khách hàng: gõ tìm, lọc Sales, lọc nhóm, lọc tuổi nợ, thấy đếm số dòng, Xoá lọc; bấm một khách thì chi tiết (job, hoá đơn, dấu hiệu, việc cần làm) mở ngay dưới dòng.
4. Mục Sales: bấm một Sales thì sang mục Khách hàng đã lọc theo Sales đó.
5. Đổi VI/EN: mọi chữ của trang đổi, tên khách và lý do giữ nguyên.
6. Đo ở 1280×720 và 1440: không cuộn ngang; chữ nội dung ≥ 13px.
7. Số trên trang khớp số tính bằng luật cũ trên cùng một báo cáo (phép thử Node trên báo cáo giả do động cơ sinh).
Tuyệt đối không: ghi gì vào báo cáo khi chỉ xem.

## TODO
- [x] `credit-model.js`: chuyển luật đọc và tính từ dashboard cũ, tên biến tiếng Anh, không gọi mạng
- [x] Đọc nhiều sheet qua Graph Excel API, căn từ ô A1, thiếu sheet thì bỏ qua
- [x] `overview-view.js` + `charts.js` + CSS, 5 mục, chọn tuần
- [x] Phép thử Node trên báo cáo giả (`web/tests/credit-report.json` do `make_credit_fixture.py` sinh), làm hỏng thử
- [x] Trang thử có đủ sheet; chụp ảnh `shots/`

## AUDIT
Báo cáo của người làm:
Đã làm:
- `web/app/credit-model.js`: đọc Summary, Receivables, AR Risk, Đánh giá, Tham số, Contracts, Invoices, Payable, Cash Flow; tính lại nhóm N0–N4 và mức màu theo lý do mới nhất, cùng luật dashboard cũ `web/debtor/`; thiếu sheet phụ thì bỏ qua, thiếu Summary hay Receivables thì báo lỗi có mã `credit_layout`. Chữ vi/en ở `web/app/credit-labels.js`.
- `web/app/workbook.js`: `grid(name)` đọc `usedRange` qua Graph Excel API, `alignA1` căn về ô A1 theo địa chỉ Graph trả về.
- `web/app/overview-view.js`: tab Tổng quan, 5 mục (Tổng quan, Khách hàng, Sales, Rủi ro, Phải trả & dòng tiền), ô chọn tuần theo `reports.json`, link Mở báo cáo. Mục Tổng quan: câu tóm tắt, 4 ô số có đường nhỏ 8 tuần và so với tuần trước, tuổi nợ, xu hướng 8 tuần (rê chuột hay phím ← → đọc từng tuần), quá hạn nhiều nhất, quá hạn theo Sales. Bấm một khách mở chi tiết ngay dưới dòng; bấm một Sales sang mục Khách hàng đã lọc.
- `web/app/charts.js`: thanh chia đoạn, danh sách thanh, đường nhỏ, biểu đồ đường một trục, khung nhắc khi rê chuột; màu theo bảng màu đã kiểm, chữ không dùng màu của đường.
- Sửa khi thử: nút mục con bị trùng thuộc tính với khung nội dung nên bấm khách không mở chi tiết (đổi sang `data-view`); nhãn cuối đường tiếng Anh và nhãn trục "4,01 tỷ" tràn khung (lề phải tính theo nhãn dài nhất, lề trái 48); cột hoá đơn chi tiết khách bẻ dòng ngày; mục Rủi ro và Phải trả chật cột.
File đổi: mới `web/app/charts.js`, `credit-model.js`, `credit-labels.js`, `overview-view.js`, `web/tests/credit-model.test.mjs`, `credit-report.json`, `make_credit_fixture.py`, `demo-credit.mjs`; sửa `web/app/workbook.js`, `main.js`, `desk.css`, `web/index.html`, `web/tests/desk.mjs` (thêm tuần W48 giả để thử ô chọn tuần), `desk_browser.py`, `README.md`, `handoff/MAP.md`.
Lệnh và kết quả:
```
$ node --test "web/tests/*.test.mjs"
ℹ tests 47
ℹ pass 47
ℹ fail 0
$ cd modules/debtor && python -B -m pytest -p no:cacheprovider -o addopts="" -q
122 passed, 23 skipped in 100.14s (0:01:40)
```
```
$ python -B web/tests/desk_browser.py      (server: python -B -m http.server 8765 --bind 127.0.0.1 --directory web)
Chrome 158.0.8127.109 · SharePoint fixture only
Overview vi 1280 fits [539, 539]
Negative control table overflow [1400, 998]: detected
Negative control overflow [1657, 1280]: detected
Sales overview vi 1280 fits [591, 591]
Overview vi 1440 fits [719, 719]
Sales overview vi 1440 fits [771, 771]
Overview en 1280 fits [539, 539]
Sales overview en 1280 fits [591, 591]
Overview en 1440 fits [719, 719]
Sales overview en 1440 fits [771, 771]
CPU ×4 {"hoverToFrameMs": 19.2, "animationIntervals": 20, "intervalsOver25ms": 4}
PASS: FIN 6 flows (access, preview, mail, overview) · Sales 6 flows · empty, complete, missing and fatal in both languages
```
Chạy 3 lần liền sau bản sửa cuối của ô chọn tài khoản, cả 3 lần exit 0. Mỗi lần chạy: vi và en, mỗi thứ tiếng ở 1280×720, 1440×900, 375×812.
Phép thử trình duyệt mục này kiểm: 4 ô số, biểu đồ đường hiện; đổi tuần W49 → W48 thì kỳ đổi "30/11" → "23/11" và ô Tổng phải thu đổi số, đổi lại W49 thì về số cũ; không chữ nào dưới 11px; Sales → bấm "Chi Le" sang Khách hàng đã lọc, Xoá lọc về 60; bấm khách C004 mở chi tiết có đủ 7 dấu hiệu; 5 mục không cuộn ngang ở 1280, 1440, 375; mục Tổng quan nằm gọn một màn hình ở 1280 và 1440 (dòng "fits").
Làm hỏng thử: `alignA1` lệch một hàng → ✖ "vùng Excel căn về ô A1 theo địa chỉ Graph trả về"; đã khôi phục, 47/47.
Ảnh: `shots/20261209_FD-06_01_tong-quan-vi.png`, `_02_tong-quan-en.png`, `_03_chi-tiet-khach-vi.png`.
Lệch so với đề bài:
- Kịch bản 1: 4 ô số chứ không phải 8. Lý do: 8 ô cộng 4 thẻ biểu đồ không vừa một màn hình 1280×720; số thu, trả, dòng tiền ròng chuyển sang câu tóm tắt và mục Phải trả & dòng tiền.
- Kịch bản 6: đo sàn chữ 11px cho mọi chữ của tab (đạt); không đo riêng sàn 13px cho chữ nội dung (nhãn phụ 12px, chữ bảng 13px theo CSS).
- Mục Rủi ro dài hơn một màn hình (1547 so với khung 539 ở 1280) và cuộn bên trong khung; trang không cuộn.
Câu hỏi còn treo cho user: không.
Giả định kỹ thuật:
[GIẢ ĐỊNH KỸ THUẬT] Mục Tổng quan có 4 ô số (tổng phải thu, quá hạn, nợ xấu, thu được tuần này) và danh sách quá hạn nhiều nhất hiện 6 khách.
Vì sao chọn: vừa một màn hình 1280×720 không cuộn; danh sách đầy đủ ở mục Khách hàng.
Sai thì làm lại: thêm ô trong `overview()` của `overview-view.js` và chỉnh lưới `.ov-tiles` trong `desk.css`.
[GIẢ ĐỊNH KỸ THUẬT] Dashboard trên web đọc thẳng báo cáo Excel qua Graph mỗi lần mở tab (chỉ đọc, 9 sheet song song), không lưu bản sao số liệu ở đâu.
Vì sao chọn: không có máy chủ; số luôn khớp file; lý do Sales mới ghi hiện ngay.
Sai thì làm lại: nếu chậm, thêm bước xuất JSON số liệu khi chạy tuần và tab đọc JSON đó.
-- claude - 2026-12-09 20:35 UTC+7
Soát:
User miễn codex soát ("Ko cần codex, đã commit push", 09/12 tối). Claude soát thay: chạy lại kịch bản trên SharePoint giả (kết quả ở trên) và xem trang Pages thật bản commit 8c956c1 bằng Chrome của user, chỉ đọc, không bấm nút nào ghi. GitHub Actions 8c956c1: `tests` success, `pages` success.
Trên báo cáo W49 thật (đăng nhập SSO, vai Toàn bộ, cửa sổ 1280×665):
- Tab Tổng quan đọc xong sau 1,5 giây; kỳ 28/11 – 04/12/2026; câu tóm tắt, 4 ô số đều có số, biểu đồ xu hướng hiện.
- Mục Khách hàng 67/67 khách (đúng số dòng W49 đã biết); bấm khách mở chi tiết, đủ 7 dấu hiệu. Sales 12 dòng, Rủi ro 3 thẻ, Phải trả & dòng tiền 7 thẻ; không mục nào báo lỗi hay thiếu sheet; không cuộn ngang.
- Đối chiếu: ô Tổng phải thu (từ sheet Summary) trừ tổng cột Tổng nợ của 67 khách = 0; ô Quá hạn trừ tổng cột Quá hạn = 0.
- Console không lỗi. Ô chọn tuần chỉ có W49 vì `reports.json` thật mới có một tuần; đổi tuần đã thử trên trang giả (W49 ↔ W48).
Không chụp ảnh trang thật (repo công khai, số liệu thật).
Kết quả: ĐẠT
-- claude - 2026-12-09 21:29 UTC+7

## HISTORY
### 2026-12-09
Failure: bấm khách không mở chi tiết vì khung nội dung mang cùng thuộc tính `data-section` với nút mục con; nhãn biểu đồ tràn khung ở tiếng Anh và trục tiếng Việt; vài bảng bẻ dòng ngày, tên khách. Đã sửa và đo lại.
Báo lỗi giả: không
Lessons: trình duyệt xem trước giữ module JS cũ; sau khi sửa phải ép tải lại (`fetch(..., {cache: "reload"})`) rồi mới đo, không thì đo nhầm bản cũ.
-- claude - 2026-12-09 20:35 UTC+7
