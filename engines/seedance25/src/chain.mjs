// Cross-scene chain checks (root-cause audit 2026-11-30, ROOT_CAUSE_AUDIT_CHAIN_012-017.md; Owner approval of S1–S9
// with conditions, 2026-11-30). Deterministic only: the code finds WHERE a chain can break and says why; a person
// (operator or Owner) confirms a REVIEW item with a reason and verbatim evidence. No LLM call.
//
//   S2  people across a scene boundary in the same moment (continuous_move): who arrives by an ellipsis, who was never
//       shown leaving, who is left at a door both places share (locations[].links).
//   S4  what happened just before a scene (its previous scene's last beats and the last planned shot), for the briefs.
//   S7  REVIEW items and their confirmations (reason, evidence, scope, fingerprint; a change in the data re-opens it).
//   S8  render ledger: clips already rendered are immutable (segments, clip composition, exported files).
//   S9  CHAIN-REVIEW.md: every scene boundary with both sides, so QC reads the film as a chain.
import { join, exists, readJSON, sha256 } from './util.mjs';

const isChar = (x) => typeof x === 'string' && x.startsWith('CHAR-');
const timeCont = (k) => k === 'continuous' || k === 'continuous_move';
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);
export const fingerprint = (data) => sha256(JSON.stringify(canon(data))).slice(0, 16);
const norm = (t) => String(t || '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const sceneText = (sc) => norm((sc?.beats || []).map((b) => b.text).join(' '));
export const placeName = (spec, locId) => {
  const l = (spec?.locations || []).find((x) => x.id === locId);
  const n = String(l?.name || locId || '').split(',')[0].trim();
  return n.replace(/^The\b/, 'the');
};
// Said of a person who comes here from another place in the same moment. Two rooms of one place share its name:
// "come here from the restaurant", said inside the restaurant, tells nothing, so nothing is said (2026-12-29).
export const cameWords = (spec, from, here) => (!from || placeName(spec, from) === placeName(spec, here) ? '' : `, just come here from ${placeName(spec, from)},`);

// ---- S8: render ledger ---------------------------------------------------------------------------------------
// films/<slug>/render-ledger.json (written by tools/render_ledger.py from the Owner's render list):
// { schema: 'render-ledger/1', source, clips: [{ clip, stt, status: locked | rerender_approved | not_rendered,
//   source_status, segments: [{ segment, scene, beats, duration_s }], prompt_sha256: { <platform>: sha } }] }
// locked = rendered and immutable. rerender_approved = rendered, the Owner asked for this clip to be rendered again.
export function loadLedger(filmDir, film) {
  const file = film.render_ledger ? join(filmDir, film.render_ledger) : null;
  const out = { file, clips: new Map(), lockedSegs: new Map(), lockedClips: new Set(), errors: [] };
  if (!file) return out;
  if (!exists(file)) { out.errors.push({ rule: 'LEDGER', where: film.render_ledger, msg: 'film.json names a render ledger that does not exist' }); return out; }
  const L = readJSON(file);
  if (L.schema !== 'render-ledger/1' || !Array.isArray(L.clips)) { out.errors.push({ rule: 'LEDGER', where: film.render_ledger, msg: 'schema render-ledger/1 with clips[] expected' }); return out; }
  const seenStt = new Map();
  for (const c of L.clips) {
    if (out.clips.has(c.clip)) out.errors.push({ rule: 'LEDGER', where: `${film.render_ledger} ${c.clip}`, msg: 'clip listed twice' });
    if (seenStt.has(c.stt)) out.errors.push({ rule: 'LEDGER', where: `${film.render_ledger} STT ${c.stt}`, msg: `STT used by ${seenStt.get(c.stt)} and ${c.clip}` });
    seenStt.set(c.stt, c.clip); out.clips.set(c.clip, c);
    if (c.status === 'locked') { out.lockedClips.add(c.clip); for (const s of c.segments || []) out.lockedSegs.set(s.segment, { ...s, clip: c.clip }); }
  }
  return out;
}
// Planner constraint: the beat ranges of locked segments, and the locked clips' compositions.
export function lockedPlan(ledger) {
  const fixed = new Map(); const groups = [];
  for (const c of ledger.clips.values()) {
    if (c.status !== 'locked') continue;
    groups.push((c.segments || []).map((s) => `${s.scene}:${s.beats[0]}-${s.beats[1]}`));
    for (const s of c.segments || []) { if (!fixed.has(s.scene)) fixed.set(s.scene, []); fixed.get(s.scene).push({ a: s.beats[0], b: s.beats[1], segment: s.segment, clip: c.clip }); }
  }
  return { fixed, groups };
}

// ---- S2: arrivals across the same moment ---------------------------------------------------------------------
// One spot two places share (locations[].links, written on either side): a door, or a floor seen through a window.
export const sameSpot = (spec, a, b) => (spec?.locations || []).some((l) => (l.links || []).some((k) => [[a, b], [b, a]].some(([x, y]) => l.id === x.loc && k.anchor === x.at && k.to_location === y.loc && k.to_anchor === y.at)));

// For a continuous_move scene: everyone present at its start who was last seen, in the same unbroken moment, in
// another place. lastSeen walks back over time-continuous boundaries only (a time gap ends the chain).
export function chainArrivals(world, key, spec) {
  const order = world.order; const k = order.indexOf(key);
  const b = world.boundaries?.get(key);
  if (!b || b.kind !== 'continuous_move' || k < 1) return {};
  const rec = world.scenes.get(key)?.ledger; if (!rec || rec.missing) return {};
  const out = {};
  for (const [who, p] of Object.entries(rec.start.people || {})) {
    if (p.presence !== 'present' || !isChar(who)) continue;
    for (let j = k - 1; j >= 0; j--) {
      const rj = world.scenes.get(order[j])?.ledger; if (!rj || rj.missing) break;
      const exit = (rj.events || []).filter((e) => e.who === who && e.attr === 'scene_presence' && e.to === 'absent').pop();
      const q = rj.end?.people?.[who];
      if (q?.presence === 'present' || exit) {
        if (!exit && q.side === 'beyond') break; // only seen through a window from there: never at that place, so not come from it (2026-12-30)
        if (rj.location !== rec.location && !(q?.presence === 'present' && sameSpot(spec, { loc: rj.location, at: q.anchor }, { loc: rec.location, at: p.anchor }))) out[who] = { scene: order[j], location: rj.location, anchor: q?.anchor ?? null, exited: exit ? exit.event_id : null };
        break;
      }
      if (!timeCont(world.boundaries.get(order[j])?.kind)) break; // the moment started at scene j: not seen before it
    }
  }
  return out;
}

// ---- S2 / S7: REVIEW items for the first segment of a scene ---------------------------------------------------
// prev: { key, segs, plans } of the previous scene (plans: [{seg, plan}]); first: the scene's first segment id.
export function chainItems({ world, key, contract, spec, script, prev, first }) {
  const items = [];
  const b = world.boundaries?.get(key);
  if (!b || b.kind === 'first' || !first) return items;
  const order = world.order; const k = order.indexOf(key); const prevKey = order[k - 1];
  const rec = world.scenes.get(key)?.ledger; const rj = world.scenes.get(prevKey)?.ledger;
  const sc = script.scenes.find((s) => s.key === key); const psc = script.scenes.find((s) => s.key === prevKey);
  const add = (rule, who, reason, evidence, data) => items.push({ id: `CHAIN-${rule}-${key}${who ? `-${who.replace(/^CHAR-/, '')}` : ''}`, rule, scene: key, segments: [first], who: who || null, reason, evidence, fingerprint: fingerprint({ rule, key, who, data }) });
  if (b.undecided) {
    // Only a cut that someone crosses needs the answer: people present at the end of the previous scene who are in
    // this scene. A cross-cut between different people (EP10-S2 Madison -> EP10-S3 penthouse) has nothing to check.
    const leftPrev = (w) => (rj?.events || []).some((e) => e.who === w && e.attr === 'scene_presence' && e.to === 'absent');
    const shared = (contract?.characters || []).map((c) => c.id).filter((w) => isChar(w) && (rj?.end?.people?.[w]?.presence === 'present' || leftPrev(w))).sort();
    if (!shared.length) return items;
    add('BOUNDARY', null, `${prevKey} -> ${key}: ${b.reason}. ${shared.join(', ')} ${shared.length > 1 ? 'are' : 'is'} in both scenes and the data cannot say whether this is the same moment, so their place, clothes and objects cannot be checked across this cut.`,
      [`${prevKey}: "${psc?.heading || ''}"`, `${key}: "${sc?.heading || ''}"`, `contract time_passes: ${contract?.time_passes ?? 'not set'}`],
      { kind: b.kind, reason: b.reason, h0: psc?.heading, h1: sc?.heading, tp: contract?.time_passes ?? null, l0: rj?.location, l1: rec?.location, shared });
    return items; // the chain checks below need a decided moment
  }
  if (b.kind !== 'continuous_move') return items;
  const arrivals = chainArrivals(world, key, spec);
  const lastPlan = prev?.plans?.length ? prev.plans[prev.plans.length - 1] : null;
  const shownLast = new Set((lastPlan?.plan?.shots || []).flatMap((s) => [...(s.cast || []).filter((c) => c.read !== 'offscreen').map((c) => c.who), ...(s.visible_entities || []).filter((v) => v.read === 'present').map((v) => v.who)]));
  const initials = new Map((contract?.initial || []).map((x) => [x.who, x]));
  for (const [who, a] of Object.entries(arrivals)) {
    const from = initials.get(who)?.cause?.from;
    const chainScenes = order.slice(order.indexOf(a.scene), k);
    const explained = !!a.exited || (from && chainScenes.includes(from.scene) && script.scenes.find((s) => s.key === from.scene) && sceneText(script.scenes.find((s) => s.key === from.scene)).includes(norm(from.quote)));
    const data = { a, start: rec.start.people[who]?.anchor, from: from || null };
    if (!explained) add('ELLIPSIS', who, `${who} is in ${placeName(spec, a.location)} at the end of ${a.scene} and in ${placeName(spec, rec.location)} at the start of ${key}, in the same moment; no exit is played and the contract gives no cause.from (the words of ${a.scene} that send them here). An ellipsis is allowed only when the script makes it understandable: confirm it with those words, or play the move.`,
      [`${a.scene} end: ${who} present at ${a.anchor}`, `${key} start: ${who} at ${data.start}`], data);
    // Arriving by an ellipsis from the scene just before, but not shown in its last segment: the cut shows a person
    // the audience never saw there (EP03-S1-C -> EP03-S2-A: Adrian).
    if (a.scene === prevKey && !a.exited && lastPlan && !shownLast.has(who)) add('UNSEEN', who, `${who} leaves ${placeName(spec, a.location)} with the others by the cut to ${key}, but no shot of ${lastPlan.seg.segment} shows ${who}: the audience never saw them there. Show them in ${lastPlan.seg.segment} or confirm why not.`,
      [`${lastPlan.seg.segment} shots: ${[...shownLast].join(', ') || 'nobody'}`], { a, shown: [...shownLast].sort(), seg: lastPlan.seg.segment, plan: fingerprint(lastPlan.plan.shots) });
  }
  // A door both places share (locations[].links): someone at it at the end of the previous scene is visible from the
  // other side, so they must be in this scene or be shown leaving (EP03-S2 -> EP03-S3: Dale at the staff exit).
  const prevLoc = (spec?.locations || []).find((l) => l.id === rj?.location);
  for (const link of prevLoc?.links || []) {
    if (link.to_location !== rec?.location) continue;
    for (const [who, q] of Object.entries(rj?.end?.people || {})) {
      if (!isChar(who) || q.presence !== 'present' || q.anchor !== link.anchor) continue;
      if (rec.start.people?.[who]?.presence === 'present') continue;
      add('LEFT', who, `${who} is at ${link.anchor} (the door ${placeName(spec, rj.location)} shares with ${placeName(spec, rec.location)}) at the end of ${prevKey} and is not in ${key}; nothing shows them leave. Put them in ${key} at ${link.to_anchor}, play their exit, or confirm why they cannot be seen.`,
        [`${prevKey} end: ${who} at ${link.anchor}`, `link ${rj.location}:${link.anchor} = ${rec.location}:${link.to_anchor}`], { who, q: q.anchor, link });
    }
  }
  return items;
}

// ---- S7: confirmations ----------------------------------------------------------------------------------------
// films/<slug>/review-confirmations.json: { schema: 'review-confirmations/1', confirmations: [{ item, fingerprint,
// decided_by: 'owner' | 'operator', reason, evidence: [{ scene, quote }], scope: { segments: [..] }, owner_quote? }] }
// One entry confirms ONE item: no wildcard, no list of ids. The evidence quotes are checked verbatim. When the data the
// item was computed from changes, its fingerprint changes and the confirmation no longer applies (re-review).
export function loadConfirmations(filmDir, film) {
  const file = join(filmDir, film.review_confirmations || 'review-confirmations.json');
  if (!exists(file)) return { list: [], errors: [], file: null };
  const C = readJSON(file);
  if (C.schema !== 'review-confirmations/1' || !Array.isArray(C.confirmations)) return { list: [], errors: [{ rule: 'RV1', where: 'review-confirmations.json', msg: 'schema review-confirmations/1 with confirmations[] expected' }], file };
  return { list: C.confirmations, errors: [], file };
}
export function applyConfirmations(items, conf, script) {
  const errors = []; const byItem = new Map();
  conf.list.forEach((c, i) => {
    const w = `review-confirmations.json confirmations[${i}]`; const n0 = errors.length;
    if (typeof c.item !== 'string' || /[*?,\s]/.test(c.item)) { errors.push({ rule: 'RV1', where: w, msg: 'item: exactly one REVIEW item id (no wildcard, no list)' }); return; }
    if (!['owner', 'operator'].includes(c.decided_by)) errors.push({ rule: 'RV1', where: w, msg: 'decided_by: owner | operator' });
    if (c.decided_by === 'owner' && !c.owner_quote) errors.push({ rule: 'RV1', where: w, msg: 'an Owner confirmation quotes the Owner (owner_quote)' });
    if (!c.reason || String(c.reason).trim().length < 20) errors.push({ rule: 'RV1', where: w, msg: 'reason: why the cut reads (a sentence, not a code)' });
    if (!Array.isArray(c.evidence) || !c.evidence.length) errors.push({ rule: 'RV1', where: w, msg: 'evidence: at least one {scene, quote} of the script' });
    for (const e of c.evidence || []) {
      const sc = script.scenes.find((s) => s.key === e.scene);
      if (!sc || !e.quote || !sceneText(sc).includes(norm(e.quote))) errors.push({ rule: 'RV1', where: w, msg: `evidence quote is not verbatim text of ${e.scene}: "${e.quote}"` });
    }
    if (errors.length === n0) byItem.set(c.item, c); // a confirmation with a fault confirms nothing
  });
  const known = new Set(items.map((x) => x.id));
  for (const id of byItem.keys()) if (!known.has(id)) errors.push({ rule: 'RV1', where: `review-confirmations.json ${id}`, msg: 'no such REVIEW item in this run (data changed, or a wrong id)' });
  const out = items.map((x) => {
    const c = byItem.get(x.id);
    if (!c) return { ...x, status: 'open' };
    const scopeOk = JSON.stringify([...(c.scope?.segments || [])].sort()) === JSON.stringify([...x.segments].sort());
    if (c.fingerprint !== x.fingerprint) return { ...x, status: 'confirmation-stale', confirmation: c };
    if (!scopeOk) { errors.push({ rule: 'RV1', where: `review-confirmations.json ${x.id}`, msg: `scope.segments must be exactly ${x.segments.join(', ')}` }); return { ...x, status: 'open', confirmation: c }; }
    return { ...x, status: errors.some((e) => e.where.includes(x.id)) ? 'open' : 'confirmed', confirmation: c };
  });
  return { items: out, errors };
}

// ---- S4: just before this scene (briefs) ------------------------------------------------------------------------
// Only where the cut is the same moment or undecided: after a real time gap the scene stands on its own.
export function chainContext({ world, key, script, spec, prevLast, prevPending = null }) {
  const b = world.boundaries?.get(key);
  if (!b || b.kind === 'first' || !(timeCont(b.kind) || b.undecided)) return '';
  const order = world.order; const prevKey = order[order.indexOf(key) - 1];
  const psc = script.scenes.find((s) => s.key === prevKey);
  const tail = (psc?.beats || []).slice(-3).map((x) => `- ${prevKey} beat ${x.n}${x.speakerLabel ? ` ${x.speakerLabel}` : ''}: ${x.text}`);
  const last = prevLast?.plan?.shots?.length ? prevLast.plan.shots[prevLast.plan.shots.length - 1] : null;
  const arrivals = chainArrivals(world, key, spec);
  const lines = [
    `## Immediately before this scene (code; ${b.kind}${b.undecided ? ', UNDECIDED' : ''}: ${b.reason})`,
    `The audience has just seen the end of ${prevKey} (${placeName(spec, world.scenes.get(prevKey)?.location)}):`,
    ...tail,
    ...(last ? [`- last planned shot (${prevLast.seg.segment}): ${last.action}`] : []),
    ...(!last && prevPending ? [`- last shot (${prevPending}): not planned yet; this brief is written again once it is`] : []),
    ...Object.entries(arrivals).map(([w, a]) => `- ${w} comes here from ${placeName(spec, a.location)} (${a.scene}) in the same moment${a.exited ? '' : ', with no exit played'}: the first shots must read as what follows that ending (their goal now comes from it), never as a fresh start.`),
    '',
  ];
  return `\n${lines.join('\n')}\n`;
}

// ---- S9: the chain, boundary by boundary ----------------------------------------------------------------------
export function chainReviewMarkdown({ film, world, script, spec, scenes }) {
  const L = [`# CHAIN REVIEW — ${film.title || film.slug}`, '', 'Generated on every run. Read it as a chain: each cut with what ends before it and what starts after it. A REVIEW item is confirmed only in review-confirmations.json (one item, reason, verbatim evidence, scope); a confirmation lapses when the data it covered changes.', ''];
  const all = scenes.flatMap((r) => r.review || []);
  L.push(`REVIEW items: ${all.length} (open ${all.filter((x) => x.status === 'open').length}, confirmed ${all.filter((x) => x.status === 'confirmed').length}, confirmation stale ${all.filter((x) => x.status === 'confirmation-stale').length}).`, '');
  scenes.forEach((r, i) => {
    if (!i) return;
    const p = scenes[i - 1]; const b = world.boundaries?.get(r.key);
    const lastP = p.plans?.[p.plans.length - 1]; const firstP = r.plans?.[0];
    const sc = script.scenes.find((s) => s.key === r.key); const psc = script.scenes.find((s) => s.key === p.key);
    L.push(`## ${p.key} -> ${r.key} — ${b?.kind}${b?.undecided ? ' (UNDECIDED)' : ''}`, `${b?.reason || ''}; ${placeName(spec, world.scenes.get(p.key)?.location)} -> ${placeName(spec, world.scenes.get(r.key)?.location)}`, '');
    L.push(`- Before (script): ${(psc?.beats || []).slice(-2).map((x) => `b${x.n} ${x.text}`).join(' / ')}`);
    L.push(`- End of ${p.segs?.at(-1)?.segment ?? '?'}: ${lastP && lastP.seg.segment === p.segs?.at(-1)?.segment ? lastP.plan.shots.at(-1)?.action : '(no current plan: STALE or not written)'}`);
    L.push(`- After (script): ${(sc?.beats || []).slice(0, 2).map((x) => `b${x.n} ${x.text}`).join(' / ')}`);
    const firstOk = firstP && firstP.seg.segment === r.segs?.[0]?.segment;
    const op = firstOk ? (firstP.text.split('\n').find((l) => /^(Opening state\b|In the present, outside this clip:)/.test(l)) || '(no Opening state: nobody placed)') : '(no current prompt: STALE or not written)';
    L.push(`- Start of ${r.segs?.[0]?.segment ?? '?'}: ${op}`);
    for (const x of r.review || []) L.push(`- **${x.status === 'confirmed' ? 'CONFIRMED' : 'REVIEW'}** ${x.id} (${x.segments.join(', ')}; fp ${x.fingerprint}${x.status === 'confirmation-stale' ? '; confirmation STALE: the data changed since it was confirmed' : ''}): ${x.reason}`);
    L.push('');
  });
  return L.join('\n');
}
