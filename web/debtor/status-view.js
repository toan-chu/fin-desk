/* WR-16 (user 17/11): tab "⚙ Vận hành" cho FIN — chỉ hiện khi dashboard nằm trong workspace có _tool/trang-thai.js
   (tool ghi file này sau mỗi lần chạy nền). Dashboard gửi ra ngoài không có file đó → tab ẩn.
   Nút bấm là link weeklydebtor://… — tool đã đăng ký trên máy FIN, gọi tools/lenh.py của repo. */
(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ngay = (iso) => (iso ? iso.split("-").reverse().join("/") : "");
  const TEN_BAT = {
    "1_Khoi_tao_workspace.bat": ["Cài đặt lại workspace", "Chọn lại thư mục workspace, cài lại lịch chạy 15 phút"],
    "2_Kiem_tra_ghep_khach.bat": ["Kiểm tra ghép khách", "Xem tool đã ghép đúng khách SMS ↔ Misa chưa"],
    "3_Sua_lich_chay.bat": ["Sửa lịch chạy", "Sau khi đổi tên / chuyển thư mục tool"],
  };
  const ICON = { ok: "✅", trong: "ℹ️", cho: "⏳", chua_du: "⚠️", loi: "❌" };
  let S = null, chon = null, truoc = null;

  function nap(xong) {
    const cu = document.getElementById("wdStatus");
    if (cu) cu.remove();
    window.WD_STATUS = undefined;
    const sc = document.createElement("script");
    sc.id = "wdStatus";
    sc.src = "_tool/trang-thai.js?t=" + Date.now();
    sc.onload = () => { S = window.WD_STATUS || null; xong && xong(); };
    sc.onerror = () => { S = null; xong && xong(); };
    document.head.appendChild(sc);
  }

  function hien() {
    const on = !!S && location.hash.startsWith("#van-hanh");
    const ops = $("#ops");
    if (on) {
      if (!truoc) truoc = { drop: $("#drop").hidden, app: $("#app").hidden, err: $("#err").hidden };
      $("#drop").hidden = $("#app").hidden = $("#err").hidden = true;
      ops.hidden = false;
      ve();
    } else if (!ops.hidden) {
      ops.hidden = true;
      if (truoc) { $("#drop").hidden = truoc.drop; $("#app").hidden = truoc.app; $("#err").hidden = truoc.err; truoc = null; }
      window.dispatchEvent(new Event("resize"));      // biểu đồ vẽ lại đúng bề rộng sau khi hiện lại
    }
    $("#btnOps").classList.toggle("on", on);
  }

  const link = (viec, ts) => `${S.giao_thuc}://${viec}` + (ts ? "?" + new URLSearchParams(ts).toString() : "");
  const nut = (href, chu, lop, tieu_de) =>
    `<a class="btn ${lop || ""} wd-cmd" href="${esc(href)}" title="${esc(tieu_de || "")}">${chu}</a>`;

  function ve() {
    if (!S) return;
    const t = S.tuan || [];
    if (!t.some((x) => x.den === chon)) chon = (t.find((x) => x.den) || t[0] || {}).den || null;
    const g = t.find((x) => x.den === chon) || t[0];
    const lc = S.lan_chay || {}, lo = S.lan_ok, ln = S.lenh;
    let h = `<div class="sec-head"><h2>Vận hành</h2><p>Chỉ hiện trên máy cài tool. Đọc lúc ${esc(S.tao_luc)} —
      bấm <b>Làm mới</b> để xem kết quả mới nhất.</p></div>
      <div class="card wd-head">
        <div class="wd-st">
          <div><span class="wd-ic">${ICON[lc.ket_qua] || "ℹ️"}</span><b>Lần quét gần nhất ${esc(lc.luc || "")}</b>
            <div class="wd-msg">${esc(lc.thong_diep || "—")}</div></div>
          ${lo && lo !== lc && lo.luc !== lc.luc ? `<div class="wd-sub">✅ Lần ra báo cáo gần nhất ${esc(lo.luc)}: ${esc(lo.thong_diep)}</div>` : ""}
          ${ln ? `<div class="wd-sub ${ln.ok ? "" : "bad"}">🖱 Lệnh bấm gần nhất ${esc(ln.luc)}: ${esc(ln.thong_diep)}</div>` : ""}
        </div>
        <div class="wd-act">${nut(link("chay-ngay"), "▶ Chạy ngay", "", "Chạy tool ngay với các file đang có trong input")}
          <button class="btn ghost" id="wdReload" type="button">⟳ Làm mới</button></div>
      </div>`;
    if (!S.link_ok) {
      h += `<p class="wd-warn">Máy này chưa đăng ký nút bấm (chỉ làm được trên máy Windows cài tool, sau lần chạy nền đầu tiên).
        Các nút bên dưới sẽ không chạy.</p>`;
    }
    h += `<div class="card mt"><div class="wd-row"><h3>File input theo tuần</h3>
        <select id="wdTuan">${t.map((x) => `<option value="${esc(x.den || "")}" ${x === g ? "selected" : ""}>${esc(x.nhan)}${x === t[0] ? " (mới nhất)" : ""}</option>`).join("")}</select></div>`;
    if (!g) {
      h += `<p class="empty">Thư mục input chưa có file nào.</p>`;
    } else {
      h += `<p class="sub">Kỳ đọc <b>bên trong</b> từng file, không theo tên file.
        ${g.bao_cao.length ? `Đã có báo cáo: <b>${g.bao_cao.map(esc).join("</b>, <b>")}</b>` : "Chưa có báo cáo của kỳ này."}</p>`;
      g.canh_bao.forEach((c) => (h += `<p class="wd-bad">⚠ ${esc(c)}</p>`));
      if (g.thieu.length) h += `<p class="wd-warn">Thiếu: ${g.thieu.map(esc).join(" · ")}</p>`;
      g.ghi_chu.forEach((c) => (h += `<p class="wd-note">${esc(c)}</p>`));
      h += `<div class="table-wrap"><table class="tbl"><tr><th>File</th><th>Loại</th><th>Kỳ</th><th>Xuất lúc</th><th>Trạng thái</th></tr>`;
      g.file.forEach((f) => (h += `<tr><td>${esc(f.ten)}</td><td>${esc(f.loai)}</td><td class="${f.lech ? "wd-lech" : ""}">${esc(f.ky || "—")}</td>
        <td>${esc(f.gio)}</td><td><span class="wd-tt wd-${f.trang_thai === "DONE" ? "done" : f.trang_thai === "LỖI" ? "loi" : "cho"}">${esc(f.trang_thai)}</span></td></tr>`));
      h += `</table></div>`;
      if (g.den) {
        h += `<div class="wd-run">` + (g.co_done
          ? nut(link("chay-lai", { den: g.den }), "↻ Chạy lại tuần này", "", "Bỏ chữ [DONE] ở mọi file của tuần này rồi chạy ngay")
            + `<span>Bỏ chữ [DONE] ở cả ${g.file.filter((f) => f.trang_thai !== "Chờ chạy").length} file của tuần đã chọn rồi chạy ngay.
               Đã xuất lại file nào thì thả file mới vào input trước — tool dùng file mới, giữ nguyên file cũ.</span>`
          : `<span>Các file tuần này chưa chạy — bấm <b>▶ Chạy ngay</b> ở trên.</span>`) + `</div>`;
        if (g.co_cho && g.bao_cao.length) {
          h += `<div class="wd-run">` + nut(link("danh-dau-done", { den: g.den }), "✓ Đánh dấu đã chạy", "ghost",
              "Gắn lại chữ [DONE] cho các file 'Chờ chạy' của tuần này — không chạy tool") +
            `<span>Tuần này đã có báo cáo mà vẫn còn file "Chờ chạy" (ví dụ file bị bỏ [DONE] nhầm, hoặc file thừa): gắn lại
             [DONE] để tool không đụng tới nữa. Không chạy tool, không tạo báo cáo mới.</span></div>`;
        }
      }
    }
    h += `</div>`;
    if ((S.bat || []).length) {
      h += `<div class="card mt"><h3>Công cụ</h3><p class="sub">Các file .bat trong thư mục tool trên máy này — bấm là mở, như nháy đúp.</p><div class="wd-bat">`;
      S.bat.forEach((b) => {
        const [ten, mo] = TEN_BAT[b] || [b.replace(/\.bat$/i, "").replace(/^\d+_/, "").replace(/_/g, " "), ""];
        h += `<a class="wd-batbtn wd-cmd" href="${esc(link("bat", { ten: b }))}"><b>${esc(ten)}</b><small>${esc(mo || b)}</small></a>`;
      });
      h += `</div></div>`;
    }
    h += `<div class="card mt"><h3>Nhật ký</h3><p class="sub">25 dòng gần nhất, mới nhất ở trên. Đầy đủ: _tool\\runner.log trong workspace.</p>
      <pre class="wd-log">${(S.nhat_ky || []).map(esc).join("\n") || "—"}</pre>
      <p class="wd-path">Tool: ${esc(S.repo)} · Workspace: ${esc(S.workspace)}</p></div>
      <div class="wd-toast" id="wdToast" hidden></div>`;
    $("#ops").innerHTML = h;
    $("#wdReload").onclick = () => lam_moi("Đã đọc lại trạng thái.");
    $("#wdTuan") && ($("#wdTuan").onchange = (e) => { chon = e.target.value; ve(); });
    document.querySelectorAll("#ops .wd-cmd").forEach((a) => a.addEventListener("click", () => {
      bao("Đã gửi lệnh. Lần đầu trình duyệt hỏi “Mở Weekly debtor?” → chọn Mở (tick Luôn cho phép). " +
          "Trang tự làm mới sau 15 giây và 1 phút.");
      setTimeout(() => lam_moi(), 15000);
      setTimeout(() => lam_moi(), 60000);
    }));
  }

  function bao(chu) {
    const el = $("#wdToast");
    if (!el) return;
    el.textContent = chu; el.hidden = false;
    clearTimeout(bao.h); bao.h = setTimeout(() => (el.hidden = true), 8000);
  }
  function lam_moi(chu) { nap(() => { if (!S) return; ve(); if (chu) bao(chu); }); }

  window.addEventListener("hashchange", hien);
  $("#file").addEventListener("change", () => { if (!$("#ops").hidden) location.hash = "#tong-quan"; });
  nap(() => { if (!S) return; $("#btnOps").hidden = false; hien(); });
})();
