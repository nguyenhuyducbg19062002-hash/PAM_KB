#!/usr/bin/env node
// Direction metrics test. In memory, writes nothing. The numbers of the audit (docs/dao-dien-hinh-audit-thiet-ke-2026-11-07.md, 1.2) are checked on the delivered films when they sit next to this workspace.
//   node tools/direction-metrics-test.mjs

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describeMetrics, directionMetrics } from './direction-metrics.mjs';

let pass = 0; let fail = 0; let skipped = 0;
const ok = (c, msg) => { if (c) pass += 1; else { fail += 1; console.log(`  FAIL ${msg}`); } };

const line = (speaker) => ({ kind: 'line', speaker, text: 'x' });
const act = () => ({ kind: 'action', text: 'x' });
const input = { scenes: [{ id: 'A', beats: [line('CHAR-X'), line('CHAR-Y'), act(), line('CHAR-X'), line('CHAR-X')] }, { id: 'B', beats: [act()] }] };
const cut = (beats, o = {}) => ({ beats, seconds: 3, size: 'close', camera: 'static', cameraPosition: 'P', characters: [], ...o });
const segs = [
  { id: '1', scene: 'A', cuts: [cut([1, 1], { characters: ['CHAR-X'] })] },
  { id: '2', scene: 'A', cuts: [cut([2, 2], { characters: ['CHAR-X'], cameraPosition: 'Q', seconds: 5, size: 'wide', camera: 'push-in' }), cut([3, 3], { cameraPosition: 'p ', note: 'held because it hurts' })] },
  { id: '3', scene: 'A', cuts: [cut([4, 4], { characters: ['CHAR-X', 'CHAR-Y'] })] },
  { id: '4', scene: 'A', cuts: [cut([5, 5], { characters: ['CHAR-X'], continues: true })] },
  { id: '5', scene: 'B', cuts: [cut([1, 1], { cameraPosition: 'P' })] },
];
const m = directionMetrics(input, segs, new Map([['A', new Set([2, 4])]]));
ok(m.segments === 5 && m.cuts === 6, 'counts segments and cuts');
ok(m.lineCuts === 3 && m.onlySpeaker === 1 && m.oneOther === 1 && m.twoOrMore === 1, 'a line cut is counted once by who is in it, a continuing cut owes no line');
ok(m.distinctPositions === 3 && Math.abs(m.distinctPerCut - 0.5) < 1e-9, 'positions are distinct inside a scene, case and outer spaces ignored, a new scene starts over');
ok(m.adjacent === 4 && m.positionChanges === 2, 'position changes are counted between adjacent cuts of one scene');
ok(m.boundaries === 3, 'a boundary between two scenes is not a boundary inside a scene');
ok(m.betweenSpeakers === 1, 'only the boundary between lines of two speakers counts');
ok(m.turnsKnown === 2 && m.beforeTurn === 2, 'a segment that opens on a turn beat is a boundary right before that turn');
ok(directionMetrics(input, segs).turnsKnown === 0, 'no turns known without design.turns');
ok(m.because === 1, 'counts because anywhere in the plan');
ok(m.shortCuts === 5 && m.staticCuts === 5 && m.sizes.wide === 1 && m.sizes.close === 5, 'cut length, static share and sizes');
ok(Math.abs(m.meanCut - 20 / 6) < 1e-9, 'mean cut length');
ok(m.withSetup === 0 && !describeMetrics('x', m).some((l) => /set-ups/.test(l)), 'the set-up line appears only when a plan carries the fields');
const withSetup = directionMetrics(input, [{ id: '1', scene: 'A', cuts: [cut([1, 1], { cameraPosition: '', setup: 'A', purpose: 'p', cutReason: 'r' }), cut([2, 2], { cameraPosition: '', setup: 'A' }), cut([3, 3], { setup: 'new', cameraPosition: 'R' })] }]);
ok(withSetup.distinctPositions === 2, 'a cut with only a set-up counts as that set-up');
ok(withSetup.withSetup === 3 && withSetup.newSetup === 1 && withSetup.withPurpose === 1 && withSetup.withCutReason === 1, 'counts set-up, new set-up, purpose and cutReason');
ok(describeMetrics('x', withSetup).some((l) => /set-ups/.test(l)), 'the set-up line is printed when present');
const empty = directionMetrics({ scenes: [] }, []);
ok(empty.cuts === 0 && empty.distinctPerCut === null && describeMetrics('x', empty).some((l) => /n\/a/.test(l)), 'an empty plan prints n/a and does not throw');

// the audit's numbers, on the delivered films
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const AUDIT = [
  ['the-wedding-she-won-t-save', { cuts: 562, per: '0.73', only: 50, between: 40, boundaries: 198 }],
  ['heard-chef', { cuts: 538, per: '0.64', only: 45, between: 49, boundaries: 196 }],
  ['the-ruined-engagement-gown-v2-audit', { cuts: 109, per: '0.70', only: 35, between: 3, boundaries: 31 }],
];
const pct = (a, b) => Math.round((100 * a) / b);
for (const [film, want] of AUDIT) {
  const d = join(ROOT, `production-${film}`, 'video-full');
  if (!existsSync(join(d, 'input.json'))) { skipped += 1; continue; }
  const r = directionMetrics(read(join(d, 'input.json')), read(join(d, 'plan.json')).segments);
  ok(r.cuts === want.cuts && r.distinctPerCut.toFixed(2) === want.per, `${film}: ${want.per} positions per cut in ${want.cuts} cuts, got ${r.distinctPerCut.toFixed(2)} in ${r.cuts}`);
  ok(pct(r.onlySpeaker, r.lineCuts) === want.only, `${film}: ${want.only}% only the speaker`);
  ok(r.boundaries === want.boundaries && pct(r.betweenSpeakers, r.boundaries) === want.between, `${film}: ${want.between}% of ${want.boundaries} boundaries between speakers`);
}
const spare = join(ROOT, 'production-the-spare-key-test-excerpt', 'video-full', 'input.json');
const before = ['S1', 'S3'].map((s) => join(ROOT, 'docs', 'baseline-2026-11-07', `sc-EP01-${s}.before.mjs`));
if (existsSync(spare) && before.every(existsSync)) {
  const list = (await Promise.all(before.map(async (f) => (await import(pathToFileURL(f).href)).default))).flat();
  const r = directionMetrics(read(spare), list);
  ok(r.cuts === 38 && r.distinctPerCut.toFixed(2) === '0.71', `the Spare Key plan that was rendered: 0.71 positions per cut in 38 cuts, got ${r.distinctPerCut.toFixed(2)} in ${r.cuts}`);
  ok(pct(r.onlySpeaker, r.lineCuts) === 64, 'the Spare Key plan that was rendered: 64% only the speaker');
  ok(pct(r.betweenSpeakers, r.boundaries) === 38, 'the Spare Key plan that was rendered: 38% of boundaries between speakers');
} else skipped += 1;

if (fail) { console.log(`DIRECTION METRICS TEST FAILED — ${fail} failed, ${pass} passed`); process.exit(1); }
console.log(`DIRECTION METRICS TEST PASSED — ${pass} assertions${skipped ? ` (${skipped} film checks skipped: film not present)` : ''}`);
