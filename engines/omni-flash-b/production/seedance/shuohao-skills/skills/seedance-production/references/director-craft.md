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
- **Status is played in the person's own way.** Who holds the power in a beat is a fact of the scene; HOW they hold it belongs to the character (section 6).
  One rules by stillness and a slow voice, another by charm and a hand on the shoulder, another by noise and speed, another by procedure and paper. The one
  losing ground loses it their own way too: one goes quiet and gets to work, one talks faster, one turns sweet, one walks out. A reversal swaps who holds
  power, not the people's natures.
- **Intensity follows the scene's arc.** Start below the peak so there is somewhere to go; the peak is where the design's `emotion` / `closest` says.

## 6. Each person acts like themselves (added 2026-12-02, owner feedback: "every character acts the same")

Measured on the-table-one: the hero (Daniel: "gets quieter and more physical, answers insult with a fact, softer with his mother") and the chief villain
(Richard: "slow, Southern-formal, threats as statements of fact") were both written with the same face — *cold, hard, contempt, narrowed eyes, jaw* — in
hundreds of entries. The rules of `performance.md` (a readable face, an act, no default register) were kept; what was lost was the person.

- **Read the person before the beat.** Before you write a `performance` entry or a `dialogueDelivery`, read that character's `Voice`, `Pressure`,
  `Countered`, `Falls`, `Returns`, `Breaks when` and `Mask` (characters.md, and the acting note of the film brief). Ask: how does THIS person press, how
  do they answer when they are blocked, what do they do with their hands, what do they never do? Then play the beat through that.
- **A signature, not a template.** Give each main character a small set of their own tells (a habit of the hands, the way they look or refuse to look, a
  rhythm of speech) and come back to them across the film, so the audience recognises the person, not the genre. Two characters never share one default
  reaction. A word that fits everyone (cold, hard, steely, contempt) is a sign that you wrote the genre, not the person; use it only when it is this
  person's way, and then say how it shows on THEM.
- **The same feeling, different people.** Anger in a man who never shouts is a quieter voice and a task done harder; anger in a performer is a bigger
  smile for the audience; anger in a schemer is a polite question that closes a door. Hurt in a proud woman is a correction of a small fact; hurt in a
  boy who wants approval is a joke that comes out wrong. Write the one that belongs to the person.
- **Hero and villain are not mirror images.** The protagonist's firmness comes from what they protect; the antagonist's from what they want to take. Let
  that show: a hero's hardness keeps some warmth for the people on their side and stops when the danger stops; a villain's pleasure in control shows even
  when they win quietly.
- **The person changes only where the story changes them.** An arc (`Arc`, `Returns`) moves a character from one way of acting to another at the beats
  the script gives; until then, keep their way, even under pressure.
- **Never against the profile.** A character whose profile says they never raise their voice is not written as shouting unless the script's own beat
  breaks them (`Breaks when`), and that break is then the event of the cut.

## 7. What a hand can do in the seconds of a cut (added 2026-12-02, IDE 31 video 012)

- **Count the movements, not the result.** A brush covers a hand's width per stroke; a 3-second cut holds one or two strokes. "The whole name disappears under
  one stroke" cannot be drawn, and the model then draws a see-through, half-done layer. Write the strokes the seconds allow and end the cut where they end
  (part of the name covered), or give the covering a longer cut; the next cut can show the finished result.
- **Say what each hand holds.** A hand-over is only clear when the start and the end are clear: who holds what in which hand when the shot opens, and who
  holds it when it ends. The engine prints this from the staging items (`items` with `moves` by beat): keep them true, one move per object per beat.
- **An insert of a hand belongs to someone.** List that person (partial: true) in the cut; the engine then says whose sleeve the hand is in.

