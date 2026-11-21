# Writing the plan: performance and rhythm

Written for the planner (the model). Everything here is checked by a gate, so a plan that ignores it will not compile. Acting follows the shared contract in `performance-direction.md`.

## Identity is not yours to describe

The attached reference decides how a person looks. Refer to people only by tag (`@CHAR-DANA`), pronouns
follow the script. Do not write age, face, hair, skin, eyes, build, height, or the outfit the reference already
fixes. You may describe **scene state**: a sleeve pushed up, rain on a coat, a hand in a pocket.
If the profile says "charcoal blazer", do not write "charcoal blazer" — write "her jacket" when the story needs one.

## Performance chain

For each on-screen character in each cut, write what the audience can see change:

```
stimulus   what just happened to them        "his hand closing in on the folder"
reaction   the first visible response        "her arm snaps down in one fast motion"
shift      how the inner state turns         "composure sharpens into a cutting calm"
response   what they do next                 "she leans forward over the folder"
```

At least two stages, and at least a `reaction` or a `response`. Give the body, not the label:

| Don't | Do |
| --- | --- |
| she looks angry | shock flashes across her face → her eyes widen in disbelief → it hardens into an angry stare at him |
| he is nervous | his eyes flick to the door, his fingers rub the desk edge, the words come out too fast |
| a flat, still stare | her gaze holds, one eyebrow lifts a fraction, she lets the silence build |

`flat`, `still`, `unchanged`, `frozen`, `motionless` and `does not blink` are refused unless the script beat itself says so.
A listener has a performance too — reaction shots are where short drama lives.

## Performance direction (canonical for every new script: `omni-prompt/4`; `omni-prompt/3` is revision 1, kept for runs already pinned to it)

Read `performance-direction.md` first: it is the contract shared with the Seedance branch, and §1–§2 there say how a voice is described and chosen. This section says how
the Omni plan carries it. The image stays photorealistic; the acting is aimed at the other person. The compiler writes the global PERFORMANCE / CAMERA / AUDIO wording
(fixed text, conditional, no default register); the plan makes the acting concrete per segment, per line and per cut. Plan text that contradicts the contract does not
compile (gates `dialogue-delivery`, `performance`).

| Plan field | Write | Example |
| --- | --- | --- |
| `intent` (segment) | One sentence: who is doing what to whom. Tags only, no names. | `@CHAR-A is bossing @CHAR-B around and brushing off @CHAR-C's objection` |
| `dialogueIntent[beat]` | The speech act of that line: what the speaker uses the words to do to the listener. A verb aimed at a person, never a mood. ≤ 22 words, no colon, no quote. Replies count: stammers an excuse, asks in confusion, bluffs over a guilty conscience, boasts a dream, gives in. | `rebuts the order and sets a boundary` |
| `dialogueDelivery[beat]` | The voice, in the five parts of the contract, only the ones that carry the line (≥ 2 audible): **attitude · rhythm · pitch · force · stress** (stressed words in ‘curly quotes’, words of the line) — and where the voice turns when the line has two or more sentences. ≤ 60 words, no colon. Breath, jaw and tremor are not a voice direction. | `strong rebutting tone, loud and forceful, short decisive pauses between sentences, heavy emphasis on ‘house staff’ and ‘not’` |
| `performance[].reaction` | ONE natural expression the audience reads with the sound off, that comes from what is said, done, learned or realised, directed at the person, object or event it answers when there is one (eyes, brow, mouth and gaze together): contempt, a smug half-smile, offence, disgust, disbelief, fear, shock, bewilderment, wounded innocence, an irritated dismissive look. A frown or narrowed eyes is one option, not a requirement. If the face is simply holding the state of the previous cut, it may continue as it is; holding needs no new `stimulus`. | `her brows pull together and her eyes stay hard on the other woman` |
| `performance[].shift` | What the emotion changes from and to. | `smug scorn turns into a shout when the lie is questioned` |

How to choose what to write (this replaces any habit of one setting per scene — see contract §2): purpose of the line → who hears it (one person, a room, someone who
must not overhear) → the character's own range with this listener → what was just said → where the line sits in the scene. Then say it as a voice director would:

| Situation | A direction that fits it |
| --- | --- |
| dominant speaker mocks a subordinate | `scornful and smug, fast and flowing, hard hit on ‘idiot’; then loud, forceful and commanding` |
| the subordinate does not understand | `confused and naive, one beat of hesitation before speaking, low and flat, pitch rising at the end of the question` |
| a lie is exposed and the speaker bluffs | `opening bossy at normal volume, turning to a sudden full-voice shout on ‘dare’, rising and gruff, ‘dare’ dragged out and leaned on` |
| a boundary is set against an order | `strong rebutting tone, loud, forceful and firm, short decisive pauses between sentences, heavy emphasis on ‘house staff’ and ‘not’` |
| a casual question | `moderate, level, no push, light rise on the last word` |
| a daydream said aloud | `self-assured and dreamy, rhythm loosening with small pauses, pitch climbing as the picture grows, weight on ‘fashion designer’` |
| false sympathy in a private room | `low and warm so that the sting lands, a short pause before ‘sister’, falling on the last word` |

These rows are kinds of direction, not text to copy. A quiet row always says what the quiet does; a loud row is there because the purpose and the room ask for it.

Rules the gates enforce, and the reasons:

- **No default register.** Neither low / soft / slow / calm nor loud / fast / hitting back is the setting of a line or a scene. A quiet, slow or calm direction states what it is doing
  (confused and defensive, a threat, false sympathy, a verdict, a confidence, so that she has to lean in …); a loud or shouted direction is legitimate whenever purpose and audience
  call for it. A reply is not always a counter-attack. A multi-speaker segment may not be one quiet register, and consecutive turns by different speakers differ audibly in force,
  rhythm, pitch or attack. Voice and body say the same thing: a smug line has a smug face, a confused line a confused face.
- **Antagonists are aggravating, not soft.** Hostile intent is written as an act and as a readable face (smugness, contempt, entitlement, enjoyment of the other's discomfort, a
  patronizing look). A calm antagonist reads as dominance, cruelty or control and says so in the act. Refused in `performance` unless the script says it: *small / thin / slight /
  faint / tiny / polite smile · slight glance · slight brow movement · quietly says / watches · calmly watches · almost gentle / bored · barely reacts · mild unease / concern*.
- **Each character differs per person** — take it from the character's own `Voice` / `Pressure` / `Countered` / `Falls` fields (they reach the planner as the character's
  `behavior` in `omni-input.json`; they are never compiled). One person is met with disgust, another with a wound, another with a held answer, another with confusion. Do not give a
  character a fixed setting, and do not make every villain the same: control and false care, petty performed injury, paternal gravity that rules before it asks, procedure as cover
  are different acts with different voices.
- **Body-strain lists are not acting.** Jaw clench / lock / clamp, nostril flare, lip tremble / press, held breath, "breath catches", white fingertips, a muscle jumping, repeated
  swallowing or tremor: at most one such detail per segment, only when the script's own beat says it, never repeated across cuts, never in place of a readable expression (the gate
  counts them across `action` and every `performance` stage). From `omni-prompt/4` the list also covers gritted / bared teeth, ragged or heavy breathing and bulging eyes.
- **A face holds, then changes for a reason (`omni-prompt/4`).** A strong expression is one expression (eyes + brow + mouth + gaze), not a count of movements, and it stays strong:
  contempt, smugness, rage, defiance, fear and a lost position are played in full. It continues across cuts while the situation is the same; it is raised, lowered or swapped only
  when the entry's `stimulus` names what happened since the previous cut (someone attacks or answers back, backs or imposes power, a position is exposed or lost, new
  information or an action, the character realises something). Gate `performance` refuses what code can verify: *deepens / hardens / sharpens / narrows further / fades / eases …* with no new `stimulus` (holding the same expression in the next cut is valid and never flagged); three or more expression changes (`then …`, `turns into …`) in one entry; eyes wide and narrowed with no change
  between them. It does not count expressions, does not require a frown, and cannot judge whether a cause is a good one: that stays with this page and the render.
- **A listener's reaction is a face plus a response**, shown with the same weight as the speaker: stares back, looks the speaker up and down, turns to recruit someone, goes blank.
  A reaction cut must not hide who is speaking: only the named speaker speaks, and the listener's mouth stays shut.
- **Pressure → reaction → escalation.** The antagonist acts, the target visibly takes it, the antagonist registers that and presses, holds, or withdraws with satisfaction. Reversals
  change body and voice together (smug → disbelief → loss of control; pressed → control returns → the voice firms).
- **Rhythm follows the act.** Accusation and rebuttal run connected; a boundary or a ruling separates its sentences with short decisive pauses; a savouring pause sits before a sting;
  confusion hesitates before it speaks. A pause is named only where the act needs it and is short. The seed gives each line `words ÷ 2.6 + 0.3` seconds with no slack, so slow
  readings and long gaps push the line out of its cut.

`dialogueDelivery` (by beat number) and `dialogueIntent` are compiled as `<speech act>; voice <direction>` after the speaker. Never put the line itself in the plan.
`tools/audit-wardrobe-voice.mjs` reports the audible dimensions of every delivery; `tools/compare-prompt-baselines.mjs` proves that a performance-only pass changed no
reference, no dialogue, no timeline range, no final hold.

### Legacy builders (`omni-prompt/1`, `/2` and `/3`, jobs that already exist)

A job pinned to v1 keeps the earlier global PERFORMANCE text and a delivery that needs three facets; v2 keeps PERFORMANCE A; v3 keeps revision 1 of the contract (global text with
"rebuttals are forceful" and "fast connected phrases and short decisive pauses", quiet register only for a short list of acts). They compile byte for byte as before and are not
edited. For any new script pin `omni-prompt/4`. The earlier guidance (amplify "jaw and mouth tension, breath" and a menu of body channels, "Elena gets colder rather than louder",
antagonist calm "never soft" without any voice rule) is removed from this page because it produced low, soft, slow delivery and tension tics in renders.

## Source fidelity: what the plan keeps from the script

Authors write ranges of one script in parallel, so everything that more than one range depends on is recorded once, before the work is divided, in
`source/scene-notes.json` (optional; `tools/scene-notes.mjs` validates it and the author tools print each note on every segment it touches). The lead does not start from nothing:
code reads the script and prepares the notes it can find from the script's own words (marked `[auto]`: a danger named in several beats stays active from the first to the last of them, the positions and
sides the script states, a Writer sentence about the camera) and lists the **open decisions** it cannot settle - a hold that is lost in one beat and kept in another, a structure that gives way with
no word on which way or onto whom - in `planning/SCENE-NOTES-REPORT.md`, written by every skeleton build. A lead note over the same beats that carries a `decision` settles it; nothing else does. A
decision that changes an action, a position or a result belongs to the Owner: the lead reports it and does not choose; until it is settled the authors keep to the beat of their cut and write what they did in the cut's `note`. Notes have six
kinds: `geometry` (who stands where, which way something moves, falls or opens, who acts on whom), `hazard` (a danger that stays active over named beats),
`state` (an injury, an object in a hand, a door open or shut that must hold across segments), `contradiction` (two beats of the script disagree; the note
carries both quotes and a decision), `conversion` (the converted script dropped or changed something the original has) and `camera-placement` (a sentence
that says where the camera is). There is no content gate: code cannot tell which side a person stands on. Quotes are checked against the script, nothing else.

- A sentence about the camera ("The camera shows only X's back") fixes where the camera stands in that cut. It does not turn anyone's body away and adds no movement.
- A bare sound beat ("THUD!", "SLAP!") is the sound of the action beside it, before or after: the script does not say which. Write it as `sfx` of that action. It adds no impact,
  fall or object of its own, and it never replaces the action that makes the sound: the push, the throw or the tip is shown, and its consequence follows it.
- Keep who acts on whom, which way it goes, where each person stands and what is in their hands, as the script gives them. A person's act is not swapped for its consequence.
- When two beats disagree (the envelope leaves her hand in one, she still holds it in the next), write no movement that joins them. Use the decision in the scene notes and say in the
  cut's `note` which one you used. With no decision, keep to the beat of your cut and report the disagreement; do not settle it silently.
- A conversion note records a difference found by reading the original and the converted script side by side. Production cannot restore an action that is missing from the script it
  is given, in any language: compare the two versions before the pipeline starts (that step belongs to the preparation of the input, not to the planner).

- Omni skeleton: a new film may set `"skeleton": { "cueSeconds": 0 }` in `source/prompt-builder.json` before the cut skeleton is built. A bare sound then shares the cut of the actions on both
  sides of it, a shot call or transition marker ("WIDE SHOT", "BACK TO PRESENT.") opens the cut of what it frames, and no segment boundary falls between a sound and the action before it.
  Without the setting the skeleton is exactly what earlier films were built with. Changing it after the plan is written changes the cut skeleton and the segment ids.

## Where people are, cut by cut: seats, sides and targets

Every cut of a segment is a hard cut, and the model renders it from that cut's own text. The position lock (`scripts/continuity.mjs`, `input.positionLock`) chains one SEGMENT to the next (the closing state becomes the next opening) and holds nothing between the cuts of ONE segment. Inside a segment only your words say who sits where and who points at what. The rules below come from the render test of segment E01-112 (two people in a sedan, 2026-10-18): each fault was proved to be a fault of the prompt, not of the model, by changing the text and rendering again.

1. **The camera position is never a seat or a person's place.** `cameraPosition` says where the CAMERA stands against a fixed object (on the dashboard, at the windscreen, in the corner of the room, across the table). It never uses a word for a place a person can occupy ("from the rear seat", "from the front passenger seat", "from the head of the table"): the model read "camera from the rear seat(s)" as the character sitting in the rear seat in one cut and in the front seat in the next. Write "on the dashboard, looking back at the two front seats" and put the people in `composition` and `action`. The author check (`build-full-video-prompts --check`) prints a WARNING, which is not a gate, when a `cameraPosition` puts the camera in a seat.
2. **A scene with fixed places (a car, a table, a bench, a bed): EVERY cut names, for each person, the place, the side of the frame and one fixed object that anchors it, and says the places did not change.** Example for a sedan: "@CHAR-OLIVIA in the front passenger seat on the left of the frame, @CHAR-ROBERT in the driver seat on the right of the frame behind the steering wheel, the rear seats empty, the same seats as in the shot before". A cut with no side word was rendered with the two people swapped left and right. The side is the side for THIS cut's camera: after a reverse angle it is the other way round, so write it again. The same fact goes into `blocking` and `endState` ("both stay in the front seats for the whole exchange").
3. **Pointing, handing over, looking at: one target, and it can be seen.** The target is in the frame (named in `composition`) or the cut says what the gesture reaches ("through the side window at the two pedestrians on the pavement"). The hand and the eyes stay on it for the whole line. A second, opposite direction in the same cut is never written ("turns her face to the person beside her" next to "points at the pavement"): in E01-112 that, with a `dialogueIntent` of "calling the person next to her" and two pedestrians who were not in the frame, made the finger point at the driver. The `dialogueIntent` of the line aims at the same target as the gesture; the other person only turns the head to follow it ("looks where she points") and gets a `performance` entry of their own. When the finger could be read as aimed at somebody in the frame, say what it points away from ("pointing away from the man at the wheel").
4. **Before you hand in a cut in a fixed-place scene, read it alone, without the cuts around it.** Could a reader tell, from this cut only, who sits where, on which side of the frame and what the finger or the eyes are on? If not, the model will choose.

## Sides, behind and reverse: which side the camera stands on, what lies behind a person, which way is left

Found in the render of prompt 7 (E01-07, "The Dishwasher with the Million-Dollar Taste", 2026-10-31). Cut 1 is shot from the dining-room side of the pass: Miles stands on the kitchen side and looks out through the pass window at Graham. Cut 2 was written as a close-up of Miles with the glowing dining room "behind him", the camera "on the kitchen side" and Dane "out of the frame to the right". The model drew what the words said: Miles with his back to the dining room, outside the kitchen, and a room that did not match cut 1. Every one of those words was a landmark pulled from the scene's vocabulary, not from where people stand and look. The rules below are the missing geometry. They cost no new field: they are about what `cameraPosition`, `composition`, `focus` and `eyeline` already say.

1. **The camera is named by the side it stands on and what it looks toward.** "On the dining-room side of the pass, looking through the pass window into the kitchen." Write the side with the same words the staging sheet and `blocking` use for people ("the kitchen side of the pass"), so a reader can compare the two. A camera that shows a person's face is in front of that person: if the person looks at someone across a divider, the camera that shows their face is on the other side of the divider, not on their own.
2. **Behind a face is the side the person is NOT looking at.** A face shot shows, behind a person, what lies opposite to where they look. A person on the kitchen side who looks at someone on the dining-room side has the kitchen behind them in a shot of their face. Put the dining room behind them only in a shot over their shoulder or from behind (and then say whose shoulder, see "Who is in the frame"). When you are not sure what lies behind a person, name a fixture of THEIR OWN side ("the steel shelves and hanging pots of the line") and never a room across the divider.
3. **A reverse angle swaps left and right and changes the background.** When the camera crosses a divider (the pass, a counter, a table, a door, a car window) between two cuts, everything that was on the left of the frame is now on the right. Write the sides again for the new cut from the new camera, never copy the line of the cut before; a person who is out of the frame is placed on the side that follows from the new camera.
4. **Left and right have ONE owner each.** In a cut (`cameraPosition`, `composition`) left and right mean the left and right of the FRAME of that cut. In `blocking`, `startState`, `endState`, the staging sheet and the notes they never appear against a person ("one step to the right of @CHAR-X" has no owner and was read both ways): use "beside", "next to", "a step nearer the pass window", or a fixed object.
5. **One description of the opening.** `blocking` and `startState` both describe the opening moment and both are printed. Write them for the SAME moment (the first frame of the first cut): the same people, the same facing. Somebody who ARRIVES in the segment is in neither; the first cut's action brings them in.
6. **Every cut names what is visible behind its subject, once, and it must be true from that camera.** Do not repeat a landmark in every cut because the set is "one connected space": the reference image shows the whole space, the cut says which part of it is in the picture.

Code check (`scripts/viewgeometry.mjs`, called from `gates.mjs`, pinned by `source/view-geometry.json`): (a) a close shot of one person's face that puts, behind them, the zone they are looking into (the zone of the person their `eyeline` is on, taken from the "on the X side of the Y" words of `blocking` / `startState` / `endState`) fails; (b) two consecutive cuts shot from opposite sides of the same divider that give a character the same side of the frame fail. Both stay silent when a fact is missing (no side words, no eyeline target, a person who is named on two sides): the rest is the author's check. Before you hand in a cut ask: where is the camera, which way does the subject look, so what is behind them, and what is on the left of the frame?


## Who is in the frame, cut by cut (frame cast)

A reference character who is in the picture of a cut must be written in that cut. Found in the renders of the over-the-shoulder and profile shots (2026-10-19): the listener whose shoulder, back of the head or profile fills one side of the frame was left out of the prompt, or was named in the composition only, and the model gave that body another face. On a run pinned with `source/frame-cast.json` (`input.frameCast: 1`, the production template ships it on) the gate `performance` checks the three rules below. They change no prompt text and no cut skeleton.

1. **In the frame means listed.** Anyone who has a reference and is visible in the cut at all (a shoulder, the back of a head, a profile, a blurred figure at the edge or in the background, a raised hand) goes into that cut's `characters` and gets a `performance` entry. The entry is how the prompt names them (`- @CHAR-X — …`) and how they get the mouth rule. When only a shoulder, a back, a profile or a blur is seen, mark the entry `partial: true`: it then needs one visible reaction or response (a head that dips, shoulders that tighten, a hand that closes), not a full chain and not a readable face. A person who is NOT in the picture is never named in the picture text (`composition`, `cameraPosition`, `focus`, and an `action` sentence that puts them behind, soft or at a body part) unless that same sentence says so: "…her eyes on @CHAR-X off frame", "@CHAR-X out of the frame to the right". A look or a line that is only aimed at someone ("her eyes on @CHAR-X") is not a claim that they are in the frame.
2. **An over-the-shoulder framing says whose shoulder.** With OTS, "over-the-shoulder", a dirty single, a shoulder in the foreground or the back of a head in the picture, every other character of the segment is either listed in the cut or named in it (with "off frame" when they are not in the picture). The gate fails a cut that has such a framing while a character of the segment is neither listed nor named; a visible incidental role in `incidentals` is the other legitimate owner of the shoulder.
3. **Two or more people listed: each one has a place.** With two or more characters in `characters`, `cameraPosition`, `composition` or `action` names every one of them by tag, with where each is in the frame (left / right, foreground / background). A group shot names each person; "the three neighbours" is not a place for three references.

Measured on the 1158 cuts of Đường Chỉ Đỏ (564 segments, written before the rule): rule 1 flags 85 cuts (nearly all are a person soft at an edge, a shoulder or a raised hand named in the composition and missing from `characters`), rule 2 flags none there (rule 1 caught those cuts first; it is the backstop for a person who is named nowhere), rule 3 flags 1 cut; 77 of 564 segments would need an edit. The text of a finished film is not touched.

4. **An over-the-shoulder framing names the owner of the shoulder in the camera position** (on a run pinned with `source/ots-identity.json`; render of 2026-11-06). The gate used to fire only on the literal words "over-the-shoulder" or "back of the head", so "behind X's shoulder" and "X's shoulder dark in the foreground" passed, and the model put an unknown man in a dark suit in the foreground. Now any cut whose picture text has a character's shoulder or the back of a head in the foreground must say, in `cameraPosition`, "over-the-shoulder shot over @CHAR-X's shoulder" for a character listed in that cut with `partial: true`; the compiler adds a "Foreground figure" line (the foreground person is that character, the same person as the reference, in that reference's outfit, nobody else in the foreground). Do not call the foreground figure dark or a silhouette.

## Props that stay in place (runs pinned with `source/prop-persistence.json`)

A prop that lies or stands in one place for a whole scene (a gown on the floor, a letter on a table) is pinned by the lead at STAGING: `{ "id": "PROP-X", "scenes": ["EP01-S1"], "fromBeat"?, "toBeat"? }`. Each segment is one generation and only the cuts that list a prop attach its reference, so a prop named in a few cuts disappears from every other cut (render of 2026-11-06: the ruined gown was in 4 of 109 cuts and then gone). For a pinned prop the gate `performance` requires: every segment of the scene that frames the room lists it in `props` of at least one cut; every wide or medium cut, and every cut whose composition names the rug, floor or ground, lists it and names it with its place in the frame; `startState` / `endState` keep it. A close face, and a segment of close faces only, owes nothing; the camera direction ("looking up the rug") is not a floor in the frame. A framing that truly leaves it out says so in its own sentence ("@PROP-X out of the frame"). End the range with `toBeat` when someone picks it up or moves it.

## People who stand together (runs pinned with `source/scene-presence.json`)

The lead pins, at STAGING, every group of two or more characters who stay side by side for a scene or a beat range: `{ "who": ["CHAR-GENERAL", "CHAR-SIENNA"], "scenes": ["EP01-S1"], "fromBeat"?, "toBeat"? }` (end the range when one of them leaves). Each segment is one generation and only the characters listed in a cut get a reference image, so when the authors listed only whoever a cut was about the pair came apart (render of 2026-11-06, The Ruined Engagement Gown: Sienna standing beside the General in 11 segments, the General absent from the segments that were Sienna's, Sienna absent from 21 of the 32). The gate `performance` requires, for a pinned group:
1. a segment that lists any member in a cut lists every member in some cut, and names every member by tag in `startState` and `endState` - the position lock can then copy the full closing image into the next opening;
2. every wide or medium cut that lists one member lists the others, each placed in the composition by tag ("@CHAR-GENERAL at the left, @CHAR-SIENNA beside her toward the sofa wall"), unless the sentence that names a missing member says they are out of the frame;
3. close faces and inserts owe nothing; a segment that lists nobody of the group owes nothing.
A member who is only partly in the frame is listed with `partial: true` and one visible reaction. Never name a pinned member by function ("the woman at her side") to avoid the tag: list them in a cut.

## Everyone in the room stays in the picture (runs pinned with `source/cast-continuity.json`; the template pins it, no list to fill in)

Each cut is a new picture and each segment is generated alone: a person a cut does not name is drawn as gone, and the background behind the people it does name comes out empty. Found in a render (the Bennett dinner, segment 9): the first shot listed six people at the table; the third was "a medium of Nora and Frank, the laid table running away behind them", and the render drew the far end of the table empty, with a different woman in Nora's place.

The cast of a segment is read from your plan: the people named by tag in `startState`, and the people a cut at or before this one lists in `characters`. A person who first appears in a later cut (an entrance, not in `startState`) is not owed to the earlier cuts.
1. A wide or medium cut that lists some of the cast lists the rest too, each with a performance entry (`partial: true` when only part of them is seen: a shoulder, the back of a head, a blurred figure) and a place in the composition by tag ("@CHAR-GRANT soft at the far end of the table, @CHAR-AUDREY beside him");
2. or the sentence that names a missing person says they are out of the frame ("@CHAR-GRANT and @CHAR-AUDREY are out of the frame at the far end"). Say it only when the camera really points away from them: a camera that looks across the table toward where they stand shows them.
3. Close faces, inserts and cuts that list nobody (an establishing view, an empty room) owe nothing.
Never describe the space behind the people you do show as empty ("the table running away behind them") when others stand there: name them, or choose a framing that leaves them out of the frame and say so.

## Scene direction: turns, set-ups and what each cut is for (runs pinned with `source/scene-direction.json`; the template pins it)

Found in the audit of 2026-11-07 (`docs/dao-dien-hinh-audit-thiet-ke-2026-11-07.md`): the design block was sentences nothing read; a cut had no field for what it is for or why it ends; every cut wrote its own camera position (0.64 to 0.73 distinct positions per cut on delivered films), so one place came out as two pictures; half of the cuts that carry a line held only the speaker, so the camera followed whoever talked instead of what the scene was doing; and the gates that asked for the word "because" produced sentences written to pass. None of this says the new form renders better: no render has been compared yet.

**The lead, at STAGING**, adds to the design block of each scene (`source/scene-staging.json`, sheet of beat 1):
- `turns`: the beats where the scene changes, `{ beat, change: information | emotion | power | relationship, what }`. A scene where nothing changes has an empty list, and that is worth a second look at why it is there.
- `axis` (when the sheet places two or more people): the line between the two main subjects and the side the camera stays on.
- `setups`: the few camera positions the scene needs, each written once: `{ id, shows, position, behind }`. `position` says where the camera stands and what it looks toward, against fixed objects; those words are printed in every prompt that uses it, so they follow the rules of a prompt (no names, no digits, no person's seat). `behind` is what is truly behind the subject from there. A person named in a `position` must be listed in every cut that uses it, so name people only where the framing needs it (an over-the-shoulder).
- `strategy`: what the scene leans on (wide frames, faces, details) and why. `end`: the image it ends on.
With these, the free sentence `camera` is no longer required. There is no target number of set-ups.

**The author, at PLANS**, for each cut:
- `purpose`: what this cut does for the viewer: what they learn, whose cost they see, what is set up for the next cut. Decide this before size and lens. If you cannot say it, the cut has no reason to be different from the one before.
- `setup`: the set-up it is shot from; the compiler prints its position word for word, so do not write `cameraPosition` beside it. `setup: 'new'` with your own `cameraPosition` is a free choice when the beat asks for a picture no set-up gives. Coming back to a set-up is how a room stays readable, and a new position reads as "something changed".
- `turn`: the beat of a turn this cut lets the viewer see. It may be the line itself or the face that takes it. Every turn of the scene is served by at least one cut.
- `cutReason` (every cut but the last of a segment): why the picture changes: the line ended, a reaction, a reveal, an action or a look that carries over. The boundary of a segment is set by the skeleton, so the last cut owes none.

Do not follow the speaker by reflex. The rule is only that the speaker is in the frame as a line starts. A frame that holds both people, a line that runs on over the person it hits, and a long take that stays on one face through someone else's speech are all open, and each says something different about who the moment belongs to.

Code checks the form only (the set-up exists, the position has one source, a purpose is written, a turn is in the design). It reads no meaning and counts no angles, sizes or moves. These fields are never printed into a prompt. With the pin, rules 1 and 2 of "The camera is a written choice" and the repeated-reason check are off.

## Scene design: what the plan carries out (runs pinned with `source/direction.json`)

The lead writes ONE short `design` block per scene at the STAGING step (`source/scene-staging.json`, on the sheet of beat 1); `_show-full` prints it, with the location's fixed layout (near / far / left / right / centre / zone, anchors, its single lighting state), above the first segment of the scene. The block says, in sentences: what the audience must understand, feel and wait for (`audience`); which detail, action or reaction must be seen, and in what order it is revealed (`reveal`); how distance, place and movement show the relation and its turn (`space`); the framing, camera and cutting strategy and what each choice is for (`camera`, including "fixed because…"); the light of the scene in this space (`light`: where it comes from, which side of a face it lights, what is darker, how a person separates from the background, whether it matches the location image). For a dance or a performance, `tempo` gives the visible rhythm the editor will match the music to.

- The block is purpose. What executes it are the fields the gates and the position lock read: the STAGING `positions`, `blocking`, `startState`, `endState`, each cut's `characters`, `composition`, `action`, `camera`, `lighting`. They must agree with the block; the block never moves a person by itself.
- The block chooses arrangement, distance, framing, camera and the physical acting that shows an event the script has. It adds no event, line, character or result.
- Keep what already works: a cut whose choice the block does not touch stays as it is. Do not add moves or angles a scene does not need.
- A cut that has to go against the block (a gate, a skeleton cut that cannot hold the planned framing, the script) says so in its `note`, with the reason; the data stays consistent with what the cut does.
- The block is never printed into a prompt: the prompt carries only the decisions, through the cut fields.

**Depth is a distance, not a blur.** `composition` says who is nearer the camera and who is further (in front of / behind / at the far end of the room), not only left and right. A soft background is a choice for a shot that must isolate a face, never a default sentence: when the room, a second person or a landmark matters to the moment, keep it readable. Do not manufacture depth with foreground objects, a blurred backdrop, rim light or camera moves.

**Light follows its source.** The `lighting` of a cut names the source the scene's `light` sets (a window, a lamp, the screen, the street) and where it falls on the person in this camera direction. When the camera turns, the source stays where it is in the room, so the lit side of a face can change from cut to cut; the cuts do not all need the same light and shadow pattern. When the scene's time differs from the location image's lighting state, the block says so (`light`), and every cut writes the scene's light, not the image's.

## Rhythm

**When a line starts** (pin `source/beat-timing.json`, stage TIMING, skill `beattiming.mjs`; contract `docs/audit-2026-11-10-omni-seedance/HOP-DONG-NHIP-THOAI.md`; on a scene the pin covers it REPLACES the speech-fusion paragraph below). Audit 2026-11-10: the name match fused "Claire raises her badge… Ethan comes out… " with "Claire." and gave the whole chain 2.5 s, so the refusal at the gate, her turning away and the call were one far wide; "A while later Margaret walks in" was spoken over the signature before it. Now the director of the scene decides, before the skeleton, how long each action beat lasts on screen and how each line sits against the action beside it: with it, a number of seconds into it (the line belongs to the last part of a chain of actions, or an action cuts into the line), or after it with a pause that means something. The engine builds the cuts from that (`lineStarts` per cut: the line belongs to the cut that holds its start, also a later part of a run). The plan does not move a line: it writes the body so it is at that point when the line comes, and a line that waits (starts after 0 s in its cut) carries `lineCue`, the visible or audible thing it waits for, printed beside the line with its second ("[from 6.5s, as she arrives beside the desk]"). A split keeps every line in the part that holds its start. Two locked cuts on the same set-up may be one take: `sameTake: true` on the second (the CAMERA block then says a block may continue the shot). The opening state is the first frame of cut 1 (a wide or medium cut 1 shows where the opening puts each person). Neither "every line with its action" nor "every line after its action" is a rule; the scene decides. Not render-tested.

**Action and line together** (gate `action-with-line`, pin `source/speech-fusion.json`): a cut that claims an action beat and the line right after it (`beats: [a, a+1]`, the action names the speaker) plays both at once, because the Writer put the gesture and the words in one block. Write the gesture inside that cut's `action`, in the cut that owns the beats (the first cut of a run), as something the speaker does as the line begins and while it runs (the arm comes up as the first words are spoken, the finger points on the accusation); never a silent gesture first and the speech after it, never the first word delayed behind a held pose. The `Dialogue:` line of the same cut carries the words and `dialogueDelivery` directs how they sound; `action` carries only what the body and the camera do. When the unit is a run of `continues` cuts, the speech runs across them: the later cuts carry on the gesture or cover the listener, in the same place and moment, and add no word and no new event. Keep the gesture of the script and do not invent a different one.

A locked skeleton cut can be divided (`split: true` parts, same beats and seconds; pin `source/cut-split.json`, on in the template): open a line on its speaker, then cut to the listener or an insert while it runs on (`continues: true`), or give each speaker of a quick exchange their own cut. See the author brief for the exact rules.

Aim for: action → reaction → counter-action → revelation / dialogue → reaction → new state.

- 2–5s per cut, around 3 is the pulse (a run pinned with `source/cut-length.json`, on in the template: a cut may be as long as the content of the segment, up to 9s, so a beat of 6–8s is ONE cut unless you divide it; use the length when the shot is one continuous thing to watch, a walk, a push in, a held look, and divide it when the scene needs another picture). Do not lengthen a cut to use up the segment; end the segment instead. There is no limit on the number of cuts of a segment: a cut is worth having when it shows something the cut before did not, and each part of a divided cut is at least 1.2s.
- A speech too long for one cut runs over several consecutive cuts (`continues: true`, same `beats`; the seed already lays them out). Cover it like a scene, not a loop: medium → close-up → the listener's reaction → an insert of the object, hand or document the moment turns on → back to the speaker. Cutaways stay in the same location and moment and add no person, prop, event or word. The line is spoken once and carried across the cuts of its run (the compiler adds the continuation instruction). Cover it so the speaker is never mistaken: keep the speaker on screen, or cut to the listener whose face is the reaction while the voice continues; only the named speaker speaks.
- A line of dialogue gets its own cut when it carries the scene; cut to the listener after a heavy line.
- A line is delivered inside its cut: the seed budgets `words ÷ 2.6 + 0.3` s, so do not ask for slow, drawn-out or heavily paused delivery unless the act needs it and the cut has room; a delivery that runs past its cut lands on the next shot's face.
- One camera move per cut (`camera` is a single enum value). Choose fixed or a move by what the cut has to do: fixed when the performance or the arrangement carries the beat, a move when it shows something the viewer must follow (a person crossing to someone, a reveal, a closing distance). Neither is the default. On a run pinned with `source/camera-motion.json` (on in the template) the choice is written down: see "The camera is a written choice" below. The speed of a move belongs to the cut (with `source/direction.json` a `push-in` prints as "push in", not "slow push in").
- Every segment closes with a natural end hold of about one second (`endHold: { seconds: 1 }` on the LAST cut only; the seed adds it). Omni content is capped at 9s per segment and the generated video at 10s: duration = natural content + that hold. 9s is a ceiling, not a target. Never slow speech, stretch a reaction, add a gesture or a camera move to fill time.
- `endHold` may also name the state that is held: `{ seconds ≤ 1.5, state: "the folder resting between them as their eyes stay locked" }`.
  It names a held *state*. It never contains a verb of change, speech, a reaction beat or a camera move.
- Segment boundaries inside one scene are edit points: end on the image the next segment opens from, and write `endState` / `startState` to match.
- A segment that opens a scene (its first cut claims beat 1 of the scene) or opens after a jump in time or place does not continue the segment before it. Its `startState` and `blocking` describe the place it opens in: the scene's own location, the people there and the moment, as the screenplay sets it. The `endState` of the segment before belongs to another place; do not copy it, and do not carry its room, light or people over. A cut-from-black opening says it is black first and then what the scene opens on.

## External audio: internal voice, narration, and voices that are heard but not seen

A `voice` beat (internal voice / narration), a voice-over, and any phone / speakerphone / off-screen / incidental speaker who is **not visible
in the segment** are part of the story's timing but not of the prompt: Omni lip-syncs any text it is given and handles a speaker who is not in
the picture badly. Their text goes to `voice-overlay.xlsx` and is laid over the video later. Write the **visible** moment only — what the
visible character's face, eyes, breath and body do while the audio runs: they hear it, stop, hesitate, look toward the phone, tighten their
grip. Prefer a visual state or action ("Elena hears the voice through the phone and stops before touching the door handle") over anything that
reports the speech.

- Never quote the audio, and never restate it in other words ("Mara warns her not to open the door" is the same speech): the
  `external-audio-routing` gate fails on verbatim text and on any five-word run of it, and the wording of a paraphrase is a real-model risk
  the gate cannot see.
- Do not list, show, imply or describe the speaker of an external voice (no face, hands, silhouette or reflection). To show them, they must be
  visible in the segment — then the line is spoken on screen and leaves the overlay.
- The compiler adds the mouth rules for every visible character itself; an on-screen character with no written dialogue does not speak and does
  not silently mouth words, but breathing, swallowing and involuntary facial movement stay allowed.
- If a segment's only sound is external, AUDIO says `No generated dialogue.`

`music` stays empty: Omni prompts carry no background music. `soundscape` is diegetic ambience only.

## Keyframes

Optional. If a storyboard frame exists for a cut, set `cut.keyframe` to its path. It is attached as a composition
reference only; the character references still carry identity.

## The camera is a written choice (runs pinned with `source/camera-motion.json`; the template pins it, no list to fill in)

On a run also pinned with `source/scene-direction.json`, rules 1 and 2 below and the repeated-reason check are off: every cut states its `purpose` instead (see "Scene direction"). Rules 3 and 4 stay.

The camera exists to tell the story: where the viewer stands, how close, and whether the frame moves decide what they understand and feel at that moment (who has the power in the room, what a person cannot bear to look at, what they cannot see). It is never there to add variety. The audit of 2026-11-05 took out the anchors that made every cut static; the next film still came out 452 static of 476 cuts with no sign that anyone had chosen. The gate `performance` asks only that the choice is made on the page. It counts no angles, sets no minimum of moves and no limit on how often a position comes back:
1. **A segment whose cuts are all fixed** (camera `static` and stability `stable`; a segment of two or more cuts, or one cut of 4s or more) moves the camera in at least one cut, or says in the `note` of a cut, in one sentence with the word "because", why it stays fixed ("fixed because the performance carries it and a move would be for its own sake"). A handheld stability counts as a move.
2. **A segment of three or more cuts that are all one shot size** changes the size where the beat changes, or says "same size because ..." in a cut note (a table that is the one space, three closes that keep the viewer inside one face).
3. **A cut set to `static` does not describe the camera following, panning, pushing, pulling or drifting** in its action, eyeline, composition or focus: either set the move or take the words out.

No quota is counted: a scene fixed on purpose passes with its reason, and a reason that is true to the scene is what is asked. The same sentence cannot serve a third segment: write what in THIS scene keeps the camera fixed. What does not pass is a fixed camera nobody chose.
4. **A move says what it does** (same pin): a cut whose `camera` is not `static` carries `cameraMove`, one sentence of eight words or more with a start and an end ("starts on ... and closes to ...", "starts behind her and follows to ..."). The compiler prints it after the move name: "Camera movement: Push in — starts on a medium of both at the table and closes to her eyes as the line lands". Found in the Bennett test of 2026-11-07: the prompts had push ins and pull outs, the render showed no difference, because the move was two words.

**Angles are statements, so cover a scene with few and reuse them** (guidance, nothing counts it). A new camera position reads to the viewer as "something changed", and for this renderer every cut is a new picture, so the left and right, the background and who is where are re-drawn from the words each time. Choose the set-ups of a scene once, from its geometry and from whose scene it is: the master that shows the room and where everyone is, a single (or an over-the-shoulder) for each person whose face carries lines, an insert for the thing the moment turns on. Write each position once and use the same words every time the cut comes back to it; a conversation that returns to the same two singles is coverage, and it keeps the room readable. Leave the set-up only for a beat that needs it (a reveal, a shift of power, a person left alone, something the viewer must see) and say in the cut `note` what changed. A high, a low or a through-the-doorway angle is a choice with a meaning (smallness, threat, being watched), not a way to avoid repeating one. A move needs time to be seen: on a cut shorter than about 3s a push in or a pull out reads as a jolt, so keep it fixed.

Motives that are the scene's own, when you look for a move: **push in** on a realisation, a decision, a line that lands (the distance closes as the person's mind closes); **pull out** to leave someone alone in a room, to show the others who watch, to reveal what the person cannot see; **tracking** with a person who crosses to someone or away, so the viewer travels with the intent; **arc** round a confrontation or a refusal between two people who face each other; **pan / truck** to carry the eye from one person to the one who answers without a cut; **tilt** for a reveal of height or of what lies on the floor; **handheld** (stability) for panic, a fight, a chase, a body that cannot keep still; **wide** when the room or the group is the subject, **close** for the thought, **insert** for the thing the moment turns on. The `design.camera` of the scene says which of these the scene means and the cuts carry it out. A move is one per cut, its speed is the cut's own (say it in the action only when it matters), and a move never adds a person, a prop or an event.

## Inner life (runs pinned with `source/inner-life.json`; the template pins it)

Found in the render of the Bennett dinner (2026-11-06): only the one outburst of the script (segment 171) felt acted, the rest was flat. The plan described the outside of the acting (what just happened, what the face does in two seconds: 58% of the chains were "A gives way to B", 5% named a strong emotion) and never the inside. A person is quiet because they hold something back, or loud because of what came before; a clip generated alone has no "before", so the plan must put it in. The inside and the performance are one loop:
1. **Inner life -> performance.** `inner` per person per segment: `feeling` (what, at whom, why now; a noun phrase, since the prompt prints "carries ..."), `want` (to ...), `hides`, `level` 0 to 10, `to` { feeling, level }, `turn` when the level moves 3 or more. The performance entries of that person's cuts carry `level`: the first cut starts within 1 of `inner.level`, the last ends within 1 of `to.level`, a middle cut may peak. The chain `stimulus -> reaction -> shift -> response` is then the way THIS feeling shows at THIS level given what is hidden, not a stock face.
2. **Performance -> inner life.** What the segment ends on is what the next one opens with. When a segment continues the one before it (it does not open a scene, a jump in time or place, or a new look) the lock (`scripts/innerlock.mjs`) copies `to` into the next entry's `feeling` and `level`; the build prints how many opening states it carried and how many it replaced. An author who restarts a person at zero is overwritten.
3. **Scene arc.** The STAGING design block may carry `emotion`: who carries what into the scene, where it peaks (a beat), what it costs, how it settles. `_show-full` prints it; the levels of the segments follow it. A person who keeps one level over four or more segments of a scene says why ("steady because ..." in a note).
4. **What the code checks** is shape and chain, never a mood word: every acting person has an entry, the fields are real (a bare label such as "angry" is refused; `want` starts with "to"), levels are whole numbers 0 to 10, the cut levels start and end where the inner state does, a move of 3 or more levels names a `turn` that uses a word of the segment's beats. What the performance looks like is yours: restraint, an eruption, a held breath, are all right when the inner state says so.
5. **The prompt** carries one sentence per person in SCENE STATE: "Inner state of @CHAR-X: carries ..., wants to ..., hides .... Intensity 6, 8, 7 out of 10 across the shots, ending ...." Test `tools/inner-life-test.mjs`. Not render-verified.
