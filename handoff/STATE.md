Cập nhật: 2026-12-09 15:14 UTC+7 - bởi claude

## Việc đang mở
FD-03 - người làm claude - đang-làm - vòng 1/2 - Sales ghi lý do trên web (code xong, còn thử thật cấp quyền và Teams)

## Hôm qua
- 09/12: user chốt mô hình công nợ tuần: FIN thả 6 file vào `debtor/`, bấm Chạy trên web; báo cáo là MỘT file Excel; Sales ghi lý do qua web vào đúng dòng của mình, CEO/FIN/user thấy hết; không dùng Power Automate; mọi chỉnh sửa có lịch sử trên SharePoint. RULES B sửa theo (user duyệt), MAP vẽ lại.
- 09/12: dựng `debtor/raw/` và `debtor/master/{credit-terms, client-aliases, job-references, _tool}` trên SharePoint; chỉ COPY từ `Cong-No-Workspace`: 3 file master, `so-ghi.json`, 6 file W49 (bỏ chữ [DONE]) và báo cáo W49 FIN đã sửa ra gốc `debtor/`. `Cong-No-Workspace` không bị đụng.
- 09/12: `modules/debtor/pipeline.py` + 15 phép thử. W49 số thật: khớp máy FIN 67/67 dòng khi dùng credit term cũ; file credit term FIN sửa ngày 08/12 (KH00290 "thanh toán ngay" → "ngày 5 hằng tháng") nên với file hiện tại ra 66/67, lệch đúng một hoá đơn, là đúng. Pyodide 14,9 giây, trình duyệt thật 18,7 giây.
- 09/12 chiều: FD-03 code xong: tab Lý do Sales, khung Mở cho Sales (nối tên, cấp/thu quyền, `current.json`), gửi tin Teams 1-1, `pipeline.py` giữ sheet `Reason History`. Phép thử web 23/23, pytest đạt, Pyodide 145 (0 hỏng), làm hỏng thử 5 chỗ đều đỏ. Thử thật W49 (chỉ đọc + phiên Excel không lưu): đạt, file không đổi; bắt được lỗi tên sheet `History` (Excel giữ tên này) → đổi `Reason History`.
- 09/12: trang web (MSAL + Graph + Web Worker) chạy thật W49 trên SharePoint bằng tài khoản user (localhost:5500, Chrome SSO): báo cáo ở gốc `debtor/`, 6 file vào `raw/2026-W49/`, chạy lại giữ cùng ID và lý do. Trên SharePoint giả: dời báo cáo đi rồi chạy lại vẫn ghi đúng file, thiếu file thì không đổi gì. User miễn codex soát FD-01, FD-02.

## Vừa đóng
FD-04 - đóng-đạt - 2026-12-09 (giao diện theo Control Tower; claude soát lại trên SharePoint giả, Node 23/23, pytest 122)
FD-02 - đóng-đạt - 2026-12-09 (chạy thật W49 trên SharePoint: 37,5 giây, khớp bản FIN 11:03 66/67, lý do 24/24)
FD-01 - đóng-đạt - 2026-12-09 (user miễn codex soát; claude chạy lại kịch bản 2–5)

## Đang treo, cần user
1. Đã xong 09/12: user push commit 6b54bc8; GitHub Actions `pages` và `tests` đều xanh; claude mở https://toan-chu.github.io/fin-desk/ bằng Chrome của user: đăng nhập SSO được, vai Toàn bộ, tab Chạy tuần đọc đúng `debtor/` thật, tab Lý do Sales đọc báo cáo W49 (11 tên, 0/11 đã nối, chưa mở cho Sales), danh bạ công ty nạp được, VI/EN đúng, console không lỗi. Không bấm nút nào ghi.
2. Chuyển giao trước khi chạy W50: `debtor/` đã có báo cáo W49 do web chạy (số theo credit term hiện tại, lý do Sales tới sáng 09/12). Nếu Sales/FIN còn ghi lý do W49 vào bản trong `Cong-No-Workspace` thì trước W50 phải chép các lý do đó sang bản trong `debtor/`, hoặc đưa bản đó vào gốc `debtor/` rồi bấm Chạy lại tuần W49. Ai làm việc này, FIN hay user?
3. FD-04 đã đóng. Việc tiếp theo: user và Ranee thử W49 thật trên trang Pages (FD-03): nối 11 tên, Mở cho Sales, Gửi tin Teams, một Sales đăng nhập.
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
