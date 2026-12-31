"""Gate / bookkeeping tool for the shared workflow (genre-neutral).

  python -B -I tools/gate.py seal <run> <stage> <report.md>     stage: design-check | design-recheck | script-qc | script-recheck
  python -B -I tools/gate.py lint-report <run> <stage> <report.md> read-only: the seal's report checks on a draft (no seal written)
  python -B -I tools/gate.py check <run> --gate design|script [--json]   exit 0 open · 1 closed · 2 closed only by changes awaiting review
  python -B -I tools/gate.py changes <run> --gate design|script  inputs changed after their last approval, as hunks for the checker
  python -B -I tools/gate.py decide <run> --codes R2 --question "…" --quote "<owner's words>" --transcript <session.jsonl>
                                    [--set target_minutes=30-40 | --set accepted_minutes=43.3] [--override]
  python -B -I tools/gate.py adopt <run> <key> <file>           keep a recovered approved version (sha must match a seal)
  python -B -I tools/gate.py carry <run>                        list items deferred ('kiểm ở bước sau'): design → script QC, script → storyboard/video
  python -B -I tools/gate.py notes <run>                        Design QC's NOTE remarks for the episode writer (support, never open items)
  python -B -I tools/gate.py revalidate <run>                   read-only: today's report rules on every sealed report
  python -B -I tools/gate.py runtime <run>                      measure episodes, overwrite 'Est. Runtime', write runtime.md
  python -B -I tools/gate.py intent <run>                       the writer's Scene Intent ('> SCENE INTENT:', '> HIDDEN FROM VIEWER:') by scene
  python -B -I tools/gate.py freeze <run>                       copy current script + design into draft-1/ (once); draft-1/viewer/
                                                                = the episodes as a first-time viewer gets them (no notes)
  python -B -I tools/gate.py assemble <run>                     final script.md + export/<Title>-Full-Script.md, and handover.json
                                                                (hashes the video side checks) only when both gates are open

Scene Intent lines (P3, 15/12/2026) stand in the scenes of the episodes. They are never evidence of what is on screen and never
count as runtime.

r023: every seal records the inputs it judged (IDEA, intake, run.json target/DNA, design, episodes, header) and keeps a
snapshot. An input changed after its last approval keeps every gate that depends on it closed until a checker reviews
the changed hunks (table 'Thay đổi'); closings must match what the gate can see (S4); owner decisions come from the
owner's own words in a transcript (S5); a hand-off criterion changes only with a decision (S6).

What a gate proves: order, provenance (report unchanged since seal, inputs unchanged since approval or reviewed),
that the sealed findings table has no open item and uses only allowed statuses, and (script gate) that every design
item deferred to the script QC has a row under its own code closed by 'đã kiểm'/'đã sửa' that cites an episode of the
original item and quotes that script verbatim. It does NOT prove quality, nor that the answer meets the test's criterion.
"""
import difflib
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
import estimate_runtime as er  # noqa: E402  (short-drama/scripts/estimate_runtime.py + split_intent)
import mechanics  # noqa: E402
import dna  # noqa: E402
import portfolio  # noqa: E402

OPEN = {"phải sửa", "cần xác minh"}
ALLOWED_FIRST = {"phải sửa", "cần xác minh", "kiểm ở bước sau", "lựa chọn sáng tạo"}
ALLOWED_RECHECK = ALLOWED_FIRST | {"đã sửa", "đã kiểm"}
DEFER = re.compile(r"để sau|non-blocking|follow-up|polish|theo dõi|tracking|suggestion|defer", re.I)
VERDICTS = {"Đạt", "Sửa cục bộ", "Sửa cấu trúc", "Chưa đủ dữ liệu"}
FAMILY = {"design": ["design-check", "design-recheck"], "script": ["script-qc", "script-recheck"]}
DESIGN_FILES = ["01-story-design.md", "characters.md", "02-episode-plan.md", "mechanics.md"]   # mechanics.md only when it exists
# r023 (S1–S7)
RULES = 2                                          # rule set written into every new seal
INPUT_FILES = ["input.md", "00-intake.md"]         # IDEA and intake: judged by the design family
SCRIPT_DIRS = ("episodes/", "performance/")      # performance/: films sealed before 15/12/2026 still hold files there
SCRIPT_EXTRA = ["script-header.md"]                # title/logline of the export: judged by the script family
PSEUDO_TARGET, PSEUDO_DNA = "run.json#target", "run.json#dna"
OWNER_DECIDED = "chủ dự án quyết"
ALLOWED_RECHECK = ALLOWED_RECHECK | {OWNER_DECIDED}
NOTED = "ghi nhận"          # script stages only: seen, changes nothing for the viewer or the shoot, opens no fix round
FIRST_STAGES = {"design-check", "script-qc"}
DECISION_SET = {"target_minutes": r"\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?", "accepted_minutes": r"\d+(?:\.\d+)?"}
GENERIC_YES = {"ok", "oke", "okay", "yes", "tiếp", "được", "đồng ý", "ừ", "duyệt", "chấp nhận", "làm đi", "go"}
DREF = re.compile(r"quyết định\s*:\s*\**\s*(D\d+)", re.I)
REVIEW_COLS = ["Thay đổi", "File", "Nội dung đổi", "Tác động", "Kết luận", "Bằng chứng", "Mã"]
REVIEW_VERDICTS = ("không ảnh hưởng", "đạt", "lỗi")
IMPACT_REF = re.compile(r"\b(?:Ep\s*\d+|C\d+|[KPORG]\d+)\b")
EXIT_PENDING = 2                                   # check: closed only because changes wait for the checker's review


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


# ---- r023 S1: dependency ledger. A seal records every input it judged; inputs are files of the run plus two
# "pseudo-files" cut from run.json (the target the plan/runtime is judged against, and the genre/DNA it was judged by).
def pseudo_values(run: Path):
    p = run / "run.json"
    if not p.exists():
        return {}
    rj = json.loads(p.read_text(encoding="utf-8"))
    target = f"target_minutes: {rj.get('target_minutes', '')}\naccepted_minutes: {rj.get('accepted_minutes', '')}\n"
    dna = f"genre: {rj.get('genre', '')}\n" + "".join(f"{k}: {(v or {}).get('sha256', '')}\n"
                                                      for k, v in sorted(rj.get("dna_files", {}).items()))
    # 05/12/2026 multi-DNA: the other roles are part of what a seal judged; absent in one-DNA runs, so their hash is unchanged
    for r in rj.get("dna_roles", []):
        dna += f"role: {r.get('id', '')} {r.get('role', '')}\n" + "".join(
            f"  {k}: {(v or {}).get('sha256', '')}\n" for k, v in sorted(r.get("files", {}).items()))
    return {PSEUDO_TARGET: target, PSEUDO_DNA: dna}


def owner(key: str):
    """The family whose own check judges this input in full (the other family may only review changes to it)."""
    return "script" if key.startswith(SCRIPT_DIRS) or key in SCRIPT_EXTRA else "design"


def current_bytes(run: Path, key: str):
    pv = pseudo_values(run)
    if key in pv:
        return pv[key].encode("utf-8")
    p = run / key
    return p.read_bytes() if p.exists() else None


def tracked(run: Path, family: str):
    keys = [f for f in INPUT_FILES + DESIGN_FILES if (run / f).exists()] + list(pseudo_values(run))
    if family == "script":
        keys += [d + f.name for d in SCRIPT_DIRS for f in sorted((run / d).glob("ep*.md"))]
        keys += [f for f in SCRIPT_EXTRA if (run / f).exists()]
    return {k: hashlib.sha256(current_bytes(run, k)).hexdigest() for k in keys}


def esc(key: str):
    return key.replace("/", "__")


def snap_store(run: Path, name: str, keys):
    d = run / ".gate" / "snap" / name
    d.mkdir(parents=True, exist_ok=True)
    for k in keys:
        b = current_bytes(run, k)
        if b is not None:
            (d / esc(k)).write_bytes(b)


def find_text(run: Path, key: str, digest: str):
    """The text of `key` whose sha256 is `digest`: the current file, a seal/decision/adopted snapshot, or a frozen copy."""
    cands = [current_bytes(run, key)]
    snap = run / ".gate" / "snap"
    if snap.exists():
        cands += [p.read_bytes() for p in sorted(snap.glob(f"*/{esc(key)}"))]
    for base in ("draft-1", "backup-pre-design-fix"):
        if "#" not in key and (run / base / key).exists():
            cands.append((run / base / key).read_bytes())
    for b in cands:
        if b is not None and hashlib.sha256(b).hexdigest() == digest:
            return b.decode("utf-8", errors="replace")
    return None


WORD = re.compile(r"[\w'’-]+")


def hunks(key: str, old: str, new: str):
    """Changed line blocks between two versions, each with a content-stable id `<key>@<8 hex>` and the changed words."""
    a, b = old.splitlines(), new.splitlines()
    out = []
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == "equal":
            continue
        o, n = "\n".join(a[i1:i2]), "\n".join(b[j1:j2])
        ow, nw = WORD.findall(norm(o)), WORD.findall(norm(n))
        changed_new, changed_old = set(), set()
        for t, x1, x2, y1, y2 in difflib.SequenceMatcher(None, ow, nw, autojunk=False).get_opcodes():
            if t != "equal":
                changed_old.update(ow[x1:x2])
                changed_new.update(nw[y1:y2])
        hid = hashlib.sha1((key + "\0" + o + "\0" + n).encode("utf-8")).hexdigest()[:8]
        out.append({"id": f"{key}@{hid}", "key": key, "old": o, "new": n, "line": j1 + 1,
                    "changed_new": changed_new, "changed_old": changed_old})
    return out


def quotes(text: str):
    out = []
    for m in QUOTE.finditer(text):
        for frag in re.split(r"…|\.\.\.", m.group(1) or m.group(2)):
            f = norm(frag).strip(" .,;:!?'\"")
            if len(WORD.findall(f)) >= 3:
                out.append(f)
    return out


def quote_in_hunk(q: str, h):
    """A quote shows the change itself: it is found in the new text and contains a changed word. For a deletion — whole
    lines, or words cut from a surviving line, so no new word changed — it is found in the old text instead.
    Table pipes are ignored on both sides (r042): a quote in a report's table cell cannot carry '|', so a change that is only
    a number alone in a cell ('| 26 |' → '| 27 |') is quoted across its cells without them."""
    side, changed = (h["new"], h["changed_new"]) if h["new"].strip() and h["changed_new"] else (h["old"], h["changed_old"])
    unpipe = lambda t: norm(t.replace("|", " "))
    return unpipe(q) in unpipe(side) and bool(set(WORD.findall(q)) & changed)


def load_decisions(run: Path):
    p = run / ".gate" / "decisions.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else []


def approvals(run: Path, seals=None):
    """key -> (sha, by): the version of each input that a check approved last. A family's first check (and its first
    recheck, which closes its own fix round) approves the inputs it owns; every other change is approved only by review
    rows that judged it (stored at seal time as 'approved'). Seals made before r023 approve the inputs their family owns."""
    ap = {}
    for s in (load_seals(run) if seals is None else seals):
        if "approved" in s:
            for k, v in s["approved"].items():
                ap[k] = (v, s["report"])
        else:
            for k, v in s.get("tracked", {}).items():
                if owner(k) == s["family"]:
                    ap[k] = (v, s["report"])
    for d in load_decisions(run):
        for k, ch in d.get("changes", {}).items():
            ap.setdefault(k, (ch["from"], f"trước quyết định {d['id']}"))
    return ap


def pending(run: Path, fam: str, seals=None):
    """Hunks of every input of `fam` that changed after its last approval; problems when the approved text is lost."""
    ap, out, problems = approvals(run, seals), [], []
    for k, v in tracked(run, fam).items():
        a = ap.get(k)
        if a is None or a[0] == v or k in SCRIPT_EXTRA:     # P4: no viewer sees the export header; r041 paid two rechecks for it
            continue
        old = find_text(run, k, a[0])
        if old is None:
            problems.append(f"{k}: không còn bản đã duyệt (sha {a[0][:8]}, {a[1]}) để so thay đổi; "
                            "khôi phục bằng `gate.py adopt` (kiểm mã băm), không tự đóng")
            continue
        out += [h for h in hunks(k, old, current_bytes(run, k).decode("utf-8", errors="replace")) if not tool_line_only(h)]
    return out, problems


def tool_line_only(h):
    """`gate.py runtime` rewrites each episode's 'Est. Runtime:' line; that line alone is not a change of the story."""
    lines = [l for l in (h["old"] + "\n" + h["new"]).splitlines() if l.strip()]
    return bool(lines) and all(re.match(r"^Est\. Runtime:", l) for l in lines)


def segment(text: str, label: str):
    """Text after 'Trước:' (up to 'Sau:') or after 'Sau:' (up to 'Tác dụng phụ'); also 'Bản trước:' / 'Bản sau:'."""
    if label == "Trước":
        m = re.search(r"trước\s*:(.*?)(?=(?:bản\s+)?\bsau\s*:|$)", text, re.I | re.S)
    else:
        m = re.search(r"(?<![\w])(?:bản\s+)?sau\s*:(.*?)(?=tác dụng phụ|$)", text, re.I | re.S)
    return m.group(1) if m else ""


def review_rows(text: str, table, all_hunks):
    """r023 S2: the change-review table (key column 'Thay đổi'). A row covers the hunks it lists only when it says what the
    change touches (Ep/C/K/P/O/R/G ref), gives a verdict, quotes the changed words, and points 'lỗi' to an open code.
    A 'đã sửa' row whose 'Sau:' quote shows the changed words covers that hunk too. Returns (covered ids, problems)."""
    by_id = {h["id"]: h for h in all_hunks}
    covered, problems = set(), []
    _, rows = find_table(text, REVIEW_COLS[0])
    open_codes = {r["code"] for r in table if r["status"] in OPEN}
    for n, r in enumerate(rows or [], 1):
        ids = re.findall(r"[\w.#/-]+@[0-9a-f]{8}", r.get("Thay đổi", ""))
        label = f"bảng thay đổi dòng {n}"
        if not ids:
            problems.append(f"{label}: không ghi mã đoạn đổi (<file>@<8 hex>)")
            continue
        hs = [by_id[i] for i in ids if i in by_id]
        unknown = [i for i in ids if i not in by_id]
        verdict = word(r.get("Kết luận", ""), REVIEW_VERDICTS)
        why = []
        if not hs:
            why.append(f"mã đoạn {', '.join(unknown)} không khớp thay đổi đang chờ (đoạn đã đổi tiếp, đã được duyệt, hoặc ghi sai)")
        if not verdict:
            why.append("ô 'Kết luận' không phải 'không ảnh hưởng' / 'đạt' / 'lỗi'")
        if not IMPACT_REF.search(r.get("Tác động", "")):
            why.append("ô 'Tác động' không nêu thay đổi chạm vào đâu (EpN, cụm C#, cam kết K#/P#, mã O#/R#, G#)")
        qs = quotes(r.get("Bằng chứng", "") + " " + r.get("Nội dung đổi", ""))
        if hs and not any(quote_in_hunk(q, h) for q in qs for h in hs):
            why.append("không trích nguyên văn (≥ 3 từ, trong ngoặc kép) phần chữ đã đổi của đoạn")
        if verdict == "lỗi" and not set(re.findall(r"\b[OR]\d+\b", r.get("Mã", ""))) & open_codes:
            why.append("kết luận 'lỗi' mà ô 'Mã' không trỏ tới mục 'phải sửa'/'cần xác minh' trong bảng phát hiện")
        if why:
            problems.append(f"{label} ({', '.join(ids)}): " + "; ".join(why))
            continue
        covered.update(h["id"] for h in hs)
        if unknown:
            problems.append(f"{label}: mã đoạn {', '.join(unknown)} không khớp thay đổi đang chờ")
    for r in table:
        if r["status"] == "đã sửa":
            for q in quotes(segment(r["finding"] + " " + r["fix"], "Sau")):
                covered.update(h["id"] for h in all_hunks if quote_in_hunk(q, h))
    return covered, problems


def blueprint(text):
    """The `## STORY BLUEPRINT` block of a design (DNA V2 films), whitespace aside; None for every film made without one."""
    m = re.search(r"(?ims)^##\s*STORY BLUEPRINT\b.*?(?=^## |^---\s*$|\Z)", text or "")
    return re.sub(r"\s+", " ", m.group(0)).strip() if m else None


def has_blueprint(run: Path):
    p = run / DESIGN_FILES[0]
    return p.exists() and blueprint(p.read_text(encoding="utf-8")) is not None


def blueprint_reasons(run: Path):
    """A6: the film is judged against the Blueprint that Design QC passed. Once episodes exist, a block that differs from that
    version closes the gates, whoever approved the edit, until an owner decision on a finding that named the Blueprint."""
    key = DESIGN_FILES[0]
    if not any((run / "episodes").glob("ep*.md")):
        return []
    passed = [s["approved"][key] for s in load_seals(run)
              if s["family"] == "design" and s.get("verdict") == "Đạt" and key in s.get("approved", {})]
    if not passed:
        return []
    old = find_text(run, key, passed[-1])
    if old is None:
        return [f"Blueprint: không còn bản {key} mà kiểm thiết kế đã duyệt để đối chiếu"]
    want = blueprint(old)
    now = blueprint((current_bytes(run, key) or b"").decode("utf-8", errors="replace"))
    if want is None or want == now:
        return []
    named = {r["code"] for s in load_seals(run) for r in s["rows"] if re.search(r"Blueprint\s*:", r["finding"] + " " + r["fix"])}
    if any(named & set(d["codes"]) and decision_problem(run, d) is None for d in load_decisions(run)):
        return []
    return ["Blueprint: khối `## STORY BLUEPRINT` khác bản kiểm thiết kế đã duyệt mà không có quyết định của chủ dự án; "
            "trả lại bản đã duyệt, hoặc hỏi chủ dự án (STATUS_AND_GATES §6)"]


def required_first_lines(run: Path, stage="design-check"):
    lines = [(ROOT / "workflow/qc/GENERAL_QC.md").read_text(encoding="utf-8").splitlines()[0].strip()]
    rj = run_json(run)
    for key, f in rj.get("dna_files", {}).items():
        if key in ("dna", "qc_standard"):
            lines.append(f["first_line"])
    if stage.startswith("script") and has_blueprint(run):      # DNA V2: from step 5 only the main DNA is loaded
        return lines
    for r in rj.get("dna_roles", []):          # a co-dominant DNA is read in full by both checkers (tools/dna.py)
        if r.get("role") == "co-dominant":
            lines += [f["first_line"] for key, f in r.get("files", {}).items()
                      if key in ("dna", "qc_standard") and f.get("first_line")]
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
    # r039: a list after one "Ep" ("Ep9, 11, 13, 15") names every listed episode, not only the first
    for a, b, more in re.findall(r"\bEp\s*0*(\d+)(?:\s*[–-]\s*(?:Ep\s*)?0*(\d+))?((?:\s*,\s*0*\d+(?!\d)(?![:.]\d|\s*(?:%|s\b|sec|min|phút|giây|cảnh|lượt|câu|dòng|từ|lần|người)))*)",
                                 text, re.I):
        lo, hi = int(a), int(b) if b else int(a)
        out.update(range(lo, hi + 1) if 0 <= hi - lo <= 30 else [lo])
        out.update(int(n) for n in re.findall(r"\d+", more))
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
    items = bind_criteria(run, "design", [r for r in latest.values() if r["status"] == "kiểm ở bước sau"])   # S6
    items.sort(key=lambda r: int(re.sub(r"\D", "", r["code"]) or 0))
    return items, problems


def cmd_notes(run: Path):
    """What Design QC saw but did not ask to change (card 03 NOTE), for the writer. Support, not findings: no answer is due,
    and the checker's own reason for letting a point pass stays in its report. The wording is the first one: a recheck only
    repeats the code in brief ("không bị chạm")."""
    latest, first = {}, {}
    for s in [s for s in load_seals(run) if s["family"] == "design"]:
        for r in fresh_rows(run, s) or s["rows"]:
            latest[r["code"]] = r["status"]
            if r["status"] == "lựa chọn sáng tạo" and r.get("finding"):
                first.setdefault(r["code"], r)
    rows = [r for code, r in first.items() if latest[code] == "lựa chọn sáng tạo"]
    if not rows:
        return print("Không có nhận xét nào của kiểm thiết kế cho người viết.")
    print("# Nhận xét của kiểm thiết kế cho người viết (thông tin hỗ trợ, không phải lỗi phải sửa; không phải trả lời mã nào)\n")
    for r in rows:
        print(f"- {r['code']} · {r.get('where', '')}: " + re.sub(r"^\W*NOTE\W*", "", r["finding"]))


def handoffs(run: Path):
    """Script-family items whose latest status is 'kiểm ở bước sau': handed to storyboard/render/video, kept by code."""
    latest = {}
    for s in [s for s in load_seals(run) if s["family"] == "script"]:
        rows = fresh_rows(run, s)
        for r in (rows if rows is not None else s["rows"]):
            latest[r["code"]] = dict(r, report=s["report"])
    out = bind_criteria(run, "script", [r for r in latest.values() if r["status"] == "kiểm ở bước sau"])   # S6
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
                pages.append(norm(er.split_intent(p.read_text(encoding="utf-8"))[0]))   # a note is not on screen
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
        s, r = answers[-1]      # r039: the latest answer counts; a sealed report cannot be edited, a later one supersedes it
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
    for fl in required_first_lines(run, stage):
        if fl not in text:
            problems.append(f"report does not quote standard first line: '{fl[:70]}…'")
    for k in ("STANDARD-FILES", "READ-COVERAGE", "VERDICT", "REQUIRED-OPEN", "BLOCKING"):
        if k not in gate:
            problems.append(f"Gate block lacks {k}")
    design = stage.startswith("design")
    allowed = (ALLOWED_RECHECK if stage.endswith("recheck") else ALLOWED_FIRST) | (set() if design else {NOTED})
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
    if design:       # P3: in a script report the form of a finding is not checked beyond what carries its meaning
        problems += logic_fix_problems(table)
    decs = {d["id"]: d for d in load_decisions(run)}
    for row in table:
        if row["status"] == OWNER_DECIDED:
            why = decision_ref_problem(row, decs)
            if why:
                problems.append(f"{row['code']}: '{OWNER_DECIDED}' {why}")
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
            if design and not re.search(r"Tác dụng phụ\s*:", row["fix"], re.I):
                problems.append(f"{row['code']}: 'phải sửa' without 'Tác dụng phụ:' in 'Xử lý / căn cứ'")
        # 06/12/2026 (idea015 R9 class): what the checker itself names as unmet is a defect, not taste (STATUS_AND_GATES §1)
        elif row["status"] in ("lựa chọn sáng tạo", NOTED) and re.search(r"\bHụt\s*:", row["finding"], re.I):
            problems.append(f"{row['code']}: '{row['status']}' while the finding names 'Hụt:' — an unmet promise is "
                            "'phải sửa' (STATUS_AND_GATES §1)")
    table_pos = re.search(r"^\s*\|\s*Mã\s*\|\s*Lớp\s*\|", text, re.M).start()
    if stage == "script-qc":
        # P3: the promise map, ledger, weak moments and reversal tables are the design check's; the script QC judges the
        # written scenes. The one section it cannot do without is the first-time-viewer pass.
        if heading_pos(text, "Người xem lần đầu") is None and new_script_qc(run):
            problems.append("no '## Người xem lần đầu' section (card 07 reading step 0)")
        problems += reader_problems(run, text, table)
    elif not stage.endswith("recheck"):
        # A5 16/12/2026: the three gates of card 03 replace the promise map; reports sealed before keep theirs
        hp = heading_pos(text, "Ba cổng")
        hp = heading_pos(text, "Bản đồ lời hứa") if hp is None else hp
        if hp is None or hp > table_pos:
            problems.append("no '## Ba cổng' heading before the findings table (card 03)")
        problems += aux_problems(text, table, stage)
    elif design and any(r["status"] == "đã sửa" for r in table) and heading_pos(text, "Kiểm làm mềm") is None:
        problems.append("recheck has 'đã sửa' rows but no '## Kiểm làm mềm' section (STATUS_AND_GATES §4)")
    if design and heading_pos(text, "Ba cổng") is not None:
        problems += routing_problems(run, text, table)
    if not design and has_blueprint(run):
        problems += script_source_problems(run, stage, text, table)
    prefix = "O" if stage.startswith("design") else "R"
    mentioned = set(re.findall(rf"\b{prefix}\d+\b", text))
    in_table = {r["code"] for r in table}
    missing = sorted(mentioned - in_table, key=lambda c: int(c[1:]))
    if missing:
        problems.append(f"codes mentioned but not in findings table: {', '.join(missing)}")
    return problems, gate, table


GATE_LINE = re.compile(r"^\W*GATE\s*([123])\b[^|\n]*?\b(PASS|FAIL)\b", re.M)


def routing_problems(run: Path, text: str, table):
    """Card 03 "Ba cổng": an open finding says which gate it fails and who must change it, and the gate lines agree with the
    table. Only an IDEA line that is really in input.md can send a fault back to the owner."""
    problems, failed = [], set()
    idea = norm((run / "input.md").read_text(encoding="utf-8")) if (run / "input.md").exists() else ""
    for row in table:
        if row["status"] not in OPEN:
            continue
        g = re.search(r"GATE\s*=\s*([123](?:\s*,\s*[123])*)", row["finding"])
        src = re.search(r"SOURCE\s*=\s*(IDEA|DESIGN)\b", row["finding"])
        if not g or not src:
            problems.append(f"{row['code']}: mục mở phải ghi `GATE=1|2|3` và `SOURCE=IDEA|DESIGN` ở ô phát hiện")
            continue
        failed.update(re.findall(r"[123]", g.group(1)))
        if src.group(1) == "IDEA":
            if row["status"] != "cần xác minh":
                problems.append(f"{row['code']}: SOURCE=IDEA phải là 'cần xác minh' (chủ dự án quyết, không giao Story Design)")
            if not any(q in idea for q in quotes(row["finding"])):
                problems.append(f"{row['code']}: SOURCE=IDEA không trích nguyên văn câu nào của input.md (≥ 3 từ, ngoặc kép)")
    verdicts = dict(GATE_LINE.findall(text))
    for n in "123":
        if n not in verdicts:
            problems.append(f"`## Ba cổng` thiếu dòng kết luận GATE {n}: PASS hoặc FAIL")
        elif (verdicts[n] == "FAIL") != (n in failed):
            problems.append(f"GATE {n} ghi {verdicts[n]} nhưng bảng phát hiện {'có' if n in failed else 'không có'} mục mở của cổng đó")
    return problems


def script_source_problems(run: Path, stage, text: str, table):
    """Card 07: an open finding says where it was made; what only the owner may change is never handed to the script writer.
    The report carries the fingerprint of the script it judged (a recheck may say it did not change)."""
    problems = []
    idea = norm((run / "input.md").read_text(encoding="utf-8")) if (run / "input.md").exists() else ""
    for row in (r for r in table if r["status"] in OPEN):
        m = re.search(r"SOURCE\s*=\s*(WRITER|DESIGN|IDEA)\b", row["finding"])
        if not m:
            problems.append(f"{row['code']}: mục mở phải ghi `SOURCE=WRITER|DESIGN|IDEA` ở ô phát hiện (thẻ 07)")
            continue
        owners = m.group(1) == "IDEA" or (m.group(1) == "DESIGN" and re.search(r"Blueprint\s*:", row["finding"]))
        if owners and row["status"] != "cần xác minh":
            problems.append(f"{row['code']}: lỗi ở điều IDEA khóa hay khối Blueprint phải là 'cần xác minh' (chủ dự án quyết)")
        if m.group(1) == "IDEA" and not any(q in idea for q in quotes(row["finding"])):
            problems.append(f"{row['code']}: SOURCE=IDEA không trích nguyên văn câu nào của input.md (≥ 3 từ, ngoặc kép)")
    mine, same = portfolio.script_dims(text)
    if len(mine) < len(portfolio.DIMS) and not (same and stage.endswith("recheck")):
        problems.append("`## Dấu vân tay từ kịch bản` thiếu hoặc không đủ bảy dòng (kiểm lại: hoặc `Không đổi sau khi sửa.`)")
    return problems


def reader_problems(run: Path, text: str, table):
    """Card 07 reading step 7 (24/12/2026): every finding of the two fresh readers gets an answer, and one is refused only
    with the line of the script that answers it. Says nothing about whether the answer is right."""
    codes = [c for p in sorted((run / "qc").glob("reader-?.md"))
             for c in re.findall(r"^\s*\|\s*\**([AB]\d+)\**\s*\|", p.read_text(encoding="utf-8"), re.M)]
    if not codes:
        return []
    pos = heading_pos(text, "Đối chiếu người đọc")
    if pos is None:
        return ["no '## Đối chiếu người đọc' section (card 07 reading step 7)"]
    section = re.split(r"^#+ ", text[pos:].split("\n", 1)[-1], maxsplit=1, flags=re.M)[0]
    rows = {m.group(1): m.group(2) for m in re.finditer(r"^\s*\|\s*\**([AB]\d+)\**\s*\|(.*)$", section, re.M)}
    script = norm("\n".join(p.read_text(encoding="utf-8") for p in sorted((run / "draft-1" / "viewer").glob("ep*.md"))))
    known, problems = {r["code"] for r in table}, []
    for c in codes:
        verdict = rows.get(c, "").split("|")[0]
        if c not in rows:
            problems.append(f"{c}: phát hiện của người đọc chưa được trả lời ở '## Đối chiếu người đọc'")
        elif re.search(r"\bbác\b", verdict):
            if not any(q in script for q in quotes(rows[c])):
                problems.append(f"{c}: 'bác' mà không trích nguyên văn câu nào của kịch bản (≥ 3 từ, ngoặc kép)")
        elif not re.search(r"trùng|thêm", verdict) or not set(re.findall(r"\b[RO]\d+\b", verdict)) & known:
            problems.append(f"{c}: kết luận phải là 'trùng R#', 'thêm R#' (mã có trong bảng phát hiện) hoặc 'bác'")
    return problems


def new_script_qc(run: Path):
    """Runs frozen with draft-1/viewer/ (P3): their script QC starts with the viewer pass."""
    return (run / "draft-1" / "viewer").is_dir()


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
    cur = tracked(run, fam)
    prev = approvals(run, seals)
    hs, _ = pending(run, fam, seals)
    covered, rproblems = review_rows(report.read_text(encoding="utf-8"), table or [], hs)
    first_recheck = stage.endswith("recheck") and not any(s["family"] == fam and s["stage"].endswith("recheck") for s in seals)
    own_full = stage in FIRST_STAGES or first_recheck      # the family's full check, or the recheck of its own fix round
    by_key = {}
    for h in hs:
        by_key.setdefault(h["key"], []).append(h["id"])
    approved = {}
    for k, v in cur.items():
        a = prev.get(k)
        if a and a[0] == v:
            approved[k] = v
        elif owner(k) == fam and (own_full or a is None):
            approved[k] = v
        elif a is not None and k in by_key and all(i in covered for i in by_key[k]):
            approved[k] = v
    idx = len(seals)
    snap_store(run, str(idx), cur)
    seals.append({
        "stage": stage, "family": fam, "report": str(report.relative_to(run)).replace("\\", "/"),
        "report_sha256": sha(report), "tracked": cur, "rules": RULES, "approved": approved, "snap": str(idx),
        "review_problems": rproblems,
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
    left = [i for i in (h["id"] for h in hs) if i not in covered]
    if hs:
        print(f"  thay đổi được đánh giá: {len(hs) - len(left)}/{len(hs)} đoạn" + (f"; còn chờ: {', '.join(left[:8])}" if left else ""))
    for p in rproblems:
        print("  thay đổi chưa duyệt:", p)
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


def decision_ref_problem(row, decs):
    refs = DREF.findall(row.get("finding", "") + " " + row.get("fix", ""))
    if not refs:
        return "không trỏ tới quyết định của chủ dự án ('quyết định: D#')"
    bad = [r for r in refs if r not in decs]
    if bad:
        return f"trỏ tới {', '.join(bad)} không có trong .gate/decisions.json"
    if not any(row["code"] in decs[r]["codes"] for r in refs):
        return f"{', '.join(refs)} không nói về mã {row['code']}"
    return None


def human_messages(path: Path):
    """(line no, uuid, timestamp, text) of messages the person typed: origin 'human', not a tool result, not a subagent,
    not a runner prompt. System reminders inside a message are dropped."""
    out = []
    for n, line in enumerate(path.read_text(encoding="utf-8", errors="replace").splitlines(), 1):
        try:
            ev = json.loads(line)
        except json.JSONDecodeError:
            continue
        if ev.get("type") != "user" or "toolUseResult" in ev or ev.get("isSidechain") or ev.get("isMeta"):
            continue
        if (ev.get("origin") or {}).get("kind") != "human":
            continue
        c = ev.get("message", {}).get("content")
        text = c if isinstance(c, str) else " ".join(b.get("text", "") for b in (c or []) if isinstance(b, dict)
                                                       and b.get("type") == "text")
        text = re.sub(r"<system-reminder>.*?</system-reminder>", " ", text, flags=re.S)
        if text.strip() and not text.lstrip().startswith("[RUNNER"):
            out.append((n, ev.get("uuid"), ev.get("timestamp"), text))
    return out


def transcript_problem(p: Path, run: Path):
    """A decision's source must be a Claude Code session log under ~/.claude/projects (runner agents cannot write there:
    Claude Code refuses it and run.py denies it), not a file in the workflow or run folder. None if ok."""
    home = (Path.home() / ".claude" / "projects").resolve()
    tp = p.resolve()
    if home not in tp.parents or ROOT.resolve() in tp.parents or run.resolve() in tp.parents:
        return f"transcript {p} không phải bản ghi phiên Claude Code dưới {home}"
    if not tp.exists():
        return f"transcript {p} không còn"
    return None


def decision_problem(run: Path, d):
    """The owner's words are still where the decision says (same transcript line, same message id, same quote)."""
    p = Path(d.get("transcript", ""))
    why = transcript_problem(p, run)    # also for an entry written into decisions.json by hand, not by `decide`
    if why:
        return f"{d['id']}: {why}"
    for n, uid, _, text in human_messages(p):
        if n == d.get("line") and uid == d.get("uuid") and norm(d["quote"]) in norm(text):
            return None
    return f"{d['id']}: không còn thấy câu \"{d['quote']}\" ở tin nhắn của người dùng (dòng {d.get('line')}) trong transcript"


def scope_keys(r_open, r_close, tracked_close, fam):
    where = " ".join(r_open.get(x, "") for x in ("where", "finding")) + " " + r_close.get("where", "")
    eps = ep_refs(where)
    ks = [f"{d}ep{n:02d}.md" for n in sorted(eps) for d in SCRIPT_DIRS if f"{d}ep{n:02d}.md" in tracked_close]
    # r041 10/12/2026: a tracked file the item names by path (script-header.md) is in scope too (before: an item about
    # the header that cited episodes as evidence was judged only on those episodes, so its fix could never close).
    # Only widens an episode scope; an item naming no episode keeps the wider fallback below.
    if ks:
        ks += [k for k in tracked_close if "#" not in k and not k.startswith(SCRIPT_DIRS) and k in where]
    if ks:
        return ks
    if fam == "design":
        return [k for k in tracked_close if owner(k) == "design" and "#" not in k] or list(tracked_close)
    return list(tracked_close)


def close_problem(run: Path, s_open, r_open, s_close, r_close, fam, decs):
    """r023 S4/S5: the closing row must match what the gate can see. 'đã sửa': a file in the item's scope changed between
    the two seals, and (new seals) 'Trước:' quotes the old text, 'Sau:' quotes the new text, 'Tác dụng phụ:' is weighed.
    'đã kiểm' on a 'cần xác minh': a verbatim quote from the item's scope. 'chủ dự án quyết': a verified owner decision
    about this code ('phải sửa' only when the owner explicitly overrode it). None when the closing is supported."""
    st, text = r_close["status"], r_close.get("finding", "") + " " + r_close.get("fix", "")
    t_open, t_close = s_open.get("tracked", {}), s_close.get("tracked", {})
    if st == OWNER_DECIDED:
        why = decision_ref_problem(r_close, decs)
        if why:
            return why
        ds = [decs[x] for x in DREF.findall(text) if x in decs and r_close["code"] in decs[x]["codes"]]
        if r_open["status"] == "phải sửa" and not any(d.get("override") for d in ds):
            return "quyết định không ghi rõ chủ dự án bỏ qua lỗi 'phải sửa' này (decide --override)"
        bad = [w for w in (decision_problem(run, d) for d in ds) if w]
        return "; ".join(bad) or None
    keys = scope_keys(r_open, r_close, t_close, fam)
    if st == "đã sửa":
        changed = [k for k in keys if t_open.get(k) != t_close.get(k)]
        if not changed:
            return (f"không file nào trong phạm vi của mục ({', '.join(keys[:4])}{'…' if len(keys) > 4 else ''}) đổi giữa "
                    f"{s_open['report']} và {s_close['report']}: mã băm đổi mới chứng minh đã sửa file, ở đây không có")
        if s_close.get("rules", 1) < RULES:
            return None
        olds = [find_text(run, k, t_open[k]) for k in changed if k in t_open]
        news = [find_text(run, k, t_close[k]) for k in changed]
        why = []
        if not any(q in norm(t) for q in quotes(segment(text, "Trước")) for t in olds if t):
            why.append("'Trước:' không trích nguyên văn (≥ 3 từ) chỗ lỗi ở bản trước sửa")
        if not any(q in norm(t) for q in quotes(segment(text, "Sau")) for t in news if t):
            why.append("'Sau:' không trích nguyên văn (≥ 3 từ) kết quả ở bản sau sửa")
        if not re.search(r"Tác dụng phụ\s*:", text, re.I):
            why.append("thiếu 'Tác dụng phụ:'")
        return "; ".join(why) or None
    if st == "đã kiểm" and r_open["status"] == "cần xác minh":
        texts = [find_text(run, k, t_close[k]) for k in keys if k in t_close]
        if not any(q in norm(t) for q in quotes(text) for t in texts if t):
            return ("không có bằng chứng xác minh: trích nguyên văn (≥ 3 từ, ngoặc kép) từ tập/thiết kế trong phạm vi của "
                    f"mục; quyết định của chủ dự án thì ghi '{OWNER_DECIDED}' + 'quyết định: D#'")
    return None


def criterion(text: str):
    m = re.search(r"Tiêu chí[^:|]{0,10}:(.*?)(?=Vì sao|$)", text, re.I | re.S)
    return norm(m.group(1)).strip(" .;") if m else ""


def crit_key(c: str):
    """A criterion with case, markup, punctuation and spacing removed: only a change of words is a change."""
    return re.sub(r"[^\w]+", " ", norm(c)).strip()


def criteria(run: Path, fam: str):
    """r023 S6 (rev. 23/11): the binding criterion of each 'kiểm ở bước sau' item of a family. It is the criterion of the
    first seal that gave the item one, and stays binding whatever later reports write: a later wording is shown as an
    added note, never as a replacement (no similarity threshold). Only a later row that cites a valid owner decision
    (`decide`) about this code makes its criterion the binding one. A row that cites a decision which is missing, about
    other codes, or no longer verifiable is listed in 'bad' (the gate closes on it).
    Returns {code: {"crit", "src", "orig", "orig_src", "bad": [..]}}."""
    decs = {d["id"]: d for d in load_decisions(run)}
    out = {}
    for s in [s for s in load_seals(run) if s["family"] == fam]:
        rows = fresh_rows(run, s)
        for r in (rows if rows is not None else s["rows"]):
            c = criterion(r.get("fix", "")) if r["status"] == "kiểm ở bước sau" else ""
            if not c:
                continue
            b = out.get(r["code"])
            if b is None:
                out[r["code"]] = {"crit": c, "src": s["report"], "orig": c, "orig_src": s["report"], "bad": []}
                continue
            if crit_key(c) == crit_key(b["crit"]):
                continue
            refs = DREF.findall(r.get("finding", "") + " " + r.get("fix", ""))
            ok = [x for x in refs if x in decs and r["code"] in decs[x]["codes"] and not decision_problem(run, decs[x])]
            if ok:
                b.update(crit=c, src=f"{s['report']} theo quyết định {', '.join(ok)}")
            elif refs:
                b["bad"].append(f"{r['code']}: {s['report']} đổi tiêu chí và trỏ {', '.join(refs)}, nhưng đó không phải quyết "
                                f"định hợp lệ của chủ dự án về mã này")
    return out


def bind_criteria(run: Path, fam: str, items):
    """Put the binding criterion next to any item whose current wording differs from it (S6)."""
    cr = criteria(run, fam)
    for r in items:
        b = cr.get(r["code"])
        if not b:
            continue
        now = criterion(r.get("fix", ""))
        if crit_key(now) != crit_key(b["crit"]):     # first, so a cut-off display (export header) still shows it
            r["fix"] = (f"TIÊU CHÍ RÀNG BUỘC ({b['src']}): \"{b['crit']}\". Dòng mới nhất ghi (chỉ là diễn giải thêm, không "
                        f"thay hay nới tiêu chí ràng buộc): " + r.get("fix", ""))
        elif b["orig_src"] != b["src"]:
            r["fix"] = f"Tiêu chí đổi theo {b['src']} (tiêu chí gốc ở {b['orig_src']}: \"{b['orig']}\"): " + r.get("fix", "")
    return items


def check_state(run: Path, fam: str):
    """Everything `check` decides, as data. 'blocking' needs a fix or the owner; 'pending' only needs the checker's review
    of changed inputs (the runner routes it); open = neither."""
    seals = [s for s in load_seals(run) if s["family"] == fam]
    st = {"fam": fam, "blocking": [], "pending": [], "pending_hunks": [], "open_codes": [], "open_rows": {}, "hard": [],
          "line": "", "report": None, "decided": sorted({c for d in load_decisions(run) for c in d["codes"]})}
    if not seals:
        st["blocking"].append("chưa có báo cáo kiểm nào được niêm phong")
        return st
    last = seals[-1]
    st["report"] = last["report"]
    st["line"] = f"VERDICT {last['verdict']} · REQUIRED-OPEN {last['required_open']} · BLOCKING {last['blocking']}"
    rp = run / last["report"]
    if not rp.exists() or sha(rp) != last["report_sha256"]:
        st["hard"].append(f"báo cáo {last['report']} đã bị sửa hoặc mất sau niêm phong")
    hs, lost = pending(run, fam)
    st["hard"] += lost
    st["blocking"] += st["hard"]
    if hs:
        by = {}
        for h in hs:
            by.setdefault(h["key"], []).append(h["id"])
        for k, ids in by.items():
            st["pending"].append(f"QC đã cũ: {k} đổi sau lần duyệt cuối, chờ người kiểm đánh giá {len(ids)} đoạn "
                                 f"({', '.join(ids[:5])}{'…' if len(ids) > 5 else ''})")
        st["pending"] += [f"  lần niêm phong cuối không duyệt được: {p}" for p in last.get("review_problems", [])]
        st["pending_hunks"] = [h["id"] for h in hs]
    st["blocking"] += [f"lỗi định dạng báo cáo: {p}" for p in last["problems"]]
    if last["verdict"] != "Đạt":
        st["blocking"].append(f"VERDICT {last['verdict']}")
    if (last["blocking"] or "none").lower() != "none":
        st["blocking"].append(f"BLOCKING {last['blocking']}")
    latest = {}
    for i, s in enumerate(seals):
        for r in s["rows"]:
            latest[r["code"]] = (i, r)
    st["open_codes"] = sorted((c for c, (_, r) in latest.items() if r["status"] in OPEN), key=lambda c: (c[0], int(c[1:] or 0)))
    st["open_rows"] = {c: latest[c][1]["status"] for c in st["open_codes"]}
    if st["open_codes"]:
        st["blocking"].append("còn mở: " + ", ".join(st["open_codes"]))
    # every must-fix / to-verify must reappear later and be closed by a closing the gate can support (STATUS_AND_GATES §1)
    decs = {d["id"]: d for d in load_decisions(run)}
    closes = {"phải sửa": ("đã sửa", OWNER_DECIDED), "cần xác minh": ("đã sửa", "đã kiểm", OWNER_DECIDED)}
    seen = set()
    for i, s in reversed(list(enumerate(seals))):      # the latest seal that still had the item open is the 'before'
        for r in s["rows"]:
            if r["status"] not in closes:
                continue
            later = [(j, rr) for j in range(i + 1, len(seals)) for rr in seals[j]["rows"] if rr["code"] == r["code"]]
            if not later:
                if s is not last:
                    st["blocking"].append(f"{r['code']} ({r['status']} ở {s['report']}) không được kiểm lại")
                continue
            j, lr = later[-1]
            if lr["status"] in OPEN or (r["code"], j) in seen:
                continue
            seen.add((r["code"], j))
            if lr["status"] not in closes[r["status"]]:
                st["blocking"].append(f"{r['code']} bị hạ từ '{r['status']}' thành '{lr['status']}' mà không sửa / không xác minh")
                continue
            why = close_problem(run, s, r, seals[j], lr, fam, decs)
            if why:
                st["blocking"].append(f"{r['code']}: '{lr['status']}' ở {seals[j]['report']} chưa đủ căn cứ: {why}")
    # r023 S6 (rev. 23/11): the first sealed criterion of a hand-off stays binding (carry / handoffs / export show it);
    # a rewording never replaces it, so it does not close the gate. Only a criterion change that claims an owner decision
    # which does not hold closes it.
    for b in criteria(run, fam).values():
        st["blocking"] += b["bad"]
    st["blocking"] += mechanics_reasons(run) + blueprint_reasons(run)
    if fam == "script":
        st["blocking"] += carry_reasons(run, seals)
    return st


def mechanics_reasons(run: Path):
    """Special-mechanism profile (workflow/stages/01-design.md §2b): certain structural errors close both gates.
    Nothing for a run without the marker "mechanics": 1 in run.json (every run before 05/12/2026)."""
    errors, _ = mechanics.lint(run)
    # P4 05/12/2026: a DNA-USE section the writer would never receive (tools/dna.py lint-use) is the same kind of
    # certain profile error: the design chose it, no episode carries it
    return [f"Mechanics: {e}" for e in errors] + [f"DNA-USE: {e}" for e in dna.use_coverage(run)]


def cmd_check(run: Path, fam: str, as_json=False):
    st = check_state(run, fam)
    code = 1 if st["blocking"] else (EXIT_PENDING if st["pending"] else 0)
    st["exit"] = code
    if as_json:
        print(json.dumps(st, ensure_ascii=False))
        sys.exit(code)
    if not st["line"]:
        die(f"CLOSED ({fam}): " + "; ".join(st["blocking"]))
    if code:
        print(f"CLOSED ({fam}) · sealed: {st['line']}")
        for r in st["blocking"] + st["pending"]:
            print("  -", r)
        sys.exit(code)
    print(f"OPEN ({fam}) · sealed: {st['line']} · report {st['report']}")


def cmd_changes(run: Path, fam: str, foreign=False):
    """The pending changes of a gate, written for the checker: id, file, line, old text, new text, changed words.
    --foreign: only inputs owned by the other family (the first recheck of a family approves its own fix round)."""
    hs, lost = pending(run, fam)
    if foreign:
        hs = [h for h in hs if owner(h["key"]) != fam]
    for p in lost:
        print("problem:", p)
    if not hs:
        print(f"Không có thay đổi nào chờ đánh giá ở cổng {fam}.")
        return
    ap = approvals(run)
    print(f"# Thay đổi chờ đánh giá (tools/gate.py changes --gate {fam}): {len(hs)} đoạn\n")
    for k in dict.fromkeys(h["key"] for h in hs):
        a = ap[k]
        print(f"## {k}: bản đã duyệt sha {a[0][:8]} ({a[1]}) → bản hiện hành sha {hashlib.sha256(current_bytes(run, k)).hexdigest()[:8]}\n")
        for h in (h for h in hs if h["key"] == k):
            cut = lambda t: t if len(t) <= 2500 else t[:2500] + " …[cắt]"
            print(f"### {h['id']} (dòng {h['line']} của bản hiện hành)")
            print("Trước:\n```\n" + (cut(h["old"]) or "(không có — đoạn mới thêm)") + "\n```")
            print("Sau:\n```\n" + (cut(h["new"]) or "(đã xóa)") + "\n```")
            ch = sorted(h["changed_new"] or h["changed_old"])
            print("Chữ đã đổi: " + (", ".join(ch[:40]) or "(chỉ đổi khoảng trắng/dấu)") + "\n")


def cmd_adopt(run: Path, key: str, src: Path):
    """Store a recovered copy of an approved version (e.g. rebuilt from the writer's own Edit log) after checking that its
    sha256 is exactly one that a seal or decision recorded for this key. Nothing else is accepted."""
    b = src.read_bytes()
    dg = hashlib.sha256(b).hexdigest()
    known = {v for s in load_seals(run) for k, v in s.get("tracked", {}).items() if k == key}
    known |= {ch["from"] for d in load_decisions(run) for k, ch in d.get("changes", {}).items() if k == key}
    if dg not in known:
        die(f"ADOPT REFUSED: sha {dg[:8]} của {src} không khớp phiên bản nào của {key} đã ghi khi niêm phong")
    d = run / ".gate" / "snap" / f"adopted-{dg[:8]}"
    d.mkdir(parents=True, exist_ok=True)
    (d / esc(key)).write_bytes(b)
    print(f"adopted {key} sha {dg[:8]} ← {src}")


def cmd_decide(run: Path, argv):
    """r023 S5: record an owner decision with its source. The quote must be the owner's own typed words (origin 'human')
    in a Claude Code transcript under ~/.claude/projects, answer a stated question, name the codes it decides, and any
    change of target is written to run.json (the canonical source) with the before/after kept for the review."""
    import argparse
    ap = argparse.ArgumentParser(prog="gate.py decide")
    ap.add_argument("--codes", required=True)
    ap.add_argument("--question", required=True)
    ap.add_argument("--quote", required=True)
    ap.add_argument("--transcript", required=True)
    ap.add_argument("--set", action="append", default=[])
    ap.add_argument("--override", action="store_true")
    a = ap.parse_args(argv)
    codes = [c for c in re.split(r"[,\s]+", a.codes) if c]
    known = {r["code"]: r for s in load_seals(run) for r in s["rows"]}
    missing = [c for c in codes if c not in known]
    if missing:
        die(f"DECISION REFUSED: mã {', '.join(missing)} không có trong báo cáo đã niêm phong")
    q = norm(a.quote).strip(" .!")
    if len(WORD.findall(q)) < 2 or q in GENERIC_YES:
        die(f"DECISION REFUSED: \"{a.quote}\" quá chung chung để làm quyết định; cần lời nêu rõ chọn gì")
    if len(norm(a.question).split()) < 4:
        die("DECISION REFUSED: --question phải ghi câu hỏi đã đặt cho chủ dự án (các phương án)")
    tp = Path(a.transcript).resolve()
    if transcript_problem(tp, run):
        die(f"DECISION REFUSED: {transcript_problem(tp, run)}; cần bản ghi phiên Claude Code dưới ~/.claude/projects")
    hits = [m for m in human_messages(tp) if q in norm(m[3])]
    if not hits:
        die("DECISION REFUSED: không thấy câu này trong tin nhắn người dùng tự gõ (origin human) của transcript; "
            "ghi chú hay prompt do agent viết không phải nguồn")
    n, uid, ts, _ = hits[-1]
    decs = load_decisions(run)
    did = f"D{len(decs) + 1}"
    rj_p = run / "run.json"
    rj = json.loads(rj_p.read_text(encoding="utf-8"))
    changes = {}
    if a.set:
        before = pseudo_values(run)[PSEUDO_TARGET]
        sets = {}
        for kv in a.set:
            k, _, v = kv.partition("=")
            if k not in DECISION_SET or not re.fullmatch(DECISION_SET[k], v):
                die(f"DECISION REFUSED: --set {kv}: chỉ nhận {', '.join(DECISION_SET)} với giá trị số")
            rj[k] = v
            sets[k] = v
        d = run / ".gate" / "snap" / did
        d.mkdir(parents=True, exist_ok=True)
        (d / esc(PSEUDO_TARGET)).write_bytes(before.encode("utf-8"))     # bytes: the sha must match on every OS
        rj_p.write_text(json.dumps(rj, ensure_ascii=False, indent=2), encoding="utf-8")
        after = pseudo_values(run)[PSEUDO_TARGET]
        changes[PSEUDO_TARGET] = {"from": hashlib.sha256(before.encode("utf-8")).hexdigest(),
                                  "to": hashlib.sha256(after.encode("utf-8")).hexdigest(), "set": sets}
    affected = [s["report"] for s in load_seals(run) if any(k in s.get("tracked", {}) for k in changes)]
    linked = sorted({t for r in known.values() if r["code"] in codes
                     for m in LINK.finditer(r.get("finding", "") + " " + r.get("fix", "")) for t in re.findall(r"[OR]\d+", m.group(1))})
    rec = {"id": did, "codes": codes, "question": a.question, "quote": a.quote, "transcript": str(tp), "line": n, "uuid": uid,
           "timestamp": ts, "override": a.override, "changes": changes, "affected_reports": affected,
           "linked_codes": [c for c in linked if c not in codes], "at": datetime.now().isoformat(timespec="seconds")}
    decs.append(rec)
    (run / ".gate").mkdir(exist_ok=True)
    (run / ".gate" / "decisions.json").write_text(json.dumps(decs, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"decided {did}: {', '.join(codes)} · \"{a.quote}\" (transcript dòng {n}, {ts})")
    for k, ch in changes.items():
        print(f"  áp vào nguồn: run.json {ch['set']} → {k} đổi; người kiểm phải đánh giá thay đổi này (gate.py changes)")
        print("  kết quả QC phụ thuộc: " + (", ".join(affected) if affected else
                                         "các lần niêm phong cũ không ghi mục tiêu; thay đổi được đánh giá so với giá trị trước quyết định"))
    if rec["linked_codes"]:
        print(f"  mã liên kết cần xét lại cùng: {', '.join(rec['linked_codes'])}")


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


def accepted_minutes(run: Path):
    """Upper bound the owner accepted by a recorded decision (run.json 'accepted_minutes', set only by `gate.py decide`)."""
    v = run_json(run).get("accepted_minutes")
    return float(v) if v else None


# A line of dialogue as the video side reads it (its ingest.mjs: LINE, bareCueParts): **NAME** (…) "words", more "parts" with a
# (direction) or one whole action sentence between them, and one of these after the last part. `**NAME** (…): words` is read too.
_PAREN, _SAID, _ACT = r"\([^)]*\)", r'["“][^"”]*["”]', r'[A-Z][^"“”()]*[.!?]'
CUE_START = re.compile(r"\*\*(?!(?:INT|EXT|I/E)[./\s])[A-Z][A-Z0-9 .'\-&]*\*\*\s*\S")
CUE_READ = re.compile(rf"\*\*[^*]+\*\*\s*(?:(?:{_PAREN})?\s*:\s*\S.*|(?:{_PAREN}\s*)?{_SAID}(?:\s*(?:{_ACT}\s*)?(?:{_PAREN}\s*)?{_SAID})*\s*(?:{_PAREN}|{_ACT})?\s*)$")


def unread_cues(text: str):
    return [(i, l.strip()) for i, l in enumerate(text.split("\n"), 1) if CUE_START.match(l.strip()) and not CUE_READ.match(l.strip())]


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
        rows.append((p.name, spoken, perf - spoken, est))
    written = {int(re.search(r"\d+", r[0]).group()): r[3] for r in rows}
    plan = planned_minutes(run)
    lo, hi = target_range(run)
    acc = accepted_minutes(run)
    ceil = sum(r[3] for r in rows)
    remaining = sum(m for e, m in plan.items() if e not in written)
    proj = ceil + remaining
    ratio = ""
    common = [e for e in written if e in plan and plan[e] > 0]
    if common:
        ratio = f"{sum(written[e] for e in common) / sum(plan[e] for e in common):.2f}"
    lines = ["# Runtime (tools/gate.py runtime)", "",
             "**Ước tính từ chữ, không phải thời lượng thật.** Mỗi từ lời nói 0,5 giây, mỗi từ hành động 0,29 giây, cộng lại; hiệu chuẩn "
             "theo số giây khâu video đặt cho clip của bốn phim đã làm, cả phim lệch tới khoảng 10%. Thời lượng thật là của bản dựng.", "",
             "| Tập | Lời nói (từ) | Hành động (từ) | Ước tính (phút) | Kế hoạch |", "|---|---|---|---|---|"]
    for r in rows:
        e = int(re.search(r"\d+", r[0]).group())
        lines.append(f"| {r[0]} | {r[1]} | {r[2]} | {r[3]:.1f} | {plan.get(e, '—')} |")
    lines += ["", f"- Đã viết {len(rows)} tập: ước tính {ceil:.1f} phút",
              f"- Tỷ lệ ước tính / kế hoạch trên các tập đã viết: {ratio or '—'}",
              f"- Dự phóng toàn phim (đã viết + kế hoạch các tập còn lại): {proj:.1f} phút · đích {lo:g}–{hi:g} phút"
              + (f" · chủ dự án chấp nhận tới {acc:g} phút (quyết định trong .gate/decisions.json)" if acc else "")]
    if 1 in written:
        reached, ends = er.opening(next(p for p in eps if int(re.search(r"\d+", p.name).group()) == 1).read_text(encoding="utf-8"))
        lines.append("- Mở phim (Ep1): " + (f"khoảng giây 30 phim tới chỗ «{reached.replace('**', '')[:90]}»; " if reached else "cả tập dưới 30 giây; ")
                     + "các cảnh hết ở khoảng giây " + ", ".join(f"{x:.0f}" for x in ends)
                     + ". IDEA có định mốc cho mở phim thì so với mốc đó (thẻ 05)")
    # The video side reads '## Scene N' + '**INT./EXT. PLACE — TIME**' and stops on anything else (its ingest.mjs HEADING).
    bad = [f"{p.stem} {m.group(1)}" for p in eps for m in re.finditer(r"(?m)^## (Scene \d+).*\n+(.*)$", p.read_text(encoding="utf-8"))
           if not re.match(r"\*\*(?:INT|EXT|INT\.?/EXT|EXT\.?/INT|I/E)\.?\s.*\*\*\s*$", m.group(2))]
    if bad:
        lines.append("- **Tiêu đề cảnh khâu video không đọc được** (cần `**INT./EXT. NƠI — BUỔI**` ngay dưới `## Scene N`; "
                     "montage: mỗi nơi một cảnh): " + ", ".join(bad))
    cues = [f"{p.stem} dòng {i} «{l[:90]}»" for p in eps for i, l in unread_cues(p.read_text(encoding="utf-8"))]
    if cues:
        lines.append("- **Dòng thoại khâu video không đọc được** (cần `**NAME** (…) \"lời\"`; lời nói với người khác thì xuống dòng, "
                     "ghi lại `**NAME** (với ai)`): " + "; ".join(cues))
    flag = ""
    top = max(hi, acc or 0)
    # r037 (E1): the plain projection crossed the line only after the last batch. The written episodes' own ratio to
    # plan, applied to the episodes still to write, shows the drift one or more batches earlier.
    trend = ceil + remaining * float(ratio) if ratio and remaining else proj
    # Audit 07/12/2026 (P1): the write-time line is the line step-7 QC judges (r038: writer and QC used two different lines,
    # so QC opened R1 after the writer had seen no flag). P3: that one line is the target + 10%; r042 lost a reaction
    # over "30.0 > 30" with a ruler that is ±10%. The budget table still shares the minutes of the target itself: after
    # every batch the minutes still free under the ceiling are shared over the remaining episodes in proportion to their
    # plan, from the measured numbers, so an overshoot in one batch is absorbed by the next.
    avail = top - ceil
    floor = lo * 0.9                  # the HỤT line (estimate error ±10%)
    need = max(0.0, floor - ceil)     # minutes the remaining episodes must still carry to stay above it
    budget = [(e, plan[e], plan[e] * need / remaining, plan[e] * avail / remaining) for e in sorted(plan) if e not in written]         if remaining > 0 else []
    line = top * 1.1                 # P3: the VƯỢT line, as far above the target as the HỤT line is below it (the estimate is ±10%)
    if remaining and trend > line:
        flag = ((f"VƯỢT: dự phóng {proj:.1f} > {line:.1f} (đích {top:g} + sai số). " if proj > line else
                 f"XU HƯỚNG VƯỢT: các tập đã viết dài gấp {ratio} kế hoạch; giữ tỉ lệ đó thì phim tới {trend:.1f} > {line:.1f} (đích {top:g} + sai số). ")
                + (f"Các tập còn lại có {avail:.1f} phút (kế hoạch {remaining:.1f}): trước khi viết, giảm số việc các tập đó phải diễn "
                   "(thẻ 05 \"Vừa chỗ bằng ít việc hơn\"), không cắt câu thoại có giá trị, lượt đối đầu hay khoản trả. Không vừa mà không bỏ cụm IDEA bắt buộc: dừng và báo."
                   if avail > 0 else "Đích đã hết phút cho các tập còn lại: dừng và báo (thẻ 05)."))
    elif proj > line:
        flag = f"VƯỢT: {proj:.1f} > {line:.1f} (đích {top:g} + sai số). Không còn lô viết: vòng sửa kịch bản giảm việc theo thẻ 08 mục 5."
    elif rows and min(proj, trend) < floor:
        # Owner 07/12/2026: the floor is watched like the ceiling, from the same trend, one or more batches early.
        flag = ((f"HỤT: dự phóng {proj:.1f} < sàn {floor:.1f}. " if proj < floor else
                 f"XU HƯỚNG HỤT: các tập đã viết bằng {ratio} kế hoạch; giữ tỉ lệ đó thì phim chỉ {trend:.1f} < sàn {floor:.1f}. ")
                + "Kiểm xem cụm quyết định có bị nén không (đủ lượt đối đầu, phản ứng, khoản trả); không thêm tình tiết lấp chỗ.")
    if flag:
        lines.append(f"- **{flag}**")
    if budget and rows and avail > 0:
        lines += ["", f"## Ngân sách các tập còn lại (đích {top:g} − đã viết {ceil:.1f} = {avail:.1f} phút; "
                  f"sàn {floor:.1f} − đã viết = {need:.1f} phút; chia theo kế hoạch)", "",
                  "Để phim vừa đích, không phải trần của từng tập: chuyển phút giữa các tập khi cảnh cần.", "",
                  "| Tập | Kế hoạch | Tối thiểu (phút) | Ngân sách (phút) |", "|---|---|---|---|"]
        lines += [f"| ep{e:02d} | {p:g} | {m:.1f} | {b:.1f} |"
                  for e, p, m, b in budget]
    (run / "runtime.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(l for l in lines if l.startswith("- ")))


def viewer_text(text: str):
    """P3: an episode as the first-time viewer of step 7 gets it: title and scenes only — no meaning note, no self-declared
    header line, no End Hook summary (none of them reaches an audience, and a note would explain a scene that does not)."""
    body = er.split_intent(text)[0]
    head, sep, rest = body.partition("\n---")
    if sep:
        body = head.splitlines()[0] + "\n" + sep + rest
    return re.sub(r"\n{3,}", "\n\n", "\n".join(l for l in body.split("\n") if not l.lstrip().startswith(">"))).strip() + "\n"


def cmd_intent(run: Path):
    """The writer's notes, by scene, in the version step 7 judges (draft-1) or else the current one."""
    d = run / "draft-1" / "episodes"
    n = 0
    for p in sorted((d if d.is_dir() else run / "episodes").glob("ep*.md")):
        text, scene = p.read_text(encoding="utf-8"), 0
        heads = [(i, int(m.group(1))) for i, l in enumerate(text.split("\n"), 1) if (m := re.match(r"##\s+Scene\s+(\d+)", l))]
        for line, label, note in er.split_intent(text)[1]:
            scene = max((s for i, s in heads if i < line), default=0)
            print(f"- Ep{int(re.search(r'[0-9]+', p.stem).group())} sc{scene} · {label}: {note}")
            n += 1
    if not n:
        print("(không có Scene Intent nào)")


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
        (d / "viewer").mkdir(exist_ok=True)
        (d / "viewer" / p.name).write_bytes(viewer_text(p.read_text(encoding="utf-8")).encode("utf-8"))
    (d / "FROZEN_AT.txt").write_text(datetime.now().isoformat(timespec="seconds") + "\n", encoding="utf-8")
    print(f"frozen {len(list((d / 'episodes').glob('ep*.md')))} episodes into draft-1/")


def note_layout(text: str):
    """The script handed to the video pipeline has every note in its one layout, '> LABEL: …' (a slip is put right here,
    by code; the episodes stay as written). A text with no note is unchanged."""
    return "\n".join(f"> {m.group(1)}: {m.group(2)}" if (m := er.INTENT.match(l)) else l for l in text.split("\n"))


HANDOVER = "handover.json"


def dna_v1(run: Path):
    """A film from before DNA V2: assembled as it always was, with no origin line and no record (the owner lets it in by word)."""
    rj = run_json(run)
    return rj.get("genre") != "NONE" and all(str(v or "").startswith("1.") for v in
                                             [rj.get("dna_version")] + [r.get("dna_version") for r in rj.get("dna_roles", [])])


def handover_files(run: Path):
    """({run file: sha}, [why not]) H3: every file the two gates judged and the records they read. What goes to the video side
    must be what was sealed: its approved version, or (header, an 'Est. Runtime' line: no change for the gate) the last seal's."""
    last, ap, cur = [s for s in load_seals(run) if s["family"] == "script"][-1], approvals(run), tracked(run, "script")
    out = [k for k in cur if (k == "characters.md" or owner(k) == "script")
           and cur[k] not in (ap.get(k, ("",))[0], last["tracked"].get(k))]
    out += sorted({k for k in set(cur) ^ set(last["tracked"]) if k.startswith("episodes/")} - set(out))
    keys = [k for k in cur if "#" not in k] + ["run.json", ".gate/seals.json"] + sorted({check_state(run, f)["report"] for f in FAMILY})
    if (run / ".gate" / "decisions.json").exists():
        keys.append(".gate/decisions.json")
    return {k: sha(run / k) for k in keys}, [f"{k} khác bản đã niêm phong" for k in out]


def write_handover(run: Path, lines):
    """H3 (17/12/2026): the record the video side checks the two files it loads against. Written here and nowhere else, only with
    both gates open, from the files on disk. The film's origin line in the script is only a hint that there must be one."""
    if dna_v1(run):
        return "không có bàn giao: phim DNA V1"
    if not all(l.startswith("OPEN") for l in lines.values()):
        return "chưa có bàn giao: cổng đóng"
    files, why = handover_files(run)
    if why:
        return "chưa có bàn giao: " + "; ".join(why)
    (run / HANDOVER).write_text(json.dumps({
        "schema": "writer-handover/1", "run": run.name, "at": datetime.now().isoformat(timespec="seconds"), "gates": lines,
        "script": {"file": "final script.md", "sha256": sha(run / "final script.md")},
        "characters": {"file": "characters.md", "sha256": sha(run / "characters.md")}, "sealed": files}, ensure_ascii=False, indent=2),
        encoding="utf-8")
    return f"bàn giao: {HANDOVER}"


def cmd_assemble(run: Path):
    (run / HANDOVER).unlink(missing_ok=True)          # the record of an earlier assembly never outlives it
    header_p = run / "script-header.md"
    eps = sorted((run / "episodes").glob("ep*.md"))
    if not header_p.exists():
        die("script-header.md missing (title, genre, logline, main characters)")
    header = header_p.read_text(encoding="utf-8").strip()
    body = "\n\n---\n\n".join([header] + [note_layout(p.read_text(encoding="utf-8").strip()) for p in eps]) + "\n"
    if not dna_v1(run):
        body = f"<!-- WRITER-V2 run: {run.name} -->\n" + body
    (run / "final script.md").write_text(body, encoding="utf-8")
    lines = {}
    for fam in ("script", "design"):
        res = subprocess.run([sys.executable, "-B", "-I", str(ROOT / "tools/gate.py"), "check", str(run), "--gate", fam],
                             capture_output=True, text=True, encoding="utf-8")
        lines[fam] = res.stdout.strip().splitlines()[0] if res.stdout.strip() else "CLOSED · no output"
    first = lines["script"]
    title = re.sub(r"^#\s*", "", header.splitlines()[0]).strip() or run.name
    slug = re.sub(r"[^A-Za-z0-9]+", "-", title).strip("-") or run.name
    (run / "export").mkdir(exist_ok=True)
    meta = f"> QC gate: {first}\n> QC gate (design): {lines['design']}\n"     # r023 S7: both gates, decisions, hand-offs
    for d in load_decisions(run):
        sets = "; ".join(f"{k}={v}" for ch in d.get("changes", {}).values() for k, v in ch.get("set", {}).items())
        meta += f"> Quyết định chủ dự án {d['id']} ({', '.join(d['codes'])}): \"{d['quote']}\"" + (f" → run.json {sets}" if sets else "") + "\n"
    for h in handoffs(run):
        meta += f"> Chưa kiểm (giao cho {h.get('step', '')}): {h['code']} — {h.get('fix', '')[:220]}\n"
    meta += "\n"
    (run / "export" / f"{slug}-Full-Script.md").write_text(meta + body, encoding="utf-8")
    print(f"assembled {len(eps)} episodes · export/{slug}-Full-Script.md · {first} · {write_handover(run, lines)}")


CLOSES = {"phải sửa": ("đã sửa", OWNER_DECIDED), "cần xác minh": ("đã sửa", "đã kiểm", OWNER_DECIDED)}


def closing_problems(run: Path, fam: str, report: Path, table):
    """Audit 07/12/2026 (P3): what `check` would say about this report's closing rows once it is sealed — the same
    close_problem() evidence rules, run before the seal so the checker fixes its quotes in its own turn (r038: s8c-3, a
    whole scoped recheck, only because R17 'đã sửa' lacked a verbatim 'Trước:'). A report already sealed is judged
    against the seals before it and the files as they were at its seal."""
    seals = [s for s in load_seals(run) if s["family"] == fam]
    rel = str(report.relative_to(run)).replace("\\", "/") if report.is_relative_to(run) else str(report)
    idx = next((i for i, s in enumerate(seals) if s["report"] == rel), None)
    prior, s_close = (seals[:idx], seals[idx]) if idx is not None else \
        (seals, {"tracked": tracked(run, fam), "report": rel, "rules": RULES})
    decs = {d["id"]: d for d in load_decisions(run)}
    draft = {r["code"]: r for r in table}
    out = []
    for code in sorted({r["code"] for s in prior for r in s["rows"] if r["status"] in CLOSES}, key=lambda c: (c[0], int(c[1:] or 0))):
        i, r_open = next((i, r) for i in range(len(prior) - 1, -1, -1) for r in prior[i]["rows"]
                         if r["code"] == code and r["status"] in CLOSES)
        later = [rr for s in prior[i + 1:] for rr in s["rows"] if rr["code"] == code]
        lr = draft.get(code)
        if lr is None:
            if not later or later[-1]["status"] in OPEN:
                out.append(f"{code} ({r_open['status']} ở {prior[i]['report']}) không có trong bảng phát hiện của báo cáo này")
            continue
        if lr["status"] in OPEN:
            continue
        if lr["status"] not in CLOSES[r_open["status"]]:
            out.append(f"{code} bị hạ từ '{r_open['status']}' thành '{lr['status']}' mà không sửa / không xác minh")
            continue
        why = close_problem(run, prior[i], r_open, s_close, lr, fam, decs)
        if why:
            out.append(f"{code}: '{lr['status']}' chưa đủ căn cứ: {why}")
    return out


def review_problems(run: Path, fam: str, stage: str, report: Path, table):
    """P3: what `seal` would leave unapproved in a draft's `## Thay đổi sau niêm phong` (same review_rows() rules and the
    same approval rule as cmd_seal). An already sealed report: nothing (its changes were judged at its seal)."""
    seals = load_seals(run)
    rel = str(report.relative_to(run)).replace("\\", "/") if report.is_relative_to(run) else str(report)
    if any(s["report"] == rel for s in seals):
        return []
    hs, _ = pending(run, fam, seals)
    if not hs:
        return []
    covered, rp = review_rows(report.read_text(encoding="utf-8"), table, hs)
    first_recheck = stage.endswith("recheck") and not any(s["family"] == fam and s["stage"].endswith("recheck") for s in seals)
    own_full = stage in FIRST_STAGES or first_recheck
    left = [h["id"] for h in hs if not (owner(h["key"]) == fam and own_full) and h["id"] not in covered]
    if not left:            # check_state shows review problems only while a change is still pending
        return []
    out = [f"thay đổi chưa duyệt: {p}" for p in rp]
    if left:
        out.append(f"{len(left)} đoạn đổi chưa có dòng đánh giá hợp lệ ở `## Thay đổi sau niêm phong` (cổng sẽ còn chờ): "
                   + ", ".join(left[:12]) + ("…" if len(left) > 12 else ""))
    return out


def cmd_lint_report(run: Path, stage: str, report: Path):
    """Read-only: the checks 'seal' applies to the report itself, plus the closing-evidence checks 'check' applies after
    the seal (P3), so the checker can fix its draft before sealing."""
    fam = "design" if stage.startswith("design") else "script"
    if stage not in FAMILY[fam]:
        die(f"unknown stage {stage}")
    report = report if report.is_absolute() else run / report
    if not report.exists():
        die(f"LINT: {report} missing")
    problems, _, table = validate(run, stage, report)
    if table is not None:
        problems += closing_problems(run, fam, report.resolve(), table)
        problems += review_problems(run, fam, stage, report.resolve(), table)
    for p in problems:
        print("  problem:", p)
    print(f"lint-report {stage}: {len(problems)} problem(s)")
    sys.exit(1 if problems else 0)


def main(a):
    if len(a) < 3:
        die(__doc__, 2)
    run = Path(a[2]).resolve()
    if a[1] == "seal" and len(a) == 5:
        cmd_seal(run, a[3], Path(a[4]))
    elif a[1] == "lint-report" and len(a) == 5:
        cmd_lint_report(run, a[3], Path(a[4]))
    elif a[1] == "check" and len(a) in (5, 6) and a[3] == "--gate" and a[4] in FAMILY:
        cmd_check(run, a[4], as_json=a[5:] == ["--json"])
    elif a[1] == "changes" and len(a) in (5, 6) and a[3] == "--gate" and a[4] in FAMILY:
        cmd_changes(run, a[4], foreign=a[5:] == ["--foreign"])
    elif a[1] == "adopt" and len(a) == 5:
        cmd_adopt(run, a[3], Path(a[4]))
    elif a[1] == "decide":
        cmd_decide(run, a[3:])
    elif a[1] == "carry":
        cmd_carry(run)
    elif a[1] == "notes":
        cmd_notes(run)
    elif a[1] == "revalidate":
        cmd_revalidate(run)
    elif a[1] == "runtime":
        cmd_runtime(run)
    elif a[1] == "intent":
        cmd_intent(run)
    elif a[1] == "freeze":
        cmd_freeze(run)
    elif a[1] == "assemble":
        cmd_assemble(run)
    else:
        die(__doc__, 2)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv)
