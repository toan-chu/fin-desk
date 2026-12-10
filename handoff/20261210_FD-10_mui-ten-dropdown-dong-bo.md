Mã: FD-10
Mạch: FD - Fin Desk trên web
Nối tiếp: FD-05
Người làm: claude
Người soát: codex
Trạng thái: chờ-soát
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user:
"Các mũi tên dropdown vài nơi đang ko đồng bộ. Bảng mapping sales thì quay lên xún, còn ở mấy chỗ khác thì ko."
Mục tiêu:
Mọi ô chọn trên web (ô tài khoản và quản lý ở tab Phân quyền, ô chọn Sales ở Lý do Sales, ô chọn tuần, ô lọc của Credit Dashboard) có cùng một kiểu mũi tên.
Ngoài phạm vi:
Không đổi cách chọn hay danh sách trong các ô.
Kế thừa:
FD-04: giao diện theo Control Tower, mũi tên ô chọn tự vẽ màu thương hiệu.
FD-05: ô tài khoản ở tab Phân quyền là ô gõ có danh sách tự vẽ.
Kịch bản test:
1. Bấm mở ô tài khoản ở tab Phân quyền, ô chọn Sales ở Lý do Sales (màn hẹp), ô chọn tuần, ô lọc: mũi tên ở mọi ô giữ nguyên chiều chỉ xuống.
2. Không ô nào mất mũi tên hay bị chữ đè lên mũi tên ở 1280, 1440, 375.
Tuyệt đối không: một ô xoay còn ô khác đứng yên.

## TODO
- [x] Bỏ hai luật xoay mũi tên khi mở (ô tự vẽ có `aria-expanded`, ô chọn Sales dạng `details`) trong `web/app/desk.css`
- [x] Chạy lại `desk_browser.py` (kiểm chữ bị cắt ở mọi ô chọn, 3 khổ, 2 thứ tiếng)

## AUDIT
Báo cáo của người làm:
Đã làm: hai luật CSS làm mũi tên xoay ngược khi ô tự vẽ đang mở đã bị xoá; mọi ô chọn dùng chung luật `.select-wrap::after` (mũi tên chỉ xuống, đứng yên). Nguyên nhân lệch: ô chọn của trình duyệt (tuần, bộ lọc) không báo lúc đang mở nên không xoay được, còn ô tự vẽ (Phân quyền, chọn Sales) thì xoay.
File đổi: `web/app/desk.css`.
Lệnh và kết quả (máy user, 2026-12-10):
```
grep -n "rotate(225deg)" web/app/desk.css   → (không còn dòng nào)
python -B web/tests/desk_browser.py         → exit 0; PASS … in both languages (vi/en × 1280, 1440, 375)
```
Ảnh: `shots/20261209_FD-11_01_gui-thu-vi.png` có ô chọn người thử với mũi tên mới (ảnh chung với FD-11).
Lệch so với đề bài: không.
Câu hỏi còn treo cho user: không.
Giả định kỹ thuật:
[GIẢ ĐỊNH KỸ THUẬT] Đồng bộ bằng cách cho mọi mũi tên đứng yên, không phải cho mọi mũi tên cùng xoay
Vì sao chọn: ô chọn của trình duyệt không báo trạng thái mở một cách tin được trên mọi trình duyệt, nên chỉ kiểu đứng yên mới giống nhau ở mọi nơi
Sai thì làm lại: thêm lại luật xoay cho ô tự vẽ và tìm cách xoay riêng cho ô chọn của trình duyệt trong `desk.css`
Soát:
Kết quả:

## HISTORY
### 2026-12-10
Failure: không.
Báo lỗi giả: không
Lessons: (chưa có)
-- claude - 2026-12-10 12:36 UTC+7
