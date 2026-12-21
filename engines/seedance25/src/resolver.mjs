// Continuity V1.1 Reference Resolver (P4). Code only: no LLM, no network, no image generation.
// Called only for films with film.json "continuity": "v1.1" (contract.mjs continuityEnabled); the old
// compile/export path never imports this module.
//
// For one segment, from the World State slice (P2), the Shot Plan (shot-plan/2) and references/2:
//  1. One board per entity. The character look / location state whose `depicts` matches the ledger at the
//     segment START is chosen. A segment that contains the change keeps the start board (the action and
//     `Now:` show the change); the next segment starts in the new state and so gets the target board.
//     No board matches -> LOOK-STATE-NEEDED (B6). Never an older board in its place.
//  2. `occludes`: while the ledger has the covering garment worn, the covered attributes are not compared,
//     not described and not asked by QC; the ledger keeps them, and they count again once it is off.
//  3. Three binding classes (reference_required / text_eligible / optional) and the route limit, counted
//     in DISTINCT IMAGE FILES of the payload (several bindings of one file are one slot).
//  4. O-4 representation overrides (Owner, with decision, reason and QC evidence), both ways.
//  5. B4 (a bound board contradicts the ledger; two boards of one entity; a base look draws a later
//     state), B6 (board needed or file missing), B7 (reference_required over the route limit).
import { camPeople, shotView } from './camera.mjs';
import { lookImageId, animalsOf } from './references.mjs';
import { issue, NON_NAMED } from './util.mjs';

export const CLASS_RANK = { optional: 0, text_eligible: 1, reference_required: 2 };
// Conversion order (b): present < body < detail. A face read is a detail read of a person.
const ROLE_RANK = { present: 0, blurred: 0, body: 1, back: 1, face: 2, detail: 2 };
const ROLE_NAME = ['present', 'body', 'detail'];
// A crowd or an unnamed voice: never a named person with continuity of its own (same pattern as lint.mjs).
export { NON_NAMED };
// representation by the nature of the state (state model §5.1): these default to text, the rest to reference.
const TEXT_BY_NATURE = /(^|_)(wet|soaked|damp|drenched|blood|bloody|bloodied|mud|muddy|dirt|dirty|dust|dusty|grime|soot|spit|tears|tearful|sweat|sweaty|flushed|pale)(_|$)/;
const entityOf = (imageId) => String(imageId).split('@')[0];
const keyOf = (imageId) => (String(imageId).includes('@') ? String(imageId).split('@')[1] : 'base');

// ---- O-4 representation overrides ---------------------------------------------------------------------
// Stored in film.json "representation_overrides" (Owner decision O-4, P5):
// { id: "PROP-CANE" | "CHAR-HANK" (a binding) | "CHAR-SAMUEL.wet" (an appearance attribute),
//   to: "text" | "reference" | "hybrid" (hybrid: attributes only),
//   segments: [SEG…] | "all" (the scope is always written: a segment override never applies film-wide by default),
//   decided_by: "owner", decision: "<code>", reason, evidence (the QC finding), lower_required?: true }
// Only an override with lower_required: true can turn a reference_required binding into text.
const OVERRIDE_FIELDS = ['id', 'to', 'segments', 'decided_by', 'decision', 'reason', 'evidence', 'lower_required'];
export function validateOverrides(list, spec) {
  if (list === undefined || list === null) return [];
  if (!Array.isArray(list)) return [issue('OV1', 'representation_overrides', 'a list of {id, to, segments, decided_by, decision, reason, evidence, lower_required?}')];
  const E = []; const at = (i, f) => `representation_overrides[${i}]${f ? '.' + f : ''}`;
  const ids = new Set([...(spec?.characters || []), ...(spec?.locations || []), ...(spec?.props || [])].map((x) => x.id));
  list.forEach((o, i) => {
    for (const k of Object.keys(o || {})) if (!OVERRIDE_FIELDS.includes(k)) E.push(issue('OV1', at(i, k), `"${k}" is not a field (${OVERRIDE_FIELDS.join(', ')})`));
    const [ent, attr, more] = String(o?.id ?? '').split('.');
    if (!ids.has(ent) || more !== undefined) E.push(issue('OV1', at(i, 'id'), `${o?.id}: an id of references.json, or CHAR-X.<tracked attribute>`));
    else if (attr !== undefined) {
      const tracked = (spec.characters || []).find((c) => c.id === ent)?.tracked || {};
      if (!(attr in tracked)) E.push(issue('OV1', at(i, 'id'), `${attr} is not a tracked attribute of ${ent}`));
    }
    const allowed = attr !== undefined ? ['text', 'reference', 'hybrid'] : ['text', 'reference'];
    if (!allowed.includes(o?.to)) E.push(issue('OV1', at(i, 'to'), `to must be ${allowed.join(' | ')} for ${attr !== undefined ? 'an attribute' : 'a binding'}`));
    if (o?.decided_by !== 'owner') E.push(issue('OV1', at(i, 'decided_by'), 'a representation override is an Owner decision (decided_by: "owner")'));
    for (const k of ['decision', 'reason', 'evidence']) if (typeof o?.[k] !== 'string' || !o[k].trim()) E.push(issue('OV1', at(i, k), `${k} is required (decision code, why, and the QC finding it rests on)`));
    if ('lower_required' in (o || {}) && (o.lower_required !== true || o.to !== 'text' || attr !== undefined)) E.push(issue('OV1', at(i, 'lower_required'), 'lower_required: true, only on a binding override to "text"'));
    if (!('segments' in (o || {}))) E.push(issue('OV1', at(i, 'segments'), 'segments is required: the list of segment ids the Owner decided it for, or "all" for the whole film (an override never applies film-wide by default)'));
    else if (o.segments !== 'all' && (!Array.isArray(o.segments) || !o.segments.length || o.segments.some((s) => typeof s !== 'string'))) E.push(issue('OV1', at(i, 'segments'), 'segments: a list of segment ids, or "all" for the whole film'));
  });
  return E;
}
// An override applies only where its scope says so; one without a scope applies nowhere (OV1 reports it).
export const overridesFor = (list, segId) => (Array.isArray(list) ? list : []).filter((o) => o.segments === 'all' || (Array.isArray(o.segments) && o.segments.includes(segId)));
const overrideTrace = (o) => ({ id: o.id, to: o.to, decided_by: o.decided_by, decision: o.decision, reason: o.reason, evidence: o.evidence, ...(o.lower_required ? { lower_required: true } : {}) });

// How an appearance attribute is shown: an Owner override, else the event that set it, else its nature.
export function representationOf(who, attr, person, overrides = []) {
  const o = overrides.find((x) => x.id === `${who}.${attr}`);
  if (o) return { repr: o.to, source: 'owner_override', override: overrideTrace(o) };
  const t = person?.trace?.[`appearance.${attr}`];
  if (t?.representation) return { repr: t.representation, source: `event ${t.event_id}` };
  return TEXT_BY_NATURE.test(attr) ? { repr: 'text', source: 'default(text: wet, dirt, blood, tears, sweat, spit)' } : { repr: 'reference', source: 'default(reference: clothes, wounds, bandages)' };
}

// ---- Character looks -------------------------------------------------------------------------------------
const characterOf = (spec, id) => (spec?.characters || []).find((c) => c.id === id) || null;
export function catalogInitial(ch) {
  const t = ch?.tracked && typeof ch.tracked === 'object' && !Array.isArray(ch.tracked) ? ch.tracked : {};
  return Object.fromEntries(Object.entries(t).filter(([, d]) => d && typeof d.initial === 'string').map(([a, d]) => [a, d.initial]));
}
// A legacy sheet (or a character with no looks) is one image: look "base", which shows the film-start state.
export const looksOf = (ch) => (Array.isArray(ch?.looks) && ch.looks.length ? ch.looks : [{ key: 'base', depicts: {} }]);
// What a look shows explicitly: a look is edited from the approved base board, so whatever it does not
// restate is as in base; base itself shows the film-start (catalog) value of anything it leaves out.
function explicitDepicts(ch, look) {
  const base = looksOf(ch).find((l) => l.key === 'base');
  return { ...(look.key === 'base' ? {} : base?.depicts || {}), ...(look.depicts || {}) };
}
// A worn object (removable attachment): worn = the person holds it in the "worn" state (or no state given).
function wornState(props, pid, who) {
  const st = props?.[pid];
  if (!st) return null;
  return st.holder === who && (st.state == null || st.state === 'worn') ? 'worn' : 'absent';
}
// Every attribute of one look against one person's ledger. Text attributes are compared only where the
// look states them (a board must not show a different value than the words); reference/hybrid attributes
// are compared against what the board shows, implicit film-start values included. Covered attributes
// (occludes active: the ledger has `by` worn) are not compared at all.
export function lookVerdict(ch, look, person, props, overrides = []) {
  const who = ch.id; const init = catalogInitial(ch); const exp = explicitDepicts(ch, look);
  const app = person?.appearance || init;
  const occ = look.occludes && exp[look.occludes.by] === 'worn' && app[look.occludes.by] === 'worn' ? [...look.occludes.attrs] : [];
  const rows = [];
  const attrs = [...new Set([...Object.keys(init), ...Object.keys(app), ...Object.keys(exp).filter((a) => !a.startsWith('PROP-'))])];
  for (const a of attrs) {
    const ledger = app[a] ?? null;
    if (occ.includes(a)) { rows.push({ attr: a, verdict: 'occluded', ledger, by: look.occludes.by }); continue; }
    const r = representationOf(who, a, person, overrides);
    if (r.repr === 'text') {
      rows.push(a in exp && exp[a] !== ledger ? { attr: a, verdict: 'contradict', ledger, board: exp[a], repr: 'text', repr_source: r.source } : { attr: a, verdict: 'text', ledger, repr_source: r.source });
      continue;
    }
    const board = a in exp ? exp[a] : init[a] ?? null;
    rows.push({ attr: a, verdict: board === ledger ? 'match' : 'contradict', ledger, board, repr: r.repr, repr_source: r.source, ...(r.override ? { override: r.override } : {}) });
  }
  for (const [pid, v] of Object.entries(exp).filter(([k]) => k.startsWith('PROP-'))) {
    const ledger = wornState(props, pid, who);
    rows.push({ attr: pid, verdict: ledger === null ? 'unknown' : ledger === v ? 'match' : 'contradict', ledger, board: v });
  }
  return {
    key: look.key, rows, contradict: rows.filter((r) => r.verdict === 'contradict'), occluded: occ,
    unknown: rows.filter((r) => r.verdict === 'unknown').length,
    hybrid: rows.filter((r) => r.repr === 'hybrid' && r.verdict === 'match').map((r) => r.attr),
  };
}

// The one look for a person in a ledger state. Among looks with no contradiction: the one that shows the
// most of the state itself (fewest covered attributes), then fewest unknowns, then spec order.
export function resolveCharacter(spec, who, person, props, overrides = []) {
  const ch = characterOf(spec, who);
  if (!ch) return { id: who, key: 'base', image: who, layout: null, no_spec: true, occluded: [], hybrid: [], considered: [] };
  const layout = ch.board?.layout ?? null;
  const evals = looksOf(ch).map((lk, order) => ({ lk, order, v: lookVerdict(ch, lk, person, props, overrides) }));
  const considered = evals.map((e) => ({ key: e.lk.key, contradict: e.v.contradict.map((r) => r.attr), occluded: e.v.occluded }));
  const fits = evals.filter((e) => !e.v.contradict.length).sort((a, b) => a.v.occluded.length - b.v.occluded.length || a.v.unknown - b.v.unknown || a.order - b.order);
  if (fits.length) {
    const e = fits[0];
    return { id: who, key: e.lk.key, image: lookImageId(who, e.lk.key), layout, phrase: e.lk.key === 'base' ? null : e.lk.phrase ?? null,
      depicts: explicitDepicts(ch, e.lk), occluded: e.v.occluded, hybrid: e.v.hybrid, rows: e.v.rows, considered };
  }
  // Nothing fits: name the state a new look must show (closest look's contradictions, with ledger values).
  const closest = [...evals].sort((a, b) => a.v.contradict.length - b.v.contradict.length || a.order - b.order)[0];
  const needed = Object.fromEntries(closest.v.contradict.map((r) => [r.attr, r.ledger]));
  return { id: who, key: null, image: null, layout, needed, closest: closest.lk.key, occluded: [], hybrid: [], considered,
    sources: closest.v.contradict.map((r) => person?.trace?.[r.attr.startsWith('PROP-') ? '' : `appearance.${r.attr}`]?.event_id).filter(Boolean) };
}

// ---- Location states -------------------------------------------------------------------------------------
// A state claim is checked against the ledger state of the object at the segment start (not over the
// segment's spans: the start board is kept through a change inside the segment). An "absent" claim is a
// claim too: an empty pedestal while the statue stands there contradicts.
const claimOf = (v) => (v === 'absent' ? { present: false } : v === 'present' ? { present: true } : { present: v.present !== false, ...(v.at ? { at: v.at } : {}), ...(v.state ? { state: v.state } : {}) });
function claimAt(c, st) {
  const inEnv = !!st && st.holder === 'ground';
  if (!c.present) {
    if (!inEnv) return 'match';
    if (c.at) return st.at == null ? 'unknown' : st.at === c.at ? 'contradict' : 'match';
    return 'contradict';
  }
  if (!inEnv) return 'contradict';
  if (c.at) { if (st.at == null) return 'unknown'; if (st.at !== c.at) return 'contradict'; }
  if (c.state) { if (st.state == null) return 'unknown'; if (st.state !== c.state) return 'contradict'; }
  return 'match';
}
const statesOf = (loc) => (Array.isArray(loc?.states) && loc.states.length ? loc.states : [{ key: 'base', depicts: {} }]);
export function locationVerdict(st, props) {
  const rows = Object.entries(st.depicts || {}).map(([id, raw]) => { const c = claimOf(raw); return { id, claim: c, verdict: claimAt(c, props?.[id]) }; });
  return { key: st.key, rows, contradict: rows.filter((r) => r.verdict === 'contradict'), unknown: rows.filter((r) => r.verdict === 'unknown').length,
    shows: rows.filter((r) => r.verdict === 'match' && r.claim.present).map((r) => r.id) };
}
// Location board acceptance (spatial repair 2026-11-27). A state's `board_checks` records the topology check of a
// made board file by its sha256: {sha256, verdict: "PASS" | "FAIL", status?, checked, by, reason, anchors?}.
//  - a file with a FAIL record is INVALID_SPATIAL_REFERENCE: never bound, its slot stays, render is blocked;
//  - a location with `topology` accepts only a file with a PASS record (BOARD-CHECK-NEEDED until it has one).
// Never an older board or another state's board in its place. Returns null (accepted, no check asked),
// {record} (PASS), or {rejected: {code, sha256, reason}}.
export const BOARD_VERDICTS = ['PASS', 'FAIL'];
export function boardGate(spec, imageId, shaOf) {
  const loc = (spec?.locations || []).find((l) => l.id === entityOf(imageId));
  if (!loc) return null;
  const st = statesOf(loc).find((s) => s.key === keyOf(imageId));
  const checks = Array.isArray(st?.board_checks) ? st.board_checks : [];
  if (!checks.length && !loc.topology) return null;
  const sha = shaOf();
  const rec = checks.find((c) => c?.sha256 === sha) || null;
  if (rec?.verdict === 'FAIL') return { rejected: { code: rec.status || 'INVALID_SPATIAL_REFERENCE', sha256: sha, reason: rec.reason || 'the board failed its topology check' } };
  if (loc.topology && rec?.verdict !== 'PASS') return { rejected: { code: 'BOARD-CHECK-NEEDED', sha256: sha, reason: `no PASS record of the topology check for this file (sha256 ${String(sha).slice(0, 8)}) in references.json ${loc.id} states[${st?.key ?? 'base'}].board_checks` } };
  return rec ? { record: rec } : null;
}

export function resolveLocation(spec, locId, props) {
  const loc = (spec?.locations || []).find((l) => l.id === locId) || null;
  if (!loc) return { id: locId, key: 'base', image: locId, layout: null, no_spec: true, shows: [], considered: [] };
  const evals = statesOf(loc).map((st, order) => ({ st, order, v: locationVerdict(st, props) }));
  const considered = evals.map((e) => ({ key: e.st.key, contradict: e.v.contradict.map((r) => r.id), unknown: e.v.unknown }));
  const fits = evals.filter((e) => !e.v.contradict.length).sort((a, b) => a.v.unknown - b.v.unknown || b.v.shows.length - a.v.shows.length || a.order - b.order);
  const layout = loc.board?.layout ?? null;
  if (fits.length) { const e = fits[0]; return { id: locId, key: e.st.key, image: lookImageId(locId, e.st.key), layout, phrase: e.st.phrase ?? null, shows: e.v.shows, rows: e.v.rows, considered }; }
  const closest = [...evals].sort((a, b) => a.v.contradict.length - b.v.contradict.length || a.order - b.order)[0];
  const needed = Object.fromEntries(closest.v.contradict.map((r) => { const s = props?.[r.id]; return [r.id, s ? `${s.holder}${s.at ? ' at ' + s.at : ''}${s.state ? ' (' + s.state + ')' : ''}` : 'absent']; }));
  return { id: locId, key: null, image: null, layout, needed, closest: closest.st.key, shows: [], considered };
}

// ---- One segment -----------------------------------------------------------------------------------------
const needToken = (needed) => Object.entries(needed).map(([a, v]) => `${a}=${v}`).join(',');
const nounOf = (pid) => pid.replace(/^PROP-/, '').toLowerCase().replace(/-/g, ' ');
function textSentence(b, { contract, spec, slice, ownerOnce = false }) {
  if (b.kind === 'character') {
    const name = contract?.characters?.find((c) => c.id === b.id)?.name || characterOf(spec, b.id)?.name || b.id;
    const subject = characterOf(spec, b.id)?.subject;
    return `${name} (no image): ${[subject, b.look?.phrase].filter(Boolean).join(', ').replace(/[.\s]+$/, '') || 'as described in the shots'}.`;
  }
  const holder = slice?.start?.props?.[b.id]?.holder;
  const holderName = holder?.startsWith?.('CHAR-') ? contract?.characters?.find((c) => c.id === holder)?.name || characterOf(spec, holder)?.name : null;
  const desc = contract?.props?.find((p) => p.id === b.id)?.desc || (spec?.props || []).find((p) => p.id === b.id)?.subject || nounOf(b.id);
  // ownerOnce (textProps): the holder's name is not said twice when the id starts with it (PROP-NICOLE-BAGS held by Nicole).
  const ownerWords = ownerOnce && holderName ? [holderName, characterOf(spec, holder)?.name].filter(Boolean).join(' ').toLowerCase().split(/\s+/).filter((w) => /^[a-z]+$/.test(w)) : [];
  const noun = ownerWords.length ? nounOf(b.id).replace(new RegExp(`^((${ownerWords.join('|')})\\s+)+`), '') : nounOf(b.id);
  const label = holderName ? `${holderName}'s ${noun}` : `The ${noun}`;
  return `${label} (no image): ${String(desc).replace(/[.\s]+$/, '')}.`;
}
const lookNoteOf = (world, eventId) => {
  if (!world || !eventId) return null;
  for (const S of world.scenes?.values?.() || []) { const e = (S.ledger?.events || []).find((x) => x.event_id === eventId); if (e) return e.look_note ?? null; }
  return null;
};

// resolveSegment({ spec, slice, plan, contract, route: {max_images, …}, routeId, findImage, overrides, world })
//   findImage(imageId) -> { path, ext, character_style? } | null   (references.mjs findReference over the sources)
// leads: the principal characters (Performance DNA tier), whose camera views are dropped last when a clip is over the route limit.
// heroProps: props read in detail in two or more segments of the film (run-v11 heroPropsOnDisk): the props master's
// hero props; an insert (a close shot reading a prop in detail) raises a prop here too. Both need their own image.
export function resolveSegment({ spec, slice, plan, contract, route, routeId, findImage = () => null, overrides = [], world = null, weigh = false, v1 = null, textProps = false, space3d = false, camRejected = () => null, leads = new Set(), heroProps = new Set() }) {
  const segId = slice?.segment ?? plan?.segment;
  const animals = animalsOf(spec);
  const ov = overridesFor(overrides, segId);
  const start = slice?.start || { people: {}, props: {} }; const end = slice?.end || start;
  const shots = plan?.shots || [];
  const errors = []; const warnings = []; const info = []; const blockers = []; const transitions = []; const looksNeeded = [];
  const changing = new Set((slice?.events || []).filter((e) => e.kind === 'prop').map((e) => e.who));

  // 1. Who and what the shots show, in order of first appearance (same order as the old slot numbering).
  const chars = new Map(); const propReads = new Map();
  shots.forEach((s, k) => {
    const seen = [...(s.cast || []).map((c) => ({ ...c, via: 'cast' })), ...(s.visible_entities || []).map((v) => ({ ...v, via: 'visible_entities' }))];
    for (const c of seen) {
      if (c.read === 'offscreen' || !c.who) continue;
      const x = chars.get(c.who) || chars.set(c.who, { first: k + 1, role: 0, cast: false }).get(c.who);
      x.role = Math.max(x.role, ROLE_RANK[c.read] ?? 0);
      if ((ROLE_RANK[c.read] ?? 0) > 0) x.shots = (x.shots || 0) + 1;
      if (c.via === 'cast' && ['face', 'body', 'back'].includes(c.read)) x.cast = true;
    }
    // Display as data (2026-11-30): people seen in a photo or on a screen the camera faces are bound like cast.
    for (const d of s.display || []) {
      if (d.side !== 'face') continue;
      for (const who of (contract?.displays || []).find((x) => x.id === d.id)?.depicts || []) {
        const x = chars.get(who) || chars.set(who, { first: k + 1, role: 0, cast: false }).get(who);
        x.role = Math.max(x.role, ROLE_RANK.face); x.cast = true;
      }
      // Prompt V1: a display drawn on a designed carrier binds the carrier's image.
      const car = v1 ? (contract?.displays || []).find((x) => x.id === d.id)?.carrier : null;
      if (car) (propReads.get(car) || propReads.set(car, { first: k + 1, reads: [] }).get(car)).reads.push('detail');
    }
    for (const p of s.props || []) {
      const x = propReads.get(p.id) || propReads.set(p.id, { first: k + 1, reads: [] }).get(p.id);
      x.reads.push(p.read || 'detail');
      if (s.shot_type === 'close' && (p.read || 'detail') === 'detail' && !x.insert) x.insert = k + 1;
    }
  });
  // Prompt V1: a person seen at the seam (cast in the last shot of the clip this one goes straight on from) who is
  // still here is bound like cast, so the cut does not lose them.
  if (v1?.seamCast) for (const who of v1.seamCast) if (start.people?.[who]?.presence === 'present') { const x = chars.get(who); if (x) { if (!x.cast) { x.cast = true; x.seam = true; } } else chars.set(who, { first: 1, role: ROLE_RANK.body ?? 2, cast: true, shots: 0, seam: true }); }

  const bindings = [];
  // 2. Characters: the board of the START state; the end state names the target board of the next segment.
  for (const [who, x] of chars) {
    let r = resolveCharacter(spec, who, start.people?.[who], start.props, ov);
    // Prompt V1: the bound look is the one most of this person's shots show (ties: the later one); the other shots'
    // look is said in words (compiler lookRuns). Without V1: the look of the segment's start, as before.
    let byShot = null; let lookState = null;
    if (v1?.expected && !NON_NAMED.test(who)) {
      byShot = shots.map((sh, k) => { const seen = [...(sh.cast || []), ...(sh.visible_entities || [])].some((c) => c.who === who && c.read !== 'offscreen'); if (!seen) return null; const sx = v1.expected.shots?.[k]; const st = sx?.after?.people?.[who] ? sx.after : sx?.before; return st?.people?.[who] ? { ...resolveCharacter(spec, who, st.people[who], st.props, ov), state: st } : null; });
      const count = new Map(); byShot.forEach((q) => { if (q?.key) count.set(q.key, (count.get(q.key) || 0) + 1); });
      const best = [...count].sort((a, b) => b[1] - a[1] || byShot.map((q) => q?.key).lastIndexOf(b[0]) - byShot.map((q) => q?.key).lastIndexOf(a[0]))[0];
      if (best && best[0] !== r.key) r = byShot.filter(Boolean).find((q) => q.key === best[0]);
      if (best) lookState = byShot.filter(Boolean).find((q) => q.key === r.key)?.state || null;
    }
    const rEnd = resolveCharacter(spec, who, end.people?.[who], end.props, ov);
    const crowd = NON_NAMED.test(who);
    const cls = crowd ? (x.cast ? 'text_eligible' : 'optional') : x.cast ? 'reference_required' : 'text_eligible';
    const why = crowd ? `unnamed crowd/voice (${x.cast ? 'readable in cast' : 'background only'}); no ledger of its own required` : x.cast ? 'named character read in cast (face/body/back)' : 'named character only "present" (visible_entities or blurred)';
    const look = { key: r.key, layout: r.layout, phrase: r.phrase ?? null, depicts: r.depicts ?? null, occluded: r.occluded, hybrid: r.hybrid, considered: r.considered, ...(r.no_spec ? { no_spec: true } : {}) };
    bindings.push({ id: who, kind: 'character', image: r.image, class: cls, class_trace: x.seam ? 'seen at the seam with the previous clip (prompt V1)' : why, role: x.role, first_shot: x.first, shots: x.shots || 0, look, ...(byShot ? { look_by_shot: byShot.map((q) => q?.key ?? null) } : {}), ...(lookState ? { look_state: lookState } : {}), ...(r.needed ? { needed: r.needed, closest: r.closest } : {}) });
    const hiddenDiff = r.occluded.filter((a) => (start.people?.[who]?.appearance?.[a] ?? null) !== (r.depicts?.[a] ?? catalogInitial(characterOf(spec, who))[a] ?? null));
    if (hiddenDiff.length) info.push({ rule: 'I6', where: segId, msg: `${who}: ${hiddenDiff.join(', ')} covered by ${(characterOf(spec, who)?.looks || []).find((l) => l.key === r.key)?.occludes?.by} (look ${r.key}); not compared, not described; the ledger keeps ${hiddenDiff.map((a) => `${a}=${start.people?.[who]?.appearance?.[a]}`).join(', ')}` });
    if (r.key === null) looksNeeded.push({ entity: who, for: 'this segment', needed: r.needed, closest: r.closest, look_note: r.sources.map((id) => lookNoteOf(world, id)).find(Boolean) ?? null, from_events: r.sources });
    if ((rEnd.image ?? `?${needToken(rEnd.needed || {})}`) !== (r.image ?? `?${needToken(r.needed || {})}`)) {
      const evs = (slice?.events || []).filter((e) => e.who === who && !['scene_presence', 'anchor', 'posture', 'facing'].includes(e.attr)).map((e) => e.event_id);
      transitions.push({ entity: who, kind: 'character', start: r.image ?? null, target: rEnd.image ?? null, events: evs, policy: 'this segment keeps the start board; the change is played by the action and Now:; the next segment needs the target board' });
      if (rEnd.key === null) looksNeeded.push({ entity: who, for: 'next segment', needed: rEnd.needed, closest: rEnd.closest, look_note: evs.map((id) => (slice.events.find((e) => e.event_id === id) || {}).look_note).find(Boolean) ?? null, from_events: evs });
      else if (!findImage(rEnd.image)) looksNeeded.push({ entity: who, for: 'next segment', image: rEnd.image, look: rEnd.key, file_missing: true });
    }
  }
  // 3. The location: always in frame, one board.
  const locId = contract?.location?.id;
  const loc = locId ? resolveLocation(spec, locId, start.props) : null;
  if (loc) {
    const locEnd = resolveLocation(spec, locId, end.props);
    bindings.push({ id: locId, kind: 'location', image: loc.image, class: 'reference_required', class_trace: 'location in frame', role: 2, first_shot: 1, state: { key: loc.key, layout: loc.layout, phrase: loc.phrase ?? null, shows: loc.shows, considered: loc.considered, ...(loc.no_spec ? { no_spec: true } : {}) }, ...(loc.needed ? { needed: loc.needed, closest: loc.closest } : {}) });
    if (loc.key === null) looksNeeded.push({ entity: locId, for: 'this segment', needed: loc.needed, closest: loc.closest });
    // G5 repair (Owner 2026-12-02): a montage (contract.places, object-state films) shows other locations too; each one
    // a shot of this segment uses gets its own location board, in the order the shots reach it.
    const placeLocs = [];
    for (const [k, s] of (plan?.shots || []).entries()) { const pl = (contract.places || []).find((x) => x.id === s.place); if (pl && pl.location !== locId && !placeLocs.some((q) => q.id === pl.location)) placeLocs.push({ id: pl.location, first: k + 1 }); }
    for (const q of placeLocs) {
      // A state of that place whose objects this segment tracks and none contradicts is its board (the-man-with-a-
      // thousand-stolen-talents EP15-S5: the shop's dust sheets still on when Isaiah lets Nicole in); when the
      // segment does not track that place's objects, no state is judged against them: its base board.
      const Ls = (spec?.locations || []).find((l) => l.id === q.id);
      const Wq = Ls && (Ls.states || []).length ? resolveLocation(spec, q.id, start.props) : null;
      const L = Ls ? (Wq?.key ? Wq : { key: 'base', image: lookImageId(q.id, 'base'), layout: Ls.board?.layout ?? null, phrase: null, shows: [], considered: [] }) : resolveLocation(spec, q.id, {});
      bindings.push({ id: q.id, kind: 'location', image: L.image, class: 'reference_required', class_trace: 'montage place in frame', role: 2, first_shot: q.first, state: { key: L.key, layout: L.layout, phrase: L.phrase ?? null, shows: L.shows, considered: L.considered, ...(L.no_spec ? { no_spec: true } : {}) }, ...(L.needed ? { needed: L.needed, closest: L.closest } : {}) });
      if (L.key === null) looksNeeded.push({ entity: q.id, for: 'this segment', needed: L.needed, closest: L.closest });
    }
    if ((locEnd.image ?? `?${needToken(locEnd.needed || {})}`) !== (loc.image ?? `?${needToken(loc.needed || {})}`)) {
      // The objects a state claims are read from the start state, or from the target when no state fits the start (F5).
      const claimed = new Set([...(loc.rows || []), ...(locEnd.rows || [])].map((r) => r.id));
      const evs = (slice?.events || []).filter((e) => e.kind === 'prop' && claimed.has(e.who)).map((e) => e.event_id);
      transitions.push({ entity: locId, kind: 'location', start: loc.image ?? null, target: locEnd.image ?? null, events: evs, policy: 'this segment keeps the start state board; the next segment needs the target state board' });
      if (locEnd.key === null) looksNeeded.push({ entity: locId, for: 'next segment', needed: locEnd.needed, closest: locEnd.closest });
      else if (!findImage(locEnd.image)) looksNeeded.push({ entity: locId, for: 'next segment', image: locEnd.image, state: locEnd.key, file_missing: true });
    }
  }
  // 3b. Space first (space3d v1, 2026-12-18): the camera view image of each shot's setup (plateKey) is part of the
  //     prompt's location references (Owner 2026-12-18: "prompt có chứa cả ảnh tham chiếu bối cảnh"). Bound whether
  //     its file exists yet or not: the reference workbook has a row for every view, and a view not made yet holds the
  //     clip as REFERENCE_MISSING like any other reference. Class optional: the first file given up over the limit.
  // v2 (19/12/2026): the image is the WIDE view of the shot's camera spot and direction (camera.mjs shotView), shared by
  // every shot in that cell whatever its lens; a camera that does not resolve on the plan binds no view.
  const L3 = (spec?.locations || []).find((x) => x.id === locId);
  const evById = new Map((slice?.events || []).map((e) => [e.event_id, e]));
  // The views this segment binds (and the ones refused by the eye check, which still need a new image): the one list the
  // reference workbook and the camera plans are made from (references.mjs cameraSetupsOf), so a bound view never lacks its row
  // (PAM 2026-12-21: idea-19-12-01 bound 17 views with no plan and no row; cameraSetupsOf had placed people its own way).
  const cameraViews = new Map();
  if (space3d && locId && L3) for (const [k, s] of shots.entries()) {
    if (!s.cam || s.place) continue;
    const st = v1?.expected?.shots?.[k];
    const view = shotView(L3, s, st ? camPeople(st, evById).people : start.people);
    if (!view) continue;
    // B3: a view with no direction holding two landmarks is never bound (a close shot keeps the board of the place; any
    // other shot is refused in the lint, CAM7)
    if (view.poor) { if (!info.some((x) => x.rule === 'CAM-VIEW' && x.where === `${segId} shot ${k + 1}`)) info.push({ rule: 'CAM-VIEW', where: `${segId} shot ${k + 1}`, msg: 'no camera view image: no direction from this spot holds two landmarks; the location board stays' }); continue; }
    const key = view.key;
    const cv = cameraViews.get(key); if (cv) cv.shots.push(k + 1); else cameraViews.set(key, { key, loc: locId, view, shots: [k + 1] });
    if (view.turned && !info.some((x) => x.rule === 'CAM-VIEW' && x.where === `${segId} shot ${k + 1}`)) info.push({ rule: 'CAM-VIEW', where: `${segId} shot ${k + 1}`, msg: `camera view turned ${view.turned}° from the shot's direction so it holds two landmarks` });
    // A camera view whose file failed its eye check (src/camcheck.mjs) is not bound: the clip keeps the board and the model.
    const bad = camRejected(key);
    if (bad) { if (!info.some((x) => x.rule === 'CAM-CHECK' && x.where === `${segId} ${key}`)) info.push({ rule: 'CAM-CHECK', where: `${segId} ${key}`, msg: `camera view not bound: its image failed the eye check (${bad.reason || 'FAIL'})` }); continue; }
    const had = bindings.find((b) => b.id === key);
    if (had) { had.cam_shots.push(k + 1); had.shots++; continue; }
    bindings.push({ id: key, kind: 'camera', image: key, class: 'optional', class_trace: 'camera view of the measured space (space3d)', role: 0, first_shot: k + 1, shots: 1, cam_shots: [k + 1] });
  }
  // 3c. Space first: the 3D cut-away model of the place (board-work/<LOC>.space.png) rides with the camera views as the
  //     map of the whole room (Owner 2026-12-18, FB reel 1097753559526226: "dùng ảnh sơ đồ cảnh thu nhỏ làm tham chiếu
  //     không gian tổng thể" next to the camera still and the people). Bound only when its file exists (it is made in
  //     the first image round), never held as REFERENCE_MISSING; optional, after every camera view, and the first
  //     file given up over the route limit (first_shot 999: the drop order takes the latest first).
  if (space3d && locId && bindings.some((b) => b.kind === 'camera') && findImage(`${locId}.space`)) {
    bindings.push({ id: `${locId}.space`, kind: 'space', image: `${locId}.space`, class: 'optional', class_trace: 'the 3D cut-away model of the measured space (space3d)', role: 0, first_shot: 999, shots: 0 });
  }
  // 4. Objects the shots list. One the chosen location board (or a worn look) already shows, that does not
  //    change here and is only "present", is carried by that board: a binding to the board's file, no slot.
  // Prompt V1: an object a bound person wears that their bound look does not show (and no shot lists) may take a free
  // slot; it is the first thing given up when the slots run out.
  if (v1) for (const [pid, st] of Object.entries(start.props || {})) {
    const b = bindings.find((q) => q.kind === 'character' && q.id === st?.holder);
    if (!b || propReads.has(pid) || !(st.carry === 'worn' || st.state === 'worn') || b.look?.depicts?.[pid] === 'worn') continue;
    propReads.set(pid, { first: b.first_shot, reads: ['present'], worn_extra: true });
  }
  const raised = new Map((contract?.reference_class_raise || []).map((r) => [r.id, r.quote]));
  const charBoards = bindings.filter((b) => b.kind === 'character' && b.image);
  for (const [pid, x] of propReads) {
    const sp = (spec?.props || []).find((p) => p.id === pid);
    let cls = sp?.reference_class ?? 'reference_required'; let why = sp?.reference_class ? `references.json reference_class ${cls}` : 'no reference_class in references.json: kept as reference_required';
    // textProps: an object only a contract names (not in references.json) has no board to make: said in words.
    if (textProps && !sp) { cls = 'text_eligible'; why = 'not in references.json (named by the contract only): no board, described in words'; }
    if (x.worn_extra) { cls = 'text_eligible'; why = 'worn by a bound person whose image does not show it (prompt V1); first to go when slots run out'; }
    if (raised.has(pid)) { cls = 'reference_required'; why = `raised by the contract: "${raised.get(pid)}"`; }
    // hero props (film-set rules, 2026-12-20): an insert or a prop read in detail across clips needs its own image
    // (set dressing, persistence fixture, stays part of the set)
    else if (sp && sp.persistence !== 'fixture' && cls !== 'reference_required' && (x.insert || heroProps.has(pid))) { cls = 'reference_required'; why = x.insert ? `hero prop: insert in shot ${x.insert} (close, read in detail)` : 'hero prop: read in detail in two or more clips'; }
    const onlyPresent = x.reads.every((r) => r === 'present');
    const role = Math.max(...x.reads.map((r) => ROLE_RANK[r] ?? 2));
    const wornBy = charBoards.find((b) => b.look?.depicts?.[pid] === 'worn' && wornState(start.props, pid, b.id) === 'worn');
    const onLoc = !!loc?.image && loc.shows.includes(pid);
    const coveredBy = !changing.has(pid) && onlyPresent ? (onLoc ? loc.image : wornBy ? wornBy.image : null) : null;
    // RC5: a prop whose state at the start of this segment has its own board binds that board (never the base in its place).
    const stBoard = (sp?.state_boards || []).find((b) => b.state === start.props?.[pid]?.state);
    bindings.push({ id: pid, kind: 'prop', image: coveredBy || (stBoard ? `${pid}@${stBoard.state}` : pid), class: cls, class_trace: why, role, first_shot: x.first, shots: x.reads.filter((r) => (ROLE_RANK[r] ?? 2) > 0).length,
      ...(coveredBy ? { covered_by: coveredBy } : {}), in_kept_board: onLoc || !!wornBy, changing: changing.has(pid) || undefined });
  }

  // 5. O-4 binding overrides.
  for (const o of ov.filter((o) => !String(o.id).includes('.'))) {
    const b = bindings.find((x) => x.id === o.id);
    if (!b) continue;
    if (o.to === 'reference') { if (b.class !== 'reference_required') { b.class_trace = `${b.class} raised to reference_required by Owner override ${o.decision}`; b.class = 'reference_required'; b.override = overrideTrace(o); } continue; }
    if (b.class === 'reference_required' && o.lower_required !== true) {
      warnings.push({ rule: 'OV2', where: `${segId} ${b.id}`, msg: `override ${o.decision} asks for text, but ${b.id} is reference_required: only an Owner override with lower_required: true lowers it; the image is kept` });
      continue;
    }
    b.override = overrideTrace(o); b.forced_text = true;
  }

  // Camera views (3b) and the space model (3c) take the last slots: the prompt declares them after every person, place and object, so the
  // slots stay in order of appearance (L1).
  if (bindings.some((b) => b.kind === 'camera' || b.kind === 'space')) { const rest = bindings.filter((b) => b.kind !== 'camera' && b.kind !== 'space'); const cams = bindings.filter((b) => b.kind === 'camera'); const sp = bindings.filter((b) => b.kind === 'space'); bindings.length = 0; bindings.push(...rest, ...cams, ...sp); }
  // 6. Files of the payload: bindings grouped by the file they would upload (a binding to a board shares
  //    its file). A board still to be made is a pending file: it holds its slot, so adding it later
  //    changes neither the count nor the prompt.
  const fileKey = (b) => { if (!b.image) return `needed:${b.id}`; const f = findImage(b.image); return f ? `path:${f.path}` : `id:${b.image}`; };
  const files = [];
  for (const b of bindings) {
    if (b.forced_text) continue;
    const key = fileKey(b);
    let f = files.find((x) => x.key === key);
    if (!f) {
      const found = b.image ? findImage(b.image) : null; const bad = found?.rejected || null;
      // A rejected board (FAIL record, or no PASS record where the location asks for one) is not bound: no path.
      f = { key, image_id: b.image, entity: b.image ? entityOf(b.image) : b.id, path: bad ? null : found?.path ?? null, ext: found?.ext ?? null, character_style: found?.character_style ?? null, missing: !found || !!bad, ...(bad ? { rejected: bad } : {}), ...(found?.board_check ? { board_check: found.board_check } : {}), bindings: [], class: 'optional', role: 0, first_shot: Infinity, in_kept_board: false };
      files.push(f);
    }
    f.bindings.push(b.id);
    if (CLASS_RANK[b.class] > CLASS_RANK[f.class]) f.class = b.class;
    f.role = Math.max(f.role, b.role); f.first_shot = Math.min(f.first_shot, b.first_shot); f.shots = Math.max(f.shots || 0, b.shots || 0);
    if (b.in_kept_board) f.in_kept_board = true;
  }
  // 7. The route limit (asset system §6.2), counted in files.
  const max = route?.max_images;
  const converted = []; const dropped = [];
  for (const b of bindings.filter((x) => x.forced_text)) converted.push({ id: b.id, image: b.image, sentence: textSentence(b, { contract, spec, slice }), reason: 'owner_override', override: b.override, trace: [b.class_trace, `override ${b.override.decision}: ${b.override.reason}`] });
  let kept = [...files];
  // textProps (object_state films, Owner 2026-12-13): an object only its kind matters for (text_eligible / optional)
  // gets no board, so one with no image file is said in words: it takes no slot and blocks nothing. An image the
  // Owner made for it anyway is still bound.
  if (textProps) for (const f of files) {
    if (!f.missing || f.rejected || CLASS_RANK[f.class] >= CLASS_RANK.reference_required) continue;
    const bs = f.bindings.map((id) => bindings.find((x) => x.id === id));
    if (!bs.every((b) => b.kind === 'prop')) continue;
    kept = kept.filter((x) => x !== f);
    for (const b of bs) converted.push({ id: b.id, image: f.image_id, sentence: textSentence(b, { contract, spec, slice, ownerOnce: true }), reason: `${b.class}: only its kind matters, no image is made; described in words`, trace: [b.class_trace] });
  }
  if (Number.isInteger(max) && kept.length > max) {
    // a camera view of a shot that reads a lead's face or body goes last (2026-12-20: the camera stays with the leads)
    const leadView = (f) => Number(f.bindings.some((id) => (bindings.find((x) => x.id === id)?.cam_shots || []).some((k) => (shots[k - 1]?.cast || []).some((c) => leads.has(c.who) && ['face', 'body'].includes(c.read)))));
    const optional = kept.filter((f) => f.class === 'optional').sort((a, b) => leadView(a) - leadView(b) || a.role - b.role || b.first_shot - a.first_shot);
    for (const f of optional) { if (kept.length <= max) break; kept = kept.filter((x) => x !== f); for (const id of f.bindings) dropped.push({ id, image: f.image_id, reason: `optional, over the ${routeId} limit (${max})`, trace: [bindings.find((b) => b.id === id).class_trace] }); }
    const eligible = kept.filter((f) => f.class === 'text_eligible').sort((a, b) => Number(b.in_kept_board) - Number(a.in_kept_board) || a.role - b.role || (weigh ? (a.shots || 0) - (b.shots || 0) : 0) || b.first_shot - a.first_shot);
    for (const f of eligible) {
      if (kept.length <= max) break;
      kept = kept.filter((x) => x !== f);
      for (const id of f.bindings) {
        const b = bindings.find((x) => x.id === id);
        converted.push({ id, image: f.image_id, sentence: textSentence(b, { contract, spec, slice }), reason: `capacity: ${routeId} takes ${max} images`,
          trace: [b.class_trace, `order: ${f.in_kept_board ? '(a) already shown by a kept board, ' : ''}(b) role ${ROLE_NAME[f.role]}, ${weigh ? `read in ${f.shots || 0} shot(s), ` : ''}(c) first seen in shot ${f.first_shot}`] });
      }
    }
    if (kept.length > max) {
      blockers.push(`CAPACITY-${routeId}`);
      errors.push(issue('B7', `${segId} images`, `${kept.length} reference_required image files (${kept.map((f) => f.image_id || `${f.entity} (board needed)`).join(', ')}) and route ${routeId} takes ${max}: replan the segment, choose another route or split it. Nothing is cut silently.`));
    }
  }
  const status = new Map();
  for (const c of converted) status.set(c.id, 'converted_to_text');
  for (const d of dropped) status.set(d.id, 'dropped');
  const images = kept.map((f, i) => ({ slot: i + 1, image_id: f.image_id, entity: f.entity, kind: bindings.find((b) => b.id === f.bindings[0]).kind, class: f.class, bindings: f.bindings,
    layout: bindings.find((b) => b.id === f.bindings[0])?.look?.layout ?? bindings.find((b) => b.id === f.bindings[0])?.state?.layout ?? null,
    path: f.path, ext: f.ext, missing: f.missing || undefined, ...(f.rejected ? { rejected: f.rejected } : {}), ...(f.board_check ? { board_check: f.board_check } : {}), ...(f.character_style ? { character_style: f.character_style } : {}), ...(animals.has(f.entity) ? { animal: animals.get(f.entity).species } : {}) }));
  for (const b of bindings) { const img = images.find((x) => x.bindings.includes(b.id)); b.status = status.get(b.id) || (img ? 'kept' : 'dropped'); if (img) b.slot = img.slot; }

  // 8. B6: a kept board that does not exist (no look/state matches, or its file is missing).
  for (const img of images) {
    for (const id of img.bindings) {
      const b = bindings.find((x) => x.id === id);
      if (b.image === null) {
        const code = `LOOK-STATE-NEEDED:${b.id}(${needToken(b.needed)})`;
        blockers.push(code);
        errors.push(issue('B6', `${segId} ${b.id}`, `no ${b.kind === 'location' ? 'location state' : 'look'} in references.json shows ${needToken(b.needed)} (closest: "${b.closest}"); add one and its board. No older board is used in its place.`));
      }
    }
    if (img.image_id && img.rejected) {
      blockers.push(`${img.rejected.code}:${img.image_id}`);
      errors.push(issue('B6', `${segId} ${img.image_id}`, `${img.image_id} (sha256 ${String(img.rejected.sha256).slice(0, 8)}) is ${img.rejected.code}: ${img.rejected.reason}. Its slot stays empty and render is blocked; no older board or other state is used in its place.`));
      continue;
    }
    if (img.image_id && img.missing) {
      const b = bindings.find((x) => x.id === img.bindings[0]);
      const needed = b.kind === 'character' && b.look?.key && b.look.key !== 'base';
      const code = needed ? `LOOK-STATE-NEEDED:${img.image_id}` : `REFERENCE_MISSING:${img.image_id}`;
      blockers.push(code);
      errors.push(issue('B6', `${segId} ${img.image_id}`, needed ? `look board ${img.image_id} is in references.json but has no image yet (prompt in reference-prompts/BOARD-PROMPTS.txt)` : `${img.image_id} has no image file in the reference sources`));
      if (needed && !looksNeeded.some((l) => l.image === img.image_id)) looksNeeded.push({ entity: img.entity, for: 'this segment', image: img.image_id, look: b.look.key, file_missing: true });
    }
  }
  // 8b. Anchors against the bound location board's PASS record (spatial repair 2026-11-27). The record lists, per
  //     view, the anchors the image really shows (visible), those out of frame that still exist (offscreen) and
  //     those the design does not have (absent). A place this segment uses (a person's anchor, or a structure the
  //     shot prose names) that the record marks absent blocks render (ANCHOR-ABSENT); one it does not confirm in
  //     either view blocks render too (ANCHOR-UNCONFIRMED). Without a PASS record there is nothing to confirm
  //     against, and the board's own blocker already holds the render.
  const locImg = images.find((i) => i.kind === 'location');
  const locSpec = locId ? (spec?.locations || []).find((l) => l.id === locId) : null;
  if (locImg?.board_check?.anchors && locSpec) {
    const A = locImg.board_check.anchors; const lists = (k) => new Set(['primary', 'secondary'].flatMap((v) => A?.[v]?.[k] || []));
    const confirmed = new Set([...lists('visible'), ...lists('offscreen')]); const absent = new Set([...lists('absent')].filter((a) => !lists('visible').has(a)));
    const used = new Map();
    const use = (a, why) => { if (a && !used.has(a)) used.set(a, why); };
    for (const snap of [start, end]) for (const [w, p] of Object.entries(snap.people || {})) if (p.presence === 'present') use(p.anchor, `${w} stands there`);
    for (const e of slice?.events || []) { if (e.attr === 'anchor') use(e.to, `${e.event_id}`); if (e.initial_state?.anchor) use(e.initial_state.anchor, `${e.event_id}`); }
    const prose = shots.map((s) => [s.framing, s.camera, s.action, s.performance, s.end_state].filter(Boolean).join(' ')).join(' ');
    for (const a of locSpec.anchors || []) if (!['steps', 'square'].includes(a.zone) && a.id !== 'foot-of-steps' && new RegExp(`\\b${a.id.replace(/-/g, '[\\s-]+')}\\b`, 'i').test(prose)) use(a.id, 'named in the shot prose');
    for (const [a, why] of used) {
      if (absent.has(a)) { blockers.push(`ANCHOR-ABSENT:${a}`); errors.push(issue('B6', `${segId} ${locImg.image_id}`, `anchor ${a} (${why}) is marked absent on ${locImg.image_id}: the board and the contract describe two different places; fix one of them`)); }
      else if (!confirmed.has(a)) { blockers.push(`ANCHOR-UNCONFIRMED:${a}`); warnings.push({ rule: 'W9', where: `${segId} ${locImg.image_id}`, msg: `anchor ${a} (${why}) is not confirmed on ${locImg.image_id} (neither visible nor offscreen in its PASS record): confirm it on the image or keep it out of the segment` }); }
    }
  }
  // 9. B4: the bound boards against the ledger, independently of how they were chosen.
  errors.push(...checkBoards({ spec, slice, bindings: bindings.filter((b) => b.status === 'kept'), overrides: ov }).map((e) => ({ ...e, where: `${segId} ${e.where}` })));
  // 10. Information (reconciliation §3.3).
  for (const c of converted) info.push({ rule: 'I2', where: segId, msg: `${c.id} -> text (${c.reason}): ${c.sentence}` });
  if (Number.isInteger(max) && images.length === max) info.push({ rule: 'I3', where: segId, msg: `${images.length}/${max} images: at the ${routeId} limit` });
  for (const d of dropped) info.push({ rule: 'I4', where: segId, msg: `${d.id} dropped (${d.reason})` });
  const boards = bindings.filter((b) => ['character', 'location'].includes(b.kind)).map((b) => b.image ?? `${b.id}@?(${needToken(b.needed || {})})`).sort();
  return {
    schema: 'resolution/1', segment: segId, route: { id: routeId ?? null, ...(route || {}) },
    bindings, images, kept: images.map((i) => i.image_id ?? `${i.entity}@?`),
    converted_to_text: converted, dropped, count: images.length, max_images: max ?? null,
    transitions, looks_needed: looksNeeded, blockers: [...new Set(blockers)], errors, warnings, info, boards,
    camera_views: [...cameraViews.values()],
  };
}

// ---- B4 ----------------------------------------------------------------------------------------------------
// The boards of a payload against the ledger at the segment start and against the spec. The Resolver runs it
// on its own result; the compiler (P5) can run it on the bindings it prints.
export function checkBoards({ spec, slice, bindings, overrides = [] }) {
  const E = [];
  const start = slice?.start || { people: {}, props: {} };
  // (a) a base look draws a later state than the film start (the old Samuel sheet: torn back in one view).
  for (const [i, ch] of (spec?.characters || []).entries()) {
    const base = (ch.looks || []).find((l) => l.key === 'base'); const init = catalogInitial(ch);
    for (const [a, v] of Object.entries(base?.depicts || {})) if (!a.startsWith('PROP-') && a in init && v !== init[a]) E.push(issue('B4', `references.json characters[${i}].looks[base].depicts.${a}`, `${ch.id}: the base look shows ${a}=${v}, but the film starts with ${init[a]}; base shows only the film-start state (a later state is its own look)`));
  }
  // (b) one board per entity: two images of one character or one location in one payload.
  const byEntity = new Map();
  for (const b of bindings.filter((x) => ['character', 'location'].includes(x.kind) && x.image)) (byEntity.get(entityOf(b.image)) || byEntity.set(entityOf(b.image), new Set()).get(entityOf(b.image))).add(b.image);
  for (const [ent, imgs] of byEntity) if (imgs.size > 1) E.push(issue('B4', ent, `two boards of ${ent} in one payload (${[...imgs].join(', ')}): one board per entity; a change inside the segment keeps the start board`));
  // (c) each bound board against the ledger.
  for (const b of bindings) {
    if (!b.image) continue;
    if (b.kind === 'character') {
      const ch = characterOf(spec, entityOf(b.image));
      if (!ch) continue;
      const look = looksOf(ch).find((l) => l.key === keyOf(b.image));
      if (!look) { E.push(issue('B4', b.image, `${b.image} is not a look of ${ch.id} in references.json`)); continue; }
      // Prompt V1: a look bound because most shots show it is checked against the state of those shots.
      const st0 = b.look_state || start;
      const v = lookVerdict(ch, look, st0.people?.[ch.id], st0.props, overrides);
      if (v.contradict.length) E.push(issue('B4', b.image, `${b.image} shows ${v.contradict.map((r) => `${r.attr}=${r.board}`).join(', ')}; the ledger at the segment start has ${v.contradict.map((r) => `${r.attr}=${r.ledger}`).join(', ')}`));
    } else if (b.kind === 'location') {
      const loc = (spec?.locations || []).find((l) => l.id === entityOf(b.image));
      if (!loc) continue;
      const st = statesOf(loc).find((s) => s.key === keyOf(b.image));
      if (!st) { E.push(issue('B4', b.image, `${b.image} is not a state of ${loc.id} in references.json`)); continue; }
      if (b.class_trace === 'montage place in frame') continue; // its objects are not tracked in this segment (base board)
      const v = locationVerdict(st, start.props);
      if (v.contradict.length) E.push(issue('B4', b.image, `${b.image} shows ${v.contradict.map((r) => `${r.id} ${r.claim.present ? 'present' : 'absent'}${r.claim.at ? ' at ' + r.claim.at : ''}${r.claim.state ? ' (' + r.claim.state + ')' : ''}`).join(', ')}, which the ledger at the segment start contradicts`));
    }
  }
  return E;
}

// Attributes a worn outer layer covers in one appearance state (any look's `occludes` whose `by` is worn).
// Shared by the compiler (P5): a covered attribute is never printed as visible.
export function coveredAttrs(spec, who, appearance) {
  const out = new Set();
  for (const lk of characterOf(spec, who)?.looks || []) if (lk.occludes && appearance?.[lk.occludes.by] === 'worn') for (const a of lk.occludes.attrs || []) out.add(a);
  return out;
}
