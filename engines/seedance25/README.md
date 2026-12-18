# Seedance25-Pipeline (V1 golden path)

Screenplay → Scene Contract → Segment → Rhythm Map → Director Knowledge → Adaptive Shot Plan → Prompt Compiler → Linter → Manual Export, for Seedance 2.5 clips of up to 30 s. Design: `D:\Seedance-V1-Research\handoff\SEEDANCE_30S_PIPELINE_V1_DESIGN.md` (rev 2.2).

No network, no API, no render. Node ≥ 18, no dependencies.

## Run

```
node src/cli.mjs run films/the-street            # all scenes listed in film.json
node src/cli.mjs run films/the-street --scene EP08-S2
node src/cli.mjs run films/the-street --accept EP08-S2-B   # after review: keep a plan whose inputs changed
node tests/run-tests.mjs                          # cost-free tests (temp copies only)
```

Exit codes: `0` done · `10` LLM files owed (listed in `films/<slug>/PENDING.md`, each with its brief in `briefs/`) · `11` an LLM file failed validation or lint (errors in `PENDING.md`; fix that file) · `1` input/code error. A Rhythm Map that cannot fit its segment (RM5) makes the runner re-cut the segment in the same run (`resegment.json`), move the old files to `stale/`, and ask for the new maps (exit 10).

## New film intake

```
node src/cli.mjs init films/<slug> --script <Writer script.md> --characters <characters.md> [--title "<title>"]
node src/cli.mjs overview films/<slug>        # intake check + per-scene estimate -> OVERVIEW.md
#   put the pilot scenes (consecutive, about 3–5 segments) in film.json "scenes"
node src/cli.mjs run films/<slug>             # repeat; exit 10 = write the owed LLM file from its brief
```

1. **`init`** sets up the film folder:
   - It byte-copies the two Writer files into `input/` and records their sha256.
   - It writes `film.json`:
     - photoreal character references, read only from the film's own `references/` folder;
     - `references.spec: "references/references.json"`;
     - empty `scenes`.
   - It never overwrites an existing film.
2. **Intake check** runs in `overview` and in every `run`, and writes `work/INTAKE-REPORT.md`. It stops with exit 1 when any of these is true:
   - no scene is read;
   - a scene has no bold `**INT./EXT. …**` heading;
   - a line inside a scene looks like dialogue in a layout the parser does not read (`NAME: line`, `**NAME:** line`, a bare ALL-CAPS name above the line);
   - a heading is not in bold.

   The supported layout is: `# Episode N: Title` · `## Scene N` · `**INT. PLACE — TIME**` · optional `**Characters:** A, B` · `**NAME** (parenthetical): "line"` · one action beat per other line. The Writer file is never edited.
3. **Overview** (`OVERVIEW.md`) estimates each scene's length before any contract and flags dialogue that is not English, which is an Owner decision. Choose consecutive scenes that give about 3–5 segments.
4. **Reference spec** (LLM, `references/references.json` from `briefs/references.md`):
   - It gives every on-screen person, location and prop an ID and a look. Source facts are quoted verbatim (checked); everything else is a design decision.
   - It is owed before any Scene Contract. Contracts wait for it, and their brief lists its IDs.
   - Every run writes `reference-prompts/REFERENCE-PROMPTS.txt`: photoreal people, photographic locations (4-camera sheet) and props.
   - The Owner generates the images and saves them as `references/<ID>.png`.
5. **Scene Contract → Rhythm → Shot Plan → export**, as below.

## Who does what

| Step | Done by | Output |
| --- | --- | --- |
| Intake | code `src/intake.mjs` (`init`, `overview`, check on every run) | `film.json`, `input/`, `work/INTAKE-REPORT.md`, `OVERVIEW.md` |
| Ingest | code `src/ingest.mjs` | `work/script.json` |
| Reference spec | **LLM** from `briefs/references.md` (new films) | `references/references.json` → `reference-prompts/` (`src/references.mjs`) |
| Scene Contract | **LLM** from `briefs/contract-<scene>.md` | `contracts/<scene>.json` (validated by `src/contract.mjs`) |
| Segment | code `src/segment.mjs` | `segments/<seg>/segment.json` |
| Rhythm Map | **LLM** from `briefs/rhythm-<seg>.md` | `segments/<seg>/rhythm.json` (RM1–RM7, `src/rhythm.mjs`) |
| Knowledge router | code `src/knowledge.mjs` + `knowledge/cards/*.md` | `knowledge.log.json`, cards inside the shot brief |
| Shot & Cut Plan | **LLM** from `briefs/shots-<seg>.md` | `segments/<seg>/shots.json` (`src/shots.mjs`) |
| Compile | code `src/compile.mjs` | `prompt.ir.json`, `prompt.txt` (neutral `{{slot:N}}`), `prompt.trace.md` |
| Lint + continuity | code `src/lint.mjs` | `lint.json`, `continuity/<scene>.json` |
| Manual export | code `src/export.mjs` | `export/<platform>/<seg>/` prompt.txt, refs/NN_ID.jpg, renderspec.json, QC-REVIEW.md; `FINAL_VIDEO_PROMPTS.txt` |
| Report | code `src/report.mjs` | `REPORT.md`, `state.json` |

**Segmenter algorithms** (`film.json` `segment.algorithm`). The Owner unlocked the segmenter alone on 2026-11-25; every other Director V1 part is still frozen.

- **No value: legacy.** This is the default, used by the-street and pilot-ep01-s2. Output is byte-identical to Director V1:
  - duration = content / `fill` (0.75);
  - a scene whose content is over 30 × `fill` is cut after every main turn;
  - an oversized section is split evenly.
- **`"need-packing"`** (hero-name; audit and reasons in `HERO-NAME-SEGMENTER-AUDIT.md`):
  - **Need per beat:** speech words / `speech_wps`, or the contract's `action_s`. On top of that come reaction allowances from what the beat is: a main turn by its type, a change of speaker, a scripted "(beat)". Then add 1 s opening per segment.
  - **Contract overrides:** `beat_timing[].reaction_s` adds to a beat; `emotional_turns[].reaction_s` replaces the type default.
  - **Packing:** dynamic programming within one scene, never across scenes. It keeps every segment's need ≤ `max_s` and its load within limits: speech s, main turns, action beats, lines, and a predicted prompt length.
  - **Preference order:** fewest segments; then fewest avoidable segments under 15 s; then fewest cuts inside one speaker's lines; then most cuts right after a turn; then even lengths.
  - **Duration:** ceil(need), with no fixed padding.
  - **Audit trail:** each `segment.json` carries a `packing` block (need, load, cut reason, per-beat allowances) for audit.
  - **RM5 feedback:** a Rhythm Map that needs more than the duration but at most `max_s` *extends* the segment (`resegment.json` `kind: "extend"`; the map stays, set its `duration_s`). It is not cut.
  - **Configuration:** allowances and limits are `PACKING_DEFAULTS` in `src/segment.mjs`, overridable in `film.json` `segment.packing`.
  - **Cut v1 films** (film.json `"cut": "v1"`; Owner 2026-12-11, "Duyệt cả hai"): `CUT_PACKING` replaces the limits and the prompt model. One prompt budget in real characters for a segment and for a clip, 6 500 (`clips.max_prompt_chars` defaults to it; the preset no longer writes 7 200). The model is refitted on the lean prompts of the-last-key (159 segments, residual sd 716); the old one predicted about 1 700 characters short. Turns, action beats and lines have no cap; speech keeps 24 s. Measured on the-last-key (same contracts): 146 clips at 20.5 s mean → 128 clips at 23.1 s, same 49 min. A budget of 5 500 gave 160 clips, 7 900 gave 122.
- **`"episode-packing"`** with `film.json "clips"` (Continuity V1.1 films; Owner unlock 2026-11-29, `CLIP_PACKING_PROPOSAL.md`, `CLIP_PACKING_REPORT.md`). Each render costs the same whatever its length, so render units are packed toward 30 s across scene boundaries:
  - **Two units.** A *segment* stays inside one scene: same `segment.json` schema, same need model and limits, same Director files. A *clip* is what gets rendered: 1–`clips.max_segments` (2; route `888api-30img`: 4) segments of consecutive scenes of one episode (with `clips.cross_episode`: of the end of one episode and the start of the next; `clips.json` then lists `episodes`, and the editor cuts at the HARD CUT time the prompt names), joined by hard cuts. Clip id = its segment ids joined by `+` (one segment: its own id).
  - **Planner** (`planEpisodes`, `src/segment.mjs`): one dynamic program over all beats of an episode. Every part of a clip must be a feasible need-packing segment. A clip of 2 parts must also fit: summed durations ≤ `max_s`, summed loads (speech, turns, action beats, lines) ≤ the segment limits, predicted prompt ≤ `clips.max_prompt_chars` (7 200), estimated images ≤ `clips.max_images` and the route. Order: fewest clips; then fewest segments whose beats differ from the ones on disk (fewest Director files to redo); then the need-packing tie-breaks. A range the scene alone would also cut gives a byte-identical `segment.json`, so unchanged segments never go STALE.
  - **Join** (`joinClip`, `src/clips.mjs`): from the compiled IR of each part. Shot paragraphs are copied unchanged; later parts get their times shifted and shot numbers continued. Images are merged (characters first, then each scene's location and props) and renumbered. Each location is bound "(location of scene N only; take no people from it)". The text adds "HARD CUT at Ns to a different place: SCENE N — … Nothing of scene N-1 continues after the cut". This is the text rendered and passed in `_experiments/joined-clips-test-2026-11-29/REVIEW.md`.
  - **Grouping** (`planClips`): runs on the compiled segments with real numbers. It joins only the last segment of a scene with the first of the next scene, and only within 30 s, the real image count, and the real joined prompt length. Anything else stays a one-segment clip. Two segments of one scene are never joined.
  - **Export:** `export/<platform>/clips/<CLIP>/` (`prompt.txt`, `renderspec.json` with `clip`, `segments`, `parts[].from_s/to_s`, `scene_cuts_s`, `refs/`, `QC-REVIEW.md` with the five clip checks and the part offsets). `clips.json` and `state.json "clips"` list the clips. In a clip film, `FINAL_VIDEO_PROMPTS.txt` lists the clips, numbered "N. " by clip; the segment list moves to `FINAL_SEGMENT_PROMPTS.txt`. The segment exports stay where they are. A clip is NOT current when a part is not current. A clip folder that is no longer produced gets `NOT-CURRENT.md` and is never deleted. `tools/export_video_xlsx.py` writes one row per clip ("Clip ID").
  - Clips are planned and exported on a full run only (`--scene` leaves the clip folders unchanged). Films without `"clips"` and other algorithms are unchanged.

Shot Plans of one scene are written in time order: each shot brief lists what earlier segments of the same scene planned to show (never a later segment), so a segment's `shots.json` is owed only after every earlier segment of that scene has a valid plan. Rhythm Maps can still be written in parallel.

**Stale plans.** Each segment folder has an `inputs.lock.json` (code-written). It records what each `rhythm.json` and `shots.json` was written from:
- a Rhythm Map: the contract, `segment.json` and the script beats;
- a Shot Plan: the contract, `segment.json`, its `rhythm.json`, the router's cards, and the `shots.json` of every earlier segment of the scene.

A rewritten file is recorded against the current inputs. If an input changes while the file stays the same, the run reports `STALE` (exit 11) and does not compile or export that segment. Two ways out:
- rewrite the file from its brief;
- after checking that it still holds against what changed, run with `--accept <SEG>` (or `--accept all`).

The first run of a film without lock files records the current files as they are.

**Export never deletes what a person added.**
- In `export/<platform>/<seg>/refs/`, only generated `NN_<ID>.jpg` files are replaced or removed. Other files, such as an Owner's photo references, stay.
- A `QC-REVIEW.md` that has been filled in is kept: its body no longer matches the hash in its first line. The sheet for the current prompt is then written to `QC-REVIEW.new.md`, and `PENDING.md` says so.

**Reference images: photoreal by default** (`src/references.mjs`, film.json `references`). The Owner confirmed on 2026-11-25 that 888API accepts real-person images and keeps face, age and outfit in sync. This replaces the design doc's "no real faces / pencil sheets" rule.

- **Sources.** `references.sources` lists image folders in priority order; the first `<ID>.png|jpg|jpeg|webp` found is bound. The ID, the slot order and the prompt text stay the same. The old pencil folder is kept only as a fallback labelled `character_style: "sketch"`.
- **Fallback is flagged.** A character bound from a folder whose style is not the film's `character_style` makes the RenderSpec status `EXPORTED — REFERENCE_STYLE (…)` instead of `EXECUTION_READY`, and `PENDING.md` says which ID. It never blocks the prompt export.
- **Prompts.** Every run writes `reference-prompts/CHARACTER-REFERENCE-PROMPTS.txt` and `reference-prompts/README.md`:
  - The prompts are written in the film's character style.
  - The identity text (subject, source facts, design brief, differentiation rules, views, colours) is copied unchanged from `references.identity_source`; only the medium changes.
  - The README lists which IDs already have an image, and in which style.
- **Adding an image.** Save the generated image as `<ID>.png` in the first source folder.
- **Old films.** A film without `references` keeps the old behaviour: `assets_dir`, any image extension, no style check.

"LLM" = the Claude Code session operating the repo (or a person). It writes one JSON file from one brief and runs the pipeline again. Briefs never contain a target shot count.

**World state across scenes (opt-in, film.json `"world_state": true`; Owner unlocked 2026-11-26, design `CROSS_SCENE_STATE_DESIGN.md`, report `WORLD_STATE_IMPLEMENTATION_REPORT.md`).** Off by default: films without the flag run byte-identically.
- **A contract records changes, not a snapshot.** Code folds every valid contract's `prop_states` in film order. An object a contract leaves out keeps its last state. Removing an object needs a quote, and an undecided state needs an open decision.
- **Inheritance by `references.json` `props[].persistence`:**
  - `fixture` stays at its location;
  - `personal` stays with its holder;
  - `loose` is only *assumed* across a CONTINUOUS boundary and lapses at any time gap.
  - An object `at` a fixture takes the fixture's persistence.
  - `locations[].adjoins` names locations that are one physical place.
- **Changes no scene shows.**
  - If scenes in between would show the object, they get an undecided state and a `WS-…` render blocker.
  - If no time passes, it is a conflict.
  - The pipeline never chooses.
- **Optional `prop_states` fields:** `at` (prop ID or zone), `state`, `to_state`. Optional `wardrobe_notes[].persist`: `continuous` | `until_changed`; stop it with `{who, reset: true, why}`.
- **Location image states (`locations[].states`).** One location ID has several images: `base` = `<ID>`, other keys = `<ID>@<key>`. Each image declares what it `depicts`, absences included.
  - Per segment, code picks the image that does not contradict the world.
  - An object that changes inside the segment is never frozen by an image; it is bound with its own image.
  - An image showing an undecided state blocks render. If every image contradicts the world, it is `LOCATION-STATE-NEEDED`, never a silent fallback.
  - An object missing from the chosen image is bound as a prop, and the status says `LOCATION_STATE_FALLBACK`.
  - Prompts for state images (edits of the base sheet) are written to `reference-prompts/`.
- **Shot Plans.** Briefs carry "World at this segment". `shots[].props[].read`: `detail` (default) or `present`. An object the location image shows, listed `present`, costs no slot.
- **STALE.** The plan's lock records the inherited facts the plan must know: not contract-own facts, not assumed loose objects, not objects the chosen image already shows. A plan recorded before the feature stays valid only if that set is empty.

## Continuity V1.1 (opt-in: film.json `"continuity": "v1.1"` with `"world_state": true`)

Only a film with the flag runs this path (`src/run-v11.mjs`); every other film runs the path above, unchanged. Production `hero-name` and the control films do not set it. Design: `CONTINUITY_IMPLEMENTATION_PLAN_V1.1.md` and the V1.1 documents it lists.

- **Needs:** `references.spec` with schema `references/2` (boards, looks, anchors with `zone`, two views); `render.route` = one id of `config/routes.json` (no default route); contracts `scene-contract/2`; plans `shot-plan/2`.
- **Flow:** Scene Contract (state events) → World fold and segment slice → segmenter (unchanged) → Rhythm Map → Shot Plan (`state_event_refs`, `shot_type`, `visible_entities`) → Reference Resolver (one board per person / place, 10 images per route counted in files) → compiler (`prompt-ir/2`) → linter → `renderspec/2` → QC sheet with checkpoints.
- **Prompt:** binding sentences by board layout; `Opening state:` (who is present at the segment start); `Now:` after the shot that completes events; `In frame:` in wide shots; facing only where the target is in the shot; `(upper view)` / `(lower view)`. No "Staging for the whole clip".
- **Blocks (exit 11):** B1, B2, B3, B4, B5, B8, B9, B10, B11, B12 and the kept L rules. The V1.1 path does not run L5, L6, the structural L7 checks or L9 (B1/B5/B8/B7 own them). **Render blockers (export still runs):** B6 `LOOK-STATE-NEEDED` (no look matches, or the look's board file is missing) / `REFERENCE_MISSING` (base, location state or prop image), B7 `CAPACITY-<route>`, open decisions, `WS-`. **Warnings (PENDING.md, never exit 11):** W1–W7.
- **G3 vs render:** `state.json` `g3_ready` = prompt and IR compiled with no blocking finding; `render_ready` = also no render blocker and the export is current. A missing board keeps its slot; no older board and no placeholder image is used. Adding the board later changes neither `prompt.txt` nor `prompt.ir.json`.
- **Image bytes (CTRL-ASSET-1):** each image's sha256 is in `renderspec.json`. New bytes under the same id leave the old export in place with `NOT-CURRENT.md` (do not render it); after checking the image, run with `--accept-assets <SEG,...>` (names only). The Shot Plan never becomes STALE for image bytes.
- **O-4 overrides:** `film.json "representation_overrides"`: `[{id, to, segments: [SEG…] | "all", decided_by: "owner", decision, reason, evidence, lower_required?}]`. The scope is always written; a `reference_required` image is lowered only with `lower_required: true`.
- **Accept:** `--accept <SEG>` by name only; `--accept all` and `--accept-assets all` are refused on a V1.1 film.
- **New film preset and hand-off workbooks:** after `init` and `overview`, `node tools/production_preset.mjs films/<slug>` sets every scene, need-packing, world state, V1.1 and route `888api-30img` (refuses once a contract exists). `--route <id>` picks another route of `config/routes.json`; a route's `max_images` is the clip image limit and its optional `packing` {max_segments, cross_episode, prompt_chars (null = no prompt cap)} is copied into `clips` / `segment.packing.limits`. Default `888api-30img` (Owner 2026-12-13): a 888API model with 30 images, no prompt cap, up to 4 scenes per clip, clips across episodes; not render-tested. `--route 888api-manual-ui` is the setup of zip v3 (10 images, 2 scenes, prompt 6 500). After exit 0:
  - `python -I tools/export_reference_xlsx.py films/<slug> films/<slug>/handoff/<slug>-reference-prompts.xlsx` writes the image workbook.
  - `python -I tools/export_video_xlsx.py films/<slug>` writes `handoff/<slug>-video-prompts.xlsx` (sheets `seedance`, `Ghi chú`, `Trang thai`). A missing image makes its row amber; it does not stop the workbook.
  - Skill `.claude/skills/chay-pipeline` runs the whole path.
  - Prop boards (Owner, 2026-11-29): a references/2 prop prompt (`propBoardPrompt`) asks for one 16:9 image filled by two photographs of the object (left about 60 %, close-ups on the right), with no text but the object's own markings: no area letters, no "HANDHELD SCALE" line, nothing for scale. references/1 films keep the old 3:2 sheet (`specPropPrompt`, golden).
  - Prompt numbers (Owner, 2026-11-29): every prompt handed off starts with "N. ", N = its STT. Video: column E of the workbook and `export/<platform>/FINAL_VIDEO_PROMPTS.txt` (route `prompt_prefix: "numbered"`; N = the segment's film-wide number). Reference: column C of the workbook, `reference-prompts/BOARD-PROMPTS.txt` and `boards/NN_<ID>.txt`. `export/<platform>/<SEG>/prompt.txt` and `BOARD-PROMPTS.json` keep the text without the number (the sha256 in the RenderSpec and the IR check read them).
- **Screens, pages and photos as data (Owner unlock 2026-11-30, `DISPLAY_AS_DATA_PROPOSAL.md`):** the contract lists `displays` [{id, surface, beat, until_beat?, shows, depicts?, quote, from_scene?, from_quote?}] for every screen, page or photo whose content the script gives (`shows` stands alone: each clip renders alone; `quote` may come from a parenthetical; a picture of an earlier moment adds `from_scene` + `from_quote`). A shot that frames one sets `display` [{id, side: face|back, faces?}]. The compiler prints, in that shot only, either what it shows (once per clip; the people in `depicts` get their `@Image` token and the binding clause allows them inside a picture) or that it is turned to `faces` and the camera sees only its plain back; `Throughout` adds "screens, pages and photos show only what a shot says they show". A string of `fixed` is printed in every clip of the scene, so it may not name a beat (CS8); a note true only at some beats is `{text, beat, until_beat?}` and is printed in the shot that plays that beat (shot beats → rhythm `source_beats`). SP12 warns when a camera looks at the face of the person a display is turned to while the shot sets `face`, and when a display is never set to `face`. Boards are unchanged.
- **Acting logic (Owner, 2026-11-30, `ROOT_CAUSE_REPORT.md`, `PIPELINE_FIX_REPORT.md`):** Script premise check (`src/premise.mjs`): a scripted rise or seated action with no scripted start state is listed as `SP-PREMISE` (`work/SCRIPT-PREMISE.md`, the scene's contract brief); the Owner closes it with `film.json "script_errata"` (`script-errata/1`: scene, beat, verbatim `from`, `to`, reason, `decided_by: "owner"`, decision, `writer_status`), applied when the script is read; `input/` is never edited. CS10: an `ai`/`director` move (anchor, posture) made for a scripted beat more than one beat later is refused unless the Owner chose it; a move into the next beat sets `cause.for_beat`, `trigger {quote}` (verbatim words of its own beat), `motive` and `alternatives` with `{option: "none", why_not}` (a `why` naming a later beat without `for_beat` is a warning). `work/DIRECTOR-MOVES.md` lists every move the script does not write for the Owner's review. The shot brief prints each `[ai]`/`[director]` move with its why and trigger. The compiler says a carried object as possession ("with X", container, non-default state; `Now:` "X has Y"), never "holding" from `holder` alone, and drops the facing clause in a shot where that person turns, moves, enters or leaves. `node tests/logic-fix.mjs [srcDir]` reproduces the 2026-11-30 faults.
- **Errors and Owner decisions (Owner, 2026-11-30, `src/gate.mjs`, `ERROR_GATE_REPORT.md`):** every finding has a class, and only C and D reach the Owner.
  - **A AUTO_FIX** (technical: structure, compiler, lint, STALE, CS11 passing action stored as a place, CS12 start state taken from a movement of the scene): the operator fixes the layer or file named, tests rerun; `PENDING.md` lines end with `(class A)`. No Owner approval; a fault that has no single right fix is not A.
  - **B AUTO_REPAIR_WITH_QC**: a change of place or posture the script does not write but makes certain (gets up before walking to the door when the script has seated her) is played at its own beat with `cause.forced_by {quote}` = verbatim words of that beat (or `trigger` for a reaction into the next beat, CS10). A general reason is refused. A down posture the script does not write, followed by the person's scripted rise, is read as made for that rise whatever `for_beat` says (RC1). Listed in `work/DIRECTOR-MOVES.md`; the segment's gate is `AUTO_FIXED`.
  - **C OWNER_APPROVAL_REQUIRED**: a script premise gap (`SP-<scene>-B<beat>-<WHO>`; "She stands." is read as the last-named woman when there is one, RC0), a move for a later beat (CS10), an open decision of class C. **D NEEDS_EVIDENCE**: a pronoun with two possible subjects none of whom is down, an undecided object state (`WS-`), an open decision of class D. The contract records each as an open decision: `class`, `who`, `beats` [from, to], `premise` [SP ids it settles], 2-3 `options`, `recommended` {key, why}. Only the Owner closes it: `status` `chosen` (with `chosen`) or `rejected`, `chosen_by: "owner"`, and the Owner's words in `owner_quote`. A recommendation is not an approval; a rejected decision keeps blocking and nothing may use it.
  - **Scope.** A gap or decision blocks render of the segments of its beats in which the person is present (`PENDING_OWNER` / `PENDING_EVIDENCE`) and of the later ones that inherit the undecided place, in the same scene and in a CONTINUOUS scene, until the script places the person again (`BLOCKED_DEPENDENCY`). Its id is added to `render_blocked_by`, so those exports are never `EXECUTION_READY`. A clip takes the worst gate of its parts. Every other segment goes on (`PASS`, or `AUTO_FIXED` with a class-B move). `state.json` / `clips.json` carry `gate` and `gate_reasons`; they are computed on every run and cannot be set by hand.
  - **The Owner's list:** `DECISIONS.md` (generated): per item the script lines, problem, cause, options, recommendation, blocked and dependent segments, clips (re-render those already rendered once the answer is applied), and the closed decisions and errata with the Owner's words. Decisions that share one cause (one decision settling several gaps or scenes) are one item.
  - After the Owner answers: record it (contract decision or `script-errata.json`), rewrite or accept by name only the segments named in `DECISIONS.md`, run again. `node tests/error-gate.mjs` cases run inside `node tests/run-tests.mjs` (T-EG).
- **Pipeline authority and QC levels (Owner, 2026-12-03, object_state films only; `ROOT_CAUSE_DEPLOY_REPORT.md`, `FINAL_VERIFICATION_REPORT.md`):** one architecture for new films; locked and control films keep the paths above byte for byte.
  - **Default.** `tools/production_preset.mjs` (intake step of every new film) sets `"performance": "dna/1"` and `"object_state": "v1"` with Continuity V1.1 and world state; nobody turns them on by hand. It refuses a film that has contracts, so a locked film is never switched. The path without `object_state` stays only so locked and control films keep their bytes (PF-6, golden) and for rollback (drop the flag). **Retirement:** once the next film has passed Gate 3 (pilot renders accepted by the Owner) on this path, the non-object_state branches are removed from the code; the control films stay as frozen expected files.
  - **Policy decisions.** An open decision whose option adds no event (`adds_event: false`) and changes no meaning (`changes_meaning` "none …"/"no …") is closed by the pipeline: `status: "chosen"`, `chosen_by: "policy"`, `chosen`, `policy {rule no-new-event | no-invented-object | consistent-chain | script-reading, why}`; state events that use it have `cause.origin: "policy"`. It closes its premise gaps like an Owner choice and is listed in `DECISIONS.md` "Taken by the pipeline" for later review. A decision that would add an event or change meaning, or that lacks a fact the sources do not give, stays open for the Owner.
  - **Bridge ops (class B).** A handling op the script does not write but a scripted action needs (put the cup down before lifting the box, free a hand, open a door) is added at its own beat with `cause {origin "director", forced_by {quote}}` (verbatim words of that beat); `work/DIRECTOR-MOVES.md` lists it. Hands are counted for every op (touch, turn, fold, lift, tear, other) and for the receiver of a give.
  - **QC levels.** Every QC finding is BLOCK (certain and structural: hands, prep, shot time, evidence frame, persona; it goes back to its author file — the contract or the segment's `shots.json` — as an exit-11 error with all findings of that file together), HOLD (the compiler did not state what the ledger has: the segment is `HELD`, a code fault) or NOTE (wording heuristics, duplicates, signals: report only). `work/repair-ledger.json` (`repair-ledger/2`) counts repair rounds per scene — its contract and the rhythm/shots of its segments are one dependency group: at most 2 rounds, a round that leaves no fewer findings stops the loop, a clean run never refills the budget (no A → B → A swing), and a scene with a STALE segment is not counted until every segment is checked again; its segments are `HELD`, listed in `DECISIONS.md`, and the rest of the film goes on. A hand finding whose load is only objects carried in from the scene before, where the same person's hands are already under repair, goes with that repair (one fix, named in its message) and spends no budget. Gates: `REPAIR` (sent back), `HELD` (isolated). Chain `REVIEW` items are notes here. Acting signs a person repeats across the film are listed under "Signal" in `work/PERFORMANCE-QC.md`; repetition is never a fault by count.
  - **Acting.** `acting` is required only in a segment where the Performance Map changes that person (one shot that plays the shift is enough); elsewhere it is optional. The compiler prints only the actor's own words (no "face held", "hold 1 s", filler "still"). An acting sign never changes a contract prop (SA7: tear, drop, crush it there is a handling op).
  - **Scene performance.** `contracts/<scene>.json "performance"` [{who, relationship, power, context, objective, subtext, concealed, leak}] is written once per scene; each `rhythm.json performance` entry then holds carry_in, shifts and exit (and a scene field only when it changes there). The code joins them; an older rhythm with the full map still works.
  - **Reference images.** A look may declare `changes` [age|build|face|hair|facial_hair|skin]: its edit prompt lets those change and keeps the rest. A prop may declare `state_boards` [{state, why evidence|design|continuity, phrase}]: an edit of its board in that state, bound by the resolver when the segment starts in that state (missing = `REFERENCE_MISSING`, never the base board in its place). Need, not count, decides: one appearance can be enough; a change words can carry gets none. Over the route's image limit, the file read smaller and in fewer shots becomes text first.
- **Writer's Performance Map (Owner, 2026-12-08; `src/perfmap.mjs`, `PERFORMANCE_MAP_INTEGRATION_AUDIT.md`, `node tests/perfmap.mjs` T-PM):** optional third input (`init --performance-map`, film.json `source.performance_map`), used only with `performance: dna/1` + `object_state: v1`. The Writer decides meaning (WHY, POWER, ENTRY, beats with Meaning / Don't play / HIDDEN FROM VIEWER, EXIT); the pipeline decides expression; nothing of the Map is printed into a prompt.
  - **Version:** a `Script SHA256: <hex>` header that differs from the film's script = the Map is not used (`PMAP-SHA`, run stops). Without one, a block whose slug has words the scene heading lacks is not used (`PMAP-STALE`).
  - **Anchor:** the contract writes `map_intents` [{map, who, at {beat, quote verbatim}} | {map, who, not_played}] — the beat where that person PLAYS the meaning (a V.O. speaker on their line); each Map beat once. The code routes each intent to the segment holding its beat, so a re-cut moves it.
  - **Briefs:** the contract gets the scene block and the EXIT lines carried from earlier scenes; rhythm and shots get only their segment's intents; the DNA brief may quote the Map but never turns one scene's feeling into a trait. Digest of the slice = STALE input of rhythm/shots.
  - **Shot plan:** `map_intents` [{map, who, shot (its beat or the reaction shot right after), sign (as the shot prints it), reads_as, avoids (when Don't play)}]; once each, in its own segment, by someone in the shot or speaking in it.
  - **QC** (`work/PERFMAP-QC.md`, levels as above): MAP_SIGN_NOT_PRINTED (BLOCK), MAP_HIDDEN_LEAK (BLOCK with >= 3 of the hidden truth's own words in one prompt sentence, NOTE with 2), MAP_DONT_PLAY, MAP_POWER, MAP_NOT_PLAYED, MAP_EXIT_OBJECT (NOTE: word checks support a reading, never prove it). Objects in an EXIT follow the ledger.
  - **Call names:** a short direction names a person by the word of the full name the id carries (`callName`, CHAR-HAROLD -> Harold, not "Deacon").
- **Cross-scene chain (Owner approval with conditions 2026-11-30; groups C1+C2; `src/chain.mjs`, `ROOT_CAUSE_AUDIT_CHAIN_012-017.md`, `C1_C2_REPORT.md`):**
  - **S1 boundary:** one function (`sceneBoundaryV11`) for brief, fold, linter and gate: time (contract `time_passes` first, then heading CONTINUOUS / LATER / NEXT DAY / MONTAGE / time of day; CONTINUOUS is never a time of day) × place. Kinds `continuous`, `continuous_move` (same moment, another place: positions reset, appearance and carried objects carry), `gap`, `location_change`; `undecided` = treated as a gap.
  - **S2 arrivals:** in a `continuous_move` scene, a person last seen elsewhere in the same moment is `CHAIN-ELLIPSIS` REVIEW unless an exit is played or `initial[].cause.from` {scene, quote} gives verbatim words of that scene that send them; not shown in the last segment before the cut = `CHAIN-UNSEEN`; left at a door both places share (`locations[].links` [{anchor, to_location, to_anchor}]) = `CHAIN-LEFT`. The Opening state says "<Name>, just come here from <place>,". An undecided boundary that someone crosses = `CHAIN-BOUNDARY` (a cross-cut with nobody in common is not flagged).
  - **S3:** an object left undecided (open decision) stays undecided across every boundary; a later scene that states it without `transfer_quote` is blocked by the same decision.
  - **S4:** the briefs of a scene's first segment carry "Immediately before this scene" (last beats, last planned shot, arrivals) when the cut is the same moment or undecided; its digest is a STALE input of that segment's rhythm and shots.
  - **S7:** gate `REVIEW` (never render-ready). `review-confirmations.json` (`review-confirmations/1`): one entry per item {item, fingerprint, decided_by owner|operator, reason, evidence [{scene, quote}] checked verbatim, scope {segments} exact, owner_quote for the Owner}; a changed fingerprint re-opens the item; wildcards and unknown ids are errors (RV1).
  - **S8:** `render-ledger.json` (`tools/render_ledger.py films/<slug> <render list.xlsx> --baseline <exports> [--pending <xlsx>] --write`, checks ids, STT, duplicates, counts) and film.json `render_ledger`. Locked clips: the planner and the clip grouping keep their segments and joins (otherwise the run stops with LOCKED), their export folders are never written (`LOCKED-DIFF` in `work/locked-diffs/` shows what today's data would print), a STALE plan of theirs is `LOCKED-STALE` (reported, not rewritten), `LEDGER-SHA` warns when a folder no longer holds the recorded prompt.
  - **S9:** `work/CHAIN-REVIEW.md`: every scene cut with both sides and its REVIEW items. `node tests/chain.mjs` (T-CH, inside `run-tests.mjs`).
- **C3: performance and story QC (Owner, 2026-12-01; closed the same day; `src/performance.mjs`, `src/perfcheck.mjs`, `src/perfgates.mjs`, `C3_REPORT.md`, `C3_FINAL_HANDOFF.md`):**
  - **QC on every V1.1 run** (`work/PERFORMANCE-QC.md`, `work/performance-qc.json`). Each segment and each cut gets PASS / FAIL / N/A, with evidence for every FAIL, on 15 codes:
    - GENERIC_PERFORMANCE, PERSONA_VIOLATION (also, with or without DNA: "He"/"She" opening a shot's action when everyone readable is of the other sex), MISSING_TRIGGER, EMOTIONAL_JUMP, MISSING_ACTION_LINK, INVISIBLE_STORY_EVIDENCE;
    - POSE_DISCONTINUITY, PROP_STATE_DISCONTINUITY, PRESENCE_DISCONTINUITY, UNCLEAR_TIME_OR_LOCATION_SHIFT;
    - SHOT_OVERLOAD (time, and count: one story action, one emotional change and one camera goal per shot), REACTION_CUT_TOO_EARLY, VOICE_PERFORMANCE_MISMATCH;
    - WARDROBE_GAP, WEATHER_STATE (S5).

    The checks use general English and no film word (T-PF PF-4). Without the flag below the report gates nothing and the prompts are byte-identical (PF-6). A false alarm is fixed in `src/perfcheck.mjs` with a general guard test (PF-13), never by editing a film's prompt.
  - **Performance DNA** (opt-in `film.json "performance": "dna/1"`): `references/performance.json` is written in the reference-spec pass from the Writer's characters file (`briefs/performance.md`). New films use `performance-dna/2`; `performance-dna/1` (the-thiefs-daughter test data) still validates.
    - Fields: core, public_mask, private_self, baseline, regulation, objective, fear, on_insult, on_pain, status {above, level, below}, relationships, gestures, micro, voice {pitch, pace, volume, phrasing, emphasis}, ladder (a principal has an anger or fear family, >= 3 levels), breaking_point, forbidden.
    - Each field has a basis: VERIFIED (verbatim quote, checked; SOURCE in /1), INFERRED (with why), UNKNOWN / NOT_REQUIRED (no value), NEEDS_USER_DECISION (a question; never handed to a writer as settled). core, baseline and voice are never UNKNOWN; a supporting role's private_self, fear and objective are never INFERRED (PD9, PD10).
    - Gate 1: `owner_review` [{who, status approved|changes_requested, owner_quote, date, digest}] records the Owner's review of an entry; the digest (listed in `work/PERFORMANCE-DNA.md`) voids it when the entry changes (PD12). A principal without a valid approval, or anyone with a NEEDS_USER_DECISION field, keeps their segments from being render-ready (`PERF-DNA-<id>`). Only the Owner's own words go into owner_review.
    - references.json stays the Visual DNA.
  - **With the flag on:**
    - The Rhythm Map carries the Scene Performance Map, `performance` [{who, carry_in, relationship, power, context, objective, subtext, concealed, leak, shifts[{beat, trigger {beat, quote}|{memory}, family, from_level, to_level, to_state}], exit}] (PM1–PM6), and the Story Clarity Map, `clarity` [{turn, event, steps[{role prep|action|result|reaction, see, beat, who?, source {quote}|{fixed}|{display}|{decision}|{director: true}}], no_reaction?, evidence? {see, size}}] — one entry per turn of the segment (CL1–CL4). An action or result the script does not write needs an Owner-chosen decision as its source, never "director".
    - The QC finds each clarity step in the compiled prompt (IR sentences, by the stems of `see`) and fails a step no shot shows, a result before its action, or cause and effect in one sentence ("as", "while").
    - Shots carry `acting` [{who, perceives, instinct, mask, leak[{channel, sign}] (at most 2), then, end, hold_s?}] and `dialogue[].voice` {pace, volume, control, breath, ending, stress (at most 2), pause_before?, says, subtext?} (SA1–SA6).
    - The briefs carry only the DNA slice the file needs.
    - The compiler prints, per shot: the framing; continuity (posture when it is not the place's default, facing, what a display shows, the beat's standing notes); the story action; the acting (trigger and reaction); the line with its voice words; End/Now; then the camera; atmosphere stays in "Throughout". It never prints the DNA profile.
    - Each QC FAIL is a REVIEW item (gate REVIEW until fixed or confirmed in review-confirmations.json).
    - `work/CONTINUITY-STATE.md`: start and end state of every segment (people, posture, place, holds, props, time and light, look, feeling) and whether it takes over the end before it.
    - **Gates** (`work/PERFORMANCE-GATES.md`): film.json `"performance_stage"` `dry_run` (default: Gate 2, nothing render-ready, `PERF-STAGE-DRY-RUN`) | `pilot` (Gate 3: only the three `performance_pilot.segments` can be render-ready, PG2) | `full` (Gate 4: only with `performance_pilot.passed` {owner_quote, date}, PG3). Only the Owner moves the stage.
  - `node tests/perf.mjs` (T-PF, inside `run-tests.mjs`).
- **Render length (Owner, 2026-11-30):** the video workbook's "Thời lượng" is the render length = `duration_s` + the route's `duration_pad_s`, capped at `max_render_s` (`renderDuration`, `src/routes.mjs`).
- **Prompt budget:** `node tools/measure_prompts.mjs films/<slug> [--old films/<old>]` reads only the compiler's `prompt.ir.json` (refuses a prompt that is not its IR's text).
- **Location board prompts (`reference-prompts/`):** `locations[].board.generation` `"chain"` (default) or `"one-pass"`. A one-pass board can choose `board.template: "env-master/v2"` (Environment Board Master Template V2.0, Owner 2026-11-27): ONE landscape 16:9 image, two full-width panoramic panels stacked, TOP = view A = `views.primary`, BOTTOM = view B = `views.secondary`, one thin white divider, no labels. Image 1 is `board.source_sheet` (old sheet, design source only) or, for a state with `edit_of`, the approved board of that state; each `reference_required` prop the board must show follows as image 2, 3… and sets only its own look. A place with no image is designed by its `place`, `light` and `plan`; anchors are named in words in the view that must show them. Optional spec-level `setting` (era and region) fills the first line; film.json `style_line` fills VISUAL STYLE. Without the field nothing changes. Video prompts do not read it. **Spatial lock** (optional `locations[].layout`, read only by env-master/v2): `{landmarks: [{id, short?, what, where, at: [x, y]}], cameras: {primary: {at, look, fov?}, secondary: {at, look, fov?}}}` (x east, y north, metres; fov default 100°). The prompt then gives ONE ground plan (`what: where`, once) and, per panel, the landmarks in frame left to right with their depth, the ones out of frame or at the camera, and the landmarks both panels share; it replaces the plan text and the frame guide, and an old sheet's views are said to be one place that is never recombined. Choose view B for landmarks it shares with view A, not as a default reverse; keep `views.*.label` and `visible_anchors` true (the video prompts read them). A layout whose panels share nothing is a warning in `BOARD-PROMPTS.json`. A state with `edit_of` keeps the cameras of its approved board and ignores the layout. `python -I tools/check_board.py env <board>` checks the 16:9 two-panel layout of a made board (ratio, one thin gap, equal panel heights, no side margins); a static PASS does not prove the same place in both panels.

## Space first (film.json `"space3d": "v1"`, PAM Studio 2026-12-18)

Set by `tools/production_preset.mjs` for every new film, on both routes (888api-30img, happywan-45s); locked and control films keep their film.json, and without the flag every brief and prompt is byte-identical.
- Every location is one measured space: `layout` {size {width, depth}, outdoor?, landmarks [{id, what, where, at}], cameras {primary, secondary}} and `ground` (every anchor `at`) are required, in the same metres (x east from the west side, y north from the south side). `src/space3d.mjs` checks them (SP3D) and adds the brief section.
- The location chain starts with the 3D overview of the empty place (`board-work/<LOC>.space.png`: a built set with its two near walls cut away, from a crane above the south-west corner, every landmark placed in compass words from its numbers). It is image 1 of the primary view and the last image of the secondary view, which also print what is in frame from `layout.cameras`.
- Camera knowledge: `knowledge/cards/camera-placement.md` is loaded for every segment (on top of the 6 KB card budget). Every `cam` takes `lens` (mm, full frame; the camera sentence names it and the geometry uses its field of view). Warnings, never refusals: CAM4 a camera crosses the line between two people seen together, CAM5 two cuts in a row on one subject turn the camera by less than 30 degrees.
- Camera views: one prompt per camera setup the shot plans use (`references/<LOC>.cam-<hash>.png`, `plateKey` in `src/camera.mjs`), made from the location board (image 1) and the 3D overview (image 2): the empty place from that camera, with what is in frame from left to right. A view whose image exists is bound to the segment as an optional reference (the shot's camera line says "the view of @ImageN"); a missing one is never bound and never blocks; over the route limit it is the first image given up.

## Rules that the code enforces

- Dialogue is quoted by beat + sentence number and printed verbatim; L2 checks every sentence appears once, in order.
- Open decisions (e.g. OD-1, the apology handover) never block prompt export; they block render (`render_blocked_by` in each RenderSpec) and are printed in full in `REPORT.md`. Keeping a prop out of frame never resolves one.
- `power_reversal` needs verbatim evidence; a refusal is `resistance`.
- `End:` is printed only on the last shot or when a shot hands a continuity fact (prop moved, entrance) to the next.
- Across a clip cut (film.json `"cut": "v1"`; the-last-key render 2026-12-10): a walk that plays over several beats (`until_beat`) and is still under way opens the next clip as "already walking from X toward Y", never "stands at X", and no clip it plays in says "No one changes place". A shot that works on an object in its place whose change the script gives only in a later clip says how the object still is when the shot ends (contract `prop_states` `where`), so the model does not finish the change early. OS11 (object_state films): an anchor desc or plan sentence of the location that already says what a later beat of the scene brings (the script quote of that prop state, minus the words of the state before) stops the contract: the place is described as it is before the change. The segmenter (cut v1, Owner unlock 2026-12-11) weighs a cut between a line and the action beat right after it (a call and its answer) like a cut inside one speaker's lines, also after a turn line: on the-last-key, fresh cuts of that kind went from 30 to 8 of 96 with the same clips, segments and mean length.
- Lean prompt (film.json `"cut": "v1"`; Owner 2026-12-11): the binding line gives each full name once; every later sentence, the shot plan's own words included, calls the person by their call name (`callName`; the full name when two people share it), never inside the spoken words `{…}`. People and objects that share one Opening place are said under it once ("At the workbench: Marcus stands …; Brandon stands …; the key and the toolbox lie there."); two "with … in hand" become one. The camera line keeps where the camera stands, in full the first time the clip uses a spot and "same spot as shot N" after; "looking at X" is left out when X is the shot's own subject (up or down kept); "still" is said once in the summary. The shot brief asks framing and action to say each thing once. On the-last-key's existing shot plans the prompts went 5 198 → 4 694 characters on average (−9.7 %); the rest of the length is the shot plan's own words. Lint L10 warns only above the packing budget.
- Reference tokens are per platform (`config/platforms.json`), never assumed equivalent; IDs stay stable until export.

## Layout

`src/` code · `knowledge/cards/` cards (≤ 1.5 KB each) · `config/platforms.json` token forms · `films/<slug>/` film data (input is a read-only copy of the Writer files) · `tests/`.
