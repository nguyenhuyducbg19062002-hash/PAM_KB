// Curated LOCATION specs: one canonical space per location id, with NO PEOPLE in the reference (no people does not mean empty: see `decor` and `use`).
// EMPTY TEMPLATE. `node tools/pipeline.mjs prepare-assets` first extracts the location ids from the script into source/locations.auto.json
// (LOC-<SLUGLINE-NAME>); write one L(...) entry for EVERY id it lists, then `node tools/check-specs.mjs locations`.
// A worked example (3 locations, with their space plans) is in examples/selftest/tools/spec-locations.mjs.
//
//   L('LOC-ID', 'Display name', 'INT' | 'EXT', {          // intExt must equal what the script's slugline says
//     facts:    [{ scene: 'EP01-S1', quote: '<exact substring of ONE beat of that scene>' }],     // at least one; the scene must be a scene of this location
//     core:     'English description of what the place IS: its kind, period, materials, character (built from facts + the design the place needs; never names a character, never contains a person; never "shown empty" or "unset")',
//     decor:    'the STABLE DRESSING: furniture, fixtures and things that live here and look the same in every scene and every angle',   // source/location-use.json pinned: required
//               Dress it in LAYERS (walls · surfaces · floor · ceiling and light fittings · textiles · what is seen through each opening · two or three things that
//               say who uses the place · period and region), many short noun phrases, each with its place in the room in plain words. Kept in order is not empty.
//               When most scenes here play in one dressed state (a ballroom dressed for the wedding), that state is the decor of this film.
//               Read production/seedance/shuohao-skills/skills/seedance-production/references/set-dressing.md first.
//     use:      { by: 'who uses the place', for: 'what for', before: 'what was going on just before the scenes that use this image (an unfinished task, a half-full thing)', traces: 'the visible traces of that use: what is out, open, moved, half-done; placed by need and by the people who use it, not in even rows' },
//               Realism is not dirt, age or clutter: a clean, expensive place stays so, and still full of the things its users keep there. No object that carries writing (chart, label, sign) unless the script names it. Script objects stay objects ("Dishes stacked." is stacked dishes, not "stacked clean plates").
//               What changes from scene to scene (a spill, a party set-up, a moved table, rain) is NOT here: it belongs to that scene (scene-staging design.setting / items, scene-notes).
//     inferred: ['things in core / space the script does NOT state'],
//     light:    'the overall light of the space (time of day, mood); with a space plan the sources are space.lights',
//     finish:   'A' (lived-in, weathered) | 'B' (kept in order by its users; default),
//     space:    { ... }    // source/spatial-model.json pinned: REQUIRED, and it is the one source of where things are (tools/space.mjs):
//   })
//
// SPACE PLAN (pin source/spatial-model.json). Compass words are data: they never change with the camera. Everything that says where (the four panels of the image, the
// layout, every camera set-up's printed position and background, which side of the frame a person falls on) is computed from it. Under the pin do NOT write
// LOCATION_LAYOUT or `anchors` for the location (they are computed), and `core` places nothing (no left / right, no compass words).
//   space: {
//     orientation: 'compass' | 'local',   north: 'what north means' (local only, e.g. 'toward the stage'),
//     size:     { width: 4, depth: 30 },   // metres: width from the west wall to the east wall, depth from the south wall to the north wall (a guess is fine: put it in inferred)
//     shape:    'a long corridor running north to south, with a ceiling of fluorescent panels',   // the form in words; never the size (it lives in size)
//     sides:    { north: 'a corner turning toward the library', east: 'navy lockers with wood classroom doors between them', south: '…', west: '…' },   // noun phrases printed into prompts: no compass word, no left / right
//     openings: [{ id: 'MAIN-DOOR', kind: 'door' | 'double door' | 'window' | 'archway' | 'corridor' | 'stairs' | 'gate' | 'opening' | 'passage' | 'lift' | 'road' | 'path', what: 'the double door to the entrance hall', side: 'south', along?: 'west' | 'middle' | 'east' (or north / middle / south on an east or west side), leadsTo?: 'the entrance hall', state?: 'open' | 'closed' | 'ajar' (door, double door, gate, lift, window: how it is when a scene opens; a scene changes it in its staging `doors`), basis?: 'script' | 'inferred' }],
//     objects:  [{ id: 'SOFA', what: 'the long grey sofa', at: 'W' (a cell: NW N NE / W C E / SW S SE) | [x, y] (metres from the south-west corner), against?: 'west', faces?: 'east' | '<id>',
//                  size?: [0.9, 2.2] (footprint in metres, east-west by north-south; default 0.8 x 0.8), height?: 0.8 (metres; only an object with a height of 1.3 m or more can hide a person),
//                  fixed: true (no scene moves it) | false (movable), blocks?: true (people walk around it), basis?: 'script' | 'inferred' }],
//     zones:    [{ id: 'SOFA-AREA', what: 'the floor between the sofa and the low table', at: 'W' | [x, y] | '<object id>', use: 'sit and talk' }],     // at least one: where people will be
//     lights:   [{ kind: 'key' | 'fill' | 'practical', source: 'the tall windows', from: 'west' | 'above' | '<id>', quality: 'soft morning daylight, falling off toward the far wall' }],
//     views:    { establishing: { at: 'S' | '<id>', looks: 'north' }, side?: 'east', zone?: 'SOFA-AREA' },   // the camera of the ESTABLISHING panel; REVERSE, SIDE 90 and INTERACTION ZONE are computed
//   }
//
// Without the pin (older films): LOCATION_LAYOUT['LOC-ID'] = { near, far, left, right, center, zone } (all six non-empty, seen from the establishing viewpoint) and
// anchors: [['Label', 'what it is', 'script' | 'inferred'], ...] as before.

export const L = (id, name, intExt, o) => ({ id, name, intExt, finish: 'B', inferred: [], ...o });

export const LOCATIONS = [
];

export const LOCATION_LAYOUT = {
};
