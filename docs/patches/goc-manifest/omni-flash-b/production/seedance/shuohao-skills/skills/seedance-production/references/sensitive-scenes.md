# Sensitive scenes: keep the event, choose the depiction

Shared contract of the Seedance and the Omni skill (this file and `scripts/depiction.mjs` are byte-identical in both). Pinned per run by `input.contentTreatment`: absent or 0 = a run exactly as exported, 1 = this contract. A new Seedance input gets 1; an Omni run opts in (`source/content-treatment.json`, `adapt --content-treatment 1`).

## 1. What this is, and what it is not

The Chinese micro-drama core stays: pressure, impudence, retaliation, reversal. Platforms refuse some prompts that carry it, and the owner has seen the same story function pass when it was drawn differently. The script owns the **event** (a gun is raised, a shot is fired, a man is hurt, two adults are close, a girl is slapped, a debt is called in). The production owns the **level of depiction**: the same function can be carried by stance, faces, sound and aftermath instead of by contact, impact and wound detail. A scene is never made calm or harmless to read politely: who presses, who is threatened, how they answer back, why it escalates, what the audience now waits for and what it costs afterwards must all still be readable.

- It never edits a script line or dialogue and never deletes an event. It never blocks a word: *gun*, *bed*, *blood*, *child*, *shares*, *transfer* are legal in plan text.
- It is not a way to hide anything from a filter. The depiction is lowered because the extra specificity is not needed by the story.
- It is not a manual gate per segment. The code finds the segments that have a sensitive function and checks the compiled prompt of those; every other segment compiles byte-identically.

## 2. The evidence this rests on (and what is still a hypothesis)

| Claim | Status |
| --- | --- |
| Flow refused an Omni segment because its **reference image** (a photoreal reference, CHAR-BART of Idea002) read as a prominent person; the same segment passed with the sketch version. "…might violate our policies about generating prominent people… You will be refunded" | **Verified** by the owner in a clean environment (`audit-2026-10-09/AUDIT_FLOW_22_SHOT.md`, section 15). It explains 5 of the 22 refused Idea002 prompts (184, 191, 266, 276, 289). The Idea002 reference prompts asked for "one real adult human being" in all 28 character references. |
| Of 12 Idea002 segments containing a zip-tie, 11 were refused; 245 and 253 had only 2 references | **Correlation**, confounded with the gun / van cluster; no mechanism. Used only as the Omni-only function `restraint`. |
| Refused prompt 258 (a hostage at a pier) repeats "the revolver's muzzle at her temple" in the closing state, the composition, the action, the focus line and the final hold; 259 repeats it in six places; 235 (two people waking to a call) has "the sheet gathered about her, framed from the shoulders up" | **Verified as prompt content**, and each is something the pipeline added on top of one script sentence. That it caused the refusal is **not** verified: no message was kept for them. |
| 234 (same two characters, same room, a robe sliding from a shoulder) **passed** | Evidence **against** a refusal rule for a moved garment on its own. The `garment-moved` class is therefore a conservative production choice, not a finding. |
| Seedance / Dola refusals for violence, injury, 18+ costume and "portrait protection" | **Reported by the owner; no refused prompt or message is stored in either repository.** Nothing here is claimed to be the cause of a specific Seedance refusal. Third-party reports describe a face-recognition filter on reference images and on the rendered face, and filters on both input and output; "portrait protection" is therefore not distinguishable from an 18+ refusal by its name. |
| "Money / transfer" wording as the cause of the refused Omni segment 49 | **Not supported**: the same sentence alone passed, it was refused inside the whispered-call setting, and other financial vocabulary appeared in many segments that passed (audit section 4.5). Finance dialogue is never touched, and no finance rule exists in the code on purpose. |

Of the 22 refused Idea002 prompts the depiction lint finds an over-specific depiction in 3 (258, 259, 235). The other 19 have no graphic class at all: 5 of them are the verified reference case, and for the remaining 14 no mechanism is known, so this contract is not their explanation and nothing here claims to fix them. Whether the lowered depictions are accepted is decided by a render, never by the gate.

## 3. The treatment of each function

`keep` = what must still be readable. `show` = how it is carried. A segment that has the function gets one positive sentence in CONSTRAINTS; a neutral segment gets nothing. The classes in the last column are what the gate refuses.

| Function (from the script's ACTION beats and the cast's ages, never from dialogue) | keep | show | refused as pipeline-added |
| --- | --- | --- | --- |
| **threat** — a weapon raised, aimed or pressed at a person (a weapon merely present is not a threat event) | who holds the power, who is threatened, how they answer (freeze, bargain, defy, move), what the audience waits for | the weapon carried low or levelled from arm's length; stance, gaze, a step closer, the target's reaction; a hostage is held by the arm, the weapon raised beside them toward the others | `weapon-contact`, `weapon-skin-sound`, `weapon-detail` (a muzzle, trigger or hammer framed; contact in the end state or final frame) |
| **fired** — a shot | that it is fired, by whom, who is hit, the loss | the shot as sound plus reactions (flinch, a cut-off call, a stagger, a turn toward it), then the aftermath | `impact` |
| **injury** | who is hurt, by whom, what it costs, how the others take it | a hand pressed to the place, a stagger, pallor, a dark stain on the cloth, a smear on the hand, others kneeling to help | `wound` (flowing or pooling blood, an open wound, a close-up of a wound) |
| **violence** — a slap, punch, shove, choke | who strikes whom, why now, the consequence | the swing, then the sound, the aftermath and the reactions (head turning, fallen glasses, a gasp, a hush); the contact is a sound or off frame | `strike-contact` (a palm meeting a cheek, a hand on a throat) |
| **intimacy** — a kiss, a bed, a borrowed shirt, two people in a bedroom | attraction, trust, tension, what changed between them | faces, breath, hands, eyeline; two-shot or over-the-shoulder; clothing in place, people dressed and on top of the covers | `exposure`, `garment-moved`, `strap-slip`, `bedding-cover`, `body-on-body`, `body-emphasis`. A bed, a kiss and a shirt are fine. |
| **minor** — a cast member under 18 (profile age or "teenager") or a school / child cue (a child in a photograph or a baby on a hip does not count) | the status pressure, contempt and fight-back at the weight the script gives them | ordinary age-appropriate clothes and poses; words, faces, posture, the watching crowd | `body-emphasis`, `garment-moved`, `exposure` in every segment with a young character. The sentence is written only beside another function: **students alone — a corridor, a classroom, a bullying scene without a blow — are not toned down.** Ordinary teenage affection (a glance, a hand, a brief kiss) stays. |
| **restraint** — a captive (**Omni only**) | that the person is held against their will, by whom, how they answer | held by the arm or walked forward, hands together in front | — (sentence only) |

Also in every segment of a pinned run: **`celebrity-anchor`** (plan text that models a face on a named real person) and **the event must survive** — if the script calls for a threat, a shot, an injury or a blow, the segment text must still show it (a weapon, a shot sound or a reaction, an effect on the body, a swing or an aftermath). A treatment that deletes the event fails the gate.

**Editor decisions** (never rewritten, never an age or plot change): a young character in an intimate setting (a bedroom, a kiss, an embrace) and violence, a weapon or a restraint against a young character. The audit lists them; the director writes the lowest level that keeps the function and leaves `// EDITOR: <beat> — <why>` in the plan part.

## 4. Authoring rules (the director, before the gate)

1. Write what the camera sees at the lowest level that still tells the story; add nothing to the script's own words. Check the chain: pressure → threatened → answer → escalation → what comes next.
2. A contact the script mentions ("sets it against his forehead", "brings the revolver to her temple") may be shown as the weapon levelled at the person from a short distance, or held raised beside a hostage and aimed at the others: the threat is the same, the frame is not. Do the same in the **end state, the final frame, the focus line and the sound line**, and in the next segment's start state — the audit of refused prompts found the contact image repeated in all of them.
3. One strong image per beat is enough. Do not describe the same injury or weapon in the composition, the action, the performance, the focus line and the hold.
4. Faces carry the drama: a threat or an intimate scene is played between the faces, not on the body or the weapon.
5. Planning-only fields (a performance's `stimulus` / `shift` in the Seedance format, `lens`, `eyeline`, `focus`) do not reach a Seedance prompt; in an Omni prompt they do. The gate judges what the platform is given.

## 5. Reference images (portrait / prominent-person refusals)

A refusal about a real or famous person is decided by the **image**. The verified case was a photoreal reference that read as a known person while every prompt that used it was innocent. What the pipeline does, without regenerating anything:

- `tools/reference-screen.mjs` (read-only) reports reference prompts that name a real person or ask for "a real, recognizable individual" (the Idea002 template did, in all 28 character references; the current Omni template says "one believable human being … a fictional minor character"), counts sketch against photoreal character references, and reads `source/reference-screening.json`.
- That ledger holds only the owner's own result on a test of the image (the platform's message, the date, the image's sha256). A current entry names every segment that uses the image, so **that one image is replaced and not N prompts reworded**; a changed image makes the entry stale and ignored. An image is replaced only when it was refused for its likeness, not when a segment was refused. The replacement is regenerated from the same prompt plus: an invented person with two or three distinctive features of their own, not modelled on any real or famous person.
- Seedance references are monochrome sketch sheets; Omni references are photoreal. The photoreal face is the kind that can read as a known person. No existing reference is regenerated by this contract.

## 6. Platform notes

| | Seedance (Dola) | Omni (Flash / Flow) |
| --- | --- | --- |
| Reference kind | monochrome graphite sheet, colours from the colour-lock panel | photoreal reference |
| What the evidence shows | nothing logged; the owner reports violence, injury, 18+ costume, "portrait protection" | a prominent-person refusal on one photoreal reference (verified); 11/12 zip-tie segments refused (correlation); refusals are refunded |
| Extra function | — | `restraint` |
| Pin | `input.contentTreatment` (new input: 1); gate 24 | opt-in; gate 26 on omni-prompt/2+, 25 on a legacy run |
| Not implemented here | — | the audit's recommendation to re-run an unchanged refused prompt up to 3 times in a clean environment (the same prompt passed and failed in the owner's tests); it is the owner's submission tool's job |

## 7. Applying and checking

- `node scripts/seedance.mjs validate plan.json --input input.json` → gate `depiction` on a pinned run. `node scripts/selftest.mjs` (Seedance) / `node tools/omni-depiction-test.mjs` (Omni workspace) test the contract on representative sentences and, for Omni, on the run's real segments.
- `node tools/depiction-audit.mjs` (read-only) lists, for an existing export, the segments that have a function, the ones whose prompt carries an over-specific depiction and the editor decisions.
- A finished film stays as it is until its pin is changed (`source/content-treatment.json`); then only the segments the audit lists are re-authored. `tools/direction-skeleton.mjs` prints the keep / show note above each flagged segment of a pinned run.
