#!/usr/bin/env node
// Segment length test (skill protocol.segmentLengthParams; pin source/segment-length.json, shipped by the 15s package). In memory except one temporary brief, writes nothing in the workspace.
//   P  paramsOf: no input = 9s + 10s as before; the pin moves only the two segment ceilings; a plan's own params still win
//   V  the pin is validated: whole seconds, above 10, at most 15, room for the 1s end hold
//   S  the seed: no pin = the same skeleton byte for byte; pinned = fewer segments, content <= 14, generated <= 15, whole seconds, every beat once and in order, no cut above the 9s cut ceiling, 7 images at most
//   H  the half second that makes a segment whole never pushes a cut past the no-padding slack
//   T  the splitter: a line of 12s stays one beat when pinned and is divided when not; a line of 20s is divided into parts of at most 14s
//   G  the gates: segment-cap, segment-packing and cut-length follow the pin; a half second total is refused when pinned; without the pin all of it is as before
//   B  the author brief states the film's ceiling, and the phrase it rewrites is still in the skill's template
//   R  renderSeconds (Script Studio 2026-12-03, KB test2): the hold is lengthened so every segment lasts a length the generator makes; content, cuts and beats do not move; every gate the plain pin passes still passes
//
//   node tools/segment-length-test.mjs

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production');
const imp = (f) => import(pathToFileURL(join(SKILL, 'scripts', f)).href);
const { OMNI_PARAMS, endHoldFor, paramsOf, segmentLengthIssues, segmentLengthParams } = await imp('protocol.mjs');
const { beatSeconds, contentSeconds, referenceCount, seedPlan, segmentDuration } = await imp('planner.mjs');
const { expandBeats } = await imp('splitter.mjs');
const { adaptInput, checkInput } = await imp('adapter.mjs');
const { gateReport } = await imp('gates.mjs');

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };
const EPS = 1e-9;
const PIN = { segmentLength: 1, maxSegmentSeconds: 15, maxContentSeconds: 14, wholeSeconds: true };

const LINES = ['You hired them.', 'I did what I had to do and I would do it again.', 'Yes.', 'Then tell me why the money left the account the night before the fire.', 'No.', 'You knew all of it from the very first day and you said nothing to anyone.', 'Leave.', 'I will go when you give me the letter and not one minute before.'];
const script = () => ({
  title: 'T',
  scenes: [
    { id: 'S1', location: 'LOC-R', heading: 'INT. ROOM — NIGHT', time: 'NIGHT', beats: Array.from({ length: 24 }, (_, k) => (k % 3 === 2 ? { action: 'NameA sets the cup down on the table.' } : { speaker: k % 3 ? 'CHAR-B' : 'CHAR-A', line: LINES[k % LINES.length], delivery: '', voiceover: false })) },
    { id: 'S2', location: 'LOC-R', heading: 'INT. ROOM — NIGHT', time: 'NIGHT', beats: [{ action: 'NameB opens the letter.' }, { speaker: 'CHAR-B', line: LINES[1], delivery: '', voiceover: false }] },
  ],
});
const build = (extra = {}) => adaptInput({
  script: script(),
  characters: ['A', 'B'].map((x) => ({ id: `CHAR-${x}`, name: `Name${x}`, aliases: [], reference: `refs/${x}.png` })),
  locations: [{ id: 'LOC-R', name: 'room', reference: 'refs/R.png' }], props: [], promptBuilder: 'omni-prompt/4', promptMode: 'lean', ...extra,
});
const pinned = (extra = {}) => Object.assign(build(extra), { segmentLength: { ...PIN } });

// P
ok(OMNI_PARAMS.maxContentSeconds === 9 && OMNI_PARAMS.maxSegmentSeconds === 10, 'P the defaults stay 9s + 10s');
ok(paramsOf({}).maxContentSeconds === 9 && paramsOf({}, {}).maxSegmentSeconds === 10 && !paramsOf({}, {}).wholeSeconds, 'P no pin = the defaults');
{
  const p = paramsOf({}, { segmentLength: PIN });
  ok(p.maxContentSeconds === 14 && p.maxSegmentSeconds === 15 && p.wholeSeconds === true, 'P the pin moves the two ceilings');
  ok(p.maxRefs === 7 && p.maxCutSeconds === OMNI_PARAMS.maxCutSeconds && p.minCutSeconds === OMNI_PARAMS.minCutSeconds && p.endHoldSeconds === 1, 'P 7 images, the cut limits and the 1s hold stay');
  ok(paramsOf({ params: { maxContentSeconds: 4 } }, { segmentLength: PIN }).maxContentSeconds === 4, 'P the params of a plan still win');
  ok(Object.keys(segmentLengthParams({})).length === 0, 'P no pin adds nothing');
}

// V
ok(segmentLengthIssues(PIN).length === 0, 'V 15 + 14 is valid');
for (const [bad, why] of [[{ ...PIN, maxSegmentSeconds: 16 }, 'above 15'], [{ ...PIN, maxSegmentSeconds: 10 }, 'not above 10'], [{ ...PIN, maxSegmentSeconds: 14.5 }, 'not whole'], [{ ...PIN, maxContentSeconds: 15 }, 'no room for the hold'], [{ ...PIN, maxContentSeconds: 8 }, 'content below 9'], [{ ...PIN, wholeSeconds: 'yes' }, 'wholeSeconds not a boolean']]) ok(segmentLengthIssues(bad).length > 0, `V refused: ${why}`);
ok(checkInput(build()).every((m) => !/segmentLength/.test(m)), 'V no pin, nothing to check');
ok(checkInput(pinned()).every((m) => !/segmentLength/.test(m)), 'V a valid pin passes the input check');
ok(checkInput(Object.assign(build(), { segmentLength: { ...PIN, maxSegmentSeconds: 20 } })).some((m) => /segmentLength/.test(m)), 'V a bad pin fails the input check');
ok(checkInput(Object.assign(build(), { promptBuilder: 'omni-prompt/2', promptMode: undefined, segmentLength: { ...PIN } })).some((m) => /segmentLength needs promptBuilder/.test(m)), 'V the pin needs omni-prompt/4');

// S
const cutPin = { cutLength: 1, maxCutSeconds: 9 };
const planOff = seedPlan(Object.assign(build(), { cutLength: cutPin }));
const inputOn = Object.assign(pinned(), { cutLength: cutPin });
const planOn = seedPlan(inputOn);
ok(JSON.stringify(seedPlan(build())) === JSON.stringify(seedPlan(Object.assign(build(), { segmentLength: undefined }))), 'S no pin = the same skeleton');
ok(planOff.segments.every((s) => contentSeconds(s) <= 9 + EPS && segmentDuration(s) <= 10 + EPS), 'S no pin: the old ceilings');
ok(planOn.segments.length < planOff.segments.length, `S pinned: fewer segments (${planOn.segments.length} < ${planOff.segments.length})`);
ok(planOn.segments.some((s) => contentSeconds(s) > 9), 'S pinned: segments really run past 9s');
ok(planOn.segments.every((s) => contentSeconds(s) <= 14 + EPS && segmentDuration(s) <= 15 + EPS), 'S pinned: content <= 14 and generated <= 15');
ok(planOn.segments.every((s) => Number.isInteger(segmentDuration(s))), `S pinned: every segment is a whole number of seconds: ${planOn.segments.map(segmentDuration).join(',')}`);
ok(planOff.segments.some((s) => !Number.isInteger(segmentDuration(s))), 'S no pin: half seconds stay as before (this sample has some)');
ok(planOn.segments.every((s) => s.cuts.reduce((n, c) => n + (c.endHold?.seconds ?? 0), 0) === 1 && s.cuts[s.cuts.length - 1].endHold?.seconds === 1), 'S pinned: one 1s hold, on the last cut');
ok(planOn.segments.flatMap((s) => s.cuts).every((c) => c.seconds - (c.endHold?.seconds ?? 0) <= 9 + EPS), 'S pinned: no cut above the 9s cut ceiling');
ok(planOn.segments.every((s) => referenceCount(s.cuts) <= 7), 'S pinned: at most 7 images');
{
  const owned = (plan) => plan.segments.flatMap((s) => s.cuts.filter((c) => !c.continues).map((c) => `${s.scene}:${c.beats.join('-')}`));
  ok(JSON.stringify(owned(planOn)) === JSON.stringify(owned(planOff)), 'S pinned: the same beats in the same order, only the boundaries move');
  ok(new Set(planOn.segments.map((s) => s.scene)).size === 2 && planOn.segments.every((s) => s.cuts.length > 0), 'S pinned: a segment never crosses a scene');
}

// H
{
  const scene = new Map(inputOn.scenes.map((s) => [s.id, s]));
  const p = paramsOf({}, inputOn);
  const over = [];
  for (const s of planOn.segments) for (const c of s.cuts) {
    const need = scene.get(s.scene).beats.slice(c.beats[0] - 1, c.beats[1]).reduce((n, b) => n + beatSeconds(b, p), 0);
    if (c.seconds - (c.endHold?.seconds ?? 0) > need + p.paddingSlackSeconds + EPS) over.push(`${s.id} ${c.beats}`);
  }
  ok(over.length === 0, `H no cut leaves the no-padding slack: ${over.join(' | ')}`);
  const pad = gateReport(planOn, inputOn, {}).find((g) => g.id === 'no-padding');
  ok(pad?.ok === true, `H the no-padding gate agrees: ${pad?.detail}`);
}

// T
{
  const twelve = Array.from({ length: 30 }, (_, k) => `word${k}`).join(' ') + '.';
  const twenty = Array.from({ length: 50 }, (_, k) => `word${k}`).join(' ') + '.';
  const beatsOf = (text, params) => expandBeats([{ speaker: 'CHAR-A', line: text }], params).beats;
  ok(beatsOf(twelve, {}).length === 2, 'T no pin: a line of about 12s is divided');
  ok(beatsOf(twelve, segmentLengthParams({ segmentLength: PIN })).length === 1, 'T pinned: a line of about 12s stays one beat');
  const parts = beatsOf(twenty, segmentLengthParams({ segmentLength: PIN }));
  const wc = (s) => s.split(/\s+/).length;
  ok(parts.length === 2 && parts.every((b) => wc(b.line) / OMNI_PARAMS.wordsPerSecond + OMNI_PARAMS.dialoguePad <= 14 + EPS), 'T pinned: a line of about 20s is divided into parts of at most 14s');
  ok(parts.map((b) => b.line).join(' ') === twenty, 'T pinned: the parts join back to the line');
}

// G
{
  const gate = (plan, input, id) => gateReport(plan, input, {}).find((g) => g.id === id);
  const longSeg = planOn.segments.find((s) => contentSeconds(s) > 9);
  const plan1 = { ...planOn, segments: planOn.segments };
  ok(gate(plan1, inputOn, 'segment-cap').ok, `G pinned: the seeded plan passes segment-cap: ${gate(plan1, inputOn, 'segment-cap').detail}`);
  ok(gate(plan1, inputOn, 'cut-length').ok, `G pinned: the seeded plan passes cut-length: ${gate(plan1, inputOn, 'cut-length').detail}`);
  ok(gate(plan1, inputOn, 'segment-packing').ok, `G pinned: the seeded plan passes segment-packing: ${gate(plan1, inputOn, 'segment-packing').detail}`);
  ok(!gate(plan1, Object.assign(build(), { cutLength: cutPin }), 'segment-cap').ok, 'G the same plan without the pin fails segment-cap');
  ok(gate(planOff, Object.assign(build(), { cutLength: cutPin }), 'segment-cap').ok, 'G no pin: the 9s plan passes as before');
  ok(!gate(planOff, inputOn, 'segment-packing').ok, 'G pinned: the 9s plan is told to pack further');
  const stretched = JSON.parse(JSON.stringify(planOn));
  stretched.segments[0].cuts[0].seconds += 0.5;
  ok(/whole seconds|ceiling/.test(gate(stretched, inputOn, 'segment-cap').detail ?? ''), 'G pinned: a half second total or a total over the ceiling is refused');
  const over = JSON.parse(JSON.stringify(planOn));
  const big = over.segments.find((s) => s.id === longSeg.id);
  big.cuts[0].seconds += 15 - segmentDuration(longSeg) + 1;
  ok(!gate(over, inputOn, 'segment-cap').ok, 'G pinned: 16s generated is refused');
}

// R
{
  const RS = [4, 6, 8, 10, 15];
  const pr = paramsOf({}, { segmentLength: { ...PIN, renderSeconds: RS } });
  ok(endHoldFor(3, paramsOf({}, { segmentLength: PIN })) === 1 && endHoldFor(11, paramsOf({}, {})) === 1, 'R no list: the 1s hold as before');
  ok([[3, 1], [4, 2], [5, 1], [9, 1], [10, 5], [11, 4], [13, 2], [14, 1]].every(([c, h]) => endHoldFor(c, pr) === h), 'R the hold reaches the next render length');
  ok(endHoldFor(11, paramsOf({}, { segmentLength: { ...PIN, maxSegmentSeconds: 12, maxContentSeconds: 11, renderSeconds: [4, 6, 8, 10] } })) === 1, 'R no render length under the ceiling: the 1s hold');
  ok(segmentLengthIssues({ ...PIN, renderSeconds: RS }).length === 0, 'R a valid list passes');
  ok(segmentLengthIssues({ ...PIN, renderSeconds: [6, 4] }).length === 1 && segmentLengthIssues({ ...PIN, renderSeconds: [4, 16] }).length === 1 && segmentLengthIssues({ ...PIN, renderSeconds: [] }).length === 1, 'R a bad list is refused');
  const inputR = Object.assign(build(), { segmentLength: { ...PIN, renderSeconds: RS }, cutLength: cutPin });
  const planR = seedPlan(inputR);
  ok(planR.segments.every((s) => RS.includes(segmentDuration(s))), `R every segment lasts a render length: ${planR.segments.map(segmentDuration).join(',')}`);
  ok(planR.segments.length === planOn.segments.length && planR.segments.every((s, k) => Math.abs(contentSeconds(s) - contentSeconds(planOn.segments[k])) < EPS), 'R the same segments with the same content as the plain pin');
  ok(JSON.stringify(planR.segments.map((s) => s.cuts.map((c) => c.beats))) === JSON.stringify(planOn.segments.map((s) => s.cuts.map((c) => c.beats))), 'R the same cuts and beats');
  ok(planR.segments.every((s) => s.cuts.slice(0, -1).every((c) => c.endHold == null) && s.cuts.at(-1).endHold.seconds >= 1), 'R one hold, on the last cut, never shorter than 1s');
  ok(planR.segments.some((s) => s.cuts.at(-1).endHold.seconds > 1), 'R this sample really lengthens some holds');
  const failed = (plan, input) => gateReport(plan, input, {}).filter((g) => !g.ok).map((g) => g.id).sort();
  const before = failed(planOn, inputOn), after = failed(planR, inputR);
  ok(after.every((id) => before.includes(id)), `R no gate fails that the plain pin passes: ${after.filter((id) => !before.includes(id)).join(', ')}`);
  // KB Tes 3: build-input loaded the pin field by field and dropped renderSeconds, so a real film never lengthened its holds
  const bi = readFileSync(join(TOOLS, 'build-input.mjs'), 'utf8');
  ok(/renderSeconds: segLenPin\.renderSeconds/.test(bi), 'R build-input carries renderSeconds from source/segment-length.json into the input');
}

// B
{
  const tmp = mkdtempSync(join(tmpdir(), 'segment-length-test-'));
  const brief = (pin) => {
    mkdirSync(join(tmp, 'source'), { recursive: true });
    if (pin) writeFileSync(join(tmp, 'source', 'segment-length.json'), JSON.stringify(pin));
    else rmSync(join(tmp, 'source', 'segment-length.json'), { force: true });
    const r = spawnSync(process.execPath, [join(TOOLS, 'pipeline.mjs'), 'brief', '--root', tmp], { encoding: 'utf8' });
    const f = join(tmp, 'planning', 'AUTHOR-BRIEF.md');
    return r.status === 0 && existsSync(f) ? readFileSync(f, 'utf8') : `failed: ${r.stderr}`;
  };
  try {
    ok(readFileSync(join(SKILL, 'references', 'author-brief.template.md'), 'utf8').includes('content ≤ 9s + a ~1s end hold'), 'B the phrase the brief rewrites is still in the template');
    ok(brief(null).includes('content ≤ 9s + a ~1s end hold'), 'B no pin: the brief says 9s');
    const on = brief(PIN);
    ok(on.includes('content ≤ 14s + a ~1s end hold') && !on.includes('content ≤ 9s'), 'B pinned: the brief says 14s');
    ok(brief({ segmentLength: 0, maxContentSeconds: 14 }).includes('content ≤ 9s + a ~1s end hold'), 'B a pin switched off: the brief says 9s');
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

if (failures.length) { console.log(`SEGMENT LENGTH TEST FAILED — ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`SEGMENT LENGTH TEST PASSED — ${checks} assertions`);
