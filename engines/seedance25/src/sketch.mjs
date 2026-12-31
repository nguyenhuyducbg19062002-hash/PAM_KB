// The seating sketch (Owner 2026-12-17): one black-and-white pencil drawing of who sits where, in the framing of the
// location board, sent as the last image of its scene. Words alone let people change seats between clips (film 45,
// clips 28-30). The director decides it: shots.json `sketch: [CHAR-ids]` in the segment where these people are first
// seen in their places. Everything else is code: the name, the image prompt, the slot, the sentence in the video prompt.
// The places are the ledger's (the contract's anchor and posture, the director's staging), so the sketch and the
// Opening state cannot disagree. It stays while every drawn person is where it shows them, also in later scenes of the
// same place: people who sit down again in the same chairs need no second drawing (Owner 2026-12-29).
import { issue } from './util.mjs';
import { cameraView, isInsertCam } from './camera.mjs';

export const sketchId = (scene) => `SKETCH-${scene}`;
const seatOf = (slice, w) => { const p = slice.start?.people?.[w]; return p?.presence === 'present' && p.side !== 'beyond' ? { anchor: p.anchor ?? null, posture: p.posture ?? null, phrase: p.phrase ?? null } : null; };
const same = (a, b) => !!a && !!b && ['anchor', 'posture', 'phrase'].every((k) => a[k] === b[k]);

// `have`: the sketch declared before this segment (null when none). A second one is refused in the same scene, and while
// the first still shows everyone where they are.
export function checkSketch(list, { seg, slice, plan, contract, spec, have = null }) {
  if (list === undefined) return [];
  const at = `segments/${seg.segment}/shots.json sketch`; const bad = (msg) => [issue('SKT', at, msg)];
  if (!Array.isArray(list) || list.length < 2 || new Set(list).size !== list.length) return bad('sketch: a list of two or more CHAR-ids, the people who keep their places in this scene');
  if (have && (have.scene === seg.scene || sketchNow(have, slice, contract.location?.id ?? null))) return bad(`the scene already has its sketch (${have.id}, declared in ${have.segment}): leave the field out`);
  if (new Set((contract.places || []).map((p) => p.location)).size > 1) return bad('this scene is in more than one location: a sketch shows one place');
  const seen = new Set((plan.shots || []).flatMap((s) => [...(s.cast || []), ...(s.visible_entities || [])].filter((c) => c.read !== 'offscreen').map((c) => c.who)));
  const E = [];
  for (const w of list) {
    if (!(spec?.characters || []).some((c) => c.id === w)) E.push(...bad(`${w} is not a person of references.json`));
    else if (!seatOf(slice, w)) E.push(...bad(`${w} is not in the place when the segment opens: only someone already there is drawn`));
    else if (!seen.has(w)) E.push(...bad(`${w} is in no shot of ${seg.segment}: declare the sketch in the segment that first shows everyone it draws`));
  }
  // Two people at one anchor with nothing more said is what the video model swaps; the drawing would have to guess too.
  if (!E.length) for (const w of list) {
    const a = seatOf(slice, w); const other = list.find((o) => o !== w && seatOf(slice, o).anchor === a.anchor && (!a.phrase || seatOf(slice, o).phrase === a.phrase));
    if (other) E.push(...bad(`${w} and ${other} share "${a.anchor}" and nothing says ${w}'s side: give ${w} a \`phrase\` in staging (the side by something fixed in the room)`));
  }
  return E;
}

export const declareSketch = (list, { seg, slice, scene, location = null }) => ({ id: sketchId(scene), scene, segment: seg.segment, location, who: list, seats: Object.fromEntries(list.map((w) => [w, seatOf(slice, w)])) });
// The sketch as this segment may use it: null in another place, and once a drawn person has moved, changed posture or
// left before it starts.
export const sketchNow = (sk, slice, location = null) => (sk && sk.location === location && sk.who.every((w) => same(sk.seats[w], seatOf(slice, w))) ? sk : null);

// Wide shots that look against the sketch. It is drawn from the board's upper view; a wide frame from the other end was
// drawn with the wrong wall, the head of the table at the wrong end and people twice in every clip that had one
// (a-chair-for-grandpa clips 002, 023, 025), and right from the sketch's own side (001-002, third render).
export function againstSketch(plan, { sketch, slice, loc }) {
  const c = loc?.layout?.cameras?.primary; if (!sketch || !c?.at || !c?.look) return [];
  const view = Math.atan2(c.look[0] - c.at[0], c.look[1] - c.at[1]) * 180 / Math.PI;
  return (plan.shots || []).flatMap((s, k) => {
    if (!['wide', 'establishing', 'group'].includes(s.shot_type) || !s.cam || isInsertCam(s.cam)) return [];
    const axis = cameraView({ loc, cam: s.cam, people: slice.start?.people, shotType: s.shot_type })?.C?.axis;
    const drawn = [...(s.cast || []), ...(s.visible_entities || [])].filter((x) => x.read !== 'offscreen' && sketch.who.includes(x.who));
    if (axis === undefined || drawn.length < 2 || Math.abs((((axis - view + 180) % 360) + 360) % 360 - 180) <= 120) return [];
    return [issue('SKT', `shot ${k + 1}`, `a ${s.shot_type} frame that looks against the seating sketch: seats and walls come out swapped. Take the whole group from the sketch's side; from this end show one or two people, near`)];
  });
}

// The video model has no compass: a place it reads as "the west side" is on any side. Words that are printed name what is seen.
export const COMPASS = /\b(?:north|south|east|west)(?:ern)?\b/;
export function compassWords(spec, used = null) {
  return (spec?.locations || []).filter((l) => !used || used.has(l.id)).flatMap((l) => {
    const at = [...(l.anchors || []).filter((a) => COMPASS.test(a.desc || '')).map((a) => a.id), ...Object.entries(l.ground?.cameras || {}).filter(([, c]) => COMPASS.test(c.words || '')).map(([id]) => id)];
    return at.length ? [issue('SKT', `references.json ${l.id}`, `compass words in the prompt words of ${at.join(', ')}: name the side by something seen in the room ("on the sideboard side"); compass sides stay in plan and layout`)] : [];
  });
}

// "sits at" of one person, "sit at" of several.
export const ofSeveral = (seat) => seat.replace(/^(sit|stand|kneel|lie|crouch|lean)s\b/, '$1').replace(/^is\b/, 'are');

// The sentence of the video prompt (compile.mjs). `seats`: [[name, "sits at ..."]]; `others`: someone else is in the scene.
export const sketchSentence = (slot, seats, others, look = null) => `${slot} is a pencil seating sketch of this scene, for places only: ${seats.map(([n, s]) => `${n} ${s}`).join('; ')}. They keep these places in every shot and from every camera angle until a shot moves them. Take no faces, clothes, colour or drawing style from it: ${look ? 'the video is in the visual style of the film' : 'the video is photoreal live action'}.${others ? ' Anyone it does not draw is still where the text places them.' : ''}`;

// Which side of the picture a place is on, seen by the camera of the board's upper view: "west side" means nothing to an
// image model. null when it is in the middle or the spec does not give the points.
export function sideInView(loc, anchorId) {
  const c = loc?.layout?.cameras?.primary; const a = (loc?.anchors || []).find((x) => x.id === anchorId)?.at;
  if (![c?.at, c?.look, a].every((p) => Array.isArray(p) && p.length >= 2)) return null;
  const d = [c.look[0] - c.at[0], c.look[1] - c.at[1]]; const v = [a[0] - c.at[0], a[1] - c.at[1]];
  const deg = Math.atan2(d[0] * v[1] - d[1] * v[0], d[0] * v[0] + d[1] * v[1]) * 180 / Math.PI; // counter-clockwise: left
  return Math.abs(deg) < 2 || Math.abs(deg) > 88 ? null : deg > 0 ? 'left' : 'right';
}

// The prompt of the image itself (references.mjs). sk = prompt.ir.json `sketch`: { id, location: {id, layout}, people: [{id, image, name, seat}] }.
export function sketchPrompt(sk) {
  const names = sk.people.map((p) => p.name); const groups = sk.people.filter((p) => p.group).map((p) => p.name); const board = sk.location.layout === 'env-board-2/v1';
  return `REFERENCE IMAGES: @${sk.location.id} = the place; ${sk.people.map((p) => `@${p.image} = ${p.name}`).join('; ')}.
Draw ONE black-and-white pencil line sketch, single 16:9 frame, of ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} in the place. Same camera position and framing as ${board ? 'the UPPER photograph of the place (ignore the lower one)' : 'the image of the place'}; keep its furniture, doors and windows where they are.
Places: ${sk.people.map((p) => `${p.name} ${p.seat}${p.side ? ` (${p.side} of the middle in the picture)` : ''}`).join('; ')}.${groups.length ? `\nEvery one of ${groups.join(' and ')} is drawn, each on a seat or spot of their own that no one else above has, with the face, hair and build the reference image gives them.` : ''}
Each person once, recognisable by hair, build and clothes, whole head visible, nobody hidden behind another person or an object. Thin clean outlines, light shading. No colour, no text, no labels, no arrows, no other people.`;
}
