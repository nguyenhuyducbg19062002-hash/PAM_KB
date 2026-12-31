"""Dry build on a temp copy of r038: preload sets, sizes, budget text. No model call."""
import argparse, json, shutil, sys, tempfile
from pathlib import Path
REAL = Path(sys.argv[1]); slug = "r038-stolen-talents"
d = Path(tempfile.mkdtemp(prefix="dry-"))
for sub in ("tools", "genres", "workflow"):
    shutil.copytree(REAL / sub, d / sub, ignore=shutil.ignore_patterns("__pycache__"))
shutil.copytree(REAL / "runs" / slug, d / "runs" / slug)
sys.path.insert(0, str(d / "tools"))
import run as R, readcheck
R.LOG_ROOT = d / "_logs"
r = R.Runner(argparse.Namespace(slug=slug, model="m", effort="e", idea="", minutes="", until="all"))
r.run_call = lambda *a, **k: (_ for _ in ()).throw(SystemExit("NO MODEL CALL ALLOWED"))
def size(files): return sum(len((d / f).read_bytes()) for f in files)
need = r.required_reads("writer", "write")
base = need + ["workflow/WORKFLOW.md"] + [f"runs/{slug}/{n}" for n in r.BASE_STORY if (r.run / n).exists()]
print("write need:", len(need), "files", size(need) // 1000, "KB; base:", len(base), "files", size(base) // 1000, "KB")
for first in (1, 6, 11, 16, 21, 26):
    st = r.story_files(first)
    plan = R.read_plan(need + st)
    extra = [f for f in st if f not in base]
    print(f"batch {first:2d}: story {len(st)} files {size(st)//1000} KB; full preload {len(plan)} Read calls; fork reads {len(R.read_plan(extra))} calls {size(extra)//1000} KB")
fs = r.fix_story("script", "qc/script-qc.md")
print("script-fix story:", len(fs), "files", size(fs) // 1000, "KB;", "need", r.required_reads("writer", r.fix_files("script")))
print("design-fix story:", r.fix_story("design", "qc/design-check.md"))
print(repr(r.runtime_budget())[:300])
