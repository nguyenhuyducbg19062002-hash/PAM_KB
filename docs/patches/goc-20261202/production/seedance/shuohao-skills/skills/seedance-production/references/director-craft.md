# Director craft: deciding a cut, the shot, the acting and where the picture changes

Added 2026-11-25 (app owner request "nâng cấp tư duy đạo diễn"). This page adds no gate, no quota and no default, and does not repeat
`performance.md` or `performance-direction.md`: it is the way of THINKING that turns the fields the engine already has (design `turns`,
`setups`, `strategy`, `closest`, `details`, `end`; cut `setup`, `purpose`, `turn`, `cutReason`, `size`, `camera`, split) into decisions. It is
written in our own words from three working traditions of film craft (shot design and coverage as taught by Steven D. Katz, editing as described
by Walter Murch, actor direction as taught by Judith Weston). Nothing here counts angles, sizes or moves.

## 1. The one question of every cut

Before you write a cut, answer: **what must the viewer feel or understand at this moment, and through whose face or which thing?** Write the answer in
`purpose`. Everything else follows from it: the set-up, the size, fixed or moving, who is in the frame, the acting and where the picture changes.

When two answers compete, decide in this order (most important first):
1. **Emotion**: the feeling of the moment is true and lands.
2. **Story**: the cut moves the story on (something is learned, decided, lost).
3. **Rhythm**: the cut comes at a moment that feels right, not early, not late.
4. **Where the eye is**: the viewer's eye finds the subject at once after the cut (the new subject sits where the eye already was, or the cut is motivated by a look).
5. **Screen direction**: left stays left, the line of looks is kept (the axis of the scene).
6. **Space**: the room reads the same from cut to cut.
Never give up a higher one to save a lower one: a cut that breaks screen direction but carries the emotion is right; a clean cut that loses the feeling is wrong.

## 2. Choosing the shot (set-up, size, fixed or moving)

- **Size is emotional distance.** Wide = the viewer watches the situation (who is where, who is alone, who takes the room). Medium = the viewer follows
  the exchange (bodies, hands, the space between people). Close = the viewer is inside one person's moment. Extreme close = one thing matters more than
  anything else (a ring, a signature, an eye that understands). Ask how near the viewer must be NOW, not who is talking.
- **Build toward `closest`.** The design names the beat where the camera comes nearest. Before it, keep some distance so that coming in means
  something; after it, the scene may hold close or pull back to show the result. A scene that is close from its first cut has nowhere to go.
- **The speaker is not the subject by default.** A line can play on a frame that holds both people, or on the person it hits. Go to the listener when
  the words land on them; stay on the speaker when how they say it is the event.
- **Come back to the set-ups.** The scene's few set-ups (master, the two over-the-shoulders, the singles, an insert) are how a room stays readable:
  return to them, and leave them (`setup: 'new'`) only when the beat asks for a picture none of them gives.
- **Whose scene is it?** Favour the set-ups on the side of the person whose experience the scene follows: their over-the-shoulder, their single. The
  other person is seen as they see them.
- **Height is power.** A camera a little below the eyes makes a person loom; a little above makes them small. Use it only where the scene is about
  power (a design turn of `change: power`), and keep it consistent for that person within the scene.
- **Move only when there is something to follow.** A person crossing to someone, a reveal the frame travels to, a distance closing on a realisation, a
  person left behind as the frame pulls away. Write `cameraMove` from what the frame holds at the start to where it ends. Fixed is right when the
  performance or the arrangement carries the beat; it is a choice, not a default.
- **Use `details`.** The design lists the things a face cannot tell (a hand that stops, the folded letter). Give each its insert at its beat.

## 3. Where the picture changes (`cutReason`, splits)

The skeleton fixes the seconds; you decide which picture each part of time carries and, with a split, where inside a long beat the picture changes.

- **Cut on a change of thought, not on the end of a sentence.** The best moment is when a person decides, understands, or is hit: the picture moves to
  whoever the change happens to.
- **Let a reaction land before you leave it.** A face needs time to receive, register and answer (about 2s or more). Do not split a reaction part below
  that; split the speech instead.
- **Hold after a turn.** The cut right after a turn of the design is the one the viewer needs to breathe in: give it to the person who pays for the turn,
  do not hurry to the next speaker.
- **A speech is covered, not looped.** Over a long line: speaker → the listener when a word lands → the thing the words are about → back to the speaker only
  if their face changes. Every cut shows something the cut before did not.
- **Rhythm follows tension.** As a scene tightens, the pictures change more often and come closer; grief, shock and isolation hold longer and further
  away. A scene played at one pulse from start to end is flat even when every cut is correct.
- **Eye-trace.** Write `eyeline` so a look carries across the cut: she looks off frame left, the next cut shows what she sees from her side.

## 4. For the lead at STAGING: the scene before the cuts

- **Find the turns first** (`turns`): where information, emotion, power or a relationship changes. Every later decision serves them.
- **Write the emotional arc** (`emotion`): who carries what into the scene, where it peaks, who pays. The peak is usually your `closest`.
- **Whose scene is it?** Say it in `strategy`, with what the scene leans on (wide frames, faces, details) and why.
- **One axis, kept.** Place the set-ups on one side of the line between the two main people; cross it only with a move the audience sees, or a master.
- **Few set-ups, each with a job.** Usually a master, an over-the-shoulder each way and a single each; add a low or high single only for a power scene,
  an insert set-up only for a detail the scene turns on.
- **Distance is the relation.** Where people stand is the first piece of direction: who takes space, who is pushed to the edge, who crosses to whom
  (`space`). Plan the walk of a turn here, not in the plan.
- **End on an image** (`end`) that holds the scene's result: the person left alone, the object left on the table, two faces that no longer look at each other.

## 5. Acting: what the actor plays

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
