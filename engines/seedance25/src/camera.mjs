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
//   or, for a screen insert (a shot of a screen, page or photo alone, no one in frame), { insert: <display id> }: the
//   lens is square on that surface, close, the surface filling the frame. It stands to the surface, not to the room,
//   so no ground data is used (a flash of a monitor in another room, the-perfect-couple EP11-S2-B, 2026-12-21).
import { LOCATIVE } from './util.mjs';
const DEG = 180 / Math.PI;
export const CAM_HEIGHTS = ['ground', 'low', 'eye', 'high'];
const CAM_KEYS = ['from', 'over', 'toward', 'height', 'level'];
export const isInsertCam = (cam) => !!cam && typeof cam === 'object' && 'insert' in cam;
const LIFT = { ground: 0.25, low: 0.7, eye: 1.6, high: 2.5 }; // camera height above its floor (m)
const EYE = 1.55; // eye height of a standing person (m)
const FOV = { wide: 90, establishing: 90, group: 80, medium: 55, close: 35 };
const isPt = (p) => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === 'number' && Number.isFinite(n));
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const bearing = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]) * DEG; // 0 = north (+y), 90 = east (+x)
const noDot = (s) => String(s ?? '').trim().replace(/[\s.;,]+$/, '');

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
  if (!cam || typeof cam !== 'object' || Array.isArray(cam)) { E.push(issue('SP11', where, 'cam: {from | over, toward, height, level?} or {insert: display id}')); return; }
  if (isInsertCam(cam)) {
    if (typeof cam.insert !== 'string' || !cam.insert.trim()) E.push(issue('SP11', where, 'cam.insert: the id of the display (screen, page, photo) the shot frames'));
    const extra = Object.keys(cam).filter((k) => k !== 'insert');
    if (extra.length) E.push(issue('SP11', where, `cam.insert stands alone: the lens is square on the surface (${extra.join(', ')} not used)`));
    return;
  }
  for (const k of Object.keys(cam)) if (!CAM_KEYS.includes(k)) E.push(issue('SP11', where, `"${k}" is not a cam field (${CAM_KEYS.join(', ')})`));
  if (!!cam.from === !!cam.over) E.push(issue('SP11', where, 'cam needs exactly one of from (a camera place, an anchor or CHAR-id for that person\'s eye line) or over (CHAR-id: just behind that person)'));
  if (!cam.toward || (Array.isArray(cam.toward) && !cam.toward.length)) E.push(issue('SP11', where, 'cam.toward: the person, people or place the camera looks at'));
  if (!CAM_HEIGHTS.includes(cam.height) && !String(cam.from || '').startsWith('CHAR-')) E.push(issue('SP11', where, `cam.height must be ${CAM_HEIGHTS.join(' | ')}`));
  if ('level' in cam && typeof cam.level !== 'number') E.push(issue('SP11', where, 'cam.level: the anchor level whose height the camera stands at (a number)'));
}

// The location's ground data, or null when it has none (then cam is not used for that location).
export function groundOf(loc) {
  const g = loc?.ground; if (!g || typeof g.rise !== 'number') return null;
  const anchors = new Map((loc.anchors || []).filter((a) => isPt(a?.at)).map((a) => [a.id, { at: a.at, level: typeof a.level === 'number' ? a.level : 0, desc: a.desc, room: a.room ?? null }]));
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
function facingAngle(G, p, pos, props, people) {
  const m = /^(toward|away_from):(.+)$/.exec(p?.facing || ''); if (!m) return null; // no ledger facing: unknown
  const t = m[2].startsWith('CHAR-') ? G.anchors.get(people?.[m[2]]?.anchor)?.at : m[2].startsWith('PROP-') ? (G.anchors.get(props?.[m[2]]?.at)?.at || G.fixtures.get(m[2])) : G.anchors.get(m[2])?.at;
  if (!t || Math.hypot(t[0] - pos.x, t[1] - pos.y) < 0.3) return null; // one anchor for both: the plan has no direction between them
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
  else if (G.anchors.has(cam.from)) { const a = G.anchors.get(cam.from); at = a.at; floor = a.level * G.rise; 
    // Not what a person there has at their back ("facing down the table, the tall windows behind"): said of a camera, it
    // put the windows behind the people the camera looks at (a-chair-for-grandpa clip 024).
    words = noDot(a.desc || `at the ${cam.from.replace(/-/g, ' ')}`).replace(/,[^,]*\bbehind$/, ''); }
  else errs.push(`from "${cam.from}": not a camera place, an anchor or a person of the location`);
  if (typeof cam.level === 'number') floor = cam.level * G.rise;
  if (!at || !look) return { errs };
  const z = eye ? floor + EYE : floor + LIFT[cam.height || 'eye'];
  if (Math.hypot(look[0] - at[0], look[1] - at[1]) < 0.3) {
    // P2 (2026-12-15): over or from one person toward another at the same anchor is a normal dialogue angle. The ground
    // plan has one point for both, so it cannot check it; the words ("behind Lena, looking at Damon") are enough.
    // A two-shot from beside them is the same case.
    // So is a camera straight above or below what it looks at (up or down a ladder, a shaft, a stairwell).
    if (cam.over || eye || Math.abs(look[2] - z) > 1.5 || [].concat(cam.toward).some((t) => String(t).startsWith('CHAR-'))) return { errs, C: { at, z, floor, look, words, eye, near: true } };
    return { errs: [...errs, `the camera stands at the place it looks at: give another camera place or anchor`] };
  }
  return { errs, C: { at, z, floor, look, words, eye, fov: FOV[shotType] || 55, axis: bearing(at, look) } };
}

// Every present named person, seen from the camera.
export function cameraView({ loc, cam, people, props, shotType, skip = () => false }) {
  const G = groundOf(loc); if (!G || !cam) return null;
  const { errs, C } = resolve(G, cam, people, shotType);
  if (!C) return { errs, seen: [] };
  if (C.near) return { errs, C, G, seen: [] };
  const seen = [];
  for (const [w, p] of Object.entries(people || {})) {
    if (p?.presence !== 'present' || skip(w)) continue;
    const pos = placeOf(G, p); if (!pos) continue;
    const d = Math.hypot(pos.x - C.at[0], pos.y - C.at[1]);
    if (C.eye && d < 0.3) continue; // beside the person whose eyes these are: the plan cannot say in or out of frame
    const rel = wrap(bearing(C.at, [pos.x, pos.y]) - C.axis);
    const f = facingAngle(G, p, pos, props, people);
    const turn = f === null || d < 0.3 ? null : Math.abs(wrap(bearing([pos.x, pos.y], C.at) - f)); // 0 = square to the camera
    seen.push({ who: w, pos, d, rel, turn, inFrame: d >= 0.3 && Math.abs(rel) <= C.fov / 2 + 8, edge: d >= 0.3 && Math.abs(rel) <= C.fov / 2 + 25, behind: d < 0.3 || Math.abs(rel) > 100 });
  }
  return { errs, C, G, seen: seen.sort((a, b) => a.rel - b.rel) };
}

// CAM1: cam does not resolve on the ground plan. CAM2: a cast member the camera cannot see (behind it, or out of
// frame; a body, back or blurred read may sit at the frame edge). CAM3: a face read while the body (ledger facing)
// is turned more than 135° from the camera, which no head turn shows; a body turned to another person is a warning
// (`warn`): people turn to each other and away while they play, a fixture stays where it is.
export function checkCamera({ loc, shot, people, props, nameOf, where, issue, warn = null }) {
  const E = [];
  if (!shot.cam || isInsertCam(shot.cam)) return E;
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
    else if (c.read === 'face' && o.turn !== null && o.turn > 135 && /:CHAR-/.test(people[c.who].facing)) warn?.push(issue('CAM3', where, `${nameOf(c.who)}'s face is read, but ${nameOf(c.who)} is turned to ${nameOf(people[c.who].facing.split(':')[1])} with their back to this camera: take the other side, or have them turn in this shot`));
    else if (c.read === 'face' && o.turn !== null && o.turn > 135) E.push(issue('CAM3', where, `${nameOf(c.who)}'s face is read, but the body is turned ${Math.round(o.turn)}° away from the camera (ledger facing ${people[c.who].facing}): place the camera in front of or beside the body; never move the person`));
  }
  return E;
}

// The camera sentence: where the camera stands and where it looks; then, only when two or more cast members stand at
// different places in frame, their frame sides (left to right) and who is in the foreground. People who move in
// this shot are not given a side (the Now sentence says where they end).
// parts: the pieces instead of the sentence, so the compiler can say a spot once per clip.
export function cameraSentence({ loc, shot, people, props, nameOf, moving = () => false, spread = () => false, parts: asParts = false }) {
  if (isInsertCam(shot.cam)) return null;
  const V = cameraView({ loc, cam: shot.cam, people, props, shotType: shot.shot_type });
  if (!V?.C) return null;
  const { C, G } = V; const cam = shot.cam;
  const placeWords = (id) => { const a = G.anchors.get(id); return a?.desc ? noDot(a.desc) : `the ${String(id).replace(/-/g, ' ')}`; };
  const levelWords = (n) => { const a = [...G.anchors.values()].find((x) => x.level === n && x.desc); return a ? `level with ${noDot(a.desc).replace(LOCATIVE, '').trim()}` : null; };
  // "in front of the wall" without its "in" is "the front of the wall" (the-bus-that-never-stopped EP14-S1-B, 2026-12-25).
  const name = (t) => bareName(t).replace(/^front of /, 'the front of ');
  const bareName = (t) => (Array.isArray(t) ? t.map((y) => name(y)).join(' and ') : String(t).startsWith('CHAR-') ? nameOf(t) : G.cameras.has(t) ? noDot(G.cameras.get(t).words).replace(LOCATIVE, '').trim() : placeWords(t).replace(LOCATIVE, '').trim());
  // At eye height on one floor the plan knows no more than the place looked at: how high a windshield or a grate is it does
  // not say, so no tilt is claimed. A tilt is said for a low or high camera, and between floors.
  const level = (cam.height || 'eye') === 'eye' && Math.abs(C.look[2] - C.floor) <= EYE + 0.1;
  const tz = level ? 0 : C.look[2] - C.z; const dir = tz > 0.4 ? 'up at' : tz < -0.4 ? 'down at' : 'at';
  const height = { ground: 'at ground level', low: 'low', eye: 'at eye level', high: 'high' }[cam.height] || 'at eye level';
  const where = cam.over ? `behind ${nameOf(cam.over)}` : C.eye ? `at ${nameOf(cam.from)}'s eye line` : `${height} ${C.words}${typeof cam.level === 'number' && levelWords(cam.level) ? `, ${levelWords(cam.level)}` : ''}`;
  let s = `Camera ${where}, looking ${dir} ${name(cam.toward)}`;
  // Frame sides: cast members in frame, at distinct places, who do not move in this shot.
  const cast = (shot.cast || []).filter((c) => c.read !== 'offscreen' && c.who !== cam.from).map((c) => ({ c, o: V.seen.find((x) => x.who === c.who) })).filter((x) => x.o && !x.o.behind && (x.o.inFrame || x.o.edge) && !moving(x.c.who));
  // In the foreground = near the camera and nearer than whoever the shot is about; someone blurred behind them is not.
  const subject = Math.min(...cast.filter((x) => ['face', 'body'].includes(x.c.read)).map((x) => x.o.d));
  const fg = cast.filter((x) => x.o.d < 2.2 && x.o.d < subject && ['back', 'blurred'].includes(x.c.read)).map((x) => x.c.who);
  const placesInFrame = new Set(cast.map((x) => x.o.pos.anchor));
  const parts = [];
  // Over a shoulder (someone in the foreground) the subject is the frame: no sides are said.
  if (!fg.length && cast.length >= 2 && placesInFrame.size >= 2) {
    // A group sits on more than its one anchor (men along both sides of a table): it has no side of the picture.
    const sorted = cast.filter((x) => !spread(x.c.who)).sort((a, b) => a.o.rel - b.o.rel);
    const byPlace = new Map(); for (const x of sorted) if (!byPlace.has(x.o.pos.anchor)) byPlace.set(x.o.pos.anchor, x);
    const ends = [...byPlace.values()];
    const left = ends[0]; const right = ends[ends.length - 1];
    // Only an unshared place gets a side: two people on one anchor have no side between them in the data.
    const solo = (x) => cast.filter((y) => y.o.pos.anchor === x.o.pos.anchor).length === 1;
    // Both ends on their own place and clearly apart (5° or more); one person in line behind another has no side.
    if (left && solo(left) && solo(right) && right.o.rel - left.o.rel >= 5) {
      // In a group the one on the camera's own axis (the head of a table seen from its foot) is in the middle.
      const mid = (x) => cast.length > 2 && Math.abs(x.o.rel) < 3;
      if (!mid(left)) parts.push(`${nameOf(left.c.who)} at frame left`);
      if (!mid(right)) parts.push(`${nameOf(right.c.who)} at frame right`);
    }
  }
  for (const w of fg) parts.push(`${nameOf(w)} in the foreground`);
  // What stands behind the people looked at: the place of the plan nearest the camera's axis beyond them. A spot alone
  // ("at eye level at the grate") left the model to choose the wall, and it put people before the wrong door (2026-12-18).
  let behind = null;
  const subj = [].concat(cam.toward).map((t) => V.seen.find((o) => o.who === t)).filter(Boolean);
  if (C.axis !== undefined && subj.length && subj.length === [].concat(cam.toward).length) {
    const far = Math.max(...subj.map((o) => o.d)); const here = new Set(subj.map((o) => o.pos.anchor));
    const rooms = new Set([...here].map((id) => G.anchors.get(id)?.room ?? null)); // a wall stands between two rooms
    const b = [...G.anchors].filter(([id, a]) => !here.has(id) && rooms.has(a.room) && a.level * G.rise === C.floor).map(([id, a]) => ({ id, d: Math.hypot(a.at[0] - C.at[0], a.at[1] - C.at[1]), off: Math.abs(wrap(bearing(C.at, a.at) - C.axis)) }))
      .filter((a) => a.d > far + 1 && a.off <= 15).sort((p, q) => p.off - q.off)[0];
    // "beside the head chair on the window side": the side is of the spot, not of the chair.
    if (b) behind = placeWords(b.id).replace(/^(beside\b.*?)\s+on the [^,]*\bside\b/, '$1').replace(LOCATIVE, '').replace(/,.*$|\s+(?:facing|looking)\b.*$/, '').trim();
  }
  if (asParts) return { where, behind, dir, target: name(cam.toward), toward: [].concat(cam.toward), sides: parts };
  if (parts.length) s += `; ${parts.join(', ')}`;
  return `${s}.`;
}
