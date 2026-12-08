Mã: WR-16
Mạch: WR - báo cáo công nợ phải thu hằng tuần
Nối tiếp: WR-15
Người làm: claude
Người soát: user
Trạng thái: chờ-soát
Vòng: 2/2

## ĐỀ BÀI

Kỳ vọng của user:
(2026-11-17) "Thêm 1 nút test nhanh, bỏ [DONE] nhanh đc ko? Với 1 nút chạy thẳng task scheduler. Bé FIN hí hoáy test lại
file do xuất file sai mà bỏ từng chữ [DONE] tội quá." · "gộp vào dashboard hiện tại, thêm 1 tab mới cho FIN … nếu
dashboard.html ko có repo đằng sau thì tab đó ko hiện" · "giao diện thân thiện cho bé khỏi phải bấm file bat" · "Cho chọn
tuần đi, mặc định là các file (tuần gần nhất)" · "cho cơ chế trỏ vào repo trong máy, và đọc các file .bat trong đó" ·
"bỏ password" · "Cảnh báo -> FIN" (kỳ lệch: cảnh báo, không khoá) · "chạy ngay báo gì ko khi quên bỏ file vào?" · "Làm đi"

Mục tiêu: Tab "⚙ Vận hành" trong Credit Dashboard: chạy ngay, chạy lại tuần đã chọn (bỏ [DONE]), nút cho từng .bat của
repo, file input theo tuần (kỳ đọc trong file, cảnh báo xuất sai kỳ), nhật ký; chỉ hiện trên máy cài tool.

Ngoài phạm vi: các điều chỉnh khác user đang tổng hợp (17/11).

Kịch bản test (máy FIN, ~10 phút):
1. Đóng Excel. GitHub Desktop → Fetch → Pull. Task Scheduler → Bao cao cong no tuan → Run (một lần, để tool ghi
   `_tool\trang-thai.js` và đăng ký nút bấm).
2. Mở `Credit_Dashboard.html` ở thư mục gốc workspace bằng Chrome/Edge → thấy nút **⚙ Vận hành** góc trên → bấm.
   a. Lần quét gần nhất: "input không có file mới…" (nếu input không có file mới).
   b. Chọn tuần W46: bảng 6 file, cột Kỳ, trạng thái DONE.
3. Bấm **↻ Chạy lại tuần này** (W46) → trình duyệt hỏi "Mở Weekly debtor?" → Mở. Sau ~1 phút trang tự làm mới: báo cáo
   W46 `(chay lai …)` mới ở thư mục gốc, nhật ký có dòng "[Vận hành] Chạy lại kỳ đến 13/11/2026: bỏ [DONE] 6 file…".
4. Bấm **▶ Chạy ngay** khi input trống → "Lần quét gần nhất … input không có file mới".
5. Bấm nút **Sửa lịch chạy** → cửa sổ CMD của 3_Sua_lich_chay.bat mở ra (đóng lại là xong).
6. Copy riêng `Credit_Dashboard.html` ra Desktop, mở → KHÔNG có nút ⚙ Vận hành.
Tuyệt đối không được xảy ra: file của tuần khác bị bỏ [DONE]; file FIN vừa thả bị đè; tab hiện ở file gửi ra ngoài.

## TODO
- [x] `wr/vanhanh.py`: nhận dạng + gom file theo kỳ (cache), cảnh báo, trang-thai.js, đăng ký link HKCU
- [x] `runner.quet_thu_muc`: ghi kết quả mọi lần quét (trống / chưa đủ / chờ / ok / lỗi)
- [x] `tools/lenh.py`: chay-ngay, chay-lai (bỏ [DONE] / [LOI]), bat (chỉ .bat trong repo)
- [x] Dashboard `ops.js` + CSS + template; README; phép thử 6 mới
- [ ] Chạy kịch bản trên máy FIN (Windows: đăng ký link, schtasks /run, os.startfile chưa thử được trong máy ảo Linux)

## AUDIT
Bằng chứng:
```
$ python3 -B -m pytest -p no:cacheprovider --no-header
106 passed, 20 skipped
làm hỏng: bỏ kiểm "file mới cùng tên" → test_chay_lai… FAILED · bỏ cảnh báo kỳ sau hôm nay → test_ky_lech… FAILED
gom_tuan trên 6 file W46 thật (máy ảo): nhóm "⚠ Kỳ sai · 07/11 → 30/11/2026" — "Kỳ đến 30/11/2026 — sau hôm nay…",
  "TH phải thu đến 30/11/2026 nhưng TH phải trả đến 13/11/2026 — xuất lại cho cùng kỳ" · nhóm "W46 · 07/11 → 13/11/2026":
  thiếu TH/CT phải thu · SMS, Bán hàng, Sổ chi tiết vào W46 theo mã tuần trong tên · 1,9 giây (lần sau có cache)
Chromium headless (workspace giả): nút ⚙ Vận hành hiện, links weeklydebtor://chay-ngay, …/bat?ten=…, chọn tuần W46 có
  "↻ Chạy lại tuần này"; quay về #tong-quan: tab ẩn, khung nạp file hiện lại · dashboard ngoài workspace: nút ẩn
```
Giả định kỹ thuật:
[GIẢ ĐỊNH KỸ THUẬT] Nút bấm = link weeklydebtor:// đăng ký ở HKCU\Software\Classes (không cần admin), gọi pythonw tools/lenh.py "%1"; tool tự đăng ký / sửa đường dẫn mỗi lần chạy nền.
Vì sao chọn: trang file:// trong Chrome/Edge không chạy được .bat hay đổi tên file; user chọn "trỏ vào repo trong máy".
Sai thì làm lại: `vanhanh.dang_ky_link`, `tools/lenh.py`; gỡ: xoá khoá HKCU\Software\Classes\weeklydebtor.

[GIẢ ĐỊNH KỸ THUẬT] File không ghi kỳ (Bán hàng, Sổ chi tiết, SMS) vào tuần theo mã "YYYY_Wnn" trong tên, không có thì theo giờ xuất gần nhất (≤ 3 ngày).
Vì sao chọn: FIN đặt tên 2026_W46_…; các file này không có ngày kỳ bên trong.
Sai thì làm lại: `vanhanh.gom_tuan` (phần khong_ky).

Rủi ro: trang web lạ cũng gọi được weeklydebtor:// (trình duyệt luôn hỏi trước); lệnh chỉ đổi tên file input / chạy tool /
mở .bat có sẵn trong repo — không xoá, không chạy gì ngoài repo.

Vòng 2 (18/11) — lỗi trên máy FIN: "Chạy lại W46" bỏ [DONE] cả 4 file W45 (CT phải thu, Bán hàng, Sổ CT, SMS).
Nguyên nhân: CT phải thu W45 và W46 đều xuất tới 30/11 → CT W45 xếp vào nhóm W46 (kỳ gần nhất trước 30/11); Bán hàng / Sổ
CT / SMS W45 ghép theo mã "W45" của chính file CT đó → cả nhóm W46. Sửa `vanhanh.gom_tuan`: mã tuần chỉ lấy từ TH phải thu
/ phải trả; CT và file không ghi kỳ theo mã tuần trước, không cho vào nhóm mang mã tuần khác; `file_cua_tuan` bỏ qua file
mang mã tuần khác (chặn thêm). Thêm lệnh / nút "✓ Đánh dấu đã chạy" (weeklydebtor://danh-dau-done) — gắn lại [DONE] cho
file "Chờ chạy" của tuần đã có báo cáo, không chạy tool.
```
test_chay_lai_khong_dung_file_tuan_khac_loi_fin_18_11: bản cũ → assert {'W45','W46'} == {'W46'} FAILED · bản mới passed
pytest: 109 passed, 20 skipped
```

## HISTORY
### 2026-11-17 (vòng 1)
Làm theo lệnh user. Chờ user commit + chạy kịch bản trên máy FIN.
Failure: không
Báo lỗi giả: không
Lessons: không
-- claude - 2026-11-17 14:40 UTC+7
