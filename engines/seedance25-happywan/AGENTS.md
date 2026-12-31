# Seedance25-Pipeline — operator rules

- Before any audit, code change, optimization or architecture change, read `PIPELINE_CHARTER.md` and follow it. Not for a production run. Never put its content into a brief, a prompt or a production step; never edit it without the Owner's approval.
- "chạy pipeline" with a Writer `final script.md` + `characters.md` = project skill `chay-pipeline` (`.agents/skills/chay-pipeline/SKILL.md`): a new film to its two hand-off workbooks. It is not the `cinematic-grace` skill.
- `README.md` is the map of the pipeline. `docs/history/` and the dated reports are records, not instructions.

## What you may write
- Only: `references/references.json`, `contracts/*.json`, `segments/*/rhythm.json` + `shots.json`, `review-confirmations.json`, and `script-errata.json` entries the Owner approved. Everything else is generated: never edit by hand, `state.json`, `clips.json` and `DECISIONS.md` least of all.
- Never edit `films/*/input/` or the old production repo `D:\Clone repo production seedance`. If the intake check stops, report the lines of `work/INTAKE-REPORT.md`; do not reformat the Writer's file.
- `films/the-street/`, `films/pilot-ep01-s2/` are control data and `films/the-thiefs-daughter/`, `films/the-empty-chair/` are finished: never an input or an example for a new film, never re-exported.
- Nothing is added that the script does not have: no event, line, motive or plot. The Writer's words are quoted verbatim.
- `init` takes any script (Owner 2026-12-21), the Owner's own edits included: it never stops on its source and asks nothing. It records in film.json `source.origin` whether the files match the Writer's `handover.json` (`writer-v2`), were edited after it (`edited`) or have none (`unsealed`); never write or edit `handover.json`.

## Faults and decisions
- Exit 10: write the owed file from its brief. Exit 11: fix the named file. `STALE`: read what changed, rewrite what no longer holds; when all of it holds, `--accept <SEG> --reason "<why>"`, by name, and say so in the report. Never `--accept all`.
- The pipeline decides segmentation, shots, staging, camera, acting, pacing, bridge actions and reference images without asking. A bridge action (put down, stand up, open a door) is played at its own beat with `cause.forced_by` = words of that beat.
- Ask the Owner only for a change to the script's events or meaning, a fact no source gives, or a fault that cannot be fixed within the repair limit. Such a question is an open decision in the contract, with options and a recommendation; report the list in `DECISIONS.md`. Never set `chosen_by: "owner"` or `rejected` without the Owner's own words in `owner_quote`; a recommendation is not an approval. After the answer, redo only the segments `DECISIONS.md` names.
- Script errata: only for a premise error the code (`SP-PREMISE`) or the Owner names, only after the Owner approves it (`decision` quotes them), with verbatim `from`, `to`, `reason`, `affects` and the sha256 of the Writer's file. `writer_status` stays `pending` until the Owner relays the Writer's answer.
- A false alarm is fixed in the code with a general test, never by bending a film's data.

## Images and rendered clips
- Images are photoreal, unless the script, the characters file or the Owner names another look for the film (`style` in `references.json`, with those words quoted; Owner 2026-12-26). A missing image of a look, state or time of day stays missing (`LOOK-STATE-NEEDED`, `REFERENCE_MISSING`): never put another image in its place.
- Do not render from an export that has `NOT-CURRENT.md`. Look at a replaced image before `--accept-assets <SEG>`.
- Rendered clips are immutable: never re-cut, re-join or rewrite them; only the Owner unlocks one, by name. Close a REVIEW item one at a time, with reason, verbatim evidence and scope.
- Never delete or overwrite the Owner's `QC-REVIEW.md` or images in `export/`.

## Code
- One architecture (`"pipeline": "director/1"`): no switch, branch or exception for an older film. No step reads a genre DNA: genre is the Writer's, and reaches the film through the script.
- No paid API calls, no render, no commits unless the Owner asks.
- Run `node tests/run-tests.mjs` after code changes (temporary copies only). `tests/golden/square/` holds reviewed prompts: when one changes, read the new prompt and say why before replacing it.
