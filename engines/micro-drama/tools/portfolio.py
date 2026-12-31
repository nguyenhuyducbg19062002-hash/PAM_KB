"""Story fingerprints of finished films, for the Originality gate of Design QC (workflow/stages/03-design-check.md).

  python -B -I tools/portfolio.py recent <run> [--n 10]     # what the checker compares with; only after its own fingerprint
                                                            #   is in <run>/qc/design-check.md (or a later design report)
  python -B -I tools/portfolio.py upsert <film_id> --from <file> [--status S] [--owner "<the owner's words>"]
  python -B -I tools/portfolio.py script <run>              # the final script's fingerprint, from the newest script QC report
                                                            #   that holds one (step 9 copies it; nothing is recorded here)
  python -B -I tools/portfolio.py list

The records are `runs/FINGERPRINTS.md`, newest first, one per film_id: a run's slug without its `rNNN-` prefix, so a rerun
of a film replaces the film's record instead of adding one. Tests and pilots are not written here.
RELEASED, RENDERED and APPROVED_FOR_PRODUCTION are the production portfolio: only they can ground an originality FAIL.
QC_FINAL_ONLY is shown as a warning. ABANDONED is never compared. Only the owner moves a film into production.
Exit codes: 0 ok · 2 usage or a record that is not complete.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BOOK = ROOT / "runs" / "FINGERPRINTS.md"
PRODUCTION = ("RELEASED", "RENDERED", "APPROVED_FOR_PRODUCTION")
STATUS = PRODUCTION + ("QC_FINAL_ONLY", "ABANDONED")
DIMS = ("Opening mechanism", "Story Engine", "Conflict mechanism", "Reversal", "Climax action", "Victory mechanism",
        "Ending/payoff experience")
HEAD = """# Story Fingerprints

Dấu vân tay của các phim đã làm, mới nhất trước. Ghi bằng `tools/portfolio.py upsert`, mỗi film_id một khối. Story Design không đọc file này.
"""


def die(msg):
    print(msg)
    sys.exit(2)


def film_id(slug):
    return re.sub(r"^r\d+-", "", Path(slug).name.lower())


def dims(text):
    """{dimension: text} of the seven lines; the last one wins when a report holds several."""
    out = {}
    for d in DIMS:
        for m in re.finditer(rf"^\W*{re.escape(d)}\W*?:\W*(\S.*)$", text, re.M | re.I):
            out[d] = m.group(1).strip()
    return out


def script_dims(report_text):
    """(the seven lines the script checker wrote from the scenes, "unchanged" said instead); card 07. A design fingerprint
    quoted elsewhere in the report is not read."""
    m = re.search(r"(?ms)^##\s*Dấu vân tay từ kịch bản\b(.*?)(?=^## |\Z)", report_text)
    return (dims(m.group(1)), "Không đổi" in m.group(1)) if m else ({}, False)


def cmd_script(run):
    run = Path(run) if Path(run).is_absolute() else ROOT / run
    order = lambda p: int((re.findall(r"recheck-(\d+)", p.name) or [0])[0])
    for p in sorted((run / "qc").glob("script-*.md"), key=order, reverse=True):
        d, _ = script_dims(p.read_text(encoding="utf-8"))
        if len(d) == len(DIMS):
            return print(f"(nguồn: qc/{p.name})\n" + render(d))
    die("chưa có báo cáo QC kịch bản nào ghi đủ bảy dòng")


def load():
    """[(film_id, {STATUS, Note, dims…})] in file order."""
    if not BOOK.exists():
        return []
    out = []
    for block in re.split(r"(?m)^## ", BOOK.read_text(encoding="utf-8"))[1:]:
        rec = dict(m.groups() for m in re.finditer(r"^- ([^:\n]+): (.*)$", block, re.M))
        out.append((block.splitlines()[0].strip(), rec))
    ids = [f for f, _ in out]
    if len(ids) != len(set(ids)):
        die(f"FINGERPRINTS: film_id lặp: {', '.join(sorted({i for i in ids if ids.count(i) > 1}))}")
    return out


def render(rec):
    return "\n".join(f"- {k}: {rec[k]}" for k in ("STATUS", "Note") + DIMS if rec.get(k))


def upsert(fid, text, status=None, owner=None):
    recs = load()
    fid = film_id(fid)
    old = dict(recs).get(fid)
    new = dims(text)
    if [d for d in DIMS if d not in new]:
        die(f"{fid}: thiếu chiều {', '.join(d for d in DIMS if d not in new)}")
    status = status or (old or {}).get("STATUS", "QC_FINAL_ONLY")
    if status not in STATUS:
        die(f"{fid}: STATUS '{status}' không có. Dùng: {', '.join(STATUS)}")
    if status in PRODUCTION and status != (old or {}).get("STATUS") and not (owner or "").strip():
        die(f"{fid}: chỉ chủ dự án đưa phim vào {status}; ghi lời của họ bằng --owner.")
    new["STATUS"] = status
    note = re.search(r"^- Note: (.*)$", text, re.M)
    new["Note"] = f"Owner: {owner}" if owner else (note.group(1) if note else (old or {}).get("Note"))
    recs = [(f, new if f == fid else r) for f, r in recs] if old else [(fid, new)] + recs
    BOOK.parent.mkdir(exist_ok=True)
    BOOK.write_text(HEAD + "".join(f"\n## {f}\n{render(r)}\n" for f, r in recs), encoding="utf-8", newline="\n")


def recent(own, n=10):
    """Up to n films: production first (they decide), then QC_FINAL_ONLY (they warn), each newest first."""
    recs = [(f, r) for f, r in load() if f != film_id(own) and r.get("STATUS") in STATUS[:-1]]
    prod = [x for x in recs if x[1]["STATUS"] in PRODUCTION][:n]
    return prod, [x for x in recs if x[1]["STATUS"] not in PRODUCTION][:n - len(prod)]


def cmd_recent(run, n):
    run = Path(run) if Path(run).is_absolute() else ROOT / run
    reports = sorted((run / "qc").glob("design-*.md"), key=lambda p: p.stat().st_mtime)
    mine = dims(reports[-1].read_text(encoding="utf-8")) if reports else {}
    if len(mine) < len(DIMS):
        die("CHƯA MỞ DANH MỤC: ghi dấu vân tay bảy chiều do chính bạn viết vào báo cáo trong qc/ trước "
            f"(còn thiếu: {', '.join(d for d in DIMS if d not in mine)}).")
    prod, warn = recent(run.name, n)
    for title, part in (("Production: có thể làm căn cứ FAIL", prod), ("QC_FINAL_ONLY: chỉ để cảnh báo, không tự làm căn cứ FAIL", warn)):
        print(f"# {title} ({len(part)})\n")
        for f, r in part:
            print(f"## {f}\n{render({k: v for k, v in r.items() if k != 'Note'})}\n")


def main(argv):
    opt = {argv[i]: argv[i + 1] for i in range(len(argv) - 1) if argv[i].startswith("--")}
    if argv[1:2] == ["recent"] and len(argv) >= 3:
        cmd_recent(argv[2], int(opt.get("--n", 10)))
    elif argv[1:2] == ["upsert"] and "--from" in opt:
        upsert(argv[2], Path(opt["--from"]).read_text(encoding="utf-8"), opt.get("--status"), opt.get("--owner"))
        print(f"{film_id(argv[2])}: đã ghi")
    elif argv[1:2] == ["script"] and len(argv) == 3:
        cmd_script(argv[2])
    elif argv[1:2] == ["list"]:
        for f, r in load():
            print(f"{r.get('STATUS', '?'):<24} {f}")
    else:
        die(__doc__)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv)
