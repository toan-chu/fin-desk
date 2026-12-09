Mã: FD-05
Mạch: FD - Fin Desk
Nối tiếp: FD-03
Người làm: claude
Người soát: codex
Trạng thái: chờ-soát
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user:
"Tôi cần bổ sung thêm chức năng gửi ra qua outlook của renaa (người bấm)." · "Cả team và outlook lun. Có điều outlook sẽ cc thêm 1 vài đối tượng đc chọn." · "CC Manager & head fin, cái này có hệ thống phân quyền nhé" · "Thêm cái nữa, ko thể để FIN mỗi lần đều phải mapping sales như ảnh. Đang default mở ở (lý do), cần default ở chạy tuần." · "Làm hết đi, ko cần đợi tôi."
Mục tiêu:
Người bấm Gửi thông báo gửi cho mỗi Sales cả tin Teams lẫn thư Outlook từ hộp thư của chính mình, CC quản lý của Sales đó và Head FIN; người nhận thư tổng hợp (CEO…) nhận một thư số chính. Ai là Head FIN, quản lý, người nhận thư tổng hợp và tên Sales nào là tài khoản nào được khai một lần ở tab Phân quyền. Người thấy hết mở trang luôn vào tab Chạy tuần.
Ngoài phạm vi:
Không đổi cách cấp và thu quyền file; không cho quản lý xem dashboard của cả nhóm; không gửi thư tự động theo lịch.
Kế thừa:
FD-03: bảng nối tên ở `master/_tool/salesmen.json`, tuần đang mở ở `debtor/current.json`, tin Teams 1-1 từ tài khoản người bấm.
FD-04: giao diện Control Tower, ô chọn tài khoản tự vẽ, Gửi lại phải xác nhận ngay tại chỗ.
Kịch bản test:
1. FIN mở trang: thấy tab Chạy tuần được chọn sẵn, kể cả khi lần trước đã ở tab khác.
2. Tab Phân quyền: tên Sales có tên hiển thị hoặc email khớp danh bạ hiện "gợi ý"; bấm Dùng gợi ý rồi Lưu thì tab Lý do Sales bước ① hiện ✓. Tên một chữ như "Admin" không được gợi ý.
3. Tab Phân quyền: chọn Head FIN, quản lý cho từng Sales, người nhận thư tổng hợp, Lưu; tải lại trang vẫn còn.
4. Bước ③ trước khi gửi: thấy từng Sales gửi tới ai, CC ai; mở được thư mẫu.
5. Bấm Gửi trên SharePoint giả: mỗi Sales một tin Teams và một thư (To Sales, CC quản lý + Head FIN, không trùng, không có người bấm); một thư tổng hợp; bước ③ hiện ✓ Teams và ✓ email.
6. App chưa có quyền gửi thư: bấm Gửi thì không tin Teams, không thư nào đi; trang nói rõ thiếu quyền Mail.Send.
7. Một thư hỏng: các thư khác vẫn đi, trang nêu tên người chưa nhận.
Tuyệt đối không: gửi thư hay tin thật, cấp quyền thật trong lúc thử khi user chưa cho; gửi trùng khi chưa bấm xác nhận Gửi lại.

## TODO
- [x] Phân quyền: `team.json`, gợi ý nối tên, tab Phân quyền, bước ① chỉ còn trạng thái
- [x] Thư Outlook: soạn thư (vi/en), gửi qua Graph `sendMail`, CC theo phân quyền, thư tổng hợp, kiểm quyền trước khi gửi
- [x] Tab mặc định theo vai, không nhớ tab cũ
- [x] Phép thử Node, trang thử, ảnh trong `shots/`
- [ ] User cấp quyền Delegated `Mail.Send` cho app `fin-desk` (Grant admin consent)
- [x] Sau soát (user chọn hướng A, 09/12): ô chọn tài khoản đưa người có email trùng tên gọi lên đầu, có nhãn "Trùng tên gọi", không tự điền
- [x] Danh bạ giả đặt tên theo kiểu danh bạ thật (tên tiếng Anh, email "<tênanh>.<têngọi>@"), phép thử Node và trình duyệt theo đó

## AUDIT
Báo cáo của người làm:
Đã làm (chỉ chạy trên SharePoint giả; không gửi tin hay thư thật, không cấp quyền thật):
- Tab Phân quyền (`web/app/people-view.js`, ô chọn người `web/app/account-picker.js`): nối tên Salesman ↔ tài khoản, quản lý của từng Sales, Head FIN, người nhận thư tổng hợp; lưu một lần vào `master/_tool/salesmen.json` và `master/_tool/team.json`. Tên có tên hiển thị hoặc email khớp danh bạ được điền sẵn, đánh dấu "Gợi ý", xếp sau tên còn trống; tên một chữ như "Admin" không được gợi ý.
- Bước ① ở tab Lý do Sales chỉ còn trạng thái "đã nối x/y" và nút sang tab Phân quyền; lưu ở tab Phân quyền thì bước ① tự cập nhật.
- Gửi thông báo (`web/app/sales.js` `notify`): kiểm quyền Teams và `Mail.Send` trước, thiếu một trong hai thì không gửi gì; mỗi Sales một tin Teams + một thư từ hộp thư người bấm (To Sales, CC quản lý + Head FIN, bỏ trùng, bỏ người bấm); một thư tổng hợp To người nhận thư tổng hợp, CC Head FIN. Một thư lỗi thì các thư khác vẫn đi, trang nêu tên và kênh lỗi. Gửi lại phải xác nhận.
- Xem trước (`notifySample`): bảng Gửi tới / CC, người chưa có quản lý, dòng thư tổng hợp, thư mẫu của Sales đầu tiên. Thư mẫu soạn bằng đúng hàm soạn thư thật (`salesMailFor`), có phép thử so khớp từng ký tự.
- Soạn thư `web/app/mail.js` (vi/en, HTML có style nội dòng, có escape); ai nhận, ai CC `web/app/people.js`; `web/app/graph.js` thêm `sendMail`, `ready`.
- Tab mặc định theo vai, không nhớ tab cũ (`web/app/main.js`): người thấy hết vào Chạy tuần; Sales vào Tổng quan.
- Sửa lỗi phát hiện khi thử: ô chọn tài khoản đóng danh sách và xoá chữ đang gõ khi khung bảng cuộn (kể cả trình duyệt tự cuộn tới ô). Nay danh sách bám theo ô, chỉ đóng khi ô ra khỏi tầm nhìn.
File đổi: mới `web/app/people.js`, `people-view.js`, `account-picker.js`, `mail.js`, `web/tests/people-mail.test.mjs`; sửa `web/app/graph.js`, `sales.js`, `release-view.js`, `reasons-view.js`, `main.js`, `desk.css`, `web/index.html`, `web/tests/sales.test.mjs`, `fixtures.mjs`, `desk.mjs`, `desk_browser.py`, `README.md`, `handoff/MAP.md`.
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
Làm hỏng thử (đều đỏ, đã khôi phục, chạy lại 47/47):
- Bỏ dòng `await this.g.ready(MAIL_SCOPES)` → ✖ "chưa được cấp quyền gửi thư: kiểm trước, không gửi tin Teams hay thư nào".
- Bỏ lọc trùng CC (người nhận, người bấm) → ✖ 2 phép thử "người nhận: CC bỏ chính người nhận…", "thư Outlook: To Sales, CC quản lý + Head FIN…".
- Cho nhánh xem trước soạn thư khác thư thật → ✖ "xem trước: người nhận và thư mẫu giống hệt thư gửi thật, không gửi gì".
- Ô chọn tài khoản quay về đóng khi cuộn → `desk_browser.py` exit 1: "expected to have attribute 'true' … unexpected value "false"".
Ảnh: `shots/20261209_FD-05_01_phan-quyen-vi.png`, `_02_xem-truoc-thu.png`, `_03_gui-thieu-mot-thu.png` (trang thử, số và tên bịa).
Lệch so với đề bài:
- Kịch bản 2: không có nút "Dùng gợi ý"; tên gợi ý được điền sẵn vào ô và đánh dấu "Gợi ý", người dùng kiểm rồi bấm Lưu phân quyền (bớt một lần bấm cho mỗi tên).
- Kịch bản 3: "tải lại trang vẫn còn" kiểm bằng dữ liệu đã ghi vào SharePoint giả (`demo.team()`, `demo.salesmen()`) và phép thử Node đọc lại `team.json`, không bấm tải lại trang.
Câu hỏi còn treo cho user: không. Việc của user: cấp quyền Delegated `Mail.Send` cho app `fin-desk` (TODO cuối); trước đó nút Gửi báo thiếu quyền và không gửi gì.
Giả định kỹ thuật:
[GIẢ ĐỊNH KỸ THUẬT] Thư viết bằng ngôn ngữ người bấm đang chọn trên trang, mọi người nhận cùng một thứ tiếng.
Vì sao chọn: chưa có thông tin ngôn ngữ của từng người; cùng cách tin Teams đang làm.
Sai thì làm lại: thêm cột ngôn ngữ vào `team.json` hoặc `salesmen.json`, `mailPlan` truyền ngôn ngữ từng người.
[GIẢ ĐỊNH KỸ THUẬT] Thư Sales lấy dòng khách từ sheet Receivables (cùng nguồn tin Teams); thư tổng hợp lấy số từ sheet Summary; thiếu Summary thì chỉ thư tổng hợp lỗi.
Vì sao chọn: Receivables là nguồn đã kiểm ở FD-03; số chính chỉ có ở Summary.
Sai thì làm lại: đổi `noticeContext` trong `sales.js` và phép thử tương ứng.
[GIẢ ĐỊNH KỸ THUẬT] Gợi ý nối tên chỉ cho tên từ 2 chữ trở lên, khớp tên hiển thị hoặc phần trước @ của email; một người khớp hai tên thì không gợi ý tên nào.
Vì sao chọn: tên một chữ ("Admin", "Ken") dễ nối nhầm người; nối nhầm là cấp quyền file cho sai người.
Sai thì làm lại: nới luật trong `suggestLinks` (`web/app/people.js`) và 3 phép thử của nó.
[GIẢ ĐỊNH KỸ THUẬT] Gửi lại là gửi lại cho tất cả (tin, thư, thư tổng hợp), không chỉ người lỗi.
Vì sao chọn: giống hành vi FD-03 đã chốt; luôn phải xác nhận trước.
Sai thì làm lại: `notify` nhận danh sách người cần gửi lại, giao diện thêm nút "Gửi cho người chưa nhận".
-- claude - 2026-12-09 20:35 UTC+7
Soát:
User miễn codex soát ("Ko cần codex, đã commit push", 09/12 tối). Claude soát thay: chạy lại kịch bản trên SharePoint giả (kết quả ở trên) và xem trang Pages thật bản commit 8c956c1 bằng Chrome của user, chỉ đọc, không bấm nút nào ghi. GitHub Actions 8c956c1: `tests` success, `pages` success.
Trên trang thật:
- Đăng nhập xong mở thẳng tab Chạy tuần (kịch bản 1 đạt).
- Tab Phân quyền nạp được: 11 tên trên báo cáo W49, danh bạ 28 tài khoản, Head FIN và người nhận thư tổng hợp đang trống, nút Lưu tắt khi chưa đổi gì. Tab Lý do Sales bước ① hiện "0/11 · Còn 11 tên chưa nối", bước ③ "Chưa mở cho Sales".
- Phát hiện: gợi ý nối tên ra 0/11 trên dữ liệu thật. Báo cáo ghi họ tên tiếng Việt đầy đủ (4–5 chữ), còn danh bạ dùng tên tiếng Anh dạng "<Tên> | TRUSTANA", email "<tênanh>.<têngọi>@…", trường givenName và surname mỗi trường một chữ không dấu, jobTitle và department trống. Không trường nào chứa họ tên tiếng Việt nên luật gợi ý hiện tại không bao giờ khớp. Thử khớp tên gọi (chữ cuối của họ tên) với phần sau dấu chấm của email: 4/10 tên ra đúng một tài khoản, 6/10 ra hai tài khoản. Trang giả đã che lỗi này vì danh bạ giả dùng đúng tên trên báo cáo.
- Kỳ vọng chính "không phải nối lại mỗi tuần" vẫn đạt: nối một lần thì lưu ở `salesmen.json`, các tuần sau chỉ hiện tên mới. Phần gợi ý không giúp được lần nối đầu với danh bạ này.
- Gửi thật (Teams + thư) chưa đo: app chưa có quyền `Mail.Send`, và gửi thật cần user bấm.
Kết quả: KHÔNG ĐO ĐƯỢC phần gửi thật (chưa cấp `Mail.Send`; chờ user và Ranee chạy W49 thật). Phần đọc trên trang thật đạt, trừ gợi ý nối tên 0/11 (ghi ở trên, chờ user chọn hướng sửa).
-- claude - 2026-12-09 21:29 UTC+7

Bổ sung của người làm sau soát (user chọn hướng A: "A: đưa lên đầu"):
- Đã làm: thêm `givenNameMatches(name, directory)` trong `web/app/people.js` (chữ cuối của họ tên, bỏ dấu, so với phần sau dấu chấm cuối của email; tên một chữ thì không đoán). `account-picker.js` nhận thêm `prefer(input)`: những người đó đứng đầu danh sách, trước cả "Bỏ qua", có nhãn "Trùng tên gọi" / "Same given name", không tự được chọn. `people-view.js` truyền `prefer` cho ô tài khoản của từng tên Sales. `suggestLinks` (tự điền) giữ nguyên: trùng tên gọi không đủ để tự điền.
- File đổi: `web/app/people.js`, `web/app/account-picker.js`, `web/app/people-view.js`, `web/app/desk.css` (một dòng cho nhãn), `web/tests/people-mail.test.mjs`, `web/tests/desk.mjs` (tên cuối thành "Cao Văn Minh", danh bạ có "Max | Demo" `max.minh@` và "Mia | Demo" `mia.minh@`), `web/tests/desk_browser.py`.
- File mới: `handoff/shots/20261209_FD-05_04_trung-ten-goi-vi.png` (trang giả, không có dữ liệu thật).
- Lệnh và kết quả:
  `node --test "web/tests/*.test.mjs"` → `ℹ tests 48 · ℹ pass 48 · ℹ fail 0`
  `cd modules/debtor && python -B -m pytest -p no:cacheprovider -o addopts="" -q` → `122 passed, 23 skipped in 99.76s`
  `python -B web/tests/desk_browser.py` → `PASS: FIN 6 flows (access, preview, mail, overview) · Sales 6 flows · empty, complete, missing and fatal in both languages` (2 lần, vi/en × 1280, 1440, 375)
- Làm hỏng thử: (1) khớp phần trước dấu chấm thay vì phần sau → phép thử Node đỏ (`✖ trùng tên gọi...`); (2) ô chọn không đưa ai lên đầu → phép thử trình duyệt đỏ (`Locator expected to contain text 'max.minh@example.test'`, thấy "Bỏ qua (không phải Sales)"). Trả lại mã cũ, xanh lại.
- Trên danh bạ thật (bản trên máy, đăng nhập SSO của user, chỉ mở ô chọn rồi đóng, không chọn, không lưu): 10/10 tên Sales có người trùng tên gọi ở đầu danh sách, 4 tên ra 1 người, 6 tên ra 2 người; "Admin" không có ai, "Bỏ qua" đứng đầu; không ô nào tự điền; nút Lưu vẫn tắt.
- Lệch so với đề bài: không.
[GIẢ ĐỊNH KỸ THUẬT] Khớp chữ cuối của họ tên với phần sau dấu chấm cuối của email, chỉ để xếp lên đầu, không tự điền.
Vì sao chọn: danh bạ công ty không có trường nào chứa họ tên tiếng Việt; email "<tênanh>.<têngọi>@" là chỗ duy nhất mang tên gọi; 6/10 tên trùng hai người nên tự điền có thể cấp quyền nhầm người.
Sai thì làm lại: hàm `givenNameMatches` và phép thử của nó; nếu công ty đổi cách đặt email hoặc điền họ tên vào danh bạ thì đổi luật khớp, ô chọn giữ nguyên.
-- claude - 2026-12-09 21:44 UTC+7

## HISTORY
### 2026-12-09
Failure: khi thử trên trang giả bắt được 2 lỗi trước khi giao: ô chọn tài khoản đóng danh sách và xoá chữ đang gõ khi khung bảng cuộn (Playwright tự cuộn tới ô làm lộ lỗi, chỉ ở một lượt tiếng Anh); xem trước và gửi thật soạn thư bằng hai đoạn mã khác nhau nên thư mẫu thiếu kỳ báo cáo. Cả hai đã sửa và có phép thử biết đỏ.
Báo lỗi giả: không
Lessons: phần xem trước phải gọi đúng hàm của phần làm thật, không chép lại; phép thử làm hỏng phải kiểm file đã thật sự đổi trước khi chạy (một lần thay chuỗi không khớp đã cho kết quả "vẫn đạt" giả).
-- claude - 2026-12-09 20:35 UTC+7
### 2026-12-09 (21:29)
Failure: gợi ý nối tên ra 0/11 trên danh bạ thật, vì danh bạ dùng tên tiếng Anh còn báo cáo dùng họ tên tiếng Việt; trang giả không bắt được vì danh bạ giả trùng tên báo cáo.
Báo lỗi giả: không
Lessons: dữ liệu giả phải mô phỏng đúng hình dạng dữ liệu thật (cách đặt tên trong danh bạ), không chỉ đúng cấu trúc; tính năng ghép dữ liệu phải thử một lần chỉ đọc trên dữ liệu thật trước khi coi là xong.
-- claude - 2026-12-09 21:29 UTC+7
### 2026-12-09 (21:44)
Failure: không. Sửa gợi ý theo hướng A, danh bạ thật 10/10 tên có người trùng tên gọi ở đầu ô chọn.
Báo lỗi giả: không
Lessons: khi khớp dữ liệu người thật không chắc chắn, đưa ứng viên lên đầu cho người dùng chọn thay vì tự điền.
-- claude - 2026-12-09 21:44 UTC+7
