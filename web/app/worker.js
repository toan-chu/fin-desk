// Web Worker: chạy Python (Pyodide + modules/debtor) ngoài luồng giao diện để trang không bị đơ khi tính.
// Mỗi lần chạy dựng lại thư mục /ws trong bộ nhớ theo bố cục workspace SharePoint, gọi pipeline.run, trả về
// kết quả và nội dung các file cần tải lên. Không có gì ghi ra đĩa máy người dùng.
/* global importScripts, loadPyodide */
let pyodide = null;
let booting = null;
const PY = new URL("../py/debtor/", self.location.href);
const WS = "/ws";

const dirOf = (p) => p.slice(0, p.lastIndexOf("/"));

function rmrf(path) {
  const FS = pyodide.FS;
  if (!FS.analyzePath(path).exists) return;
  for (const n of FS.readdir(path)) {
    if (n === "." || n === "..") continue;
    const p = `${path}/${n}`;
    if (FS.isDir(FS.stat(p).mode)) rmrf(p);
    else FS.unlink(p);
  }
  FS.rmdir(path);
}

async function boot(indexURL) {
  importScripts(`${indexURL}pyodide.js`);
  pyodide = await loadPyodide({ indexURL });
  await pyodide.loadPackage("micropip");
  await pyodide.runPythonAsync('import micropip\nawait micropip.install("openpyxl")');
  const man = await (await fetch(new URL(`manifest.json?t=${Date.now()}`, PY))).json();
  for (const f of man.files) {
    const res = await fetch(new URL(`${f}?v=${man.version}`, PY));
    if (!res.ok) throw new Error(`python file ${f}: HTTP ${res.status}`);
    const path = `/app/${f}`;
    pyodide.FS.mkdirTree(dirOf(path));
    pyodide.FS.writeFile(path, new Uint8Array(await res.arrayBuffer()));
  }
  pyodide.runPython('import sys\nsys.dont_write_bytecode = True\nsys.path.insert(0, "/app")\nimport pipeline');
  return { version: man.version, python: pyodide.runPython("import sys; sys.version.split()[0]") };
}

function call(fn, args) {
  pyodide.globals.set("ARGS_JSON", JSON.stringify(args));
  return pyodide.runPython(`import json, pipeline
a = json.loads(ARGS_JSON)
json.dumps(${fn}, ensure_ascii=False, default=str)`);
}

function run({ files, rerunWeek, user, names }) {
  rmrf(WS);
  pyodide.FS.mkdirTree(WS);
  const mtimes = {};
  for (const f of files) {
    const p = `${WS}/${f.path}`;
    pyodide.FS.mkdirTree(dirOf(p));
    pyodide.FS.writeFile(p, f.bytes);
    mtimes[f.path] = f.mtime;
  }
  const result = JSON.parse(call('pipeline.run("/ws", a["rerun_week"], a["user"], a["mtimes"], a["names"])',
    { rerun_week: rerunWeek || null, user, mtimes, names }));
  const blobs = {};
  if (result.status === "ok") for (const p of result.uploads) blobs[p] = pyodide.FS.readFile(`${WS}/${p}`);
  return { result, blobs };
}

function mark({ report, modified, names, path }) {
  call('pipeline.mark_report("/ws", a["report"], a["modified"], a["names"])', { report, modified, names });
  return { bytes: pyodide.FS.readFile(`${WS}/${path}`) };
}

self.onmessage = async (e) => {
  const { id, cmd, args } = e.data;
  try {
    let out;
    if (cmd === "boot") {
      booting ||= boot(args.indexURL).catch((err) => { booting = null; throw err; });
      out = await booting;
    }
    else if (cmd === "run") out = run(args);
    else if (cmd === "mark") out = mark(args);
    else throw new Error(`unknown command ${cmd}`);
    const transfer = [];
    if (out?.blobs) for (const b of Object.values(out.blobs)) transfer.push(b.buffer);
    if (out?.bytes) transfer.push(out.bytes.buffer);
    self.postMessage({ id, ok: true, out }, transfer);
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err?.message || err) });
  }
};
