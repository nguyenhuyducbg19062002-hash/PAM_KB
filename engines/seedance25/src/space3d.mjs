// Space first (PAM Studio, 2026-12-18; film.json "space3d": "v1", set for every new film by tools/production_preset.mjs).
// Every location is built as ONE measured space before any camera looks at it: references.json locations[].layout
// (size in metres, landmarks at [x, y], the two board cameras) and ground (every anchor at [x, y]) are required, and
// the board chain starts with a 3D overview of the empty place (board-work/<LOC>.space.png, envSpacePrompt in
// references.mjs). The primary and secondary views are then made from that overview, so every later camera sees the
// same room. Both Seedance routes (888api-30img, happywan-45s) use this unchanged. Without the flag nothing here runs
// and every brief and prompt is byte-identical (locked and control films keep their film.json).
const isPt = (p) => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === 'number' && Number.isFinite(n));
const pos = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

export const space3dOn = (film) => film?.space3d === 'v1';

// The size of a location's space: layout.size {width (west to east), depth (south to north)} in metres.
export const spaceSize = (l) => (pos(l?.layout?.size?.width) && pos(l?.layout?.size?.depth) ? l.layout.size : null);

// Where a point is in words: a cell of a 3x3 grid (compass words, never left/right) and its distance from two walls.
export function cellWords(size, p) {
  const col = p[0] < size.width / 3 ? 'west' : p[0] > (2 * size.width) / 3 ? 'east' : '';
  const row = p[1] < size.depth / 3 ? 'south' : p[1] > (2 * size.depth) / 3 ? 'north' : '';
  const cell = row || col ? `${row}${row && col ? '-' : ''}${col}` : 'centre';
  const r = (n) => Math.round(n * 10) / 10;
  return `${cell === 'centre' ? 'the centre' : `the ${cell} part`}, about ${r(p[0])} m from the west side and ${r(p[1])} m from the south side`;
}

// Errors in the shape of validateReferenceSpecV2 ({rule, where, msg}); warnings for what is legal but risky.
export function validateSpace3d(spec) {
  const errors = []; const warnings = [];
  const at = (i, f) => `references/references.json locations[${i}]${f ? '.' + f : ''}`;
  const inside = (size, p) => p[0] >= -0.5 && p[1] >= -0.5 && p[0] <= size.width + 0.5 && p[1] <= size.depth + 0.5;
  for (const [i, l] of (spec?.locations || []).entries()) {
    const err = (f, msg) => errors.push({ rule: 'SP3D', where: at(i, f), msg });
    if (l.board?.generation === 'one-pass') err('board.generation', 'a space3d film builds every location by chain (3D overview first, then the two views): leave board.generation out');
    if (!l.layout || typeof l.layout !== 'object') { err('layout', 'layout is required (space3d): {size: {width, depth}, outdoor?, landmarks: [{id, what, where, at: [x, y]}], cameras: {primary: {at, look, fov?}, secondary: {...}}}'); continue; }
    const size = spaceSize(l);
    if (!size) { err('layout.size', 'size: {width, depth} in metres (width west to east, depth south to north), the real size of the place'); continue; }
    if ('outdoor' in l.layout && typeof l.layout.outdoor !== 'boolean') err('layout.outdoor', 'outdoor: true for a place with no walls and no ceiling (a street, a square), or leave it out');
    const lms = Array.isArray(l.layout.landmarks) ? l.layout.landmarks : [];
    if (lms.length < 2) err('layout.landmarks', 'at least two landmarks (every door, window and fixed object that sets the room)');
    for (const [k, m] of lms.entries()) if (isPt(m?.at) && !inside(size, m.at)) err(`layout.landmarks[${k}].at`, `[${m.at}] is outside the place (0..${size.width} x 0..${size.depth} m)`);
    for (const v of ['primary', 'secondary']) { const c = l.layout.cameras?.[v]; if (isPt(c?.at) && !inside(size, c.at)) warnings.push({ rule: 'SP3D', where: at(i, `layout.cameras.${v}.at`), msg: 'the camera stands outside the place: only right for a view through a door or window' }); }
    if (!('ground' in l)) err('ground', 'ground is required (space3d): {rise, cameras?, fixtures?} with at: [x, y] on every anchor, in the same metres as layout');
    for (const [k, a] of (l.anchors || []).entries()) if (isPt(a?.at) && !inside(size, a.at)) err(`anchors[${k}].at`, `[${a.at}] is outside the place (0..${size.width} x 0..${size.depth} m)`);
    for (const [id, p] of Object.entries(l.ground?.fixtures || {})) if (isPt(p) && !inside(size, p)) err(`ground.fixtures.${id}`, `[${p}] is outside the place`);
  }
  return { errors, warnings };
}

export function space3dBrief() {
  return `

## Space first (film.json "space3d": "v1")
Every location is one measured space; the pipeline makes a 3D overview of the empty place first and every camera view from it, so all shots of the place agree.
- \`layout\` is required on every location: \`size\` {width, depth} (metres; width from the west side to the east side, depth from the south side to the north side; the real size of the place), \`outdoor\`? true (no walls, no ceiling), \`landmarks\` [{id, what, where, at: [x, y], short?}] (every door, window, stair and fixed object that sets the room, x east from the west side, y north from the south side; \`where\` in compass words, never left/right), \`cameras\` {primary: {at, look, fov?}, secondary: {at, look, fov?}} (the two board views; they must share at least one landmark; the secondary looks roughly the other way).
- \`ground\` is required on every location (\`rise\` 0 for a flat place) and every anchor has \`at\`, in the same metres as \`layout\`; a fixed prop has its point in \`ground.fixtures\`.
- \`views.primary.camera\` and \`views.secondary.camera\` describe the same two cameras as \`layout.cameras\`.
- Leave \`board.generation\` out (chain): the overview comes first.
`;
}
