"""Run the new lint-report on every sealed report of old runs (read-only on a temp copy) and compare with check."""
import shutil, subprocess, sys, tempfile, json
from pathlib import Path
ROOT = Path(sys.argv[1])
for slug in sys.argv[2:]:
    T = Path(tempfile.mkdtemp(prefix="p3-")) / slug
    shutil.copytree(ROOT / "runs" / slug, T)
    for s in json.loads((T / ".gate/seals.json").read_text(encoding="utf-8")):
        out = subprocess.run([sys.executable, "-B", "-I", str(ROOT / "tools/gate.py"), "lint-report", str(T), s["stage"], str(T / s["report"])],
                             capture_output=True, text=True, encoding="utf-8").stdout.strip()
        print(f"== {slug} {s['stage']} {s['report']}\n{out[:1500]}")
