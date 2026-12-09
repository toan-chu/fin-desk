# SPEC — Dashboard trong web, thông báo qua Teams và Outlook, phân quyền (FD-05, FD-06, FD-07)

Viết 09/12/2026 theo lời user trong chat cùng ngày. Đây là bản chốt để làm; chỗ agent tự quyết có ghi rõ.

## Lời user (chép nguyên)

- "Tôi cần bổ sung thêm chức năng gửi ra qua outlook của renaa (người bấm). file credit dashboard sử dụng nó -> cải tiến lại để show inweb cho CEO, FIN và tôi. Còn phía view của sales thì xem dashboard kiểu khác."
- Gửi cho ai: "Cả team và outlook lun. Có điều outlook sẽ cc thêm 1 vài đối tượng đc chọn."
- Sales xem được file gốc: "A đi, Sales ko tự mò ra đc file gốc đâu. Even mò đc cũng chả sao. web lọc là đc"
- CC: "CC Manager & head fin, cái này có hệ thống phân quyền nhé"
- Sales xem gì: "Xem total view các thứ, nợ của ai lâu, sắp đến hạn."
- "ko thể để FIN mỗi lần đều phải mapping sales như ảnh. Đang default mở ở (lý do), cần default ở chạy tuần."
- "Làm hết đi, ko cần đợi tôi."

## Các tab

```
Người thấy hết (FIN, CEO, user):  [Chạy tuần] [Tổng quan] [Lý do Sales] [Phân quyền]   mở vào: Chạy tuần
Sales:                            [Tổng quan] [Lý do trễ hạn]                            mở vào: Tổng quan
```

Mở trang luôn vào tab mặc định của vai, không nhớ tab bấm lần trước.

## Phân quyền (FD-05) — `master/_tool/team.json`, chỉ người thấy hết đọc và sửa

```
Phân quyền
├─ Tên Sales trên báo cáo ↔ tài khoản      (bảng nối tên cũ, chuyển từ tab Lý do Sales sang đây)
│    gợi ý tự động: tên có ≥ 2 chữ, mọi chữ khớp tên hiển thị hoặc email trong danh bạ (bỏ dấu) → đề xuất, FIN bấm "Dùng gợi ý"
├─ Head FIN                                 CC mọi thư gửi Sales
├─ Quản lý của từng Sales                   CC thư của Sales đó
└─ Nhận thư tổng hợp (CEO…)                 nhận thư số chính của tuần + link tab Tổng quan
```

Bảng nối tên lưu một lần, dùng lại mọi tuần; tuần sau chỉ phải nối tên mới. Tab Lý do Sales bước ① chỉ còn trạng thái
("✓ 11/11" hoặc "Còn 2 tên mới chưa nối" + nút sang Phân quyền).

## Thông báo (FD-05) — bước ③ "Gửi thông báo"

```
Mỗi Sales:  tin Teams 1-1 (như cũ)  +  thư Outlook từ hộp thư người bấm
            To: Sales · CC: quản lý của Sales đó + Head FIN (bỏ trùng, bỏ người bấm)
            nội dung: số khách, quá hạn, khách cần lý do (10 khách quá hạn lớn nhất chưa có lý do), link web
Nhận thư tổng hợp:  một thư, To: danh sách đó · CC: Head FIN
            nội dung: tổng phải thu, quá hạn, nợ xấu, thu trong tuần (so tuần trước), 5 khách quá hạn lớn nhất, link web
```

- Trước khi gửi bất cứ gì, xin quyền Teams và quyền gửi thư; thiếu quyền nào thì dừng, chưa gửi tin nào, báo rõ quyền thiếu.
- `current.json` ghi thêm `mailed` (từng Sales) và `leadersMailed`; mở lại tuần khác thì xoá như `notified`.
- Trước khi bấm gửi, bước ③ cho xem: mỗi Sales gửi tới ai, CC ai; xem được một thư mẫu.
- App Entra cần thêm quyền Delegated `Mail.Send` (user cấp như lần Teams).

## Tổng quan cho người thấy hết (FD-06)

Đọc báo cáo tuần trên SharePoint bằng Graph Excel API (Excel tự tính công thức), không phải thả file.
Chọn tuần từ `reports.json`, mặc định tuần mới nhất. Số tiền lấy từ báo cáo; nhóm rủi ro tính lại theo lý do mới nhất,
cùng luật dashboard cũ (`web/debtor/charts.js`, chuyển sang `web/app/credit-model.js`).

```
[Tổng quan] [Khách hàng] [Sales] [Rủi ro] [Phải trả & dòng tiền]      ← thanh chuyển sát nội dung
Tổng quan: câu tóm tắt · 8 ô số (so tuần trước, đường nhỏ theo tuần) · tuổi nợ · xu hướng · quá hạn nhiều nhất · theo Sales
Khách hàng: lọc (tìm, Sales, nhóm, tuổi nợ, đếm dòng, xoá lọc) · bảng · bấm một khách mở chi tiết ngay dưới dòng
Sales: bảng theo Sales (phụ trách, quá hạn, nợ xấu, khách thiếu lý do) · bấm một Sales lọc tab Khách hàng
Rủi ro: số khách và tiền theo nhóm · khách nợ xấu kèm lý do, việc cần làm · cảnh báo hợp đồng
Phải trả & dòng tiền: vendor còn nợ, đã trả tuần này · khách trả trong tuần · dòng tiền ròng
```

## Tổng quan cho Sales (FD-07)

Báo cáo của tuần đang mở (`current.json`), chỉ khách có tên Sales đó (cùng cách lọc của tab Lý do).

```
4 ô số: tổng nợ khách của bạn · quá hạn · sắp đến hạn 14 ngày · khách cần lý do  [Ghi lý do cho N khách]
Tuổi nợ của bạn (thanh chồng)
Nợ lâu nhất: 10 khách theo số ngày quá hạn lớn nhất
Sắp đến hạn: hoá đơn có hạn trong 14 ngày sau ngày chốt báo cáo
```

## Ngoài phạm vi

- Không tách file theo Sales; Sales có quyền sửa cả file tuần đang mở (user chấp nhận).
- Quản lý không phải FIN vẫn chỉ thấy phần Sales của chính họ trên web; thư CC đã có số của Sales đó.
- Không xoá dashboard cũ `web/debtor/` trong đợt này.

## Agent tự quyết

- Sắp đến hạn = hạn hoá đơn trong 14 ngày sau ngày chốt báo cáo (báo cáo chốt thứ Sáu, Sales xem tuần sau).
- Tổng quan của Sales tính đủ cả khách khi khách có nhiều Sales (cùng tập khách với tab Lý do).
- Thư viết theo ngôn ngữ người bấm đang chọn, như tin Teams.
