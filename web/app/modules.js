// Tab lớn của Fin Desk (FD-09): Công nợ luôn có; Incentive và PnL chỉ hiện với người mở được thư mục SharePoint của nó.
// Quyền thật là quyền thư mục trên SharePoint; ẩn tab chỉ để người không có quyền không thấy chỗ trống. Không ghi gì lên SharePoint.

export const MODULES = ["debtor", "incentive", "pnl"];

/**
 * Tab lớn người đang đăng nhập được thấy, theo thứ tự MODULES.
 * sp: cấu hình sharepoint trong config.js ({incentive: {workspace}, pnl: {workspace}}).
 * tryPath(path): trả mục SharePoint, hoặc null khi 403/404. Lỗi khác (mạng, 5xx) coi như không thấy: thà ẩn nhầm còn hơn hiện nhầm.
 */
export async function visibleModules(sp, tryPath) {
  const found = await Promise.all(MODULES.slice(1).map(async (key) => {
    const path = sp?.[key]?.workspace;
    if (!path) return null;
    try {
      const item = await tryPath(path);
      return item?.folder ? key : null;
    } catch {
      return null;
    }
  }));
  return ["debtor", ...found.filter(Boolean)];
}
