# fin-desk v0.3

[![License](https://img.shields.io/badge/license-MIT-4d148c?style=for-the-badge)](LICENSE)
[![Python](https://img.shields.io/badge/Python%203.12-Pyodide-4d148c?style=for-the-badge&logo=python&logoColor=white)](#)
[![Hạ tầng](https://img.shields.io/badge/SharePoint%20%2B%20GitHub%20Pages-0078D4?style=for-the-badge)](#)
[![Nền tảng](https://img.shields.io/badge/trình%20duyệt-web-ff6200?style=for-the-badge)](#)
[![Phép thử](https://img.shields.io/badge/phép%20thử-181%20đạt-2ea043?style=for-the-badge)](#-hỏng-thì-làm-gì)

> **Bàn làm việc trên web của phòng Tài chính Trustana Việt Nam: chạy báo cáo công nợ tuần mà không phụ thuộc máy tính của ai.**
> FIN thả 6 file MISA/SMS vào thư mục `debtor/` trên SharePoint -> bấm Chạy trên web, tính ngay trong trình duyệt -> báo cáo Excel nằm ở `debtor/`, file gốc tự cất vào `raw/<tuần>/`.

Đang dựng (v0.3): chạy công nợ tuần trên web đã chạy thật tuần W49 (khoảng 40 giây, số khớp bản FIN). Mới thêm: tab Credit Dashboard đủ như bản cũ (8 ô số, bộ lọc chung, trang riêng từng Sales, phải trả, dòng tiền, In / Lưu PDF) cho CEO, FIN; Sales thấy tổng quan khách của mình; tab lớn Incentive và PnL chỉ hiện với người mở được thư mục của nó (chưa có nội dung), tab Phân quyền (nối tên Sales một lần, chọn Head FIN, quản lý, người nhận thư tổng hợp), và Gửi thông báo bằng cả tin Teams lẫn thư Outlook. Thư Outlook cần IT cấp quyền `Mail.Send` trước khi dùng thật. Incentive làm ở các phiếu sau.

## 🎯 Ai làm gì

| Vai trò | Việc | Cần biết code? |
|---|---|---|
| 👩‍💼 FIN | Mỗi tuần thả 6 file vào `debtor/`, bấm Chạy tuần mới; mở tuần cho Sales và bấm Gửi thông báo (tin Teams + thư từ hộp thư của chính mình); khai Phân quyền một lần | Không |
| 🧑‍💼 Sales | Mở web: xem tổng nợ, khách nợ lâu, hoá đơn sắp đến hạn của mình; ghi lý do trễ hạn | Không |
| 🧑‍🤝‍🧑 Quản lý Sales | Như Sales, cộng khách của những người nhận mình làm Quản lý (tab Phân quyền); ghi lý do thay được | Không |
| 👔 CEO | Xem tab Credit Dashboard; nhận thư tổng hợp mỗi tuần | Không |
| 🧑‍🔧 IT (user) | Quản lý app Entra `fin-desk` (kể cả quyền `Mail.Send`), quyền thư mục SharePoint | Không |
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
1. App Entra `fin-desk`: Single tenant, nền tảng SPA, quyền Delegated `Sites.ReadWrite.All`, `User.Read.All`, `Chat.Create`, `ChatMessage.Send`, đã Grant admin consent; Redirect URI gồm địa chỉ GitHub Pages và `http://localhost:5500/`.
   Còn phải làm cho thư Outlook: thêm quyền Delegated `Mail.Send` rồi bấm Grant admin consent. Chưa cấp thì nút Gửi thông báo báo thiếu quyền và không gửi gì.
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
7. Lần đầu (và khi có Sales mới): tab **Phân quyền**, bấm vào ô tài khoản của từng tên còn trống: người có email trùng tên gọi đứng đầu, gắn nhãn "Trùng tên gọi", chọn đúng người (tên không phải Sales thì chọn Bỏ qua), chọn quản lý của từng Sales, Head FIN và người nhận thư tổng hợp, bấm **Lưu phân quyền**. Quản lý thấy và ghi lý do được cho khách của mình và của mọi người nhận họ làm quản lý; người không ai nhận làm quản lý chỉ thấy khách của mình. Đổi Quản lý sau khi đã mở tuần thì bước ② ở tab Lý do Sales nhắc bấm **Mở lại**.
8. Tab **Lý do Sales**: bấm **Mở cho Sales**, bấm **Xem trước** để xem ai nhận, ai được CC và thư mẫu, rồi bấm **Gửi**. Muốn thử trước mà không làm phiền ai: chọn một người ở ô **Gửi thử tới** (mặc định là chính bạn) rồi bấm **Gửi thử**; người đó nhận đủ các tin và thư, có chữ "[Thử]" và dòng ghi bản thật gửi tới ai, không ai khác nhận gì. Chọn chính mình thì chỉ nhận thư, vì Teams không chat được với chính mình. Mỗi Sales nhận một tin Teams và một thư (CC quản lý + Head FIN); người nhận thư tổng hợp nhận một thư số chính.
9. Tab **Credit Dashboard**: chọn tuần ở ô tuần. Thanh lọc trên cùng (tìm khách, Sales, nhóm rủi ro, tuổi nợ) áp cho mọi mục trừ Phải trả; bấm một tuổi nợ hay nhóm rủi ro trên biểu đồ cũng là lọc. Bấm tên một Sales để mở trang riêng của người đó. Mỗi thẻ có nút đổi kiểu xem (Vòng / Cột / Bảng). **In / Lưu PDF** in đủ 6 mục theo bộ lọc đang chọn; muốn lưu PDF thì chọn "Lưu dưới dạng PDF" trong hộp in. 8 ô số đầu trang luôn là số cả công ty.
10. Tab lớn **Incentive** và **PnL** ở đầu trang chỉ hiện với người mở được thư mục `Finance/ManagementAccounting/IncentiveCalculation` và `Finance/ManagementAccounting/PnL` trên SharePoint; muốn ai thấy thì cấp quyền thư mục cho người đó. Hai tab này chưa có nội dung.

## ❓ Hỏng thì làm gì

- Màn hình báo "Không thấy thư mục": tài khoản đang đăng nhập chưa có quyền vào `debtor/`, hoặc tên thư mục trong `web/config.js` không khớp SharePoint.
- Đăng nhập báo lỗi AADSTS50011: địa chỉ trang chưa có trong Redirect URI của app Entra `fin-desk`.
- Báo "Lỗi giữa lúc ghi lên SharePoint": bấm Tải lại để xem hiện trạng `debtor/`, đóng file báo cáo nếu đang mở bằng Excel trên máy, rồi chạy lại tuần đó.
- Gửi thông báo báo "chưa được cấp quyền Mail.Send": IT thêm quyền đó cho app `fin-desk` và bấm Grant admin consent; chưa có tin hay thư nào đi.
- Gửi thông báo báo vài người chưa nhận: bấm Gửi lại (phải xác nhận); mọi người nhận lại cả tin và thư.

Người bảo trì chạy lại phép thử:

```
cd modules/debtor && python -B -m pytest                 # Python thường
cd tools/pyodide-check && npm install && npm test       # Python trong trình duyệt (Pyodide)
cd modules/incentive/tests && npm ci && npm test         # incentive
node --test "web/tests/*.test.mjs"                       # web: lý do Sales, cấp quyền, Teams, thư, dashboard (SharePoint giả)
python -B web/tests/desk_browser.py                      # web trong Chrome thật, chạy khi đang mở server cổng 8765 từ web/
```

Mỗi lần đẩy code lên GitHub, bốn bộ phép thử tự chạy và trang web tự dựng lại (tab Actions). Kết quả và phiếu việc nằm trong `handoff/`.
