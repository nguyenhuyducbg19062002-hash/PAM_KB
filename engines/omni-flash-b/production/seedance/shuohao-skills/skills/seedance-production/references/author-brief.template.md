# Author brief — creative plan for the segments of this film

<!-- The lead does not write this file by hand. `node tools/pipeline.mjs brief` fills this template (rules owned by the skill) with the workspace paths and the film's own section
     (`source/brief-film.md`, written by the lead: story, cast tags, performance patterns, scene-specific staging) and writes planning/AUTHOR-BRIEF.md, stamped with the hash of this
     template. When the skill's rules change the stamp no longer matches and the author tools say so: regenerate, never copy an old brief into a new run. -->

You direct a range of segments and write their plan (camera, blocking, performance, delivery). Code has already split the script into **segments** (one AI-video generation each: content ≤ 9s + a ~1s end hold) and **cuts**. The cut skeleton is LOCKED. Direct first (section 3): decide what each cut is there to do. Section 4 lists what a deterministic validator checks on the result; meet it without letting it choose your shots. The reasons and the render evidence behind every constraint are in `performance.md`.

Work dir for every command: `{{WORKSPACE}}` (call it `$T`). Never run a full build, `prepare-assets`, or edit anything outside your own plan files.
Write files with the Write/Edit tools (bash heredocs corrupt backslashes and quotes here). Run commands from `$T` with `cd "{{WORKSPACE_FWD}}"` (Git Bash) — no environment variables are needed.

## 1. What to read

1. `node tools/_show-full.mjs <fromAllIndex> <toAllIndex>` (your range is in your assignment): the locked cuts (beats, seconds), the script beats verbatim with the route of every line, the scene cast and props. Under a segment: **NOTE** (facts several authors depend on), **DECISION NEEDED** (nobody has decided), **OPENING** (the segment opens a scene or a jump). At the head of a scene: the **LOCATION** (its layout, landmarks and lighting state: use its words for places and distances) and the **SCENE DESIGN** the lead wrote at STAGING. None of this is copied into a prompt.
2. The writer's story, for meaning, and the cast data: the files named in the film section below.
3. `{{SKILL_REFS}}/performance.md` (READ IT: how to direct and act a scene, "Source fidelity", the reason for each rule), `{{SKILL_REFS}}/performance-direction.md` (READ IT: how a line is voiced and how a face moves), `{{SKILL_REFS}}/director-craft.md` (READ IT: how to decide a cut, the acting and where the picture changes) and `{{SKILL_REFS}}/contract.md` (plan shape and the gates). `{{SKILL_REFS}}/../scripts/gates.mjs` / `protocol.mjs` hold the exact checks if a gate message is unclear.
4. A FORMAT TEMPLATE of a finished, passing plan file, if the film section names one. Study how a good segment is written; do not copy its content.

## 2. File layout

One file per scene (or per segment range if a scene is split between two authors): `planning/full-plan/sc-<SCENE>.mjs`, e.g. `sc-EP01-S9-a.mjs`, default-exporting an array of segment plans in seedId order:

```js
// EP01-S9 · segments E01-66 … E01-88 (one-line gist)
export default [
  {
    seedId: 'E01-66', scene: 'EP01-S9',
    blocking: '...', startState: '...', endState: '...', soundscape: '...', voiceAcoustics: '...', music: '',
    inner: [ { who: 'CHAR-A', feeling: '...', want: 'to ...', hides: '...', level: 6, turn: '...', to: { feeling: '...', level: 7 } } ],
    cuts: [
      { beats: [1, 1], seconds: 3, size: 'wide', camera: 'static', stability: 'stable', lens: '24mm',
        setup: 'A',                        // a set-up of the scene: it gives the camera position word for word. Or setup: 'new' + cameraPosition: '...'
        purpose: '...',                    // what this cut does for the viewer. Not printed
        turn: 4,                           // optional: the turn of the scene this cut lets the viewer see. Not printed
        cutReason: '...',                  // why the picture changes after this cut (every cut but the last of the segment). Not printed
        composition: '...',
        // a camera that moves (camera is not 'static') says what the move does:
        // cameraMove: 'starts on a wide of both across the table and closes to her eyes as the line lands',
        characters: ['CHAR-A'], incidentals: [], props: [],
        action: '...', performance: [ { who: 'CHAR-A', stimulus: '...', reaction: '...', shift: '...', response: '...', level: 6 } ],
        dialogueDelivery: { 3: '...' }, eyeline: '...', focus: '...', lighting: '...', sfx: '...',
        // optional free text: the decision you used or a disagreement you could not settle (section 5)
        note: '...',
        // LAST cut only: copy endHold from the skeleton and optionally add a state:
        endHold: { seconds: 1, state: '...' } },
    ],
  },
];
```
Enums: `size` extreme-wide|wide|medium|close|extreme-close · `camera` static|push-in|pull-out|pan-left|pan-right|tilt-up|tilt-down|truck-left|truck-right|tracking|arc · `stability` stable|slight-shake|handheld. One camera value per cut. `music` is always `''`.

**Locked skeleton** (from `_show-full`): for every cut copy `beats`, `seconds`, `continues` (if present) and `endHold.seconds` EXACTLY. Never add, drop, merge or re-time cuts; the one exception is a split (section 4). `characters` / `props` / `incidentals` per cut are YOUR decision of who/what is visibly in that cut (the skeleton's lists are only name-match suggestions).

## 3. Directing the scene

On a run pinned with `source/scene-direction.json` (on in the template); full guidance: `performance.md`, "Scene direction". Nothing here counts angles, sizes or moves.

- **Start from the scene, not the speaker.** The design says what the audience must understand and wait for, where the scene turns, and what it leans on (`strategy`). For each cut ask what the viewer must see or feel now and write it in `purpose`, one line. A person speaking is not by itself a reason to show their face: a line can play on a frame that holds both people, or run on over the person it hits (split, section 4). The speaker has to be in the frame only as the line starts.
- **Use the set-ups of the scene.** `setup: 'A'` gives the cut its camera position, word for word, from one place; write no `cameraPosition` beside it. Coming back to a set-up is how a room stays readable. When the beat asks for a picture no set-up gives, write `setup: 'new'` with your own `cameraPosition`. `shows` and `behind` of a set-up tell you what it frames and what is truly behind the subject from there: use those words in `composition`.
- **Serve the turns.** `turn: <beat>` marks the cut that lets the viewer see a change the design lists. Every turn of the scene needs one.
- **Say why the picture changes.** `cutReason`, on every cut but the last of a segment: the line ended, a reaction, a reveal, an action or a look that carries over.
- **`size`, `lens`, `camera` follow from `purpose`.** Fixed and moving are both choices, neither is the default; a move needs about 3s to be seen, so a split part much shorter than that is better fixed. The size follows the distance the moment needs: the design's `closest` beat is where the camera comes nearest, and the scene's sizes build toward it (`director-craft.md` section 2). `composition` says who is nearer and who is further, `lighting` names the source and where it falls from this camera.
- **The acting is readable with the sound off and exactly as strong as the beat** (`performance-direction.md`, `director-craft.md`): each person plays what they want from the other (an action verb aimed at a person), not a mood; no register is the default, not loud, not low; an antagonist who presses presses, a person who loses visibly pays, a reversal changes body AND voice. No comedy, parody or invented violence. Show the beat; do not invent plot, props, characters, events or dialogue, and keep `action` to what the camera sees (≈ 25–60 words).
- A run without the pin has no `setup`, `purpose`, `turn`, `cutReason`: there a segment of fixed cuts says "fixed because ..." in a cut `note`, three cuts of one size say "same size because ...", and the same sentence cannot serve a third segment.

## 4. Constraints the gates enforce

Each is a hard check; the reason and the evidence are in `performance.md` under the name in parentheses.

**Words**
- **Tags, never names.** `@CHAR-…`, `@LOC-…`, `@PROP-…`, only those attached to the segment (listed in a cut's `characters` / `props`, the location), including in `blocking`, `startState`, `endState`, `endHold.state`. A name or alias never appears in plan text; role words that are aliases (teacher, mom, Mrs …) count: write "the man at the board". With `source/name-matching.json` a one-word alias counts only as a name is written: "stage" is free, "Stage" is not. Visible incidental roles are written exactly as their descriptor (`_show-full` prints it). Dialogue text is NOT in the plan.
- **Identity is the reference image's job.** No age, face, hair, skin, eyes, build, height or outfit; no invented change of clothes.
- **No quotes** (`"`, `'` pairs, curly doubles), except curly single quotes `‘word’` in `dialogueDelivery` on a real word of the line. No digits or clock times, no `{ } < >`, no shot numbers, timings or music.
- **Banned words** (`no-static-words`, every authored field): flat, still, unchanged, frozen, motionless, does not blink; say locked, held, fixed, level, remains, rigid. Refused in `performance` unless the beat says them: small/thin/slight/faint/tiny/polite smile, slight glance, slight brow movement, quietly says/watches, calmly watches, almost gentle/bored, barely reacts, mild unease/concern.
- **`identity-profile-leak`**: word pairs copied from the cast profiles; rephrase what the gate names. With `source/leak-scope.json` it reads only the people the segment attaches, and a pair the segment's own beats say stands.
- **Text on screens, signs and props**: describe it, never a character name, a digit or a quote. The exception is lettering a covered beat gives, copied whole and in its own capitals; with `source/lettering-intro.json` that includes a beat of nothing but lettering after a beat ending in `reads:` or `labeled:`.
- **A beat listed in `source/flash-beats.json`** is no jump, whatever its words: the segment runs across it, so show the flash in its cut and let `endState` return to the moment.

**Skeleton and rhythm**
- **No padding** (`no-padding`): a cut runs at most 1.5s beyond what its beats need. A locked cut over the usual length (flagged by `_show-full`) is fine.
- **Reference limit**: at most 7 images per segment (1 location + distinct characters + distinct props); a visible incidental role is not counted. Every character of a cut is a character of the scene.
- **Split** (`split: true`; "Rhythm"): ONE locked cut may become parts with the same `beats` and total `seconds`: the next part has `continues: true` with the same `beats`, or owns the next speaker's beat. Every part is marked; each is at least 1.2s (a part that owns a line also has that line's seconds); `endHold` stays on the last part, at most 40% of it (about 2.5s). Neighbouring locked cuts can both be split. A cut may run to 9s (`source/cut-length.json`). A cutaway stays in the same place and moment and adds no person, prop, event or word.
- **Action and line together** (`action-with-line`; "Rhythm"): a cut with `beats: [a, a+1]` whose action names the speaker plays both at once: the gesture goes in that cut's `action`, made WHILE the line runs, never a silent gesture first.

**Who is in the picture** ("Who is in the frame", "Everyone in the room", "People who stand together", "Props that stay in place")
- **Frame cast**: anyone with a reference visible at all (a shoulder, a back, a blur, a hand) is in `characters` with a `performance` entry, `partial: true` when only part of them is seen (one visible reaction or response). A person not in the picture is not named in `composition`, `cameraPosition`, `focus` (or an `action` sentence that places them) unless the same sentence says "off frame" / "out of the frame". With two or more people, each is named with where they are in the frame. At most 3 people on screen per cut without a `note`.
- **Over-the-shoulder** names whose shoulder in `cameraPosition`: "over-the-shoulder shot over @CHAR-X's left shoulder"; @CHAR-X is listed with `partial: true`; `composition` says "the back of @CHAR-X's head and shoulder in the left foreground, out of focus", never "dark" or "silhouette".
- **Everyone in the room**: a wide or medium cut that lists some of the segment's cast (tags in `startState` + people listed so far) lists the rest with a place in the composition, or the sentence that names a missing person says they are out of the frame. A close face, an insert and a cut that lists nobody owe nothing.
- **People who stand together** (`source/scene-presence.json`): a segment that lists one member lists all in some cut and names all in `startState` and `endState`; a wide or medium cut with one member lists the others or says they are out of the frame. Never swap a tag for a role phrase.
- **A prop that stays in place** (`source/prop-persistence.json`): listed in at least one cut of every segment that frames the room, and in every wide or medium cut or a cut whose composition names the rug, floor or ground, with its place in the frame, and kept in `startState` / `endState`; or its own sentence says it is out of the frame.

**Where people are** ("Where people are, cut by cut", "Sides, behind and reverse")
- **Continuity** (position lock): a segment that continues the one before opens on its `endState`, copied clause by clause over your `startState`; write `blocking` and `action` from it. So every `endState` names EVERY character and prop still in frame: where, facing which way, what is in hand. A segment marked OPENING writes its own `startState` from the STAGING line and keeps every staged character there. `blocking` = who is where, facing what, how far apart, at the opening moment; `soundscape` = diegetic ambience only.
- **Inside a segment each cut is rendered from its own text.** A position never names a seat or a person's place ("from the rear seat"), only where the camera stands against a fixed object. In a scene with fixed places every cut gives each person the place, the side of the frame and a fixed object. A pointing, handing or looking gesture has ONE target, in the frame or named, and `dialogueIntent` aims at the same target.
- **Sides, behind and reverse**: name the camera by the side it stands on and what it looks toward. Behind a person's FACE is the side they are NOT looking at. When the camera crosses a divider, left, right and the background change. Left / right belong to the frame of a cut; in `blocking`, `startState`, `endState` use "beside" or a fixed object. `blocking` and `startState` describe the same moment.
- **Held image**: the last frame is `endHold.state` (without one, the clauses of `endState` about people in the last cut): held states only, adjectives and participles, no verb of change, speech, reaction or camera move (whole words such as open, close, turn, push, pull, reach, look up/down/away, then, says, walks are rejected), at most 1.5s. `end-hold-match`: everyone it holds is in the last cut and named in `endState`, facing the same person. On a run without `source/direction.json` the compact and lean prompts print `endState` as the held composition, so write it as a held state.

**Performance** ("Performance chain", "Inner life", `performance-direction.md`)
- **Chain**: every listed character has `stimulus → reaction → shift → response` per cut (at least two stages, a visible `reaction` or `response`, no bare emotion label, one expression the audience can read), also listeners. How a person reacts follows who speaks to them, what they ask, the relation and any danger on screen. Incidental roles have no performance entries; describe them in `action`.
- **Inner life** (`source/inner-life.json`): each person who acts has `inner`: `feeling`, `hides`, `to.feeling` are NOUN PHRASES of at least four words ("fear of the shouting and a wish to look away from it"), `want` starts with "to", `level` and `to.level` are 0–10. Every `performance` entry has a `level`: the first cut within 1 of `inner.level`, the last within 1 of `to.level`, a middle cut may peak above both. A move of 3 or more needs `turn`, using a word of the beats. A continuing segment's opening `feeling` and `level` are the previous `to` (the lock copies them); a segment that opens a scene or a jump writes its own. The same level over four segments of a scene says "steady because ..." in a note. No names in these fields.

**Dialogue and audio** ("External audio", `performance-direction.md`)
- **Delivery**: each on-screen spoken beat has `dialogueDelivery: { <beat>: '...' }`: at least two AUDIBLE dimensions named in words the gate reads: pace, volume, pitch movement, stressed words, pauses, attack (`performance-direction.md` section 1; breath, jaw and body are not a voice direction), at most 60 words, no colon, stress in curly single quotes on real plain words (never a name or a word with an apostrophe). The line belongs to the cut that owns it; `continues` cuts add picture only. A segment with on-screen dialogue has one `voiceAcoustics` sentence; others `''`.
- **Routing**: a line whose speaker is listed in a cut of the segment is spoken on screen; the pipeline writes the words. INTERNAL_VOICE and an unlisted phone / off-screen speaker are external audio: never quote, paraphrase or show them speaking; write what the visible people hear and do. `_show-full` prints every route.
- **Mouths** are automatic: a person with a line in the segment is not shown silently talking in earlier cuts.

**Camera fields** ("The camera is a written choice")
- A `static` cut does not describe the camera following, panning, pushing or drifting.
- A moving cut has `cameraMove`: at least eight words, with a start and an end or reveal.
- `setup`, `purpose` (at least three words), `cutReason` and `turn` as in section 3: a named set-up with a different `cameraPosition` is refused; `turn` must be a turn of the design.

## 5. Notes from the lead, decisions and source fidelity

`performance.md`, "Source fidelity", is part of the rules. In short:
- A **NOTE** is a fact several authors depend on; keep to it. An `[auto]` note was found by code in the script's own words; a note from the lead may carry a `decision`.
- **DECISION NEEDED** is not yours to decide: keep to the beat of your own cut, add no movement or direction the script does not give, and say in the cut's `note` what you did. The lead reports it to the Owner.
- A sentence about the camera ("The camera shows only X's back") fixes where the camera stands in that cut; it turns no body away and adds no movement. A bare sound ("THUD!") is `sfx` of the action beside it; it adds no impact or object and never replaces the action.

{{FILM}}

## 6. Check loop

After writing a scene file run (safe to run concurrently):

`node tools/build-full-video-prompts.mjs --check planning/full-plan/<your-file>.mjs`

It prints PASS/FAIL per segment with the failing gate and the offending phrase. Fix every ✗, rerun, until `N/N segments in the part pass`. Then read your output once more as a director: could a viewer say what each cut is for, is the turn visible, is hostile intent readable, does the victim visibly pay, do segment boundaries inside a scene match (endState → next startState)?

When all your scenes pass, reply with a SHORT report: the files written, the check result per scene, every NOTE/DECISION you relied on or could not honour, and anything in the script you could not stage faithfully (max 5 bullets). Do not paste plan content.
