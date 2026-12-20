// M8 contradiction linter (code). L1-L12 of the design, checked on data + compiled text.
// The linter compares; it never rewrites. It does not judge style and never counts "enough shots".
import { issue, words, norm, sentences } from './util.mjs';
import { presentAt, propStateAt, worldStateAt, expectedShotStates, ledgerAt, handoffCheck, STRUCTURAL_ATTRS } from './contract.mjs';
import { WIDE_TYPES } from './shots.mjs';
import { cutOn } from './objstate.mjs';
import { packingConfig } from './segment.mjs';
import { checkCamera, camPeople, cameraView, axisNotes, shotView, lockOf, inLock, animalFaceChecks } from './camera.mjs';
import { animalOf } from './references.mjs';

const RANGES = { // DESIGN §6.3 reference ranges: warnings only
  'static-psychological': [5, 8], 'dialogue': [7, 10], 'emotional-confrontation': [9, 13],
  'humiliation-resistance': [10, 15], 'humiliation-reversal': [10, 15], 'action-montage': [12, 16], 'one-take': [1, 4],
};
const FREEZE = /\b(freez\w*|holds? still|motionless|frozen|stays still|does not move|doesn't move)\b/i;
const NEG = /\b(no|not|never|don't|doesn't|without|nobody|nothing)\b/gi;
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

// continuity: true (a Continuity V1.1 film, P5): the rules V1.1 replaces are not run here, so one fault never
// raises two blockers: L5 side_in_two_shots (CR-07, staging retired), L6 cast and prop holders (B1, B5, B8),
// L7 end_print / end props (Now: is printed by code; B5, B8) and L9 image counts (route profile, B7). Every
// other rule (L1-L4, L7 freeze warning, L8, L10-L12) runs as before. Without the flag nothing changes.
export function lint({ film, contract, seg, rhythm, plan, ir, text, world = null, continuity = false }) {
  const E = []; const W = []; const deps = [];
  const shots = plan.shots; const n = shots.length;
  const wps = film.speech_wps;
  const sw = (i, f) => `shot ${i + 1}${f ? ' ' + f : ''}`;
  const rb = new Map((rhythm.beats || []).map((b) => [b.id, b]));
  const name = new Map(contract.characters.map((c) => [c.id, c.name]));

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
      else if (ratio >= 0.9) W.push(issue('L4', sw(i), `tight: speech fills ${Math.round(ratio * 100)} % of the ${len} s window`));
    }
    const mains = (s.beats || []).filter((b) => b.how === 'main');
    const secondary = (s.beats || []).filter((b) => ['background', 'camera_beat'].includes(b.how));
    const hasAction = mains.some((b) => (rb.get(b.id)?.source_beats || []).some((x) => seg.lines.every((l) => l.beat !== x)));
    if (len < 1) E.push(issue('L4', sw(i), 'window shorter than 1 s'));
    if (hasAction && len < 2) E.push(issue('L4', sw(i), 'a shot with a main physical action needs at least 2 s'));
    if (mains.length > 1) E.push(issue('L4', sw(i), `${mains.length} main beats in one window (one main action per window)`));
    if (!mains.length && !(s.beats || []).some((b) => b.how === 'continued')) E.push(issue('L4', sw(i), 'no main (or continued) beat'));
    if (secondary.length > 1) E.push(issue('L4', sw(i), `${secondary.length} secondary beats; at most one per window`));
  });

  // L5: one fact, one owner.
  if (LENS.test(film.style_line || '') || LENS.test(film.texture_line || '')) E.push(issue('L5', 'film style', 'global style names a lens; lenses belong to shots'));
  if (!continuity) for (const p of contract.staging.positions) if (p.side_in_two_shots) {
    const other = p.side_in_two_shots === 'left' ? 'right' : 'left';
    const re = new RegExp(`\\b${name.get(p.who)}\\b[^.;]{0,40}\\bon the ${other}\\b`, 'i');
    shots.forEach((s, i) => { if (re.test(`${s.framing}. ${s.action}`)) E.push(issue('L5', sw(i), `${name.get(p.who)} placed on the ${other}; staging says ${p.side_in_two_shots}`)); });
  }

  // L6: people and props agree with the contract; open decisions are declared.
  const pos = shotPositions(plan, rhythm, seg);
  const assumed = new Map();
  for (const a of plan.assumptions || []) for (const k of a.shots || []) assumed.set(`${a.decision}:${k}`, a);
  const lastHolder = new Map();
  if (!continuity) shots.forEach((s, i) => {
    const present = presentAt(contract, pos[i]);
    for (const c of s.cast || []) if (c.read !== 'offscreen' && !present.includes(c.who)) E.push(issue('L6', sw(i), `${c.who} is not on set at beat ${pos[i]}`));
    for (const p of s.props || []) {
      const st = world ? worldStateAt(contract, world, p.id, pos[i]) : propStateAt(contract, p.id, pos[i]);
      if (!st) { E.push(issue('L6', sw(i), `${p.id} has no state at beat ${pos[i]}`)); continue; }
      if (st.inherited) {
        // World on: an inherited object. Undecided -> the segment is not render-ready (blocker in the IR);
        // assumed (loose, continuous time) -> not confirmed by the script.
        if (st.status === 'unresolved') W.push(issue('WS1', sw(i), `${p.id} is shown, but its state here is undecided (${st.open_decision}); render waits for the Owner`));
        else if (st.status === 'assumed' && p.read !== 'present') W.push(issue('WS2', sw(i), `${p.id} is only assumed to be here (loose object, continuous time); the script does not confirm it`));
        if (st.holder !== null && ![st.holder].includes(p.holder)) E.push(issue('L6', sw(i), `${p.id} held by ${p.holder}; the world says ${st.holder} at beat ${pos[i]} (inherited)`));
        const prev = lastHolder.get(p.id);
        if (prev && prev.end !== p.holder) E.push(issue('L6', sw(i), `${p.id} jumps from ${prev.end} (shot ${prev.shot}) to ${p.holder} with no shot showing the change`));
        lastHolder.set(p.id, { end: p.to || p.holder, shot: i + 1 });
        continue;
      }
      if (st.holder === null) {
        const a = assumed.get(`${st.open_decision}:${i + 1}`);
        if (!a) E.push(issue('L6', sw(i), `${p.id} is shown at beat ${pos[i]}, where ${st.open_decision} is open; list this shot in assumptions`));
        else deps.push({ decision: st.open_decision, shot: i + 1, prop: p.id, shows: p.holder, compatible: a.compatible });
      } else if (![st.holder, st.to].includes(p.holder)) {
        E.push(issue('L6', sw(i), `${p.id} held by ${p.holder}; contract says ${st.holder}${st.to ? ' -> ' + st.to : ''} at beat ${pos[i]}`));
      }
      const prev = lastHolder.get(p.id);
      if (prev && prev.end !== p.holder) E.push(issue('L6', sw(i), `${p.id} jumps from ${prev.end} (shot ${prev.shot}) to ${p.holder} with no shot showing the change`));
      lastHolder.set(p.id, { end: p.to || p.holder, shot: i + 1 });
    }
  });

  // L7: shot contract + end-state printing.
  shots.forEach((s, i) => {
    if (!continuity && (s.props || []).some((p) => p.to) && i !== n - 1 && !s.end_print) E.push(issue('L7', sw(i), 'a prop changes place in this shot: set end_print so the next shot inherits it'));
    const printed = i === n - 1 || s.end_print;
    if (printed && FREEZE.test(s.end_state)) W.push(issue('L7', sw(i), `printed end state reads as a freeze: "${s.end_state}"`));
    if (!printed && s.end_print === undefined && i < n - 1) { /* data only: fine */ }
  });
  const last = shots[n - 1];
  if (last && !continuity) for (const [pid, st] of Object.entries(seg.end.props)) {
    const shown = (last.props || []).find((p) => p.id === pid);
    if (shown && st.holder && (shown.to || shown.holder) !== st.holder) E.push(issue('L7', sw(n - 1), `${pid} ends with ${shown.to || shown.holder}; segment end state says ${st.holder}`));
  }

  // L8: negatives outside the audio/subtitle policy and the image-role clauses.
  // V1.1: the Opening state is code text (its "No one changes place in this clip." is the design's sentence, CR-04).
  const body = ir.sections.filter((s) => !['audio_head', 'audio_tail', 'bindings', ...(continuity ? ['opening'] : [])].includes(s.key)).map((s) => s.text).join('\n')
    .replace(/\{[^{}]*\}/g, '');
  const negs = body.match(NEG) || [];
  if (negs.length) W.push(issue('L8', 'text', `${negs.length} negative word(s) outside the audio/subtitle policy: ${[...new Set(negs.map((x) => x.toLowerCase()))].join(', ')}`));

  // L9: image counts.
  const nChar = ir.bindings.filter((b) => b.kind === 'character').length;
  if (!continuity && nChar > 8) E.push(issue('L9', 'bindings', `${nChar} character images (max 8)`));
  if (!continuity && ir.bindings.length > 30) E.push(issue('L9', 'bindings', `${ir.bindings.length} images (max 30)`));

  // L10: length budget that does not grow with shot count. Cut v1 films: one budget, the segmenter's (CUT_PACKING),
  // for the whole prompt; the old per-part budgets fired on every prompt of a 30 s clip and said nothing.
  // A null budget (no prompt cap, Owner 2026-12-13) gives no length warning: the clip's other limits bound it.
  const cutFilm = cutOn(film); const cutBudget = cutFilm ? packingConfig(film).limits.prompt_chars : null;
  if (cutFilm) { if (cutBudget != null && ir.chars > cutBudget) W.push(issue('L10', 'text', `${ir.chars} characters (budget ${cutBudget})`)); }
  else if (ir.chars > 4500) W.push(issue('L10', 'text', `${ir.chars} characters (budget 4,500)`));
  else if (ir.chars > 4000) W.push(issue('L10', 'text', `${ir.chars} characters (warn at 4,000)`));
  if (!cutFilm && ir.fixed_chars > 1800) W.push(issue('L10', 'text', `fixed part ${ir.fixed_chars} characters (budget 1,800)`));
  const perShot = Math.max(120, Math.min(450, Math.floor(2700 / n)));
  if (!cutFilm) ir.sections.filter((s) => s.key.startsWith('shot')).forEach((s, i) => { if (s.text.length > perShot + 200) W.push(issue('L10', sw(i), `${s.text.length} characters (about ${perShot} per shot plus dialogue)`)); });
  shots.forEach((s, i) => { for (const f of ['purpose', 'framing', 'camera', 'action', 'performance', 'end_state']) if (words(s[f]) > 25) W.push(issue('L10', sw(i, f), `${words(s[f])} words (keep fields to ~25)`)); });

  // L11: every rhythm beat and every required reaction is clearly shown (no separate shot required).
  const carriers = new Map();
  shots.forEach((s, i) => (s.beats || []).forEach((b) => { if (!carriers.has(b.id)) carriers.set(b.id, []); carriers.get(b.id).push({ i, how: b.how }); }));
  for (const b of rhythm.beats || []) if (!carriers.has(b.id)) E.push(issue('L11', `rhythm ${b.id}`, 'beat is not shown in any shot'));
  for (const [who, ids] of Object.entries(rhythm.required_reactions || {})) for (const id of ids) {
    const cs = carriers.get(id) || [];
    const beat = rb.get(id);
    const need = beat?.who === who && beat?.readable === 'body' ? ['face', 'body'] : ['face'];
    const ok = cs.some(({ i, how }) => how === 'offscreen_sound' || (shots[i].cast || []).some((c) => c.who === who && need.includes(c.read)));
    if (!ok) E.push(issue('L11', `rhythm ${id}`, `required reaction of ${name.get(who) || who} is not planned in any shot that frames it readably (cast read ${need.join('/')}). This checks the plan only; whether the video conveys it is post-render QC R2`));
  }
  for (const b of rhythm.beats || []) if (b.who && b.kind !== 'required_reaction') {
    const cs = carriers.get(b.id) || [];
    if (cs.length && !cs.some(({ i, how }) => how === 'offscreen_sound' || (shots[i].cast || []).some((c) => c.who === b.who && ['face', 'body'].includes(c.read)))) {
      W.push(issue('L11', `rhythm ${b.id}`, `${name.get(b.who) || b.who} carries this beat but is never readable in its shots`));
    }
  }

  // L12: no cut without a reason; reference range is a warning only.
  shots.forEach((s, i) => { if (!(s.beats || []).length) E.push(issue('L12', sw(i), 'shot carries no rhythm beat')); });
  for (let i = 1; i < n; i++) {
    const m1 = (shots[i - 1].beats || []).find((b) => b.how === 'main')?.id; const m2 = (shots[i].beats || []).find((b) => b.how === 'main')?.id;
    if (m1 && m1 === m2 && norm(shots[i - 1].framing) === norm(shots[i].framing)) W.push(issue('L12', sw(i), 'same framing and same main beat as the previous shot'));
  }
  const range = RANGES[plan.scene_type] || RANGES[rhythm.scene_type];
  const scaled = n * 30 / seg.duration_s;
  if (range && (scaled < range[0] || scaled > range[1])) {
    W.push(issue('L12', 'plan', `${n} shots in ${seg.duration_s} s (${scaled.toFixed(1)} per 30 s) is outside the ${plan.scene_type} reference ${range[0]}-${range[1]}; shot_count_reasoning must say why (reference only, never a quota)`));
  }
  return { errors: E, warnings: W, open_decision_dependencies: deps, shot_positions: pos };
}

// Scene-level continuity between consecutive segments (prop holders, open decisions).
export function continuity(scenePlans, contract) {
  const findings = [];
  for (let k = 1; k < scenePlans.length; k++) {
    const A = scenePlans[k - 1]; const B = scenePlans[k];
    for (const [pid, endA] of Object.entries(A.seg.end.props)) {
      const startB = B.seg.start.props[pid];
      const lastShown = [...A.plan.shots].reverse().find((s) => (s.props || []).some((p) => p.id === pid));
      const firstShown = B.plan.shots.find((s) => (s.props || []).some((p) => p.id === pid));
      const aHolder = lastShown ? (lastShown.props.find((p) => p.id === pid).to || lastShown.props.find((p) => p.id === pid).holder) : null;
      const bHolder = firstShown ? firstShown.props.find((p) => p.id === pid).holder : null;
      const od = endA.open_decision || startB?.open_decision;
      if (od) {
        findings.push({ level: 'open', boundary: `${A.seg.segment} -> ${B.seg.segment}`, prop: pid, decision: od,
          msg: `${pid}: who holds it at this boundary is undecided (${od}). Last seen in ${A.seg.segment}: ${aHolder ?? 'not shown'}; first seen in ${B.seg.segment}: ${bHolder ?? 'not shown'}. Not resolved by leaving it out of frame.` });
      } else if (aHolder && bHolder && aHolder !== bHolder) {
        findings.push({ level: 'error', boundary: `${A.seg.segment} -> ${B.seg.segment}`, prop: pid, msg: `${pid} ends with ${aHolder} and starts with ${bHolder}` });
      }
    }
    // Earlier shots: a visible holder change across the whole scene without a scripted transfer.
  }
  // Visible chain over the whole scene.
  const prevBy = new Map();
  for (const P of scenePlans) for (const [i, s] of P.plan.shots.entries()) for (const p of s.props || []) {
    const prev = prevBy.get(p.id);
    if (prev && prev.holder !== p.holder) {
      const od = (contract.prop_states || []).find((x) => x.prop === p.id && x.holder === null)?.open_decision;
      findings.push({ level: od ? 'open' : 'error', boundary: `${prev.where} -> ${P.seg.segment} shot ${i + 1}`, prop: p.id, decision: od,
        msg: `${p.id} is seen with ${prev.holder} (${prev.where}) and next with ${p.holder} (${P.seg.segment} shot ${i + 1}); no shot shows the change${od ? ` — depends on ${od}` : ''}` });
    }
    prevBy.set(p.id, { holder: p.to || p.holder, where: `${P.seg.segment} shot ${i + 1}` });
  }
  return findings;
}

// ---- Continuity V1.1 linter (P3) -----------------------------------------------------------------------
// Only for a film with film.json "continuity": "v1.1" (the caller checks continuityEnabled; the old lint()
// above is unchanged). It reads the V1.1 world (fold, slice, expected shot state) and never rewrites a file.
//   errors   = B codes: structured data proves the contradiction (block; exit 11 once wired into the runner).
//   warnings = W codes (and the state model §6 cross-check EVT-POS): read from prose or not certain. A
//              warning never becomes an error here, whatever the prose says.
//   info     = I codes: recorded, never acted on.
// Not here: B12 (contract validator, P1), the first half of B11 (shot-plan/2 validator, P1), B4/B6/B7
// (Resolver/export, P4), B10 (compiler IR, P5).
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

// ---- Contract level: B2, B3, B8 (inheritance), W4, W6 ----------------------------------------------------
export function lintContinuityContract({ world, key, contract }) {
  const SHARED = sharedLast(contract);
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
  // W6: a phrase that names another person goes stale when that person moves (or leaves) and this one has
  // no new position event since (state model §4.2).
  const events = rec.events || [];
  const idx = new Map(events.map((e, i) => [e.event_id, i]));
  const seen = new Set();
  events.forEach((e, i) => {
    if (e.kind !== 'person' || !['anchor', 'scene_presence'].includes(e.attr)) return;
    const re = new RegExp(`\\b(?:${nameAlts(nm(e.who), SHARED)})\\b`, 'i');
    const snap = ledgerAt(world, key, e.land);
    for (const [who, p] of Object.entries(snap?.people || {})) {
      if (who === e.who || p.presence !== 'present' || !p.phrase || !re.test(p.phrase)) continue;
      const set = p.trace?.phrase?.event_id && idx.has(p.trace.phrase.event_id) ? idx.get(p.trace.phrase.event_id) : -1;
      if (set > i || seen.has(`${who}|${e.event_id}`)) continue;
      seen.add(`${who}|${e.event_id}`);
      W.push(issue('W6', at(e.event_id), `${nm(who)}'s position phrase "${p.phrase}" names ${nm(e.who)}, who ${e.attr === 'anchor' ? `moves to ${e.to}` : e.to === 'absent' ? 'leaves' : 'enters'} here; ${nm(who)} has no position event since, so the phrase may no longer be true (give ${nm(who)} an anchor event with a new phrase if it is not)`));
    }
  });
  return { errors: E, warnings: W, info: I };
}

// ---- Segment boundary: B8 when start(N+1) does not take over end(N) ------------------------------------------
export function lintHandoff(prevSlice, slice) {
  const E = [];
  if (!prevSlice || !slice || prevSlice.incomplete || slice.incomplete) return { errors: E, warnings: [], info: [] };
  const h = handoffCheck(prevSlice, slice);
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
const POSTURE_WORDS = {
  standing: /\b(?:stands|standing|stood)\b(?!\s+up)|\bupright\b|\bon (?:his|her|their) feet\b/gi,
  sitting: /\b(?:sits|sitting|seated)\b(?!\s+(?:up|down))/gi,
  kneeling: /\b(?:kneels|kneeling|knelt)\b(?!\s+down)|\bon (?:his|her|their|both) knees\b/gi,
  down_on_hand: /\bdown on one hand\b|\bon one hand\b|\bon (?:his|her|their) hands(?: and knees)?\b|\bon all fours\b/gi,
  lying: /\b(?:lies|lying|sprawled|sprawls|prone|supine)\b(?!\s+down)/gi,
  climbing: /\b(?:climbs|climbing)\b/gi,
};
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
const PROSE_FIELDS = ['framing', 'action', 'end_state'];

// ---- Shot Plan level: B1, B5, B8 (shots), B9, B11 (omission), W1, W2, W3, W5, W7, I5 ---------------------
// world / key / contract / seg / slice: the V1.1 fold of this scene and the slice of this segment.
// rhythm (optional): only for the EVT-POS cross-check. spec (optional): environment_view anchors (W5) and
// the location's anchors (W1).
export function lintContinuityShots({ world, key, contract, seg, slice, plan, rhythm = null, spec = null, space3d = false }) {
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
  // CAM9 / CAM10 (2026-12-20): animals at their eye level, at most 2 / 3 readable faces in a close / medium shot.
  const animals = new Map((spec?.characters || []).filter((c) => c.species).map((c) => [c.id, animalOf(spec, c.id)]));
  const af = animalFaceChecks({ plan, animals, slice, where: (k) => sw(k) });
  E.push(...af.errors); W.push(...af.warnings);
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
      if (v.why === 'behind_camera') I.push(issue('I5', sw(k, 'visible_entities'), `${nm(v.who)} is present behind the camera`));
      else W.push(issue('W5', sw(k, 'visible_entities'), `${nm(v.who)} is kept out of this ${s.shot_type} shot as ${v.why}: check the frame really hides them`));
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
  const camViews = [];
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
        const n = nearestBefore(clause, h.i); if (!n) continue;
        const w = n.w;
        const allowed = new Set([...pv(w, 'anchor'), ...playing.filter((e) => e.who === w && e.attr === 'anchor').map((e) => e.to), ...playing.filter((e) => e.who === w && e.attr === 'scene_presence').map((e) => e.initial_state?.anchor)].filter(Boolean));
        if (allowed.size && !allowed.has(h.id)) W.push(issue('W1', sw(k, f), `"${clause}": places ${nm(w)} at ${h.id}; the ledger has ${[...allowed].join(' / ')} at this shot`));
      }
      // W2: a posture named for a person, other than the ledger's at this shot.
      for (const [posture, re] of Object.entries(POSTURE_WORDS)) for (const m of clause.matchAll(re)) {
        const n = nearestBefore(clause, m.index); if (!n) continue;
        const w = n.w;
        if (NOT_DONE.test(clause.slice(n.end, m.index))) continue;
        const allowed = new Set([...pv(w, 'posture'), ...playing.filter((e) => e.who === w && e.attr === 'posture').map((e) => e.to), ...(playsFor(w, ['anchor', 'scene_presence']) ? ['climbing', 'standing'] : [])].filter(Boolean));
        if (allowed.size && !allowed.has(posture)) W.push(issue('W2', sw(k, f), `"${clause}": reads as ${nm(w)} ${posture.replace(/_/g, ' ')}; the ledger has ${[...allowed].join(' / ')} at this shot`));
      }
      if (f !== 'framing') {
        // W3: a lasting change written in the action / end state with no event of that person playing here.
        for (const cv of CHANGE_VERBS) for (const m of clause.matchAll(cv.re)) {
          const n = nearestBefore(clause, m.index);
          const named1 = shown.filter((y) => nameRe.has(y)); const w = n ? n.w : (!namesIn(clause).length && named1.length === 1 ? named1[0] : null);
          if (!w || NOT_DONE.test(clause.slice(n ? n.end : 0, m.index))) continue;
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
        const fm = /^(toward|away_from):(.+)$/.exec(facing || ''); if (!fm) continue;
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
    E.push(...checkCamera({ loc, shot: s, people: camPeople(st, byId).people, props: st.before.props, nameOf: nm, where: sw(k, 'cam'), issue }));
    if (space3d && s.cam) {
      const people = camPeople(st, byId).people; const V = cameraView({ loc, cam: s.cam, people, props: st.before.props, shotType: s.shot_type });
      camViews.push({ k, shot: s, people, V });
      // B1 / B3 (PAM 2026-12-20): the script's camera direction, and a view image the model cannot flip (camera.mjs)
      const lock = lockOf(loc);
      if (V?.C && !inLock(lock, V.C.axis)) E.push(issue('CAM6', sw(k, 'cam'), `the camera looks ${Math.round(((V.C.axis % 360) + 360) % 360)}° (0 = north, 90 = east), against the script's camera direction (references.json layout.look_lock: toward ${lock.toward}, ${lock.within}° each side): place the camera so it looks that way (a face then reads in profile or three-quarter), or let the shot be heard off screen`));
      const view = !s.place && shotView(loc, s, people);
      if (view?.poor && !view.close) E.push(issue('CAM7', sw(k, 'cam'), `from this camera spot the wide view holds fewer than two fixed landmarks of ${loc.id} well inside the frame, and turning it up to 45° does not help: its camera view image would have nothing to fix left and right, and the image model flips it. Move the camera so two landmarks stand behind the people (a corner looking across the place often does), or, if that side of the place really has fixed things (a door, a panel, lockers), add them to layout.landmarks in references.json; never invent objects`));
    }
  });
  // Space first (space3d v1): the line between two people and the 30-degree cut (warnings only; src/camera.mjs axisNotes).
  if (space3d) W.push(...axisNotes(camViews, { nameOf: nm, where: (k) => sw(k, 'cam') }).map((w) => issue(w.rule, w.where, w.msg)));

  // ---- Spatial repair 2026-11-27 -------------------------------------------------------------------------
  // L5 (V1.1): the V1 rule "side_in_two_shots" read from the data V1.1 keeps. A position phrase "at <Y>'s left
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
    const front = s.environment_view === 'primary' || /\bfrom (?:the square|below|the foot of the steps)\b/i.test(shot);
    const back = s.environment_view === 'secondary' || /\bfrom (?:behind|the top of the steps|the landing)\b/i.test(shot);
    const shownHere = new Set(shownIn(s));
    const sideOf = (w) => { const m = new RegExp(`\\b(?:${nameAlts(nm(w), SHARED)})\\b[^.;]{0,40}?\\bat frame (left|right)\\b`, 'i').exec(prose('framing', 'action')); return m ? m[1].toLowerCase() : null; };
    const opp = (x) => (x === 'left' ? 'right' : 'left');
    if (front !== back) for (const [x, px] of Object.entries(st.before.people)) {
      if (!px?.phrase || px.presence !== 'present' || !shownHere.has(x)) continue;
      for (const [y, py] of Object.entries(st.before.people)) {
        if (y === x || !shownHere.has(y) || !nameRe.has(y)) continue;
        const rel = new RegExp(`\\b(?:${nameAlts(nm(y), SHARED)})'s\\s+(left|right)\\b`, 'i').exec(px.phrase);
        if (!rel || !/\bfacing the square\b/i.test(py?.phrase || '')) continue;
        const want = front ? opp(rel[1].toLowerCase()) : rel[1].toLowerCase(); // in front of Y, Y's left is frame right
        const sx = sideOf(x); const sy = sideOf(y);
        if (sx && sx !== want) E.push(issue('L5', sw(k, 'framing'), `${nm(x)} is put at frame ${sx}; ${nm(x)} stands at ${nm(y)}'s ${rel[1]} ("${px.phrase}") and the camera is ${front ? 'in front of' : 'behind'} ${nm(y)}, who faces the square, so ${nm(x)} is at frame ${want}`));
        if (sy && sy !== opp(want)) E.push(issue('L5', sw(k, 'framing'), `${nm(y)} is put at frame ${sy}; ${nm(x)} stands at ${nm(y)}'s ${rel[1]} and the camera is ${front ? 'in front of' : 'behind'} ${nm(y)}, so ${nm(y)} is at frame ${opp(want)}`));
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
