# Prompt builder `omni-prompt/2` (opt-in, new scripts only)

The prompt text of a job is pinned to the builder version stored in its `omni-input.json` (`promptBuilder`).

| version | how a job gets it | what it is |
|---|---|---|
| `omni-prompt/1` (legacy) | the field is **absent** | every job built before this patch (Elena/Adrian, **Idea002**). Compiles byte for byte as before. |
| `omni-prompt/2` | **explicit opt-in** when the input is built: `source/prompt-builder.json` (tools) or `adaptInput({ promptBuilder })` / `seedance.mjs adapt --prompt-builder omni-prompt/2` | the patch below |

Nothing ever upgrades a materialized input: a finished job keeps compiling as v1 even if its code is re-run. Starting a new script means a **new sibling
trial directory** (see the Idea002 pattern) with its own `source/prompt-builder.json`; copy `tools/` from `production-trial/tools` (it carries the
opt-in hunks) or port the three hunks listed at the end.

## What v2 changes (and nothing else)

* **P1 PERFORMANCE** — the global PERFORMANCE section is the single paragraph `PERFORMANCE_LINES_V2` ("PERFORMANCE A", the tested candidate). Per-character
  `Performance:` lines in TIMELINE are untouched. The v1 antagonist / "actively aggravating" wording is not part of the global block any more.
* **P2 unseen voices** (phone · speakerphone · off-screen · heard-only role) — each is classified by the **story source** before the prompt is written
  (`source/offscreen-audio.json`, loaded by `offscreen-audio.mjs`; nothing is inferred and no gender is defaulted):

  | mode | meaning | prompt | `voice-overlay.xlsx` |
  |---|---|---|---|
  | `clear` | specified dialogue that must be heard | the line stays **verbatim** in TIMELINE, spoken by `The <male/female> voice through the phone speaker` (never a face, tag or reference); AUDIO states the phone treatment | not exported |
  | `indistinct` | a real human voice must be audible, its words need not be | AUDIO: `A male voice is clearly audible through the phone speaker, speaking naturally with the slightly compressed sound of a phone call. His exact words are indistinct. No additional intelligible dialogue.` Words stay out of the prompt | exported |
  | `signal` | only ring / connection tone / crackle / click | AUDIO: `No human voice comes from the phone or the off-screen source, only the signal sounds written in the scene.` | exported |
  | *(missing)* | the source does not say | gate `audio-consistency` reports **NEEDS CLARIFICATION**; the compiler never picks `indistinct` to be safe | — |

  A scene that is only ring / click action beats has no spoken unit and needs no declaration (CASE C): AUDIO keeps `No generated dialogue.`
  `No generated dialogue.` is never written beside dialogue or a voice cue. A voice that runs over several cuts gets one extra AUDIO line
  (`The voice continues unbroken across the cuts, without restarting or repeating.`).
* **P3 consistency** — one extra gate, `audio-consistency` (25 gates instead of 24): undeclared unseen voice · `No generated dialogue.` beside dialogue/cue ·
  clear line turned into indistinct speech · plan text that has a voice come out of a phone/speaker/line when the segment does not define an audible voice ·
  plan text asking for subtitles/captions/overlays · two unseen speakers sharing one descriptor · a line over several cuts without its continuation
  instruction. The CONSTRAINTS rule `Do not add subtitles, captions or on-screen text.` becomes `Do not add subtitles, captions or overlaid text.` +
  `Text that is physically part of a prop, phone screen, sign or document in the scene may appear as the scene requires.`

Not changed by v2: camera, lens, shot size, cuts, timeline timing, final hold, dialogue of visible speakers, scene state, reference binding, wardrobe lock,
the OFFSCREEN cue rule (`Do not show, depict or invent a person on screen for an off-screen voice cue.`), packing, ids.

## `source/offscreen-audio.json`

```json
{
  "schema": "offscreen-audio/1",
  "speakers": { "CHAR-ETHAN": { "voice": "male", "basis": "characters.md: Ethan, he/him" } },
  "lines": [
    { "scene": "EP01-S1", "beat": 4, "mode": "indistinct" },
    { "scene": "EP05-S2", "beat": 8, "mode": "clear", "voice": "female", "trait": "older", "basis": "script: 'her mother's voice'",
      "evidence": [ { "beat": 7, "quote": "verbatim words of a source beat" } ] }
  ]
}
```
`scene`/`beat` are the source scene key and source beat number (a split line shares one declaration). `voice` is `male|female|unspecified`; it must come from the
story (`basis`), and a `clear`/`indistinct` entry without it is refused. A `clear` line needs a `dialogueDelivery` and `voiceAcoustics` like any spoken line.

## Rollback

Delete `source/prompt-builder.json` (or `promptBuilder` from the input) and rebuild: the v1 code paths were not edited. Reverting the code is not needed.

## Hunks to port into a tools copy that lacks them

1. `tools/build-input.mjs`: load `source/prompt-builder.json` + `source/offscreen-audio.json` (via `offscreen-audio.mjs`), spread `audioOf(s, b)` into the two spoken-line branches of `toBeat`, pass `promptBuilder` to `adaptInput`.
2. `tools/verify-all-video-prompts.mjs`: `requiredConstraints(input)`, `audioLinesFor(input, planSeg)`, `b.heard` exemption, off-screen cue formula that includes `u.heard`.
3. `tools/regression-prompt-format.mjs`: 25 gates when `input.promptBuilder === 'omni-prompt/2'`.

Verification of the contract: `node tools/omni-prompt-v2-test.mjs` (structure only; it cannot tell whether Google Flow accepts or renders a prompt).

---

# Prompt builder `omni-prompt/3` (opt-in, new scripts only)

`omni-prompt/3` is a strict superset of `omni-prompt/2` (unseen-voice modes, `audio-consistency` gate, subtitle split all stay). It pins the same way
(`source/prompt-builder.json` → `promptBuilder: "omni-prompt/3"` in `omni-input.json`), and an older job is never migrated: Idea002 (v1), the Elena run (v1)
and the KB Hà run (v2) recompile byte for byte under the new code (checked). It changes only how ACTING is designed, worded and checked, following
`performance-direction.md` (the contract shared with the Seedance branch).

| What | v2 | v3 |
|---|---|---|
| SCENE STATE | blocking, opening, closing | + `Dramatic intent: <plan.intent>.` after the blocking |
| Dialogue line | `- @CHAR-X, <delivery>: "line"` | `- @CHAR-X, <speech act>; voice <audible direction>: "line"` (`dialogueIntent` + `dialogueDelivery`) |
| global PERFORMANCE | PERFORMANCE A ("… measured delivery …", jaw among the channels) | the contract text (`PERFORMANCE_LINES_V3`): antagonistic exchange, audible contrast, forceful rebuttals, faces agree with the voice, no tic substitutes, a quiet register only when the purpose needs it, fast connected phrases |
| CAMERA | `Controlled camera behavior.` | `Keep faces large enough for their expressions to read.` |
| AUDIO | `Spoken lines keep natural breath … never a neutral text-to-speech cadence.` | `Each spoken line follows the voice direction written for it …` + `Say each exact line once. Do not speak the delivery instructions.` |
| Gate `dialogue-delivery` | ≥ 3 delivery facets, one physical | speech act present (ACT_RE) · ≥ 2 audible dimensions (pace, volume, pitch, stress, pause, attack; breath alone fails) · MUTED_RE (low / soft / quiet / slow / measured / controlled / even / calm) only with an act that needs it (QUIET_ACT_RE) · a multi-speaker segment is not all quiet · a multi-sentence line says where the voice turns |
| Gate `performance` | chain + underpowered phrases | + segment `intent` required with on-screen speech · a readable expression in every reaction · body-strain terms (jaw, nostril, lip, held breath, white fingertips, muscle, swallow, tremor): ≤ 1 kind per segment and never repeated across cuts, unless the script beat itself says it |
| Character fields | `profile` only | `Pressure` / `Countered` / `Falls` / `Returns` / `Breaks when` / `Mask` are kept as `behavior` (planner material), outside `profile`; never compiled, never an identity leak |

Not changed by v3: cuts and seconds, the seed packing, reference binding, wardrobe lock, spoken words (verbatim), the final hold, the end-hold rule, the 25 gates (none added).

Plan fields: `seg.intent`, `cut.dialogueIntent[beat]`, `cut.dialogueDelivery[beat]`, `performance[]` (see `contract.md` and `performance.md`).
Tests: `node tools/omni-prompt-v3-test.mjs` (32 assertions: prompt structure, every negative the gates must refuse, older builders unchanged) next to `omni-smoke-test.mjs` and `omni-prompt-v2-test.mjs`.
Trial tools carrying the v3 hunks: `production-trial/tools` (master) and `production-trial-idea001-ep10/tools`: `parse-source.mjs` (behaviour labels), `build-full-video-prompts.mjs` (passes `seg.intent`), `verify-all-video-prompts.mjs` (round trip: intent, speech act + voice, faces reach the prompt), `regression-prompt-format.mjs` (25 gates), `audit-wardrobe-voice.mjs`, `compare-prompt-baselines.mjs`.
Rollback: remove `source/prompt-builder.json` (or set it to v2) and rebuild; the v1 / v2 code paths were not edited.

---

# Prompt builder `omni-prompt/4` (opt-in, new runs only)

`omni-prompt/4` is a strict superset of `omni-prompt/3`: revision 2 of the performance direction contract (`performance-direction.md`). It pins the same way (`source/prompt-builder.json` → `"promptBuilder": "omni-prompt/4"`). A job pinned to v1 / v2 / v3 is never migrated and compiles byte for byte as before. v4 exists because revision 1 still pushed every line toward one setting (global text "rebuttals are forceful", "fast connected phrases and short decisive pauses", every scene an antagonistic exchange; a quiet register allowed only for a short list of acts, so a confused or defensive low voice was refused and an authored loud-and-fast line was the path of least resistance).

| What | v3 | v4 |
|---|---|---|
| global PERFORMANCE | `PERFORMANCE_LINES_V3`: antagonistic exchange, forceful rebuttals, fast connected phrases, short decisive pauses | `PERFORMANCE_LINES_V4`: play each exchange as what it is; each line follows its own direction (attitude, rhythm, pitch, force, stress); speakers differ from one another and from turn to turn; low-to-shout as the line requires; no default register; pauses only where a direction names them |
| AUDIO | `V3_SPOKEN_LINES` (… fast connected phrases, short decisive pauses) | `V4_SPOKEN_LINES` (… attitude, rhythm, pitch, force and marked stress, with audible contrast) |
| Gate `dialogue-delivery` | MUTED_RE needs QUIET_ACT_RE | MUTED_RE needs QUIET_ACT_RE **or** a stated function (`QUIET_FUNCTION_RE`: confused / defensive / submissive / hesitant, a purpose clause, a named effect) · acts of a reply count (`ACT_RE_V4`: stammers an excuse, asks in confusion, bluffs, boasts, gives in …) · level / flow words count as audible dimensions (`audibleFacets(…, true)`) · consecutive turns by different speakers may not share the same non-neutral signature (`registerSig`: force / rhythm / pitch / attack) |
| Gate `performance` | readable expression (`FACE_RE`); body-strain terms `STRAIN_TERMS` | + bewilderment / confusion words (`FACE_RE_V4`) · strain terms `STRAIN_TERMS_V4` (+ gritted / bared teeth, ragged / heavy breathing, bulging eyes) · face flow: no raised or lowered expression (`ESCALATION_RE`) without a new `stimulus` (holding the same expression across cuts is valid and not flagged), no entry with three or more expression changes, no wide + narrowed eyes in one expression |
| global PERFORMANCE (faces) | "Faces visibly agree with the voice: readable frowns, narrowed eyes …" + a line listing the tics to avoid | one natural readable expression that comes from what is said, done, learned or realised, directed at the person, object or event it answers when there is one, agreeing with the voice; it holds while the situation holds and changes only when someone's words or actions, a lost position, new information or a realisation change it (no list of banned movements) |
| Gate `no-static-words` | `flat` refused everywhere | not applied to `dialogueDelivery` / `dialogueIntent` (a voice may be "low and flat", "flat and submissive"); still applied to action and performance text |

Not changed by v4: the dialogue line format `<speech act>; voice <direction>`, SCENE STATE `Dramatic intent:`, CAMERA, cuts and seconds, references and mapping, wardrobe lock, spoken words, the final hold, the 25 gates (none added).
Rollback: pin v3 (or earlier) in `source/prompt-builder.json` and rebuild; the v1 / v2 / v3 code paths were not edited.

Tests for v4: `node tools/omni-prompt-v4-test.mjs` (16 assertions, in memory: v4 text, a reasoned quiet answer passes, an unreasoned one and two speakers with one sound are refused, v3 refuses the same plan and still compiles its own text), next to `omni-prompt-v3-test.mjs` (32, unchanged) and `omni-prompt-v2-test.mjs` (80, unchanged).
