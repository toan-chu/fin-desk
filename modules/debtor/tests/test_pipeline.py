# -*- coding: utf-8 -*-
"""FD-02: vỏ chạy trên workspace SharePoint `debtor/` (pipeline.py). Dữ liệu GIẢ, sinh ngay trong phép thử.
Kiểm: chạy một tuần ra báo cáo ở gốc và dời file gốc vào raw/<tuần>/; thiếu file hay lỗi thì không đổi gì;
chạy lại tuần giữ lý do; tuần sau đọc lý do tuần trước dù báo cáo đã được dời đi; số giống hệt vỏ cũ job.py."""
import hashlib
import json
import os
import shutil

import openpyxl
import pytest

import job
import pipeline
from test_wr4 import A, _tha_4_file, ws  # noqa: F401
from test_wr6 import BH, SCT, tao_ban_hang, tao_so_chi_tiet
from wr import baocao
from wr import thuonghieu as th

TUAN = "2026-W40"
LY_DO = "Khách hẹn trả 15/10"


class _Vao:          # _tha_4_file chỉ cần thuộc tính .vao
    def __init__(self, p):
        self.vao = p


def _tha_6(thu_muc, tuan=40):
    thu_muc.mkdir(parents=True, exist_ok=True)
    _tha_4_file(_Vao(thu_muc), tuan)
    tao_ban_hang(thu_muc / f"bh{tuan}.xlsx", BH)
    tao_so_chi_tiet(thu_muc / f"sct{tuan}.xlsx", SCT)


def _anh(goc):
    return {p.relative_to(goc).as_posix(): hashlib.sha1(p.read_bytes()).hexdigest()
            for p in goc.rglob("*") if p.is_file()}


def _hang(sh, ma):
    return next(r for r in range(6, sh.max_row + 1) if sh.cell(r, 2).value == ma)


def _ghi_ly_do(f, ma, ly_do):
    wb = openpyxl.load_workbook(f)
    sh = wb[th.SHEET_BANG]
    sh.cell(_hang(sh, ma), th.COT_LY_DO_NAY).value = ly_do
    wb.save(f)


def _doc_o(f, ma, cot):
    sh = openpyxl.load_workbook(f, data_only=True)[th.SHEET_BANG]
    return sh.cell(_hang(sh, ma), cot).value


@pytest.fixture
def goc(tmp_path, monkeypatch):
    monkeypatch.setattr(job, "NHAT_KY", tmp_path / "log.txt")
    g = tmp_path / "debtor"
    for con in ("credit-terms", "client-aliases", "job-references", "_tool"):
        (g / "master" / con).mkdir(parents=True)
    return g


def test_chay_tuan_moi(goc):
    _tha_6(goc)
    kq = pipeline.run(goc, user="fin@test")
    assert kq["status"] == "ok", kq["message"]
    assert kq["week"] == TUAN and kq["mode"] == "run"
    bc = goc / kq["report"]
    assert bc.is_file() and bc.name.startswith("2026_W40_Credit_Report_")
    assert [f.name for f in goc.glob("*.xlsx")] == [bc.name], "gốc chỉ còn báo cáo, 6 file gốc đã dời đi"
    raw = sorted(f.name for f in (goc / "raw" / TUAN).iterdir())
    assert raw == sorted(["a.xlsx", "b.xlsx", "c.xlsx", "sms40.xlsx", "bh40.xlsx", "sct40.xlsx"])
    assert sorted(m["to"] for m in kq["moves"]) == [f"raw/{TUAN}/{n}" for n in raw]
    tuan = json.loads((goc / "master" / "job-references" / f"{TUAN}.json").read_text(encoding="utf-8"))
    assert tuan["report"] == bc.name and tuan["created_by"] == "fin@test" and tuan["customers"]
    ghi = list((goc / "master" / "_tool" / "runs").glob(f"*_{TUAN}.json"))
    assert len(ghi) == 1 and json.loads(ghi[0].read_text(encoding="utf-8"))["status"] == "ok"
    assert not (goc / ".work").exists(), "thư mục tạm phải được xoá"
    # danh sách tải lên = mọi file mới hoặc đổi, trừ file đã dời; không có file tạm
    assert bc.name in kq["uploads"] and "master/_tool/so-ghi.json" in kq["uploads"]
    assert f"master/job-references/{TUAN}.json" in kq["uploads"]
    assert not any(u.startswith((".work", ".reports", "raw/")) for u in kq["uploads"])


def test_so_giong_het_vo_cu(goc, ws, monkeypatch):  # noqa: F811
    """Cùng 6 file: báo cáo của pipeline.py và của vỏ cũ job.py phải cùng từng con số."""
    _tha_6(goc)
    kq = pipeline.run(goc)
    _tha_6(ws.vao)
    monkeypatch.setattr(job, "CHO_SMS_GIAY", 7200)
    assert job.quet_thu_muc(ws) == 1
    moi = baocao.doc_bao_cao(goc / kq["report"])
    cu = baocao.doc_bao_cao(next(ws.ra.glob("2026_W40_*.xlsx")))
    assert moi.keys() == cu.keys() and len(moi) >= 3
    for k in cu:
        assert (moi[k].tong, moi[k].nhom, moi[k].job, moi[k].salesman) == \
               (cu[k].tong, cu[k].nhom, cu[k].job, cu[k].salesman), k


def test_khong_co_file_thi_khong_lam_gi(goc):
    truoc = _anh(goc)
    kq = pipeline.run(goc)
    assert kq["status"] == "empty" and not kq["uploads"] and not kq["moves"]
    assert _anh(goc) == truoc


@pytest.mark.parametrize("bo_file, can_bao, loai", [("bh40.xlsx", "Bán hàng", "ban-hang"),
                                                    ("sms40.xlsx", "AR-AP của SMS", "sms"),
                                                    ("c.xlsx", "phải trả", "phai-tra")])
def test_thieu_file_thi_khong_doi_gi(goc, bo_file, can_bao, loai):
    _tha_6(goc)
    (goc / bo_file).unlink()
    truoc = _anh(goc)
    kq = pipeline.run(goc)
    assert kq["status"] == "missing" and can_bao in kq["message"] and kq["missing"] == [loai]
    assert not kq["uploads"] and not kq["moves"]
    assert _anh(goc) == truoc, "thiếu file: không file nào bị dời, không sinh gì"


def test_hai_tuan_cung_luc_thi_khong_chay(goc):
    _tha_6(goc)
    shutil.copy2(goc / "a.xlsx", goc / "a-ban-sao.xlsx")
    truoc = _anh(goc)
    kq = pipeline.run(goc)
    assert kq["status"] == "missing" and "Có 2 file Tổng hợp công nợ phải thu" in kq["message"]
    assert kq["problems"] == [{"code": "duplicate", "kind": "tong-hop", "files": ["a-ban-sao.xlsx", "a.xlsx"]}]
    assert _anh(goc) == truoc


def test_loi_dong_co_thi_khong_doi_gi(goc, monkeypatch):
    _tha_6(goc)
    truoc = _anh(goc)

    def hong(*a, **k):
        raise RuntimeError("hỏng thử")
    monkeypatch.setattr(job, "chay_full", hong)
    kq = pipeline.run(goc)
    assert kq["status"] == "error" and "hỏng thử" in kq["message"]
    assert kq["problems"] == [{"code": "engine", "detail": "hỏng thử"}]
    assert not kq["uploads"] and not kq["moves"]
    assert _anh(goc) == truoc and not (goc / ".work").exists()


def test_chay_lai_tuan_giu_ly_do_va_khong_doi_file(goc):
    _tha_6(goc)
    kq = pipeline.run(goc)
    bc = goc / kq["report"]
    _ghi_ly_do(bc, "KA", LY_DO)
    raw_truoc = _anh(goc / "raw")
    kq2 = pipeline.run(goc, rerun_week=TUAN)
    assert kq2["status"] == "ok" and kq2["mode"] == "rerun" and not kq2["moves"]
    assert kq2["report"] == bc.name, "ghi đè đúng tên cũ, không thêm hậu tố (chay lai)"
    assert [f.name for f in goc.glob("*.xlsx")] == [bc.name]
    assert _doc_o(bc, "KA", th.COT_LY_DO_NAY) == LY_DO
    assert _anh(goc / "raw") == raw_truoc


def _them_lich_su(f, dong):
    from openpyxl.worksheet.table import Table
    wb = openpyxl.load_workbook(f)
    sh = wb.create_sheet(pipeline.LICH_SU)
    sh.append(["Time", "Week", "Code", "Customer", "Old reason", "New reason", "Edited by", "Email"])
    for d in dong:
        sh.append(d)
    sh.add_table(Table(displayName=pipeline.BANG_LICH_SU, ref=f"A1:H{len(dong) + 1}"))
    wb.save(f)


@pytest.mark.parametrize("da_doi_di", [False, True])
def test_chay_lai_tuan_giu_sheet_history(goc, da_doi_di):
    """Sales sửa lý do qua web thì web thêm một dòng vào sheet Reason History của báo cáo (FD-03). Chạy lại tuần không được
    làm mất sheet đó, kể cả khi FIN đã dời báo cáo ra chỗ khác; tuần sau bắt đầu History mới."""
    _tha_6(goc)
    bc = goc / pipeline.run(goc)["report"]
    dong = [["2026-10-05 09:00", TUAN, "KA", "Khách A", None, "hẹn 15/10", "An", "an@x.test"],
            ["2026-10-06 10:00", TUAN, "KA", "Khách A", "hẹn 15/10", LY_DO, "An", "an@x.test"]]
    _them_lich_su(bc, dong)
    if da_doi_di:
        (goc / ".reports").mkdir()
        os.replace(bc, goc / ".reports" / bc.name)
    kq = pipeline.run(goc, rerun_week=TUAN)
    assert kq["status"] == "ok", kq["message"]
    sh = openpyxl.load_workbook(goc / kq["report"])[pipeline.LICH_SU]
    assert [list(r) for r in sh.iter_rows(min_row=2, values_only=True)] == dong
    assert list(sh.tables) == [pipeline.BANG_LICH_SU] and sh.tables[pipeline.BANG_LICH_SU].ref == "A1:H3"

    _tha_6(goc, tuan=41)
    kq41 = pipeline.run(goc)
    assert kq41["status"] == "ok", kq41["message"]
    assert pipeline.LICH_SU not in openpyxl.load_workbook(goc / kq41["report"]).sheetnames


def test_chay_lai_tuan_khong_co_thi_bao_loi(goc):
    kq = pipeline.run(goc, rerun_week="2026-W39")
    assert kq["status"] == "error" and "raw/2026-W39" in kq["message"]
    assert kq["problems"][0]["code"] == "no_raw_week"
    assert pipeline.run(goc, rerun_week="W39")["problems"][0]["code"] == "bad_week"


@pytest.mark.parametrize("da_doi_di", [False, True])
def test_tuan_sau_doc_ly_do_tuan_truoc(goc, da_doi_di):
    """Sales ghi lý do vào báo cáo W40; W41 hiện lý do đó ở cột 'Reason last week'. FIN đã dời báo cáo W40 ra
    WeeklyDebtReport/ thì trình duyệt tải nó theo ID vào .reports/ — kết quả phải như nhau."""
    _tha_6(goc)
    bc = goc / pipeline.run(goc)["report"]
    _ghi_ly_do(bc, "KA", LY_DO)
    if da_doi_di:
        (goc / ".reports").mkdir()
        os.replace(bc, goc / ".reports" / bc.name)
    _tha_6(goc, tuan=41)
    kq = pipeline.run(goc)
    assert kq["status"] == "ok" and kq["week"] == "2026-W41", kq["message"]
    assert _doc_o(goc / kq["report"], "KA", th.COT_LY_DO_TRUOC_SO) == LY_DO
    assert (goc / "raw" / "2026-W41").is_dir() and not any(".reports" in u for u in kq["uploads"])


def test_khach_moi_vao_file_credit_term_trong_master(goc):
    """Chưa có file credit term: động cơ tạo file mới — file đó phải nằm ở master/credit-terms/, không ra gốc."""
    _tha_6(goc)
    kq = pipeline.run(goc)
    from wr import khachhang
    ten = khachhang.TEN_FILE_MAC_DINH
    assert (goc / "master" / "credit-terms" / ten).is_file()
    assert not (goc / ten).exists()
    assert f"master/credit-terms/{ten}" in kq["uploads"]


def test_mark_report_ghi_gio_sharepoint(goc):
    _tha_6(goc)
    kq = pipeline.run(goc)
    pipeline.mark_report(goc, kq["report"], 1_800_000_000.0)
    so = json.loads((goc / "master" / "_tool" / "so-ghi.json").read_text(encoding="utf-8"))
    assert so["file_tool"][kq["report"]] == 1_800_000_000.0


def test_nhan_tuan_theo_iso():
    import datetime as dt
    assert pipeline.nhan_tuan(dt.date(2026, 12, 4)) == "2026-W49"
    assert pipeline.nhan_tuan(dt.date(2027, 1, 1)) == "2026-W53"
