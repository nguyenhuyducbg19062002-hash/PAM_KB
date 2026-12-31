"""Estimate English episode runtime from word counts (auto-config.md 2.1).

Usage: python -I scripts/estimate_runtime.py <episode.md> [...]

Estimate = 0.5 s per spoken word + 0.29 s per other performed word (action, parentheticals): on screen they follow each
other, so they add up. Calibrated 15/12/2026 on the clip seconds the video step set for four films (80 episodes; rendered
clips last exactly the seconds set): films within 10%, episodes about 8% off. The earlier rule, the larger of spoken/90 and
performed/200, fell 13-21% short of the same films. This is an estimate from words, not the length of the cut film.
Performed words = dialogue + action lines + parentheticals; scene slugs, "Characters:" lines, music cues,
End Hook / Next lines, Scene Intent lines and speaker names are format, not screen time, and are excluded.
"""
import re
import sys
from pathlib import Path

SEC_PER_SPOKEN = 0.5
SEC_PER_OTHER = 0.29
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

# Scene Intent inside a scene (P3, 15/12/2026; workflow/stages/05-write.md "Scene Intent"): for the director and the
# actors, never on screen. '> SCENE INTENT: …' / '> HIDDEN FROM VIEWER: …'; a '>' line right under one continues it. Read
# tolerantly (a missing '>' or bold label is still a note), so a slip of layout never turns a note into action.
INTENT = re.compile(r"^\s*(?:>\s*)?\**\s*(SCENE INTENT|HIDDEN FROM VIEWER)\s*\**\s*:\s*\**\s*(.*?)\s*$")
NOT_INTENT = re.compile(r"^\s*>\s*(?:🎣|📺|END\b)")


def split_intent(text: str) -> tuple[str, list[tuple[int, str, str]]]:
    """(the text without its Scene Intent lines, [(line number, label, note)]). A text with no note comes back unchanged."""
    kept, notes, inside = [], [], False
    for n, line in enumerate(text.split("\n"), 1):
        m = INTENT.match(line)
        if m:
            notes.append((n, m.group(1), m.group(2)))
            inside = True
        elif inside and line.lstrip().startswith(">") and not NOT_INTENT.match(line):
            k, lab, t = notes[-1]
            notes[-1] = (k, lab, f"{t} {line.lstrip().lstrip('>').strip()}".strip())
        else:
            inside = False
            kept.append(line)
    return "\n".join(kept), notes


def performed(text: str) -> int:
    words = 0
    for line in body_of(split_intent(text)[0]).splitlines():
        s = line.strip()
        if not s or s == "---" or s.startswith(FORMAT_PREFIXES):
            continue
        words += len(SPEAKER.sub("", s).split())
    return words


def count(text: str) -> tuple[int, int]:
    body = body_of(split_intent(text)[0])
    total = len(body.split())
    spoken = 0
    for line in body.splitlines():
        if DIALOGUE_LINE.match(line):
            spoken += sum(len(q.split()) for q in QUOTE.findall(line))
    return total, spoken


def estimate(performed_words: int, spoken: int) -> float:
    return (spoken * SEC_PER_SPOKEN + max(0, performed_words - spoken) * SEC_PER_OTHER) / 60


def opening(text: str, mark: float = 30.0):
    """(the line on screen about `mark` seconds into the episode, [estimated second each scene ends]). P4 15/12/2026: an
    IDEA that fixes when its hook has landed had no ruler (r044: asked 30 s, written 56 s, a rewrite 76 s, nothing said so)."""
    at, ends, reached = 0.0, [], None
    for line in body_of(split_intent(text)[0]).splitlines():
        s = line.strip()
        if s.startswith("## Scene"):
            if at:
                ends.append(at)
            continue
        spoken = sum(len(q.split()) for q in QUOTE.findall(s)) if DIALOGUE_LINE.match(s) else 0
        at += estimate(performed(line), spoken) * 60
        if reached is None and at >= mark:
            reached = s
    return reached, ends + [at]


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
