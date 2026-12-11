# Contracts (`omni-input/1`, `omni-plan/1`, `omni-prompt/4` lean)

Authoritative gate code lives in `scripts/gates.mjs`, `scripts/protocol.mjs`, `scripts/compiler.mjs`, and `scripts/stagingchecks.mjs`. Use `--check` for exact gate diagnostics; this file holds schemas and speech routing only.

## 1 · Input & Speech Routing (`omni-input/1`)
`input.json`: `{ title, episode, characters[], locations[], props[], scenes: [{ id, index, heading, location, time, characters[], props[], incidentals[], beats: [{ n, kind: action|line|voice, text, speaker?, delivery?, voiceover?, channel?, voice?, split?, seconds? }] }] }`.

| Speech / Voice Unit | Destination | Rule |
| --- | --- | --- |
| Line of a speaker listed in `cut.characters` (any channel) | **On-screen prompt** | Compiled verbatim as `- @CHAR-X[, delivery]: "line"` |
| Visible incidental (`cut.incidentals`, `INC-*`) | **On-screen prompt** | Compiled with functional descriptor; never in `voice-overlay.xlsx` |
| `voice` (`internal_voice` / `narration`) or `voiceover` | **External (`voice-overlay.xlsx`)** | Never quoted, paraphrased (5+ words), or shown speaking |
| `off_screen` / `on_phone` / `speakerphone` with speaker NOT visible | **External (`voice-overlay.xlsx`)** | Planner writes visible listener reaction only |
| Heard-only incidental (`source/incidental-speakers.json`) | **External (`voice-overlay.xlsx`)** | No `CHAR-*` reference, no visual presence |

## 2 · Plan Contract (`omni-plan/1`)
```jsonc
{
  "params": {},
  "segments": [{
    "id": "E01-01", "scene": "EP01-S1",
    "intent": "One sentence: @CHAR-A ... to @CHAR-B",
    "blocking": "Opening positions, facing, distances",
    "startState": "...", "endState": "...", // inside one scene segment N+1 opens where N closes; a segment that opens a scene (or jump) opens on its own place
    "appearanceChange": "...",            // only on segment opening an outfit/appearance fromBeat
    "soundscape": "Diegetic ambience", "voiceAcoustics": "...", "music": "",
    "inner": [{ "who": "CHAR-A", "feeling": "noun phrase >=4 words", "want": "to ...", "hides": "noun phrase >=4 words", "level": 5, "turn": "beat word if |delta|>=3", "to": { "feeling": "...", "level": 6 } }],
    "cuts": [{
      "beats": [1, 2], "seconds": 4, "continues": false, "split": false,
      "size": "extreme-wide|wide|medium|close|extreme-close",
      "camera": "static|push-in|pull-out|pan-left|pan-right|tilt-up|tilt-down|truck-left|truck-right|tracking|arc",
      "stability": "stable|slight-shake|handheld", "lens": "35mm",
      "setup": "A", // or "new" + cameraPosition (plus view{} when spatial-model is pinned)
      "purpose": "What this cut shows the viewer", "turn": 2, "cutReason": "Why the shot changes next",
      "cameraMove": "Required if camera != static (>=8 words, start and end)",
      "travel": [{ "who": "CHAR-A", "to": "CHAR-B", "arrives": true }], // required when source/who-moves.json is pinned
      "exitCarry": [{ "who": "CHAR-A", "at": "the open bay door", "then": "turn" }], // source/exit-turn.json: first cut that shows someone the last shot left walking out (turn | leave)
      "composition": "...", "characters": ["CHAR-A"], "incidentals": [], "props": [],
      "action": "...", "eyeline": "...", "focus": "...", "lighting": "...", "sfx": "...",
      "performance": [{ "who": "CHAR-A", "partial": false, "stimulus": "...", "reaction": "...", "shift": "...", "response": "...", "level": 5 }],
      "dialogueIntent": { "2": "speech act verb <=22 words" },
      "dialogueDelivery": { "2": "attitude, rhythm, pitch, force, stress (<=60 words)" },
      "endHold": { "seconds": 1, "state": "Held composition on last cut only" },
      "keyframe": "optional/path.png"
    }]
  }]
}
```

## 3 · Output Layout (`omni-prompt/4` lean)
`manifest` order: `location → characters → props → optional keyframes` (alphabetical by ID when `source/reference-declaration.json` is pinned, declaring `@ID = Name ...` once in `REFERENCE BINDING` and using plain names thereafter).

| Section | Contents |
| --- | --- |
| `GENERATION GOAL` | 16:9 live-action micro-drama · requested integer duration (≤ 15s on 15s package, ≤ 10s on 10s) · authoritative references |
| `REFERENCE BINDING` | Declared `@CHAR`/`@LOC`/`@PROP` identities + concise preservation lines |
| `SCENE STATE` | `Dramatic intent`, `Inner state` lines, `Opening state` (if not duplicate of scene), `blocking`, `Closing state` |
| `TIMELINE` | `[t0-t1s]` cut entries (size, lens, camera, movement, foreground OTS / `Who moves`, composition, action, performance, dialogue, eyeline, focus, lighting, sound) + `[final hold]` (`Held composition`) |
| `PERFORMANCE` | Compact heightened micro-drama directive |
| `CAMERA` | Compact grounded cinematic framing directive |
| `AUDIO` | Diegetic ambience, no music/narration/V.O., dialogue ceiling, segment `voiceAcoustics` / unseen-voice cues |
| `CONSTRAINTS` | Authoritative identity & clothing preservation + per-character mouth rules + optional `depiction` positive line |
