"""Make a first-time-viewer copy of a script: keep what an audience sees/hears, drop reader-only labels.
Usage: python -I viewer_strip.py <out_dir> (--dir <episodes dir> | --file <single script with '# EPISODE N' headings>)
Kept: action, dialogue, (V.O.)/(INNER V.O.), ON SCREEN, AUDIENCE CAPTION, parentheticals.
Dropped/neutralised: episode titles, header lines, scene slugs (-> [NEW SCENE]), End Hook lines, intro ages and
possessive relationship tags after a CAPITALISED name, flashback labels (-> QUICK CUT:), 'BACK TO PRESENT' (-> CUT BACK).
"""
import re
import sys
from pathlib import Path

HEAD = re.compile(r"^(Est\. Runtime|Characters:|Deviations:)")
SLUG = re.compile(r"^\*\*(INT|EXT|INT\./EXT|I/E)[^*]*\*\*\s*$")
FLASHLBL = re.compile(r"^(FLASH|PREVIOUS-LIFE MEMORY)\s*—\s*(.*)$")
AGE = re.compile(r"\b([A-Z][A-Z'.-]+(?: [A-Z][A-Z'.-]+)*) ?\((\d{1,2})\)")
AGE2 = re.compile(r"\b([A-Z][A-Z'.-]+(?: [A-Z][A-Z'.-]+)*), \d{1,2}(,|\b)")
REL = re.compile(r"\b([A-Z][A-Z'.-]+(?: [A-Z][A-Z'.-]+)*), ((?:[A-Z][a-z]+'s|VALE's|his|her|the [A-Za-z]+'s) [^,.]{1,40}),")


def flash(rest: str) -> str:
    if rest.startswith("AUDIENCE CAPTION:"):
        return "QUICK CUT: " + rest
    m = re.match(r"^([^.:\"]{0,45}):\s*(.*)$", rest)
    if m:
        rest = m.group(2)
    rest = re.sub(r"^\d{4}\.\s*", "", rest)
    return "QUICK CUT: " + rest


def clean(text: str, n: int) -> str:
    out = [f"# Episode {n}", ""]
    body = re.split(r"^---\s*$", text, maxsplit=1, flags=re.M)
    body = body[1] if len(body) == 2 else text
    for line in body.splitlines():
        s = line.rstrip()
        st = s.strip()
        if st.startswith(">") or st == "---" or st.startswith("## Scene") or HEAD.match(st):
            continue
        if SLUG.match(st):
            out.append("[NEW SCENE]")
            continue
        m = FLASHLBL.match(st)
        if m:
            s = flash(m.group(2))
        elif st.startswith("BACK TO PRESENT"):
            s = re.sub(r"^BACK TO PRESENT\s*—\s*", "CUT BACK — ", st)
        elif st.startswith("MATCH CUT FROM"):
            s = re.sub(r"^MATCH CUT FROM [^:]*:\s*", "MATCH CUT: ", st)
        if not st.startswith("**") or SLUG.match(st):
            s = AGE.sub(r"\1", s)
            s = AGE2.sub(lambda mm: mm.group(1) + (mm.group(2) if mm.group(2) == "," else ""), s)
            s = REL.sub(r"\1,", s)
        out.append(s)
    t = "\n".join(out)
    return re.sub(r"\n{3,}", "\n\n", t).strip() + "\n"


def main():
    outd = Path(sys.argv[1])
    outd.mkdir(parents=True, exist_ok=True)
    if sys.argv[2] == "--dir":
        eps = [(int(re.search(r"\d+", p.stem).group()), p.read_text(encoding="utf-8")) for p in sorted(Path(sys.argv[3]).glob("ep*.md"))]
    else:
        txt = Path(sys.argv[3]).read_text(encoding="utf-8")
        parts = re.split(r"^# EPISODE (\d+)[^\n]*$", txt, flags=re.M)
        eps = [(int(parts[i]), parts[i + 1]) for i in range(1, len(parts), 2)]
    total = 0
    for n, t in eps:
        c = clean(t, n)
        total += len(c.split())
        (outd / f"ep{n:02d}.md").write_text(c, encoding="utf-8")
    print(f"{len(eps)} episodes, {total} words -> {outd}")


if __name__ == "__main__":
    main()
