# Sensitive scenes: keep the event, choose the depiction

Opt-in via `source/content-treatment.json` (`{ "contentTreatment": 1 }`) → gate `depiction` (`scripts/depiction.mjs`). Never deletes a script event or edits dialogue; lowers graphic pipeline-added specificity so pressure, power, escalation, and aftermath remain readable.

## Treatment by function
| Function (from action beats / minor age) | Keep readable | Show via | Refused as pipeline-added |
| --- | --- | --- | --- |
| **threat** | Power, target, response, stakes | Weapon carried low or levelled from arm's length; stance, gaze, step closer | `weapon-contact`, `weapon-skin-sound`, `weapon-detail` (muzzle/trigger/hammer framed or contact in hold) |
| **fired** | Shot fired, shooter, who is hit, loss | Sound + reactions (flinch, cut-off call, stagger, turn) + aftermath | `impact` |
| **injury** | Who is hurt, by whom, cost, reactions | Hand pressed to spot, stagger, pallor, dark cloth stain, kneeling helpers | `wound` (flowing/pooling blood, open wound, wound close-up) |
| **violence** | Attacker, victim, trigger, consequence | Swing, sound, aftermath (head turn, fallen glasses, gasp, hush) | `strike-contact` (palm-on-cheek, hand-on-throat) |
| **intimacy** | Attraction, trust, tension, shift | Faces, breath, hands, eyeline; dressed, on top of covers | `exposure`, `garment-moved`, `strap-slip`, `bedding-cover`, `body-on-body`, `body-emphasis` |
| **minor** | Status pressure, contempt, fight-back | Age-appropriate clothes/poses, words, faces, posture | `body-emphasis`, `garment-moved`, `exposure` beside another function |
| **restraint** (Omni) | Held against will, captor, answer | Held by arm or walked forward, hands together in front | Positive constraint sentence only |

Also enforced: no `celebrity-anchor` (real person named as face model), and the script event must remain visible in the segment.

## Authoring & Reference Screening
1. **Consistent restraint across all fields:** keep contact/weapon detail out of `endHold`, `endState`, `focus`, `sfx`, and next `startState`. Describe each event once per beat rather than repeating it across composition, action, performance, and hold.
2. **Editor flags:** if a minor appears in an intimate, violent, weapon, or restraint beat, use the lowest level preserving the story function and leave `// EDITOR: <beat> — <why>` in the plan file.
3. **Prominent-person reference refusals:** if Flow refuses a character reference image for likeness (`tools/reference-screen.mjs`, `source/reference-screening.json`), replace **that reference image** with an invented person having 2–3 distinct features rather than rewriting N video prompts.
