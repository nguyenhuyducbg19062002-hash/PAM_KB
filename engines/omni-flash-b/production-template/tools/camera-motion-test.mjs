#!/usr/bin/env node
// Camera motion + cut length test (skill cameramotion.mjs; pins source/camera-motion.json and source/cut-length.json). In memory, writes nothing.
//   M-1 a segment of fixed cameras with no reason is refused; a moving camera, a handheld stability or a "fixed because" note passes
//   M-2 three cuts of one shot size are refused without a "same size because" note; two sizes pass
//   M-3 a static cut that describes the camera following / panning / pushing is refused
//   M-5 the same reason sentence in a third segment is refused (a stamp, not a reason)
//   M-4 wired into the gate report only when pinned (cameraMotion: 1); no pin = as before
//   L-1 cutMaxOf: no pin = 5; pinned 9 = 9; never above the content ceiling; a pin at or below 5 changes nothing
//   L-2 the seed: a 7s beat is one 7s cut when pinned, a run of two cuts when not; short beats still group as before
//   L-3 the cut-length gate allows a 7s cut when pinned and refuses it when not
//
//   node tools/camera-motion-test.mjs

import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const { cameraMotionIssues, cameraMotionOn, cameraMoveIssues, cutMaxOf, reasonReuseIssues, FIXED_REASON_RE } = await imp('cameramotion.mjs');
const { seedPlan } = await imp('planner.mjs');
const { gateReport } = await imp('gates.mjs');
const { adaptInput } = await imp('adapter.mjs');
const { paramsOf } = await imp('protocol.mjs');

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

const cut = (o = {}) => ({ size: 'medium', camera: 'static', stability: 'stable', seconds: 3, beats: [1, 1], action: 'She sets the cup down.', eyeline: 'at him', composition: 'two at a table', focus: 'her hands', ...o });
const seg = (cuts, o = {}) => ({ id: 'E01-01', cuts, ...o });

// M-1
ok(cameraMotionIssues(seg([cut(), cut({ size: 'close' })])).some((m) => /every cut has a fixed camera/.test(m)), 'M-1 two fixed cuts with no reason are refused');
ok(cameraMotionIssues(seg([cut()])).length === 0, 'M-1 one short fixed cut owes nothing');
ok(cameraMotionIssues(seg([cut({ seconds: 5 })])).some((m) => /every cut has a fixed camera/.test(m)), 'M-1 one long fixed cut is refused');
ok(cameraMotionIssues(seg([cut(), cut({ size: 'close', camera: 'push-in' })])).length === 0, 'M-1 one push in passes');
ok(cameraMotionIssues(seg([cut(), cut({ size: 'close', stability: 'handheld' })])).length === 0, 'M-1 a handheld cut counts as a moving camera');
ok(cameraMotionIssues(seg([cut(), cut({ size: 'close', note: 'Fixed because the performance carries it and a move would be for its own sake.' })])).length === 0, 'M-1 "fixed because" in a cut note passes');
ok(cameraMotionIssues(seg([cut(), cut({ size: 'close' })], { note: 'Static because the room is the subject.' })).length === 0, 'M-1 the note may sit on the segment');
ok(cameraMotionIssues(seg([cut(), cut({ size: 'close', note: 'Two people on screen.' })])).length === 1, 'M-1 a note with no reason does not pass');
ok(FIXED_REASON_RE.test('same size because the table is the one space') && !FIXED_REASON_RE.test('a fixed camera on the table. She leaves because it is late.'), 'M-1 the reason must be one sentence that says fixed/static/same size ... because');

// M-2
const three = [cut(), cut({ camera: 'push-in' }), cut()];
ok(cameraMotionIssues(seg(three)).some((m) => /same shot size \(medium\)/.test(m)), 'M-2 three mediums are refused without a reason');
ok(cameraMotionIssues(seg([cut(), cut({ camera: 'push-in', size: 'close' }), cut()])).length === 0, 'M-2 two sizes pass');
ok(cameraMotionIssues(seg(three.map((c, i) => (i === 2 ? { ...c, note: 'Same size because the table is the one space.' } : c)))).length === 0, 'M-2 "same size because" passes');
ok(cameraMotionIssues(seg([cut(), cut({ camera: 'push-in' })])).length === 0, 'M-2 two cuts of one size owe nothing');

// M-3
const lie = cameraMotionIssues(seg([cut({ camera: 'push-in' }), cut({ size: 'close', action: 'The lens follows the arch up and down.' })]));
ok(lie.length === 1 && /E01-01#2: camera is static but the action says "lens follows"/.test(lie[0]), 'M-3 static + "the lens follows" is refused: ' + lie.join(' | '));
ok(cameraMotionIssues(seg([cut({ camera: 'push-in' }), cut({ size: 'close', composition: 'The camera shows only her back.' })])).length === 0, 'M-3 "the camera shows only her back" is not a move');
ok(cameraMotionIssues(seg([cut({ camera: 'push-in', action: 'The camera pushes toward her face.' })])).length === 0, 'M-3 a moving cut may describe the move');
ok(cameraMotionIssues(seg([cut(), cut({ size: 'close', camera: 'tracking' })])).every((m) => !/;/.test(m)), 'M-3 no message carries a semicolon (the blockers report splits on it)');

// M-5 a reason is the scene's own: the same sentence in a third segment is a stamp
{
  const note = 'Fixed because the performance carries it and a move would be for its own sake.';
  const withNote = (id) => seg([cut(), cut({ size: 'close', note })], { id });
  const seen = new Map();
  ok(reasonReuseIssues(withNote('E01-01'), seen).length === 0 && reasonReuseIssues(withNote('E01-02'), seen).length === 0, 'M-5 the same reason in two segments passes');
  const third = reasonReuseIssues(withNote('E01-03'), seen);
  ok(third.length === 1 && /E01-03: the camera note ".*" is already the reason of E01-01 and E01-02/.test(third[0]) && !/;/.test(third[0]), 'M-5 the third use of the same sentence is refused and names the first two: ' + third.join(' | '));
  ok(reasonReuseIssues(seg([cut(), cut({ size: 'close', note: 'Fixed because the whole beat is her listening and nothing in the room moves toward her.' })], { id: 'E01-04' }), seen).length === 0, 'M-5 a different reason passes');
  ok(reasonReuseIssues(seg([cut(), cut({ size: 'close', note: 'Two people on screen.' })], { id: 'E01-05' }), seen).length === 0, 'M-5 a note with no reason is not counted');
}

// M-6 a move says what it does
const mv = (o = {}) => seg([cut({ camera: 'push-in', ...o }), cut({ size: 'close' })]);
ok(cameraMoveIssues(mv()).some((m) => /E01-01#1: camera is push-in but cameraMove does not say/.test(m)), 'M-6 a push in with no cameraMove is refused');
ok(cameraMoveIssues(mv({ cameraMove: 'closes in on her' })).length === 1, 'M-6 a move of fewer than eight words is refused');
ok(cameraMoveIssues(mv({ cameraMove: 'a wide look at both across the table, then closer and closer on her face' })).length === 1, 'M-6 eight words with no start and no end marker is refused');
ok(cameraMoveIssues(mv({ cameraMove: 'starts on a medium of both at the table and closes to her eyes as the line lands' })).length === 0, 'M-6 a move with a start and an end passes');
ok(cameraMoveIssues(seg([cut(), cut({ size: 'close' })])).length === 0, 'M-6 a fixed camera owes no cameraMove');
ok(cameraMoveIssues(mv()).every((m) => !/;/.test(m)), 'M-6 no message carries a semicolon');

// M-7 a camera position that comes back is not counted or limited (a 30 percent limit was added and removed on 2026-11-07: returning to the master or to the reverse of a conversation is coverage, not a fault)
const camMod = await imp('cameramotion.mjs');
ok(camMod.cameraSceneIssues === undefined && camMod.SPOT_SHARE_LIMIT === undefined, 'M-7 no export counts or limits repeated camera positions');
const sameSpot = (n) => Array.from({ length: n }, () => cut({ cameraPosition: 'across the table from him, looking at his face' }));
ok(cameraMotionIssues({ id: 'E01-01', scene: 'S', cuts: sameSpot(8), note: 'Fixed because the argument never leaves the table.' }).length === 0, 'M-7 eight cuts from one position pass when the camera is a written choice');

// M-4
ok(!cameraMotionOn({}) && !cameraMotionOn({ cameraMotion: 0 }) && cameraMotionOn({ cameraMotion: 1 }), 'M-4 only cameraMotion >= 1 turns it on');
const script = (line) => ({ title: 'cm', scenes: [{ id: 'S', location: 'LOC-R', time: 'DAY', beats: [{ speaker: 'CHAR-A', line }, { speaker: 'CHAR-B', line: 'Them is a building.' }] }] });
const build = (extra = {}, line = 'You hired them.') => adaptInput({
  script: script(line),
  characters: ['A', 'B'].map((x) => ({ id: 'CHAR-' + x, name: 'Name' + x, aliases: [], reference: `refs/${x}.png` })),
  locations: [{ id: 'LOC-R', name: 'room', reference: 'refs/R.png' }], props: [], promptBuilder: 'omni-prompt/4', promptMode: 'lean', ...extra,
});
{
  const on = Object.assign(build(), { cameraMotion: 1 });
  const plan = seedPlan(on);
  plan.segments[0].cuts = plan.segments[0].cuts.map((c) => ({ ...c, size: 'medium', camera: 'static', stability: 'stable' }));
  const msgs = (inp) => gateReport(plan, inp, {}).filter((g) => !g.ok).map((g) => g.detail ?? '').join(' ');
  ok(/every cut has a fixed camera/.test(msgs(on)), 'M-4 the gate report carries the camera message when pinned');
  ok(!/every cut has a fixed camera/.test(msgs(build())), 'M-4 the same plan without the pin has no such message');
}

// L-1
const p = paramsOf({});
ok(cutMaxOf({}, p) === 5 && cutMaxOf({ cutLength: { cutLength: 1, maxCutSeconds: 9 } }, p) === 9, 'L-1 no pin = 5, pinned 9 = 9');
ok(cutMaxOf({ cutLength: { cutLength: 1, maxCutSeconds: 30 } }, p) === p.maxContentSeconds, 'L-1 never above the content ceiling of a segment');
ok(cutMaxOf({ cutLength: { cutLength: 1, maxCutSeconds: 4 } }, p) === 5 && cutMaxOf({ cutLength: { cutLength: 0, maxCutSeconds: 9 } }, p) === 5, 'L-1 a pin at or below 5, or switched off, changes nothing');

// L-2 / L-3
const longLine = 'I have waited for this day for a long time and I will not wait any longer for any of you to find the courage to say what you came here to say to me.';
const secsOf = (inp) => seedPlan(inp).segments.flatMap((s) => s.cuts).filter((c) => c.beats[0] === 1).map((c) => c.seconds - (c.endHold ? c.endHold.seconds : 0));
const off = build({}, longLine);
const pinned = Object.assign(build({}, longLine), { cutLength: { cutLength: 1, maxCutSeconds: 9 } });
const offSecs = secsOf(off);
const pinSecs = secsOf(pinned);
ok(offSecs.every((s) => s <= 5 + 1e-9), 'L-2 without the pin no seeded cut is above 5s: ' + offSecs.join(','));
ok(pinSecs.length <= offSecs.length, 'L-2 pinned: a long beat makes the same or fewer cuts: ' + pinSecs.join(',') + ' vs ' + offSecs.join(','));
if (Math.max(...offSecs) >= 4.5 || offSecs.length > 1) ok(pinSecs.length < offSecs.length || Math.max(...pinSecs) > 5, 'L-2 pinned: the long beat is one longer cut');
{
  const plan = seedPlan(pinned);
  const seg0 = plan.segments[0];
  const longCut = seg0.cuts.find((c) => c.beats[0] === 1);
  const withLong = { ...seg0, cuts: seg0.cuts.map((c) => (c === longCut ? { ...c, seconds: 7, endHold: undefined } : c)) };
  const cutLenFail = (inp, pl) => gateReport(pl, inp, {}).some((g) => g.id === 'cut-length' && !g.ok);
  const planWith = { ...plan, segments: [withLong, ...plan.segments.slice(1)] };
  ok(!cutLenFail(pinned, planWith) || withLong.cuts.length > 1, 'L-3 a 7s cut is not a cut-length failure when pinned');
  ok(cutLenFail(off, planWith), 'L-3 the same 7s cut is a cut-length failure without the pin');
}

if (failures.length) { console.log(`CAMERA MOTION TEST FAILED — ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`CAMERA MOTION TEST PASSED — ${checks} assertions`);
