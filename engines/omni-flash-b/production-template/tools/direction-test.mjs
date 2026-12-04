#!/usr/bin/env node
// Direction pin test (skill direction.mjs, source/direction.json) + scene design block (scene-staging.mjs) + location use (location-use.mjs).
// Deterministic, in memory, writes nothing. It proves the data paths that were losing or contradicting information, not image quality:
//   D-1 the lean prompt WITHOUT the pin is what it was: blocking + Opening state both printed, endState as the held composition, "slow push in"
//   D-2 WITH the pin: one opening (the locked startState owns each person it places; the setting and other clauses of blocking stay),
//       the author's endHold.state is the held composition, the fallback holds only people in the last cut, "push in", the lean CAMERA line
//   D-3 gate end-hold-match: a held image that shows someone outside the last cut, someone endState does not name, or a different facing is refused
//   D-4 scene-staging `design`: form, tags, beat, length; designMissing
//   D-5 location use: "shown empty" / temporary events refused, the LOC prompt shows the place in use with no people; without the pin it is the old text
//
//   node tools/direction-test.mjs

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(TOOLS, '..', '..');
const SKILL = resolve(ROOT, 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const { adaptInput } = await imp('adapter.mjs');
const { compileSegment } = await imp('compiler.mjs');
const { gateReport } = await imp('gates.mjs');
const { seedPlan } = await imp('planner.mjs');
const D = await imp('direction.mjs');
const SS = await import(pathToFileURL(join(TOOLS, 'scene-staging.mjs')).href);
const LU = await import(pathToFileURL(join(TOOLS, 'location-use.mjs')).href);
const AS = await import(pathToFileURL(join(TOOLS, 'asset-sheets.mjs')).href);

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

/* ---------------- D-1 / D-2: the compiled prompt ---------------- */
const characters = ['DAHLIA', 'TESSA', 'MASON'].map((n) => ({ id: `CHAR-${n}`, name: n[0] + n.slice(1).toLowerCase(), aliases: [], reference: `refs/CHAR-${n}.png` }));
const build = (extra = {}) => {
  const input = adaptInput({
    script: { title: 'direction fixture', scenes: [{ id: 'S-LAWN', location: 'LOC-LAWN', time: 'DAY', beats: [{ action: 'Tessa turns to Dahlia.' }, { speaker: 'CHAR-DAHLIA', line: 'I hired her.' }] }] },
    characters, locations: [{ id: 'LOC-LAWN', name: 'lawn', reference: 'refs/LOC-LAWN.png' }], props: [], promptBuilder: 'omni-prompt/4', promptMode: 'lean',
  });
  return Object.assign(input, extra);
};
const author = (input) => {
  const plan = seedPlan(input);
  const seg = plan.segments[0];
  // the E01-55 shape: blocking turns Tessa to Dahlia, the locked opening (from the segment before) has her facing Mason
  seg.blocking = 'On the gravel path of @LOC-LAWN, @CHAR-DAHLIA stands beside the wheelchair, facing @CHAR-MASON; @CHAR-TESSA stands beside the wheelchair, facing @CHAR-DAHLIA; @CHAR-MASON stands on the path in front of @CHAR-DAHLIA, facing her';
  seg.startState = '@CHAR-DAHLIA beside the wheelchair, facing @CHAR-MASON; @CHAR-TESSA beside the wheelchair, facing @CHAR-MASON';
  seg.endState = '@CHAR-MASON on the path in front of @CHAR-DAHLIA, facing her; @CHAR-DAHLIA beside the wheelchair, facing @CHAR-MASON; @CHAR-TESSA beside the wheelchair, facing @CHAR-DAHLIA';
  for (const c of seg.cuts) { c.characters = ['CHAR-DAHLIA', 'CHAR-TESSA', 'CHAR-MASON']; c.camera = 'push-in'; c.stability = 'stable'; c.size = 'medium'; }
  const last = seg.cuts[seg.cuts.length - 1];
  last.characters = ['CHAR-DAHLIA', 'CHAR-MASON'];
  last.endHold = { ...(last.endHold ?? { seconds: 1 }), state: '@CHAR-MASON and @CHAR-DAHLIA facing each other on the path, eyes locked' };
  return { plan, seg };
};
const sec = (p, t) => { const a = p.indexOf(`${t}\n`); const b = p.indexOf('\n\n\n', a); return p.slice(a, b < 0 ? undefined : b); };

{
  const input = build();
  const { seg } = author(input);
  const p = compileSegment(input, seg).prompt;
  const st = sec(p, 'SCENE STATE');
  ok(st.includes('@CHAR-TESSA stands beside the wheelchair, facing @CHAR-DAHLIA') && st.includes('Opening state: @CHAR-DAHLIA beside the wheelchair'), 'D-1 unpinned: blocking and Opening state are both printed as before');
  ok(p.includes(`Held composition: ${seg.endState}.`), 'D-1 unpinned lean: endState is the held composition (as before)');
  ok(p.includes('Camera movement: Slow push in'), 'D-1 unpinned: push-in prints as "Slow push in"');
  ok(sec(p, 'CAMERA').includes('faces large enough to read'), 'D-1 unpinned: lean CAMERA line unchanged');
}
{
  const input = build({ direction: 1 });
  const { seg } = author(input);
  const p = compileSegment(input, seg).prompt;
  const st = sec(p, 'SCENE STATE');
  ok(!st.includes('facing @CHAR-DAHLIA;') && !/@CHAR-TESSA stands beside the wheelchair, facing @CHAR-DAHLIA/.test(st), 'D-2 pinned: the blocking clause that turned Tessa to Dahlia is gone (the locked opening owns her)');
  ok(/^On the gravel path of @LOC-LAWN, @CHAR-MASON stands on the path in front of @CHAR-DAHLIA, facing her\.$/m.test(st), `D-2 pinned: the setting and the clause about Mason (not in the opening) stay: ${st.split('\n')[2]}`);
  ok((st.match(/@CHAR-TESSA/g) ?? []).length === 1, 'D-2 pinned: Tessa is placed once in SCENE STATE');
  ok(p.includes('Held composition: @CHAR-MASON and @CHAR-DAHLIA facing each other on the path, eyes locked.'), 'D-2 pinned: the author\'s endHold.state is the held composition');
  ok(p.includes('Camera movement: Push in') && !p.includes('Slow push in'), 'D-2 pinned: push-in prints as "Push in"');
  ok(sec(p, 'CAMERA').includes('at the size each shot states') && !sec(p, 'CAMERA').includes('faces large enough to read'), 'D-2 pinned: lean CAMERA asks for each shot\'s own size');
  ok(p.length < compileSegment(build(), author(build()).seg).prompt.length, 'D-2 pinned: the prompt is shorter (one opening instead of two)');
  // fallback: no endHold.state → only the endState clauses about people in the last cut
  const s2 = author(input).seg;
  delete s2.cuts[s2.cuts.length - 1].endHold.state;
  const held = D.heldComposition(s2, s2.cuts[s2.cuts.length - 1]);
  ok(held.includes('@CHAR-MASON on the path') && held.includes('@CHAR-DAHLIA beside') && !held.includes('@CHAR-TESSA beside'), `D-2 pinned: the fallback holds only the people in the last cut: ${held}`);
  // the gates accept the pinned prompt of this plan (end-hold-match passes when the held image agrees with endState)
  const { plan } = author(input);
  const g = gateReport(plan, input, {});
  const eh = g.find((x) => x.id === 'end-hold-match');
  ok(eh && eh.ok, `D-2 pinned: end-hold-match passes a consistent plan${eh && !eh.ok ? `: ${eh.detail}` : ''}`);
}

{ // the gate refuses a held image with someone the last cut does not show
  const input = build({ direction: 1 });
  const { plan } = author(input);
  const last = plan.segments[0].cuts[plan.segments[0].cuts.length - 1];
  last.endHold.state = '@CHAR-TESSA held beside the wheelchair, facing @CHAR-MASON';
  const eh = gateReport(plan, input, {}).find((x) => x.id === 'end-hold-match');
  ok(eh && !eh.ok && /not in the final cut/.test(eh.detail), 'D-3 gate end-hold-match refuses a held person outside the last cut');
  ok(!gateReport(plan, build(), {}).some((x) => x.id === 'end-hold-match'), 'D-1 unpinned: no end-hold-match gate (gate count unchanged)');
}

{ // the setting is never dropped, even when the opening repeats its words (EP02-S3: 'In the room at night' was lost)
  const m = D.mergedOpening('In @LOC-LAWN at night; @CHAR-A by the stage, facing @CHAR-B; the stacked chairs by the wall', '@CHAR-A by the stage, facing @CHAR-B; the room at night with the stacked chairs by the wall');
  ok(m.blocking.startsWith('In @LOC-LAWN at night'), `D-2 the setting clause stays: ${m.blocking}`);
  ok(!m.blocking.includes('@CHAR-A'), 'D-2 the person clause the opening owns is dropped');
}

/* ---------------- D-3: end-hold-match ---------------- */
{
  const base = () => ({ id: 'X-1', endState: '@CHAR-A at the desk, facing @CHAR-B; @CHAR-B by the door, facing @CHAR-A', cuts: [{ characters: ['CHAR-A', 'CHAR-B'], endHold: { seconds: 1, state: '' } }] });
  const run = (state, chars, endState) => { const s = base(); s.cuts[0].endHold.state = state; if (chars) s.cuts[0].characters = chars; if (endState) s.endState = endState; return D.endHoldIssues(s); };
  ok(run('@CHAR-A held at the desk, @CHAR-B by the door facing @CHAR-A').length === 0, 'D-3 consistent held image passes (comma-separated people are read one by one)');
  ok(run('@CHAR-A held at the desk, @CHAR-B by the door', ['CHAR-A']).some((m) => /not in the final cut/.test(m)), 'D-3 a held person outside the last cut is refused');
  ok(run('@CHAR-A held at the desk, @CHAR-C in the doorway', ['CHAR-A', 'CHAR-C']).some((m) => /does not name/.test(m)), 'D-3 a held person endState does not name is refused');
  ok(run('@CHAR-B by the door, facing @CHAR-C', ['CHAR-A', 'CHAR-B', 'CHAR-C'], '@CHAR-A at the desk; @CHAR-B by the door, facing @CHAR-A; @CHAR-C in the doorway').some((m) => /toward @CHAR-C, endState toward @CHAR-A/.test(m)), 'D-3 a different facing is refused');
  ok(run('@CHAR-A held at the desk, eyes on @CHAR-B off frame', ['CHAR-A']).length === 0, 'D-3 a look at someone off frame is not a claim that they are in the frame');
  ok(D.endHoldIssues({ id: 'X', endState: 'x', cuts: [{ characters: [], endHold: { seconds: 1 } }] }).length === 0, 'D-3 no endHold.state: nothing to check');
}

/* ---------------- D-4: scene design block ---------------- */
{
  const dir = mkdtempSync(join(tmpdir(), 'design-'));
  const scenes = [{ id: 'S1', location: 'LOC-LAWN', characters: ['CHAR-A', 'CHAR-B'], beats: [{ text: 'A waits.' }, { text: 'B arrives.' }] }, { id: 'S2', location: 'LOC-LAWN', characters: [], beats: [{ text: 'The lawn at dawn.' }] }];
  const design = { audience: 'The audience waits for @CHAR-B.', reveal: 'B is seen last.', space: '@CHAR-A holds the middle of @LOC-LAWN.', camera: 'Fixed and wide because the distance is the point.', light: 'Low sun from the lake side.' };
  const write = (sheets) => { const f = join(dir, 's.json'); writeFileSync(f, JSON.stringify({ schema: 'scene-staging/1', scenes: sheets })); return SS.loadSceneStaging(f, scenes, { props: ['PROP-KEY'] }); };
  const sheet = (d, extra = {}) => ({ scene: 'S1', beat: 1, origin: 'ai', why: 'silent', positions: [{ who: 'CHAR-A', place: 'on the path' }], design: d, ...extra });
  let r = write([sheet(design), { scene: 'S2', beat: 1, origin: 'ai', why: 'nobody there', positions: [], design: { ...design, audience: 'The empty lawn before the day.', space: 'The path from the drive to the arch.' } }]);
  ok(r.errors.length === 0 && SS.designOf(r.entries, 'S1')?.camera === design.camera, `D-4 a well-formed design is accepted (a scene with nobody carries only its design): ${r.errors.join('; ')}`);
  ok(SS.designMissing({ scenes }, r.entries).length === 0, 'D-4 designMissing is empty when every scene has a block');
  ok(SS.describeDesign(design).some((l) => l.includes('camera: Fixed and wide')), 'D-4 the block prints for the authors');
  r = write([sheet({ ...design, light: '' })]);
  ok(r.errors.some((e) => /"light" is required/.test(e)), 'D-4 a missing required field is refused');
  r = write([sheet({ ...design, shots: 'x' })]);
  ok(r.errors.some((e) => /unknown field "shots"/.test(e)), 'D-4 an unknown field is refused');
  r = write([sheet({ ...design, space: '@CHAR-Z blocks the door' })]);
  ok(r.errors.some((e) => /names @CHAR-Z/.test(e)), 'D-4 a person who is not in the scene is refused');
  r = write([sheet({ ...design, reveal: 'the @PROP-RING last' })]);
  ok(r.errors.some((e) => /names @PROP-RING/.test(e)), 'D-4 a prop that is not in the film is refused');
  r = write([sheet({ ...design, audience: 'x'.repeat(701) })]);
  ok(r.errors.some((e) => /at most 700/.test(e)), 'D-4 a block that turns into a shot list is refused');
  r = write([sheet(design, { beat: 2 })]);
  ok(r.errors.some((e) => /beat 1/.test(e)), 'D-4 the design belongs on the beat-1 sheet');
  ok(SS.designMissing({ scenes }, write([sheet(undefined)]).entries).join() === 'S1,S2', 'D-4 designMissing lists the scenes without a block');
  rmSync(dir, { recursive: true, force: true });
}

/* ---------------- D-5: location use ---------------- */
{
  const old = { id: 'LOC-K', name: 'kitchen', intExt: 'INT', finish: 'B', core: 'A hotel kitchen, shown empty. A long steel prep table.', light: 'cold overhead light', anchors: [] };
  const good = { ...old, core: 'A hotel kitchen with a long steel prep table under the hood.', decor: 'Pans hanging over the range, the ticket rail over the pass.', use: { by: 'the night cooks', for: 'banquet service', before: 'service has just ended', traces: 'a stack of used plates by the sink, a cloth over the edge of the prep table, a tray of glasses half cleared' } };
  ok(LU.locationUseProblems(old).some((m) => /shown empty/.test(m)) && LU.locationUseProblems(old).some((m) => /use\.traces missing/.test(m)), 'D-5 "shown empty" and a missing state of use are refused');
  ok(LU.locationUseProblems({ ...good, decor: 'Rain falls on the skylight.' }).some((m) => /temporary story event/.test(m)), 'D-5 a temporary event in the spec is refused (the image never draws it)');
  ok(LU.locationUseProblems(good).length === 0, `D-5 a three-layer spec passes: ${LU.locationUseProblems(good).join('; ')}`);
  const before = AS.locationPrompt(good).text;
  const after = AS.locationPrompt(good, { use: true }).text;
  ok(before.includes('an empty space') && !before.includes('STATE OF USE'), 'D-5 without the pin the LOC prompt is the old text');
  ok(after.includes('STATE OF USE') && after.includes('a stack of used plates') && after.includes('STABLE DRESSING') && /no people anywhere/.test(after) && !after.includes('an empty space'), 'D-5 with the pin the LOC prompt shows the place in use and still no people');
  ok(after.includes('Do not depict temporary story events'), 'D-5 temporary events stay out of the image');
}

if (failures.length) {
  console.log(`DIRECTION TEST FAILED — ${failures.length} of ${checks}`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`DIRECTION TEST PASSED — ${checks} assertions`);
