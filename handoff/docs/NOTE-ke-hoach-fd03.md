# FD-03 Sales ghi lý do trên web — kế hoạch làm

**Mục tiêu:** Sales ghi lý do vào báo cáo tuần qua web; FIN mở quyền và gửi tin Teams; tuần trước khoá.
**Kiến trúc:** Trang tĩnh, Graph delegated. Phần không gọi mạng (`receivables.js`) tách riêng để thử bằng Node; phần gọi mạng (`workbook.js`, `sales.js`) nhận graph qua tham số để thử bằng graph giả.
**Công nghệ:** JS ES module không thư viện ngoài, `node --test`; Python openpyxl cho `pipeline.py`.
**Đặc tả:** `handoff/docs/SPEC-sales-ly-do-tren-web.md`. Phiếu: `handoff/20261209_FD-03_sales-ghi-ly-do-tren-web.md`.
**Cách làm:** claude tự làm trong phiên (không subagent). User tự commit, nên không có bước commit.

## Ràng buộc chung
- Không thư viện JS mới, không bước build ngoài `tools/build-site.mjs`.
- Giao diện vi/en qua bảng chữ, không trộn hai thứ tiếng trên một màn hình; nội dung người dùng gõ không dịch.
- Không email nhân viên, không số liệu thật trong repo và trong phép thử (dữ liệu thử tự bịa).
- Tên cột lấy theo tiêu đề dòng có "Reason for late payment", không viết cứng chữ cái cột.
- Python chạy bằng `python -B`.

## Chỗ dễ hỏng cần phép thử
1. Hàng bị chèn hay sắp xếp lại giữa lúc tải và lúc lưu → phải tìm lại dòng theo mã khách, không ghi vào dòng cũ.
2. Người khác vừa lưu lý do khác → báo xung đột, không ghi đè.
3. Ô Salesman ghi hai tên, hoặc tên chỉ nằm ở dòng job con → cả hai người thấy dòng khách.
4. Thu quyền tuần trước chỉ được xoá quyền đã cấp cho Sales (không kế thừa, đúng người trong `current.json` cũ), không đụng quyền khác.
5. Bấm Gửi thông báo hai lần → lần hai phải `force`; không gửi cho chính người bấm, không gửi cho tên "Bỏ qua".

---

### Task 1: `web/app/receivables.js` — đọc sheet, lọc, soạn tin (không gọi mạng)
**Produces:** `COLS`, `HISTORY {sheet:"History", table:"ReasonHistory", header:["Time","Week","Code","Customer","Old reason","New reason","Edited by","Email"]}`, `colLetter(i0)→"A"…`, `splitSalesmen(text)→string[]` (tách `,` `;` `/` `&`, bỏ trống), `parseReceivables(values, firstRow=1)→{headerRow, col:{key:letter}, rows:[{row,no,code,name,total,overdue,salesmen,salesmanText,last,reason}]}` (dòng khách = cột No. là số; tên Sales ở dòng job con gộp vào dòng khách; `overdue` = tổng các cột tuổi trừ Current; không thấy tiêu đề thì ném `Error("receivables_header")`), `salesmenIn(rows)→string[]` đã sắp xếp, `rowsForNames(rows, names)`, `summaryFor(rows)→{customers, overdueCustomers, overdue}`, `noticeHtml(lang, {week, customers, overdueCustomers, overdue, url})`, `historyRow({time, week, code, customer, old, now, by, email})→array 8 ô`.
- [ ] Viết `web/tests/receivables.test.mjs`: bảng giả 3 khách (một khách 2 tên, một khách có tên ở dòng job con), kiểm `rows.length==3`, `row` đúng số dòng Excel, `salesmen` đúng, `overdue` đúng; `rowsForNames(["B"])` ra 2 khách; không có tiêu đề thì ném; `noticeHtml("vi")` chứa tuần, số khách, link, và escape `<`.
- [ ] `node --test web/tests` → hỏng vì chưa có module; viết module; chạy lại → đạt.

### Task 2: Graph, đăng nhập, Excel
**Files:** sửa `web/app/auth.js` (`getToken(scopes = SCOPES)`), `web/app/graph.js` (`call` nhận `scopes`; thêm `req(method, url, obj, {headers, scopes})`, `invite(driveId, itemId, upns, role)`, `permissions(driveId, itemId)`, `deletePermission(driveId, itemId, permId)`, `users()` dùng scope `User.Read.All`, `createChat(meId, otherId)`, `sendChat(chatId, html)` dùng scope `Chat.Create`, `ChatMessage.Send`; `me()` lấy thêm `id`); tạo `web/app/workbook.js`: `createWorkbook(g, driveId, itemId)→{open(persist), close(), values(sheet), read(sheet, address), write(sheet, address, values), appendHistory(row)}` (`appendHistory` tự tạo sheet `History` + bảng `ReasonHistory` khi chưa có).
- [ ] Kiểm bằng lần thử thật ở Task 7 (Graph thật); không viết phép thử Node cho lớp gọi mạng mỏng này.

### Task 3: `web/app/sales.js` — `SalesDesk`
**Consumes:** Task 1, Task 2. **Produces:** `new SalesDesk(cfg, g, me, {workbook = createWorkbook})`; `open()→{role:"all"|"sales", current}`; `loadReport(id)→{rows}`; `visibleRows(rows)`; `saveReason(row, text, loadedText)→{status:"saved"|"conflict"|"locked"|"missing", reason?}`; `loadSalesmen()`; `saveSalesmen(names)`; `directory()`; `latest()→{week, id, name}`; `publish()→{status:"ok"|"unmapped", granted, revoked, unmapped}`; `notify(lang, url, {force})→{status:"ok"|"already", sent, skipped}`.
- [ ] Viết `web/tests/sales.test.mjs` với graph và workbook giả: (a) Sales chỉ thấy dòng của mình, dòng 2 tên cả hai thấy; (b) lưu khi dòng đã bị đẩy xuống → ghi vào dòng mới đúng mã khách; (c) lý do trong file khác lý do lúc tải → `conflict`, không ghi; (d) lưu thêm đúng một dòng History; (e) Sales lưu vào báo cáo khác `current.json` → `locked`; (f) `publish` thiếu nối tên → `unmapped`, không cấp quyền; (g) `publish` cấp quyền đúng các Sales, thu đúng quyền Sales ở file tuần trước và để nguyên quyền kế thừa và quyền người khác; (h) `notify` không gửi cho chính mình và tên bỏ qua, lần hai trả `already`, `force` gửi lại.
- [ ] Chạy → hỏng; viết module; chạy → đạt.

### Task 4: `pipeline.py` giữ sheet History khi chạy lại tuần
**Files:** `modules/debtor/pipeline.py` (`_giu_lich_su(cu: Path, moi: Path) -> int`, gọi trước khi đưa báo cáo ra gốc), `modules/debtor/tests/test_pipeline.py`.
- [ ] Phép thử `test_chay_lai_giu_sheet_history`: chạy tuần, thêm sheet History (2 dòng) vào báo cáo ở gốc, chạy lại tuần → báo cáo mới có sheet History đủ 2 dòng và bảng `ReasonHistory`. Chạy → hỏng; viết; chạy cả bộ debtor → đạt.

### Task 5: Giao diện
**Files:** `web/index.html` (thanh tab ngay trên nội dung: "Chạy tuần" | "Lý do Sales"; Sales chỉ thấy phần lý do), `web/app/main.js` (vai trò, tab, chữ vi/en), tạo `web/app/reasons-view.js` (bảng lý do, ô gõ, nút Lưu từng dòng, lọc theo Sales và ô tìm cho người thấy hết, khung phát hành: nối tên bằng danh sách thả xuống từ danh bạ + "Bỏ qua — FIN ghi", nút Mở cho Sales, nút Gửi thông báo).
- [ ] Kiểm bằng trang thử với SharePoint giả (Task 6).

### Task 6: Thử toàn bộ trên máy
- [ ] `tests.yml` thêm bước `node --test web/tests`.
- [ ] Trang thử `_site/_test/` với graph và workbook giả: FIN nối tên → Mở cho Sales → Gửi thông báo; đổi sang tài khoản Sales giả: chỉ thấy dòng của mình, lưu, xung đột. Chụp ảnh vào `shots/`. Xoá `_site/` sau khi thử.
- [ ] Làm hỏng thử 3 chỗ (bỏ kiểm mã khách, bỏ kiểm xung đột, bỏ lọc quyền kế thừa) → phép thử phải đỏ.

### Task 7: Thử thật bằng tài khoản user
- [ ] Đọc W49 thật trên web (vai trò thấy hết), xem danh sách Sales; ghi thử lý do trong phiên không lưu.
- [ ] Phần ghi thật, cấp quyền, gửi Teams: hỏi user trước (đụng quyền và tin nhắn của người thật); Teams cần user thêm quyền `Chat.Create`, `ChatMessage.Send`.
