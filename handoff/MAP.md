# MAP — fin-desk

Kiến trúc hiện tại. Cập nhật trước khi đổi kiến trúc trong code.

## Cấu trúc repo

```
fin-desk/
├─ AGENTS.md · README.md · LICENSE · .gitignore
├─ web/                     trang tĩnh chạy trên GitHub Pages (đăng nhập Microsoft, đọc/ghi SharePoint qua Graph)
│  ├─ index.html            khung Fin Desk, đăng nhập, tab lớn Công nợ / Incentive / PnL; tab con của Công nợ: Chạy tuần,
│  │                        Credit Dashboard (Sales: Tổng quan), Lý do Sales, Phân quyền
│  ├─ config.js             client ID, tenant ID, site SharePoint, đường dẫn và tên các thư mục
│  ├─ app/                  mã của trang: giao diện vi/en (main.js), đăng nhập MSAL (auth.js), gọi Graph (graph.js),
│  │                        điều phối một lần chạy (debtor.js), Python chạy trong Web Worker (worker.js),
│  │                        giao diện Control Tower (desk.css, reasons-view.js, release-view.js),
│  │                        dashboard (credit-model.js tính số, credit-labels.js chữ vi/en, charts.js vẽ, overview-view.js, sales-overview-view.js),
│  │                        phân quyền (people.js, people-view.js, account-picker.js), thư Outlook (mail.js),
│  │                        tab lớn theo quyền thư mục (modules.js; FD-09)
│  ├─ tests/                phép thử Node và trang thử hai vai với SharePoint giả
│  ├─ debtor/               dashboard cũ (thay bằng tab Tổng quan từ FD-06), chia sẻ fonts.css và các tệp font với Fin Desk
│  └─ incentive/            giao diện incentive cũ để dùng lại sau (tạm hoãn)
├─ modules/
│  ├─ debtor/               từ repo weekly-debtor (commit d1c8004), đã bỏ phần cài đặt trên Windows
│  │  ├─ wr/                ĐỘNG CƠ: logic tính công nợ, giữ nguyên
│  │  ├─ pipeline.py        vỏ chạy trên workspace SharePoint: nhận file ở gốc, chạy động cơ, dời file vào raw/
│  │  ├─ job.py             vỏ cũ (quét input/, đổi tên [DONE]); pipeline.py dùng lại các hàm chạy của nó
│  │  ├─ actions.py         nút của vỏ cũ; không dùng trên web mới
│  │  ├─ template/          mẫu chuẩn Excel
│  │  ├─ tests/             bộ phép thử Python
│  │  └─ tools/             script bảo trì
│  └─ incentive/            từ repo incal (commit 9024aa5), tạm hoãn
├─ tools/
│  ├─ build-site.mjs        dựng thư mục _site/ = web/ + mã Python cần cho trình duyệt (GitHub Pages và chạy thử trên máy)
│  └─ pyodide-check/        chạy bộ phép thử debtor bên trong Pyodide (kết quả đo: docs/NOTE-thu-pyodide.md)
├─ .github/workflows/       tests.yml: phép thử mỗi lần đẩy code; pages.yml: dựng _site/ rồi đưa lên GitHub Pages
└─ handoff/                 phòng bàn giao theo handoff-standard v2.0
```

## SharePoint

```
https://trustanavn.sharepoint.com/sites/fin · thư viện Documents
Finance/ManagementAccounting/
├─ WeeklyDebtReport/
│  ├─ 2023…2026_Wxx_Credit_Report_*.xlsx   báo cáo các tuần; FIN dời (Move, không Copy) báo cáo tuần mới ra đây
│  ├─ Cong-No-Workspace/                   workspace của tool cũ trên máy FIN; chỉ đọc để chuyển dữ liệu, sắp tắt
│  └─ debtor/                              workspace của fin-desk
│     ├─ <6 file của tuần>                 FIN thả vào; còn nằm ở đây nghĩa là chưa chạy
│     ├─ <yyyy>_W<ww>_Credit_Report_*.xlsx báo cáo vừa sinh; KIEM_TRA_*.xlsx nếu có khách cần FIN ghép tay
│     ├─ current.json                      tuần đang mở cho Sales ghi lý do (Sales đọc được; FD-03)
│     ├─ raw/<yyyy>-W<ww>/                 6 file gốc của tuần, dời vào sau khi chạy xong
│     └─ master/
│        ├─ credit-terms/                  file credit term (khách, hợp đồng, sheet Tham số)
│        ├─ client-aliases/                file ghép khách SMS ↔ MISA
│        ├─ job-references/                tham chiếu job nợ cũ + <yyyy>-W<ww>.json (trạng thái sau mỗi tuần)
│        └─ _tool/                         so-ghi.json (sổ ghi), reports.json (ID báo cáo từng tuần), salesmen.json (tên Sales ↔ tài khoản),
│                                          team.json (Head FIN, quản lý của từng Sales, người nhận thư tổng hợp; FD-05),
│                                          runs/ (một bản ghi mỗi lần chạy), luu-tru/ (bản sao trước khi tool sửa file)
├─ IncentiveCalculation/                   incentive (chưa có nội dung); ai mở được thư mục này thì thấy tab Incentive (FD-09)
└─ PnL/                                    P&L (chưa có nội dung); ai mở được thì thấy tab PnL. User tạo hai thư mục và cấp quyền
```

## Luồng chạy công nợ tuần

```
FIN thả 6 file vào debtor/ ─► đăng nhập web ─► bấm Chạy
   │ trình duyệt tải về: file ở gốc, master/, sổ ghi, báo cáo các tuần gần nhất (tìm theo ID trong reports.json)
   ▼ Web Worker chạy Pyodide: pipeline.py → động cơ wr/ (y như trên máy FIN cũ)
   │ thiếu file, nhiều tuần cùng lúc hoặc lỗi ─► báo lỗi, không ghi gì lên SharePoint
   ▼ chạy xong
   ├─ ghi báo cáo vào gốc debtor/ (tuần đã có báo cáo thì ghi đè đúng file đó theo ID, dù đã dời đi đâu)
   ├─ ghi <tuần>.json vào job-references/; sổ ghi, reports.json, bản ghi lần chạy vào master/_tool/
   └─ sau cùng mới dời 6 file vào raw/<tuần>/
Chạy lại một tuần: đọc 6 file từ raw/<tuần>/, ghi đè báo cáo của tuần đó, giữ lý do đã có
Tuần sau: động cơ đọc báo cáo tuần trước (lý do Sales, phần FIN sửa) vào sổ ghi, khoá tuần trước, sinh tuần mới
```

## Xem và sửa lý do (FD-03, đặc tả: `docs/SPEC-sales-ly-do-tren-web.md`)

```
FIN (tab Phân quyền) ─► nối tên Salesman ↔ tài khoản (salesmen.json), Head FIN, quản lý, người nhận thư tổng hợp (team.json)
FIN (tab Lý do Sales)
   ├─ "Mở cho Sales ghi lý do": cấp quyền sửa file tuần mới cho Sales có tên và quản lý của họ, thu quyền ở file tuần trước,
   │                            ghi debtor/current.json (tuần đang mở, ID báo cáo, Sales nào ↔ tên nào,
   │                            quản lý ↔ tên của team theo cột Quản lý, kể cả cấp dưới của cấp dưới; FD-12)
   └─ "Gửi thông báo" (FD-05): từ tài khoản người bấm, mỗi Sales một tin Teams 1-1 + một thư Outlook
                               (CC quản lý của Sales đó + Head FIN); một thư tổng hợp cho người nhận thư tổng hợp
       └─ "Gửi thử" (FD-11): cùng người nhận, cùng nội dung, nhưng mọi tin và thư chỉ tới một người thử, không CC,
                             tiêu đề "[Thử]"; không ghi current.json
Sales mở web ─► debtor/current.json ─► báo cáo theo ID ─► chỉ dòng khách có tên mình (quản lý: thêm tên của team)
   └─ Lưu lý do: Graph Excel API ghi một ô "Reason for late payment" + thêm dòng vào bảng ReasonHistory (sheet Reason History)
CEO, FIN, user ─► thấy và sửa mọi dòng của tuần đang mở; tuần trước khoá
Chạy lại tuần ─► pipeline.py chép sheet Reason History từ báo cáo cũ sang báo cáo mới
```

Mã web của phần này: `web/app/receivables.js` (đọc sheet Receivables, lọc theo Sales, soạn tin; không gọi mạng),
`web/app/workbook.js` (Graph Excel API), `web/app/sales.js` (phát hành, quyền, Teams, thư Outlook, lưu lý do),
`web/app/people.js` (gợi ý nối tên, người trùng tên gọi đứng đầu ô chọn, ai nhận và ai được CC); phép thử Node ở `web/tests/`, phép thử trình duyệt `web/tests/desk_browser.py`.

## Tổng quan (dashboard, FD-06 và FD-07; đặc tả: `docs/SPEC-dashboard-va-thong-bao.md`)

```
Người thấy hết ─► chọn tuần (reports.json) ─► đọc 9 sheet của báo cáo qua Graph Excel API (song song, chỉ đọc)
Sales          ─► tuần đang mở (current.json) ─► cùng cách đọc, chỉ khách có tên mình
   ▼ credit-model.js: đọc Summary, Receivables, AR Risk, Đánh giá, Tham số, Contracts, Invoices, Payable, Cash Flow;
   │                  tính lại nhóm rủi ro N0–N4 và mức màu theo lý do mới nhất (cùng luật dashboard cũ)
   ▼ overview-view.js: Credit Dashboard cho người thấy hết (FD-08): 6 mục Tổng quan, Khách hàng, Sales, Rủi ro, Phải trả,
   │                   Dòng tiền; bộ lọc chung (Sales, nhóm, tuổi nợ, tìm) áp cho mọi biểu đồ và bảng, ô số đầu trang là số cả công ty;
   │                   trang riêng từng Sales; đổi kiểu xem từng thẻ; In / Lưu PDF dựng đủ 6 mục rồi gọi lệnh in của trình duyệt
   ▼ sales-overview-view.js (ô số, nợ lâu nhất, sắp đến hạn cho Sales)
```

## Tab lớn và quyền thư mục (FD-09)

```
Đăng nhập ─► SalesDesk.open(): vai Toàn bộ hay Sales (đọc được master/_tool/so-ghi.json hay không)
          └► modules.js: thử mở thư mục của từng tab lớn trong config.js (incentive, pnl) bằng quyền người đăng nhập, song song, chỉ đọc
                ├─ mở được ─────────────► hiện tab lớn đó
                └─ 403 / 404 / lỗi mạng ─► ẩn (thà ẩn nhầm còn hơn hiện nhầm)
Công nợ luôn có; hàng tab lớn chỉ hiện khi có từ hai tab trở lên. Quyền thật là quyền thư mục trên SharePoint, không phải việc ẩn tab.
```

## Danh tính và quyền

- App Entra `fin-desk`: Single tenant, nền tảng SPA, quyền Delegated (`Sites.ReadWrite.All`, `User.Read.All`; FD-03 thêm `Chat.Create`, `ChatMessage.Send`; FD-05 thêm `Mail.Send`). Web chạy bằng quyền của chính người đang đăng nhập.
- Quyền SharePoint chia theo file, không theo dòng. Lọc theo người trên web là để tiện đọc, không phải chặn xem.
- `raw/` và `master/`: FIN, CEO, user. Sales đọc `debtor/current.json` và được cấp quyền sửa riêng file báo cáo tuần đang mở (FD-03); tuần trước bị thu quyền.
- Không có máy chủ, không có quyền dạng application, không có bí mật nào được lưu, không dùng Power Automate.
