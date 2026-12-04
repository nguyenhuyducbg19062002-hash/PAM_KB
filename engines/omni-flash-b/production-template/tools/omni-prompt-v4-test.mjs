#!/usr/bin/env node
// omni-prompt/4 regression test (same style as omni-prompt-v3-test.mjs: deterministic rules only, never model behaviour; in memory, writes nothing).
// It proves the global wording, the gates of revision 2 of the performance direction contract (references/performance-direction.md) and the boundary with
// omni-prompt/3, which must stay exactly as it was. It does NOT prove that Google Flow renders the acting; the owner's render decides that.
//
//   V4-1 the prompt: PERFORMANCE / AUDIO carry the v4 text (no "fast connected phrases", no default register); the dialogue line format is unchanged
//   V4-2 the gates accept a reasoned quiet voice, a loud voice and a plain level voice, and refuse an unreasoned quiet register and two speakers with one sound
//   V4-3 v3 is untouched: the same plan is refused under the v3 pin, the v3 prompt still carries the v3 text
//
//   node tools/omni-prompt-v4-test.mjs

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
const { PERFORMANCE_LINES_V3, PERFORMANCE_LINES_V4, V3_SPOKEN_LINES, V4_SPOKEN_LINES, isV3, isV4, parseSections, registerSig } = await imp('protocol.mjs');

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

const LINE_A = 'You signed it. Who benefits from that signature?';
const LINE_B = 'I signed nothing.';
const characters = [
  { id: 'CHAR-RIA', name: 'Ria Vale', aliases: ['Ria'], reference: 'refs/CHAR-RIA.png', voice: 'fast and exact when she has facts', pressure: 'condescension dressed as care', countered: 'reframes as concern', falls: 'loses face when corrected in public' },
  { id: 'CHAR-LEO', name: 'Leo Marsh', aliases: ['Leo'], reference: 'refs/CHAR-LEO.png', voice: 'low, short, blunt' },
];
const scenes = () => [{ id: 'S-HEARING', location: 'LOC-ROOM', time: 'DAY', beats: [{ speaker: 'CHAR-LEO', line: LINE_A }, { speaker: 'CHAR-RIA', line: LINE_B }] }];
const build = (promptBuilder) => adaptInput({
  script: { title: 'v4 fixture', scenes: scenes() },
  characters,
  locations: [{ id: 'LOC-ROOM', name: 'room', reference: 'refs/LOC-ROOM.png' }],
  props: [],
  ...(promptBuilder ? { promptBuilder } : {}),
});

// The dominating speaker is scornful, fast and loud; the person on the receiving end is confused, low and flat, rising on the word: a quiet voice WITH a function.
const GOOD = {
  intent: '@CHAR-LEO is using the signature to humiliate her in front of the room',
  voiceAcoustics: 'A dry boardroom acoustic: raised voices stay clear and punchy at table distance.',
  cuts: [
    { dialogueIntent: { 1: 'taunts her about the signature, then presses her to name who benefits' }, dialogueDelivery: { 1: 'scornful and smug, fast and flowing, hard hit on ‘signed’; then louder and commanding on ‘Who’' },
      action: '@CHAR-LEO presses across the table with his eyes on @CHAR-RIA, a smug half-smile as he waits for the room to side with him.',
      performance: [{ who: 'CHAR-LEO', stimulus: 'her silence', reaction: 'his eyes narrow in a smug, contemptuous half-smile', shift: 'mock patience turns into a public taunt', response: 'he looks along the table to make the room share it' }, { who: 'CHAR-RIA', stimulus: 'the accusation', reaction: 'she looks up bewildered, brows drawn together, eyes on him', shift: 'shock turns into confusion', response: 'she holds his stare' }] },
    { dialogueIntent: { 2: 'stammers a confused denial' }, dialogueDelivery: { 2: 'confused and defensive, one beat of hesitation before speaking, low and flat, pitch rising on ‘nothing’' },
      action: '@CHAR-RIA answers after a beat with a bewildered frown, eyes on @CHAR-LEO.',
      performance: [{ who: 'CHAR-RIA', stimulus: 'the accusation hanging in the room', reaction: 'she answers with a puzzled frown, eyes on him', shift: 'confusion turns into worry', response: 'she does not look away' }] },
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
const input4 = build('omni-prompt/4');
const input3 = build('omni-prompt/3');
const plan4 = author(seedPlan(input4));
const plan3 = author(seedPlan(input3));
const failing = (plan, inp) => gateFailures(gateReport(plan, inp, { constraints: [] }));
const detail = (mut, base = plan4, inp = input4) => { const p = structuredClone(base); mut(p.segments[0]); return failing(p, inp).map((g) => g.detail).join(' | '); };

/* ---------------- pin ---------------- */
ok(input4.promptBuilder === 'omni-prompt/4' && isV4(input4) && isV3(input4) && !isV4(input3), 'the builder is pinned; v4 is a superset of v3, v3 is not v4');
ok(gateReport(plan4, input4, { constraints: [] }).length === 25, 'v4 keeps the 25 gates (no gate added)');
ok(failing(plan4, input4).length === 0, `the authored v4 plan (reasoned quiet answer, loud dominant speaker) passes every gate: ${failing(plan4, input4).map((g) => `${g.id}: ${g.detail}`).join(' | ')}`);

/* ---------------- V4-1 the prompt ---------------- */
const compiled = compilePlan(input4, plan4, { constraints: [] })[0].prompt;
const sec = (t) => parseSections(compiled).find((x) => x.title === t)?.body ?? '';
ok(sec('PERFORMANCE') === PERFORMANCE_LINES_V4.join('\n') && sec('PERFORMANCE') !== PERFORMANCE_LINES_V3.join('\n'), 'the global PERFORMANCE block is the v4 text');
ok(!/fast connected phrases|short decisive pauses|rebuttals are forceful/i.test(sec('PERFORMANCE')) && /no single register is the default/.test(sec('PERFORMANCE')), 'the v3 fast / forceful defaults are gone and no register is the default');
ok(V4_SPOKEN_LINES.every((l) => sec('AUDIO').split('\n').includes(l)) && !sec('AUDIO').includes(V3_SPOKEN_LINES[0]), 'AUDIO carries the v4 voice lines, not the v3 ones');
const dlg = compiled.split('\n').filter((l) => l.startsWith('- @CHAR-'));
ok(dlg.some((l) => l.startsWith('- @CHAR-RIA, stammers a confused denial; voice confused and defensive, one beat of hesitation before speaking, low and flat, pitch rising on ‘nothing’: "')), 'the dialogue line keeps the `<speech act>; voice <direction>` format');
ok(sec('SCENE STATE').includes('Dramatic intent: '), 'SCENE STATE still states the intent once');

/* ---------------- V4-2 gates ---------------- */
ok(detail((s) => { s.cuts[1].dialogueIntent = { 2: 'rebuts him' }; s.cuts[1].dialogueDelivery = { 2: 'low and measured, the pace unhurried, a short pause before ‘nothing’' }; }).includes('no purpose that needs it'), 'negative: a low / measured register with no stated function is refused');
ok(!/no purpose that needs it/.test(detail((s) => { s.cuts[1].dialogueIntent = { 2: 'rebuts him' }; s.cuts[1].dialogueDelivery = { 2: 'low and slow so that he has to lean in, a short pause before ‘nothing’' }; })), 'a quiet register with a purpose clause passes');
ok(/same sound/.test(detail((s) => { s.cuts[1].dialogueIntent = { 2: 'rebuts him' }; s.cuts[1].dialogueDelivery = { 2: 'loud, fast and flowing, hard hit on ‘nothing’' }; })), 'negative: two speakers in a row with the same loud / fast / hard sound are refused');
ok(failing((() => { const p = structuredClone(plan4); p.segments[0].cuts[1].dialogueIntent = { 2: 'answers flatly' }; return p; })(), input4).length > 0 && /names no speech act/.test(detail((s) => { s.cuts[1].dialogueIntent = { 2: 'a very quiet moment' }; })), 'negative: a mood is still not a speech act');
ok(!/audible dimension/.test(detail((s) => { s.cuts[1].dialogueIntent = { 2: 'asks in confusion' }; s.cuts[1].dialogueDelivery = { 2: 'moderate and level, light rise on the last word, no push' }; })), 'a plain level voice (volume + pitch) is two audible dimensions in v4');
ok(registerSig('low and flat, pitch rising').key !== registerSig('loud, forceful and firm, hard attack').key, 'registerSig tells a low flat voice from a loud forceful one');

/* ---------------- V4-3 v3 untouched ---------------- */
ok(/no purpose that needs it|names no speech act/.test(detail(() => {}, plan3, input3)), 'under the v3 pin the same reasoned-quiet plan is still refused exactly as before (v3 is frozen)');
const compiled3 = compilePlan(input3, author(seedPlan(input3), {
  ...GOOD,
  cuts: [GOOD.cuts[0], { ...GOOD.cuts[1], dialogueIntent: { 2: 'refuses the accusation outright and defies him' }, dialogueDelivery: { 2: 'loud, firm and defiant, a single punched refusal, the attack hard on ‘nothing’' } }],
}), { constraints: [] })[0].prompt;
const sec3 = (t) => parseSections(compiled3).find((x) => x.title === t)?.body ?? '';
ok(sec3('PERFORMANCE') === PERFORMANCE_LINES_V3.join('\n') && V3_SPOKEN_LINES.every((l) => sec3('AUDIO').split('\n').includes(l)), 'a v3 job still compiles the v3 PERFORMANCE and AUDIO text');

/* ---------------- V4-4 faces (references/performance-direction.md, "Faces"): strong, caused, not strained ---------------- */
const facePerf = (s) => s.cuts[1].performance[0];
const FACE_FLAGS = /changes the strength of the expression|changes expression|wide and narrowed|body-strain|tic repeats/;
ok(PERFORMANCE_LINES_V4.some((l) => /one natural, readable expression that comes from what is said, done, learned or realised in the scene/.test(l) && /directed at the person, object or event it answers when there is one/.test(l)) && PERFORMANCE_LINES_V4.some((l) => /or the character realises something/.test(l)) && PERFORMANCE_LINES_V4.some((l) => /holds for as long as the situation holds/.test(l)), 'v4 PERFORMANCE states the face as an expression with a cause and a hold rule');
ok(!/twitching|clenched jaw|lip trembling|held breath|subtle|restrained|minimal|controlled/i.test(PERFORMANCE_LINES_V4.join(' ').replace(/A quiet, slow or calm delivery[^.]*\./, '')), 'v4 PERFORMANCE has no list of forbidden tics and no subtle / restrained / minimal / controlled wording');
ok(PERFORMANCE_LINES_V3.some((l) => /clenched jaw/.test(l)) && PERFORMANCE_LINES_V3.some((l) => /readable frowns, narrowed eyes/.test(l)), 'v3 text is untouched (still lists the tics and the frowns)');
ok(!FACE_FLAGS.test(detail(() => {})), 'the authored plan (a frown held across two cuts) raises none of the face flags');
// strong expressions with a cause are not refused: a narrowed, glaring, smug face in one cut
ok(!FACE_FLAGS.test(detail((s) => { s.cuts[0].performance[0].reaction = 'his eyes narrow, brows lowered into a hard glare, a smug half-smile pulling at one side of his mouth'; })), 'a strong multi-part expression (eyes + brow + mouth + gaze) is one expression and is accepted');
ok(!FACE_FLAGS.test(detail((s) => { s.cuts[0].performance[1].reaction = 'her brows pull together in an angry frown and she gives him a disgusted, offended look, eyes locked on him'; })), 'frown + disgust + gaze in one reaction is accepted');
// negatives
ok(/body-strain vocabulary \((teeth, breathing|breathing, teeth)\)/.test(detail((s) => { s.cuts[0].performance[0].reaction = 'his eyes narrow in a smug half-smile, teeth gritted'; s.cuts[1].performance[0].response = 'she answers in ragged, heavy breathing'; })), 'negative: gritted teeth and ragged breathing (v4 vocabulary) together are refused as tics');
ok(!/body-strain/.test(detail((s) => { s.cuts[0].performance[0].reaction = 'his eyes narrow in a smug half-smile, teeth gritted'; s.cuts[1].performance[0].response = 'she answers in ragged, heavy breathing'; }, plan3, input3)), 'under the v3 pin the same wording is not counted (v3 vocabulary frozen)');
ok(/changes the strength of the expression/.test(detail((s) => { s.cuts[1].performance[0].stimulus = ''; s.cuts[1].performance[0].reaction = 'her frown deepens, eyes on him'; })), 'negative: "the frown deepens" with no stimulus is refused');
ok(!/changes the strength of the expression/.test(detail((s) => { s.cuts[1].performance[0].stimulus = 'he repeats the charge, louder'; s.cuts[1].performance[0].reaction = 'her frown deepens, eyes on him'; })), 'the same escalation with a new stimulus is accepted');
ok(!/changes the strength of the expression/.test(detail((s) => { s.cuts[1].performance[0].stimulus = ''; s.cuts[1].performance[0].reaction = 'her frown deepens, eyes on him'; }, plan3, input3)), 'under the v3 pin the escalation check does not exist');
// holding the same expression across cuts is valid and needs no new stimulus (the situation did not change)
ok(!FACE_FLAGS.test(detail((s) => { facePerf(s).stimulus = 'the accusation'; delete facePerf(s).shift; facePerf(s).reaction = 'she keeps the same angry frown, eyes narrowed on him'; facePerf(s).response = 'she does not look away'; s.cuts[0].performance[1].stimulus = 'the accusation'; s.cuts[0].performance[1].reaction = 'she frowns at him, eyes narrowed'; })), 'the same frown held in the next cut with the same stimulus and no shift is accepted (holding a state is valid)');
ok(/changes the strength of the expression/.test(detail((s) => { facePerf(s).stimulus = ''; facePerf(s).reaction = 'the smile on her face fades, eyes on him'; })), 'negative: an expression that fades with no stimulus is refused (lowering needs a cause too)');
ok(!/changes the strength of the expression/.test(detail((s) => { facePerf(s).stimulus = 'he drops the charge'; facePerf(s).reaction = 'the smile on her face fades, eyes on him'; })), 'a lowered expression with a stimulus is accepted');
ok(/changes expression 4 times/.test(detail((s) => { s.cuts[0].performance[0].reaction = 'smug, then wary, then pale, then furious, eyes on her'; })), 'negative: a chain of four expression changes inside one cut is refused');
ok(/wide and narrowed eyes/.test(detail((s) => { s.cuts[0].performance[0].reaction = 'his eyes go wide and narrowed on her in a smug stare'; })), 'negative: wide and narrowed eyes in one expression are refused');
ok(!/wide and narrowed/.test(detail((s) => { s.cuts[0].performance[0].reaction = 'his eyes go wide, then narrow into a smug stare'; })), 'wide eyes turning to narrowed eyes across an explicit change are accepted');

if (failures.length) { console.error(`OMNI PROMPT V4 TEST FAILED — ${failures.length} of ${checks}:\n  ${failures.join('\n  ')}`); process.exit(1); }
console.log(`OMNI PROMPT V4 TEST PASSED — ${checks} assertions`);
