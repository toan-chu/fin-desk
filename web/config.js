// Cấu hình chung của web. Không chứa bí mật: client ID và tenant ID của app Entra là thông tin công khai.
// Tên site và thư viện SharePoint do user đặt; điền vào đây, không viết cứng trong code.
window.FIN_DESK_CONFIG = {
  entra: {
    tenantId: "",        // Directory (tenant) ID
    clientId: "",        // Application (client) ID của app "fin-desk"
    redirectUri: window.location.origin + window.location.pathname,
  },
  sharepoint: {
    siteUrl: "",                 // ví dụ https://trustanavn.sharepoint.com/sites/<tên site>
    libraries: {
      debtors: "",               // workspace công nợ: input/, sample/, _tool/, báo cáo tuần
      debtorReleases: "",        // phát hành công nợ: một thư mục cho mỗi người
      incentives: "",            // incal: file nguồn, kỳ đã chốt (JSON), phiếu PDF
    },
  },
};
