# NOTE — Thử chạy weekly_debtor trong Pyodide (2026-12-08, claude)

Mục đích: kiểm tra code Python của Weekly Debtor chạy được trong trình duyệt mà không phải sửa, trước khi chốt hướng "FIN bấm nút, Python chạy trong trình duyệt".

Cách làm: chạy toàn bộ phép thử của repo `weekly-debtor` (commit d1c8004) hai lần trên cùng máy ảo Linux của claude: một lần bằng Python 3 thường, một lần bằng Pyodide 0.27.8 chạy trong Node 22 (cùng lõi với Pyodide trong trình duyệt). Bỏ ra 3 phép thử chỉ có nghĩa trên Windows (file `.bat`, dashboard chép vào workspace).

| | Python thường | Pyodide |
|---|---|---|
| Số phép thử | 126 | 126 |
| Đạt | 106 | 104 |
| Bỏ qua | 20 | 22 |
| Hỏng | 0 | 0 |
| Thời gian | 49 giây | 85 giây |

Hai phép thử bỏ qua thêm trong Pyodide là `test_wr17::test_thanh_toan_ngay_he_so_0_van_tinh_t2` và `test_wr17::test_cong_thuc_excel_khop_python_va_doi_theo_o_nhap`: cả hai cần LibreOffice để tính lại công thức Excel, không liên quan tới việc chạy trên web.

Kết luận: logic tính chạy trong Pyodide không cần sửa. Chưa đo trong trình duyệt thật với file MISA thật; đo ở phiếu dựng trang chạy báo cáo. `[RUNTIME UNVERIFIED]` cho trình duyệt thật.

Cập nhật cùng ngày sau khi bỏ vỏ Windows (bộ phép thử còn 128 bài, không bỏ bài nào khi chạy): Python thường 108 đạt, 20 bỏ qua; Pyodide 106 đạt, 22 bỏ qua; 0 hỏng.

Cách chạy lại: `cd tools/pyodide-check && npm install && npm test`.
