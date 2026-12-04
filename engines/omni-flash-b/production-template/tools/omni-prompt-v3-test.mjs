#!/usr/bin/env node
// omni-prompt/3 regression test (same style as omni-prompt-v2-test.mjs: deterministic rules only, never model behaviour).
// It proves the structure of the prompts, the gates of the performance direction contract (references/performance-direction.md) and the boundary
// with older builders. It does NOT prove that Google Flow renders the acting; the owner's render decides that.
//
//   V3-1 SCENE STATE carries the segment intent; every Dialogue line carries `<speech act>; voice <audible direction>`; the global PERFORMANCE / CAMERA / AUDIO wording is the v3 text
//   V3-2 the gates refuse: no speech act · one audible dimension · a default quiet register · a quiet multi-speaker segment · a missing turn · body-strain tics · an unreadable face · a missing intent
//   V3-3 v3 is a superset of v2 (still 25 gates, audio-consistency on) and an older job compiles byte for byte as before; behaviour fields stay out of the prompt
//
//   node tools/omni-prompt-v3-test.mjs

import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(TOOLS, '..', '..');
const SKILL = resolve(ROOT, 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const { adaptInput } = await imp('adapter.mjs');
const { compilePlan } = await imp('compiler.mjs');
const { gateFailures, gateReport } = await imp('gates.mjs');
const { seedPlan } = await imp('planner.mjs');
const { CAMERA_LINES, CAMERA_LINES_V3, PERFORMANCE_LINES_V2, PERFORMANCE_LINES_V3, V3_SPOKEN_LINES, parseSections } = await imp('protocol.mjs');
const { profileLeaks } = await imp('gates.mjs');

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

const LINE_A = 'You signed it. Who benefits from that signature?';
const LINE_B = 'I signed nothing.';
const characters = [
  { id: 'CHAR-RIA', name: 'Ria Vale', aliases: ['Ria'], reference: 'refs/CHAR-RIA.png', voice: 'fast and exact when she has facts', pressure: 'condescension dressed as care; her first name used like a hand on the shoulder', countered: 'reframes as concern', falls: 'loses face when corrected in public' },
  { id: 'CHAR-LEO', name: 'Leo Marsh', aliases: ['Leo'], reference: 'refs/CHAR-LEO.png', voice: 'low, short, blunt' },
];
const scenes = () => [{ id: 'S-HEARING', location: 'LOC-ROOM', time: 'DAY', beats: [{ speaker: 'CHAR-LEO', line: LINE_A }, { speaker: 'CHAR-RIA', line: LINE_B }] }];
const build = (promptBuilder) => adaptInput({
  script: { title: 'v3 fixture', scenes: scenes() },
  characters,
  locations: [{ id: 'LOC-ROOM', name: 'room', reference: 'refs/LOC-ROOM.png' }],
  props: [],
  ...(promptBuilder ? { promptBuilder } : {}),
});

const GOOD = {
  intent: '@CHAR-LEO is using the signature to humiliate her in front of the room',
  voiceAcoustics: 'A dry boardroom acoustic: raised voices stay clear and punchy at table distance.',
  cuts: [
    { dialogueIntent: { 1: 'accuses her of signing, then presses her to name who benefits' }, dialogueDelivery: { 1: 'brisk and cocky with a hard punch on ‘signed’; then louder, a sharp upward challenge on ‘Who’' },
      action: '@CHAR-LEO presses across the table with his eyes on @CHAR-RIA, a smug half-smile as he waits for the room to side with him.',
      performance: [{ who: 'CHAR-LEO', stimulus: 'her silence', reaction: 'his eyes narrow in a smug, contemptuous half-smile', shift: 'mock patience turns into a public taunt', response: 'he looks along the table to make the room share it' }, { who: 'CHAR-RIA', stimulus: 'the accusation', reaction: 'a visible frown and a disgusted, offended look', shift: 'shock turns into open disgust', response: 'she holds his stare' }] },
    { dialogueIntent: { 2: 'refuses the accusation outright and defies him' }, dialogueDelivery: { 2: 'loud, firm and defiant, a single punched refusal, the attack hard on ‘nothing’' },
      action: '@CHAR-RIA answers at once with an angry frown, eyes straight on @CHAR-LEO.',
      performance: [{ who: 'CHAR-RIA', stimulus: 'the accusation hanging in the room', reaction: 'she answers with a clear angry frown, eyes on him', shift: 'offence turns into defiance', response: 'she does not look away' }] },
  ],
};
function author(plan, g = GOOD) {
  const seg = plan.segments[0];
  seg.blocking = 'In @LOC-ROOM, @CHAR-LEO stands at the table facing @CHAR-RIA, who sits across from him';
  seg.startState = 'The room waits after the evidence on the wall screen';
  seg.endState = '@CHAR-RIA seated with her frown held on @CHAR-LEO';
  seg.soundscape = 'Faint air-conditioning hum';
  seg.music = '';
  seg.voiceAcoustics = g.voiceAcoustics;
  if (g.intent !== undefined) seg.intent = g.intent;
  seg.cuts.forEach((cut, i) => {
    const c = g.cuts[i];
    Object.assign(cut, { size: 'medium', camera: 'static', stability: 'stable', lens: '50mm', cameraPosition: 'across the table at eye level', composition: 'the two faces across the table', eyeline: 'each looks at the other', focus: 'faces sharp' });
    cut.characters = i === 0 ? ['CHAR-LEO', 'CHAR-RIA'] : ['CHAR-RIA'];
    cut.action = c.action; cut.performance = c.performance; cut.dialogueDelivery = c.dialogueDelivery; if (c.dialogueIntent) cut.dialogueIntent = c.dialogueIntent;
  });
  return plan;
}
const input3 = build('omni-prompt/3');
const input2 = build('omni-prompt/2');
const input1 = build(null);
const plan3 = author(seedPlan(input3));
const failing = (plan, inp = input3) => gateFailures(gateReport(plan, inp, { constraints: [] }));
const failIds = (mut) => { const p = structuredClone(plan3); mut(p.segments[0]); return failing(p).map((g) => g.id); };
const detail = (mut) => { const p = structuredClone(plan3); mut(p.segments[0]); return failing(p).map((g) => g.detail).join(' | '); };

/* ---------------- builder pin and gates ---------------- */
ok(input3.promptBuilder === 'omni-prompt/3', 'the builder is pinned in the input');
ok(gateReport(plan3, input3, { constraints: [] }).length === 25, 'v3 keeps the 25 gates of v2 (no gate added)');
ok(failing(plan3).length === 0, `the authored v3 plan passes every gate: ${failing(plan3).map((g) => `${g.id}: ${g.detail}`).join(' | ')}`);
let threw = '';
try { adaptInput({ script: { scenes: [{ location: 'LOC-ROOM', beats: [{ action: 'x' }] }] }, characters, locations: [{ id: 'LOC-ROOM', name: 'room' }], promptBuilder: 'omni-prompt/9' }); } catch (e) { threw = e.message; }
ok(/promptBuilder/.test(threw), 'negative: an unknown builder version is still refused');

/* ---------------- V3-1 the prompt ---------------- */
const compiled = compilePlan(input3, plan3, { constraints: [] })[0].prompt;
const sec = (t) => parseSections(compiled).find((x) => x.title === t)?.body ?? '';
ok(sec('SCENE STATE').includes('Dramatic intent: @CHAR-LEO is using the signature to humiliate her in front of the room.'), 'SCENE STATE states the segment intent once');
const dlg = compiled.split('\n').filter((l) => l.startsWith('- @CHAR-'));
ok(dlg.some((l) => l.startsWith('- @CHAR-LEO, accuses her of signing, then presses her to name who benefits; voice brisk and cocky with a hard punch on ‘signed’; then louder, a sharp upward challenge on ‘Who’: "')), 'a Dialogue line carries the speech act, then `voice` and the audible direction, then the verbatim line');
ok(dlg.some((l) => l.endsWith(`: "${LINE_B}"`)) && dlg.some((l) => l.endsWith(`: "${LINE_A}"`)), 'the spoken words are verbatim');
ok(sec('PERFORMANCE') === PERFORMANCE_LINES_V3.join('\n') && sec('PERFORMANCE') !== PERFORMANCE_LINES_V2.join('\n'), 'the global PERFORMANCE block is the v3 contract text, not PERFORMANCE A');
ok(!/measured delivery/.test(sec('PERFORMANCE')) && !/\bnatural live-action\b/.test(sec('PERFORMANCE')), 'the v2 "measured delivery" instruction is gone from the global block');
ok(sec('CAMERA') === CAMERA_LINES_V3.join('\n') && !sec('CAMERA').includes('Controlled camera behavior.') && sec('CAMERA').includes('Keep faces large enough for their expressions to read.'), 'CAMERA keeps faces readable and no longer says "Controlled"');
ok(V3_SPOKEN_LINES.every((l) => sec('AUDIO').split('\n').includes(l)) && !sec('AUDIO').includes('never a neutral text-to-speech cadence'), 'AUDIO carries the voice contract lines instead of the generic cadence line');
ok(compiled.includes('visible reaction: his eyes narrow in a smug, contemptuous half-smile') && compiled.includes('emotional shift: mock patience turns into a public taunt'), 'the authored face and the turn reach the TIMELINE');
ok(!/pressure|countered|falls|condescension/i.test(compiled), 'character behaviour fields never reach the prompt');
ok(input3.characters.find((c) => c.id === 'CHAR-RIA').behavior?.pressure?.includes('condescension') && !('pressure' in input3.characters.find((c) => c.id === 'CHAR-RIA').profile), 'Pressure / Countered / Falls are kept as planner material under `behavior`, outside `profile`');
ok(profileLeaks(input3.characters[0].profile, 'condescension dressed as care').length === 0, 'behaviour wording is not an identity leak');

/* ---------------- V3-2 negative: the gates refuse the old way ---------------- */
ok(failIds((s) => { delete s.intent; }).includes('performance') && /needs plan.intent/.test(detail((s) => { delete s.intent; })), 'negative: a segment with speech and no intent is refused');
ok(/has no speech act/.test(detail((s) => { delete s.cuts[0].dialogueIntent; })), 'negative: a line with no speech act is refused');
ok(/names no speech act/.test(detail((s) => { s.cuts[0].dialogueIntent = { 1: 'a very tense moment of quiet suspicion' }; })), 'negative: an intent that is only a mood is refused');
ok(/audible dimension/.test(detail((s) => { s.cuts[0].dialogueDelivery = { 1: 'with a held breath and a swallowed pause' }; })), 'negative: breath / body wording is not a voice direction (one audible dimension)');
const muted = detail((s) => { s.cuts[1].dialogueDelivery = { 2: 'low and measured, the pace unhurried, a short pause before ‘nothing’' }; });
ok(/low \/ soft \/ slow \/ calm with no purpose/.test(muted), 'negative: a default low / measured register with no purpose is refused');
ok(!/low \/ soft \/ slow \/ calm with no purpose/.test(detail((s) => { s.cuts[1].dialogueIntent = { 2: 'warns him with a quiet threat' }; s.cuts[1].dialogueDelivery = { 2: 'low and slow, a pause before ‘nothing’, the pitch settling like a verdict' }; })), 'a quiet register is accepted when the speech act needs it (a threat)');
ok(/every speaker is delivered in a quiet/.test(detail((s) => { s.cuts[0].dialogueIntent = { 1: 'warns her with a quiet threat' }; s.cuts[0].dialogueDelivery = { 1: 'soft and slow, then softer, a pause before ‘Who’' }; s.cuts[1].dialogueIntent = { 2: 'confides a quiet refusal' }; s.cuts[1].dialogueDelivery = { 2: 'soft and slow, a pause before ‘nothing’' }; })), 'negative: a multi-speaker segment that is all quiet / slow has no audible contrast');
ok(/does not say where the voice turns/.test(detail((s) => { s.cuts[0].dialogueDelivery = { 1: 'brisk and cocky with a hard punch on ‘signed’, loud and sharp' }; s.cuts[0].dialogueIntent = { 1: 'accuses her of signing the papers' }; })), 'negative: a two-sentence line must say where its voice turns');
ok(/body-strain vocabulary/.test(detail((s) => { s.cuts[0].performance[1].reaction = 'her jaw clamps and her nostrils flare as she frowns'; })), 'negative: jaw + nostril tics in one segment are refused');
ok(/tic repeats across cuts/.test(detail((s) => { s.cuts[0].performance[1].reaction = 'a frown as her jaw clamps'; s.cuts[1].performance[0].reaction = 'a frown as her jaw locks'; })), 'negative: the same tic in two cuts is refused');
ok(/names no readable expression/.test(detail((s) => { s.cuts[1].performance[0].reaction = 'her hands tighten on the table'; s.cuts[1].performance[0].response = 'she stays in her seat'; })), 'negative: a reaction with no readable expression is refused');
ok(failing(plan3).length === 0 && failIds((s) => { s.cuts[0].performance[1].reaction = 'a visible frown, one hand tightening on the table'; }).length === 0, 'a single non-tic gesture beside a readable frown passes');

/* ---------------- V3-3 older builders ---------------- */
const plan2 = structuredClone(plan3);
const g2 = gateReport(plan2, input2, { constraints: [] });
ok(g2.length === 25 && g2.some((g) => g.id === 'audio-consistency'), 'v2 still has its 25 gates');
const c2 = compilePlan(input2, author(seedPlan(input2)), { constraints: [] })[0].prompt;
ok(parseSections(c2).find((x) => x.title === 'PERFORMANCE').body === PERFORMANCE_LINES_V2.join('\n') && !c2.includes('Dramatic intent:'), 'a v2 job keeps PERFORMANCE A and ignores intent');
ok(parseSections(c2).find((x) => x.title === 'CAMERA').body === CAMERA_LINES.join('\n'), 'a v2 job keeps its CAMERA lines');
ok(!c2.split('\n').some((l) => /; voice /.test(l)), 'a v2 job writes the delivery alone on the Dialogue line');
const plan1 = author(seedPlan(input1));
ok(gateReport(plan1, input1, { constraints: [] }).length === 24, 'a legacy job still runs 24 gates');

if (failures.length) { console.error(`OMNI PROMPT V3 TEST FAILED — ${failures.length} of ${checks}:\n  ${failures.join('\n  ')}`); process.exit(1); }
console.log(`OMNI PROMPT V3 TEST PASSED — ${checks} assertions`);
