// Camera as data (Owner 2026-11-27, Director unlocked for this; CAMERA_AS_DATA_PROPOSAL.md).
// A shot may carry `cam` {from | over, toward, height, level?}. With the location's `ground` data (anchors[].at,
// ground.rise, ground.cameras) one geometry function says, for each person, whether the camera sees them, on which
// side, near or far, and whether their body (ledger facing) is turned to or away from the camera. The checker
// reports what a camera cannot show (CAM1-CAM3); the compiler writes one short camera sentence from the same data,
// in place of the camera words the Director used to write. Nothing is read from prose.
//
// references.json locations[].ground (optional):
//   { rise: metres per anchor level, cameras: { <id>: { at: [x, y], level?, words } }, fixtures?: { <PROP-id>: [x, y] } }
//   and anchors[].at: [x, y]. `fixtures` places the fixed objects a facing can point at (a statue has no anchor).
// shots[].cam (optional): { from: camera id | anchor id | CHAR-id (that person's eye line), over?: CHAR-id (instead of
//   from: just behind that person), toward: CHAR-id | anchor id | camera id | [CHAR-id, ...], height: ground|low|eye|high,
//   level?: n (the camera stands at the height of anchor level n) }
import { createHash } from 'node:crypto';
import { markView } from './space3d.mjs';
const DEG = 180 / Math.PI;
export const CAM_HEIGHTS = ['ground', 'low', 'eye', 'high'];
const CAM_KEYS = ['from', 'over', 'toward', 'height', 'level', 'lens'];
const LIFT = { ground: 0.25, low: 0.7, eye: 1.6, high: 2.5 }; // camera height above its floor (m)
const EYE = 1.55; // eye height of a standing person (m)
const FOV = { wide: 90, establishing: 90, group: 80, medium: 55, close: 35 };
const isPt = (p) => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === 'number' && Number.isFinite(n));
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const bearing = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]) * DEG; // 0 = north (+y), 90 = east (+x)
const noDot = (s) => String(s ?? '').trim().replace(/[\s.;,]+$/, '');
const LOCATIVE = /^(on|onto|at|by|beside|near|in|inside|against|under|behind|before|outside|atop|over|above|below|across|along|between|next to|in front of)\s+/i;

// The people a shot's camera sees: where they are at the shot's start, except a move that ends in this shot,
// which counts where it ends (the shot shows the person arriving). `moving` = a move that starts but does not end here.
export function camPeople(sh, byId) {
  const people = { ...(sh?.before?.people || {}) };
  const done = new Set(sh?.completes || []);
  const moves = (id) => ['anchor', 'scene_presence'].includes(byId.get(id)?.attr);
  for (const id of done) if (moves(id)) { const w = byId.get(id).who; if (sh.after?.people?.[w]) people[w] = sh.after.people[w]; }
  const moving = new Set((sh?.playing || []).filter((id) => moves(id) && !done.has(id)).map((id) => byId.get(id).who));
  return { people, moving: (w) => moving.has(w) };
}

// Shape only (shots.mjs, SP11): the references are checked against the location in checkCamera (CAM1).
export function cameraShape(cam, where, E, issue) {
  if (!cam || typeof cam !== 'object' || Array.isArray(cam)) { E.push(issue('SP11', where, 'cam: {from | over, toward, height, level?}')); return; }
  for (const k of Object.keys(cam)) if (!CAM_KEYS.includes(k)) E.push(issue('SP11', where, `"${k}" is not a cam field (${CAM_KEYS.join(', ')})`));
  if (!!cam.from === !!cam.over) E.push(issue('SP11', where, 'cam needs exactly one of from (a camera place, an anchor or CHAR-id for that person\'s eye line) or over (CHAR-id: just behind that person)'));
  if (!cam.toward || (Array.isArray(cam.toward) && !cam.toward.length)) E.push(issue('SP11', where, 'cam.toward: the person, people or place the camera looks at'));
  if (!CAM_HEIGHTS.includes(cam.height) && !String(cam.from || '').startsWith('CHAR-')) E.push(issue('SP11', where, `cam.height must be ${CAM_HEIGHTS.join(' | ')}`));
  if ('level' in cam && typeof cam.level !== 'number') E.push(issue('SP11', where, 'cam.level: the anchor level whose height the camera stands at (a number)'));
  if ('lens' in cam && !(typeof cam.lens === 'number' && cam.lens >= 14 && cam.lens <= 200)) E.push(issue('SP11', where, 'cam.lens: the focal length in mm, full-frame equivalent (14-200)'));
}

// The location's ground data, or null when it has none (then cam is not used for that location).
export function groundOf(loc) {
  const g = loc?.ground; if (!g || typeof g.rise !== 'number') return null;
  const anchors = new Map((loc.anchors || []).filter((a) => isPt(a?.at)).map((a) => [a.id, { at: a.at, level: typeof a.level === 'number' ? a.level : 0, desc: a.desc }]));
  const cameras = new Map(Object.entries(g.cameras || {}).filter(([, c]) => isPt(c?.at)).map(([id, c]) => [id, { at: c.at, level: typeof c.level === 'number' ? c.level : 0, words: c.words }]));
  const fixtures = new Map(Object.entries(g.fixtures || {}).filter(([, p]) => isPt(p)));
  return { rise: g.rise, anchors, cameras, fixtures, loc };
}

// references.json check (RF15): ground data that the geometry can use.
export function groundShape(l, w, err) {
  if (!('ground' in l)) return;
  const g = l.ground;
  if (!g || typeof g.rise !== 'number' || g.rise < 0) err('RF15', w('ground.rise'), 'ground.rise: metres of height per anchor level (0 for a flat place)');
  for (const [id, c] of Object.entries(g?.cameras || {})) {
    if (!isPt(c?.at)) err('RF15', w(`ground.cameras.${id}.at`), 'at: [x, y] (x east, y north, metres)');
    if (typeof c?.words !== 'string' || !c.words.trim()) err('RF15', w(`ground.cameras.${id}.words`), 'words: where this camera stands, for the prompt (e.g. "in the square before the pedestal")');
  }
  for (const [id, p] of Object.entries(g?.fixtures || {})) if (!/^PROP-/.test(id) || !isPt(p)) err('RF15', w(`ground.fixtures.${id}`), 'fixtures: {PROP-id: [x, y]} for fixed objects a facing points at');
  const missing = (l.anchors || []).filter((a) => !isPt(a?.at)).map((a) => a?.id);
  if (missing.length) err('RF15', w('anchors'), `with ground data every anchor needs at: [x, y] (missing: ${missing.join(', ')})`);
}

// Where a person stands: their anchor point and floor height. Two people on one anchor share the point (a position
// phrase such as "at Richard's left hand" is not turned into numbers), so no side is said between them.
function placeOf(G, p) { const a = G.anchors.get(p?.anchor); return a ? { x: a.at[0], y: a.at[1], z: a.level * G.rise, anchor: p.anchor } : null; }
function facingAngle(G, p, pos, props) {
  const m = /^(toward|away_from):(.+)$/.exec(p?.facing || ''); if (!m) return null; // no ledger facing: unknown
  const t = m[2].startsWith('PROP-') ? (G.anchors.get(props?.[m[2]]?.at)?.at || G.fixtures.get(m[2])) : G.anchors.get(m[2])?.at;
  if (!t) return null;
  const b = bearing([pos.x, pos.y], t);
  return m[1] === 'toward' ? b : wrap(b + 180);
}

function resolve(G, cam, people, shotType) {
  const errs = [];
  const target = (t) => {
    if (Array.isArray(t)) { const ps = t.map(target).filter(Boolean); return ps.length ? ps.reduce((a, p) => [a[0] + p[0] / ps.length, a[1] + p[1] / ps.length, a[2] + p[2] / ps.length], [0, 0, 0]) : null; }
    if (String(t).startsWith('CHAR-')) { const q = placeOf(G, people[t]); if (!q) errs.push(`toward ${t}: not present here or not on an anchor with a ground point`); return q ? [q.x, q.y, q.z + EYE] : null; }
    const a = G.anchors.get(t) || G.cameras.get(t); if (!a) { errs.push(`toward "${t}": not an anchor or camera place of the location`); return null; }
    return [a.at[0], a.at[1], a.level * G.rise + 1];
  };
  const look = target(cam.toward);
  let at = null; let floor = 0; let words = ''; let eye = false;
  if (cam.over) {
    const q = placeOf(G, people[cam.over]);
    if (!q) errs.push(`over ${cam.over}: not present here or not on an anchor with a ground point`);
    else if (look) { const d = Math.hypot(q.x - look[0], q.y - look[1]) || 1; at = [q.x + ((q.x - look[0]) / d) * 0.9, q.y + ((q.y - look[1]) / d) * 0.9]; floor = q.z; }
  } else if (String(cam.from).startsWith('CHAR-')) {
    const q = placeOf(G, people[cam.from]); eye = true;
    if (!q) errs.push(`from ${cam.from}: not present here or not on an anchor with a ground point`); else { at = [q.x, q.y]; floor = q.z; }
  } else if (G.cameras.has(cam.from)) { const c = G.cameras.get(cam.from); at = c.at; floor = c.level * G.rise; words = noDot(c.words); }
  else if (G.anchors.has(cam.from)) { const a = G.anchors.get(cam.from); at = a.at; floor = a.level * G.rise; words = noDot(a.desc || `at the ${cam.from.replace(/-/g, ' ')}`); }
  else errs.push(`from "${cam.from}": not a camera place, an anchor or a person of the location`);
  if (typeof cam.level === 'number') floor = cam.level * G.rise;
  if (!at || !look) return { errs };
  if (Math.hypot(look[0] - at[0], look[1] - at[1]) < 0.3) return { errs: [...errs, 'the camera stands where it looks'] };
  const z = eye ? floor + EYE : floor + LIFT[cam.height || 'eye'];
  // Space first (space3d v1, 2026-12-18): a shot with a lens has the field of view of that lens on a full-frame sensor.
  return { errs, C: { at, z, floor, look, words, eye, fov: cam.lens ? lensFov(cam.lens) : FOV[shotType] || 55, axis: bearing(at, look) } };
}

// Every present named person, seen from the camera.
export function cameraView({ loc, cam, people, props, shotType, skip = () => false }) {
  const G = groundOf(loc); if (!G || !cam) return null;
  const { errs, C } = resolve(G, cam, people, shotType);
  if (!C) return { errs, seen: [] };
  const seen = [];
  for (const [w, p] of Object.entries(people || {})) {
    if (p?.presence !== 'present' || skip(w)) continue;
    const pos = placeOf(G, p); if (!pos) continue;
    const d = Math.hypot(pos.x - C.at[0], pos.y - C.at[1]);
    const rel = wrap(bearing(C.at, [pos.x, pos.y]) - C.axis);
    const f = facingAngle(G, p, pos, props);
    const turn = f === null || d < 0.3 ? null : Math.abs(wrap(bearing([pos.x, pos.y], C.at) - f)); // 0 = square to the camera
    seen.push({ who: w, pos, d, rel, turn, inFrame: d >= 0.3 && Math.abs(rel) <= C.fov / 2 + 8, edge: d >= 0.3 && Math.abs(rel) <= C.fov / 2 + 25, behind: d < 0.3 || Math.abs(rel) > 100 });
  }
  return { errs, C, G, seen: seen.sort((a, b) => a.rel - b.rel) };
}

// CAM1: cam does not resolve on the ground plan. CAM2: a cast member the camera cannot see (behind it, or out of
// frame; a body, back or blurred read may sit at the frame edge). CAM3: a face read while the body (ledger facing)
// is turned more than 135° from the camera, which no head turn shows.
export function checkCamera({ loc, shot, people, props, nameOf, where, issue }) {
  const E = [];
  if (!shot.cam) return E;
  if (!groundOf(loc)) { E.push(issue('CAM1', where, `cam is set but location ${loc?.id ?? '?'} has no ground data (references.json ground + anchors[].at)`)); return E; }
  const V = cameraView({ loc, cam: shot.cam, people, props, shotType: shot.shot_type });
  for (const e of V.errs) E.push(issue('CAM1', where, e));
  if (!V.C) return E;
  for (const c of shot.cast || []) {
    if (c.read === 'offscreen') continue;
    if (c.who === shot.cam.over || c.who === shot.cam.from) { if (c.who === shot.cam.from) E.push(issue('CAM2', where, `${nameOf(c.who)} is the camera's eye line, so cannot be in cast`)); continue; }
    const o = V.seen.find((x) => x.who === c.who); if (!o) continue;
    if (o.behind) E.push(issue('CAM2', where, `${nameOf(c.who)} is in cast but behind the camera`));
    else if (!(o.inFrame || (o.edge && c.read !== 'face'))) E.push(issue('CAM2', where, `${nameOf(c.who)} is in cast but out of frame (${Math.round(Math.abs(o.rel))}° off the camera's axis)`));
    else if (c.read === 'face' && o.turn !== null && o.turn > 135) E.push(issue('CAM3', where, `${nameOf(c.who)}'s face is read, but the body is turned ${Math.round(o.turn)}° away from the camera (ledger facing ${people[c.who].facing}): place the camera in front of or beside the body; never move the person`));
  }
  return E;
}

// The camera sentence: where the camera stands and where it looks; then, only when two or more cast members stand at
// different places in frame, their frame sides (left to right) and who is in the foreground. People who move in
// this shot are not given a side (the Now sentence says where they end).
// parts (lean prompt, cut v1 films): the pieces instead of the sentence, so the compiler can say a spot once per clip.
export function cameraSentence({ loc, shot, people, props, nameOf, moving = () => false, parts: asParts = false }) {
  const V = cameraView({ loc, cam: shot.cam, people, props, shotType: shot.shot_type });
  if (!V?.C) return null;
  const { C, G } = V; const cam = shot.cam;
  const placeWords = (id) => { const a = G.anchors.get(id); return a?.desc ? noDot(a.desc) : `the ${String(id).replace(/-/g, ' ')}`; };
  const levelWords = (n) => { const a = [...G.anchors.values()].find((x) => x.level === n && x.desc); return a ? `level with ${noDot(a.desc).replace(LOCATIVE, '')}` : null; };
  const name = (t) => (Array.isArray(t) ? t.map(name).join(' and ') : String(t).startsWith('CHAR-') ? nameOf(t) : G.cameras.has(t) ? noDot(G.cameras.get(t).words).replace(LOCATIVE, '') : placeWords(t).replace(LOCATIVE, ''));
  const tz = C.look[2] - C.z; const dir = tz > 0.4 ? 'up at' : tz < -0.4 ? 'down at' : 'at';
  const height = { ground: 'at ground level', low: 'low', eye: 'at eye level', high: 'high' }[cam.height] || 'at eye level';
  const where = cam.over ? `behind ${nameOf(cam.over)}` : C.eye ? `at ${nameOf(cam.from)}'s eye line` : `${height} ${C.words}${typeof cam.level === 'number' && levelWords(cam.level) ? `, ${levelWords(cam.level)}` : ''}`;
  const lens = cam.lens ? `${cam.lens} mm lens` : '';
  let s = `Camera ${where}${lens ? `, ${lens}` : ''}, looking ${dir} ${name(cam.toward)}`;
  // Frame sides: cast members in frame, at distinct places, who do not move in this shot.
  const cast = (shot.cast || []).filter((c) => c.read !== 'offscreen' && c.who !== cam.from).map((c) => ({ c, o: V.seen.find((x) => x.who === c.who) })).filter((x) => x.o && !x.o.behind && (x.o.inFrame || x.o.edge) && !moving(x.c.who));
  const fg = cast.filter((x) => x.o.d < 2.2 && ['back', 'blurred'].includes(x.c.read)).map((x) => x.c.who);
  const placesInFrame = new Set(cast.map((x) => x.o.pos.anchor));
  const parts = [];
  // Over a shoulder (someone in the foreground) the subject is the frame: no sides are said.
  if (!fg.length && cast.length >= 2 && placesInFrame.size >= 2) {
    const sorted = [...cast].sort((a, b) => a.o.rel - b.o.rel);
    const byPlace = new Map(); for (const x of sorted) if (!byPlace.has(x.o.pos.anchor)) byPlace.set(x.o.pos.anchor, x);
    const ends = [...byPlace.values()];
    const left = ends[0]; const right = ends[ends.length - 1];
    // Only an unshared place gets a side: two people on one anchor have no side between them in the data.
    const solo = (x) => cast.filter((y) => y.o.pos.anchor === x.o.pos.anchor).length === 1;
    // Both ends on their own place and clearly apart (5° or more); one person in line behind another has no side.
    if (solo(left) && solo(right) && right.o.rel - left.o.rel >= 5) parts.push(`${nameOf(left.c.who)} at frame left`, `${nameOf(right.c.who)} at frame right`);
  }
  for (const w of fg) parts.push(`${nameOf(w)} in the foreground`);
  if (asParts) return { where, dir, target: name(cam.toward), toward: [].concat(cam.toward), sides: parts, ...(lens ? { lens } : {}) };
  if (parts.length) s += `; ${parts.join(', ')}`;
  return `${s}.`;
}

// ---- Space first (space3d v1, PAM Studio 2026-12-18): axis and cut notes (warnings, never a refusal) -------------
// Horizontal field of view of a full-frame lens (36 mm wide sensor).
export function lensFov(mm) { return Math.round(2 * Math.atan(18 / mm) * DEG); }
// views: [{k, shot, V (cameraView), people}] of one segment in shot order. CAM4: two people seen together (a two-shot
// or over a shoulder) from the other side of the line between them than an earlier shot of the same pair: they swap
// frame sides. CAM5: two shots in a row on the same subject, same size, with the camera turned by less than 30 degrees
// and moved less than a metre: it reads as a jump cut. A deliberate break is allowed (camera-placement card).
export function axisNotes(views, { nameOf, where }) {
  const W = []; const sideOf = new Map();
  const ptOf = (v, w) => { const p = v.people?.[w]; const a = p && v.V?.G?.anchors.get(p.anchor); return a ? a.at : null; };
  for (const v of views) {
    if (!v.V?.C) continue;
    const cast = (v.shot.cast || []).filter((c) => c.read !== 'offscreen' && c.who !== v.shot.cam?.from).map((c) => c.who);
    const pair = [...new Set([...(v.shot.cam?.over ? [v.shot.cam.over] : []), ...cast])].sort();
    if (pair.length !== 2) continue;
    const A = ptOf(v, pair[0]); const B = ptOf(v, pair[1]);
    if (!A || !B || Math.hypot(B[0] - A[0], B[1] - A[1]) < 0.3) continue;
    const C = v.V.C.at; const cross = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
    if (Math.abs(cross) < 0.3) continue; // on the line: a neutral shot
    const key = pair.join('|'); const side = Math.sign(cross); const first = sideOf.get(key);
    if (!first) sideOf.set(key, { side, k: v.k });
    else if (first.side !== side) W.push({ rule: 'CAM4', where: where(v.k), msg: `the camera crosses the line between ${nameOf(pair[0])} and ${nameOf(pair[1])} (shot ${first.k + 1} sees them from the other side): they swap frame sides; keep the camera on one side, or cross only on screen when the scene turns and say why in the shot's note` });
  }
  for (let i = 1; i < views.length; i++) {
    const a = views[i - 1]; const b = views[i];
    if (!a.V?.C || !b.V?.C || b.k !== a.k + 1) continue;
    if (JSON.stringify(a.shot.cam?.toward) !== JSON.stringify(b.shot.cam?.toward) || a.shot.shot_type !== b.shot.shot_type || (a.shot.cam?.lens ?? 0) !== (b.shot.cam?.lens ?? 0)) continue;
    const turn = Math.abs(wrap(b.V.C.axis - a.V.C.axis)); const moved = Math.hypot(b.V.C.at[0] - a.V.C.at[0], b.V.C.at[1] - a.V.C.at[1]);
    if (turn < 30 && moved < 1) W.push({ rule: 'CAM5', where: where(b.k), msg: `same subject and size as shot ${a.k + 1} with the camera turned only ${Math.round(turn)}°: a jump cut; change the angle by 30° or more, or the size / lens by a clear step` });
  }
  return W;
}

// The camera view image of one camera setup (space3d v1): one id per location and cam (place, target, height, lens),
// the same in the board prompts and in the resolver, so a view made once serves every shot that uses that setup.
export function plateKey(locId, cam) {
  const c = { from: cam?.from ?? null, over: cam?.over ?? null, toward: cam?.toward ?? null, height: cam?.height ?? null, level: cam?.level ?? null, lens: cam?.lens ?? null };
  return `${locId}.cam-${createHash('sha256').update(JSON.stringify(c)).digest('hex').slice(0, 6)}`;
}

// Space first v2 (PAM 19/12/2026, docs/PHAN-TICH-ANH-GOC-QUAY-2026-12-18.md steps 2 + 4): the image model ignored the lens
// (a 90 mm setup came back as the wide primary view) and every lens of one spot was its own image (148 images for 10 clips).
// Now one WIDE image (24 mm) per camera spot and direction: the spot on a 0.75 m grid, the height to 0.5 m, the direction
// to 22.5 degrees. Every shot whose camera falls in that cell binds that image; the shot's own size / lens stays in its text.
export const VIEW_LENS = 24;
export const VIEW_FOV = lensFov(VIEW_LENS);
const GRID = 0.75; const STEP = 22.5;
export function viewOf(locId, C) {
  if (!C || !isPt(C.at)) return null;
  const at = C.at.map((v) => Math.round(Math.round(v / GRID) * GRID * 100) / 100);
  const z = Math.round(C.z * 2) / 2;
  const axis = (((Math.round(C.axis / STEP) * STEP) % 360) + 360) % 360;
  const key = `${locId}.view-${createHash('sha256').update(JSON.stringify({ at, z, axis })).digest('hex').slice(0, 6)}`;
  return { key, at, z, axis, fov: VIEW_FOV };
}
// B1 (PAM 2026-12-20): the script's camera direction ("Camera always looks toward the window"), references.json
// layout.look_lock {toward: a compass word, within?: degrees each side, default 60}. Shots against it are refused (CAM6).
const COMPASS_DEG = { north: 0, 'north-east': 45, east: 90, 'south-east': 135, south: 180, 'south-west': 225, west: 270, 'north-west': 315 };
export function lockOf(loc) {
  const k = loc?.layout?.look_lock; if (!k || !(k.toward in COMPASS_DEG)) return null;
  return { toward: k.toward, axis: COMPASS_DEG[k.toward], within: typeof k.within === 'number' ? k.within : 60 };
}
export const inLock = (lock, axis) => !lock || Math.abs(wrap(axis - lock.axis)) <= lock.within;

// B3 (PAM 2026-12-20, director's rule): the wide view image of a shot must hold two fixed landmarks well inside its
// frame, apart across it, or the image model has nothing to fix left and right and flips it (LAST ORBIT: view-1c30ed,
// view-324ad9). When the shot's own direction does not, the view turns by 22.5 degrees from the same spot (so the
// side of the line between two people and their turn to the camera do not change), if every person of the shot stays
// well inside the frame and the script's direction allows it. None does: a close shot gets no view image (its
// background is soft; the location board stays), any other shot is refused in the lint (CAM7). A view that repeats a
// board view (direction within 30 degrees, and the same LONG landmark straight ahead in both, within 15 degrees and filling
// two fifths of the frame) is held by that picture and needs no more (LAST ORBIT: every view from the south end looking at
// the window wall came back right with the window alone). A small thing ahead is not enough: things beside it can swap.
const TURNS = [22.5, -22.5]; // one grid step: the shot's own words still hold (director review 2026-12-20)
const IN = 0.85;
const closeShot = (shot) => shot?.shot_type === 'close' || (shot?.cam?.lens ?? 0) >= 50;
function viewMarks(loc) {
  const lms = (loc.layout?.landmarks || []).filter((m) => isPt(m?.at));
  const fx = Object.values(loc.ground?.fixtures || {}).filter((p) => isPt(p) && !lms.some((m) => Math.hypot(m.at[0] - p[0], m.at[1] - p[1]) < 0.3)).map((at) => ({ at }));
  return [...lms, ...fx];
}
function repeatsBoard(loc, v, marks) {
  return ['primary', 'secondary'].some((b) => {
    const c = loc.layout?.cameras?.[b]; if (!isPt(c?.at) || !isPt(c?.look) || typeof c.fov !== 'number') return false;
    const axis = bearing(c.at, c.look);
    const ahead = (q, fov) => q?.well && Math.abs(q.rel) <= 15 && q.extent >= 0.4 * fov;
    return Math.abs(wrap(axis - v.axis)) <= 30 && marks.some((m) => m.span && ahead(markView(v.at, v.axis, v.fov, m), v.fov) && ahead(markView(c.at, axis, c.fov, m), c.fov));
  });
}
function holdsTwo(v, marks) {
  const w = marks.map((m) => markView(v.at, v.axis, v.fov, m)).filter((x) => x?.well).sort((a, b) => a.rel - b.rel);
  return w.length >= 2 && w[w.length - 1].rel - w[0].rel >= v.fov / 6;
}
// The view of one shot: its camera resolved on the ground plan (people where that shot's camera sees them), then its cell.
export function shotView(loc, shot, people) {
  const V = cameraView({ loc, cam: shot?.cam, people: people || {}, props: {}, shotType: shot?.shot_type });
  const C = V?.C; if (!C) return null;
  const base = viewOf(loc.id, C);
  const marks = viewMarks(loc);
  if (marks.length < 2 || holdsTwo(base, marks) || repeatsBoard(loc, base, marks)) return base; // a place with no measured layout: as before
  const lock = lockOf(loc);
  const cast = new Set((shot.cast || []).filter((c) => c.read !== 'offscreen' && c.who !== shot.cam?.from).map((c) => c.who));
  // the people the shot shows (a shot with no cast list: everyone in its frame)
  const pts = V.seen.filter((o) => (cast.size ? cast.has(o.who) : o.inFrame)).map((o) => [o.pos.x, o.pos.y]);
  for (const t of TURNS) {
    const v = viewOf(loc.id, { ...C, axis: C.axis + t });
    if (!inLock(lock, v.axis) || !holdsTwo(v, marks)) continue;
    if (pts.every((p) => Math.abs(wrap(bearing(v.at, p) - v.axis)) <= (IN * v.fov) / 2)) return { ...v, turned: t };
  }
  return { ...base, poor: true, close: closeShot(shot) };
}
