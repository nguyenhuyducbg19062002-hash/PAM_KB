#!/usr/bin/env python3
"""Reference-prompt workbook for the image tool, from reference-prompts/BOARD-PROMPTS.json (written by every
pipeline run of a references/2 film). Writes no image and calls nothing.

  python -I tools/export_reference_xlsx.py <film dir> [<out.xlsx>]   write, then re-open and verify
  python -I tools/export_reference_xlsx.py --verify <film dir> [<out.xlsx>]   verify only, no writing

Default output: <film dir>/reference-prompts/reference-prompts.xlsx.
Layout of the old pipeline's reference-prompts.xlsx (one sheet "reference-prompts", columns A-C unchanged:
STT | Reference ID | Prompt tạo reference, the prompt written "N. <prompt>" with N = STT, as in boards/NN_<ID>.txt
(Owner, 2026-11-29)), plus column D "ID reference" (Owner, 2026-11-27): the IDs of the input
images, "; "-joined, in the order the prompt calls them image 1, image 2, ...; an empty cell when none.
Refuses (exit 1, nothing written) while a row needs an input image that is neither on disk nor made by an earlier row.
"""
import json
import os
import sys

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill

SHEET = "reference-prompts"
HEADERS = ["STT", "Reference ID", "Prompt tạo reference", "ID reference"]
WIDTHS = [8, 42, 130, 52]
SEP = "; "


def load(film):
    path = os.path.join(film, "reference-prompts", "BOARD-PROMPTS.json")
    if not os.path.exists(path):
        sys.exit(f"{path} not found: run the pipeline first (node src/cli.mjs run <film dir>)")
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def problems(film, rows):
    """Every reason the workbook must not be written. An input is ready when its file still exists or an earlier
    row makes it; inputs must be numbered 1..k in the order of id_reference."""
    out, made = [], {}
    for r in rows:
        tag = f"row {r['stt']} {r['reference_id']}"
        if [i["n"] for i in r["inputs"]] != list(range(1, len(r["inputs"]) + 1)) or [i["id"] for i in r["inputs"]] != r["id_reference"]:
            out.append(f"{tag}: ID reference order does not match image 1..{len(r['inputs'])}")
        for i in r["inputs"]:
            on_disk = i["on_disk"] and os.path.exists(os.path.join(film, i["on_disk"]))
            if not on_disk and i["id"] not in made:
                out.append(f"{tag}: reference image {i['id']} is missing and no earlier row makes it")
        if r["status"].startswith("BLOCKED"):
            out.append(f"{tag}: {r['status']}")
        made[r["reference_id"]] = r["stt"]
    return sorted(set(out), key=out.index)


def cell_prompt(r):
    """Column C: "N. " + the prompt, N = STT (Owner practice, 2026-11-29); the same text as boards/NN_<ID>.txt."""
    return f"{r['stt']}. {r['prompt']}"


def write(rows, out):
    wb = Workbook()
    ws = wb.active
    ws.title = SHEET
    ws.append(HEADERS)
    for k, w in enumerate(WIDTHS):
        ws.column_dimensions["ABCD"[k]].width = w
    for c in ws[1]:
        c.font = Font(bold=True)
        c.fill = PatternFill("solid", fgColor="DDDDDD")
        c.alignment = Alignment(wrap_text=True, vertical="top")
    for r in rows:
        ws.append([r["stt"], r["reference_id"], cell_prompt(r), SEP.join(r["id_reference"]) or None])
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.alignment = Alignment(wrap_text=True, vertical="top")
            if c.column > 1:
                c.number_format = "@"
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:D{len(rows) + 1}"
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    wb.save(out)


def verify(rows, out):
    fails = []
    wb = load_workbook(out)
    if wb.sheetnames != [SHEET]:
        fails.append(f"sheets {wb.sheetnames}, expected [{SHEET!r}]")
    ws = wb[wb.sheetnames[0]]
    got = list(ws.iter_rows(values_only=True))
    if list(got[0]) != HEADERS:
        fails.append(f"header {list(got[0])}")
    if ws.freeze_panes != "A2":
        fails.append(f"freeze {ws.freeze_panes}")
    if len(got) - 1 != len(rows):
        fails.append(f"{len(got) - 1} rows, manifest has {len(rows)}")
    for r, g in zip(rows, got[1:]):
        want = [r["stt"], r["reference_id"], cell_prompt(r), SEP.join(r["id_reference"]) or None]
        if list(g) != want:
            fails.append(f"row {r['stt']} {r['reference_id']}: cells differ from BOARD-PROMPTS.json")
    return fails


def main(argv):
    sys.stdout.reconfigure(encoding="utf-8")  # python -I ignores PYTHONIOENCODING; IDs and paths may be non-ASCII
    args = [a for a in argv[1:] if a != "--verify"]
    if not args:
        sys.exit(__doc__)
    film = args[0]
    out = args[1] if len(args) > 1 else os.path.join(film, "reference-prompts", "reference-prompts.xlsx")
    rows = load(film)["rows"]
    if "--verify" not in argv:
        bad = problems(film, rows)
        if bad:
            print("NOT WRITTEN: required reference images are missing (never dropped, never replaced by text):")
            for b in bad:
                print(f"- {b}")
            sys.exit(1)
        write(rows, out)
    fails = verify(rows, out)
    for f in fails:
        print(f"FAIL {f}")
    print(json.dumps({"workbook": out, "rows": len(rows), "with_inputs": sum(1 for r in rows if r["id_reference"]), "verify": "PASS" if not fails else "FAIL"}, ensure_ascii=False))
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main(sys.argv)
