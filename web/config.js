// Cấu hình của fin-desk. Không có bí mật nào ở đây: client ID và tenant ID của app SPA là thông tin công khai.
// Tên site, thư mục SharePoint do user đặt; code chỉ đọc từ file này (RULES B).
window.FIN_DESK_CONFIG = {
  entra: {
    tenantId: "a924841b-c707-4bc7-b859-f7a0d03a62f1",
    clientId: "45d2257c-f7ed-4bcc-9aac-1dc349dac9db",
    // Địa chỉ trang hiện tại, bỏ "index.html" — phải nằm trong danh sách Redirect URI (SPA) của app Entra
    redirectUri: window.location.origin + window.location.pathname.replace(/index\.html$/, ""),
  },
  sharepoint: {
    host: "trustanavn.sharepoint.com",
    sitePath: "/sites/fin",            // dùng thư viện Documents mặc định của site
    debtor: {
      workspace: "Finance/ManagementAccounting/WeeklyDebtReport/debtor",
      archive: "Finance/ManagementAccounting/WeeklyDebtReport",
      folders: {
        raw: "raw",
        master: "master",
        credit_terms: "credit-terms",
        client_aliases: "client-aliases",
        job_references: "job-references",
        tool: "_tool",
      },
      recentReports: 4,               // số tuần báo cáo gần nhất tải về để đọc lý do và phần FIN sửa
    },
    // Tab lớn (FD-09): ai mở được thư mục thì thấy tab. User tạo thư mục và chỉ cấp quyền cho FIN.
    incentive: { workspace: "Finance/ManagementAccounting/IncentiveCalculation" },
    pnl: { workspace: "Finance/ManagementAccounting/PnL" },
  },
  pyodide: { indexURL: "https://cdn.jsdelivr.net/pyodide/v0.27.8/full/" },
};
