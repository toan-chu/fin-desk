Mã: FD-09
Mạch: FD - Fin Desk trên web
Nối tiếp: FD-05
Người làm: claude
Người soát: codex
Trạng thái: chờ-soát
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user:
"Mở thêm tab cho Incentive Calculator, nhưng chỉ FIN mới thấy đc ko? PnL nữa. 2 tab lớn này chưa có nội dung." · "Làm đi" (sau khi đồng ý: ai mở được thư mục SharePoint của tab thì thấy tab)
Mục tiêu:
Thêm hàng tab lớn Công nợ / Incentive / PnL. Tab Incentive và PnL chỉ hiện với người mở được thư mục SharePoint của nó (`Finance/ManagementAccounting/IncentiveCalculation`, `Finance/ManagementAccounting/PnL`); bên trong chưa có nội dung.
Ngoài phạm vi:
Không làm nội dung Incentive hay PnL; không tạo thư mục hay đổi quyền trên SharePoint (user làm).
Kế thừa:
FD-03, FD-05: vai Toàn bộ nhận theo quyền đọc `master/`, không có danh sách vai riêng.
RULES: tên thư mục SharePoint do user đặt, code chỉ đọc từ `web/config.js`.
Kịch bản test:
1. Người mở được cả hai thư mục: đầu trang có Công nợ, Incentive, PnL; mở trang vào Công nợ, tab con như cũ.
2. Bấm Incentive: tab con của Công nợ ẩn, thấy trang "Chưa có nội dung"; bấm Công nợ thì về đúng tab con đang xem.
3. Người chỉ mở được thư mục Incentive: thấy Công nợ và Incentive, không thấy PnL.
4. Người không mở được thư mục nào (Sales, hoặc CEO chưa được cấp): không thấy hàng tab lớn; Công nợ như cũ.
5. Kiểm quyền một thư mục bị lỗi mạng: tab đó không hiện.
6. Đổi VI/EN; đo 1280, 1440, 375: không cuộn ngang.
Tuyệt đối không: hiện tab Incentive hay PnL cho người không mở được thư mục; ghi gì lên SharePoint khi kiểm quyền.

## TODO
- [x] `config.js` thêm thư mục PnL; `modules.js` kiểm quyền từng thư mục (chỉ đọc) + phép thử Node (`modules.test.mjs`, 2 bài đạt)
- [x] Hàng tab lớn trong đầu trang, trang trống cho Incentive và PnL, hai thứ tiếng (xem tay trên trang thử: 800px và 375px không cuộn ngang; tab con tự xuống dòng ở 375)
- [x] Trang thử: `?modules=incentive,pnl|none`, `?modulesFail`
- [x] Phép thử trình duyệt cho tab lớn (`desk_browser.py`, hàm `modules`), làm hỏng thử
- [x] Kiểm trên trang thật bằng tài khoản user, chỉ đọc
- [x] User tạo thư mục `IncentiveCalculation` (trang thật đã hiện tab Incentive cho tài khoản user)
- [ ] User tạo thư mục `PnL` trong `Finance/ManagementAccounting/` và chỉ cấp quyền cho FIN (trang thật chưa hiện tab PnL)

## AUDIT
Báo cáo của người làm:
Đã làm: hàng tab lớn Công nợ / Incentive / PnL cạnh tên trang. Sau khi đăng nhập, `modules.js` thử mở thư mục của Incentive và PnL (đường dẫn trong `web/config.js`) bằng quyền người đăng nhập, song song, chỉ đọc; mở được thì hiện tab, 403/404/lỗi mạng thì ẩn; hàng chỉ hiện khi có từ hai tab. Bấm Incentive hay PnL: tab con của Công nợ ẩn, thấy trang "Chưa có nội dung" kèm tên thư mục quyết định ai thấy tab; bấm Công nợ thì về đúng tab con đang xem. Tab con "Tổng quan" của vai Toàn bộ đổi tên thành "Credit Dashboard" (Sales giữ "Tổng quan"). Điện thoại: tab con tự xuống dòng thay vì chữ đè nhau.
File đổi: `web/app/modules.js` (mới), `web/tests/modules.test.mjs` (mới), `web/config.js`, `web/index.html`, `web/app/main.js`, `web/app/desk.css`, `web/tests/fixtures.mjs` (`addFolder`), `web/tests/desk.mjs` (`?modules=`, `?modulesFail`, đếm lần kiểm quyền), `web/tests/desk_browser.py`, `handoff/MAP.md`, `README.md`. Ảnh: `shots/20261209_FD-09_01_tab-incentive-vi.png`, `02_tab-lon-dien-thoai-vi.png`.
Lệnh và kết quả (máy user, 2026-12-10):
```
node --test "web/tests/*.test.mjs"   → ℹ tests 54 · ℹ pass 54 · ℹ fail 0 (modules.test.mjs: 2 bài)
python -B web/tests/desk_browser.py  → exit 0, ở cả vi/en × 1280, 1440, 375:
  Modules role=fin&modules=incentive: 2 · role=fin&modulesFail: 2 · role=fin&modules=none: hidden · role=sales: hidden
```
Làm hỏng thử: bỏ điều kiện ẩn tab con khi đang ở tab lớn khác (`nav.hidden = !sales`) → trình duyệt đỏ ở `expect(page.locator("#tabs")).to_be_hidden()`; trả lại thì xanh.
Trang thật localhost:5500, tài khoản user, chỉ đọc: hàng tab lớn hiện Công nợ + Incentive, không có PnL; bấm Incentive thấy trang trống ghi `Finance/ManagementAccounting/IncentiveCalculation`, tab con ẩn; bấm Công nợ về Credit Dashboard.
Lệch so với đề bài: không.
Câu hỏi còn treo cho user: tạo thư mục `PnL` (xem TODO).
Giả định kỹ thuật:
[GIẢ ĐỊNH KỸ THUẬT] "Thấy tab" = mở được thư mục bằng Graph với quyền người đăng nhập; lỗi mạng cũng ẩn
Vì sao chọn: quyền thật nằm ở SharePoint, user tự cấp hay thu quyền thư mục, không cần danh sách người trong code; thà ẩn nhầm còn hơn hiện nhầm
Sai thì làm lại: đổi `visibleModules` trong `modules.js` (ví dụ đọc danh sách nhóm FIN) và phép thử `modules.test.mjs`
[GIẢ ĐỊNH KỸ THUẬT] Tên "Incentive", "PnL", "Credit Dashboard" giữ nguyên ở cả hai thứ tiếng (tên mảng việc như tên sản phẩm); "Công nợ" / "Receivables" thì dịch
Vì sao chọn: FIN đang gọi đúng các tên này, dịch ra dễ lạc
Sai thì làm lại: sửa từ điển `T` trong `main.js`
Soát:
Kết quả:

## HISTORY
### 2026-12-09
Failure: không.
Báo lỗi giả: không
Lessons: (chưa có)
-- claude - 2026-12-09 21:58 UTC+7
### 2026-12-09 (dừng giữa chừng)
Failure: không. Dừng vì hết lượt dùng; code tab lớn xong, còn phép thử trình duyệt và kiểm trên trang thật.
Báo lỗi giả: không
Lessons: (chưa có)
-- claude - 2026-12-09 22:02 UTC+7
### 2026-12-10
Failure: không.
Báo lỗi giả: không
Lessons: phép thử "không thấy tab" phải chờ việc kiểm quyền chạy xong (trang thử đếm lần kiểm), không thì hàng tab đang ẩn sẵn sẽ cho kết quả xanh giả.
-- claude - 2026-12-10 11:01 UTC+7
