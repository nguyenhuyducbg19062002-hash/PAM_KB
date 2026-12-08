# Performance direction contract (shared by the Omni and Seedance adapters)

This page is the ONE statement of how acting is designed and carried from `characters.md` + `final script.md` to a Final Video Prompt. It is
copied byte for byte into both skills (`seedance-production/references/performance-direction.md` in the Omni repository and in the Seedance
repository) so each skill stays self-contained. Each adapter implements it in its own syntax; nothing below is a prompt template, and no prompt
text of one adapter is copied into the other.

Revision 2 (2026-10-10, voice direction). Why it exists: render-confirmed tests showed that a prompt which says **what the speaker does to the
listener**, **how the line sounds** and **what the face shows** gives clearly better acting and voice than a prompt that lists body tension or
defaults to low / soft / slow / "controlled". A voice direction written the way a voice director would brief an actor (below) was the best result
so far. Revision 2 states that voice direction as five audible parts, makes volume, pace and pitch depend on the situation instead of on a default,
and removes the rules of revision 1 that pushed every line to the same loud / fast / hitting-back setting. A face addendum to the same revision (same
pins, no new version) states how a face moves: one natural expression with a cause, held until the scene changes it (section "Faces: how a face moves").

## 1. What every spoken line carries

1. **Speech act** (the purpose): what the speaker uses the words to do to the listener. One verb phrase aimed at a person, not a mood.
   Examples: mock, taunt, accuse, press for a confession, rebut, refuse, command, cut off, dismiss, deflect, recruit, claim the moral ground,
   perform concern as a trap, stammer an excuse, bluff over a guilty conscience, ask in confusion, boast a dream. Source: the words, the line before
   it, the addressee, and the character's pressure behaviour (`Pressure` / `Countered` / `Falls` / `Voice` of `characters.md`, `Returns` for the
   act expected in that episode).
2. **Voice** (audible only), described the way a voice director briefs an actor, in five parts:

   | Part | What it says | Examples |
   |---|---|---|
   | **Attitude** | the colour of the act: how the speaker sounds to the listener | scornful and smug · strong rebutting tone · bossy and impatient · confused · bluffing to cover a guilty conscience · dreamy and self-assured · flat and submissive |
   | **Rhythm** | fast / slow, connected or broken, where the pauses are and how long | fast and flowing, no gaps · one beat of hesitation before speaking · short, decisive pauses between sentences · loosening, with small pauses ("like…") |
   | **Pitch** | where the voice rises or falls, and when it changes | rises at the end of the question · climbs as the question builds · flat and level · drops on the verdict · jumps up on 'dare' |
   | **Force** | volume and attack: whisper · low · moderate · firm · sharp · loud · shouted | low and flat, no push · moderate and level · loud, forceful and firm · sudden full-voice shout from the chest · hard clipped attack |
   | **Stress** | which words carry the weight, and how: hit hard · drawn out · bitten off | hard hit on 'idiot' · 'dare' dragged out and leaned on · heavy emphasis on 'house staff' and 'not' |

   Example of a finished direction: *strong rebutting tone; loud, forceful delivery; short, decisive pauses between sentences; heavy emphasis on
   ‘house staff’ and ‘not’.* The five parts are a way to describe, not a quota: a line states the parts that carry it (at least two audible ones),
   a one-word answer may need one clause, nothing is filled in to reach five. Nothing the ear cannot hear (no jaw, no tremor of the lip) belongs to
   the voice.
3. **Face** (visible, readable): ONE natural expression the audience can read with the sound off. It comes from what is said, done, learned or realised
   in the scene, is directed at the person, object or event it answers when there is one (a reaction to news, an event or the character's own realisation
   has no one to look at), and agrees with the voice and the act — contempt, a smug half-smile, offence, disgust, irritation, wounded innocence, fear, shock, disbelief, bewilderment. An
   expression is the eyes, brow, mouth and gaze working together, so "eyes narrowed, one corner of the mouth lifted, held on her" is a single
   expression, not three actions to count. A listener's reaction is also a face reaction plus what it does (stares back, looks the speaker up and
   down, turns to recruit someone). Strong emotion stays strong: contempt, smugness, rage, defiance, fear and a lost position are played at full
   force; this section removes effort and noise from the face, never intensity. A frown, narrowed eyes or a glare is one possible expression, not a
   required one.
4. **Turn** (the change): when the emotion or the voice changes inside a line, across a cut or between speakers, say what it changes from, to and
   when ("opening scornful at normal volume, turning to a full-voice shout on 'dare'").

### Faces: how a face moves (revision 2, face addendum, 2026-10-10)

Four different things are written about a face and none of them is counted as a muscle movement: the **emotional state** (angry, smug, stunned),
the **visible expression** that shows it (a frown, a smirk, a held stare), an **action** (turns the head, glances along the table, steps back) and a
**change** of state (smug, then alarmed when the position flips). The rules:

* **A state holds while the situation holds.** If nothing has changed, the expression from the previous shot simply continues; nothing new is added to
  prove the person is feeling it, and a continuing line (a speech across several cuts) never makes the listener's face stronger on its own.
* **A face changes only for a reason in the scene:** someone attacks or answers back; someone backs the speaker or imposes power; the person is
  exposed, loses position or sees the consequence; new information or an action arrives; the character realises something. Raising, lowering or swapping
  an expression names that reason.
  Strong changes with a reason are the point of the drama and are never refused.
* **No expression is stacked or chained for its own sake.** Several parts of one expression are fine. What is refused is a chain of unconnected faces in one
  shot and a contradiction inside one expression (eyes wide and narrowed with no change between them). Keeping the same expression across cuts is holding a
  state, which is valid and needs no new stimulus; only raising, lowering or swapping it needs a reason.
* **Muscle tics are not the reaction.** Jaw clench, grinding or gritted teeth, bared teeth, nostril flare, lip tremble or press, held or ragged breathing,
  white fingertips, a jumping muscle, repeated swallowing, bulging eyes: none is forbidden, each is valid when the script itself says it or the situation
  plainly causes it, at most one detail per segment and never repeated across cuts, never the default reaction and never in place of a readable expression.
* **The prompt states the performance, not a list of banned movements.** The global performance block says what a face does (one natural expression aimed
  at its cause, held until something changes it); it does not enumerate the tics to avoid.

## 2. Choosing the voice: from the situation, not from a default

No register is the default: not low, not loud, not fast, not slow, not hitting back. Decide each line in this order and write the result:

1. **Purpose** — what must this line achieve on the listener? (humiliate, shut down, get a confession, hide, win the room, plead, give in)
2. **Who hears it** — one person at arm's length, a room, someone across a space, someone who must not overhear. A line meant for a room is
   projected; a line meant for one person can be sharp without being raised; a line that must not carry is low.
3. **The speaker's own range** — the character's `Voice` data and how they play to this particular listener. The same person differs by listener.
4. **What just happened** — the previous line decides whether this one answers in kind, escalates, drops, or stays level to contrast.
5. **Where it sits in the scene** — a first provocation is rarely at full voice; the point where control breaks can be.

Everything below follows from that order:

* **Loud is legitimate.** A rebuttal, an accusation, a public provocation, a command that cuts the other person off, a cover-up shout, a refusal that
  draws a line may be raised, loud or shouted when purpose and audience call for it. "Natural", "grounded", "realistic" and "subtle" never remove a
  strong emotion the beat needs.
* **Quiet and calm are legitimate when they have a function**, and the direction states it: a confused, defensive or naive answer, a threat, false
  sympathy, a confidence, grief, a verdict delivered without effort, a character who must not be overheard. A quiet or calm delivery never appears as
  the filler of a line whose purpose has no reason for it.
* **Neither loud nor quiet is the setting of a scene.** In a segment with two or more speakers the speakers do not share one register, and
  consecutive turns by different speakers differ in at least one of force / rhythm / pitch / attack. The dominant speaker may be loud and fast while the
  person on the receiving end is small, hesitant and rising at the end of a question; later the roles can swap. Not every character shouts; not
  every character is calm; not every answer is a counter-attack — a reply may be a question, a stammer, a deflection, an agreement.
* **Rhythm follows the act**, not a house style. Accusation and rebuttal run connected; a ruling or a boundary-setting rebuttal separates its sentences
  with short decisive pauses; a savouring pause sits before a sting; confusion hesitates before it speaks; a daydream loosens. A pause is named only
  where the act needs it and is short — no ceremonial gaps. Delivery must fit its cut: the seed budgets `words ÷ 2.6 + 0.3` s per line (Omni), so a
  slow or heavily paused reading runs over its cut unless the act needs it and the cut has room.
* **Body-strain lists are not acting.** Jaw clench / lock / clamp / work, gritted or bared teeth, nostril flare, lip tremble / quiver / press, held or
  ragged breath, "breath catches", white fingertips, a muscle jumping, repeated swallowing, bulging eyes: do not use them as the reaction. One such detail
  may appear in a segment when the script itself says it or the scene plainly causes it, never as the default reaction of a listener, never repeated
  across cuts, never in place of a readable expression (see "Faces: how a face moves").
* **A character is not one setting.** The same character differs by person: disgust for one, a wound for another, a held answer for a third. Take the
  range from the character's own fields, not from a fixed per-character default.
* **A role is not the feeling of the moment.** Who presses and who is pressed is a fact of the story, not of each line: a protagonist can press someone, and
  an antagonist can beg, panic or lose. The direction of a line comes from what has just happened to the speaker and what the line does to the listener; the
  fixed role supplies only habit (a mask, a tactic). A field that describes how a character acts under pressure is not a statement of the role.
* **A line spoken under physical danger carries the danger.** When the beats around a line show a threat that is still present (a pursuer, a collapsing
  structure, a weapon), the voice is directed as spoken under it (rushed breath, clipped phrasing, a glance away between words), not as a calm exchange. Where
  the derived direction cannot know the threat, the plan supplies the line's own direction, and a brief for the authors must not forbid that.
* **A listener answers the person and what is asked, not a stock frown.** What a face shows when a line lands comes from three things: the relation between the two (a fixed
  antagonist, a stance of disgust, someone the listener cares for), what is asked (a plea, a call for help, a vow, a threat, a surrender, a charge) and the danger on screen. A plea or a
  vow from someone the listener cares for, spoken under threat, is received with alarm and attention; the same plea reaches a fixed antagonist as something weighed and left unanswered; a
  surrender is taken as owed by the one who forced it; a charge lands as a blow. The derivation follows this (`scene.hazards` of the input carries the danger); where it cannot know the
  moment, the plan writes the listener's own `performance`, which always wins, and a brief for the authors must not forbid that.

Calibration sample (an analysis of a successful render, kept as a model of the *kind* of direction, not as a template to copy): the dominating speaker
opens scornful and smug, fast and flowing, hard hit on 'idiot', then turns to a loud, forceful, commanding delivery; the person on the receiving end
hesitates one beat, answers low and flat, rising on the question, naive and defensive; the cover-up is a sudden full-voice shout, rising and bossy,
'dare' dragged out and leaned on; a rebuttal is loud, firm and hard, with short decisive pauses and heavy emphasis on 'house staff' and 'not'; a casual
question is moderate and level; a daydream is self-assured, loosening, with small pauses and the pitch climbing as the picture grows. No two of these lines share
the same force and rhythm, and every quiet one has its reason.

## 3. How the source reaches the prompt (both adapters)

| Step | What carries it |
|---|---|
| `characters.md` | Voice, Pressure, Countered, Falls, Mask, Breaks when / Returns. Read by the parser into the character record as behaviour fields; never compiled into a prompt and never an identity description. |
| `final script.md` | The words, the Writer's parenthetical, the previous line, the addressee, how many people share the room, the stage direction around the line. |
| Performance design | Omni: authored in the plan (`intent`, `dialogueIntent`, `dialogueDelivery`, `performance`) and gated. Seedance: derived by `performance.mjs` from the same sources, plan entries are overrides. Same fields of meaning in both. |
| Final Video Prompt | The segment's intent (who is doing what to whom) is stated once near the scene state; each line carries act + voice; each cut carries the readable faces; the global performance paragraph states the contract in the adapter's own words and is conditional (play what the scene is, follow each line's own direction), never a default register. |

## 4. What each adapter must keep unchanged

References and image mapping, timeline seconds, the spoken words (verbatim), the final hold and excess-second rule, wardrobe lock, the section
order of that adapter. The performance contract changes only how acting is designed, worded and checked.

## 5. Versions and compatibility (per run)

Each run is pinned to the rules it was planned under, so a new revision never makes an old plan fail. Omni: `promptBuilder` in the input
(`omni-prompt/3` = revision 1 of this contract, kept byte for byte; `omni-prompt/4` = this revision). Seedance: `params.performanceDirection`
(`1` = the pre-contract rules a run exported under, `2` = this revision), written per run by `source/performance-direction.json`; a run without the
file runs revision 2. A new run takes the newest; an existing run changes only when the owner moves its pin.

## 6. Checks (each adapter implements them in its own gates / audit)

* every spoken line has a speech act (a purposeful verb aimed at the listener) and ≥ 2 audible parts;
* no default-register wording: a low / soft / slow / calm direction states what the quiet is doing; a segment with two or more speakers is not all one
  register and consecutive turns by different speakers differ in force / rhythm / pitch / attack;
* no body-strain vocabulary beyond one script-grounded detail per segment, and no strain term repeated across cuts;
* every on-screen speaker / listener reaction names a readable expression (any expression the scene causes; frowns and glares are not required);
* a face is never raised or lowered ("deepens", "hardens", "narrows further", "fades", "eases") without a stimulus that is new since the previous shot; holding the
  same expression in the next shot is valid and not flagged; one entry does not chain three or more expression changes; eyes are not wide and narrowed in one expression.
  These are the checks code can verify. Whether an expression is natural, whether a cause is a good one and whether two parts of a face contradict each other
  in meaning stay with the design guidance above and with the render;
* a line with two or more sentences states where the voice turns;
* the intent, the voice direction and the face direction written at the source are all present in the Final Video Prompt (round trip).
