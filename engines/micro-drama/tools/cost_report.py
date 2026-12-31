"""Token, context and cost report of one runner film, from the call logs tools/run.py writes (LOG_ROOT/<slug>/*.jsonl).

  python -B -I tools/cost_report.py <slug | log folder> [--outer <session .jsonl | folder>]... [--json]

Per call: cost (API-equivalent USD at list price, NOT money paid — the runner uses a claude.ai subscription), input /
cache-read / cache-write / output tokens of the call's own API requests (each request counted once by message id; the
stream repeats its usage for every content block), the share of the Max quota windows it took (rate_limit_event), the largest context
of any single model turn (input + cache read + cache write: what one turn had to hold), duration, and the genre
material the call put in its context: bytes the model Read from genres/ (DNA, adapter, QC standard) and from
<run>/.runner/dna/ (verbatim excerpts), plus the DNA bound into the prompt by the runner (tools/dna.py bind block).
Totals: tokens and cost per film, max context per call, and repeated DNA loading (each genre file: how many calls
read it, how many bytes in all). Measurement only; it judges nothing. Interactive films have no call logs.

Audit 07/12/2026 (P10): the cost of a call is priced from its own requests (PRICE), not from total_cost_usd, which is
cumulative over a resumed session and, for a forked session, includes the parent's total (r037 '$104' was $66). Calls
cut by a limit (aborted_*/ subfolders) are counted: they were spent. Their output tokens are partial in the stream.

Owner 07/12/2026: three separate figures so films compare fairly: finished calls (the film's own work), interrupted calls
(cut by a limit, failed, or no result: they depend on the quota, not on the film) and the orchestration session (the
interactive Claude session that launched or watched the run: its transcript, ~/.claude/projects/<project>/<id>.jsonl,
given with --outer; priced at the same list prices). The runner itself (Python) uses no model.
"""
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# PAM Studio (31/12/2026): MICRO_DRAMA_LOG_ROOT chọn thư mục log (app đặt vào data/ của app, máy không có ổ D: vẫn chạy); trống = như bản gốc
LOG_ROOT = Path(os.environ.get("MICRO_DRAMA_LOG_ROOT") or r"D:\MICRO_DRAMA_DNA_TEST_LOGS")      # same folder as tools/run.py LOG_ROOT
BIND_HEAD = "## Đoạn DNA gắn với các tập này"
TOK = ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens", "output_tokens")
# $ per million tokens, fitted to claude-opus-5-5 runner logs (r037/r038 and the 07/12/2026 probes: error $0.00 per call;
# cache writes are 1-hour TTL).
PRICE = {"input_tokens": 4.0, "cache_read_input_tokens": 0.2, "cache_creation_input_tokens": 8.0, "output_tokens": 20.0}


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
    if rel.startswith("qc/"):
        return "báo cáo QC"
    return "hồ sơ truyện"


def text_of(content):
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(c.get("text", "") for c in content if isinstance(c, dict))
    return ""


def call_stats(jsonl: Path, slug: str):
    st = {"name": jsonl.stem, "cost_usd": 0.0, "duration_min": 0.0, "peak_context": 0, "turns": 0,
          **{k: 0 for k in TOK}, "dna_read": {}, "read_groups": {}, "prompt_bytes": 0, "bound_dna_bytes": 0,
          "aborted": jsonl.parent.name != slug, "quota": {}, "result": False, "is_error": False}
    pending, reads, reqs, final = {}, {}, {}, {}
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
            mid = msg.get("id") or ev.get("uuid")
            if u and mid not in reqs:
                reqs[mid] = {k: int(u.get(k) or 0) for k in TOK}
            elif u:     # the same request streamed again: keep the largest output count seen
                reqs[mid]["output_tokens"] = max(reqs[mid]["output_tokens"], int(u.get("output_tokens") or 0))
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
        elif t == "rate_limit_event":
            info = ev.get("rate_limit_info") or {}
            st["quota"] = {w: [v.get("utilization"), v.get("resetsAt")] for w, v in (info.get("unifiedWindows") or {}).items()
                           if v.get("utilization") is not None} or st["quota"]
        elif t == "result":
            st["session_id"] = ev.get("session_id")
            st["result"] = True
            st["is_error"] = bool(ev.get("is_error"))
            st["duration_min"] = round((ev.get("duration_ms") or 0) / 60000, 1)
            final = {k: int((ev.get("usage") or {}).get(k) or 0) for k in TOK}     # this call's own requests
    st["turns"] = len(reqs)
    for k in TOK:       # no result (cut by a limit): the streamed requests; their output counts are partial
        st[k] = final[k] if st["result"] else sum(r[k] for r in reqs.values())
    st["cost_usd"] = round(sum(st[k] * PRICE[k] for k in TOK) / 1e6, 6)
    st["interrupted"] = st["aborted"] or not st["result"] or st["is_error"]
    pf = jsonl.with_suffix(".prompt.txt")
    if pf.exists():
        prompt = pf.read_text(encoding="utf-8", errors="replace")
        st["prompt_bytes"] = len(prompt.encode("utf-8"))
        i = prompt.find(BIND_HEAD)
        if i >= 0:
            st["bound_dna_bytes"] = len(prompt[i:].encode("utf-8"))
    return st


def outer_stats(paths):
    """The orchestration session(s): Claude Code transcripts (one line per streamed content block; a request's usage is
    repeated on each, so requests are counted once by message id, keeping the largest output count)."""
    reqs, files = {}, []
    for p in paths:
        files += sorted(p.rglob("*.jsonl")) if p.is_dir() else [p]
    for f in files:
        for line in f.read_text(encoding="utf-8", errors="replace").splitlines():
            try:
                ev = json.loads(line)
            except json.JSONDecodeError:
                continue
            msg = ev.get("message") if isinstance(ev, dict) else None
            if ev.get("type") != "assistant" or not isinstance(msg, dict) or not msg.get("usage"):
                continue
            u, mid = msg["usage"], msg.get("id") or ev.get("uuid")
            r = {k: int(u.get(k) or 0) for k in TOK}
            if mid in reqs:
                r["output_tokens"] = max(r["output_tokens"], reqs[mid]["output_tokens"])
            reqs[mid] = r
    tot = {k: sum(r[k] for r in reqs.values()) for k in TOK}
    return {"files": [str(f) for f in files], "requests": len(reqs), **tot,
            "cost_usd": round(sum(tot[k] * PRICE[k] for k in TOK) / 1e6, 2)}


def quota_deltas(calls):
    """Share of each quota window taken since the previous call in the same window (same reset time). It includes any
    other Claude session of the account in between; a reset or a first call gives no figure."""
    last = {}
    for c in calls:
        c["quota_delta"] = {}
        for w, (u, reset) in c["quota"].items():
            p = last.get(w)
            if p and p[1] == reset and u >= p[0]:
                c["quota_delta"][w] = round(u - p[0], 4)
            last[w] = (u, reset)
    return calls


def report(folder: Path, outer=()):
    files = [f for f in folder.rglob("*.jsonl") if "stops" not in f.relative_to(folder).parts]
    calls = quota_deltas([call_stats(f, folder.name) for f in sorted(files, key=lambda p: p.stat().st_mtime)])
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
        "aborted_calls": sum(c["aborted"] for c in calls),
        "aborted_cost_usd": round(sum(c["cost_usd"] for c in calls if c["aborted"]), 2),
        "finished_calls": sum(not c["interrupted"] for c in calls),
        "finished_cost_usd": round(sum(c["cost_usd"] for c in calls if not c["interrupted"]), 2),
        "interrupted_calls": sum(c["interrupted"] for c in calls),
        "interrupted_cost_usd": round(sum(c["cost_usd"] for c in calls if c["interrupted"]), 2),
        "outer": outer_stats([Path(p) for p in outer]) if outer else None,
        "api_requests": sum(c["turns"] for c in calls),
        "quota_taken": {w: round(sum(c["quota_delta"].get(w, 0) for c in calls), 3)
                        for w in sorted({w for c in calls for w in c["quota"]})},
        "dna_read_bytes": sum(f["bytes"] for f in files.values()),
        "bound_dna_bytes": sum(c["bound_dna_bytes"] for c in calls),
        "read_groups": groups}, "dna_files": files}


def markdown(r):
    t = r["totals"]
    out = [f"# Chi phí và context — {r['folder']}", "",
           f"- Lượt gọi: {t['n_calls']} · chi phí API quy đổi ${t['cost_usd']} (giá niêm yết, không phải tiền thực trả) · thời gian mô hình {t['duration_min']} phút",
           f"- Token: input {t['input_tokens']:,} · cache đọc {t['cache_read_input_tokens']:,} · cache ghi "
           f"{t['cache_creation_input_tokens']:,} · output {t['output_tokens']:,} · tổng {t['tokens_all']:,}",
           f"- Context lớn nhất của một lượt mô hình: {t['max_peak_context']:,} token · request API: {t['api_requests']}",
           f"- Lượt bị hạn mức cắt (aborted_*/): {t['aborted_calls']} · ${t['aborted_cost_usd']} (đã tiêu, tính vào tổng)",
           f"- **Tách để so sánh giữa các phim:** lượt hoàn tất {t['finished_calls']} · ${t['finished_cost_usd']} · lượt gián đoạn "
           f"(bị cắt, lỗi, không có kết quả) {t['interrupted_calls']} · ${t['interrupted_cost_usd']} · phiên điều phối "
           + (f"${t['outer']['cost_usd']} ({t['outer']['requests']} request, {len(t['outer']['files'])} bản ghi)" if t["outer"]
              else "không đo (thêm --outer <bản ghi phiên>)")
           + f" · tổng ${round(t['cost_usd'] + (t['outer']['cost_usd'] if t['outer'] else 0), 2)}. So sánh phim với phim bằng "
           "lượt hoàn tất; gián đoạn phụ thuộc hạn mức, điều phối phụ thuộc cách theo dõi.",
           "- Hạn mức đã dùng (cộng phần tăng giữa các lượt cùng cửa sổ; gồm cả phiên Claude khác cùng tài khoản): "
           + (" · ".join(f"{w} {v:.0%}" for w, v in t["quota_taken"].items()) or "không có dữ liệu"),
           f"- DNA đưa vào context: đọc từ file {t['dna_read_bytes']:,} byte; runner dán (bind) {t['bound_dna_bytes']:,} byte",
           "- Byte đọc theo nhóm: " + " · ".join(f"{g} {b:,}" for g, b in sorted(t["read_groups"].items(), key=lambda kv: -kv[1])), "",
           "| Lượt gọi | $ | Request | Context đỉnh | Cache đọc | Cache ghi | Output | Hạn mức +% | DNA đọc (byte) | DNA dán (byte) | Phút |",
           "|---|---|---|---|---|---|---|---|---|---|---|"]
    for c in r["calls"]:
        q = " ".join(f"{w[:2]}{v * 100:+.0f}" for w, v in sorted(c["quota_delta"].items()))
        out.append(f"| {c['name']}{' (bị cắt)' if c['aborted'] else ' (gián đoạn)' if c['interrupted'] else ''} | {c['cost_usd']:.2f} | {c['turns']} | {c['peak_context']:,} | "
                   f"{c['cache_read_input_tokens']:,} | {c['cache_creation_input_tokens']:,} | {c['output_tokens']:,} | {q} | "
                   f"{sum(c['dna_read'].values()):,} | {c['bound_dna_bytes']:,} | {c['duration_min']} |")
    out += ["", "## Nạp lặp file thể loại", "", "| File | Số lượt gọi đọc | Tổng byte |", "|---|---|---|"]
    for g, f in sorted(r["dna_files"].items(), key=lambda kv: -kv[1]["bytes"]):
        out.append(f"| {g} | {f['calls']} | {f['bytes']:,} |")
    return "\n".join(out)


def main(argv):
    args, outer, rest = [], [], [a for a in argv[1:] if a != "--json"]
    while rest:
        a = rest.pop(0)
        if a == "--outer" and rest:
            outer.append(rest.pop(0))
        else:
            args.append(a)
    if len(args) != 1:
        print(__doc__)
        sys.exit(2)
    folder = Path(args[0])
    if not folder.is_absolute() or not folder.exists():
        folder = LOG_ROOT / args[0]
    if not folder.is_dir() or not any(folder.rglob("*.jsonl")):
        print(f"không có log lượt gọi trong {folder} (lượt chạy tương tác không có log runner)")
        sys.exit(1)
    r = report(folder, outer)
    print(json.dumps(r, ensure_ascii=False, indent=1) if "--json" in argv else markdown(r))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv)
