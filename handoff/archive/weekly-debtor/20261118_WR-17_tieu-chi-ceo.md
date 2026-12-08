Mã: WR-17
Mạch: WR - báo cáo công nợ phải thu hằng tuần
Nối tiếp: WR-15
Người làm: claude
Người soát: user
Trạng thái: chờ-soát
Vòng: 1/2

## ĐỀ BÀI

Kỳ vọng của user:
(2026-11-17) Head FIN: "cái dòng tiền nó đang chạy ko đúng số liệu, thay vì nó lấy số liệu … là cột bank thì lại chạy cột
tổng". Họp FIN + CEO: "Chỉnh lại các tiêu chí phân loại rủi ro nợ có hiển thị công thức, bám sát các tiêu chí như mail của
anh CEO" — mail: 1. Overdue ≥ X (X = MIN(25% lãi gộp/tháng quý gần nhất, khách thấp nhất trong top 15% quá hạn)) · 2. Total
> credit limit (HĐ; chưa có thì billing TB 6 tháng × số tháng điều khoản × 1,3) · 3. Chưa có hợp đồng, hoặc khách mới có
nợ ≥ Y, Y = ½ X. "giờ bỏ cột màu có chữ Tím, vàng... mà quét ngang các rows". User: "ở AR risk vẫn còn để cái N, chứ ko
phải chỉ X & Y nên CEO bắt lỗi". (2026-11-18) Head FIN: "(A) điều kiện ≥ Y áp cho cả hai vế" · "(A) tông nhạt".

Mục tiêu: Đúng 3 tiêu chí mail CEO, hiện công thức trong báo cáo, AR Risk tô cả hàng tông nhạt, dòng tiền dashboard theo Bank.

Giả định (câu "có giữ luật ngoài mail CEO" chưa có trả lời): bỏ nâng thẳng Đỏ theo lý do + "Không nâng hạng màu" (bám sát
mail); GIỮ "khách trong hạn giữ Trắng, ghi THEO DÕI" (quyết định Head FIN 12/11 về cách tô, không phải tiêu chí).
Khách mới = nhóm khách "Mới" (hoá đơn đầu trong 6 tháng) như file tiêu chí FIN 05/11.

Kịch bản test (máy FIN, ~10 phút):
1. Đóng Excel (nhất là file credit term). Pull. Dashboard → ⚙ Vận hành → chọn W46 → ↻ Chạy lại tuần này (hoặc bỏ
   [DONE] + Run).
2. Nhật ký: "Đã nâng SAMPLE_credit_term_khach.xlsx lên mẫu mới (đổi: bỏ Y, N ở sheet Tham số…, bỏ cột Không nâng hạng màu)".
   File credit term: sheet Tham số còn lãi gộp, tỷ lệ, buffer, số tháng — số lãi gộp đã nhập vẫn còn.
3. Báo cáo mới: sheet Tham số — bấm ô "X áp dụng", "Y = X / 2" thấy công thức. Sheet Đánh giá — T1/T2/T3/KẾT QUẢ là công
   thức. AR Risk: không còn N, không còn cột chữ màu; cả hàng tô nhạt theo Final level.
4. Thử: sheet Đánh giá, xoá ô "Khách mới" của một khách Cam chỉ vì T3 → AR Risk hàng đó về Vàng ngay.
5. Dashboard → Dòng tiền → Khách trả nhiều nhất: số = cột Bank của sheet Cash Flow.
Tuyệt đối không được xảy ra: ô #VALUE/#NAME/#REF; tổng phải thu đổi; mất số lãi gộp / hạn mức trong file credit term.

## TODO
- [x] Luật 3 tiêu chí (tindung.danh_gia_mau5), bỏ N / nâng thẳng / không nâng hạng
- [x] Báo cáo: Tham số, Đánh giá, AR Risk dùng công thức; AR Risk tô cả hàng tông nhạt
- [x] File credit term tự dọn Y, N, cột Không nâng hạng màu (giữ số FIN)
- [x] Dashboard: dòng tiền theo Bank; mức màu tính từ sheet Đánh giá
- [x] Phép thử 108 đạt; làm hỏng 4 lần đều đỏ; W44 thật Excel = Python = dashboard
- [ ] User commit + chạy kịch bản trên máy FIN

## AUDIT
```
$ python3 -B -m pytest -p no:cacheprovider --no-header
108 passed, 20 skipped
làm hỏng: chưa có HĐ không cần ≥ Y → test_ba_tieu_chi_ceo FAILED · Excel: khách trong hạn cũng +1 → test_cong_thuc… FAILED
          Y = 50tr thay vì X/2 → FAILED · bỏ ghi hệ số 0 → test_thanh_toan_ngay… FAILED
W44 thật (máy ảo, lãi gộp Q3 từ file Head FIN), LibreOffice tính lại:
  lỗi 0 · Excel [Trắng 16, Vàng 4, Cam 16, Đỏ 5, Tím 14] = Python (Summary) · theo dõi 8 · nâng hạng 31/55
  X1 974.625.749 · X2 227.689.408 · X 227.689.408 · Y 113.844.704 · T1 6 · T2 23 · T3 7 (đếm cả khách trong hạn)
  file credit term: "đổi: bỏ Y, N ở sheet Tham số…, bỏ cột Không nâng hạng màu", lãi gộp giữ nguyên
dashboard headless: mức màu 55/55 khách = Excel · Khách trả nhiều nhất: AIRSPACE 622 tr (Bank 622.123.333, Total 625,5 tr)
```
Tự soi được: hệ số term 0 ("thanh toán ngay") bị hàm bảng ghi thành ô trống → Excel bỏ T2, Python tính → lệch 13 khách.
Đã sửa (ghi số 0 thật) + phép thử.

Giả định kỹ thuật:
[GIẢ ĐỊNH KỸ THUẬT] Số liệu đầu vào ở sheet Đánh giá (dư nợ, quá hạn, billing BQ, hạn mức HĐ, hệ số term, chưa có HĐ, khách mới, mức gốc) là GIÁ TRỊ tool ghi; mọi phép tính sau đó là công thức.
Vì sao chọn: billing / mức gốc tính từ hàng nghìn bút toán Misa, không viết thành công thức Excel được; CEO cần thấy cách ra X, Y, hạn mức, T1–T3.
Sai thì làm lại: `ghifull.ghi_danh_gia`.

## HISTORY
### 2026-11-18 (vòng 1)
Làm theo trả lời Head FIN. Chờ user commit + chạy kịch bản trên máy FIN.
Failure: không
Báo lỗi giả: không
Lessons: hàm bang() để trống ô số 0 — ô đầu vào của công thức phải ghi lại giá trị thật sau bang().
-- claude - 2026-11-18 11:40 UTC+7
