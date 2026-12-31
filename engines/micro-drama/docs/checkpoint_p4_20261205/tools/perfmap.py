"""Performance Map tool (genre-neutral). Spec: workflow/PERFORMANCE_MAP.md.

  python -B -I tools/perfmap.py status <run>                       does this run require a Performance Map, and why
  python -B -I tools/perfmap.py lint <run> [--eps A-B] [--draft]   structural errors only (exit 1 if any) — these close the script gate
  python -B -I tools/perfmap.py report <run> [--eps A-B] [--draft] hints for the checker (never blocking): sizes, soft limits,
                                                                    words that may be expression/camera directions, weak or owner-bound
                                                                    bases, exemptions to look at, maps citing changed episodes,
                                                                    and the continuity worksheet (per character / relationship)
  python -B -I tools/perfmap.py export <run>                       write export/<Title>-Performance-Map.md (gate.py assemble calls this)

--draft reads draft-1/episodes + draft-1/performance (what the step-7 checker scores).

The tool checks what can be decided for certain (structure, ids, coverage, traceable bases, time of writing). Whether a
Meaning is true to the character, specific, supported by its Basis, or drifts into facial/vocal/camera direction is the
checker's call; nothing here says a map is good.
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))   # tools/ (mechanics.py), also under python -I

CUTOVER ="2026-12-02T00:00:00"     # runs started after this without the marker still require a map (no silent skip)
WHY_CODES = set("1234567")
SOFT_BEATS, SOFT_WORDS, SOFT_RATIO = 4, 120, 0.35
FREE_TAGS = {"creative", "inferred", "owner?"}
# words that often mean expression / voice / camera direction; reported for the checker, never blocking
EXPRESSION = re.compile(
    r"\b(eyebrows?|brows?|lips?|mouth|jaw|chin|eyes?|eye[- ]line|glances?|gaze|stares?|blinks?|tilts?|nods?|"
    r"breath(?:es|ing|e)?|sighs?|inhales?|exhales?|pitch|volume|louder|softer|softly|quietly|whispers?|tempo|pace|"
    r"seconds?|close[- ]?up|CU|ECU|wide shot|medium shot|two[- ]shot|OTS|pans?|dolly|push[- ]in|zooms?|camera|"
    r"frame|framing|angle|lens|micro[- ]?expressions?|smirks?|frowns?|purses?)\b", re.I)
NAME_STOP = {"the", "and", "her", "his", "mrs", "mr", "miss", "ms", "dr"}


# ---------------------------------------------------------------- run metadata
def run_json(run: Path):
    p = run / "run.json"
    try:
        return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}
    except json.JSONDecodeError:
        return {}


def requirement(run: Path):
    """(required, reason). Old runs (no marker, no performance/, not started after the cut-over) keep the old pipeline."""
    rj = run_json(run)
    try:
        flag = int(rj.get("performance_map") or 0)
    except (TypeError, ValueError):
        flag = 0
    if flag >= 1:
        return True, f"run.json performance_map={flag}"
    if (run / "performance").is_dir():
        return True, "performance/ exists"
    started = str(rj.get("started") or "")
    if started and started >= CUTOVER:
        return True, f"run.json started {started} ≥ {CUTOVER} but has no performance_map (new run: map still required)"
    return False, "legacy run (no performance_map in run.json, no performance/, started before the cut-over)"


# ---------------------------------------------------------------- text helpers
def norm(t: str) -> str:
    t = t.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    t = t.replace("—", "-").replace("–", "-").replace("*", "").replace("_", "")
    return re.sub(r"\s+", " ", t).strip().lower()


def words(t: str) -> int:
    return len(re.findall(r"\S+", t))


def content_words(block_text: str) -> int:
    """Words a reader of the map reads as prose: the block without its '## Sc' heading and its 'Basis:' reference lines."""
    keep = [ln for ln in block_text.splitlines()[1:] if not re.match(r"^\s*Basis\s*:", ln, re.I)]
    return words(" ".join(keep))


def ep_num(p: Path) -> int:
    return int(re.search(r"(\d+)", p.stem).group(1))


def parse_eps_arg(s):
    if not s:
        return None
    a, _, b = s.partition("-")
    return set(range(int(a), int(b or a) + 1))


# ---------------------------------------------------------------- episodes
def scenes_of(text: str):
    """{n: {'slug': str, 'text': str}} from '## Scene N' headings; slug = first non-empty line after the heading."""
    out = {}
    parts = re.split(r"^## Scene\s+(\d+)\s*$", text, flags=re.M)
    for i in range(1, len(parts), 2):
        n, body = int(parts[i]), parts[i + 1]
        body = re.split(r"^>\s*(?:🎣|END)", body, flags=re.M)[0]
        slug = next((ln.strip() for ln in body.splitlines() if ln.strip()), "")
        out.setdefault(n, {"slug": slug.strip("*").strip(), "text": body})
    return out


def dirs(run: Path, draft: bool):
    base = run / "draft-1" if draft else run
    return base / "episodes", base / "performance"


def load_episodes(run: Path, draft=False):
    ed, _ = dirs(run, draft)
    return {ep_num(p): p.read_text(encoding="utf-8") for p in sorted(ed.glob("ep*.md"))} if ed.exists() else {}


# ---------------------------------------------------------------- maps
FIELD = re.compile(r"^\s*(WHY|PURPOSE|POWER|ENTRY|BEATS|EXIT|Meaning|Basis|Don't play)\s*:\s*(.*)$", re.I)
BEAT = re.compile(r"^\s*(\d+)\.\s+(.*)$")
TRIGGER = re.compile(r"\s*(?:←|<-)\s*")


def parse_map(text: str):
    """{'nomap': [(n, raw)], 'nomap_lines': int, 'blocks': [block], 'problems': [str]}"""
    res = {"nomap": [], "nomap_lines": 0, "blocks": [], "problems": []}
    cur, beat, last = None, None, None
    for ln in text.splitlines():
        if re.match(r"^\s*No map\s*:", ln, re.I):
            res["nomap_lines"] += 1
            rest = ln.split(":", 1)[1]
            if not re.fullmatch(r"\s*none\s*\.?\s*", rest, re.I):
                # 'No map: Sc1 — reason; Sc3, Sc4 — reason': each ';' item starts with the scene ids it exempts
                for seg in rest.split(";"):
                    m = re.match(r"\s*((?:Sc\s*\d+\s*(?:,|and)?\s*)+)(.*)$", seg, re.I)
                    if not m:
                        res["problems"].append(f"'No map:' item does not start with 'ScN': '{seg.strip()[:60]}' "
                                               "(format: 'No map: Sc1 — reason; Sc3 — reason' or 'No map: none')")
                        continue
                    res["nomap"] += [(int(n), seg.strip()) for n in re.findall(r"Sc\s*(\d+)", m.group(1), re.I)]
            continue
        m = re.match(r"^##\s+Sc\s*(\d+)\s*(?:—|-|–)\s*(.+?)\s*$", ln)
        if m:
            cur = {"n": int(m.group(1)), "slug": m.group(2).strip("*").strip(), "fields": {}, "beats": [], "exit": [],
                   "text": ln + "\n"}
            res["blocks"].append(cur)
            beat, last = None, None
            continue
        if re.match(r"^##\s", ln):
            res["problems"].append(f"heading not of the form '## ScN — <slug>': {ln.strip()[:80]}")
            cur = None
            continue
        if cur is None:
            continue
        cur["text"] += ln + "\n"
        if not ln.strip():
            continue
        f = FIELD.match(ln)
        if f:
            key, val = f.group(1).lower(), f.group(2).strip()
            if key not in ("meaning", "basis", "don't play"):
                key = key.upper()
            if key in ("meaning", "basis", "don't play"):
                if beat is None:
                    res["problems"].append(f"Sc{cur['n']}: '{f.group(1)}:' outside a numbered beat")
                else:
                    beat[key] = (beat.get(key, "") + " " + val).strip()
                last = ("beat", key)
            else:
                cur["fields"][key] = val
                if key in ("BEATS", "EXIT"):
                    beat = None
                last = ("field", key)
            continue
        b = BEAT.match(ln)
        if b and last and (last == ("field", "BEATS") or last[0] == "beat"):
            head = b.group(2)
            parts = TRIGGER.split(head, maxsplit=1)
            who, trig = (parts[0].strip(), parts[1].strip()) if len(parts) == 2 else (head.strip(), "")
            beat = {"n": int(b.group(1)), "who": who, "trigger": trig, "arrow": len(parts) == 2}
            cur["beats"].append(beat)
            last = ("beat", "head")
            continue
        if last == ("field", "EXIT") or (last and last[0] == "exit"):
            e = re.match(r"^\s*[-*]\s+(.+?)\s*:\s*(.+)$", ln)
            if e:
                cur["exit"].append({"subject": e.group(1).strip(), "state": e.group(2).strip()})
                last = ("exit", len(cur["exit"]))
            elif re.match(r"^\s*[-*]\s+", ln):
                res["problems"].append(f"Sc{cur['n']}: EXIT line without '<subject>: <state>': {ln.strip()[:80]}")
            elif cur["exit"]:
                cur["exit"][-1]["state"] += " " + ln.strip()
            continue
        if last and last[0] == "beat" and last[1] != "head":
            beat[last[1]] = (beat.get(last[1], "") + " " + ln.strip()).strip()
        elif last and last[0] == "field":
            cur["fields"][last[1]] = (cur["fields"][last[1]] + " " + ln.strip()).strip()
    return res


def load_maps(run: Path, draft=False):
    _, pd = dirs(run, draft)
    return {ep_num(p): p.read_text(encoding="utf-8") for p in sorted(pd.glob("ep*.md"))} if pd.exists() else {}


# ---------------------------------------------------------------- basis resolution
class Sources:
    def __init__(self, run: Path, episodes):
        self.run = run
        self.eps = episodes
        self.idea = (run / "input.md").read_text(encoding="utf-8") if (run / "input.md").exists() else ""
        self.design_files = {n: (run / n).read_text(encoding="utf-8") for n in ("01-story-design.md", "02-episode-plan.md")
                             if (run / n).exists()}
        self.chars = (run / "characters.md").read_text(encoding="utf-8") if (run / "characters.md").exists() else ""
        self.run_path = run

    def char_field(self, name: str, field: str):
        """Text of the bullet '**<field>…:**' in the '## ' section of characters.md whose heading contains <name>."""
        secs = re.split(r"^##\s+", self.chars, flags=re.M)
        nm = norm(name)
        for s in secs[1:]:
            head, _, body = s.partition("\n")
            hn = norm(head)
            if not (re.search(rf"\b{re.escape(nm)}\b", hn) or hn.startswith(nm)):
                continue
            fn = norm(field)
            for ln in body.splitlines():
                m = re.match(r"^\s*[-*]\s+\*\*(.+?)\*\*\s*(.*)$", ln)
                if m and norm(m.group(1)).rstrip(":").strip().startswith(fn):
                    return m.group(2).strip() or m.group(1).strip()       # the field's own text, not the whole profile
        return None

    def design_turn(self, cluster: str, turn: str):
        txt = self.design_files.get("01-story-design.md", "")
        m = re.search(rf"^###\s+{re.escape(cluster)}\b.*$", txt, re.M | re.I)
        if not m:
            return None
        sec = txt[m.end():]
        nxt = re.search(r"^#{2,3}\s", sec, re.M)
        sec = sec[: nxt.start()] if nxt else sec
        r = re.search(rf"^\|\s*{re.escape(turn)}\s*\|(.+)$", sec, re.M | re.I)
        if not r:
            return None
        cells = [c.strip() for c in r.group(1).strip().strip("|").split("|")]
        return cells[0] + (f" — Change: {cells[1]}" if len(cells) > 1 and cells[1] else "")

    def design_quote(self, q: str):
        nq = norm(q)
        for name, txt in self.design_files.items():
            if nq and nq in norm(txt):
                head = ""
                for ln in txt.splitlines():
                    if re.match(r"^#{2,3}\s", ln):
                        head = ln.lstrip("#").strip()
                    if nq in norm(ln):
                        return f"{name} · {head}"
                return name
        return None

    def script_quote(self, ep: int, q: str):
        return bool(q) and ep in self.eps and norm(q) in norm(self.eps[ep])


TAG = re.compile(r"\[([^\[\]]+)\]")
QUOTE = re.compile(r'["“](.+?)["”]')


def check_basis(basis: str, ep: int, src: Sources, where: str):
    """(problems, refs) — refs: list of (kind, key, resolved text) for the export appendix."""
    probs, refs = [], []
    tags = TAG.findall(basis or "")
    if not tags:
        return [f"{where}: Basis has no [tag]"], refs
    for t in tags:
        t0 = t.strip()
        low = t0.lower()
        head = re.match(r"^(idea|char|design|mech|script(?:\s+ep\s*\d+)?|creative|inferred|owner\?)\b\s*:?\s*(.*)$", low, re.S)
        if not head:
            probs.append(f"{where}: unknown Basis tag [{t0}] (allowed: IDEA, char, design, mech, script, script EpN, creative, inferred, OWNER?)")
            continue
        kind = head.group(1)
        rest = t0[len(t0) - len(head.group(2)):] if head.group(2) else ""
        q = QUOTE.search(rest)
        if kind == "idea":
            if q and norm(q.group(1)) not in norm(src.idea):
                probs.append(f"{where}: [IDEA] quote not found in input.md: \"{q.group(1)[:60]}\"")
            elif q:
                refs.append(("IDEA", q.group(1), "input.md"))
        elif kind == "char":
            m = re.match(r"^\s*(.+?)\s*/\s*(.+?)\s*$", rest)
            if not m:
                probs.append(f"{where}: [char: …] must be [char: <Name>/<Field>]: [{t0}]")
                continue
            hit = src.char_field(m.group(1), m.group(2))
            if not hit:
                probs.append(f"{where}: [char: {m.group(1)}/{m.group(2)}] not found in characters.md")
            else:
                refs.append(("char", f"{m.group(1)}/{m.group(2)}", hit))
        elif kind == "design":
            m = re.match(r"^\s*(C\d+)\s+(t\d+)\s*$", rest, re.I)
            if m:
                hit = src.design_turn(m.group(1).upper(), m.group(2).lower())
                if not hit:
                    probs.append(f"{where}: [design: {m.group(1)} {m.group(2)}] — no such turn row under '### {m.group(1)}'")
                else:
                    refs.append(("design", f"{m.group(1).upper()} {m.group(2).lower()}", hit))
            elif q:
                hit = src.design_quote(q.group(1))
                if not hit:
                    probs.append(f"{where}: [design] quote not found in 01-story-design.md / 02-episode-plan.md: \"{q.group(1)[:60]}\"")
                else:
                    refs.append(("design", q.group(1), hit))
            else:
                probs.append(f"{where}: [design: …] must be [design: C<n> t<n>] or [design: \"quote\"]: [{t0}]")
        elif kind == "mech":
            import mechanics
            ident = rest.strip().strip("`")
            hit = mechanics.find_id(src.run_path, ident) if re.fullmatch(r"M\d+(?:\.[KS]\d+)?|X\d+", ident) else None
            if not hit:
                probs.append(f"{where}: [mech: {ident}] — no such id in mechanics.md (M#, M#.K#, M#.S#, X#)")
            else:
                refs.append(("mech", ident, hit))
        elif kind.startswith("script"):
            m = re.search(r"ep\s*(\d+)", kind)
            n = int(m.group(1)) if m else ep
            if n > ep:
                probs.append(f"{where}: [script Ep{n}] cites a later episode (a map may use only episodes written by then)")
            elif not q:
                probs.append(f"{where}: [script …] needs a \"quote\": [{t0}]")
            elif not src.script_quote(n, q.group(1)):
                probs.append(f"{where}: [script Ep{n}] quote not found in that episode: \"{q.group(1)[:60]}\"")
    return probs, refs


# ---------------------------------------------------------------- lint
def lint(run: Path, eps=None, draft=False):
    """(errors, parsed) — structural problems only."""
    errors = []
    req, why = requirement(run)
    if not req:
        return [], {}
    episodes = load_episodes(run, draft)
    maps = load_maps(run, draft)
    _, pd = dirs(run, draft)
    src = Sources(run, episodes)
    parsed = {}
    if not pd.exists():
        errors.append(f"{pd.relative_to(run).as_posix()}/ missing — this run requires a Performance Map ({why})")
    for n in sorted(maps):
        if (eps is None or n in eps) and n not in episodes:
            errors.append(f"performance/ep{n:02d}.md has no episodes/ep{n:02d}.md")
    for n in sorted(episodes):
        if eps is not None and n not in eps:
            continue
        tag = f"ep{n:02d}"
        sc = scenes_of(episodes[n])
        if not sc:
            errors.append(f"{tag}: no '## Scene N' headings in the episode")
        if n not in maps:
            if pd.exists():
                errors.append(f"{tag}: performance/{tag}.md missing (every episode has a map file; 'No map: Sc…' when no scene needs one)")
            continue
        p = parse_map(maps[n])
        parsed[n] = p
        errors += [f"{tag}: {x}" for x in p["problems"]]
        mapped, exempt = {}, {}
        for b in p["blocks"]:
            if b["n"] in mapped:
                errors.append(f"{tag} Sc{b['n']}: mapped twice")
            mapped[b["n"]] = b
        for s, _ in p["nomap"]:
            if s in exempt:
                errors.append(f"{tag} Sc{s}: listed twice in 'No map:'")
            exempt[s] = True
        for s in sorted(set(mapped) | set(exempt)):
            if s not in sc:
                errors.append(f"{tag} Sc{s}: no such scene in episodes/{tag}.md (scenes: {', '.join(map(str, sorted(sc))) or 'none'})")
        for s in sorted(set(mapped) & set(exempt)):
            errors.append(f"{tag} Sc{s}: both mapped and listed in 'No map:'")
        for s in sorted(sc):
            if s not in mapped and s not in exempt:
                errors.append(f"{tag} Sc{s}: neither mapped nor listed in 'No map:'")
        for s, b in mapped.items():
            w = f"{tag} Sc{s}"
            if s in sc and norm(b["slug"]) != norm(sc[s]["slug"]):
                errors.append(f"{w}: slug '{b['slug']}' ≠ script '{sc[s]['slug']}'")
            f = b["fields"]
            for k in ("WHY", "PURPOSE", "POWER"):
                if not f.get(k, "").strip():
                    errors.append(f"{w}: missing {k}")
            if f.get("WHY"):
                codes = re.findall(r"\d+", f["WHY"])
                bad = [c for c in codes if c not in WHY_CODES]
                if not codes or bad or re.sub(r"[\d,\s]", "", f["WHY"]):
                    errors.append(f"{w}: WHY must list case numbers 1–7 (got '{f['WHY']}')")
            pw = f.get("POWER", "")
            if pw and not (re.search(r"→|->", pw) or re.match(r"^\s*none at stake\b", pw, re.I)):
                errors.append(f"{w}: POWER must be '<start> → <end>' or 'none at stake'")
            if "BEATS" not in f:
                errors.append(f"{w}: missing BEATS")
            if not b["beats"]:
                errors.append(f"{w}: no numbered beat")
            for bt in b["beats"]:
                bw = f"{w} beat {bt['n']}"
                if not bt["who"] or not bt["arrow"] or not bt["trigger"]:
                    errors.append(f"{bw}: header must be '<character> ← <trigger on the page>'")
                if not bt.get("meaning", "").strip():
                    errors.append(f"{bw}: missing Meaning")
                if not bt.get("basis", "").strip():
                    errors.append(f"{bw}: missing Basis")
                else:
                    pr, _ = check_basis(bt["basis"], n, src, bw)
                    errors += pr
            if "EXIT" not in f:
                errors.append(f"{w}: missing EXIT")
            elif not b["exit"]:
                errors.append(f"{w}: EXIT needs at least one '- <character or A ↔ B>: <state>' line")
    return errors, parsed


# ---------------------------------------------------------------- report (hints for the checker)
def subject_names(subject: str):
    names = []
    for part in re.split(r"↔|<->|&|/|,| and ", subject):
        toks = [t for t in re.findall(r"[A-Za-z][A-Za-z'.-]+", part) if t.lower() not in NAME_STOP]
        if toks:
            names.append(toks[0])
    return names


def appears(names, text):
    return all(re.search(rf"\b{re.escape(n)}\b", text, re.I) for n in names)


def report(run: Path, eps=None, draft=False):
    req, why = requirement(run)
    out = [f"# perfmap report · {run.name}{' · draft-1' if draft else ''}", f"Mode: {'required' if req else 'not applicable'} ({why})"]
    if not req:
        return "\n".join(out)
    errors, parsed = lint(run, eps, draft)
    episodes = load_episodes(run, draft)
    src = Sources(run, episodes)
    out.append(f"Structural errors (block the script gate): {len(errors)}")
    out += [f"  - {e}" for e in errors[:40]] + (["  - …"] if len(errors) > 40 else [])
    ep_words = sum(words(episodes[n]) for n in episodes if eps is None or n in eps)
    map_words, map_content, n_sc, n_map = 0, 0, 0, 0
    soft, vocab, weak, owner, copies, exempt_look = [], [], [], [], [], []
    char_lines = [ln for ln in src.chars.splitlines() if words(ln) >= 8]
    for n in sorted(parsed):
        sc = scenes_of(episodes.get(n, ""))
        n_sc += len(sc)
        for s, raw in parsed[n]["nomap"]:
            if s in sc:
                speakers = {m for m in re.findall(r"^\*\*([A-Z][A-Z .'-]+)\*\*", sc[s]["text"], re.M)}
                if len(speakers) >= 2:
                    exempt_look.append(f"Ep{n} Sc{s} exempt ({raw[:50]}) but {len(speakers)} characters speak: {', '.join(sorted(speakers))}")
        for b in parsed[n]["blocks"]:
            n_map += 1
            w = content_words(b["text"])
            map_words += words(b["text"])
            map_content += w
            loc = f"Ep{n} Sc{b['n']}"
            if len(b["beats"]) > SOFT_BEATS:
                soft.append(f"{loc}: {len(b['beats'])} beats (usual 1–{SOFT_BEATS})")
            if w > SOFT_WORDS:
                soft.append(f"{loc}: {w} content words (usual ≤{SOFT_WORDS}, Basis lines not counted; climax may exceed if needed)")
            texts = [("PURPOSE", b["fields"].get("PURPOSE", "")), ("ENTRY", b["fields"].get("ENTRY", ""))]
            texts += [(f"beat {bt['n']} {k}", bt.get(k, "")) for bt in b["beats"] for k in ("meaning", "don't play")]
            texts += [("EXIT", e["state"]) for e in b["exit"]]
            for lab, t in texts:
                hits = sorted({h.lower() for h in EXPRESSION.findall(t)})
                if hits:
                    vocab.append(f"{loc} {lab}: {', '.join(hits)} — \"{t[:90]}\"")
                tw = norm(t).split()
                for cl in char_lines:
                    cw = norm(cl)
                    if any(" ".join(tw[i:i + 8]) in cw for i in range(max(0, len(tw) - 7))):
                        copies.append(f"{loc} {lab}: 8+ words copied from characters.md — \"{cl.strip()[:80]}\"")
                        break
            for bt in b["beats"]:
                tags = [t.split(":")[0].strip().lower() for t in TAG.findall(bt.get("basis", ""))]
                if tags and all(t in FREE_TAGS for t in tags):
                    weak.append(f"{loc} beat {bt['n']}: Basis only {', '.join(tags)} — check it agrees with profile, design and scene")
                if "owner?" in tags:
                    owner.append(f"{loc} beat {bt['n']}: [OWNER?] — {bt.get('meaning', '')[:90]}")
    ratio = map_content / ep_words if ep_words else 0
    out.append(f"\nSize: {n_map} mapped / {n_sc} scenes · episodes {ep_words} words · map {map_words} words in all "
               f"({map_words / ep_words if ep_words else 0:.0%}) · {map_content} content words without Basis lines "
               f"({ratio:.0%}; usual ≤{SOFT_RATIO:.0%})" + ("  ← above the usual ratio" if ratio > SOFT_RATIO else ""))
    for title, items in (("Soft limits exceeded (checker judges whether the extra is needed)", soft),
                         ("Words that may be expression / voice / camera direction (checker judges in context)", vocab),
                         ("Beats resting only on creative / inferred / owner bases", weak),
                         ("[OWNER?] items (block only if they affect the story significantly — STATUS via the checker)", owner),
                         ("Possible copy of the character profile", copies),
                         ("Exemptions to look at (several characters speak)", exempt_look)):
        out.append(f"\n## {title}: {len(items)}")
        out += [f"- {x}" for x in items]
    if not draft and (run / "draft-1" / "episodes").exists():
        changed = {n for n, t in episodes.items()
                   if (run / "draft-1" / "episodes" / f"ep{n:02d}.md").exists()
                   and (run / "draft-1" / "episodes" / f"ep{n:02d}.md").read_text(encoding="utf-8") != t}
        hits = []
        for n in sorted(parsed):
            for b in parsed[n]["blocks"]:
                cited = {n} | {int(x) for x in re.findall(r"\[script\s+Ep\s*(\d+)", b["text"], re.I)}
                touched = sorted(cited & changed)
                if touched:
                    hits.append(f"Ep{n} Sc{b['n']} cites changed episode(s) {', '.join('Ep%d' % x for x in touched)}")
        out.append(f"\n## Maps resting on episodes changed since draft-1: {len(hits)}")
        out += [f"- {x}" for x in hits]
    out.append("\n" + continuity(episodes, parsed, eps))
    return "\n".join(out)


def continuity(episodes, parsed, eps=None):
    """Per character / relationship: each EXIT state, then where that subject appears next (mapped or not)."""
    order = []
    for n in sorted(episodes):
        for s, d in sorted(scenes_of(episodes[n]).items()):
            order.append((n, s, d["text"]))
    blocks = {(n, b["n"]): b for n, p in parsed.items() for b in p["blocks"]}
    lines = ["## Continuity worksheet (the checker judges: kept, changed with a visible cause, or ENTRY given)"]
    count = 0
    for i, (n, s, _) in enumerate(order):
        b = blocks.get((n, s))
        if not b or (eps is not None and n not in eps):
            continue
        for e in b["exit"]:
            names = subject_names(e["subject"])
            if not names:
                continue
            nxt = []
            for (n2, s2, t2) in order[i + 1:]:
                if not appears(names, t2):
                    continue
                b2 = blocks.get((n2, s2))
                if b2:
                    entry = b2["fields"].get("ENTRY", "")
                    same = [x["state"] for x in b2["exit"] if subject_names(x["subject"]) == names]
                    nxt.append(f"Ep{n2} Sc{s2} [map{'; ENTRY: ' + entry[:70] if entry else ''}"
                               f"{'; EXIT: ' + same[0][:70] if same else ''}]")
                    if same:
                        break
                else:
                    nxt.append(f"Ep{n2} Sc{s2} [no map — read the scene]")
                if len(nxt) >= 3:
                    break
            count += 1
            lines.append(f"- {e['subject']} — EXIT Ep{n} Sc{s}: {e['state'][:120]}")
            lines.append("    → " + (" · ".join(nxt) if nxt else "no later appearance in these episodes"))
    if count == 0:
        lines.append("- (no EXIT lines)")
    return "\n".join(lines)


# ---------------------------------------------------------------- export
def title_slug(run: Path):
    hp = run / "script-header.md"
    header = hp.read_text(encoding="utf-8").strip() if hp.exists() else ""
    title = re.sub(r"^#\s*", "", header.splitlines()[0]).strip() if header else run.name
    title = title or run.name
    return title, re.sub(r"[^A-Za-z0-9]+", "-", title).strip("-") or run.name


def export(run: Path):
    req, why = requirement(run)
    if not req:
        return None
    errors, parsed = lint(run)
    maps = load_maps(run)
    episodes = load_episodes(run)
    src = Sources(run, episodes)
    title, slug = title_slug(run)
    refs = {}
    for n, p in parsed.items():
        for b in p["blocks"]:
            for bt in b["beats"]:
                _, rr = check_basis(bt.get("basis", ""), n, src, "")
                for kind, key, txt in rr:
                    refs.setdefault(kind, {})[key] = txt
    n_sc = sum(len(scenes_of(t)) for t in episodes.values())
    n_map = sum(len(p["blocks"]) for p in parsed.values())
    head = [f"# {title} — Performance Map", "",
            f"Companion to `final script.md` ({len(episodes)} episodes; {n_map} of {n_sc} scenes mapped). "
            "Scene ids `Sc N` match `## Scene N` of each episode. This document records what the actions and lines mean "
            "to the characters; it does not direct faces, voices or camera.",
            "Basis tags: [IDEA] the source idea · [char: Name/Field] character profile (quoted in Sources below) · "
            "[design: …] story design (quoted below) · [mech: id] special-mechanism profile (quoted below) · [script EpN:\"…\"] the script · [creative] a writer's choice within the "
            "brief · [inferred] the writer's reading · [OWNER?] awaiting the owner. HIDDEN FROM VIEWER marks a truth the "
            "character knows that the audience is not yet shown.", ""]
    if errors:
        head += [f"> Structural errors at export ({len(errors)}): " + "; ".join(errors[:5]) + ("…" if len(errors) > 5 else ""), ""]
    body = []
    for n in sorted(maps):
        body.append(maps[n].strip())
    # Only what a reader of the map cannot see in it: the text of a profile field or a design turn it points to. A quoted
    # basis already carries its words in the map, so the appendix gives only where the quote comes from.
    src_lines = ["## Sources referenced"]
    for kind, label in (("char", "Character profile (characters.md)"), ("design", "Story design"), ("IDEA", "IDEA")):
        items = refs.get(kind, {})
        if items:
            src_lines.append(f"\n### {label}")
            for k, v in sorted(items.items()):
                if kind == "char" or (kind == "design" and re.fullmatch(r"C\d+ t\d+", k)):
                    src_lines.append(f"- **{k}** — {v}")
                else:
                    short = " ".join(k.split()[:6]) + (" …" if len(k.split()) > 6 else "")
                    src_lines.append(f"- \"{short}\" — quoted verbatim from {v}")
    doc = "\n".join(head) + "\n---\n\n" + "\n\n---\n\n".join(body) + "\n\n---\n\n" + "\n".join(src_lines) + "\n"
    (run / "export").mkdir(exist_ok=True)
    dst = run / "export" / f"{slug}-Performance-Map.md"
    dst.write_text(doc, encoding="utf-8")
    return dst, errors


# ---------------------------------------------------------------- cli
def main(a):
    if len(a) < 3 or a[1] not in ("status", "lint", "report", "export"):
        print(__doc__)
        sys.exit(2)
    run = Path(a[2]).resolve()
    rest = a[3:]
    eps = parse_eps_arg(rest[rest.index("--eps") + 1]) if "--eps" in rest else None
    draft = "--draft" in rest
    if a[1] == "status":
        req, why = requirement(run)
        print(f"{'required' if req else 'not applicable'}: {why}")
    elif a[1] == "lint":
        req, why = requirement(run)
        if not req:
            print(f"perfmap lint: not applicable ({why})")
            return
        errors, _ = lint(run, eps, draft)
        for e in errors:
            print("ERROR", e)
        print(f"perfmap lint: {len(errors)} structural error(s)" + ("" if errors else " · OK"))
        sys.exit(1 if errors else 0)
    elif a[1] == "report":
        print(report(run, eps, draft))
    elif a[1] == "export":
        r = export(run)
        if r is None:
            print("perfmap export: not applicable (legacy run)")
        else:
            print(f"performance map → export/{r[0].name}" + (f" · {len(r[1])} structural error(s)" if r[1] else ""))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv)
