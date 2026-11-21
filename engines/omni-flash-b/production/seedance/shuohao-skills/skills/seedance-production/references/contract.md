# Contracts

Three JSON documents. Only the first is produced by code from your files; the second is written by the
planner; the third is compiled.

## 1 · Input contract

What you hand to `adapt`:

| File | Shape |
| --- | --- |
| `--script` | A screenplay `.txt` (Fountain-lite, below) **or** structured `.json` |
| `--characters` | `[{ id?, name, aliases?, reference?, …anything else }]` |
| `--locations` | `[{ id?, name, aliases?, reference?, … }]` |
| `--props` | `[{ id?, name, aliases?, reference?, … }]` (optional) |
| `--references` | optional map `{ "<id or name>": "<path or asset id>" }`; an inline `reference` wins |

- `id` defaults to `CHAR-` / `LOC-` / `PROP-` + upper-cased name (`CHAR-DANA-REYES`). Set it explicitly for short tags (`CHAR-DANA`). Ids must be `PREFIX-UPPER-CASE-OR-DIGITS`.
- A character answers to its `name`, its `aliases`, and (for two-word names) its first name.
- Every field on an entity other than `id / name / aliases / reference` is kept as `profile`. For characters this is exactly the data the identity-leak gate guards against — it exists in the input so it can be **checked**, and is never read by the compiler.
- `reference` is a path or asset id for the attached image. Files need not exist at adapt time.

**Screenplay text**: `Title:` header line(s); a slugline (`INT.`/`EXT.` …) starts a scene and must match a supplied location's name or alias; one action paragraph = one action beat; a character cue in upper case followed by an optional `(parenthetical)` (→ `delivery`) and dialogue = one line beat; `(V.O.)`/`(O.S.)` marks a voice-over line; `(ON PHONE)` / `(SPEAKERPHONE)` / `(OFF-SCREEN)` marks a diegetic audible-only line (`channel`, below). Wrapped dialogue lines are joined with single spaces. The scene's cast and props are derived from what its beats actually say.

**Structured script**: `{ title?, scenes: [{ id?, location: <id|name>, time?, flow|beats: [ {action} | {speaker, line, delivery?} ] }] }`. The `flow` beat shape is the one upstream `novel-script` uses, so an upstream scene drops in.

`input.json` (`omni-input/1`): `{ title, episode, characters[], locations[], props[], scenes: [{ id, index, heading, location, time, characters[], props[], beats: [{ n, kind: action|line|voice, text, speaker?, delivery?, voiceover?, channel?, voice?, split?, seconds? }] }] }`.

**Internal voice / narration (`kind: "voice"`).** `voice` is `internal_voice` (needs a known `speaker`) or `narration` (no speaker; never invented). A voice beat is timed like a spoken line (`words / 2.6 + 0.3`) so the segment is long enough to lay the voice over, is covered by cuts like any beat, and is counted once; but its text is **never** compiled into a prompt: it is external audio (below). Structured form: `{ voice: "internal_voice", speaker, line }` / `{ voice: "narration", line }`.

**Incidental speaker.** A role with no character entry whose source needs only its voice (a shout from a crowd): `{ incidental: true, speakerLabel: "REPORTER", line, channel?: "off_screen" }` → `{ kind: "line", speaker: null, speakerLabel, incidental: true, channel }`. Never visible, no `CHAR-*`, always external. In the real pipeline these come from `source/incidental-speakers.json`, each backed by a verbatim source quote (`parse-source.mjs` refuses an entry whose quote is not in that scene). 

**Visible incidental character.** A short, generic role the source puts in the picture (a security guard who blocks a door, an auditor who projects logs) with no recurring identity and no need for a facial identity lock across scenes: `{ incidental: true, visible: true, speakerLabel: "GUARD", descriptor: "the security guard", line, delivery? }` → `{ kind: "line", speaker: null, incidental: true, visible: true, role: "INC-GUARD", descriptor, … }`; the scene lists it in `scene.incidentals`. It needs **no `characters.md` entry and no `CHAR-*` reference** (nothing is attached), is described only by its functional `descriptor` (words the source itself uses; no biography, no invented look), is listed on screen in the cut (`cut.incidentals`, the seed pre-lists it when its line or its name is in the cut), gets a mouth rule like any visible speaker, and its lines are **on-screen dialogue in the Omni prompt** (`- The security guard, firm: "…"`) — never a `voice-overlay.xlsx` row. In the real pipeline these come from `source/incidental-speakers.json` → `visibleRoles` (each with `classification: "incidental"`, `recurring: false`, a descriptor and verbatim source evidence). A role that is one recurring identifiable person across scenes is not incidental: it needs a canonical `characters.md` entry.

**Split parts.** A spoken line or voice beat that needs more than the 9s content ceiling is divided (`splitter.mjs`) at sentence ends, then clause punctuation, and only as a last resort at a word gap. Each part is a beat of its own with `split: { source, part, of }`; the parts join with single spaces to the source text exactly and each lands in its own segment. The prompt of a later part says it continues one longer speech without restarting or repeating.

**Speech routing (visibility, not the channel name).** Every speech / voice unit has exactly one destination, judged per segment (`compiler.routeBeat`):

| Unit | Destination |
| --- | --- |
| line of a speaker listed on screen in the segment (any channel) | `OMNI GENERATED ON-SCREEN SPEECH` — written verbatim into TIMELINE |
| `voice` beat (internal voice / narration) | `EXTERNAL AUDIO OVERLAY` |
| voice-over / recorded / memory voice (`voiceover`) | `EXTERNAL AUDIO OVERLAY` |
| `off_screen` / `on_phone` / `speakerphone` line whose speaker is **not** listed on screen in the segment | `EXTERNAL AUDIO OVERLAY` |
| incidental heard-only line | `EXTERNAL AUDIO OVERLAY` |
| line of a visible incidental character | `OMNI GENERATED ON-SCREEN SPEECH` (the role must be listed in `cut.incidentals`) |

A line's optional `channel` is `on_screen` (default, field omitted), `off_screen`, `on_phone` or `speakerphone`, declared by the source (cue extension, structured `channel`, or a curated file backed by quoted source evidence), never guessed from a name. An `on_screen` line must have its speaker listed on screen in the cut that carries it (gate `reference-manifest`). A speaker is **visible** when any cut of the segment lists them in `characters` (they then need a `CHAR-*` reference and attachment); a speaker who is not visible has no attachment, no blocking, shot or performance and is **never named in the prompt**. The seed does not pre-list a speaker whose line is on a phone / off-screen channel; the planner may deliberately show them, which moves their line to the Omni prompt. All parts of one split line must share a destination.

**External audio — `voice-overlay.xlsx`.** One row per external unit, canonical order (segment, then beat), exactly two columns: `ID segment`, `Nội dung thoại tạo ngoài`; the text is the source text verbatim (parts of a split unit are one row each, in order, and join back to the source). Speaker, class (`internal_voice` · `narration` · `incidental` · `voice_over` · `off_screen` · `on_phone` · `speakerphone`), channel, order and source beat stay in `video-full/voice-overlay.json` (internal data). It is the only canonical external-audio workbook.

Beat timing is estimated (action 2.5s unless the beat sets `seconds`; dialogue and voice `words / 2.6 + 0.3`). Tunable through the plan's `params`.

## 2 · Plan contract (`omni-plan/1`)

```jsonc
{ "params": {},                                  // optional overrides, see protocol.mjs OMNI_PARAMS (maxSegmentSeconds 10, maxContentSeconds 9)
  "segments": [{
    "id": "E01-01", "scene": "SC-1",             // ids run E<episode>-01, -02 … across the plan
    "startState": "…", "endState": "…",          // continuity: inside one scene segment N+1 opens where N closes; a segment that opens a scene (or a jump in time or place) opens on its own place, never on the end of the scene before
    "appearanceChange": "…",                      // only on the segment that opens a variant's `fromBeat` (character.outfits[].fromBeat): how the new look comes about on screen; compiled into SCENE STATE
    "intent": "…",                               // omni-prompt/3: one sentence, who is doing what to whom (written once in SCENE STATE as "Dramatic intent: …")
    "blocking": "…",                             // who is where, facing what, how far apart (opening moment)
    "soundscape": "…", "music": "",              // diegetic ambience only; music must be empty (Omni prompts carry no background music)
    "cuts": [{
      "beats": [4, 5], "seconds": 3,             // claims script beats 4–5 of the scene
      "continues": true,                         // optional: this cut carries the SAME beats as the cut before it (one long beat over several cuts)
      "size": "close",                           // extreme-wide|wide|medium|close|extreme-close
      "camera": "push-in",                       // static|push-in|pull-out|pan-left|pan-right|tilt-up|tilt-down|truck-left|truck-right|tracking|arc
      "lens": "…", "cameraPosition": "…", "composition": "…",
      "stability": "stable",                     // stable|slight-shake|handheld
      "characters": ["CHAR-DANA"], "props": [],  // on screen in this cut
      "action": "…@CHAR-DANA… @PROP-…",          // what physically happens; people by tag, never by name
      "performance": [{ "who": "CHAR-DANA", "stimulus": "", "reaction": "", "shift": "", "response": "" }],
      "dialogueDelivery": { "4": "confused and defensive, one beat of hesitation, low and flat, pitch rising on the question" },   // optional; overrides the script's parenthetical, by beat number. omni-prompt/4: attitude / rhythm / pitch / force / stress, only the parts the line needs (a quiet one says what it does)
      "dialogueIntent": { "4": "rebukes her sister's staged mercy" },   // omni-prompt/3+: the speech act of the line (a reply counts: stammers an excuse, asks in confusion, gives in); compiled as "<act>; voice <dialogueDelivery>" after the speaker
      "eyeline": "…", "focus": "…",
      "sfx": "", "lighting": "",                 // optional
      "endHold": { "seconds": 1, "state": "…" }, // natural end hold, FINAL cut only and required there; "state" is optional (absent = the final composition is held as is)
      "keyframe": "frames/E01-01/f1.png"         // optional; composition-only extra attachment
    }]
  }] }
```

There is no `h3Prompt`, no `frame` (storyboard-image prompt) and no dialogue text in the plan.

## 3 · Output contract

Per segment (`production.json` → `segments[]`, and `production.md`):

| Field | Meaning |
| --- | --- |
| `segmentId` | `E01-01` |
| `source` | `{ episode, sceneId, sceneIndex, heading, beats: [first, last] }` |
| `durationSeconds` | Σ cut seconds = natural content (≤ 9s) + the ~1s end hold, ≤ 10s — written into GENERATION GOAL as the requested duration. 9s / 10s are ceilings, not targets |
| `contentSeconds` | Σ cut seconds minus the end hold (≤ 9s) |
| `external` | the external-audio units the segment owns, each with its class (for the voice-overlay export only; their text is never in `prompt`) |
| `manifest` | `[{ tag, kind, id, attachment, role, file, exists? }]` in upload order: location → characters → props → optional keyframes |
| `prompt` | the copy-ready text; also written to `<segment>/prompt.txt` |
| `startState`, `endState` | continuity states |

Prompt layout (all sections compiler-built; the planner supplies only the text inside SCENE STATE and TIMELINE). Header, blank line, body; two blank lines between sections:

```
GENERATION GOAL     Cinematic live-action video · 16:9 · Fast-paced Western micro-drama · Requested duration: X seconds · supplied images are authoritative references, not literal starting frames
REFERENCE BINDING   one block per attachment, in upload order (location → characters → props → keyframes):
                    @CHAR-… "Authoritative identity reference. Preserve face, facial proportions, apparent age, hair, body proportions and current outfit."
                    @LOC-…  "Authoritative environment reference. Preserve architecture, materials, spatial layout and recognizable location identity."
SCENE STATE         blocking · Opening state · Closing state
TIMELINE            [0-4.5s] one entry per cut: Shot size · Lens · Camera position · Composition · Camera movement · Stability · Action ·
                    Performance (one line per on-screen character) · Dialogue (speaker tag, delivery: "verbatim line"; continuation notes) · Eyeline · Focus · Lighting · Sound
                    [final hold] Hold final composition naturally … no new action / dialogue / story beat / camera movement
PERFORMANCE         Heightened live-action micro-drama performance with bold, immediately readable emotion … antagonist pressure, victims absorb damage, reversals change body and voice … (fixed)
CAMERA              Grounded cinematic framing … use only the cuts explicitly defined in TIMELINE (fixed)
AUDIO               Natural diegetic ambience · no background music · no narration · no internal voice · "No extra dialogue beyond explicitly specified spoken dialogue."
                    (segment with on-screen dialogue) or "No generated dialogue." (segment without) (+ the segment's ambience)
VISUAL              Modern Western live-action cinematic photorealism … (fixed)
CONSTRAINTS         authoritative identity / identities and clothing / location identity (+ prop identity) · do-not list · then, when they apply:
                    "Do not show, depict or invent a person on screen for an off-screen voice cue." (only when the segment has an external voice; no speaker, no wording)
                    · a mouth rule for EVERY visible character: "@CHAR-X does not speak. Do not lip-sync or silently mouth words. Breathing, swallowing and
                    involuntary facial movement are allowed." / "Outside the explicitly written dialogue, @CHAR-X does not add speech or silent mouthing."
```

Dialogue is written as `- @CHAR-X[, delivery]: "verbatim line"` and only for a speaker who is visible. The text of an external unit appears nowhere in the prompt — not verbatim, not as a run of five words, not as a restatement. The planner writes the visible reaction instead ("hears the voice through the phone and stops before touching the door handle").
The visual style is the fixed VISUAL section (compiler-added); authors never write style.

## Gates (24)

| Gate | Fails when |
| --- | --- |
| `input-integrity` | ids malformed/duplicated, beats not numbered 1..n, unknown speaker/location/prop |
| `plan-structure` | missing segments/cuts, bad `beats`, unknown scene |
| `beat-coverage` | any beat unclaimed, claimed twice, out of range, or out of order. One beat may run over several consecutive cuts: the first owns it, each next one is `continues: true` with the same `beats` — counted once |
| `segment-packing` | adjacent beats of one scene that would fit one segment (content ≤ 9s) are left in two; a packed beat opens with a jump in time or place; adjacent beats that would fit both the 9s content ceiling and the 7-reference limit are left in two. Packing never crosses a scene or reorders beats, and a pack is split at a boundary (never by dropping a reference) when it would need more than 7 reference images |
| `segment-cap` / `segment-id` / `cut-length` | segment content > 9s or generated length (hold included) > 10s; ids not sequential; cut outside 2–5s (its end hold is not counted toward the 5s; 2–9s on a run pinned with `source/cut-length.json`) — a longer beat runs over several cuts, or is one cut up to the pinned ceiling |
| `dialogue-fit` / `dialogue-verbatim` / `dialogue-delivery` | a line or voice beat cannot be spoken in the cut (or in the run of cuts that carries its beat); the prompt's dialogue lines are not exactly the lines of the visible speakers (missing / altered / reordered / repeated / extra); an on-screen line has no delivery |
| `external-audio-routing` | the text of an external unit (internal voice, narration, voice-over, a speaker who is not visible, an incidental voice) reached the prompt — verbatim or as a five-word run; a visible character lacks its mouth rule; AUDIO / the off-screen cue constraint do not match the segment; one split line is spoken in the video in one segment and laid over in another |
| `prompt-schema` | sections not the nine canonical ones in order; GENERATION GOAL, PERFORMANCE, CAMERA, VISUAL differ from the canonical text (of the prompt mode the input is pinned to: "Prompt mode" below); AUDIO or CONSTRAINTS lost a canonical line; REFERENCE BINDING ≠ manifest; TIMELINE ranges ≠ cuts / content, or no single closing [final hold] |
| `reference-manifest` | a location/on-screen character has no reference; a line routed to the video whose speaker is not listed on screen in its cut (a speaker who is not visible needs no reference and is not named); unknown/foreign cast or prop; more than 7 reference images (hard Omni Flash limit, `maxRefs`: distinct location + CHAR + PROP references actually attached; a visible incidental character or an audible-only speaker has no reference and is not counted; unrelated to the 9s / 10s duration limits); crowd without note |
| `reference-files` | (only with `--check-files`) a declared file is missing |
| `reference-tags` | plan text uses a tag not attached to its segment |
| `no-names` | a character name/alias appears outside dialogue |
| `prompt-schema` (outfit rule) | a character has an outfit reference AND a source wardrobe state in the same scene (a lasting outfit is a variant reference; a state is only for a moment) |
| `identity-profile-leak` | profile text (any field: appearance, outfit, biography, age) reappears in the prompt |
| `identity-descriptors` | generic age/hair/eye/skin/build/face descriptors in the authored sections (SCENE STATE, TIMELINE) |
| `performance` | a cut has no action; an on-screen character has no entry, only one stage, no visible reaction/response, a bare emotion label, or underpowered staging (small/thin/slight smile, slight glance, quietly says/watches, calmly watches, almost gentle/bored, barely reacts, mild unease) unless the script beats say it |
| `no-static-words` | flat / still / unchanged / frozen / motionless / does-not-blink — unless the claimed script beats say it |
| `composition` | missing blocking/start/end state, or any of lens/position/composition/eyeline/focus, or bad size/camera/stability enum |
| `hold-discipline` | the final cut has no hold, a hold sits on another cut, hold > 1.5s or > 40% of the cut, a given `state` that is empty, or describing an event (action, speech, camera move) |
| `no-padding` | a cut — or the run of cuts that carries one beat — runs > 1.5s beyond what its claimed beats need (plus its hold) |
| `action-with-line` | **(on a run pinned with `input.beatTiming`, source/beat-timing.json)** on a scene the pin covers: every spoken / voice beat starts in exactly one cut that claims it (`lineStarts` of the timed skeleton, carried onto split parts), inside that cut, and a line that starts after 0 s and waits for an action has the author's `lineCue` (no colon, quote, brace or digit). Fusion by name is not checked there. **(only on a run pinned with `input.speechFusion: 1`)** an action beat that names the speaker of the line right after it (the speaker on screen: no voice-over, phone / speakerphone / off-screen channel, incidental or voice beat) and that line are claimed by different cuts — the gesture would play before the words instead of while they are spoken. Both beats must be in one range of cuts (the same `beats: [a, a+1]`, the first cut of the run owning them) |
| `protocol-clean` | H3 syntax, `h3Prompt`, background music, timings, shot numbers, foreign `@` refs, `{ } < >` or quotes in plan text |
| `no-music-in-clip` | **(only on a run pinned with `input.musicGate: 1`; "Music" below)** plan text that reaches the prompt asks the clip for music: music, a melody, a song, a tune, singing, an instrument or a band in the sound text (`soundscape`, `sfx`, `voiceAcoustics`, `dialogueDelivery`), or music itself / singing in the picture text. A band playing on the stage, a couple dancing and a hand pressing play stay in the picture; a ring ("the band on her finger"), a rubber band, a denial ("no music") or pitched ambience (a hum, a chime) is not music. Always the last gate of the list |
| `depiction` | **(only on a run pinned with `input.contentTreatment: 1`; `references/sensitive-scenes.md`)** the COMPILED prompt (SCENE STATE, TIMELINE, the plan's own AUDIO lines) carries, outside dialogue, an over-specific depiction on top of a script event: a weapon touching a body or framed as muzzle / trigger, a bullet's impact, flowing or pooling blood, an open wound, a framed blow or a hand on a throat, bare skin or undress, a garment moved / a strap slipping / bedding held about a person / bodies staged against each other in an intimate scene or a bedroom, body-staging with a young character, or a real person named as the model for a face; **or** the event the script calls for (a threat, a shot, an injury, a blow) no longer shows in the segment. Entity words (gun, blood, bed, child) are never matched alone |

`validate --prompts <dir>` audits `<dir>/<segment>/prompt.txt` files that already exist (for example after
someone hand-edits one) with the same prompt-level gates.

### Speech fusion (opt-in per run)

`input.speechFusion: 1` turns it on; the field absent = off, so every input written before the pin is seeded and gated exactly as it was built. The production tools read `source/speech-fusion.json` (`{ "speechFusion": 1 }`; the production template ships it on, a run without the file is off). `adaptInput` writes the pin and `checkInput` accepts 0 or 1 only. The gates never see the skeleton parameters, which is why the pin lives in the input.

On a pinned run, `seedPlan` fuses an action beat with the line beat after it when the action names that line's speaker and the speaker is on screen (`planner.fusesWithLine`). The unit gets `max(actionSeconds, line seconds)` seconds (not the sum), split as usual into cuts of at most 5s; **every** cut of the unit claims `beats: [a, a+1]` and all but the first carry `continues: true`, so the first cut owns the action and the line and the words open with the gesture. The segment packer treats the unit as one block (it is never divided by a segment boundary) and keeps the 9s content ceiling. An action that does not name the speaker (the scene's establishing paragraph, another person's movement) keeps its own cut. When writing the plan, the `action` of the first cut shows the gesture made while the line is spoken (the `Dialogue:` line of the same cut carries the words); a later `continues` cut carries on the gesture or covers the listener, and adds no word. A plan written against an unpinned skeleton is not valid for a pinned one (the cuts differ): a finished film keeps the pin it was built with.

### Frame cast (opt-in per run)

`input.frameCast: 1` turns it on; the field absent = off, so every input written before the pin is gated exactly as it was. The production tools read `source/frame-cast.json` (`{ "frameCast": 1 }`; the production template ships it on, a run without the file is off). `adaptInput` writes the key only when it is 1 and refuses any other value; `checkInput` accepts 0 or 1. The pin changes no prompt text, no cut skeleton, no segment id and no gate count: it adds three checks to the existing gate `performance` (`gates.frameCastIssues`) and lets a `performance` entry carry `partial: true`.

- **Named but not listed.** A CHAR tag of the segment (the character's own tag or its outfit-variant tag) in a cut's `composition`, `cameraPosition`, `focus` or, when the sentence also puts them behind / soft / in the background / at a body part (`ACTION_PRESENCE_RE`), `action`, while the character is not in that cut's `characters`, fails unless the sentence says the person is outside the frame (`OFF_FRAME_RE`: off frame, off screen, out of the frame / shot, not in the frame, unseen …). `eyeline`, `lighting` and `sfx` are not picture text.
- **Whose shoulder.** A cut whose picture text has an over-the-shoulder cue (`OVER_SHOULDER_RE`: over-the-shoulder, OTS, dirty single / over, a shoulder in the foreground, the back of a / the head or neck) while a character of the segment is neither in `characters` nor named in the cut's picture text or eyeline, and the cut lists no incidental role, fails.
- **A place for everyone.** With two or more characters in `characters`, each is named by tag in `cameraPosition`, `composition` or `action`.
- **Partial entry.** On a pinned run a `performance` entry with `partial: true` (a shoulder, a back, a profile or a blur is all that is seen) needs a visible `reaction` or `response` but not two stages and not the readable expression that omni-prompt/3 and /4 ask of a face. The entry prints like any other.

What code cannot check: that a character who is in the picture but is named nowhere in the cut is listed at all. The over-the-shoulder cue catches the common case; the rest is the author's checklist (`author-brief.template.md`). `build-full-video-prompts --check` on a copy of a finished film with `source/frame-cast.json` added lists the segments that would need an edit.

**Over-the-shoulder identity** (`input.otsIdentity: 1`, pin `source/ots-identity.json`; absent = off): inside the gate `performance`, a cut whose picture text puts a shoulder or the back of a head in the foreground must say in `cameraPosition` "over-the-shoulder shot over @CHAR-X's shoulder" for a character listed with `partial: true`; the compiler adds the line "Foreground figure: …" to such cuts. **Prop persistence** (`input.propPersistence: { props: [{ id, scenes, fromBeat?, toBeat? }] }`, pin `source/prop-persistence.json`; absent or empty = off): inside the gate `performance`, a pinned prop is listed in at least one cut of every segment that frames the room and in every wide / medium cut or cut whose composition names the rug, floor or ground. Neither adds a gate or a skeleton change; tests: `tools/ots-prop-test.mjs`.
**Scene presence** (`input.scenePresence: { groups }`, pin `source/scene-presence.json`, written by `build-input.mjs` only when the file lists at least one group; absent = off): inside the gate `performance` (no new gate, no prompt text, no skeleton change): a segment of a pinned scene that lists a member of a group in a cut lists every member in some cut and names every member by tag in `startState` and `endState`; every wide or medium cut that lists one member lists the others unless the sentence that names them says they are out of the frame. Close faces and inserts owe nothing. Test: `tools/scene-presence-test.mjs` (19). Text: `scripts/planner.mjs` (`scenePresenceOf`), gate `scripts/gates.mjs` (`scenePresenceIssues`).
**Cast continuity** (`input.castContinuity: 1`, pin `source/cast-continuity.json`, written by `build-input.mjs`; the template pins it on, absent = off): inside the gate `performance` (no new gate, no prompt text, no skeleton change): the cast of a segment is read from the plan (the people named by tag in `startState` plus the people listed by a cut at or before the cut; an entrance is not owed to earlier cuts); a wide or medium cut that lists some of them lists the rest in `characters` with a performance entry and a place in the composition, or the sentence that names a missing person says they are out of the frame. Close faces, inserts and cuts that list nobody owe nothing; a person covered by a pinned scene-presence group in that cut is reported by that rule only. Test `tools/cast-continuity-test.mjs` (16). Found in the Bennett dinner render of 2026-11-06 (segment 9: six listed in the first shot, a medium of two with "the table running away behind them", the far end drawn empty). Not render-verified.

### View geometry (`input.viewGeometry`)

`scripts/viewgeometry.mjs`, pinned by `source/view-geometry.json` (`{ "viewGeometry": 1 }`; absent = off, every input written before the pin is gated exactly as it was; the production template ships it on). It adds problems to the existing gates, never a gate: the segment's cuts are checked by `viewGeometryIssues(seg)` and a problem is reported as `<segment>#<cut>: …` under the composition gate. (a) A close or extreme-close cut whose `composition` / `focus` names ONE person's face and puts, behind them ("behind him/her/them"), a zone that `blocking` / `startState` / `endState` gives to somebody the person's `eyeline` is on ("on the X side of the Y"), while the person stands on the other side. (b) Two consecutive cuts whose `cameraPosition` is on opposite sides of the same divider ("on the A side of the pass" then "on the B side of the pass") and a character who has the same side of the frame in both. Nothing is checked when a side word, an eyeline target or a frame side is missing, when a person is given two sides or when several faces are named: the check never decides between two readings. Wider rules: `references/performance.md`, "Sides, behind and reverse". Not checked by code: the opening described twice (`blocking` and `startState`), `Held composition` against the last cut, the owner of "left" / "right" in `blocking`; they are rules of the author's check.

### Music (opt-in per run, 2026-11-05)

`scripts/music.mjs`, the gate pinned by `source/music-gate.json` (`{ "musicGate": 1 }`; absent = off, every input written before the pin is gated exactly as it was, with the same gate count; the production template ships it on). Owner decision (docs/audit-2026-11-05, KE-HOACH-DIEU-CHINH section 3): **a clip never generates music; the music is laid on the shared edit timeline.** The pin adds the gate `no-music-in-clip` at the end of the list (the gate count of a pinned run is one more: `tools/regression-prompt-format.mjs` counts it) and changes no prompt text, no skeleton and no other gate. The fixed AUDIO sentence that forbids music and the genre sentence stay as they are; no new prohibition sentence is added.

- **What it reads.** The author fields of `authorTexts` (the `music` field stays with `protocol-clean`). Sound text = `soundscape`, `sfx`, `voiceAcoustics`, `dialogueDelivery` (its ‘stressed words’ are words of the line and are left out); every other field is picture text.
- **Refused in sound text:** music, a melody, a song, a tune, a soundtrack, notes or chords of an instrument, a speaker / radio / phone playing, singing, and the performers and instruments themselves (a band with a music context, a quartet, a choir, a piano, the drums, a DJ).
- **Refused in picture text:** music itself and singing ("starts the music", "carrying over the music", "when the music starts", "sings to the room", "sway to the beat"). Performers and physical objects stay (the band plays on the stage, a pianist at the piano, sheet music on a music stand).
- **Not music:** "band" without a music context (a ring: "turns the band toward the light", "works it off her finger", a wedding band; a rubber band, a headband, a band of light); "sings out" (calls out), "sing-song" (a voice); "like a song" (a simile); a clause that denies music ("no music", "without music", "a jazz-less hum", and the short clauses of a denied list "no background music, score, song, singing or instruments"). "The music stops / fades / cuts away" IS refused: it tells the model music was playing; the stop is a cue of the edit (cue sheet below). Pitched ambience (a lamp or string lights humming, a chime, a radio crackling) is not judged by this gate (audit hypothesis H6, measured with clips, not with a rule).
- **How to rewrite (printed by the gate).** Keep the picture (who presses play on the speaker, the band playing on the stage, the couple dancing, guests turning to the stage) and write in the sound only what is not music: voices, footsteps, glasses, a button click, the ambience of the place (v6: "a band becomes the crowd, glasses, footsteps").
- **A dance or a performance** gives its visible rhythm in words that are not music, in the `action` of the cut: "they sway in an unhurried rhythm, about one step a second", "the drummer's sticks rise and fall about twice a second". The tempo is a fact of the picture, never a sound. Beat-by-beat sync needs the track chosen before the render (owner's decision, not done); the cue sheet marks the scenes whose script asks for it.

**Music cue sheet** (`source/music-cues.json` `{ "musicCues": 1 }`, read by `tools/export-xlsx.mjs`; the template ships it on; absent = the one-sheet workbook as before). `voice-overlay.xlsx` gets a second sheet, `Cue nhạc`, after the first sheet, which does not change (name, columns, rows). One row per script music event: every `♪` cue line (the reader keeps all of them in `scene.musicCues` with their place, never as a beat: the skeleton does not change) and every action sentence with a music event, a dance or a performance (`music.mjs scriptMusicEvents`). Columns: segment, scene / beat, the event verbatim, its source, the estimated time in the segment from the cut skeleton (must be checked against the real clip), the tempo the script gives, and whether the script asks for beat-by-beat sync. `export-xlsx verify voice-overlay` reads the sheet back cell for cell.

### Position lock (opt-in per run)

`input.positionLock: 1` turns the lock on; the field absent = off, so every input written before the pin compiles exactly as it was exported (the Hà v4 film is such a run). With the lock on, the build tools call `lockContinuity(input, plan)` (`scripts/continuity.mjs`) on the assembled plan before the gates and the compiler run: a continuing segment's `startState` becomes the previous segment's `endState` (see SKILL.md rule 13 for the exact conditions), the saved `plan.json` is the locked plan, and `planning/POSITION-LOCK-REPORT.md` lists what was copied, what was kept and why, the scenes with two or more characters that have no staging sheet, and the sheets the lead chose where the script is silent. The production tools read `source/position-lock.json` (`{ "positionLock": 1 }`; the production template ships it on, a run without the file is off). The lock chains one segment to the next; it holds nothing between the cuts of one segment, which is why the plan must say, in every cut, where people are (`references/performance.md`, "Where people are, cut by cut").

### Prompt mode (opt-in per run)

`input.promptMode: 'compact'` (level 1) or `'lean'` (level 2, below) turns the shorter prompt on; the field absent (or `'full'`) = off, so every input written before the pin compiles byte for byte as it was exported (`protocol.mjs`: `PROMPT_MODES`, `promptModeOf`, `isCompact`, `isLean`). It exists for `omni-prompt/4` only: `adaptInput` refuses `compact` / `lean` on any other builder, `checkInput` flags the combination, and `isCompact` / `isLean` are false for any other builder (`isCompact` is also true for lean). The production tools read `source/prompt-mode.json` (`{ "promptMode": "lean" }`; the production template ships `lean` since 2026-10-18 (owner decision), `compact` before; a run without the file is full). Decide it before the first export of a film and never change it afterwards (the exported prompts would change).

Level 1: it removes what the prompt already says elsewhere and rewords no rule. The dialogue lines, the @tags, the attachment order, the time ranges, GENERATION GOAL, AUDIO, VISUAL and CONSTRAINTS are identical to the full prompt. Six changes:

| Section | Compact |
| --- | --- |
| REFERENCE BINDING | a run of two or more consecutive characters with the plain preservation sentence: their tags one per line (attachment order kept), then `Authoritative identity references.` and one `For each of these characters: preserve face, ... visible shoes.` A character with a source-supported wardrobe state, the location, a prop and a keyframe keep their own block (`protocol.bindingLines`) |
| SCENE STATE | no `Closing state:` line |
| TIMELINE | no `Hard cut from the previous shot.` line; no `Dialogue: none` line (`Dialogue continuation` stays); the [final hold] block prints `Held composition: <the segment's endState>` (`endHold.state` when there is no `endState`) |
| PERFORMANCE (v4) | without the sentence `Each spoken line follows the voice direction written for it: ...` (AUDIO carries it) and without `Keep every action anchored to the TIMELINE; ...` (CAMERA carries it) |
| CAMERA | the first three lines, then one line: `Use only the cuts, actions and speech defined in TIMELINE; each timeline block is a hard cut; add no cuts, camera moves, physical actions, speeches, confrontations or story beats.` |

Gates: `prompt-schema` compares REFERENCE BINDING with `bindingLines(manifest, ..., true)` and fails on a `Closing state:` line, a `Hard cut` / `Dialogue: none` line or a held composition that is not the `endState`; PERFORMANCE and CAMERA are compared with the compact text through `performanceLines` / `cameraLines`. No gate was added (the count is unchanged). Measured on the 345 prompts of the KB Test A60 batch: 5.9 percent shorter on average (2.7 to 13.4 percent per prompt). A render has not yet compared a compact prompt that the pipeline produced with the full one: the first film that runs compact should be rendered against full before the rest is.

#### Level 2: lean

`{ "promptMode": "lean" }` = compact (every change above) plus the changes below. It touches no scene content (no action, position, direction, expression, dialogue, tag, time range or `Dialogue continuation` line); it only shortens what is the same in every prompt. Eight sections: VISUAL is not printed (`protocol.sectionsOf(input)`; GENERATION GOAL already says "Cinematic live-action video"); the other titles stay, so `parseSections`, the flat export and every audit keep working.

| Section | Lean |
| --- | --- |
| REFERENCE BINDING | a plain character, or a run of them, is its tags (one per line, attachment order kept) and ONE line `Authoritative identity reference; preserve face, hair, body proportions and the complete current outfit (garments, colours, fabric, layers, fit, accessories, shoes) exactly.` The location is its tag and `Authoritative environment reference; preserve architecture, materials, layout.` A prop, a keyframe and a character with a source-supported wardrobe state keep their own full block (`protocol.bindingLines(..., 'lean')`, `BINDING_LEAN`) |
| SCENE STATE | unchanged, except that `Opening state:` is left out when it equals the scene description without its first clause (the "In @LOC-X," / "Night, at @LOC-X:" that names the place), compared word for word, case and spacing aside (`compiler.openingIsDuplicate`). Any difference keeps the line. `Dramatic intent:` and `Appearance change:` are never touched |
| TIMELINE | every field of every cut verbatim, except that the constant `Stability: Stable` line is not printed (a stability other than stable, e.g. `Stability: Slight handheld shake`, is) |
| PERFORMANCE | `PERFORMANCE_LINES_LEAN`: play each line as what it is, aimed at the person it answers; the face agrees with the voice (one readable expression, held until something in the scene changes it); volume follows each line's direction; speakers sound different from one another and the same person changes with the listener and the moment; no comedy or mugging |
| CAMERA | `CAMERA_LINES_LEAN`: grounded framing, faces large enough to read; only the written cuts, actions and speech; each block is a hard cut; add nothing else |
| AUDIO | `AUDIO_LINES_LEAN` (one paragraph: natural diegetic ambience, no music / narration / internal voice, each line spoken once by its speaker only, directions never read aloud, nobody without a line speaks, lip-syncs or mouths), then, with on-screen dialogue, `AUDIO_VOICE_LEAN` (each spoken line follows the voice direction written for it: attitude, rhythm, pitch, force and marked stress, with audible contrast between speakers and between turns; added 2026-10-30 because the first lean text kept only "volume follows each line's direction" and renders came out flat), then `Speakers take turns in the written order and never talk over one another.` when two or more people speak on screen, then exactly the unseen-voice lines the full builder writes (indistinct cue, voice continuity, clear voice, signal-only), then `Scene ambience:` and `Vocal acoustics:` |
| CONSTRAINTS | the two `CONSTRAINT_LINES_LEAN` lines (face, hair, body and complete outfit exactly, no wardrobe change, no swapped / merged / invented people; no subtitles or overlaid text, text on a prop or screen may appear), then the rules of this segment, unchanged: `Maintain supplied prop identity.`, `Source-supported wardrobe for …`, the mouth rules (`does not speak…` / `Outside the explicitly written dialogue…`), the incidental-role and off-screen-voice lines, the content-treatment lines. No `WARDROBE CONTINUITY LOCK`, no fixed group of "Do not …" lines |

Gates: the compact checks (the binding is compared with `bindingLines(manifest, …, bindingModeOf(input))`, no `Closing state` / `Hard cut` / `Dialogue: none`, the held composition is the `endState`) plus: the sections are `sectionsOf(input)` (no VISUAL), no `Stability: Stable` line, `Opening state:` is printed exactly when `openingIsDuplicate` is false, the long WARDROBE CONTINUITY LOCK is absent, `requiredConstraints(input)` is the two lean lines. PERFORMANCE and CAMERA are compared through `performanceLines` / `cameraLines`, AUDIO through `audioLinesFor` (`audioLinesLean`). The gate count is unchanged. Not carried over from the full text, on purpose (the wording the owner render-tested had none of it): the VISUAL block ("no illustration / animation / CGI"), "Natural lens perspective", "Do not beautify or age-shift characters" as separate lines, and the longer PERFORMANCE sentences about open confrontations and the reason for a quiet delivery. Kept although the render-tested draft had none of it: every segment rule above in CONSTRAINTS and AUDIO (about 300 characters a prompt on the condensed Hà film). Measured: 299 prompts of the condensed Hà film, 9,408 → 6,727 characters (min 2,493, max 10,493), 31 `Opening state:` lines left out, 723 `Stability: Stable` lines gone; 345 / 1,003 / 610 / 616 / 498-segment films: 29.1 / 30.6 / 32.0 / 32.3 / 32.5 percent under compact, every gate passing; full and compact compile byte for byte as before the change on all of them. No render has compared a lean prompt produced by the pipeline with the compact one.

## Declared references (2026-10-29)

With `input.declaredReferences` (`source/reference-declaration.json`) the manifest is sorted by id and `compileSegment` also returns `final`: the same prompt with its REFERENCE BINDING turned into declarations (`CHAR-X = Name (gender, N years old).`, `LOC-X = the place.`) and every other tag replaced by the assigned name (`scripts/declared.mjs`). Gates, audits and the plan read the canonical prompt (`prompt`); the delivered files, `video-full/NNN/prompt.txt` and the round trip use `final`.

**Scene direction** (`input.sceneDirection`, pin `source/scene-direction.json`, written by `build-input.mjs` from the design blocks of `source/scene-staging.json`; the template pins it on, absent = off; `scripts/scenedirection.mjs`): inside the gate `performance` (no new gate, no skeleton change): every cut names a set-up of its scene or `new`; a cut on a set-up gets its `cameraPosition` from it word for word (`resolveSetups`, before the position lock) and a different `cameraPosition` beside it is refused; `purpose` has at least three words; `turn` is a turn of the scene; every cut but the last of a segment has `cutReason`; every turn of a scene is served by a cut. `purpose`, `turn`, `cutReason`, `shows`, `behind` are never printed. Nothing counts angles, sizes or moves. With the pin, camera motion rules 1 and 2 and the repeated-reason check are off. A film on the pin stops at STAGING until every scene has `turns`, `setups`, `strategy`, `end` and, when the sheet places two or more people, `axis`.

**Camera motion** (`input.cameraMotion: 1`, pin `source/camera-motion.json`, written by `build-input.mjs`; the template pins it on, absent = off): inside the gate `performance` (no new gate, no prompt text, no skeleton change): (1) a segment of two or more cuts, or one cut of 4s or more, whose cuts are all fixed (camera `static`, stability `stable`) carries a cut or segment `note` with a sentence that says fixed / static / locked-off / held ... because; (2) a segment of three or more cuts that are all one shot size carries a `note` with "same size because" (or changes size); (3) a `static` cut whose action / eyeline / composition / focus says the camera or lens follows, pans, pushes, pulls, tracks, drifts, tilts, moves, rises or circles is refused. A handheld or slight-shake stability counts as a move. Also (same pin): every cut whose `camera` is not `static` carries `cameraMove` (8+ words, with a start word from / starts / opens / begins / set on and an end word to / until / onto / ends / finishes / settles / stops / arrives / reveals / lands), printed by the compiler after the move name. Camera positions are not counted or limited (a 30 percent limit per scene was added and removed on 2026-11-07: it forced angle changes no beat asked for). The same reason sentence in a third segment of the run is refused (a stamp, not the scene's reason). Test `tools/camera-motion-test.mjs` (40). Found in the Bennett dinner of 2026-11-06 (452 of 476 cuts static after the audit removed the anchors) and in the Wedding film (E01-230, static with the lens following the arch). Not render-verified.

**Segment length** (`input.segmentLength`, pin `source/segment-length.json` { segmentLength: 1, maxSegmentSeconds: 15, maxContentSeconds: 14, wholeSeconds: true }, written by `build-input.mjs`; the 15s package ships it, the 10s package does not, absent = 9s + hold ≤ 10s byte for byte): `paramsOf(doc, input)` moves the two segment ceilings for the splitter, the seed, the gates `segment-cap` and `segment-packing`, the segmentation audit and the round-trip audit. With `wholeSeconds` the seed adds half a second to a cut whose seconds end in .5 when the segment would otherwise last x.5s, and `segment-cap` refuses a total that is not whole. The delivered `all-video-prompts.xlsx` gets "Thời lượng (giây)" right after Reference IDs. It does not move the ceiling of one cut, the 7 reference images, the end hold or the number of gates. Part of the skeleton: decide it before the plans are written.

**Cut length** (`input.cutLength`, pin `source/cut-length.json` { cutLength: 1, maxCutSeconds: 9 }, written by `build-input.mjs`; the template pins it, absent = 5s): `cutMaxOf` in `scripts/cameramotion.mjs` is the ceiling of one cut, the pinned value up to the content ceiling of a segment (9s); the seed (`planner.seedPlan`) divides a beat into a run of `continues` cuts only above it, and the gate `cut-length` refuses a cut (end hold excluded) above it. Grouping short beats into one cut still stops at 5s, the 2s minimum of a locked cut, the 1.2s minimum of a divided part, 9s content / 10s generated per segment, 7 reference images and 3 people per cut without a note are unchanged. It changes the cut skeleton: decide before the plan is written.

**Inner life** (`input.innerLife: 1`, pin `source/inner-life.json`, written by `build-input.mjs`; the template pins it on, absent = off): inside the gate `performance` (no new gate, no skeleton change): every person with a non-partial performance entry in a segment has an `inner` entry { who, feeling (4+ words), want (starts with "to"), hides, level 0-10, to { feeling (4+ words), level 0-10 }, turn? }; every non-partial performance entry of that person carries an integer `level`; with two or more cuts the first cut is within 1 of `level` and the last within 1 of `to.level` (one cut: inside the range of the two, widened by 1); a move of 3 or more levels needs a `turn` of 3+ words that uses a 5+ letter word of the segment's claimed beats; a person with 4+ segments in a scene whose levels never differ by 2 needs a note with "steady because". The inner text reaches the author-text rules (names, banned words). The compiler adds "Inner state of @CHAR-X: carries ..., wants ..., hides .... Intensity ... out of 10, ending ...." to SCENE STATE for each entry; the lock (`innerlock.mjs`, called by `build-full-video-prompts.mjs` after the position lock) copies the previous segment's `to` into `feeling` and `level` of a segment that continues it. Test `tools/inner-life-test.mjs` (33). Found in the Bennett dinner render of 2026-11-06. Not render-verified.

