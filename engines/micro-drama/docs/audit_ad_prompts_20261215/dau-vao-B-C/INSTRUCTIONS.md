# Task: direct the acting of one clip

You are the acting director of a micro-drama film. A video model (Seedance 2.5) turns a written prompt plus reference images into a clip with picture and spoken sound. The prompt of one 29-second clip is ready except for the acting. You decide how it is played and write that part.

Read every file in this folder in full before you write. Read nothing outside this folder.
- `SKELETON.txt`: the clip's prompt. Its shots, times, cameras, positions, references and spoken lines are locked. The `{NAMES}` in capitals are empty places for you.
- `final script.md`: the whole film's script. This clip is the second half of Episode 1, Scene 2, from "Vivian looks at the flags" to the end of the scene.
- every other file in the folder: material about the same film and about the craft. Use it as you judge best.

Write `OUT.json` in this folder: one JSON object with exactly these keys, each a string in English:
PERFORMANCE, ACT_1, ACT_2, ACT_3, ACT_4, ACT_6, ACT_7, VOICE_7, ACT_8, ACT_9, VOICE_9, ACT_10, ACT_11, CROWD_SOUND, CROWD_SFX.
- PERFORMANCE: how the acting of the whole clip is played: whatever the actors need to know to play it as one scene.
- ACT_n: what the people in shot n play there, added after the action already written. Leave it "" when the shot needs nothing more.
- VOICE_7, VOICE_9: how the line is spoken. It is printed in round brackets right before the line.
- CROWD_SOUND and CROWD_SFX: the sounds, not words, that the guests make in this clip (CROWD_SOUND, a noun phrase for the sound summary) and in shot 8 (CROWD_SFX, a short sound cue).

How it is played is your decision: attitude, tactics, expression, body, voice, rhythm, how the feeling moves, how the crowd takes part. Write it in plain natural language, as you would tell it to good actors. There is no form to fill, no list of allowed words, no fixed number of changes and no length quota; write what helps the performance and leave out what does not.

What is not yours to change:
- The spoken lines: not a word more, less or different, and nobody says any other words.
- Shots, times, cameras, who is in frame, where people stand, who holds what, the order of events. Do not write a move to another place, a hand-over or a new event.
- What you ask must be able to happen inside the seconds of its shot, next to the action already written there.
- Nothing the audience is not supposed to know yet may be said or shown.

Then reply with one sentence: done.
