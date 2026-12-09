# -*- coding: utf-8 -*-
"""Vỏ chạy công nợ tuần trên workspace SharePoint `debtor/` (FD-02). Thay phần quét input/ và đổi tên [DONE] của job.py.

Trình duyệt (hoặc phép thử) chép workspace vào một thư mục `goc` theo đúng bố cục SharePoint:
    goc/                              file của tuần FIN thả vào, báo cáo vừa sinh
    goc/raw/<yyyy>-W<ww>/             file gốc của các tuần đã chạy
    goc/master/credit-terms/          file credit term (kèm sheet Tham số)
    goc/master/client-aliases/        file ghép khách SMS ↔ MISA
    goc/master/job-references/        tham chiếu job nợ cũ + <yyyy>-W<ww>.json mỗi tuần
    goc/master/_tool/                 so-ghi.json, runs/, luu-tru/
    goc/.reports/                     (tuỳ chọn) báo cáo các tuần gần nhất, tải theo ID, chỉ để đọc
run() chạy động cơ wr/ y như vỏ cũ, sửa `goc` thành đúng trạng thái SharePoint phải có sau lần chạy, rồi trả về
việc cho trình duyệt làm trên SharePoint: file cần tải lên và file cần dời. Thiếu file hay lỗi thì không đổi gì.
"""
from __future__ import annotations

import sys as _sys
_sys.dont_write_bytecode = True

import datetime as dt
import hashlib
import json
import os
import re
import shutil
import traceback
from pathlib import Path
from typing import Dict, List, Optional

sys_path = str(Path(__file__).resolve().parent)
if sys_path not in _sys.path:
    _sys.path.insert(0, sys_path)

import job  # noqa: E402
from wr import ghep, khachhang  # noqa: E402
from wr import soghi as sg  # noqa: E402

# Tên thư mục mặc định; web truyền tên thật từ web/config.js (RULES B: không viết cứng tên SharePoint trong code)
TEN_MAC_DINH = {
    "raw": "raw",
    "master": "master",
    "credit_terms": "credit-terms",
    "client_aliases": "client-aliases",
    "job_references": "job-references",
    "tool": "_tool",
}
TAM = (".work", ".reports")          # thư mục tạm trong bản sao, không bao giờ lên SharePoint
CAN_DU = {                            # 6 file của một tuần, theo loại động cơ nhận ra từ nội dung file
    "tong-hop": "Tổng hợp công nợ phải thu",
    "chi-tiet": "Chi tiết công nợ phải thu",
    "phai-tra": "Tổng hợp công nợ phải trả",
    "sms": "AR-AP của SMS",
    "ban-hang": "Bán hàng",
    "so-chi-tiet": "Sổ chi tiết tài khoản",
}
LA_BAO_CAO = re.compile(r"^\d{4}_W\d{2}_Credit_Report_.*\.xlsx$", re.IGNORECASE)
MAU_CHUAN = Path(__file__).resolve().parent / "template" / "Bang_cong_no_MAU_CHUAN.xlsx"
# Sheet và bảng lịch sử Sales sửa lý do qua web (FD-03); trùng tên với HISTORY trong web/app/receivables.js.
# Không dùng tên "History": Excel giữ tên đó, Graph không tạo được sheet.
LICH_SU, BANG_LICH_SU = "Reason History", "ReasonHistory"


def nhan_tuan(den_ngay: dt.date) -> str:
    """Nhãn tuần theo lịch ISO của ngày cuối kỳ, ví dụ 2026-W49 (đúng cả tuần vắt qua năm)."""
    nam, tuan, _ = den_ngay.isocalendar()
    return f"{nam}-W{tuan:02d}"


def _bam(p: Path) -> str:
    h = hashlib.sha1()
    with p.open("rb") as f:
        for khoi in iter(lambda: f.read(1 << 20), b""):
            h.update(khoi)
    return h.hexdigest()


def _anh(goc: Path) -> Dict[str, str]:
    """Ảnh chụp mọi file của workspace (đường dẫn tương đối → mã băm), bỏ thư mục tạm."""
    ra = {}
    for p in goc.rglob("*"):
        if p.is_file():
            rel = p.relative_to(goc)
            if rel.parts[0] not in TAM:
                ra[rel.as_posix()] = _bam(p)
    return ra


def _file_xlsx(thu_muc: Path) -> List[Path]:
    if not thu_muc.is_dir():
        return []
    return sorted(f for f in thu_muc.glob("*.xlsx") if f.is_file() and not f.name.startswith("~$"))


def _chon_bo_tuan(files: List[Path]) -> dict:
    """Nhận dạng file theo nội dung; trả {'bo': {loại: file}, 'den_ngay', 'thieu': [loại], 'loi': [mã lỗi],
    'bo_qua': [tên file]}. Một lần chạy chỉ một tuần, mỗi loại đúng một file."""
    pl = job._phan_loai(files)
    bo, loi, thieu = {}, [], []
    for loai in CAN_DU:
        ds = pl.get(loai) or []
        if len(ds) > 1:
            loi.append({"code": "duplicate", "kind": loai, "files": [f.name for _, f in ds]})
        elif ds:
            bo[loai] = ds[0][1]
        else:
            thieu.append(loai)
    bo_qua = [f.name for f, _ in pl.get("la", []) if not LA_BAO_CAO.match(f.name)]
    bo_qua += [f.name for _, f in pl.get("tuoi-no", [])]
    kq = {"bo": bo, "thieu": thieu, "loi": loi, "bo_qua": bo_qua, "den_ngay": None}
    if loi or "tong-hop" not in bo:
        return kq
    den = dict((f, n) for n, f in pl["tong-hop"])[bo["tong-hop"]]
    kq["den_ngay"] = den
    if "chi-tiet" in bo:
        ct = dict((f, n) for n, f in pl["chi-tiet"])[bo["chi-tiet"]]
        if ct < den:
            loi.append({"code": "detail_short", "detail_end": ct.isoformat(), "period_end": den.isoformat()})
    if "phai-tra" in bo:
        pt = dict((f, n) for n, f in pl["phai-tra"])[bo["phai-tra"]]
        if pt != den:
            loi.append({"code": "payable_period", "payable_end": pt.isoformat(), "period_end": den.isoformat()})
    return kq


def _ngay(iso: str) -> str:
    return dt.date.fromisoformat(iso).strftime("%d/%m/%Y")


def mo_ta(v: dict) -> str:
    """Câu tiếng Việt cho một mã lỗi / cảnh báo (ghi vào nhật ký). Trang web tự dịch mã theo ngôn ngữ đang chọn."""
    c = v["code"]
    if c == "duplicate":
        return (f"Có {len(v['files'])} file {CAN_DU[v['kind']]}: {', '.join(v['files'])}. "
                "Mỗi lần chạy chỉ để một tuần, mỗi loại một file.")
    if c == "detail_short":
        return (f"File Chi tiết công nợ phải thu chỉ tới {_ngay(v['detail_end'])}, trước ngày cuối kỳ "
                f"{_ngay(v['period_end'])}. Xuất lại Chi tiết tới ít nhất ngày đó.")
    if c == "payable_period":
        return (f"File Tổng hợp công nợ phải trả tới {_ngay(v['payable_end'])}, khác ngày cuối kỳ "
                f"{_ngay(v['period_end'])}. Hai file phải cùng kỳ.")
    if c == "bad_week":
        return f"Tuần '{v['week']}' không đúng dạng yyyy-Www."
    if c == "no_raw_week":
        return f"Không có thư mục {v['folder']} để chạy lại."
    if c == "week_mismatch":
        return f"File trong {v['folder']} là của tuần {v['found']}, không phải {v['week']}."
    if c == "master_clash":
        return f"Hai thư mục cùng có file {v['file']}: {v['folders'][0]} và {v['folders'][1]}. Đổi tên hoặc bỏ một file."
    if c == "engine":
        return f"Lỗi khi chạy: {v['detail']}"
    if c == "skipped":
        return f"Bỏ qua (không phải file của tuần): {v['file']}"
    return json.dumps(v, ensure_ascii=False)


def _ket_qua(status: str, thong_diep: str, **them) -> dict:
    """status: ok | empty | missing | error. missing: các loại file còn thiếu (khoá của CAN_DU); problems, warnings:
    danh sách mã (xem mo_ta); message: câu tiếng Việt cho nhật ký."""
    kq = {"status": status, "message": thong_diep, "week": None, "mode": None, "report": None,
          "report_mtime": None, "uploads": [], "moves": [], "missing": [], "problems": [], "warnings": [], "log": []}
    kq.update(them)
    return kq


def _loi(mode, week, problem, log=None) -> dict:
    return _ket_qua("error", mo_ta(problem) + " Chưa ghi gì lên SharePoint, không file nào bị dời.", mode=mode,
                    week=week, problems=[problem], log=log or [])


def run(goc, rerun_week: Optional[str] = None, user: str = "", mtimes: Optional[Dict[str, float]] = None,
        names: Optional[Dict[str, str]] = None, now: Optional[dt.datetime] = None) -> dict:
    """Chạy một tuần (xem _run). Thư mục tạm .work/ luôn được xoá khi xong, dù chạy được hay lỗi."""
    nhat_ky_cu = job.NHAT_KY
    try:
        return _run(goc, rerun_week, user, mtimes, names, now)
    finally:
        job.dat_nhat_ky(nhat_ky_cu)
        shutil.rmtree(Path(goc) / ".work", ignore_errors=True)


def mark_report(goc, report: str, modified: float, names: Optional[Dict[str, str]] = None) -> None:
    """Sau khi trình duyệt tải báo cáo lên: ghi giờ sửa SharePoint trả về vào sổ ghi. Động cơ coi báo cáo có giờ sửa
    khác lúc tool ghi là bản người đã sửa (WR-08), nên phải dùng giờ của SharePoint chứ không dùng giờ trong máy."""
    t = {**TEN_MAC_DINH, **(names or {})}
    so = sg.SoGhi(Path(goc) / t["master"] / t["tool"] / "so-ghi.json")
    so.file_tool[report] = float(modified)
    so.ghi()


def _run(goc, rerun_week, user, mtimes, names, now) -> dict:
    """Chạy một tuần.
    - Không có rerun_week: lấy 6 file ở gốc `goc`, chạy, rồi dời chúng vào raw/<tuần>/.
    - rerun_week='2026-W49': chạy lại từ raw/2026-W49/, không dời gì.
    mtimes: {đường dẫn tương đối: giờ sửa trên SharePoint (epoch)} — đặt lại cho file trong bản sao trước khi chạy,
    vì động cơ dựa vào giờ sửa để nhận bản báo cáo người đã sửa và cảnh báo file xuất lệch ngày.
    Trả về dict (xem _ket_qua); status: ok | empty | missing | error."""
    goc = Path(goc)
    t = {**TEN_MAC_DINH, **(names or {})}
    now = now or dt.datetime.now()
    for rel, giay in (mtimes or {}).items():
        p = goc / rel
        if p.is_file():
            os.utime(p, (giay, giay))

    master = goc / t["master"]
    tool = master / t["tool"]
    if rerun_week:
        if not re.fullmatch(r"\d{4}-W\d{2}", rerun_week):
            return _loi("rerun", None, {"code": "bad_week", "week": rerun_week})
        thu_muc_vao = goc / t["raw"] / rerun_week
        if not thu_muc_vao.is_dir():
            return _loi("rerun", rerun_week, {"code": "no_raw_week", "folder": f"{t['raw']}/{rerun_week}"})
    else:
        thu_muc_vao = goc
    files = [f for f in _file_xlsx(thu_muc_vao) if not f.name.startswith("KIEM_TRA")]
    if not rerun_week:
        files = [f for f in files if not LA_BAO_CAO.match(f.name)]
    mode = "rerun" if rerun_week else "run"
    if not files:
        return _ket_qua("empty", "Gốc debtor không có file mới để chạy. Thả 6 file của tuần vào rồi bấm Chạy, "
                                 "hoặc chọn một tuần để chạy lại.", mode=mode)

    work = goc / ".work"
    shutil.rmtree(work, ignore_errors=True)
    work.mkdir(parents=True)
    nhat_ky = work / "run.log"
    job.dat_nhat_ky(nhat_ky)
    ghep.dat_file_master(None)
    truoc = _anh(goc)

    chon = _chon_bo_tuan(files)
    canh_bao = [{"code": "skipped", "file": n} for n in chon["bo_qua"]]
    if chon["loi"] or chon["thieu"]:
        tin = []
        if chon["thieu"]:
            tin.append("Thiếu file: " + ", ".join(CAN_DU[k] for k in chon["thieu"]) + ".")
        tin += [mo_ta(v) for v in chon["loi"]]
        return _ket_qua("missing", " ".join(tin) + " Chưa chạy, không file nào bị dời.", mode=mode,
                        missing=chon["thieu"], problems=chon["loi"], warnings=canh_bao, log=_doc_log(nhat_ky))
    den = chon["den_ngay"]
    tuan = nhan_tuan(den)
    if rerun_week and tuan != rerun_week:
        return _loi(mode, rerun_week, {"code": "week_mismatch", "folder": f"{t['raw']}/{rerun_week}", "found": tuan,
                                       "week": rerun_week}, _doc_log(nhat_ky))
    bo = chon["bo"]

    # Gom ba thư mục con của master/ vào một chỗ, vì động cơ tìm các file này trong cùng một thư mục
    mau = work / "sample"
    mau.mkdir()
    nguon_mau: Dict[str, str] = {}
    for khoa in ("credit_terms", "client_aliases", "job_references"):
        for f in _file_xlsx(master / t[khoa]):
            if f.name in nguon_mau:
                return _loi(mode, tuan, {"code": "master_clash", "file": f.name,
                                         "folders": [f"{t['master']}/{nguon_mau[f.name]}", f"{t['master']}/{t[khoa]}"]},
                            _doc_log(nhat_ky))
            shutil.copy2(f, mau / f.name)
            nguon_mau[f.name] = t[khoa]
    bam_mau = {n: _bam(mau / n) for n in nguon_mau}

    # Báo cáo các tuần trước (lý do Sales, phần FIN sửa): bản tải theo ID trong .reports/ và bản còn nằm ở gốc
    bc = work / "reports"
    bc.mkdir()
    for f in _file_xlsx(goc / ".reports") + [f for f in _file_xlsx(goc) if LA_BAO_CAO.match(f.name)]:
        if not (bc / f.name).exists():
            shutil.copy2(f, bc / f.name)
    ra = work / "out"
    ra.mkdir()
    so_ghi = tool / "so-ghi.json"

    try:
        so = sg.SoGhi(so_ghi)
        if job.nap_ban_tay(bc, so):
            so.ghi()
        job.ghi_log(f"Chạy {tuan} ({'chạy lại từ ' + t['raw'] + '/' + tuan if rerun_week else 'file ở gốc'}): "
                    + " + ".join(f.name for f in bo.values()))
        dich = job.chay_full(bo["tong-hop"], bo["chi-tiet"], ra, so_ghi, MAU_CHUAN, duong_phai_tra=bo["phai-tra"],
                             duong_sms=bo["sms"], thu_muc_ghep=mau, duong_ban_hang=bo["ban-hang"],
                             duong_so_ct=bo["so-chi-tiet"])
    except Exception as loi:   # lỗi thì không đổi gì trên SharePoint: trình duyệt chỉ ghi khi status = ok
        job.ghi_log(f"  LỖI: {loi}")
        job.ghi_log(traceback.format_exc())
        kq = _loi(mode, tuan, {"code": "engine", "detail": str(loi)}, _doc_log(nhat_ky))
        kq["warnings"] = canh_bao
        return kq

    # 1. Báo cáo ra gốc. Đã có báo cáo cùng tuần (chạy lại) thì giữ sheet Reason History của bản đó
    dich = Path(dich)
    tuan_bc = re.match(r"^(\d{4}_W\d{2})_", dich.name)
    cung_tuan = sorted((f for f in bc.iterdir() if tuan_bc and f.name.lower().startswith(tuan_bc.group(0).lower())),
                       key=lambda f: f.stat().st_mtime)
    if cung_tuan:
        n = _giu_lich_su(cung_tuan[-1], dich)
        if n:
            job.ghi_log(f"  Giữ {n} dòng lịch sử sửa lý do (sheet {LICH_SU}) từ {cung_tuan[-1].name}")
    bao_cao = goc / dich.name
    os.replace(dich, bao_cao)
    # 2. File master động cơ sửa (VD thêm khách mới vào file credit term) về đúng thư mục con; file mới ra gốc
    for f in sorted(mau.iterdir()):
        if not f.is_file():
            continue
        if f.name in nguon_mau:
            if _bam(f) != bam_mau[f.name]:
                shutil.copy2(f, master / nguon_mau[f.name] / f.name)
        elif f.name == khachhang.TEN_FILE_MAC_DINH:          # động cơ tạo file credit term mới khi chưa có
            shutil.copy2(f, master / t["credit_terms"] / f.name)
        elif f.name.startswith("Tham_chieu"):
            shutil.copy2(f, master / t["job_references"] / f.name)
        else:                                                 # VD KIEM_TRA_*: để ở gốc cho FIN thấy
            shutil.copy2(f, goc / f.name)
    # 3. Trạng thái tuần: trang sổ ghi của ngày chốt
    ngay_chot = den + dt.timedelta(days=1)
    raw_so = json.loads(so_ghi.read_text(encoding="utf-8"))
    (master / t["job_references"]).mkdir(parents=True, exist_ok=True)
    (master / t["job_references"] / f"{tuan}.json").write_text(json.dumps({
        "week": tuan,
        "period_end": den.isoformat(),
        "closing_date": ngay_chot.isoformat(),
        "report": bao_cao.name,
        "created": now.isoformat(timespec="seconds"),
        "created_by": user,
        "summary": raw_so.get("lich_su_tuan", {}).get(ngay_chot.isoformat()),
        "customers": raw_so.get("trang", {}).get(ngay_chot.isoformat(), {}),
    }, ensure_ascii=False, indent=1), encoding="utf-8")
    # 4. Dời 6 file vào raw/<tuần>/ — sau cùng, khi mọi thứ khác đã xong
    doi = []
    if not rerun_week:
        dich_raw = goc / t["raw"] / tuan
        dich_raw.mkdir(parents=True, exist_ok=True)
        for f in bo.values():
            os.replace(f, dich_raw / f.name)
            doi.append({"from": f.name, "to": f"{t['raw']}/{tuan}/{f.name}"})
    # 5. Bản ghi lần chạy
    log = _doc_log(nhat_ky)
    ban_ghi = {"at": now.isoformat(timespec="seconds"), "user": user, "mode": mode, "week": tuan, "status": "ok",
               "inputs": [f.name for f in bo.values()], "report": bao_cao.name, "moved": doi, "warnings": canh_bao,
               "log": log}
    (tool / "runs").mkdir(parents=True, exist_ok=True)
    (tool / "runs" / f"{now:%Y%m%d-%H%M%S}_{tuan}.json").write_text(
        json.dumps(ban_ghi, ensure_ascii=False, indent=1), encoding="utf-8")

    sau = _anh(goc)
    da_doi = {d["to"] for d in doi}
    tai_len = sorted(p for p, h in sau.items() if p not in da_doi and truoc.get(p) != h)
    return _ket_qua("ok", f"Đã chạy {tuan}: {bao_cao.name}." + (f" Đã dời {len(doi)} file vào {t['raw']}/{tuan}/."
                                                                 if doi else ""),
                    mode=mode, week=tuan, report=bao_cao.name, report_mtime=bao_cao.stat().st_mtime,
                    uploads=tai_len, moves=doi, warnings=canh_bao, log=log)


def _giu_lich_su(cu: Path, moi: Path) -> int:
    """Chép sheet Reason History (lịch sử Sales sửa lý do qua web) từ báo cáo cũ cùng tuần sang báo cáo mới, dựng lại bảng
    ReasonHistory để web thêm dòng tiếp được. Trả về số dòng lịch sử đã chép; báo cáo cũ không có thì không đổi gì."""
    import openpyxl
    from openpyxl.utils import get_column_letter
    from openpyxl.worksheet.table import Table, TableStyleInfo

    wb_cu = openpyxl.load_workbook(cu, read_only=True)
    try:
        if LICH_SU not in wb_cu.sheetnames:
            return 0
        dong = [list(r) for r in wb_cu[LICH_SU].iter_rows(values_only=True)]
    finally:
        wb_cu.close()
    dong = [r for r in dong if any(v not in (None, "") for v in r)]
    if len(dong) < 2:
        return 0
    so_cot = max(i + 1 for i, v in enumerate(dong[0]) if v not in (None, ""))
    dong = [(r + [None] * so_cot)[:so_cot] for r in dong]
    wb = openpyxl.load_workbook(moi)
    if LICH_SU in wb.sheetnames:
        del wb[LICH_SU]
    sh = wb.create_sheet(LICH_SU)
    for r in dong:
        sh.append(r)
    bang = Table(displayName=BANG_LICH_SU, ref=f"A1:{get_column_letter(so_cot)}{len(dong)}")
    bang.tableStyleInfo = TableStyleInfo(name="TableStyleLight9", showRowStripes=True)
    sh.add_table(bang)
    for i, rong in enumerate((17, 10, 12, 36, 40, 40, 20, 28)[:so_cot], start=1):
        sh.column_dimensions[get_column_letter(i)].width = rong
    wb.save(moi)
    return len(dong) - 1


def _doc_log(p: Path) -> List[str]:
    try:
        return [d for d in p.read_text(encoding="utf-8").splitlines() if d.strip()]
    except OSError:
        return []
