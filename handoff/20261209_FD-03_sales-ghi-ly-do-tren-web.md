Mã: FD-03
Mạch: FD - fin-desk
Nối tiếp: FD-02
Người làm: claude
Người soát: codex
Trạng thái: đang-làm
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user:
"Do là sales sẽ feedback trên web như FIN, nên tôi nghĩ file 2026_Wxx_Credit_Report_*.xlsx nằm đâu có quan trọng ko? Họ sẽ nhận đc thông báo là đã có update công nợ mới qua microsoft team, vào web, login = account microsoft. Thấy đúng công nợ của mình, và feedback on it."
"Tại nếu cậu đã đọc file thì cậu nắm việc comment của sales trên 1 row nợ ở sheet receivable, sẽ kéo dài 2 tuần liền kề"
"thôi 1 file excel thôi, sales edit comment ở đúng rows nợ của mình, CEO FIN và tôi đc thấy hết. Done. Ko lo việc sales sẽ phá khóa vào sửa all đâu"
"ko sao, cơ bản hiện tại vẫn đang gửi cả đám công nợ chung mà. Việc tách ra filter view chỉ là giúp họ ko phải đọc công nợ của ng khác khi tìm của mình"
"B đi, sales chỉ refresh và chỉ edit đc phần của họ. Còn CEO, FIN và tôi thì thấy hết. Có điều cần record lại history log = sharepoint."
"FIN là Ranee -> cô ấy chạy xong -> file có thì gửi thông báo tới ms team = bot workflow (cái này phải dùng power automate nhỉ? 1 flow đơn giản?) Cậu nghĩ sao? Hay web có chức năng gửi thẳng qua team ko?"
"1. Đang dùng email. Vậy cho phép FIN (có thể là Ranee, Ryan hay Miki or anyone...) gửi vào toàn bộ những người sales trong sheet receivable. 2. Tuần mới nhất. Tuần trước bị khóa"
"Được đấy. Thử xem" (duyệt thiết kế: web cấp quyền sửa file tuần mới cho Sales, thu quyền tuần trước, gửi tin Teams riêng cho từng Sales từ tài khoản người bấm)
Mục tiêu:
Sales đăng nhập web, thấy các dòng khách của mình trong báo cáo tuần mới nhất và gõ lý do vào cột "Reason for late payment"; lý do ghi thẳng vào file Excel của tuần đó. CEO, FIN và user thấy hết. Mỗi lần sửa có lịch sử trên SharePoint. FIN bấm nút để mở quyền cho Sales và gửi tin Teams riêng cho từng Sales có tên trong sheet Receivables; tuần trước bị khoá.
Ngoài phạm vi:
Đổi cách tính công nợ; giao diện thật theo mockup (làm chung khi có mockup).
Kế thừa:
FD-02: báo cáo tuần là một file Excel, web tìm báo cáo theo ID trong `master/_tool/reports.json`; chạy lại tuần giữ lý do; tuần bị khoá khi đã có tuần sau (WR-12).
Web chạy bằng quyền delegated của người đăng nhập (MSAL + Graph), không máy chủ, không Power Automate.
Quyền hiện tại (kiểm 09/12): nhóm Commercial chỉ đọc `WeeklyDebtReport/` và mọi thư mục con.
Kịch bản test:
1. Người bên FIN mở web sau khi chạy tuần: thấy mục Sales của tuần, liệt kê mọi tên trong cột Salesman của sheet Receivables; tên chưa nối tài khoản có ô tìm người trong danh bạ công ty; chọn xong, tải lại trang vẫn còn.
2. FIN bấm "Mở cho Sales ghi lý do": trong 30 giây, Sales có tên được quyền sửa file báo cáo tuần đó; Sales mất quyền sửa báo cáo tuần trước; trang báo đã mở cho bao nhiêu người.
3. FIN bấm "Gửi thông báo": mỗi Sales có tên nhận một tin Teams riêng từ tài khoản người bấm, có số khách của họ và link vào web; bấm lần nữa thì trang hỏi lại trước khi gửi trùng.
4. Sales mở link, đăng nhập: trong 10 giây thấy đúng các dòng khách có tên mình (dòng ghi hai tên thì cả hai thấy), không thấy khách của người khác, không thấy nút chạy hay phát hành; cột lý do tuần trước chỉ đọc.
5. Sales gõ lý do, bấm Lưu: ô "Reason for late payment" của đúng dòng khách trong file đổi; sheet History thêm một dòng (lúc, ai, tuần, mã khách, tên khách, lý do cũ, lý do mới); bấm Tải lại thấy lý do mới.
6. CEO, FIN, user thấy và sửa được mọi dòng; mỗi lần sửa cũng vào History.
7. Hai người cùng sửa một dòng: người lưu sau được báo lý do đã đổi, thấy lý do mới nhất, không ghi đè mù.
8. Có tuần mới phát hành: Sales mở web chỉ thấy tuần mới; báo cáo tuần trước không sửa được qua web. Chạy lại tuần vẫn giữ sheet History.
Tuyệt đối không được xảy ra: lý do ghi vào dòng của khách khác; gửi tin cho người không có tên trong sheet; Sales thấy nút chạy hay phát hành sau khi user đã khoá `master/`; dữ liệu thật hay email nhân viên lên GitHub.

## TODO
- [x] Viết đề bài khi FD-02 đóng: Receivables ghi qua Graph, sheet History, bảng nối tên Salesman ↔ tài khoản Microsoft, cấp quyền sửa file cho Sales, tin nhắn Teams
- [x] Thử Graph trên báo cáo W49 thật: đọc sheet Receivables, ghi thử trong phiên không lưu, tìm người trong danh bạ
- [x] SPEC trong `handoff/docs/`, vẽ lại MAP trước khi code
- [x] FIN: bảng nối tên Salesman ↔ tài khoản (`master/_tool/salesmen.json`), nút Mở cho Sales (cấp quyền file tuần mới, thu quyền tuần trước, `debtor/current.json`)
- [x] Sales: trang xem dòng của mình, ghi lý do qua Excel trên SharePoint, sheet History, báo khi người khác vừa sửa
- [ ] Gửi tin Teams 1-1 (cần user thêm quyền `Chat.Create`, `ChatMessage.Send`)
- [x] `pipeline.py` giữ sheet History khi chạy lại tuần
- [x] Phép thử (node:test cho phần đọc Receivables, pytest cho History), trang thử với SharePoint giả, làm hỏng thử
- [ ] Thử thật bằng tài khoản user
- [x] Gửi tin Teams: code xong, đạt trên SharePoint giả; còn thử thật sau khi user cấp quyền Teams cho app
- [x] Thử thật phần chỉ đọc và phiên Excel không lưu (W49, tài khoản user): vai trò, danh sách Sales, danh bạ, ghi ô, tạo sheet lịch sử, hình dạng quyền
- [x] Đổi tên sheet lịch sử thành `Reason History` (Excel không cho tạo sheet tên `History`), thêm phép thử chặn tên đó và chặn lệch tên giữa web và `pipeline.py`
- [ ] Thử thật Mở cho Sales (cấp quyền thật) — chờ user đồng ý cách thử
- [ ] Thử thật bằng một tài khoản Sales (đăng nhập, chỉ thấy dòng của mình, lưu) — sau khi user gỡ quyền đọc `master/` của nhóm Commercial
- [ ] README: cách dùng tab Lý do Sales cho FIN và Sales khi đóng phiếu
- [ ] User chọn (09/12): không thử cấp quyền thật trên W49; lần thật đầu là Ranee với W50 — chạy tuần, tab Lý do Sales, nối tên, Mở cho Sales, Gửi thông báo; claude soát kết quả (quyền file W50, `current.json`, tin Teams, một Sales đăng nhập) rồi mới chuyển chờ-soát
- [x] User cấp quyền Teams cho app (`Chat.Create`, `ChatMessage.Send`: Granted for TRUSTANA) và gỡ Commercial ở `debtor/master/`, `debtor/raw/`; `debtor/` vẫn để Commercial Can view (ảnh user gửi 09/12)
- [ ] User đổi kế hoạch (09/12): thiết kế lại giao diện trước, rồi user và Ranee thử lại W49 (thay cho lần đầu với W50); khớp thì xong; chạy thêm 1–2 tuần rồi bỏ weekly debtor chạy trên máy FIN

## AUDIT
Báo cáo của người làm:
Đã làm (chi tiết thiết kế: `handoff/docs/SPEC-sales-ly-do-tren-web.md`, kế hoạch: `handoff/docs/NOTE-ke-hoach-fd03.md`):
- Tab "Lý do Sales" trên web. Người thấy hết có thêm tab "Chạy tuần" và khung "Mở cho Sales ghi lý do"; Sales chỉ có bảng lý do của mình.
- Lưu lý do: mở phiên Excel trên SharePoint, đọc lại sheet, tìm dòng theo mã khách, so lý do trong file với lý do lúc tải; khác thì báo người khác vừa sửa và không ghi; giống thì ghi đúng một ô và thêm một dòng vào bảng `ReasonHistory` ở sheet `Reason History` (tạo nếu chưa có).
- Mở cho Sales: đọc tuần mới nhất trong `reports.json`, tách tên Salesman (gộp cả tên ở dòng job con, tách dòng ghi hai tên), dừng nếu còn tên chưa nối; cấp quyền sửa file tuần mới (không gửi email), thu quyền sửa cấp riêng cho Sales ở file tuần trước, ghi `debtor/current.json`.
- Gửi thông báo: mỗi Sales một tin Teams 1-1 từ tài khoản người bấm (số khách, số khách quá hạn, tổng quá hạn, link web); không gửi cho chính mình; đã gửi rồi thì hỏi lại; lỗi một người vẫn gửi người khác; app chưa được cấp quyền Teams thì dừng và báo IT cần cấp quyền gì.
- `pipeline.py`: chạy lại tuần thì chép sheet `Reason History` của báo cáo cũ cùng tuần sang báo cáo mới; tuần sau bắt đầu lịch sử mới.
File mới: `web/app/receivables.js`, `web/app/workbook.js`, `web/app/sales.js`, `web/app/reasons-view.js`, `web/tests/fixtures.mjs`, `web/tests/receivables.test.mjs`, `web/tests/sales.test.mjs`, `handoff/docs/SPEC-sales-ly-do-tren-web.md`, `handoff/docs/NOTE-ke-hoach-fd03.md`, `handoff/shots/20261209_FD-03_01_sales-luu-va-xung-dot.png`, `handoff/shots/20261209_FD-03_02_fin-mo-cho-sales.png` (ảnh trang thử, dữ liệu bịa).
File sửa: `web/app/auth.js` (xin token theo quyền, báo `consent_missing`), `web/app/graph.js` (cấp/thu quyền, danh bạ, chat Teams, JSON), `web/app/main.js` (vai trò, tab, ô lỗi chung), `web/index.html`, `modules/debtor/pipeline.py`, `modules/debtor/tests/test_pipeline.py`, `.github/workflows/tests.yml` (thêm bộ phép thử web), `tools/build-site.mjs` (không đưa `web/tests/` lên trang), `handoff/MAP.md`.
Lệnh và kết quả:
```
node --test "web/tests/*.test.mjs"
ℹ tests 23  ℹ pass 23  ℹ fail 0
cd modules/debtor && python -B -m pytest -p no:cacheprovider -o addopts="" -q
122 passed, 23 skipped in 127.04s (0:02:07)            # trước khi đổi tên sheet; sau đổi tên: xem dòng dưới
122 passed, 23 skipped in 97.46s (0:01:37)             # chạy lại sau khi đổi tên sheet `Reason History`
README: huy hiệu phép thử 120 → 145 đạt (122 pytest + 23 web)
node run.mjs modules/debtor   (Pyodide, chép tools/pyodide-check ra thư mục nháp)
exit=0 <testsuite errors="0" failures="0" skipped="22" tests="145" time="130.529">   # chạy trước khi đổi tên sheet
```
Làm hỏng thử (mỗi lần một chỗ, rồi trả lại; `cmp` xác nhận file nguyên vẹn):
```
1. bỏ tìm lại dòng theo mã khách -> ĐỎ ['dòng bị đẩy xuống giữa lúc tải và lúc lưu: ...', 'không ghi vào tuần đã khoá, dòng của người khác, ...']
2. bỏ kiểm người khác vừa sửa -> ĐỎ ['người khác vừa lưu lý do khác: báo xung đột, không ghi đè']
3. bỏ lọc quyền kế thừa -> ĐỎ ['phát hành tuần mới: cấp quyền Sales tuần này, thu đúng quyền Sales ở tuần trước']
4. đặt lại tên sheet "History" -> ĐỎ ['tên sheet lịch sử: không dùng tên Excel giữ riêng, và trùng với pipeline.py']
5. pipeline chưa có phần giữ lịch sử -> ĐỎ KeyError: 'Worksheet History does not exist.' (trước khi viết _giu_lich_su)
```
Trang thử với SharePoint giả (`_site/_test/`, đã xoá), ảnh `shots/20261209_FD-03_01…`, `…_02…`:
- KB1: tên chưa nối thì "Còn 3 tên chưa nối: Admin, An Nguyen, Binh Tran. Chưa cấp quyền cho ai."; nối xong (Admin = Bỏ qua) thì lưu `salesmen.json`, cấp quyền An + Binh, ghi `current.json`.
- KB3: gửi 2 tin, mỗi tin đúng số của người nhận; bấm lần hai hiện câu hỏi "Đã gửi thông báo tuần 2026-W50 rồi. Gửi lại cho tất cả Sales?".
- KB4, KB5, KB7: Binh chỉ thấy C002, C003; lưu C003 ghi ô O9 và một dòng lịch sử; giả lập người khác sửa C002 thì báo «FIN đã ghi qua Excel», giữ chữ Binh đã gõ; bấm Lưu lần hai thì ghi đè có chủ ý, lịch sử ghi lý do cũ của người kia.
- Đổi tiếng Anh sau khi lưu: lần đầu còn sót "Đã lưu lúc…" tiếng Việt; đã sửa để mọi câu báo dịch lúc vẽ, thử lại ra "Saved at 13:38:32.".
Thử thật trên SharePoint bằng tài khoản user (localhost:5500, Chrome), chỉ đọc hoặc phiên Excel không lưu:
- Vai trò "all", có hai tab, chưa có `current.json`. Khung phát hành đọc W49: 67 khách, 11 tên Salesman, danh bạ 28 tài khoản. Số khách theo tên khác số dòng (Hoài: 22 dòng tính cả dòng job con, 17 khách) — web đếm theo khách, đúng. 7 khách không ghi Salesman: chỉ người thấy hết nhìn thấy.
- Phiên không lưu trên W49: ghi ô O của khách đầu, đọc lại đúng; tạo sheet `History` thì Graph trả 400 "The argument is invalid or missing…"; thử `Reason History` và `History2` thì được → đổi tên. Chạy lại: tạo sheet `Reason History` + bảng, thêm 2 dòng, đọc lại 3 dòng (tiêu đề + 2). Sau khi đóng phiên: eTag và giờ sửa của file không đổi, vẫn 11 sheet.
- Quyền của file W49 (chỉ đọc hình dạng): quyền cấp riêng cho một người có `user.email` và `siteUser.loginName` dạng `i:0#.f|membership|…`; nhóm, link chia sẻ và quyền kế thừa có dấu riêng — khớp bộ lọc trong `revoke()`.
Lệch so với đề bài:
- KB5, KB8 ghi "sheet History": thực tế là sheet `Reason History`, vì Excel không cho tạo sheet tên `History`.
- KB1 ghi "ô tìm người trong danh bạ": làm thành danh sách thả xuống toàn bộ tài khoản đang dùng (28 người), FIN chọn trong danh sách.
- KB2, KB3, KB4 (với tài khoản Sales thật), KB6 (lưu thật): chưa chạy thật; mới đạt trên SharePoint giả và phiên Excel không lưu.
Câu hỏi còn treo cho user: cách thử thật Mở cho Sales và người nhận tin Teams thử (ghi ở STATE).
-- claude - 2026-12-09 14:09 UTC+7
Giả định kỹ thuật:
[GIẢ ĐỊNH KỸ THUẬT] Vai trò "thấy hết" = đọc được `debtor/master/_tool/so-ghi.json`; không đọc được là Sales.
Vì sao chọn: quyền SharePoint là nguồn sự thật duy nhất, không phải giữ danh sách người dùng riêng.
Sai thì làm lại: thêm danh sách vai trò (ví dụ `master/_tool/roles.json`) và đổi `SalesDesk.open()`; trước khi user gỡ quyền đọc `master/` của nhóm Commercial, Sales vẫn được coi là "thấy hết".
[GIẢ ĐỊNH KỸ THUẬT] Lưu lý do tìm lại dòng theo mã khách (cột Code) và chỉ ghi khi lý do trong file còn y như lúc tải.
Vì sao chọn: FIN có thể chạy lại tuần hoặc chèn dòng giữa lúc Sales đang gõ; số dòng cũ không còn đáng tin.
Sai thì làm lại: nếu một mã khách có thể xuất hiện ở nhiều dòng khách, phải đổi khoá tìm dòng trong `saveReason()`.
[GIẢ ĐỊNH KỸ THUẬT] Cấp quyền bằng Graph `invite` (quyền sửa, không gửi email); thu quyền chỉ xoá quyền "write" cấp riêng cho đúng người có trong `current.json` cũ, bỏ qua quyền kế thừa, link, nhóm, chủ sở hữu.
Vì sao chọn: khoá được cả khi Sales mở file thẳng bằng Excel, không đụng quyền người khác.
Sai thì làm lại: nếu thành viên FIN không được chia sẻ file (unverified), user cấp quyền sửa cho nhóm Commercial ở `debtor/` và việc khoá tuần trước chỉ còn ở web (`publish()` bỏ bước cấp/thu quyền).
[GIẢ ĐỊNH KỸ THUẬT] Lần đầu cấp quyền riêng trên một file sẽ tách file đó khỏi quyền kế thừa của thư mục (SharePoint tự chép quyền cũ sang).
Vì sao chọn: là cách SharePoint làm với mọi chia sẻ riêng; không có cách cấp quyền một file mà giữ kế thừa.
Sai thì làm lại: đổi quyền ở thư mục sau này sẽ không tự áp xuống các file báo cáo đã phát hành; phải chỉnh tay từng file hoặc thêm bước "trả lại kế thừa".
[GIẢ ĐỊNH KỸ THUẬT] Tin Teams viết theo ngôn ngữ đang chọn trên web của người bấm; link trong tin là địa chỉ trang web (`redirectUri`).
Vì sao chọn: người bấm thấy trước nội dung sẽ gửi bằng thứ tiếng họ đang dùng.
Sai thì làm lại: sửa `noticeHtml()` và chỗ gọi trong `reasons-view.js`.
Soát:
Kết quả:

## HISTORY
### 2026-12-09
Failure: không
Báo lỗi giả: không
Lessons: không dùng Power Automate (user hỏi "Có cách nào ko dùng power automate ko?"); một file Excel, lọc trên web chỉ để tiện đọc.
-- claude - 2026-12-09 12:25 UTC+7
### 2026-12-09 (chiều)
Failure: phép thử Python giữ sheet "History" xanh nhưng Excel trên SharePoint không cho tạo sheet tên "History" (Graph 400): openpyxl không chặn tên Excel giữ riêng, nên phép thử chỉ dùng openpyxl không bắt được. Bắt được nhờ thử thật trong phiên không lưu; đổi tên thành `Reason History` và thêm phép thử Node chặn tên đó. Đổi tiếng Anh còn sót câu báo tiếng Việt (câu báo dịch sẵn lúc lưu); đã sửa.
Báo lỗi giả: không
Lessons: tên sheet, bảng, công thức Excel phải thử bằng Graph trên SharePoint (phiên không lưu), không chỉ bằng openpyxl. Câu báo trên giao diện giữ dạng khoá + tham số, chỉ dịch lúc vẽ.
-- claude - 2026-12-09 14:09 UTC+7
