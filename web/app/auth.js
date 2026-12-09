// Đăng nhập Microsoft bằng MSAL (luồng redirect + PKCE). Web chạy bằng quyền của chính người đang đăng nhập;
// không có bí mật nào được lưu. Token nằm trong sessionStorage của tab, đóng tab là mất.
const SCOPES = ["User.Read", "Sites.ReadWrite.All"];

let pca = null;
let account = null;

export async function initAuth(cfg) {
  pca = new window.msal.PublicClientApplication({
    auth: {
      clientId: cfg.entra.clientId,
      authority: `https://login.microsoftonline.com/${cfg.entra.tenantId}`,
      redirectUri: cfg.entra.redirectUri,
    },
    cache: { cacheLocation: "sessionStorage" },
  });
  await pca.initialize();
  const back = await pca.handleRedirectPromise();
  account = back?.account || pca.getAllAccounts()[0] || null;
  if (account) pca.setActiveAccount(account);
  return account;
}

export const login = () => pca.loginRedirect({ scopes: SCOPES });
export const logout = () => pca.logoutRedirect({ account });
export const currentAccount = () => account;

/**
 * Token cho Graph. scopes khác SCOPES (danh bạ, Teams) xin riêng khi cần; quyền đó chưa được cấp cho app thì ném lỗi
 * mang code "consent_missing" thay vì chuyển trang, để trang báo rõ cần IT cấp quyền.
 */
export async function getToken(scopes = SCOPES) {
  const extra = scopes !== SCOPES;
  try {
    return (await pca.acquireTokenSilent({ scopes, account })).accessToken;
  } catch (e) {
    if (extra && /AADSTS65001|consent/i.test(String(e.message))) {
      const err = new Error(String(e.message));
      err.code = "consent_missing";
      err.params = { scopes: scopes.join(", ") };
      throw err;
    }
    if (e instanceof window.msal.InteractionRequiredAuthError) {
      await pca.acquireTokenRedirect({ scopes, account });
    }
    throw e;
  }
}
