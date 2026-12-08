Cập nhật: 2026-12-08 15:30 UTC+7 - bởi claude

## Việc đang mở
FD-01 - người làm claude - chờ-soát - vòng 1/2 - dựng scaffold repo fin-desk

## Hôm qua
- 08/12: chốt hướng: không dùng máy chủ Azure; dữ liệu 100% trên SharePoint; FIN bấm nút, Python chạy trong trình duyệt (Pyodide); web tĩnh trên GitHub Pages theo cách của control-tower-workspace; quyền xem do SharePoint giữ (nhân viên thấy của mình, manager thấy nhóm, CEO và FIN thấy hết); manager lấy từ Entra.
- 08/12: thử Pyodide: bộ phép thử debtor cho kết quả y Python thường (104 đạt, 22 bỏ qua; 2 bỏ qua thêm là phép thử cần LibreOffice). Xem `handoff/docs/NOTE-thu-pyodide.md`.
- 08/12: tách incentive như debtor: engine/ (động cơ), templates/ (incentive.xlsx, allowance.xlsx), tests/; giao diện cũ sang web/incentive/; bỏ bản đóng gói HTML offline; phép thử 19/19 đạt.
- 08/12: user đổi tên module thành `modules/debtor` và `modules/incentive`, gỡ repo `weekly-debtor` và `incal` khỏi máy (hai repo vẫn còn trên GitHub).
- 08/12: bỏ vỏ Windows (.bat, setup_wizard, sua_lich_chay, settings.example, link weeklydebtor://, Task Scheduler); đổi tên runner.py → job.py, tools/lenh.py → actions.py, wr/vanhanh.py → wr/status.py, dashboard/src → web/debtor; 108 đạt Python, 106 đạt Pyodide, 0 hỏng.
- 08/12: dựng scaffold FD-01; chép nguyên code weekly-debtor (d1c8004) và incal (9024aa5); phòng bàn giao cũ của hai repo nằm trong `handoff/archive/`.

## Vừa đóng

## Đang treo, cần user
1. Tên site, thư viện và thư mục SharePoint: user chuẩn bị rồi báo; điền vào `web/config.js`.
2. (Xong 08/12) App Entra `fin-desk` đã tạo: SPA, 2 redirect URI (GitHub Pages + localhost:5500), quyền Delegated Sites.ReadWrite.All + User.Read.All đã cấp admin consent; client ID và tenant ID đã điền vào `web/config.js`.
3. Kiến trúc mới user chốt 08/12: SharePoint giữ toàn bộ dữ liệu (raw, rules, master, results, runs), GitHub chỉ giữ code xử lý, web chỉ để xem; xử lý bằng Pyodide theo đường ống không giữ trạng thái; động cơ cũ giữ làm bản chuẩn cho máy so tự động. Còn chờ user chốt: (a) luật tài chính để dạng SharePoint List hay file rules.xlsx; (b) incentive tính bằng Python hay vẫn để Excel tính; (c) phần đọc file MISA/SMS viết mới có dùng bộ phép thử cũ làm chuẩn không. Cấu trúc SharePoint: user tự đưa.
4. Các phiếu WR-12, WR-13, WR-15, WR-16, WR-17 của repo cũ còn ở trạng thái chờ-soát, WR-02 và WR-14 chờ-đề-bài (xem `handoff/archive/weekly-debtor/`). Giả định: code hiện tại là mốc chuyển; các phiếu đó đóng hoặc chuyển thành phiếu mới khi FIN nghiệm thu.

## Bẫy đã biết
- Phép thử với dữ liệu thật tự bỏ qua khi thiếu file: debtor cần `modules/debtor/tests/fixtures/`; incentive cần `modules/incentive/2026Q1_Incentive_MASTER.xlsx` và `2026M08_PhuCap_MASTER.xlsx` (hoặc biến INCAL_MASTER, INCAL_BONUS_MASTER). Các file này không lên git; repo cũ đã gỡ khỏi máy nên phải chép lại từ nơi FIN lưu.

## Báo lỗi giả
Tháng này: 0
