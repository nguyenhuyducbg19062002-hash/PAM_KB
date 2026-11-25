# Director craft: deciding a cut, the acting and where the picture changes

Added 2026-11-25 (app owner request "nâng cấp tư duy đạo diễn"). This page does not add a gate and does not repeat `performance.md` or
`performance-direction.md`: it is the way of THINKING that turns those rules into decisions. It is written in our own words from three working
traditions of film craft (shot design and coverage as taught by Steven D. Katz, editing as described by Walter Murch, actor direction as taught by
Judith Weston). On a film pinned with `source/camera-grammar.json` the camera itself (size, move, angle, set-up role) is the owner's table: here you
only decide WHAT each cut is (`shotType`), and everything else below still applies.

## 1. The one question of every cut

Before you write a cut, answer: **what must the viewer feel or understand at this moment, and through whose face or which thing?** Write the answer in
`purpose`. Everything else follows from it: the situation (`shotType`), who is in the frame, the acting and where the picture changes.

When two answers compete, decide in this order (most important first):
1. **Emotion**: the feeling of the moment is true and lands.
2. **Story**: the cut moves the story on (something is learned, decided, lost).
3. **Rhythm**: the cut comes at a moment that feels right, not early, not late.
4. **Where the eye is**: the viewer's eye finds the subject at once after the cut (the new subject sits where the eye already was, or the cut is motivated by a look).
5. **Screen direction**: left stays left, the line of looks is kept (the axis of the scene).
6. **Space**: the room reads the same from cut to cut.
Never give up a higher one to save a lower one: a cut that breaks screen direction but carries the emotion is right; a clean cut that loses the feeling is wrong.

## 2. Where the picture changes (`cutReason`, splits)

The skeleton fixes the seconds; you decide which picture each part of time carries and, with a split, where inside a long beat the picture changes.

- **Cut on a change of thought, not on the end of a sentence.** The best moment is when a person decides, understands, or is hit: the picture moves to
  whoever the change happens to. A line that lands on someone belongs, from that moment, to the listener's face.
- **Let a reaction land before you leave it.** A face needs time to receive, register and answer (about 2s or more). Do not split a reaction part below
  that; split the speech instead.
- **Hold after a turn.** The cut right after a turn of the design is the one the viewer needs to breathe in: give it to the person who pays for the turn,
  do not hurry to the next speaker.
- **A speech is covered, not looped.** Over a long line: speaker → the listener when a word lands → the thing the words are about → back to the speaker only
  if their face changes. Every cut shows something the cut before did not.
- **Rhythm follows tension.** As a scene tightens, the pictures change more often (more splits, closer situations); grief, shock and isolation hold longer.
  A scene played at one pulse from start to end is flat even when every cut is correct.
- **Eye-trace.** Write `eyeline` so a look carries across the cut: she looks off frame left, the next cut shows what she sees from her side.

## 3. Acting: what the actor plays

Write the performance the way a director talks to an actor, not the way a critic describes a result.

- **Play an action, not a mood.** Each person, in each cut, is DOING something to someone: to corner, to shame, to beg, to test, to brush off, to win back.
  `inner.want` is the goal of the scene ("to make him admit it in front of everyone"); the speech act of a line is how they try now. "Angry" is a result
  the audience concludes; "to make him flinch" is what the actor plays.
- **Every want meets an obstacle.** The other person, a secret, a rule, their own fear. The struggle between want and obstacle is what the face shows:
  write the obstacle into `stimulus`, the push against it into `response`.
- **Subtext: the line says one thing, the body plays the want.** `inner.hides` is what the person must not show. Let it leak only where the beat lets it
  (a glance at the door, a hand that stops), never as a stated feeling.
- **Listening is acting.** The listener reacts to the exact words just said (name them in `stimulus`), is changed by them (`shift`) and answers with a
  visible act (`response`). A listener who only "listens" is a dead cut.
- **Give the hands something true to do.** An action with a prop of the scene (folding the napkin, holding the phone tighter) carries the inner state
  better than a facial detail. Do not invent props: use what the scene has.
- **Status shows in stillness.** The one with power moves less, speaks without hurry and does not look away first; the one losing power adjusts,
  hesitates, looks for support. A reversal of power swaps these.
- **Intensity follows the scene's arc.** Start below the peak so there is somewhere to go; the peak is where the design's `emotion` / `closest` says.

## 4. For the lead at STAGING: the scene before the cuts

- **Find the turns first** (`turns`): where information, emotion, power or a relationship changes. Every later decision serves them.
- **Whose scene is it?** The camera stays on the side of the person whose experience the scene follows (their over-the-shoulder and close set-ups are
  the ones the scene leans on). Put it in `strategy`.
- **One axis, kept.** Place the set-ups on one side of the line between the two main people; cross it only with a move the audience sees, or a master.
- **Distance is the relation.** Where people stand is the first piece of direction: who takes space, who is pushed to the edge, who crosses to whom
  (`space`). Plan the walk of a turn here, not in the plan.
- **Power uses height.** When a scene has a power beat, give the strong person a set-up a little below the eyes and the weak one a set-up a little above.
- **End on an image** (`end`) that holds the scene's result: the person left alone, the object left on the table, two faces that no longer look at each other.

## 5. Choosing `shotType` (camera grammar films)

Name the situation the viewer is in, not the line of dialogue. Examples:
- "She slides the DNA result across the table" → the paper is the point: `REVEAL_OBJECT` on an insert set-up; her face after it is `REACTION` or `REVEAL_INFO`.
- "He keeps asking where she was last night, she keeps dodging" → `TALK_PRESSURE` on the one dodging; when she finally answers with a lie he sees
  through → `TURN_DECISION` on him.
- "The mother-in-law tells her to kneel and apologise in front of the guests" → `POWER_DOMINANT` on the mother-in-law, `POWER_VICTIM` on her.
- "Everyone leaves the party, she stays in the empty hall" → `ISOLATION`; the scene's last cut → `END_HOLD`.
- An ordinary exchange before the conflict starts → `TALK_NEUTRAL`. Do not use a stronger situation than the beat has: the table makes it look stronger.
