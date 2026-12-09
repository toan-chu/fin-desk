# SPEC — Sales ghi lý do trên web (FD-03)

User duyệt ngày 2026-12-09 ("Được đấy. Thử xem"). Phiếu: `handoff/20261209_FD-03_sales-ghi-ly-do-tren-web.md`.

## Vì sao

Hiện FIN gửi email cả bảng công nợ cho mọi Sales rồi gom lý do về. User muốn Sales tự vào web, thấy đúng khách của mình và gõ lý do thẳng vào báo cáo tuần; CEO, FIN và user thấy hết; mọi lần sửa có lịch sử.

## Mục tiêu, ngoài phạm vi, điều cấm

- Mục tiêu: một file Excel mỗi tuần; Sales chỉ gõ cột "Reason for late payment" ở dòng khách có tên mình; tuần mới nhất mở, tuần trước khoá; FIN bấm nút để mở quyền và gửi tin Teams riêng cho từng Sales.
- Ngoài phạm vi: đổi cách tính công nợ; giao diện thật theo mockup; chặn xem (lọc theo người chỉ để tiện đọc, user duyệt).
- Không được: ghi lý do vào dòng khách khác; ghi đè mù lý do người khác vừa lưu; gửi tin cho người không có tên trong sheet; đưa email nhân viên hay số liệu lên GitHub; dùng Power Automate hay máy chủ.

## Phương án đã cân nhắc

| Chỗ quyết | Đã chọn | Bỏ | Lý do |
|---|---|---|---|
| Thông báo | Web gửi tin Teams 1-1 bằng tài khoản người bấm (Graph `Chat.Create`, `ChatMessage.Send`) | Bot Workflows (là Power Automate, link webhook là bí mật, gắn với người tạo flow); nhóm chat chung; FIN tự dán link | User chọn không Power Automate; tin riêng cho thấy đúng số từng người |
| Ghi lý do | Graph Excel API ghi đúng một ô, trong phiên làm việc | Tải file về, sửa, tải lên đè | Ghi một ô không đè phần người khác vừa sửa, FIN mở file cùng lúc vẫn được |
| Lịch sử | Sheet `Reason History`, bảng `ReasonHistory` trong chính file + lịch sử phiên bản SharePoint | SharePoint List riêng | Một file duy nhất theo ý user; thêm dòng vào bảng Excel là thao tác nguyên tử |
| Nối tên Sales ↔ tài khoản | FIN chọn tài khoản từ danh bạ công ty một lần, lưu `master/_tool/salesmen.json` | Tự đoán theo tên | Tên trong báo cáo là họ tên tiếng Việt, tên tài khoản dạng "Leena | TRUSTANA": không đoán được |
| Khoá tuần trước | Thu quyền sửa của Sales trên file tuần trước khi phát hành tuần mới; web chỉ cho sửa tuần trong `current.json` | Chỉ khoá trên web | Khoá cả khi Sales mở file thẳng bằng Excel |

## Cách chạy

```
FIN chạy tuần (FD-02) ─► tab "Sales" trên web
   1. Web đọc sheet Receivables của tuần mới nhất (theo reports.json) → danh sách tên Salesman
   2. Tên chưa nối: FIN chọn tài khoản trong danh sách thả xuống (danh bạ công ty) hoặc "Bỏ qua — FIN ghi"
   3. "Mở cho Sales ghi lý do": cấp quyền sửa file tuần mới cho từng Sales (invite, không gửi email),
      thu quyền sửa của Sales trên file tuần trước, ghi debtor/current.json
   4. "Gửi thông báo": mỗi Sales một tin Teams riêng: tuần, số khách, số khách quá hạn, link vào web
Sales mở web ─► đọc debtor/current.json ─► mở báo cáo theo ID ─► chỉ hiện dòng khách có tên mình
   └─ gõ lý do, Lưu: kiểm mã khách ở dòng đó còn đúng, kiểm lý do trong file chưa bị người khác đổi,
      ghi ô "Reason for late payment", thêm một dòng vào bảng ReasonHistory
```

- Vai trò: ai đọc được `master/_tool/so-ghi.json` là người thấy hết (FIN, CEO, user, khi user đã khoá `master/`); còn lại là Sales.
- Dòng ghi hai tên Sales (phân cách bằng `,` `;` `/` `&`): cả hai người thấy và sửa được. Tên Sales ở dòng job con cũng tính cho dòng khách chứa nó.
- Chạy lại tuần (FD-02): `pipeline.py` chép sheet `Reason History` của báo cáo cũ sang báo cáo mới. Không đặt tên sheet là `History`: Excel giữ tên đó, Graph trả 400.
- Tin Teams viết theo ngôn ngữ đang chọn trên web của người bấm.

## Tệp trên SharePoint

- `debtor/current.json` (Sales đọc được): `week`, `report {id, name}`, `published`, `by`, `sales {upn: {name, id, salesmen[]}}`, `notified {upn: lúc gửi}`.
- `debtor/master/_tool/salesmen.json` (chỉ FIN): `names {tên trong báo cáo: {upn, id, name} | {skip: true}}`.

## Việc user làm (IT)

1. App `fin-desk`: thêm quyền Delegated `Chat.Create`, `ChatMessage.Send`, Grant admin consent.
2. Gỡ quyền đọc của nhóm Commercial ở `debtor/master/` và `debtor/raw/`.

## Để lại cho người làm

Cách chia mã JS, cách dựng phép thử, chữ trên giao diện; giả định kỹ thuật ghi vào AUDIT của phiếu.
