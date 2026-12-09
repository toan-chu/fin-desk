// Gọi Microsoft Graph: thư viện tài liệu SharePoint (liệt kê, tải, ghi, dời, quyền), danh bạ, chat Teams, thư Outlook.
const BASE = "https://graph.microsoft.com/v1.0";
const encodePath = (p) => p.split("/").filter(Boolean).map(encodeURIComponent).join("/");
export const DIRECTORY_SCOPES = ["User.Read.All"];
export const CHAT_SCOPES = ["Chat.Create", "ChatMessage.Send"];
export const MAIL_SCOPES = ["Mail.Send"];

export class GraphError extends Error {
  constructor(method, url, status, body) {
    super(`${method} ${url} → ${status} ${body.slice(0, 400)}`);
    this.status = status;
  }
}

export function createGraph(getToken) {
  async function call(method, url, { body, headers = {}, raw = false, scopes } = {}) {
    const res = await fetch(url.startsWith("http") ? url : BASE + url, {
      method,
      headers: { Authorization: `Bearer ${await (scopes ? getToken(scopes) : getToken())}`, ...headers },
      body,
    });
    if (!res.ok) throw new GraphError(method, url, res.status, await res.text());
    if (raw) return res;
    return res.status === 204 ? null : res.json();
  }
  const json = (obj) => ({ body: JSON.stringify(obj), headers: { "Content-Type": "application/json" } });

  const g = {
    /** Gọi tự do: obj là thân JSON (bỏ trống nếu không có). */
    req: (method, url, obj, { headers = {}, scopes } = {}) => {
      const j = obj === undefined ? { headers: {} } : json(obj);
      return call(method, url, { body: j.body, headers: { ...j.headers, ...headers }, scopes });
    },
    me: () => call("GET", "/me?$select=id,displayName,mail,userPrincipalName"),
    siteDrive: (host, sitePath) => call("GET", `/sites/${host}:${sitePath}:/drive?$select=id,name,webUrl`),

    async itemByPath(driveId, path) {
      try {
        return await call("GET", `/drives/${driveId}/root:/${encodePath(path)}`);
      } catch (e) {
        if (e.status === 404) return null;
        throw e;
      }
    },
    async itemById(driveId, itemId) {
      try {
        return await call("GET", `/drives/${driveId}/items/${itemId}`);
      } catch (e) {
        if (e.status === 404) return null;
        throw e;
      }
    },
    async children(driveId, itemId) {
      const out = [];
      let url = `/drives/${driveId}/items/${itemId}/children?$top=999`;
      while (url) {
        const page = await call("GET", url);
        out.push(...page.value);
        url = page["@odata.nextLink"] || null;
      }
      return out;
    },
    async download(driveId, item) {
      // Link tải có sẵn chữ ký, không cần token; item lấy theo ID cũng trả link này
      let link = item["@microsoft.graph.downloadUrl"];
      if (!link) link = (await call("GET", `/drives/${driveId}/items/${item.id}`))["@microsoft.graph.downloadUrl"];
      const res = await fetch(link);
      if (!res.ok) throw new GraphError("GET", item.name, res.status, await res.text());
      return new Uint8Array(await res.arrayBuffer());
    },
    async ensureFolder(driveId, parentId, name) {
      try {
        return await call("GET", `/drives/${driveId}/items/${parentId}:/${encodeURIComponent(name)}`);
      } catch (e) {
        if (e.status !== 404) throw e;
      }
      try {
        return await call("POST", `/drives/${driveId}/items/${parentId}/children`,
          json({ name, folder: {}, "@microsoft.graph.conflictBehavior": "fail" }));
      } catch (e) {
        if (e.status !== 409) throw e;   // người khác vừa tạo cùng lúc
        return call("GET", `/drives/${driveId}/items/${parentId}:/${encodeURIComponent(name)}`);
      }
    },
    async ensurePath(driveId, rootId, relDir) {
      let id = rootId;
      for (const part of relDir.split("/").filter(Boolean)) id = (await g.ensureFolder(driveId, id, part)).id;
      return id;
    },
    putByPath: (driveId, parentId, name, bytes) =>
      call("PUT", `/drives/${driveId}/items/${parentId}:/${encodeURIComponent(name)}:/content`,
        { body: bytes, headers: { "Content-Type": "application/octet-stream" } }),
    putById: (driveId, itemId, bytes) =>
      call("PUT", `/drives/${driveId}/items/${itemId}/content`,
        { body: bytes, headers: { "Content-Type": "application/octet-stream" } }),
    async getJson(driveId, item) {
      return JSON.parse(new TextDecoder().decode(await g.download(driveId, item)));
    },
    putJson: (driveId, parentId, name, obj) =>
      g.putByPath(driveId, parentId, name, new TextEncoder().encode(JSON.stringify(obj, null, 1))),
    /** Cấp quyền cho từng người theo UPN, không gửi email mời. */
    invite: (driveId, itemId, upns, role = "write") =>
      call("POST", `/drives/${driveId}/items/${itemId}/invite`, json({
        recipients: upns.map((email) => ({ email })), roles: [role], requireSignIn: true, sendInvitation: false,
      })),
    permissions: async (driveId, itemId) => (await call("GET", `/drives/${driveId}/items/${itemId}/permissions`)).value,
    deletePermission: (driveId, itemId, permId) =>
      call("DELETE", `/drives/${driveId}/items/${itemId}/permissions/${permId}`),
    /** Tài khoản đang dùng trong công ty (danh bạ). */
    async users() {
      const out = [];
      let url = "/users?$filter=accountEnabled eq true and userType eq 'Member'&$count=true&$top=999"
        + "&$select=id,displayName,userPrincipalName,mail";
      while (url) {
        const page = await call("GET", url, { headers: { ConsistencyLevel: "eventual" }, scopes: DIRECTORY_SCOPES });
        out.push(...page.value);
        url = page["@odata.nextLink"] || null;
      }
      return out;
    },
    /** Chat 1-1 giữa hai người; Graph trả lại chat cũ nếu đã có. */
    createChat: (meId, otherId) => call("POST", "/chats", {
      ...json({
        chatType: "oneOnOne",
        members: [meId, otherId].map((id) => ({
          "@odata.type": "#microsoft.graph.aadUserConversationMember", roles: ["owner"],
          "user@odata.bind": `https://graph.microsoft.com/v1.0/users('${id}')`,
        })),
      }),
      scopes: CHAT_SCOPES,
    }),
    sendChat: (chatId, html) => call("POST", `/chats/${chatId}/messages`, {
      ...json({ body: { contentType: "html", content: html } }), scopes: CHAT_SCOPES,
    }),
    /** Kiểm trước khi gửi: lấy được token cho các quyền này chưa (chưa cấp thì ném lỗi consent_missing). */
    ready: async (scopes) => { await getToken(scopes); return true; },
    /** Gửi thư từ hộp thư người đang đăng nhập, lưu vào Sent Items của họ. */
    sendMail: (message) => call("POST", "/me/sendMail", { ...json({ message, saveToSentItems: true }), scopes: MAIL_SCOPES }),
    // Dời trong cùng thư viện: giữ nguyên ID file. Trùng tên ở chỗ mới thì thay bản cũ (bản cũ vào thùng rác).
    move: (driveId, itemId, newParentId) =>
      call("PATCH", `/drives/${driveId}/items/${itemId}?@microsoft.graph.conflictBehavior=replace`,
        json({ parentReference: { id: newParentId } })),
  };
  return g;
}
