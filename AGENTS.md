# fin-desk

Bàn làm việc trên web của phòng Tài chính (FIN) Trustana Việt Nam.
Gồm hai chức năng chuyển từ máy FIN lên web:

- Công nợ tuần (weekly debtor): FIN nộp 6 file MISA/SMS, bấm chạy; Python chạy ngay trong trình duyệt (Pyodide); báo cáo và dashboard theo quyền từng người nằm trên SharePoint.
- Incentive và phụ cấp (incal): Excel tính, web đọc số đã tính, FIN chốt kỳ, xuất phiếu PDF.

Dữ liệu thật chỉ nằm trên SharePoint. Repo công khai, chỉ chứa code.

Trước khi làm bất cứ việc gì trong repo, đọc theo thứ tự:
1. `handoff/RULES.md`
2. `handoff/STATE.md`
3. Đúng phiếu việc của mình trong `handoff/`
