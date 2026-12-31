// The contradiction linter (code). It compares data and compiled text; it never rewrites, never judges style and never
// counts shots.
import { issue, words, norm, sentences, isPlural } from './util.mjs';
import { expectedShotStates, handoffCheck, STRUCTURAL_ATTRS } from './contract.mjs';
import { WIDE_TYPES } from './shots.mjs';
import { packingConfig } from './segment.mjs';
import { checkCamera, cameraView, camPeople } from './camera.mjs';

const LENS = /\b\d{2,3}\s?mm\b/i;

// Script position of each shot: the last source beat it carries (reactions inherit the previous one).
export function shotPositions(plan, rhythm, seg) {
  const rb = new Map((rhythm.beats || []).map((b) => [b.id, b]));
  let pos = seg.beats[0];
  return plan.shots.map((s) => {
    const src = (s.beats || []).flatMap((b) => rb.get(b.id)?.source_beats || []);
    if (src.length) pos = Math.max(...src);
    return pos;
  });
}

// The compiled prompt of one segment against its plan and the script. People, places and objects against the state are
// in lintContinuityShots below.
export function lint({ film, seg, rhythm, plan, ir, text }) {
  const E = []; const W = [];
  const shots = plan.shots; const n = shots.length;
  const wps = film.speech_wps;
  const sw = (i, f) => `shot ${i + 1}${f ? ' ' + f : ''}`;
  const rb = new Map((rhythm.beats || []).map((b) => [b.id, b]));

  // L1 (neutral text): slots declared once, all used, in first-appearance order.
  const used = [...text.matchAll(/\{\{slot:(\d+)\}\}/g)].map((m) => +m[1]);
  const declared = ir.bindings.map((b) => b.slot);
  for (const s of declared) if (!used.includes(s)) E.push(issue('L1', 'bindings', `slot ${s} declared but not used`));
  for (const s of used) if (!declared.includes(s)) E.push(issue('L1', 'bindings', `slot ${s} used but not declared`));
  // A token may be named again later (a person seen in a photo or on a screen, display as data 2026-11-30): the
  // order is that of the first mentions.
  const first = [...new Set(used)];
  if (first.join() !== [...first].sort((a, b) => a - b).join()) E.push(issue('L1', 'bindings', 'slots are not in order of appearance'));

  // L2: dialogue verbatim, in order, each sentence exactly once.
  const expected = seg.lines.flatMap((l) => l.sentences);
  const got = [...text.matchAll(/\{([^{}]+)\}/g)].map((m) => m[1]).filter((t) => !/^slot:\d+$/.test(t)).flatMap((t) => sentences(t));
  if (norm(got.join(' ')) !== norm(expected.join(' '))) {
    E.push(issue('L2', 'dialogue', `dialogue differs from the script.\n  expected: ${expected.join(' | ')}\n  got:      ${got.join(' | ')}`));
  }

  // L3: continuous whole-second timeline 0 -> duration.
  let t = 0;
  shots.forEach((s, i) => {
    const [a, b] = s.t;
    if (!Number.isInteger(a) || !Number.isInteger(b)) E.push(issue('L3', sw(i), 'times must be whole seconds'));
    if (a !== t) E.push(issue('L3', sw(i), `starts at ${a}, expected ${t} (gap or overlap)`));
    if (b <= a) E.push(issue('L3', sw(i), 'end must be after start'));
    t = b;
  });
  if (t !== seg.duration_s) E.push(issue('L3', 'timeline', `ends at ${t}, segment is ${seg.duration_s} s`));

  // L4: per-window feasibility.
  shots.forEach((s, i) => {
    const len = s.t[1] - s.t[0];
    const w = (s.dialogue || []).reduce((acc, d) => {
      const line = seg.lines.find((l) => l.beat === d.beat);
      return acc + d.sentences.reduce((x, k) => x + words(line?.sentences[k - 1] || ''), 0);
    }, 0);
    if (w) {
      const ratio = w / wps / len;
      if (ratio > 1) E.push(issue('L4', sw(i), `${w} words need ${(w / wps).toFixed(1)} s in a ${len} s window`));
    }
    const mains = (s.beats || []).filter((b) => b.how === 'main');
    const hasAction = mains.some((b) => (rb.get(b.id)?.source_beats || []).some((x) => seg.lines.every((l) => l.beat !== x)));
    if (len < 1) E.push(issue('L4', sw(i), 'window shorter than 1 s'));
    if (hasAction && len < 2) E.push(issue('L4', sw(i), 'a shot with a main physical action needs at least 2 s'));
    if (mains.length > 1) E.push(issue('L4', sw(i), `${mains.length} main beats in one window (one main action per window)`));
    if (!mains.length && !(s.beats || []).some((b) => b.how === 'continued')) E.push(issue('L4', sw(i), 'no main (or continued) beat'));
  });

  if (LENS.test(film.style_line || '') || LENS.test(film.texture_line || '')) E.push(issue('L5', 'film style', 'global style names a lens; lenses belong to shots'));
  // L10: the prompt budget of the route's segmenter (PACKING_DEFAULTS, config/routes.json); null = the route has no cap.
  const budget = packingConfig(film).limits.prompt_chars;
  if (budget != null && ir.chars > budget) W.push(issue('L10', 'text', `${ir.chars} characters (budget ${budget})`));

  // L11: every beat of the time plan is carried by a shot, and every shot carries one.
  const carried = new Set(shots.flatMap((s) => (s.beats || []).map((b) => b.id)));
  for (const b of rhythm.beats || []) if (!carried.has(b.id)) E.push(issue('L11', `rhythm ${b.id}`, 'beat is not shown in any shot'));
  shots.forEach((s, i) => { if (!(s.beats || []).length) E.push(issue('L11', sw(i), 'shot carries no rhythm beat')); });
  return { errors: E, warnings: W };
}

// ---- People, places and objects against the state ---------------------------------------------------------------------
//   errors   = B codes: structured data proves the contradiction (block).
//   warnings = W codes (and EVT-POS): read from prose or not certain; a warning never becomes an error here.
//   info     = I codes: recorded, never acted on.
const NON_NAMED = /(^|-)(CROWD|EXTRAS?|BYSTANDERS?|VOICE)(-|$)/; // a crowd or an unnamed voice is never "missing"
const TIME_GAP = new Set(['first', 'gap', 'location_change']);
const LIST = (v) => (Array.isArray(v) ? v : []);
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const idWords = (id) => String(id).replace(/^(CHAR|PROP|LOC)-/, '').toLowerCase().split('-').filter(Boolean);
const titleOf = (contract, id) => (contract?.characters || []).find((c) => c.id === id)?.name || idWords(id).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
// Full name and last word; when two people of the contract share the last word (a family name), the first word
// stands for that person instead (2026-12-02, the-empty-chair: four Mitchells).
const sharedLast = (contract) => { const c = new Map(); for (const x of contract?.characters || []) { const l = String(x.name || '').split(/\s+/).pop(); if (l) c.set(l, (c.get(l) || 0) + 1); } return new Set([...c].filter(([, k]) => k > 1).map(([l]) => l)); };
const nameAlts = (n, shared = new Set()) => { const w = n.split(/\s+/); const l = w[w.length - 1]; return [...new Set([n, shared.has(l) ? w[0] : l])].map(esc).join('|'); };
// Who a shot shows: cast (not read "offscreen") and visible_entities read "present".
const shownIn = (s) => [...new Set([...LIST(s.cast).filter((c) => c?.read !== 'offscreen').map((c) => c.who), ...LIST(s.visible_entities).filter((v) => v?.read === 'present').map((v) => v.who)])];
const listedIn = (s) => new Set([...LIST(s.cast).map((c) => c?.who), ...LIST(s.visible_entities).map((v) => v?.who)]);

// ---- Contract level: B2, B3, B8 (inheritance), W4 ----------------------------------------------------
export function lintContinuityContract({ world, key, contract }) {
  const E = []; const W = []; const I = [];
  const at = (w) => `contracts/${key}.json${w ? ' ' + w : ''}`;
  const rec = world?.scenes?.get(key)?.ledger;
  for (const f of world?.findings || []) if (f.kind === 'boundary-undecided' && (f.scenes || []).includes(key)) W.push(issue('W4', at('time_passes'), `${f.msg} The fold uses a time gap: everyone absent except initial[]; positions reset.`));
  if (!rec || rec.missing) return { errors: E, warnings: W, info: I };
  const nm = (id) => titleOf(contract, id);
  for (const f of rec.findings || []) {
    const ev = f.event_id ? ` (${f.event_id})` : '';
    if (f.kind === 'redeclared') {
      E.push(issue('B8', at(`initial ${f.who}`), `${nm(f.who)} carries over from the previous scene (continuous) with ${f.attr} ${JSON.stringify(f.inherited)}; initial[] writes ${JSON.stringify(f.declared)} with no event. A continuous scene inherits: drop it from initial[], or record the change as a state event with its cause.`));
    } else if (f.kind === 'from-mismatch') {
      const rule = f.attr === 'anchor' ? 'B2' : f.attr === 'posture' ? 'B3' : 'B8';
      E.push(issue(rule, at(f.event_id), `${nm(f.who)}: the event starts from ${f.attr} "${f.from}" but the ledger has ${JSON.stringify(f.ledger)} here: ${f.attr === 'anchor' ? 'the position' : f.attr === 'posture' ? 'the posture' : `the ${f.attr}`} would have changed with no event in between`));
    } else if (f.kind === 'enter-while-present') {
      E.push(issue('B8', at(f.event_id), `${nm(f.who)} enters${ev} but is already present (inherited, initial[] or an earlier enter): an enter needs the person absent; a move of someone present is an anchor event`));
    } else if (f.kind === 'exit-while-absent') {
      E.push(issue('B8', at(f.event_id), `${nm(f.who)} exits${ev} but is not present at that point of the scene`));
    } else if (f.kind === 'change-while-absent') {
      if (STRUCTURAL_ATTRS.includes(f.attr)) E.push(issue('B8', at(f.event_id), `${nm(f.who)} gets ${f.attr}${ev} while not present in the scene: after a time gap or before an enter a person has no position; list them in initial[] or play their enter first`));
      else I.push(issue('I-ABSENT', at(f.event_id), f.msg));
    } else if (f.kind === 'order-missing' || f.kind === 'event-id-collision') {
      // B12: reported by the scene-contract/2 validator; not counted twice.
    } else I.push(issue(`I-${f.kind}`, at(f.event_id || ''), f.msg));
  }
  return { errors: E, warnings: W, info: I };
}

// ---- Segment boundary: B8 when start(N+1) does not take over end(N) ------------------------------------------
export function lintHandoff(prevSlice, slice, opts = {}) {
  const E = [];
  if (!prevSlice || !slice || prevSlice.incomplete || slice.incomplete) return { errors: E, warnings: [], info: [] };
  const h = handoffCheck(prevSlice, slice, opts);
  for (const d of h.diffs) if (!d.explained) E.push(issue('B8', `segments/${slice.segment}`, `${d.entity} ${d.attr}: ${prevSlice.segment} ends with ${JSON.stringify(d.end)}, ${slice.segment} starts with ${JSON.stringify(d.start)}; nothing explains the difference (${h.boundary})`));
  return { errors: E, warnings: [], info: [] };
}

// ---- Prose vocabulary (warnings only) -----------------------------------------------------------------------
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
const NUMW = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
function anchorPattern(id) {
  const m = /^step-(\d+)$/.exec(id);
  if (m) {
    const n = +m[1];
    return [`step[\\s-]+(?:${n}${NUMW[n] ? '|' + NUMW[n] : ''})\\b`, ORD[n] ? `${ORD[n]}\\s+step\\b` : null, n === 1 ? '(?:bottom|lowest)\\s+step\\b' : null].filter(Boolean).join('|');
  }
  return id.split('-').map(esc).join('\\s+(?:the\\s+)?') + '\\b';
}
const LOCATIVE = '(?:on|onto|upon|at|by|beside|near|against|in|atop|to|reaches|around)\\s+(?:the\\s+)?';
const GAZE = /\b(looks?|looking|glances?|glancing|stares?|staring|gazes?|peers?|watch(?:es)?|watching|nods?|points?|gestures?|calls?|shouts?|eyes)\b/i;
const NOT_DONE = /\b(not|never|no longer|tries to|try to|trying to|struggles? to|fails? to|cannot|can't|unable to|almost|about to)\b/i;
// "sets the photo upright", "lays the photo on the passenger seat", "leaves the pen hanging": the place or posture is the
// object's, not the person's (P2, 2026-12-15: W1-W3 read these as the person).
const OBJECT_VERB = /\b(?:sets?|puts?|leaves?|lays?|places?|props?|stands?|holds?|drops?|slides?|pushes|pulls?|lifts?|raises?|throws?|keeps?)\s+(?:the|a|an|it|its|his|her|their|one|both)\b/i;
const POSTURE_WORDS = {
  standing: /\b(?:stands|standing|stood)\b(?!\s+up)|\bupright\b|\bon (?:his|her|their) feet\b/gi,
  sitting: /\b(?:sits|sitting|seated)\b(?!\s+(?:up|down))/gi,
  kneeling: /\b(?:kneels|kneeling|knelt)\b(?!\s+down)|\bon (?:his|her|their|both) knees\b/gi,
  down_on_hand: /\bdown on one hand\b|\bon one hand\b|\bon (?:his|her|their) hands(?: and knees)?\b|\bon all fours\b/gi,
  lying: /\b(?:lies|lying|sprawled|sprawls|prone|supine)\b(?!\s+down)/gi,
  climbing: /\b(?:climbs|climbing)\b/gi,
};
// A clause with no name is about the one person in frame only when nothing else is its subject ("then sits up",
// "he slides down"; not "black water slides down the walls").
const ownVerb = (lead) => /\b(?:he|she|they)\b/i.test(lead) || !lead.replace(/\b(?:and|then|now|again|finally|still|\w+ly)\b/gi, '').replace(/[^a-z]/gi, '');
const CHANGE_VERBS = [
  { attrs: ['posture', 'anchor', 'scene_presence'], re: /\b(?:rises|gets up|getting up|stands up|sinks|collapses|falls|kneels down|sits down|lies down|goes down|drops to (?:his|her|their) knees)\b/gi, what: 'posture' },
  { attrs: ['anchor', 'posture', 'scene_presence'], re: /\b(?:walks (?:to|over|across|down|up)|steps (?:down|up|forward|back)|climbs (?:to|up|down)|crosses to|moves to|slides down|is dragged|backs away)\b/gi, what: 'position' },
  { attrs: ['scene_presence', 'anchor'], re: /\b(?:walks in|comes in|enters|leaves|exits|walks out|walks off|goes out)\b/gi, what: 'presence' },
];
const APPEARANCE_VERBS = /\b(?:tears|tearing|rips|ripping|strips|stripping|removes|removing|takes off|taking off|pulls off|pulling off|puts on|putting on|shrugs (?:on|off)|throws off|wraps|wrapping|binds|binding|unwraps|bandages|soaks|soaking|dries|drying|wipes|wiping|washes|washing|spits|spitting|changes into|(?:puts|putting|pulls|pulling|slips|slipping|shrugs|shrugging)\s+(?:[\w']+\s+){1,3}?on|(?:takes|taking|pulls|pulling|slips|slipping|shrugs|shrugging)\s+(?:[\w']+\s+){1,3}?off)\b/i; // also split phrasal verbs ("pulls his coat back on")
const ATTR_SYNONYMS = { wet: ['wet', 'soaked', 'drenched'], spit_on_face: ['spit'], bandage_torso: ['bandage', 'bandages', 'bandaged'] };
const attrWords = (a) => ATTR_SYNONYMS[a] || [a.split('_')[0]];
const clausesOf = (text) => String(text || '').split(/[.;:!?\n]+|\s[—–]\s/).map((c) => c.trim()).filter(Boolean);
const PRONOUN = /\b(him|her|them|his|their)\b/i;
const PROSE_FIELDS = ['framing', 'action'];

// L4 (second half): an act of the ledger (a handling op, a change of place, posture or object) takes 2 s in
// whatever shot plays it. The timeline check in lint() reads "main" beats only, so an act in a "continued" shot of 1 s
// passed it (a-chair-for-grandpa, 2026-12-29). An event that began in an earlier shot has had that shot's time too. A
// turn of the body, and a cut to someone who is there now, are looks and not acts; the last moment of someone leaving
// plays well in 1 s (clip 017 of the same film, seen by the Owner).
export function shortActs({ shots, rhythm, seg, events }) {
  const rb = new Map(LIST(rhythm?.beats).map((b) => [b.id, b]));
  const lineBeats = new Set(LIST(seg?.lines).map((l) => l.beat));
  const byId = new Map(LIST(events).map((e) => [e.event_id, e]));
  const isLook = (e) => e.attr === 'facing' || e.attr === 'scene_presence';
  const out = [];
  LIST(shots).forEach((s, k) => {
    const len = s.t?.[1] - s.t?.[0];
    if (!(len < 2)) return;
    if (LIST(s.beats).some((b) => b.how === 'main' && LIST(rb.get(b.id)?.source_beats).some((n) => !lineBeats.has(n)))) return; // lint() says it
    const start = (id) => { const j = shots.findIndex((q) => LIST(q.state_event_refs).some((r) => r?.event_id === id && r.phase === 'begins')); return shots[j < 0 ? k : Math.min(j, k)].t[0]; };
    const done = LIST(s.state_event_refs).filter((r) => r?.phase === 'completes' && byId.has(r.event_id) && !isLook(byId.get(r.event_id)) && s.t[1] - start(r.event_id) < 2).map((r) => r.event_id);
    const acts = [...LIST(s.handling), ...done];
    if (acts.length) out.push({ k, len, acts });
  });
  return out;
}

// GROUP-NAMED: a group the frame holds (a contract character that is several people, with no image or one group board) can hide the named
// people among them ("two captains"): only a listed person is named in the prompt and brings their image. A signal, not
// a certainty: the ledger knows the part of the place, not who belongs to the group.
export function namedInGroups({ shots, states, characters, specIds }) {
  const several = (n) => isPlural(n) || /\b(people|children|men|women|group|crew|team|gang|herd|crowd)$/i.test(n);
  const groups = LIST(characters).filter((c) => c?.name && !c.seen && !specIds.has(c.id) && several(c.name));
  const out = [];
  LIST(shots).forEach((s, k) => {
    const { before, after } = states[k]; const listed = listedIn(s);
    for (const g of groups) {
      const at = before.people[g.id]; if (at?.presence !== 'present' || !at.zone) continue;
      const word = g.name.trim().split(/\s+/).pop().replace(/[^A-Za-z]/g, '');
      if (!LIST(s.cast).some((c) => c?.who === g.id && c.read !== 'offscreen') && !(word && new RegExp(`\\b${word}\\b`, 'i').test(s.framing || ''))) continue;
      const among = Object.entries(before.people).filter(([w, p]) => specIds.has(w) && p.presence === 'present' && after.people[w]?.presence === 'present' && p.zone === at.zone && p.posture === at.posture && !listed.has(w)).map(([w]) => w);
      if (among.length) out.push({ k, group: g.name, among });
    }
  });
  return out;
}

// ---- Shot Plan level: B1, B5, B8 (shots), B9, B11 (omission), W1, W2, W3, W5, W7, I5 ---------------------
// world / key / contract / seg / slice: the fold of this scene and the slice of this segment.
// rhythm (optional): only for the EVT-POS cross-check. spec (optional): environment_view anchors (W5) and
// the location's anchors (W1).
export function lintContinuityShots({ world, key, contract, seg, slice, plan, rhythm = null, spec = null }) {
  const SHARED = sharedLast(contract);
  const E = []; const W = []; const I = []; const deps = [];
  const shots = plan?.shots || [];
  const sw = (i, f) => `segments/${seg.segment}/shots.json shots[${i}]${f ? '.' + f : ''}`;
  const atPlan = `segments/${seg.segment}/shots.json`;
  const rec = world?.scenes?.get(key)?.ledger;
  if (!slice || slice.incomplete || !rec || rec.missing) {
    E.push(issue('SLICE', atPlan, `no world slice for ${seg.segment} (contract of ${key} missing or invalid): the shot plan cannot be checked against the ledger`));
    return { errors: E, warnings: W, info: I, open_decision_dependencies: deps, expected: null };
  }
  const nm = (id) => titleOf(contract, id);
  const x = expectedShotStates(slice, plan, world.catalog);
  const byId = new Map(slice.events.map((e) => [e.event_id, e]));

  // B9: event refs (state model §6). Many events may complete in one shot; that is never an error.
  for (const id of x.unplaced) {
    const e = byId.get(id);
    E.push(issue('B9', atPlan, `${id} (${e.who} ${e.attr} -> ${typeof e.to === 'object' ? JSON.stringify(e.to) : e.to}, beat ${e.beat}) is an event of this segment, but no shot "completes" it`));
  }
  for (const p of x.issues) {
    const msg = p.kind === 'completes-twice' ? `${p.event_id} is completed by two shots (${p.shots.join(', ')}); one shot completes an event`
      : p.kind === 'begins-twice' ? `${p.event_id} begins in two shots (${p.shots.join(', ')})`
        : `${p.event_id} begins in shot ${p.shots[0]}, after the shot that completes it (${p.shots[1]})`;
    E.push(issue('B9', atPlan, msg));
  }
  const openHere = new Set(slice.open_motion || []);
  shots.forEach((s, k) => LIST(s.state_event_refs).forEach((r) => {
    if (byId.has(r?.event_id)) return;
    if (openHere.has(r?.event_id) && r.phase === 'begins') return; // begins here, completes in a later segment
    const other = [...(world.scenes?.values() || [])].flatMap((S) => S.ledger?.events || []).find((e) => e.event_id === r?.event_id);
    E.push(issue('B9', sw(k, 'state_event_refs'), `${r?.event_id} is not an event of ${seg.segment} (beats ${seg.beats[0]}-${seg.beats[1]})${other ? `: it belongs to ${other.scene} beat ${other.beat}` : ': unknown id'}${openHere.has(r?.event_id) ? ' (it only begins in this segment; its completes belongs to the segment where it lands)' : ''}`));
  }));
  // Same entity and attr: shots must complete the events in fold order.
  const doneAt = new Map();
  shots.forEach((s, k) => LIST(s.state_event_refs).forEach((r) => { if (r?.phase === 'completes' && byId.has(r.event_id) && !doneAt.has(r.event_id)) doneAt.set(r.event_id, k); }));
  const chainKey = (e) => `${e.who}|${e.kind === 'prop' ? 'object' : e.attr}`;
  const chains = new Map();
  for (const e of slice.events) (chains.get(chainKey(e)) || chains.set(chainKey(e), []).get(chainKey(e))).push(e);
  for (const list of chains.values()) for (let j = 1; j < list.length; j++) {
    const a = doneAt.get(list[j - 1].event_id); const b = doneAt.get(list[j].event_id);
    if (a !== undefined && b !== undefined && a > b) E.push(issue('B9', sw(b, 'state_event_refs'), `${list[j].event_id} completes in shot ${b + 1}, before ${list[j - 1].event_id} (shot ${a + 1}), which comes first in the contract (beat, order): same ${list[j].kind === 'prop' ? 'object' : `person and ${list[j].attr}`}, run backwards`));
  }
  // Cross-check only (never blocks): the shot that completes an event carries one of its beats.
  if (rhythm) {
    const rb = new Map((rhythm.beats || []).map((b) => [b.id, b]));
    const posn = shotPositions(plan, rhythm, seg);
    shots.forEach((s, k) => LIST(s.state_event_refs).forEach((r) => {
      const e = byId.get(r?.event_id); if (!e || r.phase !== 'completes') return;
      const src = LIST(s.beats).flatMap((b) => rb.get(b.id)?.source_beats || []);
      const carried = src.length ? src : [posn[k]];
      const lo = e.beat; const hi = e.until_beat ?? e.beat;
      if (!carried.some((b) => b >= lo && b <= hi)) W.push(issue('EVT-POS', sw(k, 'state_event_refs'), `${e.event_id} (beat ${lo}${hi !== lo ? `-${hi}` : ''}) completes in a shot that carries script beat ${[...new Set(carried)].join(', ')} (cross-check only, not a blocker)`));
    }));
  }

  // B1 / B8: presence at the time of each shot, never the static union of the segment.
  const unsure = new Set(); // presence event unplaced or placed twice/backwards: B9 already blocks; no cascade
  for (const id of [...x.unplaced, ...x.issues.map((p) => p.event_id)]) { const e = byId.get(id); if (e?.attr === 'scene_presence') unsure.add(e.who); }
  const gapScene = TIME_GAP.has(rec.boundary);
  const presenceEvents = (rec.events || []).filter((e) => e.kind === 'person' && e.attr === 'scene_presence');
  const atSceneStart = (w) => rec.start?.people?.[w]?.presence === 'present';
  shots.forEach((s, k) => {
    const st = x.shots[k];
    for (const w of shownIn(s)) {
      if (!w || st.may_appear.includes(w) || unsure.has(w)) continue;
      // A montage place (contract.places, object-state films) says who is there; the scene's fold has one presence for
      // all its places, so a person the shot's place lists is there in that shot (G5 repair).
      if (s.place && Array.isArray(contract?.places) && (contract.places.find((pl) => pl.id === s.place)?.present || []).includes(w)) continue;
      const fields = [LIST(s.cast).some((c) => c?.who === w && c.read !== 'offscreen') ? 'cast' : null, LIST(s.visible_entities).some((v) => v?.who === w && v.read === 'present') ? 'visible_entities' : null].filter(Boolean).join(' and ');
      const played = (e) => e.land < seg.beats[0] || (doneAt.has(e.event_id) && doneAt.get(e.event_id) < k);
      const enteredBefore = atSceneStart(w) || presenceEvents.some((e) => e.who === w && e.to === 'present' && played(e));
      const enter = presenceEvents.find((e) => e.who === w && e.to === 'present' && !played(e));
      const exit = [...presenceEvents].reverse().find((e) => e.who === w && e.to === 'absent' && played(e));
      if (gapScene && !enteredBefore) {
        E.push(issue('B8', sw(k, fields), `${nm(w)} is shown in shot ${k + 1}, but this scene follows a time gap or change of place (${rec.boundary}) and ${nm(w)} has no initial[] entry and no enter played before or in this shot${enter ? ` (${enter.event_id} plays later)` : ''}`));
      } else {
        const why = exit ? `left at ${exit.event_id}` : enter ? `enters at ${enter.event_id}${doneAt.has(enter.event_id) ? ` in shot ${doneAt.get(enter.event_id) + 1}` : ''}, not played yet in this shot` : 'not present in this scene at this point (no initial[], no enter, not present at the end of the previous scene)';
        E.push(issue('B1', sw(k, fields), `${nm(w)} is absent at shot ${k + 1} (${why}) but is in ${fields}`));
      }
    }
  });

  for (const x4 of shortActs({ shots, rhythm, seg, events: slice.events })) E.push(issue('L4', sw(x4.k, 't'), `shot ${x4.k + 1} lasts ${x4.len} s and plays ${x4.acts.join(', ')}: an act needs at least 2 s, in a continued shot too. Give it the second from a neighbouring shot, or play the act inside the shot before or after`));
  if (spec) for (const g of namedInGroups({ shots, states: x.shots, characters: contract?.characters, specIds: new Set(LIST(spec.characters).filter((c) => c.board?.layout !== 'group-board/v1').map((c) => c.id)) })) {
    const names = g.among.map(nm);
    W.push(issue('GROUP-NAMED', sw(g.k), `${g.group} are in the frame, and ${names.join(', ')} ${names.length > 1 ? 'are' : 'is'} in the same part of the place in the same posture but not listed: whoever of them the frame shows goes in cast or visible_entities by name (without it their image is not used); nothing to do when the frame does not show them`));
  }

  // B11 (second half) / W5 / I5: a wide shot lists everyone present in the zones it shows (state model §6.2).
  // Close and medium shots never have to list anyone.
  const loc = (spec?.locations || []).find((l) => l.id === rec.location);
  const inContract = new Set((contract?.characters || []).map((c) => c.id));
  shots.forEach((s, k) => {
    if (!WIDE_TYPES.includes(s.shot_type) || !Array.isArray(s.visible_entities)) return; // a missing list is the validator's B11
    const st = x.shots[k];
    const zonesOf = (w) => [...new Set([st.before.people[w]?.zone, st.after.people[w]?.zone].filter(Boolean))];
    const cluster = new Set(shownIn(s).filter((w) => st.may_appear.includes(w)).flatMap(zonesOf));
    const listed = listedIn(s);
    for (const v of s.visible_entities) if (v?.read === 'offscreen') {
      // The author listed them and gave the reason: nothing in the data contradicts it, so it is information (P2, 2026-12-15).
      I.push(issue('I5', sw(k, 'visible_entities'), v.why === 'behind_camera' ? `${nm(v.who)} is present behind the camera` : `${nm(v.who)} is kept out of this ${s.shot_type} shot as ${v.why}`));
    }
    for (const [w, p] of Object.entries(st.before.people)) {
      // Someone entering or leaving during this shot is not certain to be in it: not checked here.
      if (NON_NAMED.test(w) || p.presence !== 'present' || st.after.people[w]?.presence !== 'present' || !p.anchor || listed.has(w)) continue;
      const zs = zonesOf(w);
      if (zs.length && zs.every((z) => cluster.has(z))) {
        E.push(issue('B11', sw(k, 'visible_entities'), `${nm(w)} is present at ${p.anchor} (zone ${zs.join('/')}), in the zones this ${s.shot_type} shot shows (${[...cluster].join(', ')}), but is neither in cast nor in visible_entities: list them (read present, or offscreen with why)${inContract.has(w) ? '' : `; ${w} is not a character of contracts/${key}.json, so the contract must name them (or record their exit)`}`));
      } else if (s.environment_view && LIST(loc?.views?.[s.environment_view]?.visible_anchors).includes(p.anchor)) {
        W.push(issue('W5', sw(k, 'visible_entities'), `${nm(w)} is present at ${p.anchor}, which the ${s.environment_view} view shows, outside the zones of the people framed and not listed: list them if the frame shows that area`));
      }
    }
  });

  // B5 (C7 stays in the contract validator): an object shown with a holder its state does not have at this
  // shot, or changing holder with no event of it playing in this shot.
  const assumed = new Map();
  for (const a of plan?.assumptions || []) for (const k of a.shots || []) assumed.set(`${a.decision}:${k}`, a);
  shots.forEach((s, k) => {
    const st = x.shots[k];
    for (const p of LIST(s.props)) {
      const b = st.before.props[p.id]; const a = st.after.props[p.id];
      if (!b && !a) { E.push(issue('B5', sw(k, 'props'), `${p.id} has no state in ${seg.segment} (not in the contract's prop_states, not inherited)`)); continue; }
      const changing = slice.events.some((e) => e.kind === 'prop' && e.who === p.id && st.playing.includes(e.event_id));
      const cur = b || a;
      if (cur.holder === null) {
        const od = cur.od; const as = assumed.get(`${od}:${k + 1}`);
        if (!as) E.push(issue('B5', sw(k, 'props'), `${p.id} is shown while ${od || 'an open decision'} is open: list this shot in assumptions`));
        else deps.push({ decision: od, shot: k + 1, prop: p.id, shows: p.holder, compatible: as.compatible });
        continue;
      }
      if (cur.status === 'assumed' && p.read !== 'present') W.push(issue('WS2', sw(k, 'props'), `${p.id} is only assumed to be here (loose object, continuous time); the script does not confirm it`));
      const allowed = new Set([cur.holder, ...(changing && a ? [a.holder] : [])]);
      if (!allowed.has(p.holder)) E.push(issue('B5', sw(k, 'props'), `${p.id} held by ${p.holder}; at shot ${k + 1} the ledger has ${cur.holder}${changing && a ? ` -> ${a.holder}` : ''}`));
      if (p.to && p.to !== p.holder) {
        if (!changing) E.push(issue('B5', sw(k, 'props'), `${p.id} goes ${p.holder} -> ${p.to} in this shot, but no event of ${p.id} plays here (the change needs its prop_states event, referenced in this shot)`));
        else if (a && p.to !== a.holder) E.push(issue('B5', sw(k, 'props'), `${p.id} goes to ${p.to}; its event here leaves it with ${a.holder}`));
      }
    }
  });

  // W1 / W2 / W3 / W7 from prose. Names: the contract's character names (full and last word); a crowd or
  // unnamed voice is never the subject a clause is read for ("the crowd" must not become "Man in Crowd").
  const people = [...new Set([...Object.keys(slice.start.people), ...Object.keys(slice.end.people)])].filter((w) => !NON_NAMED.test(w));
  const nameRe = new Map(people.map((w) => [w, new RegExp(`\\b(?:${nameAlts(nm(w), SHARED)})\\b`, 'gi')]));
  const mentions = (clause, w) => nameRe.has(w) && new RegExp(nameRe.get(w).source, 'i').test(clause);
  const namesIn = (clause) => people.flatMap((w) => [...clause.matchAll(nameRe.get(w))].map((m) => ({ w, i: m.index, end: m.index + m[0].length })));
  const nearestBefore = (clause, i) => namesIn(clause).filter((n) => n.end <= i).sort((p, q) => q.end - p.end)[0] || null;
  const anchorRes = LIST(loc?.anchors).map((a) => a?.id).filter(Boolean).map((id) => ({ id, re: new RegExp(`\\b${LOCATIVE}(?:${anchorPattern(id)})`, 'gi') }));
  shots.forEach((s, k) => {
    const st = x.shots[k];
    const playing = st.playing.map((id) => byId.get(id)).filter(Boolean);
    const playsFor = (w, attrs) => playing.some((e) => e.kind !== 'prop' && e.who === w && attrs.includes(e.attr));
    const shown = shownIn(s);
    const pv = (w, f) => [st.before.people[w]?.[f], st.after.people[w]?.[f]];
    for (const f of PROSE_FIELDS) for (const clause of clausesOf(s[f])) {
      // W1: an anchor named for a person, other than the ledger's at this shot.
      const hits = anchorRes.flatMap(({ id, re }) => [...clause.matchAll(re)].map((m) => ({ id, i: m.index, len: m[0].length })))
        .sort((p, q) => q.len - p.len).filter((h, j, all) => !all.slice(0, j).some((o) => h.i < o.i + o.len && o.i < h.i + h.len));
      for (const h of hits) {
        if (GAZE.test(clause.slice(Math.max(0, h.i - 30), h.i))) continue;
        if (/^(?:\s+wall)?\s+side\b/i.test(clause.slice(h.i + h.len))) continue; // "on the sideboard side" of the table names a side, not the spot
        const n = nearestBefore(clause, h.i); if (!n || OBJECT_VERB.test(clause.slice(n.end, h.i))) continue;
        const w = n.w;
        const allowed = new Set([...pv(w, 'anchor'), ...playing.filter((e) => e.who === w && e.attr === 'anchor').map((e) => e.to), ...playing.filter((e) => e.who === w && e.attr === 'scene_presence').map((e) => e.initial_state?.anchor)].filter(Boolean));
        if (allowed.size && !allowed.has(h.id)) W.push(issue('W1', sw(k, f), `"${clause}": places ${nm(w)} at ${h.id}; the ledger has ${[...allowed].join(' / ')} at this shot`));
      }
      // W2: a posture named for a person, other than the ledger's at this shot.
      for (const [posture, re] of Object.entries(POSTURE_WORDS)) for (const m of clause.matchAll(re)) {
        const n = nearestBefore(clause, m.index); if (!n) continue;
        const w = n.w;
        if (NOT_DONE.test(clause.slice(n.end, m.index)) || OBJECT_VERB.test(clause.slice(n.end, m.index))) continue;
        const allowed = new Set([...pv(w, 'posture'), ...playing.filter((e) => e.who === w && e.attr === 'posture').map((e) => e.to), ...(playsFor(w, ['anchor', 'scene_presence']) ? ['climbing', 'standing'] : [])].filter(Boolean));
        if (allowed.size && !allowed.has(posture)) W.push(issue('W2', sw(k, f), `"${clause}": reads as ${nm(w)} ${posture.replace(/_/g, ' ')}; the ledger has ${[...allowed].join(' / ')} at this shot`));
      }
      if (f !== 'framing') {
        // W3: a lasting change written in the action / end state with no event of that person playing here.
        for (const cv of CHANGE_VERBS) for (const m of clause.matchAll(cv.re)) {
          const n = nearestBefore(clause, m.index);
          const named1 = shown.filter((y) => nameRe.has(y)); const w = n ? n.w : (!namesIn(clause).length && named1.length === 1 && ownVerb(clause.slice(0, m.index)) ? named1[0] : null);
          if (!w || NOT_DONE.test(clause.slice(n ? n.end : 0, m.index)) || (/^leaves$/i.test(m[0]) && OBJECT_VERB.test(clause.slice(m.index)) && !/^leaves\s+the\s+(?:room|house|hall|office|building|table|stage)\b/i.test(clause.slice(m.index)))) continue;
          if (!playsFor(w, cv.attrs)) W.push(issue('W3', sw(k, f), `"${clause}": ${nm(w)} changes ${cv.what} ("${m[0]}") with no ${cv.attrs.join('/')} event of ${nm(w)} playing in this shot; a lasting change needs a contract event (or a proposed_event for the Owner)`));
        }
        if (APPEARANCE_VERBS.test(clause) && !NOT_DONE.test(clause)) {
          for (const [w, p] of Object.entries(st.before.people)) for (const a of Object.keys(p.appearance || {})) {
            if (!attrWords(a).some((t) => new RegExp(`\\b${esc(t)}\\b`, 'i').test(clause))) continue;
            const candidates = shown.filter((y) => a in (st.before.people[y]?.appearance || {}));
            const named = candidates.filter((y) => mentions(clause, y));
            if (!(named.includes(w) || (!named.length && candidates.length === 1 && candidates[0] === w))) continue;
            if (!playsFor(w, [a])) W.push(issue('W3', sw(k, f), `"${clause}": changes ${nm(w)}'s ${a} with no ${a} event of ${nm(w)} playing in this shot`));
          }
        }
      }
      // W7: body orientation reversed against the active facing target (never gaze; never toward a person).
      for (const w of shown.filter((y) => nameRe.has(y))) {
        const facing = st.before.people[w]?.facing || st.after.people[w]?.facing;
        const fm = /^(toward|away_from):(.+)$/.exec(facing || ''); if (!fm || fm[2].startsWith('CHAR-')) continue;
        if (playsFor(w, ['facing'])) continue;
        if (!mentions(clause, w) && !PRONOUN.test(clause)) continue;
        const T = idWords(fm[2]).map(esc).join('\\s+');
        const who = `(?:him|her|them|${nameAlts(nm(w), SHARED)})`;
        const toward = new RegExp(`\\b${T}\\s+(?:is\\s+|now\\s+)?(?:before|in front of|ahead of)\\s+${who}\\b|\\b(?:faces|facing|turns to face|turns toward|turns towards|turns (?:round|around) to face)\\s+(?:the\\s+)?${T}\\b`, 'i');
        const away = new RegExp(`\\b${T}\\s+(?:is\\s+|now\\s+)?behind\\s+${who}\\b|\\b(?:his|her|their)\\s+back\\s+(?:is\\s+)?(?:to|toward|towards)\\s+(?:the\\s+)?${T}\\b|\\b(?:turns away from|faces away from|turns (?:his|her|their) back (?:on|to))\\s+(?:the\\s+)?${T}\\b`, 'i');
        const hit = clause.match(fm[1] === 'away_from' ? toward : away);
        if (hit && !GAZE.test(clause.slice(Math.max(0, hit.index - 20), hit.index))) W.push(issue('W7', sw(k, f), `"${clause}": turns ${nm(w)}'s body ${fm[1] === 'away_from' ? 'toward' : 'away from'} the ${idWords(fm[2]).join(' ')}; the ledger has facing ${facing} and no facing event of ${nm(w)} plays in this shot`));
      }
    }
    sideAndEyeline(s, k, st);
    // Camera as data (2026-11-27): a shot with `cam` is checked on the ground plan (CAM1-CAM3).
    E.push(...checkCamera({ loc, shot: s, people: camPeople(st, byId).people, props: st.before.props, nameOf: nm, where: sw(k, 'cam'), issue, warn: W }));
  });

  // ---- Spatial repair 2026-11-27 -------------------------------------------------------------------------
  // L5: the V1 rule "side_in_two_shots" read from the data V1.1 keeps. A position phrase "at <Y>'s left
  // hand" / "to <Y>'s right" is a relation in real space (Y's own body). When Y's phrase says Y faces the square and
  // the shot's camera is placed in front of Y (environment_view primary, "from the square", "from below", "from the
  // foot of the steps") or behind Y (secondary, "from behind", "from the top of the steps"), the relation fixes the
  // FRAME side; the shot prose that puts X or Y at "frame left/right" must agree. Any other camera: not checked.
  // W8: body facing against eyeline. A person whose ledger facing is toward/away_from a fixed thing, and who looks at,
  // speaks to or is framed from the eyeline of a person standing BEHIND their body (by anchor levels), needs the
  // head turn in the prose ("over his shoulder", "turns his head", "looks back"). A person is never moved to fit.
  function sideAndEyeline(s, k, st) {
    const prose = (...f) => f.map((x) => s[x]).filter(Boolean).join('. ');
    const shot = prose('framing', 'camera');
    const shownHere = new Set(shownIn(s));
    // P2 (2026-12-15): with `cam` the ground plan itself says who is on which side; no words about the place are read.
    const opp = (x) => (x === 'left' ? 'right' : 'left');
    if (s.cam && !s.cam.insert) {
      const { people: pp, moving } = camPeople(st, byId);
      const row = (cameraView({ loc, cam: s.cam, people: pp, props: st.before.props, shotType: s.shot_type })?.seen || []).filter((o) => shownHere.has(o.who) && (o.inFrame || o.edge) && !moving(o.who));
      const said = (w) => { for (const clause of clausesOf(prose('framing', 'action'))) for (const m of clause.matchAll(/\bframe[- ](left|right)\b/gi)) if (nearestBefore(clause, m.index)?.w === w) return m[1].toLowerCase(); return null; };
      const [L, R] = [row[0], row[row.length - 1]];
      if (row.length >= 2 && R.rel - L.rel >= 5) for (const [o, is] of [[L, 'left'], [R, 'right']]) {
        if (row.some((q) => q !== o && q.pos.anchor === o.pos.anchor) || said(o.who) !== opp(is)) continue;
        E.push(issue('L5', sw(k, 'framing'), `${nm(o.who)} is put at frame ${opp(is)}; from this camera ${nm(o.who)} (${o.pos.anchor}) is at frame ${is}: change the side or the camera, never the person`));
      }
    }
    const lvl = (a) => (LIST(loc?.anchors).find((q) => q?.id === a)?.level ?? null);
    const targetLevel = (t) => (t.startsWith('PROP-') ? (lvl(st.before.props?.[t]?.at) ?? lvl(idWords(t).join('-')) ?? 0) : lvl(t));
    const behind = (x, y) => {
      const fm = /^(toward|away_from):(.+)$/.exec(st.before.people[x]?.facing || ''); if (!fm) return false;
      const lx = lvl(st.before.people[x]?.anchor); const ly = lvl(st.before.people[y]?.anchor); const lt = targetLevel(fm[2]);
      if ([lx, ly, lt].some((v) => typeof v !== 'number') || lt === lx || ly === lx) return false;
      const facesUp = fm[1] === 'toward' ? lt > lx : lt < lx;
      return facesUp ? ly < lx : ly > lx;
    };
    const TURN = /\b(?:over (?:his|her|their|one) shoulder|turns? (?:his|her|their) head|turning (?:his|her|their) head|looks? back|looking back|glances? back|twists? round|turns? round)\b/i;
    const pairs = [];
    const eyeOf = /\bfrom (\w+(?: \w+)?)'s eyeline\b/i.exec(s.framing || '');
    const pov = eyeOf && people.find((w) => new RegExp(`^(?:${nameAlts(nm(w), SHARED)})$`, 'i').test(eyeOf[1]));
    if (pov) for (const y of shownHere) if (y !== pov && nameRe.has(y)) pairs.push([pov, y, `framed from ${nm(pov)}'s eyeline`]);
    const ots = /\bover (\w+(?: \w+)?)'s shoulder\b/i.exec(s.framing || '');
    const otsWho = ots && people.find((w) => new RegExp(`^(?:${nameAlts(nm(w), SHARED)})$`, 'i').test(ots[1]));
    if (otsWho) for (const c of LIST(s.cast)) if (c?.read === 'face' && c.who !== otsWho && nameRe.has(c.who)) pairs.push([c.who, otsWho, `framed over ${nm(otsWho)}'s shoulder, face to camera`]);
    for (const clause of clausesOf(prose('action', 'performance'))) for (const y of people) {
      const m = new RegExp(`\\b(?:speaks?|talks?|says?|answers?|calls?|looks?|stares?|glances?|eyes)\\b[^.;]{0,25}?\\b(?:to|at|toward|towards|on)\\s+(?:${nameAlts(nm(y), SHARED)})\\b`, 'i').exec(clause);
      if (!m) continue;
      const n = nearestBefore(clause, m.index); const x = n ? n.w : null;
      if (x && x !== y) pairs.push([x, y, `"${clause}"`]);
    }
    const said = prose('framing', 'camera', 'action', 'performance');
    for (const [x, y, why] of pairs) if (behind(x, y) && !TURN.test(said)) W.push(issue('W8', sw(k), `${nm(x)}'s body faces ${st.before.people[x].facing.replace('_', ' ').replace(':', ' ')} and ${nm(y)} (${st.before.people[y].anchor}) is behind ${nm(x)}, but the shot is ${why} with no head turn ("over his shoulder", "turns his head", "looks back"): write the head turn, never move a person to fit the eyeline`));
  }
  return { errors: E, warnings: W, info: I, open_decision_dependencies: deps, expected: x };
}
