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
    for (const [k, m] of lms.entries()) if (m && 'span' in m && !(isSpan(m.span) && m.span.every((p) => inside(size, p)))) err(`layout.landmarks[${k}].span`, `span: [[x1, y1], [x2, y2]], the two ends of a long landmark (a window wall, a counter) inside the place; leave it out for a small thing`);
    for (const v of ['primary', 'secondary']) { const c = l.layout.cameras?.[v]; if (isPt(c?.at) && !inside(size, c.at)) warnings.push({ rule: 'SP3D', where: at(i, `layout.cameras.${v}.at`), msg: 'the camera stands outside the place: only right for a view through a door or window' }); }
    if (!('ground' in l)) err('ground', 'ground is required (space3d): {rise, cameras?, fixtures?} with at: [x, y] on every anchor, in the same metres as layout');
    for (const [k, a] of (l.anchors || []).entries()) if (isPt(a?.at) && !inside(size, a.at)) err(`anchors[${k}].at`, `[${a.at}] is outside the place (0..${size.width} x 0..${size.depth} m)`);
    for (const [id, p] of Object.entries(l.ground?.fixtures || {})) if (isPt(p) && !inside(size, p)) err(`ground.fixtures.${id}`, `[${p}] is outside the place`);
    // Set dressing is built into the set (film-set rules, 2026-12-20): a fixed prop this place shows has its point, or the
    // 3D model and every camera view put it somewhere new each time.
    const fixedHere = new Set((l.states || []).flatMap((st) => Object.entries(st.depicts || {}).filter(([, v]) => v !== 'absent' && v?.present !== false).map(([id]) => id)));
    for (const id of fixedHere) if ((spec.props || []).find((p) => p.id === id)?.persistence === 'fixture' && !isPt(l.ground?.fixtures?.[id]) && !(l.layout.landmarks || []).some((m) => m.id === id)) err(`ground.fixtures.${id}`, `${id} is a fixed prop of this place (persistence fixture): give it its point [x, y] so the 3D set and every camera view keep it in one place`);
    const lk = l.layout.look_lock;
    if (lk !== undefined && !(lk && COMPASS8.includes(lk.toward) && (lk.within === undefined || (typeof lk.within === 'number' && lk.within >= 30 && lk.within <= 90)))) err('layout.look_lock', `look_lock: {toward: ${COMPASS8.join(' | ')}, within?: degrees each side, 30-90 (default 60)}, only when the script says where the camera always looks; otherwise leave it out`);
    boardCameraChecks(l, err);
  }
  return { errors, warnings };
}

// The two board cameras must agree with what the views say they show (PAM 2026-12-20, LAST ORBIT test): the secondary
// camera stood at the window looking back with no landmark in its frame, while views.*.camera said "the hatch at the
// left edge, the bench at the right edge" and visible_anchors listed places outside the lens. The image model, given
// a frame with nothing fixed in it and words that contradict the plan, mirrored the primary view; every camera view
// made from it came out flipped.
// A cinematographer's rules for a reference view an image model cannot flip (review 2026-12-20):
//  - a real lens, said in the prompt: 50-90 degrees across (about 34-18 mm full frame). Wider than that the model
//    draws a normal lens anyway and what the plan puts at the edges falls out of the picture;
//  - at least two landmarks well inside the frame (not in the outer 15 % of each half, at least 1.5 m away) and apart
//    from each other across the frame: one object alone does not say which side is left;
//  - the two board views share at least one of those landmarks: the thing that ties the reverse to the primary;
//  - the places people stand (visible_anchors) well inside the frame too, so a body there is not cut by the edge;
//  - the camera words say where it stands and which way it looks; left / right is computed from layout.
const DEG = 180 / Math.PI;
const COMPASS8 = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const isSpan = (s) => Array.isArray(s) && s.length === 2 && s.every(isPt);
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const bearing = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * DEG;
export const BOARD_FOV = 100; // layoutView's default in references.mjs (a space3d board camera must set its own)
export const BOARD_FOV_MIN = 50; export const BOARD_FOV_MAX = 90;
const EDGE = 0.85; const NEAR = 1.5;
export const fovMm = (fov) => Math.round(18 / Math.tan((fov / 2) / DEG));
// A landmark seen from a camera (B2, PAM 2026-12-20): a point, or a long thing (a window wall, a counter) by its `span`
// [[x1, y1], [x2, y2]] sampled along its length, so a window filling half the picture is not "out of frame" because its
// middle point is. seen: in the lens at all (a tenth of a long thing); well: inside the inner 85 % of the frame and
// 1.5 m or more away (three tenths of a long thing). rel / d are of the part the picture holds (its centre), so two
// long things are measured apart by what is shown; a landmark out of the frame keeps its own point.
const SAMPLES = 21;
export function markView(at, axis, fov, m) {
  const one = (p) => ({ rel: wrap(bearing(at, p) - axis), d: Math.hypot(p[0] - at[0], p[1] - at[1]) });
  const span = isSpan(m?.span);
  const q = span ? Array.from({ length: SAMPLES }, (_, i) => one([m.span[0][0] + ((m.span[1][0] - m.span[0][0]) * i) / (SAMPLES - 1), m.span[0][1] + ((m.span[1][1] - m.span[0][1]) * i) / (SAMPLES - 1)])) : isPt(m?.at) ? [one(m.at)] : [];
  if (!q.length) return null;
  const inn = q.filter((p) => Math.abs(p.rel) <= fov / 2 && p.d >= 1);
  const wel = q.filter((p) => Math.abs(p.rel) <= (EDGE * fov) / 2 && p.d >= NEAR);
  const part = wel.length ? wel : inn.length ? inn : [isPt(m.at) ? one(m.at) : q[(SAMPLES - 1) / 2]];
  const mean = (k) => part.reduce((s, p) => s + p[k], 0) / part.length;
  const extent = inn.length > 1 ? Math.max(...inn.map((p) => p.rel)) - Math.min(...inn.map((p) => p.rel)) : 0; // degrees of the frame it fills
  return { rel: mean('rel'), d: mean('d'), seen: inn.length / q.length >= (span ? 0.1 : 1), well: wel.length / q.length >= (span ? 0.3 : 1), extent };
}
export function boardFrame(c, points) {
  if (!c || !isPt(c.at) || !isPt(c.look) || (c.at[0] === c.look[0] && c.at[1] === c.look[1])) return null;
  const fov = typeof c.fov === 'number' ? c.fov : BOARD_FOV; const axis = bearing(c.at, c.look);
  return points.map((p) => ({ p, v: markView(c.at, axis, fov, p) })).filter((x) => x.v).map(({ p, v }) => ({ ...p, ...v }));
}
function boardCameraChecks(l, err) {
  // landmarks + fixed props; a fixture at a landmark's own point is that landmark
  const lms = (Array.isArray(l.layout?.landmarks) ? l.layout.landmarks : []).filter((m) => isPt(m?.at)).map((m) => ({ id: m.id, at: m.at, ...(isSpan(m.span) ? { span: m.span } : {}) }));
  const marks = [...lms, ...Object.entries(l.ground?.fixtures || {}).filter(([, at]) => isPt(at) && !lms.some((m) => Math.hypot(m.at[0] - at[0], m.at[1] - at[1]) < 0.3)).map(([id, at]) => ({ id, at }))];
  const well = {};
  for (const v of ['primary', 'secondary']) {
    const c = l.layout?.cameras?.[v]; const fr = boardFrame(c, marks); if (!fr) continue;
    const fov = c.fov;
    if (typeof fov !== 'number' || fov < BOARD_FOV_MIN || fov > BOARD_FOV_MAX) { err(`layout.cameras.${v}.fov`, `fov: the lens of the ${v} view in degrees across, ${BOARD_FOV_MIN}-${BOARD_FOV_MAX} (${fovMm(BOARD_FOV_MAX)}-${fovMm(BOARD_FOV_MIN)} mm full frame); an image model draws a normal lens, so a wider plan puts things at the edges that never appear`); continue; }
    const w = fr.filter((p) => p.well).sort((a, b) => a.rel - b.rel); well[v] = w;
    const spread = w.length >= 2 && w[w.length - 1].rel - w[0].rel >= fov / 6;
    const list = fr.map((p) => `${p.id} ${Math.round(p.rel)} deg, ${Math.round(p.d * 10) / 10} m`).join('; ');
    if (!spread) err(`layout.cameras.${v}`, `the ${v} view must hold at least two landmarks well inside its ${fov}-degree frame (within ${Math.round((EDGE * fov) / 2)} deg of its axis, at least ${NEAR} m away) and apart across the frame (at least ${Math.round(fov / 6)} deg): one object alone, or nothing, lets the image model flip the view. Now: ${list || 'no landmark'}. Move or turn the camera (a corner looking across the place holds more); if the side it faces has no fixed object, add the real fixed things of that wall to layout.landmarks (a door, lockers, a panel) — only what the script's place would have`);
    const anchors = (l.anchors || []).filter((a) => isPt(a?.at)).map((a) => ({ id: a.id, at: a.at }));
    const af = boardFrame(c, anchors) || [];
    for (const id of Array.isArray(l.views?.[v]?.visible_anchors) ? l.views[v].visible_anchors : []) {
      const a = af.find((x) => x.id === id);
      if (a && !(Math.abs(a.rel) <= (EDGE * fov) / 2)) err(`views.${v}.visible_anchors`, `${id} is ${Math.round(a.rel)} deg off the ${v} camera's axis: outside or at the edge of its ${fov}-degree frame (a person there is cut or missing). Drop it from visible_anchors, or move / turn the camera so it is within ${Math.round((EDGE * fov) / 2)} deg`);
    }
    const words = String(l.views?.[v]?.camera || '');
    if (/\b(left|right)\b/i.test(words)) err(`views.${v}.camera`, `say only where the camera stands and which compass way it looks (e.g. "from the south-east corner, looking north-west across the deck"); what is on the left or right of the frame is computed from layout, and words that disagree with it make the image model mirror the view`);
  }
  if (well.primary?.length && well.secondary?.length && !well.primary.some((p) => well.secondary.some((q) => q.id === p.id)))
    err('layout.cameras', `the primary and secondary views share no landmark well inside both frames (primary: ${well.primary.map((p) => p.id).join(', ')}; secondary: ${well.secondary.map((p) => p.id).join(', ')}): the reverse has nothing that ties it to the primary, and the image model mirrors the primary. Choose the secondary as an angled reverse (from a corner, roughly 110-160 deg from the primary's direction) that still holds one landmark of the primary`);
}

export function space3dBrief() {
  return `

## Space first (film.json "space3d": "v1")
Every location is one measured space; the pipeline makes a 3D overview of the empty place first and every camera view from it, so all shots of the place agree.
- \`layout\` is required on every location: \`size\` {width, depth} (metres; width from the west side to the east side, depth from the south side to the north side; the real size of the place), \`outdoor\`? true (no walls, no ceiling), \`landmarks\` [{id, what, where, at: [x, y], span?: [[x1, y1], [x2, y2]], short?}] (every door, window, stair and fixed object that sets the room, x east from the west side, y north from the south side; \`where\` in compass words, never left/right; \`span\` gives the two ends of a long thing such as a window wall or a counter, with \`at\` its middle), \`cameras\` {primary: {at, look, fov?}, secondary: {at, look, fov?}} (the two board views). Choose them like a cinematographer choosing reference set-ups: each has its lens \`fov\` (${BOARD_FOV_MIN}-${BOARD_FOV_MAX} degrees across, about ${fovMm(BOARD_FOV_MIN)}-${fovMm(BOARD_FOV_MAX)} mm), holds at least two landmarks well inside the frame and apart from each other (one object alone lets a picture be flipped), and the two share at least one of them; the secondary is an angled reverse from a corner (roughly 110-160 degrees from the primary's direction), not a straight 180-degree reverse into a bare wall. If the side a camera faces has no fixed object, add the real fixed things of that wall to \`landmarks\`. \`look_lock\`? {toward: a compass word, within?: degrees each side, default 60}: only when the script says where the camera always looks ("Camera always looks toward the window"); every shot camera must then look within it.
- \`ground\` is required on every location (\`rise\` 0 for a flat place) and every anchor has \`at\`, in the same metres as \`layout\`; a fixed prop has its point in \`ground.fixtures\`.
- \`views.primary.camera\` and \`views.secondary.camera\` describe the same two cameras as \`layout.cameras\`: only where each stands and which compass way it looks, never left / right (the pipeline computes what is on each side); \`visible_anchors\` lists only anchors inside that camera's lens.
- Leave \`board.generation\` out (chain): the overview comes first.
`;
}
