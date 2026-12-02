# Set dressing: a place that looks lived in, not an empty set

Added 2026-12-02 (app owner request: "bối cảnh nhìn hơi sơ sài"). Read it before you write `spec-locations.mjs` at SPECS. It adds no gate and no count;
it is about the words of `core`, `decor`, `use` and `light`, which become the location reference image, and every video cut in that place is drawn on top of
that image. A thin description gives a bare room (blank walls, an empty floor, three pieces of furniture), and the video then shows that bare room in every
scene. The render of IDEA 22 (LOC-1, a frontier office: a stove, a desk, a safe and four bare walls) is the example of what this page prevents.

## 1. "Kept in order" is not "empty"

`finish: 'B'` means the people who use the place keep it clean. It does not mean few things. A banker's office is spotless and full: framed certificates,
a leather blotter, a decanter on a side table, rows of bound reports, a rug, curtains, a lamp already on. Realism is not dirt; it is the amount of life a
real place carries. A clean, expensive place stays clean and expensive, and it is still full.

## 2. Dress the place in layers

For each location, go through the layers below and write what this place has in each one. Choose things that follow from who uses the place, what for,
the period, the region and the money (rich, getting by, poor). Not every layer exists everywhere (a field has no ceiling); skip what does not.

| Layer | What to think of | Example (a working-class kitchen, Savannah, now) |
| --- | --- | --- |
| Walls | what hangs or leans there: pictures, a calendar, shelves, hooks, a clock, a mirror, a noticeboard, panelling, tiles, wallpaper and its wear | a wall calendar from the church, a row of hooks with aprons and a dish towel, a framed school photo |
| Surfaces | what lives on tables, counters, desks, sills, shelves | a fruit bowl, a radio, a jar of wooden spoons, mail weighed down by a coffee mug, a potted herb on the sill |
| Floor | what covers or stands on it | a worn runner by the sink, a step stool, a bag of potatoes by the pantry door |
| Ceiling and light fittings | the fittings, which are also the practical light sources | a fluorescent tube over the sink, a pendant lamp over the table |
| Textiles | curtains, blinds, rugs, cushions, tablecloths, bedding | a checked tablecloth, short curtains on a tension rod |
| Through the openings | what is seen through each window and door: this gives depth to every shot that looks that way | the back porch and a chain-link fence through the window over the sink |
| The owner | two or three things that say who uses this place (trade, age, taste, faith, family) | a church fan on the counter, a magnet-covered fridge with a grandchild's drawing |
| Period and region | things that fix the time and the place | a box fan in the window, a sweet-tea pitcher |

Write them into `decor` (what stays the same in every scene) and `use.traces` (what is out, open, half-done because of the work that was going on).
Give each thing a place in the room in plain words ("on the sill", "on the hooks by the back door"), never left / right or compass words in `decor`.

## 3. Depth: something near, something far

A real place has things at every distance from the camera. When you design the space plan (`objects`, `views`), make sure the establishing view has a
foreground (the corner of a table, a chair back, a plant), a middle ground (where people will be) and a background (a wall with life on it, a window with a
view, a doorway into another room). A room seen from the doorway with nothing between the lens and the far wall reads as a stage set.

## 4. The state most scenes play in

`decor` is what stays the same; a one-off change (a spill, rain) belongs to the scene. But when most of the scenes that use a place play in one dressed
state (a ballroom dressed for the wedding: white roses on every table, a cake, a dance floor; a funeral parlour with the casket and the flowers; a
restaurant during service), that state IS the place for this film: write it into `decor` and `use`, so the reference image shows the dressed room and not
the bare hall the morning before. Scenes in another state (the room before the guests arrive, after the party) say what differs in their staging.

## 5. Unchanged rules

- No people in the image. No object that carries readable writing unless the script names it. Script objects stay as the script gives them.
- Every thing has one place, the same in every panel. Movable objects of a scene stay in the scene's staging `items`, never in `decor` (else they are drawn twice).
- Keep each item a short noun phrase. Many short things beat a few long sentences: the image model draws nouns, not adjectives.
- Exterior places get the same care: the street furniture, signs of the season, vehicles, what grows, the buildings across the road, the sky.
