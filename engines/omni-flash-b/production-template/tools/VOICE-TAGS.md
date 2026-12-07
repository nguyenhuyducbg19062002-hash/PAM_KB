# Voice tags of `voice-overlay.xlsx` (ElevenLabs Eleven v3 / v4)

External audio rows in `source/voice-tags.json` (`{ "schema": "voice-tags/1", "lines": [{ "segment": "E01-43", "n": 1, "tagged": "[cold, whispering] ..." }] }`) — `n` is the 1-based row index inside the segment. Validate with `node tools/voice-tags.mjs check`.

## Domain rules (beyond syntax checks)
- **Form (checked by code):** `[emotion, delivery]` in square brackets at the start of the line, English lower case, 1–3 descriptors (1–3 words each), ≤ 2 groups per line (second group only at a sentence boundary where emotion shifts), no conflicting tags (`whispers` + `shouting`), no actions/SFX/names, **never alter a single character of the original dialogue** (keep ellipses, dashes, capitals).
- **How to choose:** Match the script's parenthetical note, speaker state, and preceding beat:
  - Emotion first (`cold`, `anxious`, `tender`, `furious`, `wistful`, `resigned`), then delivery (`whispers`, `softly`, `shouting`, `rushed`, `slowly`, `trembling voice`), plus scripted reaction only (`[sighs]`, `[gasps]`, `[crying]`, `[laughs]`).
  - Remembered lines keep the original speaker's tone; narration/V.O. leans intimate/reflective; phone voices are tagged normally (never `"on the phone"`).
- **Rendering tip (Eleven v4):** Choose a voice capable of the delivery (e.g., whisper-capable voice); swap missed tags for neighbors (`[let down]` ↔ `[despair]`).
