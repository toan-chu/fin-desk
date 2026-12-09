Mã: FD-09
Mạch: FD - Fin Desk trên web
Nối tiếp: FD-05
Người làm: claude
Người soát: codex
Trạng thái: đang-làm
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
- [ ] Phép thử trình duyệt cho tab lớn (`desk_browser.py`), làm hỏng thử
- [ ] Kiểm trên trang thật bằng tài khoản user, chỉ đọc
- [ ] User tạo hai thư mục `IncentiveCalculation`, `PnL` trong `Finance/ManagementAccounting/` và chỉ cấp quyền cho FIN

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
Failure: không. Dừng vì hết lượt dùng; code tab lớn xong, còn phép thử trình duyệt và kiểm trên trang thật.
Báo lỗi giả: không
Lessons: (chưa có)
-- claude - 2026-12-09 22:02 UTC+7
