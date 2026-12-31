"""Genre DNA loader for the shared micro-drama writing workflow.

Usage (run from the workflow root, with python -B -I):
  python -B -I tools/dna.py list
  python -B -I tools/dna.py resolve <GENRE_ID>            # verify pack, print what each stage loads
  python -B -I tools/dna.py files <GENRE_ID> <stage>      # one absolute path per line, for that stage
  python -B -I tools/dna.py lint-shared                   # shared workflow files must not contain genre terms
  python -B -I tools/dna.py sections <GENRE_ID>           # section ids of the DNA (from the pack's index)
  python -B -I tools/dna.py excerpt <GENRE_ID> <id> …     # those sections, VERBATIM from the DNA file
  python -B -I tools/dna.py bind <run> <first> <last>     # verbatim DNA sections bound to those episodes
  python -B -I tools/dna.py bind <run> --eps 3,5,21       #   (column `DNA (mục)` of 02-episode-plan.md + bind_always)
       … --loaded ID,ID                                   #   DNAs already loaded whole by the caller: line pointers, not text
  python -B -I tools/dna.py index <file.md>               # section index generated from the '#' headings of a DNA
  python -B -I tools/dna.py catalog                       # every approved DNA: name + adapter section B (recognition)
  python -B -I tools/dna.py identity <GENRE_ID> …         # identity sections (manifest 'identity'), VERBATIM
  python -B -I tools/dna.py roles <run>                   # DNA roles of a run (run.json; else 00-intake.md)
  python -B -I tools/dna.py stage-files <run> <stage>     # files to read at that stage for EVERY role of the run;
                                                          #   verbatim excerpts are written to <run>/.runner/dna/
  python -B -I tools/dna.py lint-use <run>                # every DNA-USE section reaches the writer (plan column / bind_always)

Roles (workflow/WORKFLOW.md §1b): main (GENRE: line) · co-dominant · supporting · shell (`DNA-ROLE: <ID> <role>` lines
of 00-intake.md). Section ids of a DNA other than the main one carry its id: `HE_THONG:A6`. The film's selection of
sections per DNA is the `DNA-USE: <ID> <ids…>` lines of 01-story-design.md (`## DNA`).

Exit codes: 0 ok · 2 usage · 3 genre known but has NO DNA (stop, do not substitute) ·
4 unknown genre id · 5 pack broken (missing file / hash mismatch / bad stage / index off) · 6 lint found genre terms ·
7 unknown section id (in the command or in the episode plan) · 8 a DNA-USE section never reaches the writer (lint-use).

The loader never picks a genre by itself and never falls back to another DNA.
Excerpts are cut from the hash-checked DNA file by line ranges; the tool never paraphrases or summarizes.
"""
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GENRES = ROOT / "genres"
SHARED_DIRS = [ROOT / "workflow"]
SHARED_FILES = [ROOT / "CLAUDE.md"]
STAGES = ["intake", "design", "episode_plan", "design_check", "write", "script_qc", "fix"]
ROLES = ["main", "co-dominant", "supporting", "shell"]
# Excerpt keys a load list may hold besides file keys; each becomes one verbatim excerpt file per DNA and stage:
# @identity = manifest 'identity' · @tiers = manifest 'tier_summary' · @always = bind_always.write ·
# @use = tier_summary + this film's DNA-USE ids for the DNA + its ids in the episode plan column.
EXCERPT_KEYS = ("@identity", "@tiers", "@always", "@use")
# What a DNA that is not the main one loads, by role (a pack may override with manifest 'role_load').
# Full text where the DNA's core is judged or designed (co-dominant: design and both checks); verbatim excerpts elsewhere.
# Episode plan: adapter + verbatim always-on sections (budgeting needs them) + the film's profile.
# Writing and fixing get the per-episode bind (plan column + bind_always of a co-dominant DNA), pasted by the runner.
DEFAULT_ROLE_LOAD = {
    "co-dominant": {"intake": ["@identity"], "design": ["dna", "adapter"], "episode_plan": ["adapter", "@always", "@use"],
                    "design_check": ["dna", "qc_standard", "adapter"], "write": [], "script_qc": ["dna", "qc_standard", "adapter"],
                    "fix": []},
    "supporting": {"intake": ["@identity"], "design": ["adapter", "@identity", "@tiers"], "episode_plan": ["adapter", "@use"],
                   "design_check": ["adapter", "@identity", "@tiers", "@use"], "write": [],
                   "script_qc": ["adapter", "@identity", "@tiers", "@use"],
                   "fix": []},
    "shell": {s: [] for s in STAGES},
}


def registry():
    return json.loads((GENRES / "registry.json").read_text(encoding="utf-8"))


def sha256(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def die(code: int, msg: str):
    print(msg)
    sys.exit(code)


def canon(gid: str) -> str:
    """Registry aliases (an old or short id the owner may write) → the pack id. Explicit table, never a guess."""
    gid = gid.strip().upper()
    return registry().get("aliases", {}).get(gid, gid)


def load_pack(gid: str):
    reg = registry()
    gid = canon(gid)
    if gid in reg["genres"]:
        mpath = GENRES / reg["genres"][gid]["manifest"]
        if not mpath.exists():
            die(5, f"PACK BROKEN: manifest missing for {gid}: {mpath}")
        return json.loads(mpath.read_text(encoding="utf-8")), mpath.parent
    if gid in reg.get("known_without_dna", {}):
        have = ", ".join(reg["genres"]) or "(none)"
        die(3, (f"NO DNA: thể loại {gid} ({reg['known_without_dna'][gid]}) CHƯA CÓ DNA được duyệt.\n"
                f"Workflow dừng ở bước nạp. Không dùng DNA của thể loại khác thay thế.\n"
                f"DNA hiện có: {have}. Muốn chạy truyện này dưới một DNA đang có, chủ dự án phải ghi rõ GENRE tương ứng trong IDEA.\n"
                f"Muốn bổ sung DNA cho {gid}: xem docs/ADD_NEW_DNA.md."))
    known = ", ".join(list(reg["genres"]) + list(reg.get("known_without_dna", {})))
    die(4, f"UNKNOWN GENRE: '{gid}' không có trong genres/registry.json. Mã đã biết: {known}. Không đoán, không thay thế.")


def verify(manifest, pack_dir):
    problems = []
    for key, f in manifest["files"].items():
        p = pack_dir / f["path"]
        if not p.exists():
            problems.append(f"missing {key}: {p}")
            continue
        if "sha256" in f and sha256(p) != f["sha256"]:
            problems.append(f"hash mismatch {key}: {p.name} (approved {f['sha256'][:12]}…, found {sha256(p)[:12]}…)")
        if "first_line" in f:
            first = p.read_text(encoding="utf-8").splitlines()[0].strip()
            if first != f["first_line"]:
                problems.append(f"first line differs {key}: '{first[:80]}'")
    for stage, keys in manifest["load_at"].items():
        if stage not in STAGES:
            problems.append(f"unknown stage in load_at: {stage}")
        for k in keys:
            if k.startswith("@"):
                if k not in EXCERPT_KEYS:
                    problems.append(f"stage {stage} loads unknown excerpt key {k} (known: {', '.join(EXCERPT_KEYS)})")
            elif k not in manifest["files"]:
                problems.append(f"stage {stage} loads undefined file key {k}")
    for key in ("identity", "tier_summary"):
        if manifest.get(key) and not manifest.get("sections"):
            problems.append(f"{key} needs a section index")
    problems += index_problems(manifest, pack_dir)
    return problems


def index_problems(manifest, pack_dir):
    """The section index must point at the exact heading lines of the hash-checked DNA file."""
    sec = manifest.get("sections")
    if not sec:
        return []
    key = sec.get("file", "dna")
    if key not in manifest["files"]:
        return [f"sections.file points at undefined file key {key}"]
    p = pack_dir / manifest["files"][key]["path"]
    if not p.exists():
        return []
    lines = p.read_text(encoding="utf-8").splitlines()
    out, seen = [], set()
    for sid, level, n, head in sec.get("index", []):
        if sid in seen:
            out.append(f"section id {sid} listed twice")
        seen.add(sid)
        if not (1 <= n <= len(lines)) or lines[n - 1].rstrip() != head:
            out.append(f"section {sid}: line {n} is not its heading '{head[:50]}'")
    for stage, ids in manifest.get("bind_always", {}).items():
        if stage.startswith("_"):
            continue
        for sid in ids:
            if sid not in seen:
                out.append(f"bind_always.{stage}: unknown section {sid}")
    for key in ("identity", "tier_summary"):
        for sid in manifest.get(key, []):
            if sid not in seen:
                out.append(f"{key}: unknown section {sid}")
    return out


def section_ranges(manifest, pack_dir):
    """id -> (first line, last line, heading). A section runs until the next indexed heading of the same or higher level."""
    sec = manifest.get("sections")
    if not sec:
        return {}, None
    p = pack_dir / manifest["files"][sec.get("file", "dna")]["path"]
    lines = p.read_text(encoding="utf-8").splitlines()
    idx = sorted(sec["index"], key=lambda r: r[2])
    out = {}
    for i, (sid, level, n, head) in enumerate(idx):
        if sid == "END":
            continue
        end = len(lines)
        for sid2, level2, n2, _ in idx[i + 1:]:
            if level2 <= level:
                end = n2 - 1
                break
        while end > n and not lines[end - 1].strip():
            end -= 1
        out[sid] = (n, end, head)
    return out, lines


ROMAN = re.compile(r"^(?:PHẦN\s+)?([IVX]+)[\.:]?(?:\s|$)", re.I)
CODE = re.compile(r"^(?:Module\s+)?([A-Z]{1,2}\d{1,2})[\.:]?(?:\s|$)")
NUM = re.compile(r"^(\d+(?:\.\d+)*)\.?(?:\s|$)")
TIER = re.compile(r"^TẦNG\s+(\d)", re.I)


def slug(text, n=2):
    import unicodedata
    t = unicodedata.normalize("NFD", text.replace("đ", "d").replace("Đ", "D"))
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    words = re.findall(r"[A-Za-z0-9]+", t)
    return "-".join(w.upper() for w in words[:n]) or "X"


def build_index(path: Path):
    """Section index of a markdown DNA, from its own '#' heading lines (nothing is renamed or summarized).
    Levels: '#' = 0 (title/END markers), '##' = 1, '###' = 2, '####' = 3. Ids, in order of preference:
    roman part (I, II…), letter code (C1, A12, R3, T1), tier heading (TANG1), dotted number (0.3) — a plain number
    under a roman part gets that part as prefix (I.3) — else parent + slug. Repeated ids get -2, -3."""
    lines = path.read_text(encoding="utf-8").splitlines()
    out, seen, parents = [], {}, {}
    for n, line in enumerate(lines, 1):
        m = re.match(r"^(#{1,6})\s+(.*\S)\s*$", line)
        if not m:
            continue
        level, text = len(m.group(1)) - 1, m.group(2).strip("* ")
        if level == 0:
            sid = "TITLE" if not out else ("END" if re.search(r"KẾT THÚC|END", text, re.I) else slug(text))
        elif (r := ROMAN.match(text)) and level <= 2 and not NUM.match(text):
            sid = r.group(1).upper()
        elif c := CODE.match(text):
            sid = c.group(1)
        elif t := TIER.match(text):
            sid = f"TANG{t.group(1)}"
        elif (d := NUM.match(text)):
            num = d.group(1)
            par = next((parents[k] for k in sorted(parents, reverse=True) if k < level), None)
            sid = num if "." in num or not par or not ROMAN.fullmatch(par + " ") and not re.fullmatch(r"[IVX]+", par) else f"{par}.{num}"
        else:
            par = next((parents[k] for k in sorted(parents, reverse=True) if k < level), None)
            sid = (f"{par}." if par and level > 1 else "") + ("HEAD" if n <= 3 and level == 1 else slug(text))
        base, k = sid, 1
        while sid in seen:
            k += 1
            sid = f"{base}-{k}"
        seen[sid] = n
        parents = {lv: s for lv, s in parents.items() if lv < level}
        parents[level] = sid
        out.append([sid, level, n, line.rstrip()])
    return out


def cmd_index(path_arg):
    p = Path(path_arg)
    if not p.is_absolute():
        p = ROOT / p
    print(json.dumps(build_index(p), ensure_ascii=False, indent=1))


def cmd_list():
    reg = registry()
    print("DNA có sẵn:")
    for gid, g in reg["genres"].items():
        print(f"  {gid}  {g['name']}")
    print("Thể loại đã biết nhưng CHƯA có DNA (workflow sẽ dừng nếu chọn):")
    for gid, name in reg.get("known_without_dna", {}).items():
        print(f"  {gid}  {name}")


def cmd_resolve(gid):
    manifest, pack_dir = load_pack(gid)
    problems = verify(manifest, pack_dir)
    if problems:
        die(5, "PACK BROKEN:\n  " + "\n  ".join(problems))
    out = {"genre": gid, "name": manifest["name"], "dna_version": manifest.get("dna_version"),
           "approved": manifest.get("approved", False), "files": {}, "load_at": manifest["load_at"]}
    if not out["approved"]:
        die(5, f"PACK NOT APPROVED: {gid} chưa được chủ dự án duyệt; không nạp.")
    for key, f in manifest["files"].items():
        p = pack_dir / f["path"]
        out["files"][key] = {"path": str(p), "sha256": sha256(p),
                             "first_line": p.read_text(encoding="utf-8").splitlines()[0].strip()}
    print(json.dumps(out, ensure_ascii=False, indent=2))


def cmd_files(gid, stage):
    if stage not in STAGES:
        die(5, f"unknown stage {stage}; stages: {', '.join(STAGES)}")
    manifest, pack_dir = load_pack(gid)
    problems = verify(manifest, pack_dir)
    if problems:
        die(5, "PACK BROKEN:\n  " + "\n  ".join(problems))
    keys = manifest["load_at"].get(stage, [])
    if any(k.startswith("@") for k in keys):
        die(2, f"{gid} nạp trích đoạn ở bước {stage} ({', '.join(k for k in keys if k.startswith('@'))}): "
               "dùng `tools/dna.py stage-files <run> {stage}`.")
    for k in keys:
        print(pack_dir / manifest["files"][k]["path"])


def checked_pack(gid):
    manifest, pack_dir = load_pack(gid)
    problems = verify(manifest, pack_dir)
    if problems:
        die(5, "PACK BROKEN:\n  " + "\n  ".join(problems))
    return manifest, pack_dir


def cmd_sections(gid):
    manifest, pack_dir = checked_pack(gid)
    ranges, _ = section_ranges(manifest, pack_dir)
    if not ranges:
        print(f"{gid}: DNA này chưa có chỉ mục mục (manifest không có 'sections'). Chỉ đọc toàn văn.")
        return
    # whole-document part wrappers (level 0, e.g. "PHẦN I/II" of a DNA that carries its own audit) are not listed;
    # a heading-level part I / II of a DNA written with # headings is a real section and is listed
    wrappers = {r[0] for r in manifest["sections"]["index"] if r[0] in ("I", "II") and r[1] == 0}
    for sid, (a, b, head) in sorted(ranges.items(), key=lambda kv: kv[1][0]):
        if sid in wrappers:
            continue
        print(f"{sid:<10} dòng {a}–{b}  {head[:90]}")


def excerpt_text(manifest, pack_dir, ids):
    """Verbatim text of the given sections; a section already inside an earlier printed one is not repeated."""
    ranges, lines = section_ranges(manifest, pack_dir)
    bad = [i for i in ids if i not in ranges]
    if bad:
        die(7, f"UNKNOWN SECTION: {', '.join(bad)}. Mã hợp lệ: tools/dna.py sections <MÃ>.")
    chosen = sorted(dict.fromkeys(ids), key=lambda i: (ranges[i][0], -ranges[i][1]))
    out, printed = [], []
    for sid in chosen:
        a, b, _ = ranges[sid]
        if any(pa <= a and b <= pb for pa, pb in printed):
            continue
        printed.append((a, b))
        out.append(f"=== {sid} · dòng {a}–{b} · nguyên văn ===")
        out += lines[a - 1:b]
        out.append("")
    return "\n".join(out)


def cmd_excerpt(gid, ids):
    manifest, pack_dir = checked_pack(gid)
    if not manifest.get("sections"):
        die(7, f"{gid}: DNA này chưa có chỉ mục mục; không trích được theo mã.")
    print(excerpt_text(manifest, pack_dir, ids))


EMPTY_CELL = {"", "—", "-", "–", "none", "không"}
ID_TOKEN = re.compile(r"^(?:([A-Z][A-Z_]+[A-Z]):)?(.+)$")


def split_id(token, main):
    """'HE_THONG:A6' -> ('HE_THONG', 'A6'); 'A6' -> (main, 'A6'). Aliases of the registry are honoured."""
    m = ID_TOKEN.match(token.strip())
    pack = canon(m.group(1)) if m.group(1) else main
    return pack, m.group(2)


def plan_bindings(plan: Path):
    """{episode: [section tokens]} from the `DNA (mục)` column of the episode table; None if the column is absent."""
    if not plan.exists():
        return None
    col, out = None, {}
    for line in plan.read_text(encoding="utf-8").splitlines():
        s = line.strip()
        if not s.startswith("|"):
            if col is not None:
                break  # end of the episode table
            continue
        cells = [c.strip() for c in s.strip("|").split("|")]
        if col is None:
            if cells and cells[0].lower().startswith("ep"):
                col = next((i for i, c in enumerate(cells) if c.lower().startswith("dna")), None)
            continue
        if re.fullmatch(r"\d+", cells[0]) and col < len(cells):
            ids = [t.strip("` ") for t in re.split(r"[,;\s]+", cells[col]) if t.strip("` ").lower() not in EMPTY_CELL]
            out[int(cells[0])] = ids
    return out if col is not None else None


# ---------- run level: roles, the film's DNA profile, stage loads ----------
def run_dir(run_arg) -> Path:
    run = Path(run_arg)
    return run if run.is_absolute() else ROOT / run


ROLE_LINE = re.compile(r"^DNA-ROLE:\s*([A-Za-z_]+)\s+(co-dominant|supporting|shell)\b", re.M)


def intake_roles(text):
    """[(id, role)] from 00-intake.md: the first `GENRE:` line is the main DNA, then every `DNA-ROLE:` line."""
    m = re.search(r"^GENRE:\s*([A-Za-z_]+)", text, re.M)
    if not m:
        return []
    out = [(canon(m.group(1)), "main")]
    for gid, role in ROLE_LINE.findall(text):
        gid = canon(gid)
        if gid not in [g for g, _ in out]:
            out.append((gid, role))
    return out


def run_roles(run: Path):
    """[(id, role)], main first. run.json is the record (runner/step 0 writes it); a run without `dna_roles` has one DNA."""
    rj = run / "run.json"
    if rj.exists():
        j = json.loads(rj.read_text(encoding="utf-8"))
        if j.get("genre"):
            return [(canon(j["genre"]), "main")] + [(canon(r["id"]), r["role"]) for r in j.get("dna_roles", [])
                                                     if r.get("role") != "main"]
    it = run / "00-intake.md"
    return intake_roles(it.read_text(encoding="utf-8")) if it.exists() else []


USE_LINE = re.compile(r"^\s*(?:[-*]\s*)?`?DNA-USE:\s*([A-Za-z_]+)\s*`?\s*(.*?)`?\s*$", re.M)


def dna_use(run: Path, main):
    """{pack: [ids]} — the film's DNA profile: `DNA-USE:` lines of 01-story-design.md (`## DNA`)."""
    p = run / "01-story-design.md"
    out = {}
    if p.exists():
        for gid, rest in USE_LINE.findall(p.read_text(encoding="utf-8")):
            pack = canon(gid)
            for t in re.split(r"[,;\s]+", rest.strip("` ")):
                t = t.strip("`.")
                if t and t.lower() not in EMPTY_CELL:
                    out.setdefault(pack, []).append(split_id(t, pack)[1])
    return out


def plan_ids(run: Path, main, eps=None):
    """{pack: [ids]} placed in the episode plan column (all episodes, or the given ones)."""
    out = {}
    for e, toks in (plan_bindings(run / "02-episode-plan.md") or {}).items():
        if eps is None or e in eps:
            for t in toks:
                pack, sid = split_id(t, main)
                out.setdefault(pack, []).append(sid)
    return out


def role_load(manifest, role, stage):
    if role == "main":
        return list(manifest["load_at"].get(stage, []))
    return list(manifest.get("role_load", {}).get(role, DEFAULT_ROLE_LOAD[role]).get(stage, []))


def excerpt_ids(manifest, key, use):
    return {"@identity": manifest.get("identity", []), "@tiers": manifest.get("tier_summary", []),
            "@always": manifest.get("bind_always", {}).get("write", []),
            "@use": manifest.get("tier_summary", []) + use}[key]


def stage_files(run: Path, stage):
    """[(id, role, path)] the reader of `stage` must load, for every role of the run. File keys are the pack's files;
    excerpt keys are cut verbatim into one file per DNA under <run>/.runner/dna/ (regenerated on every call)."""
    if stage not in STAGES:
        die(5, f"unknown stage {stage}; stages: {', '.join(STAGES)}")
    roles = run_roles(run)
    if not roles:
        die(2, f"{run}: chưa có vai trò DNA (run.json / 00-intake.md không có dòng GENRE)")
    main = roles[0][0]
    use, placed = dna_use(run, main), plan_ids(run, main)
    out = []
    for gid, role in roles:
        if role == "shell":
            continue
        manifest, pack_dir = checked_pack(gid)
        if not manifest.get("approved", False):
            die(5, f"PACK NOT APPROVED: {gid} chưa được chủ dự án duyệt; không nạp.")
        keys = role_load(manifest, role, stage)
        want = []
        for k in keys:
            if k.startswith("@"):
                want += excerpt_ids(manifest, k, use.get(gid, []) + placed.get(gid, []))
            elif k in manifest["files"]:
                out.append((gid, role, pack_dir / manifest["files"][k]["path"]))
        if want:
            ranges, _ = section_ranges(manifest, pack_dir)
            bad = sorted({i for i in want if i not in ranges})
            if bad:
                die(7, f"UNKNOWN SECTION ({gid}): {', '.join(bad)} — trong DNA-USE của 01-story-design.md hoặc cột `DNA (mục)`. "
                       f"Mã hợp lệ: tools/dna.py sections {gid}.")
            d = run / ".runner" / "dna"
            d.mkdir(parents=True, exist_ok=True)
            f = d / f"{gid}.{stage}.md"
            dna_name = manifest["files"][manifest["sections"].get("file", "dna")]["path"]
            body = (f"# Trích nguyên văn {gid} ({manifest['name']}) — vai trò {role}, bước {stage}\n"
                    f"Nguồn: genres/{pack_dir.name}/{dna_name} (đã kiểm mã băm). Cắt theo mã mục, không tóm tắt. "
                    f"Mục khác của DNA này: đọc đúng dòng theo `tools/dna.py sections {gid}`.\n"
                    f"Mục: {', '.join(dict.fromkeys(want))}\n\n" + excerpt_text(manifest, pack_dir, want) + "\n")
            f.write_text(body, encoding="utf-8", newline="\n")
            out.append((gid, role, f))
    return out


def cmd_stage_files(run_arg, stage):
    for _, _, p in stage_files(run_dir(run_arg), stage):
        print(p)


def cmd_roles(run_arg):
    run = run_dir(run_arg)
    roles = run_roles(run)
    if not roles:
        die(2, f"{run}: chưa có vai trò DNA")
    for gid, role in roles:
        print(f"{gid}\t{role}")


def cmd_bind(run_arg, eps, loaded=()):
    run = run_dir(run_arg)
    rj = run / "run.json"
    if not rj.exists():
        die(2, f"no run.json in {run}")
    roles = [r for r in run_roles(run) if r[1] != "shell"]
    main = roles[0][0]
    binds = plan_bindings(run / "02-episode-plan.md")
    packs = {}
    for gid, role in roles:
        packs[gid] = (role,) + checked_pack(gid)
    if binds is not None:
        bad = []
        for e in eps:
            for t in binds.get(e, []):
                pack, sid = split_id(t, main)
                if pack not in packs:
                    bad.append(f"{t} (DNA {pack} không có trong bảng vai trò của lượt chạy)")
                elif not packs[pack][1].get("sections"):
                    continue            # no index: nothing can be cut by id (message below, as before)
                elif sid not in section_ranges(packs[pack][1], packs[pack][2])[0]:
                    bad.append(t)
        if bad:
            die(7, f"UNKNOWN SECTION trong cột `DNA (mục)` của 02-episode-plan.md: {', '.join(sorted(set(bad)))}. "
                   "Mã hợp lệ: tools/dna.py sections <MÃ>.")
    blocks = []
    for gid, (role, manifest, pack_dir) in packs.items():
        if not manifest.get("sections"):
            if gid == main:
                print(f"{gid}: DNA này chưa có chỉ mục mục; bước này chỉ dựa vào bản đọc toàn văn.")
                return
            continue
        always = manifest.get("bind_always", {}).get("write", []) if role in ("main", "co-dominant") else []
        prefix = "" if gid == main else f"{gid}:"
        head = [f"# Đoạn DNA gắn với tập {', '.join(map(str, eps))} — nguyên văn từ "
                f"{manifest['files'][manifest['sections'].get('file', 'dna')]['path']} (đã kiểm mã băm)"
                + ("" if len(packs) == 1 else f" · {gid}, vai trò {role}"),
                f"Áp cho mọi tập: {', '.join(prefix + a for a in always) or '(không)'}"]
        want = list(always)
        if binds is None:
            head.append("Bảng tập không có cột `DNA (mục)`: chỉ có các mục áp cho mọi tập.")
        else:
            for e in eps:
                ids = [split_id(t, main)[1] for t in binds.get(e, []) if split_id(t, main)[0] == gid]
                head.append(f"Ep{e}: {', '.join(prefix + i for i in ids) if ids else '(không gắn mục riêng)'}")
                want += ids
        if gid != main and not want:
            continue
        if gid in loaded:        # E 06/12/2026: the whole DNA is in this call's load; point at the lines, do not paste twice
            rng = section_ranges(manifest, pack_dir)[0]
            seen = list(dict.fromkeys(w for w in want if w in rng))
            head[0] = head[0].replace("— nguyên văn từ", "— đã nạp toàn văn ở bước này:")
            blocks.append("\n".join(head) + "\nĐọc lại đúng các dòng này của file đó: "
                          + "; ".join(f"{prefix}{w} dòng {rng[w][0]}–{rng[w][1]}" for w in seen))
            continue
        blocks.append("\n".join(head) + "\n\n" + excerpt_text(manifest, pack_dir, want))
    print("\n\n".join(blocks))


def use_coverage(run: Path):
    """Sections the film chose (`DNA-USE`) that would never reach the writer (P4 05/12/2026): not placed in the
    `DNA (mục)` column of any episode, not inside (or around) a section the writer always gets (`bind_always.write`
    of a main / co-dominant DNA), and not an identity or tier-map section of the manifest (those serve the role and
    design decisions, not the scenes).
    Only runs with the marker "mechanics": 1 (every run before 05/12/2026 is exempt). Returns problem lines."""
    rj = run / "run.json"
    if not rj.exists() or not json.loads(rj.read_text(encoding="utf-8")).get("mechanics"):
        return []
    roles = [r for r in run_roles(run) if r[1] != "shell"]
    if not roles or not (run / "02-episode-plan.md").exists():
        return []
    main = roles[0][0]
    use, placed, out = dna_use(run, main), plan_ids(run, main), []
    for gid, role in roles:
        if not use.get(gid):
            continue
        try:
            manifest, pack_dir = checked_pack(gid)
        except SystemExit:
            return [f"{gid}: pack không nạp được (tools/dna.py resolve {gid})"]
        rng = section_ranges(manifest, pack_dir)[0]
        if not rng:
            continue
        bound = list(placed.get(gid, [])) + (manifest.get("bind_always", {}).get("write", [])
                                              if role in ("main", "co-dominant") else [])
        spans = [rng[b][:2] for b in bound if b in rng]
        exempt = set(manifest.get("identity", [])) | set(manifest.get("tier_summary", []))   # role test, tier map
        miss = [i for i in use[gid] if i in rng and i not in exempt
                and not any((x <= rng[i][0] and rng[i][1] <= y) or (rng[i][0] <= x and y <= rng[i][1]) for x, y in spans)]
        if miss:
            prefix = "" if gid == main else f"{gid}:"
            out.append(f"DNA-USE {gid} ({role}): {', '.join(prefix + m for m in miss)} không gắn với tập nào trong cột "
                       "`DNA (mục)` của 02-episode-plan.md, nên người viết không bao giờ nhận nguyên văn mục này")
    return out


def cmd_lint_use(run_arg):
    probs = use_coverage(run_dir(run_arg))
    if probs:
        die(8, "DNA-USE COVERAGE:\n  " + "\n  ".join(probs) + "\nSửa: gắn mỗi mục vào cột `DNA (mục)` của tập mà cảnh "
               "thực hiện nó (thẻ 02), hoặc bỏ nó khỏi `DNA-USE` nếu thiết kế không thực sự dùng.")
    print("dna-use coverage: OK")


def adapter_section(manifest, pack_dir, letter):
    f = manifest["files"].get("adapter")
    if not f:
        return ""
    text = (pack_dir / f["path"]).read_text(encoding="utf-8")
    m = re.search(rf"^## {letter}\..*?(?=^## [A-Z]\.|\Z)", text, re.M | re.S)
    return m.group(0).strip() if m else ""


def cmd_catalog():
    """Short recognition entries of every approved DNA (adapter section B). Read before choosing roles."""
    reg = registry()
    print("# Danh mục DNA đã duyệt — nhận diện (ADAPTER mục B). Phép thử bản sắc nguyên văn: tools/dna.py identity <MÃ>\n")
    for gid, g in reg["genres"].items():
        manifest, pack_dir = checked_pack(gid)
        if not manifest.get("approved"):
            continue
        print(f"## {gid} — {manifest['name']} (DNA {manifest.get('dna_version')}; identity: "
              f"{', '.join(manifest.get('identity', [])) or 'không khai báo'})\n")
        print(adapter_section(manifest, pack_dir, "B") + "\n")
    if reg.get("known_without_dna"):
        print("## Chưa có DNA (là động cơ chính hoặc đồng chi phối → dừng; chỉ là mô típ → lớp vỏ)\n")
        for gid, name in reg["known_without_dna"].items():
            print(f"- {gid}: {name}")


def cmd_identity(gids):
    for gid in gids:
        manifest, pack_dir = checked_pack(gid)
        ids = manifest.get("identity", [])
        if not ids:
            print(f"## {gid}: manifest không khai báo 'identity' — đọc mục B của ADAPTER.md\n")
            print(adapter_section(manifest, pack_dir, "B") + "\n")
            continue
        print(f"## {gid} — {manifest['name']} · phép thử bản sắc, nguyên văn ({', '.join(ids)})\n")
        print(excerpt_text(manifest, pack_dir, ids))


def shared_files():
    files = [f for f in SHARED_FILES if f.exists()]
    for d in SHARED_DIRS:
        files += sorted(p for p in d.rglob("*.md"))
    return files


def cmd_lint():
    reg = registry()
    hits, broken = set(), []
    for gid, g in reg["genres"].items():
        mp = GENRES / g["manifest"]
        if not mp.exists():
            broken.append(f"{gid}: manifest missing ({mp})")
            continue
        manifest = json.loads(mp.read_text(encoding="utf-8"))
        terms = sorted({t.lower() for t in manifest.get("shared_lint_terms", [])})
        for f in shared_files():
            for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
                low = line.lower()
                if "lint-allow" in low:
                    continue
                for t in terms:
                    if t in low:
                        hits.add(f"{f.relative_to(ROOT)}:{n}: '{t}' (thuộc {gid})")
    if broken:
        die(5, "PACK BROKEN:\n  " + "\n  ".join(broken))
    if hits:
        die(6, "SHARED FILES CONTAIN GENRE TERMS:\n  " + "\n  ".join(sorted(hits)))
    print(f"lint-shared OK: {len(shared_files())} file dùng chung, không có thuật ngữ riêng của DNA nào "
          f"({len(reg['genres'])} DNA).")


def main(argv):
    if len(argv) < 2:
        die(2, __doc__)
    c = argv[1]
    if c == "list":
        cmd_list()
    elif c == "resolve" and len(argv) == 3:
        cmd_resolve(canon(argv[2]))
    elif c == "files" and len(argv) == 4:
        cmd_files(canon(argv[2]), argv[3])
    elif c == "lint-shared":
        cmd_lint()
    elif c == "index" and len(argv) == 3:
        cmd_index(argv[2])
    elif c == "sections" and len(argv) == 3:
        cmd_sections(canon(argv[2]))
    elif c == "excerpt" and len(argv) >= 4:
        cmd_excerpt(canon(argv[2]), [split_id(a, canon(argv[2]))[1] for a in argv[3:]])
    elif c == "catalog" and len(argv) == 2:
        cmd_catalog()
    elif c == "identity" and len(argv) >= 3:
        cmd_identity([canon(a) for a in argv[2:]])
    elif c == "roles" and len(argv) == 3:
        cmd_roles(argv[2])
    elif c == "lint-use" and len(argv) == 3:
        cmd_lint_use(argv[2])
    elif c == "stage-files" and len(argv) == 4:
        cmd_stage_files(argv[2], argv[3])
    elif c == "bind" and len(argv) in (5, 7) and argv[5:6] in ([], ["--loaded"]):
        loaded = [canon(x) for x in argv[6].split(",") if x] if len(argv) == 7 else []
        eps = ([int(x) for x in re.split(r"[,\s]+", argv[4]) if x] if argv[3] == "--eps"
               else list(range(int(argv[3]), int(argv[4]) + 1)))
        cmd_bind(argv[2], eps, loaded)
    else:
        die(2, __doc__)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv)
