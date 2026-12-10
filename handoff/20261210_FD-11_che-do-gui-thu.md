Mã: FD-11
Mạch: FD - Fin Desk trên web
Nối tiếp: FD-05
Người làm: claude
Người soát: codex
Trạng thái: chờ-soát
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user:
"Giờ tôi sẽ test thử lại tuần 48 nhỉ. Nối cái sales vào, và gửi thử tin nhắn. Hay tôi tự thêm tên mình vào excel để gửi ra, test đc ko ta? Cậu làm chế độ test thử xem. Tôi vừa mapping xong."
Mục tiêu:
Ở bước Gửi thông báo có thêm Gửi thử: soạn đúng các tin Teams và thư như khi gửi thật, nhưng tất cả chỉ tới một người do người bấm chọn, không CC ai, có nhãn thử và ghi rõ bản thật gửi tới ai. Gửi thử không được tính là đã gửi.
Ngoài phạm vi:
Không đổi bước Mở cho Sales (vẫn cấp quyền thật); không đổi ai thấy gì khi đăng nhập; không sửa file Excel nguồn.
Kế thừa:
FD-05: Gửi thông báo = mỗi Sales một tin Teams 1-1 và một thư (CC quản lý + Head FIN), một thư tổng hợp; người bấm không tự nhận; đã gửi rồi thì Gửi lại phải xác nhận.
FD-03: tin Teams đi từ tài khoản người bấm, cần quyền Chat.Create và ChatMessage.Send; thư cần Mail.Send.
Kịch bản test:
1. FIN đã Mở cho Sales: dưới nút Gửi có ô "Gửi thử tới" (người bấm đứng đầu, rồi Head FIN, người nhận thư tổng hợp, quản lý, Sales) và nút Gửi thử.
2. Chọn một người khác mình, bấm Gửi thử: người đó nhận mỗi Sales một thư và một tin Teams, cộng một thư tổng hợp; tiêu đề có "[Thử]"; đầu thư ghi "Bản thật gửi tới <Sales>, CC <quản lý, Head FIN>"; không ai khác nhận gì. Trang báo "Đã gửi thử tới … thư x/x, Teams x/x".
3. Chọn chính mình: chỉ nhận thư, không có tin Teams, trang nói vì sao.
4. Sau khi gửi thử, ô trạng thái gửi thật không đổi; bấm Gửi (thật) lần đầu không bị hỏi Gửi lại.
5. Chưa Mở cho Sales: không có ô Gửi thử.
6. Đổi VI/EN: nhãn và thư thử theo ngôn ngữ đang chọn ("[Test]"); đo 1280, 1440, 375 không cuộn ngang, tên dài trong ô chọn không bị cắt.
Tuyệt đối không: Gửi thử làm Sales, quản lý, Head FIN hay lãnh đạo nhận gì (trừ khi chính họ được chọn làm người thử); Gửi thử ghi vào `debtor/current.json`.

## TODO
- [x] `mail.js`: nhãn thử trên tiêu đề, dòng "Bản thật gửi tới …" ở đầu thư và tin, hai thứ tiếng
- [x] `sales.js`: `testPeople()` (danh sách người thử), `notifyTest()` (gửi thử, không ghi current.json); tách `leadersMailFor()` để gửi thật và gửi thử soạn thư tổng hợp chung một chỗ
- [x] `release-view.js` + `desk.css`: ô Gửi thử tới và nút Gửi thử ở bước ③, báo kết quả
- [x] Phép thử Node (2 bài), phép thử trình duyệt (gửi thử cho Head FIN rồi cho chính mình, cả 6 khổ), làm hỏng thử, ảnh
- [ ] User gửi thử trên trang thật với tuần đang mở (sau khi Mở cho Sales)

## AUDIT
Báo cáo của người làm:
Đã làm: bước ③ Gửi thông báo có thêm hàng "Gửi thử tới [người] [Gửi thử]". Gửi thử dùng đúng danh sách người nhận và đúng nội dung của Gửi thật (cùng hàm soạn thư), nhưng mọi tin Teams đi vào một chat 1-1 giữa người bấm và người thử, mọi thư To người thử và không CC; tiêu đề có "[Thử]" / "[Test]"; đầu mỗi thư và tin có khung "Bản thử. Bản thật gửi tới <ai>, CC <ai>". Không ghi `current.json`, nên trạng thái đã gửi và lần Gửi thật đầu tiên không bị ảnh hưởng. Người thử là chính người bấm thì chỉ gửi thư (Teams không mở chat 1-1 với chính mình) và trang nói rõ điều đó.
File đổi: `web/app/mail.js`, `web/app/sales.js`, `web/app/release-view.js`, `web/app/desk.css`, `web/tests/sales.test.mjs`, `web/tests/desk_browser.py`, `README.md`, `handoff/MAP.md`. Ảnh: `shots/20261209_FD-11_01_gui-thu-vi.png` (hàm chụp của phép thử đặt sẵn ngày 20261209 trong tên file).
Lệnh và kết quả (máy user, 2026-12-10):
```
node --test "web/tests/*.test.mjs"     → ℹ tests 56 · ℹ pass 56 · ℹ fail 0 (thêm 2 bài gửi thử trong sales.test.mjs)
python -B web/tests/desk_browser.py    → exit 0; PASS … in both languages (vi/en × 1280, 1440, 375)
  gửi thử cho Head FIN mẫu: +10 tin Teams, +11 thư, mọi thư To headfin@example.test, không CC, tiêu đề "[Thử] "/"[Test] "; ô "Teams 10/10 · Thư 10/10" không đổi
  gửi thử cho chính mình: +0 tin Teams, +11 thư, có dòng "Không thử Teams…"
```
Làm hỏng thử (đều đỏ rồi trả lại):
```
thư thử CC người nhận CC của thư thật     → Node: pass 21, fail 1
nút Gửi thử luôn gửi cho người đầu danh sách → trình duyệt: Locator expected to contain text 'Đã gửi thử tới Trưởng FIN mẫu'
```
Lệch so với đề bài: không.
Câu hỏi còn treo cho user: không. Trả lời câu hỏi trong lời user: thêm tên mình vào Excel để tự nhận thì không được, vì web bỏ qua chính người bấm Gửi và sửa file nguồn làm lệch số của tuần đó; Gửi thử thay cho cách này. Mở cho Sales luôn lấy tuần mới nhất trong `reports.json`, nên chạy lại W48 khi đã có W49 thì phần gửi vẫn là W49.
Giả định kỹ thuật:
[GIẢ ĐỊNH KỸ THUẬT] Gửi thử chỉ có sau khi Mở cho Sales, dùng `current.json` như Gửi thật
Vì sao chọn: bản thử phải giống hệt bản thật (cùng người nhận, cùng tuần); Mở cho Sales không gửi thư báo cho Sales (`sendInvitation: false`)
Sai thì làm lại: cho `notifyTest` dựng danh sách từ `salesmen.json` khi chưa mở, và hiện hàng Gửi thử ở cả trạng thái chưa mở
[GIẢ ĐỊNH KỸ THUẬT] Người thử là chính người bấm thì bỏ Teams, không thử gửi vào chat "ghi chú cho mình" của Teams
Vì sao chọn: tạo chat 1-1 qua Graph cần hai người khác nhau; chat với chính mình không có cách gọi chính thức để dựa vào (unverified trên Graph thật)
Sai thì làm lại: thêm nhánh gửi vào chat của chính mình trong `notifyTest`
Soát:
Kết quả:

## HISTORY
### 2026-12-10
Failure: ô chọn người thử bị cắt chữ ở khổ 375 lần chạy đầu (nằm chung dòng với nhãn và nút); đã cho ô chọn một dòng riêng.
Báo lỗi giả: không
Lessons: (chưa có)
-- claude - 2026-12-10 12:36 UTC+7
