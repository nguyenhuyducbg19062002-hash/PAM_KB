# Writing the plan: directing, performance and rhythm

Domain rules for authors and leads (`omni-prompt/4` lean). Syntax/shape gates run automatically via `--check`; read `director-craft.md` for shot/acting craft.

## Identity is not yours to describe
Reference images own identity and fixed clothes. Use `@CHAR-*` tags and script pronouns only — never age, face, hair, skin, eyes, build, height, or fixed wardrobe (except short identity-disambiguation lines when `source/identity-lines.json` is pinned). Scene-state modifiers (a pushed-up sleeve, rain on a coat, hand in pocket) are allowed; never copy profile words ("her jacket", not "charcoal blazer").

## Performance chain
Each on-screen character in each cut needs a visible chain (≥ 2 stages, always a `reaction` or `response`, never a bare emotion label):
- `stimulus` (what triggered it) → `reaction` (immediate visible face/body response) → `shift` (emotion turning from X to Y) → `response` (what they do next).
- Show body and face in action, not labels; listeners need reaction cuts with equal dramatic weight.

## Performance direction (`omni-prompt/4`)
Direct every spoken line and reaction from **purpose → listener/room → character range (`behavior`) → preceding beat → scene position** — never use one default register.

| Plan field | Domain rule |
| --- | --- |
| `intent` | One segment sentence: who is doing what to whom (`@CHAR-…` tags only). |
| `dialogueIntent[beat]` | What the speaker uses the line to *do* to the listener (speech-act verb, ≤ 22 words, no colon/quotes). |
| `dialogueDelivery[beat]` | Audible direction using ≥ 2 audible dimensions (**attitude · rhythm · pitch · force · stress**, stressed words in `‘curly quotes’`; mark voice turn on multi-sentence lines; ≤ 60 words). |
| `performance[].reaction` | One clear, sound-off readable expression (eyes + brow + mouth + gaze) aimed at its target. |
| `performance[].shift` | What the emotion turns from and to; holds across cuts until a new `stimulus` justifies change. |

- **No default register:** Quiet/slow/calm lines must state their dramatic intent; loud/forceful lines belong wherever stakes demand. Consecutive speakers in a segment must differ audibly.
- **Antagonists aggravate; reversals show physically and vocally:** Hostile intent is active (or character-specific control per `director-craft.md` §6). When power flips, face and voice turn together.
- **No body-strain tic lists:** Avoid repeating jaw clenches, nostril flares, lip trembles, held breath, or white knuckles (gate caps at 1 per segment, only when scripted).
- **Voice pacing:** Seed budgets `words ÷ 2.6 + 0.3`s; avoid drawn-out pauses unless the cut has room.

## Source fidelity: what the plan keeps from the script
- `source/scene-notes.json` (`geometry`, `hazard`, `state`, `contradiction`, `conversion`, `camera-placement`) carries shared scene facts prepared by the lead; `[auto]` notes come from script text.
- **Open decisions (`DECISION NEEDED`):** Never guess a decision that alters an action, position, or outcome. Follow your cut's beat verbatim, note it in `cut.note`, and let the lead escalate to the Owner.
- A script camera sentence ("The camera shows only X's back") fixes camera placement only — do not turn bodies away or invent motion. Bare sounds (`THUD!`, `SLAP!`) belong in `sfx` alongside the physical action that causes them.

## Space, camera & props (`space.mjs` is the single source of truth)
`STAGING` (`source/scene-staging.json`) and `space.mjs` compute room coordinates, frame sides (`left`/`right`), facings, resting items, and the 180-degree axis automatically; `--check` enforces them deterministically.
- **Seats, sides & targets:** Never place a camera on a seat (`"rear seat"`). In fixed-place scenes (car, table, bed), name each seat and `"the same seats as in the shot before"`. Aim pointing/handing/looking at ONE named target matching `dialogueIntent`.
- **Camera & framing:** Reuse `STAGING` `setups` (or `setup: 'new'` + `view{}` / prose only on `close`). Let `space.mjs` print computed frame sides and resting items — only write `left`/`right`, facing, or foreground/background when intentionally matching the chosen camera, and name visible background landmarks once per cut.
- **Frame cast & OTS:** List anyone visible (even shoulder/back/hand) in `cut.characters` + `performance` (`partial: true` with body reaction only when back/shoulder is shown). Write OTS via `setup` or `view: { over, shoulder, toward, height }` (never dark/silhouette). Never name an off-screen person without `"out of the frame"`.
- **Scene objects & `@PROP-*`:** Link stable story props via `items[].propId` in `STAGING`; list `cut.props` only when the prop is inside that cut's frame (or held).
- **Scene direction & design:** Author `turns`, `setups`, `strategy`, `end`, `closest` (`design` guides choices without printing). Do not follow the speaker by reflex — cut to listeners (`split: true`) when drama lives on their face. Depth is distance (`foreground`/`midground`/`background`); `lighting` names source and hit side.

## Rhythm
- **Action and line together** (`source/speech-fusion.json`): When `beats: [a, a+1]` fuses an action naming the speaker with their line, write the gesture in that cut's `action` occurring *while* the line starts/runs — never a silent gesture before speech.
- **Cut length & splitting:** Cuts run 2–5s (or up to 9s content ceiling under `source/cut-length.json` for a single continuous action/look). Divide a locked cut (`split: true`, each part ≥ 1.2s, `continues: true` on continuation parts) to cover reactions or inserts. Never pad a cut to fill segment time.
- **End hold & boundaries:** Final cut carries `endHold` (`seconds` ≤ 1.5, optional held `state` with no verbs of change). Inside a scene, match `endState` → next `startState`. A segment that opens a scene (its first cut claims beat 1 of the scene) or opens after a jump in time or place does not continue the segment before it.

## External audio: internal voice, narration, and voices that are heard but not seen
External units go only to `voice-overlay.xlsx`. Never quote, paraphrase (5+ words), or depict their speaker on screen — write only the visible listener's physical reaction while hearing it. Keep `music: ''` and diegetic `soundscape` only.

## Keyframes
Optional `cut.keyframe` attaches a composition-only storyboard image; character references still govern identity.

## The camera is a written choice (runs pinned with `source/camera-motion.json`)
- Choose camera movement from story intent (`push-in` on realization/pressure, `pull-out` on isolation/reveal, `tracking` with movement, `arc` on standoff, `pan/truck` to connect action/reaction, `handheld` for panic/chaos, `static` when acting/composition carries the beat). Moves need ~3s to read.
- Any non-`static` cut requires `cameraMove` (≥ 8 words stating start and end framing). Static cuts must never describe the camera moving/following. Reuse angles purposefully; avoid gratuitous camera changes.

## Inner life (runs pinned with `source/inner-life.json`)
Each acting character per segment carries `inner`: `{ feeling (noun phrase ≥ 4 words), want ("to ..."), hides (noun phrase ≥ 4 words), level (0-10), to: { feeling, level }, turn? (beat word if |delta| ≥ 3) }`.
- Cut `performance[].level` starts within ±1 of `inner.level` and ends within ±1 of `to.level` (middle cuts may peak).
- `innerlock.mjs` carries `to` into the next continuing segment's opening so characters never reset to zero mid-scene. If a character holds the same level across 4+ segments, state `"steady because ..."` in `note`.
