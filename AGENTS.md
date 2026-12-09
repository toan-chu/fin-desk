# fin-desk

Bàn làm việc trên web của phòng Tài chính (FIN) Trustana Việt Nam.
Gồm hai chức năng chuyển từ máy FIN lên web:

- Công nợ tuần (weekly debtor): FIN thả 6 file MISA/SMS vào thư mục `debtor/` trên SharePoint, bấm Chạy trên web; Python chạy ngay trong trình duyệt (Pyodide, `modules/debtor/pipeline.py`); báo cáo là một file Excel trên SharePoint, Sales ghi lý do qua web.
- Incentive và phụ cấp (incal): tạm hoãn.

Dữ liệu thật chỉ nằm trên SharePoint. Repo công khai, chỉ chứa code.

Trước khi làm bất cứ việc gì trong repo, đọc theo thứ tự:
1. `handoff/RULES.md`
2. `handoff/STATE.md`
3. Đúng phiếu việc của mình trong `handoff/`
