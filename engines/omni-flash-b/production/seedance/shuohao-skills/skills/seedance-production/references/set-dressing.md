# Set dressing: a place that looks lived in, not an empty set

Read before writing `spec-locations.mjs` at `SPECS`. Governs `core`, `decor`, `use`, and `light` (which build the location reference image behind every cut in that place). Adds no gate.

## 1. "Kept in order" is not "empty"
`finish: 'B'` means clean and maintained, not bare. Even a spotless office or luxury room carries dense lived-in details (framed items, blotter, decanter, books, rug, curtains, practical lamps). Realism comes from authentic objects of use, not dirt.

## 2. Dress the place in layers
Populate each applicable layer based on owner, purpose, era, region, and wealth:

| Layer | Examples |
| --- | --- |
| **Walls** | Calendar, framed photos/certificates, hooks with aprons/coats, shelves, clock, mirror, panelling/tiles |
| **Surfaces** | Fruit bowl, radio, utensil jar, mail under a mug, potted herb on sill, bound ledgers |
| **Floor** | Worn runner, step stool, rug, crate/bag by pantry door |
| **Ceiling & light** | Practical fixtures (fluorescent tube, pendant lamp, desk lamp) — warm unless script specifies cold |
| **Textiles** | Curtains, blinds, cushions, tablecloth, bedding |
| **Through openings** | What shows through windows/doors (porch, fence, street buildings) for depth |
| **Owner & era/region** | 2–3 clues of trade, faith, family, or period/region |

Place items into `decor` (permanent across scenes) and `use.traces` (unfinished tasks, items left out/open) with plain spatial anchors (`"on the sill"`, `"on hooks by the back door"`).

## 3. Depth & dominant dressed state
- Frame foreground, midground (acting zone), and detailed background (`space.objects`, `views.establishing`); avoid bare stage-like walls.
- Temporary single-scene changes belong in `design.setting` / `scene-notes`; if *most* scenes use one dressed state (e.g., reception hall), put it in `decor`/`use` and note minority deviations in staging.

## 4. Invariants (enforced by `space.mjs` / `check-specs`)
- No people in location images; no readable text/signage unless scripted.
- No compass or `left`/`right` words in `decor`, and movable scene props belong in staging `items` (`propId` when curated), never in `decor`.
- Prefer concrete short noun phrases; dress exteriors with matching specificity (street furniture, foliage, parked vehicles, neighboring facades, sky).
