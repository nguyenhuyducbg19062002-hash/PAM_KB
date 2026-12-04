#!/usr/bin/env node
// Cast continuity test (skill planner.mjs castContinuityOn / gates.mjs castContinuityIssues; pin source/cast-continuity.json). In memory, writes nothing.
//   C-1 a wide / medium cut that lists some of the cast and leaves out others is refused (the Bennett dinner: six at the table, then a medium of two, the table drawn empty)
//   C-2 the ways to pass: list the missing person, or say in the sentence that names them that they are out of the frame; close faces / inserts / cuts that list nobody owe nothing
//   C-3 who is owed: the people named in startState and the people listed at or before this cut; an entrance (first listed in a later cut, not in startState) is not owed to earlier cuts
//   C-4 a pinned scene-presence group keeps its own message (no double report)
//   C-5 wired into the gate report only when pinned (castContinuity: 1); no pin = as before
//
//   node tools/cast-continuity-test.mjs

import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const { castContinuityOn, seedPlan } = await imp('planner.mjs');
const { castContinuityIssues, gateReport } = await imp('gates.mjs');
const { adaptInput } = await imp('adapter.mjs');

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

const seg = (cuts, o = {}) => ({ id: 'E01-09', scene: 'S', startState: '@CHAR-A, @CHAR-B, @CHAR-C and @CHAR-D at the table', endState: '@CHAR-A and @CHAR-B at the table', cuts, ...o });
const all4 = { size: 'wide', beats: [1, 1], characters: ['CHAR-A', 'CHAR-B', 'CHAR-C', 'CHAR-D'], composition: '@CHAR-A at the right, @CHAR-B beside her, @CHAR-C and @CHAR-D at the far end', cameraPosition: 'at the near end' };
const abMedium = { size: 'medium', beats: [2, 2], characters: ['CHAR-A', 'CHAR-B'], composition: '@CHAR-A at the left, @CHAR-B at the right, the laid table running away behind them', cameraPosition: 'at the sideboard' };
const aFace = { size: 'close', beats: [2, 2], characters: ['CHAR-A'], composition: "@CHAR-A's face at the center", cameraPosition: 'at eye level' };
const insert = { size: 'extreme-close', beats: [2, 2], characters: [], composition: 'a place card on the cloth', cameraPosition: 'above the table' };
const noneWide = { size: 'wide', beats: [2, 2], characters: [], composition: 'the house from the street', cameraPosition: 'across the road' };

// C-1
ok(castContinuityIssues(seg([all4]), []).length === 0, 'C-1 a wide cut that lists everyone passes');
const m1 = castContinuityIssues(seg([all4, abMedium]), []);
ok(m1.length === 1 && /E01-09#2: this medium cut shows CHAR-A, CHAR-B, but CHAR-C, CHAR-D are in the room/.test(m1[0]), 'C-1 the medium of two out of four is refused and names the two who went missing: ' + m1.join(' | '));
ok(castContinuityIssues(seg([all4, { ...abMedium, size: 'wide' }]), []).length === 1, 'C-1 the same for a wide cut');
ok(castContinuityIssues(seg([all4, { ...aFace, size: 'medium' }]), []).some((m) => /CHAR-B, CHAR-C, CHAR-D are in the room/.test(m)), 'C-1 a medium single leaves three out');

// C-2
ok(castContinuityIssues(seg([all4, { ...abMedium, composition: '@CHAR-A at the left, @CHAR-B at the right; @CHAR-C and @CHAR-D are out of the frame at the far end' }]), []).length === 0, 'C-2 "out of the frame" in the sentence that names them is allowed');
ok(castContinuityIssues(seg([all4, { ...abMedium, composition: '@CHAR-A at the left, @CHAR-B at the right; @CHAR-C out of the frame', cameraPosition: 'at the sideboard' }]), []).some((m) => /CHAR-D is in the room/.test(m)), 'C-2 a person not mentioned is still owed');
ok(castContinuityIssues(seg([all4, { ...abMedium, characters: ['CHAR-A', 'CHAR-B', 'CHAR-C', 'CHAR-D'], composition: '@CHAR-A and @CHAR-B in front, @CHAR-C and @CHAR-D soft at the far end of the table' }]), []).length === 0, 'C-2 listing them (with a place in the frame) is the other way to pass');
ok(castContinuityIssues(seg([all4, aFace, insert, noneWide]), []).length === 0, 'C-2 close faces, inserts and cuts that list nobody owe nothing');

// C-3
ok(castContinuityIssues(seg([{ ...all4, characters: ['CHAR-A', 'CHAR-B'], composition: '@CHAR-A and @CHAR-B' }, { ...abMedium, characters: ['CHAR-A', 'CHAR-B', 'CHAR-C'], composition: '@CHAR-A, @CHAR-B and @CHAR-C' }], { startState: '@CHAR-A and @CHAR-B at the table' }), []).length === 0, 'C-3 CHAR-C first listed in cut 2 and not in startState is an entrance, not owed to cut 1');
ok(castContinuityIssues(seg([{ ...all4, characters: ['CHAR-A', 'CHAR-B'], composition: '@CHAR-A and @CHAR-B' }, { ...abMedium, characters: ['CHAR-A', 'CHAR-B', 'CHAR-C'], composition: '@CHAR-A, @CHAR-B and @CHAR-C' }, { ...abMedium, beats: [3, 3], composition: '@CHAR-A and @CHAR-B' }], { startState: '@CHAR-A and @CHAR-B at the table' }), []).some((m) => /#3: .*CHAR-C is in the room/.test(m)), 'C-3 once CHAR-C has appeared, the next medium owes them');
ok(castContinuityIssues(seg([abMedium], { startState: '@CHAR-A and @CHAR-B at the table' }), []).length === 0, 'C-3 a segment of two people with both listed owes nothing');
ok(castContinuityIssues(seg([{ ...aFace, size: 'medium' }], { startState: '@CHAR-A stands' }), []).length === 0, 'C-3 one person in the whole segment owes nothing');

// C-4
const groups = [{ who: ['CHAR-A', 'CHAR-B'], scenes: ['S'] }];
ok(castContinuityIssues(seg([all4, { ...aFace, size: 'medium', composition: '@CHAR-A at the center' }]), groups).every((m) => !/CHAR-B/.test(m.replace(/^.*but /, '')) ), 'C-4 a person covered by a pinned group is left to the pin (no double report)');

// C-5
ok(!castContinuityOn({}) && !castContinuityOn({ castContinuity: 0 }) && castContinuityOn({ castContinuity: 1 }), 'C-5 only castContinuity >= 1 turns it on');
const build = (extra = {}) => adaptInput({
  script: { title: 'cc', scenes: [{ id: 'S', location: 'LOC-R', time: 'DAY', beats: [{ speaker: 'CHAR-A', line: 'You hired them.' }, { speaker: 'CHAR-B', line: 'Them is a building.' }, { speaker: 'CHAR-C', line: 'Sit down.' }] }] },
  characters: ['A', 'B', 'C'].map((x) => ({ id: 'CHAR-' + x, name: 'Name' + x, aliases: [], reference: `refs/${x}.png` })),
  locations: [{ id: 'LOC-R', name: 'room', reference: 'refs/R.png' }], props: [], promptBuilder: 'omni-prompt/4', promptMode: 'lean', ...extra,
});
{
  const on = Object.assign(build(), { castContinuity: 1 });
  const plan = seedPlan(on);
  plan.segments[0].startState = '@CHAR-A, @CHAR-B and @CHAR-C at the table';
  plan.segments[0].cuts = plan.segments[0].cuts.map((c, i) => ({ ...c, size: 'medium', characters: i === 0 ? ['CHAR-A', 'CHAR-B', 'CHAR-C'] : ['CHAR-A'], composition: i === 0 ? '@CHAR-A, @CHAR-B and @CHAR-C' : '@CHAR-A at the left' }));
  const msgs = (inp) => gateReport(plan, inp, {}).filter((g) => !g.ok).map((g) => g.detail ?? '').join(' ');
  ok(/source\/cast-continuity\.json/.test(msgs(on)), 'C-5 the gate report carries the cast continuity message when pinned');
  ok(!/cast-continuity\.json/.test(msgs(build())), 'C-5 the same plan without the pin has no such message');
}

if (failures.length) { console.log(`CAST CONTINUITY TEST FAILED — ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`CAST CONTINUITY TEST PASSED — ${checks} assertions`);
