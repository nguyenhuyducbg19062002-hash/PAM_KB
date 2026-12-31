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

Exit codes: 0 ok · 2 usage · 3 genre known but has NO DNA (stop, do not substitute) ·
4 unknown genre id · 5 pack broken (missing file / hash mismatch / bad stage / index off) · 6 lint found genre terms ·
7 unknown section id (in the command or in the episode plan).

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


def registry():
    return json.loads((GENRES / "registry.json").read_text(encoding="utf-8"))


def sha256(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def die(code: int, msg: str):
    print(msg)
    sys.exit(code)


def load_pack(gid: str):
    reg = registry()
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
            if k not in manifest["files"]:
                problems.append(f"stage {stage} loads undefined file key {k}")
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
    for k in manifest["load_at"].get(stage, []):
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
    for sid, (a, b, head) in sorted(ranges.items(), key=lambda kv: kv[1][0]):
        if sid in ("I", "II"):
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


def plan_bindings(plan: Path):
    """{episode: [section ids]} from the `DNA (mục)` column of the episode table; None if the column is absent."""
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


def cmd_bind(run_arg, eps):
    run = Path(run_arg)
    if not run.is_absolute():
        run = ROOT / run
    rj = run / "run.json"
    if not rj.exists():
        die(2, f"no run.json in {run}")
    gid = json.loads(rj.read_text(encoding="utf-8"))["genre"]
    manifest, pack_dir = checked_pack(gid)
    if not manifest.get("sections"):
        print(f"{gid}: DNA này chưa có chỉ mục mục; bước này chỉ dựa vào bản đọc toàn văn.")
        return
    always = manifest.get("bind_always", {}).get("write", [])
    binds = plan_bindings(run / "02-episode-plan.md")
    ranges, _ = section_ranges(manifest, pack_dir)
    head = [f"# Đoạn DNA gắn với tập {', '.join(map(str, eps))} — nguyên văn từ "
            f"{manifest['files'][manifest['sections'].get('file', 'dna')]['path']} (đã kiểm mã băm)",
            f"Áp cho mọi tập: {', '.join(always) or '(không)'}"]
    want = list(always)
    if binds is None:
        head.append("Bảng tập không có cột `DNA (mục)`: chỉ có các mục áp cho mọi tập.")
    else:
        bad = sorted({i for e in eps for i in binds.get(e, []) if i not in ranges})
        if bad:
            die(7, f"UNKNOWN SECTION trong cột `DNA (mục)` của 02-episode-plan.md: {', '.join(bad)}. "
                   "Mã hợp lệ: tools/dna.py sections <MÃ>.")
        for e in eps:
            ids = binds.get(e, [])
            head.append(f"Ep{e}: {', '.join(ids) if ids else '(không gắn mục riêng)'}")
            want += ids
    print("\n".join(head) + "\n")
    print(excerpt_text(manifest, pack_dir, want))


def shared_files():
    files = [f for f in SHARED_FILES if f.exists()]
    for d in SHARED_DIRS:
        files += sorted(p for p in d.rglob("*.md"))
    return files


def cmd_lint():
    reg = registry()
    hits = []
    for gid, g in reg["genres"].items():
        manifest = json.loads((GENRES / g["manifest"]).read_text(encoding="utf-8"))
        terms = [t.lower() for t in manifest.get("shared_lint_terms", [])]
        for f in shared_files():
            for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
                low = line.lower()
                if "lint-allow" in low:
                    continue
                for t in terms:
                    if t in low:
                        hits.append(f"{f.relative_to(ROOT)}:{n}: '{t}' (thuộc {gid})")
    if hits:
        die(6, "SHARED FILES CONTAIN GENRE TERMS:\n  " + "\n  ".join(hits))
    print(f"lint-shared OK: {len(shared_files())} file dùng chung, không có thuật ngữ riêng của DNA nào.")


def main(argv):
    if len(argv) < 2:
        die(2, __doc__)
    c = argv[1]
    if c == "list":
        cmd_list()
    elif c == "resolve" and len(argv) == 3:
        cmd_resolve(argv[2].strip().upper())
    elif c == "files" and len(argv) == 4:
        cmd_files(argv[2].strip().upper(), argv[3])
    elif c == "lint-shared":
        cmd_lint()
    elif c == "sections" and len(argv) == 3:
        cmd_sections(argv[2].strip().upper())
    elif c == "excerpt" and len(argv) >= 4:
        cmd_excerpt(argv[2].strip().upper(), [a.strip() for a in argv[3:]])
    elif c == "bind" and len(argv) == 5 and argv[3] != "--eps":
        cmd_bind(argv[2], list(range(int(argv[3]), int(argv[4]) + 1)))
    elif c == "bind" and len(argv) == 5 and argv[3] == "--eps":
        cmd_bind(argv[2], [int(x) for x in re.split(r"[,\s]+", argv[4]) if x])
    else:
        die(2, __doc__)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv)
