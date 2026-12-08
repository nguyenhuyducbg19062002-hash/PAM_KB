// Spatial model: ONE source of truth for the space of a location (pin source/spatial-model.json { "spatialModel": 1 }; a film without the file builds exactly as before).
//
// Why (docs/audit-2026-11-08-khong-gian/BAO-CAO.md): the space of a place was written three times in one spec (`core` prose, LOCATION_LAYOUT seen from one
// viewpoint, `anchors`), reached the engine as an id and a name only, and every later step wrote the room again in its own prose. "Left" meant left from
// whichever viewpoint the writer imagined, so the sources disagreed.
//
// Second pass (docs/audit-2026-11-08-khong-gian/BAO-CAO-2.md): the first model worked on a unit square with a 3x3 grid and a fixed step of 0.12, so a corridor
// of thirty metres by four was a square, two people of one cell stood on one point, the facing of a person was computed and never used, an over-the-shoulder
// shot printed "looking at" the person whose shoulder it was, and the camera was named after the nearest object however far it was. Now:
//   * the space has a real size in metres (`size`); every point is in metres, x east from the west wall, y north from the south wall;
//   * a place is a cell, a point [x, y], an object / opening / zone, or a person, plus an optional side (8 directions) and distance (`dist`, metres);
//   * ONE function sees the space from a camera (`frameOf`): for every person their distance, depth, bearing, side of the frame, order left to right,
//     relation to the lens (faces it, back to it, profile), layer (foreground / midground / background), what hides them, and what is behind them
//     (`backgroundOf`, a ray to the walls). Every caller (the printed camera position, the checks of a cut, the author sheet, the four LOC panels) uses it;
//   * an over-the-shoulder camera is its own form: { over, shoulder: left | right, toward } (behind the shoulder of one person, toward another);
//   * a camera may move inside a cut: view.to is where it ends.
//
// With the pin, a location spec carries `space` (compass words: they never change with the camera), and everything else is computed from it:
//   space: {
//     orientation: 'compass' | 'local',  north: 'what north means' (required for local: 'toward the stage'),
//     size:     { width, depth }   metres: width from the west wall to the east wall, depth from the south wall to the north wall
//     shape:    'a long corridor with a ceiling of fluorescent panels'   (the form in words; the size lives in size only)
//     sides:    { north, east, south, west }   what each boundary IS, as a noun phrase printed into prompts (no compass words, no left/right)
//     openings: [{ id, kind, what, side, along?, leadsTo?, state?, basis? }]   along = which end of that side (default middle);
//                 state = open | closed | ajar (a door, double door, gate, lift or window): how it is when a scene opens; a scene changes it in its staging (doors)
//     objects:  [{ id, what, at, against?, faces?, size?, height?, fixed, blocks?, basis? }]
//                 at = a cell (NW N NE / W C E / SW S SE) or a point [x, y]; size = [east-west, north-south] footprint in metres (default 0.8 x 0.8);
//                 height = metres (only an object with a height can hide a person); fixed: true = part of the place, false = movable by a scene
//     zones:    [{ id, what, at, use }]        where people stand, sit, walk, meet; at = a cell, a point or an object / opening id
//     lights:   [{ kind: key | fill | practical, source, from, quality }]
//     views:    { establishing: { at, looks }, side?, zone? }   the camera of the four panels of the location image
//   }
// What a scene changes (a person, a glass put down, a movable chair) lives in the scene's staging sheet, never in `space`: a fixed object cannot be moved by a scene.
// A scene object (staging items: what, at, moves by beat) is never in the image of the place (its decor and traces of use are checked): every medium or wide
// camera names it where it is, so it neither vanishes from a cut that does not mention it nor is drawn twice.
//
// Honesty: the four panels of a generated image are a picture of this plan, not a measurement. Code checks the words against the plan; whether a render drew the
// plan is seen only by looking at the image. Heights of people are not known (sitting, standing, kneeling), so "hidden" is a warning, never a refusal.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { mayMove, moversOf } from '../../production/seedance/shuohao-skills/skills/seedance-production/scripts/stagingchecks.mjs';

export const spatialModelOn = (trial) => {
  const f = join(trial, 'source', 'spatial-model.json');
  return existsSync(f) && Number(JSON.parse(readFileSync(f, 'utf8')).spatialModel) >= 1;
};

export const SIDES = ['north', 'east', 'south', 'west'];
export const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const DIR_VEC = Object.fromEntries(DIRS.map((d, i) => [d, [Math.round(Math.sin((i * Math.PI) / 4) * 1e9) / 1e9, Math.round(Math.cos((i * Math.PI) / 4) * 1e9) / 1e9]]));
/** the nine cells as fractions of the room (x east, y north); a cell's point in metres is this times the size */
export const CELLS = { NW: [1 / 6, 5 / 6], N: [0.5, 5 / 6], NE: [5 / 6, 5 / 6], W: [1 / 6, 0.5], C: [0.5, 0.5], E: [5 / 6, 0.5], SW: [1 / 6, 1 / 6], S: [0.5, 1 / 6], SE: [5 / 6, 1 / 6] };
const CELL_WORDS = { NW: 'the north-west corner', N: 'the north end', NE: 'the north-east corner', W: 'the west side', C: 'the middle', E: 'the east side', SW: 'the south-west corner', S: 'the south end', SE: 'the south-east corner' };
const CELLS_ON = { north: ['NW', 'N', 'NE'], south: ['SW', 'S', 'SE'], east: ['NE', 'E', 'SE'], west: ['NW', 'W', 'SW'] };
const ALONG = { north: ['west', 'middle', 'east'], south: ['west', 'middle', 'east'], east: ['north', 'middle', 'south'], west: ['north', 'middle', 'south'] };
export const OPENING_KINDS = ['door', 'double door', 'window', 'archway', 'corridor', 'stairs', 'gate', 'opening', 'passage', 'lift', 'road', 'path'];
export const LIGHT_KINDS = ['key', 'fill', 'practical'];
// doors (2026-11-08, after a render of the-last-key: the prompt never said the hall door was open, nor where it stood in the frame, so the model drew a shut door
// beside the woman who was to walk out through it). A door's state is data (space default, staging changes by beat) and every camera names the ways through it
// sees: which side of the frame, how far back, open or shut.
export const DOOR_STATES = ['open', 'closed', 'ajar'];
const CLOSABLE_KINDS = ['door', 'double door', 'gate', 'lift', 'window'];
const PASSABLE_KINDS = ['door', 'double door', 'gate', 'archway', 'opening', 'passage', 'lift', 'corridor', 'stairs']; // ways a person goes through: named when in the picture
const STATE_WORDS = { open: 'standing open', closed: 'shut', ajar: 'standing ajar' };
const DOOR_HALF = 0.45; // half the width of a way through (metres): seen when any part of it is in the picture
const DOOR_BESIDE = 1.0; // a person in the picture this close to a way through stands beside it: the door is placed by them, not by metres
const DOORS = Symbol('doors'); // the state of the openings at one moment, carried on the people object of that moment (a symbol: never a person to Object.entries)
const COMPASS_RE = /\b(?:north|south|east|west)(?:ern|ward|wards)?\b/i;
const LEFT_RIGHT_RE = /\b(?:left|right)\b/i;
const SIZE_WORDS_RE = /\b(?:\d+(?:[.,]\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|hundred)\s*(?:-\s*)?(?:m\b|metres?|meters?|feet|foot|ft\b|yards?)|\bby (?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty)\b/i;
const ID_RE = /^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*$/;
const PRINTED_MAX_WORDS = 12; // a side or a thing is named in the printed position of every camera that sees it: short, or the prompt grows with repeated description
const CLOSE_SIZES = /^(?:close|extreme-close|insert|detail|macro)/;

// distances in metres (the defaults when a place gives a side and no dist)
const GAP = {
  person: { person: 1.0, object: 0.45, opening: 0.7, other: 0.6 }, // a person by another person (two people talking), at the edge of an object, by a door, in a cell
  camera: { person: 1.5, object: 0.8, opening: 1.0, other: 0.6 },  // a camera by a person (a medium shot), by an object
};
export const SAME_SPOT = 0.3;   // two people closer than this stand on one spot
const BODY_HALF = 0.25;         // half the width of a person seen from any side
const CENTRE_DEG = 6;           // within this bearing a person is in the centre of the frame
const DEFAULT_FOV = 60;         // horizontal field of view when the cut gives no lens (degrees)
const OTS_BACK = 0.7;           // an over-the-shoulder camera stands this far behind the person ...
const OTS_SIDE = 0.45;          // ... and this far out to the side of their shoulder (the shoulder fills one edge of the frame, the other person stays clear of it)
const PERSON_MARGIN = 0.2;      // a person keeps this far from a wall
const CAMERA_MARGIN = 0.1;
const DEFAULT_FOOTPRINT = [0.8, 0.8];

const filled = (s) => typeof s === 'string' && s.trim().length > 0;
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const addv = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const len = (a) => Math.hypot(a[0], a[1]);
const unit = (a) => { const l = len(a); return l ? [a[0] / l, a[1] / l] : [0, 1]; };
const rightOf = (look) => [look[1], -look[0]];  // the right hand of someone looking along `look` (x east, y north)
const leftOf = (look) => [-look[1], look[0]];
const deg = (r) => (r * 180) / Math.PI;
const noTag = (s) => String(s ?? '').replace(/^@/, '');
const isPoint = (v) => Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && Number.isFinite(n));
const m1 = (v) => Math.round(v * 10) / 10;

/** the 8-direction name nearest to a vector */
export function dirOf(v) {
  const a = Math.atan2(v[0], v[1]); // 0 = north, clockwise
  return DIRS[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
}
const opposite = (d) => DIRS[(DIRS.indexOf(d) + 4) % 8];

/* ---------------------------------------------------------------- the location spec ---------------------------------------------------------------- */

const idsOf = (sp) => [...(sp?.openings ?? []), ...(sp?.objects ?? []), ...(sp?.zones ?? [])].map((x) => x?.id);
const findId = (sp, id) => (sp?.openings ?? []).find((x) => x.id === id) ?? (sp?.objects ?? []).find((x) => x.id === id) ?? (sp?.zones ?? []).find((x) => x.id === id) ?? null;
const kindOf = (sp, id) => ((sp?.openings ?? []).some((x) => x.id === id) ? 'opening' : (sp?.objects ?? []).some((x) => x.id === id) ? 'object' : (sp?.zones ?? []).some((x) => x.id === id) ? 'zone' : null);

/** the size of a space in metres: [width west→east, depth south→north] */
export const sizeOf = (sp) => [Number(sp?.size?.width) > 0 ? Number(sp.size.width) : 10, Number(sp?.size?.depth) > 0 ? Number(sp.size.depth) : 10];
const insideRoom = (sp, p) => { const [W, D] = sizeOf(sp); return p[0] >= 0 && p[0] <= W && p[1] >= 0 && p[1] <= D; };
const keepIn = (sp, p, margin) => { const [W, D] = sizeOf(sp); return [Math.min(W - margin, Math.max(margin, p[0])), Math.min(D - margin, Math.max(margin, p[1]))]; };

/** words that are printed into a prompt: no compass word (the image of the place has no compass), no left / right (they belong to one camera) */
function printedWordProblems(where, s) {
  const out = [];
  s = String(s ?? '').replace(/\b(?:left|right) (?:shoulder|hand|arm|ear|cheek|eye|hip|side of (?:his|her|their) (?:face|head|body))\b/gi, ''); // a person's own left shoulder is theirs, not a camera's
  if (COMPASS_RE.test(String(s))) out.push(`${where} says "${String(s).match(COMPASS_RE)[0]}": this phrase is printed into prompts, where a compass word means nothing; the compass lives in the fields (side, at, against, looks)`);
  if (String(s).trim().split(/\s+/).length > PRINTED_MAX_WORDS) out.push(`${where} is ${String(s).trim().split(/\s+/).length} words: it is printed into every camera position that sees it, so keep it to ${PRINTED_MAX_WORDS} words (the things on that wall are objects and openings of their own)`);
  if (LEFT_RIGHT_RE.test(String(s))) out.push(`${where} says "${String(s).match(LEFT_RIGHT_RE)[0]}": left and right belong to one camera; place things with side / at / against`);
  return out;
}

const resolvable = (sp, ref) => Boolean(CELLS[ref] || (isPoint(ref) && insideRoom(sp, ref)) || findId(sp, ref));

/** problems of one location's `space` (empty = fine). `l` is one L(...) entry of tools/spec-locations.mjs. */
export function spaceProblems(l, { layout = null } = {}) {
  const out = [];
  const sp = l?.space;
  const at = (m) => out.push(`${l?.id}: space ${m}`);
  if (!sp || typeof sp !== 'object') return [`${l?.id}: space missing (source/spatial-model.json is pinned: every location carries its space plan; see tools/spec-locations.mjs)`];
  if (layout) out.push(`${l.id}: LOCATION_LAYOUT is written by hand, but under the spatial model it is computed from space (two sources of one fact): delete the LOCATION_LAYOUT entry`);
  if (Array.isArray(l.anchors) && l.anchors.length) out.push(`${l.id}: anchors are written by hand, but under the spatial model the landmarks are the openings and objects of space (with basis: script | inferred): delete anchors`);
  for (const k of ['core', 'decor']) {
    if (COMPASS_RE.test(String(l[k] ?? ''))) out.push(`${l.id}: ${k} places things by the compass ("${String(l[k]).match(COMPASS_RE)[0]}"): placement lives in space only; core describes what the place is made of and what it is for`);
    if (/\b(?:on|along|to|at) the (?:left|right)\b|\b(?:left|right)(?:-hand)? (?:wall|side|corner)\b/i.test(String(l[k] ?? ''))) out.push(`${l.id}: ${k} places things left / right ("${String(l[k]).match(/\b(?:on|along|to|at) the (?:left|right)\b|\b(?:left|right)(?:-hand)? (?:wall|side|corner)\b/i)[0]}"): left from where? placement lives in space only`);
  }
  if (!['compass', 'local'].includes(sp.orientation)) at('orientation must be "compass" (the real directions) or "local" (the plan\'s own axes; then say what north means)');
  if (sp.orientation === 'local' && !filled(sp.north)) at('north is required for a local orientation: what "north" means here (for example "toward the stage")');
  const W = Number(sp.size?.width);
  const D = Number(sp.size?.depth);
  if (!(W >= 1 && W <= 500 && D >= 1 && D <= 500)) at('size is required: { width, depth } in metres (width from the west wall to the east wall, depth from the south wall to the north wall; a guess is fine and goes in inferred), so distances mean the same in a corridor and in a square room');
  if (!filled(sp.shape)) at('shape is required: the form of the space in words ("a long corridor with a ceiling of fluorescent panels")');
  else if (SIZE_WORDS_RE.test(sp.shape)) at(`shape gives a size ("${String(sp.shape).match(SIZE_WORDS_RE)[0]}"): the size lives in size { width, depth } only (one source); shape says the form in words`);
  const sides = sp.sides ?? {};
  for (const s of SIDES) {
    if (!filled(sides[s])) at(`sides.${s} is required: what the ${s} boundary is (a wall and what is on it, an open edge, a street)`);
    else for (const m of printedWordProblems(`sides.${s}`, sides[s])) at(m);
  }
  for (const k of Object.keys(sides)) if (!SIDES.includes(k)) at(`sides.${k} is not a side (north, east, south, west)`);
  const seen = new Set();
  for (const id of idsOf(sp)) {
    if (typeof id !== 'string' || !ID_RE.test(id) || /^(?:CHAR|LOC|PROP|INC)-/.test(id) || CELLS[id]) at(`id "${id}" must be a short capital name (SOFA, MAIN-DOOR), not a cell or a reference id`);
    else if (seen.has(id)) at(`two things are called ${id}`);
    seen.add(id);
  }
  (sp.openings ?? []).forEach((o, i) => {
    const w = `openings[${i + 1}] ${o?.id ?? ''}`.trim();
    if (!OPENING_KINDS.includes(o?.kind)) at(`${w}: kind must be one of ${OPENING_KINDS.join(', ')}`);
    if (!SIDES.includes(o?.side)) at(`${w}: side must be north, east, south or west (the wall it is in)`);
    else if (o.along != null && !ALONG[o.side].includes(o.along)) at(`${w}: along must be ${ALONG[o.side].join(', ')} for an opening in the ${o.side} side`);
    if (!filled(o?.what)) at(`${w}: what is required (a noun phrase: "the double door to the entrance hall")`);
    else for (const m of printedWordProblems(`${w}.what`, o.what)) at(m);
    if (o?.basis != null && !['script', 'inferred'].includes(o.basis)) at(`${w}: basis must be script or inferred`);
    if (o?.state != null) {
      if (!DOOR_STATES.includes(o.state)) at(`${w}: state must be ${DOOR_STATES.join(', ')}`);
      else if (!CLOSABLE_KINDS.includes(o.kind)) at(`${w}: a ${o.kind} has no state (only ${CLOSABLE_KINDS.join(', ')} open and shut)`);
    }
  });
  (sp.objects ?? []).forEach((o, i) => {
    const w = `objects[${i + 1}] ${o?.id ?? ''}`.trim();
    if (isPoint(o?.at)) { if (W > 0 && D > 0 && !insideRoom(sp, o.at)) at(`${w}: at [${o.at}] is outside the room (0..${W} east, 0..${D} north)`); }
    else if (!CELLS[o?.at]) at(`${w}: at must be a cell of the compass grid (${Object.keys(CELLS).join(' ')}) or a point [x, y] in metres`);
    if (o?.against != null) {
      if (!SIDES.includes(o.against)) at(`${w}: against must be a side (north, east, south, west)`);
      else if (CELLS[o?.at] && !CELLS_ON[o.against].includes(o.at)) at(`${w}: it stands against the ${o.against} wall, so at must be one of ${CELLS_ON[o.against].join(', ')} (it is ${o.at})`);
    }
    if (o?.size != null && !(isPoint(o.size) && o.size.every((n) => n > 0 && n < 100))) at(`${w}: size must be [east-west, north-south] in metres`);
    if (o?.height != null && !(typeof o.height === 'number' && o.height > 0 && o.height < 30)) at(`${w}: height must be a number of metres`);
    if (o?.faces != null && !DIRS.includes(o.faces) && !findId(sp, o.faces)) at(`${w}: faces must be a direction or the id of something in the space`);
    if (typeof o?.fixed !== 'boolean') at(`${w}: fixed must be true (part of the place: no scene moves it) or false (movable: a scene may move it in its staging)`);
    if (o?.blocks != null && typeof o.blocks !== 'boolean') at(`${w}: blocks must be true or false (true: people walk around it, never through it)`);
    if (!filled(o?.what)) at(`${w}: what is required (a noun phrase: "the long grey sofa")`);
    else for (const m of printedWordProblems(`${w}.what`, o.what)) at(m);
    if (o?.basis != null && !['script', 'inferred'].includes(o.basis)) at(`${w}: basis must be script or inferred`);
  });
  (sp.zones ?? []).forEach((z, i) => {
    const w = `zones[${i + 1}] ${z?.id ?? ''}`.trim();
    if (!CELLS[z?.at] && !isPoint(z?.at) && kindOf(sp, z?.at) !== 'object' && kindOf(sp, z?.at) !== 'opening') at(`${w}: at must be a cell, a point or the id of an object or opening`);
    if (!filled(z?.what)) at(`${w}: what is required (a noun phrase: "the open floor in front of the sofa")`);
    else for (const m of printedWordProblems(`${w}.what`, z.what)) at(m);
    if (!filled(z?.use)) at(`${w}: use is required (what people do there: stand and talk, sit, walk through, wait)`);
  });
  if (!(sp.zones ?? []).length) at('zones needs at least one zone where people can be (the interaction zone of the location image is one of them)');
  if ((sp.openings ?? []).length + (sp.objects ?? []).length < 2) at('needs at least two landmarks (openings and objects) so a camera can be told where it is');
  if (!(sp.lights ?? []).length) at('lights needs at least one source (kind key, its source, the side or object it comes from, its quality)');
  (sp.lights ?? []).forEach((g, i) => {
    const w = `lights[${i + 1}]`;
    if (!LIGHT_KINDS.includes(g?.kind)) at(`${w}: kind must be key, fill or practical`);
    if (!filled(g?.source)) at(`${w}: source is required (what gives the light)`);
    else for (const m of printedWordProblems(`${w}.source`, g.source)) at(m);
    if (!(DIRS.includes(g?.from) || findId(sp, g?.from) || g?.from === 'above')) at(`${w}: from must be a direction, "above" or the id of an opening / object`);
    if (!filled(g?.quality)) at(`${w}: quality is required (hard or soft, warm or cold, how it falls off)`);
  });
  const v = sp.views ?? {};
  const est = v.establishing ?? {};
  if (!resolvable(sp, est.at)) at('views.establishing.at must be a cell, a point or the id of an opening, object or zone (where the establishing camera stands)');
  if (!(DIRS.includes(est.looks) && !est.looks.includes('-'))) at('views.establishing.looks must be north, east, south or west (the long look of the establishing panel)');
  if (v.side != null && (!SIDES.includes(v.side) || (DIRS.includes(est.looks) && (v.side === est.looks || v.side === opposite(est.looks))))) at('views.side must be the side the 90-degree camera stands on: a side across the establishing look');
  if (v.zone != null && kindOf(sp, v.zone) !== 'zone') at(`views.zone ${v.zone} is not a zone of the space`);
  return out;
}

/* ---------------------------------------------------------------- points (metres) ---------------------------------------------------------------- */

const footprintOf = (o) => (isPoint(o?.size) ? o.size : DEFAULT_FOOTPRINT);

/** the point (metres) of a cell, a point, or an id of the space (null when unknown) */
export function pointOf(sp, ref) {
  const [W, D] = sizeOf(sp);
  if (isPoint(ref)) return [ref[0], ref[1]];
  if (CELLS[ref]) return [CELLS[ref][0] * W, CELLS[ref][1] * D];
  const o = (sp?.objects ?? []).find((x) => x.id === ref);
  if (o) {
    const p = isPoint(o.at) ? [...o.at] : [(CELLS[o.at] ?? CELLS.C)[0] * W, (CELLS[o.at] ?? CELLS.C)[1] * D];
    const [ew, ns] = footprintOf(o);
    if (o.against === 'north') p[1] = D - ns / 2; else if (o.against === 'south') p[1] = ns / 2; else if (o.against === 'east') p[0] = W - ew / 2; else if (o.against === 'west') p[0] = ew / 2;
    return p;
  }
  const op = (sp?.openings ?? []).find((x) => x.id === ref);
  if (op) {
    const t = { west: 1 / 6, north: 5 / 6, middle: 0.5, east: 5 / 6, south: 1 / 6 }[op.along ?? 'middle'];
    return op.side === 'north' ? [t * W, D] : op.side === 'south' ? [t * W, 0] : op.side === 'east' ? [W, t * D] : [0, t * D];
  }
  const z = (sp?.zones ?? []).find((x) => x.id === ref);
  if (z) return pointOf(sp, z.at);
  return null;
}

/** half the extent of an object's footprint along a unit direction (axis-aligned rectangle) */
function halfExtent(o, u) {
  const [ew, ns] = footprintOf(o);
  const a = Math.abs(u[0]) > 1e-9 ? ew / 2 / Math.abs(u[0]) : Infinity;
  const b = Math.abs(u[1]) > 1e-9 ? ns / 2 / Math.abs(u[1]) : Infinity;
  return Math.min(a, b);
}

/**
 * A place { at, side?, dist? } as a point in metres. at: a cell, a point, an id of the space, or a person (people: { CHAR-X: { p } }); side: a direction from it;
 * dist: metres from the anchor (default: a person 1.0 from another person, 0.45 from the edge of an object, 0.7 from a door; a camera 1.5 from a person).
 */
export function placeOf(sp, at, side, people = {}, { dist = null, role = 'person' } = {}) {
  const p = placeRaw(sp, at, side, people, { dist, role });
  return p ? keepIn(sp, p, role === 'camera' ? CAMERA_MARGIN : PERSON_MARGIN) : null;
}

/** the same place before it is kept inside the walls (a camera asked to stand behind a wall is reported, not silently moved) */
function placeRaw(sp, at, side, people = {}, { dist = null, role = 'person' } = {}) {
  const ref = isPoint(at) ? at : noTag(at);
  const person = !isPoint(at) ? people[ref] : null;
  const base = person?.p ?? pointOf(sp, ref);
  if (!base) return null;
  let p = base;
  if (side && DIR_VEC[side]) {
    const u = DIR_VEC[side];
    const kind = person ? 'person' : kindOf(sp, ref) === 'zone' ? 'other' : kindOf(sp, ref) ?? 'other';
    const gap = GAP[role]?.[kind] ?? GAP.person.other;
    const d = typeof dist === 'number' && dist >= 0 ? dist : kind === 'object' ? halfExtent(findId(sp, ref), u) + gap : gap;
    p = addv(base, u, d);
  } else if (typeof dist === 'number' && dist > 0) return null; // a distance needs a side to go in
  return p;
}

/** a look: a direction, or the id / person / point it looks toward (from point `from`) */
export function lookOf(sp, looks, from, people = {}) {
  if (DIR_VEC[looks]) return DIR_VEC[looks];
  const target = isPoint(looks) ? looks : people[noTag(looks)]?.p ?? pointOf(sp, noTag(looks));
  if (!target || !from) return null;
  const v = sub(target, from);
  return len(v) < 1e-6 ? null : unit(v);
}

/* ---------------------------------------------------------------- people over the beats of a scene ---------------------------------------------------------------- */

/** people of a staging sheet as points: { CHAR-X: { p, facing, facingRef } }; a person placed relative to another is resolved after them (a cycle stays unresolved) */
// IDEA_03_12_01 (2026-12-04, segments 006, 007, 045, 068): a person the staging seats ("seated at the round table") was drawn standing in every shot whose words
// did not repeat it. The place words of a staging position or move say it; a move without them stands the person up.
const seatedPlace = (place) => /\b(?:seated|sitting|sits)\b/i.test(String(place ?? '')) && !/\bstanding\b|\bthe (?:seated|sitting)\b/i.test(String(place ?? ''));
/** 'away' | 'toward' when a sentence of the author's words about @w says which way they walk against the lens, else null */
const authorWay = (text, w) => {
  for (const s of String(text ?? '').split(/[.;]/)) {
    if (!new RegExp(`@${w}(?![A-Z0-9-])`).test(s)) continue;
    if (/\bwalk\w* away\b|\baway from the (?:camera|lens)\b/i.test(s)) return 'away';
    if (/\btowards? the (?:camera|lens)\b/i.test(s)) return 'toward';
  }
  return null;
};
export function placePeople(sp, positions, prior = {}) {
  const people = { ...prior };
  const todo = [...(positions ?? [])];
  for (let pass = 0; pass < 4 && todo.length; pass += 1) {
    for (let k = todo.length - 1; k >= 0; k -= 1) {
      const pos = todo[k];
      const p =placeOf(sp, pos.at, pos.side, people, { dist: pos.dist });
      if (!p) continue;
      people[pos.who] = { p, facingRef: pos.facing ?? null, ...(seatedPlace(pos.place) ? { seated: true } : {}) };
      todo.splice(k, 1);
    }
  }
  facingsOf(sp, people);
  return people;
}

const facingsOf = (sp, people) => { for (const x of Object.values(people)) x.facing = x.facingRef != null ? lookOf(sp, isPoint(x.facingRef) ? x.facingRef : noTag(x.facingRef), x.p, people) ?? null : null; };

/** the staging sheets of one scene, sorted */
const sheetsOf = (entries, scene) => (entries ?? []).filter((e) => e.scene === scene).sort((a, b) => a.beat - b.beat);

/** the states the space gives its openings when a scene opens */
const defaultDoors = (sp) => Object.fromEntries((sp?.openings ?? []).filter((o) => DOOR_STATES.includes(o.state)).map((o) => [o.id, o.state]));

/** the state of the openings in a people object made by peopleAt (the space's defaults for any other people object) */
export const doorsOf = (sp, people) => people?.[DOORS] ?? defaultDoors(sp);

/**
 * where every person of a scene is when beat `b` starts: the sheets up to b, then every move finished before b. `moving`: people whose move happens inside [b, until].
 * The people object also carries the state of the doors at that moment (doorsOf): the space's defaults, then each sheet's doors ({ id, state } from the sheet's
 * beat on; { id, state, beat } changed during that beat).
 */
export function peopleAt(sp, entries, scene, b, until = b) {
  let people = {};
  const moves = [];
  const doors = defaultDoors(sp);
  for (const e of sheetsOf(entries, scene)) {
    if (e.beat > b) continue;
    people = placePeople(sp, e.positions ?? [], e.beat === 1 ? {} : people);
    for (const m of e.moves ?? []) moves.push(m);
    for (const d of [...(e.doors ?? [])].sort((x, y) => (x?.beat ?? 0) - (y?.beat ?? 0))) if (d?.beat == null || d.beat < b) doors[d.id] = d.state;
  }
  people[DOORS] = doors;
  const moving = new Set();
  for (const m of [...moves].sort((x, y) => x.beat - y.beat)) {
    if (m.beat < b) {
      const p = placeOf(sp, m.to, m.side, people, { dist: m.dist });
      if (p) { const { seated: _s, ...was } = people[m.who] ?? {}; people[m.who] = { ...was, p, facingRef: m.facing ?? people[m.who]?.facingRef ?? null, ...(seatedPlace(m.place) ? { seated: true } : {}) }; }
    } else if (m.beat <= until) moving.add(m.who);
  }
  facingsOf(sp, people);
  return { people, moving };
}

/** pairs of people standing on one spot (closer than SAME_SPOT metres) */
export function sameSpots(people) {
  const ids = Object.keys(people);
  const out = [];
  for (let i = 0; i < ids.length; i += 1) for (let j = i + 1; j < ids.length; j += 1) {
    const d = len(sub(people[ids[i]].p, people[ids[j]].p));
    if (d < SAME_SPOT) out.push({ a: ids[i], b: ids[j], d });
  }
  return out;
}

/** is a point inside the footprint of an object, grown by `grow` metres */
function inFootprint(sp, o, q, grow = 0) {
  const c = pointOf(sp, o.id);
  const [ew, ns] = footprintOf(o);
  return Math.abs(q[0] - c[0]) <= ew / 2 + grow && Math.abs(q[1] - c[1]) <= ns / 2 + grow;
}

/** distance from point q to the segment a-b */
function distToSegment(q, a, b) {
  const ab = sub(b, a);
  const t = Math.max(0, Math.min(1, dot(sub(q, a), ab) / (dot(ab, ab) || 1)));
  return len(sub(q, addv(a, ab, t)));
}

/** does the segment a-b pass through an object's footprint (excluding its last 0.3 m, where it reaches what it looks at) */
function segmentInFootprint(sp, o, a, b) {
  const L = len(sub(b, a));
  const steps = Math.max(2, Math.ceil(L / 0.05));
  for (let k = 1; k < steps; k += 1) {
    const t = k / steps;
    if (L * (1 - t) < 0.3) break;
    if (inFootprint(sp, o, addv(a, sub(b, a), t))) return true;
  }
  return false;
}

/** the blocking objects a straight walk from a to b goes through (an object the walk starts or ends at, or beside, is not crossed) */
export function crossedObjects(sp, a, b, { ends = [] } = {}) {
  const out = [];
  const steps = Math.max(2, Math.ceil(len(sub(b, a)) / 0.1));
  for (const o of sp?.objects ?? []) {
    if (!o.blocks || ends.includes(o.id)) continue;
    if (inFootprint(sp, o, a, 0.6) || inFootprint(sp, o, b, 0.6)) continue;
    for (let k = 1; k < steps; k += 1) {
      const q = addv(a, sub(b, a), k / steps);
      if (inFootprint(sp, o, q, 0.15)) { out.push(o.id); break; }
    }
  }
  return out;
}

/* ---------------------------------------------------------------- seeing the space from a camera: the one geometry ---------------------------------------------------------------- */

/** horizontal field of view (degrees) of a lens written as "35mm" (full frame); the default when none is given */
export function fovOf(lens) {
  const f = Number(String(lens ?? '').match(/(\d+(?:\.\d+)?)\s*mm/i)?.[1]);
  return f > 0 ? deg(2 * Math.atan(18 / f)) : DEFAULT_FOV;
}

/** a point seen from a camera: depth along the look, lateral offset (+ right), distance, bearing in degrees (+ right) */
function seen(cam, q) {
  const v = sub(q, cam.p);
  const depth = dot(v, cam.look);
  const lat = dot(v, rightOf(cam.look));
  return { depth, lat, dist: len(v), bearing: deg(Math.atan2(lat, depth)) };
}

/** where a point falls in the picture: 'left' | 'centre' | 'right' | 'behind' (at or behind the lens) | 'outside' (beyond the edge of a lens of that field) */
export function frameSideOf(cam, look, p, fov = DEFAULT_FOV) {
  const s = seen({ p: cam, look }, p);
  if (s.depth <= 0.1) return 'behind';
  if (Math.abs(s.bearing) > fov / 2 + 5) return 'outside';
  if (Math.abs(s.bearing) < CENTRE_DEG) return 'centre';
  return s.bearing > 0 ? 'right' : 'left';
}

/** how a person stands toward the camera, from their facing: faces the camera, back to it, or in profile facing one side of the frame */
function relationOf(facing, cam, p) {
  if (!facing) return null;
  const toCam = unit(sub(cam.p, p));
  const a = deg(Math.acos(Math.max(-1, Math.min(1, dot(facing, toCam)))));
  if (a < 60) return 'faces the camera';
  if (a > 120) return 'back to the camera';
  return dot(facing, rightOf(cam.look)) > 0 ? 'profile, facing frame right' : 'profile, facing frame left';
}

/** the boundary a ray from p along dir meets first: { side, point, t, corner?: [side, side] } */
function rayToWall(sp, p, dir) {
  const [W, D] = sizeOf(sp);
  const hits = [];
  if (dir[0] > 1e-9) hits.push({ side: 'east', t: (W - p[0]) / dir[0] });
  if (dir[0] < -1e-9) hits.push({ side: 'west', t: -p[0] / dir[0] });
  if (dir[1] > 1e-9) hits.push({ side: 'north', t: (D - p[1]) / dir[1] });
  if (dir[1] < -1e-9) hits.push({ side: 'south', t: -p[1] / dir[1] });
  const h = hits.sort((a, b) => a.t - b.t)[0];
  const point = addv(p, dir, h.t);
  const along = h.side === 'north' || h.side === 'south' ? point[0] : point[1];
  const wallLen = h.side === 'north' || h.side === 'south' ? W : D;
  const near = Math.max(0.6, 0.1 * wallLen);
  let corner = null;
  if (along < near) corner = h.side === 'north' || h.side === 'south' ? [h.side, 'west'] : [h.side, 'south'];
  else if (along > wallLen - near) corner = h.side === 'north' || h.side === 'south' ? [h.side, 'east'] : [h.side, 'north'];
  return { side: h.side, point, t: h.t, corner };
}

// A wall named after the door in it (sides.south 'the front door with a small window beside it' while the opening is 'the front door to the porch'): printed
// together they read as two doors, and the-name-on-the-boat EP01-S2 (video 003, 2026-12-02) was drawn with a second, glazed door and a room that changed
// between cuts. The wall is then printed as "the wall with <that opening>", so every prompt and the location image name ONE door (app patch 2026-12-02).
const DOOR_NOUN = /\b(doors?|doorway|gate|archway)\b/i;
const sideText = (sp, s) => {
  const t = clean(sp?.sides?.[s]);
  const n = t.match(DOOR_NOUN)?.[1]?.toLowerCase().replace(/s$/, '');
  if (!n) return t;
  // the same door: same door noun AND a word that names it in both ("front", "hall", "mudroom"); "wood classroom doors" beside "the door of the restroom" are other doors
  const own = (x) => new Set(words(x).filter((w) => !DOOR_NOUN.test(w)).map((w) => w.replace(/s$/, '')));
  const mine = own(t);
  const o = (sp?.openings ?? []).find((x) => x.side === s && x.what && x.what.match(DOOR_NOUN)?.[1]?.toLowerCase().replace(/s$/, '') === n && [...own(x.what)].some((w) => mine.has(w)));
  if (!o || clean(o.what) === t) return t; // no door of that kind on this side, or a wall named exactly as its door: already one door
  // keep what the wall has besides the door ("the hall door and a coat stand" → "the wall with the door to the hall and a coat stand")
  const rest = t.split(/,\s*|\s+and\s+/).filter((x) => !DOOR_NOUN.test(x)).map(clean).filter(Boolean);
  return `the wall with ${clean(o.what)}${rest.length ? ` and ${rest.join(' and ')}` : ''}`;
};
const what = (sp, id) => clean(findId(sp, id)?.what);
const wallWords = (sp, hit) => (hit.corner ? `the corner where ${sideText(sp, hit.corner[0])} meets ${sideText(sp, hit.corner[1])}` : sideText(sp, hit.side));

/** what is behind whatever the camera looks at, along the look: the wall or corner it meets */
export function backgroundOf(sp, p, look) {
  const hit = rayToWall(sp, p, look);
  return { ...hit, text: wallWords(sp, hit) };
}

/** the walls at the two edges of the picture (null for an edge that meets the same wall as the centre: nothing new on that side) */
function edgesOf(sp, cam, fov) {
  const a = ((fov / 2 - 5) * Math.PI) / 180;
  const rot = (v, t) => [v[0] * Math.cos(t) + v[1] * Math.sin(t), -v[0] * Math.sin(t) + v[1] * Math.cos(t)]; // t > 0 turns toward the right hand
  const centre = rayToWall(sp, cam.p, cam.look);
  const l = rayToWall(sp, cam.p, rot(cam.look, -a));
  const r = rayToWall(sp, cam.p, rot(cam.look, a));
  return { centre, left: l.side !== centre.side ? l : null, right: r.side !== centre.side ? r : null };
}

/**
 * THE view of the space from one camera. cam = { p, look }; people = { CHAR-X: { p, facing } }.
 * Returns { cam, fov, subjects: { who: { p, depth, lat, dist, bearing, side, relation, hiddenBy: [{ by, amount }] } }, order (in the picture, left to right), background }.
 * Every left / right, near / far, facing, hiding and background of the spatial model is read from here.
 */
export function frameOf(sp, cam, people = {}, { lens = null, fov = null } = {}) {
  const F = fov ?? fovOf(lens);
  const subjects = {};
  for (const [who, x] of Object.entries(people)) {
    if (!x?.p) continue;
    const s = seen(cam, x.p);
    const side = s.depth <= 0.1 ? 'behind' : Math.abs(s.bearing) > F / 2 + 5 ? 'outside' : Math.abs(s.bearing) < CENTRE_DEG ? 'centre' : s.bearing > 0 ? 'right' : 'left';
    subjects[who] = { who, p: x.p, ...s, side, relation: relationOf(x.facing, cam, x.p), hiddenBy: [] };
  }
  const front = Object.values(subjects).filter((s) => s.depth > 0.1);
  // what hides a person: sight lines from the lens to points across their width, stopped by a nearer body (a circle) or a tall object's footprint (a rectangle)
  // on the plan; heights of people are not known, so a person can only be hidden by another person's width or by an object at least 1.3 m high
  const tallObjects = (sp?.objects ?? []).filter((o) => typeof o.height === 'number' && o.height >= 1.3);
  for (const b of front) {
    const across = rightOf(unit(sub(b.p, cam.p)));
    const rays = [-1, -0.5, 0, 0.5, 1].map((k) => addv(b.p, across, k * BODY_HALF));
    const share = (blocks) => rays.filter((q) => blocks(q)).length / rays.length;
    for (const a of front) {
      if (a === b || len(sub(a.p, cam.p)) >= len(sub(b.p, cam.p)) - 0.2) continue;
      const amount = share((q) => distToSegment(a.p, cam.p, q) < BODY_HALF);
      if (amount > 0) b.hiddenBy.push({ by: `@${a.who}`, amount });
    }
    for (const o of tallObjects) {
      if (inFootprint(sp, o, b.p, 0.05)) continue; // at the object (in the stall, at the counter): not behind it
      const amount = share((q) => segmentInFootprint(sp, o, cam.p, q));
      if (amount > 0) b.hiddenBy.push({ by: what(sp, o.id), amount });
    }
  }
  const order = front.filter((s) => s.side !== 'outside').sort((x, y) => x.bearing - y.bearing).map((s) => s.who);
  return { cam, fov: F, subjects, order, background: backgroundOf(sp, cam.p, cam.look) };
}

/** foreground / midground / background of each person in a frame, relative to the main subject (the person nearest the centre among `main`, else all in front) */
export function layersOf(frame, main = null) {
  const inPic = Object.values(frame.subjects).filter((s) => s.side !== 'behind' && s.side !== 'outside');
  const pool = main?.length ? inPic.filter((s) => main.includes(s.who)) : inPic;
  if (!pool.length) return {};
  const ref = [...pool].sort((a, b) => Math.abs(a.bearing) - Math.abs(b.bearing))[0].depth;
  return Object.fromEntries(inPic.map((s) => [s.who, s.depth < ref - 0.6 ? 'foreground' : s.depth > ref + 1.5 ? 'background' : 'midground']));
}

/**
 * The ways through (doors, gates, archways …) a camera sees, from the same view as the people: which side of the frame (or its edge), where it is in depth
 * (beside a person in the picture who stands within a metre of it, else close to the camera, in the middle ground or in the background: against the depth
 * to the wall the camera looks at) and, when known, open or shut. Left to right.
 */
export function doorsInView(sp, cam, fov, people = {}) {
  const state = doorsOf(sp, people);
  const bgDepth = rayToWall(sp, cam.p, cam.look).t;
  const out = [];
  for (const o of sp?.openings ?? []) {
    if (!PASSABLE_KINDS.includes(o.kind)) continue;
    const s = seen(cam, pointOf(sp, o.id));
    if (s.depth <= 0.3) continue;
    const half = deg(Math.atan2(DOOR_HALF, s.dist));
    if (Math.abs(s.bearing) - half > fov / 2) continue;
    const lr = s.bearing > 0 ? 'right' : 'left';
    const where = Math.abs(s.bearing) < CENTRE_DEG ? 'in the middle of the frame' : Math.abs(s.bearing) > fov / 2 - 3 ? `at the ${lr} edge of the frame` : `on the ${lr} of the frame`;
    const q = pointOf(sp, o.id);
    const by = Object.entries(people).filter(([, x]) => x?.p && len(sub(x.p, q)) <= DOOR_BESIDE).map(([who, x]) => ({ who, d: len(sub(x.p, q)), v: seen(cam, x.p) })).filter((x) => x.v.depth > 0.1 && Math.abs(x.v.bearing) <= fov / 2 + 5).sort((a, b) => a.d - b.d)[0];
    const layer = by ? `beside @${by.who}` : s.dist < 1.5 ? 'close to the camera' : s.depth >= 0.66 * bgDepth ? 'in the background' : 'in the middle ground';
    out.push({ id: o.id, bearing: s.bearing, state: state[o.id] ?? null, text: `${clean(o.what)}${state[o.id] ? `, ${STATE_WORDS[state[o.id]]}` : ''}, ${where} ${layer}` });
  }
  return out.sort((a, b) => a.bearing - b.bearing);
}

/* ---------------------------------------------------------------- scene objects ---------------------------------------------------------------- */

// scene objects (2026-11-08, after a render of the-last-key: the keys the man picked up stayed drawn on the table as well, because the reference image of the
// room had them as a trace of use; the mug the woman set down vanished, because no cut after the opening named it). A scene object is data of the staging sheet
// (items: where it is when the scene opens; moves: who takes it or where it is put, by beat), never part of the image of the place (DRESSING is checked), and
// every medium or wide camera names the scene objects it sees, with where they are, under the cut's composition.
export const OUTDOOR = Symbol('outdoor'); // an exterior location (build-input sets it from intExt): an object lies on the ground, not on the floor
export const DRESSING = Symbol('dressing'); // the words of the location image that show objects (decor, traces of use), attached to a space by build-input

/** the scene's movable things that are not objects of the space: staging items without an id */
const sceneItemsOf = (e) => (e?.items ?? []).filter((it) => it?.id == null && filled(it?.what));

/** where a place of a scene object puts it: in someone's hands, on / by / in a thing of the space, or on the floor */
// an object whose own words already place it ("gloves folded on the barrel lid", "the cruiser parked with its nose to the lane") gets no "on the floor" after them
const OWN_PLACE_RE = /\b(?:on|onto|over|under|in|inside|against|across|beside|parked|hanging|hung|leaning|propped|laid|lying|standing)\s+(?:the|a|an|its|his|her|their|top)\b|\bparked\b/i;
function locateItem(sp, name, at, people, propId = null) {
  const pid = propId ?? (String(name ?? '').match(/@(PROP-[A-Z0-9-]+)/)?.[1] ?? null);
  const ref = isPoint(at?.at) ? null : noTag(at?.at);
  if (ref && people[ref]) return { what: name, ...(pid ? { propId: pid } : {}), holder: ref, p: people[ref].p };
  const p = placeOf(sp, at?.at, at?.side, people, { dist: at?.dist });
  if (!p) return null;
  const k = ref ? kindOf(sp, ref) : null;
  // a point inside an object's footprint is ON that object (the-name-on-the-boat: plates placed by [x, y] on the table were printed "on the floor")
  const under = !ref ? (sp?.objects ?? []).find((o) => inFootprint(sp, o, p, 0.05)) : null;
  const on = k === 'object' ? `${at.side ? 'by' : 'on'} ${what(sp, ref)}` : k === 'zone' ? `in ${what(sp, ref)}` : k === 'opening' ? `by ${what(sp, ref)}` : under ? `on ${what(sp, under.id)}` : OWN_PLACE_RE.test(name) ? '' : sp?.[OUTDOOR] ? 'on the ground' : 'on the floor';
  return { what: name, ...(pid ? { propId: pid } : {}), on, p };
}

/** every scene object of a scene when beat b starts (each item's moves finished before b), placed with the people of that moment */
export function itemsAt(sp, entries, scene, b, people) {
  const out = [];
  for (const e of sheetsOf(entries, scene)) {
    if (e.beat > b) continue;
    for (const it of sceneItemsOf(e)) {
      let at = { at: it.at, side: it.side, dist: it.dist };
      for (const m of [...(it.moves ?? [])].sort((x, y) => x.beat - y.beat)) if (m.beat < b) at = { at: m.to, side: m.side, dist: m.dist };
      const x = locateItem(sp, clean(it.what), at, people, it.propId ?? null);
      if (x) out.push(x);
    }
  }
  return out;
}

/** the words of each scene object a camera sees: held by a person listed and in the picture, or lying in the picture (its side of the frame) */
export function itemsInView(sp, cam, fov, items, frame, listed) {
  const out = new Map();
  for (const it of items ?? []) {
    if (it.holder) {
      const s = frame.subjects[it.holder];
      if (listed.has(it.holder) && s && s.side !== 'behind' && s.side !== 'outside') out.set(it.what, { bearing: s.bearing, state: `held by @${it.holder}`, text: `${heldName(it.what)}, held by @${it.holder}` });
      continue;
    }
    const s = seen(cam, it.p);
    if (s.depth <= 0.3 || Math.abs(s.bearing) > fov / 2) continue;
    const lr = s.bearing > 0 ? 'right' : 'left';
    const where = Math.abs(s.bearing) < CENTRE_DEG ? 'in the middle of the frame' : Math.abs(s.bearing) > fov / 2 - 3 ? `at the ${lr} edge of the frame` : `on the ${lr} of the frame`;
    const state = `${it.on ? `${it.on}, ` : ''}${where}${s.dist < ITEM_CLOSE ? ' close to the camera' : ''}`;
    out.set(it.what, { bearing: s.bearing, state, text: `${it.what} ${state}` });
  }
  return out;
}
const ITEM_CLOSE = 1.5;
// a thing in someone's hand is named without the place written into its name ("a cardboard tray of two cups on his car roof" -> "a cardboard tray of two cups")
const HELD_PLACE_RE = /,?\s+(?:on|onto|under|against|across|beside|parked|hanging|hung|leaning|propped|laid|lying|standing)\s+(?:the|a|an|its|his|her|their|top)\b.*$/i;
export const heldName = (name) => String(name ?? '').replace(HELD_PLACE_RE, '').trim() || String(name ?? '');

/**
 * The sentence a cut adds after its composition for the scene objects its camera sees: at the start of the cut and at its end (an object taken or put down
 * during the cut is named both ways, or with "when the shot starts / ends" when only one end is in this picture, so it is never read as held all along).
 * An object in the hands of a person seen only in part (partial: a shoulder, a back) is not named. '' for a close shot (its words are the author's), a cut
 * without a camera of the space, or nothing in view.
 */
export function cutItemsText(sp, spec, cut, { P0, P1, I0, I1, ids = [] }) {
  if (!spec || CLOSE_SIZES.test(String(cut?.size ?? ''))) return '';
  const shot = cutShot(sp, spec, P0, P1, { lens: cut?.lens });
  if (shot.error) return '';
  // a person seen only in part (a shoulder in the foreground, a back, a blur) shows no hands: what they hold is not named
  const partial = new Set((cut?.performance ?? []).filter((p) => p?.partial).map((p) => personOfTag(p.who, ids)));
  const listed = new Set((cut?.characters ?? []).map((x) => personOfTag(x, ids)).filter((x) => !partial.has(x)));
  const a = itemsInView(sp, shot.start, shot.start.frame.fov, I0, shot.start.frame, listed);
  const b = itemsInView(sp, shot.end, shot.end.frame.fov, I1, shot.end.frame, listed);
  const placeOfItem = (I, w) => { const x = (I ?? []).find((y) => y.what === w); return x ? (x.holder ? `@${x.holder}` : x.on) : null; };
  const parts = [];
  // the author's words win (IDEA01 audit 001-020, 140-159, 255-274, 2026-12-04): a thing the composition puts out of the frame is not placed in it ("the cleaning
  // cart are out of the frame" next to "the cleaning cart in the middle of the frame"), and a thing "held by" someone is said only when the cut's words name it
  // ("the cleaning cart, held by Grace" while she mops with both hands; "the truck key, held by Dylan" while it is in the ignition)
  const compText = String(cut?.composition ?? '');
  const cutWords = [cut?.composition, cut?.action, ...(cut?.performance ?? []).map((p) => JSON.stringify(p))].join(' ').toLowerCase().replace(/@[a-z0-9-]+/g, ' ');
  const headOf = (w) => (String(heldName(w)).toLowerCase().replace(/@[a-z0-9-]+/g, ' ').match(/[a-z]+/g) ?? []).at(-1) ?? '';
  const offFrame = (w) => { const h = headOf(w); return Boolean(h) && compText.split(/;\s*|\.\s+/).some((c) => /\bout of (?:the )?frame\b|\bnot in the shot\b/i.test(c) && c.toLowerCase().includes(h)); };
  const namedHere = (w) => { const h = headOf(w).replace(/(?:es|s)$/, ''); return Boolean(h) && cutWords.includes(h); };
  const itemHasSide = (w) => {
    const h = headOf(w);
    if (!h) return false;
    return compText.split(/;\s*|\.\s+/).some((cl) => cl.toLowerCase().replace(/@[a-z0-9-]+/g, ' ').includes(h) && FRAME_CLAIM.test(cl));
  };
  for (const w of new Set([...a.keys(), ...b.keys()])) {
    if (offFrame(w)) continue;
    const x = a.get(w);
    const y = b.get(w);
    const changes = placeOfItem(I0, w) !== placeOfItem(I1, w);
    const isHeld = [x, y].some((z) => z?.state?.startsWith('held by'));
    // the composition already places it with a frame side (or holds it): the author's place stands; if the author only named it without a side while resting, keep its frame side
    if (headOf(w) && compText.toLowerCase().replace(/@[a-z0-9-]+/g, ' ').includes(headOf(w)) && (isHeld || itemHasSide(w))) continue;
    if (cutWords.trim() && !changes && isHeld && !namedHere(w)) continue; // an author who wrote the cut and did not name it
    const moved = changes; // taken or put down during the cut (not only a camera that turns toward it or away)
    if (x && y && x.text !== y.text) parts.push({ bearing: x.bearing, text: `${w}, ${x.state} when the shot starts and ${y.state} when it ends` });
    else if (moved && x && !y) parts.push({ bearing: x.bearing, text: `${w}, ${x.state} when the shot starts` }); // where it goes is out of this picture
    else if (moved && y && !x) parts.push({ bearing: y.bearing, text: `${w}, ${y.state} when the shot ends` });
    else parts.push(x ?? y);
  }
  return parts.sort((p, q) => p.bearing - q.bearing).map((p) => p.text).join('; ');
}

/**
 * Frame people (pin source/frame-people.json { "framePeople": 1 }; app patch 2026-12-02, "nhân vật chạy loạn chỗ"). The model draws every cut from its own text,
 * and frameOf already knows, for every person of the staging, the side of the frame, the relation to the lens and the fixed thing they stand by; until now that was
 * used only to CHECK the author's words, and in the-table-one 158 of 298 cuts with two or more people left at least one person without a side. This sentence
 * prints it for every person the cut lists and the camera sees: "@A on the left of the frame by the long bar, facing the camera; @B on the right, with their back
 * to the camera". A person whose side changes during the cut is printed with both ends. Nothing for a cut without a camera of the space, a close shot of one
 * person, the anchor of an over-the-shoulder camera (its own words place them) or a person seen only in part. A relation the author's own words state is not
 * repeated (nor contradicted: segmentSpaceIssues warns about that). Returns { text, warns }.
 */
export function cutPeopleText(sp, spec, cut, { P0, P1, ids = [], cid = '', absent = [], opening = '', tight = false }) {
  const none = { text: '', warns: [] };
  if (!spec) return none;
  const shot = cutShot(sp, spec, P0, P1, { lens: cut?.lens });
  if (shot.error) return none;
  const partial = new Set((cut?.performance ?? []).filter((p) => p?.partial).map((p) => personOfTag(p.who, ids)));
  // only the people the cut lists: a person the composition names without listing is off frame (gate performance), never placed in the picture here
  // a person seen in part (a back, a shoulder) is placed too: video 003 had the daughter at the door, back to the room, with no side of the frame
  const listed = [...new Set((cut?.characters ?? []).map((x) => personOfTag(x, ids)).filter(Boolean))];
  const inPic = (s) => Boolean(s) && s.side !== 'behind' && s.side !== 'outside';
  const anchor = shot.start.kind === 'ots' ? shot.start.anchor : null;
  // a walk whose two ends are both beyond the edges can still cross the picture (from the mudroom doorway to the front door, behind the seated mother)
  const crossing = (w) => {
    const a = shot.start.frame.subjects[w];
    const b = shot.end.frame.subjects[w];
    if (!a || !b || len(sub(a.p, b.p)) <= 0.3) return null;
    const cam = shot.start.cam ?? { p: shot.start.p, look: shot.start.look };
    const sides = [];
    for (let k = 1; k < 20; k += 1) { const q = addv(a.p, sub(b.p, a.p), k / 20); sides.push(frameSideOf(cam.p, cam.look, q, shot.start.frame.fov)); }
    return sides.some((x) => x === 'left' || x === 'right' || x === 'centre') ? sides : null;
  };
  const shown = listed.filter((w) => w !== anchor && (inPic(shot.start.frame.subjects[w]) || inPic(shot.end.frame.subjects[w]) || crossing(w)));
  // a person of the segment that this cut does not show is said to be out of it, plainly (video 003: "Emma out of the frame by the mudroom doorway" was drawn
  // as Emma coming in through the only door in the picture). The words match the gate's off-frame test, one sentence per person.
  // (app patch 2026-12-04, prompt length) a person the author's composition already sends out of the frame is not said a second time
  const saidAway = (w) => new RegExp(`@${w}(?![A-Z0-9-])[^;.]{0,40}\\b(?:out of (?:the )?(?:frame|shot|picture)|off[- ](?:frame|screen)|not in (?:the )?(?:frame|shot))`, 'i').test(String(cut?.composition ?? ''));
  const away = [...new Set(absent.map((x) => personOfTag(x, ids)).filter(Boolean))].filter((w) => !listed.includes(w) && !partial.has(w) && w !== anchor && !(tight && saidAway(w)));
  const awayText = away.map((w) => `@${w} is not in the shot, off frame`);
  const placeAll = shown.length && !(CLOSE_SIZES.test(String(cut?.size ?? '')) && shown.length < 2);
  // seated (IDEA01 006, 007, 068): said for a person the staging seats at both ends of the cut, unless the cut stands someone up or its words already seat them
  const cutWords = [cut?.composition, cut?.action, ...(cut?.performance ?? []).map((p) => JSON.stringify(p))].join(' ');
  // IDEA01 047: "half-risen", "as he comes upright", "levers himself up" are a rise too (Frank was printed "seated" while Grace took his weight)
  const risesHere = /\b(?:stands? up|standing up|rises|rising|risen|gets? up|getting up|to (?:his|her|their) feet|jumps up|springs up|(?:pushes|pushing|levers?|levering|hauls?|hauling|heaves?|heaving|pulls?|pulling) (?:himself|herself|themselves) (?:up|upright)|comes? upright|coming upright)\b/i.test(cutWords);
  // the author's opening state of the segment stands them up ("Grace standing behind the dining chair", IDEA01 266-269 after she rose in 265): the staging sheet's
  // seat is stale, never printed
  const standsInOpening = (w) => String(opening ?? '').split(/;\s*|\.\s+/).some((c) => new RegExp(`@${w}(?![A-Z0-9-])`).test(c) && /\b(?:standing|stands|on (?:his|her|their) feet|upright)\b/i.test(c) && !/\b(?:seated|sitting|sits)\b/i.test(c));
  const seatedOf = (w) => !risesHere && !standsInOpening(w) && P0?.[w]?.seated === true && P1?.[w]?.seated !== false && (P1?.[w] == null || P1[w].seated === true)
    && !new RegExp(`@${w}(?![A-Z0-9-])[^;.]{0,60}\\b(?:seated|sitting|sits|sat)\\b`).test(String(cut?.composition ?? ''));
  const soloSeated = !placeAll && shown.length === 1 && !partial.has(shown[0]) && seatedOf(shown[0]) ? `positions in this shot: @${shown[0]} seated` : '';
  if (!placeAll && !awayText.length) return soloSeated ? { text: soloSeated, warns: [] } : none;
  const claims = new Map([...claimsOf({ composition: cut?.composition })].map(([t, v]) => [personOfTag(t, ids), v]));
  const turning = new Set([...turnsOf(cut)].map((t) => personOfTag(t, ids)));
  const sideWords = (side) => (side === 'centre' ? 'in the centre of the frame' : `on the ${side} of the frame`);
  const edgeOf = (s) => (s.side === 'behind' ? 'from behind the camera' : `from the ${s.bearing > 0 ? 'right' : 'left'} edge of the frame`);
  // KB Tes 3 (005, 052, 053): "leaving the frame at behind the camera" was printed; a way out behind the lens is "past the camera"
  const exitOf = (s) => (s.side === 'behind' ? 'past the camera' : `at the ${s.bearing > 0 ? 'right' : 'left'} edge of the frame`);
  // "back to the camera" holds for the whole shot: a speaker is otherwise turned to the lens by the model (video 003, second 8)
  const REL = { 'faces the camera': 'facing the camera', 'back to the camera': 'with their back to the camera for the whole shot', 'profile, facing frame right': 'in profile, facing frame right', 'profile, facing frame left': 'in profile, facing frame left' };
  const performers = new Set((cut?.performance ?? []).filter((p) => !p?.partial).map((p) => personOfTag(p.who, ids)));
  const doors1 = doorsOf(sp, P1);
  const warns = [];
  // the author's words win over the staging sheet (IDEA01 audit 001-274, 2026-12-04: "Frank seated" next to "Frank on his feet", "Grace in the centre" next to
  // "Grace at the left", "Chloe comes into the frame … walks" while the action keeps her still, "walks to the water cooler" while the action walks him to the door,
  // "facing the camera" for two people who face each other): what the author says of a person is never repeated or contradicted, only what they left unsaid is added
  const about = (text, w) => String(text ?? '').split(/;\s*|\.\s+/).filter((c) => new RegExp(`@${w}(?![A-Z0-9-])`).test(c)).join(' ; ');
  const eyelineText = String(cut?.eyeline ?? '');
  const declaredTravel = new Set((Array.isArray(cut?.travel) ? cut.travel : []).map((e) => personOfTag(String(e?.who ?? ''), ids)));
  const parts = (placeAll ? shown : []).map((w) => {
    const a = shot.start.frame.subjects[w];
    const b = shot.end.frame.subjects[w];
    const s = inPic(a) ? a : inPic(b) ? b : a;
    const compAbout = about(`${cut?.cameraPosition ?? ''}; ${cut?.composition ?? ''}`, w);
    const actAbout = about(cut?.action, w);
    const authorMoves = declaredTravel.has(w) || moversOf(cut?.action).includes(w) || mayMove(cut?.action, w);
    const stagedMove = Boolean(a && b && len(sub(a.p, b.p)) > 0.3);
    // the staging walks them and the author's words, which speak of them, keep them still ("stays where she is", "seated"): the author's composition places them
    const keptStill = (actAbout && !authorMoves) || /\b(?:seated|sitting|sits|lying|lies|stays where|stays put|remains)\b/i.test(compAbout);
    // PAM test the-recipe-box 007 (2026-12-08): "Rosa and Lena sitting down side by side on the edge of the bed" — the staging moves them from the rug to the
    // bed, the author's words sit them: they were dropped from this sentence altogether and the model put the sisters in the other order. Now they are placed
    // where the shot ends (still, no walk words): the author keeps them still, the picture still needs their side of the frame.
    const settle = stagedMove && keptStill;
    if (settle && !inPic(b)) return null;
    const moved = stagedMove && !settle;
    const upright = /\b(?:on (?:his|her|their) feet|standing|stands|stood|rises|risen|gets up|getting up|upright)\b/i.test(`${compAbout} ${actAbout}`);
    const profile = /\bin profile\b|\bside-on\b|\bprofile\b/i.test(compAbout);
    const looksAtSomeone = new RegExp(`@${w}(?![A-Z0-9-])[^;.]{0,25}\\blooks? (?:at|across at|up at|down at|into) [^;.]{0,30}@CHAR-`).test(eyelineText);
    // the centre is a side too (app patch 2026-12-04, prompt length: "Chloe at the centre of the frame" was followed by "Chloe in the centre of the frame by the table")
    const authorSide = Boolean(claims.get(w)?.side) || tight && /\b(?:at|in) the cent(?:re|er)(?: of the (?:frame|picture|shot))?\b/i.test(compAbout);
    const authorDest = moved && /\b(?:toward|towards|to the|into|out of|through|up to|over to)\b/i.test(actAbout);
    const s2 = settle ? b : s;
    let where = sideWords(s2.side);
    let by = nearWords(sp, s2.p);
    // the thing they are by, when the author's words about them already name it, is not named again (app patch 2026-12-04, prompt length)
    const core = by.replace(/^(?:by|near|at|on|beside|next to) (?:the |a |an )?/i, '').split(/\s+(?:by|with|under|beside|on|at|near|in)\s+/i)[0].toLowerCase();
    if (tight && by && core.length > 3 && compAbout.toLowerCase().includes(core)) by = '';
    if (moved) {
      // a person who walks in this cut: where from, where to, and which way against the lens (video 003: a walk TO the front door with no start was drawn
      // as an entrance THROUGH it). A closed door they reach stays shut.
      const from = nearOf(sp, a.p);
      const to = nearOf(sp, b.p);
      // KB Tes 3 (002): "walks from the glass front door to the glass front door" — a few steps that stay by one thing name it once
      const same = from && to && from.id === to.id;
      // the author's action gives the destination ("walks up the corridor toward the security door"): the staging's nearest objects are not added ("to the water cooler")
      const fromWords = authorDest ? '' : same ? ` by ${what(sp, from.id)}` : from ? ` from ${what(sp, from.id)}` : '';
      const toWords = authorDest ? '' : to && !same ? ` to ${what(sp, to.id)}` : '';
      const way0 = b.depth > a.depth + 0.5 ? ', walking away from the camera' : b.depth < a.depth - 0.5 ? ', walking toward the camera' : '';
      // IDEA_03_12_01 (2026-12-04, segment 053): the author wrote "walking away toward the short hall", this sentence said "walking toward the camera", and the
      // model drew two Chloes, one for each. When the author's words already give the way against the lens, they are the only words that do.
      const said = authorWay(cutWords, w);
      const way = said && way0 && !way0.includes(said) ? '' : way0;
      if (said && way0 && !way0.includes(said)) warns.push(`${cid}: @${w} walks ${said === 'away' ? 'away from' : 'toward'} the camera in the author's words, the staging walks them the other way: check the camera or the staging`);
      const shut = to && (sp?.openings ?? []).some((o) => o.id === to.id && CLOSABLE_KINDS.includes(o.kind)) && doors1[to.id] === 'closed' ? `, and does not open ${what(sp, to.id)}: it stays shut` : '';
      if (!inPic(a) && !inPic(b)) where = `crosses the frame${fromWords}${toWords}, coming in ${exitOf(a)} and going out ${exitOf(b)}${way}${shut}`;
      else if (inPic(a) && inPic(b)) where = a.side === b.side ? `walks${fromWords}${toWords}, staying ${sideWords(a.side)}${way}${shut}` : `walks${fromWords}${toWords}, moving from the ${a.side} to the ${b.side} of the frame${way}${shut}`;
      else if (!inPic(a)) where = `comes into the frame ${edgeOf(a)}${fromWords}, walks${toWords} and ends ${sideWords(b.side)}${way}${shut}`;
      else where = `starts ${sideWords(a.side)}${fromWords} and walks${toWords}, leaving the frame ${exitOf(b)}${way}${shut}`;
      by = '';
    } else if (settle) { /* placed where the shot ends (s2 = b) */ }
    // the composition already places them on a side of the frame: with one person the sentence would only repeat it; with two or more the side is said for
    // everyone (PAM test the-recipe-box 008, 009: "Lena seated" with no side next to "Rosa seated, on the left of the frame" — the model sat them on both
    // sides of the bed)
    else if (authorSide && shown.length < 2) { where = ''; by = ''; }
    else if (authorSide) by = '';
    else if (!inPic(a)) where = `${sideWords(b.side)} when the shot ends`;
    else if (!inPic(b)) where = `${sideWords(a.side)} when the shot starts`;
    const own = claims.get(w)?.relation;
    // a person who walks gets no facing words: the walk says it ("walking toward the camera, with their back to the camera for the whole shot" was drawn as
    // two Marcuses, KB Test 2026-12-02 segments 012, 014, 017, 031)
    // a person the author's words turn during the shot ("turning from it to face the camera") gets no fixed facing either: "with their back to the camera
    // for the whole shot" next to it was a contradiction the model drew as two people (KB Tes 3, segments 024, 025)
    // nor for a person the author shows in profile, nor "facing the camera" for a person whose eyeline goes to someone in the picture (IDEA01 255, 265, 159)
    // nor a fixed facing for a person the plan declares travelling in this cut (the-recipe-box 010: "Rosa in profile, facing frame left" while she walks into the diner)
    const rel = !own && !moved && !settle && !declaredTravel.has(w) && !turning.has(w) && !profile && !(looksAtSomeone && s2.relation === 'faces the camera') && s2.relation ? REL[s2.relation] : null;
    if (performers.has(w) && !own && [a, b].every((x) => inPic(x) && x.relation === 'back to the camera')) warns.push(`${cid}: @${w} has a performance entry, but the staged facing turns their back to this camera, so the face cannot read: turn them in the staging sheet or use the camera on their other side`);
    // seated: the staging seats them at both ends, or (settle) the author's words sit them down where the shot ends
    const sitsDown = settle && /\b(?:seated|sitting|sits|sit down|sat)\b/i.test(`${compAbout} ${actAbout}`);
    const seated = !moved && !upright && (settle ? sitsDown : seatedOf(w));
    const body = [seated ? 'seated' : '', [where, by].filter(Boolean).join(' '), rel ?? ''].filter(Boolean).join(', ');
    if (!body) return null; // the author's words say it all
    // a side said by the author alone (one person) is left out of the side-sharing words below; with two or more people every side counts (the-recipe-box 008)
    const placedByAuthor = (authorSide && shown.length < 2) || Boolean(claims.get(w)?.layer);
    return { w, bearing: s2.bearing, side: moved || placedByAuthor ? null : s2.side, depth: s2.depth, text: `@${w} ${body}` };
  }).filter(Boolean);
  // IDEA_03_12_01 (2026-12-04, segments 002, 004): three people were all "on the left of the frame, in profile, facing frame right" and the model merged two of them
  // into one and doubled another. People who share a side of the frame are told apart by their distance from the camera.
  // PAM test the-spare-key 010 (2026-12-08): Grace "on the left, nearest the camera" and Daniel "on the left, further back" — the order between them was never said,
  // the model put Daniel further left, and the next segment (Grace left of Daniel, as the geometry has it) looked like the two swapping places. People who share a
  // side are also told apart left-to-right: "to the right of @A" for each one after the leftmost of that side.
  for (const side of new Set(parts.map((x) => x.side).filter(Boolean))) {
    const same = parts.filter((x) => x.side === side && Number.isFinite(x.depth)).sort((x, y) => x.depth - y.depth);
    if (same.length < 2) continue;
    if (same.at(-1).depth - same[0].depth >= 0.8) same.forEach((x, k) => { x.text += k === 0 ? ', nearest the camera' : k === same.length - 1 ? ', further back, smaller in the frame' : ', in the middle distance'; });
    const byBearing = [...same].filter((x) => Number.isFinite(x.bearing)).sort((x, y) => x.bearing - y.bearing);
    for (let k = 1; k < byBearing.length; k += 1) if (byBearing[k].bearing - byBearing[k - 1].bearing > 2) byBearing[k].text += `, to the right of @${byBearing[k - 1].w}`;
  }
  const placed = parts.length ? `positions in this shot: ${parts.sort((p, q) => p.bearing - q.bearing).map((p) => p.text).join('; ')}` : soloSeated;
  return { text: [placed, ...awayText].filter(Boolean).join('; '), warns };
}

/** the fixed object or way through nearest to a point, within a metre: { id, d } or null */
function nearOf(sp, p) {
  let best = null;
  for (const x of [...(sp?.objects ?? []), ...(sp?.openings ?? [])]) {
    const q = pointOf(sp, x.id);
    if (!q) continue;
    const o = (sp.objects ?? []).includes(x) ? x : null;
    const d = o ? Math.max(0, len(sub(p, q)) - Math.min(...footprintOf(o)) / 2) : len(sub(p, q));
    if (!best || d < best.d) best = { id: x.id, d };
  }
  return best && best.d <= 1.0 && filled(what(sp, best.id)) ? best : null;
}

/** "by <the fixed object or way through a person stands at>" when one is within a metre of them, else '' */
function nearWords(sp, p) {
  const n = nearOf(sp, p);
  return n ? `by ${what(sp, n.id)}` : '';
}

/**
 * Hands (pin source/frame-people.json; app patch 2026-12-02, video 012 of the-name-on-the-boat: "Paige holds out her free hand, Emma puts the small brush
 * into it" was drawn with the brush staying in Emma's hand, because a close shot printed no object at all and nothing said what the other hand held).
 * For the people the cut lists: what each holds when the shot starts and when it ends, and every object that passes from one person's hand to another's.
 * Printed for a cut where something changes hands, and for a close shot whenever a listed person holds something. '' otherwise.
 */
export function cutHandsText(cut, { I0, I1, ids = [] }) {
  const listed = [...new Set((cut?.characters ?? []).map((x) => personOfTag(x, ids)).filter(Boolean))];
  const held = (I, w) => (I ?? []).filter((x) => x.holder === w).map((x) => x.what);
  const changed = listed.some((w) => held(I0, w).join('|') !== held(I1, w).join('|'));
  const close = CLOSE_SIZES.test(String(cut?.size ?? ''));
  // IDEA_03_12_01 (2026-12-04, segments 001, 004, 014): "Grace holds the cleaning cart in one hand" was printed into a close-up of her phone held in both hands
  // and into a shot of her arms flung wide, and the model drew a mop handle in her fist. What the staging leaves in a hand and nothing changes is printed only
  // when the cut's own words name it (a close shot shows what its author framed); a pick-up, a put-down or a hand-over is always printed.
  const said = [cut?.composition, cut?.action, cut?.eyeline, cut?.focus, ...(cut?.performance ?? []).map((p) => JSON.stringify(p))].join(' ').toLowerCase().replace(/@[a-z0-9-]+/g, ' ');
  const named = (what) => { const h = (String(heldName(what)).toLowerCase().replace(/@[a-z0-9-]+/g, ' ').match(/[a-z]+/g) ?? []).at(-1); return Boolean(h) && new RegExp(`\\b${h.replace(/(?:es|s)$/, '')}`).test(said) && (!close || /\b(?:hands?|fists?|fingers?|grip|palms?|arms?)\b/.test(said)); }; // a close shot of feet or a pocket shows no hand
  if (!changed && !(close && listed.some((w) => held(I0, w).some(named)))) return '';
  const passes = [];
  for (const x of I0 ?? []) {
    if (!x.holder) continue;
    const y = (I1 ?? []).find((z) => z.what === x.what);
    if (!y?.holder || y.holder === x.holder) continue;
    // a person the cut does not list is never named in its composition (gate performance): the hand-over then comes from / goes off frame
    const giver = listed.includes(x.holder) ? `@${x.holder}'s hand` : 'a hand off frame';
    const taker = listed.includes(y.holder) ? `@${y.holder}'s hand` : 'a hand off frame';
    if (giver !== taker) passes.push(`${x.what} passes from ${giver} into ${taker} during the shot`);
  }
  const list = (a) => (a.length === 1 ? `${a[0]} in one hand, the other hand free` : a.length === 2 ? `${a[0]} in one hand and ${a[1]} in the other` : a.join(', '));
  const and = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
  // KB Tes 3 (010, 051, 017): "Grant starts with both hands empty and ends with a cardboard tray … on his car roof in one hand" — the engine knows only the
  // objects it tracks (Grant also held a phone and a folder), so an empty start or end is said as a pick-up / put-down, and a held thing is named without its place
  // one person lets go of a thing and another listed person ends with it in the same cut: that is a hand-over, not a put-down and a pick-up (IDEA01 audit 142,
  // 149, 155: "Frank puts down the pickup truck keys … Grace picks up" for keys pressed from palm to palm)
  // the pass line already says it: the giver's and the taker's own lines leave that thing out
  const handed = new Set((I0 ?? []).filter((x) => { const y = (I1 ?? []).find((z) => z.what === x.what); return x.holder && y?.holder && y.holder !== x.holder; }).map((x) => x.what));
  const per = listed.filter((w) => held(I0, w).length || held(I1, w).length).map((w) => {
    const a = held(I0, w).map(heldName);
    const b = held(I1, w).map(heldName);
    if ([...held(I0, w), ...held(I1, w)].some((x) => handed.has(x)) && a.join('|') !== b.join('|')) return `@${w} starts with ${a.length ? list(a) : 'both hands empty'} and ends with ${b.length ? list(b) : 'both hands empty'}`;
    if (a.join('|') === b.join('|')) { const k = held(I0, w).filter(named).map(heldName); return k.length ? `@${w} holds ${list(k)}` : ''; }
    if (!a.length) return `@${w} picks up ${and(b)} during the shot`;
    if (!b.length) return `@${w} puts down ${and(a)} during the shot`;
    return `@${w} starts with ${list(a)} and ends with ${list(b)}`;
  });
  const all = [...passes, ...per.filter(Boolean)];
  return all.length ? `hands: ${all.join('; ')}` : '';
}

// covering, wiping or painting something out: the end must be opaque and complete, or the model draws a see-through, half-done layer
const COVER_RE = /\b(?:paint(?:s|ed|ing)?\s+(?:over|out)|cover(?:s|ed|ing)?|wipe(?:s|d)?\s+(?:out|off|away)|eras(?:e|es|ed|ing)|blot(?:s|ted)?\s+out|scrub(?:s|bed)?\s+out|drag(?:s|ged)?\b[^.;]{0,60}\b(?:across|over))\b/i;
const GONE_RE = /\b(?:disappear(?:s|ed)?|vanish(?:es|ed)?|gone|hidden|under (?:the )?(?:wet |thick |fresh )?(?:white|paint|black|coat)|no longer (?:shows?|visible))\b/i;
// lettering on an object: an ALL-CAPS run of words next to a word that says it is written (the boat's name was invented in two lines in video 012)
const LETTER_CUE_RE = /\b(?:letters?|lettering|name|reads?|sign|painted|written|words?|plate|banner|stencil(?:led)?)\b/i;
const CAPS_RUN_RE = /(?<![@\w-])([A-Z][A-Z'’.&]+(?:\s+[A-Z][A-Z'’.&]+)*)(?![\w-])/g;
const NOT_LETTERING = new Set(['OK', 'TV', 'ID', 'USA', 'FBI', 'CCTV', 'LED', 'ATM', 'CEO', 'DNA', 'ER', 'ICU', 'GPS', 'SUV', 'VIP', 'CUT', 'INT', 'EXT', 'POV', 'OTS']);

/**
 * Craft notes of a cut (same pin): returns { cut, warns } with
 *   - a person seen in part (performance partial) in a close shot or a shot of a hand: "only part of @X is in the shot, in @X's own clothes (the sleeve of
 *     the cream wool coat), never anyone else's sleeve or hand"
 *   - lettering on an object: 'the lettering "MARGARET ANN" is written exactly so, in one single line, … in every shot'
 *   - a covering action: the end is solid and opaque, nothing underneath shows through; a warning when a whole thing is covered in 3 s or less
 */
export function cutCraftNotes(cut, { characters = [], scene = '', cid = '', absent = [], tight = false } = {}) {
  const warns = [];
  const notes = [];
  // the people of the segment this cut does not list, for a cut whose camera is not placed in the space (no positions sentence said it yet)
  if (!/is not in the shot, off frame/.test(String(cut?.composition ?? ''))) {
    const listed = new Set((cut?.characters ?? []).map((x) => String(x).replace(/^@/, '')));
    // (app patch 2026-12-04, prompt length) not again for a person the author's composition already sends out of the frame
    const saidAway = (w) => new RegExp(`@${w}(?![A-Z0-9-])[^;.]{0,40}\\b(?:out of (?:the )?(?:frame|shot|picture)|off[- ](?:frame|screen)|not in (?:the )?(?:frame|shot))`, 'i').test(String(cut?.composition ?? ''));
    for (const w of new Set(absent.map((x) => String(x).replace(/^@/, '')))) if (!listed.has(w) && !(tight && saidAway(w))) notes.push(`@${w} is not in the shot, off frame`);
  }
  const text = `${cut?.composition ?? ''} ${cut?.action ?? ''}`;
  const close = CLOSE_SIZES.test(String(cut?.size ?? ''));
  for (const p of (cut?.performance ?? []).filter((x) => x?.partial)) {
    const id = String(p.who ?? '').replace(/^@/, '');
    const ch = characters.find((c) => c.id === id) ?? characters.find((c) => id.startsWith(`${c.id}-`));
    // close shots only: in a wide or medium cut the same line pulled far or back-turned people into the foreground and merged their outfits
    // (KB Test 2026-12-02, segments 009, 012, 025, 037: Dolores in Vanessa's blazer, Vanessa in Ruth's apron, Marcus brought indoors)
    if (!ch || !close) continue;
    // only when the cut shows their hand: not over a shoulder or the back of a head (the Foreground figure line says that), nor a shot of feet, knees or a face
    // (IDEA01 audit 001, 004, 011, 145, 148, 216, 270: "only part of X … hand and sleeve" next to "the back of X's head and shoulder", a shot of shoes, "the edge of Chloe's face")
    const mine = [cut?.cameraPosition, cut?.composition].map((x) => String(x ?? '')).join('; ').split(/;\s*|\.\s+/).filter((c) => new RegExp(`@${id}(?![A-Z0-9-])`).test(c)).join(' ');
    if (/\b(?:shoulders?|back of (?:the|his|her|their) head|head|face|profile|feet|shoes?|knees?|legs?|lap|back|over-the-shoulder)\b/i.test(mine) && !/\b(?:hand|hands|fingers?|sleeve|wrist|palm|arm)\b/i.test(mine)) continue;
    if (new RegExp(`over @${id}(?![A-Z0-9-])['’]s`).test(String(cut?.cameraPosition ?? ''))) continue;
    notes.push(`only part of @${id} is in the shot: @${id}'s own hand and sleeve, exactly as @${id}'s reference shows them, never anyone else's sleeve or hand`); // no garment word: the wardrobe audit refuses clothing the plan names
  }
  const letters = new Set();
  for (const clause of text.split(/[.;]/)) {
    if (!LETTER_CUE_RE.test(clause)) continue;
    for (const m of clause.matchAll(CAPS_RUN_RE)) {
      const run = m[1].trim();
      if (run.replace(/[^A-Z]/g, '').length < 3 || NOT_LETTERING.has(run) || /^(?:CHAR|LOC|PROP)\b/.test(run)) continue;
      letters.add(run);
    }
  }
  // a sign whose words the cut does not spell is drawn with any words (KB Test 2026-12-02: "the new black name", "the diner's old name")
  if (!letters.size && /\b(?:sign|board|banner|plaque|placard)\b/i.test(text) && /\b(?:old|new|fresh|own)\s+(?:\w+\s+)?name\b|\b(?:freshly\s+)?(?:lettered|lettering)\b/i.test(text)) warns.push(`${cid}: the cut shows a sign's lettering without its words: spell the words it carries at this moment in capitals (the model otherwise invents a name)`);
  for (const l of letters) notes.push(`the lettering ${l} is written exactly so, in one single line, with the same letters, size and colour in every shot`); // no quotes: quoted text in a plan reads as speech (gate protocol-clean)
  let action = cut?.action;
  if (COVER_RE.test(text) && GONE_RE.test(text)) {
    action = `${String(action ?? '').trim()} The covering is solid and opaque, laid in overlapping strokes; when it ends nothing of what was underneath shows through.`.trim();
    if (Number(cut?.seconds) > 0 && Number(cut.seconds) <= 3 && /\b(?:whole|entire|all|every)\b/i.test(text)) warns.push(`${cid}: the cut covers a whole thing in ${cut.seconds} s: a real hand needs more strokes than that; give it a longer cut, or end the cut when part of it is covered (warning, not a gate)`);
  }
  if (!notes.length && action === cut?.action) return { cut, warns };
  const composition = notes.length ? `${String(cut?.composition ?? '').trim().replace(/[;.,]\s*$/, '')}; ${notes.join('; ')}` : cut?.composition;
  return { cut: { ...cut, composition, action }, warns };
}

/** a scene object that the image of the place also shows: the clause of its dressing that names it (two of its words, or its only word), else null */
function dressingClause(sp, what) {
  const own = words(what);
  if (!own.length) return null;
  const need = Math.min(2, own.length);
  for (const text of sp?.[DRESSING] ?? []) {
    for (const clause of String(text ?? '').split(/[,;.]|\band\b/)) {
      const cw = new Set(words(clause).map((x) => x.replace(/s$/, '')));
      if (own.filter((x) => cw.has(x.replace(/s$/, ''))).length >= need) return clean(clause);
    }
  }
  return null;
}

/* ---------------------------------------------------------------- cameras ---------------------------------------------------------------- */

/** the kind of a camera spec: 'ots' ({ over, shoulder, toward }), 'person' (at a person) or 'fixed' (at a cell, point or id) */
const camKind = (spec, people) => (spec?.over != null ? 'ots' : !isPoint(spec?.at) && people[noTag(spec?.at)] ? 'person' : 'fixed');

/** a camera spec placed in the space: { p, look, kind } or { error } */
export function cameraOf(sp, spec, people = {}) {
  if (spec?.over != null) {
    const a = people[noTag(spec.over)];
    if (!a) return { error: `over ${spec.over} is not a placed person` };
    const tp = DIR_VEC[spec.toward] ? addv(a.p, DIR_VEC[spec.toward], 3) : isPoint(spec.toward) ? spec.toward : people[noTag(spec.toward)]?.p ?? pointOf(sp, noTag(spec.toward));
    if (!tp) return { error: `toward ${spec.toward} is not a direction, an id of the space or a placed person` };
    if (len(sub(tp, a.p)) < 0.2) return { error: `@${noTag(spec.over)} and ${spec.toward} stand on one spot: no shoulder to look over` };
    const d = unit(sub(tp, a.p));
    const s = spec.shoulder === 'left' ? leftOf(d) : rightOf(d);
    const back = typeof spec.dist === 'number' && spec.dist > 0 ? spec.dist : OTS_BACK;
    const raw = addv(addv(a.p, d, -back), s, OTS_SIDE);
    const p = keepIn(sp, raw, CAMERA_MARGIN);
    return { p, look: unit(sub(tp, p)), kind: 'ots', anchor: noTag(spec.over), target: tp, squeezed: len(sub(raw, p)) };
  }
  const raw = placeRaw(sp, spec?.at, spec?.side, people, { dist: spec?.dist, role: 'camera' });
  if (!raw) return { error: `at ${JSON.stringify(spec?.at)} is not a cell, a point, an id of the space or a placed person${spec?.dist != null && !spec?.side ? ' (dist needs a side)' : ''}` };
  const p = keepIn(sp, raw, CAMERA_MARGIN);
  const look = lookOf(sp, spec?.looks, p, people);
  if (!look) return { error: `looks ${spec?.looks} is not a direction, an id of the space or a placed person` };
  return { p, look, kind: camKind(spec, people), anchor: camKind(spec, people) === 'person' ? noTag(spec.at) : null, squeezed: len(sub(raw, p)) };
}

/** the words of where a fixed camera stands: by a landmark only when it is really there (1.5 m), else near the wall at its back, else in the middle */
function placeWords(sp, spec, cam) {
  const at = isPoint(spec?.at) ? null : noTag(spec?.at);
  const k = at ? kindOf(sp, at) : null;
  if (k === 'zone' && !spec.side) return `in ${what(sp, at)}`;
  let best = null;
  for (const x of [...(sp?.objects ?? []), ...(sp?.openings ?? [])]) {
    const q = pointOf(sp, x.id);
    const o = (sp.objects ?? []).includes(x) ? x : null;
    const d = o ? Math.max(0, len(sub(cam.p, q)) - Math.min(...footprintOf(o)) / 2) : len(sub(cam.p, q));
    if (!best || d < best.d) best = { id: x.id, d };
  }
  if (best && best.d <= 1.5) return `by ${what(sp, best.id)}`;
  const [W, D] = sizeOf(sp);
  const walls = [['west', cam.p[0], W], ['east', W - cam.p[0], W], ['south', cam.p[1], D], ['north', D - cam.p[1], D]].sort((a, b) => a[1] - b[1]);
  const [side, dw, across] = walls[0];
  return dw <= Math.max(1.0, across / 4) ? `near ${sideText(sp, side)}` : 'in the middle of the space';
}

/**
 * The printed camera position of a camera spec, computed from the one view (frameOf). Returns { p, look, kind, frame, text, place, background } or { error }.
 *   fixed   "<height>, <framing>, by the hall door, looking at @B, <wall> in the background; <wall> on the left of the frame and <wall> on the right"
 *   person  "<height>, <framing>, a step from @A, looking at @A, <wall> in the background"
 *   ots     "<height>, over-the-shoulder shot over @A's left shoulder toward @B, <framing>; @A in the right foreground, <wall> in the background"
 * then, for a fixed or an over-the-shoulder camera, each way through in the picture (doorsInView): "; the door to the hall, standing open, on the left of the
 * frame in the background", and last the walls at the edges of a fixed camera. textNoEdges is the same without those walls (the start of a moving camera).
 */
export function cameraShot(sp, spec, people = {}, { lens = null } = {}) {
  const cam = cameraOf(sp, spec, people);
  if (cam.error) return cam;
  const frame = frameOf(sp, cam, people, { lens });
  const bg = frame.background.text;
  const head = [clean(spec.height), cam.kind === 'ots' ? null : clean(spec.framing)].filter(Boolean);
  let place;
  let rest;
  let edges = '';
  // a camera that goes with a person prints only what stays true wherever they walk (no walls at the edges, no doors: those change as it travels)
  let doors = cam.kind === 'person' ? [] : doorsInView(sp, cam, frame.fov, people);
  // the way through the camera looks toward is named once, where it is looked at (with its state), not again as a door in the picture
  const aimed = (id) => { const d = doors.find((x) => x.id === id); if (!d) return ''; doors = doors.filter((x) => x !== d); return d.state ? `, ${STATE_WORDS[d.state]}` : ''; };
  if (cam.kind === 'ots') {
    const tgt = DIR_VEC[spec.toward] ? '' : people[noTag(spec.toward)] ? ` toward @${noTag(spec.toward)}` : isPoint(spec.toward) ? '' : ` toward ${what(sp, noTag(spec.toward))}${aimed(noTag(spec.toward))}`;
    place = `over-the-shoulder shot over @${cam.anchor}'s ${spec.shoulder} shoulder${tgt}${filled(spec.framing) ? `, ${clean(spec.framing)}` : ''}`;
    const a = frame.subjects[cam.anchor];
    rest = `; @${cam.anchor} in the ${a && (a.side === 'left' || a.side === 'right') ? `${a.side} ` : ''}foreground, ${bg} in the background`;
  } else if (cam.kind === 'person') {
    const a = frame.subjects[cam.anchor];
    const inPic = a && a.side !== 'behind' && a.side !== 'outside';
    place = inPic ? `a step from @${cam.anchor}` : `beside @${cam.anchor}`;
    rest = inPic ? `, looking at @${cam.anchor}, ${bg} in the background` : `, looking toward ${bg}`;
  } else {
    place = placeWords(sp, spec, cam);
    const t = isPoint(spec.looks) ? null : noTag(spec.looks);
    const toward = people[t] ? `looking at @${t}, ${bg} in the background` : findId(sp, t) ? `looking toward ${what(sp, t)}${aimed(t)}${what(sp, t) === bg || bg.includes(what(sp, t)) ? '' : `, ${bg} beyond`}` : `looking toward ${bg}`; // a direction, a cell or a point: the wall it meets
    const e = edgesOf(sp, cam, frame.fov);
    const lr = [e.left ? `${wallWords(sp, e.left)} on the left of the frame` : null, e.right ? `${wallWords(sp, e.right)} on the right` : null].filter(Boolean);
    rest = `, ${toward}`;
    edges = lr.join(' and ');
  }
  const textNoEdges = `${[...head, place].join(', ')}${rest}${doors.map((d) => `; ${d.text}`).join('')}`;
  const text = `${textNoEdges}${edges ? `; ${edges}` : ''}`;
  return { ...cam, frame, text, textNoEdges, place, background: bg, doors };
}

/** kept for the callers of the first model: the printed position and background of a camera spec (no lens) */
export function resolveCamera(sp, spec, people = {}) {
  const r = cameraShot(sp, spec, people);
  return r.error ? r : { p: r.p, look: r.look, kind: r.kind, place: r.place, text: r.text, behind: r.background, frame: r.frame };
}

/**
 * The setups of a scene with their position (and what is behind the subject) generated from the space; errors for the setups that cannot be resolved.
 * people: the people of the scene, or a function beat → people. A set-up is placed with the people as they are at its `beat` (default 1, the opening of
 * the scene): its printed words are true from there on until someone it depends on moves.
 */
export function resolveSetupsOfScene(sp, setups, people) {
  const errors = [];
  const at = (b) => (typeof people === 'function' ? people(b) : people);
  const out = (setups ?? []).map((s) => {
    const r = cameraShot(sp, s, at(s.beat ?? 1));
    if (r.error) { errors.push(`set-up ${s.id}: ${r.error}`); return { ...s }; }
    return { ...s, position: r.text, behind: r.background };
  });
  return { setups: out, errors };
}

/**
 * The camera of one cut (a set-up or a view, optionally moving: view.to is where it ends), seen with the people at the start of the cut (P0) and at its end (P1).
 * Returns { start, end, text } (text = the printed position of a view: the start, then where a moving camera ends) or { error }.
 */
export function cutShot(sp, spec, P0, P1, { lens = null } = {}) {
  const start = cameraShot(sp, spec, P0, { lens });
  if (start.error) return start;
  const endSpec = spec.to ? { height: spec.to.height ?? spec.height, ...spec.to } : spec;
  const end = cameraShot(sp, endSpec, P1, { lens });
  if (end.error) return { error: `to: ${end.error}` };
  let text = start.text;
  if (spec.to) {
    // a moving camera: where it starts (without the walls at the edges of the frame: they change as it moves), then only what changes
    const startText = start.textNoEdges;
    const t = isPoint(endSpec.looks) ? null : noTag(endSpec.over ? endSpec.toward : endSpec.looks);
    const target = P1[t] ? `@${t}` : findId(sp, t) ? `${what(sp, t)}${DOOR_STATES.includes(doorsOf(sp, P1)[t]) ? `, ${STATE_WORDS[doorsOf(sp, P1)[t]]}` : ''}` : null;
    const ending = target ? `ending on ${target}${P1[t] ? `, ${end.background} in the background` : ''}` : `ending looking toward ${end.background}`;
    let move;
    if (endSpec.over) move = `moves round behind @${noTag(endSpec.over)} to look over their ${endSpec.shoulder} shoulder`;
    else if (len(sub(end.p, start.p)) < 0.3) move = 'turns where it stands';
    else if (end.kind === 'person') move = `moves to ${end.place}`;
    else move = `moves ${/^(?:by|near) /.test(end.place) ? `to a spot ${end.place}` : end.place === 'in the middle of the space' ? 'to the middle of the space' : `to ${end.place}`}`;
    text = `${startText}; the camera ${move}, ${ending}`;
  }
  return { start, end, text };
}

/* ---------------------------------------------------------------- staging sheets under the pin ---------------------------------------------------------------- */

const FACING_OK = (sp, f, cast) => DIRS.includes(f) || isPoint(f) || Boolean(findId(sp, noTag(f))) || cast.has(noTag(f));
const SETUP_FORBIDDEN = ['position', 'behind'];
const AT_OK = (sp, at, cast) => isPoint(at) ? insideRoom(sp, at) : Boolean(CELLS[at] || findId(sp, noTag(at)) || cast.has(noTag(at)));
const OTS_PROSE_RE = /\bover[- ]the[- ]shoulder\b|\bOTS\b|\bover @?[A-Z][A-Z0-9-]*['’]s\b|\bshoulder\b/i;

/** the camera fields of a set-up or a view: one of the two forms, each with what it needs */
export function cameraSpecProblems(w, s, sp, cast, { allowTo = false } = {}) {
  const out = [];
  const bad = (m) => out.push(`${w}: ${m}`);
  if (!filled(s?.height)) bad('height is required ("at eye level", "low, at knee height", "raised above the heads")');
  else for (const m of printedWordProblems(`${w}.height`, s.height)) out.push(m);
  if (s?.framing != null) for (const m of printedWordProblems(`${w}.framing`, s.framing)) out.push(m);
  if (s?.dist != null && !(typeof s.dist === 'number' && s.dist > 0 && s.dist < 100)) bad('dist must be a number of metres');
  if (s?.to != null && !allowTo) bad('to (a moving camera) belongs to the view of one cut, not to a set-up');
  if (s?.over != null) {
    for (const k of ['at', 'side', 'looks']) if (s[k] != null) bad(`an over-the-shoulder camera is placed by over / shoulder / toward: delete ${k}`);
    if (!cast.has(noTag(s.over))) bad(`over "${s.over}" is not a character of the scene (the person whose shoulder it is)`);
    if (!['left', 'right'].includes(s.shoulder)) bad('shoulder must be "left" or "right" (that person\'s own shoulder)');
    if (s.toward == null || !(DIRS.includes(s.toward) || isPoint(s.toward) || findId(sp, noTag(s.toward)) || cast.has(noTag(s.toward)))) bad('toward must be a character, an id of the space, a point or a direction (what the camera looks at past the shoulder)');
    else if (noTag(s.toward) === noTag(s.over)) bad('toward names the person whose shoulder it is');
  } else {
    if (s?.shoulder != null || s?.toward != null) bad('shoulder and toward belong to an over-the-shoulder camera: give over (the person) as well, or delete them');
    if (s?.at == null || !filled(String(s?.looks ?? '')) && !isPoint(s?.looks)) bad('at and looks are required (where the camera stands, what it looks at)');
    else {
      if (!AT_OK(sp, s.at, cast)) bad(`at ${JSON.stringify(s.at)} is not a cell, a point in the room, an id of the space or a character of the scene`);
      if (s.side != null && !DIRS.includes(s.side)) bad('side must be a direction (north … north-west)');
      if (!isPoint(s.at) && cast.has(noTag(s.at)) && !DIRS.includes(s.looks)) bad(`a camera that goes with @${noTag(s.at)} looks in a direction (north … north-west), so its printed words stay true wherever they walk; looking at a person is for a camera at a fixed place, or an over-the-shoulder camera (over / shoulder / toward)`);
      if (!isPoint(s.at) && cast.has(noTag(s.at)) && !DIRS.includes(s.side ?? '')) bad(`a camera that goes with @${noTag(s.at)} needs side: the direction from them where the camera stands`);
    }
    if (filled(s?.framing) && OTS_PROSE_RE.test(s.framing)) bad(`framing says "${s.framing.match(OTS_PROSE_RE)[0]}": an over-the-shoulder camera is data { over, shoulder: left | right, toward }, so its place, its side of the frame and its background are computed; framing keeps what is not geometry ("looking up", "through the doorway")`);
  }
  if (s?.to != null && allowTo) {
    if (typeof s.to !== 'object' || Array.isArray(s.to)) bad('to must be where the moving camera ends: { at, side?, dist?, looks } or { over, shoulder, toward }');
    else for (const m of cameraSpecProblems(`${w}.to`, { height: s.height, ...s.to }, sp, cast)) out.push(m);
  }
  return out;
}

/**
 * Problems of one staging sheet under the spatial model. `scene` = the input scene, `sp` = the space of its location (null: the location has no space).
 * Positions: at (cell | point | id | person) + side? + dist? + facing (direction | point | id | person) required; place (prose, optional) without left / right.
 * moves: [{ beat, who, to, side?, dist?, via?, facing? }]. doors: [{ id, state: open | closed | ajar, beat? }].
 * items: [{ what, at, side?, dist?, moves?: [{ beat, to, side?, dist? }] }] a scene object (at / to a person = in their hands), never in the image of the place;
 *        [{ id, at, side? }] a movable object of the space put somewhere else by this scene.
 * design: set-ups are { id, shows, height, framing?, at, side?, dist?, looks } or { id, shows, height, framing?, over, shoulder, toward, dist? } (position and behind are generated), and no axis.
 */
export function stagingSpaceProblems(e, scene, sp, entries = [e]) {
  const out = [];
  const bad = (m) => out.push(m);
  if (!sp) return [`location ${scene?.location} has no space plan (tools/spec-locations.mjs): the staging of scene ${scene?.id} cannot be placed in it`];
  const cast = new Set(scene?.characters ?? []);
  const pos = Array.isArray(e?.positions) ? e.positions : [];
  for (const p of pos) {
    const who = p?.who;
    if (p?.at == null || (!isPoint(p.at) && !filled(p.at))) bad(`${who}: "at" is required under the spatial model (a cell, a point [x, y] in metres, an id of the space or a person of the scene)`);
    else if (!AT_OK(sp, p.at, cast)) bad(`${who}: at ${JSON.stringify(p.at)} is not a cell, a point in the room, an id of ${scene.location} or a character of the scene (ids: ${idsOf(sp).join(', ')})`);
    else if (noTag(p.at) === who) bad(`${who}: at names the person themself`);
    if (p?.side != null && !DIRS.includes(p.side)) bad(`${who}: side must be a direction (north … north-west)`);
    if (p?.dist != null && !(typeof p.dist === 'number' && p.dist >= 0 && p.dist < 100)) bad(`${who}: dist must be a number of metres`);
    if (p?.dist != null && p.side == null) bad(`${who}: dist needs a side (the direction it goes in)`);
    if (p?.facing == null || (!isPoint(p.facing) && !filled(p.facing))) bad(`${who}: "facing" is required under the spatial model (a direction, an id of the space or a person)`);
    else if (!FACING_OK(sp, p.facing, cast)) bad(`${who}: facing "${p.facing}" is not a direction, an id of the space or a character of the scene`);
    if (p?.place != null && LEFT_RIGHT_RE.test(String(p.place))) bad(`${who}: place says "${String(p.place).match(LEFT_RIGHT_RE)[0]}": left and right belong to one camera; at / side place the person`);
    if (p?.place != null && COMPASS_RE.test(String(p.place))) bad(`${who}: place says "${String(p.place).match(COMPASS_RE)[0]}": a compass word in a sentence the authors copy into prompts; at / side carry it`);
    const obj = isPoint(p?.at) ? null : findId(sp, noTag(p?.at));
    if (filled(p?.place) && obj && !sharesWord(p.place, obj.what)) bad(`${who}: place ("${clean(p.place)}") does not name ${noTag(p.at)} (${obj.what}), where at puts them: the two say different things`);
  }
  const earlier = (entries ?? []).filter((x) => x.scene === e?.scene && x.beat < (e?.beat ?? 1));
  const prior = earlier.length ? peopleAt(sp, earlier, e.scene, (e.beat ?? 1) - 0.5).people : {};
  const people = placePeople(sp, pos, prior);
  for (const p of pos) if (p?.at != null && !people[p.who]) bad(`${p.who}: cannot be placed (at names a person who is not placed, or the two place each other)`);
  for (const x of sameSpots(people)) bad(`@${x.a} and @${x.b} stand on one spot (${m1(x.d)} m apart) when beat ${e.beat ?? 1} starts: give one of them a side${x.d > 0 ? ' and a dist' : ''} (two people side by side are about 0.6 m apart, face to face in talk about 1 m)`);
  (e?.moves ?? []).forEach((m, i) => {
    const w = `moves[${i + 1}]`;
    if (!Number.isInteger(m?.beat) || m.beat < (e.beat ?? 1) || m.beat > (scene?.beats ?? []).length) bad(`${w}: beat must be a beat of the scene from beat ${e.beat ?? 1} on (the beat in which the walk happens)`);
    if (!cast.has(m?.who)) bad(`${w}: who "${m?.who}" is not a character of the scene`);
    for (const k of ['to', 'via']) if (m?.[k] != null && !AT_OK(sp, m[k], cast)) bad(`${w}: ${k} ${JSON.stringify(m[k])} is not a cell, a point in the room, an id of the space or a character of the scene`);
    if (m?.to == null || (!isPoint(m.to) && !filled(m.to))) bad(`${w}: to is required (where the person ends up)`);
    if (m?.dist != null && !(typeof m.dist === 'number' && m.dist >= 0 && m.side != null)) bad(`${w}: dist must be a number of metres, with a side`);
    if (m?.facing != null && !FACING_OK(sp, m.facing, cast)) bad(`${w}: facing "${m.facing}" is not a direction, an id or a character`);
  });
  // walks: from where the person is when the move starts, through via, to the target; never through a blocking object, never onto another person
  if (!out.length) {
    for (const [i, m] of (e?.moves ?? []).entries()) {
      const before = peopleAt(sp, [...earlier, { ...e, moves: (e.moves ?? []).slice(0, i) }], e.scene, m.beat + 1).people;
      const from = before[m.who]?.p;
      const to = placeOf(sp, m.to, m.side, before, { dist: m.dist });
      if (!from || !to) { bad(`moves[${i + 1}]: ${m.who} cannot be placed before or after the walk`); continue; }
      const viaP = m.via != null ? placeOf(sp, m.via, null, before) : null;
      const legs = viaP ? [[from, viaP], [viaP, to]] : [[from, to]];
      const ends = [m.to, m.via].filter((x) => x != null && !isPoint(x)).map(noTag);
      const crossed = [...new Set(legs.flatMap(([a, b]) => (a && b ? crossedObjects(sp, a, b, { ends }) : [])))];
      if (crossed.length) bad(`moves[${i + 1}]: ${m.who} walks to ${JSON.stringify(m.to)}${m.via ? ` via ${JSON.stringify(m.via)}` : ''} straight through ${crossed.map((x) => `${x} (${what(sp, x)})`).join(', ')}: give a via (a cell, a point or a zone) that walks around it`);
      const after = peopleAt(sp, [...earlier, { ...e, moves: (e.moves ?? []).slice(0, i + 1) }], e.scene, m.beat + 1).people;
      for (const x of sameSpots(after).filter((y) => y.a === m.who || y.b === m.who)) bad(`moves[${i + 1}]: after the walk @${x.a} and @${x.b} stand on one spot (${m1(x.d)} m apart): end the walk beside them (a side and a dist)`);
    }
  }
  (e?.items ?? []).forEach((it, i) => {
    const w = `items[${i + 1}]`;
    if (it?.id != null) {
      const o = (sp.objects ?? []).find((x) => x.id === it.id);
      if (!o) bad(`${w}: id ${it.id} is not an object of ${scene.location}`);
      else if (o.fixed) bad(`${w}: ${it.id} (${o.what}) is fixed in the location design: a scene cannot move it. If the place really changed, change tools/spec-locations.mjs (and every scene that uses it)`);
    } else if (!filled(it?.what)) bad(`${w}: what is required (the scene object: "a glass of water")`);
    if (it?.at == null || !AT_OK(sp, it.at, cast)) bad(`${w}: at must be a cell, a point, an id of the space or a character`);
    for (const k of Object.keys(it ?? {})) if (!['what', 'at', 'side', 'dist', 'id', 'moves', 'propId'].includes(k)) bad(`${w}: unknown field "${k}"`);
    if (it?.propId != null && !/^PROP-[A-Z0-9-]+$/.test(String(it.propId))) bad(`${w}: propId "${it.propId}" must look like PROP-...`);
    if (it?.side != null && !DIRS.includes(it.side)) bad(`${w}: side must be a direction (north … north-west)`);
    if (it?.id == null && filled(it?.what)) {
      for (const m of printedWordProblems(`${w}.what`, it.what)) bad(m);
      const shown = dressingClause(sp, it.what);
      if (shown) bad(`${w}: ${clean(it.what)} is a scene object (the scene places it and may move it), but the image of ${scene.location} shows it too ("${shown}"): two of it would be drawn. Take it out of the decor / traces of use of the location in tools/spec-locations.mjs; the staging sheet says where it is`);
    }
    if (it?.moves != null && !Array.isArray(it.moves)) bad(`${w}: moves must be a list: [{ beat, to, side?, dist? }]`);
    (Array.isArray(it?.moves) ? it.moves : []).forEach((m, j) => {
      const wm = `${w}.moves[${j + 1}]`;
      if (it.id != null) return bad(`${wm}: an object of the space is moved by its at; moves belong to a scene object (what, without id)`);
      if (!Number.isInteger(m?.beat) || m.beat < (e.beat ?? 1) || m.beat > (scene?.beats ?? []).length) bad(`${wm}: beat must be a beat of the scene from beat ${e.beat ?? 1} on (the beat in which it is taken or put down)`);
      if (m?.to == null || !AT_OK(sp, m.to, cast)) bad(`${wm}: to must be a character (who takes it), a cell, a point or an id of the space (where it is put)`);
      if (m?.side != null && !DIRS.includes(m.side)) bad(`${wm}: side must be a direction`);
      for (const k of Object.keys(m ?? {})) if (!['beat', 'to', 'side', 'dist'].includes(k)) bad(`${wm}: unknown field "${k}"`);
    });
  });
  if (e?.doors != null && !Array.isArray(e.doors)) bad('doors must be a list: [{ id, state, beat? }]');
  (Array.isArray(e?.doors) ? e.doors : []).forEach((d, i) => {
    const w = `doors[${i + 1}]`;
    const o = (sp.openings ?? []).find((x) => x.id === d?.id);
    if (!o) bad(`${w}: id ${d?.id} is not an opening of ${scene.location} (openings: ${(sp.openings ?? []).map((x) => x.id).join(', ') || 'none'})`);
    else if (!CLOSABLE_KINDS.includes(o.kind)) bad(`${w}: ${d.id} is a ${o.kind}: only ${CLOSABLE_KINDS.join(', ')} open and shut`);
    if (!DOOR_STATES.includes(d?.state)) bad(`${w}: state must be ${DOOR_STATES.join(', ')}`);
    if (d?.beat != null && !(Number.isInteger(d.beat) && d.beat >= (e.beat ?? 1) && d.beat <= (scene?.beats ?? []).length)) bad(`${w}: beat must be a beat of the scene from beat ${e.beat ?? 1} on (the beat in which someone opens or shuts it); leave it out for the state when this sheet starts`);
    for (const k of Object.keys(d ?? {})) if (!['id', 'state', 'beat'].includes(k)) bad(`${w}: unknown field "${k}"`);
  });
  const d = e?.design;
  if (d && typeof d === 'object') {
    if (d.axis != null) bad('design.axis is computed under the spatial model (from the people\'s places and each set-up\'s camera): delete it; the author sheet prints which side of the frame each person falls on');
    for (const [k, s] of (d.setups ?? []).entries()) {
      const w = `design.setups[${k + 1}] ${s?.id ?? ''}`.trim();
      for (const f of SETUP_FORBIDDEN) if (s?.[f] != null) bad(`${w}: ${f} is generated from the space under the spatial model: delete it and place the camera (at / side / looks, or over / shoulder / toward)`);
      const probs = cameraSpecProblems(w, s, sp, cast);
      if (s?.beat != null && !(Number.isInteger(s.beat) && s.beat >= 1 && s.beat <= (scene?.beats ?? []).length)) probs.push(`${w}: beat must be a beat of the scene (the moment whose places the set-up is computed from; default 1)`);
      out.push(...probs);
      const all = (entries ?? []).includes(e) ? entries : [...(entries ?? []), e];
      if (!probs.length) { const r = cameraOf(sp, s, s.beat ? peopleAt(sp, all, e.scene, s.beat).people : people); if (r.error) bad(`${w}: ${r.error}${s.beat ? ` (with the places at beat ${s.beat})` : ''}`); }
    }
  }
  return out;
}

const STOP = new Set(['the', 'a', 'an', 'of', 'and', 'with', 'in', 'on', 'at', 'by', 'to', 'its', 'their', 'his', 'her', 'from', 'into', 'near']);
const words = (s) => clean(s).toLowerCase().replace(/[^a-z\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
const sharesWord = (a, b) => { const B = new Set(words(b).map((w) => w.replace(/s$/, ''))); return words(a).some((w) => B.has(w.replace(/s$/, ''))); };

/* ---------------------------------------------------------------- what the words of a cut claim ---------------------------------------------------------------- */

/** the person an @tag names (an outfit tag @CHAR-X-CODE is @CHAR-X when CHAR-X is a known id) */
export function personOfTag(tag, ids) {
  const t = noTag(tag);
  if (ids.includes(t)) return t;
  return [...ids].sort((a, b) => b.length - a.length).find((id) => t.startsWith(`${id}-`)) ?? t;
}

/**
 * The one reader of what the words of a cut say about each person's place in the picture: { side: left | right, layer: foreground | background,
 * relation: faces the camera | back to the camera }. A value given two ways for one person is left out. Reads the person's clause (up to the next tag) in
 * cameraPosition and composition. A side relative to someone ("to the left of @CHAR-B", "on her right") and a person's own body side ("her left hand") are not claims.
 */
const FRAME_CLAIM = /\b(?:(?:at|on|to|in|into|toward|towards) the (left|right)(?:[- ]hand)?(?: (?:side|edge|half|third|foreground|background))?(?! of (?:@|him|her|them|his|the (?:door|table|sofa|bed|bar|desk|window|counter|pass)))|(left|right)(?: side| edge| half| third)? of (?:the )?(?:frame|picture|shot|screen)|(?:frame|screen) (left|right))\b/i;
const LAYER_CLAIM = /\b(?:in|into|filling|at) the (?:(?:left|right|lower|near|far|blurred|soft) )?(foreground|background)\b|\b(foreground|background) (?:edge|figure)\b/i;
const BACK_CLAIM = /\bback(?: turned)? to (?:the )?(?:camera|lens)\b|\b(?:turned|facing|looking) away from (?:the )?(?:camera|lens)\b/i;
const FACE_CLAIM = /\b(?:facing|toward|towards|into) (?:the )?(?:camera|lens)\b/i;
export function claimsOf(cut) {
  const seenBy = new Map();
  const put = (tag, k, v) => { const m = seenBy.get(tag) ?? {}; (m[k] ??= new Set()).add(v); seenBy.set(tag, m); };
  for (const text of [cut?.cameraPosition, cut?.composition]) {
    for (const clause of String(text ?? '').split(/[;.]|,(?!\d)|\s+(?:and|while|with)\s+(?=@)/)) {
      const tags = [...clause.matchAll(/@CHAR-[A-Z0-9][A-Z0-9-]*/g)];
      tags.forEach((m, k) => {
        const rest = clause.slice(m.index + m[0].length, k + 1 < tags.length ? tags[k + 1].index + 1 : clause.length).replace(/\b(?:his|her|their)\s+(?:left|right)\b/gi, '').replace(/^['’]s\b[^,]*?\bshoulder\b/i, '');
        const side = FRAME_CLAIM.exec(rest)?.slice(1).find(Boolean)?.toLowerCase();
        if (side) put(m[0], 'side', side);
        const layer = LAYER_CLAIM.exec(rest)?.slice(1).find(Boolean)?.toLowerCase();
        if (layer) put(m[0], 'layer', layer);
        if (BACK_CLAIM.test(rest)) put(m[0], 'relation', 'back to the camera');
        else if (FACE_CLAIM.test(rest)) put(m[0], 'relation', 'faces the camera');
      });
    }
  }
  return new Map([...seenBy].map(([t, m]) => [t, Object.fromEntries(Object.entries(m).filter(([, s]) => s.size === 1).map(([k, s]) => [k, [...s][0]]))]));
}

/** the people the words turn during the shot (composition or action): "@CHAR-X turns to …", "@CHAR-X … turning … to face the camera", "looks back over her shoulder" */
const TURN_RE = /\b(?:turn(?:s|ing|ed)?|swivel(?:s|ling|ing)?|spins?|spinning|whirls?|wheels? round|to face (?:the )?(?:camera|lens|him|her|them|@)|looks? (?:back|round|around|over (?:his|her|their) shoulder))\b/i;
export function turnsOf(cut) {
  const out = new Set();
  for (const text of [cut?.composition, cut?.action]) {
    for (const clause of String(text ?? '').split(/[;.]|\s+(?:and|while)\s+(?=@)/)) {
      const tags = [...clause.matchAll(/@CHAR-[A-Z0-9][A-Z0-9-]*/g)];
      tags.forEach((m, k) => {
        const rest = clause.slice(m.index + m[0].length, k + 1 < tags.length ? tags[k + 1].index : clause.length);
        if (!/^['’]s\b/.test(rest) && TURN_RE.test(rest)) out.add(m[0]);
      });
    }
  }
  return out;
}

/** frame-side claims for staged items in cut.composition: keyed by item `what` -> { side, layer, label } */
export function itemClaimsOf(cut, items = []) {
  const out = new Map();
  const comp = String(cut?.composition ?? '');
  if (!comp || !items.length) return out;
  const head = (w) => (String(heldName(w)).toLowerCase().replace(/@[a-z0-9-]+/g, ' ').match(/[a-z]+/g) ?? []).at(-1) ?? '';
  const heads = new Map();
  for (const it of items) {
    const h = head(it.what);
    if (h) heads.set(h, (heads.get(h) ?? 0) + 1);
  }
  const seen = new Map();
  const put = (key, k, v, label) => { const m = seen.get(key) ?? { label }; (m[k] ??= new Set()).add(v); seen.set(key, m); };
  for (const clause of comp.split(/[;.]|,(?!\d)/)) {
    if (/\bout of (?:the )?(?:frame|shot)\b|\bnot in (?:the )?(?:frame|shot)\b/i.test(clause)) continue;
    const low = clause.toLowerCase();
    for (const it of items) {
      const pid = it.propId ? `@${it.propId}` : null;
      const h = head(it.what);
      const byPid = pid && clause.includes(pid);
      const byHead = !byPid && h && h.length > 2 && heads.get(h) === 1 && new RegExp(`\\b${h}\\b`).test(low);
      if (!byPid && !byHead) continue;
      const side = FRAME_CLAIM.exec(clause)?.slice(1).find(Boolean)?.toLowerCase();
      if (side) put(it.what, 'side', side, pid ?? it.what);
      const layer = LAYER_CLAIM.exec(clause)?.slice(1).find(Boolean)?.toLowerCase();
      if (layer) put(it.what, 'layer', layer, pid ?? it.what);
    }
  }
  for (const [k, m] of seen) {
    const entry = { label: m.label };
    if (m.side?.size === 1) entry.side = [...m.side][0];
    if (m.layer?.size === 1) entry.layer = [...m.layer][0];
    if (entry.side || entry.layer) out.set(k, entry);
  }
  return out;
}

/** the frame sides the words give each person (tag → 'left' | 'right'), from claimsOf */
export function claimedSides(cut) {
  return new Map([...claimsOf(cut)].filter(([, c]) => c.side).map(([t, c]) => [t, c.side]));
}

/** a cut that may keep a prose camera position under the pin (a close shot shows a sliver of the room) */
export const closeSize = (cut) => CLOSE_SIZES.test(String(cut?.size ?? ''));

/* ---------------------------------------------------------------- the checks of a segment ---------------------------------------------------------------- */

const pct = (x) => `${Math.round(x * 100)}%`;
const OTS_CAMERA_RE = /\bover[- ]the[- ]shoulder\b|\bover @?CHAR-[A-Z0-9-]+['’]s (?:left |right )?shoulder\b|\bOTS\b/i;

/**
 * The spatial problems of one segment, in three kinds:
 *   fails  (ERROR)   a contradiction the geometry settles: a camera that cannot be placed; a set-up whose printed words are no longer true; a person listed in
 *                    the picture who stands behind the lens; words that put a person on the wrong side of the frame, or two people in the wrong order across
 *                    it (even both near the centre), or a nearer person in the background of a farther one. A moving camera or person is judged at both
 *                    ends of the cut: words true at either end are valid.
 *   warns  (WARNING) what the data cannot settle: a person likely beyond the edge of the lens, a person mostly hidden by a nearer body or a tall object,
 *                    words about facing the lens that the staged facing does not support, an over-the-shoulder camera behind a person who faces away from
 *                    the one they look at, a camera that crosses the line between two people.
 *   anything else is VALID: overlapping bodies, a shoulder in the foreground, a crossed line said in the note, a low or a high angle, a moving camera.
 * ctx: { sp, entries, scene, ids, setupsByScene }
 */
export function segmentSpaceIssues(seg, ctx) {
  const fails = [];
  const warns = [];
  const { sp, entries, scene, ids } = ctx;
  if (!sp) return { fails, warns };
  const opening = peopleAt(sp, entries, scene.id, 1).people;
  let prev = null;
  (seg?.cuts ?? []).forEach((c, i) => {
    const cid = `${seg.id}#${i + 1}`;
    const b0 = c.beats?.[0] ?? 1;
    const b1 = c.beats?.[1] ?? b0;
    const P0 = peopleAt(sp, entries, scene.id, b0).people;
    const P1 = peopleAt(sp, entries, scene.id, b1 + 1).people;
    let spec = null;
    let setup = null;
    if (c.view) spec = c.view;
    else if (c.setup && c.setup !== 'new') { setup = (ctx.setupsByScene?.[scene.id] ?? []).find((x) => x.id === c.setup) ?? null; spec = setup; }
    else if (OTS_CAMERA_RE.test(String(c.cameraPosition ?? ''))) fails.push(`${cid}: the camera position is an over-the-shoulder shot written in words ("${String(c.cameraPosition).match(OTS_CAMERA_RE)[0]}"): whose shoulder, on which side of the frame and what is behind are geometry, so write view { over, shoulder: left | right, toward, height } (a close shot too)`);
    else if (c.setup === 'new' && !closeSize(c)) fails.push(`${cid}: setup new on a ${c.size ?? '?'} shot needs view { at, side?, dist?, looks, height, framing? } or { over, shoulder, toward, height } (the camera placed in the space of ${scene.location}); only a close shot may keep its own prose position`);
    if (!spec) { prev = null; return; }
    const shot = cutShot(sp, spec, P0, P1, { lens: c.lens });
    if (shot.error) { fails.push(`${cid}: ${setup ? `set-up ${setup.id} cannot be placed here` : 'view'} (${shot.error})`); prev = null; return; }
    if (setup) {
      // a set-up prints one set of words for the whole scene (generated from the people at its opening); they must still be true at this cut
      const printed = cameraShot(sp, setup, setup.beat ? peopleAt(sp, entries, scene.id, setup.beat).people : opening);
      for (const [when, P] of [['start', P0], ['end', P1]]) {
        const now = cameraShot(sp, setup, P);
        if (!printed.error && !now.error && now.text !== printed.text) { fails.push(`${cid}: set-up ${setup.id} prints "${printed.text}", but at the ${when} of this cut it would be "${now.text}" (someone it depends on has moved): use setup: 'new' with a view for this cut`); break; }
      }
    }
    const listed = new Set((c.characters ?? []).map((x) => personOfTag(x, ids)));
    const partial = new Set((c.performance ?? []).filter((p) => p?.partial).map((p) => personOfTag(p.who, ids)));
    const turning = new Set([...turnsOf(c)].map((t) => personOfTag(t, ids)));
    // the author's words only: the camera position of a set-up or a view is generated from this same geometry (reading it too would let a contradiction cancel out)
    const claims = new Map([...claimsOf({ composition: c.composition })].map(([t, v]) => [personOfTag(t, ids), v]));
    const frames = [shot.start.frame, shot.end.frame];
    const both = (pred) => frames.every(pred); // a contradiction must hold at both ends of the cut
    const where = `from this camera (${shot.start.place})`;
    for (const who of listed) {
      if (!P0[who] && !P1[who]) continue;
      const S = frames.map((f) => f.subjects[who]);
      if (!partial.has(who) && S.every((s) => !s || s.side === 'behind')) fails.push(`${cid}: @${who} is listed in the frame, but ${where} they stand behind or beside the lens: move the camera, or take them out of the cut`);
      else if (!partial.has(who) && S.every((s) => !s || s.side === 'outside' || s.side === 'behind')) warns.push(`${cid}: @${who} is listed in the frame, but ${where} they stand beyond the edge of a ${c.lens ?? `${DEFAULT_FOV}-degree`} lens (bearing ${Math.round(S[0]?.bearing ?? 0)} degrees): widen the lens or turn the camera`);
      if (!partial.has(who) && S.every((s) => s && s.hiddenBy.some((h) => h.amount >= (h.by === `@${shot.start.anchor}` && shot.start.kind === 'ots' ? 0.85 : 0.6)))) {
        const h = S[0].hiddenBy.sort((a, b) => b.amount - a.amount)[0];
        warns.push(`${cid}: @${who} is about ${pct(h.amount)} behind ${h.by} ${where} (widths only, heights unknown): move the camera a little sideways if their face must read`);
      }
      const cl = claims.get(who) ?? {};
      if (cl.relation && !turning.has(who) && S.every((s) => s?.relation && !s.relation.startsWith('profile') && s.relation !== cl.relation)) {
        fails.push(`${cid}: the words have @${who} ${cl.relation === 'faces the camera' ? 'facing the lens' : 'with their back to the lens'}, but their staged facing makes it ${S[0].relation} here: write ${S[0].relation}, add a turn in action/composition, or change the camera`);
      }
    }
    for (const [who, cl] of claims) {
      if (!cl.side) continue;
      if (both((f) => { const s = f.subjects[who]; return s && (s.side === 'left' || s.side === 'right') && s.side !== cl.side; })) {
        const s = shot.start.frame.subjects[who];
        fails.push(`${cid}: the words put @${who} on the ${cl.side} of the frame, but ${where} they stand on the ${s.side}: write ${s.side}, or choose the camera that shows them on the ${cl.side}`);
      }
    }
    // order across the picture, even near the centre: a claimed left person must be left of a claimed right person
    const sideOf = [...claims].filter(([, v]) => v.side);
    for (const [a, va] of sideOf) for (const [b, vb] of sideOf) {
      if (va.side !== 'left' || vb.side !== 'right') continue;
      if (both((f) => f.subjects[a] && f.subjects[b] && f.subjects[a].depth > 0.1 && f.subjects[b].depth > 0.1 && f.subjects[a].bearing > f.subjects[b].bearing + 2) && !fails.some((m) => m.startsWith(`${cid}: the words put @${a}`) || m.startsWith(`${cid}: the words put @${b}`))) fails.push(`${cid}: the words put @${a} at the left and @${b} at the right, but ${where} @${b} is the further left of the two: swap them in the words, or move the camera to their other side`);
    }
    const layered = [...claims].filter(([, v]) => v.layer);
    for (const [a, va] of layered) for (const [b, vb] of layered) {
      if (va.layer !== 'foreground' || vb.layer !== 'background') continue;
      if (both((f) => f.subjects[a] && f.subjects[b] && f.subjects[a].depth > f.subjects[b].depth + 0.3)) fails.push(`${cid}: the words put @${a} in the foreground and @${b} in the background, but ${where} @${a} is the farther of the two: swap them, or move the camera to the other side`);
    }
    if (shot.start.kind === 'ots') {
      const a = P0[shot.start.anchor];
      const toTarget = unit(sub(cameraOf(sp, spec, P0).target, a.p));
      if (a?.facing && dot(a.facing, toTarget) < -0.2) warns.push(`${cid}: the camera looks over @${shot.start.anchor}'s shoulder, but they face away from what it looks at: the picture shows their face, not their shoulder (turn them in the staging sheet, or use another camera)`);
    }
    for (const [when, s] of [['', shot.start], [' (where the move ends)', shot.end]]) {
      if (s.squeezed > 0.15) { warns.push(`${cid}: the camera${when} would stand ${m1(s.squeezed)} m beyond a wall of ${scene.location}; it is kept at the wall, so the picture is tighter than asked${s.kind === 'ots' ? ' and the shoulder may not sit at the side of the frame' : ''} (give the person room behind them, or another camera)`); break; }
    }
    if (!closeSize(c)) {
      const I0 = itemsAt(sp, entries, scene.id, b0, P0);
      const I1 = itemsAt(sp, entries, scene.id, b1 + 1, P1);
      const nonPartial = new Set([...listed].filter((w) => !partial.has(w)));
      const iv0 = itemsInView(sp, shot.start, shot.start.frame.fov, I0, shot.start.frame, nonPartial);
      const iv1 = itemsInView(sp, shot.end, shot.end.frame.fov, I1, shot.end.frame, nonPartial);
      const sideOfBearing = (b) => (Math.abs(b) < CENTRE_DEG ? 'centre' : b > 0 ? 'right' : 'left');
      for (const [whatKey, ic] of itemClaimsOf(c, [...I0, ...I1])) {
        if (!ic.side) continue;
        const a = iv0.get(whatKey);
        const b = iv1.get(whatKey);
        const ends = [a, b].filter(Boolean);
        if (ends.length && ends.every((e) => { const s = sideOfBearing(e.bearing); return (s === 'left' || s === 'right') && s !== ic.side; })) {
          fails.push(`${cid}: the words put ${ic.label} on the ${ic.side} of the frame, but ${where} it sits on the ${sideOfBearing(ends[0].bearing)}: write ${sideOfBearing(ends[0].bearing)}, or choose the camera that shows it on the ${ic.side}`);
        }
      }
      for (const pid of c.props ?? []) {
        const staged = [...I0, ...I1].filter((it) => it.propId === pid);
        if (!staged.length) continue;
        const off = new RegExp(`@${pid}(?![A-Z0-9-])[^;.]{0,40}\\b(?:out of (?:the )?(?:frame|shot)|off[- ]frame)`, 'i').test(String(c.composition ?? ''));
        if (!off && !staged.some((it) => iv0.has(it.what) || iv1.has(it.what))) {
          fails.push(`${cid}: @${pid} is listed in props, but ${where} it is outside or behind the frame: move the camera, or take @${pid} out of this cut`);
        }
      }
    }
    // screen direction: two people listed in consecutive cuts whose order across the picture flips (bearings, so it holds near the centre too)
    const bearings = new Map(Object.values(shot.start.frame.subjects).filter((s) => s.depth > 0.1 && s.side !== 'outside' && listed.has(s.who)).map((s) => [s.who, s.bearing]));
    if (prev && !/\b(?:cross|crosses|crossed|crossing)\b/i.test(String(c.note ?? ''))) {
      const ws = [...bearings.keys()].filter((w) => prev.has(w));
      for (let a = 0; a < ws.length; a += 1) for (let b2 = a + 1; b2 < ws.length; b2 += 1) {
        const [wa, wb] = [ws[a], ws[b2]];
        const before = prev.get(wa) - prev.get(wb);
        const now = bearings.get(wa) - bearings.get(wb);
        if (Math.abs(before) > 2 && Math.abs(now) > 2 && Math.sign(before) !== Math.sign(now)) warns.push(`${cid}: @${wa} and @${wb} swap sides of the frame from the cut before (the camera crossed the line between them); a choice, but say it in the note if it is meant`);
      }
    }
    prev = new Map(Object.values(shot.end.frame.subjects).filter((s) => s.depth > 0.1 && s.side !== 'outside' && listed.has(s.who)).map((s) => [s.who, s.bearing]));
  });
  return { fails, warns };
}

/* ---------------------------------------------------------------- the 180-degree rule across a scene (app patch 2026-12-04) ---------------------------------------------------------------- */

const AXIS_NEAR = 0.25;          // a camera closer than this to the line between two people stands on it (no side) ...
const AXIS_ANGLE = 0.26;         // ... or within about 15 degrees of it, seen from the nearer of the two
const AXIS_RESET_SIZE = /\b(?:wide|establishing|master)\b/i; // a wide shot shows the whole room again: it may set a new side of the line

/** the pairs of people a cut's eyeline joins: "@A looks … at @B" → [A, B] (the first tag of a clause is the one who looks) */
export function eyelinePairs(cut, ids = []) {
  const out = [];
  for (const clause of String(cut?.eyeline ?? '').split(';')) {
    const ms = [...clause.matchAll(/@CHAR-[A-Z0-9][A-Z0-9-]*/g)];
    if (ms.length < 2) continue;
    const a = personOfTag(ms[0][0], ids);
    // a target is looked AT: "at @B", "toward @B", "up to @B" (not "away from @B", not "past @B", not "beside @B")
    for (let k = 1; k < ms.length; k += 1) {
      const before = clause.slice(ms[k - 1].index + ms[k - 1][0].length, ms[k].index);
      if (!/\b(?:at|towards?|to|on|into)\s+$/i.test(before) || /\b(?:away|past|beside|behind)\b[^,]*$/i.test(before)) continue;
      const b = personOfTag(ms[k][0], ids);
      if (b && b !== a) out.push([a, b]);
    }
  }
  return out;
}

/**
 * which side of the line from A to B a camera stands on: 1, -1, or 0 when it has no side: on or near the line (a camera that looks along the line, a
 * person looking into the lens), or with one of the two at or behind the lens (the look goes into the lens, not across the frame)
 */
function lineSide(a, b, cam) {
  const ab = unit(sub(b, a));
  const v = sub(cam.p, a);
  const c = ab[0] * v[1] - ab[1] * v[0];
  const near = Math.min(len(sub(cam.p, a)), len(sub(cam.p, b)));
  if (dot(sub(a, cam.p), cam.look) <= 0.1 || dot(sub(b, cam.p), cam.look) <= 0.1) return 0;
  return Math.abs(c) < Math.max(AXIS_NEAR, AXIS_ANGLE * near) ? 0 : Math.sign(c);
}

/**
 * The 180-degree rule over the cuts of one scene, segment after segment (one Omni generation cuts hard between shots, and the next segment continues the
 * same room): the first camera that sees two people look at each other sets the side of the line between them; a later cut that stands on the other side
 * swaps them across the frame and flips their looks, which the video model draws as two people changing places. Valid: a wide shot (it shows the room
 * again and sets the new side), a camera that moves across in the shot, either person moving (the line moves with them). Everything else is an ERROR.
 * state: one Map per scene, kept by the caller across the scene's segments. Returns { fails, sides } where sides lists, per pair of the segment, who is
 * on the left of the frame when both are in it ({ left, right }), for the camera sentence of the prompt.
 */
export function sceneAxisIssues(seg, ctx, state) {
  const fails = [];
  const sides = new Map();
  const { sp, entries, scene, ids } = ctx;
  if (!sp) return { fails, sides: [] };
  if (!SCREEN_ORDER.has(state)) SCREEN_ORDER.set(state, new Map());
  const order = SCREEN_ORDER.get(state);
  (seg?.cuts ?? []).forEach((c, i) => {
    const cid = `${seg.id}#${i + 1}`;
    let spec = null;
    if (c.view) spec = c.view;
    else if (c.setup && c.setup !== 'new') spec = (ctx.setupsByScene?.[scene.id] ?? []).find((x) => x.id === c.setup) ?? null;
    if (!spec) return;
    const b0 = c.beats?.[0] ?? 1;
    const b1 = c.beats?.[1] ?? b0;
    const P0 = peopleAt(sp, entries, scene.id, b0).people;
    const P1 = peopleAt(sp, entries, scene.id, b1 + 1).people;
    const axisFailsBefore = fails.length;
    const shot = cutShot(sp, spec, P0, P1, { lens: c.lens });
    if (shot.error) return;
    const pairsToCheck = new Map();
    for (const [x, y] of eyelinePairs(c, ids)) {
      const [a, b] = x < y ? [x, y] : [y, x];
      pairsToCheck.set(`${a}|${b}`, [a, b, true]);
    }
    const cutListed = new Set((c.characters ?? []).map((x) => personOfTag(x, ids)));
    for (const [key] of state) {
      if (pairsToCheck.has(key)) continue;
      const [a, b] = key.split('|');
      // both of the pair in this cut (they would swap sides of the frame); a single close of one of them stays the director's choice,
      // and naming who is left of whom for someone not listed would leave an undeclared tag in the prompt
      if (cutListed.has(a) && cutListed.has(b)) pairsToCheck.set(key, [a, b, false]);
    }
    for (const [key, [a, b, fromEyeline]] of pairsToCheck) {
      if (!P0[a]?.p || !P0[b]?.p) continue;
      const s0 = lineSide(P0[a].p, P0[b].p, shot.start.frame.cam);
      const s1 = P1[a]?.p && P1[b]?.p ? lineSide(P1[a].p, P1[b].p, shot.end.frame.cam) : 0;
      const est = state.get(key);
      const moved = est && (len(sub(est.a, P0[a].p)) > SAME_SPOT || len(sub(est.b, P0[b].p)) > SAME_SPOT);
      if (est && !moved && s0 && s0 !== est.side && !AXIS_RESET_SIZE.test(String(c.size ?? ''))) {
        fails.push(`${cid}: the camera crosses the line between @${a} and @${b} (180-degree rule): ${est.cid} filmed them from one side, this cut from the other, so they swap sides of the frame and their looks flip, and the video model draws them changing places. Keep this camera on the side of ${est.cid} (another set-up of the scene, or a view on that side; an over-the-shoulder pair uses opposite shoulders: over A's right, then over B's left), or make this cut a wide shot that shows the room again`);
      }
      if (fromEyeline || (est && !moved)) {
        const side = s1 || s0 || est?.side || 0;
        if (side) state.set(key, { side, a: (P1[a] ?? P0[a]).p, b: (P1[b] ?? P0[b]).p, cid: est && !fromEyeline ? est.cid : cid });
      }
      // who is left of whom from this camera (bearings, + right), when both stand in front of the lens
      const fa = shot.start.frame.subjects[a];
      const fb = shot.start.frame.subjects[b];
      if (!sides.has(key) && fa && fb && fa.depth > 0.1 && fb.depth > 0.1 && Math.abs(fa.bearing - fb.bearing) > 2) sides.set(key, fa.bearing < fb.bearing ? { left: a, right: b } : { left: b, right: a });
    }
    // after the 180-degree check: a pair it already refused in this cut is not reported a second time
    const axisPairs = fails.slice(axisFailsBefore).map((f) => f.match(/between @(\S+) and @(\S+) \(180/)).filter(Boolean).map((m) => [m[1], m[2]].sort().join('|'));
    screenOrderAcrossSegments(sp, spec, c, i, cid, P0, P1, ids, order, fails, new Set(axisPairs));
  });
  return { fails, sides: [...sides.values()] };
}

/*
 * Screen order across a segment boundary (PAM test the-spare-key 010 → 011, 2026-12-08). Two people who stand still and are both in the picture keep their
 * left-to-right order from the last cut of a segment to the first cut of the next one: each segment is rendered on its own, so a swap there is not read as a
 * new angle but as the two jumping places (Daniel left of Grace at the end of 010, right of her at the start of 011, same camera spot). Inside a segment a swap
 * stays a warning (segmentSpaceIssues: the cut before is in the same video). Valid: a wide shot (it shows the room again), either person moving since, a swap
 * said in the note ("we cross …"). Kept per scene, beside the axis state (WeakMap so the axis state's own pair keys are untouched).
 */
const SCREEN_ORDER = new WeakMap();
function screenOrderAcrossSegments(sp, spec, c, i, cid, P0, P1, ids, order, fails, reported = new Set()) {
  const shot = cutShot(sp, spec, P0, P1, { lens: c.lens });
  if (shot.error) return;
  const listed = new Set((c.characters ?? []).map((x) => personOfTag(x, ids)));
  const seen = (frame) => new Map(Object.values(frame.subjects).filter((s) => listed.has(s.who) && s.depth > 0.1 && s.side !== 'outside' && s.side !== 'behind').map((s) => [s.who, s.bearing]));
  if (i === 0 && !AXIS_RESET_SIZE.test(String(c.size ?? '')) && !/\b(?:cross|crosses|crossed|crossing)\b/i.test(String(c.note ?? ''))) {
    const now = seen(shot.start.frame);
    const ws = [...now.keys()].sort();
    for (let x = 0; x < ws.length; x += 1) for (let y = x + 1; y < ws.length; y += 1) {
      const [a, b] = [ws[x], ws[y]];
      const was = order.get(`${a}|${b}`);
      if (!was || reported.has(`${a}|${b}`) || !P0[a]?.p || !P0[b]?.p) continue;
      if (len(sub(was.pa, P0[a].p)) > SAME_SPOT || len(sub(was.pb, P0[b].p)) > SAME_SPOT) continue; // somebody moved since: the order may change
      const d = now.get(a) - now.get(b);
      if (Math.abs(was.d) > 2 && Math.abs(d) > 2 && Math.sign(was.d) !== Math.sign(d)) {
        const leftNow = d < 0 ? a : b;
        fails.push(`${cid}: @${a} and @${b} swap sides of the frame from ${was.cid}, the last shot of the segment before (there @${leftNow === a ? b : a} was on the left, here @${leftNow}); each segment is drawn on its own, so the swap reads as the two jumping places. Keep this camera on the side of ${was.cid} (another set-up or a view on that side), open on a wide shot, or say the crossing in the note`);
      }
    }
  }
  const end = seen(shot.end.frame);
  const ws = [...end.keys()].sort();
  for (let x = 0; x < ws.length; x += 1) for (let y = x + 1; y < ws.length; y += 1) {
    const [a, b] = [ws[x], ws[y]];
    if (!P1[a]?.p || !P1[b]?.p) continue;
    order.set(`${a}|${b}`, { d: end.get(a) - end.get(b), pa: P1[a].p, pb: P1[b].p, cid });
  }
}

/* ---------------------------------------------------------------- derived views for the other tools ---------------------------------------------------------------- */

/** the four panels' cameras: { key, label, cam: { p, look } } (metres) */
export function panelCameras(sp) {
  const [W, D] = sizeOf(sp);
  const est = sp.views.establishing;
  // a panel camera stands inside the room, a short step in from the wall it is at (a camera in the wall would see the object hung on it as the whole frame)
  const inside = (p) => [Math.min(0.92 * W, Math.max(0.08 * W, p[0])), Math.min(0.92 * D, Math.max(0.08 * D, p[1]))];
  const p0 = inside(placeOf(sp, est.at, null, {}, { role: 'camera' }));
  const look0 = DIR_VEC[est.looks];
  // the reverse camera stands at the far end, on the same line, looking back
  const rev = { p: [look0[0] !== 0 ? W - p0[0] : p0[0], look0[1] !== 0 ? D - p0[1] : p0[1]], look: DIR_VEC[opposite(est.looks)] };
  const sideDir = sp.views.side ?? DIRS[(DIRS.indexOf(est.looks) + 2) % 8];
  const sv = DIR_VEC[sideDir];
  const side = { p: [sv[0] !== 0 ? (sv[0] > 0 ? 0.92 * W : 0.08 * W) : W / 2, sv[1] !== 0 ? (sv[1] > 0 ? 0.92 * D : 0.08 * D) : D / 2], look: DIR_VEC[opposite(sideDir)], stands: sideDir };
  const zone = (sp.zones ?? []).find((z) => z.id === sp.views.zone) ?? (sp.zones ?? [])[0];
  const zp = pointOf(sp, zone.at);
  const diag = unit([look0[0] + sv[0] * -1, look0[1] + sv[1] * -1]); // from the establishing side, a quarter turn toward the far side wall
  const zoneCam = { p: keepIn(sp, [zp[0] - diag[0] * 0.3 * W, zp[1] - diag[1] * 0.3 * D], CAMERA_MARGIN), look: diag, zone };
  return [
    { key: 'establishing', label: 'ESTABLISHING', pos: 'top-left', cam: { p: p0, look: look0 }, from: est.at },
    { key: 'reverse', label: 'REVERSE', pos: 'top-right', cam: rev },
    { key: 'side_90', label: 'SIDE 90', pos: 'bottom-left', cam: side },
    { key: 'interaction_zone', label: 'INTERACTION ZONE', pos: 'bottom-right', cam: zoneCam },
  ];
}

const PANEL_FOV = 70;

/** what one panel shows: the walls ahead / at the edges, and the landmarks in front of the camera with their place in the picture (the same view as a shot) */
function panelContent(sp, cam) {
  const things = Object.fromEntries([...(sp.openings ?? []), ...(sp.objects ?? [])].map((x) => [x.id, { p: pointOf(sp, x.id) }]));
  const f = frameOf(sp, cam, things, { fov: PANEL_FOV });
  const maxDepth = Math.max(0.3, ...Object.values(f.subjects).map((s) => s.depth));
  const seenList = [];
  for (const x of [...(sp.openings ?? []), ...(sp.objects ?? [])]) {
    const s = f.subjects[x.id];
    if (!s || s.side === 'behind') continue;
    const d = s.depth / maxDepth;
    seenList.push(`${clean(x.what)} (${s.side === 'outside' ? (s.bearing > 0 ? 'right' : 'left') : s.side}, ${d < 0.34 ? 'foreground' : d < 0.67 ? 'middle ground' : 'background'})`);
  }
  const e = edgesOf(sp, cam, PANEL_FOV);
  const behind = rayToWall(sp, cam.p, [-cam.look[0], -cam.look[1]]);
  return { ahead: f.background, left: e.left, right: e.right, behind, seen: seenList };
}

const compassOf = (sp, p) => {
  const [W, D] = sizeOf(sp);
  const col = p[0] < W / 3 ? 'W' : p[0] > (2 * W) / 3 ? 'E' : '';
  const row = p[1] < D / 3 ? 'S' : p[1] > (2 * D) / 3 ? 'N' : '';
  return CELL_WORDS[`${row}${col}` || 'C'];
};

const placeOfThing = (sp, x) => {
  if ((sp?.openings ?? []).includes(x)) return `in the ${x.side} side${x.along && x.along !== 'middle' ? `, toward its ${x.along} end` : ''}`;
  const cell = isPoint(x.at) ? compassOf(sp, x.at) : CELL_WORDS[x.at] ?? x.at;
  if (x.against) return `against the ${x.against} wall, in ${cell}`;
  return `in ${cell}`;
};
const wallPhrase = (sp, hit) => (hit.corner ? `the ${hit.corner[0]}-${hit.corner[1]} corner`.replace(/the (east|west)-(north|south) corner/, 'the $2-$1 corner') : `the ${hit.side} side (${sideText(sp, hit.side)})`);
const fmtM = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

/** LOCATION_LAYOUT of a spaced location, computed from the establishing panel's view (so every tool that reads the layout sees the same space) */
export function layoutFromSpace(sp) {
  const pc = panelCameras(sp)[0];
  const c = panelContent(sp, pc.cam);
  const zone = (sp?.zones ?? [])[0];
  const middle = (sp?.objects ?? []).filter((o) => o.at === 'C').map((o) => o.what);
  const sideAt = (look) => sideText(sp, rayToWall(sp, pc.cam.p, look).side);
  return { near: sideText(sp, c.behind.side), far: wallWords(sp, c.ahead), left: sideAt(leftOf(pc.cam.look)), right: sideAt(rightOf(pc.cam.look)), center: middle.length ? middle.join(' and ') : clean(zone?.what ?? 'the open floor'), zone: clean(zone?.what ?? 'the open floor') };
}

/** the landmarks (label, what, basis) of a spaced location: its openings and objects */
export const landmarksOf = (sp) => [...(sp?.openings ?? []), ...(sp?.objects ?? [])].map((x) => [x.id, clean(x.what), x.basis ?? 'inferred']);

/** the LOC image prompt lines of a spaced location: the space plan first, then the four cameras (one space, four camera positions) */
export function locationSpaceLines(l) {
  const sp = l.space;
  const [W, D] = sizeOf(sp);
  const orient = sp.orientation === 'local' ? `Directions below are the plan's own axes: north means ${clean(sp.north)}; east is to the right of a person who faces north.` : 'Directions below are the real compass directions; east is to the right of a person who faces north.';
  const lines = [
    `SPACE PLAN (one single fixed space; every panel shows this same space and nothing else). ${orient} Shape: ${clean(sp.shape)}, about ${fmtM(W)} metres from west to east and ${fmtM(D)} metres from south to north.`,
    `BOUNDARIES: ${SIDES.map((s) => `${s} side: ${sideText(sp, s)}`).join('; ')}.`,
    `${(sp.openings ?? []).length ? `DOORS, WINDOWS AND WAYS THROUGH: ${(sp.openings ?? []).map((o) => `${clean(o.what)} (${o.kind}, ${placeOfThing(sp, o)}${o.leadsTo ? `, leading to ${clean(o.leadsTo).replace(/^LOC-[A-Z0-9-]+$/, 'the next space')}` : ''}${DOOR_STATES.includes(o.state) ? `, ${STATE_WORDS[o.state]}` : ''})`).join('; ')}.` : ''}`,
    `FURNITURE AND OBJECTS, each in its one place: ${(sp.objects ?? []).map((o) => `${clean(o.what)} (${placeOfThing(sp, o)}${o.faces ? `, facing ${DIRS.includes(o.faces) ? o.faces : `toward ${what(sp, o.faces)}`}` : ''}${o.fixed ? '' : ', movable'})`).join('; ')}.`,
    `LIGHT: ${(sp.lights ?? []).map((g) => `${g.kind} light from ${clean(g.source)}${DIRS.includes(g.from) ? `, coming from the ${g.from}` : g.from === 'above' ? ', from above' : ''}, ${clean(g.quality)}`).join('; ')}${filled(l.light) ? `; overall: ${clean(l.light)}` : ''}. Light has a visible source and direction: brighter near the source, falling off with distance, with real shadows, reflections on glossy surfaces and darker corners away from it.`,
    `WHERE PEOPLE WILL BE (keep the floor of these zones free; the objects of their use stay on their surfaces): ${(sp.zones ?? []).map((z) => `${clean(z.what)} (${CELLS[z.at] ? `in ${CELL_WORDS[z.at]}` : isPoint(z.at) ? `in ${compassOf(sp, z.at)}` : `at ${what(sp, z.at)}`}; ${clean(z.use)})`).join('; ')}.`,
  ].filter(Boolean);
  return lines;
}

/** the four panel blocks of a spaced location */
export function locationSpacePanels(l) {
  const sp = l.space;
  return panelCameras(sp).map((pc) => {
    const c = panelContent(sp, pc.cam);
    const where = compassOf(sp, pc.cam.p);
    const looking = dirOf(pc.cam.look);
    const head = `${pc.pos.toUpperCase()} PANEL — ${pc.label}: the camera stands ${pc.key === 'interaction_zone' ? `a few steps from ${clean(pc.cam.zone.what)}, ${where === 'the middle' ? 'in the middle of the space' : `toward ${where}`}` : `at ${where}`}, at eye level, looking ${looking}.`;
    const bounds = `Ahead: ${wallPhrase(sp, c.ahead)}${c.left ? `; on the LEFT of the panel ${wallPhrase(sp, c.left)}` : ''}${c.right ? `; on the RIGHT of the panel ${wallPhrase(sp, c.right)}` : ''}${c.behind && !c.behind.corner ? `; the ${c.behind.side} side is behind the camera and not in this panel` : ''}.`;
    const items = c.seen.length ? ` In view: ${c.seen.join('; ')}.` : '';
    const extra = pc.key === 'reverse' ? ' This is a real reverse shot from a new camera position, never a mirrored copy of the establishing panel: every object keeps its place in the room, so what was on the left of the establishing panel is on the right here.' : pc.key === 'side_90' ? ' A real 90-degree view across the space from its side, not a re-framed establishing view.' : pc.key === 'interaction_zone' ? ` A closer, eye-level, medium-wide view of ${clean(pc.cam.zone.what)}; the objects around it keep exactly the places given in the plan.` : ' Neutral, slightly wide, the depth of the whole space readable from foreground to background.';
    return `${head} ${bounds}${items}${extra}`;
  });
}

/** one person in a frame, in words for an author: side, metres, layer, relation, what hides them */
export function arrangementOf(frame, castOrder = null, main = null) {
  const layers = layersOf(frame, main);
  const all = Object.values(frame.subjects);
  const inPic = frame.order.filter((w) => !castOrder || castOrder.includes(w));
  const outPic = all.filter((s) => !frame.order.includes(s.who) && (!castOrder || castOrder.includes(s.who)));
  const one = (s) => `@${s.who} ${s.side}, ${m1(s.dist)} m, ${layers[s.who] ?? '-'}${s.relation ? `, ${s.relation}` : ''}${s.hiddenBy.length ? `, ${s.hiddenBy.map((h) => `${pct(h.amount)} behind ${h.by}`).join(' and ')}` : ''}`;
  return [inPic.length ? `left to right: ${inPic.map((w) => one(frame.subjects[w])).join(' · ')}` : 'nobody in the picture', ...(outPic.length ? [`not in the picture: ${outPic.map((s) => `@${s.who} (${s.side})`).join(', ')}`] : [])].join(' · ');
}

/** printable lines for an author: the room as data, and each set-up as it is computed */
export function describeSpace(l, { setups = [], people = {}, castOrder = [] } = {}) { // people: the people, or a function beat → people
  const peopleOf = (b) => (typeof people === 'function' ? people(b) : people);
  const sp = l?.space;
  if (!sp) return [];
  const [W, D] = sizeOf(sp);
  const out = [`SPACE of ${l.id} (spatial model: the one source; compass directions and metres are data, the phrases in quotes are what prompts print):`];
  out.push(`  ${sp.orientation === 'local' ? `local axes, north = ${clean(sp.north)}` : 'real compass'} · ${fmtM(W)} m west to east × ${fmtM(D)} m south to north · ${clean(sp.shape)}`);
  for (const s of SIDES) out.push(`  ${s} side: "${sideText(sp, s)}"`);
  const at = (id) => pointOf(sp, id).map((v) => m1(v)).join(', ');
  for (const o of sp.openings ?? []) out.push(`  opening ${o.id} (${at(o.id)}): "${clean(o.what)}" (${o.kind}, ${placeOfThing(sp, o)}${o.state ? `, ${o.state} when a scene opens` : CLOSABLE_KINDS.includes(o.kind) ? ', open or shut not given' : ''})`);
  for (const o of sp.objects ?? []) out.push(`  object ${o.id} (${at(o.id)}, ${footprintOf(o).join(' × ')} m${o.height ? `, ${o.height} m high` : ''}): "${clean(o.what)}" (${placeOfThing(sp, o)}${o.faces ? `, faces ${o.faces}` : ''}${o.fixed ? ', fixed' : ', movable'}${o.blocks ? ', people walk around it' : ''})`);
  for (const z of sp.zones ?? []) out.push(`  zone ${z.id} (${at(z.id)}): "${clean(z.what)}" (${clean(z.use)})`);
  for (const g of sp.lights ?? []) out.push(`  ${g.kind} light: ${clean(g.source)} from ${g.from}, ${clean(g.quality)}`);
  for (const s of setups) {
    const r = cameraShot(sp, s, peopleOf(s.beat ?? 1));
    if (r.error) { out.push(`  set-up ${s.id}: CANNOT BE PLACED (${r.error})`); continue; }
    out.push(`  set-up ${s.id} (${s.shows ?? ''}): camera at (${r.p.map((v) => m1(v)).join(', ')}) looking ${dirOf(r.look)} · prints "${r.text}"`);
    out.push(`      ${s.beat ? `with the places at beat ${s.beat}` : "at the scene's opening"}: ${arrangementOf(r.frame, castOrder)}`);
  }
  return out;
}

/** the author-brief section appended when the pin is on */
export const SPACE_BRIEF = [
  '## Space (source/spatial-model.json is pinned)',
  '',
  'The space of every location is data in tools/spec-locations.mjs (`space`): its size in metres, sides, openings, objects, zones and lights, placed on a compass grid. It is the one source: you never describe the room again in your own placement words.',
  '',
  '- Where people are comes from the staging sheet (`at`, `side`, `dist`, `facing`, and `moves` for walks). `_show-full` prints, for every segment, where each person is when it starts (metres) and, for every set-up, who is where in its picture: left to right, distance, foreground / midground / background, facing or back to the lens, who hides whom.',
  '- A cut on a set-up gets its camera position from the space. Do not write cameraPosition.',
  '- A cut that needs a camera of its own writes `setup: \'new\'` and a `view`: `{ at, side?, dist?, looks, height, framing? }` (at: a cell, a point [x, y], an id of the space or a person; looks: a direction, an id or a person), or an over-the-shoulder camera `{ over: \'CHAR-A\', shoulder: \'left\' | \'right\', toward: \'CHAR-B\', height }` (behind that person\'s own shoulder, looking past them at the other: they are printed in the foreground on the side the geometry gives). A camera that moves during the cut adds `to: { … }`, where it ends. Only a close shot may keep a prose cameraPosition instead.',
  '- Left and right, foreground and background are computed. Words that contradict the geometry are refused (a person on the wrong side, two people in the wrong order, the nearer one in the background); words true at either end of a moving cut are fine. Overlapping bodies, a shoulder in the foreground and a crossed line are allowed: the check only warns where it cannot be sure.',
  '- What the scene changes (a glass put down, a chair moved) is in the staging sheet\'s `items`; a fixed object of the place is never moved by a scene.',
  '- A scene object (keys, a mug, a letter) is a staging item `{ what, at, moves: [{ beat, to }] }`: at or to a person = in their hands, an id of the space = on it. It is never part of the location image (the decor and traces of use of the place are checked). Every medium or wide cut gets a sentence after its composition naming the scene objects its camera sees and where (held by @X, on the low table, on the left of the frame); a close shot keeps your words, so name the object yourself when it is in a close frame.',
  '- A door is open or shut as data: the space gives its state when a scene opens (`state` of the opening), the staging sheet changes it (`doors: [{ id, state, beat? }]`, beat = the beat in which someone opens or shuts it). Every camera that sees a way through prints where it is in the frame and, when given, whether it stands open: someone who walks out through a door needs it open in the data, not only in your words.',
  '',
].join('\n');
