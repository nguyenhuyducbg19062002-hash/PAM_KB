#!/usr/bin/env node
// omni-prompt/2 regression test (same style as omni-smoke-test.mjs: deterministic rules only, never model behaviour).
// It proves the structure of the prompts and the future-only boundary. It does NOT prove that Google Flow accepts a prompt or renders it correctly.
//
//   P1 PERFORMANCE A is the only global performance block of a v2 job; per-character performance in TIMELINE is untouched
//   P2 unseen phone / off-screen voices: clear · indistinct · signal · unclassified (NEEDS CLARIFICATION)
//   P3 audio-consistency gate: contradictions that the prompt itself contains; text on a prop vs added subtitles; dialogue over several cuts
//   FUTURE-ONLY  a job without `promptBuilder` compiles exactly as before; finished trials (read-only) recompile byte for byte
//
//   node tools/omni-prompt-v2-test.mjs

import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { overlayRows } from './voice-overlay.mjs';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(TOOLS, '..', '..');
const SKILL = resolve(ROOT, 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const { adaptInput } = await imp('adapter.mjs');
const { compilePlan, speechUnits } = await imp('compiler.mjs');
const { gateFailures, gateReport } = await imp('gates.mjs');
const { claimedBeats, ownsBeats, seedPlan } = await imp('planner.mjs');
const { DEST, PERFORMANCE_LINES, PERFORMANCE_LINES_V2, dialogueParts, parseSections, stripDialogue } = await imp('protocol.mjs');
const { loadOffscreenAudio, loadPromptBuilder } = await imp('offscreen-audio.mjs');
const { expandBeats } = await imp('splitter.mjs');

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

/* ---------------- fixture: one scene per case ---------------- */
const DEL_A = 'low and measured, the pace unhurried and the breath held even, stressing ‘signed’ and letting the last word land quietly';
const DEL_B = 'quick and clipped, the volume raised, the pitch dropping on ‘nothing’ with a short breath before the last word';
const DEL_C = 'compressed and brisk through the phone, the volume steady, stressing ‘cleared’ and letting the pitch fall on ‘account’';
const LEO_LINE = 'You should have signed when I asked nicely.';
const RIA_LINE = 'I signed nothing.';
const PHONE_INDISTINCT = 'Ria, listen to me. Do not hang up.';
const PHONE_CLEAR = 'The funds cleared at nine. Check the account.';
const PHONE_SIGNAL = 'Pick up.';
const PHONE_UNCLASSIFIED = 'Where are you right now?';
const DEL_L = 'slow and measured, the pace unhurried and the breath held even, stressing ‘mine’ and letting the pitch fall on the last word';
const LONG_LINE = 'You think this ends tonight, but every door you walked through was already mine, and every friend you called was already mine too.';
const characters = [
  { id: 'CHAR-RIA', name: 'Ria Vale', aliases: ['Ria'], reference: 'refs/CHAR-RIA.png' },
  { id: 'CHAR-LEO', name: 'Leo Marsh', aliases: ['Leo'], reference: 'refs/CHAR-LEO.png' },
  { id: 'CHAR-VAL', name: 'Val Stone', aliases: ['Val'], reference: 'refs/CHAR-VAL.png' },
];
const audioIndistinct = { mode: 'indistinct', voice: 'male', basis: 'characters.md: Leo, he/him' };
const audioClear = { mode: 'clear', voice: 'female', basis: 'characters.md: Val, she/her' };
const audioSignal = { mode: 'signal' };
const scenesOf = () => [
  { id: 'S-CONFRONT', location: 'LOC-ROOM', time: 'NIGHT', beats: [{ action: 'Ria faces Leo across the desk.' }, { speaker: 'CHAR-LEO', line: LEO_LINE, delivery: DEL_A }, { speaker: 'CHAR-RIA', line: RIA_LINE, delivery: DEL_B }] },
  { id: 'S-INDISTINCT', location: 'LOC-ROOM', time: 'NIGHT', beats: [{ action: 'Ria sits at the desk with the phone against her ear.' }, { speaker: 'CHAR-LEO', line: PHONE_INDISTINCT, channel: 'on_phone', audio: audioIndistinct }, { action: 'Ria stares at the phone in her hand.' }] },
  { id: 'S-CLEAR', location: 'LOC-ROOM', time: 'NIGHT', beats: [{ action: 'Ria holds the phone to her ear.' }, { speaker: 'CHAR-VAL', line: PHONE_CLEAR, delivery: DEL_C, channel: 'on_phone', audio: audioClear }, { action: 'Ria nods once at the phone.' }] },
  { id: 'S-SIGNAL-ONLY', location: 'LOC-ROOM', time: 'NIGHT', beats: [{ action: 'The phone rings twice on the desk, then the line clicks dead.' }, { action: 'Ria lowers the phone.' }] },
  { id: 'S-SIGNAL-LINE', location: 'LOC-ROOM', time: 'NIGHT', beats: [{ action: 'Ria watches the phone ring on the desk.' }, { speaker: 'CHAR-LEO', line: PHONE_SIGNAL, channel: 'on_phone', audio: audioSignal }] },
  { id: 'S-PROP-TEXT', location: 'LOC-ROOM', time: 'NIGHT', beats: [{ action: 'Ria reads the handwritten note on the desk while Leo watches her.' }] },
  { id: 'S-LONG', location: 'LOC-ROOM', time: 'NIGHT', beats: [{ action: 'Leo circles the desk toward Ria.' }, { speaker: 'CHAR-LEO', line: LONG_LINE, delivery: DEL_L }] },
];
const unclassifiedScene = () => [{ id: 'S-UNCLASSIFIED', location: 'LOC-ROOM', time: 'NIGHT', beats: [{ action: 'Ria waits with the phone against her ear.' }, { speaker: 'CHAR-LEO', line: PHONE_UNCLASSIFIED, channel: 'off_screen' }] }];
const build = (v2, scenes = scenesOf()) => adaptInput({
  script: { title: 'v2 fixture', scenes: scenes.map((sc) => ({ ...sc, beats: v2 ? expandBeats(sc.beats).beats : expandBeats(sc.beats.map(({ audio, ...b }) => b)).beats })) },
  characters,
  locations: [{ id: 'LOC-ROOM', name: 'room', reference: 'refs/LOC-ROOM.png' }],
  props: [{ id: 'PROP-NOTE', name: 'handwritten note', reference: 'refs/PROP-NOTE.png' }],
  ...(v2 ? { promptBuilder: 'omni-prompt/2' } : {}),
});

/** deterministic, gate-clean creative stub (same idea as omni-smoke-test `fill`) */
function fill(plan, input) {
  for (const seg of plan.segments) {
    const scene = input.scenes.find((s) => s.id === seg.scene);
    const visible = new Set(seg.cuts.flatMap((c) => c.characters));
    for (const cut of seg.cuts) {
      if (!ownsBeats(cut)) continue;
      for (const b of claimedBeats(scene, cut) ?? []) {
        if (b.kind !== 'line' || b.incidental || b.voiceover) continue;
        if ((!b.channel || visible.has(b.speaker)) && !cut.characters.includes(b.speaker)) cut.characters.push(b.speaker);
      }
    }
    if (seg.scene === 'S-PROP-TEXT') seg.cuts[0].props = ['PROP-NOTE'];
    const cast = [...new Set(seg.cuts.flatMap((c) => c.characters))];
    seg.blocking = `In @${scene.location}, ${cast.map((id) => `@${id}`).join(' and ') || 'the desk'} stand${cast.length === 1 ? 's' : ''} near the desk.`;
    seg.startState = 'The room is quiet and lit by a single lamp before the moment begins.';
    seg.endState = 'The room has changed by exactly one beat, the lamp lit on the desk.';
    seg.soundscape = 'Low room tone and the faint hum of the building.';
    seg.music = '';
    seg.voiceAcoustics = speechUnits(input, seg).some((u) => u.kind === 'line' && u.dest === DEST.OMNI) ? 'The voices sit close and dry in the quiet room, intimate rather than projected, with the last words falling under the room tone' : '';
    for (const cut of seg.cuts) {
      Object.assign(cut, { size: 'medium', camera: 'static', stability: 'stable', lens: '35mm', cameraPosition: 'at eye level across the room', composition: 'the desk at the centre of the frame', eyeline: 'toward the desk', focus: 'on the desk' });
      cut.action = `${cut.characters.map((id) => `@${id}`).join(' and ') || 'The room'} takes in the moment, hands moving on the desk.`;
      cut.performance = cut.characters.map((who) => ({ who, stimulus: 'the words land', reaction: 'breath catches and the jaw tightens', shift: 'surprise turns to resolve', response: 'eyes lift to meet the other person' }));
      cut.dialogueDelivery = {};
    }
  }
  return plan;
}
const input2 = build(true);
const input1 = build(false);
const inputD = build(true, unclassifiedScene());
const plan2 = fill(seedPlan(input2), input2);
const plan1 = fill(seedPlan(input1), input1);
const planD = fill(seedPlan(inputD), inputD);
const idx = (id) => plan2.segments.findIndex((s) => s.scene === id);
const compiled2 = compilePlan(input2, plan2, { constraints: [] });
const compiled1 = compilePlan(input1, plan1, { constraints: [] });
const promptOf = (c, scene, plan = plan2) => c[plan.segments.findIndex((s) => s.scene === scene)].prompt;
const secOf = (prompt, title) => parseSections(prompt).find((x) => x.title === title)?.body ?? '';
const gatesOf = (plan, inp) => gateReport(plan, inp, { constraints: [] });
const failingOf = (plan, inp) => gateFailures(gatesOf(plan, inp));
const SEG = (scene) => plan2.segments[idx(scene)];
const mutate = (scene, fn, inp = input2, pl = plan2) => { const p = structuredClone(pl); fn(p.segments[p.segments.findIndex((s) => s.scene === scene)]); return failingOf(p, inp).map((g) => g.id); };

/* ---------------- builder pin ---------------- */
ok(input2.promptBuilder === 'omni-prompt/2' && !('promptBuilder' in input1), 'the builder version is pinned in the input: v2 carries the field, a job built without the opt-in carries none (legacy)');
let threw = '';
try { adaptInput({ script: { scenes: [{ location: 'LOC-ROOM', beats: [{ action: 'x' }] }] }, characters, locations: [{ id: 'LOC-ROOM', name: 'room' }], promptBuilder: 'omni-prompt/9' }); } catch (e) { threw = e.message; }
ok(/promptBuilder/.test(threw), 'negative: an unknown builder version is refused');
const gates2 = gatesOf(plan2, input2);
ok(gates2.length === 25 && gates2.some((g) => g.id === 'audio-consistency') && gatesOf(plan1, input1).length === 24, 'v2 adds exactly one gate (audio-consistency, 25); a legacy job still runs its 24 gates');

/* ---------------- P1 PERFORMANCE ---------------- */
const conf2 = promptOf(compiled2, 'S-CONFRONT');
const conf1 = promptOf(compiled1, 'S-CONFRONT', plan1);
ok(secOf(conf2, 'PERFORMANCE') === PERFORMANCE_LINES_V2.join('\n') && PERFORMANCE_LINES_V2.length === 1, 'P1: a v2 prompt carries PERFORMANCE A as its single global performance paragraph');
ok(secOf(conf2, 'PERFORMANCE').startsWith('Heightened, natural live-action micro-drama acting with clear, character-specific emotions.') && secOf(conf2, 'PERFORMANCE').endsWith('without comedy, parody or excessive mugging.'), 'P1: PERFORMANCE A text starts and ends exactly as tested');
for (const must of ['eyes, jaw, breath, posture, gesture, distance, hesitation and reaction timing', 'purposeful blocking, eye contact, deliberate pauses and contrasting reactions', 'measured delivery and intentional gestures appropriate to this scene', 'register physically before a character regains composure', 'do not introduce new physical actions, speeches, confrontations or story beats']) ok(secOf(conf2, 'PERFORMANCE').includes(must), `P1: PERFORMANCE A keeps "${must.slice(0, 40)}…"`);
ok(!/humiliat|manipulat|enjoyment of the victim|smug satisfaction|intimidation|actively aggravating/i.test(secOf(conf2, 'PERFORMANCE')), 'P1: no global instruction to escalate cruelty, threat or pleasure at suffering');
ok(/Performance:\n- @CHAR-LEO — stimulus: the words land; visible reaction: breath catches and the jaw tightens/.test(conf2) && /Performance:\n- @CHAR-RIA/.test(conf2), 'P1: the per-character performance stays in TIMELINE (intensity not flattened to neutral)');
ok(secOf(conf1, 'PERFORMANCE') === PERFORMANCE_LINES.join('\n'), 'P1: the legacy block is unchanged for a job without the opt-in');
// the patch changes only what it says: every other section of the same plan compiles identically
const sameOther = (a, b, titles) => titles.every((t) => secOf(a, t) === secOf(b, t));
for (const sc of ['S-CONFRONT', 'S-PROP-TEXT', 'S-LONG']) ok(sameOther(promptOf(compiled2, sc), promptOf(compiled1, sc, plan1), ['GENERATION GOAL', 'REFERENCE BINDING', 'SCENE STATE', 'TIMELINE', 'CAMERA', 'VISUAL']), `${sc}: goal, bindings, scene state, TIMELINE (shots, lens, cuts, dialogue), camera and visual are identical between v1 and v2`);
ok(secOf(conf2, 'AUDIO').split('\n').join('|') === secOf(conf1, 'AUDIO').split('\n').map((l) => (l === 'No extra dialogue beyond explicitly specified spoken dialogue.' ? 'No additional spoken dialogue beyond the explicitly specified dialogue.' : l)).join('|'), 'ordinary on-screen dialogue and no unseen voice: AUDIO differs from v1 only by the dialogue-limit sentence');

/* ---------------- P2 off-screen voice ---------------- */
// CASE B — indistinct male voice through the phone
const ind = promptOf(compiled2, 'S-INDISTINCT');
const CUE_B = 'A male voice is clearly audible through the phone speaker, speaking naturally with the slightly compressed sound of a phone call. His exact words are indistinct. No additional intelligible dialogue.';
ok(secOf(ind, 'AUDIO').split('\n').includes(CUE_B), 'CASE B: AUDIO carries the tested wording for an audible male phone voice with indistinct words');
ok(!secOf(ind, 'AUDIO').includes('No generated dialogue.') && !ind.includes(PHONE_INDISTINCT) && !/Do not hang up/.test(ind), 'CASE B: no "No generated dialogue." contradiction and none of the words is invented or leaked');
ok(ind.split('\n').includes('Do not show, depict or invent a person on screen for an off-screen voice cue.') && !ind.includes('@CHAR-LEO') && !ind.includes('Leo'), 'CASE B: no person is added on screen and the speaker is not named');
ok(/Performance:\n- @CHAR-RIA/.test(ind), 'CASE B: the listening character keeps a performance entry');
ok(failingOf(plan2, input2).length === 0, `CASE A/B/C fixture: all 25 gates pass (${failingOf(plan2, input2).map((g) => `${g.id}: ${g.detail}`).join(' | ')})`);
const rows2 = overlayRows(input2, plan2);
ok(rows2.some((r) => r.text === PHONE_INDISTINCT) && rows2.some((r) => r.text === PHONE_SIGNAL), 'CASE B/C: words of an indistinct or signal line stay in the external overlay');
const fem = structuredClone(input2); fem.scenes.find((s) => s.id === 'S-INDISTINCT').beats[1].audio = { mode: 'indistinct', voice: 'female', basis: 'test' };
ok(secOf(compiled2.length ? compilePlan(fem, plan2, { constraints: [] })[idx('S-INDISTINCT')].prompt : '', 'AUDIO').split('\n').includes(CUE_B.replace('A male voice', 'A female voice').replace('His exact', 'Her exact')), 'CASE B: the voice gender follows the story declaration (female declared → female cue), never a male default');
const unspec = structuredClone(input2); unspec.scenes.find((s) => s.id === 'S-INDISTINCT').beats[1].audio = { mode: 'indistinct', voice: 'unspecified', basis: 'test' };
ok(secOf(compilePlan(unspec, plan2, { constraints: [] })[idx('S-INDISTINCT')].prompt, 'AUDIO').includes('A voice is clearly audible through the phone speaker'), 'CASE B: an unspecified voice is not forced to a gender');
// CASE A — clear dialogue through the phone
const clr = promptOf(compiled2, 'S-CLEAR');
ok(clr.includes(`- The female voice through the phone speaker, ${DEL_C}: "${PHONE_CLEAR}"`), 'CASE A: the specified line stays verbatim in TIMELINE, spoken by the unseen phone voice with its delivery');
ok(secOf(clr, 'AUDIO').split('\n').includes('The female voice through the phone speaker has the slightly compressed sound of a phone call, and every word is clearly intelligible.') && !secOf(clr, 'AUDIO').includes('No generated dialogue.') && !/exact words are indistinct/.test(clr), 'CASE A: AUDIO keeps the phone treatment, never turns the line into indistinct speech, no "No generated dialogue."');
ok(secOf(clr, 'AUDIO').includes('No additional spoken dialogue beyond the explicitly specified dialogue.'), 'CASE A: the only dialogue limit is "no additional dialogue beyond the specified one"');
ok(!rows2.some((r) => r.text === PHONE_CLEAR) && speechUnits(input2, SEG('S-CLEAR')).find((u) => u.heard)?.dest === DEST.OMNI, 'CASE A: a clear line is not exported to the overlay (one destination)');
ok(clr.includes('Do not show, depict or invent a person on screen for an off-screen voice cue.') && !clr.includes('@CHAR-VAL'), 'CASE A: the speaker has no face, tag or reference in the prompt');
ok(/@CHAR-RIA does not speak\. Do not lip-sync or silently mouth words\./.test(clr), 'CASE A: the visible listener does not lip-sync the unseen voice');
// CASE C — signal only
const sigOnly = promptOf(compiled2, 'S-SIGNAL-ONLY');
ok(secOf(sigOnly, 'AUDIO').includes('No generated dialogue.') && !/voice is clearly audible/.test(sigOnly) && !sigOnly.includes('Do not show, depict or invent a person on screen'), 'CASE C: a scene with only phone signal sounds invents no voice and no off-screen person');
const sigLine = promptOf(compiled2, 'S-SIGNAL-LINE');
ok(secOf(sigLine, 'AUDIO').split('\n').includes('No human voice comes from the phone or the off-screen source, only the signal sounds written in the scene.') && !sigLine.includes(PHONE_SIGNAL) && !secOf(sigLine, 'AUDIO').includes('No generated dialogue.'), 'CASE C: a declared signal-only line yields only the signal cue and keeps its words out of the prompt');
// CASE D — unclassified
const unclD = failingOf(planD, inputD);
const uncl = unclD.find((g) => g.id === 'audio-consistency');
const promptD = compilePlan(inputD, planD, { constraints: [] })[0].prompt;
ok(uncl && /NEEDS CLARIFICATION: S-UNCLASSIFIED#2/.test(uncl.detail), 'CASE D: an unseen voice with no declaration is reported NEEDS CLARIFICATION by the gate');
ok(!promptD.includes('indistinct') && !promptD.includes('Where are you'), 'CASE D: the compiler does not silently pick indistinct speech for an unclassified voice');
ok(unclD.length === 1 && unclD[0].id === 'audio-consistency', 'CASE D: it is the only failure of that fixture (every other gate passes)');

/* ---------------- P3 consistency ---------------- */
const VOICE_TEXT = 'A voice spills out of the phone speaker and @CHAR-RIA flinches as it reaches her.';
ok(mutate('S-SIGNAL-LINE', (s) => { s.cuts[0].action = `${VOICE_TEXT}`; }).includes('audio-consistency'), 'P3: plan text that has a voice spill out of the phone while the line is declared signal-only is caught');
ok(!mutate('S-INDISTINCT', (s) => { s.cuts[0].action = VOICE_TEXT; }).includes('audio-consistency'), 'P3: the same plan text is consistent when the voice is declared audible');
ok(mutate('S-SIGNAL-ONLY', (s) => { s.cuts[0].action = VOICE_TEXT; }).includes('audio-consistency'), 'P3: a voice spilling out of the phone in a segment with no declared voice at all is caught');
ok(!mutate('S-PROP-TEXT', (s) => { s.cuts[0].action = '@CHAR-RIA reads the handwritten note on the desk while @CHAR-LEO watches her; the note shows a short line of block capitals.'; }).length, 'P3: describing text that is physically on a prop is allowed');
ok(mutate('S-PROP-TEXT', (s) => { s.cuts[0].action = '@CHAR-RIA reads the note while subtitles appear at the bottom of the frame.'; }).includes('audio-consistency'), 'P3: asking for subtitles is caught');
const consProp = secOf(promptOf(compiled2, 'S-PROP-TEXT'), 'CONSTRAINTS').split('\n');
ok(consProp.includes('Do not add subtitles, captions or overlaid text.') && consProp.includes('Text that is physically part of a prop, phone screen, sign or document in the scene may appear as the scene requires.') && !consProp.includes('Do not add subtitles, captions or on-screen text.'), 'P3: v2 forbids ADDED text but no longer blankets text that is part of a prop / screen / sign');
ok(secOf(promptOf(compiled1, 'S-PROP-TEXT', plan1), 'CONSTRAINTS').split('\n').includes('Do not add subtitles, captions or on-screen text.'), 'P3: the legacy constraint is unchanged for a legacy job');
// dialogue that continues over several cuts: spoken once, carried across the cut
const lng = SEG('S-LONG');
ok(lng.cuts.length >= 2 && lng.cuts.slice(1).some((c) => c.continues), 'fixture: the long line runs over several cuts');
const lngP = promptOf(compiled2, 'S-LONG');
ok(lngP.split('\n').filter((l) => dialogueParts(l)).length === 1 && /Dialogue span: this line is spoken once and runs unbroken across this shot/.test(lngP) && /Dialogue continuation: @CHAR-LEO keeps speaking the same unbroken line/.test(lngP), 'P3: a line over several cuts is written once with a span and a continuation instruction (no restart, no repeat)');
{
  const tampered = new Map([[SEG('S-LONG').id, lngP.replace(/Dialogue continuation: [^\n]*\n/, 'Dialogue: none\n')]]);
  ok(gateFailures(gateReport(plan2, input2, { constraints: [], prompts: tampered })).some((g) => g.id === 'audio-consistency' && /continuation/.test(g.detail)), 'P3: a cut that loses its continuation instruction is caught');
  const clearTampered = new Map([[SEG('S-CLEAR').id, clr.replace(`: "${PHONE_CLEAR}"`, ': "Some other words."')]]);
  ok(gateFailures(gateReport(plan2, input2, { constraints: [], prompts: clearTampered })).some((g) => g.id === 'dialogue-verbatim'), 'P3: changed words of a clear line are caught by the verbatim gate');
  const turnedIndistinct = new Map([[SEG('S-CLEAR').id, clr.replace('every word is clearly intelligible.', 'every word is clearly intelligible.\nA female voice is clearly audible through the phone speaker. Her exact words are indistinct.')]]);
  ok(gateFailures(gateReport(plan2, input2, { constraints: [], prompts: turnedIndistinct })).some((g) => g.id === 'audio-consistency'), 'P3: a clear line turned into indistinct speech in AUDIO is caught');
  const noGen = new Map([[SEG('S-INDISTINCT').id, ind.replace(CUE_B, 'No generated dialogue.')]]);
  ok(gateFailures(gateReport(plan2, input2, { constraints: [], prompts: noGen })).some((g) => g.id === 'audio-consistency'), 'P3: "No generated dialogue." beside a declared voice is caught');
}

/* ---------------- the two P3 patterns: what they catch and what they leave alone ---------------- */
{
  const { VOICE_IMPLIED_RE, ADDED_TEXT_ASK_RE } = await imp('protocol.mjs');
  for (const t of ['A voice spills out of the phone speaker and she flinches.', 'The voice carries on from the phone while she sinks against the wall.', 'the voice on the line carrying on', 'the familiar voice spilling out of the phone', 'a soft voice from the speaker', 'the caller\'s voice fills the van']) ok(VOICE_IMPLIED_RE.test(t), `pattern catches: "${t}"`);
  for (const t of ['A vast low roar of voices, chairs scraping, shutters and a distant ringing phone', 'She holds the phone in her lap while he speaks across the table.', 'the phone in the lower third of the frame', 'the last of the voice settling over her', 'The phone rings twice, then the line clicks dead.']) ok(!VOICE_IMPLIED_RE.test(t), `pattern leaves alone: "${t}"`);
  for (const t of ['subtitles appear at the bottom', 'a caption under the picture', 'a lower third graphic with the name', 'a text overlay']) ok(ADDED_TEXT_ASK_RE.test(t), `added-text pattern catches: "${t}"`);
  for (const t of ['the phone in the lower third of the frame', 'the screen shows the caller name in capitals', 'a handwritten note reads a short line', 'a street sign above the door']) ok(!ADDED_TEXT_ASK_RE.test(t), `added-text pattern leaves alone (text on a prop / screen / sign, frame position): "${t}"`);
}

/* ---------------- source loaders ---------------- */
{
  const tmp = mkdtempSync(join(tmpdir(), 'omni-v2-'));
  try {
    const scenes = [{ key: 'T-1', beats: [{ kind: 'action', text: 'Ria listens.' }, { kind: 'line', speaker: 'CHAR-LEO', text: 'Stay on the line, Ria.', voiceover: false }, { kind: 'line', speaker: 'CHAR-RIA', text: 'I am here.', voiceover: false }] }];
    const channelOf = (s, b) => (b.speaker === 'CHAR-LEO' ? 'on_phone' : null);
    const f = join(tmp, 'offscreen-audio.json');
    writeFileSync(f, JSON.stringify({ speakers: { 'CHAR-LEO': { voice: 'male', basis: 'characters.md' } }, lines: [{ scene: 'T-1', beat: 2, mode: 'indistinct', evidence: [{ beat: 2, quote: 'Stay on the line' }] }] }));
    const m = loadOffscreenAudio(scenes, channelOf, f);
    ok(m.get('T-1#2')?.voice === 'male' && m.get('T-1#2')?.mode === 'indistinct', 'loader: a per-speaker voice fills the line declaration');
    const bad = (doc, re, msg) => { writeFileSync(f, JSON.stringify(doc)); let e = ''; try { loadOffscreenAudio(scenes, channelOf, f); } catch (x) { e = x.message; } ok(re.test(e), msg); };
    bad({ lines: [{ scene: 'T-1', beat: 3, mode: 'indistinct', voice: 'male', basis: 'x' }] }, /only a phone/, 'loader negative: an on-screen line cannot carry an audio declaration');
    bad({ lines: [{ scene: 'T-1', beat: 2, mode: 'indistinct', basis: 'x' }] }, /audio\.voice/, 'loader negative: no voice kind is ever defaulted');
    bad({ lines: [{ scene: 'T-1', beat: 2, mode: 'whisper', voice: 'male', basis: 'x' }] }, /audio\.mode/, 'loader negative: unknown mode refused');
    bad({ lines: [{ scene: 'T-1', beat: 2, mode: 'signal', evidence: [{ beat: 2, quote: 'not in the source' }] }] }, /evidence/, 'loader negative: evidence must be verbatim source text');
    writeFileSync(join(tmp, 'prompt-builder.json'), JSON.stringify({ promptBuilder: 'omni-prompt/2' }));
    ok(loadPromptBuilder(join(tmp, 'prompt-builder.json')) === 'omni-prompt/2' && loadPromptBuilder(join(tmp, 'absent.json')) === undefined, 'loader: the opt-in file pins v2; no file means legacy');
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

/* ---------------- FUTURE-ONLY: finished trials recompile byte for byte (read-only) ---------------- */
const finished = [['Idea002', join(ROOT, 'production-trial-idea002', 'video-full')], ['Elena', join(ROOT, 'production-trial', 'video-full')]];
for (const [name, dir] of finished) {
  if (!existsSync(join(dir, 'plan.json')) || !existsSync(join(dir, 'input.json'))) { console.log(`(skipped: no finished ${name} trial at ${dir})`); continue; }
  const plan = JSON.parse(readFileSync(join(dir, 'plan.json'), 'utf8'));
  const inp = JSON.parse(readFileSync(join(dir, 'input.json'), 'utf8'));
  ok(!('promptBuilder' in inp), `${name}: the finished input carries no promptBuilder (legacy)`);
  let same = 0;
  plan.segments.forEach((seg, i) => {
    const f = join(dir, String(i + 1).padStart(3, '0'), 'prompt.txt');
    if (existsSync(f) && readFileSync(f, 'utf8') === `${compilePlan(inp, { segments: [seg] }, { constraints: [] })[0].prompt}\n`) same += 1;
  });
  ok(same === plan.segments.length, `${name}: ${same}/${plan.segments.length} stored prompts recompile byte for byte with the patched code`);
  const g = gateReport(plan, inp, { constraints: [] });
  ok(g.length === 24 && gateFailures(g).length === 0, `${name}: the legacy job still runs its 24 gates and passes them`);
}

if (process.env.SHOW_PROMPTS) for (const sc of process.env.SHOW_PROMPTS.split(',')) console.log(`\n=== ${sc} ===\n${promptOf(compiled2, sc)}\n`);
if (failures.length) {
  console.log(`OMNI PROMPT V2 TEST FAILED — ${failures.length} of ${checks} assertions\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log(`OMNI PROMPT V2 TEST PASSED — ${checks} assertions (${plan2.segments.length} v2 segments, ${rows2.length} overlay rows)`);
