// Scene Contract (one per scene, written by the LLM from a code-generated brief).
// This module validates it and writes the brief. It never fills anything in.
import { norm, issue } from './util.mjs';
import { chainArrivals } from './chain.mjs';
import { sceneText } from './ingest.mjs';
import { DOWN } from './premise.mjs';
import { objectStateOn, promptV1On, objectStateFlagError, checkObjectState, objectStateBrief, seenChars, opsOf } from './objstate.mjs';

export const TURN_TYPES = ['information', 'pressure', 'state_change', 'resistance', 'power_reversal', 'relationship'];
export const HOLDER_PLACES = ['ground', 'offscreen'];

const isVerbatim = (quote, text) => !!quote && norm(text).includes(norm(quote));

export function validateContract(c, scene, ctx) { return checkContract(c, scene, ctx, false); }

// Owner decisions in a scene-contract/2 (error classes, Owner 2026-11-30; README "Errors and Owner decisions").
// An open decision is the record of one class C (creative) or D (missing evidence) question. Only the Owner closes
// it (object_state films: also the pipeline by policy, see POLICY_RULES): "chosen" (one option, or the Owner's own instruction) or "rejected" (every option refused: it keeps blocking,
// nothing may use it). Either needs the Owner's own words (owner_quote, or chosen_note on decisions recorded before
// 2026-11-30): an option the AI recommends is never an approval. Optional scope fields let the code block exactly
// the segments that depend on it: who + beats [from, to]; premise [SP-… gap ids] it settles; recommended {key, why}.
export const DECISION_CLASSES = ['C', 'D'];
// I (Owner, 2026-12-03: pipeline autonomy; object_state films). The pipeline closes an open decision itself when the
// option it takes adds no event and changes no meaning ("none ..." / "no ..."): chosen_by "policy", policy {rule, why}.
// An option that adds an event or changes what the story means stays with the Owner (escalation), as do canon,
// render, images and errata. Policy rules, in order: the option that needs no new event; no invented object; the
// prop chain stays consistent; the reading the script's own words support most directly.
export const POLICY_RULES = ['no-new-event', 'no-invented-object', 'consistent-chain', 'script-reading'];
export const policyEligible = (o) => !!o && o.adds_event === false && /^(none|no)\b/i.test(String(o.changes_meaning || '').trim());
export const decided = (d, os) => !!d && d.status === 'chosen' && (d.chosen_by === 'owner' || (os && d.chosen_by === 'policy'));
function checkDecisionV2(d, { at, nBeats, chars, E, os = false }) {
  const w = at(d.id || 'open_decisions');
  if ('class' in d && !DECISION_CLASSES.includes(d.class)) E.push(issue('C6', w, 'class must be "C" (creative: the Owner chooses) or "D" (missing evidence: the Owner answers a question)'));
  if (d.chosen_by === 'policy' && d.status === 'chosen') {
    const o = (d.options || []).find((x) => x.key === d.chosen);
    if (!os) E.push(issue('C6', w, 'chosen_by "policy" is for object_state films; elsewhere only the Owner chooses'));
    else if (!policyEligible(o)) E.push(issue('C6', w, `option ${d.chosen} adds an event or changes the meaning: that choice is the Owner's (escalate: leave it open with recommended)`));
    if (!(d.policy && POLICY_RULES.includes(d.policy.rule) && String(d.policy.why || '').trim())) E.push(issue('C6', w, `policy {rule ${POLICY_RULES.join('|')}, why}`));
  } else if (['chosen', 'rejected'].includes(d.status) && !(String(d.owner_quote || d.chosen_note || '').trim())) E.push(issue('C6', w, `status "${d.status}" needs the Owner's own words in owner_quote (an AI recommendation is not an approval)`));
  if (d.status === 'rejected' && 'chosen' in d) E.push(issue('C6', w, 'a rejected decision has no chosen option; add new options and set it open again, or record what the Owner chose'));
  if ('recommended' in d && !(d.recommended && (d.options || []).some((o) => o.key === d.recommended.key) && String(d.recommended.why || '').trim())) E.push(issue('C6', w, 'recommended {key (one of the option keys), why}'));
  if ('premise' in d && !(Array.isArray(d.premise) && d.premise.length && d.premise.every((x) => typeof x === 'string' && /^SP-/.test(x)))) E.push(issue('C6', w, 'premise: the SP-… gap ids (work/SCRIPT-PREMISE.md) this decision settles'));
  if ('beats' in d && !(Array.isArray(d.beats) && d.beats.length === 2 && Number.isInteger(d.beats[0]) && Number.isInteger(d.beats[1]) && d.beats[0] >= 1 && d.beats[1] >= d.beats[0] && d.beats[1] <= nBeats)) E.push(issue('C6', w, `beats [from, to]: the beats (1-${nBeats}) whose staging depends on the answer`));
  if ('who' in d && ![].concat(d.who).every((x) => chars.has(x))) E.push(issue('C6', w, 'who: the character id(s) whose state depends on the answer'));
}
// Continuity V1.1 (film.json "continuity": "v1.1"): scene-contract/2 keeps every scene-contract/1 check
// except staging (C4), and records state changes as atomic state_events (checkStateEvents below).
export function validateContractV2(c, scene, ctx) { return checkContract(c, scene, ctx, true); }

function checkContract(c, scene, { assetExists, spec = null, script = null, objectState = false }, v2) {
  const E = []; const W = [];
  const at = (w) => `contracts/${scene.key}.json${w ? ' ' + w : ''}`;
  const text = sceneText(scene);
  const nBeats = scene.beats.length;
  const schema = v2 ? 'scene-contract/2' : 'scene-contract/1';
  if (c.schema !== schema) E.push(issue('C0', at('schema'), `schema must be "${schema}"`));
  if (c.scene !== scene.key) E.push(issue('C0', at('scene'), `scene must be "${scene.key}"`));

  const chars = new Map((c.characters || []).map((ch) => [ch.id, ch]));
  for (const ch of c.characters || []) {
    if (!ch.id || !ch.name) E.push(issue('C1', at('characters'), 'every character needs id and name'));
    if (!assetExists(ch.id)) W.push(issue('C1', at(ch.id), `no reference image for ${ch.id} (REFERENCE_MISSING: export continues)`));
  }
  const speakers = new Set(scene.beats.filter((b) => b.kind === 'line' && !b.channel).map((b) => b.speaker));
  for (const s of speakers) if (!chars.has(s)) E.push(issue('C1', at('characters'), `speaker ${s} is not in characters`));
  if (!c.location?.id || !c.location?.desc || !c.location?.light) E.push(issue('C1', at('location'), 'location needs id, desc, light'));
  else if (!assetExists(c.location.id)) W.push(issue('C1', at(c.location.id), `no reference image for ${c.location.id}`));
  const props = new Map((c.props || []).map((p) => [p.id, p]));
  for (const p of c.props || []) {
    if (!p.id || !p.desc) E.push(issue('C1', at('props'), 'every prop needs id and desc'));
    if (!assetExists(p.id)) W.push(issue('C1', at(p.id), `no reference image for ${p.id}`));
  }

  // Every quote is verbatim script text.
  const quotes = [];
  for (const w of c.wardrobe_notes || []) if (!w.reset || w.quote) quotes.push(['wardrobe_notes', w.quote]);
  for (const p of c.staging?.positions || []) if (p.quote) quotes.push(['staging.positions', p.quote]);
  for (const s of c.prop_states || []) { if (s.quote) quotes.push(['prop_states', s.quote]); if (s.transfer_quote) quotes.push(['prop_states.transfer_quote', s.transfer_quote]); }
  for (const t of c.emotional_turns || []) if (t.evidence) quotes.push(['emotional_turns.evidence', t.evidence]);
  for (const [where, q] of quotes) if (!isVerbatim(q, text)) E.push(issue('C2', at(where), `quote is not verbatim script text: "${q}"`));
  for (const w of c.wardrobe_notes || []) if (!w.quote && !(w.reset && w.why)) E.push(issue('C2', at('wardrobe_notes'), `wardrobe note "${w.text}" needs a script quote`));
  for (const w of c.wardrobe_notes || []) if ('persist' in w && !['scene', 'continuous', 'until_changed'].includes(w.persist)) E.push(issue('C2', at('wardrobe_notes'), `persist must be scene | continuous | until_changed`));

  // Timing for every action beat.
  const timing = new Map((c.beat_timing || []).map((t) => [t.beat, t.action_s]));
  for (const b of scene.beats) if (b.kind === 'action') {
    const s = timing.get(b.n);
    if (!(s >= 0.5 && s <= 15)) E.push(issue('C3', at('beat_timing'), `action beat ${b.n} needs action_s between 0.5 and 15`));
  }

  if (!v2) {
  // Staging: one position per character, origin + why when chosen by AI.
  const st = c.staging || {};
  const seen = new Set();
  for (const p of st.positions || []) {
    if (!chars.has(p.who)) E.push(issue('C4', at('staging'), `position for unknown character ${p.who}`));
    if (seen.has(p.who)) E.push(issue('C4', at('staging'), `${p.who} has more than one position`));
    seen.add(p.who);
    if (!p.text) E.push(issue('C4', at('staging'), `${p.who} position needs a prompt sentence in "text"`));
    if (p.from_beat && (p.from_beat < 1 || p.from_beat > nBeats)) E.push(issue('C4', at('staging'), `${p.who} from_beat out of range`));
  }
  for (const id of chars.keys()) if (!seen.has(id)) E.push(issue('C4', at('staging'), `${id} has no position`));
  if (!['script', 'ai'].includes(st.origin)) E.push(issue('C4', at('staging.origin'), 'staging.origin must be "script" or "ai"'));
  if (st.origin === 'ai' && !st.why) E.push(issue('C4', at('staging.why'), 'an AI-chosen arrangement must say why'));
  for (const m of st.moves || []) if (!m.quote || !isVerbatim(m.quote, text)) E.push(issue('C4', at('staging.moves'), 'a move needs a verbatim script quote (unscripted moves are open decisions)'));
  } else {
    for (const k of ['staging', 'wardrobe_notes']) if (k in c) E.push(issue('C0', at(k), `${k} is scene-contract/1; in scene-contract/2 presence, positions, posture, facing and appearance are state_events and initial`));
    const ods = new Map((c.open_decisions || []).map((d) => [d.id, d]));
    checkStateEvents(c, { scene, text, nBeats, chars, props, ods, spec, script, at, E, W, objectState });
    // C3 G1 (film.json "object_state": "v1"): handling, carry, labels, light by state, places, distant figures.
    if (objectState) checkObjectState(c, scene, { spec, chars, props, at, E, W });
  }

  // Turns: four kinds of change are never merged; a power reversal needs verbatim evidence.
  for (const t of c.emotional_turns || []) {
    if (!TURN_TYPES.includes(t.type)) E.push(issue('C5', at('emotional_turns'), `turn type "${t.type}" not in ${TURN_TYPES.join('|')}`));
    if (!(t.beat >= 1 && t.beat <= nBeats)) E.push(issue('C5', at('emotional_turns'), `turn beat ${t.beat} out of range`));
    if (t.type === 'power_reversal' && !t.evidence) E.push(issue('C5', at('emotional_turns'), `power_reversal at beat ${t.beat} needs verbatim "evidence" showing the balance of power change; a refusal alone is "resistance"`));
  }

  // Open decisions: the Owner closes them; in an object_state film the pipeline closes those policy allows (I).
  const ods = new Map((c.open_decisions || []).map((d) => [d.id, d]));
  for (const d of c.open_decisions || []) {
    if (!d.id || !d.what) E.push(issue('C6', at('open_decisions'), 'open decision needs id and what'));
    if (!Array.isArray(d.options) || d.options.length < 2) E.push(issue('C6', at(d.id), 'open decision needs at least two options'));
    for (const o of d.options || []) if (!o.key || !o.text || typeof o.adds_event !== 'boolean' || !o.changes_meaning) E.push(issue('C6', at(d.id), 'every option needs key, text, adds_event, changes_meaning'));
    if (d.status === 'chosen' && (!(d.chosen_by === 'owner' || (objectState && d.chosen_by === 'policy')) || !d.chosen)) E.push(issue('C6', at(d.id), objectState ? 'status "chosen" needs chosen_by "owner" | "policy" and chosen' : 'only the Owner chooses: status "chosen" needs chosen_by "owner" and chosen'));
    if (!['open', 'chosen', ...(v2 ? ['rejected'] : [])].includes(d.status)) E.push(issue('C6', at(d.id), `status must be open or chosen${v2 ? ' or rejected' : ''}`));
    if (v2) checkDecisionV2(d, { at, nBeats, chars, E, os: objectState });
  }

  // Prop states: a continuous chain per prop; an unscripted change of holder must be an open decision.
  for (const [pid] of props) {
    const chain = (c.prop_states || []).filter((s) => s.prop === pid).sort((a, b) => a.beats[0] - b.beats[0]);
    if (!chain.length) { E.push(issue('C7', at('prop_states'), `${pid} has no prop_states`)); continue; }
    let prevEnd = null; let prevTo = undefined;
    chain.forEach((s, i) => {
      const [a, b] = s.beats || [];
      if (!(a >= 1 && b >= a && b <= nBeats)) E.push(issue('C7', at(pid), `bad beats ${JSON.stringify(s.beats)}`));
      if (i > 0 && a !== prevEnd + 1) E.push(issue('C7', at(pid), `chain gap or overlap before beat ${a}`));
      if (s.holder === null) {
        if (!s.open_decision || !ods.has(s.open_decision)) E.push(issue('C7', at(pid), `beats ${a}-${b}: unknown holder needs an open_decision that exists`));
        else if (ods.get(s.open_decision).status === 'chosen') E.push(issue('C7', at(pid), `beats ${a}-${b}: ${s.open_decision} is chosen; write the chosen state instead of null`));
      } else {
        if (!chars.has(s.holder) && !HOLDER_PLACES.includes(s.holder)) E.push(issue('C7', at(pid), `holder "${s.holder}" must be a character id or ${HOLDER_PLACES.join('|')}`));
        const byOwner = ['owner', ...(objectState ? ['policy'] : [])].includes(s.origin) && decided(ods.get(s.decision), objectState);
        if (!byOwner && (s.origin !== 'script' || !s.quote)) E.push(issue('C7', at(pid), `beats ${a}-${b}: a known holder needs origin "script" and a quote, or origin "owner" and a decision the Owner has chosen`));
        const before = prevTo ?? (i > 0 ? chain[i - 1].holder : undefined);
        if (i > 0 && before !== null && before !== undefined && before !== s.holder && !s.transfer_quote && !byOwner) {
          E.push(issue('C7', at(pid), `holder changes ${before} -> ${s.holder} at beat ${a} with no scripted transfer: ${objectState ? 'a change the beat forces (put down to free a hand) is a bridge op with transfer_quote = the words of that beat; a change that adds an event is an open decision' : 'record an open decision instead of deciding'}`));
        }
      }
      if (s.to && !chars.has(s.to) && !HOLDER_PLACES.includes(s.to)) E.push(issue('C7', at(pid), `to "${s.to}" invalid`));
      for (const f of ['at', 'state', 'to_state']) if (f in s && (typeof s[f] !== 'string' || !s[f].trim())) E.push(issue('C7', at(pid), `${f} must be a non-empty string when given`));
      prevEnd = b; prevTo = s.to;
    });
  }
  return { errors: E, warnings: W };
}

// ---- Continuity V1.1: film flag and scene-contract/2 state events ------------------------------------
// Only films with film.json "continuity": "v1.1" (and "world_state": true) use the V1.1 rules. A film
// without the key (or with null/false) runs the old path unchanged.
export const CONTINUITY_VERSION = 'v1.1';
export const continuityEnabled = (film) => film?.continuity === CONTINUITY_VERSION && worldEnabled(film);
export function continuityFlagError(film) {
  const v = film?.continuity;
  if (v === undefined || v === null || v === false) return objectStateFlagError(film);
  if (v !== CONTINUITY_VERSION) return `film.json "continuity" must be "${CONTINUITY_VERSION}" or absent; got ${JSON.stringify(v)}`;
  if (!worldEnabled(film)) return `film.json "continuity": "${CONTINUITY_VERSION}" needs "world_state": true`;
  return objectStateFlagError(film);
}

export const POSTURES = ['standing', 'sitting', 'kneeling', 'down_on_hand', 'lying', 'held', 'climbing'];
export const POSTURE_DOWN = ['sitting', 'kneeling', 'down_on_hand', 'lying'];
export const EVENT_PERSISTENCE = ['until_event', 'until_gap', 'until_changed', 'permanent'];
export const REPRESENTATION = ['text', 'reference', 'hybrid'];
export const ORIGINS = ['script', 'ai', 'director', 'owner', 'policy'];
export const STRUCTURAL_ATTRS = ['scene_presence', 'anchor', 'posture', 'facing'];
// A normal event changes exactly one attr of one character; these are all the fields it may carry
// (phrase/via describe the new value, they are not a second attr). event_id is assigned by code.
const EVENT_FIELDS = new Set(['beat', 'order', 'until_beat', 'initial', 'who', 'attr', 'to', 'from', 'kind', 'initial_state', 'phrase', 'via', 'cause', 'persistence', 'representation', 'look_note', 'why']);
const INITIAL_STATE_FIELDS = ['anchor', 'phrase', 'posture', 'facing', 'side'];
// side "beyond" (RC2, 2026-12-03): the person is on the far side of the anchor (a glass door, a window), seen through it,
// not in the room yet; their next anchor event brings them to this side. Set only when written (no key otherwise).
export const SIDES = ['beyond'];
const FACING_RE = /^(toward|away_from):(\S+)$/;

function checkStateEvents(c, { scene, text, nBeats, chars, props, ods, spec, script, at, E, W = [], objectState = false }) {
  const loc = (spec?.locations || []).find((l) => l.id === c.location?.id);
  const anchors = loc && Array.isArray(loc.anchors) ? new Set(loc.anchors.map((a) => a.id)) : null;
  const fixtures = new Set((spec?.props || []).filter((p) => p.persistence === 'fixture').map((p) => p.id));
  const tracked = (who) => { const ch = (spec?.characters || []).find((x) => x.id === who); return ch && ch.tracked && typeof ch.tracked === 'object' ? Object.keys(ch.tracked) : null; };

  const quoteOk = (q, sceneKey) => {
    if (!sceneKey || sceneKey === scene.key) return isVerbatim(q, text);
    const other = script?.scenes?.find((s) => s.key === sceneKey);
    return !!other && isVerbatim(q, sceneText(other));
  };
  const checkCause = (cause, where) => {
    if (!cause || typeof cause !== 'object') { E.push(issue('CS2', where, 'cause {origin, quote | why | decision} is required')); return; }
    const o = cause.origin;
    if (!ORIGINS.includes(o)) { E.push(issue('CS2', where, `cause.origin must be ${ORIGINS.join(' | ')}`)); return; }
    if (o === 'script' && !cause.quote) E.push(issue('CS2', where, 'origin "script" needs a verbatim quote'));
    if ((o === 'ai' || o === 'director') && !cause.why) E.push(issue('CS2', where, `origin "${o}" needs why (only a start state the script leaves open, or a physical consequence a scripted action forces)`));
    if (o === 'policy' && !objectState) E.push(issue('CS2', where, 'origin "policy" is for object_state films'));
    if (o === 'owner' || o === 'policy') {
      if (!cause.decision) E.push(issue('CS2', where, `origin "${o}" needs the decision code in "decision"`));
      if (!cause.quote) E.push(issue('CS2', where, `origin "${o}" needs the verbatim quote of the beat the decision is anchored to`));
      const d = ods.get(cause.decision);
      if (d && !(d.status === 'chosen' && d.chosen_by === o)) E.push(issue('CS2', where, `${cause.decision} is not chosen by ${o === 'owner' ? 'the Owner' : 'policy'}`));
    }
    if ('quote_scene' in cause && o !== 'owner' && o !== 'policy') E.push(issue('CS2', where, 'quote_scene is only for an Owner decision anchored in another scene'));
    if (cause.quote && !quoteOk(cause.quote, cause.quote_scene)) E.push(issue('C2', where, `quote is not verbatim script text${cause.quote_scene ? ` of ${cause.quote_scene}` : ''}: "${cause.quote}"`));
    // S2: why a person who was in the previous scene is here now (same moment, another place): words of that scene.
    if ('from' in cause) {
      const f = cause.from;
      if (!f || typeof f !== 'object' || typeof f.scene !== 'string' || typeof f.quote !== 'string' || !f.quote.trim()) E.push(issue('CS2', where, 'cause.from: {scene, quote}: the earlier scene and its verbatim words that send this person here'));
      else if (!quoteOk(f.quote, f.scene)) E.push(issue('C2', where, `cause.from.quote is not verbatim text of ${f.scene}: "${f.quote}"`));
    }
  };
  // CS10: a move the script does not write (origin ai/director: a change of place or posture) is played at its own
  // beat, so something at that beat must make the person do it. `cause.for_beat` = the beat whose scripted action
  // needs it (default: its own beat, a move the action itself forces). Placed EARLIER than that beat, it needs
  // `cause.trigger` {quote}: the words of its own beat (line, action or parenthetical) that make the person move then.
  // Without one it is a move made only to reach a later state (EP18-S1, 2026-11-30: Amelia sat down on the floor
  // mid-speech because beat 15 "Amelia stands." needed her seated): play it at for_beat, make it a start state, or
  // list it as an open decision.
  const beatText = (from, to) => (scene.beats || []).filter((b) => b.n >= from && b.n <= to).map((b) => `${b.text || ''} ${b.parenthetical || ''}`).join(' ');
  // RC1 (Owner, 2026-11-30 second review): the backfill must not depend on the author declaring for_beat. A down
  // posture the script does not write, followed by the same person's scripted rise, exists for that rise: its
  // for_beat is the rise's beat whatever the contract says, unless the person's own text at the move's beat puts
  // them down (a parenthetical of their own line, or their name as the subject).
  const personNames = (who) => { const ch = (spec?.characters || []).find((x) => x.id === who); const cn = (c.characters || []).find((x) => x.id === who); return [ch?.name, cn?.name, ...[ch?.name, cn?.name].filter(Boolean).map((n) => n.replace(/^(Det\.|Dr\.|Mr\.|Mrs\.|Ms\.)\s+/, '').split(/\s+/)[0])].filter((x) => x && x.length > 2); };
  const ownDown = (who, from, to) => (scene.beats || []).filter((b) => b.n >= from && b.n <= to).some((b) => {
    if (b.kind === 'line' && b.speaker === who && b.parenthetical && DOWN.test(b.parenthetical)) return true;
    return personNames(who).some((n) => new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b(?!['’]s)[^.;]{0,60}?${DOWN.source}`, 'i').test(b.text || ''));
  });
  const inferredForBeat = (e, own) => {
    if (e.attr !== 'posture' || !POSTURE_DOWN.includes(e.to) || ownDown(e.who, e.beat, own)) return null;
    const next = (Array.isArray(c.state_events) ? c.state_events : []).filter((x) => x !== e && x?.who === e.who && x.attr === 'posture' && Number.isInteger(x.beat) && x.beat > own).sort((a, b) => a.beat - b.beat)[0];
    return next && ['script', 'owner', 'policy'].includes(next.cause?.origin) && !POSTURE_DOWN.includes(next.to) ? next.beat : null;
  };
  // Evidence of a move at its own beat (class B, auto-repair): verbatim words of that beat whose action needs it,
  // in cause.forced_by {quote} or cause.trigger {quote}, or quoted inside why ('…', "…" or (…)). A general reason
  // with no words of the beat is not evidence.
  const evidenceQuote = (e, own) => {
    const t = beatText(e.beat, own);
    for (const q of [e.cause.forced_by?.quote, e.cause.trigger?.quote]) if (q && isVerbatim(q, t)) return q;
    const frags = String(e.cause.why || '').split(/['"‘’“”()]/).map((x) => x.trim()).filter((x) => x.split(/\s+/).length >= 2 && x.length >= 8);
    return frags.find((x) => isVerbatim(x, t)) || null;
  };
  const checkMoveCause = (e, w) => {
    const o = e?.cause?.origin;
    if (!(o === 'ai' || o === 'director') || !['anchor', 'posture'].includes(e.attr) || !Number.isInteger(e.beat)) return;
    const own = e.until_beat ?? e.beat;
    if ('forced_by' in e.cause && !(e.cause.forced_by && typeof e.cause.forced_by.quote === 'string' && isVerbatim(e.cause.forced_by.quote, beatText(e.beat, own)))) E.push(issue('CS10', w, `cause.forced_by {quote}: verbatim words of beat ${e.beat}${own !== e.beat ? `-${own}` : ''} whose action needs this move`));
    const inf = inferredForBeat(e, own);
    let fb = e.cause.for_beat;
    if (inf && !(Number.isInteger(fb) && fb >= inf)) {
      if (fb !== undefined && fb < inf) E.push(issue('CS10', w, `${e.who} posture -> ${e.to} at beat ${e.beat} says for_beat ${fb}, but the only thing it serves is the scripted rise at beat ${inf}: that is its for_beat`));
      fb = inf;
    }
    // A why that names a later beat is a move placed for that beat (prose: a warning, never a block).
    if (fb === undefined) {
      const later = [...String(e.cause.why || '').matchAll(/\b(?:beat |b)(\d+)\b/g)].map((m) => +m[1]).filter((n) => n > own);
      if (later.length) W.push(issue('CS10', w, `${e.who} ${e.attr} -> ${e.to} at beat ${e.beat}: its why names beat ${later.join(', ')}; if the move is made for that beat set cause.for_beat and cause.trigger (what at beat ${e.beat} makes them do it)`));
      if (!evidenceQuote(e, own)) E.push(issue('CS10', w, `${e.who} ${e.attr} -> ${e.to} at beat ${e.beat} is not in the script: give cause.forced_by {quote}, the words of beat ${e.beat} whose action needs it (a move the script does not write is played at its own beat, for an action of that beat); a general reason is not evidence`));
      return;
    }
    if (!Number.isInteger(fb) || fb < 1 || fb > nBeats) { E.push(issue('CS10', w, `cause.for_beat must be the beat (1..${nBeats}) whose scripted action needs this move`)); return; }
    if (fb <= own) { if (!evidenceQuote(e, own)) E.push(issue('CS10', w, `${e.who} ${e.attr} -> ${e.to} at beat ${e.beat} is not in the script: give cause.forced_by {quote}, the words of beat ${e.beat} whose action needs it; a general reason is not evidence`)); return; }
    const span = `beat ${e.beat}${own !== e.beat ? `-${own}` : ''}`;
    // (a) More than one beat ahead: a move made only to reach a later state. Never the Director's choice (Owner,
    //     2026-11-30, after 077): an Owner decision, a start state, or an errata of the script's premise.
    const od = e.cause.decision ? ods.get(e.cause.decision) : null;
    if (fb > own + 1) {
      if (!decided(od, objectState)) E.push({ ...issue('CS10', w, `${e.who} ${e.attr} -> ${e.to} at ${span} is made for beat ${fb}, more than one beat later: a move placed early only to reach a later state is not the Director's to add. Play it at beat ${fb}, make it a start state, list an open decision, or (a premise gap of the script) ask the Owner for an errata`), class: 'C' });
      return;
    }
    // (b) The transition into the very next beat: the trigger in its own beat, the motive (what the person wants
    //     then), and the alternatives weighed, "none" (no move) first: the least forced option must be refused
    //     in words before a move is added.
    const tq = e.cause.trigger?.quote;
    if (!tq) E.push(issue('CS10', w, `${e.who} ${e.attr} -> ${e.to} at ${span} leads into beat ${fb}: give cause.trigger {quote}, the words of ${span} that make them do it then`));
    else if (!isVerbatim(tq, beatText(e.beat, own))) E.push(issue('CS10', w, `cause.trigger.quote is not verbatim text of ${span} (line, action or parenthetical): "${tq}"`));
    if (typeof e.cause.motive !== 'string' || !e.cause.motive.trim()) E.push(issue('CS10', w, `cause.motive: what ${e.who} wants at that moment that the move serves (their inner want, not the later beat)`));
    const alts = Array.isArray(e.cause.alternatives) ? e.cause.alternatives : [];
    if (!alts.some((a) => a?.option === 'none' && typeof a.why_not === 'string' && a.why_not.trim())) E.push(issue('CS10', w, 'cause.alternatives must weigh {option: "none", why_not}: why the person cannot simply stay as they are (the least forced choice)'));
  };
  const checkFacing = (v, where, allowNone) => {
    if (allowNone && v === 'none') return;
    const m = FACING_RE.exec(typeof v === 'string' ? v : '');
    if (!m) { E.push(issue('CS3', where, `facing must be "toward:<anchor|fixture>" or "away_from:<anchor|fixture>"${allowNone ? ' or "none"' : ''}`)); return; }
    const target = m[2];
    if (target.startsWith('CHAR-')) { E.push(issue('CS3', where, `facing is the body's orientation to a fixed anchor or fixture, never to a character (${target}): looking at someone is acting in the shot, not state`)); return; }
    // Without the spec's anchors the target cannot be checked (a fixture may be inherited, not in props).
    if (anchors && !anchors.has(target) && !fixtures.has(target)) E.push(issue('CS3', where, `${target} is neither an anchor of ${c.location?.id} nor a fixture prop`));
  };
  const checkAnchor = (v, where) => {
    if (typeof v !== 'string' || !v) E.push(issue('CS4', where, 'anchor is required (an anchor id of the location)'));
    else if (anchors && !anchors.has(v)) E.push(issue('CS4', where, `${v} is not an anchor of ${c.location?.id}`));
  };
  const checkInitialState = (s, where) => {
    if (!s || typeof s !== 'object' || Array.isArray(s)) { E.push(issue('CS4', where, 'initial_state {anchor, phrase?, posture?, facing?} is required')); return; }
    for (const k of Object.keys(s)) if (!INITIAL_STATE_FIELDS.includes(k)) E.push(issue('B12', where, `initial_state holds only ${INITIAL_STATE_FIELDS.join(', ')}; "${k}" is a separate event`));
    checkAnchor(s.anchor, where);
    if ('posture' in s && !POSTURES.includes(s.posture)) E.push(issue('CS4', where, `posture must be ${POSTURES.join(' | ')}`));
    if ('facing' in s) checkFacing(s.facing, where, false);
    if ('phrase' in s && (typeof s.phrase !== 'string' || !s.phrase.trim())) E.push(issue('CS4', where, 'phrase: one short prompt sentence'));
    if ('side' in s && !SIDES.includes(s.side)) E.push(issue('CS4', where, 'side: "beyond" (seen through the anchor, a glass door or a window, from its far side; not in the room) or absent'));
  };

  // initial: who is present when the scene starts after a time gap or a change of place.
  const ini = c.initial ?? [];
  if (!Array.isArray(ini)) E.push(issue('CS5', at('initial'), 'initial must be a list of {who, initial_state, cause}'));
  const seenIni = new Set();
  (Array.isArray(ini) ? ini : []).forEach((x, i) => {
    const w = at(`initial[${i}]`);
    for (const k of Object.keys(x || {})) if (!['who', 'initial_state', 'cause'].includes(k)) E.push(issue('CS5', w, `"${k}" is not a field of initial (who, initial_state, cause); a later change is a state event`));
    if (!chars.has(x?.who)) E.push(issue('CS5', w, `who "${x?.who}" is not a character of this contract`));
    if (seenIni.has(x?.who)) E.push(issue('CS5', w, `${x?.who} is listed twice`));
    seenIni.add(x?.who);
    checkInitialState(x?.initial_state, w);
    checkCause(x?.cause, w);
  });

  const evs = c.state_events ?? [];
  if (!Array.isArray(evs)) E.push(issue('CS1', at('state_events'), 'state_events must be a list'));
  const byBeat = new Map();
  const atBeat = (beat, where, order) => (byBeat.get(beat) || byBeat.set(beat, []).get(beat)).push({ where, order });
  (Array.isArray(evs) ? evs : []).forEach((e, i) => {
    const w = at(`state_events[${i}]`);
    for (const k of Object.keys(e || {})) if (!EVENT_FIELDS.has(k)) E.push(issue('B12', w, `"${k}" is not an event field: an event changes exactly one attr; write another event (with its own order) for another attr`));
    if (typeof e?.attr !== 'string' || !e.attr) { E.push(issue('B12', w, 'attr must be exactly one attribute name (a string)')); return; }
    if (!chars.has(e.who)) E.push(issue('CS1', w, `who "${e.who}" is not a character of this contract (objects change through prop_states)`));
    if (e.initial === true) {
      for (const k of ['beat', 'order', 'until_beat']) if (k in e) E.push(issue('CS1', w, `an initial event applies at scene start and has no ${k}`));
      if (STRUCTURAL_ATTRS.includes(e.attr)) E.push(issue('CS5', w, `${e.attr} at scene start goes in initial[] (initial_state), not in an initial event`));
    } else {
      if ('initial' in e) E.push(issue('CS1', w, 'initial must be true or absent'));
      if (!Number.isInteger(e.beat) || e.beat < 1 || e.beat > nBeats) E.push(issue('CS1', w, `beat must be 1..${nBeats}`));
      else atBeat(e.beat, w, e.order);
      if ('until_beat' in e && !(Number.isInteger(e.until_beat) && e.until_beat >= e.beat && e.until_beat <= nBeats)) E.push(issue('CS1', w, `until_beat must be ${e.beat}..${nBeats}`));
    }
    if (typeof e.to !== 'string' || !e.to) E.push(issue('CS1', w, 'to (the new value) is required'));
    if ('from' in e && (typeof e.from !== 'string' || !e.from)) E.push(issue('CS1', w, 'from must be the earlier value when given'));
    if ('kind' in e && e.attr !== 'scene_presence') E.push(issue('CS1', w, 'kind (enter/exit) belongs to a scene_presence event'));
    if ('initial_state' in e && !(e.attr === 'scene_presence' && e.kind === 'enter')) E.push(issue('B12', w, 'only an enter event (or an initial[] entry) may carry initial_state; any other change is its own event'));
    if ('phrase' in e && e.attr !== 'anchor') E.push(issue('CS1', w, 'phrase describes an anchor value; it belongs to an anchor event'));
    if ('look_note' in e && (STRUCTURAL_ATTRS.includes(e.attr) || typeof e.look_note !== 'string' || !e.look_note.trim())) E.push(issue('CS1', w, 'look_note: one sentence, only on an appearance event that opens a new look'));
    if ('persistence' in e && !EVENT_PERSISTENCE.includes(e.persistence)) E.push(issue('CS1', w, `persistence must be ${EVENT_PERSISTENCE.join(' | ')}`));
    if ('representation' in e && !REPRESENTATION.includes(e.representation)) E.push(issue('CS1', w, `representation must be ${REPRESENTATION.join(' | ')}`));
    if (e.attr === 'scene_presence') {
      if (e.to === 'present') { if (e.kind !== 'enter') E.push(issue('CS4', w, 'scene_presence "present" is an enter event (kind "enter")')); checkInitialState(e.initial_state, w); }
      else if (e.to === 'absent') { if (e.kind !== 'exit') E.push(issue('CS4', w, 'scene_presence "absent" is an exit event (kind "exit")')); }
      else E.push(issue('CS4', w, 'scene_presence must be "present" (enter) or "absent" (exit)'));
    } else if (e.attr === 'anchor') checkAnchor(e.to, w);
    else if (e.attr === 'posture') { if (!POSTURES.includes(e.to)) E.push(issue('CS4', w, `posture must be ${POSTURES.join(' | ')}`)); }
    else if (e.attr === 'facing') checkFacing(e.to, w, true);
    else {
      if (!/^[a-z][a-z0-9_]*$/.test(e.attr)) E.push(issue('CS1', w, `"${e.attr}" is not an attribute name`));
      const t = tracked(e.who);
      if (t && !t.includes(e.attr)) E.push(issue('CS1', w, `${e.attr} is not a tracked attribute of ${e.who} in references.json`));
    }
    checkCause(e.cause, w);
    checkMoveCause(e, w);
  });

  // B12: a beat with two or more events (prop changes included) gives each a distinct order.
  // Prop changes are counted exactly as the world fold applies them (propChangeEvents, P2): one change where
  // a chain's state really changes, so `to` at the end of one entry and the same state opening the next
  // entry are one change, not two.
  for (const pe of propChangeEvents(c, spec)) if (Number.isInteger(pe.beat)) atBeat(pe.beat, at(`prop_states ${pe.who} ${JSON.stringify(pe.entry_beats)}`), pe.order);
  for (const [beat, list] of [...byBeat].sort((x, y) => x[0] - y[0])) {
    const okOrder = (o) => Number.isInteger(o) && o >= 1;
    for (const x of list) if (x.order !== undefined && !okOrder(x.order)) E.push(issue('B12', x.where, 'order must be a whole number from 1'));
    if (list.length < 2) continue;
    for (const x of list) if (x.order === undefined) E.push(issue('B12', x.where, `beat ${beat} has ${list.length} events: each needs "order" (1, 2, …), the order they are folded in`));
    const orders = list.map((x) => x.order).filter(okOrder);
    for (const o of [...new Set(orders.filter((o, i) => orders.indexOf(o) !== i))]) E.push(issue('B12', at(`beat ${beat}`), `order ${o} is used twice in beat ${beat}`));
  }

  // A scene may raise a prop to reference_required when its script reads the identifying detail.
  const raise = c.reference_class_raise ?? [];
  if (!Array.isArray(raise)) E.push(issue('CS6', at('reference_class_raise'), 'reference_class_raise must be a list of {id, quote}'));
  (Array.isArray(raise) ? raise : []).forEach((r, i) => {
    const w = at(`reference_class_raise[${i}]`);
    for (const k of Object.keys(r || {})) if (!['id', 'quote'].includes(k)) E.push(issue('CS6', w, `"${k}" is not a field (id, quote); a contract can only raise a prop to reference_required`));
    if (!props.has(r?.id)) E.push(issue('CS6', w, `${r?.id} is not a prop of this contract`));
    if (!r?.quote || !isVerbatim(r.quote, text)) E.push(issue('CS6', w, 'raising a prop needs the verbatim quote where the script reads its identifying detail'));
  });
  if ('time_passes' in c && typeof c.time_passes !== 'boolean') E.push(issue('CS7', at('time_passes'), 'time_passes must be true or false (only when the heading does not say)'));
  // FCR-23: scenery that has no state (a crowd that packs the square, bunting) as prompt sentences; never a
  // person's position, posture or look, and never an object a prop chain tracks.
  // Display as data (Owner unlock 2026-11-30): a string of `fixed` is printed in every segment of the scene ("Throughout"),
  // so it holds only what is true for the whole scene. Something true only at a beat is {text, beat, until_beat?}: the
  // compiler prints it in the shot that plays that beat. What a screen, page or photo shows is a display.
  const fixedItem = (x) => (typeof x === 'string' ? !!x.trim() : !!x && typeof x === 'object' && typeof x.text === 'string' && !!x.text.trim() && Number.isInteger(x.beat) && x.beat >= 1 && x.beat <= nBeats
    && (!('until_beat' in x) || (Number.isInteger(x.until_beat) && x.until_beat >= x.beat && x.until_beat <= nBeats)) && (!('state' in x) || (typeof x.state === 'string' && !!x.state.trim() && Number.isInteger(x.until_beat) && x.until_beat > x.beat)) && Object.keys(x).every((k) => ['text', 'beat', 'until_beat', 'state'].includes(k)));
  if ('fixed' in c && (!Array.isArray(c.fixed) || !c.fixed.every(fixedItem))) E.push(issue('CS8', at('fixed'), 'fixed: prompt sentences for scenery with no state (positions and objects are state events and prop_states); a sentence true only at some beats is {text, beat, until_beat?, state?} (text = what happens at beat, printed once; state = how it stays until until_beat, printed in a later segment)'));
  // RC4 (object_state films): a note that lasts past its beat says how it stays; the compiler never guesses whether its
  // text is an event (a knock, a slap: printed once) or a lasting fact.
  if (objectState) for (const [i, x] of (Array.isArray(c.fixed) ? c.fixed : []).entries()) if (x && typeof x === 'object' && Number.isInteger(x.until_beat) && x.until_beat > x.beat && !(typeof x.state === 'string' && x.state.trim())) E.push(issue('CS8', at(`fixed[${i}]`), `"${String(x.text).slice(0, 60)}" lasts to beat ${x.until_beat}: write state, the sentence a later segment prints (what is still true: "the door stands open", never the knock again; a note that is itself lasting repeats its text)`));
  for (const [i, x] of (Array.isArray(c.fixed) ? c.fixed : []).entries()) if (/\bbeats?\s+\d/i.test(typeof x === 'string' ? x : x?.text || '')) E.push(issue('CS8', at(`fixed[${i}]`), `"${String(typeof x === 'string' ? x : x.text).slice(0, 60)}…" names a beat: a string of fixed is printed in every segment of the scene; write {text, beat, until_beat?} without the beat number, or a display for a screen, page or photo`));
  checkDisplays(c, { text, nBeats, spec, script, scene, at, E, W, objectState });

  // CS11 (RC5, class A): a place phrase is printed in every later Opening state until the person moves again, so it
  // names where the person stays, never a passing action ("bursting around the corner", "lunging at Brynn",
  // "being led up the steps"). Read from the head of the phrase: a word ending in -ing that is not a held pose.
  const phrases = [
    ...(Array.isArray(ini) ? ini : []).map((x, i) => [x?.initial_state?.phrase, at(`initial[${i}].initial_state.phrase`)]),
    ...(Array.isArray(evs) ? evs : []).flatMap((e, i) => [[e?.phrase, at(`state_events[${i}].phrase`)], [e?.initial_state?.phrase, at(`state_events[${i}].initial_state.phrase`)]]),
  ].filter(([p]) => typeof p === 'string');
  // CS11b (C3 G1, object_state only; Owner point 4: a repetition is redundancy, a warning, not a broken sentence): a
  // phrase that repeats its anchor's description makes the prompt say the place twice.
  if (objectState) {
    const descOf = (id) => (loc?.anchors || []).find((a) => a?.id === id)?.desc || '';
    const core = (t) => norm(t).replace(/^(standing|sitting|seated|kneeling|lying)s+/, '');
    const withAnchor = [...(Array.isArray(ini) ? ini : []).map((x, i) => [x?.initial_state?.anchor, x?.initial_state?.phrase, at(`initial[${i}]`)]), ...(Array.isArray(evs) ? evs : []).flatMap((e, i) => [[e?.initial_state?.anchor, e?.initial_state?.phrase, at(`state_events[${i}].initial_state`)], [e?.attr === 'anchor' ? e.to : null, e?.phrase, at(`state_events[${i}]`)]])];
    for (const [a, p, where] of withAnchor) { const d = core(descOf(a)); if (a && p && d && core(p).includes(d)) W.push(issue('CS11b', where, `phrase "${p}" repeats the place of anchor ${a} ("${descOf(a)}"): the prompt would say it twice; keep only what the phrase adds`)); }
  }
  for (const [p, where] of phrases) if (passingAction(p)) W.push(issue('CS11', where, `"${p}" reads as a passing action; phrase is the place where the person stays (it is repeated in every later Opening state): put the movement in the shot's action and keep the place ("at …", "by …", "in …")`));
  // CS12 (RC2, class A): a start state quoting the person's own action of this scene is the result of that action,
  // not where they were before it (EP18-S1: "Amelia opens the door a crack." gave a start at the door).
  (Array.isArray(ini) ? ini : []).forEach((x, i) => {
    const q = x?.cause?.origin === 'script' ? x.cause.quote : null; if (!q) return;
    const act = personNames(x.who).map((n) => new RegExp(String.raw`\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\s+([a-z]+s)\b`).exec(q)).find(Boolean);
    if (act && OPENING_MOVES.test(act[1])) W.push(issue('CS12', at(`initial[${i}]`), `the start state of ${x.who} quotes "${q}", an action of this scene: initial_state is where ${x.who} is BEFORE it; make the action an event at its beat`));
  });
}

// Held poses that may open a place phrase (CS11). Anything else ending in -ing at its head is a movement.
const HELD_POSE = /^(standing|sitting|seated|kneeling|lying|leaning (?:on|against|back)|crouching|crouched|perched|slumped|waiting|hovering|hiding|propped|pressed|backed|huddled|curled|sprawled)\b/i;
export const passingAction = (p) => { const s = String(p || '').trim().replace(/^(still|now|just)\s+/i, ''); return /^being\b/i.test(s) || /^leaning in\b/i.test(s) || (/^[a-z]+ing\b/i.test(s) && !HELD_POSE.test(s) && !/^(nothing|something|everything|morning|evening|ceiling|building|landing|clearing|railing|ring|string|wing|king|ceiling)\b/i.test(s)); };
// Movements that END somewhere (CS12): a start state quoting one takes the place it leads to. Other actions
// ("Tom forks hay.") describe the opening picture and are not checked: a narrower check, fewer false alarms.
const OPENING_MOVES = /^(opens|enters|walks|follows|crosses|comes|arrives|runs|hurries|steps|climbs|approaches|goes|heads|moves|rushes|bursts|limps|strides|storms|marches|returns|gets)$/i;

// Display as data (DISPLAY_AS_DATA_PROPOSAL.md, Owner unlock 2026-11-30). A display is what a surface (a phone or
// tablet screen, a page, a photo, a wall screen) shows at a beat. The shot that frames the surface says which side
// the camera sees (shots[].display); the compiler prints the content only there, with the depicted people bound.
export const DISPLAY_FIELDS = ['id', 'surface', 'beat', 'until_beat', 'shows', 'depicts', 'quote', 'from_scene', 'from_quote'];
// What a picture shows is often written in a parenthetical ("showing her a still of …"): quotes may come from it.
const withParens = (sc) => sc.beats.map((b) => [b.parenthetical, b.text].filter(Boolean).join(' ')).join(' ');
export function checkDisplays(c, { text, nBeats, spec, script, scene, at, E, W = [], objectState = false }) {
  if (!('displays' in c)) return;
  if (!Array.isArray(c.displays)) { E.push(issue('CS9', at('displays'), 'displays: a list of {id, surface, beat, until_beat?, shows, depicts?, quote, from_scene?, from_quote?}')); return; }
  const ids = new Set();
  const known = new Set([...(spec?.characters || []).map((x) => x.id), ...(c.characters || []).map((x) => x.id)]);
  c.displays.forEach((d, i) => {
    const w = at(`displays[${i}]`);
    for (const k of Object.keys(d || {})) if (!DISPLAY_FIELDS.includes(k) && !(objectState && ['prop', 'caption', 'carrier'].includes(k))) E.push(issue('CS9', w, `"${k}" is not a field (${DISPLAY_FIELDS.join(', ')})`));
    // (object_state) caption: true = words laid over the picture for the audience (the script's AUDIENCE CAPTION):
    // no surface in the scene, no prop; the compiler prints it in the shot that plays its beat.
    const caption = objectState && d?.caption === true;
    if (objectState && 'caption' in (d || {}) && d.caption !== true) E.push(issue('CS9', w, 'caption: true, or leave it out'));
    if (caption && ('prop' in d || 'surface' in d || 'depicts' in d)) E.push(issue('CS9', w, 'a caption is laid over the picture: no surface, prop or depicts'));
    // (object_state, prompt V1) carrier: the references.json prop whose image is the display's designed look (a notice only one
    // person sees, drawn the same in every scene); it is a design, not an object of the scene: no prop_states.
    if (objectState && 'carrier' in (d || {}) && (caption || 'prop' in d || !(spec?.props || []).some((p) => p.id === d.carrier && p.reference_class === 'reference_required'))) E.push(issue('CS9', w, 'carrier: a references.json prop with reference_class reference_required (the designed look of the display); not with caption or prop'));
    if (typeof d?.id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(d.id)) E.push(issue('CS9', w, 'id: short lower-case words joined by "-"'));
    else if (ids.has(d.id)) E.push(issue('CS9', w, `id ${d.id} is used twice`)); else ids.add(d.id);
    if (caption) { /* no surface */ } else if (typeof d?.surface !== 'string' || !d.surface.trim()) E.push(issue('CS9', w, 'surface: the noun phrase of the screen, page or photo (e.g. "the tablet in her hands")'));
    // object_state films: the compiler prints "<surface>[, turned to X,] shows <shows>", so surface is one plain noun
    // phrase (no comma, no "which/that/who" clause). A warning: a word check supports a reading, it never proves one,
    // and it never stops an existing film.
    else if (objectState && (/[,;]/.test(d.surface) || /\b(which|that|who|whose)\b/i.test(d.surface))) W.push(issue('CS9w', w, `surface: one plain noun phrase, no comma or "which/that/who" clause ("${d.surface}"); who can see it goes in the shot, what it shows goes in shows`));

    if (!Number.isInteger(d?.beat) || d.beat < 1 || d.beat > nBeats) E.push(issue('CS9', w, `beat: the script beat (1-${nBeats}) where the surface shows this`));
    if ('until_beat' in d && !(Number.isInteger(d.until_beat) && d.until_beat >= d.beat && d.until_beat <= nBeats)) E.push(issue('CS9', w, 'until_beat: a beat from beat to the last beat'));
    if (typeof d?.shows !== 'string' || !d.shows.trim()) E.push(issue('CS9', w, 'shows: what is seen, standing alone (who, where, when, how it looks), the words after "<surface> shows"'));
    else if (/@image|\{\{/i.test(d.shows)) E.push(issue('CS9', w, 'shows: write names, never image tokens'));
    if ('depicts' in d && (!Array.isArray(d.depicts) || d.depicts.some((x) => !known.has(x)))) E.push(issue('CS9', w, 'depicts: character ids of the people seen in it (references.json)'));
    if (!d?.quote || !isVerbatim(d.quote, withParens(scene))) E.push(issue('CS9', w, 'quote: the verbatim script text of this scene that says what the surface shows'));
    if ('from_scene' in d || 'from_quote' in d) {
      const other = script?.scenes?.find((s) => s.key === d.from_scene);
      if (!other || other.key === scene.key) E.push(issue('CS9', w, 'from_scene: the earlier scene the picture was taken in'));
      else if (!d.from_quote || !isVerbatim(d.from_quote, withParens(other))) E.push(issue('CS9', w, `from_quote: verbatim text of ${d.from_scene} that the picture shows`));
    }
  });
}

// Displays of a contract shown within a segment's beat range [a, b].
export function displaysIn(contract, beats) {
  const [a, b] = beats || [1, Infinity];
  return (contract?.displays || []).filter((d) => d.beat <= b && (d.until_beat ?? d.beat) >= a);
}

// Structured state at a script beat (used by segmenter, linter, continuity).
export function presentAt(c, beat) {
  if (c?.schema === 'scene-contract/2') return presentAtV2(c, beat);
  return (c.staging?.positions || []).filter((p) => !p.from_beat || p.from_beat <= beat).map((p) => p.who);
}
// scene-contract/2 (Continuity V1.1): presence comes from initial[] and enter/exit events, read from the
// contract alone (the segmenter, rhythm and knowledge modules call this without the world). A character of
// the contract with no enter event is present from beat 1 (listed in initial[], or inherited across a
// continuous boundary); an enter makes them present from its beat (they play it there); an exit keeps them
// in the beat that plays it and removes them after it. Order = contract.characters (schema 1: positions).
function presentAtV2(c, beat) {
  const ini = new Set((c.initial || []).map((x) => x.who));
  const pres = (c.state_events || []).filter((e) => e && !e.initial && e.attr === 'scene_presence' && Number.isInteger(e.beat));
  // C3 G1: a figure seen only far away (characters[].seen, object_state films) is not a person of the room.
  return (c.characters || []).filter((ch) => !ch?.seen).map((ch) => ch.id).filter((who) => {
    const mine = pres.filter((e) => e.who === who).sort((a, b) => a.beat - b.beat || (a.order ?? 0) - (b.order ?? 0));
    let present = ini.has(who) || !mine.length || mine[0].kind !== 'enter';
    for (const e of mine) {
      if (e.kind === 'enter' && e.beat <= beat) present = true;
      if (e.kind === 'exit' && e.beat < beat) present = false;
    }
    return present;
  });
}
export function propStateAt(c, prop, beat) {
  return (c.prop_states || []).find((s) => s.prop === prop && s.beats[0] <= beat && beat <= s.beats[1]) || null;
}

// ---- World state across scenes (opt-in: film.json "world_state": true) -------------------------------
// A Scene Contract records what its own script changes. The world is the fold of every contract's
// prop_states (and persistent wardrobe notes) in film order, so an object nobody mentions keeps its
// last known state: leaving it out of a contract never removes it. Inheritance is controlled:
//   fixture  (references.json props[].persistence) stays at its location until a contract changes it;
//   personal stays with the character holding it (lapses when left on the ground across a time gap);
//   loose    is only "assumed" across a CONTINUOUS boundary and lapses at any time gap.
// An object inside a fixture (`at`: a fixture's ID) takes the fixture's persistence.
// A change no scene shows (state at the end of scene A differs from the start of scene B) is never
// decided here: scenes in between that would show the object get an "unresolved" state and a WS-
// blocker; with no scene in between and no time passing it is a conflict. Nothing here edits a contract.
export const PERSISTENCE = ['fixture', 'personal', 'loose'];
export const worldEnabled = (film) => film?.world_state === true;
const isChar = (h) => typeof h === 'string' && h.startsWith('CHAR-');
const specProp = (spec, id) => (spec?.props || []).find((p) => p.id === id);
export function persistenceOf(spec, id, at) {
  if (at && specProp(spec, at)?.persistence === 'fixture') return 'fixture';
  return specProp(spec, id)?.persistence || 'loose';
}
const chainOf = (c, id) => (c.prop_states || []).filter((s) => s.prop === id).sort((a, b) => a.beats[0] - b.beats[0]);
const stateOf = (spec, id, e) => e.state ?? specProp(spec, id)?.default_state ?? null;
// World state at the start and at the end of one prop_states entry. `at` is where the object lies when
// on the ground (another prop's ID or a zone); `to_state` is its state at the end of the entry.
export const entryStart = (spec, id, e) => ({ holder: e.holder, at: e.holder === 'ground' ? (e.at ?? null) : null, state: stateOf(spec, id, e), where: e.where || '', ...(e.carry ? { carry: e.carry } : {}) });
export const entryEnd = (spec, id, e) => {
  const holder = e.to || e.holder;
  // C3 G1: carry (object_state films only; other contracts have none, so their state is as before).
  const carry = e.to && e.to !== e.holder ? e.to_carry : (e.to_carry ?? e.carry);
  return { holder, at: holder === 'ground' ? (e.at ?? null) : null, state: e.to_state ?? stateOf(spec, id, e), where: e.where || '', ...(carry ? { carry } : {}) };
};
const sig = (s) => `${s.holder}|${s.at ?? ''}|${s.state ?? ''}`;
// 'same' | 'differs' | 'unknown' (one side names a place or a state the other does not).
export function compareStates(a, b, aLoc, bLoc, samePlace = (x, y) => x === y) {
  if (a.holder !== b.holder) return 'differs';
  if (a.holder === 'ground' && aLoc && bLoc && !samePlace(aLoc, bLoc)) return 'differs';
  let unknown = false;
  for (const k of ['at', 'state']) {
    if (a[k] != null && b[k] != null) { if (a[k] !== b[k]) return 'differs'; } else if (a[k] != null || b[k] != null) unknown = true;
  }
  return unknown ? 'unknown' : 'same';
}
const describe = (s) => (s.holder === 'ground' ? `on the ground${s.at ? ` at ${s.at}` : ''}` : s.holder === null ? 'undecided' : `with ${s.holder}`) + (s.state ? ` (${s.state})` : '');

export function buildWorld({ film, script, contracts, spec }) {
  // Continuity V1.1 extends this same fold with people (presence, anchor, posture, facing, appearance) and
  // atomic events; films without the flag take the object-only fold below, unchanged.
  if (continuityEnabled(film)) return buildWorldV11({ film, script, contracts, spec });
  return foldObjects({ film, script, contracts, spec });
}
// `boundaries` (V1.1 only): scene key -> 'first' | 'continuous' | 'gap' | 'location_change'. Without it the
// boundary is read from the heading as before (CONTINUOUS, else a time gap). A change of place is a time
// gap for objects (state model §9).
function foldObjects({ film, script, contracts, spec, boundaries = null }) {
  const order = [...(film.scenes || [])];
  const scenes = new Map(); const findings = []; const jumps = []; const reappear = [];
  // references.json locations[].adjoins: IDs that are parts of one physical place (a hut and the yard
  // around it), so an object on the ground in one is the same object, in the same place, for the other.
  const adj = new Map();
  for (const l of spec?.locations || []) for (const o of l.adjoins || []) { (adj.get(l.id) || adj.set(l.id, new Set()).get(l.id)).add(o); (adj.get(o) || adj.set(o, new Set()).get(o)).add(l.id); }
  const samePlace = (a, b) => a === b || !!adj.get(a)?.has(b);
  let cur = new Map(); let wardrobe = new Map(); let incomplete = null;
  order.forEach((key, idx) => {
    const sc = script.scenes.find((s) => s.key === key);
    const c = contracts.get(key);
    const boundary = boundaries?.get(key) ?? (idx === 0 ? 'first' : /CONTINUOUS/i.test(sc?.heading || '') ? 'continuous' : 'gap');
    const timeGap = boundary === 'gap' || boundary === 'location_change';
    // 1. What crosses the boundary into this scene.
    const next = new Map();
    for (const [id, it] of cur) {
      const per = persistenceOf(spec, id, it.at);
      // A personal object nobody holds any more (dropped, kicked away, unlocked) is a loose object from then on.
      const eff = per === 'personal' && !isChar(it.holder) ? 'loose' : per;
      const keep = !timeGap || it.status === 'unresolved' || eff === 'fixture' || eff === 'personal';
      if (!keep) continue;
      const status = it.status === 'unresolved' ? 'unresolved' : (eff === 'loose' && boundary !== 'first') ? 'assumed' : 'carried';
      // How an object is held (carry) crosses only into the same moment; after a time gap it is unknown, also for
      // a CONTINUOUS scene that follows (propsAtStart drops it for the gap scene itself; r040 the-last-key EP18-S2).
      const { carry: _carry, ...kept } = it;
      next.set(id, { ...(timeGap ? kept : it), persistence: per, status });
    }
    const nextW = new Map();
    for (const [who, w] of wardrobe) if (w.persist === 'until_changed' || (w.persist === 'continuous' && timeContinuous(boundary))) nextW.set(who, w);
    if (!c) {
      scenes.set(key, { key, idx, boundary, missing: true });
      if (!incomplete) { incomplete = key; findings.push({ level: 'warn', kind: 'incomplete', scenes: [key], msg: `${key} has no valid Scene Contract yet: what it changes is unknown, so the world after it is incomplete.` }); }
      cur = next; wardrobe = nextW; return;
    }
    const loc = c.location?.id; const chars = new Set((c.characters || []).map((x) => x.id));
    const relevant = (it) => ((it.holder === 'ground' || it.holder === null) && samePlace(it.loc, loc)) || (isChar(it.holder) && chars.has(it.holder));
    const inherited = new Map();
    for (const [id, it] of next) if (relevant(it)) inherited.set(id, { ...it, id });
    const inheritedW = new Map();
    for (const [who, w] of nextW) if (chars.has(who) && !(c.wardrobe_notes || []).some((x) => x.who === who)) inheritedW.set(who, w);
    // 2. This scene's own chains: compare the first state with what came in, then record the end.
    const descs = new Map((c.props || []).map((p) => [p.id, p.desc]));
    for (const id of [...new Set((c.prop_states || []).map((s) => s.prop))]) {
      const ch = chainOf(c, id); const first = ch[0]; const last = ch[ch.length - 1];
      const prev = next.get(id); const f = entryStart(spec, id, first);
      if (prev && prev.holder !== 'offscreen' && prev.status !== 'unresolved' && first.holder !== null) {
        const cmp = compareStates(prev, f, prev.loc, loc, samePlace);
        if (cmp === 'differs') jumps.push({ id, from: prev, to: f, fromScene: prev.from_scene, fromIdx: prev.from_idx, toScene: key, toIdx: idx, toBeat: first.beats[0], assumed: prev.status === 'assumed' });
        else if (cmp === 'unknown' && prev.holder === 'ground') findings.push({ level: 'warn', kind: 'unverifiable', prop: id, scenes: [prev.from_scene, key], msg: `${id}: ${prev.from_scene} ends ${describe(prev)} and ${key} starts ${describe(f)}; one side names a place or state the other does not, so the pipeline cannot tell whether it moved. Add \`at\`/\`state\` to both entries.` });
      }
      // S3 (root-cause audit 2026-11-30): an object left UNDECIDED (open decision) stays undecided across every
      // boundary until a scene shows the change (transfer_quote). A later scene that simply states where it is
      // depends on that decision: its segments are blocked by the same decision id, never PASS.
      if (boundaries && prev && prev.status === 'unresolved' && first.holder !== null && !first.transfer_quote) { // V1.1 films only (V1 output unchanged)
        const blocker = prev.od || prev.blocker || `WS-${id}-undecided`;
        reappear.push({ scene: key, id, beat: first.beats[0], blocker });
        findings.push({ level: 'open', kind: 'unresolved-reappears', prop: id, scenes: [prev.from_scene, key], blocker, msg: `${id} is undecided at the end of ${prev.from_scene} (${blocker}); ${key} states it ${describe(f)} from beat ${first.beats[0]} without showing the change: render of that scene waits for ${blocker}.` });
      }
      const lastKnown = [...ch].reverse().find((e) => e.holder !== null);
      const e = entryEnd(spec, id, last);
      const unresolved = last.holder === null;
      next.set(id, { id, ...e, loc, desc: descs.get(id) || prev?.desc || null, from_scene: key, from_idx: idx, from_beat: last.beats[1],
        status: unresolved ? 'unresolved' : 'scripted', persistence: persistenceOf(spec, id, e.at),
        ...(unresolved ? { od: last.open_decision, possibilities: [lastKnown ? entryEnd(spec, id, lastKnown) : prev ? { holder: prev.holder, at: prev.at, state: prev.state } : null].filter(Boolean) } : {}) });
    }
    for (const w of c.wardrobe_notes || []) {
      if (w.reset) nextW.delete(w.who);
      else if (w.persist === 'continuous' || w.persist === 'until_changed') nextW.set(w.who, { who: w.who, text: w.text, persist: w.persist, from_scene: key });
      else nextW.delete(w.who);
    }
    scenes.set(key, { key, idx, boundary, location: loc, inherited, wardrobe: inheritedW, conflicts: reappear.filter((r) => r.scene === key).map((r) => ({ id: r.id, beat: r.beat, blocker: r.blocker, kind: 'unresolved-reappears' })) });
    cur = next; wardrobe = nextW;
  });
  // 3. Changes no scene shows.
  for (const j of jumps) {
    const blocker = `WS-${j.id}-${j.fromScene}>${j.toScene}`;
    const inter = []; let gap = false;
    for (let k = j.fromIdx + 1; k <= j.toIdx; k++) {
      const S = scenes.get(order[k]); if (!S) continue;
      if (S.boundary === 'gap' || S.boundary === 'location_change') gap = true;
      if (k < j.toIdx && !S.missing && S.inherited.has(j.id)) inter.push(order[k]);
    }
    const what = `${j.id} is ${describe(j.from)} at the end of ${j.fromScene} and ${describe(j.to)} from ${j.toScene} beat ${j.toBeat}; no scene shows the change`;
    if (j.assumed) { findings.push({ level: 'warn', kind: 'assumed-moved', prop: j.id, scenes: [j.fromScene, j.toScene], msg: `${what}. Its earlier place was only assumed (loose object, continuous time).` }); continue; }
    if (inter.length) {
      for (const k of inter) {
        const S = scenes.get(k);
        S.inherited.set(j.id, { ...S.inherited.get(j.id), status: 'unresolved', blocker, possibilities: [j.from, j.to] });
      }
      findings.push({ level: 'open', kind: 'unshown-change', prop: j.id, scenes: inter, blocker, msg: `${what}. Its state in ${inter.join(', ')} is undecided: an open decision for the Owner (the pipeline does not choose). Segments there that depend on it are not render-ready.` });
    } else if (gap) {
      findings.push({ level: persistenceOf(spec, j.id, j.from.at) === 'fixture' ? 'warn' : 'info', kind: 'moved-offscreen', prop: j.id, scenes: [j.fromScene, j.toScene], msg: `${what}, between scenes with time passing and no scene in between that shows it: accepted as an off-screen change.` });
    } else {
      scenes.get(j.toScene).conflicts.push({ id: j.id, beat: j.toBeat, blocker });
      findings.push({ level: 'conflict', kind: 'unshown-change', prop: j.id, scenes: [j.toScene], blocker, msg: `${what}, and no time passes (CONTINUOUS). Either a transfer is missing from a contract or one of the two states is wrong: an Owner decision.` });
    }
  }
  return { order, scenes, findings, incomplete };
}

// The objects one segment can show: this contract's chains plus what was inherited, as spans over the
// segment's beats. An inherited state applies until the contract's own chain for that object starts.
export function segmentWorld(world, key, contract, seg, spec) {
  const S = world.scenes.get(key);
  if (!S || S.missing) return { scene: key, segment: seg.segment, location: contract.location?.id, items: [], wardrobe: [], conflicts: [], incomplete: true };
  const [from, to] = seg.beats; const items = [];
  const descs = new Map((contract.props || []).map((p) => [p.id, p.desc]));
  const ids = new Set([...S.inherited.keys(), ...(contract.prop_states || []).map((s) => s.prop)]);
  for (const id of ids) {
    const ch = chainOf(contract, id); const inh = S.inherited.get(id);
    const firstBeat = ch.length ? ch[0].beats[0] : Infinity;
    const spans = [];
    if (inh && from < firstBeat) spans.push({ beats: [from, Math.min(to, firstBeat - 1)], holder: inh.holder, at: inh.at ?? null, state: inh.state ?? null, where: inh.where || '', source: 'inherited', status: inh.status, from_scene: inh.from_scene, ...(inh.blocker ? { blocker: inh.blocker } : {}), ...(inh.od ? { od: inh.od } : {}), ...(inh.possibilities ? { possibilities: inh.possibilities } : {}) });
    ch.forEach((e, k) => {
      if (!(e.beats[1] >= from && e.beats[0] <= to)) return;
      const st = entryStart(spec, id, e); const en = entryEnd(spec, id, e);
      // An undecided entry can be in the state it was last known in (earlier entry, else what was inherited).
      const before = ch.slice(0, k).reverse().find((x) => x.holder !== null);
      const possibilities = e.holder === null ? [before ? entryEnd(spec, id, before) : inh && inh.status !== 'unresolved' ? { holder: inh.holder, at: inh.at ?? null, state: inh.state ?? null } : null].filter(Boolean).concat(inh?.status === 'unresolved' && !before ? inh.possibilities || [] : []) : undefined;
      spans.push({ beats: [Math.max(from, e.beats[0]), Math.min(to, e.beats[1])], ...st, end: en, source: 'contract', status: e.holder === null ? 'unresolved' : 'scripted', ...(e.open_decision ? { od: e.open_decision } : {}), ...(possibilities ? { possibilities } : {}) });
    });
    if (!spans.length && ch.length && ch[ch.length - 1].beats[1] < from) {
      const en = entryEnd(spec, id, ch[ch.length - 1]);
      spans.push({ beats: [from, to], ...en, source: 'contract', status: en.holder === null ? 'unresolved' : 'scripted' });
    }
    if (!spans.length) continue;
    const sigs = new Set(spans.flatMap((s) => [sig(s), ...(s.end ? [sig(s.end)] : [])]));
    const rank = { unresolved: 4, assumed: 3, carried: 2, scripted: 1 };
    const status = spans.map((s) => s.status).sort((a, b) => rank[b] - rank[a])[0];
    items.push({ id, desc: descs.get(id) || inh?.desc || id, persistence: persistenceOf(spec, id, spans[0].at), status, changing: sigs.size > 1, inherited: spans.some((s) => s.source === 'inherited'), spans });
  }
  const conflicts = (S.conflicts || []).filter((x) => x.beat >= from && x.beat <= to);
  return { scene: key, segment: seg.segment, location: contract.location?.id, items, wardrobe: [...S.wardrobe.values()], conflicts };
}

// What the Shot Plan must know beyond its own contract: the lock records this, so a plan written
// before an inherited fact existed (or changed) is STALE; an empty digest means nothing new.
// Contract-own facts are already locked through the contract; "assumed" loose objects are hints the
// plan need not follow, so neither makes a plan STALE.
// An object the chosen location image already shows (and that does not change here) is carried by the
// image whatever the plan lists, so it is left out too; a different image choice changes the digest.
export function worldDigest(sw, depicted = []) {
  const facts = (sw?.items || []).filter((it) => !(depicted.includes(it.id) && !it.changing)).map((it) => ({ id: it.id, spans: it.spans.filter((s) => s.source === 'inherited' && s.status !== 'assumed').map((s) => ({ beats: s.beats, holder: s.holder, at: s.at ?? null, state: s.state ?? null, status: s.status, blocker: s.blocker || s.od || null })) }))
    .filter((x) => x.spans.length).sort((a, b) => (a.id < b.id ? -1 : 1));
  const w = (sw?.wardrobe || []).map((x) => ({ who: x.who, text: x.text })).sort((a, b) => (a.who < b.who ? -1 : 1));
  return JSON.stringify({ facts, wardrobe: w, conflicts: (sw?.conflicts || []).map((x) => x.blocker) });
}
export const EMPTY_WORLD_DIGEST = JSON.stringify({ facts: [], wardrobe: [], conflicts: [] });

// State of one object at a script beat: the contract first, then what was inherited (world on).
export function worldStateAt(contract, sw, prop, beat) {
  const own = propStateAt(contract, prop, beat);
  if (own) return own;
  const it = sw?.items.find((x) => x.id === prop);
  const sp = it?.spans.find((s) => s.beats[0] <= beat && beat <= s.beats[1]) || (it && it.spans.find((s) => s.source === 'inherited'));
  if (!sp) return null;
  return { prop, beats: sp.beats, holder: sp.status === 'unresolved' ? null : sp.holder, inherited: true, status: sp.status, open_decision: sp.od || sp.blocker || null };
}

// Contract brief section (world on): what the scene inherits, and the delta rule.
export function inheritedBrief(world, key, spec) {
  const S = world?.scenes.get(key);
  if (!S || S.missing) return '';
  const rows = [...S.inherited.values()].map((it) => `- ${it.id} (${it.persistence}, ${it.status}${it.from_scene ? ` from ${it.from_scene}` : ''}): ${describe(it)}${it.where ? ` — ${it.where}` : ''}${it.blocker ? ` — UNDECIDED (${it.blocker})` : it.od ? ` — UNDECIDED (${it.od})` : ''}`);
  const w = [...S.wardrobe.values()].map((x) => `- ${x.who} (from ${x.from_scene}, ${x.persist}): ${x.text}`);
  const pending = world.incomplete && world.order.indexOf(world.incomplete) < S.idx ? `\nIncomplete: ${world.incomplete} has no valid contract yet, so this list may miss changes made there.\n` : '';
  return `
## Inherited at scene start (code, from earlier contracts in film order; boundary: ${S.boundary})
${rows.join('\n') || '- nothing'}
${w.length ? `Wardrobe carried:\n${w.join('\n')}\n` : ''}${pending}
Write only what this scene's script changes. An inherited object you do not list stays as above; it is not removed by leaving it out. If the script shows it in another place, state or hand, write that state with its quote; add \`transfer_quote\` when the script shows the change. If the script contradicts an inherited state without showing the change, record an open decision. Never remove an object without a quote. Optional fields per prop_states entry: \`at\` (the prop ID or zone it lies in or on), \`state\` (one word, e.g. shrouded, standing) and \`to_state\` (its state at the end of the entry).
`;
}

export function contractBrief(scene, film, assetIds, inherited = '') {
  const beats = scene.beats.map((b) => b.kind === 'line'
    ? `${b.n}. LINE ${b.speakerLabel}${b.parenthetical ? ` (${b.parenthetical})` : ''}${b.channel ? ` [channel: ${b.channel}]` : ''}: "${b.text}"`
    : `${b.n}. ACTION: ${b.text}`).join('\n');
  return `# Brief: Scene Contract ${scene.key}

You are the lead. Write \`contracts/${scene.key}.json\` (one file, JSON). Copy facts from the script; never add events.
Then run the pipeline again: \`node src/cli.mjs run ${film.dir}\`.

## Script (${scene.heading})
Listed characters: ${scene.listed.join(', ') || '(none)'}
${beats}

## Reference images available (asset ids)
${assetIds.join(', ')}

## What the contract must hold
- \`characters\` [{id, name (short name used in the prompt), role}], \`location\` {id, name, desc (noun phrase for the binding line), light (one prompt sentence)}, \`props\` [{id, desc}].
- \`wardrobe_notes\` [{who, text (one prompt sentence), quote (verbatim)}]: only what the script states that an image may not show.
- \`beat_timing\` [{beat, action_s}] for every ACTION beat: seconds the action needs on screen.
- \`staging\`: {positions: [{who, text (one prompt sentence), level, side_in_two_shots?, from_beat?, quote?}], fixed: [prompt sentences that stay true], moves: [] (only scripted moves, each with a verbatim quote), origin "script"|"ai", why}. Where the script is silent choose ONE arrangement for the whole scene and say why; it is listed for the Owner. When a position carries meaning (higher/lower, near/far, who blocks whom), name in its \`text\` the physical thing that creates it (a step, an edge, a doorway, a desk), and check every position against the location description and image: a position must be one place a person can stand, not two places that are apart in the location. If the location gives the relation only weakly, say so in \`why\`.
- \`emotional_turns\` [{beat, type, what, evidence?}]: only the scene's MAIN turns (each changes the situation for the rest of the scene; the segmenter cuts after them). type ∈ ${TURN_TYPES.join(' | ')}. Keep these apart:
  state_change = someone's feeling changes, power does not; resistance = the weaker side refuses or defies, the stronger side still holds its tools; power_reversal = the ability to impose passes to the other side inside this scene (needs a verbatim \`evidence\` quote); payoff is a rhythm beat, not a turn type.
- \`prop_states\` [{prop, beats:[from,to], holder (character id | "ground" | "offscreen" | null), to?, where?, origin:"script", quote, transfer_quote?, open_decision?}]: a continuous chain from the prop's first beat to the end of the scene. If the script never shows how a prop changes hands, write that range with holder null and an open decision. Never pick a transfer yourself, and never treat "not shown" as resolved.
- \`open_decisions\` [{id, what, options:[{key, text, adds_event, changes_meaning}], affects, status:"open", listed_for_owner:true}].
- \`inner\` [{who, wants, hides}], \`audience\` (one sentence), \`continuity\` {from_previous_scene?, to_next_scene?}, \`sensitive\` [], \`failure_flags\` [].

Every \`quote\`, \`transfer_quote\` and \`evidence\` must be copied verbatim from the script above (the validator checks).
${inherited}`;
}

// ==== Continuity V1.1, P2: one ledger for people and objects, atomic events, segment slice =============
// Reached only through buildWorld() of a film with "continuity": "v1.1" (or directly by tests). The object
// fold above (fixture / personal / loose, WS- blockers) is reused unchanged; V1.1 adds people to the same
// world: scene_presence, anchor (+ phrase), posture, facing, and the appearance attributes the reference
// spec tracks (characters[].tracked). Rules: CONTINUITY_STATE_MODEL_V1.1.md §3–§9. Nothing here edits a
// contract, adds an event or decides an open state: what the data gets wrong becomes a finding (the
// linter turns findings into B/W codes in P3). Not tracked: gaze, expression, small head/hand moves,
// passing postures (they never reach the ledger because no event can carry them).

// Event ids (code-assigned, stable: scene, beat, order, entity, attr; never the position in a list).
//   EVT-<scene>-B<beat 2 digits>[-<order>]-<ENTITY>-<ATTR>   e.g. EVT-EP01-S3-B07-2-SAMUEL-ANCHOR
//   EVT-<scene>-INIT-<ENTITY>-INITIAL (an initial[] entry)    EVT-<scene>-INIT-<ENTITY>-<ATTR> (initial event)
// ATTR is ENTER / EXIT for scene_presence; AT (holder or place) / STATE for a prop change.
const idTag = (id) => String(id ?? '').replace(/^(CHAR|PROP|LOC)-/, '').toUpperCase();
export function eventIdFor(sceneKey, e) {
  const when = e.initial ? 'INIT' : `B${String(e.beat).padStart(2, '0')}${Number.isInteger(e.order) ? `-${e.order}` : ''}`;
  const what = e.attr === 'scene_presence' ? String(e.kind || (e.to === 'present' ? 'enter' : 'exit')).toUpperCase() : String(e.attr).toUpperCase();
  return `EVT-${sceneKey}-${when}-${idTag(e.who)}-${what}`;
}

// Prop changes as atomic events, exactly once each: a chain entry that opens in a state different from
// how the previous entry ended (the scene's own opening entry at beat 1 is a start state, not a change),
// and an entry whose `to` / `to_state` really changes something at its last beat. So "[1,7] Samuel, to
// ground" + "[8,10] ground" is ONE change, at beat 7. The B12 order check counts these same events.
export function propChangeEvents(c, spec = null) {
  const out = [];
  const entries = (c?.prop_states || []).filter((s) => s && typeof s.prop === 'string' && Array.isArray(s.beats) && Number.isInteger(s.beats[0]) && Number.isInteger(s.beats[1]));
  for (const pid of [...new Set(entries.map((s) => s.prop))]) {
    let before = null;
    entries.filter((s) => s.prop === pid).sort((a, b) => a.beats[0] - b.beats[0]).forEach((s, k) => {
      const { where: _w1, ...st } = entryStart(spec, pid, s); const { where: _w2, ...en } = entryEnd(spec, pid, s);
      const mk = (beat, edge, to, from) => ({
        kind: 'prop', who: pid, attr: from && from.holder === to.holder && (from.at ?? null) === (to.at ?? null) ? 'state' : 'at',
        // C3 G5: an entry that starts and ends in one beat changes twice there (taken, then dropped); its end edge folds
        // at `to_order` (object_state contracts only write it; without it the order is as before).
        beat, ...(Number.isInteger(edge === 'end' && Number.isInteger(s.to_order) ? s.to_order : s.order) ? { order: edge === 'end' && Number.isInteger(s.to_order) ? s.to_order : s.order } : {}), to, from, edge, entry_beats: s.beats,
        origin: s.origin ?? null, cause: { origin: s.origin ?? null, ...(s.transfer_quote || s.quote ? { quote: s.transfer_quote || s.quote } : {}), ...(s.decision ? { decision: s.decision } : {}) },
        ...(s.holder === null && s.open_decision ? { od: s.open_decision } : {}),
        source: `prop_states ${pid} ${JSON.stringify(s.beats)} ${edge}`,
      });
      const opening = k === 0 && s.beats[0] === 1;
      const cmp = before ? compareStates(st, before) : 'differs';
      if (!opening && (cmp === 'differs' || (cmp === 'same' && (st.carry ?? null) !== (before?.carry ?? null)))) out.push(mk(s.beats[0], 'start', st, before));
      else if (!opening && cmp === 'unknown') {
        // Same holder, one side only names a place or state the other leaves open: a more precise
        // description of the same state, not a second change. It completes the change that led here.
        const last = out.findLast((x) => x.who === pid);
        if (last) last.to = { holder: last.to.holder, at: last.to.at ?? st.at ?? null, state: last.to.state ?? st.state ?? null };
      }
      if ((s.to && s.to !== s.holder) || (s.to_state && s.to_state !== st.state) || (s.to_carry && s.to_carry !== (st.carry ?? null))) out.push(mk(s.beats[1], 'end', en, st));
      before = en;
    });
  }
  return out;
}

// Persistence of an appearance value, by the nature of the state (state model §5.2), with a trace. An
// event's own `persistence` overrides it. `segment_scope`: tears, sweat, spit end with the segment that
// shows them (at most), unless the contract gives another persistence.
const APPEARANCE_DEFAULTS = [
  { re: /(^|_)(scar|scars|tattoo|tattoos|burn|burns|brand|birthmark)(_|$)/, persistence: 'permanent', rule: 'scar-tattoo-burn' },
  { re: /(^|_)(wet|soaked|damp|drenched)(_|$)/, persistence: 'until_gap', rule: 'wet' },
  { re: /(^|_)(blood|bloody|bloodied|mud|muddy|dirt|dirty|dust|dusty|grime|soot)(_|$)/, persistence: 'until_gap', rule: 'blood-mud' },
  { re: /(^|_)(spit|tears|tearful|sweat|sweaty)(_|$)/, persistence: 'until_event', rule: 'tears-sweat-spit', segment: true },
];
export function appearancePolicy(attr, explicit) {
  if (explicit) return { persistence: explicit, policy: 'event', segment_scope: false };
  const d = APPEARANCE_DEFAULTS.find((x) => x.re.test(attr));
  return d ? { persistence: d.persistence, policy: `default(${d.rule})`, segment_scope: !!d.segment } : { persistence: 'until_changed', policy: 'default(clothing-bandage)', segment_scope: false };
}

// Boundary between two scenes (state model §9): a change of place, then the contract's time_passes, then
// the heading (CONTINUOUS; LATER / NEXT DAY …; a different time of day). A heading that decides nothing is a
// time gap with a warning.
const TIME_PASSES_RE = /\b(LATER|NEXT\s+(DAY|MORNING|NIGHT|EVENING)|THE\s+NEXT|(DAYS?|WEEKS?|MONTHS?|YEARS?)\s+(LATER|AFTER)|THAT\s+NIGHT|EARLIER|FLASHBACK|MONTAGE)\b/i;
const headTime = (h) => { const parts = String(h || '').split(/\s[—–-]\s/); return parts.length > 1 ? parts[parts.length - 1].trim().toUpperCase() : ''; };
// The time of day a heading gives. "CONTINUOUS", "LATER", "MOMENTS LATER" are not a time of day: the scene keeps
// the time of the scene before it (S1, root-cause audit 2026-11-30: "CONTINUOUS -> NIGHT" was read as a time gap).
const NOT_A_TIME = /^(CONTINUOUS|LATER|MOMENTS LATER|SAME TIME|SAME)$/i;
export const effectiveTime = (heading, prevTime = '') => { const t = headTime(heading); return !t || NOT_A_TIME.test(t) || TIME_PASSES_RE.test(t) ? prevTime : t; };
// Boundary between two scenes (S1): time (continuous | gap | undecided) and place (same | moved), decided by ONE
// function for the brief, the fold, the linter and the gate. Order: the contract's time_passes (it wins, also when
// the place changes), then the heading (CONTINUOUS; LATER, NEXT DAY, MONTAGE, ...; a different time of day).
// kinds: first | continuous (same moment, same place) | continuous_move (same moment, another place) |
//        gap (time passes, same place) | location_change (time passes, another place).
// undecided: nothing decides the time; the kind is a gap and the scene's first segment is REVIEW (never PASS).
// place_known false: the contract (its location) is not written yet; the brief says what a move would mean.
export function sceneBoundaryV11({ prev, scene, prevContract, contract, samePlace = (x, y) => x === y, prevTime = null }) {
  if (!prev) return { kind: 'first', time: 'first', place: 'first', reason: 'first scene in film order' };
  const a = prevContract?.location?.id; const b = contract?.location?.id;
  const moved = !!(a && b && !samePlace(a, b));
  const place = !contract ? 'unknown' : moved ? 'moved' : 'same';
  const mk = (time, reason, extra = {}) => ({ kind: time === 'continuous' ? (moved ? 'continuous_move' : 'continuous') : (moved ? 'location_change' : 'gap'), time, place, reason, ...(place === 'unknown' ? { place_known: false } : {}), ...extra });
  if (contract?.time_passes === true) return mk('gap', 'contract time_passes: true');
  if (contract?.time_passes === false) return mk('continuous', 'contract time_passes: false');
  const h = scene?.heading || '';
  if (/CONTINUOUS/i.test(h)) return mk('continuous', 'heading CONTINUOUS');
  if (TIME_PASSES_RE.test(h)) return mk('gap', 'heading: time passes');
  const t0 = prevTime ?? effectiveTime(prev.heading); const t1 = headTime(h);
  if (t0 && t1 && t0 !== t1) return mk('gap', `time of day ${t0} -> ${t1}`);
  return mk('undecided', t0 && t1 ? `the heading does not decide (${t0} -> ${t1}, same time of day); treated as a time gap` : 'the heading does not decide; treated as a time gap', { undecided: true });
}
// Same moment (no time passes): continuous and continuous_move. Positions carry only for continuous (same place).
export const timeContinuous = (kind) => kind === 'continuous' || kind === 'continuous_move';

// The scene's events in fold order (beat, then order; source order only when B12 already failed).
const foldOrder = (a, b) => a.beat - b.beat || (a.order ?? 0) - (b.order ?? 0) || a.seq - b.seq;
export function contractEvents(c, sceneKey, spec = null) {
  const events = []; const initials = []; const findings = [];
  const f = (level, kind, msg, extra = {}) => findings.push({ level, kind, scenes: [sceneKey], msg, ...extra });
  (Array.isArray(c?.initial) ? c.initial : []).forEach((x, i) => initials.push({
    event_id: eventIdFor(sceneKey, { initial: true, who: x?.who, attr: 'initial' }), scene: sceneKey, kind: 'initial', who: x?.who, attr: 'initial',
    initial_state: x?.initial_state || {}, origin: x?.cause?.origin ?? null, source: `initial[${i}]`, seq: i,
  }));
  (Array.isArray(c?.state_events) ? c.state_events : []).forEach((e, i) => {
    if (!e || typeof e.attr !== 'string' || !e.attr) return;
    const structural = STRUCTURAL_ATTRS.includes(e.attr);
    const base = {
      scene: sceneKey, kind: e.initial === true ? 'initial-event' : 'person', who: e.who, attr: e.attr, to: e.to,
      ...('from' in e ? { from_expected: e.from } : {}), ...(e.kind ? { presence: e.kind } : {}), ...(e.initial_state ? { initial_state: e.initial_state } : {}),
      ...(e.phrase ? { phrase: e.phrase } : {}), ...(e.via ? { via: e.via } : {}), ...(e.look_note ? { look_note: e.look_note } : {}),
      origin: e.cause?.origin ?? null, cause: e.cause ?? null, ...(structural ? {} : appearancePolicy(e.attr, e.persistence)),
      ...(e.representation ? { representation: e.representation } : {}), source: `state_events[${i}]`, seq: i,
    };
    if (e.initial === true) initials.push({ ...base, event_id: eventIdFor(sceneKey, e), seq: 1000 + i });
    else if (Number.isInteger(e.beat)) events.push({ ...base, event_id: eventIdFor(sceneKey, e), beat: e.beat, ...(Number.isInteger(e.order) ? { order: e.order } : {}), ...(Number.isInteger(e.until_beat) ? { until_beat: e.until_beat } : {}), land: Number.isInteger(e.until_beat) ? e.until_beat : e.beat });
  });
  propChangeEvents(c, spec).forEach((p, j) => events.push({ ...p, scene: sceneKey, event_id: eventIdFor(sceneKey, p), land: p.beat, seq: 2000 + j }));
  events.sort(foldOrder);
  const byBeat = new Map();
  for (const e of events) (byBeat.get(e.beat) || byBeat.set(e.beat, []).get(e.beat)).push(e);
  for (const [beat, list] of byBeat) if (list.length > 1 && list.some((e) => !Number.isInteger(e.order))) f('conflict', 'order-missing', `beat ${beat} has ${list.length} events and not all have "order": folded in source order until the contract gives one (B12)`, { beat, events: list.map((e) => e.event_id) });
  const seen = new Map();
  for (const e of [...initials, ...events]) {
    const n = (seen.get(e.event_id) || 0) + 1; seen.set(e.event_id, n);
    if (n > 1) { f('conflict', 'event-id-collision', `${e.event_id} names two events (same beat, order, entity, attr); the second is ${e.event_id}~${n}`, { event_id: e.event_id }); e.event_id = `${e.event_id}~${n}`; }
  }
  return { events, initials, findings };
}

// ---- Ledger snapshots ------------------------------------------------------------------------------
// snapshot = { people: {CHAR-ID: person}, props: {PROP-ID: {holder, at, state, status, od?, blocker?, trace}} }
// person   = { presence, anchor, phrase, posture, facing, appearance: {attr: value}, trace: {key: source} }
// A trace says where a value comes from: an event (event_id, scene, beat, source in the contract, origin),
// the catalog (references.json tracked initial), a reset at a boundary, or inheritance.
const POS_KEYS = ['anchor', 'phrase', 'posture', 'facing'];
const cloneSnap = (s) => JSON.parse(JSON.stringify(s));
function catalogOf(spec) {
  const m = new Map();
  for (const ch of spec?.characters || []) {
    const t = ch?.tracked && typeof ch.tracked === 'object' && !Array.isArray(ch.tracked) ? ch.tracked : {};
    m.set(ch.id, Object.fromEntries(Object.entries(t).filter(([, d]) => d && typeof d.initial === 'string').map(([a, d]) => [a, d.initial])));
  }
  return m;
}
function newPerson(who, catalog) {
  const values = catalog?.get(who) || {};
  return { presence: 'absent', anchor: null, phrase: null, posture: null, facing: null, appearance: { ...values },
    trace: Object.fromEntries(Object.keys(values).map((a) => [`appearance.${a}`, { source: 'catalog', ...appearancePolicy(a) }])) };
}
const personOf = (snap, who, catalog) => (snap.people[who] ||= newPerson(who, catalog));
const traceOf = (ev, extra = {}) => ({ source: 'event', event_id: ev.event_id, scene: ev.scene, beat: ev.beat ?? null, land: ev.land ?? null, origin: ev.origin ?? null, from: ev.source, ...extra });
function revertAppearance(p, who, a, catalog, why, scene) {
  const t = p.trace[`appearance.${a}`] || {};
  const initial = catalog?.get(who)?.[a];
  const previous = p.appearance[a];
  if (initial !== undefined) p.appearance[a] = initial; else delete p.appearance[a];
  p.trace[`appearance.${a}`] = { source: 'reset', reset: why, scene, previous, persistence: t.persistence ?? null, policy: t.policy ?? null, ...(initial !== undefined ? { to: 'catalog' } : {}) };
}

// One event onto a snapshot. `report(level, kind, msg, extra)` records data problems for the linter.
function applyEvent(snap, ev, catalog, report = () => {}) {
  if (ev.kind === 'prop') {
    snap.props[ev.who] = { holder: ev.to.holder, at: ev.to.at ?? null, state: ev.to.state ?? null, ...(ev.to.carry ? { carry: ev.to.carry } : {}), status: ev.to.holder === null ? 'unresolved' : 'scripted', ...(ev.od ? { od: ev.od } : {}), trace: traceOf(ev) };
    return;
  }
  const p = personOf(snap, ev.who, catalog);
  const x = { who: ev.who, attr: ev.attr, event_id: ev.event_id, beat: ev.beat ?? null };
  if (ev.attr === 'scene_presence') {
    if (ev.to === 'present') {
      if (p.presence === 'present') report('conflict', 'enter-while-present', `${ev.event_id}: ${ev.who} enters but is already present`, x);
      const s = ev.initial_state || {};
      p.presence = 'present';
      for (const k of POS_KEYS) p[k] = s[k] ?? null;
      if (s.side) p.side = s.side; else delete p.side;
      p.trace.presence = traceOf(ev);
      for (const k of POS_KEYS) p.trace[k] = traceOf(ev, { via: 'initial_state' });
    } else {
      if (p.presence !== 'present') report('conflict', 'exit-while-absent', `${ev.event_id}: ${ev.who} exits but is not present`, x);
      p.presence = 'absent'; p.trace.presence = traceOf(ev); delete p.side;
      for (const k of POS_KEYS) { p[k] = null; p.trace[k] = traceOf(ev, { cleared: 'exit' }); }
    }
    return;
  }
  const structural = STRUCTURAL_ATTRS.includes(ev.attr);
  if (p.presence !== 'present' && ev.kind !== 'initial-event') report('warn', 'change-while-absent', `${ev.event_id}: ${ev.who} changes ${ev.attr} while not present in the scene`, x);
  const cur = structural ? p[ev.attr] : p.appearance[ev.attr];
  if ('from_expected' in ev && ev.from_expected !== (cur ?? null)) report('conflict', 'from-mismatch', `${ev.event_id}: from "${ev.from_expected}" but the ledger has ${JSON.stringify(cur ?? null)}`, { ...x, ledger: cur ?? null, from: ev.from_expected });
  if (ev.attr === 'anchor') { delete p.side; p.anchor = ev.to; p.phrase = ev.phrase ?? null; p.trace.anchor = traceOf(ev); p.trace.phrase = traceOf(ev); }
  else if (ev.attr === 'posture') { p.posture = ev.to; p.trace.posture = traceOf(ev); }
  else if (ev.attr === 'facing') { p.facing = ev.to === 'none' ? null : ev.to; p.trace.facing = traceOf(ev); }
  else { p.appearance[ev.attr] = ev.to; p.trace[`appearance.${ev.attr}`] = traceOf(ev, { persistence: ev.persistence, policy: ev.policy, segment_scope: !!ev.segment_scope, ...(ev.representation ? { representation: ev.representation } : {}) }); }
}

// People across a scene boundary. continuous: everything carries (a segment-scoped value has already ended
// with its segment). first / gap / location_change: everyone absent; anchor, posture, facing reset;
// appearance by persistence (until_gap ends; until_changed, until_event and permanent carry).
function crossPeople(people, boundary, sceneKey, catalog) {
  const out = cloneSnap(people);
  const timeGap = !timeContinuous(boundary); // S1: continuous_move is the same moment (mud and blood stay)
  const reset = boundary !== 'continuous'; // another place or time: nobody is there until initial[] says so
  for (const [who, p] of Object.entries(out)) {
    for (const a of Object.keys(p.appearance)) {
      const t = p.trace[`appearance.${a}`] || {};
      if (t.segment_scope) revertAppearance(p, who, a, catalog, `end of segment (${t.policy})`, sceneKey);
      else if (timeGap && t.persistence === 'until_gap') revertAppearance(p, who, a, catalog, `${boundary} (until_gap, ${t.policy})`, sceneKey);
    }
    if (reset) {
      if (p.presence === 'present') p.trace.presence = { source: 'reset', reset: boundary, scene: sceneKey, policy: 'default(presence)' };
      p.presence = 'absent';
      for (const k of POS_KEYS) { if (p[k] !== null) p.trace[k] = { source: 'reset', reset: boundary, scene: sceneKey, previous: p[k], policy: k === 'facing' ? 'default(facing)' : 'default(position-posture)' }; p[k] = null; }
    }
  }
  return out;
}

// Objects when the scene starts: what the object fold carried in, then the contract's own opening entries.
function propsAtStart(S, c, sceneKey, spec) {
  const props = {};
  // C3 G1: how an object is held carries only into the same moment; after a time gap or a change of place it is unknown.
  for (const [id, it] of S?.inherited || new Map()) props[id] = { holder: it.holder ?? null, at: it.at ?? null, state: it.state ?? null, ...(it.carry && timeContinuous(S.boundary) ? { carry: it.carry } : {}), status: it.status, ...(it.od ? { od: it.od } : {}), ...(it.blocker ? { blocker: it.blocker } : {}), trace: { source: 'inherited', scene: it.from_scene ?? null } };
  for (const pid of [...new Set((c.prop_states || []).map((s) => s.prop))]) {
    const first = chainOf(c, pid)[0];
    if (!first || first.beats?.[0] !== 1) continue;
    const { where: _w, ...st } = entryStart(spec, pid, first);
    props[pid] = { ...st, status: first.holder === null ? 'unresolved' : 'scripted', ...(first.holder === null && first.open_decision ? { od: first.open_decision } : {}), trace: { source: 'contract', scene: sceneKey, from: `prop_states ${pid} ${JSON.stringify(first.beats)}` } };
  }
  return props;
}

// initial[] and initial events at scene start. In a continuous scene a person already present keeps the
// inherited canon; a different anchor/posture/facing written there is a conflict (B2/B3/B8 in P3).
function applyInitials(snap, initials, boundary, sceneKey, catalog, report) {
  for (const x of initials.filter((i) => i.kind === 'initial')) {
    const p = personOf(snap, x.who, catalog); const s = x.initial_state || {};
    if (boundary === 'continuous' && p.presence === 'present') {
      for (const k of ['anchor', 'posture', 'facing']) if (k in s && s[k] !== p[k]) report('conflict', 'redeclared', `${x.event_id}: ${x.who} is inherited ${k} ${JSON.stringify(p[k])}; initial[] writes ${JSON.stringify(s[k])} with no event (inherited canon kept)`, { who: x.who, attr: k, inherited: p[k], declared: s[k], event_id: x.event_id });
      continue;
    }
    p.presence = 'present'; p.trace.presence = traceOf(x);
    for (const k of POS_KEYS) { p[k] = s[k] ?? null; p.trace[k] = traceOf(x, { via: 'initial_state' }); }
    if (s.side) p.side = s.side; else delete p.side;
  }
  for (const e of initials.filter((i) => i.kind === 'initial-event')) applyEvent(snap, e, catalog, report);
}

function stateAfter(rec, beat, catalog, { segFrom = null, report } = {}) {
  const snap = cloneSnap(rec.start);
  for (const e of rec.events) if (e.land <= beat) applyEvent(snap, e, catalog, report);
  if (segFrom !== null) expireSegmentScoped(snap, segFrom, rec.key, catalog);
  return snap;
}
// Tears, sweat, spit set by an event that completed before this segment have ended with that segment.
function expireSegmentScoped(snap, segFrom, sceneKey, catalog) {
  for (const [who, p] of Object.entries(snap.people)) for (const a of Object.keys(p.appearance)) {
    const t = p.trace[`appearance.${a}`];
    // land 0 = set at scene start (initial event): it belongs to the scene's first segment.
    if (t?.segment_scope && t.scene === sceneKey && segFrom > Math.max(t.land ?? 0, 1)) revertAppearance(p, who, a, catalog, `end of segment (${t.policy})`, sceneKey);
  }
}

export function buildWorldV11({ film, script, contracts: inContracts, spec }) {
  // C3 G1: without film.json "object_state": "v1" the fold never reads carry (a contract that has it anyway folds as before).
  const os = objectStateOn(film);
  const contracts = os ? inContracts : stripCarry(inContracts);
  const order = [...(film.scenes || [])];
  const adj = new Map();
  for (const l of spec?.locations || []) for (const o of l.adjoins || []) { (adj.get(l.id) || adj.set(l.id, new Set()).get(l.id)).add(o); (adj.get(o) || adj.set(o, new Set()).get(o)).add(l.id); }
  const samePlace = (a, b) => a === b || !!adj.get(a)?.has(b);
  const boundaries = new Map(); const info = new Map(); const extra = [];
  let prevTime = '';
  order.forEach((key, idx) => {
    const sc = script.scenes.find((s) => s.key === key); const prev = idx ? script.scenes.find((s) => s.key === order[idx - 1]) : null;
    const b = sceneBoundaryV11({ prev, scene: sc, prevContract: idx ? contracts.get(order[idx - 1]) : null, contract: contracts.get(key), samePlace, prevTime });
    prevTime = effectiveTime(sc?.heading, prevTime);
    boundaries.set(key, b.kind); info.set(key, b);
    if (b.undecided) extra.push({ level: 'warn', kind: 'boundary-undecided', scenes: [key], msg: `${key}: ${b.reason} ("${sc?.heading || ''}"). Set time_passes in the contract if time does not pass.` });
  });
  const world = foldObjects({ film, script, contracts, spec, boundaries });
  const catalog = catalogOf(spec);
  let people = {};
  for (const who of catalog.keys()) people[who] = newPerson(who, catalog);
  for (const key of order) {
    const S = world.scenes.get(key); const c = contracts.get(key); const b = info.get(key);
    const startPeople = crossPeople(people, b.kind, key, catalog);
    const findings = [];
    const report = (level, kind, msg, x = {}) => findings.push({ level, kind, scenes: [key], msg, ...x });
    if (!c || S?.missing) {
      S.ledger = { key, boundary: b.kind, boundary_reason: b.reason, missing: true, start: { people: startPeople, props: {} }, initials: [], events: [], end: { people: startPeople, props: {} }, findings };
      people = startPeople; continue;
    }
    const ev = contractEvents(c, key, spec);
    findings.push(...ev.findings);
    const start = { people: startPeople, props: propsAtStart(S, c, key, spec) };
    applyInitials(start, ev.initials, b.kind, key, catalog, report);
    const rec = { key, boundary: b.kind, boundary_reason: b.reason, location: c.location?.id ?? null, start, initials: ev.initials, events: ev.events, findings };
    // Events of one person and attr must not overlap in time (a multi-beat move still running when the next starts).
    const lastLand = new Map();
    for (const e of ev.events) {
      const k = `${e.who}|${e.attr}`;
      if (lastLand.has(k) && e.beat < lastLand.get(k).land) report('warn', 'event-overlap', `${e.event_id} starts at beat ${e.beat} while ${lastLand.get(k).event_id} still runs to beat ${lastLand.get(k).land}`, { who: e.who, attr: e.attr, event_id: e.event_id });
      lastLand.set(k, e);
    }
    rec.end = stateAfter(rec, Infinity, catalog, { report });
    S.ledger = rec; people = rec.end.people;
    world.findings.push(...findings);
  }
  world.findings.push(...extra);
  return Object.assign(world, { version: CONTINUITY_VERSION, boundaries: info, catalog, ...(os ? { objectState: true } : {}) });
}

// Ledger of a scene after a beat (beat 0 = scene start, after initial[]), for the linter and the briefs.
export function ledgerAt(world, key, beat) {
  const rec = world?.scenes.get(key)?.ledger;
  return rec ? stateAfter(rec, beat, world.catalog) : null;
}

// ---- Segment slice -----------------------------------------------------------------------------------
// slice = { start, events (completing in the segment, fold order), end } over the segment's people and
// objects. start(N+1) is computed from the same ledger as end(N), so they match by construction; the only
// planned differences are listed (a tears/sweat/spit value ending with its segment; a scene's initial[]
// and initial events across a scene boundary). The full ledger never goes into a prompt.
const publicEvent = (e) => Object.fromEntries(Object.entries({
  event_id: e.event_id, beat: e.beat, order: e.order, until_beat: e.until_beat, kind: e.kind, who: e.who, attr: e.attr, to: e.to,
  phrase: e.phrase, via: e.via, initial_state: e.initial_state, look_note: e.look_note, origin: e.origin,
  persistence: e.persistence, policy: e.policy, segment_scope: e.segment_scope || undefined, representation: e.representation, source: e.source,
  od: e.od, // an object that becomes undecided inside the segment keeps its open decision in the shot states (B5)
}).filter(([, v]) => v !== undefined));
const stripCarry = (contracts) => {
  if (![...contracts.values()].some((c) => (c?.prop_states || []).some((s) => s && ('carry' in s || 'to_carry' in s)))) return contracts;
  return new Map([...contracts].map(([k, c]) => [k, { ...c, prop_states: (c.prop_states || []).map((s) => { if (!s || typeof s !== 'object') return s; const { carry: _c, to_carry: _t, ...r } = s; return r; }) }]));
};

export function sliceSegment(world, key, contract, seg, spec) {
  const S = world?.scenes.get(key); const rec = S?.ledger;
  const [from, to] = seg.beats;
  if (!rec || rec.missing) return { schema: 'world-slice/1', scene: key, segment: seg.segment, beats: [from, to], incomplete: true, start: null, events: [], end: null, conflicts: [], findings: [] };
  const cat = world.catalog;
  const start = stateAfter(rec, from - 1, cat, { segFrom: from });
  const end = stateAfter(rec, to, cat, { segFrom: from });
  const events = rec.events.filter((e) => e.land >= from && e.land <= to);
  // Who the segment is about: the contract's people, everyone present at its start, everyone an event moves.
  // C3 G1: a person seen only far away is not a person of the room (object_state films only).
  const distant = new Set(world.objectState ? seenChars(contract).map((x) => x.id) : []);
  const who = new Set((contract?.characters || []).map((x) => x.id).filter((id) => !distant.has(id)));
  for (const [w, p] of Object.entries(start.people)) if (p.presence === 'present') who.add(w);
  for (const e of events) if (e.kind !== 'prop') who.add(e.who);
  // zone: read from the location's anchors (references/2), shown beside the anchor; not ledger state.
  const zones = new Map(((spec?.locations || []).find((l) => l.id === rec.location)?.anchors || []).filter((x) => x && typeof x === 'object').map((x) => [x.id, x.zone ?? null]));
  const withZone = (p) => ({ ...p, zone: p.anchor ? zones.get(p.anchor) ?? null : null });
  const pick = (snap) => ({ people: Object.fromEntries([...who].sort().map((w) => [w, withZone(snap.people[w] || newPerson(w, cat))])), props: Object.fromEntries(Object.keys({ ...start.props, ...end.props }).sort().filter((id) => snap.props[id]).map((id) => [id, snap.props[id]])) });
  return {
    schema: 'world-slice/1', scene: key, segment: seg.segment, beats: [from, to],
    boundary: from === 1 ? { kind: rec.boundary, reason: rec.boundary_reason } : { kind: 'segment', reason: 'same scene, next segment' },
    start: pick(start), events: events.map(publicEvent),
    open_motion: rec.events.filter((e) => e.beat >= from && e.beat <= to && e.land > to).map((e) => e.event_id),
    carried_motion: rec.events.filter((e) => e.beat < from && e.land >= from).map((e) => e.event_id),
    end: pick(end),
    anchor_zones: Object.fromEntries([...zones].sort()),
    conflicts: (S.conflicts || []).filter((x) => x.beat >= from && x.beat <= to),
    findings: rec.findings.filter((f) => f.beat === undefined || f.beat === null || (f.beat >= from && f.beat <= to)),
    objects: segmentWorld(world, key, contract, seg, spec),
    // S2: who comes here from another place in the same moment (first segment of a continuous_move scene).
    arrived_from: from === 1 ? chainArrivals(world, key) : {},
    // C3 G1 (object_state films only): places of a montage, distant figures, and the handling ops of these beats.
    ...(world.objectState ? {
      places: (contract?.places || []).filter((p) => Array.isArray(p.beats) && p.beats[0] <= to && p.beats[1] >= from),
      seen: seenChars(contract),
      handling: opsOf(contract).filter((o) => o.beat >= from && o.beat <= to),
    } : {}),
  };
}

// end(N) against start(N+1). continuous (segment to segment, or scene to scene): every carried value must be
// equal; a difference is explained only by a segment-scoped value ending or, at a scene start, by the
// scene's initial[] / initial events. At a time gap only what persists (until_changed, permanent) is checked.
export function handoffCheck(endSlice, startSlice) {
  const boundary = startSlice.boundary?.kind || 'segment';
  const timeGap = !['segment', 'continuous', 'continuous_move'].includes(boundary);
  const samePlace = ['segment', 'continuous'].includes(boundary); // continuous_move: positions are the chain check's (S2)
  const diffs = [];
  const a = endSlice.end; const b = startSlice.start;
  for (const who of Object.keys(a.people)) {
    const p = a.people[who]; const q = b.people[who];
    if (!q) { if (p.presence === 'present' && samePlace) diffs.push({ entity: who, attr: 'presence', end: 'present', start: '(not in slice)', explained: null }); continue; }
    const keys = samePlace ? ['presence', ...POS_KEYS] : [];
    for (const k of keys) if ((p[k] ?? null) !== (q[k] ?? null)) diffs.push({ entity: who, attr: k, end: p[k], start: q[k], explained: q.trace[k]?.source === 'event' && q.trace[k]?.event_id?.includes('-INIT-') ? q.trace[k].event_id : null });
    for (const k of new Set([...Object.keys(p.appearance), ...Object.keys(q.appearance)])) {
      if ((p.appearance[k] ?? null) === (q.appearance[k] ?? null)) continue;
      const t = q.trace[`appearance.${k}`] || {};
      const persists = !['until_gap'].includes(p.trace?.[`appearance.${k}`]?.persistence) && !p.trace?.[`appearance.${k}`]?.segment_scope;
      if (timeGap && !persists) continue;
      const explained = t.source === 'reset' && /^end of segment/.test(t.reset || '') ? t.reset : t.source === 'event' && t.event_id?.includes('-INIT-') ? t.event_id : null;
      diffs.push({ entity: who, attr: `appearance.${k}`, end: p.appearance[k] ?? null, start: q.appearance[k] ?? null, explained });
    }
  }
  if (!timeGap) for (const id of Object.keys(a.props)) {
    const x = a.props[id]; const y = b.props[id];
    // In another place only what someone carries can be compared (what lies in the old place stays there).
    if (!samePlace && x?.holder === 'ground') continue;
    if (y && sig(x) !== sig(y)) diffs.push({ entity: id, attr: 'prop', end: sig(x), start: sig(y), explained: null });
  }
  // compared: what this check could look at. A time gap never proves positions: an undecided boundary or a change
  // of place is reported by the chain check (S2/S7), so "ok" here is never read as "verified".
  return { boundary, ok: diffs.every((d) => d.explained), diffs, compared: samePlace ? 'positions, appearance, objects' : timeGap ? 'persistent appearance only' : 'appearance and carried objects' };
}

// Expected state per shot from the Shot Plan's state_event_refs (state model §6–§7):
//   before(k) = start ⊕ events completed in shots < k;  after(k) = before(k) ⊕ events completing in shot k;
//   in_motion(k) = events begun and not yet completed;  playing(k) = shots from begins (or completes) to completes.
//   may_appear(k) = people present in before(k) plus anyone whose enter is playing in shot k (an exit's
//   own shots still show the person; after its completes shot they are absent).
// The ref problems (no completes, two completes/begins, begins after completes, unknown id) come back as
// data; the linter (P3) turns them into B9. `complete` is false until every event of the segment is placed.
export function expectedShotStates(slice, plan, catalog = null) {
  const shots = plan?.shots || [];
  const byId = new Map(slice.events.map((e) => [e.event_id, e]));
  const placed = new Map(); const issues = []; const unknown = [];
  shots.forEach((s, k) => (s.state_event_refs || []).forEach((r) => {
    const e = byId.get(r?.event_id);
    if (!e) { unknown.push({ shot: k + 1, event_id: r?.event_id }); return; }
    const p = placed.get(e.event_id) || placed.set(e.event_id, { begins: [], completes: [] }).get(e.event_id);
    (r.phase === 'begins' ? p.begins : p.completes).push(k);
  }));
  for (const [id, p] of placed) {
    if (p.completes.length > 1) issues.push({ kind: 'completes-twice', event_id: id, shots: p.completes.map((k) => k + 1) });
    if (p.begins.length > 1) issues.push({ kind: 'begins-twice', event_id: id, shots: p.begins.map((k) => k + 1) });
    if (p.begins.length && p.completes.length && p.begins[0] > p.completes[0]) issues.push({ kind: 'begins-after-completes', event_id: id, shots: [p.begins[0] + 1, p.completes[0] + 1] });
  }
  const unplaced = slice.events.filter((e) => !placed.get(e.event_id)?.completes.length).map((e) => e.event_id);
  const at = new Map(slice.events.filter((e) => placed.get(e.event_id)?.completes.length).map((e) => { const p = placed.get(e.event_id); const c = p.completes[0]; return [e.event_id, { e, completes: c, begins: Math.min(p.begins[0] ?? c, c) }]; }));
  const ordered = [...at.values()].sort((x, y) => foldOrder({ ...x.e, seq: 0 }, { ...y.e, seq: 0 }));
  const toApply = (e) => ({ ...e, kind: e.kind === 'prop' ? 'prop' : 'person', land: e.until_beat ?? e.beat, presence: e.attr === 'scene_presence' ? (e.to === 'present' ? 'enter' : 'exit') : undefined, ...(e.attr !== 'scene_presence' && !STRUCTURAL_ATTRS.includes(e.attr) && e.kind !== 'prop' ? { persistence: e.persistence, policy: e.policy, segment_scope: e.segment_scope } : {}) });
  let state = cloneSnap(slice.start);
  const out = shots.map((s, k) => {
    const before = cloneSnap(state);
    const completing = ordered.filter((x) => x.completes === k);
    for (const x of completing) applyEvent(state, { ...toApply(x.e), scene: slice.scene }, catalog);
    for (const p of Object.values(state.people)) p.zone = p.anchor ? slice.anchor_zones?.[p.anchor] ?? null : null;
    const playing = ordered.filter((x) => x.begins <= k && k <= x.completes);
    const may = new Set(Object.entries(before.people).filter(([, p]) => p.presence === 'present').map(([w]) => w));
    for (const x of playing) if (x.e.attr === 'scene_presence' && x.e.to === 'present') may.add(x.e.who);
    return { shot: k + 1, before, after: cloneSnap(state), completes: completing.map((x) => x.e.event_id), in_motion: ordered.filter((x) => x.begins <= k && k < x.completes).map((x) => x.e.event_id), playing: playing.map((x) => x.e.event_id), may_appear: [...may].sort() };
  });
  return { segment: slice.segment, complete: !unplaced.length && !issues.length && !unknown.length, shots: out, unplaced, unknown_refs: unknown, issues };
}

// What a Shot Plan of this segment was written against (V1.1): the slice's state and its event ids, and
// the ids of the boards the Resolver chose (P4). Traces and image files are left out, so a re-ordered
// earlier contract with the same result, or a board image added later, does not make a plan STALE; any
// change to an inherited person or object state, to an event id or to a chosen board does.
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);
const stateOnly = (snap) => ({
  people: Object.fromEntries(Object.entries(snap.people).map(([w, p]) => [w, { presence: p.presence, anchor: p.anchor, phrase: p.phrase, posture: p.posture, facing: p.facing, ...(p.side ? { side: p.side } : {}), appearance: p.appearance }])),
  props: Object.fromEntries(Object.entries(snap.props).map(([id, x]) => [id, { holder: x.holder, at: x.at ?? null, state: x.state ?? null, status: x.status ?? null, od: x.od ?? null, blocker: x.blocker ?? null }])),
});
export function worldDigestV11(slice, boards = []) {
  if (!slice || slice.incomplete) return JSON.stringify({ v: CONTINUITY_VERSION, incomplete: true });
  return JSON.stringify(canon({ v: CONTINUITY_VERSION, boundary: slice.boundary.kind, start: stateOnly(slice.start), events: slice.events.map((e) => ({ id: e.event_id, to: e.to })), end: stateOnly(slice.end), conflicts: (slice.conflicts || []).map((x) => x.blocker), boards: [...new Set(boards)].sort() }));
}

// ==== Continuity V1.1, P5: briefs ========================================================================
// What a scene inherits, read from the V1.1 fold (people and objects), for the contract brief. A scene whose
// contract is not written yet still has its people at start (crossed from the previous scene); objects come
// from the end of the previous scene that has a ledger, as the object fold carries them.
const personLine = (w, p) => [p.anchor ? `at ${p.anchor}${p.phrase ? ` (${p.phrase})` : ''}` : null, p.posture, p.facing, ...Object.entries(p.appearance || {}).map(([a, v]) => `${a}=${v}`)].filter(Boolean).join(', ');
export function inheritedBriefV11(world, key) {
  const S = world?.scenes?.get(key); const rec = S?.ledger;
  if (!S || !rec) return '';
  const b = world.boundaries?.get(key);
  const people = Object.entries(rec.start?.people || {});
  const present = people.filter(([, p]) => p.presence === 'present').map(([w, p]) => `- ${w} PRESENT: ${personLine(w, p)}`);
  const carried = people.filter(([, p]) => p.presence !== 'present' && Object.keys(p.appearance || {}).length).map(([w, p]) => `- ${w} (not in the scene at its start): ${Object.entries(p.appearance).map(([a, v]) => `${a}=${v}`).join(', ')}`);
  let objects = [];
  if (S.inherited) objects = [...S.inherited.values()].map((it) => `- ${it.id} (${it.persistence}, ${it.status}${it.from_scene ? ` from ${it.from_scene}` : ''}): ${describe(it)}${it.blocker || it.od ? ` — UNDECIDED (${it.blocker || it.od})` : ''}`);
  else {
    const prev = world.order.slice(0, world.order.indexOf(key)).reverse().map((k) => world.scenes.get(k)?.ledger).find((r) => r && !r.missing);
    if (prev) objects = Object.entries(prev.end.props || {}).map(([id, x]) => `- ${id} (at the end of ${prev.key}): ${describe(x)}`);
  }
  const timeGap = b?.kind !== 'continuous'; // positions reset unless same moment AND same place (S1)
  return `
## Inherited at scene start (code, from the World State fold; boundary: ${b?.kind ?? 'unknown'} — ${b?.reason ?? ''})
People present when the scene starts${timeGap ? ' (after a time gap or a change of place nobody is present: list who is there in `initial`)' : ''}:
${present.join('\n') || '- nobody'}
${carried.length ? `Appearance carried (persists until an event changes it):\n${carried.join('\n')}\n` : ''}Objects:
${objects.join('\n') || '- nothing tracked'}

${boundaryAdvice(b, world.scenes.get(world.order[world.order.indexOf(key) - 1])?.location ?? null)}
Write only what this scene's script changes. Whatever you do not mention stays as above: leaving a person or an object out never removes them${timeGap ? '' : '; in a CONTINUOUS scene do not list an inherited person in `initial` again'}.
`;
}
// What the boundary means for the contract author (S1/S2): one definition for the brief and the checks.
function boundaryAdvice(b, prevLoc) {
  if (!b || b.kind === 'first') return '';
  const move = `If the contract places this scene somewhere else than ${prevLoc || 'the previous scene'}, it is the SAME MOMENT in another place (continuous_move): list in \`initial\` who is here; for each person who was in the previous scene and is here now, give \`cause.from\` {scene: <previous scene key>, quote: <verbatim words of that scene that send them here>} (an exit is not filmed, but the reason must be in the script), or the chain check marks the cut REVIEW.`;
  if (b.time === 'continuous') return b.place === 'moved' ? `Boundary: continuous_move (${b.reason}). ${move}` : `Boundary: same moment (${b.reason}). ${move}`;
  if (b.undecided) return `Boundary: UNDECIDED (${b.reason}). Nothing in the heading says whether time passes. Set \`time_passes\` (true or false) from the script's own words; until then the scene's first segment is REVIEW, never PASS. ${move}`;
  return '';
}

export function contractBriefV11(scene, film, spec, inherited = '') {
  const beats = scene.beats.map((b) => (b.kind === 'line'
    ? `${b.n}. LINE ${b.speakerLabel}${b.parenthetical ? ` (${b.parenthetical})` : ''}${b.channel ? ` [channel: ${b.channel}]` : ''}: "${b.text}"`
    : `${b.n}. ACTION: ${b.text}`)).join('\n');
  const chars = (spec?.characters || []).map((c) => `- ${c.id} ${c.name || ''}${Object.keys(c.tracked || {}).length ? `; tracked: ${Object.entries(c.tracked).map(([a, d]) => `${a} (start ${d.initial}${d.values ? `; ${d.values.join('|')}` : ''})`).join(', ')}` : ''}`).join('\n');
  const locs = (spec?.locations || []).map((l) => `- ${l.id}: anchors ${(l.anchors || []).map((a) => `${a.id} [${a.zone}]${a.desc ? ` "${a.desc}"` : ''}`).join(', ')}`).join('\n');
  const props = (spec?.props || []).map((p) => `- ${p.id} (${p.persistence || 'loose'}, ${p.reference_class})`).join('\n');
  return `# Brief: Scene Contract ${scene.key} (scene-contract/2, Continuity V1.1)

You are the lead. Write \`contracts/${scene.key}.json\` (one file, JSON). Copy facts from the script; never add events, lines or moves.
Then run the pipeline again: \`node src/cli.mjs run ${film.dir}\`.

## Script (${scene.heading})
Listed characters: ${scene.listed.join(', ') || '(none)'}
${beats}

## IDs (references.json, references/2)
Characters:
${chars || '- none'}
Locations (anchors [zone]):
${locs || '- none'}
Props (persistence, reference_class):
${props || '- none'}
${inherited}
## What the contract must hold
- \`schema\` "scene-contract/2", \`scene\` "${scene.key}". No \`staging\`, no \`wardrobe_notes\`: positions, posture, facing and appearance are state.
- \`characters\` [{id, name, role}], \`location\` {id, name, desc (noun phrase for the binding line), light (one prompt sentence)}, \`props\` [{id, desc}], \`beat_timing\` [{beat, action_s}] for every ACTION beat.
- \`initial\` [{who, initial_state {anchor, phrase?, posture?, facing?, side?}, cause}]: only who is already there when the scene starts after a time gap or a change of place (or in the first scene). initial_state is where they are BEFORE beat 1 happens: if beat 1 makes them go somewhere or answer something (a knock, a call, an entrance), the start is where they were, and the move is an event at beat 1. In a CONTINUOUS scene inherited people are already there: do not list them.
- \`state_events\` [{beat, order?, until_beat?, who, attr, to, from?, kind?, initial_state?, phrase?, cause, persistence?, representation?, look_note?}]: one event changes exactly ONE attr of one character.
  attr: \`scene_presence\` (to "present" with kind "enter" and initial_state; to "absent" with kind "exit"; someone first seen through a glass door or a window from outside enters with initial_state.side "beyond" at that door or window, and their next anchor event brings them in), \`anchor\` (an anchor id; \`phrase\` = short prompt words for the new place: where the person stays once there, never the movement or a passing gesture, because it is printed in every later clip's Opening state until they move again), \`posture\` (standing | sitting | kneeling | down_on_hand | lying | held | climbing; only a posture that matters), \`facing\` ("toward:<anchor|fixture>" / "away_from:<anchor|fixture>" / "none": the BODY against a fixed thing, only when it matters for the action or a cut; never toward a character), or a tracked appearance attribute (values above; \`look_note\` = one sentence when it opens a new look).
  \`cause\`: {origin "script", quote (verbatim)} | {origin "ai" or "director", why (only a start state the script leaves open, or a physical consequence a scripted action forces), forced_by {quote: the verbatim words of the move's own beat whose action needs it}} | {origin "owner", decision (a chosen Owner decision), quote}. A move with no words of its own beat as evidence is refused (CS10); a down posture the script does not write, followed by the person's scripted rise, is read as made for that rise.
  A change of place or posture with origin "ai"/"director" is played at its own beat, and only when the situation makes THIS person do it (their want, their character), not because a later beat needs a state. A move into the very next beat sets \`for_beat\` (that beat), \`trigger\` {quote: words of its own beat}, \`motive\` (what the person wants then) and \`alternatives\` [{option, why_not}] starting with {option: "none"} (why they cannot simply stay as they are). A move for a beat further ahead is refused (CS10): play it at the beat that needs it, make it a start state, or list an open decision. If the script itself needs a state it never writes (Script premise gaps below), that is the Writer's gap: list it for the Owner, never fill it with a move.
  A beat with two or more events (prop changes included) gives each a distinct \`order\` (1, 2, …): the order they happen in. A move that plays over several beats sets \`until_beat\`.
- \`prop_states\` [{prop, beats:[from,to], holder (character id | "ground" | "offscreen" | null), to?, at?, state?, to_state?, order?, where?, origin:"script", quote, transfer_quote?, open_decision?}]: a continuous chain per prop; ${objectStateOn(film) ? 'an unscripted change of holder the beat forces (put down to free a hand) is a bridge op with transfer_quote = the words of that beat; one that adds an event is an open decision (holder null).' : 'an unscripted change of holder is an open decision (holder null), never chosen by you.'}
- \`emotional_turns\` [{beat, type, what, evidence?}] (type ∈ ${TURN_TYPES.join(' | ')}; power_reversal needs verbatim evidence), \`open_decisions\` [{id, what, options:[{key, text, adds_event, changes_meaning}], affects, status:"open", listed_for_owner:true, class?, who?, beats?, premise?, recommended?}].
  Open decisions are for the Owner, and only for what the Owner must decide: class "C" (creative: the script's events, a person's motive, a relation or outcome change with the answer; several readings) or "D" (evidence: where a person or object is cannot be found in the script, the earlier scenes or the references; ask one precise question). Give 2-3 real options, \`recommended\` {key, why}, \`who\` and \`beats\` [from, to] (the staging that depends on the answer: the code blocks render of those segments, and of later ones that inherit the answer, and nothing else), and \`premise\` [SP-… ids] for the script premise gaps it settles. ${objectStateOn(film) ? 'Decide it yourself when one option adds no event and changes no meaning (adds_event false, changes_meaning "none ..."): status "chosen", chosen_by "policy", chosen, policy {rule no-new-event|no-invented-object|consistent-chain|script-reading, why}; it is listed for later review. Leave it open (with recommended) only when every workable option adds an event or changes what the story means, or a fact is missing that the script, earlier scenes and references do not give: that is the Owner\'s.' : 'Never set status "chosen" yourself: only the Owner\'s own words (owner_quote) close it.'} A technical fault (class A) or a missing step the script makes certain (class B: stands up before walking to the door when the script has seated them; picks up an object whose place is known) is not a decision: fix or play it yourself, with evidence (forced_by).
- \`displays\` [{id, surface, beat, until_beat?, shows, depicts?, quote, from_scene?, from_quote?}] for every screen, page or photo whose content the script gives (a livestream, a message, a document, a photo, footage on a wall screen): \`surface\` = noun phrase ("the giant screen behind the stage", "Brynn's phone"); \`beat\` = where it is shown; \`shows\` = what is seen, written to stand alone because each clip is rendered alone (who, where, when, how it looks; text in quotes); \`depicts\` = ids of the people seen in it; \`quote\` = verbatim script text of this scene; a picture of an earlier moment adds \`from_scene\` and \`from_quote\` (verbatim text of that scene) and describes that moment from it. Never put screen, page or photo content in \`fixed\`.
- Optional: \`reference_class_raise\` [{id, quote}] (the script reads a prop's identifying detail), \`time_passes\` true/false (only when the heading does not say), \`fixed\` [prompt sentences for scenery that is true for the WHOLE scene, no beat numbers: they are printed in every clip of the scene; a sentence true only at some beats (an insert, a flash, a sound) is {text, beat, until_beat?, state?} without the beat number in the text: text is what HAPPENS at that beat and is printed once, in the shot that plays it; when it lasts (until_beat), state is how it STAYS ("the guests keep their distance from him"), printed in a later segment; never repeat the event as a state; in an object_state film state is required with until_beat, and a note that is itself lasting repeats its text there], \`inner\` [{who, wants, hides}], \`audience\`, \`sensitive\` [], \`failure_flags\` [].

${objectStateOn(film) ? objectStateBrief(scene, promptV1On(film)) : ''}Every \`quote\`, \`transfer_quote\` and \`evidence\` is copied verbatim from the script above (the validator checks). The compiler prints positions and looks from these events; do not write them anywhere else.
`;
}

// Rhythm brief input for a scene-contract/2 contract: rhythm.mjs (unchanged) lists "staging positions"; here they
// are read from the ledger (who is present at scene start, and who enters at which beat), as one line each.
// With `slice` (one segment), the positions are those at the SEGMENT start, then each entrance, move or change
// of posture inside the segment with its beat (F2: the brief of a later segment showed the scene start).
export function rhythmContractView(contract, world, key, slice = null) {
  const rec = world?.scenes?.get(key)?.ledger;
  const nm = (w) => (contract.characters || []).find((c) => c.id === w)?.name || w;
  const line = (w, s) => `${nm(w)}${s?.anchor ? ` at ${s.anchor}${s.phrase ? `, ${s.phrase}` : ''}` : ''}${s?.posture ? ` (${s.posture})` : ''}`;
  const positions = [];
  for (const [w, p] of Object.entries((slice ? slice.start : rec?.start)?.people || {})) if (p.presence === 'present') positions.push({ who: w, text: line(w, p) });
  for (const e of (slice ? slice.events : rec?.events) || []) {
    if (e.kind !== 'person') continue;
    if (e.attr === 'scene_presence' && (e.to === 'present' || slice)) positions.push({ who: e.who, text: e.to === 'present' ? line(e.who, e.initial_state) : `${nm(e.who)} leaves`, from_beat: e.beat });
    else if (slice && (e.attr === 'anchor' || e.attr === 'posture')) positions.push({ who: e.who, text: line(e.who, e.attr === 'anchor' ? { anchor: e.to, phrase: e.phrase } : { posture: e.to }), from_beat: e.beat });
  }
  const fixed = (Array.isArray(contract.fixed) ? contract.fixed : []).map((x) => (typeof x === 'string' ? x : `Beat ${x.beat}${x.until_beat ? `-${x.until_beat}` : ''}: ${x.text}`));
  return { ...contract, staging: { positions, fixed, moves: [], origin: 'state_events' } };
}
