# SPEC — Giao diện Fin Desk (FD-04)

FIN cần biết tuần đã chạy, đã mở, đã gửi và từng Sales còn thiếu bao nhiêu lý do. Sales cần thấy ngay khách của mình cần ghi và còn bao nhiêu khách. CEO và user cần đối chiếu số quá hạn, lý do và người phụ trách. Khách cần lý do là khách có số quá hạn lớn hơn 0 và lý do tuần này còn trống. Cách đếm này chờ xác nhận.

Mượn đầu trang và bộ chuyển ngôn ngữ từ Header, thẻ tiến trình và bốn vạch tải từ Components, nút và bảng từ BangLo, ô chọn từ Dropdown, luồng thẻ một cột từ PBangLo và Phone. Màu, kiểu chữ và kích thước theo đề bài FD-04, với font tự phục vụ từ `web/debtor/`. Tên khách, tên tài khoản và lý do giữ nguyên khi đổi ngôn ngữ.

## Bố cục và tương tác

```text
TRUSTANA  Fin Desk                           [Tên] [Vai trò] [VI|EN] [Đăng xuất]
[ Chạy tuần | Lý do Sales ]   Hướng dẫn liên hệ giữa hai tab

FIN · Lý do Sales
+ W49 · Báo cáo tuần -----------------------------------------------------------+
| 1 Nối tên [11/11 ✓] [Sửa] | 2 Mở [✓ 09/12 14:05] | 3 Teams [Gửi]             |
+-------------------------------------------------------------------------------+
+ Theo Sales ----+  + [Tìm khách, mã] [Cần lý do|Tất cả|Đã có] [12/67] [Xoá lọc] +
| Tất cả   41/58 |  | Khách                  Quá hạn           Lý do            |
| Lan      12/17 |  | Công ty A              120.000.000       Tuần trước: ...  |
| Minh       4/10 |  | C001 · Lan             Tổng 300.000.000  [        ] [Lưu] |
+----------------+  + Đầu bảng dính, hàng cuộn tới chân màn hình ----------------+

Mở nối tên, chưa nối xếp đầu        Đóng sau khi lưu đủ
[Tên] [Tìm trong danh bạ      v]    [11/11 ✓] [Sửa]
      [Bỏ qua (không phải Sales)]
      [Tên tài khoản, email    ]
      [Lưu bảng nối tên]            2 [Mở] mờ · Còn 2 tên chưa nối
                                    3 [Gửi] mờ · Chưa mở cho Sales
Sau khi gửi: 3 [Đã gửi 9/10 · 14:07] [Gửi lại]
             [Tên tài khoản: lý do lỗi]
Xác nhận:   [Gửi lại cho 10 người?] [Gửi lại] [Thôi]

Sales · điện thoại
TRUSTANA  Fin Desk   [VI|EN]
[Tên] [Sales]  [Đăng xuất]
Lý do trễ hạn · W49
Còn 3/7 khách cần lý do
======------
[Cần lý do|Tất cả] [Tải lại]
[Tìm khách, mã] [3/7]
+ Công ty A           C001 +
| Quá hạn    120.000.000   |
| Tổng nợ    300.000.000   |
| Tuần trước: Chờ chứng từ |
| [ Ô gõ lý do, 3 dòng  ]  |
| [        Lưu          ]  |
| ✓ Đã lưu 14:05           |
+--------------------------+

Chạy tuần · FIN
[Chạy tuần | Lý do Sales]   Chạy xong, sang Lý do Sales để mở tuần.
[Thư mục SharePoint (danh sách, tải lại)] [Chạy tuần mới (cam), chạy lại]
[Tiến trình]                              [Kết quả, liên kết báo cáo]
```

Sales trên máy tính dùng cùng bảng và cùng ô biên tập như FIN, bỏ thẻ tiến trình và cột Theo Sales. Dưới 1100px bộ lọc Theo Sales chuyển vào thanh lọc. Điện thoại dùng chính các dòng đó dưới dạng thẻ. Rê dòng làm sáng nền, rê nút nâng 1px. Nút đã bấm giữ kết quả ở đúng bước hay dòng. Trang không có vùng sáng liên kết cần ghim.

## Trạng thái

```text
Dòng mặc định   [Ô trống        ] [Lưu mờ]  [Chưa có lý do · hổ phách]
Đang gõ         [Chữ · viền tím  ] [Lưu]     [Chưa lưu]
Đang lưu        [Chữ · khoá ô    ] [◌]       [Đang lưu]
Đã lưu          [Chữ            ] [Lưu mờ]  [✓ Đã lưu 14:05 · xanh]
Xung đột        [Chữ vẫn ở ô     ] [Lưu đè]  [Đỏ nhạt: lý do trong file]
Tuần khoá       [Chữ · chỉ đọc   ]           [Đã khoá · xám]
Lỗi dòng        [Chữ vẫn ở ô     ] [Lưu]     [Đỏ: thiếu quyền / không còn dòng]

Đang tải        [▂ ▄ ▃ ▂] Đang đọc báo cáo tuần…
Không có tuần   [Chưa có tuần mở cho Sales.]
Không có khách  [Chưa có khách nào trong báo cáo dành cho bạn.]
Lọc rỗng        [Không có khách nào khớp bộ lọc.] [Xoá lọc]
Đủ lý do        [✓ Đã đủ lý do · xanh] [Chuyển Tất cả để xem]
Lỗi chung       [#fatal-box · lỗi cụ thể, mọi vai đều thấy]
```

Xếp khách chưa có lý do lên đầu, sau đó theo số quá hạn giảm dần khi tải hoặc đổi lọc. Khi lưu, chỉ cập nhật trạng thái dòng và số đếm. Dòng giữ vị trí đến khi đổi lọc hoặc tải lại. Bản nháp giữ khi lọc, đổi ngôn ngữ và lưu dòng khác trong cùng báo cáo. Tuần mới mở không nhận bản nháp của tuần cũ.
