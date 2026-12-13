// C3 close (Owner, 2026-12-01): the four gates of a film with Performance DNA on, and the Continuity State view.
// Gate 1 Owner reviews the principals' Performance DNA and every NEEDS_USER_DECISION (performance.json owner_review).
// Gate 2 dry run: the whole pipeline without render; the maps, shot plans, prompts and QC are read, nothing renders.
// Gate 3 pilot: exactly three segments may become render-ready (a strong close-up, a dialogue of two or more people,
//        an action with a prop that cuts into the next segment); the Owner approves the render cost and judges them.
// Gate 4 full: only after the Owner's words that the three pilot videos passed.
// film.json: "performance_stage": "dry_run" (default) | "pilot" | "full"; "performance_pilot": {segments: [3 ids],
// passed?: {owner_quote, date}}. The stage only blocks render readiness (render_blocked_by); it never edits a plan.
// Nothing here knows a film.
import { norm } from './util.mjs';
import { dnaGate, dnaOf, acts } from './performance.mjs';
import { objectStateOn } from './objstate.mjs';
import { CODES } from './perfcheck.mjs';

export const STAGES = ['dry_run', 'pilot', 'full'];
const shortId = (w) => String(w).replace(/^CHAR-/, '');
export const presentIn = (slice) => [...new Set([...Object.entries(slice?.start?.people || {}).filter(([, q]) => q.presence === 'present').map(([w]) => w), ...(slice?.events || []).filter((e) => e.attr === 'scene_presence' && e.to === 'present').map((e) => e.who)])];

export function perfStage(film, pending) {
  const stage = film.performance_stage ?? 'dry_run';
  const pilot = film.performance_pilot || {};
  if (!STAGES.includes(stage)) pending.errors.push({ rule: 'PG1', where: 'film.json performance_stage', msg: `performance_stage: ${STAGES.join('|')} (dry_run until the Owner opens the pilot)` });
  if (['pilot', 'full'].includes(stage) && (!Array.isArray(pilot.segments) || pilot.segments.length !== 3 || new Set(pilot.segments).size !== 3)) pending.errors.push({ rule: 'PG2', where: 'film.json performance_pilot.segments', msg: 'Gate 3: exactly three different segments (a strong close-up, a dialogue of two or more people, an action with a prop that cuts into the next segment); work/PERFORMANCE-GATES.md lists candidates' });
  if (stage === 'full' && !String(pilot.passed?.owner_quote || '').trim()) pending.errors.push({ rule: 'PG3', where: 'film.json performance_pilot.passed', msg: "Gate 4: the whole film only after the three pilot videos passed: performance_pilot.passed {owner_quote (the Owner's words), date}" });
  if (stage !== 'full') pending.notes.push(`Performance stage ${stage}: ${stage === 'dry_run' ? 'Gate 2 dry run, no segment is render-ready' : `Gate 3 pilot, only ${(pilot.segments || []).join(', ')} can be render-ready`} (work/PERFORMANCE-GATES.md).`);
  return stage;
}

// Render blockers of one segment (ids, not gate reasons: they keep render_ready false and change no gate).
export function stageBlockers({ stage, film, dna, seg, slice }) {
  const out = [];
  const blocked = new Map(dnaGate(dna, { os: objectStateOn(film) }).filter((g) => g.blocks).map((g) => [g.who, g]));
  for (const w of presentIn(slice)) if (blocked.has(w)) out.push(`PERF-DNA-${shortId(w)}`);
  if (stage === 'dry_run' || !STAGES.includes(stage)) out.push('PERF-STAGE-DRY-RUN');
  else if (stage === 'pilot' && !(film.performance_pilot?.segments || []).includes(seg.segment)) out.push('PERF-STAGE-PILOT-ONLY');
  else if (stage === 'full' && !String(film.performance_pilot?.passed?.owner_quote || '').trim()) out.push('PERF-STAGE-PILOT-NOT-PASSED');
  return out;
}

// Gate 3 kinds, read from the plans (no judgement of quality: that is the Owner's, on video).
export function pilotKinds({ p, segs, dna }) {
  const shots = p.plan?.shots || [];
  const shifts = (p.rhythm?.performance || []).flatMap((m) => m.shifts || []);
  const closeFace = shots.some((s) => s.shot_type === 'close' && (s.cast || []).some((c) => c.read === 'face' && acts(dna, c.who)));
  const speakers = new Set((p.seg.lines || []).filter((l) => !l.channel).map((l) => l.speaker));
  const propEvent = (p.slice?.events || []).some((e) => e.kind === 'prop');
  const next = segs[segs.indexOf(p.seg) + 1];
  return {
    emotion: closeFace && shifts.some((x) => (x.to_level ?? 0) >= 2),
    dialogue: speakers.size >= 2,
    action: propEvent && !!next,
  };
}

export function gatesMarkdown({ film, stage, dna, spec, scenes, qc, pending }) {
  const name = (id) => (spec?.characters || []).find((c) => c.id === id)?.name || id;
  const L = [`# PERFORMANCE GATES — ${film.title || film.slug}`, '', `Generated on every run with "performance": "dna/1" (src/perfgates.mjs). Stage: **${stage}**. The stage only keeps segments from being render-ready; nothing is rendered by the pipeline.`, ''];
  // Gate 1
  const g1 = dnaGate(dna, { os: objectStateOn(film) });
  L.push('## Gate 1 — Owner review of Performance DNA', '', '| Character | Tier | Owner review | Open decisions | Blocks render |', '|---|---|---|---|---|');
  for (const g of g1) L.push(`| ${name(g.who)} (${g.who}) | ${g.tier} | ${g.approved ? 'approved' : g.stale ? 'void (entry changed)' : g.review || (g.tier === 'principal' ? 'WAITING' : 'not required')} | ${g.open.join(', ') || '-'} | ${g.blocks ? 'yes' : 'no'} |`);
  if (!dna) L.push('', 'No valid Performance DNA yet (see PENDING.md).');
  L.push('', `Gate 1 ${g1.length && !g1.some((g) => g.blocks) ? 'PASSED' : 'OPEN'}: the Owner answers in work/PERFORMANCE-DNA.md order; only the Owner's words go into owner_review.`, '');
  // Gate 2
  const plans = scenes.flatMap((r) => r.plans.map((p) => ({ p, r })));
  const nSegs = scenes.reduce((t, r) => t + r.segs.length, 0);
  const tot = Object.fromEntries(CODES.map((c) => [c, 0]));
  for (const x of qc || []) for (const c of CODES) if (x.codes[c].status === 'FAIL') tot[c] += x.codes[c].items.filter((i) => i.status !== 'confirmed').length;
  const owed = (pending.owed || []).length; const errs = (pending.errors || []).length;
  L.push('## Gate 2 — dry run (no render)', '', `- Segments: ${nSegs}; compiled: ${plans.length}; files owed: ${owed}; errors: ${errs}.`,
    `- Continuity State: work/CONTINUITY-STATE.md. Story Clarity and Scene Performance Maps: segments/*/rhythm.json (clarity, performance). Shot plans: segments/*/shots.json. Prompts: segments/*/prompt.txt. QC: work/PERFORMANCE-QC.md.`,
    `- Open QC items: ${Object.entries(tot).filter(([, n]) => n).map(([c, n]) => `${c} ${n}`).join(', ') || 'none'}.`,
    `- Gate 2 ${plans.length === nSegs && !owed && !errs && !Object.values(tot).some(Boolean) ? 'PASSED (every segment compiled, nothing owed, no open QC item)' : 'OPEN'}. The Owner is asked only about canon decisions (DECISIONS.md, Gate 1), never to review each prompt.`, '');
  // Gate 3
  const kinds = plans.map(({ p, r }) => ({ id: p.seg.segment, k: pilotKinds({ p, segs: r.segs, dna }) }));
  const cand = (key) => kinds.filter((x) => x.k[key]).map((x) => x.id);
  const chosen = film.performance_pilot?.segments || [];
  const known = new Set(scenes.flatMap((r) => r.segs.map((s) => s.segment)));
  for (const id of chosen) if (!known.has(id)) pending.errors.push({ rule: 'PG2', where: 'film.json performance_pilot.segments', msg: `${id} is not a segment of this film` });
  const cover = (key) => chosen.some((id) => kinds.find((x) => x.id === id)?.k[key]);
  L.push('## Gate 3 — three pilot videos (render only after the Owner approves the cost)', '',
    `- Strong emotion in a close-up: ${cand('emotion').slice(0, 12).join(', ') || 'none found'}`,
    `- Dialogue between two or more people: ${cand('dialogue').slice(0, 12).join(', ') || 'none found'}`,
    `- Action with a prop that cuts into the next segment: ${cand('action').slice(0, 12).join(', ') || 'none found'}`,
    `- Chosen (film.json performance_pilot.segments): ${chosen.join(', ') || 'none yet'}${chosen.length ? ` — covers ${['emotion', 'dialogue', 'action'].filter(cover).join(', ') || 'none'} of emotion, dialogue, action` : ''}.`,
    '- Pass criteria (Owner, on video): no jump of posture, place, prop, time or person; the story reads without the screenplay; each character reacts in their own way; face, body and voice agree; Seedance plays every direction; faces, lines and continuity no worse than before.', '');
  // Gate 4
  const passed = film.performance_pilot?.passed;
  L.push('## Gate 4 — whole film', '', passed?.owner_quote ? `- Pilot passed (Owner, ${passed.date || 'date ?'}): "${passed.owner_quote}".` : '- Waits for the Owner\'s words that the three pilot videos passed (film.json performance_pilot.passed).',
    '- A failed pilot is fixed at its layer, never by hand in a prompt: posture / prop / presence -> Continuity State (contract, world); hard to follow -> Story Clarity Map or Shot Plan; everyone acts alike -> Performance DNA; sudden feeling -> Scene Performance Map; Seedance drops directions -> Shot Plan or compiler; wrong tone -> voice direction; QC false alarm -> src/perfcheck.mjs.', '');
  return L.join('\n');
}

// Continuity State: the state at the start and end of every compiled segment, and whether the start takes over the
// end of the segment before (B8 blocks a mismatch inside a scene; a scene cut must be a time or place cut).
export function continuityStateMarkdown({ film, script, spec, scenes }) {
  const name = (id) => (spec?.characters || []).find((c) => c.id === id)?.name || id;
  const L = [`# CONTINUITY STATE — ${film.title || film.slug}`, '', 'Generated (src/perfgates.mjs) from the world ledger slices, the contracts and the Scene Performance Maps. Per segment: who is there, posture, place and facing, what they hold, props, time and light, look, feeling. "= end of X" means the start takes over that end unchanged.', ''];
  const order = scenes.flatMap((r) => r.segs.map((s) => s.segment));
  const planOf = new Map(scenes.flatMap((r) => r.plans.map((p) => [p.seg.segment, p])));
  for (const r of scenes) {
    const heading = norm(script?.scenes?.find((s) => s.key === r.key)?.heading || r.scene?.heading || '');
    const light = String(r.contract?.location?.light || '').replace(/[.\s]+$/, '');
    for (const p of r.plans) {
      const before = order[order.indexOf(p.seg.segment) - 1] || null;
      const prev = before ? planOf.get(before) || null : null;
      const snapRows = (snap, side) => {
        const out = [];
        for (const [w, q] of Object.entries(snap?.people || {})) {
          if (q.presence !== 'present') continue;
          const holds = Object.entries(snap.props || {}).filter(([, x]) => x.holder === w).map(([id]) => id.replace(/^PROP-/, '').toLowerCase());
          const look = Object.entries(q.appearance || {}).map(([a, v]) => `${a} ${v}`).join(', ');
          const m = (p.rhythm?.performance || []).find((x) => x.who === w);
          const feel = m ? (side === 'start' ? `${m.carry_in?.state || ''} (${m.carry_in?.family} ${m.carry_in?.level})` : `${m.exit?.state || ''} (${m.exit?.family} ${m.exit?.level})`) : '-';
          out.push(`| ${side} | ${name(w)} | ${q.posture || '?'} | ${q.anchor || '?'}${q.facing ? `, ${q.facing}` : ''} | ${holds.join(', ') || '-'} | ${look || '-'} | ${feel} |`);
        }
        return out;
      };
      const propLine = (snap) => Object.entries(snap?.props || {}).map(([id, x]) => `${id.replace(/^PROP-/, '').toLowerCase()}: ${x.holder || '?'}${x.state ? ` (${x.state})` : ''}`).join('; ') || '-';
      const diffs = [];
      if (prev) {
        const a = prev.slice?.end || {}; const z = p.slice?.start || {};
        for (const w of new Set([...Object.keys(a.people || {}), ...Object.keys(z.people || {})])) {
          const x = a.people?.[w]; const y = z.people?.[w];
          for (const k of ['presence', 'posture', 'anchor']) if ((x?.[k] ?? null) !== (y?.[k] ?? null)) diffs.push(`${name(w)} ${k} ${x?.[k] ?? '-'} -> ${y?.[k] ?? '-'}`);
          if (JSON.stringify(x?.appearance || {}) !== JSON.stringify(y?.appearance || {})) diffs.push(`${name(w)} look changes`);
        }
        for (const id of new Set([...Object.keys(a.props || {}), ...Object.keys(z.props || {})])) { const x = a.props?.[id]; const y = z.props?.[id]; if (x && y && (x.holder !== y.holder || (x.state ?? null) !== (y.state ?? null))) diffs.push(`${id} ${x.holder}/${x.state ?? '-'} -> ${y.holder}/${y.state ?? '-'}`); }
      }
      const same = prev && prev.seg.scene === p.seg.scene;
      const cut = !before ? 'film start' : !prev ? `after ${before} (not compiled in this run: not compared)` : same ? 'segment cut (same moment)' : `scene cut: ${p.slice?.boundary?.kind || '?'}${p.slice?.boundary?.reason ? ` (${p.slice.boundary.reason})` : ''}`;
      L.push(`## ${p.seg.segment} — ${heading}`, `Time and light: ${heading.split(/\s+[—-]\s+/).pop() || '?'}; ${light || '?'}. Cut in: ${cut}. ${!prev ? '' : diffs.length ? `Differs from end of ${prev.seg.segment}: ${diffs.join('; ')}${same ? ' (inside a scene: B8 blocks this; check the data)' : ' (explained only by the time / place cut above)'}.` : `= end of ${prev.seg.segment}.`}`, '',
        '| | Person | Posture | Place, facing | Holds | Look | Feeling |', '|---|---|---|---|---|---|---|', ...snapRows(p.slice?.start, 'start'), ...snapRows(p.slice?.end, 'end'), '', `Props start: ${propLine(p.slice?.start)}. End: ${propLine(p.slice?.end)}.`, '');
    }
  }
  return L.join('\n');
}
