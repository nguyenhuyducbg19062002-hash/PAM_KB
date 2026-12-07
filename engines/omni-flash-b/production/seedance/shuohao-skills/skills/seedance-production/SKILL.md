---
name: seedance-production
version: 0.2.0-omni
description: |
  Omni Flash production workflow (folder and CLI names keep their Seedance-era spelling): a FINISHED screenplay + character data
  + reference images → beats → segments (≤ 9s content + ~1s end hold on 10s runs; ≤ 14s content + ~1s end hold, whole seconds on 15s runs pinned by `source/segment-length.json`)
  → cuts → reference manifest → Omni prompt compiler (`omni-prompt/4` lean) → deterministic gates → copy-ready prompts for Google Flow.
  Speech is routed per segment by visibility: visible speaker → verbatim in video prompt; internal voice, narration and non-visible speakers → `voice-overlay.xlsx`.
allowed-tools:
  - Read
  - Write
  - Bash
  - Glob
triggers:
  - seedance-production
  - omni prompt
  - omni segments
metadata:
  license: Apache-2.0
  requires:
    bins:
      - node          # >= 18, standard library only
---

## seedance-production (Omni Flash)

`{baseDir}` = this directory. Entry point: `{baseDir}/scripts/seedance.mjs`; project runner: `run-pipeline.mjs` + `production-template/tools/`.
Upstream coupling (`scripts/upstream.mjs`): imports only `DEFAULT_PARAMS`, `SHOT_SIZES`, `segSeconds`, `slug` from `novel-storyboard/scripts/novel-storyboard.mjs`.

```
screenplay + characters + locations + props
  │  adapt (+ splitter for long lines)
  ▼
omni-input.json ── seed ──► locked cut skeleton (≤ maxContentSeconds per segment + end hold)
                                  │  planner fills creative fields (planning/full-plan/sc-*.mjs)
                                  ▼
                              plan.json ── validate (gates) ──► compile (omni-prompt/4 lean)
```

### Stage ownership
- `adapt` / `splitter` / `seed` (code): parse source, split >9s speech at phrase boundaries, pack beats into segments without crossing scenes, jumps, or the **7 reference image limit** (`maxRefs` = 1 location + distinct `CHAR` + distinct `PROP`; incidentals uncounted).
- `plan` (model): author `blocking`, `startState`, `endState`, `soundscape`, `voiceAcoustics`, `inner[]`, and per-cut direction/performance/camera fields per `references/performance.md` and `references/director-craft.md`. A segment that opens a scene (or a jump in time or place) opens on its own place: its `startState` is not the `endState` of the segment before.
- `validate` / `compile` (code): enforce deterministic gates (`scripts/gates.mjs`) and assemble the lean sections. Never edit prompts on disk or weaken gates.

### Core domain rules (what code alone cannot decide)
1. **Reference images own identity.** Never describe age, face, hair, skin, eyes, build, or fixed wardrobe in plan text (except short identity-disambiguation lines when pinned by `source/identity-lines.json`); use `@CHAR-…`, `@LOC-…`, `@PROP-…` tags only. Real names belong only in dialogue or verbatim script lettering (`scripts/lettering.mjs`).
2. **One reference = one outfit.** Lasting outfit/look changes use `outfits` (`CHAR-<ID>-<CODE>`); brief moments use `source/wardrobe-states.json` (never both for one character in the same scene).
3. **Visibility routes speech.** Visible speaker → verbatim on-screen dialogue in prompt. Internal voice, narration, and non-visible phone/off-screen/incidental speakers → `voice-overlay.xlsx` only (never quote or paraphrase in prompt; dramatize only the visible reaction). Visible short generic roles use `cut.incidentals` (`INC-*`); unnamed crowds/traffic use `source/background-cast.json`.
4. **Performance & inner life.** Every acting character carries `inner` (`feeling`, `want`, `hides`, `level` 0–10, `to`) and cut-level `stimulus → reaction → shift → response` chains grounded in that character's profile (`references/director-craft.md` §6). Continuing segments lock `startState` and opening `inner` from the previous segment (`continuity.mjs`, `innerlock.mjs`).
5. **Space, geometry & camera.** Staging coordinates (`source/spatial-model.json`), scene turns/set-ups (`source/scene-direction.json`), 180° axis (`source/axis-rule.json`), motion ownership (`source/who-moves.json`), and emotion-driven shot sizes (`source/frame-progression.json`) are authored cleanly at `STAGING` and executed at `PLANS`.
6. **External audio & music.** Keep `music: ''` and diegetic `soundscape` only; music cues route to `voice-overlay.xlsx`.
7. **Verification boundary.** Gates verify structure, continuity, and wording deterministically; final visual/lip-sync acceptance in Google Flow is verified only by rendering.
