#!/usr/bin/env node
// Over-the-shoulder identity + prop persistence test (skill planner.mjs / gates.mjs / compiler.mjs; pins source/ots-identity.json, source/prop-persistence.json). In memory, writes nothing.
//   O-1 which cuts count as an over-the-shoulder framing (the literal words AND "@CHAR-X's shoulder" / "behind X's shoulder", which the frame-cast gate alone never asked about)
//   O-2 the gate: the cameraPosition must say "over-the-shoulder shot over @CHAR-X's shoulder" for a character listed with partial: true
//   O-3 the compiler prints the "Foreground figure" line only with the pin and only for such cuts
//   P-1 prop persistence: every wide / medium cut (or composition that names the rug / floor) of a pinned scene lists the prop and names it; a segment that frames the room lists it in a cut
//   P-2 close faces owe nothing; an "out of the frame" sentence is the one allowed way to leave the prop out; fromBeat / toBeat end the rule; other scenes are not checked
//   N-1 no pin = no rule and no new line
//   S-1 split body (KB Tes 3, 2026-12-03): a foreground figure / a hand in a close shot whom the action moves is refused; a still part, a whole person who moves, and a move aimed AT the part are not
//
//   node tools/ots-prop-test.mjs

import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const { isOtsFraming, otsOwners, otsForegroundLine, otsIdentityOn, propPersistenceOf } = await imp('planner.mjs');
const { otsIdentityIssues, propPersistenceIssues, gateReport, splitBodyIssues } = await imp('gates.mjs');
const { adaptInput } = await imp('adapter.mjs');
const { seedPlan } = await imp('planner.mjs');
const { compileSegment, finalPrompt } = await imp('compiler.mjs');

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

const A = { id: 'CHAR-A', tags: ['@CHAR-A'] };
const B = { id: 'CHAR-B', tags: ['@CHAR-B'] };
const cut = (o) => ({ size: 'medium', characters: ['CHAR-A', 'CHAR-B'], performance: [{ who: 'CHAR-A', partial: true }, { who: 'CHAR-B' }], ...o });

// O-1
ok(isOtsFraming(cut({ cameraPosition: 'an over-the-shoulder shot' })), 'O-1 the literal words count');
ok(isOtsFraming(cut({ cameraPosition: "just behind @CHAR-A's left shoulder, looking up the rug" })), "O-1 \"behind @CHAR-A's left shoulder\" counts (the frame-cast gate alone never asked about it)");
ok(isOtsFraming(cut({ composition: "@CHAR-A's shoulder dark in the left foreground, @CHAR-B at the center" })), "O-1 \"@CHAR-A's shoulder … foreground\" counts");
ok(!isOtsFraming(cut({ composition: "@CHAR-B's face and bowed shoulders at the center of frame" })), 'O-1 plural shoulders of a face shot do not count');
ok(!isOtsFraming(cut({ cameraPosition: 'on the sofa-wall side of the rug at eye level, facing @CHAR-B' })), 'O-1 a plain profile single does not count');

// O-2
const good = cut({ cameraPosition: "directly behind @CHAR-A for an over-the-shoulder shot over @CHAR-A's left shoulder, looking up the rug", composition: "the back of @CHAR-A's head and shoulder in the left foreground, @CHAR-B at the center" });
ok(otsIdentityIssues(good, [A, B]).length === 0, 'O-2 an OTS cut that names whose shoulder and lists that person partial passes');
const vague = cut({ cameraPosition: "just behind @CHAR-A's left shoulder, looking up the rug", composition: "@CHAR-A's shoulder dark in the left foreground, @CHAR-B at the center" });
ok(otsIdentityIssues(vague, [A, B]).some((m) => /whose shoulder/.test(m)), 'O-2 "behind X\'s shoulder … dark" (the render that put a stranger in the foreground) is refused');
const noPartial = cut({ performance: [{ who: 'CHAR-A' }, { who: 'CHAR-B' }], cameraPosition: "over-the-shoulder shot over @CHAR-A's left shoulder" });
ok(otsIdentityIssues(noPartial, [A, B]).some((m) => /partial: true/.test(m)), 'O-2 nobody listed partial: true is refused');
const wrongOwner = cut({ cameraPosition: "over-the-shoulder shot over @CHAR-B's left shoulder" });
ok(otsIdentityIssues(wrongOwner, [A, B]).length > 0, 'O-2 naming a character who is not the partial one is refused');
ok(otsIdentityIssues(cut({ cameraPosition: 'on the sofa-wall side, facing @CHAR-B' }), [A, B]).length === 0, 'O-2 a non-OTS cut is not touched');

// O-3 compile
const build = (extra = {}) => adaptInput({
  script: { title: 'ots', scenes: [{ id: 'S', location: 'LOC-R', time: 'DAY', beats: [{ speaker: 'CHAR-A', line: 'You hired them.' }, { speaker: 'CHAR-B', line: 'Them is a building.' }] }] },
  characters: [{ id: 'CHAR-A', name: 'Ann', aliases: [], reference: 'refs/A.png' }, { id: 'CHAR-B', name: 'Bo', aliases: [], reference: 'refs/B.png' }],
  locations: [{ id: 'LOC-R', name: 'room', reference: 'refs/R.png' }], props: [], promptBuilder: 'omni-prompt/4', promptMode: 'lean', ...extra,
});
const withOts = (input, on) => Object.assign(input, on ? { otsIdentity: 1 } : {});
const seg = (input) => {
  const s = seedPlan(input).segments[0];
  s.cuts = [{ ...s.cuts[0], size: 'medium', cameraPosition: "directly behind @CHAR-A for an over-the-shoulder shot over @CHAR-A's left shoulder", composition: "the back of @CHAR-A's head and shoulder in the left foreground, @CHAR-B at the center", characters: ['CHAR-A', 'CHAR-B'], performance: [{ who: 'CHAR-A', partial: true, stimulus: 'the line', reaction: 'her shoulder squares' }, { who: 'CHAR-B', stimulus: 'x', reaction: 'a hard stare', shift: 'y', response: 'z' }] }];
  return s;
};
{
  const on = withOts(build(), true);
  ok(otsIdentityOn(on) && !otsIdentityOn(build()), 'O-3 the pin is read');
  const text = finalPrompt(compileSegment(on, seg(on), { constraints: [] }));
  ok(/Foreground figure: the shoulder and back of the head in the foreground are @CHAR-A's|Foreground figure: the shoulder and back of the head in the foreground are Ann's/.test(text), 'O-3 with the pin the compiled cut says the foreground person is that character');
  const off = build();
  const text0 = finalPrompt(compileSegment(off, seg(off), { constraints: [] }));
  ok(!/Foreground figure/.test(text0), 'N-1 without the pin the compiled text has no new line');
  ok(otsOwners(seg(on).cuts[0]).join() === 'CHAR-A', 'O-3 the owner is the partial character');
  ok(/Foreground figures:/.test(otsForegroundLine(['@CHAR-A', '@CHAR-B'])) && /A and @CHAR-B/.test(otsForegroundLine(['@CHAR-A', '@CHAR-B'])), 'O-3 two foreground people are named together');
}

// P-1 / P-2
const rule = [{ id: 'PROP-G', scenes: ['S'] }];
const pseg = (cuts, scene = 'S') => ({ id: 'E01-01', scene, cuts });
const shown = { size: 'medium', props: ['PROP-G'], composition: '@CHAR-A at the left, @PROP-G lying flat on the rug at the bottom of frame', cameraPosition: 'at the near end' };
const missing = { size: 'medium', props: [], composition: '@CHAR-A at the left, the sofa wall soft behind', cameraPosition: 'at the near end' };
const face = { size: 'close', props: [], composition: "@CHAR-A's face at the center", cameraPosition: 'looking up the rug toward the far wall' };
ok(propPersistenceIssues(pseg([shown, face]), rule).length === 0, 'P-1 a medium cut with the prop plus a close face passes');
ok(propPersistenceIssues(pseg([shown, missing]), rule).some((m) => /#2/.test(m)), 'P-1 a medium cut without the prop is refused (this is what made the gown vanish)');
ok(propPersistenceIssues(pseg([missing]), rule).some((m) => /no cut of this segment lists it/.test(m)), 'P-1 a segment that frames the room and never lists the prop is refused');
ok(propPersistenceIssues(pseg([face, face]), rule).length === 0, 'P-2 close faces owe nothing; "looking up the rug" in cameraPosition is the camera direction, not a floor in the frame');
ok(propPersistenceIssues(pseg([{ ...face, composition: "@CHAR-A's face, the rug beneath her" }]), rule).length > 0, 'P-2 a close cut whose composition names the rug owes the prop');
ok(propPersistenceIssues(pseg([shown, { ...missing, composition: '@CHAR-A at the center; @PROP-G out of the frame at the left' }]), rule).length === 0, 'P-2 an out-of-the-frame sentence is allowed');
ok(propPersistenceIssues(pseg([missing], 'OTHER'), rule).length === 0, 'P-2 another scene is not checked');
ok(propPersistenceIssues(pseg([{ ...missing, beats: [30, 31] }]), [{ ...rule[0], toBeat: 20 }]).length === 0, 'P-2 toBeat ends the rule (the prop was picked up)');
ok(propPersistenceOf({}).length === 0 && propPersistenceOf({ propPersistence: { props: [] } }).length === 0 && propPersistenceOf({ propPersistence: { props: rule } }).length === 1, 'N-1 no pin / an empty list = no rule');
{
  // wired into the gate report: pinned input flags the missing prop, the same plan without the pin does not
  const input = Object.assign(build(), { propPersistence: { props: rule } });
  const plan = seedPlan(input);
  plan.segments[0].cuts = plan.segments[0].cuts.map((c) => ({ ...c, size: 'medium', props: [], composition: '@CHAR-A at the left' }));
  const msgs = (inp) => gateReport(plan, inp, {}).filter((g) => !g.ok).map((g) => g.detail ?? '').join(' ');
  ok(/PROP-G stays/.test(msgs(input)), 'P-1 the gate report carries the prop persistence message when pinned');
  ok(!/PROP-G stays/.test(msgs(build())), 'N-1 the same plan without the pin has no such message');
}

// S-1 split body
{
  const ots = (action, o = {}) => splitBodyIssues(cut({ cameraPosition: "over-the-shoulder shot over @CHAR-A's right shoulder toward @CHAR-B", action, ...o }), [A, B]);
  ok(ots('@CHAR-A rises from the chair and walks to the door.').length === 1, 'S-1 the foreground figure who walks away is refused (two Grants, 013)');
  ok(ots('@CHAR-A turns round to face the lens.').length === 1, 'S-1 the foreground figure who turns round to the lens is refused (034, 046)');
  ok(ots('@CHAR-A spins on her with a snap of his shoulders, his face turned away from the lens.').length === 0, 'S-1 a turn on the spot, face still away, is fine (selftest sample E01-20)');
  ok(ots("@CHAR-B walks toward @CHAR-A and stops.").length === 0, 'S-1 a move by the whole person toward the foreground figure is fine');
  ok(ots("@CHAR-A's shoulder rises with a breath; @CHAR-B speaks.").length === 0, 'S-1 the foreground shoulder itself moving is fine');
  ok(ots('@CHAR-A holds still; @CHAR-B sits down.').length === 0, 'S-1 the other person sitting down is fine');
  ok(ots('@CHAR-A walks out of the frame.', {}).length === 0, 'S-1 an off-frame sentence is not judged');
  const closeHand = (action) => splitBodyIssues({ size: 'close', characters: ['CHAR-A', 'CHAR-B'], performance: [{ who: 'CHAR-A', partial: true }, { who: 'CHAR-B' }], composition: "@CHAR-B's face; @CHAR-A's hand at the edge", action }, [A, B]);
  ok(closeHand('@CHAR-A rises and steps away toward the back of the room.').length === 1, 'S-1 a hand in a close shot whose owner walks away is refused (two doctors, 012)');
  ok(closeHand("@CHAR-A's hand sets the cup down.").length === 0, 'S-1 the hand itself acting is fine');
  const farBack = splitBodyIssues({ size: 'wide', characters: ['CHAR-A', 'CHAR-B'], performance: [{ who: 'CHAR-A', partial: true }, { who: 'CHAR-B' }], composition: '@CHAR-A far in the background, back to the lens', action: '@CHAR-A walks away down the street.' }, [A, B]);
  ok(farBack.length === 0, 'S-1 a far, back-turned person marked partial may walk (not a foreground part)');
  ok(closeHand('As he speaks, the hand of @CHAR-A comes to rest on the counter.').length === 0 && closeHand('The coffee of @CHAR-A sits untouched on the floor.').length === 0, 'S-1 a thing of the person that moves or sits is fine (KB Tes 3 005, 018)');
  ok(ots('@CHAR-A tips his head toward the phone as he speaks.').length === 0, 'S-1 a head tipped toward something is not a walk (KB Tes 3 015)');
  ok(ots('@CHAR-A opens her eyes in time to see the man go out through the glass.').length === 0, 'S-1 a move in a clause about someone else is not theirs (KB Tes 3 018)');
  ok(closeHand('@CHAR-A goes, walking away across the floor.').length === 1, 'S-1 a walk after a comma in their own clause is still caught (KB Tes 3 018)');
}

if (failures.length) { console.log(`OTS + PROP PERSISTENCE TEST FAILED — ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`OTS + PROP PERSISTENCE TEST PASSED — ${checks} assertions`);
