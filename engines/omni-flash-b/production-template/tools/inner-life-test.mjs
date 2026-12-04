#!/usr/bin/env node
// Inner life test (skill inner.mjs, innerlock.mjs; pin source/inner-life.json). In memory, writes nothing.
//   N-1 a person who acts in a segment owes an inner entry with a real feeling (not a label), a want that starts with "to", a level and a closing state
//   N-2 the loop inner -> performance: the first cut starts within 1 of the opening level, the last ends within 1 of the closing level, every entry carries a level
//   N-3 a move of 3 or more levels names its turn, and the turn uses a word of this segment's beats
//   N-4 a person who keeps one level over four segments of a scene says why ("steady because ...")
//   N-5 the loop performance -> inner: a segment that continues the one before opens with the state the one before ended on (the lock); a scene opening keeps its own
//   N-6 the prompt carries one "Inner state" sentence per person with the cut levels, only when pinned
//   N-7 wired into the gate report only when pinned (innerLife: 1); no pin = as before
//
//   node tools/inner-life-test.mjs

import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const { innerIssues, innerLifeOn, innerLines, innerSceneIssues } = await imp('inner.mjs');
const { lockInner } = await imp('innerlock.mjs');
const { seedPlan } = await imp('planner.mjs');
const { gateReport } = await imp('gates.mjs');
const { compileSegment } = await imp('compiler.mjs');
const { adaptInput } = await imp('adapter.mjs');

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

const perf = (who, level, o = {}) => ({ who, stimulus: 'her brother names their mother', reaction: 'her jaw sets', shift: 'held anger turns to open fury', response: 'she stands', level, ...o });
const cut = (levels, o = {}) => ({ beats: [1, 1], seconds: 3, performance: levels.map((l) => perf('CHAR-A', l)), ...o });
const inner = (o = {}) => ({ who: 'CHAR-A', feeling: 'months of held-in anger at her brother', want: 'to make him stop using their mother', hides: 'how much it hurts', level: 6, to: { feeling: 'open fury she can no longer hold', level: 7 }, ...o });
const seg = (cuts, innerList, o = {}) => ({ id: 'E01-01', scene: 'S', cuts, inner: innerList, ...o });

// N-1
ok(innerIssues(seg([cut([6, 7])], [inner()])).length === 0, 'N-1 a complete entry with matching levels passes');
ok(innerIssues(seg([cut([6, 7])], [])).some((m) => /CHAR-A acts in this segment but has no entry in inner/.test(m)), 'N-1 no entry is refused');
ok(innerIssues(seg([cut([6, 7])], [inner({ feeling: 'angry' })])).some((m) => /feeling of at least 4 words/.test(m)), 'N-1 a bare label is refused');
ok(innerIssues(seg([cut([6, 7])], [inner({ want: 'revenge on him' })])).some((m) => /want is what they are trying to get/.test(m)), 'N-1 a want that does not start with "to" is refused');
ok(innerIssues(seg([cut([6, 7])], [inner({ level: 11 })])).some((m) => /level is a whole number from 0 to 10/.test(m)), 'N-1 level above 10 is refused');
ok(innerIssues(seg([cut([6, 7])], [inner({ to: { feeling: 'calm', level: 7 } })])).some((m) => /to\.feeling/.test(m)), 'N-1 a bare closing label is refused');
ok(innerIssues({ id: 'E01-02', scene: 'S', cuts: [{ beats: [1, 1], seconds: 3, performance: [] }] }).length === 0, 'N-1 a segment nobody acts in owes nothing');
ok(innerIssues(seg([{ ...cut([6]), performance: [perf('CHAR-A', 6, { partial: true })] }], [])).length === 0, 'N-1 a person who is only partly in the frame owes nothing');
ok(innerIssues(seg([cut([6, 7])], [inner()])).every((m) => !/;/.test(m)) && innerIssues(seg([cut([6])], [])).every((m) => !/;/.test(m)), 'N-1 no message carries a semicolon (the blockers report splits on it)');

// N-2
ok(innerIssues(seg([cut([9]), cut([7])], [inner()])).some((m) => /first cut of CHAR-A is at level 9 but inner opens at 6/.test(m)), 'N-2 a first cut that does not start where the inner state starts is refused');
ok(innerIssues(seg([cut([6]), cut([3])], [inner()])).some((m) => /last cut of CHAR-A is at level 3 but inner ends at 7/.test(m)), 'N-2 a last cut that does not end where the inner state ends is refused');
ok(innerIssues(seg([cut([6]), cut([9]), cut([7])], [inner()])).length === 0, 'N-2 a peak in a middle cut is allowed');
ok(innerIssues(seg([cut([6, undefined])], [inner()])).some((m) => /every performance entry of CHAR-A carries level/.test(m)), 'N-2 an entry without level is refused');
ok(innerIssues(seg([cut([2])], [inner()])).some((m) => /one cut at level 2, outside the segment's 6 to 7/.test(m)), 'N-2 a single cut must sit inside the segment\'s range');

// N-3
const jump = inner({ to: { feeling: 'open fury she can no longer hold', level: 9 } });
ok(innerIssues(seg([cut([6]), cut([9])], [jump]), 'her brother invokes their mother').some((m) => /moves from level 6 to 9\. Say in turn/.test(m)), 'N-3 a move of 3 levels without a turn is refused');
ok(innerIssues(seg([cut([6]), cut([9])], [{ ...jump, turn: 'he invokes their mother' }]), 'her brother invokes their mother at the table').length === 0, 'N-3 a turn that uses a word of the beats passes');
ok(innerIssues(seg([cut([6]), cut([9])], [{ ...jump, turn: 'the weather changes suddenly' }]), 'her brother invokes their mother').some((m) => /uses no word of this segment's beats/.test(m)), 'N-3 a turn that uses no word of the beats is refused');

// N-4
const mk = (id, l = 5) => ({ id, scene: 'S', cuts: [cut([l])], inner: [inner({ level: l, to: { feeling: 'the same held anger at him', level: l } })] });
const four = ['E01-01', 'E01-02', 'E01-03', 'E01-04'].map((id) => mk(id));
ok(innerSceneIssues(four).some((m) => /CHAR-A stays at levels 5 to 5 over 4 segments of scene S/.test(m)), 'N-4 four segments at one level are refused');
ok(innerSceneIssues(four.slice(0, 3)).length === 0, 'N-4 three segments owe nothing');
ok(innerSceneIssues(four.map((s, i) => (i === 3 ? { ...s, cuts: [cut([5], { note: 'Steady because she is holding the whole dinner in until her father speaks.' })] } : s))).length === 0, 'N-4 "steady because" passes');
ok(innerSceneIssues(four.map((s, i) => ({ ...s, inner: [inner({ level: [3, 4, 6, 8][i], to: { feeling: 'the same held anger at him', level: [4, 6, 8, 9][i] } })] }))).length === 0, 'N-4 a person who moves 6 levels over the scene passes');

// N-6 prompt line
const lines = innerLines(seg([cut([6]), cut([8]), cut([7])], [inner()]), (id) => '@' + id);
ok(lines.length === 1 && /^Inner state of @CHAR-A: carries months of held-in anger at her brother, wants to make him stop using their mother, hides how much it hurts\. Intensity 6, 8, 7 out of 10 across the shots, ending open fury she can no longer hold\.$/.test(lines[0]), 'N-6 one sentence per person with the cut levels: ' + lines.join(' | '));

// N-5 lock, N-7 wiring
const LONG = 'I have waited for this day for a long time and I will not wait any longer for any of you to find the courage to say what you came here to say to me tonight.';
const build = (extra = {}) => adaptInput({
  script: { title: 'il', scenes: [
    { id: 'S', location: 'LOC-R', time: 'DAY', beats: [1, 2, 3, 4, 5].map((i) => ({ speaker: i % 2 ? 'CHAR-A' : 'CHAR-B', line: LONG })) },
    { id: 'T', location: 'LOC-R', time: 'NIGHT', beats: [{ speaker: 'CHAR-A', line: LONG }] },
  ] },
  characters: ['A', 'B'].map((x) => ({ id: 'CHAR-' + x, name: 'Name' + x, aliases: [], reference: `refs/${x}.png` })),
  locations: [{ id: 'LOC-R', name: 'room', reference: 'refs/R.png' }], props: [], promptBuilder: 'omni-prompt/4', promptMode: 'lean', positionLock: 1, ...extra,
});
{
  const on = Object.assign(build(), { innerLife: 1 });
  const plan = seedPlan(on);
  const ids = plan.segments.map((s) => s.scene);
  ok(plan.segments.length >= 4 && ids.includes('T'), 'N-5 the sample has several segments in scene S and one in scene T: ' + ids.join(','));
  plan.segments.forEach((s, i) => {
    s.inner = [inner({ level: 3 + i, to: { feeling: `state after segment ${i + 1} of the talk`, level: 4 + i } })];
    s.cuts.forEach((c) => { c.characters = ['CHAR-A']; c.performance = [perf('CHAR-A', 3 + i), perf('CHAR-A', 4 + i)]; });
  });
  const locked = lockInner(on, plan);
  const sIdx = plan.segments.findIndex((s, i) => i > 0 && s.scene === 'S');
  ok(locked.plan.segments[sIdx].inner[0].feeling === plan.segments[sIdx - 1].inner[0].to.feeling && locked.plan.segments[sIdx].inner[0].level === plan.segments[sIdx - 1].inner[0].to.level, 'N-5 a continuing segment opens with the state the one before ended on');
  ok(locked.report.rows.some((r) => r.action === 'carried' && r.replaced), 'N-5 the report lists what was replaced');
  ok(plan.segments[sIdx].inner[0].level === 3 + sIdx, 'N-5 the plan given is not changed');
  const tIdx = plan.segments.findIndex((s) => s.scene === 'T');
  ok(locked.plan.segments[tIdx].inner[0].level === 3 + tIdx, 'N-5 a segment that opens a scene keeps the author\'s own opening state');
  ok(lockInner(build(), plan).plan === plan, 'N-5 without the pin the very same plan comes back');
  // N-6 / N-7 on the compiled prompt and the gate
  const prompt = (inp, p) => compileSegment(inp, p.segments[sIdx], { constraints: [] }).prompt;
  ok(/Inner state of @CHAR-A: carries /.test(prompt(on, locked.plan)), 'N-6 the prompt carries the Inner state sentence when pinned');
  ok(!/Inner state/.test(prompt(build(), plan)), 'N-6 the same plan without the pin has no such sentence');
  const noInner = { ...plan, segments: plan.segments.map((s) => ({ ...s, inner: [] })) };
  const msgs = (inp, p) => gateReport(p, inp, {}).filter((g) => !g.ok).map((g) => g.detail ?? '').join(' ');
  ok(/has no entry in inner/.test(msgs(on, noInner)), 'N-7 the gate report carries the inner message when pinned');
  ok(!/has no entry in inner/.test(msgs(build(), noInner)), 'N-7 the same plan without the pin has no such message');
}
ok(!innerLifeOn({}) && !innerLifeOn({ innerLife: 0 }) && innerLifeOn({ innerLife: 1 }), 'N-7 only innerLife >= 1 turns it on');

if (failures.length) { console.log(`INNER LIFE TEST FAILED — ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`INNER LIFE TEST PASSED — ${checks} assertions`);
