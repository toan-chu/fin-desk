// Chạy bộ phép thử của modules/debtor bên trong Pyodide.
// Cách dùng: node run.mjs <thư mục module> 
// Mặc định tải openpyxl và pytest qua micropip (cần mạng).
// Không có mạng: đặt WHEELS_DIR trỏ tới thư mục chứa các file .whl (openpyxl, et_xmlfile, pytest, pluggy, iniconfig, packaging, pygments).
import { loadPyodide } from "pyodide";
import fs from "fs";
import path from "path";

const moduleDir = path.resolve(process.argv[2] || "../../modules/debtor");

const py = await loadPyodide();
if (process.env.WHEELS_DIR) {
  const site = py.runPython("import site; site.getsitepackages()[0]");
  for (const w of fs.readdirSync(process.env.WHEELS_DIR).filter((f) => f.endsWith(".whl"))) {
    py.FS.writeFile("/tmp/" + w, fs.readFileSync(path.join(process.env.WHEELS_DIR, w)));
    py.runPython(`import zipfile; zipfile.ZipFile("/tmp/${w}").extractall("${site}")`);
  }
} else {
  await py.loadPackage("micropip");
  await py.runPythonAsync(`import micropip; await micropip.install(["openpyxl", "pytest"])`);
}

py.FS.mkdirTree("/wd");
py.FS.mount(py.FS.filesystems.NODEFS, { root: moduleDir }, "/wd");
const args = ["-p", "no:cacheprovider", "-s", "-p", "no:faulthandler", "-q", "--junitxml=/tmp/ket-qua.xml"];
py.globals.set("ARGS", py.toPy(args));
const t0 = Date.now();
const out = py.runPython(`
import os, sys, io, contextlib, re
os.chdir("/wd"); sys.path.insert(0, "/wd")
import pytest
buf = io.StringIO()
with contextlib.redirect_stdout(buf):
    code = pytest.main(list(ARGS))
xml = open("/tmp/ket-qua.xml").read()
m = re.search(r'<testsuite [^>]*>', xml).group(0)
f"exit={code} " + m
`);
console.log(out);
console.log("Thời gian chạy phép thử:", ((Date.now() - t0) / 1000).toFixed(1), "giây");
process.exit(/exit=0 /.test(out) ? 0 : 1);
