# Change log

A record, not instructions. Newest first.

## 2026-12-30 — Three causes behind that reading, and the reading itself (Owner: "có sửa ba lỗi code và thêm bước đọc lại prompt vào 'chạy pipeline'")

- An object that changes state on a segment's first beat opens where it was before, not where it ends (a chair lay on its back before it fell). Test: `tests/start-place.test.mjs`.
- "four cars ahead in the same lane", "a few steps from the door" are places; before, a `where` that began with a number or an article was dropped. Same test.
- `work/run.lock`: one run at a time on a film, the second waits. Before, runs at the same time wrote back an old `resegment.json` and moved the same segments to `stale/` twice. Test: `tests/run-lock.test.mjs`. It does not cover a file edited by hand while a full run is going: writers use `--scene`, the full run comes after them.
- Skill `chay-pipeline`, step 4b, and `knowledge/READ-PROMPTS.md`: every finished prompt is read against the script before the first workbooks; later runs read only the changed sentences.
- Eleven films compared on copies: one prompt changes ("the saved chair is there" -> "is in the front row, empty"). Not seen on video.

## 2026-12-30 — Every prompt of the-father-he-never-called-dad read again before its images (Owner: "kiểm tra lại toàn bộ list prompt")

- `pictures` [{id, as}] on a prop that is a photograph: the images of the people and things it shows are its inputs, and it is made after them. Before, five photographs of one film were made from words alone, and the man the story recognises in them would have been another man in each. Test: `tests/picture-inputs.test.mjs`.
- A look's image prompt says its `phrase` and its `look_note`; before, one replaced the other (a painted shirt lost its jeans, a half-cut hair its side). Same test.
- A camera of a place whose words look at a landmark that its computed frame leaves out is reported (warning): six boards of this film asked for a thing and forbade it. Only the words after "look" count: "From the door looking north" is where it stands. Same test.
- The noun of "one wide sign completely wrapped in a tarp" is "sign", not "wrapped".
- Opening state: someone on their feet at a chair's place is beside the chair; one who was only seen through a window has not "just come from" there; a pocketed object prints the contract's own `where`; "are still at", not "still are at"; a back with writing is not "plain"; who lies in bed is not "against the headboard". Test: `tests/opening-words.test.mjs`.
- None of it has been seen on an image or a video yet.

## 2026-12-30 — A line told over a flashback, found by the-father-he-never-called-dad

- "(over the flash, to Sarah)" is the teller's voice-over; before, the person of that name in the flash spoke it on screen. Test: `tests/flash-voice.test.mjs`.
- What a memory (`places` with `when`) leaves lying stays in that time: before, a truck parked in a flashback stood at the curb in every later scene of that street. The scene after the memory gets back what the present had. Test: `tests/memory-objects.test.mjs`.
- A scene that goes on into an adjoining place (a porch, then the hall) no longer reports who stays behind as missing (`B8`). Test: `tests/adjoining-absent.test.mjs`.
- `SHOT_OVERLOAD`: a way of 15 m or more that sets off in one shot and arrives in a later one is cut short by the cut and no longer timed at walking pace; shorter ways and single-shot runs are timed as before. Not yet seen on video. Test: `tests/long-way-cut.test.mjs`.
- A scene that is a memory from its first beat to its last says "Opening state", not "In the present, outside this clip", and takes the light of its own contract; a place with no light no longer prints "Light: ;". Test: `tests/memory-scene.test.mjs`.
- A camera line no longer says "looking at at the screen door" or "looking at front of the window". Test: `tests/camera-target-words.test.mjs`.
- An object whose state changes in its first beat keeps the place its contract gives ("lying on the desk"), not "on the ground". Seen on EP08-S1-A of the film; no test of its own.

## 2026-12-29 — False alarms of the premise check, found by the-little-girl-who-tried-to-buy-back-her-father

- "He lowers himself onto a swing" seats a person; so does a company told to be seated without names ("The captains are already seated", "in session"), for whoever the scene has not placed yet. A part called "the cook" no longer counts "The" as a name. Test: `tests/premise-seated.test.mjs`.
- The opening state no longer says a person has "just come here from" a place when both rooms carry that place's name. Test: `tests/came-from.test.mjs`.
- Words of the prompt: "seen through the window" is said only for the scene of a clip it holds in; a thing carried on from an earlier scene keeps the name that scene gave it ("the gold M ring", not "the ring"); the one on the camera's axis in a group gets no side of the frame; "the tall chair" behind someone, not "the tall chair on the window side"; every sentence of the opening state starts with a capital. Test: `tests/prompt-words.test.mjs`.
- "(over the speaker)" is a voice in the room whose speaker is elsewhere: the phone's when the scene has one. Test: `tests/speaker-voice.test.mjs`.

## 2026-12-29 — Frames of many people around one table (Owner on the third render of clips 001-002: "góc quay kiểu này ổn hơn đó, cập nhật áp dụng chính thức đi")

- Seen on a-chair-for-grandpa, 14 clips of one room: every wide from the head of the table or over the shoulder of the man there came out with the wrong wall and the seats swapped (002 second render, 023, 025). Frames with several speakers, or a background left open, had people twice and strangers (001, 020, 022). The third render of 001-002, with wides from the sketch's side only, speakers alone and seats named by things seen, had none of it. One fault of its own: "the empty red carpet" beside the table emptied the table (002, 8-10 s).
- `knowledge/DIRECTOR.md`: these five rules. References brief: a side is named by something seen, not by the compass. `SKT` warnings (not blocks): a wide frame against the sketch, compass words.
- `src/sketch.mjs`: a sketch goes on in later scenes of the same place while everyone it draws keeps their place (one new image for clips 019-025, not five).
- `src/camera.mjs`: a camera at a place no longer repeats what a person there has behind them ("the tall windows behind" put the windows behind Sophie in clip 024); a group along both sides of a table is given no side of the picture. `src/lint.mjs` W1: "on the sideboard side" is a side, not the spot.
- Eight other films compared on copies: 17 camera lines lose their "... behind", nothing else changes. Clips 003 and 019-026 are rewritten and not yet seen on video. Test: `tests/sketch.test.mjs`.

## 2026-12-29 — One image for a group (Owner: "chuyển sang prompt mới nó lại thành 5 người mới")

- The five other captains of a-chair-for-grandpa are in ten clips and had no image, so each clip drew five new men. `board.layout: "group-board/v1"` in `references.json`: one entry, one image, one part of the design per person (2-6), bound like any character. `GROUP-NAMED` still watches such a group.
- The seating sketch may list a group with a board; every one of them is drawn.
- Without such an entry nothing changes: nine films compared, prompts byte for byte the same. Not yet seen on video. Test: `tests/group-board.test.mjs`.

## 2026-12-29 — The seating sketch (built 2026-12-17 on branch seating-sketch, never merged; ordered by the Owner for a trial)

- Seen on a-chair-for-grandpa clips 001 and 002: Dominic changes ends of the table, a second man sits at its other end, Vince and Carlo move from the head to the foot.
- `shots.json` `sketch: [CHAR-ids]` -> `src/sketch.mjs`: one pencil drawing per scene (`SKETCH-<scene>`, last row of the reference workbook), bound as the last image while everyone it draws keeps their place. New here: the image prompt says left or right of the picture, computed from the board's camera; a film with its own `style` is not called photoreal.
- Without the field nothing changes: nine films compared, prompts byte for byte the same.
- Evidence so far: one clip of another film (steadier, one person still wrong). The trial is clips 001 and 002. Test: `tests/sketch.test.mjs`.

## 2026-12-29 — Prompt faults seen on the rendered clips of a-chair-for-grandpa (ordered by the Owner)

- Seen in 25 clips: an act of 1 s played as a jump, one pull played twice, named captains missing, an overcoat lost, a face drawn with bruises.
- L4 now holds for an act in a "continued" shot too (`shortActs`): only "main" beats were read. On copies of nine films it refuses 10 shots in three of them (an 11th, a man dropping into a car in 1 s, plays well on the rendered clip 017: leaving is no longer counted); every other prompt is byte for byte the same.
- `GROUP-NAMED`: named people in the same place as a group the frame holds, and not listed. A signal, not a block: it found the three faulty shots, and also people who do not belong to the group.
- `PENDING.md` has "Read each before the export": GROUP-NAMED and the SHOT_OVERLOAD acts, which had been right about clip 013 among 125 notes. Still not a block (see 2026-12-21 in `src/storycheck.mjs`).
- `knowledge/CONTRACT.md`: one act is recorded once; who may be a distant figure. `knowledge/DIRECTOR.md`: an act plays in one shot; named people are named; a face is not described in words of a wound. References brief: a garment worn through a scene is a look with its own image.
- Tried and left out: finding a doubled act by comparing words (mostly false), a list of forbidden words. Not yet seen on video. Test: `tests/acts-and-groups.test.mjs`.

## 2026-12-28 — The length of a segment is the pace of a cut film, and a limit (ordered by the Owner)

- Cause: rendered films ran about a third longer than they play. Lines were given 2.6 words/s (rendered voices speak 3.4-3.6), each segment 1 s to open, each turn 1-2 s, each change of speaker 0.4 s; and a rhythm that asked for more lengthened its segment by itself (r116: 21 times), so no sentence on pace could hold.
- New films (`init`): 3.0 words/s and none of those additions. Length = words + the contract's `action_s` + a `reaction_s` the contract gives for a silence the scene is for.
- A rhythm longer than its segment is refused (RM5); the automatic extension and re-cut are gone. Entries in older films' `resegment.json` still hold.
- `knowledge/DIRECTOR.md`: the shot opens on what it is for and ends when it is done; show less, never faster; the cut swallows the way to an act. An action of the script keeps its 2 s (L4).
- Measured on four pieces cut by hand, whose pace the Owner approved (r120 EP05-S2; r116 EP01, EP06, EP13): 101 s for 101.5 by hand, and 372 s for 355.
- Recomputed: r116 38.0 -> 29.3 min and 54 -> 42 clips; r120 37.0 -> 26.8 and 61 -> 38; r123 37.8 -> 26.0 and 60 -> 37; r125 25.6 -> 18.4 and 41 -> 26. An estimate from the plan, not a render.
- r120 and r123 run again: prompts unchanged. Test: `tests/pace.test.mjs`. One new director wrote r116 EP01-S3 in a copy: 32 s and 14 shots for 45 s and 18 (28 s by hand), no line or act lost; it found that seconds once given back could not be taken again (fixed: `limit_s`). Not yet seen on video: watch for rushed lines, missed small acts and too many 1-2 s shots.

## 2026-12-28 — Tried and taken back: small acts and reactions play under the line

- Three sentences of `knowledge/DIRECTOR.md` were replaced and put back the same day (Owner). The handbook is byte for byte the one before; no code was changed.
- Tested on beats 4-12 of r123 EP10-S1 by one new director, in a copy: 56 s for 45 s before, 23 s without a line for 18, and `may_share_shot_with` still not used. One segment, no render: no gain shown, not proof of harm.
- Seen on the way: the seconds without a line follow the script's action words (0.28-0.41 s a word in five films).

## 2026-12-28 — Forms of one body, and the design of beings without a human body

- Cause (film r125, seen on the Owner's images): each body of Ethan and the marked Bulwark were characters of their own, and only looks of one id, states of a place and states of an object had an input image. So five later bodies were made from text beside their originals: an extra clawed tail, another number of rows of bones, a seam on two legs.
- `evolves_from` {id, changes, degree, with?}: image 1 is the form before, image 2 a body it takes elements of; the prompt says what stays, what changes, how far, and which elements. The order and the approval are Ark Studio's (column D). A replaced predecessor marks every later form (`src/forms.mjs`, `RF19`).
- Tried first and taken back the same day: leaving unapproved forms out of the reference workbook. The video workbook still named them, and the app wrote its own prompts from the names (a door, a girl, three strangers). `export_video_xlsx.py` now refuses an id without a row or an image.
- Seen on the first images: the bodies no longer drift, but Ethan's were wild creatures with other eyes. The Owner: a transformation is the person with a few elements of the creature, not the creature with the person's head. So the person's board is image 1 and the creature's image 2 (`with`), and the shots of the film were rewritten for a man's body.
- Seen on the next images: comical, because a smiling, untouched head sat on a changed body in work trousers. Such a form now has its own `casting`, takes no expression from image 1, and head and body are one being.
- Third images: the Owner found them good ("ok hơn rồi đó"). What made the difference is now a list of its own in the references brief. The Owner the same day: too rigid, a film may evolve a car or a person by itself. Tried: those ran, but without guidance, and the prompt forbade a new outline and dropped the new `casting`; a change of one arm was refused. Now the brief has a list for every body that changes, the list for a person joined with another body applies to that kind only, and `RF19` remarks on an untouched face or clothes instead of refusing them. Seen on images of one film only, on no clip; the glass of one form still stops at the neck.
- Cause of the plain creatures: the brief told how to cast a person and nothing about how to shape another being, so the designer restated the script part by part and the image model filled in the nearest animal. `design.form`, printed first, with its order of thinking in the brief.
- A film without these fields: prompts byte for byte as before (7 films compared). Tests: `tests/forms.test.mjs`.
- Not yet seen on a clip.

## 2026-12-27 — Casting, approved by the Owner on four test images

- Cause: people came out plain and older than their part, leads included. The brief of 2026-12-26 had taken out "a lead is attractive" and warned against looks; the board template asked for "one real-looking person" in flat light in every film.
- `design.casting` (every adult): one sentence on what makes this actor good to look at, printed first on the board. With it the board is a screen actor, groomed and softly lit. Children and beings without a human body have none.
- The brief: a build the source names stays; pores, lines, blemishes only when a source names them; hardship is told by clothes and wear; the cast is read side by side so that a lead is not outshone.
- A design without `casting` (the films before) keeps its prompt.
- Seen: four boards (Vanessa, Denise, Vivian, Dess), one image each, gpt-image-2; the Owner found them much better. Not yet seen on a whole cast or in a rendered clip.

## 2026-12-27 — Segment length both ways, approved by the Owner

- The length code gives a segment is an estimate. The director may give fewer whole seconds in `rhythm.json` `duration_s` (8 s or more, and enough for every beat); the runner takes it over in the same run (`resegment.json`, `kind: "fit"`). A rhythm that needs more is still extended or re-cut as before.
- Taken only from a time plan with no error: every line and beat in it, each line with its seconds at 2.6 words/s. No cut moves and no other segment changes. A rendered (locked) clip refuses it.
- Beats that play at the same time (`may_share_shot_with`) count once, as long as the longest. Lines are always added up. One change of state per shot still holds.
- `knowledge/DIRECTOR.md`: a scene is not stretched to fill its estimate; a silence, reaction or act that carries feeling stays; a quick exchange may play in one shot.
- Unchanged: the speech limit of a clip, 2.6 words/s, the technical reserves, whole-second shots.
- Tests: `tests/director.mjs` DIR-35 to DIR-39. On copies of two Happywan films (134 segments) old and new code give the same prompts and clips until a director gives a shorter length. Not yet seen on video: watch the pacing of the next production film.

## 2026-12-27 — Voice of a line, approved by the Owner

- `knowledge/DIRECTOR.md`, `delivery`: one short feeling or state of the voice per entry; a line whose feeling changes between sentences is split into entries. Before, its examples were volumes ("low and flat") and two reads in one bracket.
- Source: the official Seedance 2.5 prompt guide, FAQ on unwanted subtitles ("role line (emotion): content", split by emotion). The guide gives it against subtitles. Heard by the Owner in three rendered clips of THE BABY SHOWER I PAID FOR (EP03-S1-A, EP12-S1-A, EP14-S1-C), old prompt against new: more feeling and better emphasis. Those prompts were written by hand to this rule.
- `performance` no longer sets a volume for someone's lines ("her answers are very quiet"): the same three prompts had those words taken out.
- That edit is text only: no field, step or check changed. Finished films keep their prompts.
- `sentences()` (src/util.mjs): a sentence also ends after a closing quote mark ("'Next year, Nessa.' So why is there a baby this year?" is two), so its parts can have their own delivery. Finished films keep their files; one run again stops at a line whose count changed.

## 2026-12-26 — Character Design, approved by the Owner

- `references.json` characters carry a `design` {idea, parts, at_rest, profile}, checked against the Writer's profile (`RF17`).
- A being without a human body: board `views-board/v1`, with the views its shape needs.
- `style` {look, quote | owner_quote}: a film look other than photoreal. `world` [{seen, quote, places?}]: a law of nature of the film's own. Both only from words of the source or the Owner (`RF18`).
- No new step, model call or approval stop. A film without these fields keeps its prompts.
- Tests: `tests/character-design.mjs`.
- Known limits: `docs/KNOWN-LIMITS.md`. `style` and `world` are tested on prompts, not yet on images or video. No clip has been rendered with the new designs.

## 2026-12-26 — Happywan only

- Intake: the words of a sign already shown, on a line of their own, are a picture of the sign, not a misplaced speaker (`tests/intake-sign-text.test.mjs`).
- A speaker's name with an accent (**RENÉE**) is read as a dialogue cue; before, the line silently became an action beat (`tests/accented-speaker.test.mjs`).
- "(on the phone)" of a person a video on that phone shows is the sound of the video, spoken in it, not an unseen voice (`tests/video-call-voice.test.mjs`).
- A person is called by a nickname without its quote marks (Odessa "Miss Dess" Tate is Dess), and by the whole name when the script's label is the whole name (Former Bride) (`tests/call-name.test.mjs`).
- An object taken in one hand and handed over in the same beat is counted by the taker's own grip, not the receiver's (`tests/taken-by.test.mjs`).
- A caller on a video call speaks on the screen, or is heard from it (`tests/video-call-voice.test.mjs`).
