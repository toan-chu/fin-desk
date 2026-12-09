// Một lần chạy công nợ tuần: đọc workspace debtor/ trên SharePoint → Python trong Worker → ghi kết quả → dời file.
// Thứ tự ghi cố ý: chỉ ghi khi Python báo ok; báo cáo trước, các file khác sau, dời file gốc sau cùng.
import { createGraph } from "./graph.js";

const REPORT = /^\d{4}_W\d{2}_Credit_Report_.*\.xlsx$/i;
const isXlsx = (it) => it.file && /\.xlsx$/i.test(it.name) && !it.name.startsWith("~$");
const epoch = (iso) => Date.parse(iso) / 1000;
const baseName = (p) => p.slice(p.lastIndexOf("/") + 1);
const dirName = (p) => (p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "");

class Worker2 {
  constructor() {
    this.w = new Worker(new URL("./worker.js", import.meta.url));
    this.seq = 0;
    this.wait = new Map();
    this.w.onmessage = (e) => {
      const { id, ok, out, error } = e.data;
      const p = this.wait.get(id);
      this.wait.delete(id);
      ok ? p.resolve(out) : p.reject(new Error(error));
    };
  }
  send(cmd, args, transfer = []) {
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      this.wait.set(id, { resolve, reject });
      this.w.postMessage({ id, cmd, args }, transfer);
    });
  }
}

async function pool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) {
      const k = i++;
      out[k] = await fn(items[k], k);
    }
  }));
  return out;
}

export class CodedError extends Error {
  constructor(code, params = {}) {
    super(code);
    this.code = code;
    this.params = params;
  }
}

export class DebtorDesk {
  constructor(cfg, getToken) {
    this.cfg = cfg;
    this.sp = cfg.sharepoint;
    this.d = cfg.sharepoint.debtor;
    this.f = cfg.sharepoint.debtor.folders;
    this.g = createGraph(getToken);
    this.worker = null;
  }

  async open() {
    this.drive = await this.g.siteDrive(this.sp.host, this.sp.sitePath);
    this.ws = await this.g.itemByPath(this.drive.id, this.d.workspace);
    if (!this.ws) throw new CodedError("workspace_missing", { path: this.d.workspace });
    return this.list();
  }

  /** Danh sách file ở gốc debtor/ và các tuần đã có trong raw/. */
  async list() {
    const kids = await this.g.children(this.drive.id, this.ws.id);
    const raw = kids.find((k) => k.folder && k.name === this.f.raw);
    const weeks = raw ? (await this.g.children(this.drive.id, raw.id)).filter((k) => k.folder).map((k) => k.name) : [];
    return {
      url: this.ws.webUrl,
      files: kids.filter((k) => k.file).sort((a, b) => a.name.localeCompare(b.name)),
      weeks: weeks.sort().reverse(),
    };
  }

  async bootPython() {
    this.worker ||= new Worker2();
    return this.worker.send("boot", { indexURL: this.cfg.pyodide.indexURL });
  }

  async run({ rerunWeek = null, user = "" }, step = () => {}) {
    const g = this.g, drive = this.drive.id, f = this.f;
    step("read");
    const kids = await g.children(drive, this.ws.id);
    const folder = (list, name) => list.find((k) => k.folder && k.name === name);
    const rootX = kids.filter(isXlsx);
    if (!rerunWeek && !rootX.some((x) => !REPORT.test(x.name) && !x.name.startsWith("KIEM_TRA"))) {
      return { status: "empty", mode: "run" };
    }
    const wanted = [];  // {path, item}
    for (const x of rootX) if (!rerunWeek || REPORT.test(x.name)) wanted.push({ path: x.name, item: x });

    const master = folder(kids, f.master);
    if (!master) throw new CodedError("folder_missing", { path: f.master });
    const mkids = await g.children(drive, master.id);
    for (const key of ["credit_terms", "client_aliases", "job_references"]) {
      const sub = folder(mkids, f[key]);
      if (!sub) throw new CodedError("folder_missing", { path: `${f.master}/${f[key]}` });
      for (const x of (await g.children(drive, sub.id)).filter(isXlsx)) {
        wanted.push({ path: `${f.master}/${f[key]}/${x.name}`, item: x });
      }
    }
    const tool = folder(mkids, f.tool);
    if (!tool) throw new CodedError("folder_missing", { path: `${f.master}/${f.tool}` });
    const tkids = await g.children(drive, tool.id);
    const so = tkids.find((k) => k.file && k.name === "so-ghi.json");
    if (so) wanted.push({ path: `${f.master}/${f.tool}/so-ghi.json`, item: so });
    const idxItem = tkids.find((k) => k.file && k.name === "reports.json");
    const idx = idxItem ? JSON.parse(new TextDecoder().decode(await g.download(drive, idxItem))) : { weeks: {} };
    idx.weeks ||= {};

    // Báo cáo các tuần gần nhất, tìm theo ID (FIN có thể đã dời chúng ra WeeklyDebtReport/)
    const rootIds = new Set(rootX.map((x) => x.id));
    const recent = Object.keys(idx.weeks).sort().reverse().slice(0, this.d.recentReports || 4);
    for (const wk of recent) {
      if (rootIds.has(idx.weeks[wk].id)) continue;
      const it = await g.itemById(drive, idx.weeks[wk].id);
      if (it?.file && !wanted.some((w) => w.path === `.reports/${it.name}`)) wanted.push({ path: `.reports/${it.name}`, item: it });
    }
    if (rerunWeek) {
      const raw = folder(kids, f.raw);
      const wk = raw && folder(await g.children(drive, raw.id), rerunWeek);
      if (!wk) throw new CodedError("folder_missing", { path: `${f.raw}/${rerunWeek}` });
      for (const x of (await g.children(drive, wk.id)).filter(isXlsx)) wanted.push({ path: `${f.raw}/${rerunWeek}/${x.name}`, item: x });
    }
    const files = await pool(wanted, 4, async (w) => ({
      path: w.path, mtime: epoch(w.item.lastModifiedDateTime), bytes: await g.download(drive, w.item),
    }));

    step("python");
    await this.bootPython();

    step("run");
    const { result, blobs } = await this.worker.send("run", { files, rerunWeek, user, names: f },
      files.map((x) => x.bytes.buffer));
    if (result.status !== "ok") return result;

    step("write");
    const rep = result.report;
    let repItem = null;
    const known = idx.weeks[result.week];
    if (known) {
      try {
        repItem = await g.putById(drive, known.id, blobs[rep]);
      } catch (e) {
        if (e.status !== 404) throw e;           // file cũ đã bị xoá: ghi mới ở gốc
      }
    }
    if (!repItem) repItem = await g.putByPath(drive, this.ws.id, rep, blobs[rep]);
    const soPath = `${f.master}/${f.tool}/so-ghi.json`;
    blobs[soPath] = (await this.worker.send("mark", {
      report: rep, modified: epoch(repItem.lastModifiedDateTime), names: f, path: soPath,
    })).bytes;
    for (const p of result.uploads) {
      if (p === rep) continue;
      const parent = dirName(p) ? await g.ensurePath(drive, this.ws.id, dirName(p)) : this.ws.id;
      await g.putByPath(drive, parent, baseName(p), blobs[p]);
    }
    idx.weeks[result.week] = { id: repItem.id, name: repItem.name, updated: new Date().toISOString(), by: user };
    await g.putByPath(drive, tool.id, "reports.json", new TextEncoder().encode(JSON.stringify(idx, null, 1)));

    step("move");
    const byName = new Map(kids.map((k) => [k.name, k]));
    for (const m of result.moves) {
      const parent = await g.ensurePath(drive, this.ws.id, dirName(m.to));
      await g.move(drive, byName.get(m.from).id, parent);
    }
    return { ...result, reportUrl: repItem.webUrl };
  }
}
