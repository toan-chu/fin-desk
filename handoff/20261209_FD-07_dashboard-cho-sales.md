Mã: FD-07
Mạch: FD - Fin Desk
Nối tiếp: FD-06
Người làm: claude
Người soát: codex
Trạng thái: chờ-soát
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user:
"Còn phía view của sales thì xem dashboard kiểu khác." · "Xem total view các thứ, nợ của ai lâu, sắp đến hạn." · "A đi, Sales ko tự mò ra đc file gốc đâu. Even mò đc cũng chả sao. web lọc là đc"
Mục tiêu:
Sales mở web thấy ngay tổng quan khách của mình: tổng nợ, quá hạn, sắp đến hạn, khách cần lý do; ai nợ lâu nhất; hoá đơn sắp đến hạn; một nút sang ghi lý do.
Ngoài phạm vi:
Không tách file theo Sales; không cho Sales xem khách của người khác trên web.
Kế thừa:
FD-03: Sales thấy khách có tên mình theo `current.json`; dòng có nhiều Sales thì ai có tên cũng thấy.
FD-06: cách đọc báo cáo và tính số dùng chung (`credit-model.js`).
Kịch bản test:
1. Sales đăng nhập: trang mở vào tab Tổng quan, thấy 4 ô số của khách mình và nút "Ghi lý do cho N khách"; bấm nút sang tab Lý do trễ hạn.
2. Mục Nợ lâu nhất xếp theo số ngày quá hạn giảm dần; mục Sắp đến hạn chỉ có hoá đơn hạn trong 14 ngày sau ngày chốt.
3. Không có khách nào của Sales khác trên trang.
4. Chưa mở tuần nào cho Sales: trang nói rõ, không báo lỗi.
5. Đo ở 375 px: không cuộn ngang.
Tuyệt đối không: hiện khách của Sales khác; hiện tab Chạy tuần, Phân quyền cho Sales.

## TODO
- [x] `sales-overview-view.js`: 4 ô số, tuổi nợ, nợ lâu nhất, sắp đến hạn
- [x] Phép thử Node: lọc theo Sales, sắp đến hạn 14 ngày
- [x] Trang thử vai Sales; ảnh `shots/`

## AUDIT
Báo cáo của người làm:
Đã làm:
- `web/app/sales-overview-view.js`: Sales mở web vào tab Tổng quan: tiêu đề tuần và kỳ, nút cam "Ghi lý do cho N khách" (hoặc chip "Đã đủ lý do"), 4 ô số (tổng nợ, quá hạn, sắp đến hạn 14 ngày, khách cần lý do; ô có so với tuần trước khi có số), tuổi nợ khách của mình, bảng Nợ lâu nhất (10 khách, theo số ngày quá hạn của hoá đơn cũ nhất), bảng Sắp đến hạn (hoá đơn hạn trong 14 ngày sau ngày chốt). Chưa mở tuần nào, không có khách, lỗi đọc: mỗi trường hợp một câu rõ.
- Lọc khách theo tên Sales dùng chung `customersFor` của `credit-model.js` (cùng luật tab Lý do: dòng nhiều Sales thì ai có tên cũng thấy). Sales chỉ thấy 2 tab: Tổng quan, Lý do trễ hạn.
File đổi: mới `web/app/sales-overview-view.js`; sửa `web/app/main.js`, `desk.css`, `web/tests/credit-model.test.mjs`, `desk.mjs` (thêm `?unpublished`), `desk_browser.py`.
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
Phép thử trình duyệt mục này kiểm: Sales "An Nguyen" vào tab Tổng quan, chỉ 2 tab hiện, 4 ô số; trang có C034 (khách của mình) và không có C003 (khách người khác); 1280 và 1440 nằm gọn một màn hình; 375 không cuộn ngang; bấm "Ghi lý do" sang tab Lý do trễ hạn; `?unpublished` hiện câu "Chưa có tuần nào mở" (vi) / "No week is open" (en).
Phép thử Node "lọc theo Sales giống tab Lý do; khách cần lý do; nợ lâu nhất; sắp đến hạn 14 ngày" chạy trên báo cáo giả do động cơ sinh.
Ảnh: `shots/20261209_FD-07_01_sales-vi.png` (375), `_02_sales-en.png` (1280).
Lệch so với đề bài: không.
Câu hỏi còn treo cho user: không.
Giả định kỹ thuật:
[GIẢ ĐỊNH KỸ THUẬT] "Sắp đến hạn" là hoá đơn chưa quá hạn, hạn trong 14 ngày sau ngày chốt báo cáo (không tính theo hôm nay).
Vì sao chọn: số khớp báo cáo dù mở web ngày nào trong tuần.
Sai thì làm lại: đổi `DUE_DAYS` và mốc ngày trong `sales-overview-view.js` và `dueSoon` của `credit-model.js`, sửa phép thử.
[GIẢ ĐỊNH KỸ THUẬT] Sales chỉ xem tuần đang mở cho Sales (`current.json`), không có ô chọn tuần.
Vì sao chọn: tuần trước đã khoá và thu quyền; tránh Sales nhìn số cũ.
Sai thì làm lại: thêm ô chọn tuần như `overview-view.js`, kèm kiểm quyền đọc file tuần cũ.
-- claude - 2026-12-09 20:35 UTC+7
Soát:
User miễn codex soát ("Ko cần codex, đã commit push", 09/12 tối). Claude soát thay: chạy lại kịch bản trên SharePoint giả (kết quả ở trên) và xem trang Pages thật bản commit 8c956c1 bằng Chrome của user, chỉ đọc, không bấm nút nào ghi. GitHub Actions 8c956c1: `tests` success, `pages` success.
Trên trang thật claude chỉ đăng nhập được bằng tài khoản user (vai Toàn bộ), không vào được vai Sales. Cách đọc báo cáo của tab Tổng quan Sales dùng chung đường đọc đã chạy đúng trên W49 thật ở FD-06 (67/67 khách, số khớp); lọc theo tên dùng chung luật của tab Lý do (FD-03).
Kết quả: KHÔNG ĐO ĐƯỢC trên trang thật: cần một Sales đăng nhập thật (cùng lần thử W49 của FD-03 sau khi Mở cho Sales). Trên SharePoint giả: đạt.
-- claude - 2026-12-09 21:29 UTC+7

## HISTORY
### 2026-12-09
Failure: không có lỗi chức năng; chỉnh cột tên khách bẻ dòng ở bảng Nợ lâu nhất.
Báo lỗi giả: không
Lessons: không.
-- claude - 2026-12-09 20:35 UTC+7
