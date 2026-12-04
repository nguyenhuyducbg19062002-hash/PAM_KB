#!/usr/bin/env node
// Cut-split PILOT test (skill cutsplit.mjs, source/cut-split.json). In memory, writes nothing.
//   S-1 a listed scene may divide a locked cut: owner + continuation, or one cut per speaker; beats and seconds of the skeleton cut are kept exactly
//   S-2 refused: changed total seconds, a gap in the beats, a part under minSplitSeconds, the end hold on a middle part, split outside a listed scene
//   S-3 the gates: cut-length takes minSplitSeconds for a split part of a listed scene only; the speaker of the line must still be in the cut that owns it
//
//   node tools/cut-split-test.mjs

import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const { matchSkeleton, cutSplitOf } = await imp('cutsplit.mjs');
const { adaptInput } = await imp('adapter.mjs');
const { gateReport } = await imp('gates.mjs');
const { seedPlan } = await imp('planner.mjs');

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

const skel = [{ beats: [1, 1], seconds: 3 }, { beats: [2, 3], seconds: 4.5, endHold: { seconds: 1 } }];
const m = (cuts, o = {}) => matchSkeleton(cuts, skel, { allowSplit: true, min: 1.2, ...o });
// S-1
ok(m([{ beats: [1, 1], seconds: 3 }, { beats: [2, 3], seconds: 4.5, endHold: { seconds: 1 } }]).ok, 'S-1 an unsplit plan matches');
ok(m([{ beats: [1, 1], seconds: 3 }, { beats: [2, 2], seconds: 1.7, split: true }, { beats: [3, 3], seconds: 2.8, split: true, endHold: { seconds: 1 } }]).ok, 'S-1 one cut per speaker (beats 2 and 3), same 4.5s');
ok(m([{ beats: [1, 1], seconds: 3 }, { beats: [2, 3], seconds: 2, split: true }, { beats: [2, 3], continues: true, seconds: 2.5, split: true, endHold: { seconds: 1 } }]).ok, 'S-1 owner + continuation over the listener');
ok(m([{ beats: [1, 1], seconds: 3 }, { beats: [2, 2], seconds: 1.7, split: true }, { beats: [3, 3], seconds: 2.8, split: true, endHold: { seconds: 1 } }]).splits[0].parts === 2, 'S-1 the split is reported');
// S-2
ok(!m([{ beats: [1, 1], seconds: 3 }, { beats: [2, 2], seconds: 2, split: true }, { beats: [3, 3], seconds: 2.8, split: true, endHold: { seconds: 1 } }]).ok, 'S-2 a changed total is refused');
ok(!m([{ beats: [1, 1], seconds: 3 }, { beats: [2, 2], seconds: 4.5, split: true, endHold: { seconds: 1 } }]).ok, 'S-2 parts that do not cover the beats are refused');
ok(!m([{ beats: [1, 1], seconds: 3 }, { beats: [2, 2], seconds: 0.9, split: true }, { beats: [3, 3], seconds: 3.6, split: true, endHold: { seconds: 1 } }]).ok, 'S-2 a part under minSplitSeconds is refused');
ok(!m([{ beats: [1, 1], seconds: 3 }, { beats: [2, 2], seconds: 1.7, split: true, endHold: { seconds: 1 } }, { beats: [3, 3], seconds: 2.8, split: true }]).ok, 'S-2 the end hold on a middle part is refused');
ok(!matchSkeleton([{ beats: [1, 1], seconds: 3 }, { beats: [2, 2], seconds: 1.7, split: true }, { beats: [3, 3], seconds: 2.8, split: true, endHold: { seconds: 1 } }], skel, { allowSplit: false }).ok, 'S-2 split outside a listed scene is refused');
ok(cutSplitOf({}) === null && cutSplitOf({ cutSplit: { cutSplit: 1, scenes: ['S'] } }).min === 1.2, 'S-2 no pin = no split; default minimum 1.2s (not render-tested)');

// S-4 official: every scene, and two neighbouring locked cuts that share their beats can both be split
ok(cutSplitOf({ cutSplit: { cutSplit: 1, scenes: 'all' } }).scenes.has('ANY-SCENE-AT-ALL'), 'S-4 scenes: all allows every scene');
ok(cutSplitOf({ cutSplit: { cutSplit: 1, scenes: ['A'] } }).scenes.has('B') === false, 'S-4 a list still limits the scenes');
ok(cutSplitOf({ cutSplit: { cutSplit: 1, scenes: [] } }) === null, 'S-4 an empty list is no pin');
{
  const skel2 = [{ beats: [2, 3], seconds: 4 }, { beats: [2, 3], continues: true, seconds: 5, endHold: { seconds: 1 } }];
  const both = [
    { beats: [2, 3], seconds: 2, split: true },
    { beats: [2, 3], continues: true, seconds: 2, split: true },
    { beats: [2, 3], continues: true, seconds: 2.5, split: true },
    { beats: [2, 3], continues: true, seconds: 2.5, split: true, endHold: { seconds: 1 } },
  ];
  const r = matchSkeleton(both, skel2, { allowSplit: true, min: 1.2 });
  ok(r.ok && r.splits.length === 2 && r.splits[0].parts === 2 && r.splits[1].parts === 2, 'S-4 both neighbouring locked cuts with the same beats can be split (the matcher used to swallow the first part of the second cut)' + (r.errors && r.errors.length ? ': ' + r.errors.join('; ') : ''));
}

// S-3 gates
const characters = [{ id: 'CHAR-A', name: 'Ann', aliases: [], reference: 'refs/A.png' }, { id: 'CHAR-B', name: 'Bo', aliases: [], reference: 'refs/B.png' }];
const build = (pin) => adaptInput({ script: { title: 'split', scenes: [{ id: 'S', location: 'LOC-R', time: 'DAY', beats: [{ speaker: 'CHAR-A', line: 'You hired them.' }, { speaker: 'CHAR-B', line: 'Them is a building.' }] }] }, characters, locations: [{ id: 'LOC-R', name: 'room', reference: 'refs/R.png' }], props: [], promptBuilder: 'omni-prompt/4', promptMode: 'lean', ...(pin ? {} : {}) });
const withPin = (input) => Object.assign(input, { cutSplit: { cutSplit: 1, scenes: ['S'], minSplitSeconds: 1.2 } });
const splitPlan = (input, firstWho = 'CHAR-A') => {
  const plan = seedPlan(input);
  const seg = plan.segments[0];
  const sk = seg.cuts[0];
  const total = sk.seconds;
  const hold = sk.endHold;
  seg.cuts = [
    { ...sk, beats: [1, 1], seconds: 1.6, split: true, characters: [firstWho], endHold: undefined },
    { ...sk, beats: [2, 2], seconds: Math.round((total - 1.6) * 10) / 10, split: true, characters: ['CHAR-B'], endHold: hold },
  ];
  delete seg.cuts[0].endHold;
  return plan;
};
{
  const input = withPin(build());
  const g = gateReport(splitPlan(input), input, {});
  const len = g.find((x) => x.id === 'cut-length');
  ok(len && !/#1 is 1\.6s/.test(len.detail), `S-3 a 1.6s split part of a listed scene passes cut-length${len?.detail ? `: ${len.detail}` : ''}`);
  const g2 = gateReport(splitPlan(build()), build(), {});
  ok(/#1 is 1\.6s/.test(g2.find((x) => x.id === 'cut-length')?.detail ?? ''), 'S-3 without the pin the same 1.6s cut fails cut-length');
  const g3 = gateReport(splitPlan(input, 'CHAR-B'), input, {});
  ok(g3.some((x) => !x.ok && /CHAR-A|speaker/i.test(x.detail ?? '')), 'S-3 the speaker rule stays: a part that owns a line without its speaker is refused');
}

if (failures.length) { console.log(`CUT SPLIT TEST FAILED — ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`CUT SPLIT TEST PASSED — ${checks} assertions`);
