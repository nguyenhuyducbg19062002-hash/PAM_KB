"""Aggregate tok_audit json: by stage, kind, episode batch; decomposition of request contexts.
python agg.py r037.json [r038.json ...]
"""
import json, sys, re
from collections import defaultdict

BASE = 38000  # empty-session context (system prompt+tools+CLAUDE/AGENTS/memory), measured ctx0 of .load calls 35.9k–42.9k


def fmt(n): return f"{n/1e6:6.2f}M"


for fn in sys.argv[1:]:
    d = json.load(open(fn, encoding="utf-8"))
    calls = d["calls"]
    tot_all = sum(c["all"] for c in calls)
    ok = [c for c in calls if not c["aborted"]]
    ab = [c for c in calls if c["aborted"]]
    print(f"\n######## {d['slug']}: total {tot_all:,} tokens, {len(calls)} calls ({len(ab)} aborted = {sum(c['all'] for c in ab):,})")
    nreq = sum(c["n_req"] for c in calls)
    print(f"API requests: {nreq}; tool uses: {sum(sum(c['tools'].values()) for c in calls)}; compacts {sum(c['compacts'] for c in calls)}; retries {sum(c['retries'] for c in calls)}")
    T = {k: sum(c['tot'][k] for c in calls) for k in calls[0]['tot']}
    print("split:", {k: f"{v:,} ({v/tot_all:.1%})" for k, v in T.items()})
    # by stage (load merged into its stage, shown separately too)
    S = defaultdict(lambda: defaultdict(int))
    for c in calls:
        s = c["stage"]
        S[s]["all"] += c["all"]; S[s]["req"] += c["n_req"]; S[s]["calls"] += 1
        S[s]["out"] += c["tot"]["output_tokens"]; S[s]["cw"] += c["tot"]["cache_creation_input_tokens"]
        S[s]["load"] += c["all"] if c["load"] else 0
        S[s]["ab"] += c["all"] if c["aborted"] else 0
        S[s]["over"] += c["n_over150"]; S[s]["peak"] = max(S[s]["peak"], c["ctx_peak"])
        S[s]["min"] += c["dur_min"] or 0
    print(f"{'stage':24s} {'calls':>5s} {'req':>5s} {'tokens':>8s} {'share':>6s} {'preload':>8s} {'aborted':>8s} {'output':>8s} {'req>150k':>8s} {'peak':>8s} {'min':>6s}")
    for s, v in sorted(S.items(), key=lambda kv: -kv[1]["all"]):
        print(f"{s:24s} {v['calls']:5d} {v['req']:5d} {fmt(v['all'])} {v['all']/tot_all:6.1%} {fmt(v['load'])} {fmt(v['ab'])} {v['out']:8,d} {v['over']:8d} {v['peak']:8,d} {v['min']:6.1f}")
    K = defaultdict(int)
    for c in calls: K[c["kind"] if not c["aborted"] else "aborted (lost)"] += c["all"]
    print("by kind:", {k: f"{fmt(v)} {v/tot_all:.1%}" for k, v in sorted(K.items(), key=lambda kv: -kv[1])})
    # decomposition of input-side tokens (every request re-sends its whole context)
    base = 0; inherited = 0; preload = 0; growth = 0
    loadctx = {}
    for c in calls:
        if c["load"]:
            loadctx[c["sid"]] = c["ctx_last"]
    for c in calls:
        series = c["ctx_series"]
        if not series: continue
        resumed = (not c["load"]) and c["sid"] not in loadctx and series[0] > 150000
        for x in series:
            b = min(x, BASE); base += b
            if c["load"]:
                growth += x - b  # preload calls themselves
                preload += 0
            elif c["sid"] in loadctx:
                p = max(0, min(x, loadctx[c["sid"]]) - BASE); preload += p; growth += x - b - p
            elif resumed:
                i = max(0, min(x, series[0]) - BASE); inherited += i; growth += x - b - i
            else:
                growth += x - b
    ins = base + inherited + preload + growth
    print(f"input-side decomposition ({ins:,}): base system ~{BASE//1000}k/request {fmt(base)} {base/ins:.1%} | preloaded files re-sent each request {fmt(preload)} {preload/ins:.1%} | inherited context of resumed checker {fmt(inherited)} {inherited/ins:.1%} | task growth (prompt+reads+own output) {fmt(growth)} {growth/ins:.1%}")
    # episodes
    W = [c for c in ok if c["stage"].startswith("5 write")]
    eps = 0
    for c in W:
        m = re.match(r"write-ep(\d+)-(\d+)", c["name"])
        if m and not c["load"] and "mapfix" not in c["name"]:
            n = int(m.group(2)) - int(m.group(1)) + 1; eps += n
            pre = next((x["all"] for x in ok if x["name"] == c["name"] + ".load"), 0)
            print(f"  {c['name']}: {n} eps, {fmt(c['all']+pre)} => {fmt((c['all']+pre)/n)}/ep, req {c['n_req']}, ctx0 {c['ctx_first']:,} peak {c['ctx_peak']:,}, reads {c['read_calls']}, read bytes {c['read_bytes']}")
    wt = sum(c["all"] for c in W)
    print(f"  write total (ok) {fmt(wt)} for {eps} eps = {fmt(wt/max(eps,1))}/ep")
    # read groups per stage
    RB = defaultdict(lambda: defaultdict(int))
    for c in ok:
        for g, b in c["read_bytes"].items():
            RB[c["stage"]][re.sub(r"^story:.*", "story", g)] += b
    print("bytes Read per stage:")
    for s, v in sorted(RB.items()):
        print(f"  {s:24s} " + ", ".join(f"{g} {b//1000}k" for g, b in sorted(v.items(), key=lambda kv: -kv[1])))
    # files read repeatedly within a single call
    print("same file read >1x inside one task call (bytes re-read):")
    for c in ok:
        pass
