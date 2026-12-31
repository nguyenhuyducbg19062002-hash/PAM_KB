"""Estimate English episode runtime from word counts (auto-config.md 2.1).

Usage: python -I scripts/estimate_runtime.py <episode.md> [...]

Spoken words / 90 is the primary estimate; performed words / 200 is a ceiling.
Performed words = dialogue + action lines + parentheticals; scene slugs, "Characters:" lines, music cues,
End Hook / Next lines and speaker names are format, not screen time, and are excluded.
Both constants are assumptions (~140-150 wpm, ~35-40% non-spoken screen time), not measured on video.
"""
import re
import sys
from pathlib import Path

SPOKEN_WPM = 90
TOTAL_WPM = 200
TOLERANCE_MIN = 0.5

DIALOGUE_LINE = re.compile(r"^\*\*[A-Z][^*]*\*\*")
QUOTE = re.compile(r'"([^"]+)"')
RUNTIME = re.compile(r"Est\. Runtime:\s*~?\s*([0-9]+(?:\.[0-9]+)?)")


def body_of(text: str) -> str:
    """Script body: everything after the first '---' rule (the header block ends there)."""
    parts = re.split(r"^---\s*$", text, maxsplit=1, flags=re.M)
    return parts[1] if len(parts) == 2 else text


FORMAT_PREFIXES = ("## Scene", "**INT.", "**EXT.", "**Characters:", "♪", "> 🎣", "> 📺")
SPEAKER = re.compile(r"^\*\*[A-Z][^*]*\*\*")


def performed(text: str) -> int:
    words = 0
    for line in body_of(text).splitlines():
        s = line.strip()
        if not s or s == "---" or s.startswith(FORMAT_PREFIXES):
            continue
        words += len(SPEAKER.sub("", s).split())
    return words


def count(text: str) -> tuple[int, int]:
    body = body_of(text)
    total = len(body.split())
    spoken = 0
    for line in body.splitlines():
        if DIALOGUE_LINE.match(line):
            spoken += sum(len(q.split()) for q in QUOTE.findall(line))
    return total, spoken


def estimate(performed_words: int, spoken: int) -> float:
    return max(spoken / SPOKEN_WPM, performed_words / TOTAL_WPM)


def declared(text: str) -> float | None:
    m = RUNTIME.search(text)
    return float(m.group(1)) if m else None


def verdict(est: float, decl: float | None) -> str:
    if decl is None:
        return "no Est. Runtime"
    if est > decl + TOLERANCE_MIN:
        return f"OVER by {est - decl:.1f} min"
    return "ok"


def main(argv: list[str]) -> int:
    if len(argv) < 2:
        print(__doc__)
        return 2
    over = 0
    print(f"{'file':<28}{'total':>7}{'perform':>8}{'spoken':>8}{'est min':>9}{'declared':>10}  verdict")
    for name in argv[1:]:
        text = Path(name).read_text(encoding="utf-8")
        total, spoken = count(text)
        perf = performed(text)
        est = estimate(perf, spoken)
        decl = declared(text)
        v = verdict(est, decl)
        over += v.startswith("OVER")
        d = f"~{decl:g}" if decl is not None else "-"
        print(f"{Path(name).name:<28}{total:>7}{perf:>8}{spoken:>8}{est:>9.1f}{d:>10}  {v}")
    return 1 if over else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
