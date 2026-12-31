"""Structure checks for the special-mechanism profile `mechanics.md` (workflow/stages/01-design.md §2b).

  python -B -I tools/mechanics.py lint <run>      # exit 0 clean · 1 structural errors · 2 usage
  python -B -I tools/mechanics.py ids <run>       # every id the profile defines (M#, M#.K#, M#.S#, X#)

Only structure: ids are unique and defined before use, a hidden capability is seeded before it is revealed,
an exploitation entry is seeded no later than it pays off and is placed in the episode plan, the plan's `Cơ chế`
column cites only defined ids, episode numbers exist. It never judges whether a mechanism is good, fair or exploited
deeply enough: that is the independent checker's job (GENERAL_QC §2, G4, G8).

Runs without the marker `"mechanics": 1` in run.json (all runs before 05/12/2026) are never checked.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILE = "mechanics.md"
STATUSES = {"shown", "hidden", "open"}
ID_RE = re.compile(r"\b(M\d+(?:\.[KS]\d+)?|X\d+)\b")
EP_RE = re.compile(r"(?:Ep\s*)?(\d{1,3})", re.I)
DECL = re.compile(r"^Special mechanism:\s*(yes|no)\b", re.I | re.M)


def run_dir(arg) -> Path:
    p = Path(arg)
    return p if p.is_absolute() else ROOT / p


def required(run: Path):
    rj = run / "run.json"
    if not rj.exists():
        return False
    try:
        return int(json.loads(rj.read_text(encoding="utf-8")).get("mechanics") or 0) >= 1
    except (TypeError, ValueError):
        return False


def tables(text):
    """[(heading path, header cells, [row cells])] for every pipe table, with the nearest ## / ### headings."""
    out, h2, h3, cur = [], "", "", None
    for line in text.splitlines():
        s = line.strip()
        if s.startswith("## "):
            h2, h3 = s[3:].strip(), ""
        elif s.startswith("### "):
            h3 = s[4:].strip()
        if s.startswith("|"):
            cells = [c.strip() for c in s.strip("|").split("|")]
            if cur is None:
                cur = (h2, h3, cells, [])
                out.append(cur)
            elif all(re.fullmatch(r":?-{2,}:?", c) for c in cells if c):
                continue
            else:
                cur[3].append(cells)
        else:
            cur = None
    return out


def col(header, *names):
    for i, c in enumerate(header):
        lc = c.lower()
        if any(lc.startswith(n) for n in names):
            return i
    return None


def eps_in(cell):
    return [int(n) for n in EP_RE.findall(cell or "")] if cell and cell.strip() not in ("", "—", "-") else []


def parse(run: Path):
    text = (run / FILE).read_text(encoding="utf-8")
    mechs = re.findall(r"^##\s+(M\d+)\b", text, re.M)
    defined, problems, caps, xs = {}, [], {}, {}
    for m in mechs:
        if m in defined:
            problems.append(f"{FILE}: {m} defined twice")
        defined[m] = "mechanism"
    for h2, h3, head, rows in tables(text):
        idc = col(head, "id")
        if idc is None:
            continue
        for r in rows:
            if idc >= len(r):
                continue
            ident = r[idc].strip("` *")
            if not ident:
                continue
            if not re.fullmatch(r"M\d+\.[KS]\d+|X\d+", ident):
                problems.append(f"{FILE}: id '{ident}' in table under '{h3 or h2}' is not M#.K#, M#.S# or X#")
                continue
            if ident in defined:
                problems.append(f"{FILE}: {ident} defined twice")
            parent = ident.split(".")[0]
            if ident.startswith("M") and parent not in defined:
                problems.append(f"{FILE}: {ident} belongs to {parent}, which has no '## {parent} — …' section")
            defined[ident] = h3 or h2
            row = {c: (r[i] if i is not None and i < len(r) else "") for c, i in (
                ("status", col(head, "status")), ("seeded", col(head, "seed")), ("revealed", col(head, "reveal")),
                ("payoff", col(head, "payoff")), ("mech", col(head, "mechanism")))}
            if ident.startswith("X"):
                xs[ident] = row
            elif ".K" in ident:
                caps[ident] = row
    return text, defined, caps, xs, problems


def plan_column(run: Path):
    """{episode: [ids]} from the `Cơ chế` column of the episode table; None when the column is absent."""
    p = run / "02-episode-plan.md"
    if not p.exists():
        return None, set()
    c, out, eps = None, {}, set()
    for line in p.read_text(encoding="utf-8").splitlines():
        s = line.strip()
        if not s.startswith("|"):
            if c is not None:
                break
            continue
        cells = [x.strip() for x in s.strip("|").split("|")]
        if c is None:
            if cells and cells[0].lower().startswith("ep"):
                c = next((i for i, x in enumerate(cells) if x.lower().startswith(("cơ chế", "co che", "mechanic"))), -1)
            continue
        if re.fullmatch(r"\d+", cells[0]):
            e = int(cells[0])
            eps.add(e)
            if c is not None and c >= 0 and c < len(cells):
                out[e] = ID_RE.findall(cells[c])
    return (out if c is not None and c >= 0 else None), eps


def lint(run: Path):
    if not required(run):
        return [], "mechanics lint: lượt chạy cũ (run.json không có \"mechanics\": 1) — không kiểm"
    design = run / "01-story-design.md"
    has = (run / FILE).exists()
    probs = []
    if design.exists():
        d = DECL.search(design.read_text(encoding="utf-8"))
        if not d:
            probs.append("01-story-design.md: thiếu dòng 'Special mechanism: yes — …' hoặc 'Special mechanism: no — …'")
        elif d.group(1).lower() == "yes" and not has:
            probs.append("01-story-design.md ghi 'Special mechanism: yes' nhưng không có mechanics.md")
        elif d.group(1).lower() == "no" and has:
            probs.append("có mechanics.md nhưng 01-story-design.md ghi 'Special mechanism: no'")
    if not has:
        return probs, f"mechanics lint: {len(probs)} lỗi (không có {FILE})"
    text, defined, caps, xs, p2 = parse(run)
    probs += p2
    if not any(k.startswith("M") and "." not in k for k in defined):
        probs.append(f"{FILE}: không có mục '## M1 — <tên>'")
    if "exploitation map" not in text.lower():
        probs.append(f"{FILE}: thiếu '## Exploitation map' (bản đồ khai thác là phần thiết kế bắt buộc của hồ sơ)")
    elif not xs:
        probs.append(f"{FILE}: '## Exploitation map' không có dòng X#")
    plan, eps = plan_column(run)
    maxep = max(eps) if eps else None

    def check_eps(where, values):
        for n in values:
            if maxep and not 1 <= n <= maxep:
                probs.append(f"{where}: Ep{n} không có trong bảng tập (1–{maxep})")

    for k, r in caps.items():
        st = r["status"].strip("` *").lower().split()[0] if r["status"].strip() else ""
        if st not in STATUSES:
            probs.append(f"{FILE}: {k} Status '{r['status']}' — chỉ dùng shown / hidden / open")
            continue
        seeded, revealed = eps_in(r["seeded"]), eps_in(r["revealed"])
        check_eps(f"{FILE}: {k}", seeded + revealed)
        if st == "hidden":
            if not revealed:
                probs.append(f"{FILE}: {k} hidden nhưng không ghi tập lộ (Revealed)")
            elif not seeded or min(seeded) >= min(revealed):
                probs.append(f"{FILE}: {k} hidden, lộ ở Ep{min(revealed)} nhưng không có gợi ý gieo trước tập đó (Seeded)")
    for k, r in xs.items():
        seed, pay = eps_in(r["seeded"]), eps_in(r["payoff"])
        check_eps(f"{FILE}: {k}", seed + pay)
        if not pay:
            probs.append(f"{FILE}: {k} không ghi tập trả (Payoff)")
        if seed and pay and min(seed) > min(pay):
            probs.append(f"{FILE}: {k} trả ở Ep{min(pay)} trước khi gieo (Ep{min(seed)})")
        for ref in ID_RE.findall(r["mech"]):
            if ref not in defined:
                probs.append(f"{FILE}: {k} trỏ tới {ref}, chưa định nghĩa")
            elif ref in caps and pay:
                cs = eps_in(caps[ref]["seeded"]) + eps_in(caps[ref]["revealed"])
                if cs and min(cs) > min(pay):
                    probs.append(f"{FILE}: {k} dùng {ref} ở Ep{min(pay)}, trước tập {ref} được gieo/lộ (Ep{min(cs)})")
    if (run / "02-episode-plan.md").exists():
        if plan is None:
            probs.append("02-episode-plan.md: có mechanics.md nhưng bảng tập không có cột `Cơ chế` (đặt trước `Phút dự kiến`)")
        else:
            placed = {}
            for e, ids in plan.items():
                for i in ids:
                    if i not in defined:
                        probs.append(f"02-episode-plan.md: Ep{e} cột `Cơ chế` có {i}, chưa định nghĩa trong {FILE}")
                    placed.setdefault(i, []).append(e)
            for k, r in xs.items():
                if k not in placed:
                    probs.append(f"02-episode-plan.md: {k} (bản đồ khai thác) không nằm ở tập nào trong cột `Cơ chế`")
    return probs, f"mechanics lint: {len(probs)} lỗi cấu trúc" if probs else "mechanics lint: OK"


def find_id(run: Path, ident: str):
    """The row or heading that defines `ident` in mechanics.md (for Performance Map [mech: …] bases)."""
    p = run / FILE
    if not p.exists():
        return None
    for line in p.read_text(encoding="utf-8").splitlines():
        s = line.strip()
        if re.match(rf"^##\s+{re.escape(ident)}\b", s) or re.match(rf"^\|\s*`?{re.escape(ident)}`?\s*\|", s):
            return s.strip("#| ")[:200]
    return None


def main(argv):
    if len(argv) != 3 or argv[1] not in ("lint", "ids"):
        print(__doc__)
        sys.exit(2)
    run = run_dir(argv[2])
    if argv[1] == "ids":
        if not (run / FILE).exists():
            print(f"không có {FILE}")
            return
        for k, v in parse(run)[1].items():
            print(f"{k}\t{v}")
        return
    probs, summary = lint(run)
    for p in probs:
        print(f"  {p}")
    print(summary)
    sys.exit(1 if probs else 0)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv)
