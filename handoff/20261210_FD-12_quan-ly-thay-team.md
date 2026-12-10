Mã: FD-12
Mạch: FD - Fin Desk trên web
Nối tiếp: FD-05
Người làm: claude
Người soát: codex
Trạng thái: chờ-soát
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user:
"Quy trình tôi tưởng tượng ra thế này nhé. 1. Mỗi tuần Ranee FIN bỏ 6 file vào \debtor (sharepoint) -> mở web run -> như chúng ta đã thiết kế 2. Có file mới -> cậu ấy click gửi ms team + outlook cho mọi người. 3. Ai là sales đăng nhập vào thấy của mình (Ethan, Jenny....) 4. Manager đăng nhập thấy của mình và team (Monica...) 5. Managẻr đọc lập thấy của mình 6. CEO & FIN thấy hết. Trong trường hợp mún đổi lại logic, kiểu các manager thấy lẫn nhau thì sao? Chỉnh ở đâu?" · "Làm, ghi được" (quản lý được ghi lý do thay cho team, 10/12)
Mục tiêu:
Người được chọn làm Quản lý ở tab Phân quyền, khi đăng nhập, thấy và ghi được lý do cho khách của mình và của mọi người nhận họ làm quản lý (kể cả cấp dưới của cấp dưới). Ai thấy khách của ai được quyết bằng cột Quản lý ở tab Phân quyền, không phải sửa code.
Ngoài phạm vi:
Không đổi thư và tin Teams (quản lý vẫn nhận thư của riêng mình và được CC thư của từng người trong team); không làm cột "Xem thêm" cho các quản lý thấy lẫn nhau; không đổi vai Toàn bộ.
Kế thừa:
FD-03: Sales thấy và ghi lý do ở dòng có tên mình; quyền SharePoint theo cả file, web lọc cho tiện, không chặn xem.
FD-05: cột Quản lý ở tab Phân quyền (team.json) dùng để CC thư; Sales không đọc được `master/`.
Kịch bản test:
1. FIN chọn Monica làm Quản lý của Ethan và Jenny, bấm Mở cho Sales: Monica được cấp quyền sửa file (kể cả khi Monica không có khách nào đứng tên).
2. Monica đăng nhập: góc trên ghi "Quản lý"; tab Tổng quan ghi "Khách của bạn và team", liệt kê tên team, số là tổng của Monica và team.
3. Tab Lý do: thấy khách của Monica, Ethan, Jenny, chia theo Sales có số đã ghi / quá hạn; ghi lý do cho khách của Ethan được; không thấy khách của người ngoài team.
4. Hanna (không ai nhận làm quản lý) đăng nhập: chỉ thấy khách của mình, góc trên ghi "Sales".
5. FIN đổi Quản lý sau khi đã mở tuần: bước ② nhắc "Phân quyền đã đổi…", chưa gửi được thông báo tới khi bấm Mở lại; Mở lại xong thì team cập nhật.
6. Quản lý không có khách đứng tên: không nhận thư riêng, vẫn được CC thư của từng người trong team.
7. Đổi VI/EN; đo 1280, 1440, 375: không cuộn ngang, chữ không bị cắt.
Tuyệt đối không: quản lý thấy hay ghi được khách của người ngoài team; Sales thường thấy thêm khách của người khác.

## TODO
- [x] `people.js`: `groupSales` (gom tên theo tài khoản, dùng chung cho Mở cho Sales và bước ②), `addTeams` (team theo cột Quản lý, kể cả cấp dưới của cấp dưới, chống vòng lặp)
- [x] `sales.js`: Mở cho Sales ghi `team` cho từng quản lý vào `current.json` và cấp quyền sửa file cho cả quản lý; `ownNames` / `teamNames` / `myNames`; quản lý không có khách không nhận thư riêng
- [x] `release-view.js`: bước ② so cả team, đổi Quản lý thì nhắc Mở lại; câu báo cấp quyền đếm "người (Sales và quản lý)"
- [x] `reasons-view.js`, `sales-overview-view.js`, `main.js`: chia theo Sales và số đếm cho quản lý, tiêu đề "của bạn và team", nhãn "Quản lý"
- [x] Phép thử Node (3 bài), trang thử `?role=lead`, phép thử trình duyệt (FIN đổi Quản lý rồi Mở lại; quản lý xem và ghi), làm hỏng thử, ảnh
- [ ] User và Monica thử trên trang thật sau khi FIN bấm Mở lại

## AUDIT
Báo cáo của người làm:
Đã làm: khi bấm Mở cho Sales, web đọc cột Quản lý (team.json) và ghi thêm cho mỗi quản lý danh sách `team` (tên Salesman của mọi người dưới quyền, kể cả cấp dưới của cấp dưới) vào `debtor/current.json`, nơi Sales đọc được; quản lý được cấp quyền sửa file như Sales. Khi đăng nhập, quản lý thấy và ghi được lý do cho khách của mình và của team; danh sách "Theo Sales" hiện như vai FIN; tab Tổng quan cộng cả team; góc trên ghi "Quản lý". Người không quản lý ai giữ nguyên như cũ. Bước ② so phân quyền hiện tại (tên và team) với lần mở trước; khác thì nhắc bấm Mở lại và chưa cho gửi thông báo. Mọi lần ghi của quản lý vẫn vào lịch sử với tên người ghi như FD-03.
Trả lời câu hỏi "chỉnh ở đâu": ai thấy khách của ai chỉnh ở tab Phân quyền, cột Quản lý, rồi bấm Mở lại ở tab Lý do Sales. Muốn các quản lý thấy lẫn nhau: cách nhanh là chọn cùng một người làm quản lý của họ (người đó thấy cả hai, nhưng hai người không thấy nhau), cách đúng là thêm cột "Xem thêm" ở tab Phân quyền (chưa làm, cần phiếu mới); quy tắc nằm ở hàm `addTeams` trong `web/app/people.js`.
File đổi: `web/app/people.js`, `web/app/sales.js`, `web/app/release-view.js`, `web/app/reasons-view.js`, `web/app/sales-overview-view.js`, `web/app/main.js`, `web/app/desk.css`, `web/tests/people-mail.test.mjs`, `web/tests/sales.test.mjs`, `web/tests/desk.mjs`, `web/tests/desk_browser.py`, `README.md`, `handoff/MAP.md`. Ảnh: `shots/20261209_FD-12_01_quan-ly-tong-quan-vi.png`, `shots/20261209_FD-12_02_quan-ly-ghi-ly-do-vi.png` (hàm chụp đặt sẵn ngày 20261209 trong tên file).
Lệnh và kết quả (máy user, 2026-12-10):
```
node --test "web/tests/*.test.mjs"    → ℹ tests 59 · ℹ pass 59 · ℹ fail 0
python -B web/tests/desk_browser.py   → exit 0; PASS: FIN 6 flows (access, preview, mail, test send, overview) · Sales 6 flows · Manager 6 flows · … in both languages
```
Lần chạy trình duyệt đầu đỏ ở phép thử, không phải ở sản phẩm: trên trang thử khách C003 đứng tên "Admin, Binh Tran" nên quản lý của Binh thấy là đúng; phép thử sửa lại, bật "Tất cả" trước khi kiểm "không thấy" để bộ lọc Cần lý do không làm xanh giả. Ảnh lần đầu cho thấy cột Theo Sales của quản lý thiếu số đã ghi / quá hạn; đã sửa và thêm kiểm tra.
Làm hỏng thử (đều đỏ rồi trả lại):
```
myNames() chỉ trả tên của chính mình        → Node: pass 58, fail 1
không chia theo Sales cho quản lý           → trình duyệt: Locator expected to contain text 'Binh Tran'
```
Lệch so với đề bài: không.
Câu hỏi còn treo cho user: luật B trong `RULES.md` ghi "web chỉ lọc để Sales thấy và sửa lý do ở dòng khách của mình"; đề xuất thêm "quản lý thấy và sửa thêm dòng của team theo cột Quản lý" (ghi ở STATE).
Giả định kỹ thuật:
[GIẢ ĐỊNH KỸ THUẬT] Team tính cả cấp dưới của cấp dưới (quản lý của quản lý thấy toàn nhánh)
Vì sao chọn: đúng nghĩa "thấy của mình và team" khi có nhiều cấp; một cấp thì kết quả như nhau
Sai thì làm lại: bỏ vòng lặp xuống cấp dưới trong `addTeams` (`web/app/people.js`) và phép thử của nó
[GIẢ ĐỊNH KỸ THUẬT] Danh sách team tính lúc bấm Mở cho Sales và lưu trong `current.json`, không tính lúc Sales đăng nhập
Vì sao chọn: Sales không đọc được `master/` nơi có team.json; tính một lần ở FIN giữ quyền đọc `master/` như cũ
Sai thì làm lại: chuyển team.json ra chỗ Sales đọc được và tính trong `myNames`
[GIẢ ĐỊNH KỸ THUẬT] Quản lý không có khách đứng tên không nhận thư hay tin riêng
Vì sao chọn: thư Sales nói về khách đứng tên người nhận; quản lý đã được CC thư của từng người trong team
Sai thì làm lại: soạn thư riêng cho quản lý theo team trong `notifyPlan` và `mail.js`
Soát:
Kết quả:

## HISTORY
### 2026-12-10
Failure: cột Theo Sales của quản lý thiếu số đếm (còn một chỗ kiểm vai Toàn bộ trong `reasons-view.js`); thấy qua ảnh chụp, đã sửa. Một kiểm tra trong phép thử sai dữ liệu trang thử (C003 có hai tên), đã sửa phép thử.
Báo lỗi giả: không
Lessons: kiểm "không thấy dòng" phải tắt bộ lọc khác trước, không thì xanh giả.
-- claude - 2026-12-10 12:48 UTC+7
