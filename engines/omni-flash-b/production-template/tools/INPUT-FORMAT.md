# Input format (`parse-source.mjs`)

Two text/markdown files required: **script** (`final script.md`, `script.md`, `.txt`) + **characters** (`characters.md`, `.txt`). Dry-run check:
`node tools/parse-source.mjs --dry --input-dir "<dir>"` (or `--characters <file> --script <file>`).

## Rules enforced by `parse-source.mjs`
- Normalizes UTF-8 BOM, CRLF, NBSP, tabs, HTML comments, and bold/italic markers on beat text; never rewords dialogue.
- Every non-blank line becomes a **beat**, **structure**, or `readerReport.skipped`; ambiguous lines fail with `file:line`.
- Missing/unmapped speakers block scenes until classified in `source/incidental-speakers.json` (`lines[]` heard-only or `visibleRoles[]` on-screen).

## Accepted formats
- **`characters.md`:**
  - Legacy: `## NAME — AGE`, role line, `Id:`, `Aliases:`, `Visual:`, `Drive:`, `Arc:`, `Voice:`, `Pressure:/Countered:/Falls:/Returns:/Breaks when:/Mask:`.
  - Layout C: `### CHAR-ID — NAME` + `**Label:**` paragraphs/bullets (Vietnamese/English). Headings without `CHAR-` remain unmapped until classified.
  - Characters sharing a first name require explicit `Id:` / `CHAR-` IDs.
- **`script`:**
  - Episodes: `# EP01 — Title`, `## EPISODE 01 — TITLE (TARGET 2:15)` + `> Key: value` meta.
  - Scenes / Sluglines: `## Scene N: INT. PLACE — TIME` or standalone `INT./EXT./I/E/MONTAGE` (`A / B` = one composite location; `INTERCUT — PLACE:` keeps same scene).
  - Speech: `NAME: line`, `**NAME:** line`, `**NAME (note):** line`, indented/unfinished continuation lines.
  - Channels: `(O.S.)`, `(off-screen)` → `off_screen`; `(phone)` → `on_phone`; `(speaker/radio/intercom/feed/TV/broadcast/walkie-talkie/monitor)` → `speakerphone`; `(V.O.)` / `INTERNAL VOICE — NAME:` / `NARRATOR:` → `internal_voice` / `narration`.

## Intentional limits
No direct Word/PDF reading (export to `.md`/`.txt` first); compound/`INTERCUT` scenes get one shared location reference; script content is never auto-corrected.
