#!/usr/bin/env node
// Nối cảnh logic — người đã đi ra cửa thì clip sau phải quay đầu lại (hoặc đi tiếp ra), không tự đi vào (PAM 11/12/2026,
// phim của sếp THE LAST KEY EP03-S1-A -> S1-B: Marcus xách hộp đồ đi ra cửa, Brandon gọi với theo, hết clip; clip sau Marcus lại đi từ cửa vào).
//   E1 qua hai segment cùng cảnh: không exitCarry -> gate exit-turn báo đúng cut, đúng người, chỉ cách sửa
//   E2 có exitCarry turn / leave -> qua; dòng "From the last shot" in đúng chữ
//   E3 segment mở cảnh mới -> không đòi gì (người vào chỗ mới qua cửa là bình thường)
//   E4 trong một segment: đi ra rồi cut sau thấy lại đứng yên -> đòi; đi tiếp (travel ra cửa) -> không đòi
//   E5 travel tới một người (không phải lối ra) -> không tính là đi ra; câu action "walks out" cũng tính
//   E6 kiểm dữ liệu exitCarry sai (người không trong cut, then lạ, thiếu at, trường lạ); không ghim -> không làm gì
//   node tools/exit-turn-test.mjs

import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(TOOLS, '..', '..');
const SKILL = resolve(ROOT, 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const { exitTurnIssues, exitCarryLine, exitCarryLines, exitFlow } = await import(pathToFileURL(join(SKILL, 'exitturn.mjs')).href);

let checks = 0;
const failures = [];
const eq = (a, b, msg) => { checks += 1; if (JSON.stringify(a) !== JSON.stringify(b)) failures.push(`${msg}\n    got:      ${JSON.stringify(a)}\n    expected: ${JSON.stringify(b)}`); };
const ok = (c, msg) => { checks += 1; if (!c) failures.push(msg); };

const beats = (n) => Array.from({ length: n }, (_, i) => ({ n: i + 1, kind: 'action', text: `beat ${i + 1}` }));
const input = { exitTurn: 1, characters: [{ id: 'CHAR-MARCUS' }, { id: 'CHAR-BRANDON' }, { id: 'CHAR-RACHEL' }], scenes: [{ id: 'S1', beats: beats(12), characters: [] }, { id: 'S2', beats: beats(4), characters: [] }] };

// EP03-S1-A: Marcus walks toward the bay door; Brandon calls after him (last cut)
const segA = { id: 'E03-001', scene: 'S1', cuts: [
  { beats: [1, 2], characters: ['CHAR-MARCUS'], travel: [], action: '@CHAR-MARCUS lifts the red toolbox off the shelf.' },
  { beats: [3, 3], characters: ['CHAR-MARCUS'], travel: [{ who: 'CHAR-MARCUS', to: 'the open bay door', arrives: true }], action: '@CHAR-MARCUS walks toward the open bay door with the toolbox.' },
  { beats: [4, 4], characters: ['CHAR-BRANDON'], travel: [], action: '@CHAR-BRANDON calls after him.' },
] };
// EP03-S1-B: Rachel's threat, Marcus seen again at the threshold
const segB = (extra = {}) => ({ id: 'E03-002', scene: 'S1', cuts: [
  { beats: [5, 5], characters: ['CHAR-RACHEL'], travel: [], action: '@CHAR-RACHEL raises her voice.' },
  { beats: [6, 6], characters: ['CHAR-MARCUS'], travel: [], action: '@CHAR-MARCUS answers across the floor.', ...extra },
] });

/* E1 */
{
  const f = exitTurnIssues(input, { segments: [segA, segB()] });
  eq(f.length, 1, 'E1 one failure: Marcus seen again in the next segment with no exitCarry');
  ok(/^E03-002#2: CHAR-MARCUS was walking out toward the open bay door at the end of the segment before/.test(f[0] ?? ''), `E1 names the cut, the person and the door: ${f[0]}`);
  ok(/exitCarry: \[\{ who: 'CHAR-MARCUS', at: 'the open bay door', then: 'turn' \}\]/.test(f[0] ?? ''), 'E1 the message gives the exact field to add');
  // a continuing walk across the join is not enough on its own: the model starts the person facing the camera
  const goesOn = segB({ travel: [{ who: 'CHAR-MARCUS', to: 'the lot outside', arrives: true }] });
  eq(exitTurnIssues(input, { segments: [segA, goesOn] }).length, 1, 'E1 across a join, a walk that goes on still needs exitCarry (EP03-S1-B)');
}

/* E2 */
{
  eq(exitTurnIssues(input, { segments: [segA, segB({ exitCarry: [{ who: 'CHAR-MARCUS', at: 'the open bay door', then: 'turn' }] })] }), [], 'E2 exitCarry turn: passes');
  eq(exitTurnIssues(input, { segments: [segA, segB({ exitCarry: [{ who: 'CHAR-MARCUS', at: 'the open bay door', then: 'leave' }] })] }), [], 'E2 exitCarry leave: passes');
  const turn = exitCarryLine({ who: 'CHAR-MARCUS', at: 'the open bay door', then: 'turn' }, () => 'Marcus');
  eq(turn, 'From the last shot: Marcus is at the open bay door with the back to the room, on the way out; here Marcus stops and turns back to face the room, on screen, before anything else; Marcus never walks in from the open bay door.', 'E2 the turn line');
  const leave = exitCarryLine({ who: 'CHAR-MARCUS', at: 'the open bay door.', then: 'leave' }, () => 'Marcus');
  ok(/keeps going out the same way; Marcus does not turn back or come back in this shot\.$/.test(leave) && !/door\./.test(leave.split(';')[0].replace(/\.$/, '')), `E2 the leave line, trailing stop dropped from at: ${leave}`);
  const lines = exitCarryLines(segB({ exitCarry: [{ who: 'CHAR-MARCUS', at: 'the open bay door', then: 'turn' }] }), () => 'Marcus');
  eq([lines[0], lines[1].startsWith('From the last shot: Marcus')], ['', true], 'E2 the line belongs to the cut that carries exitCarry only');
  // after a turn, Marcus is no longer leaving: a later cut shows him freely
  const b = segB({ exitCarry: [{ who: 'CHAR-MARCUS', at: 'the open bay door', then: 'turn' }] });
  b.cuts.push({ beats: [7, 7], characters: ['CHAR-MARCUS'], travel: [], action: '@CHAR-MARCUS waits.' });
  eq(exitTurnIssues(input, { segments: [segA, b] }), [], 'E2 after the turn, the next cut of Marcus needs nothing');
}

/* E3 */
{
  const newScene = { id: 'E03-002', scene: 'S2', cuts: [{ beats: [1, 1], characters: ['CHAR-MARCUS'], travel: [], action: '@CHAR-MARCUS drops the tailgate.' }] };
  eq(exitTurnIssues(input, { segments: [segA, newScene] }), [], 'E3 the next segment opens a new scene: nothing is required');
}

/* E4 */
{
  const one = { id: 'E05-001', scene: 'S1', cuts: [
    { beats: [1, 1], characters: ['CHAR-MARCUS', 'CHAR-BRANDON'], travel: [{ who: 'CHAR-MARCUS', to: 'the front door', arrives: true }], action: '@CHAR-MARCUS heads for the front door.' },
    { beats: [2, 2], characters: ['CHAR-BRANDON'], travel: [], action: '@CHAR-BRANDON speaks.' },
    { beats: [3, 3], characters: ['CHAR-MARCUS'], travel: [], action: '@CHAR-MARCUS answers.' },
  ] };
  const f = exitTurnIssues(input, { segments: [one] });
  ok(f.length === 1 && /^E05-001#3: CHAR-MARCUS was walking out toward the front door in an earlier cut/.test(f[0]), `E4 inside one segment: walks out, seen again standing: refused: ${f}`);
  const on = structuredClone(one);
  on.cuts[2].travel = [{ who: 'CHAR-MARCUS', to: 'the front door', arrives: true }];
  eq(exitTurnIssues(input, { segments: [on] }), [], 'E4 inside one segment: the walk goes on (travel to the door again): Who moves already carries it');
}

/* E5 */
{
  const toPerson = { id: 'E06-001', scene: 'S1', cuts: [
    { beats: [1, 1], characters: ['CHAR-MARCUS', 'CHAR-RACHEL'], travel: [{ who: 'CHAR-MARCUS', to: 'CHAR-RACHEL', arrives: true }], action: '@CHAR-MARCUS crosses to @CHAR-RACHEL.' },
    { beats: [2, 2], characters: ['CHAR-MARCUS'], travel: [], action: '@CHAR-MARCUS speaks.' },
  ] };
  eq(exitTurnIssues(input, { segments: [toPerson] }), [], 'E5 a walk to a person is not a way out');
  const words = { id: 'E06-002', scene: 'S1', cuts: [
    { beats: [1, 1], characters: ['CHAR-MARCUS'], action: '@CHAR-MARCUS walks out without a word.' },
    { beats: [2, 2], characters: ['CHAR-MARCUS'], action: '@CHAR-MARCUS looks at the sky.' },
  ] };
  eq(exitTurnIssues(input, { segments: [words] }).length, 1, 'E5 an action that walks someone out counts without travel');
  const sofa = { id: 'E06-003', scene: 'S1', cuts: [
    { beats: [1, 1], characters: ['CHAR-MARCUS'], travel: [{ who: 'CHAR-MARCUS', to: 'the sofa', arrives: true }], action: '@CHAR-MARCUS walks to the sofa.' },
    { beats: [2, 2], characters: ['CHAR-MARCUS'], travel: [], action: '@CHAR-MARCUS sits.' },
  ] };
  eq(exitTurnIssues(input, { segments: [sofa] }), [], 'E5 the sofa is not a way out');
  const comesIn = { id: 'E06-004', scene: 'S1', cuts: [
    { beats: [1, 1], characters: ['CHAR-MARCUS', 'CHAR-RACHEL'], travel: [{ who: 'CHAR-MARCUS', to: 'inside the back door', arrives: true }, { who: 'CHAR-RACHEL', to: 'the back door', arrives: true }], action: 'The back door opens; @CHAR-MARCUS comes in first, @CHAR-RACHEL behind him.' },
    { beats: [2, 2], characters: ['CHAR-MARCUS', 'CHAR-RACHEL'], travel: [], action: '@CHAR-MARCUS sits.' },
  ] };
  eq(exitTurnIssues(input, { segments: [comesIn] }), [], 'E5 coming IN through a door is not walking out (the-last-ferry EP01-S4: travel to inside the back door)');
  eq(exitTurnIssues(input, { segments: [segA, { ...segB(), cuts: [{ beats: [5, 5], characters: ['CHAR-MARCUS'], travel: [{ who: 'CHAR-MARCUS', to: 'the workbench', arrives: true }], action: '@CHAR-MARCUS comes back in from the door to the bench.' }] }] }).length, 0, 'E5 an action that writes the return (comes back) shows it on screen: the join is written');
  eq(exitTurnIssues(input, { segments: [segA, { ...segB(), cuts: [{ beats: [5, 5], characters: ['CHAR-MARCUS'], travel: [{ who: 'CHAR-MARCUS', to: 'the open bay door', arrives: true }], action: '@CHAR-MARCUS turns round and strides on toward the open bay door.' }] }] }).length, 1, 'E5 across a join, a walk that goes on needs exitCarry even when the action says turns (EP03-S1-B)');
  const once = { id: 'E07-001', scene: 'S1', cuts: [
    { beats: [1, 1], characters: ['CHAR-MARCUS'], travel: [{ who: 'CHAR-MARCUS', to: 'the front door', arrives: true }], action: '@CHAR-MARCUS heads for the front door.' },
    { beats: [2, 2], characters: ['CHAR-MARCUS'], travel: [], action: '@CHAR-MARCUS waits.' },
    { beats: [3, 3], characters: ['CHAR-MARCUS'], travel: [], action: '@CHAR-MARCUS waits.' },
  ] };
  eq(exitTurnIssues(input, { segments: [once] }).length, 1, 'E5 reported once, not on every later cut');
  const shut = { id: 'E07-002', scene: 'S1', cuts: [
    { beats: [1, 1], characters: ['CHAR-RACHEL'], travel: [{ who: 'CHAR-RACHEL', to: 'the paneled door', arrives: true }], action: '@CHAR-RACHEL reaches the open door and shoves it shut.' },
    { beats: [2, 2], characters: ['CHAR-RACHEL'], travel: [{ who: 'CHAR-RACHEL', to: 'the foot of the bed', arrives: true }], action: '@CHAR-RACHEL comes back to the bed and sits.' },
  ] };
  eq(exitTurnIssues(input, { segments: [shut] }), [], 'E5 shuts the door and comes back to the bed (THE SECOND FACE 173): written return, passes');
  eq([...exitFlow(segA).leavingAtEnd.entries()], [['CHAR-MARCUS', 'the open bay door']], 'E5 exitFlow: Marcus is on the way out at the end of EP03-S1-A');
}

/* E7 the owner's exact case and the noise seen on THE SECOND FACE (335 segments: 61 false alarms before these rules, 7 real walk-outs after) */
{
  const bOnly = (id) => ({ id, scene: 'S1', cuts: [{ beats: [5, 5], characters: ['CHAR-BRANDON'], travel: [], action: '@CHAR-BRANDON speaks.' }] });
  const marcus = (id) => ({ id, scene: 'S1', cuts: [{ beats: [6, 6], characters: ['CHAR-MARCUS'], travel: [], action: '@CHAR-MARCUS walks in.' }] });
  eq(exitTurnIssues(input, { segments: [segA, bOnly('E03-002'), marcus('E03-003')] }).length, 1, 'E7 A walks out, B speaks in a clip of his own, A is seen again: A must turn back (the owner\'s example)');
  eq(exitTurnIssues(input, { segments: [segA, bOnly('E03-002'), bOnly('E03-003'), marcus('E03-004')] }), [], 'E7 two whole clips without A: A has gone, a later appearance is an entrance');
  const cut = (action, travel = []) => ({ id: 'E08-001', scene: 'S1', cuts: [{ beats: [1, 1], characters: ['CHAR-RACHEL'], travel, action }, { beats: [2, 2], characters: ['CHAR-RACHEL'], travel: [], action: '@CHAR-RACHEL waits.' }] });
  eq(exitTurnIssues(input, { segments: [cut('@CHAR-RACHEL slowly turns his head toward the bedroom door.')] }), [], 'E7 "his head toward the door" is not "heads toward the door"');
  eq(exitTurnIssues(input, { segments: [cut('@CHAR-RACHEL listens, the colour leaving her face.')] }), [], 'E7 "the colour leaving her face" is no exit');
  eq(exitTurnIssues(input, { segments: [cut('@CHAR-RACHEL storms to the door and seizes the brass knob.', [{ who: 'CHAR-RACHEL', to: 'the door', arrives: true }])] }), [], 'E7 going to the door to open it is not walking out');
  eq(exitTurnIssues(input, { segments: [cut('@CHAR-RACHEL steps to the front door and swings it shut by the handle.')] }), [], 'E7 going to the door to shut it is not walking out');
  eq(exitTurnIssues(input, { segments: [cut('@CHAR-RACHEL pats @CHAR-MARCUS on the chest, turns, and leaves the room.')] }).length, 1, 'E7 she leaves the room: Rachel, not Marcus, is walking out');
  eq(exitTurnIssues(input, { segments: [cut('@CHAR-RACHEL breathes with him; her fingers open inside the hands of @CHAR-RACHEL and @PROP-SPARE-KEY slips out and drops.')] }), [], 'E7 the key slips out, not the person (the-spare-key 007)');
  eq(exitTurnIssues(input, { segments: [{ id: 'E08-003', scene: 'S1', cuts: [{ beats: [1, 1], characters: ['CHAR-RACHEL', 'CHAR-BRANDON'], travel: [], action: '@CHAR-RACHEL and @CHAR-BRANDON walk out.' }, { beats: [2, 2], characters: ['CHAR-RACHEL', 'CHAR-BRANDON'], travel: [], action: '@CHAR-RACHEL waits.' }] }] }).length, 2, 'E7 two people walking out together: both');
  eq(exitTurnIssues(input, { segments: [{ id: 'E08-004', scene: 'S1', cuts: [{ beats: [1, 1], characters: ['CHAR-RACHEL', 'CHAR-BRANDON'], travel: [], action: '@CHAR-RACHEL and @CHAR-BRANDON watch the last of the group go out of the open front door.' }, { beats: [2, 2], characters: ['CHAR-RACHEL'], travel: [], action: '@CHAR-RACHEL exhales.' }] }] }), [], 'E7 they watch the group go out: the group leaves, not them (THE SECOND FACE 302)');
  const halt = { id: 'E08-002', scene: 'S1', cuts: [
    { beats: [1, 1], characters: ['CHAR-RACHEL'], travel: [{ who: 'CHAR-RACHEL', to: 'the bedroom door', arrives: true }], action: '@CHAR-RACHEL walks along the runner toward the ajar bedroom door.' },
    { beats: [2, 2], characters: ['CHAR-RACHEL'], travel: [], action: '@CHAR-RACHEL stops at the ajar bedroom door, the light on her face.' },
  ] };
  eq(exitTurnIssues(input, { segments: [halt] }), [], 'E7 inside one segment the walk may end where it was going ("stops at the door")');
}

/* E6 */
{
  const bad = segB({ exitCarry: [{ who: 'CHAR-RACHEL', at: '', then: 'spin', why: 'x' }] });
  const f = exitTurnIssues(input, { segments: [segA, bad] });
  ok(f.some((x) => /exitCarry names CHAR-RACHEL, who is not in this cut's characters/.test(x)), 'E6 person not in the cut');
  ok(f.some((x) => /then must be 'turn' or 'leave'/.test(x)), 'E6 then');
  ok(f.some((x) => /at must say where/.test(x)), 'E6 at');
  ok(f.some((x) => /unknown field "why"/.test(x)), 'E6 unknown field');
  ok(f.some((x) => /CHAR-MARCUS was walking out/.test(x)), 'E6 Marcus still needs his own entry');
  eq(exitTurnIssues({ ...input, exitTurn: 0 }, { segments: [segA, segB()] }), [], 'E6 no pin: nothing');
  eq(exitCarryLines(segB(), () => 'Marcus'), ['', ''], 'E6 no exitCarry: no line');
}

if (failures.length) { console.log(`EXIT-TURN TEST: ${failures.length} of ${checks} checks FAILED`); for (const f of failures) console.log(`  - ${f}`); process.exit(1); }
console.log(`EXIT-TURN TEST: all ${checks} checks pass`);
