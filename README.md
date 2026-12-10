# fin-desk v0.4

[![License](https://img.shields.io/badge/license-MIT-4d148c?style=for-the-badge)](LICENSE)
[![Python](https://img.shields.io/badge/Python%203.12-Pyodide-4d148c?style=for-the-badge&logo=python&logoColor=white)](#)
[![Hạ tầng](https://img.shields.io/badge/SharePoint%20%2B%20GitHub%20Pages-0078D4?style=for-the-badge)](#)
[![Nền tảng](https://img.shields.io/badge/trình%20duyệt-web-ff6200?style=for-the-badge)](#)
[![Phép thử](https://img.shields.io/badge/phép%20thử-181%20đạt-2ea043?style=for-the-badge)](#-hỏng-thì-làm-gì)

> **Bàn làm việc trên web của phòng Tài chính Trustana Việt Nam: chạy công nợ tuần, nhắc Sales ghi lý do trễ hạn và xem Credit Dashboard, không phụ thuộc máy tính của ai.**
> FIN thả 6 file MISA/SMS vào `debtor/` trên SharePoint -> bấm Chạy trên web -> báo cáo Excel nằm ở `debtor/`; FIN mở tuần cho Sales và bấm Gửi -> Sales và quản lý nhận tin Teams và thư, vào web ghi lý do -> CEO, FIN xem Credit Dashboard.

Đang dựng (v0.4). Đã chạy thật tuần W49 (khoảng 40 giây, số khớp bản FIN). Web hiện có:

- **Chạy tuần**: FIN chạy công nợ tuần ngay trong trình duyệt, file gốc tự cất vào `raw/<tuần>/`.
- **Phân quyền**: nối tên Sales trên báo cáo với tài khoản công ty một lần; chọn quản lý của từng Sales, Head FIN và người nhận thư tổng hợp.
- **Lý do Sales**: FIN mở tuần cho Sales rồi gửi tin Teams và thư Outlook; có **Gửi thử** để tự đọc trước mọi tin và thư mà không làm phiền ai.
- **Sales và quản lý**: Sales thấy và ghi lý do cho khách của mình; quản lý thấy và ghi thêm cho khách của team.
- **Credit Dashboard** (CEO, FIN): đủ như dashboard cũ: 8 ô số, bộ lọc chung, trang riêng từng Sales, phải trả, dòng tiền, đổi kiểu xem, In / Lưu PDF.
- **Tab lớn Incentive và PnL**: chỉ hiện với người mở được thư mục của nó trên SharePoint; chưa có nội dung.

Còn chờ: IT cấp quyền `Mail.Send` để gửi thư thật; tạo thư mục `PnL`; FIN và một quản lý thử trên trang thật.

## 🎯 Ai làm gì

| Vai trò | Việc | Cần biết code? |
|---|---|---|
| 👩‍💼 FIN | Mỗi tuần thả 6 file vào `debtor/`, bấm Chạy tuần mới; mở tuần cho Sales, gửi thử nếu cần, rồi bấm Gửi; khai Phân quyền một lần và khi có người mới | Không |
| 🧑‍💼 Sales | Bấm link trong tin Teams hoặc thư; xem tổng nợ, khách nợ lâu, hoá đơn sắp đến hạn của mình; ghi lý do trễ hạn | Không |
| 🧑‍🤝‍🧑 Quản lý Sales | Như Sales, cộng khách của những người nhận mình làm Quản lý; ghi lý do thay được; được CC thư của từng người trong team | Không |
| 👔 CEO | Xem tab Credit Dashboard; nhận thư tổng hợp mỗi tuần | Không |
| 🧑‍🔧 IT (user) | Quản lý app Entra `fin-desk` (kể cả quyền `Mail.Send`), quyền thư mục SharePoint | Không |
| 🛠️ Người bảo trì | Sửa code, chạy phép thử, đẩy lên `main` | Có |

Ai thấy và ghi lý do cho khách nào khi đăng nhập:

| Người đăng nhập | Thấy và ghi lý do cho | Web nhận ra bằng cách nào |
|---|---|---|
| Sales (ví dụ Ethan, Jenny) | Khách đứng tên mình | Tên trên báo cáo đã nối với tài khoản ở tab Phân quyền |
| Quản lý (ví dụ Monica) | Khách của mình và của mọi người nhận mình làm Quản lý, kể cả cấp dưới của cấp dưới | Cột Quản lý ở tab Phân quyền |
| Quản lý độc lập (ví dụ Hanna, Margaret) | Khách của mình, như Sales | Không ai chọn họ làm Quản lý |
| CEO, FIN, IT | Mọi khách, mọi tab | Mở được thư mục `master/` trên SharePoint |

- Đổi ai thấy khách của ai: sửa cột Quản lý ở tab Phân quyền, bấm Lưu phân quyền, rồi bấm **Mở lại** ở bước ② tab Lý do Sales. Chưa bấm Mở lại thì web vẫn dùng phân quyền cũ và chưa cho gửi thông báo.
- Muốn các quản lý thấy khách của nhau: web chưa có chỗ chỉnh (cột Quản lý chỉ cho cấp trên thấy cấp dưới); cần thêm cột "Xem thêm" ở tab Phân quyền, làm ở một phiếu mới.
- Web lọc để mỗi người đỡ rối, không phải chặn xem: báo cáo tuần là một file Excel cấp quyền sửa cho cả file, nên ai mở thẳng file đó vẫn thấy mọi dòng.

## 🔄 Luồng chạy

Chạy báo cáo tuần:

```
 FIN ─ thả 6 file ─► SharePoint: WeeklyDebtReport/debtor/
                          │
 FIN ─ bấm Chạy ─► web fin-desk (trong trình duyệt của FIN, đăng nhập Microsoft)
                          │ tải file về trình duyệt, Python tính công nợ (khoảng 20 giây)
                          │ thiếu file hoặc lỗi ─► báo trên màn hình, SharePoint không đổi gì
                          ▼
 SharePoint: debtor/2026_Wxx_Credit_Report_....xlsx   báo cáo tuần (một file duy nhất)
             debtor/raw/2026-Wxx/                     6 file gốc, dời vào sau cùng
             debtor/master/                           credit term, ghép khách, job nợ cũ, phân quyền
                          │
 FIN ─ Di chuyển báo cáo ─► WeeklyDebtReport/  (web vẫn tìm được nhờ ID file)
```

Sau khi có báo cáo, mỗi tuần:

```
 FIN ─ tab Phân quyền (một lần; làm lại khi có Sales mới hay đổi quản lý)
        nối tên Sales ↔ tài khoản · Quản lý của từng Sales · Head FIN · người nhận thư tổng hợp
                          │
 FIN ─ tab Lý do Sales
        ① Phân quyền     mọi tên trên báo cáo đã nối tài khoản chưa
        ② Mở cho Sales   cấp quyền sửa file tuần mới cho Sales và quản lý, thu quyền ở file tuần trước,
                         tuần trước thành chỉ xem; chưa ai nhận thông báo gì
        ③ Gửi thử        (tuỳ chọn) mọi tin và thư chỉ tới một người, có chữ "[Thử]"
          Gửi            mỗi Sales: 1 tin Teams + 1 thư (CC quản lý + Head FIN)
                         người nhận thư tổng hợp: 1 thư số chính (CC Head FIN)
                          │
 Sales, quản lý ─ bấm link ─► tab Tổng quan + tab Lý do trễ hạn ─► Lưu ─► ghi thẳng vào báo cáo tuần
                                                                        + một dòng lịch sử (ai, lúc nào, cũ, mới)
 CEO, FIN ─► tab Credit Dashboard: số cả công ty, chọn tuần bất kỳ đã chạy
```

Dữ liệu thật chỉ nằm trên SharePoint. GitHub chỉ chứa code, không chứa số liệu hay mật khẩu.

## 🚀 Cài đặt

Người dùng không cài gì: mở https://toan-chu.github.io/fin-desk/ và đăng nhập bằng tài khoản Microsoft công ty.

IT làm một lần:
1. App Entra `fin-desk` (đã xong): Single tenant, nền tảng SPA, quyền Delegated `Sites.ReadWrite.All`, `User.Read.All`, `Chat.Create`, `ChatMessage.Send`, đã Grant admin consent; Redirect URI gồm địa chỉ GitHub Pages và `http://localhost:5500/`.
   Còn phải làm cho thư Outlook: thêm quyền Delegated `Mail.Send` rồi bấm Grant admin consent. Chưa cấp thì Gửi và Gửi thử báo thiếu quyền và không gửi gì.
2. Thư mục `Finance/ManagementAccounting/WeeklyDebtReport/debtor/` trên site `fin`, với `raw/` và `master/` bên trong (đã xong). Chỉ FIN, CEO và IT được vào `raw/` và `master/`. Tên site và thư mục khai trong `web/config.js`.
3. Thư mục `Finance/ManagementAccounting/IncentiveCalculation/` (đã có) và `Finance/ManagementAccounting/PnL/` (chưa tạo): ai mở được thư mục nào thì thấy tab lớn đó, nên chỉ cấp quyền cho FIN.

Người bảo trì chạy trang trên máy:

```
node tools/build-site.mjs
cd _site && python -B -m http.server 5500
```

rồi mở `http://localhost:5500/`. `_site/` là bản dựng, không đưa lên git.

## 📋 Dùng thế nào

**FIN, một lần và khi có người mới**

1. Tab **Phân quyền**, bấm vào ô tài khoản của từng tên còn trống: người có email trùng tên gọi đứng đầu, gắn nhãn "Trùng tên gọi"; chọn đúng người. Tên không phải Sales (ví dụ Admin) thì chọn Bỏ qua.
2. Cột **Quản lý**: chọn quản lý của từng Sales. Người được chọn sẽ thấy và ghi lý do cho khách của Sales đó, và được CC thư của Sales đó. Quản lý độc lập thì để trống ô Quản lý của chính họ; thư của họ chỉ CC Head FIN.
3. Chọn **Head FIN** (CC mọi thư) và **người nhận thư tổng hợp** (CEO, lãnh đạo), rồi bấm **Lưu phân quyền**.

**FIN, mỗi tuần**

1. Xuất 6 file của tuần từ MISA và SMS: Tổng hợp công nợ phải thu, Chi tiết công nợ phải thu, Tổng hợp công nợ phải trả, AR-AP của SMS, Bán hàng, Sổ chi tiết tài khoản.
2. Thả cả 6 file vào thư mục `debtor/` trên SharePoint. Tên file không quan trọng, web nhận ra loại file theo nội dung.
3. Mở web, đăng nhập, tab **Chạy tuần**, bấm **Chạy tuần mới**. Khoảng nửa phút sau, mục Kết quả báo đã chạy tuần nào và có nút Mở báo cáo. Thiếu file thì web báo thiếu file nào và không dời gì; thả nốt file rồi bấm lại.
4. Muốn chạy lại một tuần (ví dụ vừa sửa credit term): chọn tuần trong ô bên dưới rồi bấm **Chạy lại tuần**. Báo cáo của tuần đó được ghi đè, lý do đã ghi được giữ. Bước Mở cho Sales luôn lấy tuần mới nhất, nên chạy lại một tuần cũ không đổi tuần đang mở cho Sales.
5. Tab **Lý do Sales**, bấm **Mở cho Sales**. Từ lúc này Sales và quản lý sửa được file tuần mới, nhưng chưa ai nhận thông báo.
6. Bấm **Xem trước** để xem ai nhận, ai được CC và thư mẫu.
7. Muốn đọc tận mắt trước khi gửi thật: chọn một người ở ô **Gửi thử tới** (mặc định là chính bạn) rồi bấm **Gửi thử**. Người đó nhận đủ tin và thư của từng Sales cộng thư tổng hợp, tiêu đề có "[Thử]", đầu thư ghi bản thật gửi tới ai; không ai khác nhận gì và web không tính là đã gửi. Chọn chính mình thì chỉ nhận thư (web không mở chat Teams với chính người bấm); muốn thử Teams thì chọn người khác.
8. Bấm **Gửi**. Mỗi Sales nhận một tin Teams và một thư (CC quản lý và Head FIN); người nhận thư tổng hợp nhận một thư số chính. Bấm lần hai thì web hỏi lại trước khi gửi lại.
9. Xong việc, Di chuyển (Move, không Copy) báo cáo ra `WeeklyDebtReport/` như các năm trước.

**Sales và quản lý**

1. Bấm link trong tin Teams hoặc thư, đăng nhập bằng tài khoản công ty. Góc trên ghi "Sales" hoặc "Quản lý".
2. Tab **Tổng quan**: tổng nợ, quá hạn, hoá đơn sắp đến hạn 14 ngày, số khách cần lý do, khách nợ lâu nhất. Quản lý thấy số cộng cả team và tên từng người trong team.
3. Tab **Lý do trễ hạn**: mặc định chỉ hiện khách quá hạn chưa có lý do. Gõ lý do, bấm **Lưu**; lý do ghi thẳng vào báo cáo tuần kèm một dòng lịch sử. Quản lý có thêm cột Theo Sales để lọc khách theo từng người.
4. Tuần cũ chỉ xem, không sửa được. FIN mở tuần mới thì trang tự chuyển sang tuần mới sau khi bấm Tải lại.

**CEO, FIN**

1. Tab **Credit Dashboard**: chọn tuần ở ô tuần. 8 ô số đầu trang luôn là số cả công ty.
2. Thanh lọc trên cùng (tìm khách, Sales, nhóm rủi ro, tuổi nợ) áp cho mọi mục trừ Phải trả; bấm một tuổi nợ hay nhóm rủi ro trên biểu đồ cũng là lọc, bấm lại là bỏ lọc.
3. Bấm tên một Sales để mở trang riêng của người đó; mỗi thẻ có nút đổi kiểu xem (Vòng / Cột / Bảng).
4. **In / Lưu PDF** in đủ 6 mục theo bộ lọc đang chọn; muốn lưu PDF thì chọn "Lưu dưới dạng PDF" trong hộp in.
5. Tab lớn **Incentive** và **PnL** ở đầu trang chỉ hiện với người mở được thư mục của nó (xem Cài đặt, mục 3). Hai tab này chưa có nội dung.

## ❓ Hỏng thì làm gì

- Màn hình báo "Không thấy thư mục": tài khoản đang đăng nhập chưa có quyền vào `debtor/`, hoặc tên thư mục trong `web/config.js` không khớp SharePoint.
- Đăng nhập báo lỗi AADSTS50011: địa chỉ trang chưa có trong Redirect URI của app Entra `fin-desk`.
- Báo "Lỗi giữa lúc ghi lên SharePoint": bấm Tải lại để xem hiện trạng `debtor/`, đóng file báo cáo nếu đang mở bằng Excel trên máy, rồi chạy lại tuần đó.
- Bước ② ghi "Phân quyền đã đổi sau lần mở trước": vừa có người sửa tab Phân quyền; bấm Mở cho Sales để cập nhật, rồi mới gửi được thông báo.
- Sales hay quản lý báo không thấy khách nào: tên của họ trên báo cáo chưa nối với đúng tài khoản, hoặc họ chưa được chọn làm Quản lý; sửa ở tab Phân quyền rồi bấm Mở lại.
- Sales bấm Lưu báo "chưa có quyền sửa báo cáo": FIN chưa bấm Mở cho Sales sau khi nối tài khoản đó; bấm Mở lại.
- Gửi hoặc Gửi thử báo "chưa được cấp quyền Mail.Send": IT thêm quyền đó cho app `fin-desk` và bấm Grant admin consent; chưa có tin hay thư nào đi.
- Gửi thử ghi "Không thử Teams": người thử đang là chính bạn; chọn người khác để thử Teams.
- Gửi thông báo báo vài người chưa nhận: bấm Gửi lại (phải xác nhận); mọi người nhận lại cả tin và thư.
- Tab Incentive hay PnL không hiện với người lẽ ra phải thấy: thư mục chưa tạo, hoặc người đó chưa được cấp quyền mở thư mục trên SharePoint.

Người bảo trì chạy lại phép thử:

```
cd modules/debtor && python -B -m pytest                 # Python thường
cd tools/pyodide-check && npm install && npm test       # Python trong trình duyệt (Pyodide)
cd modules/incentive/tests && npm ci && npm test         # incentive
node --test "web/tests/*.test.mjs"                       # web: lý do Sales, quản lý và team, cấp quyền, Teams, thư, gửi thử, dashboard (SharePoint giả)
python -B web/tests/desk_browser.py                      # web trong Chrome thật (FIN, Sales, quản lý), chạy khi đang mở server cổng 8765 từ web/
```

Huy hiệu phép thử đếm phép thử web chạy bằng Node và phép thử Python của `modules/debtor`. Mỗi lần đẩy code lên GitHub, bốn bộ phép thử tự chạy và trang web tự dựng lại (tab Actions). Kết quả và phiếu việc nằm trong `handoff/`.
