"""Replay gate.py runtime after each writing batch of an old run (draft-1 = writer's own version). Temp copies only."""
import shutil, subprocess, sys, tempfile
from pathlib import Path
ROOT = Path(sys.argv[1]); slug = sys.argv[2]
R = ROOT / "runs" / slug
eps = sorted((R / "draft-1/episodes").glob("ep*.md"))
lasts = list(range(5, len(eps), 5)) + [len(eps)]
for last in lasts:
    T = Path(tempfile.mkdtemp(prefix=f"p1-{slug}-{last}-"))
    (T / "episodes").mkdir()
    shutil.copy(R / "run.json", T); shutil.copy(R / "draft-1/02-episode-plan.md", T)
    for p in eps[:last]:
        shutil.copy(p, T / "episodes")
    out = subprocess.run([sys.executable, "-B", "-I", "-X", "utf8", str(ROOT / "tools/gate.py"), "runtime", str(T)], capture_output=True, text=True, encoding="utf-8").stdout
    print(f"== {slug} after ep{last}"); print(out.strip()[:900])
    if "--table" in sys.argv and "VƯỢT" in out:
        t = (T / "runtime.md").read_text(encoding="utf-8"); print(t[t.find("## Ngân"):][:1500]); sys.argv.remove("--table")
