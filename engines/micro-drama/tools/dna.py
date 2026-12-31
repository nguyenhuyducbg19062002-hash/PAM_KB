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
       … --at <stage>                                     #   a DNA that stage loads whole: line pointers, not text
  python -B -I tools/dna.py index <file.md>               # section index generated from the '#' headings of a DNA
  python -B -I tools/dna.py catalog                       # every approved DNA: name + adapter section B (recognition)
  python -B -I tools/dna.py identity <GENRE_ID> …         # identity sections (manifest 'identity'), VERBATIM
  python -B -I tools/dna.py roles <run>                   # DNA roles of a run (run.json; else 00-intake.md)
  python -B -I tools/dna.py stage-files <run> <stage>     # files to read at that stage for EVERY role of the run;
                                                          #   verbatim excerpts are written to <run>/.runner/dna/
  python -B -I tools/dna.py lint-use <run>                # every DNA-USE section reaches the writer (plan column / bind_always)
  python -B -I tools/dna.py ready <run>                   # may this run use the design-side stages of this version? (V2 only)
  python -B -I tools/dna.py after-draft <run> [--optional "<why>"]   # V2 design: ANTI-DEFAULTS, only after <run>/candidates.md
  python -B -I tools/dna.py catalog <run>                 # step 0: the identity tests this IDEA leaves to decide (NONE: none)
  python -B -I tools/dna.py choice <run>                  # step 0: does 00-intake.md keep the DNA choice written in input.md?

  python -B -I tools/dna.py pack <GENRE_ID> [--version V] [--sha SHA] [--library DIR]   # JSON for the Seedance pipeline

Registration: `genres/DNA INDEX.md` is the only list of DNAs (P4, 15/12/2026); this file is its only reader. A row needs an
id, a name, a version and a file. A pack folder may also hold manifest.json / ADAPTER.md (tuning of the six first DNAs: what
each stage loads, section ids, adapter); without them everything is derived from the DNA file itself.
A run keeps the DNA version it was given: run.json holds version and sha256 of every DNA file, and every run-level command
reads that file, whatever the index names today.

DNA V2 (A5, 16/12/2026): a manifest with `stage_views` / `role_views`. Intake, Story Design and Design QC read the views it
names, cut by its own line ranges: CORE and ANTI-DEFAULTS are separate files, a co-dominant DNA gives its role section (V2.1:
one more promise for the whole film), a supporting one its own (V2.1: one contribution). Those stages refuse a V1 DNA (the tag
V1_TAG holds the pipeline it was made for), V1 and V2 never meet in one film, and a film's DNA is only read by the manifest
made for that very file. From step 5 (A6, 17/12/2026) only the main DNA loads, as the view its manifest names for that stage;
the Blueprint carries the other roles. The index names V2.1 (genres/V2.1/, 20/12/2026); V2.0 (genres/V2/, the
only packs with an OPTIONAL file) and V1 (genres/<ID>/) stay for the films that recorded them.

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
import os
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


V1_TAG = "checkpoint-post-p4-20261215"          # the last version whose cards and tools are the V1 pipeline
DESIGN_SIDE = ("intake", "design", "episode_plan", "design_check")
SCRIPT_SIDE = {"write": "write", "fix": "write", "script_qc": "script_qc"}     # stage -> the pipeline stage its view is declared for
NO_MAIN = "NONE"                                # `GENRE: NONE`: no DNA carries the film; IDEA and RETENTION.md do
V1_STOP = ("Các bước nạp, thiết kế và kiểm thiết kế của bản này chỉ dùng DNA V2. {why} Không nạp DNA V1 theo luật V2. "
           f"Phim V1 (mới hoặc đang làm dở): chạy bằng tag {V1_TAG}.")
INDEX_NAME = "DNA INDEX.md"
PINS = {}                       # {id: {"version", "sha256"}} of the run being worked on (use_pins)


def registry():
    """The one list of DNAs, read from `genres/DNA INDEX.md`:
    {"genres": {id: {name, version, file, recognize}}, "known_without_dna": {id: name}, "aliases": {alias: id}}."""
    p = GENRES / INDEX_NAME
    if not p.exists():
        die(5, f"DNA INDEX: không có {p}")
    reg = {"genres": {}, "known_without_dna": {}, "aliases": {}}
    cols, bad = None, []
    for n, line in enumerate(p.read_text(encoding="utf-8-sig").splitlines(), 1):
        s = line.strip()
        if not s.startswith("|"):
            cols = None
            continue
        cells = [c.strip().strip("`").strip() for c in s.strip("|").split("|")]
        if cols is None:
            cols = [c.lower() for c in cells]
            continue
        if all(re.fullmatch(r":?-+:?", c) for c in cells) or not any(cells):
            continue
        row = dict(zip(cols, cells))
        gid = row.get("mã", "").upper().replace("-", "_").replace(" ", "_")
        if not re.fullmatch(r"[A-Z][A-Z0-9_]+", gid):
            bad.append(f"dòng {n}: Mã '{row.get('mã', '')}' phải là chữ in hoa không dấu, nối bằng _")
            continue
        if gid in reg["genres"] or gid in reg["known_without_dna"]:
            bad.append(f"dòng {n}: {gid} đăng ký hai lần")
            continue
        name = row.get("tên thể loại", "") or gid
        if "file" not in cols:
            reg["known_without_dna"][gid] = name
            continue
        ver = re.sub(r"^[vV]", "", row.get("phiên bản", ""))
        f = row.get("file", "").replace("\\", "/")
        if not ver or not f:
            bad.append(f"dòng {n}: {gid} thiếu {'Phiên bản' if not ver else 'File'}")
            continue
        if not (GENRES / f).is_file():
            bad.append(f"dòng {n}: {gid} trỏ tới file không có: genres/{f}")
            continue
        reg["genres"][gid] = {"name": name, "version": ver, "file": f, "recognize": row.get("nhận diện", "")}
        for a in re.split(r"[,;]", row.get("tên khác", "")):
            if a.strip():
                reg["aliases"][a.strip().upper().replace(" ", "_")] = gid
    if bad:
        die(5, f"DNA INDEX: genres/{INDEX_NAME} có dòng chưa đúng:\n  " + "\n  ".join(bad))
    return reg


def use_pins(run: Path):
    """Every DNA of this run is read in the version the run recorded (run.json `dna_files`, `dna_roles[].files`)."""
    PINS.clear()
    rj = run / "run.json"
    if not rj.exists():
        return
    j = json.loads(rj.read_text(encoding="utf-8"))
    for gid, ver, files in [(j.get("genre"), j.get("dna_version"), j.get("dna_files"))] + [
            (r.get("id"), r.get("dna_version"), r.get("files")) for r in j.get("dna_roles", [])]:
        sha = ((files or {}).get("dna") or {}).get("sha256")
        if gid and (sha or ver):
            PINS[canon(gid)] = {"version": ver, "sha256": sha}


def pinned_file(gid, pin, current: Path):
    """The library file a film recorded: by its sha256; by version number in the file name when no hash was recorded."""
    sha, ver = pin.get("sha256"), str(pin.get("version") or "")
    files = [current] + sorted(p for p in GENRES.rglob("*.md") if p != current and "_TEMPLATE" not in p.parts)
    if sha:
        hits = [p for p in files if sha256(p).startswith(sha)]          # a byte-identical copy may lie beside the pack's own file
        hit = next((p for p in hits if own_manifest(gid, p)[0]), hits[0] if hits else None)
    else:
        hit = next((p for p in files if p.name.upper().startswith(gid) and re.search(rf"V{re.escape(ver)}(?![\d.]*\d)", p.stem, re.I)), None)
    if not hit:
        die(5, f"DNA VERSION: phim này đã dùng {gid} V{ver or '?'}" + (f" (sha256 {sha[:12]}…)" if sha else "")
               + ", thư viện genres/ không còn file đó. Đặt lại đúng file cũ vào genres/ (không cần đăng ký). Không dùng bản khác thay thế.")
    return hit


def carry_index(old, path: Path):
    """Section index of another version of a DNA: a heading that is still there word for word keeps its id; the rest of
    the file is indexed from its own '#' headings."""
    lines = [l.rstrip() for l in path.read_text(encoding="utf-8").splitlines()]
    out, at = [], 0
    for sid, level, _, head in sorted(old, key=lambda r: r[2]):
        n = next((i for i in range(at, len(lines)) if lines[i] == head), None)
        if n is not None:
            out.append([sid, level, n + 1, head])
            at = n + 1
    ids, taken = {r[0] for r in out}, {r[2] for r in out}
    for sid, level, n, head in build_index(path):
        if n not in taken:
            base, k = sid, 1
            while sid in ids:
                k += 1
                sid = f"{base}-{k}"
            ids.add(sid)
            out.append([sid, level, n, head])
    return sorted(out, key=lambda r: r[2])


def is_v2(manifest):
    return "stage_views" in manifest


def own_manifest(gid, path: Path):
    """(manifest, folder) made for exactly this DNA file, or (None, None). Never the one of another version."""
    for mp in [path.parent / "manifest.json"] + sorted(GENRES.rglob("manifest.json")):
        if mp.is_file() and "_TEMPLATE" not in mp.parts:
            m = json.loads(mp.read_text(encoding="utf-8"))
            if m.get("id") == gid and (mp.parent / m["files"]["dna"]["path"]).resolve() == path.resolve():
                return m, mp.parent
    return None, None


def build_manifest(gid, row, path: Path, tuned, version, pack_dir: Path):
    """What the tools need to know about a DNA file that no hand-made manifest describes: a newly registered DNA, or a
    version other than the one its manifest was made for (that one lends its adapter, loads and section ids)."""
    if tuned:
        m = json.loads(json.dumps(tuned))
        m["files"]["dna"] = {"path": Path(os.path.relpath(path, pack_dir)).as_posix(), "role": "DNA thể loại"}
        idx = carry_index((tuned.get("sections") or {}).get("index", []), path)
        ids = {r[0] for r in idx}
        m["sections"] = {"file": "dna", "index": idx} if idx else None
        for k in ("identity", "tier_summary"):
            m[k] = [i for i in tuned.get(k, []) if i in ids]
        m["bind_always"] = {s: [i for i in v if i in ids] for s, v in tuned.get("bind_always", {}).items() if not s.startswith("_")}
    else:
        idx = build_index(path)
        full = {s: ([] if s == "intake" else ["dna"]) for s in STAGES}
        other = {**full, "write": [], "fix": []} if idx else full       # with ids the writer gets the episodes' sections (bind)
        m = {"files": {"dna": {"path": path.name, "role": "DNA thể loại"}}, "load_at": full,
             "role_load": {"co-dominant": other, "supporting": other}, "sections": {"file": "dna", "index": idx} if idx else None}
    m.update({"id": gid, "name": row["name"], "dna_version": version, "approved": True})
    return m


def sha256(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def die(code: int, msg: str):
    print(msg)
    sys.exit(code)


def canon(gid: str) -> str:
    """Registry aliases (an old or short id the owner may write) → the pack id. Explicit table, never a guess."""
    gid = gid.strip().upper()
    return registry().get("aliases", {}).get(gid, gid)


def load_pack(gid: str, borrow=False):
    """(manifest, folder) of the DNA file in use: the one the run pinned, else the one the index names.
    A pinned file that is no longer the current one needs the manifest made for it: the current manifest describes another
    text, so a film read through it would not get the sections it was made with (A2 H.1). `borrow` keeps the old behaviour for
    the two readers that only look sections up in that exact file: `pack` (Seedance) and the gate's DNA-USE check."""
    reg = registry()
    gid = canon(gid)
    if gid in reg["genres"]:
        row = reg["genres"][gid]
        current = GENRES / row["file"]
        pin = PINS.get(gid)
        path = pinned_file(gid, pin, current) if pin else current
        version = row["version"] if path == current else (pin.get("version") or "?")
        own, folder = own_manifest(gid, path)
        if own:
            if path == current and str(own.get("dna_version")) != row["version"]:
                die(5, f"DNA INDEX: {gid} ghi phiên bản {row['version']} nhưng file {path.name} là bản {own.get('dna_version')} "
                       "(manifest). Sửa cột Phiên bản, hoặc trỏ cột File tới file của bản mới.")
            return own, folder
        near = [(p, json.loads(p.read_text(encoding="utf-8")))
                for p in (current.parent / "manifest.json", GENRES / gid / "manifest.json") if p.exists()]
        if path != current:                 # A9: an older V1 file is described by the last V1 manifest, not by the V2 in use
            near.sort(key=lambda pm: is_v2(pm[1]))
        mpath, tuned = near[0] if near else (None, None)
        if tuned and tuned.get("id") != gid:
            tuned = None
        if path != current and tuned and not borrow:
            die(5, f"DNA VERSION: phim này dùng {gid} V{version} ({path.name}); manifest hiện có được lập cho bản khác "
                   f"(V{tuned.get('dna_version')}), nên không tái tạo được đúng bộ mục phim đã dùng. Không mượn manifest khác "
                   f"phiên bản. Chạy phim này bằng tag hoặc checkpoint của nó (bản V1 gần nhất: {V1_TAG}).")
        if tuned and is_v2(tuned):          # a V1 file beside a V2 manifest, or a V2 file without its own: nothing to lend
            tuned = None
        pack_dir = mpath.parent if tuned else path.parent
        return build_manifest(gid, row, path, tuned, version, pack_dir), pack_dir
    if gid in reg.get("known_without_dna", {}):
        have = ", ".join(reg["genres"]) or "(none)"
        die(3, (f"NO DNA: thể loại {gid} ({reg['known_without_dna'][gid]}) CHƯA CÓ DNA được duyệt.\n"
                f"Workflow dừng ở bước nạp. Không dùng DNA của thể loại khác thay thế.\n"
                f"DNA hiện có: {have}. Muốn chạy truyện này dưới một DNA đang có, chủ dự án phải ghi rõ GENRE tương ứng trong IDEA.\n"
                f"Muốn bổ sung DNA cho {gid}: thêm file vào genres/ và một dòng vào genres/{INDEX_NAME}."))
    known = ", ".join(list(reg["genres"]) + list(reg.get("known_without_dna", {})))
    die(4, f"UNKNOWN GENRE: '{gid}' không có trong genres/{INDEX_NAME}. Mã đã biết: {known}. Không đoán, không thay thế.")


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
    for stage, keys in manifest.get("load_at", {}).items():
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
    if is_v2(manifest):
        return v2_index_problems(manifest, pack_dir)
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


def v2_index_problems(manifest, pack_dir):
    """V2: [id, first line, last line, heading], written by hand, so every range is checked against the file itself."""
    p = pack_dir / manifest["files"]["dna"]["path"]
    if not p.exists():
        return []
    lines, out, seen = p.read_text(encoding="utf-8").splitlines(), [], {}
    heads = [n for n, l in enumerate(lines, 1) if re.match(r"^#{1,6} ", l)]
    depth = lambda n: len(lines[n - 1]) - len(lines[n - 1].lstrip("#"))     # noqa: E731
    for sid, a, b, head in manifest["sections"]["index"]:
        if sid in seen:
            out.append(f"section id {sid} listed twice")
        seen[sid] = (a, b)
        if not (1 <= a <= len(lines)) or lines[a - 1].rstrip() != head or a not in heads:
            out.append(f"section {sid}: line {a} is not its heading '{head[:50]}'")
            continue
        end = next((n - 1 for n in heads if n > a and depth(n) <= depth(a)), len(lines))
        while end > a and not lines[end - 1].strip():
            end -= 1
        if b != end:
            out.append(f"section {sid}: ends at line {end}, not {b}")
    for kind in ("stage_views", "role_views"):
        for name, v in manifest.get(kind, {}).items():
            ids = v.get("sections", [])
            out += [f"{kind}.{name}: unknown section {i}" for i in ids if i not in seen]
            size = sum(len("\n".join(lines[seen[i][0] - 1:seen[i][1]])) for i in ids if i in seen)
            if v.get("max_chars") and size > v["max_chars"]:
                out.append(f"{kind}.{name}: {size} characters, limit {v['max_chars']}")
    return out


def section_ranges(manifest, pack_dir):
    """id -> (first line, last line, heading). A section runs until the next indexed heading of the same or higher level."""
    sec = manifest.get("sections")
    if not sec:
        return {}, None
    p = pack_dir / manifest["files"][sec.get("file", "dna")]["path"]
    lines = p.read_text(encoding="utf-8").splitlines()
    if is_v2(manifest):
        return {sid: (a, b, head) for sid, a, b, head in sec["index"]}, lines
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
        manifest, pack_dir = checked_pack(gid)
        n = len((manifest.get("sections") or {}).get("index", []))
        print(f"  {gid}  {g['name']}  V{manifest.get('dna_version')}  genres/{g['file']}  ({n or 'không có'} mã mục)")
    print("Thể loại đã biết nhưng CHƯA có DNA (workflow sẽ dừng nếu chọn):")
    for gid, name in reg.get("known_without_dna", {}).items():
        print(f"  {gid}  {name}")


def cmd_resolve(gid):
    manifest, pack_dir = load_pack(gid)
    problems = verify(manifest, pack_dir)
    if problems:
        die(5, "PACK BROKEN:\n  " + "\n  ".join(problems))
    out = {"genre": gid, "name": manifest["name"], "dna_version": manifest.get("dna_version"),
           "approved": manifest.get("approved", False), "files": {},
           **({"stage_views": manifest["stage_views"]} if is_v2(manifest) else {"load_at": manifest["load_at"]})}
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
    if is_v2(manifest):
        die(2, f"{gid} là DNA V2, nạp theo view của từng vai trò: dùng `tools/dna.py stage-files <run> {stage}`.")
    keys = manifest["load_at"].get(stage, [])
    if any(k.startswith("@") for k in keys):
        die(2, f"{gid} nạp trích đoạn ở bước {stage} ({', '.join(k for k in keys if k.startswith('@'))}): "
               "dùng `tools/dna.py stage-files <run> {stage}`.")
    for k in keys:
        print(pack_dir / manifest["files"][k]["path"])


def checked_pack(gid, borrow=False):
    manifest, pack_dir = load_pack(gid, borrow)
    problems = verify(manifest, pack_dir)
    if problems:
        die(5, "PACK BROKEN:\n  " + "\n  ".join(problems))
    return manifest, pack_dir


def dna_path(manifest, pack_dir):
    return (pack_dir / manifest["files"]["dna"]["path"]).resolve()


def cmd_pack(gid, args):
    """The DNA file itself, for a reader outside this repo (Seedance): path, hash, section index of the version asked for."""
    opt = {args[i]: args[i + 1] for i in range(0, len(args) - 1, 2)}
    if opt.get("--sha") or opt.get("--version"):
        PINS[canon(gid)] = {"version": opt.get("--version"), "sha256": opt.get("--sha")}
    gid = canon(gid)
    manifest, pack_dir = checked_pack(gid, borrow=True)
    p = dna_path(manifest, pack_dir)
    print(json.dumps({"id": gid, "name": manifest["name"], "version": manifest.get("dna_version"), "path": str(p), "sha256": sha256(p),
                      "index": (manifest.get("sections") or {}).get("index", [])}, ensure_ascii=False))


def cmd_sections(gid, run=None):
    if run:
        use_pins(run_dir(run))
    manifest, pack_dir = checked_pack(gid)
    if run:
        print(f"File: {dna_path(manifest, pack_dir)}")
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


def run_packs(run: Path):
    """([(id, role)], {id: (manifest, folder)}) of a run; stops when V1 and V2 DNAs meet in it."""
    use_pins(run)
    roles = run_roles(run)
    if not roles:
        die(2, f"{run}: chưa có vai trò DNA (run.json / 00-intake.md không có dòng GENRE)")
    if roles[0][0] == NO_MAIN and any(r == "co-dominant" for _, r in roles):
        die(5, "NO MAIN DNA: không có DNA chính thì không có DNA đồng chi phối. Xếp DNA đó làm chính, hoặc bỏ nó.")
    packs = {g: checked_pack(g) for g, r in roles if r != "shell" and g != NO_MAIN}
    v2 = sorted(g for g, (m, _) in packs.items() if is_v2(m))
    if v2 and len(v2) != len(packs):
        die(5, f"KHÔNG TRỘN DNA V1 VÀ V2 trong một phim: V2 {', '.join(v2)}; V1 {', '.join(sorted(set(packs) - set(v2)))}.")
    for g, (m, _) in packs.items():
        if not m.get("approved", False):
            die(5, f"PACK NOT APPROVED: {g} chưa được chủ dự án duyệt; không nạp.")
    return roles, packs


def cmd_ready(run_arg):
    """Before step 0 the library must be V2; after it, the DNAs the run recorded."""
    run = run_dir(run_arg)
    if run_roles(run):
        _, packs = run_packs(run)
        if packs:
            if all(is_v2(m) for m, _ in packs.values()):
                return print("V2")
            die(5, V1_STOP.format(why=f"Lượt chạy này dùng DNA V1: {', '.join(packs)}."))
    v1 = [g for g in registry()["genres"] if not is_v2(load_pack(g)[0])]
    if v1:
        die(5, V1_STOP.format(why=f"genres/{INDEX_NAME} đang trỏ tới DNA V1: {', '.join(v1)}."))
    print("V2")


def v2_file(run: Path, gid, manifest, pack_dir, ids, name, what):
    """One verbatim extract of a V2 DNA under <run>/.runner/dna/. Its first line is the DNA's own (gate.py STANDARD-FILES)."""
    d = run / ".runner" / "dna"
    d.mkdir(parents=True, exist_ok=True)
    lines = dna_path(manifest, pack_dir).read_text(encoding="utf-8").splitlines()
    f = d / f"{gid}.{name}.md"
    f.write_text(f"{lines[0]}\n\nTrích nguyên văn: {what}.\n\n" + excerpt_text(manifest, pack_dir, ids) + "\n",
                 encoding="utf-8", newline="\n")
    return f


def v2_view(manifest, stage):
    """(CORE ids, ANTI-DEFAULTS ids) of the stage view that serves this pipeline stage."""
    ids = next((v["sections"] for v in manifest["stage_views"].values() if stage in v.get("pipeline_stages", [])), [])
    anti = [r[0] for r in manifest["sections"]["index"] if "ANTI-DEFAULTS" in r[3]]
    return [i for i in ids if i not in anti], [i for i in ids if i in anti]


def v2_stage_files(run: Path, stage, roles, packs):
    """Main: the stage view (design: CORE only, ANTI-DEFAULTS waits for `after-draft`; design_check: both, two files).
    Co-dominant and supporting: the section their role view names (supporting at design only). Episode plan: no DNA.
    From step 5 the Blueprint carries what the other roles gave: only the main DNA loads, and the fixer reads what the writer read."""
    if stage in SCRIPT_SIDE:
        view = SCRIPT_SIDE[stage]
        return [(g, r, v2_file(run, g, *packs[g], v2_view(packs[g][0], view)[0], f"{view}.core", "CORE"))
                for g, r in roles if r == "main" and g in packs]
    out = []
    for gid, role in roles:
        if gid not in packs or stage == "episode_plan":
            continue
        m, d = packs[gid]
        if stage == "intake":
            out.append((gid, role, v2_file(run, gid, m, d, v2_view(m, stage)[0], "intake", "phép thử nhận diện")))
        elif role == "main":
            core, anti = v2_view(m, stage)
            out.append((gid, role, v2_file(run, gid, m, d, core, f"{stage}.core", "CORE")))
            if stage == "design_check":
                out.append((gid, role, v2_file(run, gid, m, d, anti, f"{stage}.anti", "ANTI-DEFAULTS, chỉ để đặt câu hỏi")))
        elif role == "co-dominant" or stage == "design":
            v = m["role_views"][role]
            out.append((gid, role, v2_file(run, gid, m, d, v["sections"], f"{stage}.role", v["use"].rstrip("."))))
    return out


TRIPLET = ("Story Engine", "Climax Action", "Victory Mechanism")


def cmd_after_draft(run_arg, why=None):
    """V2 Story Design: ANTI-DEFAULTS of the main DNA do not exist for the designer until three candidate triplets are on
    file. OPTIONAL: only for a film that recorded V2.0, whose packs have that file."""
    run = run_dir(run_arg)
    roles, packs = run_packs(run)
    f = run / "candidates.md"
    text = f.read_text(encoding="utf-8") if f.exists() else ""
    short = [t for t in TRIPLET if len(re.findall(rf"{t}\W*[:—–-]\W*\w", text, re.I)) < 3]
    if short:
        die(2, f"CHƯA MỞ ANTI-DEFAULTS: {f.name} phải có đủ ba phương án, mỗi phương án một dòng `Story Engine:`, "
               f"`Climax Action:`, `Victory Mechanism:` (đang thiếu: {', '.join(short)}).")
    main = roles[0][0]
    if main not in packs:
        return print("NO MAIN DNA: không có file nào để đọc. Chọn phương án hấp dẫn nhất theo thẻ 01.")
    m, d = packs[main]
    if not is_v2(m):
        die(5, V1_STOP.format(why=f"{main} là DNA V1."))
    if why is not None and "optional" not in m["files"]:
        die(2, f"DNA V{m['dna_version']} không có phần OPTIONAL. Chạy lại lệnh này không kèm --optional.")
    print(v2_file(run, main, m, d, v2_view(m, "design")[1], "design.anti", "ANTI-DEFAULTS"))
    if why is not None:
        if len(why.split()) < 4:
            die(2, "OPTIONAL: ghi lý do cần mở (một câu).")
        src = d / m["files"]["optional"]["path"]
        dst = run / ".runner" / "dna" / f"{main}.design.optional.md"
        dst.write_bytes(src.read_bytes())
        with open(run / ".runner" / "dna" / "optional-opened.txt", "a", encoding="utf-8", newline="\n") as log:
            log.write(f"{main}: {why}\n")
        print(dst)


def stage_files(run: Path, stage):
    """[(id, role, path)] the reader of `stage` must load, for every role of the run. File keys are the pack's files;
    excerpt keys are cut verbatim into one file per DNA under <run>/.runner/dna/ (regenerated on every call)."""
    if stage not in STAGES:
        die(5, f"unknown stage {stage}; stages: {', '.join(STAGES)}")
    roles, packs = run_packs(run)
    if not packs or any(is_v2(m) for m, _ in packs.values()):
        return v2_stage_files(run, stage, roles, packs)
    if stage in DESIGN_SIDE:
        die(5, V1_STOP.format(why=f"Lượt chạy này dùng DNA V1: {', '.join(packs)}."))
    main = roles[0][0]
    use, placed = dna_use(run, main), plan_ids(run, main)
    out = []
    for gid, role in roles:
        if role == "shell":
            continue
        manifest, pack_dir = packs[gid]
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


def cmd_bind(run_arg, eps, loaded=(), at=None):
    """`at` = the stage of the call the text is for: a DNA that stage loads whole gets line pointers, not a second copy."""
    run = run_dir(run_arg)
    rj = run / "run.json"
    if not rj.exists():
        die(2, f"no run.json in {run}")
    if at:
        whole = {p.resolve() for _, _, p in stage_files(run, at)}
        loaded = [g for g, r in run_roles(run) if r != "shell" and dna_path(*checked_pack(g)) in whole]
    use_pins(run)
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
    use_pins(run)
    roles = [r for r in run_roles(run) if r[1] != "shell" and r[0] != NO_MAIN]
    if not roles or not (run / "02-episode-plan.md").exists():
        return []
    main = roles[0][0]
    use, placed, out = dna_use(run, main), plan_ids(run, main), []
    for gid, role in roles:
        if not use.get(gid):
            continue
        try:
            manifest, pack_dir = checked_pack(gid, borrow=True)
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


def own_words(row, manifest, pack_dir):
    """Recognition of a DNA without an adapter: the index's own cell, the headings and the opening lines, as written."""
    p = dna_path(manifest, pack_dir)
    lines = [l for l in p.read_text(encoding="utf-8").splitlines() if l.strip()]
    heads = [l for l in lines if re.match(r"^#{1,3}\s", l)][:40]
    return "\n".join([f"- Nhận diện (DNA INDEX): {row.get('recognize') or '(không ghi)'}", f"- File: {p}",
                      "- DNA này không có ADAPTER và không khai báo phép thử bản sắc: áp phép bỏ hẳn (WORKFLOW §1b) lên động cơ cảm xúc "
                      "mà DNA tự nêu. Phần đầu của file, nguyên văn:", "", *lines[:30], "", "- Các tiêu đề:", *heads])


def idea_choice(text):
    """The DNA choice written in the IDEA: [] = NONE, [ids] = these DNAs, None = it does not say (or says both).
    Machine lines win (`GENRE:`, `DNA-ROLE:`); then a `DNA: …` cell, and the unlabelled cells of an IDEA LAB header line
    (`… | BATCONG_QUABAO_V2.1.md | …`, `… | NONE | …`). Roles are never read here: step 0 decides them."""
    if re.search(r"^GENRE:", text, re.M):
        return [g for g, _ in intake_roles(text) if g != NO_MAIN]
    flat = lambda s: re.sub(r"[\s_–—/-]+", " ", s).strip(" .").lower()         # noqa: E731
    reg = registry()
    words = {g: {flat(x) for x in (g, r["name"], re.split("[–—-]", r["name"])[0])} for g, r in reg["genres"].items()}
    for a, g in reg["aliases"].items():
        words.get(g, set()).add(flat(a))
    none, ids = False, []
    for line in text.splitlines():
        cells = [re.sub(r"[*`]", "", c).strip(" \t#>-") for c in re.split(r"[|·]", line)]
        labels = [re.match(r"DNA\b[^:：]{0,20}[:：]\s*(.*)$", c) for c in cells]
        for c, lab in zip(cells, labels):
            if re.match(r"(NONE\b|[Kk]hông dùng)", lab.group(1) if lab else "") or ("|" in line and re.fullmatch(r"(DNA )?NONE", c)):
                none = True
                continue
            body = flat(lab.group(1) if lab else c)
            ids += [g for g, ws in words.items() if g not in ids and any(
                re.search(rf"(?<!\w){re.escape(w)}(?!\w)", body) if lab else
                (body == w and any(labels)) or ("|" in line and re.fullmatch(rf"{re.escape(w)}( dna)? v[\d.]+( md)?(\.md)?", body))
                for w in ws)]
    return None if none == bool(ids) else ids


def cmd_choice(run_arg):
    """What the Owner locked holds: NONE, and every `GENRE:` / `DNA-ROLE:` line with its role. DNAs an IDEA LAB header only
    names are proposals: step 0 decides their roles and may leave one without a role, but takes the main DNA from them."""
    run = run_dir(run_arg)
    text = (run / "input.md").read_text(encoding="utf-8")
    want, roles = idea_choice(text), intake_roles((run / "00-intake.md").read_text(encoding="utf-8"))
    got = [g for g, _ in roles if g != NO_MAIN]
    locked = [r for r in intake_roles(text) if r[1] != "shell"]           # only an IDEA with a GENRE: line has any
    show = lambda rs: ", ".join(f"{g} {r}" for g, r in rs if g != NO_MAIN) or "NONE"           # noqa: E731
    if locked:
        ok = all(r in roles for r in locked) and (locked[0][0] != NO_MAIN or set(got) <= {g for g, _ in locked})
    else:
        ok = want is None or (not got if not want else roles[:1] and roles[0][0] in want and set(got) <= set(want))
    if not ok:
        die(5, f"DNA LỆCH IDEA: IDEA {'khóa ' + show(locked) if locked else 'ghi ' + (', '.join(want) or 'NONE')}; 00-intake.md ghi "
               f"{show(roles)}. Sửa 00-intake.md theo IDEA; muốn khác thì chủ dự án ghi dòng `GENRE:` (và `DNA-ROLE:`) vào IDEA.")
    left = [g for g in want or [] if g not in got]
    print(f"DNA của phim: {show(roles)}." + (f" IDEA có nêu {', '.join(left)}; bước 0 không giao vai trò (lý do ở `## DNA ROLES`)." if left else ""))


def cmd_catalog(run_arg=None):
    """What step 0 compares the IDEA with: the identity test of every approved V2 DNA, verbatim and nothing else (V1: the
    recognition entries of adapter section B). Read before choosing roles. With a run: only what its IDEA leaves open."""
    reg = registry()
    if run_arg is not None:
        want = idea_choice((run_dir(run_arg) / "input.md").read_text(encoding="utf-8"))
        if want == []:
            return print("IDEA chọn NONE: không đọc DNA nào. Ghi `GENRE: NONE`, không ghi dòng `DNA-ROLE:`.")
        if want:
            print(f"IDEA đã nêu DNA: {', '.join(want)}. Chỉ xếp vai trò trong các DNA này.\n")
            return cmd_identity(want)
        print("IDEA không ghi lựa chọn DNA. Phép thử của mọi DNA đang dùng:\n")
    if reg["genres"] and all(is_v2(load_pack(g)[0]) for g in reg["genres"]):
        for gid in reg["genres"]:
            manifest, pack_dir = checked_pack(gid)
            if manifest.get("approved"):
                print(f"# {gid} — {manifest['name']}\n\n" + excerpt_text(manifest, pack_dir, v2_view(manifest, "intake")[0]))
        return
    print("# Danh mục DNA đã duyệt — nhận diện (ADAPTER mục B). Phép thử bản sắc nguyên văn: tools/dna.py identity <MÃ>\n")
    for gid, g in reg["genres"].items():
        manifest, pack_dir = checked_pack(gid)
        if not manifest.get("approved"):
            continue
        print(f"## {gid} — {manifest['name']} (DNA {manifest.get('dna_version')}; identity: "
              f"{', '.join(manifest.get('identity', [])) or 'không khai báo'})\n")
        print((adapter_section(manifest, pack_dir, "B") or own_words(g, manifest, pack_dir)) + "\n")
    if reg.get("known_without_dna"):
        print("## Chưa có DNA (là động cơ chính hoặc đồng chi phối → dừng; chỉ là mô típ → lớp vỏ)\n")
        for gid, name in reg["known_without_dna"].items():
            print(f"- {gid}: {name}")


def cmd_identity(gids):
    for gid in gids:
        manifest, pack_dir = checked_pack(gid)
        ids = v2_view(manifest, "intake")[0] if is_v2(manifest) else manifest.get("identity", [])
        if not ids:
            print(f"## {gid}: không khai báo mục phép thử bản sắc\n")
            print((adapter_section(manifest, pack_dir, "B") or own_words(registry()["genres"][gid], manifest, pack_dir)) + "\n")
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
    hits = set()
    for gid in reg["genres"]:
        manifest, _ = load_pack(gid)
        terms = sorted({t.lower() for t in manifest.get("shared_lint_terms", [])})
        for f in shared_files():
            for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
                low = line.lower()
                if "lint-allow" in low:
                    continue
                for t in terms:
                    if t in low:
                        hits.add(f"{f.relative_to(ROOT)}:{n}: '{t}' (thuộc {gid})")
    if hits:
        die(6, "SHARED FILES CONTAIN GENRE TERMS:\n  " + "\n  ".join(sorted(hits)))
    print(f"lint-shared OK: {len(shared_files())} file dùng chung, không có thuật ngữ riêng của DNA nào "
          f"({len(reg['genres'])} DNA).")


def main(argv):
    global GENRES
    if "--library" in argv[:-1]:            # a reader outside this repo names the library it was given
        i = argv.index("--library")
        GENRES = Path(argv[i + 1])
        argv = argv[:i] + argv[i + 2:]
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
    elif c == "sections" and len(argv) == 5 and argv[3] == "--run":
        cmd_sections(canon(argv[2]), argv[4])
    elif c == "pack" and len(argv) >= 3:
        cmd_pack(argv[2], argv[3:])
    elif c == "excerpt" and len(argv) >= 4:
        cmd_excerpt(canon(argv[2]), [split_id(a, canon(argv[2]))[1] for a in argv[3:]])
    elif c == "catalog" and len(argv) in (2, 3):
        cmd_catalog(*argv[2:])
    elif c == "choice" and len(argv) == 3:
        cmd_choice(argv[2])
    elif c == "identity" and len(argv) >= 3:
        cmd_identity([canon(a) for a in argv[2:]])
    elif c == "roles" and len(argv) == 3:
        cmd_roles(argv[2])
    elif c == "ready" and len(argv) == 3:
        cmd_ready(argv[2])
    elif c == "after-draft" and (len(argv) == 3 or (len(argv) == 5 and argv[3] == "--optional")):
        cmd_after_draft(argv[2], argv[4] if len(argv) == 5 else None)
    elif c == "lint-use" and len(argv) == 3:
        cmd_lint_use(argv[2])
    elif c == "stage-files" and len(argv) == 4:
        cmd_stage_files(argv[2], argv[3])
    elif c == "bind" and len(argv) in (5, 7) and argv[5:6] in ([], ["--loaded"], ["--at"]):
        loaded = [canon(x) for x in argv[6].split(",") if x] if argv[5:6] == ["--loaded"] else []
        eps = ([int(x) for x in re.split(r"[,\s]+", argv[4]) if x] if argv[3] == "--eps"
               else list(range(int(argv[3]), int(argv[4]) + 1)))
        cmd_bind(argv[2], eps, loaded, argv[6] if argv[5:6] == ["--at"] else None)
    else:
        die(2, __doc__)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv)
