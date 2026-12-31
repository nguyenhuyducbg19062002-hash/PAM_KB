"""Rebuild the design-approved 02-episode-plan.md of r023 (sha ba2358ea…, sealed by qc/design-recheck-1.md) for the r023 S2 test.

Old seals kept no snapshot. draft-1/02-episode-plan.md is the plan after step 5; the step-5 writers changed it with Edit
calls that are in their transcripts. Undoing exactly those Edit calls (new → old, newest first) must give back the sealed
sha; `gate.py adopt` refuses anything else. Writes the rebuilt file to the path given as argv[1]; changes nothing in the run.
"""
import hashlib
import json
import sys
from pathlib import Path

RUN = Path(r"D:\MICRO_DRAMA_WORKFLOW_DNA_DEV\runs\r023-widow-bullet")
LOGS = Path(r"D:\MICRO_DRAMA_DNA_TEST_LOGS\r023-widow-bullet")
STEP5 = ["write-ep01-05", "write-ep06-10", "write-ep11-15", "write-ep16-20", "write-ep21-21"]

edits = []
for name in STEP5:
    p = LOGS / f"{name}.jsonl"
    for line in p.read_text(encoding="utf-8", errors="replace").splitlines():
        try:
            ev = json.loads(line)
        except json.JSONDecodeError:
            continue
        if ev.get("type") != "assistant":
            continue
        for c in ev.get("message", {}).get("content", []):
            if c.get("type") == "tool_use" and c["name"] == "Edit" and c["input"].get("file_path", "").endswith("02-episode-plan.md"):
                edits.append((name, c["input"]["old_string"], c["input"]["new_string"]))
text = (RUN / "draft-1" / "02-episode-plan.md").read_text(encoding="utf-8")
for name, old, new in reversed(edits):
    assert text.count(new) == 1, f"{name}: edit not found exactly once"
    text = text.replace(new, old)
out = Path(sys.argv[1])
out.write_bytes(text.encode("utf-8"))
sys.stdout.reconfigure(encoding="utf-8")
print(f"undid {len(edits)} step-5 Edit calls; sha {hashlib.sha256(out.read_bytes()).hexdigest()[:8]} → {out}")
