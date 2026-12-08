# -*- coding: utf-8 -*-
"""Các nút trên trang Trạng thái của web: chạy ngay, chạy lại một tuần, đánh dấu một tuần là đã chạy.
Web gọi qua Pyodide: actions.chay("chay-lai", "2026-11-13", cfg). Kết quả ghi vào nhật ký và _tool/trang-thai.js.
Chuyển từ tools/lenh.py (WR-16); bỏ link weeklydebtor://, Task Scheduler và nút mở file .bat của bản chạy trên Windows.

  chay-ngay                 quét input, đủ file thì chạy báo cáo
  chay-lai   <yyyy-mm-dd>   bỏ [DONE] / [LOI] ở mọi file của kỳ đến ngày đó rồi chạy ngay
  danh-dau-done <yyyy-mm-dd> gắn lại [DONE] cho file chưa chạy của kỳ đó (không chạy tool)

Chạy tay để thử: python actions.py chay-lai 2026-11-13
"""
import datetime as dt
import sys
from pathlib import Path

GOC = Path(__file__).resolve().parent
sys.path.insert(0, str(GOC))
sys.dont_write_bytecode = True

from wr import caidat, status  # noqa: E402
import job  # noqa: E402

VIEC = ("chay-ngay", "chay-lai", "danh-dau-done")


def chay_tac_vu(cfg) -> str:
    """Chạy báo cáo ngay trong tiến trình này (trên web: trong trình duyệt)."""
    n = job.quet_thu_muc(cfg)
    return f"đã chạy, ra {n} báo cáo" if n else "đã chạy, không có báo cáo mới"


def bo_done(cfg, den: str) -> tuple:
    """Bỏ tiền tố [DONE] / [LOI] ở các file của kỳ. File cùng tên chưa có tiền tố đã có sẵn (FIN vừa xuất lại) thì
    giữ file mới, không đổi tên file cũ. Trả (đã đổi, bỏ qua)."""
    doi, bo = [], []
    for f in status.file_cua_tuan(cfg.vao, cfg.ra, den):
        goc = status.ten_goc(f.name)
        if goc == f.name:
            continue
        dich = f.with_name(goc)
        if dich.exists():
            bo.append(f.name)
            continue
        try:
            f.rename(dich)
            doi.append(goc)
        except OSError as loi:
            bo.append(f"{f.name} ({loi})")
    return doi, bo


def chay(viec: str, den: str = "", cfg=None) -> str:
    cfg = cfg or caidat.doc()
    job.dat_nhat_ky(cfg.log)
    if viec not in VIEC:
        raise ValueError(f"Không hiểu lệnh {viec!r}")
    if viec == "chay-ngay":
        return "Chạy ngay: " + chay_tac_vu(cfg) + "."
    ngay = dt.date.fromisoformat(den)                    # sai định dạng → ValueError
    if viec == "chay-lai":
        doi, bo = bo_done(cfg, den)
        tb = (f"Chạy lại kỳ đến {ngay:%d/%m/%Y}: bỏ [DONE] {len(doi)} file"
              + (f", giữ nguyên {len(bo)} file (đã có bản mới cùng tên hoặc đang mở)" if bo else "") + "; ")
        return tb + (chay_tac_vu(cfg) + "." if doi else "không có file nào để chạy lại — chưa gọi tool.")
    da = []
    for f in status.file_cua_tuan(cfg.vao, cfg.ra, den):
        if f.name.startswith(status.TIEN_TO):
            continue
        try:
            f.rename(f.with_name(f"[DONE] {f.name}"))
            da.append(f.name)
        except OSError as loi:
            da.append(f"{f.name} (không đổi được: {loi})")
    return (f"Đánh dấu đã chạy kỳ đến {ngay:%d/%m/%Y}: gắn [DONE] {len(da)} file"
            + (": " + ", ".join(da) if da else "") + ". Không chạy tool.")


def main(argv=None, cfg=None) -> int:
    argv = sys.argv[1:] if argv is None else argv
    luc = dt.datetime.now().strftime("%d/%m/%Y %H:%M")
    try:
        if not argv:
            raise ValueError("thiếu tên lệnh")
        tb, ok = chay(argv[0], argv[1] if len(argv) > 1 else "", cfg), True
    except Exception as loi:
        tb, ok = f"Lệnh không chạy được: {loi}", False
    job.ghi_log(f"[Trạng thái] {tb}")
    try:
        status.ghi_trang_thai(cfg or caidat.doc(), lenh={"luc": luc, "ok": ok, "thong_diep": tb}, nhat_ky=job.NHAT_KY)
    except Exception:
        pass
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
