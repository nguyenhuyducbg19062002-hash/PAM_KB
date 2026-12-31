"""List Read/Grep calls on r023 story files in the checker transcripts (evidence for the audit)."""
import json
import os
import sys

sys.stdout.reconfigure(encoding="utf-8")
LOG = r"D:\MICRO_DRAMA_DNA_TEST_LOGS\r023-widow-bullet"
KEYS = ("01-story", "02-episode", "characters", "RUN-NOTES", "runtime", "ep20", "ep21", "FIX-LOG")
for f in sys.argv[1:]:
    rows = []
    for line in open(os.path.join(LOG, f), encoding="utf-8", errors="replace"):
        try:
            ev = json.loads(line)
        except json.JSONDecodeError:
            continue
        if ev.get("type") != "assistant":
            continue
        for c in ev.get("message", {}).get("content", []):
            if c.get("type") == "tool_use" and c["name"] in ("Read", "Grep"):
                p = (c["input"].get("file_path") or c["input"].get("path") or "").replace("\\", "/")
                if "r023" in p:
                    rows.append((c["name"], p.split("r023-widow-bullet/")[-1], c["input"].get("pattern", "")[:40],
                                 c["input"].get("offset"), c["input"].get("limit")))
    print("==", f, "calls on run files:", len(rows))
    for r in rows:
        if any(k in r[1] for k in KEYS):
            print("  ", r)
