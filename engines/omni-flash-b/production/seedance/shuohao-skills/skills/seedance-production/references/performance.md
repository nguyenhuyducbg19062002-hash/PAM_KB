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

## Where people are, cut by cut: seats, sides and targets
Each cut renders independently from its own text (`position-lock` only links segment `endState` → next `startState`).
1. **Camera position never names a seat or person's spot.** Place the camera against a fixed object ("on the dashboard, looking back at the two front seats"), never "from the rear seat".
2. **Fixed-place scenes** (car, dinner table, bench, bed): every cut names each person's seat/place, frame side (left/right for *this* camera), fixed anchor, and states `"the same seats as in the shot before"`.
3. **One visible target per gesture:** Pointing, handing, or looking aims at one target named in the frame (or reached clearly through a window/door), with `dialogueIntent` aimed at the same target and no opposing direction in the same cut.

## Sides, behind and reverse: which side the camera stands on, what lies behind a person, which way is left
1. **Name camera by side + look direction** matching staging wording ("on the dining-room side of the pass, looking into the kitchen"). A camera showing someone's face stands in front of where they look (across a divider if they look across it).
2. **Behind a face is the side NOT looked at.** Put what lies opposite a person's eyeline behind them (or a fixture of their own side), never the zone they are looking into.
3. **Reverse angles swap left/right and background.** When crossing a divider (pass, table, counter, door), recompute left/right and off-frame positions from the new camera.
4. **Left/right belong to the cut frame only.** In `blocking`, `startState`, `endState`, and staging notes, use `"beside"`, `"next to"`, or fixed landmarks.
5. **One opening moment:** `blocking` and `startState` describe the exact same first frame of cut 1 (arrivals enter in cut 1 `action`, not in opening state).
6. **Mention visible background once per cut** based on that camera angle rather than repeating room landmarks.

## Who is in the frame, cut by cut (frame cast)
1. **Visible = listed:** Anyone with a reference visible at all (shoulder, back of head, profile, blur, hand) goes in `cut.characters` + `performance` (use `partial: true` + body/head/hand reaction only — never facial expressions — when only back/shoulder/hand is shown). Never name an off-screen person in picture fields unless the same sentence explicitly states `"off frame"` / `"out of the frame"`.
2. **Over-the-shoulder (OTS):** `cameraPosition` must name `"over-the-shoulder shot over @CHAR-X's left/right shoulder"` with `@CHAR-X` listed `partial: true` (never describe the foreground figure as `"dark"` or `"silhouette"`).
3. **2+ people in a cut:** Name each by tag with their frame placement.

## Props that stay in place (runs pinned with `source/prop-persistence.json`)
Any prop remaining stationary across a scene must appear in `props` of at least one room-framing cut per segment, in every wide/medium cut or floor/rug framing with its frame position, and in `startState`/`endState` (unless explicitly stated `"out of the frame"`). End the pin at `toBeat` when moved.

## People who stand together (runs pinned with `source/scene-presence.json`)
Pinned groups staying side-by-side in a scene must all appear in at least one cut of any segment showing one member, in `startState`/`endState`, and in every wide/medium cut featuring a member (or explicitly `"out of the frame"`). Never replace a tag with a functional phrase.

## Everyone in the room stays in the picture (runs pinned with `source/cast-continuity.json`)
In wide/medium cuts, any segment cast member already present (`startState` or earlier cuts) must either be listed (`partial: true` + frame placement if background/edge) or placed `"out of the frame"` when the camera truly faces away. Never describe a space behind foreground characters as empty while others remain in the room.

## Scene direction: turns, set-ups and what each cut is for (runs pinned with `source/scene-direction.json`)
- **Lead (`STAGING`):** Authors `turns` (`{ beat, change: information|emotion|power|relationship, what }`), `axis`, `strategy`, `end`, `closest`, optional `details`, and reusable `setups` (`{ id, shows, position, behind }`). Keep `setups` few and name characters in `position` only when framing requires it (e.g., OTS).
- **Author (`PLANS`):** Give each cut `purpose` (what the viewer learns/feels now), `setup` (reusing room set-ups keeps geometry readable; use `setup: 'new'` + `cameraPosition` only when a beat demands a fresh view), `turn` (serving each scene turn), and `cutReason` (every cut except segment end).
- **Do not follow the speaker by reflex:** The speaker only needs to be in frame as their line starts. Playing a line over a two-shot or cutting to the listener mid-speech (`split: true`) often carries stronger drama.

## Scene design: what the plan carries out (runs pinned with `source/direction.json`)
`design` (`audience`, `reveal`, `space`, `light`, optional `emotion`, `tempo`) guides your choices without printing into the prompt; log deviations in `cut.note`.
- **Depth is a distance, not a blur:** State who is nearer/further (`foreground` / `midground` / `far end`). Only soften backgrounds when isolating a face.
- **Light follows its source:** Name the physical light source (`design.light`) and which side of the subject it hits from this cut's camera angle.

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
