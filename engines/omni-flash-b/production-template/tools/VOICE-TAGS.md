# Voice tags of `voice-overlay.xlsx` (ElevenLabs Eleven v3 / v4)

`voice-overlay.xlsx` holds the lines that Omni must NOT speak (internal voice, voice-over, remembered lines, phone / off-screen voices). The person who makes the audio pastes each row into ElevenLabs. Eleven **v3 and v4** act on bracketed *audio tags*, so **every row starts with tags that say how the line is spoken** and the words stay exactly as in the script:

```
ID segment | Nội dung thoại tạo ngoài
E01-43     | [cold, whispering] You're my assistant, Elena. Nothing more.
E01-332    | [sad, softly] I had no family. No home.
```

The model writes the tags into `source/voice-tags.json` (stage `VOICETAGS` of `run-pipeline.mjs`; `planning/VOICE-TAGS-WORKLIST.md` lists every row with its context):

```json
{ "schema": "voice-tags/1", "lines": [ { "segment": "E01-43", "n": 1, "tagged": "[cold, whispering] You're my assistant, Elena. Nothing more." } ] }
```
`n` = position of the row inside its segment (a segment can hold several rows). One entry per row, no more, no less. `node tools/voice-tags.mjs check` validates the file alone (exit 0 ok · 4 missing/stale rows · 1 invalid); `export-xlsx.mjs voice-overlay` writes the workbook and `verify` re-reads it. `--no-voice-tags` (run-pipeline) keeps plain lines.

## Rules (checked by code where code can check)
1. **Form.** One tag group in square brackets at the start of the line, one space, the line. Square brackets only: parentheses and curly braces may be read aloud. English, lower case, no digits.
2. **Group content.** 1–3 descriptors separated by commas, 1–3 words each: the **emotion first** (cold, anxious, tender, furious, wistful, resigned…), then **how it is delivered** (whispers, softly, shouting, rushed, slowly, low voice, trembling voice, barely audible, pause…), and a **reaction** only if the script has it ([sighs], [gasps], [crying], [laughs]).
3. **One feeling per clause.** A tag colours the text after it and carries to the end of the line; a new tag is needed only when the delivery changes. At most **one more group**, at the start of a later sentence, where the feeling really turns (`[sad] I waited for you. [bitter] You never came.`). Contrasting directions on the same words (whispers + shouts, calm + furious, slowly + rushed, playful + crying) are refused.
4. **Voice only.** No stage directions or actions (walks, looks, smiles), no music or sound effects, no character names, no plot explanations.
5. **The words never change.** Strip the tags and the original line must come back exactly. Punctuation and capitals stay: ellipses add pauses, dashes interrupt, capitals add emphasis in v3/v4.
6. **How to choose.** The script's own note for the line (the parenthetical, e.g. "choked"), the speaker's state in the scene, what was just said or done. A remembered line keeps the original speaker's tone; a narrator/voice-over is intimate and reflective; a phone voice is tagged like any other (no "on the phone" tag).
7. **Do not overuse.** ≤ 3 descriptors per group, ≤ 2 groups per line: more tags make output less consistent. Plain-language tags outside the recommended vocabulary are allowed by ElevenLabs; the checker only warns.

## For the person making the voices
Pick a voice that can do the delivery (a whisper tag works on a voice that whispers; playful tags fail on a serious voice), use **Eleven v4** (v3 also works; Professional Voice Clones are better on v4), paste one row at a time, audition several takes, and if a tag misses swap it for a neighbour (`[let down]` for `[despair]`, `[worried]` for `[sad]`). Do not paste the tags as speech: they must stay in square brackets.

## Sources (read 2026-10)
- Prompting Eleven v3 / v4 (audio tags, placement, punctuation, voice choice): https://elevenlabs.io/docs/best-practices/prompting
- Audio tags list and rules (categories, stacking with commas inside one bracket, one tag per clause, brackets not parentheses): https://elevenlabs.io/blog/elevenlabs-audio-tags-list
- Emotional delivery with Eleven v4 (emotion persists across the line, shift with a new tag, swap a neighbouring tag to adjust): https://elevenlabs.io/blog/emotional-text-to-speech-with-eleven-v4
