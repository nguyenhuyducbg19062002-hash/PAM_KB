"""Token audit of runner films: per call, from LOG_ROOT/<slug>/**/*.jsonl (stream-json of `claude -p`).
Per API request (unique message.id) usage is taken once (stream-json repeats it per content block).
Usage: python tok_audit.py <slug> [--json out.json]
"""
import json, re, sys
from pathlib import Path
from collections import Counter, defaultdict

LOG_ROOT = Path(r"D:\MICRO_DRAMA_DNA_TEST_LOGS")
K = ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens", "output_tokens")


def group(path):
    p = path.replace("\\", "/")
    if "/genres/" in p or "/.runner/dna/" in p: return "dna"
    if "/workflow/" in p: return "workflow"
    m = re.search(r"/runs/[^/]+/(.+)$", p)
    if not m: return "other"
    r = m.group(1)
    if r.startswith("draft-1/episodes/") or r.startswith("episodes/"): return "episodes"
    if r.startswith("draft-1/performance/") or r.startswith("performance/"): return "perfmap"
    if r.startswith("qc/"): return "qc"
    if r.startswith("backup-pre-design-fix/"): return "backup"
    return "story:" + Path(r).name


def tlen(c):
    if isinstance(c, str): return len(c.encode("utf-8"))
    if isinstance(c, list): return sum(len((x.get("text") or "").encode("utf-8")) for x in c if isinstance(x, dict))
    return 0


def parse(f: Path):
    reqs = {}  # id -> usage (input/cr/cc), ctx
    order = []
    tools = Counter(); reads = {}; read_bytes = Counter(); read_files = Counter(); read_calls = Counter()
    res = None; sid = None; compacts = 0; retries = 0; init_tools = 0; mcp = 0
    first_user_len = None
    for line in f.read_text(encoding="utf-8", errors="replace").splitlines():
        try: ev = json.loads(line)
        except json.JSONDecodeError: continue
        t = ev.get("type"); sid = ev.get("session_id") or sid
        if t == "system":
            st = ev.get("subtype")
            if st == "init":
                init_tools = len(ev.get("tools") or []); mcp = len(ev.get("mcp_servers") or [])
            elif st and "compact" in st: compacts += 1
            elif st and "retry" in st: retries += 1
        elif t == "assistant":
            m = ev.get("message") or {}; mid = m.get("id")
            u = m.get("usage") or {}
            if mid not in reqs:
                reqs[mid] = {k: int(u.get(k) or 0) for k in K}; order.append(mid)
            for c in m.get("content") or []:
                if c.get("type") == "tool_use":
                    tools[c.get("name")] += 1
                    if c.get("name") == "Read":
                        fp = str((c.get("input") or {}).get("file_path", ""))
                        reads[c.get("id")] = fp
        elif t == "user":
            for c in (ev.get("message") or {}).get("content") or []:
                if isinstance(c, dict) and c.get("type") == "tool_result" and c.get("tool_use_id") in reads:
                    fp = reads.pop(c["tool_use_id"]); b = tlen(c.get("content"))
                    g = group(fp); read_bytes[g] += b; read_calls[g] += 1
                    read_files[fp.replace("\\", "/").split("MICRO_DRAMA_WORKFLOW_DNA_DEV/")[-1]] += b
        elif t == "result":
            res = ev
    ctx = [reqs[i]["input_tokens"] + reqs[i]["cache_read_input_tokens"] + reqs[i]["cache_creation_input_tokens"] for i in order]
    if res:
        u = res.get("usage") or {}
        tot = {k: int(u.get(k) or 0) for k in K}
        mu = res.get("modelUsage") or {}
        cum = {m: v for m, v in mu.items()}
        cost_cum = float(res.get("total_cost_usd") or 0); dur = (res.get("duration_ms") or 0) / 60000
        turns = res.get("num_turns")
        api_err = res.get("is_error")
    else:  # aborted: sum unique requests (output under-counted: stream values partial)
        tot = {k: sum(reqs[i][k] for i in order) for k in K}; cum = {}; cost_cum = None; dur = None; turns = None; api_err = None
    return {"name": f.stem, "file": str(f), "sid": sid, "n_req": len(order), "tot": tot, "cum_model": cum, "cost_cum": cost_cum,
            "dur_min": dur, "turns": turns, "ctx_first": ctx[0] if ctx else 0, "ctx_peak": max(ctx) if ctx else 0,
            "ctx_last": ctx[-1] if ctx else 0, "ctx_series": ctx, "n_over150": sum(1 for c in ctx if c > 150000),
            "tok_over150": sum(c for c in ctx if c > 150000),
            "tools": dict(tools), "read_bytes": dict(read_bytes), "read_calls": dict(read_calls), "read_files": dict(read_files),
            "compacts": compacts, "retries": retries, "init_tools": init_tools, "mcp_servers": mcp, "has_result": res is not None,
            "is_error": api_err, "mtime": f.stat().st_mtime}


def stage_of(name):
    n = name.split(".")[0]
    base = re.sub(r"-maps$", "", n)
    load = ".load" in name
    if base.startswith("s0"): s = "0 intake"
    elif base.startswith("s1"): s = "1 design"
    elif base.startswith("s2"): s = "2 plan" + (" (mechfix)" if "mechfix" in base else "")
    elif base.startswith("s3"): s = "3 design-check"
    elif base.startswith("design-fix"): s = "4 design-fix"
    elif base.startswith("s4"): s = "4b/c design-recheck"
    elif base.startswith("write"): s = "5 write" + (" (mapfix)" if "mapfix" in base else "")
    elif base.startswith("s7"): s = "7 script-qc" + (" (maps)" if name.endswith("-maps") else "")
    elif base.startswith("script-fix"): s = "8 script-fix" + (" (mapfix)" if "mapfix" in base else "")
    elif base.startswith("s8"): s = "8b/c script-recheck"
    elif base.startswith("s9"): s = "9 report"
    else: s = "other"
    return s, load


def kind_of(stage):
    if stage.startswith(("1", "2", "5")): return "creative"
    if stage.startswith(("3", "4b", "7", "8b")): return "QC"
    if stage.startswith(("4 ", "8 ")): return "rewrite/fix"
    return "orchestration/report"


def main():
    slug = sys.argv[1]
    d = LOG_ROOT / slug
    files = sorted([f for f in d.rglob("*.jsonl")], key=lambda p: p.stat().st_mtime)
    calls = [parse(f) for f in files]
    for c in calls:
        c["aborted"] = "aborted" in c["file"] or "invalid" in c["file"] or "stop" in Path(c["file"]).parent.name
        c["stage"], c["load"] = stage_of(c["name"])
        c["kind"] = "preload" if c["load"] else kind_of(c["stage"])
        c["all"] = sum(c["tot"].values())
    out = {"slug": slug, "calls": calls}
    if "--json" in sys.argv:
        Path(sys.argv[sys.argv.index("--json") + 1]).write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    # print compact table
    T = defaultdict(int)
    print(f"{'call':38s} {'ab':2s} {'req':>4s} {'in':>6s} {'cRead':>11s} {'cWrite':>10s} {'out':>8s} {'all':>11s} {'ctx0':>7s} {'peak':>7s} {'>150k':>5s} {'min':>5s} tools")
    for c in calls:
        t = c["tot"]
        for k in K: T[k] += t[k]
        print(f"{c['name']:38s} {'A' if c['aborted'] else ' ':2s} {c['n_req']:4d} {t['input_tokens']:6d} {t['cache_read_input_tokens']:11,d} {t['cache_creation_input_tokens']:10,d} {t['output_tokens']:8,d} {c['all']:11,d} {c['ctx_first']:7,d} {c['ctx_peak']:7,d} {c['n_over150']:5d} {c['dur_min'] or 0:5.1f} {c['tools']}")
    print("TOTAL", dict(T), sum(T.values()))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
