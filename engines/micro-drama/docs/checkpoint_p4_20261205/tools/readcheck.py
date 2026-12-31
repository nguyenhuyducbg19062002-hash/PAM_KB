"""Prove from a Claude Code transcript that required files were actually read in full (genre-neutral).

  python -B -I tools/readcheck.py <session.jsonl> [<earlier-session.jsonl> ...] -- <file> [<file> ...]

A file counts as loaded only if the Read tool returned every one of its lines inside the session chain, after the
last context compaction, and the text returned matches the current file (so an older or edited version does not count). Quoting the first line or naming the file in a report proves nothing.
For a resumed session (--resume), pass the transcripts oldest first: reads from the earlier session count only if no
compaction happened later in the chain. Exit 0 = all covered; 1 = some file not covered (details printed).
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINE_TEXT = re.compile(r"^\s*(\d+)\t(.*)$", re.M)


def norm(p) -> str:
    p = Path(p)
    if not p.is_absolute():
        p = ROOT / p
    return str(p.resolve()).replace("\\", "/").lower()


def events(jsonl: Path):
    for line in jsonl.read_text(encoding="utf-8", errors="replace").splitlines():
        try:
            ev = json.loads(line)
        except json.JSONDecodeError:
            continue
        if isinstance(ev, dict):
            yield ev


def coverage(chain):
    """Return {normalized path: set(line numbers)} read after the last compaction in the chain, and #compactions."""
    seen, pending, compactions = {}, {}, 0
    for jsonl in chain:
        for ev in events(Path(jsonl)):
            if ev.get("type") == "system" and ev.get("subtype") in ("compact_boundary", "compact"):
                seen, compactions = {}, compactions + 1
                continue
            msg = ev.get("message")
            content = msg.get("content") if isinstance(msg, dict) else None
            if not isinstance(content, list):
                continue
            for c in content:
                if not isinstance(c, dict):
                    continue
                if c.get("type") == "tool_use" and c.get("name") == "Read":
                    fp = (c.get("input") or {}).get("file_path")
                    if fp:
                        pending[c.get("id")] = norm(fp)
                elif c.get("type") == "tool_result" and c.get("tool_use_id") in pending and not c.get("is_error"):
                    t = c.get("content")
                    if isinstance(t, list):
                        t = "\n".join(x.get("text", "") for x in t if isinstance(x, dict))
                    got = seen.setdefault(pending[c["tool_use_id"]], {})
                    for m in LINE_TEXT.finditer(t or ""):
                        got[int(m.group(1))] = m.group(2)
    return seen, compactions


def same_line(read_text: str, file_line: str) -> bool:
    """Read may truncate very long lines; compare the part it returned."""
    a, b = read_text.rstrip(), file_line.rstrip()
    if a == b:
        return True
    k = min(len(a), 1800)
    return k > 200 and b.startswith(a[:k])


def missing_ranges(nums):
    out, start, prev = [], None, None
    for n in sorted(nums):
        if start is None:
            start = prev = n
        elif n == prev + 1:
            prev = n
        else:
            out.append((start, prev))
            start = prev = n
    if start is not None:
        out.append((start, prev))
    return ", ".join(f"{a}" if a == b else f"{a}–{b}" for a, b in out)


def range_list(nums):
    """Sorted line numbers -> [(first, last), ...] of consecutive runs."""
    out, start, prev = [], None, None
    for n in sorted(nums):
        if start is None:
            start = prev = n
        elif n == prev + 1:
            prev = n
        else:
            out.append((start, prev))
            start = prev = n
    if start is not None:
        out.append((start, prev))
    return out


def gaps(chain, files):
    """{file: [(first, last), ...]} of lines not yet in context (never read, or read from another version of the file).
    Empty dict = everything loaded. Same rules as check(); lets the runner ask for exactly the missing ranges."""
    seen, _ = coverage(chain)
    out = {}
    for f in files:
        p = Path(f) if Path(f).is_absolute() else ROOT / f
        text = p.read_text(encoding="utf-8").splitlines()
        read = seen.get(norm(p), {})
        bad = {i for i in range(1, len(text) + 1) if i not in read or not same_line(read[i], text[i - 1])}
        if bad:
            out[str(f)] = range_list(bad)
    return out


def check(chain, files):
    """Return (ok, report_lines, summary_dict)."""
    seen, compactions = coverage(chain)
    ok, lines, summary = True, [], {}
    for f in files:
        p = Path(f) if Path(f).is_absolute() else ROOT / f
        text = p.read_text(encoding="utf-8").splitlines()
        total = len(text)
        read = seen.get(norm(p), {})
        got = {i for i in range(1, total + 1) if i in read}
        miss = set(range(1, total + 1)) - got
        differ = {i for i in got if not same_line(read[i], text[i - 1])}
        summary[str(f)] = {"lines": total, "read": len(got), "differ": len(differ)}
        if miss or differ:
            ok = False
            msg = f"NOT LOADED {f}: {len(got)}/{total} lines read"
            if miss:
                msg += f"; missing {missing_ranges(miss)}"
            if differ:
                msg += f"; text read differs from the current file at {missing_ranges(differ)} (another version was loaded)"
            lines.append(msg)
        else:
            lines.append(f"loaded {f}: {total}/{total} lines, text matches current file")
    if compactions:
        lines.append(f"note: {compactions} context compaction(s) in chain; only reads after the last one count")
    return ok, lines, summary


def main(argv):
    if "--" not in argv:
        print(__doc__)
        sys.exit(2)
    i = argv.index("--")
    chain, files = argv[1:i], argv[i + 1:]
    if not chain or not files:
        print(__doc__)
        sys.exit(2)
    ok, lines, _ = check(chain, files)
    print("\n".join(lines))
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv)
