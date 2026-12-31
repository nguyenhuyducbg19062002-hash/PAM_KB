"""Run ONLY the step-7 script QC (two layers) on an existing script, e.g. an old-pipeline script, for same-ruler comparison.

  python -B -I tools/qc_only.py <slug> --idea <idea.md> --episodes <dir with ep*.md> --intake-from <run dir with 00-intake.md> [--genre BATCONG_QUABAO]

Episodes are cleaned the same way as the blind-judge copies (header labels, shot prefixes, emoji removed).
No design files are given (the old pipeline's design is in another format); the checker is told so.
"""
import argparse
import importlib.util
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import run as R  # noqa: E402

spec = importlib.util.spec_from_file_location("bp", r"D:\MICRO_DRAMA_DNA_TEST_COMPARE\blind_prep.py")
bp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bp)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--idea", required=True)
    ap.add_argument("--episodes", required=True)
    ap.add_argument("--intake-from", required=True)
    ap.add_argument("--genre", default="BATCONG_QUABAO")
    a = ap.parse_args()
    ns = argparse.Namespace(slug=a.slug, idea=a.idea, minutes="", until="all", model="claude-opus-5-5", effort="high")
    r = R.Runner(ns)
    run = r.run
    (run / "input.md").write_text(Path(a.idea).read_text(encoding="utf-8"), encoding="utf-8")
    shutil.copy2(Path(a.intake_from) / "00-intake.md", run / "00-intake.md")
    d = run / "draft-1" / "episodes"
    d.mkdir(parents=True, exist_ok=True)
    for p in sorted(Path(a.episodes).glob("ep*.md")):
        n = int(re.search(r"\d+", p.stem).group())
        (d / f"ep{n:02d}.md").write_text(bp.clean(p.read_text(encoding="utf-8"), n), encoding="utf-8")
    (run / "episodes").mkdir(exist_ok=True)
    for p in d.glob("ep*.md"):
        shutil.copy2(p, run / "episodes" / p.name)
    rc, out = R.tool("dna.py", "resolve", a.genre)
    info = json.loads(out)
    load = {}
    for stage in info["load_at"]:
        _, files = R.tool("dna.py", "files", a.genre, stage)
        load[stage] = [str(Path(f).relative_to(ROOT)).replace("\\", "/") for f in files.splitlines() if f.strip()]
    r.state.update({"genre": a.genre, "dna_load": load})
    r.save()
    (run / "run.json").write_text(json.dumps({"slug": a.slug, "genre": a.genre, "dna_files": info["files"],
                                              "target_minutes": "30-40", "note": "QC-only same-ruler run on an existing script"},
                                             ensure_ascii=False, indent=2), encoding="utf-8")
    (run / "qc").mkdir(exist_ok=True)
    p = r.header("7 — QC kịch bản (người kiểm độc lập)", "checker", "script_qc") + r.card("07-script-qc.md") + (
        f"\n\nNhiệm vụ: kiểm lượt chạy {r.rel}/. Kịch bản chấm: {r.rel}/draft-1/episodes/ (từng file). "
        "Lượt này KHÔNG có file thiết kế (01-story-design.md, 02-episode-plan.md, characters.md, runtime.md): bỏ qua bước 5 của thẻ "
        "(đối chiếu thiết kế) và ghi 'không có thiết kế' trong READ-COVERAGE. "
        f"Viết báo cáo vào {r.rel}/qc/script-qc.md.")
    r.call("qc-only", "checker", p, need=r.required_reads("checker", "script_qc"))
    print(R.tool("gate.py", "seal", str(run), "script-qc", str(run / "qc" / "script-qc.md"))[1])


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
