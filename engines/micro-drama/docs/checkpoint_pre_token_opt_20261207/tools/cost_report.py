"""Token, context and cost report of one runner film, from the call logs tools/run.py writes (LOG_ROOT/<slug>/*.jsonl).

  python -B -I tools/cost_report.py <slug | log folder> [--json]

Per call: cost (API-equivalent USD at list price, NOT money paid — the runner uses a claude.ai subscription; a
--resume call's cost is its rise over the session's running total, see session_deltas), input / cache-read / cache-write / output tokens, the largest context
of any single model turn (input + cache read + cache write: what one turn had to hold), duration, and the genre
material the call put in its context: bytes the model Read from genres/ (DNA, adapter, QC standard) and from
<run>/.runner/dna/ (verbatim excerpts), plus the DNA bound into the prompt by the runner (tools/dna.py bind block).
Totals: tokens and cost per film, max context per call, and repeated DNA loading (each genre file: how many calls
read it, how many bytes in all). Measurement only; it judges nothing. Interactive films have no call logs.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOG_ROOT = Path(r"D:\MICRO_DRAMA_DNA_TEST_LOGS")      # same folder as tools/run.py LOG_ROOT
BIND_HEAD = "## Đoạn DNA gắn với các tập này"
TOK = ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens", "output_tokens")


def genre_file(path: str):
    p = path.replace("\\", "/")
    m = re.search(r"/genres/([^/]+)/([^/]+)$", p)
    if m and not m.group(1).startswith("_"):
        return f"genres/{m.group(1)}/{m.group(2)}"
    m = re.search(r"/\.runner/dna/([^/]+)$", p)
    return f".runner/dna/{m.group(1)}" if m else None


def read_group(path: str, slug: str = ""):
    """Which kind of material a Read put in the context (bytes loaded per group)."""
    p = path.replace("\\", "/")
    if "/genres/" in p or "/.runner/dna/" in p:
        return "DNA, adapter, chuẩn QC"
    if "/workflow/" in p:
        return "quy tắc workflow"
    m = re.search(r"/runs/([^/]+)/(.+)$", p)
    if not m:
        return "khác"
    if slug and m.group(1) != slug:
        return "lượt chạy khác"
    rel = m.group(2)
    if rel.startswith("episodes/"):
        return "kịch bản"
    if rel.startswith("performance/"):
        return "Performance Map"
    if rel.startswith("qc/"):
        return "báo cáo QC"
    return "hồ sơ truyện"


def text_of(content):
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(c.get("text", "") for c in content if isinstance(c, dict))
    return ""


def call_stats(jsonl: Path):
    st = {"name": jsonl.stem, "cost_usd": 0.0, "duration_min": 0.0, "peak_context": 0, "turns": 0,
          **{k: 0 for k in TOK}, "dna_read": {}, "read_groups": {}, "prompt_bytes": 0, "bound_dna_bytes": 0}
    pending, reads = {}, {}
    slug = jsonl.parent.name
    for line in jsonl.read_text(encoding="utf-8", errors="replace").splitlines():
        try:
            ev = json.loads(line)
        except json.JSONDecodeError:
            continue
        t = ev.get("type")
        if t == "assistant":
            msg = ev.get("message") or {}
            u = msg.get("usage") or {}
            st["peak_context"] = max(st["peak_context"], sum(int(u.get(k) or 0) for k in TOK[:3]))
            st["turns"] += 1
            for c in msg.get("content") or []:
                if c.get("type") == "tool_use" and c.get("name") == "Read":
                    fp = str((c.get("input") or {}).get("file_path", ""))
                    reads[c.get("id")] = read_group(fp, slug)
                    g = genre_file(fp)
                    if g:
                        pending[c.get("id")] = g
        elif t == "user":
            for c in (ev.get("message") or {}).get("content") or []:
                if isinstance(c, dict) and c.get("type") == "tool_result" and c.get("tool_use_id") in reads:
                    grp = reads.pop(c["tool_use_id"])
                    st["read_groups"][grp] = st["read_groups"].get(grp, 0) + len(text_of(c.get("content")).encode("utf-8"))
                if isinstance(c, dict) and c.get("type") == "tool_result" and c.get("tool_use_id") in pending:
                    g = pending.pop(c["tool_use_id"])
                    st["dna_read"][g] = st["dna_read"].get(g, 0) + len(text_of(c.get("content")).encode("utf-8"))
        elif t == "result":
            st["session_id"] = ev.get("session_id")
            st["cost_usd"] = float(ev.get("total_cost_usd") or 0)
            st["duration_min"] = round((ev.get("duration_ms") or 0) / 60000, 1)
            u = ev.get("usage") or {}
            for k in TOK:
                st[k] = int(u.get(k) or 0)
    pf = jsonl.with_suffix(".prompt.txt")
    if pf.exists():
        prompt = pf.read_text(encoding="utf-8", errors="replace")
        st["prompt_bytes"] = len(prompt.encode("utf-8"))
        i = prompt.find(BIND_HEAD)
        if i >= 0:
            st["bound_dna_bytes"] = len(prompt[i:].encode("utf-8"))
    return st


def session_deltas(calls):
    """total_cost_usd in a result event is cumulative over its session, and a --resume call continues the session:
    each call's own cost is the rise since the previous call of the same session (calls are in time order)."""
    last = {}
    for c in calls:
        sid, total = c.get("session_id"), c["cost_usd"]
        c["cost_session_usd"] = total
        if sid:
            prev = last.get(sid, 0.0)
            c["cost_usd"] = round(total - prev, 6) if total >= prev else total
            last[sid] = max(prev, total)
    return calls


def report(folder: Path):
    calls = session_deltas([call_stats(f) for f in sorted(folder.glob("*.jsonl"), key=lambda p: p.stat().st_mtime)])
    tot = {k: sum(c[k] for c in calls) for k in TOK}
    groups = {}
    for c in calls:
        for g, b in c["read_groups"].items():
            groups[g] = groups.get(g, 0) + b
    files = {}
    for c in calls:
        for g, b in c["dna_read"].items():
            f = files.setdefault(g, {"calls": 0, "bytes": 0})
            f["calls"] += 1
            f["bytes"] += b
    return {"folder": str(folder), "calls": calls, "totals": {
        **tot, "tokens_all": sum(tot.values()), "cost_usd": round(sum(c["cost_usd"] for c in calls), 2),
        "duration_min": round(sum(c["duration_min"] for c in calls), 1), "n_calls": len(calls),
        "max_peak_context": max((c["peak_context"] for c in calls), default=0),
        "dna_read_bytes": sum(f["bytes"] for f in files.values()),
        "bound_dna_bytes": sum(c["bound_dna_bytes"] for c in calls),
        "read_groups": groups}, "dna_files": files}


def markdown(r):
    t = r["totals"]
    out = [f"# Chi phí và context — {r['folder']}", "",
           f"- Lượt gọi: {t['n_calls']} · chi phí API quy đổi ${t['cost_usd']} (giá niêm yết, không phải tiền thực trả) · thời gian mô hình {t['duration_min']} phút",
           f"- Token: input {t['input_tokens']:,} · cache đọc {t['cache_read_input_tokens']:,} · cache ghi "
           f"{t['cache_creation_input_tokens']:,} · output {t['output_tokens']:,} · tổng {t['tokens_all']:,}",
           f"- Context lớn nhất của một lượt mô hình: {t['max_peak_context']:,} token",
           f"- DNA đưa vào context: đọc từ file {t['dna_read_bytes']:,} byte; runner dán (bind) {t['bound_dna_bytes']:,} byte",
           "- Byte đọc theo nhóm: " + " · ".join(f"{g} {b:,}" for g, b in sorted(t["read_groups"].items(), key=lambda kv: -kv[1])), "",
           "| Lượt gọi | $ | Context đỉnh | Cache đọc | Cache ghi | Output | DNA đọc (byte) | DNA dán (byte) | Phút |",
           "|---|---|---|---|---|---|---|---|---|"]
    for c in r["calls"]:
        out.append(f"| {c['name']} | {c['cost_usd']:.2f} | {c['peak_context']:,} | {c['cache_read_input_tokens']:,} | "
                   f"{c['cache_creation_input_tokens']:,} | {c['output_tokens']:,} | {sum(c['dna_read'].values()):,} | "
                   f"{c['bound_dna_bytes']:,} | {c['duration_min']} |")
    out += ["", "## Nạp lặp file thể loại", "", "| File | Số lượt gọi đọc | Tổng byte |", "|---|---|---|"]
    for g, f in sorted(r["dna_files"].items(), key=lambda kv: -kv[1]["bytes"]):
        out.append(f"| {g} | {f['calls']} | {f['bytes']:,} |")
    return "\n".join(out)


def main(argv):
    args = [a for a in argv[1:] if a != "--json"]
    if len(args) != 1:
        print(__doc__)
        sys.exit(2)
    folder = Path(args[0])
    if not folder.is_absolute() or not folder.exists():
        folder = LOG_ROOT / args[0]
    if not folder.is_dir() or not any(folder.glob("*.jsonl")):
        print(f"không có log lượt gọi trong {folder} (lượt chạy tương tác không có log runner)")
        sys.exit(1)
    r = report(folder)
    print(json.dumps(r, ensure_ascii=False, indent=1) if "--json" in argv else markdown(r))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv)
