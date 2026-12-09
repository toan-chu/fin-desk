Mã: FD-01
Mạch: FD - fin-desk
Nối tiếp:
Người làm: claude
Người soát: codex
Trạng thái: đóng-đạt
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user:
"Dựng scaffold repo đi. Workspace onedrive hiện đang ở trên sharepoint. Ko dùng en lẫn với vi. Congno = debtors, Congnophathanh = debtor-… Nói chung là tên workspace sẽ chuẩn bị cho cậu. Dựng repo xong báo tôi."
"C:\Users\RYAN TOAN\Downloads\trustana\apps\handoff-standard-v2.0 ở đây, lấy bỏ vào \handoff trong roots của repo mới."
"Cái web dùng kỹ thuật như tms lun, tức là đọc từ artifact cho đẹp."
Mục tiêu:
Có repo `fin-desk` chứa nguyên code của `weekly-debtor` và `incal`, phòng bàn giao theo handoff-standard v2.0, khung web tĩnh và bộ phép thử tự chạy trên GitHub, để các phiếu sau dựng web và nối SharePoint.
Ngoài phạm vi:
Giao diện thật, đăng nhập Microsoft, đọc/ghi SharePoint, Power Automate, sửa logic tính. Tạo repo trên GitHub và commit là việc của user.
Kế thừa:
Kịch bản test:
1. Mở thư mục `apps\github\fin-desk`: thấy `AGENTS.md`, `README.md`, `handoff/`, `modules/weekly_debtor`, `modules/incal`, `web/`, `tools/pyodide-check`, `.github/workflows/tests.yml`.
2. Chạy phép thử weekly_debtor bằng Python thường: 0 hỏng.
3. Chạy cùng bộ phép thử bằng Pyodide: 0 hỏng.
4. Chạy phép thử khói incal: 0 hỏng.
5. Tuyệt đối không có file dữ liệu thật (Excel MISA/SMS, báo cáo, phiếu) nằm trong phần git sẽ đưa lên.

## TODO
- [x] Chép code weekly-debtor (HEAD d1c8004) vào `modules/weekly_debtor` bằng `git archive` (chỉ file đã theo git, không kéo dữ liệu thật)
- [x] Chép code incal (HEAD 9024aa5) vào `modules/incal` bằng `git archive`; bộ tính cũ `archive/` của incal chuyển vào `handoff/archive/incal/legacy-calculator`
- [x] Phòng bàn giao cũ của hai repo chuyển vào `handoff/archive/weekly-debtor` và `handoff/archive/incal`
- [x] Dựng `handoff/` theo mục 1: bản standard, RULES, STATE, MAP, docs, shots, done, archive
- [x] AGENTS.md, README (chuẩn mục 8), LICENSE MIT, .gitignore chặn mọi Excel/Word/PDF trừ 3 file mẫu rỗng
- [x] `web/index.html` (trang chờ có nút đổi ngôn ngữ) và `web/config.js` (chỗ điền client ID, tenant ID, site, tên thư viện)
- [x] `tools/pyodide-check` và `.github/workflows/tests.yml` (Python, Pyodide, incal)
- [x] Chạy ba bộ phép thử
- [x] (user 15:39) Bỏ vỏ cài đặt Windows, giữ động cơ; phần hỗ trợ dùng lại được thì đổi tên: runner.py → job.py, tools/lenh.py → actions.py (bỏ link weeklydebtor://, Task Scheduler, nút .bat), wr/vanhanh.py → wr/status.py (bỏ đăng ký link Windows), dashboard/src → web/debtor (app.js → charts.js, ops.js → status-view.js)
- [x] Xoá: 3 file .bat, tools/setup_wizard.py, tools/sua_lich_chay.py, settings.example.json, dashboard/build.py, dashboard/Credit_Dashboard.html; README cũ của module → handoff/archive/weekly-debtor/README-cu.md
- [x] (user 15:48) User đổi tên thư mục `modules/weekly_debtor` → `modules/debtor`, `modules/incal` → `modules/incentive` và gỡ hai repo cũ khỏi máy; claude cập nhật mọi đường dẫn trong workflow, .gitignore, pyodide-check, README, MAP, RULES, STATE (lệnh trong AUDIT lượt 1–2 giữ nguyên đường dẫn cũ vì là bản ghi đã chạy)
- [x] (user 15:49) Dọn `modules/incentive`: README cũ và REPO_SNAPSHOT → `handoff/archive/incal/`; BONUS_FORMULA_NOTES → `handoff/docs/NOTE-incentive-cong-thuc-phu-cap.md`; bỏ .gitignore/.gitattributes lồng trong hai module (gốc repo đã có, thêm `log/`, `outputs/`, `tmp/`)
- [x] (user 15:54) Làm incentive như debtor: động cơ `tool/src/{core,bonus,payslip,bonusslip}.js` → `modules/incentive/engine/`; giao diện `ui.js`, CSS, font, assets, vendor, khuôn trang → `web/incentive/`; `tool/test` → `modules/incentive/tests`; xoá `tool/Phieu-Incentive.html` và `tool/build.py`; mẫu Excel → `templates/incentive.xlsx`, `templates/allowance.xlsx`; `tests/helpers.js` tự ghép trang từ web/incentive + engine thay cho bản đóng gói; bỏ phép thử đọc build.py
- [x] Phép thử: bỏ test_dashboard_nam_o_thu_muc_goc (dashboard không còn chép vào workspace); test_lenh_bat_chi_chay_file_trong_repo thay bằng test_lenh_la_hoac_ngay_sai_bi_tu_choi; các phép thử còn lại chỉ đổi tên module gọi tới, không đổi điều kiện kiểm số; bỏ mọi --deselect

## AUDIT
Báo cáo của người làm:
Đã tạo toàn bộ cây thư mục trên. Không sửa dòng code nào của `wr/`, `runner.py` và `incal/tool/`.
File di chuyển: `modules/weekly_debtor/AGENTS.md` → `handoff/archive/weekly-debtor/AGENTS-cu.md` (tránh agent đọc nhầm luật repo cũ); `modules/incal/LICENSE` → `handoff/archive/incal/LICENSE` (gốc repo đã có LICENSE).

Lệnh và kết quả:
1. Python thường, chạy trên máy ảo nối với thư mục của user:
   `cd modules/weekly_debtor && TZ=Asia/Ho_Chi_Minh python3 -B -m pytest -p no:cacheprovider -q --deselect <3 phép thử Windows>`
   `<testsuite errors="0" failures="0" skipped="20" tests="126" time="76.876">` → 106 đạt.
2. Pyodide 0.27.8 trong Node 22, chạy trên bản sao trong máy làm việc của claude (cùng nội dung file):
   `WHEELS_DIR=<wheels> node tools/pyodide-check/run.mjs modules/weekly_debtor`
   `exit=0 <testsuite errors="0" failures="0" skipped="22" tests="126" time="85.356">` → 104 đạt; 2 bỏ qua thêm là phép thử cần LibreOffice.
3. incal, chạy trên bản sao trong máy làm việc của claude (trên thư mục nối của user, jsdom treo quá 50 giây mà không in gì):
   `cd modules/incal/tool/test && npm ci && npm test` → `exit=0`, 19 tiêu chí ✓, 0 ✗, "ĐẠT toàn bộ tiêu chí."; phần cần file Excel có số liệu thật tự bỏ qua.
Lệch so với đề bài: không.
Câu hỏi còn treo cho user: tên site/thư viện SharePoint; client ID và tenant ID; xác nhận incentive theo hướng (b).

[GIẢ ĐỊNH KỸ THUẬT] Giữ nguyên cấu trúc thư mục của repo cũ bên trong `modules/weekly_debtor` (kể cả `*.bat`, `tools/`), chưa bỏ phần Windows.
Vì sao chọn: `runner.py` và phép thử dựa vào đường dẫn tương đối từ gốc module; bê nguyên thì phép thử là bằng chứng code chưa bị đụng.
Sai thì làm lại: phiếu bỏ phần Windows phải sửa đường dẫn và 3 phép thử Windows trong cùng lượt.

[GIẢ ĐỊNH KỸ THUẬT] Tên khoá cấu hình SharePoint trong `web/config.js` là `debtors`, `debtorReleases`, `incentives`; tên thật do user điền.
Vì sao chọn: user dặn không trộn tiếng Anh với tiếng Việt và sẽ tự chuẩn bị tên workspace.
Sai thì làm lại: đổi tên khoá trong `web/config.js` và nơi gọi tới (chưa có nơi nào).

Lượt 2 (sau khi bỏ vỏ Windows):
4. Python thường, máy ảo nối thư mục của user: `cd modules/weekly_debtor && TZ=Asia/Ho_Chi_Minh python3 -B -m pytest -p no:cacheprovider -q` → `<testsuite errors="0" failures="0" skipped="20" tests="128" time="74.296">` → 108 đạt.
5. Pyodide, bản sao: `node tools/pyodide-check/run.mjs modules/weekly_debtor` → `exit=0 <testsuite errors="0" failures="0" skipped="22" tests="128" time="88.414">` → 106 đạt.
Lệch so với lượt 1: `incal/tool/build.py` chưa xoá như đã báo user, vì phép thử incal đọc bản đóng gói `Phieu-Incentive.html` và chính file `build.py`; xoá khi trang Incentive nạp thẳng `tool/src/`. (Đã xử lý ở lượt 3.)

[GIẢ ĐỊNH KỸ THUẬT] Giữ `wr/caidat.py` thay vì thay bằng `web/config.js` như đã báo user.
Vì sao chọn: lớp `CauHinh` chỉ mô tả bố cục thư mục workspace và nhận đường dẫn bất kỳ (trên web là thư mục trong Pyodide); phần theo từng máy không chạy tới khi truyền cấu hình trực tiếp.
Sai thì làm lại: viết lớp cấu hình mới đọc từ web và sửa nơi gọi `caidat.doc()` trong job.py, actions.py.

Lượt 3 (incentive tách động cơ / giao diện, bản sao trong máy làm việc của claude):
6. `cd modules/incentive/tests && npm ci && npm test` → `exit=0`, 19 tiêu chí ✓, 0 ✗, "ĐẠT toàn bộ tiêu chí."; phần cần file Excel có số liệu thật tự bỏ qua.
7. Làm hỏng thử: đổi `--radius-sm:10px` thành `9px` trong `web/incentive/app.css` → `✗ đúng ba mức bo góc`, `exit=1`. Phép thử biết đỏ.

[RUNTIME UNVERIFIED] Bước 2, 3 và 5, 6 chạy trên bản sao, không chạy trên máy Windows của user; GitHub Actions sẽ chạy lại cả ba khi user đẩy repo lên.
Giả định kỹ thuật: xem ba khối trên.
Soát:
User miễn soát codex ngày 2026-12-09: "Codex ko cần soát đâu". Claude tự chạy lại kịch bản 2–5 trên máy user ngày 2026-12-09 (sau khi đã có các thay đổi của FD-02):
```
$ cd modules/debtor && python -B -m pytest -o addopts="" -p no:cacheprovider -q
120 passed, 23 skipped in 114.19s (0:01:54)
$ cd tools/pyodide-check && npm install && npm test
exit=0 <testsuite name="pytest" errors="0" failures="0" skipped="22" tests="143" time="130.076" ...>
$ cd modules/incentive/tests && npm ci && npm test
  ✓ không có lỗi: 0
ĐẠT toàn bộ tiêu chí.
BỎ QUA kiểm thử phụ cấp: không tìm thấy file Excel phụ cấp có số liệu.
$ git ls-files --others --cached --exclude-standard | grep -iE "\.(xlsx|xls|xlsm|csv|pdf|docx|json)$"
3 file mẫu rỗng (Bang_cong_no_MAU_CHUAN.xlsx, allowance.xlsx, incentive.xlsx), package*.json, cấu hình preset incal cũ đã có từ commit 3c3f897
```
Kịch bản 1: tên module đã đổi theo user (`modules/debtor`, `modules/incentive`), đủ các thư mục còn lại.
Kết quả: ĐẠT
-- claude - 2026-12-09 13:20 UTC+7

## HISTORY
### 2026-12-08
Failure: jsdom của phép thử incal treo khi chạy trên thư mục nối của user (máy ảo đọc node_modules qua lớp đồng bộ chậm); chạy trên bản sao thì đạt.
Báo lỗi giả: không
Lessons: phép thử Node chạy trên bản sao hoặc trên GitHub Actions, không chạy thẳng trên thư mục nối.
-- claude - 2026-12-08 15:35 UTC+7
