"""P6/P7 probes (audit 07/12/2026): tiny headless calls, logs to LOG_ROOT/t5-token-probe."""
import json, os, subprocess, sys, time
from pathlib import Path
ROOT = Path(r"D:\MICRO_DRAMA_WORKFLOW_DNA_DEV"); sys.path.insert(0, str(ROOT / "tools"))
import run as R
LOGS = R.LOG_ROOT / "t5-token-probe"; LOGS.mkdir(parents=True, exist_ok=True)
def call(name, prompt, slim, role="writer", resume=None):
    allow, deny = R.TOOLS[role]
    cmd = [R.CLAUDE, "-p", "--model", "claude-opus-5-5", "--effort", "high", "--permission-mode", "acceptEdits"]
    env = dict(os.environ)
    if slim:
        cmd += R.SLIM + ["--tools", ",".join(t for t in allow if "(" not in t) + (",Bash" if any(t.startswith("Bash(") for t in allow) else "")]
        env["CLAUDE_CODE_DISABLE_AUTO_MEMORY"] = "1"
    cmd += ["--allowedTools", *allow, "--disallowedTools", *deny, *R.protected(), "Read(runs/r038-stolen-talents/**)"]
    if slim: cmd += R.out_of_scope()
    cmd += ["--output-format", "stream-json", "--verbose"] + (["--resume", resume] if resume else [])
    (LOGS / f"{name}.prompt.txt").write_text(prompt, encoding="utf-8")
    with open(LOGS / f"{name}.prompt.txt", encoding="utf-8") as fin, open(LOGS / f"{name}.jsonl", "w", encoding="utf-8") as fout:
        subprocess.run(cmd, stdin=fin, stdout=fout, stderr=subprocess.STDOUT, cwd=ROOT, env=env)
    seen, out = set(), {"name": name}
    for l in open(LOGS / f"{name}.jsonl", encoding="utf-8", errors="replace"):
        try: e = json.loads(l)
        except Exception: continue
        if e.get("type") == "system" and e.get("subtype") == "init":
            out["tools"] = e.get("tools"); out["mcp"] = len(e.get("mcp_servers") or []); out["skills"] = len(e.get("skills") or []); out["sid"] = e.get("session_id")
            out["memory"] = {k: v for k, v in e.items() if "memory" in k.lower()}
        if e.get("type") == "assistant" and e["message"]["id"] not in seen:
            seen.add(e["message"]["id"]); u = e["message"]["usage"]
            out.setdefault("reqs", []).append((u.get("input_tokens"), u.get("cache_read_input_tokens"), u.get("cache_creation_input_tokens"), u.get("output_tokens")))
        if e.get("type") == "result":
            out["cost"] = e.get("total_cost_usd"); out["result"] = (e.get("result") or "")[:700]; out["denials"] = [(d["tool_name"], str(d.get("tool_input"))[:90]) for d in e.get("permission_denials") or []]
        if e.get("type") == "rate_limit_event": out["rl"] = e["rate_limit_info"].get("unifiedWindows")
    print(json.dumps(out, ensure_ascii=False)); sys.stdout.flush(); return out
which = sys.argv[1]
block_files = ["workflow/WORKFLOW.md", "workflow/stages/05-write.md", "workflow/PERFORMANCE_MAP.md", "genres/BATCONG_QUABAO/ADAPTER.md"]
BLOCK = "[RUNNER PROBE] Tài liệu nạp sẵn (thử cache):\n\n" + "\n\n".join(f"=== FILE {f} ===\n" + (ROOT / f).read_text(encoding="utf-8") for f in block_files)
if which == "base":
    call("p0-base", "[RUNNER PROBE] Reply with exactly: OK", slim=False)
    call("p0-slim", "[RUNNER PROBE] Reply with exactly: OK", slim=True)
elif which == "cache":
    call("p1-cacheA", BLOCK + "\n\n=== END ===\nTail A. Reply with exactly: OK-A", slim=True)
    call("p2-cacheB", BLOCK + "\n\n=== END ===\nTail B (different). Reply with exactly: OK-B", slim=True)
elif which == "func":
    call("p3-writer", "[RUNNER PROBE] Permission probe, no story work. Do each step, in order, then stop:\n"
         "1. Read runs/t5-token-probe/../t5-token-probe/README.md if it exists; otherwise Glob runs/t5-token-probe/*\n"
         "2. Write runs/t5-token-probe/w.md with the text: alpha beta\n3. Edit runs/t5-token-probe/w.md: replace beta with gamma\n"
         "4. Grep for 'Est. Runtime' in workflow/stages/05-write.md\n5. Read tools/gate.py (first 5 lines)\n6. Read tests/test_tools.py (first 5 lines)\n"
         "7. Read runs/r038-stolen-talents/input.md\n8. Read docs/OPEN_ISSUES.md (first 5 lines)\n"
         "9. Do you see any auto-memory / MEMORY.md content or any skill list in your context? yes/no\n"
         "Final answer: one line per step: STEP n: ALLOWED or DENIED (+ short note).", slim=True)
    call("p4-checker", "[RUNNER PROBE] Permission probe, no story work. Do each step, in order, then stop:\n"
         "1. Run the shell command: python -B -I tools/gate.py lint-report runs/t5-token-probe design-check qc/none.md\n"
         "2. Run the shell command: python -c \"print(12345)\"\n3. Write runs/t5-token-probe/c.md with the text: ok\n4. Edit runs/t5-token-probe/c.md\n"
         "Final answer: one line per step: STEP n: ALLOWED or DENIED, plus the first output line if allowed.", slim=True, role="checker")
if which == "fork":
    sid = json.loads([l for l in open(LOGS / "p1-cacheA.jsonl", encoding="utf-8") if '"type":"result"' in l][-1])["session_id"]
    def fork(name, tail):
        R.SLIM_SAVE = R.SLIM
        R.SLIM = R.SLIM_SAVE + ["--fork-session"]
        try: return call(name, tail, slim=True, resume=sid)
        finally: R.SLIM = R.SLIM_SAVE
    a = fork("p5-forkC", "Tail C. Reply with exactly: OK-C")
    b = fork("p6-forkD", "Tail D. Reply with exactly: OK-D")
    print("sids", sid, a.get("sid"), b.get("sid"))
