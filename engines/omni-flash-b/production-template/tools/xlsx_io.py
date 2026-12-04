#!/usr/bin/env python3
"""Thin XLSX I/O for the prompt packaging step. It never decides any content: it only writes the rows it is given
and reads a workbook back as JSON so tools/export-xlsx.mjs can assert on it.

  xlsx_io.py write <spec.json> <out.xlsx>   spec = {sheet, headers[], widths[], textColumns[], wrapColumns[], rows[][], extraSheets?[]}
  xlsx_io.py read  <file.xlsx>              -> JSON on stdout (cells + the layout properties the export promises)

The first sheet is the one every reader uses (read: title, rows, maxRow ...). extraSheets (optional, same keys as the spec without extraSheets) are
written after it; read reports them under "extra" (a workbook without them reads exactly as before, plus "extra": []).
"""
import json
import sys

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font
from openpyxl.utils import get_column_letter


def fill(ws, spec):
    ws.title = spec["sheet"]
    text_cols = set(spec["textColumns"])  # 1-based
    wrap_cols = set(spec["wrapColumns"])
    for c, h in enumerate(spec["headers"], start=1):
        cell = ws.cell(row=1, column=c, value=h)
        cell.data_type = "s"
        cell.number_format = "@"
        cell.font = Font(bold=True)
        cell.alignment = Alignment(vertical="top", wrap_text=True)
    for r, row in enumerate(spec["rows"], start=2):
        for c, v in enumerate(row, start=1):
            cell = ws.cell(row=r, column=c, value=v)
            if c in text_cols:
                cell.data_type = "s"  # a string stays a string even if it starts with = + - @
                cell.number_format = "@"
            cell.alignment = Alignment(vertical="top", wrap_text=(c in wrap_cols))
    for c, w in enumerate(spec["widths"], start=1):
        ws.column_dimensions[get_column_letter(c)].width = w
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(spec['headers']))}{len(spec['rows']) + 1}"


def write(spec_path, out_path):
    with open(spec_path, encoding="utf-8") as f:
        spec = json.load(f)
    wb = Workbook()
    fill(wb.active, spec)
    for extra in spec.get("extraSheets", []):
        fill(wb.create_sheet(), extra)
    wb.active = 0  # the first sheet stays the one a reader opens
    wb.save(out_path)


def sheet_json(ws):
    rows = []
    for row in ws.iter_rows(min_row=1, max_row=ws.max_row, max_col=ws.max_column):
        rows.append(
            [{"v": c.value, "t": c.data_type, "fmt": c.number_format, "wrap": bool(c.alignment and c.alignment.wrap_text)} for c in row]
        )
    return {
        "title": ws.title,
        "maxRow": ws.max_row,
        "maxCol": ws.max_column,
        "freeze": ws.freeze_panes,
        "autoFilter": ws.auto_filter.ref,
        "merged": [str(m) for m in ws.merged_cells.ranges],
        "widths": {k: v.width for k, v in ws.column_dimensions.items()},
        "rows": rows,
    }


def read(path):
    wb = load_workbook(path)  # not read_only: merged cells / freeze panes / filter are needed
    ws = wb.active
    rows = []
    for row in ws.iter_rows(min_row=1, max_row=ws.max_row, max_col=ws.max_column):
        rows.append(
            [{"v": c.value, "t": c.data_type, "fmt": c.number_format, "wrap": bool(c.alignment and c.alignment.wrap_text)} for c in row]
        )
    out = {
        "sheets": wb.sheetnames,
        "title": ws.title,
        "maxRow": ws.max_row,
        "maxCol": ws.max_column,
        "freeze": ws.freeze_panes,
        "autoFilter": ws.auto_filter.ref,
        "merged": [str(m) for m in ws.merged_cells.ranges],
        "widths": {k: v.width for k, v in ws.column_dimensions.items()},
        "rows": rows,
    }
    out["extra"] = [sheet_json(x) for x in wb.worksheets if x is not ws]
    json.dump(out, sys.stdout, ensure_ascii=False)


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "write":
        write(sys.argv[2], sys.argv[3])
    elif cmd == "read":
        sys.stdout.reconfigure(encoding="utf-8")
        read(sys.argv[2])
    else:
        sys.exit(f"unknown command {cmd}")
