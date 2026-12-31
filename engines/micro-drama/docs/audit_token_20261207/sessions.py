"""All Claude Code transcripts on this machine since a date: per session, unique API requests (message.id), tokens,
peak context, requests >150k; classified runner-child / interactive / subagent; per project.
python sessions.py 2026-12-04
"""
import json, sys, re
from pathlib import Path
from collections import defaultdict
from datetime import datetime, timezone

SINCE = sys.argv[1] if len(sys.argv) > 1 else "2026-12-04"
ROOT = Path.home() / ".claude" / "projects"
K = ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens", "output_tokens")
rows = []
for f in ROOT.rglob("*.jsonl"):
    if datetime.fromtimestamp(f.stat().st_mtime).strftime("%Y-%m-%d") < SINCE:
        continue
    seen = {}; first_user = None; t0 = t1 = None; title = None; sub = "subagents" in f.parts
    models = defaultdict(int); per_day = defaultdict(int); per_day_req = defaultdict(int)
    for line in f.read_text(encoding="utf-8", errors="replace").splitlines():
        try: e = json.loads(line)
        except json.JSONDecodeError: continue
        ts = e.get("timestamp")
        if e.get("type") == "user" and first_user is None and not e.get("isMeta"):
            c = (e.get("message") or {}).get("content")
            first_user = (c if isinstance(c, str) else " ".join(x.get("text", "") for x in c if isinstance(x, dict) and x.get("type") == "text"))[:80]
        if e.get("type") == "assistant":
            m = e.get("message") or {}; mid = m.get("id") or e.get("requestId")
            u = m.get("usage") or {}
            if not u or mid in seen:
                if mid in seen and u: seen[mid]["output_tokens"] = max(seen[mid]["output_tokens"], int(u.get("output_tokens") or 0))
                continue
            seen[mid] = {k: int(u.get(k) or 0) for k in K}; seen[mid]["ts"] = ts; seen[mid]["model"] = m.get("model")
            if ts:
                t0 = t0 or ts; t1 = ts
    if not seen: continue
    req = list(seen.values())
    ctx = [r["input_tokens"] + r["cache_read_input_tokens"] + r["cache_creation_input_tokens"] for r in req]
    tot = {k: sum(r[k] for r in req) for k in K}
    for r, c in zip(req, ctx):
        day = (r["ts"] or "")[:13]
        per_day[day] += c + r["output_tokens"]; per_day_req[day] += 1
        models[r["model"]] += c + r["output_tokens"]
    kind = "subagent" if sub else ("runner" if (first_user or "").startswith("[RUNNER") else "interactive")
    rows.append({"file": str(f), "project": f.relative_to(ROOT).parts[0], "kind": kind, "first": first_user, "t0": t0, "t1": t1,
                 "n_req": len(req), "tot": tot, "all": sum(tot.values()), "peak": max(ctx), "n150": sum(c > 150000 for c in ctx),
                 "tok150": sum(c for c in ctx if c > 150000), "hours": dict(per_day), "hours_req": dict(per_day_req), "models": dict(models)})
json.dump(rows, open("sessions.json", "w", encoding="utf-8"), ensure_ascii=False)
print(len(rows), "transcripts")
