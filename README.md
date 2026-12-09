# fin-desk v0.2

[![License](https://img.shields.io/badge/license-MIT-4d148c?style=for-the-badge)](LICENSE)
[![Python](https://img.shields.io/badge/Python%203.12-Pyodide-4d148c?style=for-the-badge&logo=python&logoColor=white)](#)
[![Hạ tầng](https://img.shields.io/badge/SharePoint%20%2B%20GitHub%20Pages-0078D4?style=for-the-badge)](#)
[![Nền tảng](https://img.shields.io/badge/trình%20duyệt-web-ff6200?style=for-the-badge)](#)
[![Phép thử](https://img.shields.io/badge/phép%20thử-145%20đạt-2ea043?style=for-the-badge)](#-hỏng-thì-làm-gì)

> **Bàn làm việc trên web của phòng Tài chính Trustana Việt Nam: chạy báo cáo công nợ tuần mà không phụ thuộc máy tính của ai.**
> FIN thả 6 file MISA/SMS vào thư mục `debtor/` trên SharePoint -> bấm Chạy trên web, tính ngay trong trình duyệt -> báo cáo Excel nằm ở `debtor/`, file gốc tự cất vào `raw/<tuần>/`.

Đang dựng (v0.2): chạy công nợ tuần trên web đã dùng được, đã chạy thật tuần W49 trên SharePoint (khoảng 40 giây, số khớp bản FIN). Sales ghi lý do trên web và incentive làm ở các phiếu sau.

## 🎯 Ai làm gì

| Vai trò | Việc | Cần biết code? |
|---|---|---|
| 👩‍💼 FIN | Mỗi tuần thả 6 file vào `debtor/`, mở web, bấm Chạy tuần mới; xong thì Di chuyển (Move) báo cáo ra `WeeklyDebtReport/` | Không |
| 🧑‍💼 Sales | Mở web, xem công nợ khách của mình, ghi lý do trễ hạn (phiếu FD-03, chưa làm) | Không |
| 👔 CEO | Xem toàn bộ báo cáo | Không |
| 🧑‍🔧 IT (user) | Quản lý app Entra `fin-desk`, quyền thư mục SharePoint | Không |
| 🛠️ Người bảo trì | Sửa code, chạy phép thử, đẩy lên `main` | Có |

## 🔄 Luồng chạy

```
 FIN ─ thả 6 file ─► SharePoint: WeeklyDebtReport/debtor/
                          │
 FIN ─ bấm Chạy ─► web fin-desk (trong trình duyệt của FIN, đăng nhập Microsoft)
                          │ tải file về trình duyệt, Python tính công nợ (khoảng 20 giây)
                          │ thiếu file hoặc lỗi ─► báo trên màn hình, SharePoint không đổi gì
                          ▼
 SharePoint: debtor/2026_Wxx_Credit_Report_....xlsx   báo cáo tuần (một file duy nhất)
             debtor/raw/2026-Wxx/                     6 file gốc, dời vào sau cùng
             debtor/master/                           credit term, ghép khách, job nợ cũ, sổ ghi
                          │
 FIN ─ Di chuyển báo cáo ─► WeeklyDebtReport/  (web vẫn tìm được nhờ ID file)
```

Dữ liệu thật chỉ nằm trên SharePoint. GitHub chỉ chứa code, không chứa số liệu hay mật khẩu.

## 🚀 Cài đặt

Người dùng không cài gì: mở https://toan-chu.github.io/fin-desk/ và đăng nhập bằng tài khoản Microsoft công ty.

IT làm một lần (đã xong):
1. App Entra `fin-desk`: Single tenant, nền tảng SPA, quyền Delegated `Sites.ReadWrite.All`, `User.Read.All`, đã Grant admin consent; Redirect URI gồm địa chỉ GitHub Pages và `http://localhost:5500/`.
2. Thư mục `Finance/ManagementAccounting/WeeklyDebtReport/debtor/` trên site `fin`, với `raw/` và `master/` bên trong. Tên site và thư mục khai trong `web/config.js`.

Người bảo trì chạy trang trên máy:

```
node tools/build-site.mjs
cd _site && python -B -m http.server 5500
```

rồi mở `http://localhost:5500/`. `_site/` là bản dựng, không đưa lên git.

## 📋 Dùng thế nào

1. Xuất 6 file của tuần từ MISA và SMS: Tổng hợp công nợ phải thu, Chi tiết công nợ phải thu, Tổng hợp công nợ phải trả, AR-AP của SMS, Bán hàng, Sổ chi tiết tài khoản.
2. Thả cả 6 file vào thư mục `debtor/` trên SharePoint. Tên file không quan trọng, web nhận ra loại file theo nội dung.
3. Mở web, đăng nhập, bấm **Chạy tuần mới**. Khoảng nửa phút sau, mục Kết quả báo đã chạy tuần nào và có nút Mở báo cáo.
4. Thiếu file thì web báo thiếu file nào và không dời gì; thả nốt file rồi bấm lại.
5. Muốn chạy lại một tuần (ví dụ vừa sửa credit term): chọn tuần trong ô bên dưới rồi bấm **Chạy lại tuần**. Báo cáo của tuần đó được ghi đè, lý do đã ghi được giữ.
6. Xong việc, Di chuyển (Move, không Copy) báo cáo ra `WeeklyDebtReport/` như các năm trước.

## ❓ Hỏng thì làm gì

- Màn hình báo "Không thấy thư mục": tài khoản đang đăng nhập chưa có quyền vào `debtor/`, hoặc tên thư mục trong `web/config.js` không khớp SharePoint.
- Đăng nhập báo lỗi AADSTS50011: địa chỉ trang chưa có trong Redirect URI của app Entra `fin-desk`.
- Báo "Lỗi giữa lúc ghi lên SharePoint": bấm Tải lại để xem hiện trạng `debtor/`, đóng file báo cáo nếu đang mở bằng Excel trên máy, rồi chạy lại tuần đó.

Người bảo trì chạy lại phép thử:

```
cd modules/debtor && python -B -m pytest                 # Python thường
cd tools/pyodide-check && npm install && npm test       # Python trong trình duyệt (Pyodide)
cd modules/incentive/tests && npm ci && npm test         # incentive
node --test "web/tests/*.test.mjs"                       # web: lý do Sales, cấp quyền, Teams (SharePoint giả)
```

Mỗi lần đẩy code lên GitHub, bốn bộ phép thử tự chạy và trang web tự dựng lại (tab Actions). Kết quả và phiếu việc nằm trong `handoff/`.
