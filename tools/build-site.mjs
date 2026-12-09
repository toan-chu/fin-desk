// Dựng thư mục _site/ cho GitHub Pages: web/ + mã Python mà trình duyệt cần để chạy công nợ tuần.
// Cách dùng (ở gốc repo): node tools/build-site.mjs
// _site/ là sản phẩm dựng, không đưa vào git. Chỉ chép mã và mẫu Excel rỗng; không có dữ liệu thật.
import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "_site");
const DEBTOR = path.join(ROOT, "modules", "debtor");
// Đúng những file pipeline.py cần lúc chạy; phép thử, script bảo trì và vỏ cũ actions.py không lên web
const PY_FILES = ["pipeline.py", "job.py", "template/Bang_cong_no_MAU_CHUAN.xlsx",
  ...fs.readdirSync(path.join(DEBTOR, "wr")).filter((f) => f.endsWith(".py")).map((f) => `wr/${f}`)];

function version() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 12);
  try {
    return execSync("git rev-parse --short=12 HEAD", { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return `local-${Date.now()}`;
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
// web/tests/ là phép thử chạy bằng Node, không lên trang
const TESTS = path.join(ROOT, "web", "tests");
fs.cpSync(path.join(ROOT, "web"), OUT, { recursive: true, filter: (p) => !p.startsWith(TESTS) });
const dest = path.join(OUT, "py", "debtor");
for (const f of PY_FILES) {
  fs.mkdirSync(path.dirname(path.join(dest, f)), { recursive: true });
  fs.copyFileSync(path.join(DEBTOR, f), path.join(dest, f));
}
const manifest = { version: version(), files: PY_FILES };
fs.writeFileSync(path.join(dest, "manifest.json"), JSON.stringify(manifest, null, 1));
fs.writeFileSync(path.join(OUT, ".nojekyll"), "");
console.log(`_site/ dựng xong: web/ + ${PY_FILES.length} file Python, phiên bản ${manifest.version}`);
