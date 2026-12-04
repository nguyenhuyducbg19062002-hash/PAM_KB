# Input of the Omni pipeline: what the reader understands

The pipeline needs exactly two files from the writer: **the script** and **`characters.md`**. No other file, no image. They are read by
`tools/parse-source.mjs` (the Omni pipeline has its own reader; it is NOT shared with the Seedance branch). Test: `node tools/input-reader-test.mjs`.
Reader-only check of a pair of files, writing nothing:

```bash
node tools/parse-source.mjs --dry --input-dir "<folder with the two files>"        # or --characters <file> --script <file>
```

## Where the files are
`INPUT_DIR` (default `<root>/input`), or `--characters` / `--script`, or env `CHARACTERS_FILE` / `SCRIPT_FILE`.
Names: `characters.md` | `characters.txt`; script `final script.md` | `final-script.md` | `final_script.md` | `final script.txt` | `final-script.txt` | `script.md` | `script.txt`.
Exactly one of each: two candidates is an error (pick one with `--script`).

## What happens to the text (structure only; nothing is reworded)
UTF-8 BOM removed · CRLF/CR → LF · NBSP and other Unicode spaces → space · zero-width characters removed · tab → space (leading tab = indentation) · NFC ·
HTML comments removed. Dialogue keeps its own dashes, quotes and punctuation. `**bold**` and `*italic*` markers are removed from beat text.
Line numbers in messages are the lines of the file on disk.

## Never silent
Every non-blank line of the script is a **beat**, **structure** (headings, sluglines, episode meta) or listed in
`source/normalized-input.json → readerReport.skipped` (`preface`, `transition`, `divider`, `comment`, `end-notes-section`, `non-script-section`,
`before-first-scene`) with its line and reason. `readerReport.scriptLines` is the account (`nonBlank = beats + structure + skipped`).
Sections of `characters.md` that are not characters are in `readerReport.ignoredSections`; `readerReport.warnings` lists what looked doubtful.
A line the reader cannot place is an **input error** with `file:line` and the text, and nothing is written.

## characters.md
* **Legacy**: `## NAME — AGE` (or `— 30s` text), a role line, then `Id:` `Aliases:` `Visual:` `Drive:` `Arc:` `Voice:` `Public face:` `Real function:` `Function:`
  and the behaviour labels `Pressure:` `Countered:` `Falls:` `Returns:` `Breaks when:` `Mask:` (planner material, kept under `behavior`, never in a prompt).
* **Layout C**: `### CHAR-ID — NAME` (the writer's id is used) followed by `**Label:** text` paragraphs and `- bullets` that belong to the label above, in any
  language (`**Theo kịch bản:**`, `**Đề xuất ngoại hình:**`, `**Trang phục:**` …). Every label is kept in `fields.<camelCaseAscii>`; the appearance label feeds
  `visual`, the script-facts label gives `role` and the age (`28 tuổi`, `28 years old`). `**Aliases:**` adds aliases. Other sections (usage notes, tables, a
  system voice, crowds, continuity locks) are not characters. A heading without `CHAR-` (a system voice such as WARDEN) is not a character: its cue stays an
  unmapped speaker until `source/incidental-speakers.json` classifies it.
* A title in the name (Dr., Captain, Mr, Mrs, Officer …) adds the aliases "Eli Morgan" and "Dr. Morgan"; derived first/last-name keys ignore the title.
  `ADA KNOX` is a person: `ADA`, `ADA KNOX`, `Ada` all resolve to it.
* Two characters sharing a first name need explicit `Id:` (legacy) or CHAR ids (layout C); the bare cue is then unmapped, not guessed.

## script
| Element | Forms read |
| --- | --- |
| Episode | `# EP01 — Title` · `## EPISODE 01 — TITLE (TARGET 2:15)` · `# Episode 3: Title [2:15]` (id `EPnn`, duration → `meta.target`) · `> Key: value` meta lines · no heading at all → whole script is EP01 (warning) |
| Scene | `## Scene N: INT. PLACE — TIME` · `## Scene N` + slugline · `**INT. PLACE — TIME**` · `INT. PLACE — TIME` on its own line (starts a scene wherever it stands) · `*(note)*` after it → `slugNote` |
| Slugline | `INT.` `EXT.` `INT./EXT.` `EXT./INT.` `INT/EXT` `I/E` (→ `INT-EXT`), lower case with the dot, `MONTAGE — A / B — TIME` (`montage: true`). Separators between place and time: `—` `–` `―` `−` `-` `--`; `10–6` is not split. A compound `A / B` is **one composite location** (its parts in `scene.places`) |
| Speech | `NAME: line` · `**NAME:** line` · `**NAME**: line` · `**NAME (note):** line` · `**NAME:** (note) line` · `Name:` in any case when it resolves to exactly one character · the line continues on following **indented** lines or **unfinished** sentences · `**NAME:**` alone then the speech on the next line |
| Delivery note | leading `(quietly)` after the colon → `beat.deliveryNote` (several allowed); parentheses inside the line are untouched. Not forwarded to the prompt (the plan writes the delivery); kept in normalized-input.json |
| Channels | `(O.S.)` `(off-screen)` → off_screen · `(phone)` → on_phone · `(speaker)` `(radio)` `(intercom)` `(feed)` `(TV)` `(broadcast)` `(walkie-talkie)` `(monitor)` → speakerphone · `(V.O.)` → internal voice · `INTERNAL VOICE — NAME:` · `NARRATOR:` · `NAME'S VOICE` |
| Not beats | `**CUT TO BLACK.**` `**CUT.**` `**END BEAT.**` `**FADE OUT. END OF FILM.**` `CUT TO:` `---` · `**CUT TO:** text` → the text after it is an action · everything before the first episode (title, premise) · `## END NOTES …` and any other non-script heading until the next scene/slugline/episode |
| INTERCUT | `**INTERCUT — PLACE:** text` → an action beat with `beat.intercut = PLACE` (the scene itself does not change) |

## What is an error (with file:line)
a spoken line before any scene · a cue with a note but no text · a finished sentence followed by an unmarked line right under a speech (ambiguous: speech or action?) ·
an unreadable slugline · a bullet list with no action before it · a duplicate episode or character id · missing / duplicated input file · no characters.

## Limits (not done on purpose)
Word/PDF are not read (export to text/markdown first) · the script's content is never corrected · a speaker that is not in characters.md (a system voice, a crowd) is not
guessed: classify it in `source/incidental-speakers.json` · Vietnamese behaviour text ("Diễn xuất") is kept in `fields` but is not mapped to the behaviour keys
(Pressure/Countered/…) · a compound or INTERCUT place gets no separate location reference (split the scene in the script if two references are wanted) ·
`#` series titles are not kept · a markdown table inside a scene is kept as action text.
