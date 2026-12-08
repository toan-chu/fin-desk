# -*- coding: utf-8 -*-
"""WR-17 (mail CEO + Head FIN 18/11): 3 tiêu chí nâng hạng — T1 quá hạn ≥ X · T2 dư nợ > hạn mức (HĐ / tạm tính) ·
T3 (chưa có HĐ HOẶC khách mới) VÀ dư nợ ≥ Y = X/2. Bỏ N (hoá đơn trả trễ), nâng thẳng Đỏ, Không nâng hạng. Báo cáo HIỆN
CÔNG THỨC (Tham số → Đánh giá → AR Risk), AR Risk tô cả hàng tông nhạt. Dữ liệu GIẢ."""
import datetime as dt
import shutil
import subprocess
import sys
import time
from pathlib import Path

import openpyxl
import pytest

GOC = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(GOC))
sys.path.insert(0, str(GOC / "tests"))

from wr import khachhang as kh, tindung  # noqa: E402
from wr import thuonghieu as th  # noqa: E402
import job  # noqa: E402
from test_wr4 import A, B, _tha_4_file, ws  # noqa: E402,F401

D = dt.date


def _r(nhom, co_hd=None, nhom_kh="Lâu năm", han_muc_ap=None, ly_do="có lý do"):
    T = sum(nhom)
    r = tindung.DongRuiRo(ma="X", ten="X", credit_term="30 days", dau_ky=T, tang=0, giam=0, cuoi_ky=T,
                          nhom=list(nhom), salesman="S", job="", ly_do=ly_do, tt_total=T, tt_qua_han=0, tt_61=0,
                          co_tuan_truoc=True, nhap_bo_sung=0)
    r.co_hd, r.nhom_kh, r.han_muc_ap = co_hd, nhom_kh, han_muc_ap
    return tindung.danh_gia_mau5(r, x=1_000, y=500)


def test_ba_tieu_chi_ceo():
    assert _r([0, 900, 0, 0, 0, 0]).tieu_chi == [0, 0, 0]
    assert _r([0, 1_000, 0, 0, 0, 0]).tieu_chi[0] == 1, "T1: quá hạn ≥ X"
    assert _r([0, 100, 0, 0, 0, 0], han_muc_ap=50).tieu_chi[1] == 1, "T2: dư nợ > hạn mức"
    assert _r([0, 400, 0, 0, 0, 0], co_hd=False).tieu_chi[2] == 0, "chưa có HĐ nhưng nợ < Y → không (Head FIN 18/11 A)"
    assert _r([0, 600, 0, 0, 0, 0], co_hd=False).tieu_chi[2] == 1, "chưa có HĐ, nợ ≥ Y"
    assert _r([0, 600, 0, 0, 0, 0], co_hd=True, nhom_kh="Mới").tieu_chi[2] == 1, "khách mới, nợ ≥ Y"
    assert _r([0, 600, 0, 0, 0, 0], co_hd=True).tieu_chi[2] == 0
    assert _r([0, 600, 0, 0, 0, 0], co_hd=None).tieu_chi[2] == 0, "file credit term chưa có cột HĐ → không tính"


def test_nang_mot_muc_chi_khi_qua_han_va_khong_con_nang_thang():
    r = _r([0, 0, 0, 2_000, 0, 0])
    assert (r.muc_goc, r.nang, r.muc5) == (3, 1, 4)
    assert _r([0, 0, 0, 0, 2_000, 0]).muc5 == 4, "tối đa Tím"
    r = _r([600, 0, 0, 0, 0, 0], co_hd=False)
    assert (r.muc5, r.nang, r.theo_doi) == (0, 0, "↑T3"), "trong hạn: giữ Trắng, chỉ theo dõi (Head FIN 12/11)"
    assert _r([0, 100, 0, 0, 0, 0], ly_do="mất liên lạc với kế toán").muc5 == 1, "CEO: bỏ nâng thẳng Đỏ theo lý do"


# --- báo cáo thật ------------------------------------------------------------------------------------------------

def _hang(sh, ma):
    return next(r for r in range(6, sh.max_row + 1) if sh.cell(r, 2).value == ma)


def _sm(wb):
    return {r[5]: (r[2] or 0) for r in wb[th.SHEET_SUMMARY].iter_rows(min_row=20, values_only=True) if r and r[5]}


def _bang(sh, khoa="Code"):
    cot = {sh.cell(5, c).value: c for c in range(1, sh.max_column + 1)}
    return {sh.cell(r, cot[khoa]).value: {t: sh.cell(r, c).value for t, c in cot.items()}
            for r in range(6, sh.max_row + 1) if isinstance(sh.cell(r, 1).value, int) and sh.cell(r, cot[khoa]).value}


def test_bao_cao_hien_cong_thuc_va_bo_n(ws):
    _tha_4_file(ws, 40)
    assert job.quet_thu_muc(ws) == 1
    wb = openpyxl.load_workbook(next(ws.ra.glob("2026_W40_*.xlsx")))
    k = wb[th.SHEET_RISK]
    tieu = [c.value for c in k[5]]
    for bo in ("Risk level", "Straight to Red", "Late invoices", "Do not upgrade", "Watch (not overdue)"):
        assert bo not in tieu, bo
    dau = " ".join(str(o.value) for r in k.iter_rows(min_row=1, max_row=3) for o in r if o.value)
    assert "N (T3)" not in dau and "late invoices" not in dau.lower(), "CEO: không còn N"
    ka = _bang(k)["KA"]
    for t in ("T1: Overdue ≥ X", "T2: Total > credit limit", "T3: No contract / new, ≥ Y", "Upgrade +1",
              "Final level (0-4)"):
        assert str(ka[t]).startswith("="), f"{t} phải là công thức"
    d = _bang(wb[th.SHEET_DANH_GIA])["KA"]
    for t in ("Credit limit tạm tính", "T1: Overdue ≥ X", "T2: Total > Credit limit", "T3: Chưa HĐ / khách mới, ≥ Y",
              "KẾT QUẢ", "Mức cuối (0-4)"):
        assert str(d[t]).startswith("="), f"Đánh giá: {t} phải là công thức"
    ts = {r[0]: r[1] for r in wb[th.SHEET_THAM_SO].iter_rows(min_row=8, values_only=True) if r[0]}
    assert str(ts["X áp dụng = MIN(X1, X2)"]).startswith("=") and str(ts["Y = X / 2"]).endswith("/2")
    for sh in (k, wb[th.SHEET_DANH_GIA]):                 # chú thích màu ở dòng 4 (user 18/11)
        o = next(o for o in sh[4] if str(o.value or "").startswith("4 Tím"))
        assert o.fill.fgColor.rgb.endswith(th.MAU_MUC_FIN["Tím"][0])
        assert any(str(x.value or "").startswith("0 Trắng") for x in sh[4])
    cf = [(str(c.sqref), [r.formula[0] for r in c.rules]) for c in k.conditional_formatting]
    assert sum(len(f_) for s_, f_ in cf if s_.startswith("A6")) == 4, "tô cả hàng: Vàng, Cam, Đỏ, Tím"
    sm = _sm(wb)
    # KA Cam + T1 = Đỏ · KB Vàng + T3 (khách mới, 100 ≥ Y = 50) = Cam · KC, KK trong hạn: Trắng, theo dõi
    assert (sm["muc_0"], sm["muc_1"], sm["muc_2"], sm["muc_3"], sm["trang_theo_doi"]) == (2, 0, 1, 1, 2)


@pytest.mark.skipif(not shutil.which("soffice"), reason="Cần LibreOffice để tính lại công thức")
def test_cong_thuc_excel_khop_python_va_doi_theo_o_nhap(ws, tmp_path):
    _tha_4_file(ws, 40)
    assert job.quet_thu_muc(ws) == 1
    f = next(ws.ra.glob("2026_W40_*.xlsx"))

    def tinh(thu_muc):
        subprocess.run(["soffice", "--headless", "--calc", "--convert-to", "xlsx", "--outdir", str(thu_muc), str(f)],
                       check=True, capture_output=True, timeout=120)
        wb = openpyxl.load_workbook(thu_muc / f.name, data_only=True)
        loi = [o.coordinate for s_ in wb for r in s_.iter_rows() for o in r
               if isinstance(o.value, str) and o.value.startswith(("#", "Err:"))]
        assert not loi, f"công thức lỗi: {loi[:5]}"
        return wb
    wb = tinh(tmp_path / "lo")
    rk, dg = _bang(wb[th.SHEET_RISK]), _bang(wb[th.SHEET_DANH_GIA])
    assert {m: v["Final level (0-4)"] for m, v in rk.items()} == {"KA": 3, "KB": 2, "KC": 0, "KK": 0}
    assert {m: v["Mức cuối (0-4)"] for m, v in dg.items()} == {"KA": 3, "KB": 2, "KC": 0, "KK": 0}
    assert dg["KC"]["KẾT QUẢ"] == "THEO DÕI (trong hạn)" and dg["KA"]["KẾT QUẢ"] == "NÂNG HẠNG RỦI RO"
    ts = {r[0]: r[1] for r in wb[th.SHEET_THAM_SO].iter_rows(min_row=8, values_only=True) if r[0]}
    assert (ts["X áp dụng = MIN(X1, X2)"], ts["Y = X / 2"]) == (100, 50)
    # FIN sửa ô nhập trong Excel (bỏ "Khách mới" của KB) → T3 tắt, KB về Vàng, không cần chạy tool
    time.sleep(1.1)
    w = openpyxl.load_workbook(f)
    sh = w[th.SHEET_DANH_GIA]
    c = {sh.cell(5, i).value: i for i in range(1, sh.max_column + 1)}["Khách mới"]
    sh.cell(_hang(sh, "KB"), c).value = None
    w.save(f)
    assert _bang(tinh(tmp_path / "lo2")[th.SHEET_RISK])["KB"]["Final level (0-4)"] == 1


def test_file_credit_term_cu_tu_bo_y_n_va_cot_khong_nang(tmp_path):
    f = kh.ghi_master(tmp_path / kh.TEN_FILE_MAC_DINH, [dict(ma="KA", ten=A, term="30 days")], [])
    wb = openpyxl.load_workbook(f)
    sh = wb[kh.SHEET_THAM_SO]
    hang = {sh.cell(r, 1).value: r for r in range(1, 40)}
    sh.cell(hang["Lãi gộp tháng 1 của quý (VND)"], 2, 1_000_000_000)
    sh.cell(hang["Số tháng tính billing bình quân (T2)"], 1, "Y: khách mới nợ từ (VND)")        # dòng của bản 06/11
    ws_ = wb[kh.SHEET_MASTER]
    c = ws_.max_column + 1
    ws_.cell(kh.DONG_TIEU_DE, c, "Không nâng hạng màu")
    ws_.cell(kh.DONG_DAU, c, "✓")
    wb.save(f)
    thieu = kh.thieu_mau(f)
    assert any("bỏ Y, N" in t for t in thieu) and any("Không nâng hạng màu" in t for t in thieu)
    kh.them_khach_moi(f, [], tmp_path / "lt", D(2026, 11, 18))
    assert kh.thieu_mau(f) == []
    w = openpyxl.load_workbook(f)
    assert "Không nâng hạng màu" not in [x.value for x in w[kh.SHEET_MASTER][kh.DONG_TIEU_DE]]
    nhan = [w[kh.SHEET_THAM_SO].cell(r, 1).value for r in range(1, 30)]
    assert "Y: khách mới nợ từ (VND)" not in nhan
    assert kh.doc_tham_so_file(f)[0]["lai_gop"][0] == 1_000_000_000, "giữ số FIN đã nhập"


@pytest.mark.skipif(not shutil.which("soffice"), reason="Cần LibreOffice để tính lại công thức")
def test_thanh_toan_ngay_he_so_0_van_tinh_t2(ws, tmp_path):
    """Lỗi tự soi W44 (18/11): hệ số 0 bị ghi thành ô trống → Excel bỏ qua T2, Python thì tính (lệch 13 khách)."""
    ws.ghep.mkdir(parents=True, exist_ok=True)
    kh.ghi_master(ws.ghep / kh.TEN_FILE_MAC_DINH, [dict(ma="KC", ten="CÔNG TY C", term="thanh toán ngay", co_hd="✓")], [])
    _tha_4_file(ws, 40)
    assert job.quet_thu_muc(ws) == 1
    f = next(ws.ra.glob("2026_W40_*.xlsx"))
    subprocess.run(["soffice", "--headless", "--calc", "--convert-to", "xlsx", "--outdir", str(tmp_path), str(f)],
                   check=True, capture_output=True, timeout=120)
    kc = _bang(openpyxl.load_workbook(tmp_path / f.name, data_only=True)[th.SHEET_DANH_GIA])["KC"]
    assert kc["Hệ số điều khoản (tháng)"] == 0 and kc["Credit limit áp dụng"] == 0
    assert kc["T2: Total > Credit limit"] == 1 and kc["KẾT QUẢ"] == "NÂNG HẠNG RỦI RO", "thanh toán ngay → đã quá hạn"
