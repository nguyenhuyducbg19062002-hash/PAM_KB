"""Gate / bookkeeping tool for the shared workflow (genre-neutral).

  python -B -I tools/gate.py seal <run> <stage> <report.md>     stage: design-check | design-recheck | script-qc | script-recheck
  python -B -I tools/gate.py check <run> --gate design|script
  python -B -I tools/gate.py carry <run>                        list items deferred ('kiểm ở bước sau'): design → script QC, script → storyboard/video
  python -B -I tools/gate.py revalidate <run>                   read-only: today's report rules on every sealed report
  python -B -I tools/gate.py runtime <run>                      measure episodes, overwrite 'Est. Runtime', write runtime.md
  python -B -I tools/gate.py freeze <run>                       copy current script + design into draft-1/ (once)
  python -B -I tools/gate.py assemble <run>                     final script.md + export/<Title>-Full-Script.md

What a gate proves: order, provenance (report unchanged since seal, story files unchanged since seal),
that the sealed findings table has no open item and uses only allowed statuses, and (script gate) that every design
item deferred to the script QC has a row under its own code closed by 'đã kiểm'/'đã sửa' that cites an episode of the
original item and quotes that script verbatim. It does NOT prove quality, nor that the answer meets the test's criterion.
"""
import hashlib
import json
import re
import shutil
import subprocess
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import estimate_runtime as er  # noqa: E402  (byte-identical copy of short-drama/scripts/estimate_runtime.py)

OPEN = {"phải sửa", "cần xác minh"}
ALLOWED_FIRST = {"phải sửa", "cần xác minh", "kiểm ở bước sau", "lựa chọn sáng tạo"}
ALLOWED_RECHECK = ALLOWED_FIRST | {"đã sửa", "đã kiểm"}
DEFER = re.compile(r"để sau|non-blocking|follow-up|polish|theo dõi|tracking|suggestion|defer", re.I)
VERDICTS = {"Đạt", "Sửa cục bộ", "Sửa cấu trúc", "Chưa đủ dữ liệu"}
FAMILY = {"design": ["design-check", "design-recheck"], "script": ["script-qc", "script-recheck"]}
DESIGN_FILES = ["01-story-design.md", "characters.md", "02-episode-plan.md"]


def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def die(msg, code=1):
    print(msg)
    sys.exit(code)


def run_json(run: Path):
    p = run / "run.json"
    if not p.exists():
        die(f"CLOSED: {p} missing (bước 0 chưa xong)")
    return json.loads(p.read_text(encoding="utf-8"))


def tracked(run: Path, family: str):
    files = [run / f for f in DESIGN_FILES if (run / f).exists()]
    if family == "script":
        files += sorted((run / "episodes").glob("ep*.md"))
    return {str(f.relative_to(run)).replace("\\", "/"): sha(f) for f in files}


def required_first_lines(run: Path):
    lines = [(ROOT / "workflow/qc/GENERAL_QC.md").read_text(encoding="utf-8").splitlines()[0].strip()]
    rj = run_json(run)
    for key, f in rj.get("dna_files", {}).items():
        if key in ("dna", "qc_standard"):
            lines.append(f["first_line"])
    return lines


def parse_report(text: str):
    gate = {}
    m = re.search(r"^## Gate\s*$(.*)", text, re.M | re.S)
    if not m:
        return None, None, "no '## Gate' block"
    for line in m.group(1).splitlines():
        mm = re.match(r"^\s*([A-Z-]+):\s*(.*)$", line)
        if mm:
            gate[mm.group(1)] = mm.group(2).strip()
    rows, header_seen, idx = [], False, None
    for line in text.splitlines():
        s = line.strip()
        if not header_seen:
            if s.startswith("|") and re.search(r"\|\s*Mã\s*\|\s*Lớp\s*\|", s):
                header_seen = True
                cols = [c.strip() for c in s.strip("|").split("|")]
                idx = {c: i for i, c in enumerate(cols)}
            continue
        if not s.startswith("|"):
            if rows or s:
                break
            continue
        cells = [c.strip() for c in s.strip("|").split("|")]
        if all(re.fullmatch(r":?-+:?", c) for c in cells if c):
            continue
        rows.append(cells)
    if not header_seen:
        return gate, None, "no findings table with header '| Mã | Lớp | …'"
    for need in ("Mã", "Trạng thái"):
        if need not in idx:
            return gate, None, f"findings table lacks column '{need}'"
    table = []

    def cell(r, name):
        i = idx.get(name)
        return r[i] if i is not None and i < len(r) else ""
    for r in rows:
        if len(r) <= max(idx["Mã"], idx["Trạng thái"]):
            continue
        table.append({"code": r[idx["Mã"]].strip("* "), "status": r[idx["Trạng thái"]].strip("*` ").lower(),
                      "where": cell(r, "Tập/cảnh"), "finding": cell(r, "Phát hiện và bằng chứng"),
                      "fix": cell(r, "Xử lý / căn cứ"), "step": cell(r, "Bước kiểm")})
    return gate, table, None


# ---- M1: items deferred by the design check ('kiểm ở bước sau') must be answered, by code, in the script QC ----
# Every design deferral belongs to the script QC: the design check may not hand anything straight to storyboard/video.
POST_SCRIPT = re.compile(r"storyboard|render|video|dựng|camera|diễn xuất|giọng", re.I)
CARRY_CLOSE = {"đã kiểm", "đã sửa"}             # statuses that close a carried item (with on-screen evidence)
CARRY_ALLOWED = CARRY_CLOSE | OPEN | {"phải sửa"}  # anything else (re-defer, 'lựa chọn sáng tạo') does not answer the test
QUOTE = re.compile(r'"([^"\n]+)"|“([^”\n]+)”')


def fresh_rows(run: Path, seal):
    """Rows re-parsed from the sealed report on disk (all columns), or None if the report changed or vanished."""
    rp = run / seal["report"]
    if not rp.exists() or sha(rp) != seal["report_sha256"]:
        return None
    _, table, err = parse_report(rp.read_text(encoding="utf-8"))
    return None if err else table


def ep_refs(text: str):
    out = set()
    for a, b in re.findall(r"\bEp\s*0*(\d+)(?:\s*[–-]\s*(?:Ep\s*)?0*(\d+))?", text, re.I):
        lo, hi = int(a), int(b) if b else int(a)
        out.update(range(lo, hi + 1) if 0 <= hi - lo <= 30 else [lo])
    return out


def norm(t: str):
    t = t.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    t = re.sub(r"[*_`]", "", t)
    return re.sub(r"\s+", " ", t).strip().lower()


def carried(run: Path):
    """Design-family items whose latest status is 'kiểm ở bước sau'. Returns (items, problems)."""
    latest, problems = {}, []
    for s in [s for s in load_seals(run) if s["family"] == "design"]:
        rows = fresh_rows(run, s)
        if rows is None:
            problems.append(f"không đọc lại được {s['report']} (đã sửa hoặc mất sau niêm phong) để lấy mục mang sang")
            rows = s["rows"]
        for r in rows:
            latest[r["code"]] = dict(r, report=s["report"])
    items = [r for r in latest.values() if r["status"] == "kiểm ở bước sau"]
    items.sort(key=lambda r: int(re.sub(r"\D", "", r["code"]) or 0))
    return items, problems


def handoffs(run: Path):
    """Script-family items whose latest status is 'kiểm ở bước sau': handed to storyboard/render/video, kept by code."""
    latest = {}
    for s in [s for s in load_seals(run) if s["family"] == "script"]:
        rows = fresh_rows(run, s)
        for r in (rows if rows is not None else s["rows"]):
            latest[r["code"]] = dict(r, report=s["report"])
    out = [r for r in latest.values() if r["status"] == "kiểm ở bước sau"]
    return sorted(out, key=lambda r: (r["code"][0], int(re.sub(r"\D", "", r["code"]) or 0)))


def evidence_problem(run: Path, row, orig):
    """A closing answer must cite an episode of the original item and quote that script verbatim. None if ok."""
    text = " ".join(row.get(k, "") for k in ("where", "finding", "fix"))
    cited = ep_refs(text)
    want = ep_refs(orig.get("where", "")) or ep_refs(orig.get("finding", ""))
    if not cited:
        return "không nêu tập nào (EpN)"
    if want and not cited & want:
        return f"không nêu tập nào của mục gốc ({', '.join(f'Ep{n}' for n in sorted(want))})"
    pages = []
    for n in sorted(cited):
        for d in ("draft-1/episodes", "episodes"):
            p = run / d / f"ep{n:02d}.md"
            if p.exists():
                pages.append(norm(p.read_text(encoding="utf-8")))
    if not pages:
        return "không có file tập nào khớp với các tập đã nêu"
    for m in QUOTE.finditer(text):
        for frag in re.split(r"…|\.\.\.", m.group(1) or m.group(2)):
            f = norm(frag).strip(" .,;:!?'\"")
            if len(f.split()) >= 3 and any(f in pg for pg in pages):
                return None
    return "không có trích dẫn nguyên văn (≥ 3 từ, trong ngoặc kép) tìm thấy trong các tập đã nêu"


def carry_reasons(run: Path, script_seals):
    """Reasons the script gate must stay closed because a design-deferred item was not answered by code with evidence."""
    items, reasons = carried(run)
    seal_rows = []
    for s in script_seals:
        rows = fresh_rows(run, s)
        seal_rows.append((s, rows if rows is not None else s["rows"]))
    for c in items:
        origin = f"{c['code']} ('kiểm ở bước sau' ở {c['report']}, Bước kiểm: {c.get('step') or '—'})"
        answers = [(s, r) for s, rows in seal_rows for r in rows if r["code"] == c["code"]]
        if not answers:
            reasons.append(f"{origin} không có dòng trả lời theo mã trong bảng phát hiện của qc/script-*.md")
            continue
        last = answers[-1][1]["status"]
        if last not in CARRY_ALLOWED:
            reasons.append(f"{origin}: trả lời bằng '{last}'; mục mang sang chỉ đóng bằng 'đã kiểm' (đạt) "
                           "hoặc 'phải sửa' → 'đã sửa'")
        for s, r in answers:
            if r["status"] in CARRY_CLOSE:
                why = evidence_problem(run, r, c)
                if why:
                    reasons.append(f"{c['code']} ở {s['report']}: '{r['status']}' thiếu bằng chứng: {why}")
    return reasons


def cmd_carry(run: Path):
    items, problems = carried(run)
    for p in problems:
        print("problem:", p)
    if not items:
        print("Không có mục 'kiểm ở bước sau' mang sang từ kiểm thiết kế.")
    else:
        print("# Mục mang sang từ kiểm thiết kế (tools/gate.py carry)\n")
        print("| Mã | Từ báo cáo | Tập/cảnh | Phép kiểm và tiêu chí | Bước kiểm | Ai trả lời |")
        print("|---|---|---|---|---|---|")
        for c in items:
            print(f"| {c['code']} | {c['report']} | {c.get('where', '')} | {c.get('fix', '')} | {c.get('step', '')} | "
                  "QC kịch bản (bước 7), theo mã |")
    hs = handoffs(run)
    if hs:
        print("\n# Chuyển cho công đoạn sau kịch bản (chưa kiểm, không phải đã đạt)\n")
        print("| Mã | Từ báo cáo | Tập/cảnh | Phép kiểm và tiêu chí | Nơi tiếp nhận |")
        print("|---|---|---|---|---|")
        for h in hs:
            print(f"| {h['code']} | {h['report']} | {h.get('where', '')} | {h.get('fix', '')} | {h.get('step', '')} |")


# ---- Stage 2 (M2–M5): tables the first report must carry, and the hand-off rules ----
LINK = re.compile(r"liên kết\s*:\s*([OR]\d+(?:\s*(?:,|và)\s*[OR]\d+)*)", re.I)
FUNCTION_AS_PULL = re.compile(r"(cần|chuẩn bị|gieo|đặt nền|điều kiện)[^|]{0,40}(cú lật|cú đảo|twist|cao trào)|mất cơ sở", re.I)
AUX = {  # key column → (heading words, required columns, GENERAL_QC section)
    "Mức trả": ("Sổ tổn thất", ["Khoản", "Trả ở", "Mức trả", "Mã"], "§0 bước 3b"),
    "Khoảnh khắc yếu": ("Khoảnh khắc yếu", ["Chức năng trong truyện", "Người xem đang chờ gì", "Cảnh giữ mong chờ bằng gì",
                                             "Sau cảnh đổi gì", "Mã"], "§0 bước 4"),
    "Cú đảo chiều": ("Cú đảo chiều", ["Vai trò nhân quả", "Thế đổi do", "Tác dụng đảo chiều", "Mã"], "§1b"),
}


def find_table(text: str, key: str):
    """First markdown table whose header has a column named exactly `key`: (columns, rows as dicts) or (None, None)."""
    lines = text.splitlines()
    for i, line in enumerate(lines):
        s = line.strip()
        if not s.startswith("|"):
            continue
        cols = [c.strip().strip("*") for c in s.strip("|").split("|")]
        if key not in cols:
            continue
        rows = []
        for raw in lines[i + 1:]:
            t = raw.strip()
            if not t.startswith("|"):
                break
            cells = [c.strip() for c in t.strip("|").split("|")]
            if all(re.fullmatch(r":?-+:?", c) for c in cells if c):
                continue
            rows.append({cols[k]: (cells[k] if k < len(cells) else "") for k in range(len(cols))})
        return cols, rows
    return None, None


def blank(v: str):
    return not v.strip(" *`—–-.")


def word(v: str, allowed):
    v = v.strip(" *`").lower()
    return next((a for a in allowed if v.startswith(a)), None)


WEAKEST_COLS = ("Đoạn yếu nhất", "Chỗ yếu nhất")
NO_WEAK = re.compile(r"^(không có|không)\b", re.I)
SOURCE = re.compile(r"nguồn\s*:\s*\**\s*Ep\s*\d+", re.I)


def weakest_problems(text: str, codes):
    """r021 D′4: a weak point written in a score table is a finding (STATUS_AND_GATES §2 'Mọi phát hiện … có một dòng'),
    so each non-empty 'Đoạn yếu nhất' / 'Chỗ yếu nhất' cell carries a code that exists in the findings table."""
    problems = []
    for col in WEAKEST_COLS:
        cols, rows = find_table(text, col)
        if cols is None:
            continue
        for n, r in enumerate(rows, 1):
            cell = r.get(col, "")
            if blank(cell) or NO_WEAK.match(cell.strip(" *`")) or re.match(r"tổng\b", r.get(cols[0], "").strip(" *`"), re.I):
                continue  # empty / "không có" / the total row (its cell holds the score band, not a weak point)
            label = f"bảng '{col}' dòng {n} ({(r.get(cols[0], '') or '')[:30]})"
            refs = re.findall(r"\b[OR]\d+\b", cell)
            if not refs:
                problems.append(f"{label}: ô '{col}' nêu một chỗ yếu mà không có Mã trong bảng phát hiện")
            bad = [c for c in refs if c not in codes]
            if bad:
                problems.append(f"{label}: Mã {', '.join(bad)} không có trong bảng phát hiện")
    return problems


def aux_problems(text: str, table, stage: str = ""):
    """M2/M3/M4 tables of a first report: present, well-formed, and every non-passing row linked to a finding code."""
    problems = []
    codes = {r["code"]: r["status"] for r in table}
    for key, (head, need, sec) in AUX.items():
        if heading_pos(text, head) is None:
            problems.append(f"no '## {head}…' section (GENERAL_QC {sec})")
        cols, rows = find_table(text, key)
        if cols is None:
            problems.append(f"no table with column '{key}' (GENERAL_QC {sec})")
            continue
        lack = [c for c in need if c not in cols]
        if lack:
            problems.append(f"table '{key}' lacks column(s): {', '.join(lack)}")
            continue
        if not rows:
            problems.append(f"table '{key}' has no rows")
        for n, r in enumerate(rows, 1):
            label = f"{head} dòng {n}"
            refs = re.findall(r"\b[OR]\d+\b", r["Mã"])
            bad = [c for c in refs if c not in codes]
            if bad:
                problems.append(f"{label}: Mã {', '.join(bad)} không có trong bảng phát hiện")
            if key == "Mức trả":
                lvl = word(r["Mức trả"], ("trả", "một phần", "bỏ quên"))
                if lvl is None:
                    problems.append(f"{label}: 'Mức trả' phải là trả / một phần / bỏ quên")
                if lvl in ("trả", "một phần") and blank(r["Trả ở"]):
                    problems.append(f"{label}: '{lvl}' mà không ghi 'Trả ở'")
                if lvl in ("một phần", "bỏ quên") and not refs:
                    problems.append(f"{label}: '{lvl}' mà không có Mã trong bảng phát hiện")
            elif key == "Khoảnh khắc yếu":
                if not refs:
                    problems.append(f"{label}: khoảnh khắc yếu không có Mã trong bảng phát hiện")
                for c in ("Người xem đang chờ gì", "Cảnh giữ mong chờ bằng gì", "Sau cảnh đổi gì"):
                    if blank(r[c]):
                        problems.append(f"{label}: ô '{c}' trống")
                if FUNCTION_AS_PULL.search(r["Cảnh giữ mong chờ bằng gì"]) and any(
                        codes.get(c) == "lựa chọn sáng tạo" for c in refs):
                    problems.append(f"{label}: 'Cảnh giữ mong chờ bằng gì' ghi chức năng (cần/chuẩn bị cho cú lật) "
                                    "thay cho lực hút, mà mục lại là 'lựa chọn sáng tạo'")
            else:
                verdicts = [word(r[c], ("đạt", "một phần", "hụt")) for c in ("Vai trò nhân quả", "Tác dụng đảo chiều")]
                if None in verdicts:
                    problems.append(f"{label}: 'Vai trò nhân quả' và 'Tác dụng đảo chiều' phải là đạt / một phần / hụt")
                if any(v in ("một phần", "hụt") for v in verdicts) and not refs:
                    problems.append(f"{label}: phép kiểm không đạt mà không có Mã trong bảng phát hiện")
                if verdicts[0] == "hụt" and refs and not any(codes.get(c) in ("phải sửa", "cần xác minh", "đã sửa")
                                                             for c in refs):
                    problems.append(f"{label}: 'Vai trò nhân quả: hụt' (nhân vật trung tâm vắng/đứng xem ở bản lề) "
                                    "phải là 'phải sửa' (GENERAL_QC G2), không phải "
                                    + "/".join(sorted({codes.get(c, '?') for c in refs})))
                if blank(r["Thế đổi do"]):
                    problems.append(f"{label}: ô 'Thế đổi do' trống")
                elif stage.startswith("script") and not SOURCE.search(r["Thế đổi do"]):
                    problems.append(f"{label}: ô 'Thế đổi do' không ghi 'nguồn: EpN' của câu/hình nêu nguyên nhân "
                                    "(GENERAL_QC §1b 'Nguồn của thế đổi')")
    problems += weakest_problems(text, codes)
    return problems


def handoff_problems(run: Path, stage: str, table):
    """'kiểm ở bước sau' keeps test, criterion, reason and receiver; design → script steps only; script → post-script only."""
    problems = []
    codes = {r["code"] for r in table}
    carried_codes = {c["code"] for c in carried(run)[0]} if stage.startswith("script") else set()
    links = {}
    for r in table:
        cells = " ".join(r.get(k, "") for k in ("finding", "fix"))
        for m in LINK.finditer(cells):
            for t in re.findall(r"[OR]\d+", m.group(1)):
                links.setdefault(r["code"], set()).add(t)
                if t not in codes and t not in carried_codes:
                    problems.append(f"{r['code']}: 'liên kết: {t}' trỏ tới mã không có")
        if r["status"] != "kiểm ở bước sau":
            continue
        for lab, rx in (("Phép kiểm:", r"Phép kiểm[^:|]{0,25}:"), ("Tiêu chí:", r"Tiêu chí[^:|]{0,10}:"),
                        ("Vì sao bước này không đo được:", r"Vì sao[^:|]{0,40}không đo được\s*:")):
            if not re.search(rx, cells, re.I):
                problems.append(f"{r['code']}: 'kiểm ở bước sau' thiếu '{lab}'")
        step = r.get("step", "")
        if stage.startswith("design"):
            if POST_SCRIPT.search(step) and not re.search(r"[5-8]", step):
                problems.append(f"{r['code']}: kiểm thiết kế giao thẳng cho '{step}'; chỉ được giao cho bước 5–7 (QC kịch bản)")
        elif not POST_SCRIPT.search(step):
            problems.append(f"{r['code']}: QC kịch bản chỉ giao cho storyboard/render/video/dựng; 'Bước kiểm' là '{step}'")
    for a, ts in links.items():
        for t in ts:
            if t in codes and a not in links.get(t, set()):
                problems.append(f"{a} liên kết tới {t} nhưng {t} không liên kết lại {a}")
    return problems


LOGIC_HUT = re.compile(r"Hụt\s*:[^|]*\bG[48]\b", re.I)


def logic_fix_problems(table):
    """M5: a logic must-fix names its fix direction; adding a rule must say why action/removing a rule is not enough."""
    problems = []
    for r in table:
        if r["status"] != "phải sửa" or not LOGIC_HUT.search(r["finding"]):
            continue
        # Read only the direction clause: from 'Hướng sửa:' up to 'Tác dụng phụ' (or the end of the cell).
        # The direction itself is its first sentence; a negated "không thêm quy tắc" is not an added rule (T3 false positive).
        m = re.search(r"Hướng sửa\s*:\**\s*(.*?)(?=\**\s*Tác dụng phụ|$)", r["fix"], re.I | re.S)
        if not m:
            problems.append(f"{r['code']}: sửa logic (G4/G8) thiếu 'Hướng sửa:' (GENERAL_QC §5 điểm 4)")
            continue
        clause = m.group(1)
        head = re.split(r"(?<=[.;])\s", clause, maxsplit=1)[0]
        adds = re.search(r"(?<!không )\bthêm (quy tắc|thủ tục|giải thích)", head, re.I)
        if adds and not re.search(r"\bvì\b", clause, re.I):
            problems.append(f"{r['code']}: 'Hướng sửa: thêm …' mà không ghi vì sao hành động / bớt quy tắc không đủ")
    return problems


def heading_pos(text: str, words: str):
    m = re.search(rf"^#+ .*{re.escape(words)}.*$", text, re.M | re.I)
    return m.start() if m else None


def validate(run: Path, stage: str, report: Path):
    text = report.read_text(encoding="utf-8")
    gate, table, err = parse_report(text)
    problems = []
    if err:
        problems.append(err)
        return problems, gate, table
    for fl in required_first_lines(run):
        if fl not in text:
            problems.append(f"report does not quote standard first line: '{fl[:70]}…'")
    for k in ("STANDARD-FILES", "READ-COVERAGE", "VERDICT", "REQUIRED-OPEN", "BLOCKING"):
        if k not in gate:
            problems.append(f"Gate block lacks {k}")
    allowed = ALLOWED_RECHECK if stage.endswith("recheck") else ALLOWED_FIRST
    n_open = 0
    for row in table:
        st = row["status"]
        if st == "đã kiểm" and stage == "script-qc" and re.fullmatch(r"O\d+", row["code"]):
            pass  # a design-deferred item answered by code in the first script QC (M1)
        elif st not in allowed:
            problems.append(f"{row['code']}: status '{st}' not allowed at {stage}")
        if DEFER.search(st):
            problems.append(f"{row['code']}: deferral status '{st}'")
        if st in OPEN:
            n_open += 1
        if st == "kiểm ở bước sau" and not row.get("step", "").strip(" —-"):
            problems.append(f"{row['code']}: 'kiểm ở bước sau' without 'Bước kiểm' (bước chịu trách nhiệm)")
    problems += handoff_problems(run, stage, table)
    problems += logic_fix_problems(table)
    for h in re.findall(r"^#+ .*$", text, re.M):
        if DEFER.search(h):
            problems.append(f"deferral heading: {h.strip()}")
    try:
        ro = int(re.match(r"\d+", gate.get("REQUIRED-OPEN", "x")).group())
        if ro != n_open:
            problems.append(f"REQUIRED-OPEN {ro} != open rows in table {n_open}")
    except AttributeError:
        problems.append("REQUIRED-OPEN is not a number")
    v = gate.get("VERDICT", "")
    if v not in VERDICTS:
        problems.append(f"VERDICT '{v}' not in {sorted(VERDICTS)}")
    if v == "Đạt" and (n_open or gate.get("BLOCKING", "none").lower() != "none"):
        problems.append("VERDICT Đạt with open items or BLOCKING")
    # QC must name the unmet DNA mechanism / IDEA promise and weigh the fix's side effects (STATUS_AND_GATES §2)
    for row in table:
        if row["status"] == "phải sửa":
            if not re.search(r"\bHụt\s*:", row["finding"], re.I):
                problems.append(f"{row['code']}: 'phải sửa' without 'Hụt:' (cơ chế DNA / lời hứa IDEA / tiêu chí nào bị hụt)")
            if not re.search(r"Tác dụng phụ\s*:", row["fix"], re.I):
                problems.append(f"{row['code']}: 'phải sửa' without 'Tác dụng phụ:' in 'Xử lý / căn cứ'")
    table_pos = re.search(r"^\s*\|\s*Mã\s*\|\s*Lớp\s*\|", text, re.M).start()
    if not stage.endswith("recheck"):
        hp = heading_pos(text, "Bản đồ lời hứa")
        if hp is None or hp > table_pos:
            problems.append("no '## Bản đồ lời hứa' heading before the findings table (GENERAL_QC §0 bước 3)")
        problems += aux_problems(text, table, stage)
    elif any(r["status"] == "đã sửa" for r in table) and heading_pos(text, "Kiểm làm mềm") is None:
        problems.append("recheck has 'đã sửa' rows but no '## Kiểm làm mềm' section (STATUS_AND_GATES §4)")
    prefix = "O" if stage.startswith("design") else "R"
    mentioned = set(re.findall(rf"\b{prefix}\d+\b", text))
    in_table = {r["code"] for r in table}
    missing = sorted(mentioned - in_table, key=lambda c: int(c[1:]))
    if missing:
        problems.append(f"codes mentioned but not in findings table: {', '.join(missing)}")
    return problems, gate, table


def seals_path(run):
    return run / ".gate" / "seals.json"


def load_seals(run):
    p = seals_path(run)
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else []


def cmd_seal(run: Path, stage: str, report: Path):
    fam = "design" if stage.startswith("design") else "script"
    if stage not in FAMILY[fam]:
        die(f"unknown stage {stage}")
    report = report if report.is_absolute() else run / report
    if not report.exists():
        die(f"SEAL REFUSED: {report} missing")
    problems, gate, table = validate(run, stage, report)
    seals = load_seals(run)
    seals.append({
        "stage": stage, "family": fam, "report": str(report.relative_to(run)).replace("\\", "/"),
        "report_sha256": sha(report), "tracked": tracked(run, fam),
        "verdict": gate.get("VERDICT") if gate else None, "required_open": gate.get("REQUIRED-OPEN") if gate else None,
        "blocking": gate.get("BLOCKING") if gate else None,
        "rows": table or [], "problems": problems, "at": datetime.now().isoformat(timespec="seconds"),
    })
    seals_path(run).parent.mkdir(exist_ok=True)
    seals_path(run).write_text(json.dumps(seals, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"sealed {stage}: {report.name} · VERDICT {gate.get('VERDICT') if gate else '?'} · "
          f"REQUIRED-OPEN {gate.get('REQUIRED-OPEN') if gate else '?'} · BLOCKING {gate.get('BLOCKING') if gate else '?'}")
    for p in problems:
        print("  problem:", p)
    if fam == "script":
        for r in carry_reasons(run, [s for s in seals if s["family"] == "script"]):
            print("  mang sang:", r)


def cmd_revalidate(run: Path):
    """Read-only: re-run today's report rules on every sealed report and compare with the problems stored at seal time."""
    for s in load_seals(run):
        rp = run / s["report"]
        if not rp.exists() or sha(rp) != s["report_sha256"]:
            print(f"== {s['stage']} {s['report']}: báo cáo đổi hoặc mất sau niêm phong, bỏ qua")
            continue
        now, _, _ = validate(run, s["stage"], rp)
        new = [p for p in now if p not in s["problems"]]
        gone = [p for p in s["problems"] if p not in now]
        print(f"== {s['stage']} {s['report']}: lúc niêm phong {len(s['problems'])} lỗi định dạng · theo luật hiện tại {len(now)}"
              f" ({len(new)} mới, {len(gone)} không còn)")
        for p in new:
            print("   +", p)
        for p in gone:
            print("   −", p)


def cmd_check(run: Path, fam: str):
    seals = [s for s in load_seals(run) if s["family"] == fam]
    reasons = []
    if not seals:
        die(f"CLOSED ({fam}): chưa có báo cáo kiểm nào được niêm phong")
    last = seals[-1]
    rp = run / last["report"]
    if not rp.exists() or sha(rp) != last["report_sha256"]:
        reasons.append(f"báo cáo {last['report']} đã bị sửa hoặc mất sau niêm phong")
    now = tracked(run, fam)
    changed = sorted(k for k in set(now) | set(last["tracked"]) if now.get(k) != last["tracked"].get(k))
    if changed:
        reasons.append("QC đã cũ: file truyện đổi sau niêm phong cuối: " + ", ".join(changed))
    reasons += [f"lỗi định dạng báo cáo: {p}" for p in last["problems"]]
    if last["verdict"] != "Đạt":
        reasons.append(f"VERDICT {last['verdict']}")
    if (last["blocking"] or "none").lower() != "none":
        reasons.append(f"BLOCKING {last['blocking']}")
    open_rows = [r["code"] for r in last["rows"] if r["status"] in OPEN]
    if open_rows:
        reasons.append("còn mở: " + ", ".join(open_rows))
    # every must-fix / to-verify from any earlier seal of this family must reappear later and be closed properly:
    # 'phải sửa' only by 'đã sửa'; 'cần xác minh' only by 'đã sửa' or 'đã kiểm' (STATUS_AND_GATES §1)
    closes = {"phải sửa": ("đã sửa",), "cần xác minh": ("đã sửa", "đã kiểm")}
    for i, s in enumerate(seals):
        for r in s["rows"]:
            if r["status"] not in closes:
                continue
            later = [rr["status"] for ss in seals[i + 1:] for rr in ss["rows"] if rr["code"] == r["code"]]
            if not later:
                if s is not last:
                    reasons.append(f"{r['code']} ({r['status']} ở {s['report']}) không được kiểm lại")
            elif later[-1] not in closes[r["status"]] + tuple(OPEN):
                reasons.append(f"{r['code']} bị hạ từ '{r['status']}' thành '{later[-1]}' mà không sửa / không xác minh")
    if fam == "script":
        reasons += carry_reasons(run, seals)
    line = f"VERDICT {last['verdict']} · REQUIRED-OPEN {last['required_open']} · BLOCKING {last['blocking']}"
    if reasons:
        print(f"CLOSED ({fam}) · sealed: {line}")
        for r in reasons:
            print("  -", r)
        sys.exit(1)
    print(f"OPEN ({fam}) · sealed: {line} · report {last['report']}")


PLAN_MIN = re.compile(r"^\|\s*(\d+)\s*\|.*\|\s*~?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:min|phút)?\s*\|[^|]*\|\s*$")


def planned_minutes(run: Path):
    p = run / "02-episode-plan.md"
    out = {}
    if p.exists():
        for line in p.read_text(encoding="utf-8").splitlines():
            m = PLAN_MIN.match(line.strip())
            if m:
                out[int(m.group(1))] = float(m.group(2))
    return out


def target_range(run: Path):
    t = str(run_json(run).get("target_minutes", "30-40"))
    nums = [float(x) for x in re.findall(r"[0-9]+(?:\.[0-9]+)?", t)]
    return (nums[0], nums[-1]) if nums else (30.0, 40.0)


def cmd_runtime(run: Path):
    eps = sorted((run / "episodes").glob("ep*.md"))
    rows = []
    for p in eps:
        t = p.read_text(encoding="utf-8")
        total, spoken = er.count(t)
        perf = er.performed(t)
        est = er.estimate(perf, spoken)
        new, n = re.subn(r"^Est\. Runtime:.*$", f"Est. Runtime: ~{est:.1f} min", t, count=1, flags=re.M)
        if n == 1 and new != t:
            p.write_text(new, encoding="utf-8")
        rows.append((p.name, spoken, perf, round(spoken / 90, 2), round(perf / 200, 2), est))
    written = {int(re.search(r"\d+", r[0]).group()): r[5] for r in rows}
    plan = planned_minutes(run)
    lo, hi = target_range(run)
    sp = sum(r[1] for r in rows) / 90
    pf = sum(r[2] for r in rows) / 200
    ceil = sum(r[5] for r in rows)
    remaining = sum(m for e, m in plan.items() if e not in written)
    proj = ceil + remaining
    ratio = ""
    common = [e for e in written if e in plan and plan[e] > 0]
    if common:
        ratio = f"{sum(written[e] for e in common) / sum(plan[e] for e in common):.2f}"
    lines = ["# Runtime (tools/gate.py runtime)", "",
             "Giả định: lời nói ÷ 90 từ/phút, chữ biểu diễn ÷ 200 từ/phút, est = số lớn hơn mỗi tập. Chưa đo trên video; sai số có thể ±15%.", "",
             "| Tập | Lời nói (từ) | Chữ biểu diễn | Lời ÷ 90 | Biểu diễn ÷ 200 | est min | Kế hoạch |", "|---|---|---|---|---|---|---|"]
    for r in rows:
        e = int(re.search(r"\d+", r[0]).group())
        lines.append(f"| {r[0]} | {r[1]} | {r[2]} | {r[3]} | {r[4]} | {r[5]:.1f} | {plan.get(e, '—')} |")
    lines += ["", f"- Đã viết {len(rows)} tập: lời ÷ 90 = {sp:.1f} phút · biểu diễn ÷ 200 = {pf:.1f} phút · cộng est từng tập (chặn trên) = {ceil:.1f} phút",
              f"- Tỷ lệ thực đo / kế hoạch trên các tập đã viết: {ratio or '—'}",
              f"- Dự phóng toàn phim (đã viết + kế hoạch các tập còn lại): {proj:.1f} phút · đích {lo:g}–{hi:g} phút"]
    flag = ""
    if proj > hi * 1.10:
        flag = f"VƯỢT: dự phóng {proj:.1f} > {hi * 1.10:.1f} (đích +10%). Lô sau phải viết gọn hơn; nếu không thể mà không bỏ cụm IDEA bắt buộc, dừng và báo."
    elif rows and proj < lo * 0.9:
        flag = f"HỤT: dự phóng {proj:.1f} < {lo * 0.9:.1f}. Kiểm xem cụm quyết định có bị nén không."
    if flag:
        lines.append(f"- **{flag}**")
    (run / "runtime.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines[-4:]))


def cmd_freeze(run: Path):
    d = run / "draft-1"
    if d.exists():
        die("draft-1 already frozen; not overwriting", 0)
    (d / "episodes").mkdir(parents=True)
    for f in DESIGN_FILES + ["runtime.md"]:
        if (run / f).exists():
            shutil.copy2(run / f, d / f)
    for p in sorted((run / "episodes").glob("ep*.md")):
        shutil.copy2(p, d / "episodes" / p.name)
    (d / "FROZEN_AT.txt").write_text(datetime.now().isoformat(timespec="seconds") + "\n", encoding="utf-8")
    print(f"frozen {len(list((d / 'episodes').glob('ep*.md')))} episodes into draft-1/")


def cmd_assemble(run: Path):
    header_p = run / "script-header.md"
    eps = sorted((run / "episodes").glob("ep*.md"))
    if not header_p.exists():
        die("script-header.md missing (title, genre, logline, main characters)")
    header = header_p.read_text(encoding="utf-8").strip()
    body = "\n\n---\n\n".join([header] + [p.read_text(encoding="utf-8").strip() for p in eps]) + "\n"
    (run / "final script.md").write_text(body, encoding="utf-8")
    res = subprocess.run([sys.executable, "-B", "-I", str(ROOT / "tools/gate.py"), "check", str(run), "--gate", "script"],
                         capture_output=True, text=True, encoding="utf-8")
    first = res.stdout.strip().splitlines()[0] if res.stdout.strip() else "CLOSED · no output"
    title = re.sub(r"^#\s*", "", header.splitlines()[0]).strip() or run.name
    slug = re.sub(r"[^A-Za-z0-9]+", "-", title).strip("-") or run.name
    (run / "export").mkdir(exist_ok=True)
    meta = f"> QC gate: {first}\n\n"
    (run / "export" / f"{slug}-Full-Script.md").write_text(meta + body, encoding="utf-8")
    print(f"assembled {len(eps)} episodes · export/{slug}-Full-Script.md · {first}")


def main(a):
    if len(a) < 3:
        die(__doc__, 2)
    run = Path(a[2]).resolve()
    if a[1] == "seal" and len(a) == 5:
        cmd_seal(run, a[3], Path(a[4]))
    elif a[1] == "check" and len(a) == 5 and a[3] == "--gate" and a[4] in FAMILY:
        cmd_check(run, a[4])
    elif a[1] == "carry":
        cmd_carry(run)
    elif a[1] == "revalidate":
        cmd_revalidate(run)
    elif a[1] == "runtime":
        cmd_runtime(run)
    elif a[1] == "freeze":
        cmd_freeze(run)
    elif a[1] == "assemble":
        cmd_assemble(run)
    else:
        die(__doc__, 2)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv)
