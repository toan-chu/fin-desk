# fin-desk v0.1

[![License](https://img.shields.io/badge/license-MIT-4d148c?style=for-the-badge)](LICENSE)
[![Python](https://img.shields.io/badge/Python%203.12-Pyodide-4d148c?style=for-the-badge&logo=python&logoColor=white)](#)
[![Hạ tầng](https://img.shields.io/badge/SharePoint%20%2B%20GitHub%20Pages-0078D4?style=for-the-badge)](#)
[![Nền tảng](https://img.shields.io/badge/trình%20duyệt-web-ff6200?style=for-the-badge)](#)
[![Phép thử](https://img.shields.io/badge/phép%20thử-108%20đạt-2ea043?style=for-the-badge)](#-hỏng-thì-làm-gì)

> **Bàn làm việc trên web của phòng Tài chính Trustana Việt Nam: báo cáo công nợ tuần và phiếu incentive, không phụ thuộc máy tính của ai.**
> FIN nộp file trên web -> web tính ngay trong trình duyệt -> báo cáo nằm trên SharePoint; mỗi người đăng nhập chỉ thấy phần của mình.

Đang dựng (v0.1): repo mới có khung và code chuyển nguyên từ `weekly-debtor` và `incal`. Trang web chưa dùng được.

## 🎯 Ai làm gì

| Vai trò | Việc | Cần biết code? |
|---|---|---|
| 👩‍💼 FIN | Mỗi tuần nộp 6 file MISA/SMS lên web, bấm Chạy; mỗi kỳ chốt incentive và phụ cấp | Không |
| 👩‍💼 Kế toán trưởng | Sửa lý do trễ hạn trên báo cáo tuần bằng Excel Online, bấm Phát hành | Không |
| 🧑‍💼 Nhân viên | Mở link, đăng nhập, xem công nợ khách của mình, ghi giải trình | Không |
| 🧑‍💼 Manager | Xem công nợ của cả nhóm, trả lời giải trình | Không |
| 👔 CEO | Xem toàn công ty | Không |
| 🧑‍🔧 IT | Tạo site SharePoint, app Entra `fin-desk`, điền Manager cho nhân viên trong Entra | Không |
| 🛠️ Người bảo trì | Sửa code, chạy phép thử, đẩy lên `main` | Có |

## 🔄 Luồng chạy

```
 FIN ─ nộp 6 file, bấm Chạy ─► web fin-desk (trong trình duyệt của FIN)
                                  │ Python tính công nợ ngay trong trình duyệt
                                  ▼
 SharePoint ── báo cáo tuần (KTT sửa bằng Excel Online)
            ── một thư mục cho mỗi người (quyền: người đó + manager + FIN, CEO)
            ── incentive: file Excel nguồn, kỳ đã chốt, phiếu PDF
                                  ▲
 Power Automate: tạo thư mục, cấp quyền, gửi link khi phát hành tuần
 Nhân viên / manager / CEO ─ đăng nhập ─► chỉ thấy phần SharePoint cho phép ─► ghi giải trình
```

Dữ liệu thật chỉ nằm trên SharePoint. GitHub chỉ chứa code, không chứa số liệu hay mật khẩu.

## 🚀 Cài đặt

Người dùng không cài gì: mở link web, đăng nhập bằng tài khoản Microsoft công ty.

IT làm một lần:
1. Tạo site và các thư viện SharePoint, điền tên vào `web/config.js`.
2. Tạo app Entra `fin-desk` (Single tenant, nền tảng SPA, quyền Delegated `Sites.ReadWrite.All`, `User.Read.All`, Grant admin consent), điền client ID và tenant ID vào `web/config.js`.
3. Điền trường Manager cho nhân viên trong Entra.

## 📋 Dùng thế nào

Sẽ viết khi trang web dùng được. Trong lúc chờ, FIN vẫn dùng tool cũ trên máy như hiện nay.

## ❓ Hỏng thì làm gì

Người bảo trì chạy lại phép thử:

```
cd modules/debtor && python -B -m pytest        # Python thường
cd tools/pyodide-check && npm install && npm test      # Python trong trình duyệt (Pyodide)
cd modules/incentive/tests && npm ci && npm test   # incentive
```

Mỗi lần đẩy code lên GitHub, ba bộ phép thử tự chạy (tab Actions). Kết quả và phiếu việc nằm trong `handoff/`.
