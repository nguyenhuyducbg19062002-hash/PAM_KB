#!/usr/bin/env node
// Scene presence test (skill planner.mjs scenePresenceOf / gates.mjs scenePresenceIssues; pin source/scene-presence.json). In memory, writes nothing.
//   S-1 a segment that lists one member of a group lists every member in some cut and names every member in startState and endState (the render where Sienna stood alone)
//   S-2 a wide / medium cut that lists one member lists the others; "out of the frame" in the sentence that names them is the one allowed way to leave one out; close faces owe nothing
//   S-3 a segment that attaches nobody of the group owes nothing; other scenes are not checked; fromBeat / toBeat end the rule
//   S-4 the rule is wired into the gate report only when pinned, and the lock copies the full closing state once every member is listed
//   N-1 no pin / empty groups = no rule
//
//   node tools/scene-presence-test.mjs

import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const { scenePresenceOf, seedPlan } = await imp('planner.mjs');
const { scenePresenceIssues, gateReport } = await imp('gates.mjs');
const { adaptInput } = await imp('adapter.mjs');

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

const groups = [{ id: 'g', who: ['CHAR-A', 'CHAR-B'], scenes: ['S'] }];
const seg = (cuts, o = {}) => ({ id: 'E01-01', scene: 'S', startState: '@CHAR-A standing beside @CHAR-B', endState: '@CHAR-A standing beside @CHAR-B', cuts, ...o });
const both = { size: 'medium', beats: [1, 1], characters: ['CHAR-A', 'CHAR-B'], composition: '@CHAR-A at the left, @CHAR-B beside her', cameraPosition: 'at the near end' };
const aOnlyMedium = { size: 'medium', beats: [1, 1], characters: ['CHAR-A'], composition: '@CHAR-A at the center, the sofa wall behind', cameraPosition: 'at the near end' };
const aFace = { size: 'close', beats: [1, 1], characters: ['CHAR-A'], composition: "@CHAR-A's face at the center", cameraPosition: 'at eye level' };
const cMedium = { size: 'medium', beats: [1, 1], characters: ['CHAR-C'], composition: '@CHAR-C at the center', cameraPosition: 'at the near end' };

// S-1 segment level
ok(scenePresenceIssues(seg([both, aFace]), groups).length === 0, 'S-1 both listed, both named in the states, a close face besides: passes');
ok(scenePresenceIssues(seg([aFace]), groups).some((m) => /no cut lists CHAR-B/.test(m)), 'S-1 a segment that lists CHAR-A only (a close face) and never lists CHAR-B is refused: this is how the pair came apart');
ok(scenePresenceIssues(seg([both], { endState: '@CHAR-A standing with her head lowered' }), groups).some((m) => /endState does not name CHAR-B/.test(m)), 'S-1 an endState that drops a member is refused (the next opening would lose them)');
ok(scenePresenceIssues(seg([both], { startState: '@CHAR-B standing' }), groups).some((m) => /startState does not name CHAR-A/.test(m)), 'S-1 a startState that drops a member is refused');
ok(scenePresenceIssues(seg([both], { startState: 'the woman at her side stands' }), groups).length >= 2, 'S-1 naming them by function ("the woman at her side") is not naming them');

// S-2 cut level
ok(scenePresenceIssues(seg([both, aOnlyMedium]), groups).some((m) => /#2: this medium cut shows CHAR-A, and CHAR-B stands with them/.test(m)), 'S-2 a medium cut that lists CHAR-A and leaves CHAR-B out is refused');
ok(scenePresenceIssues(seg([both, { ...aOnlyMedium, size: 'wide' }]), groups).some((m) => /#2: this wide cut/.test(m)), 'S-2 the same for a wide cut');
ok(scenePresenceIssues(seg([both, { ...aOnlyMedium, composition: '@CHAR-A at the center; @CHAR-B just out of the frame at the right' }]), groups).length === 0, 'S-2 an out-of-the-frame sentence is allowed');
ok(scenePresenceIssues(seg([both, { ...aOnlyMedium, composition: '@CHAR-A at the center, @CHAR-B behind her' }]), groups).some((m) => /#2/.test(m)), 'S-2 naming them in the picture without listing them is still refused');
ok(scenePresenceIssues(seg([both, aFace, { ...aFace, size: 'extreme-close' }]), groups).length === 0, 'S-2 close faces and inserts owe nothing');

// S-3 scope
ok(scenePresenceIssues(seg([cMedium], { startState: '@CHAR-C stands', endState: '@CHAR-C stands' }), groups).length === 0, 'S-3 a segment that attaches nobody of the group owes nothing');
ok(scenePresenceIssues(seg([aOnlyMedium], {}), [{ ...groups[0], scenes: ['OTHER'] }]).length === 0, 'S-3 another scene is not checked');
ok(scenePresenceIssues(seg([{ ...aOnlyMedium, beats: [30, 31] }]), [{ ...groups[0], toBeat: 20 }]).length === 0, 'S-3 toBeat ends the rule (one of them left)');
ok(scenePresenceIssues(seg([{ ...aOnlyMedium, beats: [3, 4] }]), [{ ...groups[0], fromBeat: 10 }]).length === 0, 'S-3 fromBeat starts the rule late (they come together later)');

// N-1
ok(scenePresenceOf({}).length === 0 && scenePresenceOf({ scenePresence: { groups: [] } }).length === 0, 'N-1 no pin / empty groups = no rule');
ok(scenePresenceOf({ scenePresence: { groups: [{ who: ['CHAR-A'], scenes: ['S'] }] } }).length === 0, 'N-1 a group of one is ignored');
ok(scenePresenceOf({ scenePresence: { groups } }).length === 1, 'N-1 a group of two is read');

// S-4 wired into the gate report
const build = (extra = {}) => adaptInput({
  script: { title: 'sp', scenes: [{ id: 'S', location: 'LOC-R', time: 'DAY', beats: [{ speaker: 'CHAR-A', line: 'You hired them.' }, { speaker: 'CHAR-B', line: 'Them is a building.' }] }] },
  characters: [{ id: 'CHAR-A', name: 'Ann', aliases: [], reference: 'refs/A.png' }, { id: 'CHAR-B', name: 'Bo', aliases: [], reference: 'refs/B.png' }],
  locations: [{ id: 'LOC-R', name: 'room', reference: 'refs/R.png' }], props: [], promptBuilder: 'omni-prompt/4', promptMode: 'lean', ...extra,
});
{
  const pinned = Object.assign(build(), { scenePresence: { groups: [{ who: ['CHAR-A', 'CHAR-B'], scenes: ['S'] }] } });
  const plan = seedPlan(pinned);
  plan.segments[0].cuts = plan.segments[0].cuts.map((c) => ({ ...c, size: 'medium', characters: ['CHAR-A'], composition: '@CHAR-A at the left' }));
  const msgs = (inp) => gateReport(plan, inp, {}).filter((g) => !g.ok).map((g) => g.detail ?? '').join(' ');
  ok(/source\/scene-presence\.json/.test(msgs(pinned)), 'S-4 the gate report carries the scene presence message when pinned');
  ok(!/scene-presence\.json/.test(msgs(build())), 'N-1 the same plan without the pin has no such message');
}

if (failures.length) { console.log(`SCENE PRESENCE TEST FAILED — ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`SCENE PRESENCE TEST PASSED — ${checks} assertions`);
