// Đọc và ghi file Excel trên SharePoint qua Graph Excel API: ghi đúng ô cần ghi, không tải cả file về rồi đè lên.
// Nhiều người cùng sửa (Sales, FIN đang mở file trong Excel) không đè lên phần của nhau.
import { HISTORY } from "./receivables.js";

const q = (name) => `'${encodeURIComponent(String(name).replace(/'/g, "''"))}'`;

/** g: đối tượng từ createGraph (dùng g.req). */
export function createWorkbook(g, driveId, itemId) {
  const base = `/drives/${driveId}/items/${itemId}/workbook`;
  let sid = null;
  const opt = () => ({ headers: sid ? { "workbook-session-id": sid } : {} });
  const sheet = (name) => `${base}/worksheets(${q(name)})`;

  const wb = {
    /** Mở phiên làm việc; persist = false thì mọi thay đổi bị bỏ khi đóng (dùng để thử). */
    async open(persist = true) {
      sid = (await g.req("POST", `${base}/createSession`, { persistChanges: persist })).id;
    },
    async close() {
      if (!sid) return;
      try { await g.req("POST", `${base}/closeSession`, {}, opt()); } catch { /* phiên tự hết hạn */ }
      sid = null;
    },
    /** Toàn bộ vùng có dữ liệu của sheet: {firstRow, values}. */
    async values(name) {
      const r = await g.req("GET", `${sheet(name)}/usedRange(valuesOnly=true)?$select=address,values`, undefined, opt());
      const m = /!\$?[A-Z]+\$?(\d+)/.exec(r.address || "");
      return { firstRow: m ? Number(m[1]) : 1, values: r.values || [] };
    },
    async read(name, address) {
      return (await g.req("GET", `${sheet(name)}/range(address=${q(address)})?$select=values`, undefined, opt())).values;
    },
    async write(name, address, values) {
      await g.req("PATCH", `${sheet(name)}/range(address=${q(address)})`, { values }, opt());
    },
    /** Thêm một dòng vào bảng ReasonHistory; chưa có sheet hay bảng thì tạo. */
    async appendHistory(row) {
      const add = () => g.req("POST", `${base}/tables(${q(HISTORY.table)})/rows/add`, { values: [row] }, opt());
      try {
        await add();
      } catch (e) {
        if (e.status !== 404) throw e;
        await ensureHistory();
        await add();
      }
    },
  };

  async function ensureHistory() {
    const names = (await g.req("GET", `${base}/worksheets?$select=name`, undefined, opt())).value.map((s) => s.name);
    let address;
    if (!names.includes(HISTORY.sheet)) {
      await g.req("POST", `${base}/worksheets/add`, { name: HISTORY.sheet }, opt());
      address = `A1:${String.fromCharCode(64 + HISTORY.header.length)}1`;
      await wb.write(HISTORY.sheet, address, [HISTORY.header]);
    } else {
      // Sheet có sẵn mà chưa có bảng (ai đó xoá bảng): dựng bảng trên vùng đang có
      address = (await g.req("GET", `${sheet(HISTORY.sheet)}/usedRange?$select=address`, undefined, opt())).address.split("!")[1];
    }
    const t = await g.req("POST", `${sheet(HISTORY.sheet)}/tables/add`, { address, hasHeaders: true }, opt());
    await g.req("PATCH", `${base}/tables/${encodeURIComponent(t.id)}`, { name: HISTORY.table }, opt());
  }

  return wb;
}
