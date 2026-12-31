# Seedance25-Pipeline

From the Writer's `final script.md` + `characters.md` to prompts for Seedance 2.5 clips of up to 30 s (45 s on route `happywan-45s`), with two hand-off workbooks (reference images, video prompts). No network, no API, no render. Node ≥ 18 and Python, no dependencies.

`src/` code · `tools/` operator tools · `knowledge/` the two handbooks a writer of files reads once, `READ-PROMPTS.md` for the reader of finished prompts, and `SCENES.md`, notes the director opens only for some kinds of scene (sources and licences: `docs/DIRECTOR_SOURCES.md`) · `config/` routes, platforms · `films/<slug>/` film data · `tests/` · `docs/` reports (`docs/history/`: audits and designs of earlier architectures; records, not instructions) · `trials/` data and evidence of one test, never an input for a film.

## Status (2026-12-18)

Checkpoint `checkpoint-storytelling-2026-12-18`: technical tests pass (290/0). **Not accepted for production.** The changes made after the rendered film SIX MINUTES UNDER are not proven by any rendered video: place images by state, an image and one look for a picture that is not the present, notes printed once, joins only when two clips meet, the audio line "only the words inside { }", the new handbook wording. They wait for the Owner's render of five consecutive clips: `trials/BAO-CAO-NGHIEM-THU.md`.

2026-12-20: the craft part of the director's handbook was rewritten (`docs/DIRECTOR_VISUAL_UPGRADE_REPORT.md`). Approved by the Owner for the next production film, which is its video test; not proven by any rendered video yet.

## Run

```
node src/cli.mjs init films/<slug> --script "<final script.md>" --characters "<characters.md>" --title "<title>"
node src/cli.mjs overview films/<slug>          # intake check, length per scene -> OVERVIEW.md
node tools/production_preset.mjs films/<slug> --route happywan-45s   # scenes, route, clips (this branch: HJ-Happywan)
node src/cli.mjs run films/<slug>               # repeat until exit 0
python -I tools/export_reference_xlsx.py films/<slug> films/<slug>/handoff/<slug>-reference-prompts.xlsx
python -I tools/export_video_xlsx.py films/<slug>
node tests/run-tests.mjs                        # temporary copies only
```

Exit codes of `run`: `0` done · `10` files owed, listed in `PENDING.md` with their brief · `11` a file failed a check, named in `PENDING.md` · `1` input or code error. `--scene <KEY>` checks one scene and prints what it found; the film's reports and clips belong to the full run. Two runs of one film wait for each other (`work/run.lock`).

## The steps

| Step | Done by | Output |
| --- | --- | --- |
| Intake, ingest | code | `input/` (byte copies), `work/script.json` (beats, and the Scene Intent beside them) |
| Reference spec | **AI**, `briefs/references.md` | `references/references.json` → `reference-prompts/` |
| Scene Contract, one per scene | **AI**, `knowledge/CONTRACT.md` + `briefs/contract-ids.md` + `briefs/contract-<scene>.md` | `contracts/<scene>.json`: the facts (who, where, what they hold, what changes at which beat, time of day, light) |
| World state | code | the state of people, objects, place, time and light at every beat, carried from scene to scene |
| Segments and clips | code | `segments/<seg>/segment.json`; clips packed toward the render length; the length is a limit the direction may shorten, never extend |
| Direction, one pass per scene | **AI**, `knowledge/DIRECTOR.md` + `briefs/direct-<scene>.md` | `rhythm.json` + `shots.json` of each segment of the scene |
| References, prompt, checks, export | code | `prompt.txt`, `export/<platform>/`, `work/STORY-QC.md`, `REPORT.md`, `state.json`, `clips.json` |
| Reading, once before the first workbooks; later only what changed | **AI** that did not write the shots, `knowledge/READ-PROMPTS.md` | faults, fixed in the files above; `work/READ-video.txt`, `work/READ-images.txt` |

Who decides: the Writer, what is said, done and meant; the contract copies facts and adds none; the director, how it is played, staged, framed and cut; the code, numbers, state, references and the words that repeat them. `"pipeline": "director/1"` in film.json is the one architecture this code runs. Films made before it are kept as they are; to work on one again, use the code of its time (`work/checkpoints/*/RESTORE.md`).

## Sources

- **Scene Intent** (`> SCENE INTENT:`, `> HIDDEN FROM VIEWER:` in the script) reaches the director at its place in the scene. It is never a beat, a line or prompt text; the words of a hidden fact in a prompt are stopped. A script finished before 2026-12-15 may come with a separate Performance Map (`init --performance-map`): its words become the scene's intent.
- **No genre DNA here.** Genre is the Writer's: what it gives the film is already in the script, the characters and the Scene Intent. The director reads those and the scene's brief.
- **Source.** Any script comes in (Owner 2026-12-21: the Owner may edit the Writer's script and run it). `init` hashes the two files it copies against the Writer's `handover.json` and only records the result in film.json `source.origin`: `writer-v2` (verified), `edited` (with the differences) or `unsealed` (no record). Nothing about the source stops a film.
- **Script errata** (`script-errata.json`) correct a premise error of the script after the Owner approves; `input/` is never edited.

## State, time and references

- A contract records changes. An object left out stays as it was; a person stays where the last scene left them while no time passes.
- Where people stand to each other and whom they face: the contract gives what the script says, the director may change it for a segment in `shots.json` `staging`, and both go to one ledger that the prompt, the camera check and the next segments read.
- Seating sketch (`src/sketch.mjs`): for a scene of several people who keep their places, the director lists them in `shots.json` `sketch`. The code writes the image prompt (last rows of the reference workbook, `SKETCH-<scene>`), binds the drawing as the last image of that scene and says the places in the ledger's words. It stays, also in later scenes of the same place, until one of these people moves. Wide frames are taken from its side; `SKT` warnings name a wide frame against it, and compass words in prompt words.
- Time of day comes from the heading, else it is carried while no time passes, else the contract writes `time_of_day` from the script's words. Light and weather are kept in the same moment and place unless `location.light_change` says they change. The prompt always names the time of day.
- `references.json`, for the whole film, only when the source says so: `style` {look, quote} (every image and clip in that look; without it photoreal) and `world` [{seen, quote, places?}] (a law of nature that is not ours, printed for the images and clips of those places). What is known not to work well: `docs/KNOWN-LIMITS.md`. What changed: `docs/CHANGELOG.md`.
- `references.json`: one board per look of a person, per location state, per object that needs one. `locations[].time` says what time of day a board shows (`day` | `evening` | `night`, a list, or `any`); a place the script also uses at another time gets a `states[]` entry with its own `time` (image `LOC-X@night`), an edit of the first board. The resolver binds the board that fits state and time. With none, the segment says `LOOK-STATE-NEEDED` or `REFERENCE_MISSING` and cannot be rendered: no other board takes its place.
- A state of a place that a beat changes (power, water, a main door) is a `fixture` prop with `states`; the location state names it in `depicts`, and that claim alone chooses the image. A state without a claim or a time is refused. A change the first shot completes binds the image after the change.
- A picture that is not the present (a vision, a memory, a feed): `references.json` `devices` gives it one look for the whole film, the contract's display names it (`device`), and `place` ("LOC-ID@state") binds the image of what it shows.
- Forms of one body (`src/forms.mjs`): a character with `evolves_from` {id, changes, degree, with?} is made only from the image of the form before it (image 1) and, when it takes elements of another body, from that body's image (image 2). A person who turns into a creature: image 1 the person, image 2 the creature, of which only the few elements in `with.takes` are used (Owner 2026-12-28). Both stand in column D, and Ark Studio makes the row only after they are made and approved there (its automatic approval stays off for such a film). A row is never left out of the workbook: the app invents an image for an id it has no row for, and `export_video_xlsx.py` refuses such an id. When a predecessor image is replaced, `PENDING.md` names every form to make again; until then it is bound to no clip. Two beings with the same body in the same words and no link are refused (`RF19`). Characters without `evolves_from` are untouched by this.
- A replaced image leaves the old export with `NOT-CURRENT.md`; look at the image, then `--accept-assets <SEG,…>`.

## Checks

- **Errors (exit 11):** dialogue verbatim, in order, by its speaker; time of every shot and line; positions, hands, objects and looks against the ledger; order of events; camera places that cannot see their subject; references; the route's limits. All findings of a file come together.
- **Story QC** (`work/STORY-QC.md`): what a viewer could miss (a missing cause, a change nobody sees, a jump over a cut, too much in one shot). A certain fault goes back to its file, at most 2 rounds per scene, then the segment is `HELD`; the rest is a note.
- **Read before the export** (`PENDING.md`): the few signals worth a look at the shot (too many moves for its seconds; named people hidden in a group). They never block.
- **STALE:** a direction is tied to what it was decided from (its beats, contract facts, start state, the profiles of its people). When one of these changes the run names it: rewrite what no longer holds, or, if it all holds, `--accept <SEG> --reason "<why>"`. The director's own staging, a new image or another order of earlier scenes does not make anything stale.
- **Render blockers** (the export still runs): a missing board, an open decision, an undecided object. Acting, taste and prompt length are not checked by code.
- `work/CHAIN-REVIEW.md` lists every scene cut. `review-confirmations.json` closes one REVIEW item with its reason, verbatim evidence and scope.

## Errors and Owner decisions

`A` technical and `B` a step the script makes certain (stands up before walking out; `cause.forced_by` = words of that beat): fixed in the pipeline. `C` creative and `D` a missing fact: an open decision in the contract {id, class, who, beats, what, options 2-3, recommended}. The pipeline closes it by policy when an option adds no event and changes no meaning (`chosen_by: "policy"`); otherwise it waits for the Owner's words (`owner_quote`). `DECISIONS.md` lists both; only the segments it names are blocked or redone.

## Render routes (`config/routes.json`)

| Route | Images | Prompt | Clip |
| --- | --- | --- | --- |
| `888api-30img` (default; not render-tested) | 30 | no cap | up to 4 scenes, may cross an episode |
| `happywan-45s` (HJ-Happywan, 45 s; not render-tested) | 50 | 18,000 characters (packing budget) | up to 4 scenes, may cross an episode |
| `888api-manual-ui` | 10 | 6,500 characters (packing budget) | up to 2 scenes |

Render length = duration + the route's pad, at most the route's longest render (30 s; `happywan-45s` 45 s, with up to 36 s of speech). A segment stays in one scene; a clip joins segments of consecutive scenes with a HARD CUT the prompt names. Each prompt handed off starts with its number.

Rendered clips are immutable: `render-ledger.json` (`tools/render_ledger.py`) locks their segments, joins and export folders. Files a person added to `export/` (a filled `QC-REVIEW.md`, images) are never overwritten.

## Location boards

`board: {layout: "env-board-2/v1", generation: "one-pass", template: "env-master/v2"}`: one 16:9 image, two panels of one place. `layout` {landmarks [{id, what, where, at: [x, y]}], cameras {primary, secondary: {at, look, fov?}}} (metres, x east, y north) keeps both panels one place. `python -I tools/check_board.py env <board>` checks the two-panel layout of a made image.
