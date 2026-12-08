# MAP — fin-desk

Kiến trúc hiện tại. Cập nhật trước khi đổi kiến trúc trong code.

## Cấu trúc repo

```
fin-desk/
├─ AGENTS.md · README.md · LICENSE · .gitignore
├─ web/                     trang tĩnh chạy trên GitHub Pages (đăng nhập Microsoft, đọc/ghi SharePoint qua Graph)
│  ├─ index.html            khung trang (đang là trang chờ, UI sẽ lấy từ artifact Claude Design)
│  ├─ config.js             client ID, tenant ID, địa chỉ site và tên thư viện SharePoint
│  ├─ debtor/               mã dashboard cũ để dùng lại: charts.js (trước là app.js), status-view.js (trước là ops.js),
│                           CSS, font, thư viện đọc Excel; index.template.html là khuôn cũ, chưa nối vào web
│  └─ incentive/            giao diện incentive cũ để dùng lại: ui.js, app.css, fonts.css, assets/, vendor/ (xlsx, jsPDF, JSZip);
│                           index.template.html là khuôn cũ có chỗ cắm /*__…__*/, chưa nối vào web
├─ modules/
│  ├─ debtor/               từ repo weekly-debtor (commit d1c8004), đã bỏ phần cài đặt trên Windows
│  │  ├─ wr/                ĐỘNG CƠ: logic tính công nợ, giữ nguyên (wr/status.py = trạng thái cho trang Trạng thái)
│  │  ├─ job.py             chạy một lần quét / một tuần (trước là runner.py); web gọi qua Pyodide
│  │  ├─ actions.py         các nút: chạy ngay, chạy lại tuần, đánh dấu đã chạy (trước là tools/lenh.py)
│  │  ├─ template/          mẫu chuẩn Excel
│  │  ├─ tests/             bộ phép thử Python
│  │  └─ tools/             script bảo trì: make_template.py, nang_cap_credit_term.py
│  └─ incentive/            từ repo incal (commit 9024aa5), đã bỏ bản đóng gói HTML offline
│     ├─ engine/            ĐỘNG CƠ: core.js, bonus.js đọc Excel đã tính; payslip.js, bonusslip.js dựng phiếu PDF
│     ├─ templates/         incentive.xlsx (quý), allowance.xlsx (phụ cấp trực đêm & OPS, tháng): mẫu rỗng cho FIN tải về
│     └─ tests/             phép thử khói (jsdom); helpers.js ghép trang từ web/incentive + engine để chạy thử
├─ tools/pyodide-check/     chạy bộ phép thử debtor bên trong Pyodide
├─ .github/workflows/       tests.yml: phép thử Python + Pyodide + incal mỗi lần đẩy code
└─ handoff/                 phòng bàn giao theo handoff-standard v2.0
```

## Luồng dữ liệu (đích đến)

```
FIN ─ nộp 6 file, bấm Chạy ─► web (trình duyệt FIN)
                                 │ Pyodide chạy wr/ + runner.py
                                 ▼
SharePoint site Finance
  ├─ thư viện công nợ           workspace: input/, sample/, _tool/, báo cáo tuần (KTT sửa bằng Excel Online)
  ├─ thư viện phát hành công nợ  một thư mục cho mỗi người, quyền: chính người đó + manager (lấy từ Entra) + FIN, CEO
  └─ thư viện incal              file nguồn, JSON kỳ đã chốt, phiếu PDF (thư mục khoá)
                                 ▲
Power Automate (connector chuẩn): tạo thư mục + cấp quyền theo người, gửi link khi phát hành tuần
Nhân viên / manager / CEO ─ đăng nhập web ─► chỉ thấy thư mục SharePoint cho phép ─► comment
```

## Danh tính và quyền

- App Entra `fin-desk`: Single tenant, nền tảng SPA, quyền Delegated (`Sites.ReadWrite.All`, `User.Read.All`). Người dùng chỉ làm được trong phạm vi quyền SharePoint của chính họ.
- Không có máy chủ, không có quyền dạng application, không có bí mật nào được lưu.
