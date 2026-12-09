Mã: FD-04
Mạch: FD - fin-desk
Nối tiếp: FD-03
Người làm: codex
Người soát: claude
Trạng thái: đóng-đạt
Vòng: 1/2

## ĐỀ BÀI

Kỳ vọng của user:
"ta quay qua design lại UI rồi tôi và bé Ranee sẽ test lại tuần 49. Nếu đúng khớp thì done, chạy thêm 1-2 tuần sẽ khai tử weekly debtor chạy trên máy FIN."
"Giờ thì có cần sửa UI ko? Cậu prompt cho con Codex nó làm đi"
"Tôi tự hỏi là cậu review qua mockup của control tower workspace, cậu có nắm font chữ, màu sắc và cách làm chưa?"
"có skill này tôi làm, tham khảo nó, gửi lại prompt cho Codex"

Thiết kế lại Fin Desk theo bộ giao diện Control Tower và skill slide-design. FIN theo dõi tuần, nối tên, mở quyền, gửi tin và xem tiến độ ghi lý do. Sales xem khách của mình và ghi lý do cả trên điện thoại. CEO và user xem khoản quá hạn, lý do và tiến độ của từng Sales. Bố cục và các trạng thái được mô tả trong [SPEC giao diện](../docs/SPEC-giao-dien-fin-desk.md).

Giữ nguyên logic FD-03, hai ngôn ngữ, bản dựng tĩnh và bảng công nợ cũ. Chỉ dùng SharePoint giả với dữ liệu bịa để thử giao diện. Lần thử thật W49 thuộc user và Ranee.

## TODO

- [x] Đọc thiết kế nguồn, mở phiếu và vẽ các trạng thái.
- [x] Dựng giao diện và trang thử SharePoint giả khoảng 60 khách.
- [x] Thử hai ngôn ngữ trên ba khổ, lưu ảnh và dán số đo, làm hỏng thử phép đo.
- [x] Chạy Node, pytest và bản dựng, chuyển chờ-soát.

## AUDIT

### Báo cáo của codex

Đã dựng lại đầu trang, nút VI/EN, tab Chạy tuần và tab Lý do Sales. FIN theo dõi ba bước nối tên, mở quyền và gửi Teams ngay trên một thẻ. Sales dùng cùng dữ liệu và ô nhập trên bảng máy tính hoặc thẻ điện thoại. Khi lưu, chỉ cập nhật dòng và số đếm. Bản nháp còn nguyên khi lưu dòng khác, đổi lọc hoặc đổi ngôn ngữ.

- Mã giao diện: `web/index.html`, `web/app/main.js`, `web/app/reasons-view.js`, `web/app/release-view.js`, `web/app/view-controls.js`, `web/app/desk.css`.
- Trang thử và phép thử trình duyệt: `web/tests/desk.html`, `web/tests/desk.mjs`, `web/tests/desk_browser.py`.
- Bàn giao: `handoff/MAP.md`, `handoff/STATE.md`, phiếu này, `handoff/docs/SPEC-giao-dien-fin-desk.md` và 11 ảnh FD-04 trong `handoff/shots/`.

### Chạy thử trên Chrome

Chrome máy user, cửa sổ thật do Playwright điều khiển. Plugin Browser không có trong phiên. Trang thử dùng 60 khách, 10 Sales và một tên có thể bỏ qua. SharePoint và sổ Excel dùng `fakeSharePoint()`, danh sách lấy từ `sample()` và mở rộng. Tab Chạy tuần dùng kết quả chạy giả để kiểm tra bốn thẻ, nút Chạy và Chạy lại. Các ca chính chặn mọi yêu cầu mạng ra ngoài máy và kiểm lỗi JavaScript, lỗi console và hộp thoại trình duyệt.

Đã đi qua cả hai vai trên 1280×720, 1440×900, 375×812, phiên bản VI và EN. Đã thử nối tên bằng bàn phím và chuột, chặn mở khi còn thiếu tên hoặc chưa lưu bảng nối, mở, gửi một lần lỗi một người, huỷ gửi lại rồi xác nhận gửi lại. Đã thử lọc theo Sales, tìm không dấu, lọc rỗng, cuộn và đầu bảng dính, lưu hai dòng, giữ bản nháp khi đổi lọc/ngôn ngữ, khoá ô lúc lưu, lưu đè sau xung đột, thiếu quyền, mất dòng, khoá tuần, mở tuần mới, đủ lý do, không có khách, đang tải và lỗi chung. Bấm Lưu ở dòng B giữ nguyên phần tử dòng đó và vị trí trong bộ lọc đến lần lọc kế tiếp.

Đáy bảng FIN ở y=719/720 và 899/900 px, chênh 1 px do viền ngoài của thẻ. Sales ở y=720/720 và 900/900 px. Điện thoại cuộn dọc qua thẻ, khung rộng 340/340 px và ô lý do 16px. Hai phép `document.fonts.check()` đều trả `true`. Phép đo có soi cả phần bị cắt trong nút, chip, dropdown và chữ gợi ý trong ô tìm; `clipped: []` ở các khổ đã thử. Khi cố tình đặt bảng rộng 1400 px, phép thử bắt tràn trong bảng. Cho vùng bảng tràn ra ngoài thì phép thử cũng bắt trang rộng 1657 px trên khổ 1280 px. Bỏ thay đổi giả cho kết quả đạt trở lại.

```text
# Chạy tại web/
python -B -m http.server 8765 --bind 127.0.0.1
# Chạy tại gốc repo
$env:PYTHONIOENCODING = 'utf-8'
python -B -u web/tests/desk_browser.py --headed
Chrome 158.0.8127.109 · SharePoint fixture only
Dropdown FIN vi 1280 {"width": [1280, 1280], "table": [0, 0, 720], "tableWidth": [0, 0], "fonts": [true, true], "clipped": []}
FIN vi 1280 {"width": [1280, 1280], "table": [419, 300, 720], "tableWidth": [988, 988], "fonts": [true, true], "clipped": []}
Negative control table overflow [1400, 988]: detected
Negative control overflow [1657, 1280]: detected
FIN vi 1280 restored {"width": [1280, 1280], "table": [419, 300, 720], "tableWidth": [988, 988], "fonts": [true, true], "clipped": []}
Sales vi 1280 {"width": [1280, 1280], "table": [248, 472, 720], "tableWidth": [1230, 1230], "fonts": [true, true], "clipped": []}
Dropdown FIN vi 1440 {"width": [1440, 1440], "table": [0, 0, 900], "tableWidth": [0, 0], "fonts": [true, true], "clipped": []}
FIN vi 1440 {"width": [1440, 1440], "table": [419, 480, 900], "tableWidth": [1148, 1148], "fonts": [true, true], "clipped": []}
Sales vi 1440 {"width": [1440, 1440], "table": [248, 652, 900], "tableWidth": [1390, 1390], "fonts": [true, true], "clipped": []}
Dropdown FIN vi 375 {"width": [360, 375], "table": [0, 0, 812], "tableWidth": [0, 0], "fonts": [true, true], "clipped": []}
Sales filter FIN vi 375 {"width": [360, 375], "table": [788, 10933, 812], "tableWidth": [340, 340], "fonts": [true, true], "clipped": []}
FIN vi 375 {"width": [360, 375], "table": [788, 10933, 812], "tableWidth": [340, 340], "fonts": [true, true], "clipped": []}
Sales vi 375 {"width": [360, 375], "table": [366, 879, 812], "tableWidth": [340, 340], "fonts": [true, true], "clipped": []}
Dropdown FIN en 1280 {"width": [1280, 1280], "table": [0, 0, 720], "tableWidth": [0, 0], "fonts": [true, true], "clipped": []}
FIN en 1280 {"width": [1280, 1280], "table": [419, 300, 720], "tableWidth": [988, 988], "fonts": [true, true], "clipped": []}
Sales en 1280 {"width": [1280, 1280], "table": [248, 472, 720], "tableWidth": [1230, 1230], "fonts": [true, true], "clipped": []}
Dropdown FIN en 1440 {"width": [1440, 1440], "table": [0, 0, 900], "tableWidth": [0, 0], "fonts": [true, true], "clipped": []}
FIN en 1440 {"width": [1440, 1440], "table": [419, 480, 900], "tableWidth": [1148, 1148], "fonts": [true, true], "clipped": []}
Sales en 1440 {"width": [1440, 1440], "table": [248, 652, 900], "tableWidth": [1390, 1390], "fonts": [true, true], "clipped": []}
Dropdown FIN en 375 {"width": [360, 375], "table": [0, 0, 812], "tableWidth": [0, 0], "fonts": [true, true], "clipped": []}
Sales filter FIN en 375 {"width": [360, 375], "table": [806, 10933, 812], "tableWidth": [340, 340], "fonts": [true, true], "clipped": []}
FIN en 375 {"width": [360, 375], "table": [806, 10933, 812], "tableWidth": [340, 340], "fonts": [true, true], "clipped": []}
Sales en 375 {"width": [360, 375], "table": [384, 879, 812], "tableWidth": [340, 340], "fonts": [true, true], "clipped": []}
CPU ×4 {"hoverToFrameMs": 18.7, "animationIntervals": 20, "intervalsOver25ms": 0}
PASS: FIN 6 flows · Sales 6 flows · empty, complete, missing and fatal in both languages
```

### Các phép thử và bản dựng

```text
node --test "web/tests/*.test.mjs"
✔ colLetter đổi số cột sang chữ (2.7887ms)
✔ splitSalesmen tách nhiều tên, bỏ ô trống (1.8365ms)
✔ parseReceivables nhận dòng khách, gộp tên Sales ở dòng job con (1.9598ms)
✔ parseReceivables tính đúng số dòng khi vùng đọc không bắt đầu từ dòng 1 (0.7349ms)
✔ parseReceivables báo lỗi khi không thấy dòng tiêu đề (0.9518ms)
✔ lọc theo tên Sales và tổng hợp (17.9522ms)
✔ noticeHtml có tuần, số khách, link và không để lọt thẻ HTML (11.6984ms)
✔ historyRow đủ 8 ô theo tiêu đề History (0.3438ms)
✔ tên sheet lịch sử: không dùng tên Excel giữ riêng, và trùng với pipeline.py (11.3308ms)
✔ vai trò: đọc được master/ là thấy hết, không đọc được là Sales (4.3341ms)
✔ Sales chỉ thấy dòng có tên mình; dòng hai tên thì cả hai thấy; FIN thấy hết (4.4161ms)
✔ lưu lý do ghi đúng ô và thêm đúng một dòng History (2.6969ms)
✔ dòng bị đẩy xuống giữa lúc tải và lúc lưu: ghi theo mã khách, không theo số dòng cũ (1.8478ms)
✔ người khác vừa lưu lý do khác: báo xung đột, không ghi đè (1.6414ms)
✔ không ghi vào tuần đã khoá, dòng của người khác, hay khách không còn trong file (1.9395ms)
✔ lý do bắt đầu bằng dấu = không biến thành công thức (1.024ms)
✔ phát hành khi còn tên Sales chưa nối: không cấp quyền gì (19.1042ms)
✔ phát hành tuần mới: cấp quyền Sales tuần này, thu đúng quyền Sales ở tuần trước (2.5654ms)
✔ phát hành lại cùng tuần: chỉ thu quyền người không còn trong danh sách, giữ dấu đã gửi tin (1.5686ms)
✔ gửi thông báo: mỗi Sales một tin, không gửi cho chính mình; lần hai phải xác nhận (13.5504ms)
✔ gửi lỗi một người thì vẫn gửi người khác; app chưa được cấp quyền Teams thì dừng hẳn (2.1016ms)
✔ chưa phát hành tuần nào thì không gửi tin; latest() là tuần mới nhất trong reports.json (0.3351ms)
✔ khung phát hành đọc tuần mới nhất nhưng không đổi báo cáo đang mở để ghi (0.9826ms)
ℹ tests 23
ℹ suites 0
ℹ pass 23
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 208.0421
```

```text
# Chạy tại modules/debtor/
python -B -m pytest
.................ssss...ssssssss.sssss...sss.s.......................... [ 49%]
........s.s............................................................. [ 99%]
.                                                                        [100%]
122 passed, 23 skipped in 121.75s (0:02:01)
```

```text
node tools/build-site.mjs
_site/ dựng xong: web/ + 19 file Python, phiên bản 2c1fb78f8b6e
```

Đã kiểm thêm các tệp giao diện và font được chép vào `_site/`, thư mục `tests/` không được chép. `git diff --check` trả mã 0.

### Ảnh và chỗ cần Claude soát

- FIN: [VI 1280](../shots/20261209_FD-04_01_fin-vi.png), [EN 1440](../shots/20261209_FD-04_02_fin-en.png), [lọc rỗng VI](../shots/20261209_FD-04_07_fin-vi-loc-rong.png), [lọc rỗng EN](../shots/20261209_FD-04_09_fin-en-loc-rong.png), [Chạy tuần](../shots/20261209_FD-04_08_chay-tuan-vi.png).
- Sales 375: [VI](../shots/20261209_FD-04_03_sales-vi.png), [EN](../shots/20261209_FD-04_04_sales-en.png), [xung đột VI](../shots/20261209_FD-04_05_sales-vi-xung-dot.png), [xung đột EN](../shots/20261209_FD-04_10_sales-en-xung-dot.png), [tuần khoá VI](../shots/20261209_FD-04_11_sales-vi-tuan-khoa.png), [tuần khoá EN](../shots/20261209_FD-04_06_sales-en-tuan-khoa.png).
- Ở CPU ×4, một mẫu từ sự kiện rê chuột đến khung hình kế tiếp là 18,7 ms, cao hơn mốc 16 ms của skill slide-design. Lần chuyển bộ lọc có 0/20 khoảng khung hình trên 25 ms. Chỉ đo trên Chrome máy user.
- `current.json` chỉ lưu người và thời điểm gửi thành công. Khi có người gửi lỗi, tên và lý do hiện ngay sau lần gửi trong phiên hiện tại. Nếu tải lại sau khi gửi thành công một phần, web chỉ suy ra ai chưa nhận từ danh sách đã gửi. Muốn giữ lý do lỗi qua lần tải lại cần bổ sung dữ liệu, thuộc phiếu khác.
- SharePoint, Teams, tài khoản thật và W49 thật chưa được thử trong FD-04. User và Ranee sẽ thử W49 sau khi giao diện được soát.

[GIẢ ĐỊNH KỸ THUẬT] Dòng cần lý do là dòng có số quá hạn lớn hơn 0 và lý do tuần này còn trống. Đây là giả định của claude, user chưa xác nhận.
Vì sao chọn: Điều kiện này phục vụ câu hỏi còn bao nhiêu khách quá hạn cần ghi lý do, dùng được trực tiếp số trên báo cáo.
Sai thì làm lại: Cập nhật điều kiện lọc, số đếm, tiến độ và các kịch bản tương ứng trong trang thử.

[GIẢ ĐỊNH KỸ THUẬT] Hiện chip Toàn bộ / Full access cho nhóm có quyền xem mọi dòng.
Vì sao chọn: FD-03 trả về cùng một quyền cho FIN, CEO và user, nên chip mô tả quyền có thật của tài khoản.
Sai thì làm lại: Nếu cần phân biệt các chức danh, claude bổ sung nguồn vai trò rồi sửa chip và phép thử.

-- codex - 2026-12-09 14:54 UTC+7

### Soát của claude

Soát:
- Đọc mã `web/index.html`, `web/app/main.js`, `reasons-view.js`, `release-view.js`, `view-controls.js`, `desk.css`. Các file logic FD-03 (`sales.js`, `receivables.js`, `workbook.js`, `graph.js`, `auth.js`, `debtor.js`, `worker.js`), `modules/` và `web/debtor/` không đổi: `git diff --stat HEAD` trên các đường dẫn đó rỗng. Không còn `window.confirm`. Lưu một dòng chỉ vẽ lại dòng đó và số đếm; đổi ngôn ngữ không chạm `field.value`; tải lại cùng báo cáo giữ bản nháp cùng lý do gốc lúc tải, nên xung đột vẫn bắt được.
- ĐỀ BÀI không có Kịch bản test riêng. Claude đối chiếu với hai mục "Trạng thái phải vẽ đủ" và "Thử và kiểm" của prompt giao việc; SPEC giao diện mô tả đủ các trạng thái đó.
- Tự chạy lại trên máy user:

```text
node --test "web/tests/*.test.mjs"
ℹ tests 23 · pass 23 · fail 0
# tại modules/debtor/
python -B -m pytest -p no:cacheprovider -o addopts="" -q
122 passed, 23 skipped in 100.59s (0:01:40)
```

- Trang thử `tests/desk.html` trên trình duyệt trong app Claude, SharePoint giả:
  - FIN 1280×720: nối Admin → Bỏ qua bằng chuột, Minh Cao bằng gõ "minh" + mũi tên + Enter; Lưu bảng nối tên thì bước ① thu thành "✓ 11/11 · Sửa"; Mở cho Sales ra "Đã cấp quyền cho 10 Sales, thu 0 quyền cũ."; Gửi ra "✓ Đã gửi 10/10"; Gửi lại hỏi ngay trong thẻ "Gửi lại cho 10 người?".
  - Gõ nháp dòng A rồi lưu dòng B: B "✓ Đã lưu", nằm yên dưới lọc Cần lý do, số đếm Tất cả 13/51 → 14/51; A giữ nguyên nháp. Đổi sang EN: nháp còn, không còn chữ nền tảng tiếng Việt.
  - Xung đột: `demo.setReason("C001", …)` rồi lưu A: khối đỏ hiện lý do trong file, giữ nháp, nút "Lưu đè"; bấm Lưu đè ra "✓ Đã lưu", sheet lịch sử có 2 dòng.
  - Đo ở 1280×720: `scrollWidth` 1280/1280, đáy khung lý do 720/720, `scrollHeight` 720, hai `document.fonts.check` đều `true`.
  - Sales 375×812: thẻ khách như SPEC, ô lý do 16px, `scrollWidth` 375/375. Gõ nháp, `demo.lock()`, bấm Lưu: "Đã khoá" + "Tuần này vừa khoá…", nháp còn, ô chỉ đọc.
- Điểm nhỏ, không chặn:
  1. Bản vi ghi giờ mở là "09-12 14:05" (`toLocaleDateString` vi-VN), bản en là "09/12 14:05"; đề bài muốn dd/mm.
  2. Danh sách chọn tài khoản dùng `position: fixed`, chỉ đóng khi cuộn trong khung nối tên hoặc đổi cỡ cửa sổ; cuộn cả trang trên điện thoại thì danh sách có thể lệch khỏi ô.
  3. Rê chuột 18,7 ms ở CPU ×4, trên mốc 16 ms; chỉ một mẫu, lần lọc 0/20 khung trên 25 ms; chấp nhận với khoảng 70 dòng.
  4. Phiếu thiếu các trường Mục tiêu, Ngoài phạm vi, Kế thừa, Kịch bản test, "Lệch so với đề bài", và HISTORY chưa theo khuôn Failure / Báo lỗi giả / Lessons.
- Ảnh: 11 ảnh, đều được phiếu trỏ tới, dữ liệu bịa (tài khoản `example.test`). Khi chuyển phiếu vào `done/`, claude chỉ đổi tiền tố đường dẫn `shots/`, `docs/` thành `../shots/`, `../docs/` để link không gãy.
- Dọn: xoá `_site/` (bản dựng của lần kiểm `build-site.mjs`) và file cấu hình máy chủ thử tạm của claude ngoài repo; không có `__pycache__`, `.pytest_cache`, GIF.

Kết quả: ĐẠT. Giao diện đúng bố cục và trạng thái của đề bài, giữ nguyên hành vi FD-03. SharePoint thật, Teams thật và tài khoản Sales thật chưa thử: thuộc FD-03, user và Ranee thử W49.
-- claude - 2026-12-09 15:05 UTC+7

## HISTORY

- 2026-12-09: codex mở FD-04 theo đề bài user giao.
- 2026-12-09: codex bàn giao giao diện, phép thử và ảnh cho claude soát vòng 1.

### 2026-12-09 (claude soát)
Failure: không có lỗi chặn; 4 điểm nhỏ ghi ở Soát.
Báo lỗi giả: không
Lessons: prompt giao codex phải nhắc khuôn ĐỀ BÀI có Kịch bản test; thiếu thì người soát phải đối chiếu với prompt.
-- claude - 2026-12-09 15:05 UTC+7
