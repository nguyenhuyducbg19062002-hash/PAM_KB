// Curated asset specification for LOCATIONS (and the prompt-building helpers shared with PROPS).
//
// Every location has:
//   facts   [{ scene, quote }]   exact words from the script that describe the space. `check-assets.mjs` verifies each quote
//                                is a substring of the real script beat of that scene — facts cannot be invented here.
//   core    English reference description. It is built from `facts` plus the MINIMUM generic realisation an image model
//           needs to draw a coherent room (marked in `inferred`). It never names a character and never contains a person.
//   inferred  list of things in `core` that the script does NOT state (so a reviewer can see exactly what was assumed).
//   finish  'B' well-kept / 'A' lived-in surface treatment, from novel-art/scene-pass.md.
// Temporary story state (fire, smoke, a fallen shelf, rain) is NOT drawn into the reference: the reference carries the
// canonical, calm space; the video prompt supplies the temporary state.

// Surface-treatment sentences (novel-art/scene-pass.md: A lived-in, B well-kept) — chosen per space.
export const FINISH = {
  A: 'Weathered, lived-in materials: chipped paint, water stains, patina on metal, worn wood grain, dust in corners; nothing looks factory-new.',
  B: 'Well-kept, actively maintained materials with an even sheen and tight joinery; wear confined to the traffic a space like this really takes.',
};

export const L = (id, name, intExt, o) => ({ id, name, intExt, finish: 'B', inferred: [], ...o });

import { LOCATIONS } from './spec-locations.mjs';
export { LOCATIONS };
