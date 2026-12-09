Cập nhật: 2026-12-09 20:35 UTC+7 - bởi claude

## Việc đang mở
FD-03 - người làm claude - đang-làm - vòng 1/2 - Sales ghi lý do trên web (code xong, còn thử thật cấp quyền và Teams)
FD-05 - người làm claude - chờ-soát - vòng 1/2 - tab Phân quyền, thư Outlook kèm tin Teams, tab mặc định theo vai (còn user cấp `Mail.Send`)
FD-06 - người làm claude - chờ-soát - vòng 1/2 - Credit Dashboard trong web (tab Tổng quan cho người thấy hết)
FD-07 - người làm claude - chờ-soát - vòng 1/2 - tab Tổng quan cho Sales (tổng nợ, nợ lâu nhất, sắp đến hạn)

## Hôm qua
- 09/12: user chốt mô hình công nợ tuần trên web (FIN thả 6 file, bấm Chạy; một file báo cáo; Sales ghi lý do qua web; không Power Automate). `pipeline.py` W49 khớp máy FIN 66/67 với credit term hiện tại (lệch đúng KH00290 do FIN đổi term 08/12).
- 09/12: FD-01, FD-02, FD-04 đóng-đạt; FD-03 code xong. User push 6b54bc8, Actions xanh; trang Pages đăng nhập SSO được, đọc đúng `debtor/` thật (chỉ đọc, không bấm nút ghi).
- 09/12 tối: FD-05, FD-06, FD-07 code xong, sang chờ-soát. Node 47/47, pytest 122 đạt (23 bỏ qua vì thiếu file thật), `desk_browser.py` đạt 3 lần liền (vi/en × 1280, 1440, 375). Làm hỏng thử 5 chỗ đều đỏ. Chỉ chạy trên SharePoint giả: chưa gửi tin hay thư thật nào.
- 09/12 tối: user cho tự làm hết FD-05..07 không chờ ("Làm hết đi, ko cần đợi tôi"); Sales không tách file, web lọc theo tên ("A đi").

## Vừa đóng
FD-04 - đóng-đạt - 2026-12-09 (giao diện theo Control Tower; claude soát lại trên SharePoint giả, Node 23/23, pytest 122)
FD-02 - đóng-đạt - 2026-12-09 (chạy thật W49 trên SharePoint: 37,5 giây, khớp bản FIN 11:03 66/67, lý do 24/24)
FD-01 - đóng-đạt - 2026-12-09 (user miễn codex soát; claude chạy lại kịch bản 2–5)

## Đang treo, cần user
1. FD-05: user cấp quyền Delegated `Mail.Send` cho app `fin-desk` (Grant admin consent). Chưa cấp thì nút Gửi thông báo báo thiếu quyền và không gửi gì (cả tin Teams).
2. Chuyển giao trước khi chạy W50: `debtor/` đã có báo cáo W49 do web chạy (số theo credit term hiện tại, lý do Sales tới sáng 09/12). Nếu Sales/FIN còn ghi lý do W49 vào bản trong `Cong-No-Workspace` thì trước W50 phải chép các lý do đó sang bản trong `debtor/`, hoặc đưa bản đó vào gốc `debtor/` rồi bấm Chạy lại tuần W49. Ai làm việc này, FIN hay user?
3. Việc tiếp theo: user và Ranee thử W49 thật trên trang Pages: tab Phân quyền (nối 11 tên, chọn Head FIN, quản lý, người nhận thư tổng hợp), Mở cho Sales, Xem trước rồi Gửi, một Sales đăng nhập xem tab Tổng quan.
4. FD-03: user đã cấp quyền Teams cho app và gỡ Commercial ở `master/`, `raw/` (09/12); Check Permissions trên `master/`: một Sales ra None, CEO ra Full Control, nên web nhận đúng vai trò. Kế hoạch user chốt: giao diện xong (FD-04); user và Ranee thử lại W49 trên web; khớp thì xong, chạy thêm 1–2 tuần rồi bỏ weekly debtor trên máy FIN. Chưa kiểm được Ranee có được cấp quyền file cho Sales không: lỗi quyền khi bấm Mở cho Sales thì xem phương án dự phòng ở AUDIT FD-03.
5. Các phiếu WR-12, WR-13, WR-15, WR-16, WR-17 của repo cũ còn chờ-soát, WR-02 và WR-14 chờ-đề-bài (`handoff/archive/weekly-debtor/`). Giả định: code hiện tại là mốc chuyển; các phiếu đó đóng hoặc chuyển thành phiếu mới khi FIN nghiệm thu.
6. Đề xuất luật cho RULES: "Không ghi, sửa hay xoá file trong `Cong-No-Workspace`; chỉ đọc để chuyển dữ liệu, tới khi user tắt nó."
7. User nói "Codex ko cần soát đâu" (09/12). Đề xuất luật nếu user muốn áp lâu dài: "Phiếu fin-desk không chờ codex soát; người làm tự chạy lại kịch bản test, dán kết quả vào AUDIT, user nghiệm thu bằng lần chạy thật." Hiện mới áp cho FD-01 và FD-02.

## Bẫy đã biết
- FIN dời báo cáo ra `WeeklyDebtReport/` phải dùng Di chuyển (Move), không Sao chép (Copy): web ghi vào báo cáo theo ID trong `master/_tool/reports.json`, bản sao sẽ không được cập nhật.
- So số với báo cáo cũ phải dùng cùng bộ file master: credit term đổi thì tuổi nợ đổi (W49, KH00290). W49 trong `Cong-No-Workspace` có hai bản: bản sáng 05/12 có lý do Sales nhưng tính mặc định 30 ngày cho khách mới (so với web chỉ khớp 53/67), bản "chay lai 05-12 11h03" có số đúng.
- Chưa chặn hai người bấm Chạy cùng lúc; hiện chỉ FIN chạy.
- Excel không cho tạo sheet tên `History` (Graph trả 400) nhưng openpyxl thì cho: tên sheet, bảng phải thử bằng Graph trong phiên không lưu, không chỉ bằng phép thử Python.
- Phép thử với dữ liệu thật tự bỏ qua khi thiếu file: debtor cần `modules/debtor/tests/fixtures/`; incentive cần `modules/incentive/2026Q1_Incentive_MASTER.xlsx` và `2026M08_PhuCap_MASTER.xlsx`. Các file này không lên git.

## Báo lỗi giả
Tháng này: 0
