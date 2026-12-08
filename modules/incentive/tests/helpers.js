/* Tiện ích chung cho kiểm thử: dựng DOM giả lập và mồi file vào ô chọn file. */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');                       // modules/incentive
const ENGINE = path.join(ROOT, 'engine');                       // đọc Excel đã tính, dựng phiếu
const WEB = path.join(ROOT, '..', '..', 'web', 'incentive');    // giao diện, CSS, font, thư viện ngoài
const TEMPLATE = path.join(ROOT, 'templates', 'incentive.xlsx');
const ALLOWANCE_TEMPLATE = path.join(ROOT, 'templates', 'allowance.xlsx');

/* Ghép trang để chạy thử trong DOM giả lập: cắm CSS, thư viện, động cơ, giao diện và font vào khuôn
   web/incentive/index.template.html (cùng cách bản đóng gói cũ build.py từng làm). Chỉ dùng cho phép thử. */
function pageHtml() {
  const read = function (p) { return fs.readFileSync(p, 'utf8'); };
  const b64 = function (p) { return fs.readFileSync(p).toString('base64'); };
  const fonts = path.join(WEB, 'assets', 'fonts');
  const css = (read(path.join(WEB, 'fonts.css')) + '\n' + read(path.join(WEB, 'app.css')))
    .replace(/url\((['"]?)(assets\/fonts\/[^)'"]+)\1\)/g, function (m, q, rel) {
      return "url('data:font/woff2;base64," + b64(path.join(WEB, rel)) + "')";
    });
  const parts = {
    __CSS__: css,
    __XLSX__: read(path.join(WEB, 'vendor', 'xlsx.full.min.js')),
    __JSPDF__: read(path.join(WEB, 'vendor', 'jspdf.umd.min.js')),
    __AUTOTABLE__: read(path.join(WEB, 'vendor', 'jspdf.plugin.autotable.min.js')),
    __JSZIP__: read(path.join(WEB, 'vendor', 'jszip.min.js')),
    __CORE__: read(path.join(ENGINE, 'core.js')),
    __BONUS__: read(path.join(ENGINE, 'bonus.js')),
    __PAYSLIP__: read(path.join(ENGINE, 'payslip.js')),
    __BONUSSLIP__: read(path.join(ENGINE, 'bonusslip.js')),
    __UI__: read(path.join(WEB, 'ui.js')),
    __LOGO__: 'data:image/png;base64,' + b64(path.join(WEB, 'assets', 'logo.png')),
    __FONT_M400__: b64(path.join(fonts, 'ttf', 'montserrat-400.ttf')),
    __FONT_M700__: b64(path.join(fonts, 'ttf', 'montserrat-700.ttf')),
    __FONT_Q400__: b64(path.join(fonts, 'ttf', 'quicksand-400.ttf')),
    __FONT_Q700__: b64(path.join(fonts, 'ttf', 'quicksand-700.ttf'))
  };
  let html = read(path.join(WEB, 'index.template.html'));
  Object.keys(parts).forEach(function (k) {
    const token = '/*' + k + '*/';
    if (html.indexOf(token) === -1) throw new Error('Khuôn trang không có chỗ cắm ' + token);
    const i = html.indexOf(token);
    html = html.slice(0, i) + parts[k] + html.slice(i + token.length);
  });
  return html;
}

/* File có số liệu thật. Không nằm trong git — chỉ có trên máy người dùng. */
function masterPath() {
  const p = process.env.INCAL_MASTER || path.join(ROOT, '2026Q1_Incentive_MASTER.xlsx');
  return fs.existsSync(p) ? p : null;
}

function skipNoMaster(what) {
  console.log('BỎ QUA ' + what + ': không tìm thấy file Excel có số liệu.');
  console.log('  Đặt file vào ' + path.join(ROOT, '2026Q1_Incentive_MASTER.xlsx'));
  console.log('  hoặc chạy: INCAL_MASTER=/duong/dan/file.xlsx npm test');
}

/* File phụ cấp có số liệu thật. Cũng không nằm trong git. */
function bonusMasterPath() {
  const p = process.env.INCAL_BONUS_MASTER ||
    path.join(ROOT, '2026M08_PhuCap_MASTER.xlsx');
  return fs.existsSync(p) ? p : null;
}

function skipNoBonusMaster(what) {
  console.log('BỎ QUA ' + what + ': không tìm thấy file Excel phụ cấp có số liệu.');
  console.log('  Đặt file vào ' + path.join(ROOT, '2026M08_PhuCap_MASTER.xlsx'));
  console.log('  hoặc chạy: INCAL_BONUS_MASTER=/duong/dan/file.xlsx node smoke-bonus.js');
}

/* Tạo bản sao của file gốc nhưng đổi nhãn kỳ — dùng để thử dashboard nhiều kỳ.
   Sửa thẳng trong gói zip nên giữ nguyên giá trị Excel đã lưu. */
function cloneWithPeriod(srcPath, fromLabel, toLabel) {
  const AdmZip = requireZip();
  const zip = new AdmZip(srcPath);
  const entry = zip.getEntry('xl/sharedStrings.xml');
  const xml = entry.getData().toString('utf8');
  if (xml.indexOf('<t>' + fromLabel + '</t>') === -1) {
    throw new Error('Không thấy nhãn kỳ "' + fromLabel + '" trong file gốc.');
  }
  zip.updateFile(entry, Buffer.from(xml.replace('<t>' + fromLabel + '</t>', '<t>' + toLabel + '</t>'), 'utf8'));
  return zip.toBuffer();
}

/* Giả lập file đã có công thức nhưng chưa được Excel ghi cache kết quả. */
function cloneWithoutFormulaCache(srcPath) {
  const XLSX = require(path.join(WEB, 'vendor', 'xlsx.full.min.js'));
  const wb = XLSX.read(fs.readFileSync(srcPath), { type: 'buffer', cellFormula: true });
  Object.keys(wb.Sheets).forEach(function (sheetName) {
    const ws = wb.Sheets[sheetName];
    Object.keys(ws).forEach(function (addr) {
      const cell = ws[addr];
      if (!cell || !cell.f) return;
      delete cell.v; delete cell.w;
    });
  });
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}
function requireZip() {
  try { return require('adm-zip'); }
  catch (e) { throw new Error('Thiếu adm-zip. Chạy: npm install'); }
}

/* Mở công cụ trong DOM giả lập, bù các thứ jsdom chưa có. */
function openTool() {
  const errs = [];
  const dom = new JSDOM(pageHtml(), {
    runScripts: 'dangerously', url: 'file:///t/',
    beforeParse: function (w) {
      w.addEventListener('error', function (e) { errs.push('lỗi trang: ' + e.message); });
      w.HTMLCanvasElement.prototype.getContext = canvasContext;
    }
  });
  const w = dom.window;
  function canvasContext() {
    const noop = function () { };
    return new Proxy({}, {
      get: function (t, k) {
        if (k === 'measureText') return function () { return { width: 20 }; };
        if (k === 'createLinearGradient') return function () { return { addColorStop: noop }; };
        if (k === 'canvas') return {};
        return noop;
      }, set: function () { return true; }
    });
  }
  w.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  w.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
  w.print = function () { };
  w.URL.createObjectURL = function () { return 'blob:x'; };
  w.URL.revokeObjectURL = function () { };

  return {
    w: w, errs: errs,
    $: function (s) { return w.document.querySelector(s); },
    $$: function (s) { return Array.prototype.slice.call(w.document.querySelectorAll(s)); },
    /* items: [{name, buffer}] */
    feed: function (inputSel, items) {
      w.FileReader = function () {
        this.readAsArrayBuffer = function (f) {
          this.result = new w.Uint8Array(items[f.__i].buffer).buffer;
          setTimeout(function () { this.onload(); }.bind(this), 0);
        }.bind(this);
      };
      const files = items.map(function (it, i) { return { name: it.name, __i: i }; });
      const inp = w.document.querySelector(inputSel);
      Object.defineProperty(inp, 'files', { value: files, configurable: true });
      inp.dispatchEvent(new w.Event('change'));
    }
  };
}

function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

let failed = 0;
function check(label, actual, expected) {
  const ok = String(actual) === String(expected);
  if (!ok) failed++;
  console.log((ok ? '  ✓ ' : '  ✗ ') + label + ': ' + actual + (ok ? '' : '   (mong đợi ' + expected + ')'));
  return ok;
}
function finish() {
  console.log(failed ? '\nTHẤT BẠI: ' + failed + ' tiêu chí không đạt.' : '\nĐẠT toàn bộ tiêu chí.');
  process.exit(failed ? 1 : 0);
}

module.exports = {
  ROOT, ENGINE, WEB, TEMPLATE, ALLOWANCE_TEMPLATE, pageHtml, masterPath, skipNoMaster,
  bonusMasterPath, skipNoBonusMaster,
  cloneWithPeriod, cloneWithoutFormulaCache, openTool, wait, check, finish
};
