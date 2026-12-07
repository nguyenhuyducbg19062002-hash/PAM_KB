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

Place items into `decor` (permanent across scenes) and `use.traces` (unfinished tasks, items left out/open) with plain spatial anchors (`"on the sill"`, `"on hooks by the back door"` — never `left`/`right`/compass words in `decor`).

## 3. Depth: foreground, midground, background
In `space.objects` and `views.establishing`, frame a foreground element (table corner, chair back, plant), midground (acting zone), and detailed background (dressed wall, window view, doorway). Avoid empty stage-like walls.

## 4. Dominant dressed state
Temporary single-scene changes belong in `design.setting` / `scene-notes`. However, if *most* scenes in a location occur in one dressed state (e.g., a wedding reception hall, funeral parlor), put that state in `decor` and `use`, noting deviations in the minority scenes' staging.

## 5. Invariants
- No people in location images; no readable text/signage unless scripted.
- Movable scene props stay in staging `items`, never in `decor` (prevents duplicates).
- Prefer many short concrete noun phrases over long adjectives; dress exteriors with the same specificity (street furniture, foliage, parked vehicles, neighboring facades, sky).
