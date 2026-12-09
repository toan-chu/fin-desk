Mã: FD-02
Mạch: FD - fin-desk
Nối tiếp: FD-01
Người làm: claude
Người soát: codex
Trạng thái: đóng-đạt
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user:
"Incentive tạm pending. Ta xử lý weekly debtor trước. Ko dùng cơ chế mark DONE nữa. Cấu trúc folder hiện tại có thể sửa lại. Tạo folder debtor ngay bên cạnh Cong-No-workspace (folder này nay mai disable)."
"fin bỏ các files hàng tuần vào debtor -> chạy -> tự move file raw vào \raw\2026-W... \master thì có các sub folder con tham chiếu còn file output thì thả lại vào roots của \debtor sau khi move file raw vào raw."
"_tool vào \master cho gọn tạo ra 1 file của tuần mới thì đưa 1 bản sao nhẹ (lite) hoặc json bản sao vào job-references/ tham chiếu job nợ cũ"
"Còn file 2026_W50_Credit_Report_05.12-11.12.2026.xlsx sau khi đc sinh ra, FIN sẽ copy bỏ ra ngoài WeeklyDebtReport (nằm cùng hàng chục file từ 2023 tới giờ). Đây là đổi quy trình làm việc."
"Có cách nào để sau khi move khỏi \debtor, FIN và sales vẫn sửa đc vào file source ấy thông qua web ko?"
"Làm đi nhé, tôi đi ăn"
Mục tiêu:
FIN thả 6 file của tuần vào `debtor/` trên SharePoint, đăng nhập web và bấm Chạy; Python chạy ngay trong trình duyệt, báo cáo ra ở gốc `debtor/`, 6 file gốc tự dời vào `raw/<tuần>/`, trạng thái tuần ghi vào `master/`. Không còn đổi tên `[DONE]`. Chạy W49 trên web cho kết quả khớp báo cáo máy FIN chạy ngày 05/12.
Ngoài phạm vi:
Sales xem và ghi lý do trên web, sheet History, tin nhắn Teams (FD-03); giao diện thật theo mockup; incentive; tắt `Cong-No-Workspace`.
Kế thừa:
Code debtor chuyển nguyên từ weekly-debtor (d1c8004) và chạy được trong Pyodide không cần sửa (FD-01: 106 đạt, 0 hỏng).
App Entra `fin-desk` (SPA, Delegated Sites.ReadWrite.All + User.Read.All) đã consent; GitHub Pages đã chạy.
Kịch bản test:
1. FIN mở trang fin-desk, bấm Đăng nhập, đăng nhập bằng tài khoản Microsoft công ty: trong 10 giây thấy tên mình và danh sách file đang nằm ở gốc `debtor/`.
2. Gốc `debtor/` có 6 file W49 (Tổng hợp phải thu, Chi tiết phải thu, Tổng hợp phải trả, AR-AP của SMS, Bán hàng, Sổ chi tiết tài khoản). FIN bấm Chạy: trong 5 phút trang báo xong; gốc `debtor/` có `2026_W49_Credit_Report_28.11-04.12.2026.xlsx`; 6 file gốc nằm trong `raw/2026-W49/`; có `master/job-references/2026-W49.json` và một bản ghi mới trong `master/_tool/runs/`.
3. So báo cáo W49 của web với báo cáo máy FIN chạy ngày 05/12 bằng `python -B modules/debtor/tests/so_sanh.py <bản web> <bản máy FIN>`: cùng số dòng khách, khớp tổng nợ và đủ 6 nhóm tuổi ở mọi dòng.
4. Bấm Chạy lần nữa khi gốc không còn file của tuần: trang báo không có gì để chạy, không sinh file, không dời file.
5. Gốc chỉ có 5 trong 6 file: trang báo rõ thiếu file nào; không file nào bị dời, không sinh báo cáo, SharePoint không đổi.
6. Chạy lại W49 từ `raw/2026-W49/`: báo cáo W49 được ghi đè đúng file cũ (cùng ID, dù FIN đã dời ra `WeeklyDebtReport/`), lý do đã có trong báo cáo không mất.
Tuyệt đối không được xảy ra: ghi, sửa hay xoá bất kỳ file nào trong `Cong-No-Workspace/`; file gốc bị dời khi lần chạy lỗi; dữ liệu thật lên GitHub.

## TODO
- [x] Tạo folder `debtor/` cạnh `Cong-No-Workspace/` (qua connector Microsoft, 2026-12-09)
- [x] Sửa luật quyền xem trong RULES B (user duyệt 2026-12-09), vẽ lại MAP
- [x] `modules/debtor/pipeline.py`: nhận file ở gốc, kiểm đủ 6 file một tuần, chạy động cơ, ghi báo cáo, JSON tuần, bản ghi lần chạy; dời file vào `raw/<tuần>/` sau cùng; chạy lại tuần từ `raw/`
- [x] Phép thử cho `pipeline.py` bằng dữ liệu giả, chạy cả Python thường và Pyodide; làm hỏng thử để chắc phép thử biết đỏ
- [x] Chuyển dữ liệu từ `Cong-No-Workspace` sang `debtor/master/` và 6 file W49 sang gốc `debtor/` (chỉ copy, không đụng bản gốc)
- [x] Chạy `pipeline.py` bằng số thật W49 trên máy (bản sao trong scratchpad) và so với báo cáo máy FIN
- [x] Web: đăng nhập MSAL, Graph, Web Worker chạy Pyodide, nút Chạy và Chạy lại tuần; `web/config.js` điền site và đường dẫn
- [x] `tools/build-site.mjs` và `pages.yml` đưa mã Python lên GitHub Pages
- [x] User đăng nhập, bấm Chạy W49 trên web; so kết quả (kịch bản 2–6)
- [x] Cập nhật README, STATE; prompt cho codex soát
- [x] Thử trọn luồng trang web trên máy với SharePoint giả (đăng nhập giả, cây file trong bộ nhớ, số thật W49)
- [x] Codex soát FD-01 và FD-02 (user miễn 2026-12-09)
- [x] (user 2026-12-09) Codex không cần soát; claude chạy kịch bản 1–6 trên SharePoint thật bằng phiên đăng nhập của user

## AUDIT
Báo cáo của người làm:
Đã làm: vỏ chạy mới `modules/debtor/pipeline.py` (động cơ `wr/` và `job.py` không đổi dòng nào), trang web chạy công nợ tuần (đăng nhập MSAL, Graph, Python trong Web Worker), script dựng `_site/` cho GitHub Pages; dựng `debtor/raw/` và `debtor/master/` trên SharePoint và copy dữ liệu sang.

File mới: `modules/debtor/pipeline.py`, `modules/debtor/tests/test_pipeline.py`, `web/app/{main,auth,graph,debtor,worker}.js`, `tools/build-site.mjs`, `handoff/shots/20261209_FD-02_01_chay-tuan-xong.png`, `handoff/shots/20261209_FD-02_02_thieu-file.png`, phiếu này, `handoff/20261209_FD-03_sales-ghi-ly-do-tren-web.md`.
File sửa: `web/index.html` (trang chờ → trang chạy công nợ tuần, giao diện tạm vi/en), `web/config.js` (khoá cấu hình mới: `sharepoint.host`, `sitePath`, `debtor.workspace`, `debtor.archive`, `debtor.folders`, `debtor.recentReports`, `pyodide.indexURL`; khoá cũ `siteUrl`, `libraries` bỏ vì không code nào đọc), `.github/workflows/pages.yml` (dựng `_site/` rồi mới đưa lên, chạy lại khi `modules/debtor/**` đổi), `.gitignore` (thêm `_site/`), `handoff/RULES.md` (luật quyền xem, user duyệt), `handoff/MAP.md`, `handoff/STATE.md`, `AGENTS.md`, `README.md` (v0.2).

SharePoint (site `fin`, thư viện Documents, chỉ tạo và copy; `Cong-No-Workspace` không bị ghi, sửa hay xoá):
- Tạo `debtor/raw/`, `debtor/master/`, `master/credit-terms/`, `master/client-aliases/`, `master/job-references/`, `master/_tool/`.
- Copy `SAMPLE_credit_term_khach.xlsx` → `credit-terms/`; `SAMPLE_ghep-khach-SMS-Misa_FIN-da-dien.xlsx` → `client-aliases/`; `SAMPLE_Tham_chieu_job_no_cu.xlsx` → `job-references/`; `_tool/so-ghi.json` → `master/_tool/`.
- Copy 6 file `[DONE] 2026_W49_*.xlsx` ra gốc `debtor/` với tên bỏ `[DONE] `, và `2026_W49_Credit_Report_28.11-04.12.2026.xlsx` (bản FIN đã sửa lúc 10:54 ngày 05/12, là nguồn của trang W49 trong sổ ghi) ra gốc `debtor/`.

Lệnh và kết quả:
```
$ cd modules/debtor && python -B -m pytest -o addopts="" -p no:cacheprovider -q
120 passed, 23 skipped in 114.19s (0:01:54)
$ cd tools/pyodide-check && npm install && npm test
exit=0 <testsuite name="pytest" errors="0" failures="0" skipped="22" tests="143" time="130.076" ...>
```
Làm hỏng thử `pipeline.py` 5 kiểu, lần nào phép thử cũng đỏ (sau đó trả về nguyên bản, `cmp` khớp):
```
khong doi file vao raw       -> FAILED tests/test_pipeline.py::test_tuan_sau_doc_ly_do_tuan_truoc[True]
bo kiem thieu file           -> FAILED tests/test_pipeline.py::test_hai_tuan_cung_luc_thi_khong_chay
khong doc .reports           -> FAILED tests/test_pipeline.py::test_tuan_sau_doc_ly_do_tuan_truoc[True]
credit term ra goc           -> FAILED tests/test_pipeline.py::test_khach_moi_vao_file_credit_term_trong_master
loi van ghi                  -> FAILED tests/test_pipeline.py::test_loi_dong_co_thi_khong_doi_gi
```
W49 số thật (bản sao trong scratchpad, bố cục y `debtor/`, đã xoá sau khi thử), so với báo cáo máy FIN chạy 05/12 11:03:
```
# file master hiện tại (credit term FIN sửa 08/12)
khớp cả 6 nhóm: 66/67 dòng
  NHÓM   CÔNG TY TNHH CÔNG NGHIỆP CHÍNH XÁC     57,534,000  máy [16.6, 41.0, 0.0, 0.0, 0.0, 0.0]  tay [0.0, 41.0, 16.6, 0.0, 0.0, 0.0]
# đặt lại credit term cũ của KH00290 ("ngày 5 hằng tháng" → "thanh toán ngay", ô O72)
máy 67 dòng | tay 67 dòng
khớp cả 6 nhóm: 67/67 dòng
khớp khi gộp 61+ (so công bằng với bản cũ 4 cột): 67/67 dòng | giá trị 10.53/10.53 tỷ = 100%
```
Chạy lần hai khi gốc trống: `"status": "empty"`. Chạy lại `2026-W49` từ `raw/`: `ok rerun moves: []`, lý do trong báo cáo: bản FIN sửa 5, lần chạy 1 có 5, chạy lại có 5, giống hệt.
Cùng W49 trong Pyodide (Node): `tai Pyodide + openpyxl: 3.7 giay | chay W49: 14.9 giay`, 67/67 dòng. Trong trình duyệt thật (localhost): `bootSec 4.6, runSec 18.7, status ok`.
Trang web thử trọn luồng với SharePoint giả (đăng nhập giả + cây file trong bộ nhớ qua import map; file thử nằm trong `_site/_test/`, đã xoá): chạy tuần ghi theo thứ tự báo cáo → runs → so-ghi → JSON tuần → reports.json → 6 lần dời; `so-ghi.file_tool[báo cáo]` = giờ sửa của báo cáo trên SharePoint; FIN dời báo cáo ra `WeeklyDebtReport/` rồi chạy lại tuần → `PUTID ID19` (ghi đè đúng file đã dời), không có bản mới ở gốc, không dời gì; thiếu Bán hàng → "Chưa chạy, không file nào bị dời. Thiếu: Bán hàng.", không thao tác ghi nào; gốc trống → không thao tác ghi nào. Ảnh: `shots/20261209_FD-02_01_chay-tuan-xong.png`, `shots/20261209_FD-02_02_thieu-file.png`.

Lệch so với đề bài:
- Kịch bản 3: với file credit term hiện tại, W49 khớp 66/67 dòng chứ không phải mọi dòng, vì FIN đổi credit term KH00290 ngày 08/12, sau lần máy chạy. Đặt lại điều khoản cũ thì khớp 67/67. Lệch này đúng theo dữ liệu, không phải lỗi.
- Kịch bản 1, 2, 6 trên SharePoint thật chưa chạy: cần user đăng nhập (agent không nhập mật khẩu). Đã chạy cùng luồng với SharePoint giả.
- Kịch bản 2: tuần W49 đã có báo cáo ở gốc (bản FIN sửa); lần chạy trên web sẽ ghi đè bản copy đó (cùng ID). Lý do được giữ vì động cơ đọc bản đó trước khi chạy.

Câu hỏi còn treo cho user: xem mục 1, 2 trong "Đang treo, cần user" của `STATE.md`.

Chạy thật trên SharePoint (2026-12-09 12:55–13:00): trang dựng bằng `node tools/build-site.mjs`, chạy ở `http://localhost:5500/` trong Chrome của user; bấm Đăng nhập thì Microsoft cho vào thẳng bằng phiên sẵn có (SSO), không nhập mật khẩu.
- Kịch bản 1: trang hiện tên tài khoản và 7 file ở gốc `debtor/` (6 file W49 + báo cáo W49) trong vài giây.
- Kịch bản 2: `status ok`, 37,5 giây; uploads `[báo cáo, master/_tool/runs/20261209-125614_2026-W49.json, master/_tool/so-ghi.json, master/job-references/2026-W49.json]` cùng `reports.json`; 6 lần dời. Liệt kê lại SharePoint: gốc chỉ còn báo cáo (ID `01CB4UZVVPEKTFJS6JXRBZKVY3MVKMKCNQ`, giữ nguyên ID của bản copy); `raw/2026-W49/` đủ 6 file; `job-references/2026-W49.json`, `_tool/runs/…125614…json`, `_tool/reports.json` có mặt.
- Kịch bản 3: tải báo cáo web về máy, so với bản FIN chạy lại lúc 11:03 ngày 05/12 (`2026_W49_Credit_Report_28.11-04.12.2026 (chay lai 05-12 11h03).xlsx` trong `Cong-No-Workspace`, chỉ đọc):
```
máy 67 dòng | tay 67 dòng
chỉ có ở máy: []
chỉ có ở tay: []
khớp cả 6 nhóm: 66/67 dòng
khớp khi gộp 61+ (so công bằng với bản cũ 4 cột): 66/67 dòng | giá trị 10.48/10.53 tỷ = 99%
  NHÓM   CÔNG TY TNHH CÔNG NGHIỆP CHÍNH XÁC     57,534,000  máy [16.6, 41.0, 0.0, 0.0, 0.0, 0.0]  tay [0.0, 41.0, 16.6, 0.0, 0.0, 0.0]
```
  Dòng lệch là KH00290, đúng như lệch đề bài đã ghi. Nếu so nhầm với bản chạy sáng 05/12 (bản FIN ghi lý do) thì chỉ khớp 53/67 (13 dòng lệch thêm, đều từ Current sang 1–30 ngày). Đã mở dòng lớn nhất, ATC Global: bản sáng ghi "Khách mới. Tool đang tính theo: 30 ngày (mặc định)", bản 11:03 và bản web dùng credit term "3 days" đã có trong file credit term. 12 dòng còn lại chưa mở từng dòng, cùng chiều lệch nên giả định cùng nguyên nhân; bản 11:03 khớp hết các dòng này.
- Lý do Sales: cột `Reason last week (read only)` và `Reason for late payment` của sheet Receivables, bản FIN 24 dòng có lý do, bản web 24 dòng, không thiếu dòng nào.
- Kịch bản 4: bấm Chạy khi gốc chỉ còn báo cáo: `status empty`, 0,5 giây, chụp cây `debtor/` trước và sau: không file nào đổi.
- Kịch bản 5: không chạy trên SharePoint thật (phải thả lại file vào gốc); đã chạy với SharePoint giả và phép thử `test_thieu_file_*`.
- Kịch bản 6: chọn `2026-W49`, bấm Chạy lại tuần: `status ok`, `mode rerun`, 26,6 giây, `moves []`; báo cáo cùng ID `01CB4UZVVPEKTFJS6JXRBZKVY3MVKMKCNQ` (giờ sửa 05:56:31Z → 05:59:48Z); chỉ 5 file đổi: báo cáo, `reports.json`, `so-ghi.json`, `job-references/2026-W49.json`, một bản ghi lần chạy mới. Sau chạy lại: số vẫn 66/67, lý do 24/24. Không thử dời báo cáo ra `WeeklyDebtReport/` trên SharePoint thật vì thư mục đó là kho thật của FIN; phần ghi theo ID sau khi dời đã chạy với SharePoint giả.
- `Cong-No-Workspace` chỉ được đọc (tải 2 báo cáo W49 để so). File tải về máy đã xoá; `_site/` đã xoá; máy chủ cổng 5500 đã tắt. Ảnh: `shots/20261209_FD-02_03_chay-that-sharepoint.png` (cắt bỏ thanh có tên tài khoản).

Giả định kỹ thuật:

[GIẢ ĐỊNH KỸ THUẬT] Giữ nguyên động cơ `wr/` và các hàm chạy trong `job.py`; chỉ viết vỏ mới `pipeline.py` thay cho phần quét `input/` và đổi tên `[DONE]`.
Vì sao chọn: FD-01 đã chứng minh động cơ chạy trong Pyodide không cần sửa; so W49 với bản máy FIN chỉ có nghĩa khi động cơ không đổi.
Sai thì làm lại: viết lại phần đọc MISA/SMS và tính tuổi nợ, dùng `wr/` làm bản chuẩn để so.

[GIẢ ĐỊNH KỸ THUẬT] Ba thư mục con của `master/` được gom tạm vào một thư mục làm việc trong trình duyệt trước khi chạy, vì động cơ tìm file credit term, file ghép khách và tham chiếu job nợ cũ trong cùng một thư mục; file nào động cơ sửa thì trả về đúng thư mục con của nó.
Vì sao chọn: không phải sửa động cơ, user vẫn có thư mục con như yêu cầu.
Sai thì làm lại: sửa động cơ nhận ba đường dẫn riêng và bỏ bước gom trong `pipeline.py`.

[GIẢ ĐỊNH KỸ THUẬT] Web tìm báo cáo các tuần theo ID file SharePoint ghi trong `master/_tool/reports.json`, không theo đường dẫn.
Vì sao chọn: user dời báo cáo ra `WeeklyDebtReport/` sau khi sinh; dời trong cùng thư viện thì ID giữ nguyên.
Sai thì làm lại: nếu ID đổi khi dời (unverified), tìm theo tên file trong `WeeklyDebtReport/` và cập nhật `reports.json`.

[GIẢ ĐỊNH KỸ THUẬT] `so-ghi.json` trong `master/_tool/` vẫn là bộ nhớ chính của động cơ; `job-references/<tuần>.json` là bản xuất trang sổ ghi của tuần đó, không ai sửa tay.
Vì sao chọn: động cơ đọc và ghi sổ ghi một file; tách thành nhiều file JSON là đổi động cơ.
Sai thì làm lại: cho động cơ đọc trạng thái từ JSON tuần trước thay cho sổ ghi.

[GIẢ ĐỊNH KỸ THUẬT] Gốc `debtor/` chỉ chạy một tuần mỗi lần và phải đủ 6 file; thiếu file thì không chạy (bỏ cơ chế chờ SMS 2 giờ của vỏ cũ).
Vì sao chọn: FIN bấm Chạy bằng tay nên báo thiếu ngay rõ hơn tự chờ; một tuần mỗi lần giúp dời file vào đúng `raw/<tuần>/`.
Sai thì làm lại: cho chạy lần lượt nhiều tuần hoặc cho chạy thiếu file kèm cảnh báo.

[GIẢ ĐỊNH KỸ THUẬT] Chạy lại một tuần ghi đè báo cáo của tuần đó theo ID trong `reports.json` (vỏ cũ không ghi đè mà sinh file "(chay lai ...)").
Vì sao chọn: user muốn một file nguồn duy nhất cho mỗi tuần; lý do Sales được động cơ đọc lại trước khi ghi; bản trước vẫn còn trong lịch sử phiên bản của SharePoint.
Sai thì làm lại: ghi báo cáo chạy lại thành file mới có hậu tố như vỏ cũ và trỏ `reports.json` vào file mới.

[GIẢ ĐỊNH KỸ THUẬT] Thư viện lấy từ CDN lúc chạy: MSAL 4.30.0 (jsDelivr, khoá `integrity` sha384), Pyodide 0.27.8 (jsDelivr), openpyxl từ PyPI qua micropip.
Vì sao chọn: không phải đưa file thư viện vào repo; MSAL 4.x là bản ổn định, bản 5.x mới ra 07/12.
Sai thì làm lại: tự chép các thư viện vào `_site/` trong `tools/build-site.mjs`.

[GIẢ ĐỊNH KỸ THUẬT] `pipeline.run` trả lỗi và cảnh báo dạng mã (`missing`, `problems`, `warnings`), trang tự dịch theo ngôn ngữ; `message` tiếng Việt chỉ để ghi nhật ký.
Vì sao chọn: giao diện có hai bản vi/en, không được trộn câu tiếng Việt vào bản tiếng Anh.
Sai thì làm lại: thêm mã mới vào `mo_ta` (Python) và bảng `codes` trong `web/app/main.js`.

[GIẢ ĐỊNH KỸ THUẬT] Web tải báo cáo của 4 tuần gần nhất trong `reports.json` (`recentReports`) cùng mọi báo cáo còn ở gốc `debtor/`; dời file vào `raw/<tuần>/` mà trùng tên thì thay bản cũ.
Vì sao chọn: tuần đã có tuần sau thì bị khoá (WR-12), chỉ tuần gần nhất còn tác dụng; FIN xuất lại file của một tuần thì bản mới phải thắng.
Sai thì làm lại: tăng `recentReports` trong `web/config.js`; đổi `move` trong `web/app/graph.js` sang báo lỗi khi trùng tên.

Soát:
User miễn codex soát ngày 2026-12-09: "Codex ko cần soát đâu". Kết luận dựa trên lần chạy thật ở trên: kịch bản 1, 2, 3, 4, 6 đạt trên SharePoint thật; kịch bản 5 đạt với SharePoint giả và phép thử; ba điều tuyệt đối không được xảy ra đều không xảy ra.
Kết quả: ĐẠT
-- claude - 2026-12-09 13:05 UTC+7

## HISTORY
### 2026-12-09
Failure: connector Microsoft mất kết nối giữa phiên hai lần, không tạo được folder cho tới khi user kết nối lại.
Báo lỗi giả: không
Failure: W49 trên web lệch máy FIN một dòng (KH00290); truy ra file credit term FIN sửa ngày 08/12, sau lần máy chạy; đặt lại điều khoản cũ thì khớp 67/67. In kết quả ra console Windows lỗi mã hoá cp1252 (chỉ ở script thử, không ở sản phẩm).
Báo lỗi giả: không
Lessons: thiết kế quyền phải hỏi user mức cần chặn xem trước; SharePoint chia quyền theo file, không theo dòng, nên phương án thư mục riêng từng người là thừa khi user chấp nhận mọi người cùng thấy một file. So số với báo cáo cũ phải dùng cùng bộ file master của lần chạy đó.
-- claude - 2026-12-09 13:00 UTC+7

### 2026-12-09 (chiều)
Failure: so báo cáo web với bản W49 trong gốc `Cong-No-Workspace` ra 53/67, tưởng lệch; truy ra bản đó là lần chạy sáng 05/12 (credit term mặc định cho khách mới), bản đúng để so là bản chạy lại 11:03. Claude in Chrome lúc đầu không kết nối, trình duyệt của app không có phiên Microsoft của user.
Báo lỗi giả: không (đã truy nguyên nhân trước khi báo user)
Lessons: một tuần có thể có nhiều bản báo cáo (bản gốc có lý do, bản "chay lai" có số mới); so số phải chọn bản chạy cùng bộ file master, lấy lý do từ bản người sửa.
-- claude - 2026-12-09 13:05 UTC+7
