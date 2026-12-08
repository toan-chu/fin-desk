# -*- coding: utf-8 -*-
"""Phép thử báo cáo thật theo luật CEO: tests/test_wr17.py.
WR-15 (Head FIN, file 'W43 tiêu chí nâng hạng rủi ro v3', user 06/11): 5 mức màu 0–4 (Trắng · Vàng · Cam · Đỏ · Tím),
+1 mức theo T1–T4, lên thẳng Đỏ, CHỈ tô ô Risk level. Tham số ở sheet 'Tham số' của file credit term. Dữ liệu GIẢ."""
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

from wr import danhgia as dg, khachhang as kh  # noqa: E402
from wr import soghi as sg  # noqa: E402
from wr import thuonghieu as th  # noqa: E402
import job  # noqa: E402
from test_wr4 import A, B, _tha_4_file, ws  # noqa: E402,F401

D = dt.date
MAC = ("Không", "Có", "Không")


# --- luật ---------------------------------------------------------------------

def test_muc_goc_theo_nhom_tuoi_cu_nhat():
    assert [dg.muc_goc5(n) for n in ([9, 0, 0, 0, 0, 0], [0, 5, 0, 0, 0, 0], [0, 5, 5, 0, 0, 0],
                                      [0, 0, 0, 5, 0, 0], [0, 0, 0, 0, 5, 0], [0, 0, 0, 0, 0, 5])] == [0, 1, 2, 3, 4, 4]
    assert dg.muc_goc5([0, 5, 0, 0, 0, 0.3]) == 1, "dưới 0,5đ là số lẻ"


def test_nguong_x_min_x1_x2_va_top_15_lam_tron_len():
    ts = dict(dg.THAM_SO_MAC_DINH)
    qh = [100, 90, 80, 70, 60, 50, 40, 30, 0]          # 8 khách quá hạn → 15% = 1,2 → 2 khách → X2 = 90
    assert dg.nguong_x(qh, ts) == (90, 0.0, 90), "chưa nhập lãi gộp → X = X2"
    ts["lai_gop"] = [200, 400, None]                    # bình quân 300 × 25% = 75
    assert dg.nguong_x(qh, ts) == (75, 75, 90)
    ts["lai_gop"] = [4000, 4000, 4000]
    assert dg.nguong_x(qh, ts)[0] == 90


def test_he_so_term():
    b = dg.HE_SO_TERM_MAC_DINH
    assert dg.he_so_term("30 days", b) == 1 and dg.he_so_term(" 45  Days ", b) == 1.5
    assert dg.he_so_term("thanh toán ngay", b) == 0 and dg.he_so_term("", b) is None
    assert dg.he_so_term("21 days", b, sg.han_tu_term) == 0.7, "không có trong bảng → số ngày / 30"


def test_muc_cuoi_nang_va_nang_thang():
    assert dg.muc_cuoi5(1, True, False, True, MAC) == 2
    assert dg.muc_cuoi5(4, True, False, True, MAC) == 4, "tối đa Tím"
    assert dg.muc_cuoi5(0, False, True, False, MAC) == 3, "lên thẳng: ít nhất Đỏ"
    assert dg.muc_cuoi5(4, False, True, True, MAC) == 4
    assert dg.muc_cuoi5(0, False, False, True, ("Không", "Không", "Không")) == 2, "quá hạn + không phản hồi → Cam"
    assert dg.nang_thang("", ("Có", "Có", "Không"), False)
    assert dg.nang_thang("", ("Không", "Có", "Có"), True) and not dg.nang_thang("", ("Không", "Có", "Có"), False)
    assert dg.nang_thang("Mất liên lạc với kế toán", MAC, True)
    assert not dg.nang_thang("khách không trả kịp vì bank Ấn Độ", MAC, True), "'không trả' trơn bắt nhầm (W43)"
    assert [dg.muc3_tu_muc5(m) for m in range(5)] == [1, 1, 2, 3, 3]


# --- sheet Tham số trong file credit term ------------------------------------

def test_sheet_tham_so_doc_ghi_va_giu_so_fin_khi_tool_ghi_lai(tmp_path):
    f = kh.ghi_master(tmp_path / kh.TEN_FILE_MAC_DINH, [dict(ma="KA", ten=A, term="30 days")], [])
    ts, bang = kh.doc_tham_so_file(f)
    assert ts["ty_le_lai_gop"] == 0.25 and "y" not in ts and ts["lai_gop"] == [None] * 3
    assert len(bang) == len(dg.HE_SO_TERM_MAC_DINH)
    wb = openpyxl.load_workbook(f)
    sh = wb[kh.SHEET_THAM_SO]
    hang = {sh.cell(r, 1).value: r for r in range(1, 40)}
    sh.cell(hang["Lãi gộp tháng 1 của quý (VND)"], 2, 1_000_000_000)
    assert "Y: khách mới nợ từ (VND)" not in hang, "WR-17: Y = X/2, không còn là tham số"
    r = next(r for r in range(1, 80) if sh.cell(r, 1).value is None and r > hang[kh.TIEU_DE_BANG_TERM])
    sh.cell(r, 1, "90 days")
    sh.cell(r, 2, 3)
    wb.save(f)
    time.sleep(0.05)
    kh.them_khach_moi(f, [dict(ma="KB", ten=B)], tmp_path / "lt", D(2026, 11, 6))      # tool ghi lại cả file
    ts, bang = kh.doc_tham_so_file(f)
    assert ts["lai_gop"][0] == 1_000_000_000, "số FIN nhập vẫn còn sau khi tool ghi lại"
    assert ("90 days", 3.0) in [(t, h) for t, h, _ in bang]


def test_file_cu_chua_co_sheet_tham_so_thi_tu_them(tmp_path):
    f = kh.ghi_master(tmp_path / kh.TEN_FILE_MAC_DINH, [dict(ma="KA", ten=A, term="30 days")], [])
    wb = openpyxl.load_workbook(f)
    del wb[kh.SHEET_THAM_SO]
    wb.save(f)
    assert kh.thieu_mau(f) == [f"sheet '{kh.SHEET_THAM_SO}'"]
    kh.them_khach_moi(f, [], tmp_path / "lt", D(2026, 11, 6))
    assert kh.thieu_mau(f) == [] and kh.doc_tham_so_file(f)[0] is not None


# --- báo cáo thật từ input -----------------------------------------------------

def _hang(sh, ma):
    return next(r for r in range(6, sh.max_row + 1) if sh.cell(r, 2).value == ma)


def _sm(wb):
    return {r[5]: (r[2] or 0) for r in wb[th.SHEET_SUMMARY].iter_rows(min_row=20, values_only=True) if r and r[5]}


def _risk(wb):
    k = wb[th.SHEET_RISK]
    cot = {k.cell(5, c).value: c for c in range(1, k.max_column + 1)}
    return {k.cell(r, 2).value: {t: k.cell(r, c).value for t, c in cot.items()}
            for r in range(6, k.max_row + 1) if isinstance(k.cell(r, 1).value, int) and k.cell(r, 4).value is not None
            or isinstance(k.cell(r, 1).value, int) and k.cell(r, cot["Base level (0-4)"]).value is not None}


def _sua(f, ma, cot, gia_tri):
    wb = openpyxl.load_workbook(f)
    sh = wb[th.SHEET_BANG]
    sh.cell(_hang(sh, ma), cot, value=gia_tri)
    wb.save(f)


def test_chua_tich_hop_dong_vao_contracts_khong_nang_mau():
    """Head FIN 12/11: chưa ✓ hợp đồng / chưa có term là việc cần bổ sung (sheet Contracts), không nâng màu."""
    from types import SimpleNamespace as NS
    m = {"KA": dict(ten=A, term="30 days", co_hd=False, han_dung=None, so_hd="", sales="", link_hd=""),
         "KB": dict(ten=B, term="30 days", co_hd=True, han_dung=None, so_hd="", sales="", link_hd="")}
    rr = [NS(ma="KA", ten=A, salesman="S", cuoi_ky=100.0, credit_term="30 days", tang=0.0),
          NS(ma="KB", ten=B, salesman="S", cuoi_ky=50.0, credit_term="30 days", tang=0.0)]
    ra = kh.canh_bao_hop_dong(m, rr, D(2026, 11, 7), {})
    assert [(c["ma"], c["loai"]) for c in ra] == [("KA", kh.LOAI_CHUA_HD)]
