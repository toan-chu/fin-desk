# -*- coding: utf-8 -*-
"""Sinh web/tests/credit-report.json: báo cáo tuần GIẢ do chính động cơ (modules/debtor) tạo ra từ dữ liệu thử,
chạy hai tuần W40 rồi W41 để có số tuần trước. Mỗi sheet thành mảng giá trị căn từ ô A1, ngày đổi thành số
seri Excel, giống cách Graph Excel API trả về. Ô công thức để None (file chưa mở bằng Excel thì chưa có giá trị),
để phép thử ép dashboard tự tính lại như ngoài đời.

    python -B web/tests/make_credit_fixture.py
"""
import datetime as dt
import json
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / "modules" / "debtor"), str(ROOT / "modules" / "debtor" / "tests")]

import openpyxl  # noqa: E402

import pipeline  # noqa: E402
from test_pipeline import _tha_6  # noqa: E402
from wr import ghep, tindung  # noqa: E402

OUT = Path(__file__).with_name("credit-report.json")
EPOCH = dt.datetime(1899, 12, 30)


def cell(v):
    if isinstance(v, dt.datetime):
        return round((v - EPOCH).total_seconds() / 86400, 6)
    if isinstance(v, dt.date):
        return (v - EPOCH.date()).days
    if isinstance(v, str) and v.startswith("="):
        return None
    return v


def main() -> int:
    tindung.NGUONG_DU_LE = 0.5          # cùng ngưỡng nhỏ như conftest: số giả chỉ vài trăm đồng
    ghep.dat_file_master(None)
    with tempfile.TemporaryDirectory() as tmp:
        goc = Path(tmp) / "debtor"
        for con in ("credit-terms", "client-aliases", "job-references", "_tool"):
            (goc / "master" / con).mkdir(parents=True)
        for tuan in (40, 41):
            _tha_6(goc, tuan=tuan)
            kq = pipeline.run(goc, user="fixture@example.test")
            assert kq["status"] == "ok", kq["message"]
        wb = openpyxl.load_workbook(goc / kq["report"], data_only=False)
        sheets = {ws.title: [[cell(c) for c in row] for row in ws.iter_rows(values_only=True)] for ws in wb.worksheets}
    OUT.write_text(json.dumps({"name": kq["report"], "week": kq["week"], "sheets": sheets}, ensure_ascii=False),
                   encoding="utf-8")
    print(OUT, len(sheets), "sheets")
    return 0


if __name__ == "__main__":
    sys.exit(main())
