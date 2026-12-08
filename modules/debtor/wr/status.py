# -*- coding: utf-8 -*-
"""Trạng thái cho trang Trạng thái trên web: gom file input theo tuần (kỳ đọc bên trong file), lần chạy gần nhất,
lệnh bấm gần nhất và nhật ký. Mỗi lần quét, tool ghi `<workspace>/_tool/trang-thai.js` (window.WD_STATUS = {...}).
Chuyển từ wr/vanhanh.py (WR-16); bỏ phần .bat và link weeklydebtor:// của bản chạy trên Windows."""
from __future__ import annotations

import datetime as dt
import json
import os
import re
from pathlib import Path
from typing import Dict, List, Optional


TEP_JS = "trang-thai.js"
TEP_JSON = "trang-thai.json"                  # lần chạy / lệnh gần nhất (giữ qua các lần ghi)
TEP_CACHE = "trang-thai-cache.json"           # kết quả nhận dạng file (đọc file Misa chậm)
LOAI = {"tong-hop": "TH phải thu", "chi-tiet": "CT phải thu", "phai-tra": "TH phải trả",
        "ban-hang": "Bán hàng", "so-chi-tiet": "Sổ chi tiết 131", "sms": "SMS AR-AP"}
CAN_DU = ("tong-hop", "chi-tiet", "phai-tra", "ban-hang", "so-chi-tiet", "sms")
TIEN_TO = ("[DONE] ", "[LOI] ")
SO_FILE_TOI_DA = 60          # chỉ xét chừng này file mới nhất trong input (đỡ chậm)
SO_NGAY_XET = 75
SO_TUAN_HIEN = 8


def ten_goc(ten: str) -> str:
    for t in TIEN_TO:
        if ten.startswith(t):
            return ten[len(t):]
    return ten


def thu_muc_tool(cfg) -> Path:
    """_tool cạnh dashboard (thư mục gốc workspace) — dashboard nạp `_tool/trang-thai.js` theo đường dẫn tương đối."""
    return Path(cfg.ra) / "_tool"


def _ngay(s):
    return dt.date.fromisoformat(s) if s else None


def nhan_dang(files: List[Path], cache_path: Path) -> Dict[Path, dict]:
    """{file: {loai, tu, den}} — có cache theo (tên gốc, cỡ, giờ sửa) vì đổi tên [DONE] không đổi nội dung."""
    try:
        cache = json.loads(cache_path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        cache = {}
    from job import _phan_loai               # dùng đúng cách nhận dạng của lần chạy thật
    from . import chitiet, misa
    ra, moi = {}, {}
    for f in files:
        st = f.stat()
        k = f"{ten_goc(f.name)}|{st.st_size}|{int(st.st_mtime)}"
        v = cache.get(k)
        if v is None:
            v = {"loai": "khong-ro", "tu": None, "den": None}
            try:
                pl = _phan_loai([f])
                loai = next((l for l, ds in pl.items() if l != "la" and ds), None)
                if loai:
                    v["loai"] = loai
                    if loai in ("tong-hop", "phai-tra"):
                        t = (misa.doc_tong_hop if loai == "tong-hop" else misa.doc_phai_tra)(f)
                        v["tu"], v["den"] = t.tu_ngay.isoformat(), t.den_ngay.isoformat()
                    elif loai == "chi-tiet":
                        tu, den = chitiet.ky_cua(f)
                        v["tu"], v["den"] = tu.isoformat(), den.isoformat()
            except Exception:
                pass
        moi[k] = v
        ra[f] = v
    try:
        cache_path.parent.mkdir(parents=True, exist_ok=True)
        cache_path.write_text(json.dumps(moi, ensure_ascii=False), encoding="utf-8")
    except OSError:
        pass
    return ra


_TOKEN = re.compile(r"(\d{4})_W(\d{1,2})(?!\d)", re.I)


def _token(ten: str) -> Optional[str]:
    m = _TOKEN.search(ten)
    return f"{m.group(1)}W{int(m.group(2)):02d}" if m else None


def gom_tuan(vao: Path, ra: Path, hom_nay: Optional[dt.date] = None, cache_path: Optional[Path] = None) -> List[dict]:
    """Gom file input (cả [DONE]) theo kỳ đọc BÊN TRONG file. Khoá kỳ = ngày cuối kỳ của Tổng hợp phải thu / phải trả;
    Chi tiết 131 vào kỳ cùng ngày, không có thì kỳ gần nhất trước nó (tool tự cắt); file không ghi kỳ (Bán hàng, Sổ chi
    tiết, SMS) theo mã tuần trong tên (…_W46_…), không có thì theo giờ xuất gần nhất."""
    from . import baocao
    hom_nay = hom_nay or dt.date.today()
    gioi_han = dt.datetime.now().timestamp() - SO_NGAY_XET * 86400
    files = [f for f in Path(vao).glob("*.xlsx") if not f.name.startswith("~$") and f.stat().st_mtime >= gioi_han]
    files = sorted(files, key=lambda f: -f.stat().st_mtime)[:SO_FILE_TOI_DA]
    nd = nhan_dang(files, cache_path or (Path(ra) / "_tool" / TEP_CACHE))
    nhom: Dict[str, dict] = {}

    def lay(den: dt.date) -> dict:
        k = den.isoformat()
        return nhom.setdefault(k, {"den": k, "tu": None, "file": []})

    def them(g, f, v):
        g["file"].append((f, v))

    cho_ct, khong_ky, la = [], [], []
    for f, v in nd.items():
        if v["loai"] in ("tong-hop", "phai-tra"):
            g = lay(_ngay(v["den"]))
            if v["loai"] == "tong-hop" or not g["tu"]:
                g["tu"] = v["tu"]
            them(g, f, v)
        elif v["loai"] == "chi-tiet":
            cho_ct.append((f, v))
        elif v["loai"] in LOAI:
            khong_ky.append((f, v))
        else:
            la.append((f, v))
    # mã tuần trong tên (…_W46_…) CHỈ lấy từ file có kỳ chắc chắn (TH phải thu / phải trả) — lỗi 18/11: CT phải thu W45
    # xuất tới 30/11 bị xếp vào W46, rồi Bán hàng / Sổ CT / SMS W45 bám theo mã W45 của nó → "Chạy lại W46" bỏ [DONE] cả W45
    ma_tuan: Dict[str, str] = {}
    for k, g in nhom.items():
        for x, v in sorted(g["file"], key=lambda t: t[1]["loai"] != "tong-hop"):
            tk = _token(ten_goc(x.name))
            if tk:
                ma_tuan.setdefault(tk, k)
                g.setdefault("token", tk)
    hop = lambda g, tk: not tk or g.get("token") in (None, tk)        # nhóm không mang mã tuần khác
    for f, v in cho_ct:
        den, tk = _ngay(v["den"]), _token(ten_goc(f.name))
        if tk and tk in ma_tuan:
            them(nhom[ma_tuan[tk]], f, v)
            continue
        if v["den"] in nhom and hop(nhom[v["den"]], tk):
            them(nhom[v["den"]], f, v)
            continue
        truoc = [k for k in nhom if k != "khong-ro" and _ngay(k) < den and (den - _ngay(k)).days <= 40 and hop(nhom[k], tk)]
        them(nhom[max(truoc)] if truoc else nhom.setdefault("khong-ro", {"den": None, "tu": None, "file": []}), f, v)
    for f, v in khong_ky:
        tk = _token(ten_goc(f.name))
        g = nhom[ma_tuan[tk]] if tk and tk in ma_tuan else None
        if g is None:
            mt = f.stat().st_mtime
            gan = [(min(abs(x.stat().st_mtime - mt) for x, _ in g_["file"]), k) for k, g_ in nhom.items()
                   if k != "khong-ro" and g_["file"] and hop(g_, tk)]
            if gan and min(gan)[0] <= 3 * 86400:
                g = nhom[min(gan)[1]]
        if g is None:
            g = nhom.setdefault("khong-ro", {"den": None, "tu": None, "file": []})
        them(g, f, v)

    ds = []
    for g in nhom.values():
        den, tu = _ngay(g["den"]), _ngay(g["tu"])
        co = {}
        for f, v in g["file"]:
            co.setdefault(v["loai"], []).append((f, v))
        cb = []
        if den and den > hom_nay:
            cb.append(f"Kỳ đến {den:%d/%m/%Y} — sau hôm nay. Xuất sai kỳ? Kỳ báo cáo là thứ Bảy → thứ Sáu.")
        thieu = [LOAI[l] for l in CAN_DU if l not in co]
        if den and "tong-hop" in co and "phai-tra" not in co:
            khac = [x for x in nhom.values() if x is not g and any(v["loai"] == "phai-tra" for _, v in x["file"])]
            for x in khac:
                cb.append(f"TH phải thu đến {den:%d/%m/%Y} nhưng TH phải trả đến {_ngay(x['den']):%d/%m/%Y} — xuất lại "
                          "cho cùng kỳ.")
        if den and "phai-tra" in co and "tong-hop" not in co:
            cb.append(f"Có TH phải trả đến {den:%d/%m/%Y} nhưng chưa có TH phải thu cùng kỳ.")
        for l, xs in co.items():
            if len(xs) > 1 and l in LOAI:
                cb.append(f"{len(xs)} file {LOAI[l]} — tool dùng file mới nhất.")
        ghi = []
        for f, v in co.get("chi-tiet", []):
            d, d0 = _ngay(v["den"]), _ngay(v["tu"])
            if d0 and d0 > dt.date(2022, 1, 1):
                cb.append(f"CT phải thu chỉ xuất từ {d0:%d/%m/%Y} — cần từ 01/01/2022 (hoá đơn cũ hơn không có ngày, tuổi "
                          "nợ bị tính trẻ hơn thực tế).")
            if den and d and d < den:
                cb.append(f"CT phải thu chỉ đến {d:%d/%m/%Y}, thiếu so với kỳ {den:%d/%m/%Y}.")
            elif den and d and d > den:
                ghi.append(f"CT phải thu xuất tới {d:%d/%m/%Y} — tool tự cắt về {den:%d/%m/%Y}.")
        gio = [f.stat().st_mtime for f, _ in g["file"]]
        if len(gio) > 1 and max(gio) - min(gio) > 86400:
            cb.append("Các file xuất cách nhau hơn 1 ngày — số Misa đổi theo lúc xuất, nên xuất cùng lúc.")
        bao_cao = []
        if den and tu:
            goc = Path(baocao.ten_file_bao_cao(tu, den)).stem
            bao_cao = sorted((p.name for p in Path(ra).glob(goc + "*.xlsx")), key=lambda n: ("chay lai" in n, n))
        tuan = f"W{den.isocalendar()[1]:02d}" if den else "Không rõ kỳ"
        if den and den > hom_nay:
            tuan = "⚠ Kỳ sai"
        nhan = (f"{tuan} · {tu:%d/%m} → {den:%d/%m/%Y}" if den and tu else
                f"{tuan} · đến {den:%d/%m/%Y}" if den else "File chưa xếp được vào kỳ nào")
        ds.append({
            "den": g["den"], "tu": g["tu"], "nhan": nhan, "bao_cao": bao_cao, "thieu": thieu, "canh_bao": cb,
            "ghi_chu": ghi, "co_done": any(f.name.startswith(TIEN_TO) for f, _ in g["file"]),
            "co_cho": any(not f.name.startswith(TIEN_TO) for f, _ in g["file"]), "token": g.get("token"),
            "file": [{"ten": f.name, "loai": LOAI.get(v["loai"], "Không nhận ra"),
                      "ky": _ky(v),
                      "lech": bool(den and v["den"] and v["loai"] in ("tong-hop", "phai-tra") and _ngay(v["den"]) > hom_nay),
                      "trang_thai": ("DONE" if f.name.startswith("[DONE]") else "LỖI" if f.name.startswith("[LOI]")
                                     else "Chờ chạy"),
                      "gio": dt.datetime.fromtimestamp(f.stat().st_mtime).strftime("%d/%m %H:%M")}
                     for f, v in sorted(g["file"], key=lambda x: CAN_DU.index(x[1]["loai"]) if x[1]["loai"] in CAN_DU
                                        else 9)],
        })
    if la:
        ds.append({"den": None, "tu": None, "nhan": "File không nhận ra", "bao_cao": [], "thieu": [], "ghi_chu": [],
                   "co_cho": False,
                   "canh_bao": ["Không phải file Misa / SMS tool đọc được — kiểm tra lại file xuất."], "co_done": False,
                   "file": [{"ten": f.name, "loai": "Không nhận ra", "ky": "", "lech": False,
                             "trang_thai": "DONE" if f.name.startswith("[DONE]") else "—",
                             "gio": dt.datetime.fromtimestamp(f.stat().st_mtime).strftime("%d/%m %H:%M")}
                            for f, _ in la]})
    ds.sort(key=lambda g: g["den"] or "", reverse=True)
    return ds[:SO_TUAN_HIEN]


def _ky(v: dict) -> str:
    tu, den = _ngay(v["tu"]), _ngay(v["den"])
    if not (tu and den):
        return ""
    return f"{tu:%d/%m}{'' if tu.year == den.year else f'/{tu.year}'} → {den:%d/%m/%Y}"


def file_cua_tuan(vao: Path, ra: Path, den: str) -> List[Path]:
    """Mọi file input (cả [DONE] / [LOI]) của kỳ có ngày cuối `den` (YYYY-MM-DD)."""
    g = next((g for g in gom_tuan(vao, ra) if g["den"] == den), None)
    if not g:
        return []
    # chặn thêm: file mang mã tuần KHÁC mã của kỳ (…_W45_… trong kỳ W46) không bao giờ bị đụng tới
    return [Path(vao) / x["ten"] for x in g["file"]
            if not (g.get("token") and _token(ten_goc(x["ten"])) not in (None, g["token"]))]


# --- trang-thai.js -------------------------------------------------------------------------------------------------

def _doc_json(p: Path) -> dict:
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def ghi_trang_thai(cfg, lan_chay: Optional[dict] = None, lenh: Optional[dict] = None,
                   nhat_ky: Optional[Path] = None) -> Path:
    """Ghi `_tool/trang-thai.js` cho trang Trạng thái. lan_chay / lenh: kết quả lần chạy nền / lệnh bấm gần nhất (giữ bản cũ
    nếu không truyền). Không bao giờ ném lỗi ra ngoài."""
    tm = thu_muc_tool(cfg)
    tm.mkdir(parents=True, exist_ok=True)
    cu = _doc_json(tm / TEP_JSON)
    if lan_chay is not None:
        cu["lan_chay"] = lan_chay
        if lan_chay.get("ket_qua") == "ok":
            cu["lan_ok"] = lan_chay                 # lần ra báo cáo gần nhất — giữ khi các lần sau input trống
    if lenh is not None:
        cu["lenh"] = lenh
    (tm / TEP_JSON).write_text(json.dumps(cu, ensure_ascii=False, indent=1), encoding="utf-8")
    try:
        tuan = gom_tuan(cfg.vao, cfg.ra, cache_path=tm / TEP_CACHE)
    except Exception as loi:
        tuan = [{"den": None, "tu": None, "nhan": "Không đọc được thư mục input", "file": [], "bao_cao": [],
                 "thieu": [], "ghi_chu": [], "co_done": False, "canh_bao": [str(loi)]}]
    dong = []
    if nhat_ky and Path(nhat_ky).exists():
        try:
            dong = Path(nhat_ky).read_text(encoding="utf-8", errors="replace").splitlines()[-25:][::-1]
        except OSError:
            pass
    tt = {
        "tao_luc": dt.datetime.now().strftime("%d/%m/%Y %H:%M"), "hom_nay": dt.date.today().isoformat(),
        "workspace": str(cfg.ra), "input": str(cfg.vao),
        "lan_chay": cu.get("lan_chay"), "lan_ok": cu.get("lan_ok"),
        "lenh": cu.get("lenh"),
        "tuan": tuan, "nhat_ky": dong,
    }
    p = tm / TEP_JS
    tam = p.with_suffix(".tmp")
    tam.write_text("window.WD_STATUS = " + json.dumps(tt, ensure_ascii=False) + ";\n", encoding="utf-8")
    os.replace(tam, p)
    return p
