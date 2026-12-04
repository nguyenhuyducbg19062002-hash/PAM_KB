#!/usr/bin/env node
// Scene direction test (source/scene-direction.json; tools/scene-staging.mjs design block, skill scenedirection.mjs). Deterministic, in memory, writes nothing.
// It proves the form of the data and that the data reaches the prompt from one source, not that the direction is good: nothing here reads meaning.
//   SD-1 design block: turns, axis, setups, strategy, end are accepted and checked for form; old blocks stay valid
//   SD-2 sceneDirectionMissing, sceneDirectionInput, describeDesign
//   SD-3 resolveSetups: a cut on a set-up gets its position from it; no pin = the same plan object
//   SD-4 cut fields: setup, purpose, turn, cutReason are checked for form; nothing is counted; every turn of a scene is served
//   SD-5 the prompt prints the set-up's position word for word and never the direction fields
//   SD-6 the "because" gates are off with the pin and on without it; the two camera rules about the data stay
//
//   node tools/scene-direction-test.mjs

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const SS = await import(pathToFileURL(join(TOOLS, 'scene-staging.mjs')).href);
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const SD = await imp('scenedirection.mjs');
const { adaptInput } = await imp('adapter.mjs');
const { compileSegment } = await imp('compiler.mjs');
const { gateReport } = await imp('gates.mjs');
const { seedPlan } = await imp('planner.mjs');
const { cameraMotionIssues } = await imp('cameramotion.mjs');

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

/* ---------------- SD-1: the design block ---------------- */
const scene = { id: 'S1', location: 'LOC-KITCHEN', characters: ['CHAR-A', 'CHAR-B'], beats: [{ text: 'A waits.' }, { text: 'B arrives.' }, { text: 'A leaves.' }] };
const lone = { id: 'S2', location: 'LOC-KITCHEN', characters: ['CHAR-A'], beats: [{ text: 'A sits.' }, { text: 'A stands.' }] };
const plainDesign = { audience: 'The audience waits for @CHAR-B.', reveal: 'B is seen last.', space: '@CHAR-A holds the middle of @LOC-KITCHEN.', camera: 'Fixed and wide because the distance is the point.', light: 'Morning sun from the window.' };
const setup = (o = {}) => ({ id: 'A', shows: 'the whole room and the gap between them', position: 'in the doorway at chest height, looking down the room', behind: 'the oak cupboards along the far wall', ...o });
const full = (o = {}) => {
  const { camera, ...rest } = plainDesign;
  return { ...rest, turns: [{ beat: 2, change: 'power', what: '@CHAR-B takes the room from @CHAR-A.' }], axis: 'The line from the table to the counter; the camera stays on the window side.', setups: [setup(), setup({ id: 'B', shows: 'her face', position: 'on the table side at eye level', behind: 'the counter' })], strategy: 'The wide holds the distance; a face only when it pays.', end: 'Both turned away from each other.', ...o };
};
const errs = (d, s = scene) => SS.designErrors(d, s, 1, ['PROP-KEY']);

ok(errs(plainDesign).length === 0, 'SD-1 a design block of the old form stays valid');
ok(errs({ ...plainDesign, camera: '' }).some((e) => /"camera" is required/.test(e)), 'SD-1 the old form still requires camera');
ok(errs(full()).length === 0, `SD-1 a full direction block is accepted without camera: ${errs(full()).join('; ')}`);
ok(errs(full({ camera: 'Fixed.' })).length === 0, 'SD-1 camera may stay beside the set-ups');
ok(errs(full({ turns: [] })).length === 0, 'SD-1 a scene where nothing changes has an empty list of turns');
ok(errs(full({ turns: 'beat 2' })).some((e) => /"turns" must be a list/.test(e)), 'SD-1 turns must be a list');
ok(errs(full({ turns: [{ beat: 9, change: 'power', what: 'x' }] })).some((e) => /must be a beat of the scene, inside 1\.\.3/.test(e)), 'SD-1 a turn outside the scene is refused');
ok(errs(full({ turns: [{ beat: 1.5, change: 'power', what: 'x' }] })).some((e) => /must be a beat/.test(e)), 'SD-1 a turn on a fraction of a beat is refused');
ok(errs(full({ turns: [{ beat: 1, change: 'mood', what: 'x' }] })).some((e) => /"change" must be one of information, emotion, power, relationship/.test(e)), 'SD-1 an unknown change is refused');
ok(errs(full({ turns: [{ beat: 1, change: 'power', what: ' ' }] })).some((e) => /"what" is required/.test(e)), 'SD-1 a turn says what changes');
ok(errs(full({ turns: [{ beat: 1, change: 'power', what: 'x' }, { beat: 1, change: 'emotion', what: 'y' }] })).some((e) => /two turns at beat 1/.test(e)), 'SD-1 two turns on one beat are refused');
ok(errs(full({ turns: [{ beat: 1, change: 'power', what: 'x', who: 'y' }] })).some((e) => /unknown field "who"/.test(e)), 'SD-1 an unknown turn field is refused');
ok(errs(full({ turns: [{ beat: 1, change: 'power', what: '@CHAR-Z leaves' }] })).some((e) => /names @CHAR-Z/.test(e)), 'SD-1 a tag in a turn must be real');
ok(errs(full({ setups: [] })).some((e) => /at least one/.test(e)), 'SD-1 an empty list of set-ups is refused');
ok(errs(full({ setups: [setup({ position: '' })] })).some((e) => /"position" is required/.test(e)), 'SD-1 a set-up has a position');
ok(errs(full({ setups: [setup({ shows: '' })] })).some((e) => /"shows" is required/.test(e)), 'SD-1 a set-up says what it shows');
ok(errs(full({ setups: [setup({ behind: '' })] })).some((e) => /"behind" is required/.test(e)), 'SD-1 a set-up says what is behind the subject');
ok(errs(full({ setups: [setup(), setup()] })).some((e) => /two set-ups are called A/.test(e)), 'SD-1 set-up names are unique');
ok(errs(full({ setups: [setup({ id: 'new' })] })).some((e) => /"id" must be a short capital name/.test(e)), 'SD-1 "new" is not a set-up name');
ok(errs(full({ setups: [setup({ lens: '35mm' })] })).some((e) => /unknown field "lens"/.test(e)), 'SD-1 an unknown set-up field is refused');
ok(errs(full({ setups: [setup({ position: 'over @CHAR-Z shoulder' })] })).some((e) => /names @CHAR-Z/.test(e)), 'SD-1 a tag in a set-up must be real');
ok(errs(full({ setups: [setup({ position: 'over @CHAR-A shoulder at @LOC-KITCHEN' })] })).length === 0, 'SD-1 real tags in a set-up pass');
ok(errs(full({ strategy: 'x'.repeat(701) })).some((e) => /at most 700/.test(e)), 'SD-1 the text fields are bounded');
ok(errs(full({ setups: [setup({ position: 'x'.repeat(701) })] })).some((e) => /at most 700/.test(e)), 'SD-1 a set-up field is bounded');
ok(errs(full({ axis: 7 })).some((e) => /"axis" must be text/.test(e)), 'SD-1 axis is text');
ok(errs(full({ shots: 'x' })).some((e) => /unknown field "shots"/.test(e)), 'SD-1 an unknown field is still refused');

/* ---------------- SD-2: what the rest of the pipeline reads ---------------- */
const dir = mkdtempSync(join(tmpdir(), 'scene-direction-'));
const load = (d1, d2) => {
  const f = join(dir, 's.json');
  writeFileSync(f, JSON.stringify({ schema: 'scene-staging/1', scenes: [{ scene: 'S1', beat: 1, origin: 'ai', why: 'silent', positions: [{ who: 'CHAR-A', place: 'on the path' }, { who: 'CHAR-B', place: 'by the door' }], design: d1 }, { scene: 'S2', beat: 1, origin: 'ai', why: 'silent', positions: [{ who: 'CHAR-A', place: 'on the path' }], design: d2 }] }));
  return SS.loadSceneStaging(f, [scene, lone], { props: [] });
};
const { axis, ...noAxis } = full();
const forLone = (d) => JSON.parse(JSON.stringify(d).replaceAll('@CHAR-B', '@CHAR-A')); // S2 has only @CHAR-A
const good = load(full(), forLone(noAxis));
ok(good.errors.length === 0, `SD-2 the sheets load: ${good.errors.join('; ')}`);
ok(SS.sceneDirectionMissing({ scenes: [scene, lone] }, good.entries).length === 0, 'SD-2 a scene of one person owes no axis, every scene is complete');
const miss = SS.sceneDirectionMissing({ scenes: [scene, lone] }, load(noAxis, forLone(plainDesign)).entries);
ok(miss.length === 2 && miss[0].missing.join() === 'axis' && miss[1].missing.join() === 'turns,setups,strategy,end', `SD-2 what is missing is listed per scene: ${JSON.stringify(miss)}`);
ok(SS.sceneDirectionMissing({ scenes: [scene] }, []).length === 1, 'SD-2 a scene with no block is listed');
const fed = SS.sceneDirectionInput(good.entries);
ok(fed.on === 1 && fed.scenes.S1.setups.length === 2 && fed.scenes.S1.setups[1].position === 'on the table side at eye level', 'SD-2 the set-ups reach the input');
ok(fed.scenes.S1.turns[0].beat === 2 && fed.scenes.S1.turns[0].change === 'power', 'SD-2 the turns reach the input');
ok(!('audience' in fed.scenes.S1) && !('strategy' in fed.scenes.S1), 'SD-2 the sentences of the block stay out of the input');
ok(SS.sceneDirectionInput(load(plainDesign, forLone(plainDesign)).entries).scenes.S1 === undefined, 'SD-2 a block with no direction data adds nothing');
const printed = SS.describeDesign(full());
ok(printed.some((l) => l.includes('turn at beat 2 (power): @CHAR-B takes the room')), 'SD-2 the authors see the turns');
ok(printed.some((l) => l.includes('set-up B: shows her face | camera on the table side at eye level | behind the subject the counter')), 'SD-2 the authors see the set-ups');
ok(printed.some((l) => l.includes('axis: The line from the table')) && printed.some((l) => l.includes('strategy: The wide')) && printed.some((l) => l.includes('end: Both')), 'SD-2 the authors see axis, strategy, end');
ok(SS.describeDesign(full({ turns: [] })).some((l) => /turns: none/.test(l)), 'SD-2 an empty list of turns is said');
ok(!SS.describeDesign(plainDesign).some((l) => /turn|set-up/.test(l)), 'SD-2 an old block prints as before');
rmSync(dir, { recursive: true, force: true });

/* ---------------- SD-3: one source for a position ---------------- */
const POS_A = 'in the doorway at chest height, looking down the room';
const POS_B = 'on the table side at eye level';
const sceneData = { turns: [{ beat: 2, change: 'power', what: 'x' }], setups: [{ id: 'A', shows: 'room', position: POS_A, behind: 'cupboards' }, { id: 'B', shows: 'her', position: POS_B, behind: 'counter' }] };
const pinned = { sceneDirection: { on: 1, scenes: { S1: sceneData } } };
const seg = (cuts, o = {}) => ({ id: 'E01-01', scene: 'S1', cuts, ...o });
const planOf = (...segs) => ({ segments: segs });
{
  const plan = planOf(seg([{ setup: 'A' }, { setup: 'new', cameraPosition: 'at the sink' }, { setup: 'A', cameraPosition: 'elsewhere' }, {}]));
  ok(SD.resolveSetups({}, plan) === plan, 'SD-3 no pin: the same plan object comes back');
  const out = SD.resolveSetups(pinned, plan).segments[0].cuts;
  ok(out[0].cameraPosition === POS_A, 'SD-3 a cut on a set-up takes its position');
  ok(out[1].cameraPosition === 'at the sink', 'SD-3 a new position stays the cut\'s own');
  ok(out[2].cameraPosition === 'elsewhere', 'SD-3 a position written beside a set-up is kept for the gate to refuse, not silently replaced');
  ok(out[3].cameraPosition === undefined, 'SD-3 a cut with no set-up gets nothing');
  ok(plan.segments[0].cuts[0].cameraPosition === undefined, 'SD-3 the authored plan is not changed');
}

/* ---------------- SD-4: the cut fields ---------------- */
{
  const good = (o = {}) => ({ setup: 'A', cameraPosition: POS_A, purpose: 'keeps the distance between them', cutReason: 'her line ends here', ...o });
  const issues = (cuts, o) => SD.cutDirectionIssues(seg(cuts, o), pinned);
  ok(issues([good(), good({ setup: 'B', cameraPosition: POS_B, cutReason: undefined })]).length === 0, 'SD-4 a well-formed segment passes, the last cut owes no cutReason');
  ok(issues([good({ cutReason: undefined })]).length === 0, 'SD-4 a one-cut segment owes no cutReason');
  ok(issues([good(), good({ setup: undefined, cutReason: undefined })]).some((m) => /#2: no setup/.test(m)), 'SD-4 a cut with no set-up is refused');
  ok(issues([good({ setup: 'Z', cutReason: undefined })]).some((m) => /setup Z is not a set-up of scene S1 \(A, B, or new\)/.test(m)), 'SD-4 an unknown set-up is refused');
  ok(issues([good({ cameraPosition: 'at the sink', cutReason: undefined })]).some((m) => /say two things/.test(m)), 'SD-4 a set-up and a different position are refused: one source');
  ok(issues([good({ setup: 'new', cameraPosition: 'at the sink', cutReason: undefined })]).length === 0, 'SD-4 leaving the set-ups is allowed');
  ok(issues([good({ purpose: '', cutReason: undefined })]).some((m) => /no purpose/.test(m)), 'SD-4 a cut with no purpose is refused');
  ok(issues([good({ purpose: 'a face', cutReason: undefined })]).some((m) => /no purpose/.test(m)), 'SD-4 a purpose of two words is not a purpose');
  ok(issues([good({ turn: 2, cutReason: undefined })]).length === 0, 'SD-4 a cut may serve a turn of the scene');
  ok(issues([good({ turn: 3, cutReason: undefined })]).some((m) => /turn 3 is not a turn of scene S1 \(design.turns: 2\)/.test(m)), 'SD-4 a turn that is not in the design is refused');
  ok(issues([good({ cutReason: '' }), good({ cutReason: undefined })]).some((m) => /#1: no cutReason/.test(m)), 'SD-4 a cut followed by another says why it ends');
  ok(SD.cutDirectionIssues(seg([good({ cutReason: undefined })], { scene: 'S9' }), pinned).some((m) => /scene S9 has no set-ups/.test(m)), 'SD-4 a scene with no set-ups is reported');
  ok(issues([good({ setup: 'Z', purpose: '', cutReason: '', turn: 9 }), good()]).every((m) => !/;/.test(m)), 'SD-4 no message carries a semicolon (the blockers report splits on it)');
  // nothing is counted: one set-up for every cut, or none of them
  const eight = (o) => Array.from({ length: 8 }, () => good(o));
  ok(issues(eight({})).length === 0, 'SD-4 eight cuts on one set-up pass: nothing counts angles');
  ok(issues(eight({ setup: 'new', cameraPosition: 'at the sink' })).length === 0, 'SD-4 eight cuts off the set-ups pass: nothing counts angles');
  ok(issues(eight({ size: 'close', camera: 'static' })).length === 0, 'SD-4 one size and a fixed camera owe nothing here');
  // every turn is served
  const full = (extra) => planOf(seg([good({ cutReason: undefined, ...extra })]));
  ok(SD.sceneTurnIssues(full({}).segments, pinned).some((m) => /scene S1 turns at beat 2/.test(m)), 'SD-4 a turn no cut serves is refused');
  ok(SD.sceneTurnIssues(full({ turn: 2 }).segments, pinned).length === 0, 'SD-4 a served turn passes');
  ok(SD.sceneTurnIssues(planOf(seg([good({ turn: 2 })]), seg([good()], { id: 'E01-02' })).segments, pinned).length === 0, 'SD-4 the turn may be served in any segment of the scene');
  ok(SD.sceneTurnIssues(planOf(seg([{ cameraPosition: '' }])).segments, pinned).length === 0, 'SD-4 a scene not written yet is not asked for its turns');
  const noTurns = { sceneDirection: { on: 1, scenes: { S1: { ...sceneData, turns: [] } } } };
  ok(SD.sceneTurnIssues(full({}).segments, noTurns).length === 0, 'SD-4 a scene with no turns owes none');
}

/* ---------------- SD-5 / SD-6: the compiled prompt and the gate report ---------------- */
{
  const characters = ['ANNA', 'BEN'].map((n) => ({ id: `CHAR-${n}`, name: n[0] + n.slice(1).toLowerCase(), aliases: [], reference: `refs/CHAR-${n}.png` }));
  const build = (extra = {}) => Object.assign(adaptInput({
    script: { title: 'scene direction fixture', scenes: [{ id: 'S1', location: 'LOC-KITCHEN', time: 'DAY', beats: [{ action: 'Ben sits.' }, { action: 'Anna waits.' }, { action: 'Ben stands.' }, { action: 'Anna turns away.' }] }] },
    characters, locations: [{ id: 'LOC-KITCHEN', name: 'kitchen', reference: 'refs/LOC-KITCHEN.png' }], props: [], promptBuilder: 'omni-prompt/4', promptMode: 'lean',
  }), extra);
  const direction = { on: 1, scenes: { S1: { turns: [], setups: [{ id: 'A', shows: 'the room', position: POS_A, behind: 'the cupboards' }] } } };
  const writeCuts = (input, fields) => {
    const plan = seedPlan(input);
    for (const s of plan.segments) {
      s.blocking = 'In @LOC-KITCHEN, @CHAR-BEN sits at the table, @CHAR-ANNA waits at the counter';
      s.startState = '@CHAR-BEN seated at the table; @CHAR-ANNA at the counter';
      s.endState = '@CHAR-BEN at the table; @CHAR-ANNA at the counter';
      s.soundscape = 'a refrigerator hum';
      for (const c of s.cuts) Object.assign(c, { size: 'medium', camera: 'static', stability: 'stable', lens: '35mm', composition: 'the kitchen in depth', action: '@CHAR-BEN sits.', characters: ['CHAR-BEN'], eyeline: 'at the table', focus: 'on the table', lighting: 'window light', performance: [], ...fields });
    }
    return plan;
  };
  const pinnedInput = build({ sceneDirection: direction });
  const authored = writeCuts(pinnedInput, { setup: 'A', purpose: 'THE PURPOSE TEXT of the cut', cutReason: 'THE CUT REASON TEXT here' });
  const resolved = SD.resolveSetups(pinnedInput, authored);
  const seg0 = resolved.segments[0];
  const prompt = compileSegment(pinnedInput, seg0).prompt;
  ok(prompt.includes(`Camera position: ${POS_A}`), 'SD-5 the prompt prints the position of the set-up word for word');
  ok(!/THE PURPOSE TEXT|THE CUT REASON TEXT|cutReason|the cupboards/.test(prompt), 'SD-5 the direction fields are not printed');
  const without = build();
  const manual = writeCuts(without, { cameraPosition: POS_A });
  ok(compileSegment(without, manual.segments[0]).prompt === prompt, 'SD-5 a cut on a set-up compiles exactly like the same words written by hand: the pin changes the source of the words, not the prompt');

  const perf = (rep) => rep.find((g) => g.id === 'performance')?.detail ?? '';
  const fixedTwo = (cuts) => cuts.every((c) => c.camera === 'static');
  ok(fixedTwo(seg0.cuts), 'SD-6 the fixture is all fixed');
  const unfilled = writeCuts(without, { cameraPosition: POS_A, setup: undefined });
  ok(!/no purpose|no setup/.test(perf(gateReport(unfilled, without))), 'SD-6 no pin: the direction fields are not asked for');
  ok(/no setup/.test(perf(gateReport(writeCuts(pinnedInput, { cameraPosition: POS_A }), pinnedInput))), 'SD-6 with the pin the gate report asks for them');
  ok(!/no setup|no purpose|two things/.test(perf(gateReport(resolved, pinnedInput))), 'SD-6 a resolved plan passes the direction checks');
  ok(!/every cut has a fixed camera|same shot size/.test(perf(gateReport(resolved, build({ sceneDirection: direction, cameraMotion: 1 })))), 'SD-6 with the pin no fixed camera is asked for the word because');
  const two = [{ size: 'medium', camera: 'static', stability: 'stable', seconds: 3 }, { size: 'close', camera: 'static', stability: 'stable', seconds: 3 }];
  ok(cameraMotionIssues({ id: 'E01-01', cuts: two }).some((m) => /every cut has a fixed camera/.test(m)), 'SD-6 without the pin the same cuts are refused as before');
  ok(cameraMotionIssues({ id: 'E01-01', cuts: two }, { reasons: false }).length === 0, 'SD-6 reasons: false leaves out rules one and two');
  ok(cameraMotionIssues({ id: 'E01-01', cuts: [{ ...two[0], action: 'The lens follows her.' }] }, { reasons: false }).some((m) => /camera is static but/.test(m)), 'SD-6 a static cut that describes a move is still refused');
}

if (failures.length) { console.log(`SCENE DIRECTION TEST FAILED — ${failures.length} of ${checks}`); for (const f of failures) console.log(`  FAIL ${f}`); process.exit(1); }
console.log(`SCENE DIRECTION TEST PASSED — ${checks} assertions`);
