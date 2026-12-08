# -*- coding: utf-8 -*-
"""WR-16 (user 17/11), nay là trang Trạng thái: _tool/trang-thai.js sau mỗi lần quét, gom file input theo kỳ đọc trong
file, cảnh báo kỳ lệch (lỗi W46: TH phải thu xuất tới 30/11), các nút (chạy lại tuần = bỏ [DONE])."""
import datetime as dt
import json
import sys
from pathlib import Path

import pytest

GOC = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(GOC))
sys.path.insert(0, str(GOC / "tests"))

from wr import status  # noqa: E402
import job  # noqa: E402
import actions  # noqa: E402
from test_wr4 import TH40, TRA40, _tha_4_file, tao_phai_tra, tao_tong_hop, ws  # noqa: E402,F401

D = dt.date


def _tt(cfg) -> dict:
    s = (status.thu_muc_tool(cfg) / status.TEP_JS).read_text(encoding="utf-8")
    assert s.startswith("window.WD_STATUS = ") and s.rstrip().endswith(";")
    return json.loads(s[len("window.WD_STATUS = "):].rstrip().rstrip(";"))


def test_input_trong_van_ghi_trang_thai_va_bao_ro(ws):
    assert job.quet_thu_muc(ws) == 0
    t = _tt(ws)
    assert t["lan_chay"]["ket_qua"] == "trong" and "không có file mới" in t["lan_chay"]["thong_diep"]
    assert t["tuan"] == []


def test_chay_xong_ghi_bao_cao_va_gom_tuan(ws):
    _tha_4_file(ws, 40)
    assert job.quet_thu_muc(ws) == 1
    t = _tt(ws)
    assert t["lan_chay"]["ket_qua"] == "ok" and t["lan_ok"]["bao_cao"][0].startswith("2026_W40_Credit_Report")
    g = t["tuan"][0]
    assert g["den"] == "2026-10-02" and g["nhan"].startswith("W40 · 26/09 → 02/10/2026")
    assert g["co_done"] and {f["trang_thai"] for f in g["file"]} == {"DONE"}
    assert g["bao_cao"] and not g["canh_bao"]
    assert job.quet_thu_muc(ws) == 0                                  # lần quét sau: input trống
    t = _tt(ws)
    assert t["lan_chay"]["ket_qua"] == "trong" and t["lan_ok"]["ket_qua"] == "ok", "giữ lần ra báo cáo gần nhất"


def test_ky_lech_nhu_w46_canh_bao(ws, monkeypatch):
    """Lỗi FIN 13/11: TH phải thu xuất 26/09 → 30/11 (sau hôm nay), TH phải trả 26/09 → 02/10."""
    tao_tong_hop(ws.vao / "a.xlsx", TH40, D(2026, 9, 26), D(2026, 11, 30))
    tao_phai_tra(ws.vao / "c.xlsx", TRA40)
    g = status.gom_tuan(ws.vao, ws.ra, hom_nay=D(2026, 10, 3))
    sai = next(x for x in g if x["den"] == "2026-11-30")
    assert sai["nhan"].startswith("⚠ Kỳ sai")
    assert any("sau hôm nay" in c for c in sai["canh_bao"])
    assert any("TH phải trả đến 02/10/2026" in c for c in sai["canh_bao"])
    assert any(f["lech"] for f in sai["file"])
    dung = next(x for x in g if x["den"] == "2026-10-02")
    assert "TH phải thu" in dung["thieu"]


def test_chay_lai_bo_done_dung_tuan_va_giu_file_moi(ws, monkeypatch):
    _tha_4_file(ws, 40)
    assert job.quet_thu_muc(ws) == 1
    done = sorted(f.name for f in ws.vao.glob("[[]DONE[]] *"))
    assert len(done) == 4
    (ws.vao / "a.xlsx").write_bytes((ws.vao / "[DONE] a.xlsx").read_bytes())   # FIN thả bản xuất lại cùng tên
    goi = []
    monkeypatch.setattr(actions, "chay_tac_vu", lambda cfg: goi.append(1) or "đã chạy")
    tb = actions.chay("chay-lai", "2026-10-02", ws)
    assert goi == [1] and "bỏ [DONE] 3 file" in tb and "giữ nguyên 1 file" in tb
    assert (ws.vao / "[DONE] a.xlsx").exists(), "bản cũ giữ nguyên, bản mới thắng"
    assert {f.name for f in ws.vao.glob("*.xlsx") if not f.name.startswith("[")} >= {"a.xlsx", "b.xlsx", "c.xlsx"}
    assert job.quet_thu_muc(ws) == 1, "chạy lại ra báo cáo"


def test_lenh_la_hoac_ngay_sai_bi_tu_choi(ws):
    for viec, den in (("xoa-het", ""), ("bat", ""), ("chay-lai", "sai"), ("danh-dau-done", "")):
        with pytest.raises(ValueError):
            actions.chay(viec, den, ws)


def test_main_ghi_lenh_vao_trang_thai(ws, monkeypatch):
    monkeypatch.setattr(actions, "chay_tac_vu", lambda cfg: "đã chạy")
    assert actions.main(["chay-ngay"], ws) == 0
    assert _tt(ws)["lenh"]["ok"] and "Chạy ngay" in _tt(ws)["lenh"]["thong_diep"]
    assert actions.main(["chay-lai", "sai"], ws) == 1
    assert not _tt(ws)["lenh"]["ok"]


def _bo_tuan(ws, tuan, tu, den, den_ct, lui_ngay, done):
    """Một bộ 6 file của tuần `tuan` (tên 2026_W{tuan}_…), xuất lùi `lui_ngay` ngày; done=True → mang [DONE]."""
    import os
    import time as _t
    from test_wr4 import CT40, tao_chi_tiet
    from test_wr6 import BH, SCT, tao_ban_hang, tao_so_chi_tiet
    from test_wr3 import tao_sms
    p = lambda ten: ws.vao / (("[DONE] " if done else "") + f"2026_W{tuan}_{ten}.xlsx")
    fs = [tao_tong_hop(p("Tong_hop_cong_no_phai_thu_khach_hang"), TH40, tu, den),
          tao_chi_tiet(p("Chi_tiet_cong_no_phai_thu_khach_hang"), CT40, den_ct),
          tao_phai_tra(p("Tong_hop_cong_no_phai_tra_nha_cung_cap"), TRA40, tu, den),
          tao_ban_hang(p("Ban_hang"), BH), tao_so_chi_tiet(p("So_chi_tiet_tai_khoan"), SCT),
          tao_sms(p("AR-AP"), [("Outbound", [("KA", "CÔNG TY A", "Hằng", "EXSANA26080001", "01/08/2026", None,
                                              [("FEE", 100, 1)])])])]
    t = _t.time() - lui_ngay * 86400
    for f in fs:
        os.utime(f, (t, t))


def test_chay_lai_khong_dung_file_tuan_khac_loi_fin_18_11(ws, monkeypatch):
    """FIN 18/11: CT phải thu W45 và W46 đều xuất tới 30/11 → CT W45 bị xếp vào W46, Bán hàng / Sổ CT / SMS W45 bám theo
    → "Chạy lại W46" bỏ [DONE] cả 4 file W45. Mã tuần chỉ lấy từ TH phải thu / phải trả."""
    _bo_tuan(ws, 45, D(2026, 10, 31), D(2026, 11, 6), D(2026, 11, 30), 7, done=True)
    _bo_tuan(ws, 46, D(2026, 11, 7), D(2026, 11, 13), D(2026, 11, 30), 0, done=True)
    g = {x["den"]: x for x in status.gom_tuan(ws.vao, ws.ra, hom_nay=D(2026, 11, 18))}
    assert {f["ten"].split("_")[1] for f in g["2026-11-13"]["file"]} == {"W46"}
    assert {f["ten"].split("_")[1] for f in g["2026-11-06"]["file"]} == {"W45"} and len(g["2026-11-06"]["file"]) == 6
    monkeypatch.setattr(actions, "chay_tac_vu", lambda cfg: "đã chạy")
    assert "bỏ [DONE] 6 file" in actions.chay("chay-lai", "2026-11-13", ws)
    con_done = sorted(f.name for f in ws.vao.glob("[[]DONE[]] *"))
    assert len(con_done) == 6 and all("_W45_" in n for n in con_done), "file W45 giữ nguyên [DONE]"
    # nút "Đánh dấu đã chạy": gắn lại [DONE] cho file chờ chạy của kỳ, không chạy tool
    tb = actions.chay("danh-dau-done", "2026-11-13", ws)
    assert "gắn [DONE] 6 file" in tb and "Không chạy tool" in tb
    assert len(list(ws.vao.glob("[[]DONE[]] *"))) == 12
