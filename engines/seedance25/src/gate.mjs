// Error classes and the scoped approval gate (Owner, 2026-11-30: "Lỗi kỹ thuật: tự sửa. Lỗi logic đơn giản, có đủ
// căn cứ: tự sửa và tự kiểm tra. Lỗi sáng tạo quan trọng: hỏi Owner trước. Thiếu dữ kiện quan trọng: tìm nguồn, nếu
// vẫn thiếu thì hỏi Owner. Chỉ chặn phần bị ảnh hưởng."). README "Errors and Owner decisions".
//
// Classes (one per finding; the code never upgrades a finding to make it pass):
//   A AUTO_FIX               a technical fault with one right answer: the code layer (compiler, fold) or a named
//                            LLM file is fixed by the operator, tests rerun. No Owner approval. Exit 11 findings.
//   B AUTO_REPAIR_WITH_QC    a move the script does not write but makes certain (gets up to walk to the door when
//                            the script seated her): played at its own beat with words of that beat as evidence
//                            (CS10). Listed in work/DIRECTOR-MOVES.md; the segment is AUTO_FIXED.
//   C OWNER_APPROVAL_REQUIRED a creative question (a script premise gap, a move for a later beat, an open decision
//                            of class C): its segments are PENDING_OWNER. In an object_state film (Owner, 2026-12-03)
//                            a decision whose option adds no event and changes no meaning is closed by policy
//                            (contract.mjs policyEligible) and listed for later review; only the rest waits.
//   D NEEDS_EVIDENCE         a fact nobody has written (an undecided object state, a pronoun with two possible
//                            subjects, an open decision of class D): never filled in. Its segments are
//                            PENDING_EVIDENCE.
// Scope: a blocker blocks the segments whose beats it covers (own) and the later segments of the same scene that
// inherit the undecided state (dependency: until the person's next scripted place change or exit). A clip with a
// blocked part is blocked; nothing else is. The status of a segment is computed from data on every run.
import { premiseGapId } from './premise.mjs';

// REVIEW (S7, 2026-11-30): a check could not prove the chain (missing data, an ellipsis to confirm); never PASS, never
// render-ready until one confirmation per item (reason, verbatim evidence, scope) matches the item's current data.
// REPAIR (2026-12-03): a QC BLOCK sent back to its author file (exit 11); HELD: a BLOCK the bounded repair could not
// fix, or a code fault (HOLD): isolated, not render-ready, the rest of the film continues.
export const GATES = ['PASS', 'AUTO_FIXED', 'REVIEW', 'REPAIR', 'HELD', 'PENDING_OWNER', 'PENDING_EVIDENCE', 'BLOCKED_DEPENDENCY'];
const SEVERITY = { PASS: 0, AUTO_FIXED: 1, REVIEW: 2, REPAIR: 3, BLOCKED_DEPENDENCY: 4, HELD: 5, PENDING_EVIDENCE: 6, PENDING_OWNER: 7 };
export const NOT_READY = ['REVIEW', 'REPAIR', 'HELD', 'PENDING_OWNER', 'PENDING_EVIDENCE', 'BLOCKED_DEPENDENCY'];
export const worstGate = (list) => list.reduce((w, g) => (SEVERITY[g] > SEVERITY[w] ? g : w), 'PASS');

// Class of a finding by its rule code (PENDING.md prints it). A finding the code cannot place is A: the operator
// reads it; it is never silently an Owner question.
export function classOf(rule) {
  const r = String(rule || '');
  if (r === 'SP-PREMISE' || r === 'CS10-OWNER') return 'C';
  if (r === 'SP-EVIDENCE' || /^WS/.test(r)) return 'D';
  return 'A';
}

// Open decisions of every valid contract, by id (one decision may be listed by several scenes: OD-EP16-CHARM).
export function collectDecisions(contracts) {
  const out = new Map();
  for (const [key, c] of contracts) for (const d of c.open_decisions || []) {
    const x = out.get(d.id) || { ...d, scenes: [] };
    x.scenes.push(key);
    if (d.status !== 'open' && x.status === 'open') Object.assign(x, d, { scenes: x.scenes }); // a closed listing wins
    out.set(d.id, x);
  }
  return out;
}

// Premise gaps with their status: closed by an Owner-chosen decision that names the gap in `premise`; otherwise
// open (and the decision proposing options, if any, is named). An errata removes the gap from the script itself.
export function premiseStatus(gaps, decisions, { os = false } = {}) {
  return gaps.map((g) => {
    const id = g.id || premiseGapId(g);
    const d = [...decisions.values()].find((x) => (x.premise || []).includes(id));
    const closed = !!(d && d.status === 'chosen' && (d.chosen_by === 'owner' || (os && d.chosen_by === 'policy')));
    return { ...g, id, decision: d?.id ?? null, decision_status: d?.status ?? null, open: !closed };
  });
}

// The beat at which a person's undecided place is settled again by the script after `beat`: their next scripted
// (or Owner) place change or exit in this scene; none -> the scene's last beat.
function settleBeat(contract, who, beat, lastBeat) {
  const ws = [].concat(who);
  const ev = (contract?.state_events || []).filter((e) => ws.includes(e.who) && Number.isInteger(e.beat) && e.beat > beat && ['anchor', 'scene_presence'].includes(e.attr) && ['script', 'owner', 'policy'].includes(e.cause?.origin))
    .sort((a, b) => a.beat - b.beat)[0];
  return ev ? ev.beat : lastBeat;
}
const overlaps = (seg, a, b) => seg.beats[0] <= b && seg.beats[1] >= a;

// Gate blockers of every segment of one scene: [{id, class, scope: own|dependency, kind, from}] keyed by segment.
// gaps: premiseStatus rows; decisions: collectDecisions; segs: this scene's segments.
// carried: items still unsettled at the end of the previous scene, when this scene CONTINUES it (same moment): the
// person's place is inherited, so the dependency goes on until the script places them again. Returns
// {bySeg: Map(segment -> reasons), carryOut: items unsettled at this scene's end}.
export function sceneGateBlockers({ key, contract, segs, gaps, decisions, lastBeat, carried = [], continuous = false }) {
  const out = new Map(segs.map((s) => [s.segment, []]));
  const carryOut = [];
  const add = (item, a, b, settle) => {
    for (const s of segs) {
      if (!presentIn(contract, item.who, s)) continue; // a segment without the person does not depend on their place
      if (a <= b && overlaps(s, a, b)) out.get(s.segment).push({ ...item, scope: 'own' });
      else if (settle > b && overlaps(s, b + 1, settle)) out.get(s.segment).push({ ...item, scope: 'dependency' });
    }
    if (settle >= lastBeat && !settledAtEnd(contract, item.who, lastBeat)) carryOut.push(item);
  };
  if (continuous) for (const it of carried) add(it, 1, 0, settleBeat(contract, it.who, 0, lastBeat));
  for (const g of gaps.filter((x) => x.scene === key && x.open)) add({ id: g.id, class: g.class, kind: 'premise', who: g.who, from: `script ${g.scene} beat ${g.beat}` }, g.since, g.beat, settleBeat(contract, g.who, g.beat, lastBeat));
  for (const d of decisions.values()) {
    if (d.status === 'chosen' || !d.scenes.includes(key) || !d.who) continue;
    const mine = (contract?.open_decisions || []).find((x) => x.id === d.id);
    if (!Array.isArray(mine?.beats)) continue;
    add({ id: d.id, class: d.class || 'C', kind: 'decision', who: d.who, from: `contracts/${key}.json` }, mine.beats[0], mine.beats[1], settleBeat(contract, d.who, mine.beats[1], lastBeat));
  }
  return { bySeg: out, carryOut };
}
const settledAtEnd = (contract, who, lastBeat) => (contract?.state_events || []).some((e) => [].concat(who).includes(e.who) && e.attr === 'scene_presence' && e.to === 'absent' && e.beat === lastBeat);
// Is the person in the scene during a segment? Present from the start unless they enter later; gone after an exit.
function presentIn(contract, who, seg) {
  const ws = [].concat(who || []);
  if (!ws.length) return true;
  return ws.some((w) => {
    const ev = (contract?.state_events || []).filter((e) => e.who === w && e.attr === 'scene_presence' && Number.isInteger(e.beat));
    const enters = ev.filter((e) => e.to === 'present').map((e) => e.beat);
    const exits = ev.filter((e) => e.to === 'absent').map((e) => e.beat);
    const inInitial = (contract?.initial || []).some((x) => x.who === w);
    if (enters.length && !inInitial && Math.min(...enters) > seg.beats[1]) return false;
    return !exits.some((b) => b < seg.beats[0] && !enters.some((n) => n > b && n <= seg.beats[1]));
  });
}

// Class of an export render blocker (renderspec render_blocked_by), for the gate. Asset and capacity blockers are
// not logic: they keep render_ready false but do not change the gate.
export function blockerClass(id, { key, contract, decisions }) {
  if (/^SP-/.test(id)) return null; // premise gaps come with their own scope
  if (/^WS-|^LOCATION-STATE-|^LOOK-STATE-/.test(id)) return /^WS-/.test(id) ? { class: 'D', scope: 'own' } : null;
  const d = decisions.get(id);
  if (!d) return null;
  const own = (contract?.open_decisions || []).some((x) => x.id === id);
  return { class: d.class || 'C', scope: own ? 'own' : 'dependency' };
}

// ---- QC levels and the bounded repair loop (RC6, Owner 2026-12-03; object_state films) ----------------------------
// Every QC finding has ONE level, by how certain its data is, and goes to ONE place:
//   BLOCK  structured and certain: goes back to the file whose author wrote it (contract, or the segment's shots.json)
//          as an exit-11 error, all findings of that file together; bounded by REPAIR_ROUNDS rounds per scene.
//   HOLD   a code fault (the compiler did not state what the ledger has): the segment is HELD (never render-ready)
//          and listed for a code fix; nothing is asked of an author.
//   NOTE   wording matches, duplicates of an authority, signals: report only, never blocking.
// A check may set the level of one finding itself (item.level) when certainty depends on the case.
export const QC_BLOCK = { HAND_OCCUPANCY: 'contract', MISSING_PREPARATION_ACTION: 'contract', SHOT_OVERLOAD: 'shots', EVIDENCE_NOT_READABLE: 'shots', INVISIBLE_STORY_EVIDENCE: 'shots', PERSONA_VIOLATION: 'shots' };
export const QC_HOLD = new Set(['REQUIRED_NOT_STATED', 'END_MISSING_CHANGE', 'LIGHT_STATE']);
export const qcLevel = (it) => it.level || (QC_HOLD.has(it.rule) ? 'HOLD' : QC_BLOCK[it.rule] ? 'BLOCK' : 'NOTE');
export const qcFile = (it, scene) => (QC_BLOCK[it.rule] === 'contract' ? `contracts/${scene}.json` : `segments/${it.segments[0]}/shots.json`);
export const REPAIR_ROUNDS = 2;
// One step of the repair ledger for one SCENE: its contract and the rhythm/shots of its segments are one dependency
// group (a contract rewrite re-stales the plans; a plans rewrite can move a finding back to the contract), so the
// budget is the group's, not each file's. shas = every author file of the group now, blocks = the fingerprints found
// now, files = the author files that hold them. One round = a run in which a file that held findings at the last check
// was rewritten (an edit of another file for another reason, a STALE rewrite or a missing field, is not a repair); a
// round that leaves no fewer findings in the group is no progress. The group stops after REPAIR_ROUNDS rounds or at the
// first round without progress: its findings HOLD its segments and the rest of the film goes on. Rounds are kept when
// the group comes clean, so an A -> B -> A swing between files never restarts the budget. Call it only when every
// segment of the scene was checked in this run (a STALE plan is not a clean one).
export function repairStep(rec, { shas, blocks, files = [] }) {
  const r = rec ? { ...rec } : { rounds: 0, progress: true };
  const changed = !!r.last && (r.last.files || []).some((f) => shas[f] !== r.last.shas?.[f]);
  if (changed && r.last.blocks.length) { r.rounds += 1; r.progress = blocks.length < r.last.blocks.length; }
  else if (r.last && blocks.length < r.last.blocks.length) r.progress = true; // fewer findings with no repair (a code fix)
  if (!blocks.length && !r.rounds) return { rec: null, held: false };
  r.last = { shas, blocks: [...blocks].sort(), files: [...new Set(files)].sort() };
  return { rec: r, held: blocks.length > 0 && r.rounds > 0 && (!r.progress || r.rounds >= REPAIR_ROUNDS) };
}

// One segment's gate from its blockers and whether it carries a class-B move.
export function segmentGate(reasons, hasRepair) {
  if (reasons.some((r) => r.scope === 'held')) return 'HELD';
  if (reasons.some((r) => r.scope === 'repair')) return 'REPAIR';
  const hard = reasons.filter((r) => r.scope !== 'review');
  if (hard.some((r) => r.scope === 'own' && r.class === 'C')) return 'PENDING_OWNER';
  if (hard.some((r) => r.scope === 'own' && r.class === 'D')) return 'PENDING_EVIDENCE';
  if (hard.length) return 'BLOCKED_DEPENDENCY';
  if (reasons.length) return 'REVIEW';
  return hasRepair ? 'AUTO_FIXED' : 'PASS';
}

// Class-B moves of a segment: ai/director changes of place, posture or presence inside its beats (CS10 has checked
// their evidence, or the contract would not be valid).
// Bridge ops (handling ops with cause.forced_by, RC3 2026-12-03) are class-B repairs too.
export const repairsIn = (contract, seg) => [...(contract?.state_events || []).filter((e) => ['ai', 'director'].includes(e.cause?.origin) && ['anchor', 'posture', 'scene_presence'].includes(e.attr) && Number.isInteger(e.beat) && e.beat >= seg.beats[0] && e.beat <= seg.beats[1]),
  ...(Array.isArray(contract?.handling) ? contract.handling : []).filter((h) => Number.isInteger(h?.beat) && h.beat >= seg.beats[0] && h.beat <= seg.beats[1] && Array.isArray(h.ops)).flatMap((h) => h.ops.filter((o) => ['ai', 'director'].includes(o?.cause?.origin)))];

// DECISIONS.md: the Owner's short list. Only class C and D; grouped by decision (one decision may settle several
// gaps or scenes). Nothing here is approved until the Owner's own words are recorded (owner_quote / errata decision).
export function decisionsMarkdown({ film, gaps, decisions, worldOpen = [], segState = [], clipRows = null, errata = [] }) {
  const segsOf = (id) => segState.filter((s) => (s.gate_reasons || []).some((r) => r.id === id));
  const clipNo = new Map((clipRows || []).map((c, i) => [c.clip, i + 1]));
  const clipsOf = (segIds) => (clipRows || []).filter((c) => c.segments.some((s) => segIds.includes(s))).map((c) => `${clipNo.get(c.clip)}. ${c.clip}`);
  const where = (id) => {
    const rows = segsOf(id);
    const own = rows.filter((s) => s.gate_reasons.some((r) => r.id === id && r.scope === 'own')).map((s) => s.segment);
    const dep = rows.filter((s) => s.gate_reasons.some((r) => r.id === id && r.scope === 'dependency')).map((s) => s.segment);
    const L = [];
    L.push(`- Blocks: ${own.length ? own.join(', ') : 'no segment written yet'}${dep.length ? `; depends on it: ${dep.join(', ')}` : ''}.`);
    if (clipRows) L.push(`- Clips: ${clipsOf([...own, ...dep]).join('; ') || '—'} (re-render any of these already rendered once the answer is applied).`);
    return L;
  };
  const L = [`# Decisions for the Owner — ${film.title || film.slug}`, '', 'Only what the pipeline must not decide: creative choices (C) and missing facts (D). Technical faults (A) and repairs the script makes certain (B) are done without asking (PENDING.md, work/DIRECTOR-MOVES.md). Answer with an option key or your own instruction; nothing is applied until your words are recorded. Generated on every run: do not edit.', ''];
  let n = 0;
  const openGaps = gaps.filter((g) => g.open);
  const byDecision = new Map();
  for (const g of openGaps) { const k = g.decision || `gap:${g.id}`; if (!byDecision.has(k)) byDecision.set(k, []); byDecision.get(k).push(g); }
  for (const [k, gs] of byDecision) {
    const d = k.startsWith('gap:') ? null : decisions.get(k);
    const g0 = gs[0];
    L.push(`## ${++n}. ${d ? d.id : g0.id} [${g0.class}] ${g0.scene} beat ${gs.map((g) => g.beat).join(', ')} — ${g0.class === 'D' ? 'who does this is not known' : `${[].concat(g0.who).join(', ')} ${g0.kind === 'rise-without-down' ? 'gets up without having been down' : 'acts seated without a seat'}`}${d?.status === 'rejected' ? ' — REJECTED by the Owner: new options needed' : ''}`, '');
    for (const g of gs) L.push(`- Script (${g.scene} beat ${g.beat}): "${g.text}"${g.via ? ` (${g.via})` : ''}`);
    L.push(`- Problem: it needs ${g0.needs}; the script never writes it (from beat ${g0.since}).`, '- Cause: Writer premise (script). The Director may not fill it with a move.');
    if (d) pushOptions(L, d); else L.push('- Options: owed in the scene contract (open decision with `premise`); or an errata of the script line (script-errata.json) once you approve one.');
    L.push(...gs.flatMap((g) => where(g.id)).filter((x, i, a) => a.indexOf(x) === i), '');
  }
  for (const d of decisions.values()) {
    if (d.status === 'chosen' || (d.premise || []).some((p) => openGaps.some((g) => g.id === p))) continue;
    L.push(`## ${++n}. ${d.id} [${d.class || 'C'}] ${d.scenes.join(', ')}${d.status === 'rejected' ? ' — REJECTED by the Owner: new options needed' : ''}`, '', `- Question: ${d.what}`);
    if (d.affects) L.push(`- Affects: ${typeof d.affects === 'string' ? d.affects : JSON.stringify(d.affects)}`);
    pushOptions(L, d);
    const segs = segState.filter((s) => (s.render_blocked_by || []).includes(d.id) || (s.gate_reasons || []).some((r) => r.id === d.id)).map((s) => s.segment);
    L.push(`- Blocks: ${segs.join(', ') || '—'}.`);
    if (clipRows) L.push(`- Clips: ${clipsOf(segs).join('; ') || '—'}.`);
    L.push('');
  }
  if (worldOpen.length) {
    L.push(`## ${++n}. Undecided object states [D] (${worldOpen.length})`, '', 'No scene shows the change. Say where the object is, or choose it in the open decision named.');
    for (const f of worldOpen) L.push(`- ${(f.scenes || []).join(', ')}: ${f.what || f.msg || f.kind}${f.decision ? ` (${f.decision})` : ''}`);
    L.push('');
  }
  if (!n) L.push('Nothing waits for the Owner.', '');
  // HELD (2026-12-03): parts the pipeline could not fix within its repair limit; isolated, never render-ready.
  const held = segState.filter((s) => s.gate === 'HELD');
  if (held.length) {
    L.push(`## Held by the pipeline (${held.length}): not render-ready, the rest goes on`, '');
    for (const s of held) L.push(`- ${s.segment}: ${(s.gate_reasons || []).filter((r) => r.scope === 'held').map((r) => r.id).join(', ') || 'held'}`);
    L.push('');
  }
  // Decisions the pipeline took itself (I, Owner 2026-12-03), listed for later review; the Owner may overrule any.
  const policy = [...decisions.values()].filter((d) => d.status === 'chosen' && d.chosen_by === 'policy');
  if (policy.length) {
    L.push(`## Taken by the pipeline (${policy.length}), for later review`, '');
    for (const d of policy) L.push(`- ${d.id} (${d.scenes.join(', ')}): ${d.chosen} — ${d.policy?.rule}: ${d.policy?.why}`);
    L.push('');
  }
  const closed = [...decisions.values()].filter((d) => d.status === 'chosen' && d.chosen_by !== 'policy');
  L.push(`## Closed (${closed.length + errata.length})`, '');
  for (const d of closed) L.push(`- ${d.id} (${d.scenes.join(', ')}): ${d.chosen} — Owner: ${d.owner_quote || d.chosen_note}`);
  for (const e of errata) L.push(`- ${e.id}: "${e.from}" -> "${e.to}" (script errata; Writer: ${e.writer_status})`);
  if (!closed.length && !errata.length) L.push('- none');
  return L.join('\n') + '\n';
}
function pushOptions(L, d) {
  for (const o of d.options || []) L.push(`- Option ${o.key}: ${o.text}${o.adds_event ? ' (adds an event)' : ''}${o.changes_meaning ? ` — meaning: ${o.changes_meaning}` : ''}`);
  if (d.recommended) L.push(`- Recommended: ${d.recommended.key}, ${d.recommended.why} (a recommendation, not an approval)`);
}
