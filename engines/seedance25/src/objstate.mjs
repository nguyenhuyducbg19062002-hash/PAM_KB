// C3 G1 — Contract / World-State schema "object_state": "v1" (Owner, 2026-12-02; C3_SCHEMA_FIX_PLAN.md rev 2 §2, §10).
// Opt-in: film.json "object_state": "v1" on a Continuity V1.1 film. Without the flag nothing here runs and every prompt
// is byte-identical. Nothing here knows a film: every id, label and verb class comes from the film's data or from the
// closed, film-independent tables below.
//
// Contract fields (validated here, folded in contract.mjs):
//   handling   [{beat, ops: "none" | [{id "b<beat>-<n>", op, who, obj, to?, from?, carry_after?, with?, note?}]}]
//              one entry per ACTION beat; an op id is unique and ordered, so a shot can name exactly the ops it plays
//              (G2). "none" is the Director's declaration, never proof that the beat handles nothing.
//   prop_states[].carry / to_carry   how a person has the object: hand | both_hands | pocket | bag | lap | worn | eye
//   props[].label (+ aliases)        the short natural name the prompt uses (never words made from the id)
//   location.light_by_state          [{text, when: {PROP-ID: state}}]: light that depends on a switchable source
//   places                           [{id, location, beats:[a,b], present?}]: required for a montage heading
//   characters[].seen "distant"      a person seen only far away: identity_ref, basis {beat, quote}, decided_by
//   displays[].prop                  the prop the screen, page or photo is
import { issue, norm, callName } from './util.mjs';

export const OBJECT_STATE_VERSION = 'v1';
export const objectStateOn = (film) => film?.object_state === OBJECT_STATE_VERSION && film?.continuity === 'v1.1' && film?.world_state === true;
// Prompt V1 (Owner 2026-12-08, PROMPT_EXECUTION_PROPOSAL.md): the experiment compiler mode; object_state films only, opt-in.
export const promptV1On = (film) => objectStateOn(film) && film?.prompt === 'v1';
// Cut rhythm (Owner 2026-12-09, docs/CUT_TEST_ROOT_FIX.md S1-S6): a beat carried by several shots, one state change
// per shot, the holder kept when another person acts on a held object, room after a beat that needs its reaction, the
// ledger kept out of the prompt. object_state films only; every new film gets it from tools/production_preset.mjs.
export const CUT_VERSION = 'v1';
export const cutOn = (film) => objectStateOn(film) && film?.cut === CUT_VERSION;
// The compiler's lean mode (no Now:/End: lines, no repeated audio tail, no closed-mouth list; the seam sentence) is
// shared by prompt V1 and cut v1.
export const leanPromptOn = (film) => promptV1On(film) || cutOn(film);
export function objectStateFlagError(film) {
  if (!film || !('object_state' in film) || film.object_state === null || film.object_state === false) return null;
  if (film.object_state !== OBJECT_STATE_VERSION) return `film.json "object_state" must be "${OBJECT_STATE_VERSION}" or absent; got ${JSON.stringify(film.object_state)}`;
  if (!(film.continuity === 'v1.1' && film.world_state === true)) return 'film.json "object_state": "v1" needs "continuity": "v1.1" and "world_state": true';
  return null;
}

export const CARRY = ['hand', 'both_hands', 'pocket', 'bag', 'lap', 'worn', 'eye'];
export const HANDS_OF = { hand: 1, both_hands: 2 };
export const VISIBLE_CARRY = ['hand', 'both_hands', 'lap', 'eye', 'worn'];
// Closed table of operations (film-independent). hands: free hands needed DURING the op beyond the hand already holding
// obj (Owner point 2: the object acted on is never counted twice). change: what the op does to the object's state.
export const OPS = {
  take:       { change: 'holder', hands: (held, need) => need, summary: 'takes it into a hand' },
  put:        { change: 'holder', hands: () => 0, summary: 'puts it down (frees the hand)' },
  give:       { change: 'holder', hands: () => 0, summary: 'hands it to another person' },
  knock:      { change: 'holder', hands: () => 0, summary: 'knocks or kicks it out of another person’s hold (to the ground)' },
  open:       { change: 'state', to: 'open', hands: () => 1, summary: 'opens it' },
  close:      { change: 'state', to: 'closed', hands: () => 1, summary: 'closes it' },
  wear:       { change: 'worn', hands: () => 1, summary: 'puts it on' },
  remove:     { change: 'unworn', hands: () => 1, summary: 'takes it off' },
  switch_on:  { change: 'state', to: 'on', hands: () => 1, summary: 'switches it on' },
  switch_off: { change: 'state', to: 'off', hands: () => 1, summary: 'switches it off' },
  // hands(held, need, op, carry): carry = how the person already holds the object acted on (counted once, Owner point 2).
  shift:      { change: 'carry', hands: (held, need, o, carry) => Math.max(0, (HANDS_OF[o?.carry_after] || 0) - (HANDS_OF[carry] || 0)), summary: 'changes how it is held' },
  use:        { change: null, hands: (held) => (held ? 0 : 1), summary: 'uses it' },
  pour:       { change: null, hands: (held) => (held ? 0 : 1), summary: 'pours from it (the vessel poured into is held by someone or stands)' },
  read:       { change: null, hands: () => 0, summary: 'reads it' },
  show:       { change: null, hands: (held) => (held ? 0 : 1), summary: 'shows it' },
  // RC3 (2026-12-03): common hand actions that were "other" only because the table lacked them.
  touch:      { change: null, hands: (held) => (held ? 0 : 1), summary: 'touches, presses, pats, smooths, wipes or rubs it (no change to it)' },
  turn:       { change: null, hands: (held) => (held ? 0 : 1), summary: 'turns it in place (face down, toward someone, to the wall)' },
  fold:       { change: null, hands: (held, need, o, carry) => Math.max(0, 2 - (HANDS_OF[carry] || 0)), summary: 'folds or unfolds it (paper, cloth): two hands' },
  tear:       { change: 'state', to: 'torn', hands: (held, need, o, carry) => Math.max(0, 2 - (HANDS_OF[carry] || 0)), summary: 'tears it (two hands); the prop has a "torn" state' },
  lift:       { change: null, hands: (held, need, o, carry) => Math.max(0, 2 - (HANDS_OF[carry] || 0)), summary: 'lifts something heavy without carrying it off (two hands; two people: one op each, with)' },
  // Not modelled: counted as one hand (both: true = two), reported as a NOTE, never blocking.
  other:      { change: null, hands: (held, need, o, carry) => Math.max(0, (o?.both ? 2 : 1) - (HANDS_OF[carry] || 0)), summary: 'anything else (note what it is): one hand, both: true for two' },
};
export const OP_SECONDS = 0.8; // one atomic hand action (perfcheck FEAS.handling)
// Time and hands of one op depend on the object (G5 repair, Owner 2026-12-02: two gloves are not one 0.8 s action).
// Reference spec prop `handling: { <op>: { s, hands } }` overrides the defaults (gloves: wear { s: 3, hands: 2 };
// a wristwatch: remove { hands: 2 }). An object first taken out of the person's pocket or bag costs one more action.
const FROM_STORE_OPS = new Set(['wear', 'shift', 'use', 'show', 'put', 'give', 'pour', 'read']);
export function opCost(o, contract, spec) {
  const ov = (spec?.props || []).find((q) => q.id === o?.obj)?.handling?.[o?.op] || {};
  const before = chainState(contract, spec, o.obj, o.beat)?.before;
  // Already taken out by an earlier op of the same beat ("takes out his phone; a notice lights it"): no second take-out.
  const beatOps = (contract?.handling || []).find((h) => h.beat === o.beat)?.ops; const k = Array.isArray(beatOps) ? beatOps.findIndex((q) => q.id === o.id) : -1;
  const outBefore = k > 0 && beatOps.slice(0, k).some((q) => q.obj === o.obj && q.who === o.who && ['shift', 'take'].includes(q.op));
  const fromStore = !outBefore && !!before && before.holder === o.who && ['pocket', 'bag'].includes(before.carry) && FROM_STORE_OPS.has(o.op) && !(o.op === 'shift' && ['hand', 'both_hands'].includes(o.carry_after));
  return { s: +((Number(ov.s) > 0 ? Number(ov.s) : OP_SECONDS) + (fromStore ? OP_SECONDS : 0)).toFixed(2), hands: Number.isInteger(ov.hands) ? ov.hands : null, fromStore };
}
const OP_FIELDS = new Set(['id', 'op', 'who', 'obj', 'to', 'from', 'carry_after', 'with', 'note', 'both', 'during_move', 'cause']);
const PLACE_FIELDS = new Set(['id', 'location', 'beats', 'present', 'desc', 'light', 'ambience', 'when', 'look']);
// A beat the script opens as another time (FLASHBACK, a MEMORY, a DREAM, a VISION ...): its opening capitals name it.
// It plays in a place with "when" (which time) and "look" (the visible sign that tells the audience), never as now.
const TIME_SHIFT_RE = /\b(FLASH-?BACKS?|FLASH-?FORWARDS?|MEMORY|MEMORIES|DREAMS?|VISIONS?|FANTASY|IMAGINED|IMAGINES)\b/;
// Words the script puts on screen for the audience (AUDIENCE CAPTION, ON SCREEN, SUPER, TITLE CARD, CHYRON), with the
// words themselves: quoted, or the capitals after the marker. A SUBTITLE direction is the editor's, never a display
// (Owner 2026-12-08: captions and on-screen text are made in the video; subtitles are not in the prompt).
// The marker may name its surface in brackets before the colon: "ON SCREEN (the receipt): …" (2026-12-10).
const SCREEN_TEXT_RE = /\b(AUDIENCE CAPTION|CAPTION|ON[ -]SCREEN(?: TEXT)?|TEXT ON SCREEN|SUPER|TITLE CARD|CHYRON)(?:\s*\([^)]*\))?\s*:\s*/;
export function screenTextBeats(scene) {
  return (scene?.beats || []).filter((b) => b.kind === 'action').flatMap((b) => {
    const t = String(b.text || ''); const m = t.match(SCREEN_TEXT_RE); if (!m) return [];
    const rest = t.slice(m.index + m[0].length); const q = rest.match(/^["“]([^"”]+)["”]/);
    const words = (q ? q[1] : (rest.match(/^[^a-z]*?(?=\s+[A-Z][a-z]|$)/) || [''])[0]).trim().replace(/[.,;:]+$/, '');
    return words ? [{ n: b.n, kind: m[1], text: words }] : [];
  });
}
const screenNorm = (s) => String(s || '').toLowerCase().replace(/["“”']/g, '').replace(/[—–]/g, '-').replace(/\s+/g, ' ').trim();
export function timeShiftBeats(scene) {
  return (scene?.beats || []).filter((b) => b.kind === 'action').filter((b) => { const head = String(b.text || '').match(/^[^a-z]*?(?=\s*(—|–|:|\.|$))/); return head && TIME_SHIFT_RE.test(head[0]); }).map((b) => b.n);
}
const SEEN_FIELDS = new Set(['id', 'name', 'role', 'seen', 'identity_ref', 'basis', 'decided_by', 'owner_quote']);
export const MONTAGE_RE = /\b(MONTAGE|VARIOUS LOCATIONS)\b/i;
export const LOCATIVE = /^(on|onto|at|by|beside|near|in|inside|against|under|behind|before|outside|atop|over|above|below|across|along|between|next to|in front of)\b/i; // = compile.mjs:255 (tests check)

const isChar = (h) => typeof h === 'string' && h.startsWith('CHAR-');
const wordsOf = (s) => String(s || '').toLowerCase().match(/[a-z0-9]+/g) || [];
const beatText = (scene, n) => { const b = (scene.beats || []).find((x) => x.n === n); return b ? [b.parenthetical, b.text].filter(Boolean).join(' ') : ''; };
const verbatimIn = (q, t) => !!q && norm(t).includes(norm(q));
export const seenChars = (c) => (c?.characters || []).filter((x) => x && x.seen);
export const opsOf = (c) => (Array.isArray(c?.handling) ? c.handling : []).flatMap((h) => (Array.isArray(h?.ops) ? h.ops.map((o) => ({ ...o, beat: h.beat })) : []));
// Words a prop is called by in this film's data: its label minus the article, its head noun, its aliases.
export function namesOfProp(p) {
  const label = String(p?.label || '').toLowerCase().replace(/^(the|a|an|his|her|their)\s+/, '').trim();
  const head = wordsOf(label).slice(-1)[0];
  return [...new Set([label, head, ...(Array.isArray(p?.aliases) ? p.aliases.map((a) => String(a).toLowerCase()) : [])].filter(Boolean))];
}

// State of one object just before and just after beat n, read from its prop_states chain (same edges as the fold:
// a change at an entry's first beat, or at its last beat through to / to_state / to_carry).
export function chainState(c, spec, obj, n) {
  const chain = (c.prop_states || []).filter((s) => s.prop === obj && Array.isArray(s.beats)).sort((a, b) => a.beats[0] - b.beats[0]);
  const def = (spec?.props || []).find((p) => p.id === obj)?.default_state ?? null;
  const st = (e) => ({ holder: e.holder, carry: e.carry ?? null, state: e.state ?? def, at: e.at ?? null });
  const en = (e) => { const holder = e.to || e.holder; return { holder, carry: e.to ? (e.to_carry ?? null) : (e.to_carry ?? e.carry ?? null), state: e.to_state ?? e.state ?? def, at: e.at ?? null }; };
  const i = chain.findIndex((e) => e.beats[0] <= n && e.beats[1] >= n);
  if (i < 0) return null;
  const e = chain[i];
  const before = e.beats[0] === n ? (i > 0 ? en(chain[i - 1]) : null) : st(e);
  // Within one beat an object can change twice (taken from a pocket, then dropped in a drawer): the start edge, then
  // the end edge of an entry that begins and ends at this beat. `mid` is the state between the two.
  const mid = st(e);
  const after = e.beats[1] === n ? en(e) : st(e);
  const differ = (x, y) => x && y && (x.holder !== y.holder || x.carry !== y.carry || x.state !== y.state || (x.at ?? null) !== (y.at ?? null));
  const steps = [[before, mid], [mid, after]].filter(([x, y]) => differ(x, y));
  return { before, mid, after, steps, entry: e };
}

// Validator (called by contract.mjs checkContract for scene-contract/2 when the flag is on).
export function checkObjectState(c, scene, { spec, chars, props, at, E, W }) {
  const nBeats = scene.beats.length;
  const action = scene.beats.filter((b) => b.kind === 'action').map((b) => b.n);
  const seen = new Map(seenChars(c).map((x) => [x.id, x]));
  const actors = new Set([...chars.keys()].filter((id) => !seen.has(id)));
  const specProp = (id) => (spec?.props || []).find((p) => p.id === id);

  // OS1 handling: one entry per action beat; ops ordered and uniquely named.
  if (!Array.isArray(c.handling)) E.push(issue('OS1', at('handling'), `handling: one entry per action beat (${action.join(', ') || 'none'}): {beat, ops: "none" | [{id "b<beat>-<n>", op, who, obj, …}]}`));
  const hb = new Map();
  for (const [i, h] of (Array.isArray(c.handling) ? c.handling : []).entries()) {
    const w = at(`handling[${i}]`);
    if (!Number.isInteger(h?.beat) || h.beat < 1 || h.beat > nBeats) { E.push(issue('OS1', w, `beat must be a beat of the scene (1-${nBeats})`)); continue; }
    if (hb.has(h.beat)) E.push(issue('OS1', w, `beat ${h.beat} has two handling entries: one entry per beat`));
    hb.set(h.beat, h);
    if (h.ops === 'none') continue;
    if (!Array.isArray(h.ops) || !h.ops.length) { E.push(issue('OS1', w, 'ops: "none" (declared: the beat handles no object) or a list of ops')); continue; }
    const ids = new Set();
    h.ops.forEach((o, k) => {
      const ow = at(`handling[${i}].ops[${k}]`);
      for (const f of Object.keys(o || {})) if (!OP_FIELDS.has(f)) E.push(issue('OS1', ow, `"${f}" is not a field (${[...OP_FIELDS].join(', ')})`));
      if (o?.id !== `b${h.beat}-${k + 1}`) E.push(issue('OS1', ow, `id must be "b${h.beat}-${k + 1}" (beat, then the op's place in the beat): G2 maps each op to exactly one shot by this id`));
      if (ids.has(o?.id)) E.push(issue('OS1', ow, `id ${o.id} used twice`)); ids.add(o?.id);
      if (!OPS[o?.op]) { E.push(issue('OS1', ow, `op must be one of ${Object.keys(OPS).join(', ')}`)); return; }
      const loose = o.op === 'other'; // an unmodelled op may name no person ("workers haul …") or no prop (a costume change)
      if (!(loose && !('who' in o)) && !actors.has(o.who)) E.push(issue('OS1', ow, `who: a character of this contract who is in the scene (not a distant figure): ${o.who}`));
      if (!(loose && !('obj' in o)) && !props.has(o.obj)) E.push(issue('OS1', ow, `obj: a prop of this contract: ${o.obj} is not (every object a beat handles is a prop with state)`));
      if (o.op === 'give' && (!actors.has(o.to) || o.to === o.who)) E.push(issue('OS1', ow, 'give: to = the other person (a character of this contract)'));
      if (o.op === 'shift' && !CARRY.includes(o.carry_after)) E.push(issue('OS1', ow, `shift: carry_after one of ${CARRY.join(', ')}`));
      if (o.op === 'other' && !String(o.note || '').trim()) E.push(issue('OS1', ow, 'other: note what the op is (it stays UNMODELED: never checked as PASS)'));
      if ('with' in o && !h.ops.slice(0, k).some((p) => p.id === o.with)) E.push(issue('OS1', ow, 'with: the id of an EARLIER op of this beat that happens at the same time'));
      if ('both' in o && typeof o.both !== 'boolean') E.push(issue('OS1', ow, 'both: true when the use needs both hands'));
      if ('during_move' in o && o.during_move !== true) E.push(issue('OS1', ow, 'during_move: true when the op is done while the person walks (it needs no hand that carries something)'));
      // Class B bridge op (RC3, Owner 2026-12-03): a preparation the script does not write but its own beat needs (put
      // something down to free a hand, close a lid before lifting, open a door) is played at that beat with the
      // verbatim words of the beat that need it. It adds no event, line or motive.
      if ('cause' in o && !(o.cause && ['director', 'ai'].includes(o.cause.origin) && typeof o.cause.forced_by?.quote === 'string' && verbatimIn(o.cause.forced_by.quote, beatText(scene, h.beat)))) E.push(issue('OS1', ow, `cause: {origin "director", forced_by {quote: verbatim words of beat ${h.beat} whose action needs this op}}; a bridge op is played at the beat that needs it`));
      // OS2: the op agrees with the object's prop_states chain at this beat.
      if (!props.has(o.obj) || !OPS[o.op].change) return;
      const s = chainState(c, spec, o.obj, h.beat);
      if (!s) { E.push(issue('OS2', ow, `${o.obj} has no prop_states entry at beat ${h.beat}`)); return; }
      const { before: b, after: a } = s;
      const any = (fn) => s.steps.some(([x, y]) => fn(x, y));
      if (!b && !s.steps.length) return; // the scene opens on this state: nothing before it to compare
      if ([b, s.mid, a].some((v) => v && v.holder === null)) { W.push(issue('OS2', ow, `${o.obj} is undecided at beat ${h.beat} (open decision): the op cannot be checked until the Owner decides`)); return; }
      const bad = (m) => E.push(issue('OS2', ow, `${o.op} ${o.obj} at beat ${h.beat}: ${m} (prop_states: ${JSON.stringify(b)} -> ${JSON.stringify(s.mid)} -> ${JSON.stringify(a)})`));
      const spSt = specProp(o.obj)?.states;
      const worn = (v) => v.carry === 'worn' || v.state === 'worn';
      if (o.op === 'take' && !any((x, y) => y.holder === o.who && x.holder !== o.who)) bad(`prop_states must move it to ${o.who} at this beat`);
      if (o.op === 'put' && !any((x, y) => x.holder === o.who && y.holder === 'ground')) bad(`prop_states must move it from ${o.who} to the ground at this beat`);
      if (o.op === 'give' && !any((x, y) => x.holder === o.who && y.holder === o.to)) bad(`prop_states must move it from ${o.who} to ${o.to} at this beat`);
      if (o.op === 'knock' && !any((x, y) => isChar(x.holder) && x.holder !== o.who && y.holder === 'ground')) bad('prop_states must move it from another person to the ground at this beat');
      if (o.op === 'wear' && !any((x, y) => y.holder === o.who && worn(y) && !worn(x))) bad(`prop_states must make it worn by ${o.who} at this beat`);
      if (o.op === 'remove' && !any((x, y) => worn(x) && !worn(y))) bad('prop_states must take it from worn to not worn at this beat');
      if (OPS[o.op].change === 'state') {
        if (!Array.isArray(spSt) || !spSt.includes(OPS[o.op].to)) E.push(issue('OS2', ow, `${o.op} needs references.json props ${o.obj}.states to include "${OPS[o.op].to}"`));
        else if (!any((x, y) => y.state === OPS[o.op].to && x.state !== OPS[o.op].to)) bad(`prop_states must change its state to "${OPS[o.op].to}" at this beat`);
      }
      if (o.op === 'shift' && !any((x, y) => x.holder === o.who && y.holder === o.who && y.carry === o.carry_after && x.carry !== o.carry_after)) bad(`prop_states must change carry to "${o.carry_after}" at this beat (to_carry or a new entry)`);
    });
  }
  for (const n of action) if (!hb.has(n)) E.push(issue('OS1', at('handling'), `action beat ${n} has no handling entry: list the objects it handles as ops, or "none" (a declaration, checked against the shots in G2-G4)`));

  // OS3 carry: how a person has each object.
  for (const [i, s] of (c.prop_states || []).entries()) {
    const w = at(`prop_states[${i}] ${s?.prop}`);
    if (isChar(s?.holder) && !CARRY.includes(s.carry)) E.push(issue('OS3', w, `carry: how ${s.holder} has it (${CARRY.join(' | ')})`));
    if (!isChar(s?.holder) && 'carry' in (s || {})) E.push(issue('OS3', w, 'carry is only for a person holder'));
    if (isChar(s?.to) && s.to !== s.holder && !CARRY.includes(s.to_carry)) E.push(issue('OS3', w, `to_carry: how ${s.to} has it after the transfer (${CARRY.join(' | ')})`));
    if ('to_carry' in (s || {}) && !CARRY.includes(s.to_carry)) E.push(issue('OS3', w, `to_carry one of ${CARRY.join(', ')}`));
    if (s?.state === 'worn' && isChar(s.holder) && s.carry !== 'worn') E.push(issue('OS3', w, 'state "worn" needs carry "worn"'));
  }
  // OS4 hands: no person holds more than two hands of objects at one beat (from the chains alone).
  for (let n = 1; n <= nBeats; n++) {
    const load = new Map();
    for (const pid of props.keys()) { const s = chainState(c, spec, pid, n); const x = s?.after; if (x && isChar(x.holder) && HANDS_OF[x.carry]) load.set(x.holder, [...(load.get(x.holder) || []), `${pid} (${x.carry})`]); }
    for (const [who, list] of load) { const sum = list.reduce((t, x) => t + (x.endsWith('(both_hands)') ? 2 : 1), 0); if (sum > 2) E.push(issue('OS4', at('prop_states'), `beat ${n}: ${who} holds ${list.join(', ')}: ${sum} hands. Put one away (pocket, bag, ground) at its beat with a bridge op (handling, cause {origin "director", forced_by {quote of that beat}}) and its transfer_quote`)); }
  }
  // OS5 label: every prop has a short natural name.
  for (const p of c.props || []) {
    const w = at(`props ${p.id}`);
    const n = wordsOf(p.label).length;
    if (typeof p.label !== 'string' || n < 1 || n > 6 || /[.;{}@]|\bbeats?\s+\d/i.test(p.label)) E.push(issue('OS5', w, 'label: the short name the prompt uses (1-6 words, e.g. "the copper kettle"), never id words'));
    if ('aliases' in p && (!Array.isArray(p.aliases) || p.aliases.some((a) => typeof a !== 'string' || !/^[a-z][a-z-]*$/.test(a)))) E.push(issue('OS5', w, 'aliases: single lower-case words the script also uses for it'));
  }
  // OS6 light: a switchable source the scene switches needs light_by_state for every state it takes; static light and
  // fixed sentences never describe a handled object (CS8b).
  const switched = [...new Set(opsOf(c).filter((o) => o.op === 'switch_on' || o.op === 'switch_off').map((o) => o.obj))];
  const lbs = c.location?.light_by_state;
  if (lbs !== undefined && (!Array.isArray(lbs) || lbs.some((x) => !x || typeof x.text !== 'string' || !x.text.trim() || !x.when || typeof x.when !== 'object'))) E.push(issue('OS6', at('location.light_by_state'), 'light_by_state: [{text, when: {PROP-ID: state}}]'));
  for (const [i, x] of (Array.isArray(lbs) ? lbs : []).entries()) for (const [pid, v] of Object.entries(x?.when || {})) {
    const sts = specProp(pid)?.states;
    if (!props.has(pid) || !Array.isArray(sts) || !sts.includes(v)) E.push(issue('OS6', at(`location.light_by_state[${i}]`), `when ${pid}: ${v}: a prop of this contract whose references.json states include "${v}"`));
  }
  for (const pid of switched) {
    const values = new Set();
    for (let n = 1; n <= nBeats; n++) { const s = chainState(c, spec, pid, n); if (s?.after?.state) values.add(s.after.state); if (s?.before?.state) values.add(s.before.state); }
    for (const v of values) if (!(Array.isArray(lbs) && lbs.some((x) => x?.when?.[pid] === v))) E.push(issue('OS6', at('location.light_by_state'), `${pid} is switched in this scene: light_by_state needs the light when it is "${v}" (Throughout never states a light that changes)`));
  }
  const handled = new Set([...opsOf(c).map((o) => o.obj), ...switched]);
  const statics = [['location.light', c.location?.light], ...(Array.isArray(c.fixed) ? c.fixed.map((x, i) => [`fixed[${i}]`, typeof x === 'string' ? x : null]) : [])].filter(([, t]) => typeof t === 'string');
  for (const pid of handled) {
    const p = props.get(pid); if (!p) continue;
    const [label, head, ...al] = namesOfProp(p);
    for (const [where, t] of statics) {
      const tw = ` ${wordsOf(t).join(' ')} `;
      if (label && tw.includes(` ${wordsOf(label).join(' ')} `)) E.push(issue('CS8b', at(where), `"${t.slice(0, 70)}…" describes ${pid} ("${label}"), which a beat handles: a sentence printed for the whole scene cannot hold its state`));
      else if ([head, ...al].some((x) => x && tw.includes(` ${x} `))) W.push(issue('CS8b', at(where), `"${t.slice(0, 70)}…" may describe ${pid} ("${head}"), which a beat handles: check that it is scenery, not that object`));
    }
  }
  // OS7 places: a montage heading needs one place per stretch of beats.
  const montage = MONTAGE_RE.test(scene.heading || '');
  if (montage && !Array.isArray(c.places)) E.push(issue('OS7', at('places'), 'a montage heading needs places: [{id, location, beats:[a,b], present?}] covering every beat'));
  if ('places' in c) {
    if (!Array.isArray(c.places) || !c.places.length) E.push(issue('OS7', at('places'), 'places: a non-empty list'));
    const cover = new Array(nBeats + 1).fill(0); const pids = new Set();
    for (const [i, pl] of (Array.isArray(c.places) ? c.places : []).entries()) {
      const w = at(`places[${i}]`);
      for (const f of Object.keys(pl || {})) if (!PLACE_FIELDS.has(f)) E.push(issue('OS7', w, `"${f}" is not a field (${[...PLACE_FIELDS].join(', ')})`));
      if (!/^[a-z0-9][a-z0-9-]*$/.test(pl?.id || '') || pids.has(pl.id)) E.push(issue('OS7', w, 'id: unique lower-case words joined by "-"')); pids.add(pl?.id);
      if (!(spec?.locations || []).some((l) => l.id === pl?.location)) E.push(issue('OS7', w, `location: a location id of references.json (${pl?.location})`));
      const [a, b] = Array.isArray(pl?.beats) ? pl.beats : [];
      if (!(Number.isInteger(a) && Number.isInteger(b) && a >= 1 && b >= a && b <= nBeats)) E.push(issue('OS7', w, `beats [a, b] within 1-${nBeats}`));
      else for (let n = a; n <= b; n++) cover[n]++;
      for (const who of pl?.present || []) if (!actors.has(who)) E.push(issue('OS7', w, `present: ${who} is not a character of this contract in the scene`));
      if ('light' in pl && !String(pl.light || '').trim()) E.push(issue('OS7', w, 'light: one prompt clause, the light of this place'));
      if ('ambience' in pl && !(Array.isArray(pl.ambience) && pl.ambience.length && pl.ambience.every((x) => typeof x === 'string' && x.trim()))) E.push(issue('OS7', w, 'ambience: a list of sounds of this place'));
      if ('when' in pl && !String(pl.when || '').trim()) E.push(issue('OS7', w, 'when: which other time this is ("her previous life, 2029"), or leave it out for now'));
      if ('when' in pl && !String(pl.look || '').trim()) E.push(issue('OS7', w, 'look: the visible sign that tells the audience this is another time (light, colour, image texture, a detail): the pipeline picks it, one prompt clause'));
      if ('look' in pl && !('when' in pl)) E.push(issue('OS7', w, 'look belongs to a place with when'));
    }
    for (let n = 1; n <= nBeats; n++) if (montage && cover[n] !== 1) E.push(issue('OS7', at('places'), `beat ${n} is in ${cover[n]} places: each beat of a montage is in exactly one`));
  }
  // Another time (the script says so): its beats play in a place with "when", so the prompt marks them.
  for (const n of timeShiftBeats(scene)) {
    const inWhen = (Array.isArray(c.places) ? c.places : []).some((pl) => pl?.when && Array.isArray(pl.beats) && pl.beats[0] <= n && pl.beats[1] >= n);
    if (!inWhen) E.push(issue('OS7', at('places'), `beat ${n} is another time ("${String(scene.beats.find((b) => b.n === n)?.text || '').slice(0, 50)}…"): put it in a place with "when" and "look", so the audience can tell it from now`));
  }
  // OS10 words on screen: each is a display at its own beat that shows those words exactly (content and timing).
  for (const t of screenTextBeats(scene)) {
    // The same words in the same order; how they are broken into lines (" — ", "/", one quote per line) is the layout.
    const wordsOnly = (s) => ` ${screenNorm(s).replace(/[^a-z0-9:&.,!?]+/g, ' ').replace(/\s+/g, ' ').trim()} `;
    const ok = (Array.isArray(c.displays) ? c.displays : []).some((d) => Number.isInteger(d?.beat) && d.beat <= t.n && (d.until_beat ?? d.beat) >= t.n && (screenNorm(d.shows).includes(screenNorm(t.text)) || wordsOnly(d.shows).includes(wordsOnly(t.text))));
    // The display is their one source: words on screen written again in a fixed note would be printed twice.
    for (const [i, x] of (Array.isArray(c.fixed) ? c.fixed : []).entries()) if (screenNorm(typeof x === 'string' ? x : `${x?.text || ''} ${x?.state || ''}`).includes(screenNorm(t.text))) E.push(issue('OS10', at(`fixed[${i}]`), `the words on screen "${t.text}" (beat ${t.n}) are a display, printed from there: take them out of fixed`));
    if (!ok) E.push(issue('OS10', at('displays'), `beat ${t.n} puts words on screen (${t.kind}: "${t.text}"): a display at beat ${t.n} whose shows has these words exactly: a caption laid over the picture ({id, caption: true, beat, shows, quote}) for words told to the audience, or the surface the script names for words in the story's world`));
  }
  // OS8 seen: a person seen only from far away, with the decision that no identity reference is needed.
  for (const [id, ch] of seen) {
    const w = at(`characters ${id}`);
    for (const f of Object.keys(ch)) if (!SEEN_FIELDS.has(f)) E.push(issue('OS8', w, `"${f}" is not a field of a seen character (${[...SEEN_FIELDS].join(', ')})`));
    if (ch.seen !== 'distant') E.push(issue('OS8', w, 'seen: "distant" (a figure too far away to read a face)'));
    if (!['not_required', 'required'].includes(ch.identity_ref)) E.push(issue('OS8', w, 'identity_ref: "not_required" (the decision that no face reference is used) or "required"'));
    if (!ch.basis || !Number.isInteger(ch.basis.beat) || !verbatimIn(ch.basis.quote, beatText(scene, ch.basis.beat))) E.push(issue('OS8', w, 'basis: {beat, quote}: the verbatim words of that beat that put the person far away'));
    if (!['director', 'owner'].includes(ch.decided_by)) E.push(issue('OS8', w, 'decided_by: "director" (the script itself puts the person far away) or "owner"'));
    if (ch.decided_by === 'owner' && !String(ch.owner_quote || '').trim()) E.push(issue('OS8', w, 'decided_by "owner" needs owner_quote (the Owner\'s own words)'));
    const placed = [...(c.initial || []), ...(c.state_events || [])].some((e) => e?.who === id);
    if (placed) E.push(issue('OS8', w, `${id} is seen only from far away: no initial or state event places them in the room`));
    if (scene.beats.some((b) => b.kind === 'line' && b.speaker === id && !b.channel)) W.push(issue('OS8', w, `${id} speaks in this scene while seen only from far away: check the line's channel`));
  }
  // OS9 displays[].prop
  for (const [i, d] of (Array.isArray(c.displays) ? c.displays : []).entries()) if ('prop' in d && !props.has(d.prop)) E.push(issue('OS9', at(`displays[${i}]`), `prop: a prop of this contract (${d.prop})`));
  // OS11 (render 2026-12-10, the-last-key EP01-S1-D): a place phrase of the scene's location (an anchor desc, a
  // sentence of its plan) that already says what this scene changes at a later beat ("by the wall with the four empty
  // screw holes" while the plate hangs there until beat 24) is printed in every clip before that beat and drawn on
  // the board: the video plays the change early. Measured on the script's own words: each sentence of the quote of a
  // prop state that begins after beat 1; 3 or more of its content words, and 60% of them, in one place phrase.
  const loc = (spec?.locations || []).find((l) => l.id === c.location?.id);
  if (loc) {
    const words = (t) => [...new Set(norm(String(t || '')).toLowerCase().replace(/[^a-z' ]+/g, ' ').split(/\s+/).map((w) => w.replace(/'s$|'$/, '')).filter((w) => w.length >= 4 && !OS11_STOP.has(w)))];
    const phrases = [...(loc.anchors || []).filter((a) => a?.desc).map((a) => [`anchor ${a.id}`, a.desc]), ...String(loc.plan || '').split(/(?<=[.;:])\s+/).map((t, k) => [`plan sentence ${k + 1}`, t])];
    const told = new Set(); const states = Array.isArray(c.prop_states) ? c.prop_states : [];
    for (const [i, s] of states.entries()) {
      if (!Array.isArray(s?.beats) || !(s.beats[0] > 1) || !s.quote) continue;
      // Words of the state before (its `where`) are not the change: "takes the card from the usher's table" brings
      // nothing the cards "on the usher's table" did not show before. (The anchor desc is what is checked, so it is
      // never taken as the state before.)
      const prior = states.find((p) => p?.prop === s.prop && Array.isArray(p.beats) && p.beats[1] === s.beats[0] - 1);
      const was = new Set(words(prior?.where || ''));
      for (const q of String(s.quote).split(/(?<=[.!?])\s+/)) {
        const qw = words(q).filter((w) => !was.has(w)); if (qw.length < 3) continue;
        for (const [where, t] of phrases) {
          const pw = new Set(words(t)); const shared = qw.filter((w) => pw.has(w));
          if (shared.length < 3 || shared.length / qw.length < 0.6 || told.has(`${where}|${q}`)) continue;
          told.add(`${where}|${q}`);
          E.push(issue('OS11', at(`prop_states[${i}]`), `references.json ${loc.id} ${where} ("${String(t).trim().slice(0, 90)}") already says what beat ${s.beats[0]} brings ("${q.trim()}"): every clip before that beat prints it and the board draws it, so the video plays the change early. Describe the place as it is before the change (a neutral anchor name); a mark the change leaves belongs in a location state of the scenes after it`));
        }
      }
    }
  }
}
const OS11_STOP = new Set(['with', 'from', 'that', 'this', 'into', 'onto', 'where', 'there', 'then', 'them', 'they', 'their', 'over', 'have', 'been', 'still', 'each', 'very', 'just', 'only', 'some', 'what', 'when', 'were', 'will']);

// Anchor descriptions (references.json): the compiler prints desc as a place, so it is a place phrase ("at the foot
// of the table"), never a posture ("standing at …"). Invalid composition = error (Owner point 4).
export function checkSpecObjectState(spec, postures) {
  const E = []; const W = [];
  const parts = new Set(postures.filter((p) => /ing$/.test(p)));
  for (const l of spec?.locations || []) for (const [k, a] of (l.anchors || []).entries()) {
    if (!a?.desc) continue;
    const w = `${l.id}.anchors[${k}].desc`;
    const bad = wordsOf(a.desc).find((x) => parts.has(x));
    if (!LOCATIVE.test(a.desc.trim()) || bad) E.push(issue('RF12b', w, `"${a.desc}": a place phrase that starts with a place word (at, by, in, …)${bad ? ` and holds no posture word ("${bad}")` : ''}: the compiler prints it after "stands", "sits", …`));
  }
  return { errors: E, warnings: W };
}

// What the handling declarations say, for the run note and the reports. Declared is never verified (Owner point 2).
export function handlingSummary(c, scene) {
  const action = scene.beats.filter((b) => b.kind === 'action').map((b) => b.n);
  const byBeat = new Map((Array.isArray(c?.handling) ? c.handling : []).map((h) => [h.beat, h]));
  const beats = action.map((n) => { const h = byBeat.get(n); return { beat: n, status: !h ? 'MISSING' : h.ops === 'none' ? 'DECLARED_NONE' : 'DECLARED_OPS', ops: Array.isArray(h?.ops) ? h.ops.map((o) => ({ id: o.id, op: o.op, status: o.op === 'other' ? 'UNMODELED' : 'DECLARED_UNVERIFIED' })) : [] }; });
  const ops = beats.flatMap((b) => b.ops);
  return { beats, counts: { action_beats: action.length, none: beats.filter((b) => b.status === 'DECLARED_NONE').length, missing: beats.filter((b) => b.status === 'MISSING').length, ops: ops.length, unmodeled: ops.filter((o) => o.status === 'UNMODELED').length, simultaneous: opsOf(c).filter((o) => o.with).length, transfers: opsOf(c).filter((o) => o.op === 'give').length } };
}

// The brief section for a contract when the flag is on.
export function objectStateBrief(scene, v1 = false) {
  const action = scene.beats.filter((b) => b.kind === 'action').map((b) => b.n);
  const montage = MONTAGE_RE.test(scene.heading || '');
  return `
## Object state (film.json "object_state": "v1")
- \`handling\` [{beat, ops}] for EVERY action beat (${action.join(', ') || 'none'}): ops = "none" (you declare the beat handles no object; this is a declaration, checked against the shots later, never proof) or a list in the order they happen: {id "b<beat>-<n>" (n = 1, 2, … in order), op, who, obj, to?, from?, carry_after?, with?, both?, note?}.
  op: ${Object.keys(OPS).join(' | ')}. A held object that is put down is \`put\` (the same hand, no extra hand); handing it to another person is \`give\` with \`to\`; changing how it is held is \`shift\` with \`carry_after\`; two ops at the same moment: the second has \`with\` = the first's id; anything else is \`other\` with a note (counted as one hand, \`both: true\` for two).
  A preparation the script does not write but the beat needs to be possible (put the cup down before lifting the box, close the lid, open the door, free a hand to take what is handed over) is a bridge op at that same beat, before the op it serves: \`cause\` {origin "director", forced_by {quote: the verbatim words of this beat that need it}} (with its prop_states change). Never a new event, line or motive; never earlier than its beat.
  Every object an action beat handles (a coat picked up, glasses poured, a lamp switched off, gloves pulled on) is a prop with prop_states; scenery nobody touches stays in \`fixed\`.
- \`prop_states[].carry\` when the holder is a person: ${CARRY.join(' | ')}; \`to_carry\` when \`to\` is a person. A switch, open or close needs the prop's \`states\` in references.json and a \`state\`/\`to_state\` change at that beat.
- \`props[].label\`: the short name the prompt uses ("the copper kettle"); \`aliases\` (optional): other single words the script uses for it.
- \`location.light\` holds only light that never changes in the scene; a light that a beat switches is a prop with states, and \`location.light_by_state\` [{text, when: {PROP-ID: state}}] gives the light for each state. \`fixed\` and \`location.light\` never describe a handled object.
${montage ? '- This is a MONTAGE: `places` [{id, location (a references.json location), beats:[a,b], present?: [ids], desc?}], every beat in exactly one place.\n' : ''}${timeShiftBeats(scene).length ? `- Beats ${timeShiftBeats(scene).join(', ')} are another time (the script marks them): \`places\` [{id, location, beats:[a,b], present?, desc?, light?, when (which time), look (the visible sign that tells the audience it is not now: light, colour, texture or a detail; the same look for the same time across the film)}]; the present is a place without when. Every shot then names its place.\n` : ''}- A person seen only far away (through a window, down a street): \`characters\` entry {id, name, seen: "distant", identity_ref: "not_required" | "required", basis: {beat, quote (verbatim words that put them far away)}, decided_by: "director" | "owner" (+ owner_quote)}; no initial or state events for them.
${screenTextBeats(scene).length ? `- Words on screen (the video shows them; they are not subtitles): ${screenTextBeats(scene).map((t) => `beat ${t.n} "${t.text}"`).join('; ')}. Each is a display at that beat whose \`shows\` has the words exactly. Words told to the audience (a date, a place, "PREVIOUS LIFE") are a caption laid over the picture: {id, caption: true, beat, shows (the words in quotes and how they look: size, colour, where on the frame), quote}, no surface. Words a person in the story sees (a phone, a sign, a notice in the air) are a display on that surface.\n` : ''}- \`displays[].prop\`: the prop that the screen, page or photo is (its holder is then the display's owner). \`surface\` is the thing that carries the content ("her phone", "the page", "the air before his eyes"), never the content itself; \`shows\` is only the content (the words in quotes, the picture), because the prompt prints "<surface> shows <shows>".
${v1 ? `- Prompt V1: \`props[].desc\` says what the object is, never where it is or what it stands on (the ledger places it, once). A display on a designed carrier (a references.json prop for a recurring notice or interface) names it in \`carrier\` (its image only; it is no object of the scene: no prop_states); its \`shows\` puts the words on short lines in quotes, split where the script splits them (" — ").
` : ''}`;
}

// ---- C3 G2: Rhythm Map and Shot Plan (film.json "object_state": "v1") -------------------------------------------------
const textOfShot = (s) => [s.framing, s.action, s.performance, ...(Array.isArray(s.acting) ? s.acting.map((a) => [a.perceives, a.instinct, a.then, a.end].join(' ')) : [])].filter(Boolean).join(' ');
const hasPhrase = (text, phrase) => { const t = ` ${wordsOf(text).join(' ')} `; const p = wordsOf(phrase).join(' '); return !!p && t.includes(` ${p} `); };

// Rhythm: enough time for the declared ops of each script beat; Story Clarity evidence names what it is (ref).
export function checkRhythmObjectState(rhythm, { seg, contract, spec = null }) {
  const E = []; const W = [];
  const at = (w) => `segments/${seg.segment}/rhythm.json${w ? ' ' + w : ''}`;
  const ops = opsOf(contract).filter((o) => o.beat >= seg.beats[0] && o.beat <= seg.beats[1]);
  const byBeat = new Map(); for (const o of ops) byBeat.set(o.beat, [...(byBeat.get(o.beat) || []), o]);
  for (const [n, list] of byBeat) {
    const rbs = (rhythm.beats || []).filter((b) => (b.source_beats || []).includes(n));
    if (!rbs.length) { E.push(issue('RM-OS1', at('beats'), `script beat ${n} has ${list.length} handling op(s) (${list.map((o) => o.id).join(', ')}) but no rhythm beat carries it`)); continue; }
    const have = rbs.reduce((t, b) => t + (Number(b.est_s) || 0), 0); const need = +list.filter((o) => !o.with).reduce((s, o) => s + opCost({ ...o, beat: n }, contract, spec).s, 0).toFixed(2);
    if (have + 1e-9 < need) E.push(issue('RM-OS1', at(rbs.map((b) => b.id).join(',')), `script beat ${n} plays ${list.length} op(s) one after another (${list.map((o) => `${o.id} ${o.op}`).join(', ')}): at least ${need} s of hand work, the rhythm gives ${have} s. Lengthen or split the beat; never squeeze ops`));
  }
  if (Array.isArray(rhythm.clarity)) {
    const ids = new Set([...(contract.displays || []).map((d) => d.id), ...(contract.props || []).map((p) => p.id)]);
    rhythm.clarity.forEach((t, i) => {
      if (!t?.evidence) return;
      if (!('ref' in t.evidence)) E.push(issue('CL-OS1', at(`clarity[${i}].evidence`), 'ref: the display or prop id the evidence is (the shot must show it face-on and sharp), or null when it is heard, not seen'));
      else if (t.evidence.ref !== null && !ids.has(t.evidence.ref)) E.push(issue('CL-OS1', at(`clarity[${i}].evidence.ref`), `${t.evidence.ref} is not a display or prop of this contract`));
    });
  }
  return { errors: E, warnings: W };
}

// Shot Plan: every declared op of the segment is played by exactly one shot (by id); a shot shows what it handles, with
// the ledger's holder and carry; montage shots say their place; a distant figure is only "distant". Word checks of the
// free text are warnings (REVIEW), never errors (Owner: words are a secondary layer).
// Sound words of the script's action beats and parentheticals in a segment: the support list SP-OS6 checks the plan
// against (the words come from the page; what is heard is decided in the plan).
const SOUND_RE = /\b(music|songs?|sings?|singing|sang|sung|hums?|humming|laugh(?:s|ing|ter)?|giggl\w*|applause|applaud\w*|cheer(?:s|ing)?|ringing|ringtone|alarms?|sirens?|bells?|chimes?|knock(?:s|ing)?|gunshots?|screams?|screaming|shrieks?|sobs?|sobbing|horns?|honks?|thunder\w*|radio|whistl\w*|beeps?|beeping|shatter\w*)\b/gi;
const SOUND_VOCAL = /^(sings?|singing|sang|sung|hums?|humming|laugh\w*|giggl\w*|cheer\w*|screams?|screaming|shrieks?|sobs?|sobbing|whistl\w*)$/i;
const stemOf = (w) => String(w).toLowerCase().replace(/(ing|ter|s|es)$/, '').replace(/^(sang|sung)$/, 'sing').slice(0, Math.max(4, Math.min(5, String(w).length - 1)));
export function scriptSounds(scene, seg) {
  return (scene?.beats || []).filter((b) => b.n >= seg.beats[0] && b.n <= seg.beats[1]).flatMap((b) => {
    const text = b.kind === 'line' ? String(b.parenthetical || '') : String(b.text || '');
    const words = [...new Set((text.match(SOUND_RE) || []).map((w) => w.toLowerCase()))];
    return words.length ? [{ n: b.n, text, words }] : [];
  });
}
export function checkPlanObjectState(plan, { seg, slice, expected, contract, rhythm, scene = null }) {
  const E = []; const W = [];
  const shots = plan?.shots || [];
  const at = (w) => `segments/${seg.segment}/shots.json${w ? ' ' + w : ''}`;
  const ops = (slice?.handling || []);
  const opIds = new Map(ops.map((o) => [o.id, o]));
  const srcOf = new Map((rhythm?.beats || []).map((b) => [b.id, b.source_beats || []]));
  const shotSrc = shots.map((s) => new Set((s.beats || []).flatMap((b) => srcOf.get(b.id) || [])));
  const where = new Map();
  shots.forEach((s, k) => {
    const w = (f) => at(`shots[${k}]${f ? '.' + f : ''}`);
    if ('handling' in s && !Array.isArray(s.handling)) { E.push(issue('SP-OS1', w('handling'), 'handling: the op ids this shot plays (["b3-1", ...]), [] when none')); return; }
    for (const id of s.handling || []) {
      const o = opIds.get(id);
      if (!o) { E.push(issue('SP-OS1', w('handling'), `${id} is not a handling op of ${seg.segment} (${[...opIds.keys()].join(', ') || 'none'})`)); continue; }
      if (where.has(id)) E.push(issue('SP-OS1', w('handling'), `${id} is played twice (shots ${where.get(id) + 1} and ${k + 1}): one op, one shot`));
      where.set(id, k);
      if (!shotSrc[k].has(o.beat)) E.push(issue('SP-OS1', w('handling'), `${id} belongs to script beat ${o.beat}, which this shot's rhythm beats do not carry`));
      if (o.obj && !(s.props || []).some((p) => p.id === o.obj)) E.push(issue('SP-OS2', w('props'), `${id} (${o.op}) handles ${o.obj}: list it in props with its holder and carry`));
    }
  });
  for (const id of opIds.keys()) if (!where.has(id)) E.push(issue('SP-OS1', at('shots'), `handling op ${id} (${opIds.get(id).op} ${opIds.get(id).obj}) is played by no shot: put its id in the shot that shows it`));
  // Holder and carry against the ledger at the shot (before or after it).
  shots.forEach((s, k) => {
    const x = expected?.shots?.[k]; if (!x) return;
    for (const p of s.props || []) {
      const b = x.before?.props?.[p.id]; const a = x.after?.props?.[p.id]; if (!b && !a) continue;
      const cands = [b, a].filter(Boolean).filter((v) => !p.holder || v.holder === p.holder);
      if (!cands.length) continue; // a holder the ledger does not have here is B5's finding (lint), not a carry question
      if (cands.some((v) => isChar(v.holder))) {
        if (!CARRY.includes(p.carry)) E.push(issue('SP-OS2', at(`shots[${k}].props ${p.id}`), `carry: how ${p.holder || cands[0].holder} has it in this shot (the ledger: ${[...new Set(cands.map((v) => v.carry).filter(Boolean))].join(' -> ') || '?'})`));
        // A ledger that does not know how it is held (carried over a time gap) leaves the carry to the shot.
        else if (cands.some((v) => v.carry) && !cands.some((v) => v.carry === p.carry)) E.push(issue('SP-OS2', at(`shots[${k}].props ${p.id}`), `carry "${p.carry}" but the ledger has ${[...new Set(cands.map((v) => v.carry))].join(' -> ')} at this shot`));
      } else if (p.carry) E.push(issue('SP-OS2', at(`shots[${k}].props ${p.id}`), `carry only for an object a person holds (the ledger has ${cands.map((v) => v.holder).join(' -> ') || p.holder})`));
    }
  });
  // Montage: every shot names its place; the place covers the shot's beats.
  if (Array.isArray(contract.places)) shots.forEach((s, k) => {
    const pl = contract.places.find((x) => x.id === s.place);
    if (!pl) E.push(issue('SP-OS3', at(`shots[${k}].place`), `place: one of ${contract.places.map((x) => x.id).join(', ')} (a montage shot says where it is)`));
    else if ([...shotSrc[k]].some((n) => n < pl.beats[0] || n > pl.beats[1])) E.push(issue('SP-OS3', at(`shots[${k}].place`), `place ${pl.id} holds beats ${pl.beats[0]}-${pl.beats[1]}; this shot carries ${[...shotSrc[k]].join(', ')}`));
  });
  // Distant figures: only as visible_entities read "distant"; nobody else is "distant".
  const distant = new Set(seenChars(contract).map((x) => x.id));
  shots.forEach((s, k) => {
    for (const c of s.cast || []) if (distant.has(c.who)) E.push(issue('SP-OS4', at(`shots[${k}].cast`), `${c.who} is seen only far away: visible_entities {who, read: "distant"}, not cast`));
    for (const v of s.visible_entities || []) if ((v.read === 'distant') !== distant.has(v.who)) E.push(issue('SP-OS4', at(`shots[${k}].visible_entities`), distant.has(v.who) ? `${v.who} is seen only far away: read "distant"` : `${v.who} is not a distant figure of this contract: read "present" or "offscreen"`));
  });
  // Words (secondary, REVIEW): a registered object named in the shot's words but not in its props.
  shots.forEach((s, k) => {
    const text = textOfShot(s);
    for (const p of contract.props || []) {
      if ((s.props || []).some((x) => x.id === p.id)) continue;
      const n = namesOfProp(p).find((x) => hasPhrase(text, x));
      if (n) W.push(issue('SP-OS5', at(`shots[${k}]`), `the words name "${n}" (${p.id}) but props does not list it: list it with holder and carry, or reword (REVIEW)`));
    }
  });
  // SP-OS6 sounds the script names in these beats (music, a laugh into a mic, a bell): each is heard in the plan (audio
  // source or ambience, or the words of the shot that plays its beat), or declared not heard here with a reason. A
  // sound made by a person who has no line here is a source with "who": otherwise the prompt closes that mouth.
  const notHeard = Array.isArray(plan?.audio?.not_heard) ? plan.audio.not_heard : [];
  if (plan?.audio && 'not_heard' in plan.audio && !(Array.isArray(plan.audio.not_heard) && plan.audio.not_heard.every((x) => Number.isInteger(x?.beat) && String(x?.why || '').trim()))) E.push(issue('SP-OS6', at('audio.not_heard'), 'not_heard: [{beat, why}]: a sound word of that beat that is not heard in this scene (a figure of speech, a sound before the scene)'));
  if (scene) {
    const srcs = Array.isArray(plan?.audio?.source) ? plan.audio.source : [];
    const amb = [].concat(plan?.audio?.ambience || []).join(' ');
    const speakers = new Set((seg.lines || []).filter((l) => !l.channel).map((l) => l.speaker));
    const people = (contract?.characters || []).map((c) => ({ id: c.id, first: callName(c.name, c.id) })).filter((p) => p.first && !/^(the|a|an)$/i.test(p.first));
    // What a screen, page or photo of this beat shows is seen, not heard (a photo of someone laughing).
    const shown = (n) => (contract?.displays || []).filter((d) => Number.isInteger(d?.beat) && d.beat <= n && (d.until_beat ?? d.beat) >= n).map((d) => `${d.quote || ''} ${d.shows || ''}`).join(' ');
    for (const s of scriptSounds(scene, seg)) {
      if (notHeard.some((x) => x.beat === s.n)) continue;
      const shotText = shots.filter((_, k) => shotSrc[k].has(s.n)).map((x) => textOfShot(x)).join(' ');
      const seen = shown(s.n);
      for (const word of s.words) {
        if (new RegExp(`\\b${word}\\b`, 'i').test(seen)) continue;
        const st = stemOf(word); const has = (t) => new RegExp(`\\b${st}`, 'i').test(t);
        // The maker is the person the words name right before the sound ("Mara laughs", "Mara softly hums"), not
        // anyone the beat names ("Laughter follows Angela out": others laugh).
        const maker = SOUND_VOCAL.test(word) ? people.find((p) => !speakers.has(p.id) && new RegExp(`\\b${p.first}\\b(?:\\s+[a-z]+){0,2}\\s+${word}\\b`, 'i').test(s.text)) : null;
        if (maker) { if (!srcs.some((x) => x?.who === maker.id && has(x.sound || ''))) E.push(issue('SP-OS6', at('audio.source'), `beat ${s.n} has ${maker.first} make a sound ("${word}": "${s.text.slice(0, 80)}…") but no line here: audio.source {sound, who: "${maker.id}"} so it is heard and that mouth moves, or audio.not_heard {beat: ${s.n}, why}`)); continue; }
        if (!srcs.some((x) => has(x?.sound || '')) && !has(amb) && !has(shotText)) E.push(issue('SP-OS6', at('audio'), `beat ${s.n} names a sound ("${word}": "${s.text.slice(0, 80)}…") that the plan never makes heard: audio.source (music, a voice), ambience, or the shot that plays beat ${s.n}; or audio.not_heard {beat: ${s.n}, why}`));
      }
    }
  }
  // Sound heard in the scene that is not a line (a singer, a radio, humming): the prompt lets it and that mouth through.
  if (plan?.audio && 'source' in plan.audio) {
    const src = plan.audio.source; const cast = new Set(shots.flatMap((s) => (s.cast || []).map((c) => c.who)));
    if (!Array.isArray(src) || !src.length) E.push(issue('SP-OS5', at('audio.source'), 'source: a list of {sound, who?}, or leave it out'));
    else src.forEach((x, i) => {
      for (const f of Object.keys(x || {})) if (!['sound', 'who'].includes(f)) E.push(issue('SP-OS5', at(`audio.source[${i}]`), `"${f}" is not a field (sound, who)`));
      if (typeof x?.sound !== 'string' || !x.sound.trim()) E.push(issue('SP-OS5', at(`audio.source[${i}]`), 'sound: what is heard, a few words ("her live singing at the microphone", "a radio playing an old song")'));
      if ('who' in x && !cast.has(x.who)) E.push(issue('SP-OS5', at(`audio.source[${i}].who`), `${x.who} makes this sound but is in no shot's cast`));
    });
  }
  return { errors: E, warnings: W };
}

export function rhythmBriefObjectState(slice) {
  const ops = slice?.handling || [];
  return ['', '## Object state (film.json "object_state": "v1")',
    `- Handling ops of these beats (the contract's declarations): ${ops.length ? ops.map((o) => `${o.id} ${o.who} ${o.op} ${o.obj}${o.to ? ` -> ${o.to}` : ''}${o.with ? ` (with ${o.with})` : ''}`).join('; ') : 'none'}.`,
    `- Every op takes about ${OP_SECONDS} s of hands, one after another unless declared together: give each script beat enough est_s (RM-OS1). A beat that plays a walk and several ops is split, never squeezed.`,
    '- Story Clarity evidence gives "ref": the display or prop id it is, or null when it is heard.', ''].join('\n');
}
export function shotsBriefObjectState(slice, contract, scene = null, seg = null, v1 = false) {
  const ops = slice?.handling || [];
  const L = ['', '## Object state (film.json "object_state": "v1")',
    `- "handling" on each shot: the op ids it plays. Every op of this segment in exactly one shot: ${ops.map((o) => `${o.id} (beat ${o.beat}: ${o.who} ${o.op} ${o.obj})`).join('; ') || 'none'}.`,
    `- A shot lists in "props" every object it handles or its words name, with "holder" and "carry" (${CARRY.join(' | ')}) exactly as the ledger has them at that shot.`,
    '- No "end_state": the compiler prints End from the ledger. "end_note" (optional) is light or mood only.',
    '- "display[].focus": sharp | soft. Evidence the audience must read is face-on and sharp.'];
  L.push('- "audio.source" (optional) [{sound, who?}]: music or a voice heard in the scene that is not a line (a singer, a radio, humming, a cry); "who" when a person makes it. Without it the prompt bans all music and keeps every non-speaking mouth closed.');
  const snd = scene && seg ? scriptSounds(scene, seg) : [];
  if (snd.length) L.push(`- Sounds the script names here: ${snd.map((s) => `beat ${s.n} (${s.words.join(', ')}): "${s.text.slice(0, 90)}"`).join('; ')}. Each is heard: audio.source (music, a voice through a mic, a laugh; "who" when a person without a line here makes it), ambience, or the shot that plays that beat; a word that is no sound of this scene goes in audio.not_heard [{beat, why}].`);
  if (Array.isArray(contract?.places)) L.push(`- MONTAGE: every shot has "place" (${contract.places.map((p) => `${p.id} beats ${p.beats.join('-')}`).join('; ')}).`);
  if (seenChars(contract).length) L.push(`- Seen only far away: ${seenChars(contract).map((x) => x.id).join(', ')}: visible_entities {who, read: "distant"}; never cast.`);
  // Prompt V1 (Đ7, the level under test): room for the picture to land.
  if (v1) L.push("- Room to land (prompt V1): the last line of the clip ends at least 1.5 s before the clip ends, and its shot holds after it; an action the audience must see happen (a blow, a fall, a hand-over) gets a shot long enough for the action and the first reaction, never squeezed into the clip's last two seconds. A clip that goes straight on from the one before opens on that clip's last moment (the compiler writes that sentence).");
  return [...L, ''].join('\n');
}

// ---- C3 G4: QC on the final prompt, as a gate (film.json "object_state": "v1") -------------------------------------------
// Every FAIL here is a REVIEW item that keeps its segment from render-ready until the data is fixed or the item is
// confirmed (review-confirmations.json, reason + verbatim evidence + scope). An op the schema cannot model ("other") is
// UNMODELED: never a PASS, always an item. Word checks stay in the report only (src/semcheck.mjs).
const VISIBLE_HANDS = ['hand', 'both_hands', 'lap', 'eye'];
const segAsserts = (ir, keys) => (ir?.sections || []).filter((s) => keys(s.key)).flatMap((s) => (s.sentences || []).flatMap((x) => (x.asserts || []).map((a) => ({ ...a, text: x.text }))));
export function requiredProps(snap, { seg, slice, contract, rhythm, plan, spec = null }) {
  const shown = new Set((plan?.shots || []).flatMap((s) => [...(s.cast || []).filter((c) => c.read !== 'offscreen').map((c) => c.who), ...(s.visible_entities || []).filter((v) => !['offscreen', 'distant'].includes(v.read)).map((v) => v.who)]));
  const handled = new Set((slice?.handling || []).map((o) => o.obj).filter(Boolean));
  const shownDisplays = new Set((contract?.displays || []).filter((d) => d.prop && d.beat <= seg.beats[1] && (d.until_beat ?? d.beat) >= seg.beats[0]).map((d) => d.prop));
  const evidence = new Set((rhythm?.clarity || []).map((c) => c.evidence?.ref).filter(Boolean).flatMap((r) => [r, (contract?.displays || []).find((d) => d.id === r)?.prop]).filter((r) => r && String(r).startsWith('PROP-')));
  const out = new Map();
  for (const [pid, st] of Object.entries(snap?.props || {})) {
    if (!st || st.holder === null) continue;
    // A fixture on the ground with no anchor is part of the place (its board and desc carry it): nothing to state.
    if (st.holder === 'ground' && !st.at && (spec?.props || []).find((q) => q.id === pid)?.persistence === 'fixture') continue;
    if (isChar(st.holder) && snap?.people?.[st.holder]?.presence !== 'present') continue; // comes in with its holder (a Now sentence)
    if (isChar(st.holder) && shown.has(st.holder) && snap?.people?.[st.holder]?.presence === 'present' && VISIBLE_HANDS.includes(st.carry)) out.set(pid, 'held in view');
    else if (handled.has(pid)) out.set(pid, 'handled in this segment');
    else if (shownDisplays.has(pid)) out.set(pid, 'a display that is on');
    else if (evidence.has(pid)) out.set(pid, 'Story Clarity evidence');
  }
  return out;
}
const same = (a, z) => a && z && a.holder === z.holder && (a.at ?? null) === (z.at ?? null) && (a.state ?? null) === (z.state ?? null) && (a.carry ?? null) === (z.carry ?? null);

export function gateObjectState(p, { contract, spec, scene, prevCut = null, sha = (s) => s, lean = false }) {
  const items = []; const unverified = [];
  const segId = p.seg.segment; const shots = p.plan?.shots || []; const n = shots.length;
  const add = (rule, tag, reason, evidence = [], data = {}) => items.push({ id: `${rule}-${segId}${tag ? `-${tag}` : ''}`, rule, scene: p.seg.scene, segments: [segId], reason, evidence, fingerprint: sha(JSON.stringify({ rule, segId, tag, data })).slice(0, 16), ...(rule === 'HAND_OCCUPANCY' ? { data: { who: data.who, held: data.held || [] } } : {}) });
  // Q1 (plan rev 2 §10.1, step 2): the Opening states what the segment needs at its start; End states what changed.
  const open = segAsserts(p.ir, (k) => k === 'opening' || k === 'bindings');
  const reqStart = requiredProps(p.slice?.start, { seg: p.seg, slice: p.slice, contract, rhythm: p.rhythm, plan: p.plan, spec });
  // An object offscreen when the segment starts is not in the picture: the Opening has nothing to say of it; it comes in
  // with the shot that plays its change (r040 the-last-key EP02-S1-D, a cab that drives in).
  for (const [pid, why] of reqStart) if (p.slice?.start?.props?.[pid]?.holder !== 'offscreen' && !open.some((a) => a.who === pid && a.attr === 'holder')) add('REQUIRED_NOT_STATED', pid.replace(/^PROP-/, ''), `${pid} (${why}) is ${describeState(p.slice.start.props[pid])} at the start of ${segId}, but the Opening does not say it`, [`ledger start: ${JSON.stringify(p.slice.start.props[pid])}`], { pid });
  const endA = segAsserts(p.ir, (k) => k === `shot${n}`).filter((a) => a.at === `after:${n}`);
  const reqEnd = requiredProps(p.slice?.end, { seg: p.seg, slice: p.slice, contract, rhythm: p.rhythm, plan: p.plan, spec });
  // The lean prompt (prompt V1 / cut v1) prints no End line by design: there a change is stated by the shot that
  // plays it, as a handling op or as the object's event completed in a shot (an object that comes in with its
  // holder). A change no shot plays is still an item (r040 the-last-key, 2026-12-10).
  const hOps = new Map((p.slice?.handling || []).map((o) => [o.id, o]));
  const evWho = new Map((p.slice?.events || []).map((e) => [e.event_id, e.who]));
  const played = new Set(lean ? [...shots.flatMap((s) => s.handling || []).map((id) => hOps.get(id)?.obj),
    ...(p.expected?.shots || []).flatMap((x) => x.completes || []).map((id) => evWho.get(id))].filter(Boolean) : []);
  for (const [pid] of reqEnd) {
    const a = p.slice?.start?.props?.[pid]; const z = p.slice?.end?.props?.[pid];
    if (!z || same(a, z)) continue;
    if (played.has(pid)) continue;
    const said = endA.filter((x) => x.who === pid);
    const okHolder = said.some((x) => x.attr === 'holder' && x.value === z.holder);
    const okState = !z.state || said.some((x) => x.attr === 'state' && x.value === z.state) || (a && a.state === z.state);
    const okCarry = !z.carry || said.some((x) => x.attr === 'carry' && x.value === z.carry);
    if (!(okHolder && okState && okCarry)) add('END_MISSING_CHANGE', pid.replace(/^PROP-/, ''), `${pid} changes in ${segId} (${describeState(a)} -> ${describeState(z)}), but the last shot does not state its end state`, [], { pid, z });
  }
  // The cut into this segment must have been checked against a compiled segment before it (Owner: never skipped).
  if (prevCut && prevCut.status === 'NOT_CHECKED') add('BOUNDARY_NOT_CHECKED', '', `the cut into ${segId} was not checked: ${prevCut.why}`, [], { why: prevCut.why });
  // Q2 hands, in op order; Q3 load; Q4 preparation; unmodelled ops.
  const opById = new Map((p.slice?.handling || []).map((o) => [o.id, o]));
  shots.forEach((s, k) => {
    const x = p.expected?.shots?.[k];
    const ops = (s.handling || []).map((id) => opById.get(id)).filter(Boolean);
    for (const o of ops.filter((o) => o.op === 'other')) unverified.push({ id: o.id, shot: k + 1, note: o.note });
    for (const o of ops.filter((o) => o.op === 'other')) add('UNMODELED_OP', o.id, `shot ${k + 1} plays ${o.id} (${o.note || 'other'}): not in the op table; counted as ${o.both ? 'two hands' : 'one hand'}, its state is not checked`, [], { o });
    // hands: per person, groups of simultaneous ops, the object acted on counted once (Owner point 2)
    const held = new Map(); // who -> Map(pid -> carry)
    for (const [pid, st] of Object.entries(x?.before?.props || {})) if (isChar(st?.holder) && HANDS_OF[st.carry]) { if (!held.has(st.holder)) held.set(st.holder, new Map()); held.get(st.holder).set(pid, st.carry); }
    const groups = []; for (const o of ops) { if (o.with && groups.length && groups[groups.length - 1].some((q) => q.id === o.with)) groups[groups.length - 1].push(o); else groups.push([o]); }
    for (const g of groups) {
      const byWho = new Map(); for (const o of g) if (o.who && OPS[o.op]?.hands) byWho.set(o.who, [...(byWho.get(o.who) || []), o]);
      for (const [who, list] of byWho) {
        const H = held.get(who) || new Map(); const load = [...H.values()].reduce((t, c) => t + HANDS_OF[c], 0);
        const extra = list.reduce((t, o) => { const after = chainState(contract, spec, o.obj, o.beat)?.after; const need = o.op === 'take' ? (HANDS_OF[after?.carry] || 1) : 1; const inH = H.has(o.obj); const oc = opCost(o, contract, spec); const base = oc.hands ?? OPS[o.op].hands(inH, need, o, H.get(o.obj)); return t + (o.op === 'use' && o.both && inH && H.get(o.obj) === 'hand' ? 1 : base); }, 0);
        if (load + extra > 2) add('HAND_OCCUPANCY', `S${k + 1}-${who.replace(/^CHAR-/, '')}`, `shot ${k + 1}: ${who} holds ${[...H].map(([q, c]) => `${q} (${c})`).join(', ') || 'nothing'} (${load} hand${load === 1 ? '' : 's'}) and ${list.map((o) => `${o.id} ${o.op} ${o.obj || `(${o.note || "unnamed"})`}`).join(' + ')} needs ${extra} more: more than two hands. Add the bridge op that frees a hand before it at this beat (put, give, shift to a pocket or bag; cause {origin "director", forced_by {quote}}), or move the op to its own shot`, [], { who, load, extra, ids: list.map((o) => o.id), held: [...H.keys()] });
        // RC3: the receiver of a give takes it into a hand: their load is checked too.
        for (const o of list.filter((q) => q.op === 'give' && isChar(q.to))) {
          const R = held.get(o.to) || new Map(); const rl = [...R.values()].reduce((t, c) => t + HANDS_OF[c], 0); const take = HANDS_OF[chainState(contract, spec, o.obj, o.beat)?.after?.carry] || 1;
          if (rl + take > 2) add('HAND_OCCUPANCY', `S${k + 1}-${o.to.replace(/^CHAR-/, '')}-recv`, `shot ${k + 1}: ${o.to} holds ${[...R].map(([q, c]) => `${q} (${c})`).join(', ')} (${rl} hand${rl === 1 ? '' : 's'}) and is handed ${o.obj} (${o.id}): more than two hands. Add the bridge op that frees a hand of ${o.to} first (cause {origin "director", forced_by {quote}})`, [], { who: o.to, load: rl, ids: [o.id], held: [...R.keys()] });
        }
        for (const o of list) { // the hands after each op, as the chain has them
          const cs = chainState(contract, spec, o.obj, o.beat); const a = (o.op === 'take' || o.op === 'shift' ? cs?.steps?.find(([, y]) => y.holder === who)?.[1] : null) ?? cs?.after;
          if (a && isChar(a.holder) && a.holder === who && HANDS_OF[a.carry]) H.set(o.obj, a.carry); else H.delete(o.obj);
          held.set(who, H);
        }
      }
    }
    // Time (ops, postures, walking, speech) is checked once, by perfcheck SHOT_OVERLOAD (RC6, 2026-12-03).
    for (const o of ops) {
      if (!['take', 'wear', 'use'].includes(o.op)) continue;
      const b = chainState(contract, spec, o.obj, o.beat)?.before; const box = b?.at && String(b.at).startsWith('PROP-') ? b.at : null; if (!box) continue;
      const sts = (spec?.props || []).find((q) => q.id === box)?.states || [];
      const bs = chainState(contract, spec, box, o.beat)?.before?.state;
      const opened = opsOf(contract).some((q) => q.op === 'open' && q.obj === box && (q.beat < o.beat || (q.beat === o.beat && q.id < o.id)));
      if (sts.includes('closed') && bs === 'closed' && !opened) add('MISSING_PREPARATION_ACTION', o.id, `${o.id}: ${o.who} ${o.op}s ${o.obj} from ${box}, which is closed and no op opens it before. Add an \`open\` op before it at this beat (cause {origin "director", forced_by {quote: the words that need it}})`, [], { o, box });
    }
  });
  // Light: Throughout never states a light whose source changes inside the segment.
  const thr = (p.ir?.sections || []).find((s) => s.key === 'throughout')?.sentences?.map((x) => x.text).join(' ') || '';
  for (const l of contract?.location?.light_by_state || []) for (const pid of Object.keys(l?.when || {})) {
    if (!(p.slice?.events || []).some((e) => e.kind === 'prop' && e.who === pid)) continue;
    if (thr.includes(l.text)) add('LIGHT_STATE', pid.replace(/^PROP-/, ''), `Throughout states "${l.text}", but ${pid} changes inside ${segId}`, [], { pid });
  }
  // Q5: evidence the audience must read is shown face-on and sharp in this segment.
  for (const c of p.rhythm?.clarity || []) {
    const ref = c.evidence?.ref; if (!ref) continue;
    const d = (contract?.displays || []).find((x) => x.id === ref);
    if (d) { const ok = shots.some((s) => (s.display || []).some((v) => v.id === ref && v.side === 'face' && v.focus !== 'soft')); if (!ok) add('EVIDENCE_NOT_READABLE', `T${c.turn}`, `turn ${c.turn}: evidence ${ref} (${d.surface}) is never shown face-on and sharp in ${segId}`, [], { ref }); }
    else if (String(ref).startsWith('PROP-') && !shots.some((s) => (s.props || []).some((q) => q.id === ref))) add('EVIDENCE_NOT_READABLE', `T${c.turn}`, `turn ${c.turn}: evidence ${ref} is in no shot of ${segId}`, [], { ref });
  }
  return { items, unverified };
}
const describeState = (s) => (!s ? 'absent' : s.holder === 'ground' ? `on the ground${s.at ? ` at ${s.at}` : ''}${s.state ? ` (${s.state})` : ''}` : `with ${s.holder}${s.carry ? ` (${s.carry})` : ''}${s.state ? ` (${s.state})` : ''}`);

export function objectStateQcMarkdown(rows) {
  const L = ['# OBJECT-STATE QC (G4 gate)', '', 'Every row below is a REVIEW item: its segment is not render-ready until the data is fixed or the item is confirmed in review-confirmations.json. UNMODELED ops are never PASS. Word checks (secondary) are listed separately and do not block.', ''];
  for (const r of rows) {
    L.push(`## ${r.segment}`);
    if (!r.items.length && !r.words.length) L.push('- no item');
    for (const x of r.items) L.push(`- **${x.status === 'confirmed' ? 'CONFIRMED' : 'REVIEW'}** ${x.rule} (${x.id}): ${x.reason}`);
    for (const w of r.words) L.push(`- word check (${w.status}) ${w.code}: ${w.msg}`);
    if (r.coverage) L.push(`- coverage: ${r.coverage.with_asserts}/${r.coverage.sentences} sentences carry ledger asserts; ${r.coverage.free_text} free-text sentences (${r.coverage.free_chars}/${r.coverage.chars} chars) are checked by words only`);
    L.push('');
  }
  return L.join('\n');
}
