#!/usr/bin/env node
// Minimal Omni Flash smoke test: ONE synthetic mini-script run through the real adapter → splitter → planner → gates → compiler →
// voice-overlay export. It proves the deterministic Omni rules only (never model behaviour):
//   packing        consecutive beats of one scene share a segment (content <= 9s, generated <= 10s); a jump in time starts a new one; every beat covered once;
//                  and never needs more than 7 reference images (hard Omni Flash limit; no reference is dropped, the pack is split at a boundary)
//   routing        a speaker VISIBLE in the segment speaks on screen (in the prompt); internal voice, narration, a phone / off-screen speaker who is not
//                  visible and an incidental heard-only role go to the external overlay and appear in no prompt — exactly one destination each;
//                  a VISIBLE INCIDENTAL character (a security guard the source shows) needs no characters.md entry and no CHAR reference and speaks on screen
//   prompt schema  nine canonical sections, bindings = manifest, timeline = cuts, final hold, AUDIO matches the segment, mouth rules for every visible character
//   export         voice-overlay.xlsx has exactly two columns and the external rows in order
//   negatives      the gates / verifier really fail when a rule is broken (external text back in a prompt, deleted / duplicated row, on-screen line in the overlay)
//
//   node tools/omni-smoke-test.mjs

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { OVERLAY_HEADERS, overlayRows, overlaySummary, verifyOverlay } from './voice-overlay.mjs';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const { adaptInput, checkInput } = await imp('adapter.mjs');
const { buildManifest, compilePlan, segmentPresence, speechUnits, withOutfitTags } = await imp('compiler.mjs');
const { gateFailures, gateReport } = await imp('gates.mjs');
const { claimedBeats, contentSeconds, openingOf, outfitOf, ownsBeats, referenceIdOf, seedPlan } = await imp('planner.mjs');
const { DEST, OMNI_PARAMS, SECTIONS, cueKindOf, dialogueParts, parseSections, stripDialogue } = await imp('protocol.mjs');
const { expandBeats, splitText } = await imp('splitter.mjs');

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

/* ---------------- fixture ---------------- */
const LONG = 'You think I did this for the money, and maybe at the start I did, but money was only the door. Every year you looked away I learned another name, another account, another favour owed, and tonight all of it is mine to spend.';
const PHONE = 'Elena, pick up. Please.';
const SHOUT = 'Mr. Moretti, one question!';
const VISIBLE_PHONE = 'I heard everything.';
const GUARD_LINE = 'Nobody goes in.';
const characters = [
  { id: 'CHAR-ELENA', name: 'Elena Laurent', aliases: ['Elena'], reference: 'refs/CHAR-ELENA.png', age: 31, visual: 'tall, auburn waves, black evening gown' },
  { id: 'CHAR-DANTE', name: 'Dante Moretti', aliases: ['Dante'], reference: 'refs/CHAR-DANTE.png', age: 38, visual: 'broad-shouldered, black bespoke suit' },
  { id: 'CHAR-MARA', name: 'Mara Bennett', aliases: ['Mara'], reference: 'refs/CHAR-MARA.png', age: 33, visual: 'rumpled charcoal blazer' },
];
const script = {
  title: 'Omni smoke',
  scenes: [
    {
      id: 'SC-1', location: 'LOC-OFFICE', time: 'NIGHT',
      beats: [
        { action: 'Elena stands at the desk and reads the contract.' },
        { speaker: 'CHAR-ELENA', line: 'You signed it.', delivery: 'after a short beat, quietly and slowly, the volume low, stressing ‘signed’ and letting the pitch fall on ‘it’' },
        { voice: 'internal_voice', speaker: 'CHAR-ELENA', line: 'Have I come back to life?' },
        { speaker: 'CHAR-DANTE', line: LONG, delivery: 'low and measured, the pace unhurried and the breath held even, the volume rising slightly as the claim widens and the last words landing quietly' },
        { voice: 'narration', line: 'Nobody in that room knew what the next hour would cost.' },
        { speaker: 'CHAR-MARA', line: PHONE, delivery: 'urgent', channel: 'on_phone' },
        { action: 'Dante closes the contract.' },
        { incidental: true, speakerLabel: 'REPORTER', line: SHOUT, channel: 'off_screen' },
      ],
    },
    {
      id: 'SC-2', location: 'LOC-OFFICE', time: 'LATER',
      beats: [
        { action: 'Elena sits alone at the desk.' },
        { voice: 'internal_voice', speaker: 'CHAR-ELENA', line: 'I should not be alive.' },
        { action: 'She closes her eyes.' },
      ],
    },
    {
      id: 'SC-3', location: 'LOC-OFFICE', time: 'NIGHT',
      beats: [
        { action: 'Mara steps into the doorway.' },
        { speaker: 'CHAR-MARA', line: VISIBLE_PHONE, delivery: 'quiet and level, the breath steady, stressing ‘everything’ and letting the last word drop slowly', channel: 'on_phone' },
      ],
    },
    {
      id: 'SC-4', location: 'LOC-OFFICE', time: 'NIGHT',
      beats: [
        { action: 'Elena signs the last page.' },
        { action: 'Two hours later, the office is empty and the lamp is off.' },
        { action: 'Dante locks the door.' },
      ],
    },
    {
      id: 'SC-5', location: 'LOC-OFFICE', time: 'NIGHT',
      beats: [
        { action: 'A SECURITY GUARD blocks the doorway of the office.' },
        { incidental: true, visible: true, speakerLabel: 'GUARD', descriptor: 'the security guard', line: GUARD_LINE, delivery: 'firm and slow, the volume raised just enough, stressing ‘Nobody’ with a downward landing on ‘in’' },
        { action: 'Elena stops at the doorway.' },
      ],
    },
  ],
};
const expanded = script.scenes.map((sc) => ({ ...sc, ...expandBeats(sc.beats) }));
const splitBeats = expanded[0].beats.filter((b) => b.split);
ok(splitBeats.length >= 2 && splitBeats.every((b) => b.speaker === 'CHAR-DANTE'), 'the long Dante line is divided into parts');
ok(splitBeats.map((b) => b.line).join(' ') === LONG, 'split parts join back to the source text exactly');
ok(/[.,;:]$/.test(splitBeats[0].line), `the first part ends on a phrase boundary ("${splitBeats[0]?.line.slice(-20)}")`);
ok(splitText('A short line.').length === 1, 'a short line is never split');

const input = adaptInput({
  script: { title: script.title, scenes: expanded.map(({ beats, ...sc }) => ({ ...sc, beats })) },
  characters,
  locations: [{ id: 'LOC-OFFICE', name: 'Office', reference: 'refs/LOC-OFFICE.png' }],
  props: [{ id: 'PROP-CONTRACT', name: 'contract', reference: 'refs/PROP-CONTRACT.png' }],
});
const reporter = input.scenes[0].beats.find((b) => b.incidental);
ok(reporter && reporter.speaker === null && reporter.speakerLabel === 'REPORTER' && reporter.channel === 'off_screen' && !reporter.visible, 'an incidental role is a heard-only line with no character id');
const guard = input.scenes.find((sc) => sc.id === 'SC-5').beats.find((b) => b.incidental);
ok(guard && guard.visible === true && guard.speaker === null && guard.role === 'INC-GUARD' && guard.descriptor === 'the security guard' && guard.channel === undefined, 'a VISIBLE incidental character: no character id, no channel, a functional descriptor');
ok(input.scenes.find((sc) => sc.id === 'SC-5').incidentals.map((r) => r.id).join() === 'INC-GUARD' && !input.characters.some((c) => /GUARD/.test(c.id)), 'the scene lists the incidental role; no character entry was created for it');
let threw = '';
try { adaptInput({ script: { scenes: [{ location: 'LOC-OFFICE', beats: [{ incidental: true, visible: true, speakerLabel: 'GUARD', line: 'Hi.' }] }] }, characters, locations: [{ id: 'LOC-OFFICE', name: 'Office' }] }); } catch (e) { threw = e.message; }
ok(/functional descriptor/.test(threw), 'negative: a visible incidental character without a functional descriptor is refused');

/* ---------------- skeleton: Omni segmentation + packing ---------------- */
const plan = seedPlan(input);
ok(plan.schema === 'omni-plan/1', 'plan schema is omni-plan/1');
for (const seg of plan.segments) {
  const content = contentSeconds(seg);
  const total = seg.cuts.reduce((n, c) => n + c.seconds, 0);
  ok(content <= 9 + 1e-9, `${seg.id}: content ${content}s <= 9s`);
  ok(total <= 10 + 1e-9, `${seg.id}: generated ${total}s <= 10s`);
  ok(Math.abs(total - content - 1) < 1e-9, `${seg.id}: exactly the reserved ~1s hold on top of the content`);
  ok(seg.cuts.every((c) => c.seconds - (c.endHold?.seconds ?? 0) <= 5 + 1e-9), `${seg.id}: every cut <= 5s`);
}
const ownedBeats = (seg) => seg.cuts.filter((c) => ownsBeats(c)).flatMap((c) => Array.from({ length: c.beats[1] - c.beats[0] + 1 }, (_, k) => c.beats[0] + k));
for (const sc of input.scenes) {
  const got = plan.segments.filter((s) => s.scene === sc.id).flatMap(ownedBeats);
  ok(JSON.stringify(got) === JSON.stringify(sc.beats.map((b) => b.n)), `${sc.id}: every beat covered exactly once, in order`);
}
ok(plan.segments.some((s) => s.scene === 'SC-1' && new Set(ownedBeats(s)).size > 1), 'packing: consecutive beats of one scene share a segment');
ok(plan.segments.filter((s) => s.scene === 'SC-1').length < input.scenes[0].beats.length, 'packing: fewer segments than beats');
const sc4 = plan.segments.filter((s) => s.scene === 'SC-4');
ok(sc4.length === 2 && ownedBeats(sc4[0]).join() === '1' && ownedBeats(sc4[1]).join() === '2,3', 'packing: a jump in time ("Two hours later") starts a new segment; the beats after it are packed together');
// how a segment opens is read from the scene data alone: a scene's first segment and a segment after a jump open on their own place; a segment inside a scene continues
const openings = (id) => plan.segments.filter((s) => s.scene === id).map((s) => openingOf(input, s));
ok(openings('SC-1')[0] === 'scene' && openings('SC-1').slice(1).every((o) => o === null), 'opening: the first segment of a scene opens a scene; the segments inside it continue');
ok(JSON.stringify(openings('SC-4')) === JSON.stringify(['scene', 'jump']), 'opening: the segment after a jump in time ("Two hours later") opens on its own place');
const skillRoot = join(SKILL, '..');
const doc = (f) => readFileSync(join(skillRoot, f), 'utf8');
ok(/A segment that opens a scene[^.]*does not continue the segment before it/.test(doc('references/performance.md')) && /inside one scene segment N\+1 opens where N closes; a segment that opens a scene/.test(doc('references/contract.md')) && /opens on its own place: its `startState` is not the `endState` of the segment before/.test(doc('SKILL.md')), 'docs: the opening-state rule has its scene-change exception in performance.md, contract.md and SKILL.md');
const partSegments = plan.segments.filter((seg) => seg.cuts.some((c) => ownsBeats(c) && claimedBeats(input.scenes[0], c)?.some((b) => b.split)));
ok(partSegments.length >= splitBeats.length - 1 && partSegments.length <= splitBeats.length, 'the parts of the long line land in their own segments');
ok(gateFailures(gateReport(plan, input, { constraints: [] })).every((g) => !['segment-packing', 'beat-coverage', 'segment-cap'].includes(g.id)), 'the packing gates pass on the seeded skeleton');
const sc5 = plan.segments.filter((s) => s.scene === 'SC-5');
ok(sc5.length === 1 && sc5[0].cuts.every((c) => c.characters.every((id) => id !== 'INC-GUARD')) && sc5[0].cuts.some((c) => c.incidentals.includes('INC-GUARD')), 'the seed lists the visible incidental role (its line is in the cut) outside characters');
const small = seedPlan(input, { maxContentSeconds: 4 });
ok(gateFailures(gateReport(small, input, { constraints: [] })).some((g) => g.id === 'segment-packing'), 'negative: an under-packed plan (adjacent beats that would fit one segment) is caught');

/* ---------------- hard limit of 7 reference images per video (independent of the 9s / 10s duration limits) ---------------- */
const many = Array.from({ length: 8 }, (_, k) => ({ id: `CHAR-X${k + 1}`, name: `Extra${String.fromCharCode(65 + k)}`, aliases: [] }));
const crowd = adaptInput({
  script: { title: 'Crowd', scenes: [{ id: 'SC-1', location: 'LOC-OFFICE', time: 'NIGHT', beats: Array.from({ length: 24 }, (_, k) => ({ speaker: `CHAR-X${(k % 8) + 1}`, line: 'Yes.', delivery: 'calm' })) }] },
  characters: many,
  locations: [{ id: 'LOC-OFFICE', name: 'Office' }],
});
const crowdPlan = seedPlan(crowd);
const crowdRefs = crowdPlan.segments.map((seg) => 1 + new Set(seg.cuts.flatMap((c) => c.characters)).size);
ok(Math.max(...crowdRefs) === 7, `a segment attaches at most 7 reference images, and uses all 7 when the content allows (max ${Math.max(...crowdRefs)})`);
ok(crowdPlan.segments.length > 1 && Math.max(...crowdPlan.segments.map(contentSeconds)) + 2.5 <= 9 + 1e-9, 'a boundary is placed by the 7-reference limit although one more unit would still fit the 9s content ceiling');
ok(JSON.stringify(crowdPlan.segments.flatMap(ownedBeats)) === JSON.stringify(crowd.scenes[0].beats.map((b) => b.n)), 'repacking at the reference limit loses no beat and keeps the source order (no reference is dropped)');
ok(gateFailures(gateReport(crowdPlan, crowd, { constraints: [] })).every((g) => !['segment-packing', 'beat-coverage', 'segment-cap'].includes(g.id)), 'the packing gates pass on the repacked crowd scene');
const overPacked = seedPlan(crowd, { maxRefs: 99 });
ok(Math.max(...overPacked.segments.map((seg) => 1 + new Set(seg.cuts.flatMap((c) => c.characters)).size)) > 7 && gateFailures(gateReport(overPacked, crowd, { constraints: [] })).some((g) => g.id === 'reference-manifest' && /reference images/.test(g.detail)), 'negative: a segment that needs more than 7 reference images is caught');
ok(OMNI_PARAMS.maxRefs === 7 && OMNI_PARAMS.maxContentSeconds === 9 && OMNI_PARAMS.maxSegmentSeconds === 10 && OMNI_PARAMS.endHoldSeconds === 1, 'maxRefs is 7 reference images per video and independent of the 9s content / 10s total / 1s hold duration limits');

/* ---------------- cue beats: a bare sound / shot call / transition marker is not an event (opt-in `cueSeconds`) ---------------- */
const cueScript = (beats) => adaptInput({ script: { title: 'Cues', scenes: [{ id: 'SC-1', location: 'LOC-OFFICE', time: 'NIGHT', beats }] }, characters, locations: [{ id: 'LOC-OFFICE', name: 'Office', reference: 'refs/LOC-OFFICE.png' }] });
const claims = (plan) => plan.segments.map((seg) => seg.cuts.filter(ownsBeats).map((c) => c.beats.join('-')).join(' | '));
const action = (text) => ({ action: text });
const dline = (line) => ({ speaker: 'CHAR-DANTE', line, delivery: 'low and measured, the pace unhurried and the breath held even, the volume rising slightly as the claim widens and the last words landing quietly' });
ok(['THUD!', 'SLAP!', 'TICK.', 'BANG!'].every((t) => cueKindOf({ kind: 'action', text: t }) === 'sound') && ['WIDE SHOT', 'CLOSE-UP SOPHIE', 'MEDIUM SHOT - BANG!'].every((t) => cueKindOf({ kind: 'action', text: t }) === 'shot') && cueKindOf({ kind: 'action', text: 'BACK TO PRESENT.' }) === 'transition', 'cueKindOf: capitalised sounds, shot calls and transition markers are cues');
ok(['Maya tips the tray.', 'WIDE SHOT / REVEAL - String lights glow gold all at once.', 'IMPACT - Lucas suddenly swings his hand and slaps her.', 'THE DOOR SLAMS SHUT.', 'The door slams shut.'].every((t) => cueKindOf({ kind: 'action', text: t }) === null) && cueKindOf({ kind: 'line', text: 'THUD!' }) === null, 'cueKindOf: an event (any lower-case word), a line and a sentence in capitals are not cues');
const cuePlan = (inp) => seedPlan(inp, { cueSeconds: 0 });
const soundBetween = cueScript([action('Maya tips the tray off the table.'), action('THUD!'), action('A cup rolls across the floor.')]);
ok(claims(seedPlan(soundBetween)).join() === '1-1 | 2-2 | 3-3' && seedPlan(soundBetween).segments[0].cuts.length === 3, 'cue off (default): a bare sound is a cut of its own, as before');
ok(cuePlan(soundBetween).segments.length === 1 && claims(cuePlan(soundBetween))[0] === '1-3' && cuePlan(soundBetween).segments[0].cuts[0].seconds === 6, 'cue on: a sound between two actions shares one cut with both (5s of content + the 1s end hold; it belongs to one of them; the source does not say which)');
const afterLine = cueScript([dline('Get out of my house.'), action('CRASH!'), action('Dante hurls the tray at the wall.')]);
ok(claims(cuePlan(afterLine))[0] === '1-1 | 2-3', 'cue on: a sound after a spoken line opens the cut of the action after it, and the line keeps its own cut');
const beforeLine = cueScript([action('Maya slaps the desk.'), action('SLAP!'), dline('Get out of my house.')]);
ok(claims(cuePlan(beforeLine))[0] === '1-2 | 3-3', 'cue on: a sound before a spoken line stays with the action before it');
const shotCall = cueScript([action('Maya walks along the corridor.'), action('WIDE SHOT'), action('Dante steps out of the office.')]);
ok(claims(cuePlan(shotCall))[0] === '1-1 | 2-3', 'cue on: a shot call frames what follows: it shares the cut of the next beat, never the one before');
const endCue = cueScript([action('Maya reaches the door.'), action('CLICK!')]);
ok(cuePlan(endCue).segments.length === 1 && claims(cuePlan(endCue))[0] === '1-2', 'cue on: a sound that ends the scene stays with the action before it');
const longRun = cueScript([action('Maya opens the folder.'), action('Maya pages through it.'), action('Maya finds the receipt.'), action('THUD!'), dline('You never listen to a single word I say.')]);
ok(claims(seedPlan(longRun)).join(' / ') === '1-1 | 2-2 | 3-3 / 4-4 | 5-5' && claims(cuePlan(longRun)).join(' / ') === '1-1 | 2-2 / 3-4 | 5-5', 'cue on: a segment boundary never falls between a sound and the action before it (that cut moves to the next segment); cue off: it did');
const cueInputs = [soundBetween, afterLine, beforeLine, shotCall, endCue, longRun];
ok(cueInputs.every((inp) => cuePlan(inp).segments.every((seg) => cueKindOf(inp.scenes[0].beats[seg.cuts[seg.cuts.length - 1].beats[1] - 1]) !== 'sound') || inp === endCue), 'cue on: no segment ends on a bare sound unless the sound is the last beat of its scene');
ok(cueInputs.every((inp) => gateFailures(gateReport(cuePlan(inp), inp, { constraints: [] })).filter((g) => ['segment-packing', 'beat-coverage', 'segment-cap', 'cut-length'].includes(g.id)).length === 0), 'cue on: the packing, coverage, cap and cut-length gates pass on every cue skeleton');
ok(JSON.stringify(seedPlan(input)) === JSON.stringify(seedPlan(input, {})) && JSON.stringify(seedPlan(input, { cueSeconds: 0 }).segments.map((s) => s.cuts.map((c) => c.beats))) === JSON.stringify(seedPlan(input).segments.map((s) => s.cuts.map((c) => c.beats))), 'cue on: a script without cue beats gets the identical skeleton');


/* ---------------- scene notes: source/scene-notes.json (form + verbatim quotes; no content gate) ---------------- */
{
  const { cameraSentences, describeNote, loadSceneNotes, notesForCuts } = await import(pathToFileURL(join(TOOLS, 'scene-notes.mjs')).href);
  const nd = mkdtempSync(join(tmpdir(), 'omni-notes-'));
  const sc1 = input.scenes[0];
  const q1 = sc1.beats[0].text.slice(0, 20);
  const q2 = sc1.beats[6].text.slice(0, 12);
  const load = (notes) => { const f = join(nd, 'scene-notes.json'); writeFileSync(f, JSON.stringify({ schema: 'scene-notes/1', notes })); return loadSceneNotes(f, input.scenes); };
  const base = { scene: 'SC-1', text: 'x' };
  ok(loadSceneNotes(join(nd, 'absent.json'), input.scenes).errors.length === 0 && loadSceneNotes(join(nd, 'absent.json'), input.scenes).notes.length === 0, 'scene notes: no file is no notes and no error');
  const good = load([
    { ...base, kind: 'geometry', text: 'Elena stands left of the desk, Dante right; the contract lies between them.' },
    { ...base, kind: 'hazard', beats: [1, 3], text: 'the fire in the bin keeps burning' },
    { ...base, kind: 'camera-placement', beats: [1, 1], quote: q1, text: 'camera position, not a body turned away' },
    { ...base, kind: 'contradiction', beats: [1, 7], quotes: [{ beat: 1, quote: q1 }, { beat: 7, quote: q2 }], decision: 'show the first', text: 'the two beats disagree' },
    { ...base, kind: 'conversion', beats: [1, 1], quote: q1, original: 'the original sentence', text: 'a kiss was dropped in conversion' },
  ]);
  ok(good.errors.length === 0 && good.notes.length === 5, `scene notes: a well-formed file loads (${good.errors.join(' | ')})`);
  const bads = [
    [{ ...base, kind: 'camera-placement', beats: [1, 1], quote: 'words the beat does not contain', text: 'x' }, /verbatim/],
    [{ ...base, kind: 'contradiction', beats: [1, 7], quotes: [{ beat: 1, quote: q1 }], decision: 'd', text: 'x' }, /two entries/],
    [{ ...base, kind: 'contradiction', beats: [1, 7], quotes: [{ beat: 1, quote: q1 }, { beat: 7, quote: 'invented words' }], decision: 'd', text: 'x' }, /not verbatim/],
    [{ ...base, kind: 'contradiction', beats: [1, 7], quotes: [{ beat: 1, quote: q1 }, { beat: 7, quote: q2 }], text: 'x' }, /decision/],
    [{ ...base, kind: 'conversion', beats: [1, 1], quote: q1, text: 'x' }, /original/],
    [{ ...base, kind: 'hazard', text: 'x' }, /beats/],
    [{ ...base, kind: 'geometry', beats: [1, 99], text: 'x' }, /inside beats/],
    [{ ...base, kind: 'mood', text: 'x' }, /kind must be/],
    [{ ...base, scene: 'SC-99', kind: 'geometry', text: 'x' }, /not a scene/],
    [{ ...base, kind: 'geometry', texte: 'typo' }, /unknown field/],
  ];
  for (const [note, re] of bads) { const r = load([note]); ok(r.errors.some((e) => re.test(e)) && r.notes.length === 0, `scene notes: refused (${re}) — ${JSON.stringify(note).slice(0, 70)}`); }
  const cuts = [{ beats: [2, 3] }];
  ok(notesForCuts(good.notes, cuts, 'SC-1').map((n) => n.kind).join() === 'geometry,hazard,contradiction' && notesForCuts(good.notes, cuts, 'SC-2').length === 0, 'scene notes: a segment sees the notes of its scene whose beats overlap its cuts (and a note with no beats), no others');
  ok(/^NOTE \[contradiction\] beats 1-7: /.test(describeNote(good.notes[3])) && /DECISION: show the first/.test(describeNote(good.notes[3])) && /beat 7 "/.test(describeNote(good.notes[3])), 'scene notes: the printed line carries the quotes and the decision');
  ok(/DECISION: it falls toward the road/.test(describeNote({ kind: 'geometry', beats: [3, 4], text: 'x', decision: 'it falls toward the road' })) && !/DECISION/.test(describeNote({ kind: 'geometry', text: 'x' })), 'scene notes: a lead decision on a geometry note reaches the authors (and none is invented)');
  {
    const camera = cameraSentences('Clara crashes into a tall young man. The camera shows only Liam\'s back, his face not yet revealed. He turns.');
    ok(camera.length === 1 && /^The camera shows only/.test(camera[0]) && cameraSentences('Liam punches a locker door hard.').length === 0, 'camera language: only the sentence about the camera is flagged to the author');
  }
  rmSync(nd, { recursive: true, force: true });
}

/* ---------------- creative stub (deterministic, gate-clean) ---------------- */
function fill(p, inp = input) {
  for (const seg of p.segments) {
    const scene = inp.scenes.find((s) => s.id === seg.scene);
    // The planner deliberately SHOWS Mara in the doorway of SC-3 (the skeleton never pre-lists a phone speaker): she is then visible in the segment.
    if (seg.scene === 'SC-3' && !seg.cuts[0].characters.includes('CHAR-MARA')) seg.cuts[0].characters.push('CHAR-MARA');
    // a speaker who is visible in the segment (listed in any cut) is listed in the cut that carries their line; one who is not stays out of the whole segment
    const visible = new Set(seg.cuts.flatMap((c) => c.characters));
    for (const cut of seg.cuts) {
      if (!ownsBeats(cut)) continue;
      for (const b of claimedBeats(scene, cut) ?? []) {
        if (b.kind !== 'line' || b.incidental || b.voiceover) continue;
        if ((!b.channel || b.channel === 'on_screen' || visible.has(b.speaker)) && !cut.characters.includes(b.speaker)) cut.characters.push(b.speaker);
      }
    }
    const cast = [...new Set(seg.cuts.flatMap((c) => c.characters))];
    const tags = cast.map((id) => `@${id}`);
    seg.blocking = `In @${scene.location}, ${tags.length ? `${tags.join(' and ')} stand${tags.length === 1 ? 's' : ''} near the desk` : 'the desk stands in the middle of the room'}.`;
    seg.startState = 'The room is quiet and lit by a single lamp before the moment begins.';
    seg.endState = 'The room has changed by exactly one beat, the lamp lit on the desk.';
    seg.soundscape = 'Low room tone and the faint hum of the building.';
    seg.voiceAcoustics = seg.cuts.some((c) => ownsBeats(c) && (claimedBeats(scene, c) ?? []).some((b) => b.kind === 'line' && !b.incidental && !b.voiceover && (!b.channel || b.channel === 'on_screen' || visible.has(b.speaker)) || b.visible)) ? 'The voices sit close and dry in the quiet room, intimate rather than projected, with the last words falling under the room tone' : '';
    seg.music = '';
    for (const cut of seg.cuts) {
      Object.assign(cut, { size: 'medium', camera: 'static', stability: 'stable', lens: '35mm', cameraPosition: 'at eye level across the room', composition: 'the desk at the centre of the frame', eyeline: 'toward the desk', focus: 'on the desk' });
      cut.action = `${cut.characters.map((id) => `@${id}`).join(' and ') || 'The room'} takes in the moment, hands moving on the desk.`;
      cut.performance = cut.characters.map((who) => ({ who, stimulus: 'the words land', reaction: 'breath catches and the jaw tightens', shift: 'surprise turns to resolve', response: 'eyes lift to meet the other person' }));
      cut.dialogueDelivery = {};
    }
  }
  return p;
}
fill(plan);
const gates = gateReport(plan, input, { constraints: [] });
const failing = gateFailures(gates);
ok(failing.length === 0, `all gates pass on the fixture: ${failing.map((g) => `${g.id}: ${g.detail}`).join(' | ')}`);
ok(['prompt-schema', 'external-audio-routing', 'segment-packing'].every((id) => gates.some((g) => g.id === id)), 'the Omni gates prompt-schema, external-audio-routing and segment-packing exist');

// a cue skeleton (the sound shares its cut with the actions around it) is written and compiled like any other: every gate passes, including the no-padding one
for (const inp of [soundBetween, endCue, longRun]) {
  const cp = fill(cuePlan(inp), inp);
  const cueFail = gateFailures(gateReport(cp, inp, { constraints: [] }));
  ok(cueFail.length === 0, `all gates pass on a filled cue skeleton: ${cueFail.map((g) => `${g.id}: ${g.detail}`).join(' | ')}`);
  ok(compilePlan(inp, cp, { constraints: [] }).length === cp.segments.length, 'a filled cue skeleton compiles to one prompt per segment');
}

/* ---------------- a look that begins in the middle of a scene (outfit variant with `fromBeat`; lasting change of the person) ---------------- */
{
  const WORDS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
  const lookInput = (fromBeat) => adaptInput({
    script: { title: 'Look', scenes: [{ id: 'SC-1', location: 'LOC-OFFICE', time: 'NIGHT', beats: WORDS.map((w) => ({ action: `Elena crosses to the ${w} window of the office.` })) }] },
    characters: [{ ...characters[0], outfits: [{ code: 'MARK', scenes: ['SC-1'], ...(fromBeat ? { fromBeat: { 'SC-1': fromBeat } } : {}), reference: 'refs/CHAR-ELENA-MARK.png' }] }, characters[1], characters[2]],
    locations: [{ id: 'LOC-OFFICE', name: 'Office', reference: 'refs/LOC-OFFICE.png' }],
  });
  const withLook = lookInput(5);
  const flat = lookInput(null);
  ok(checkInput(withLook).length === 0 && checkInput(flat).length === 0, 'look: a variant with fromBeat is a valid input');
  const bad = (fb) => { const i = lookInput(5); i.characters[0].outfits[0].fromBeat = fb; return checkInput(i); };
  ok(bad({ 'SC-9': 5 }).some((m) => /does not cover/.test(m)) && bad({ 'SC-1': 1 }).some((m) => /from 2 to 8/.test(m)) && bad({ 'SC-1': 9 }).some((m) => /from 2 to 8/.test(m)) && bad({ 'SC-1': 2.5 }).some((m) => /from 2 to 8/.test(m)), 'look: a fromBeat outside the scene, at beat 1 or not a whole beat is refused');
  const ch = withLook.characters[0];
  ok(outfitOf(ch, 'SC-1', 4) === null && outfitOf(ch, 'SC-1', 5)?.code === 'MARK' && outfitOf(ch, 'SC-1', 8)?.code === 'MARK' && outfitOf(ch, 'SC-1')?.code === 'MARK' && referenceIdOf(ch, 'SC-1', 3) === 'CHAR-ELENA' && referenceIdOf(ch, 'SC-1', 6) === 'CHAR-ELENA-MARK', 'look: the beats before fromBeat wear the previous look, the beats from it the variant (no beat given = the whole scene wears the variant, as before)');
  const lp = seedPlan(withLook);
  const starts = lp.segments.map((sg) => sg.cuts[0].beats[0]);
  ok(starts.includes(5) && lp.segments.every((sg) => sg.cuts.every((c) => !(c.beats[0] < 5 && c.beats[1] >= 5))), 'look: a segment opens at the beat where the new look starts and none runs across it');
  ok(JSON.stringify(seedPlan(flat).segments.map((sg) => sg.cuts.map((c) => c.beats))) !== JSON.stringify(lp.segments.map((sg) => sg.cuts.map((c) => c.beats))) && JSON.stringify(seedPlan(lookInput(null)).segments) === JSON.stringify(seedPlan(flat).segments), 'look: without fromBeat the skeleton is the one a variant over the whole scene always had');
  const before = lp.segments.find((sg) => sg.cuts.some((c) => c.beats[1] === 4));
  const after = lp.segments.find((sg) => sg.cuts[0].beats[0] === 5);
  const m = (sg) => buildManifest(withLook, { id: 'X', scene: 'SC-1', cuts: sg.cuts }).find((x) => x.kind === 'character');
  ok(m(before).id === 'CHAR-ELENA' && m(before).file === 'refs/CHAR-ELENA.png' && m(after).id === 'CHAR-ELENA-MARK' && m(after).file === 'refs/CHAR-ELENA-MARK.png' && m(after).tag === '@CHAR-ELENA-MARK' && m(after).authorTag === '@CHAR-ELENA' && m(before).tag === '@CHAR-ELENA' && !m(before).authorTag, 'look: the segment before attaches the previous look, the segment from the change attaches the variant, named by its own id (the plan may still use the character\'s tag)');
  const fillLook = (pl) => { const f = fill(JSON.parse(JSON.stringify(pl)), withLook); return f; };
  const filled = fillLook(lp);
  const lookGates = (pl) => gateFailures(gateReport(pl, withLook, { constraints: [] })).filter((g) => g.id === 'segment-packing');
  const opening = filled.segments.find((sg) => sg.cuts[0].beats[0] === 5);
  ok(lookGates(filled).some((g) => /needs appearanceChange/.test(g.detail)), 'look: the segment that opens the new look must say how it comes about (appearanceChange)');
  opening.appearanceChange = '@CHAR-ELENA lets the glowing mark finish forming on her left wrist as the ink settles into the skin.';
  ok(lookGates(filled).length === 0, `look: with appearanceChange the packing gate passes (${lookGates(filled).map((g) => g.detail).join(' | ')})`);
  const prompt = compilePlan(withLook, filled, { constraints: [] }).find((c) => c.segmentId === opening.id).prompt;
  ok(prompt.includes('Appearance change: @CHAR-ELENA-MARK lets the glowing mark finish forming on her left wrist as the ink settles into the skin.') && !/@CHAR-ELENA(?![A-Z0-9-])/.test(prompt), 'look: the compiled prompt carries the appearance change in SCENE STATE, naming the attached variant (@CHAR-ELENA-MARK), never the base tag');
  // an ID that is attached is called by exactly that ID: the variant is its own reference image, so the prompt never says @CHAR-ELENA for the segment that attaches CHAR-ELENA-MARK
  const compiledLook = compilePlan(withLook, filled, { constraints: [] });
  const promptOf = (sg) => compiledLook.find((c) => c.segmentId === sg.id).prompt;
  const pOpen = promptOf(opening);
  const pBefore = promptOf(filled.segments.find((sg) => sg.cuts.some((c) => c.beats[1] === 4)));
  ok(pOpen.includes('@CHAR-ELENA-MARK\nAuthoritative identity reference.') && !/@CHAR-ELENA(?![A-Z0-9-])/.test(pOpen), 'look (tag): the REFERENCE BINDING and the whole prompt of the segment that attaches the variant name @CHAR-ELENA-MARK, never @CHAR-ELENA');
  ok(pBefore.includes('@CHAR-ELENA\nAuthoritative identity reference.') && !/@CHAR-ELENA-MARK/.test(pBefore), 'look (tag): the segment that attaches the base reference still names @CHAR-ELENA');
  ok(/^- @CHAR-ELENA-MARK /m.test(pOpen) || /@CHAR-ELENA-MARK — /.test(pOpen), 'look (tag): the performance / dialogue lines of the variant segment carry the variant tag');
  const ownTag = JSON.parse(JSON.stringify(filled));
  ownTag.segments.find((sg) => sg.cuts[0].beats[0] === 5).blocking = 'In @LOC-OFFICE, @CHAR-ELENA-MARK stands near the desk.';
  ok(gateFailures(gateReport(ownTag, withLook, { constraints: [] })).filter((g) => /not attached to this segment/.test(g.detail)).length === 0, 'look (tag): the plan may use the variant\'s own tag as well as the character\'s tag');
  const man = [{ tag: '@CHAR-ELENA-MARK', authorTag: '@CHAR-ELENA' }, { tag: '@LOC-OFFICE' }];
  ok(withOutfitTags("@CHAR-ELENA's glass, @CHAR-ELENA. @CHAR-ELENA-GLOWUP and @CHAR-ELENA-MARK stay; @CHAR-ELENA", man) === "@CHAR-ELENA-MARK's glass, @CHAR-ELENA-MARK. @CHAR-ELENA-GLOWUP and @CHAR-ELENA-MARK stay; @CHAR-ELENA-MARK" && withOutfitTags('no tags', man) === 'no tags' && withOutfitTags('@CHAR-ELENA', [{ tag: '@CHAR-ELENA' }]) === '@CHAR-ELENA', 'look (tag): withOutfitTags renames only the exact tag (not a longer id such as @CHAR-ELENA-GLOWUP), keeps punctuation, does nothing without an outfit');
  const stray = JSON.parse(JSON.stringify(filled));
  stray.segments[0].appearanceChange = 'something visible changes';
  ok(lookGates(stray).some((g) => /only for the segment that opens a new look/.test(g.detail)), 'look: appearanceChange on any other segment is refused');
  const merged = JSON.parse(JSON.stringify(filled));
  const [a1, a2] = [merged.segments.indexOf(merged.segments.find((sg) => sg.cuts.some((c) => c.beats[1] === 4))), merged.segments.indexOf(merged.segments.find((sg) => sg.cuts[0].beats[0] === 5))];
  merged.segments[a1].cuts.push(...merged.segments[a2].cuts.map((c) => ({ ...c, endHold: undefined })));
  merged.segments.splice(a2, 1);
  merged.segments.forEach((sg, k) => (sg.id = `E01-${String(k + 1).padStart(2, '0')}`));
  ok(gateFailures(gateReport(merged, withLook, { constraints: [] })).some((g) => g.id === 'segment-packing' && /starts a new look|wears CHAR-ELENA and CHAR-ELENA-MARK in one segment/.test(g.detail)), 'look: a segment that runs across the change is refused (one reference per person per segment)');
  ok(gateFailures(gateReport(fill(seedPlan(flat), flat), flat, { constraints: [] })).length === 0, 'look: a variant over the whole scene (no fromBeat) passes every gate and needs no appearanceChange');
  // a look change and a bare sound side by side: the sound stays with the action before it, the new look still opens its own segment
  const soundThenLook = adaptInput({ script: { title: 'Look', scenes: [{ id: 'SC-1', location: 'LOC-OFFICE', time: 'NIGHT', beats: [{ action: 'Elena slams the desk.' }, { action: 'THUD!' }, { action: 'Elena steps back from the desk.' }] }] }, characters: [{ ...characters[0], outfits: [{ code: 'MARK', scenes: ['SC-1'], fromBeat: { 'SC-1': 3 }, reference: 'refs/CHAR-ELENA-MARK.png' }] }, characters[1], characters[2]], locations: [{ id: 'LOC-OFFICE', name: 'Office', reference: 'refs/LOC-OFFICE.png' }] });
  ok(claims(cuePlan(soundThenLook)).join(' / ') === '1-2 / 3-3' && claims(seedPlan(soundThenLook)).join(' / ') === '1-1 | 2-2 / 3-3', 'look + cue: the bare sound stays with the action before it and the new look opens a segment of its own (cue off: the sound is its own cut, the segment still opens at the change)');
}

/* ---------------- compiled prompts ---------------- */
const compiled = compilePlan(input, plan, { constraints: [] });
const prompts = compiled.map((c) => c.prompt);
const noted = JSON.parse(JSON.stringify(plan));
noted.segments[0].cuts[0].note = 'Decision on a source contradiction: show the first beat; no joining movement is written.';
ok(gateFailures(gateReport(noted, input, { constraints: [] })).length === 0 && compilePlan(input, noted, { constraints: [] })[0].prompt === compiled[0].prompt, 'a cut note (the decision taken on a source contradiction) is neither gated nor compiled into the prompt');
compiled.forEach((c, i) => {
  const secs = parseSections(c.prompt);
  ok(secs.map((x) => x.title).join('|') === SECTIONS.join('|'), `${c.segmentId}: nine sections in canonical order`);
  ok(secs[0].body.includes(`Requested duration: ${c.durationSeconds} seconds.`), `${c.segmentId}: GENERATION GOAL states ${c.durationSeconds}s`);
  ok(/\[final hold\]/.test(c.prompt) && secs[3].body.trimEnd().endsWith('No new camera movement.'), `${c.segmentId}: the TIMELINE closes with the final hold`);
  ok(/Natural diegetic ambience/.test(c.prompt) && /No background music\./.test(c.prompt) && /No internal voice\./.test(c.prompt) && /No narration\./.test(c.prompt), `${c.segmentId}: AUDIO block`);
  const speaks = c.prompt.split('\n').some((l) => dialogueParts(l));
  ok(speaks ? /No extra dialogue beyond explicitly specified spoken dialogue\./.test(c.prompt) : /No generated dialogue\./.test(c.prompt) && !/No extra dialogue/.test(c.prompt), `${c.segmentId}: AUDIO states ${speaks ? 'only the written dialogue is spoken' : 'no generated dialogue'}`);
  ok(!/graphite|pencil|sketch|monochrome/i.test(c.prompt), `${c.segmentId}: no drawing-medium wording`);
  ok(!/Natural restrained acting|Naturalistic live-action acting/.test(c.prompt) && c.prompt.includes('Heightened live-action micro-drama performance with bold, immediately readable emotion.') && c.prompt.includes('Avoid comedy, parody, cartoon mugging and random screaming.'), `${c.segmentId}: PERFORMANCE is the heightened micro-drama block`);
  ok(i === compiled.findIndex((x) => x.segmentId === c.segmentId), 'segment ids are unique');
});

/* ---------------- routing: one destination per speech unit ---------------- */
const units = plan.segments.flatMap((seg) => speechUnits(input, seg));
const external = units.filter((u) => u.dest === DEST.EXTERNAL).map((u) => u.text);
const onScreen = units.filter((u) => u.dest === DEST.OMNI).map((u) => u.text);
ok(JSON.stringify(external) === JSON.stringify(['Have I come back to life?', 'Nobody in that room knew what the next hour would cost.', PHONE, SHOUT, 'I should not be alive.']), `external audio = internal voice, narration, the phone speaker who is not visible, the incidental role, in order (got ${JSON.stringify(external)})`);
ok(JSON.stringify(onScreen) === JSON.stringify(['You signed it.', ...splitBeats.map((b) => b.line), VISIBLE_PHONE, GUARD_LINE]), 'on-screen speech = the visible speakers, parts in order; a phone speaker who IS visible in the segment speaks on screen; so does a visible incidental character');
const all = stripDialogue(prompts.join('\n'));
for (const text of external) ok(!prompts.some((p) => p.includes(text)) && !all.includes(text), `external text absent from every prompt: "${text}"`);
const spokenAll = prompts.flatMap((p) => p.split('\n').map(dialogueParts).filter(Boolean).map((d) => d.text));
ok(JSON.stringify(spokenAll) === JSON.stringify(onScreen), 'on-screen dialogue appears once, verbatim, in order (parts included)');
ok(units.length === units.filter((u) => u.dest === DEST.OMNI || u.dest === DEST.EXTERNAL).length && new Set(units.map((u) => `${u.scene}#${u.beat}`)).size === units.length, 'every speech / voice unit has exactly one destination');
ok(prompts.some((p) => p.includes('Speech continuity: this is the first part of one longer speech')) && prompts.some((p) => p.includes('do not restart or repeat earlier words')), 'split speech carries continuity notes (no restart / no repeat)');
const phoneSeg = compiled.find((c) => c.external.some((u) => u.cls === 'on_phone'));
ok(phoneSeg && !phoneSeg.prompt.includes('@CHAR-MARA') && !/MARA|REPORTER/i.test(stripDialogue(phoneSeg.prompt).replace(/CHAR-MARA/g, '')), 'a phone speaker who is not visible: no CHAR reference, not named, no wording of the speech in the prompt');
ok(phoneSeg?.prompt.includes('Do not show, depict or invent a person on screen for an off-screen voice cue.'), 'a segment with an off-screen voice carries the speech-free cue constraint');
const reporterSeg = compiled.find((c) => c.external.some((u) => u.cls === 'incidental'));
ok(reporterSeg && !/REPORTER/i.test(reporterSeg.prompt) && segmentPresence(input, plan.segments.find((s) => s.id === reporterSeg.segmentId)).externalSpeakers.some((s) => s.label === 'REPORTER' && s.id === null), 'an incidental role: no character, never named, listed as external only');
const visSeg = compiled.find((c) => c.prompt.includes(`"${VISIBLE_PHONE}"`));
ok(visSeg?.manifest.some((m) => m.id === 'CHAR-MARA') && visSeg.external.length === 0, 'the visible phone speaker has a CHAR reference and no overlay row');
/* a visible incidental character: spoken on screen, no CHAR reference, no overlay row */
const guardSeg = compiled.find((c) => c.prompt.includes(`- The security guard, firm and slow, the volume raised just enough, stressing ‘Nobody’ with a downward landing on ‘in’: "${GUARD_LINE}"`));
ok(guardSeg && guardSeg.manifest.every((m) => !/INC-|GUARD/.test(m.id)) && !guardSeg.prompt.includes('@INC') && guardSeg.external.length === 0, 'a visible incidental character speaks on screen in the Omni prompt, has no CHAR reference / attachment / tag and no overlay row');
ok(guardSeg?.prompt.includes('The security guard is a visible incidental role without a reference image: show only what the script states and add no other person.'), 'the segment states the incidental role has no reference and nothing may be invented');
ok(guardSeg?.silent.some((x) => x.id === 'INC-GUARD' && x.speaksElsewhere) && guardSeg.prompt.includes('Outside the explicitly written dialogue, the security guard does not add speech or silent mouthing.'), 'the visible incidental character gets a mouth rule like any visible speaker');
ok(guardSeg?.prompt.includes('No extra dialogue beyond explicitly specified spoken dialogue.') && !guardSeg.prompt.includes('No generated dialogue.'), 'AUDIO of a segment with an incidental on-screen line allows only that written dialogue');
const mouth1 = compiled.find((c) => c.silent.some((s) => s.id === 'CHAR-ELENA' && s.speaksElsewhere));
const mouth2 = compiled.find((c) => c.silent.some((s) => s.id === 'CHAR-ELENA' && !s.speaksElsewhere));
ok(mouth1?.prompt.includes('Outside the explicitly written dialogue, @CHAR-ELENA does not add speech or silent mouthing.'), 'a visible character who speaks elsewhere in the segment: scoped mouth rule');
ok(mouth2?.prompt.includes('@CHAR-ELENA does not speak. Do not lip-sync or silently mouth words. Breathing, swallowing and involuntary facial movement are allowed.') && !/mouth naturally closed/.test(mouth2.prompt), 'a visible character with no speech: does not speak / do not lip-sync, breathing and involuntary movement allowed (mouth not forced shut)');

/* ---------------- voice-overlay export ---------------- */
const rows = overlayRows(input, plan);
ok(rows.length === 5 && rows.map((r) => r.text).join('|') === external.join('|'), 'five overlay rows, in canonical order, source text');
ok(!rows.some((r) => r.text === GUARD_LINE), "the visible incidental character's line is not in the voice overlay");
ok(rows.every((r) => /^E01-\d\d$/.test(r.segmentId)) && rows.every((r, i) => r.order === i + 1 && r.sourceBeat >= 1), 'rows carry segment id, order and source beat (internal data)');
ok(rows.map((r) => r.cls).join() === 'internal_voice,narration,on_phone,incidental,internal_voice', 'rows carry their class (internal data only)');
const sum = overlaySummary(input, plan);
ok(sum.speechUnits === sum.omniOnScreen + sum.externalRows && sum.internalVoice === 2 && sum.narration === 1 && sum.onPhone === 1 && sum.incidental === 1, 'routing summary adds up');
const dir = mkdtempSync(join(tmpdir(), 'omni-smoke-'));
let sheet = null;
try {
  const spec = join(dir, 'spec.json');
  const out = join(dir, 'voice-overlay.xlsx');
  writeFileSync(spec, JSON.stringify({ sheet: 'voice-overlay', headers: OVERLAY_HEADERS, widths: [14, 120], textColumns: [1, 2], wrapColumns: [2], rows: rows.map((r) => [r.segmentId, r.text]) }));
  const py = process.env.PYTHON || 'python';
  const w = spawnSync(py, [join(TOOLS, 'xlsx_io.py'), 'write', spec, out], { encoding: 'utf8' });
  ok(w.status === 0, `xlsx write: ${w.stderr}`);
  const book = JSON.parse(spawnSync(py, [join(TOOLS, 'xlsx_io.py'), 'read', out], { encoding: 'utf8', maxBuffer: 1 << 26 }).stdout);
  ok(book.maxCol === 2 && JSON.stringify(book.rows[0].map((c) => c.v)) === JSON.stringify(['ID segment', 'Nội dung thoại tạo ngoài']), 'workbook has exactly the two required columns');
  sheet = book.rows.slice(1).map((r) => [r[0].v, r[1].v]);
} finally { rmSync(dir, { recursive: true, force: true }); }
ok(verifyOverlay({ input, plan, rows, sheet, prompts }).length === 0, `overlay verification: ${verifyOverlay({ input, plan, rows, sheet, prompts }).join(' | ')}`);

/* ---------------- negatives: the gates / verifier must fail when a rule is broken ---------------- */
const mutate = (fn) => { const p = structuredClone(plan); fn(p); return gateFailures(gateReport(p, input, { constraints: [] })).map((g) => g.id); };
const idxVoice = plan.segments.findIndex((s) => s.cuts.some((c) => (c.characters ?? []).includes('CHAR-ELENA')));
const idxPhone = plan.segments.findIndex((s) => s.id === phoneSeg.segmentId);
ok(mutate((p) => { p.segments[idxVoice].cuts[0].action += ' Have I come back to life?'; }).includes('external-audio-routing'), 'negative: internal voice text smuggled into plan text is caught');
ok(mutate((p) => { p.segments[idxPhone].cuts[0].action += ' Elena, pick up. Please.'; }).includes('external-audio-routing'), 'negative: off-screen dialogue text smuggled into the prompt is caught');
ok(mutate((p) => { p.segments[idxPhone].cuts[0].action += ' Mara tells her to pick up the phone right now.'; }).every((id) => id !== 'dialogue-verbatim'), 'a visual paraphrase is not a verbatim dialogue line (judged by the real-model test, not by a gate)');
const withDialogue = prompts[idxPhone].replace('Dialogue: none', `Dialogue:\n- @CHAR-MARA, urgent: "${PHONE}"`);
ok(gateFailures(gateReport(plan, input, { constraints: [], prompts: new Map([[plan.segments[idxPhone].id, withDialogue]]) })).some((g) => g.id === 'dialogue-verbatim' || g.id === 'external-audio-routing'), 'negative: an external dialogue line inserted into the prompt as speech is caught');
ok(mutate((p) => { p.segments[0].cuts[0].seconds += 4; }).includes('segment-cap'), 'negative: content above 9s is caught');
ok(mutate((p) => { p.segments[0].music = 'soft piano'; }).includes('protocol-clean'), 'negative: background music is caught');
ok(gateFailures(gateReport(plan, input, { constraints: [], prompts: new Map([[plan.segments[0].id, prompts[0].replace('No background music.', 'Soft piano under the scene.')]]) })).some((g) => g.id === 'prompt-schema'), 'negative: an edited prompt on disk is audited');
const bad = structuredClone(plan);
bad.segments[0].cuts.pop();
ok(gateFailures(gateReport(bad, input, { constraints: [] })).some((g) => g.id === 'beat-coverage'), 'negative: an unclaimed beat is caught');
const guardUnit = units.find((u) => u.text === GUARD_LINE);
const guardIdx = plan.segments.findIndex((s) => s.id === guardUnit.segmentId);
ok(mutate((p) => { p.segments[guardIdx].cuts.forEach((c) => { c.incidentals = []; }); }).includes('reference-manifest'), 'negative: a visible incidental speaker who is not listed on screen in the cut is caught');
ok(mutate((p) => { p.segments[guardIdx].cuts[0].incidentals.push('INC-NOBODY'); }).includes('reference-manifest'), 'negative: an incidental role the scene does not have is caught');
const strayGuard = { order: 99, segmentId: guardUnit.segmentId, scene: guardUnit.scene, beat: guardUnit.beat, sourceBeat: 2, kind: 'line', voice: null, speaker: null, speakerLabel: 'GUARD', cls: null, channel: null, text: GUARD_LINE, split: null };
ok(verifyOverlay({ input, plan, rows: [...rows, strayGuard], prompts }).some((f) => /on-screen dialogue/.test(f)), "negative: a visible incidental character's dialogue placed in the voice overlay is caught");
ok(verifyOverlay({ input, plan, rows: rows.filter((_, i) => i !== 2), prompts }).length > 0, 'negative: a row deleted from the voice overlay is caught');
ok(verifyOverlay({ input, plan, rows: [...rows.slice(0, 3), rows[2], ...rows.slice(3)], prompts }).length > 0, 'negative: a duplicated row is caught');
const onScreenUnit = units.find((u) => u.text === 'You signed it.');
const stray = { order: 99, segmentId: onScreenUnit.segmentId, scene: onScreenUnit.scene, beat: onScreenUnit.beat, sourceBeat: 2, kind: 'line', voice: null, speaker: onScreenUnit.speaker, speakerLabel: null, cls: null, channel: 'on_screen', text: onScreenUnit.text, split: null };
ok(verifyOverlay({ input, plan, rows: [stray, ...rows], prompts }).some((f) => /on-screen dialogue/.test(f)), 'negative: on-screen dialogue placed in the voice overlay is caught');
const tampered = prompts.map((p, i) => (i === idxPhone ? `${p}\n- @CHAR-MARA: "${PHONE}"` : p));
ok(verifyOverlay({ input, plan, rows, prompts: tampered }).length > 0, 'negative: external dialogue put back into a video prompt is caught by the overlay verifier');
ok(verifyOverlay({ input, plan, rows, sheet: [...sheet.slice(1)], prompts }).length > 0, 'negative: a workbook that lost a row is caught');

/* ---------------- regression: WARDROBE CONTINUITY LOCK + DIALOGUE DELIVERY (deterministic rules only, never model behaviour) ---------------- */
{
  const COLD = 'answers after a short beat, very softly and slowly, almost gentle but completely final; keeps the volume low, stresses ‘Not’ and lets the pitch fall on ‘anymore’ with no warmth in the last word';
  const ACCUSE = 'quiet and exact with no rush, the breath held; stresses ‘trusted’, then lets ‘us’ land colder and lower as the pitch drops';
  const GRIEF = 'breath catching before the first word, the attack weak and the pace halting; lets ‘gone’ break softly on the exhale and trail off without fading out of hearing';
  const SPEAKER_A = 'compressed and fast, the attack hard on ‘fire’, the breath short and the pitch climbing toward the end';
  const SPEAKER_B = 'answers immediately but very quietly, slow and level, the volume dropping further on ‘ashes’ with a downward cadence';
  const ACROSS = 'steady and low, one continuous breath of a line, stressing ‘chance’ and ‘watch’, the pitch lowering gradually and the last words landing without a pause';
  const CUT_LINE = 'I gave you every chance to leave and you stayed to watch it burn.';
  const wChars = [
    { id: 'CHAR-ELENA', name: 'Elena Laurent', aliases: ['Elena'], reference: 'refs/CHAR-ELENA.png' },
    { id: 'CHAR-DANTE', name: 'Dante Moretti', aliases: ['Dante'], reference: 'refs/CHAR-DANTE.png' },
  ];
  const wScript = { title: 'Wardrobe and delivery', scenes: [
    { id: 'W-1', location: 'LOC-OFFICE', time: 'NIGHT', beats: [{ action: 'Elena crosses the office.' }, { speaker: 'CHAR-DANTE', line: 'Not anymore.', delivery: COLD }, { speaker: 'CHAR-ELENA', line: 'You trusted us.', delivery: ACCUSE }] },
    { id: 'W-2', location: 'LOC-CAR', time: 'NIGHT', beats: [{ action: 'Elena sits in the back of the car with Dante.' }, { speaker: 'CHAR-ELENA', line: 'He is gone.', delivery: GRIEF }] },
    { id: 'W-3', location: 'LOC-BEDROOM', time: 'LATE NIGHT', beats: [{ action: 'Elena enters the bedroom and sits on the bed.' }, { speaker: 'CHAR-ELENA', line: 'He is gone.', delivery: GRIEF }] },
    { id: 'W-4', location: 'LOC-OFFICE', time: 'MORNING', beats: [{ action: 'Elena returns to the office in a black evening gown.' }, { speaker: 'CHAR-DANTE', line: 'Fire takes everything.', delivery: SPEAKER_A }, { speaker: 'CHAR-ELENA', line: 'Not the ashes.', delivery: SPEAKER_B }] },
    { id: 'W-5', location: 'LOC-OFFICE', time: 'MORNING', beats: [{ action: 'Dante faces Elena across the desk.' }, { speaker: 'CHAR-DANTE', line: CUT_LINE, delivery: ACROSS }] },
  ] };
  const wIn = adaptInput({ script: wScript, characters: wChars, locations: ['OFFICE', 'CAR', 'BEDROOM'].map((n) => ({ id: `LOC-${n}`, name: n.toLowerCase(), reference: `refs/LOC-${n}.png` })) });
  wIn.scenes.find((x) => x.id === 'W-4').wardrobe = [{ id: 'WS-TEST-GOWN', who: 'CHAR-ELENA', state: 'a black evening gown' }];
  const wPlan = fill(seedPlan(wIn), wIn);
  const wCompiled = compilePlan(wIn, wPlan, { constraints: [] });
  const wGates = (p) => gateFailures(gateReport(p, wIn, { constraints: [] })).map((g) => g.id);
  const sceneSegs = (id) => wCompiled.filter((c) => wPlan.segments.find((s) => s.id === c.segmentId).scene === id);
  const LOCK = 'WARDROBE CONTINUITY LOCK: Treat each supplied character reference as authoritative for the character\'s current wardrobe. Preserve garment type, color, fabric appearance, layers, fit, neckline, sleeve length, visible jewelry and accessories exactly unless the source explicitly requires a wardrobe change. Do not change, restyle, add or remove clothing because of location, time of day, weather, mood or action.';
  ok(wGates(wPlan).length === 0, `wardrobe/delivery fixture: all gates pass (${gateFailures(gateReport(wPlan, wIn, { constraints: [] })).map((g) => `${g.id}: ${g.detail}`).join(' | ')})`);
  // 1 office -> car: the lock is in every segment with a CHAR reference, the outfit wording is the reference's, no wardrobe state invented
  for (const c of [...sceneSegs('W-1'), ...sceneSegs('W-2')]) {
    ok(c.prompt.split('\n').includes(LOCK), `${c.segmentId}: WARDROBE CONTINUITY LOCK present (office and car alike)`);
    ok(!c.prompt.includes('Source-supported wardrobe') && c.prompt.includes('the complete current outfit: garment type, color, fabric, layers, fit, neckline, sleeve length, jewelry, accessories and visible shoes.'), `${c.segmentId}: the reference image owns the outfit (no wardrobe state, full outfit wording)`);
  }
  ok(/location, time of day, weather, mood or action/.test(LOCK) && sceneSegs('W-2')[0].manifest.some((m) => m.id === 'LOC-CAR'), 'the car scene is a different location and keeps the same lock');
  // 2 bedroom: no automatic sleepwear; the model is told explicitly, and plan text that changes clothes is caught
  ok(sceneSegs('W-3').every((c) => c.prompt.split('\n').includes(LOCK) && /because of location, time of day, weather, mood or action/.test(c.prompt)), 'bedroom: the prompt explicitly forbids re-dressing because of location, time of day, weather, mood or action');
  const bedIdx = wPlan.segments.findIndex((s) => s.scene === 'W-3');
  const wMut = (idx, fn) => { const p = structuredClone(wPlan); fn(p.segments[idx]); return wGates(p); };
  ok(wMut(bedIdx, (s) => { s.cuts[0].action += ' She changes into her pajamas.'; }).includes('identity-descriptors'), 'negative: plan text that changes the outfit in the bedroom (no such source beat) is caught');
  ok(wMut(bedIdx, (s) => { s.cuts[0].action += ' She takes off her jacket.'; }).includes('identity-descriptors'), 'negative: taking off a garment the source never mentions is caught');
  // 3 explicit, source-supported wardrobe change: the new state is bound, locked, named in CONSTRAINTS; other characters keep their reference outfit
  const gala = sceneSegs('W-4')[0];
  ok(gala.wardrobe.length === 1 && gala.wardrobe[0].who === 'CHAR-ELENA' && gala.prompt.includes('Source-supported wardrobe for @CHAR-ELENA in this video: a black evening gown.'), 'explicit source-supported wardrobe change: the new state is stated for that character');
  ok(gala.prompt.includes('@CHAR-ELENA\nAuthoritative identity reference.\nPreserve face, facial proportions, apparent age, hair and body proportions; the wardrobe is the source-supported state stated in CONSTRAINTS.') && gala.prompt.includes('@CHAR-DANTE\nAuthoritative identity reference.\nPreserve face, facial proportions, apparent age, hair, body proportions and the complete current outfit'), 'each character is bound to the right wardrobe: the stated state for one, the reference outfit for the other');
  ok(gala.prompt.split('\n').includes(LOCK) && wMut(wPlan.segments.findIndex((s) => s.scene === 'W-4'), (s) => { s.cuts[0].action += ' She puts on a coat.'; }).includes('identity-descriptors'), 'a source-supported state is locked too; an unsupported change on top of it is still caught');
  const srcOk = structuredClone(wIn); srcOk.scenes.find((x) => x.id === 'W-4').beats[0].text += ' She puts on a coat.';
  const coatPlan = structuredClone(wPlan); coatPlan.segments.find((x) => x.scene === 'W-4').cuts[0].action += ' She puts on a coat.';
  ok(!gateFailures(gateReport(coatPlan, srcOk, { constraints: [] })).some((g) => g.id === 'identity-descriptors') && gateFailures(gateReport(coatPlan, wIn, { constraints: [] })).some((g) => g.id === 'identity-descriptors'), 'a clothing change the source scene states is allowed; the same change without source support is caught');
  // 4 cold short reply
  const coldPrompt = sceneSegs('W-1')[0].prompt;
  ok(coldPrompt.includes(`- @CHAR-DANTE, ${COLD}: "Not anymore."`) && /pace|slowly/.test(COLD) && /volume/.test(COLD) && /pitch/.test(COLD) && /stress/.test(COLD) && /short beat/.test(COLD), 'cold short reply: pace, volume, stress, pitch and pause are all directed, the dialogue stays exact');
  ok(wMut(0, () => {}).length === 0 && ((() => { const p = structuredClone(wIn); p.scenes[0].beats[1].delivery = 'cold, quiet, controlled'; return gateFailures(gateReport(wPlan, p, { constraints: [] })).some((g) => g.id === 'dialogue-delivery'); })()), 'negative: a delivery made only of mood words ("cold, quiet, controlled") fails the dialogue-delivery gate');
  ok(((() => { const p = structuredClone(wIn); p.scenes[0].beats[1].delivery = ''; return gateFailures(gateReport(wPlan, p, { constraints: [] })).some((g) => g.id === 'dialogue-delivery'); })()), 'negative: a missing delivery fails the dialogue-delivery gate');
  // 5 emotional accusation: vocal attack + emphasis; stress is outside the quoted dialogue and only on real words of the line
  ok(coldPrompt.includes(`: "You trusted us."`) && !coldPrompt.includes('"You TRUSTED us."') && ACCUSE.includes('‘trusted’'), 'emotional accusation: the stress is instruction text outside the exact quoted dialogue');
  ok(((() => { const p = structuredClone(wIn); p.scenes[0].beats[2].delivery = ACCUSE.replace('‘trusted’', '‘betrayed’'); return gateFailures(gateReport(wPlan, p, { constraints: [] })).some((g) => g.id === 'dialogue-delivery' && /stress mark/.test(g.detail)); })()), 'negative: a stress mark on a word that is not in the line is caught');
  // 6 grief / shock: breath + rhythm without becoming unintelligible
  ok(/breath catching/.test(GRIEF) && /halting/.test(GRIEF) && /trail off without fading out of hearing/.test(GRIEF) && gateFailures(gateReport(wPlan, wIn, { constraints: [] })).length === 0, 'grief / shock: breath and rhythm are directed and the words stay audible');
  // 7 two speakers in one segment
  const two = sceneSegs('W-4')[0];
  const dl = two.prompt.split('\n').map(dialogueParts).filter(Boolean);
  ok(dl.length === 2 && dl[0].prefix.includes(SPEAKER_A) && dl[1].prefix.includes(SPEAKER_B) && SPEAKER_A !== SPEAKER_B && dl[0].prefix.startsWith('- @CHAR-DANTE') && dl[1].prefix.startsWith('- @CHAR-ELENA'), 'two speakers in one segment: each has their own delivery, in turn order');
  ok(two.prompt.includes('Speakers take turns in the written order, each with their own delivery, and do not talk over one another.'), 'two speakers: the turn-taking AUDIO line is present (and only with two or more speakers)');
  ok(!sceneSegs('W-2')[0].prompt.includes('Speakers take turns'), 'one speaker: no turn-taking line');
  ok(two.prompt.includes('Spoken lines keep natural breath, phrase rhythm and emotional stress, never a neutral text-to-speech cadence.') && two.prompt.includes('Vocal acoustics: '), 'AUDIO supports the spoken performance (natural breath / rhythm / stress, vocal acoustics) without duplicating the dialogue');
  ok(sceneSegs('W-1').concat(sceneSegs('W-2'), sceneSegs('W-3')).filter((c) => !c.prompt.split('\n').some((l) => dialogueParts(l))).every((c) => !c.prompt.includes('Vocal acoustics')), 'a segment without on-screen dialogue invents no voice direction');
  // 8 a line that crosses a visual cut: one dialogue line, one continuous delivery, no restart
  const across = sceneSegs('W-5').find((c) => c.prompt.includes(CUT_LINE));
  const acrossSeg = wPlan.segments.find((s) => s.id === across.segmentId);
  ok(acrossSeg.cuts.some((c) => c.continues) && across.prompt.split('\n').filter((l) => dialogueParts(l)).length === 1, 'dialogue across a visual cut: the line is written once, in the cut that owns it');
  ok(across.prompt.includes('in one continuous delivery; pace, pitch, volume and breath do not reset at a cut.') && across.prompt.includes('with the same delivery and no reset of pace, pitch, volume or breath, and no word is repeated, restarted or added.'), 'dialogue across a visual cut: prosody continues, nothing restarts at the cut');
  // external speech keeps its routing: no prosody wording of an external unit reaches a prompt (nothing external in this fixture is spoken on screen)
  ok(wCompiled.every((c) => c.external.length === 0), 'wardrobe/delivery fixture has no external audio and none was invented');
}

/* ---------------- the lead's step: notes prepared from the script, decisions never guessed, a brief generated from the skill's rules ---------------- */
{
  const SN = await import(pathToFileURL(join(TOOLS, 'scene-notes.mjs')).href);
  const act = (n, text) => ({ n, kind: 'action', text });
  const scene = { id: 'S-1', characters: ['CHAR-A', 'CHAR-B'], beats: [
    act(1, 'Ada walks toward Bo along the empty hallway.'),
    act(2, "BUMP!"),
    act(3, "Ada crashes into a tall man. The camera shows only Bo's back, his face not yet revealed."),
    act(4, 'Mrs. Bennett yanks the envelope out of her hand.'),
    { n: 5, kind: 'line', speaker: 'CHAR-A', text: 'LET GO!' },
    act(6, 'Clara keeps holding on.'),
    act(7, 'Bo locks Ada out on the wrong side.'),
    act(8, 'Behind her, the door swings shut.'),
  ] };
  const { auto, candidates } = SN.detectSceneNotes([scene]);
  ok(auto.filter((n) => n.kind === 'camera-placement').length === 1 && auto.find((n) => n.kind === 'camera-placement').beats.join() === '3,3', 'auto notes: the Writer\'s sentence about the camera becomes a camera-placement note (a bump is not a hazard)');
  ok(auto.filter((n) => n.kind === 'hazard').length === 0 && auto.filter((n) => n.kind === 'geometry').length === 1, 'auto notes: no danger is invented for a collision; the positions the script states are quoted for the whole scene');
  ok(candidates.length === 1 && candidates[0].kind === 'contradiction' && candidates[0].beats.join() === '4,6' && /^Mrs\. Bennett yanks/.test(candidates[0].quotes[0].quote), 'decisions: a hold lost in beat 4 and kept in beat 6 is an OPEN contradiction (the quote keeps "Mrs." whole)');
  const dn = mkdtempSync(join(tmpdir(), 'omni-lead-'));
  const lf = join(dn, 'scene-notes.json');
  writeFileSync(lf, JSON.stringify({ schema: 'scene-notes/1', notes: [{ scene: 'S-1', kind: 'contradiction', beats: [4, 6], quotes: candidates[0].quotes, decision: 'the envelope stays in the fist; she clings to the arm', text: 'the beats disagree' }] }));
  ok(SN.loadEffectiveSceneNotes(join(dn, 'absent.json'), [scene]).decisions.length === 1 && SN.loadEffectiveSceneNotes(lf, [scene]).decisions.length === 0, 'effective notes: the decision stays open until a lead note over the same beats carries a decision');
  ok(/DECISION NEEDED/.test(SN.describeDecision(candidates[0])) && /No decision is recorded/.test(SN.describeDecision(candidates[0])) && SN.decisionsForCuts(candidates, [{ beats: [5, 5] }], 'S-1').length === 1 && SN.decisionsForCuts(candidates, [{ beats: [7, 8] }], 'S-1').length === 0, 'decisions: printed on the segments whose cuts touch their beats, with what the author does meanwhile');
  mkdirSync(join(dn, 'source'), { recursive: true });
  const rep = SN.writeSceneNotesReport({ scenes: [scene] }, dn, writeFileSync, (d) => mkdirSync(d, { recursive: true }));
  ok(rep.openDecisions === 1 && /Open decisions \(1\)/.test(readFileSync(join(dn, 'planning', 'SCENE-NOTES-REPORT.md'), 'utf8')) && SN.sceneNotesSummary(rep).some((l) => /DECISION NEEDED S-1 beats 4-6/.test(l)), 'report: written by the skeleton step, lists the decision with the note that would settle it, and the run prints it');
  rmSync(dn, { recursive: true, force: true });

  const P = await import(pathToFileURL(join(TOOLS, 'pipeline.mjs')).href);
  const b = P.renderBrief();
  ok(/^<!-- brief-rules: [0-9a-f]{12} -->/.test(b.text) && b.text.includes(resolve(TOOLS, '..')) && !/\{\{/.test(b.text.replace(/\{\{FILM\}\}/g, '')), 'brief: generated with the stamp of the template and the workspace paths filled in, no placeholder left');
  ok(/A segment marked OPENING writes its own `startState`/.test(b.text) && /DECISION NEEDED/.test(b.text) && /Source fidelity/.test(b.text) && /how a person reacts follows who is speaking to them|Performance chain/.test(b.text), 'brief: it carries the rules of the current skill (scene-change continuity, decisions, source fidelity, the listener)');
  ok(!/`startState` of a segment = where the previous segment ended/.test(b.text), 'brief: the superseded continuity wording of the earlier briefs is absent');
  const bd = mkdtempSync(join(tmpdir(), 'omni-brief-'));
  const bf = join(bd, 'B.md');
  ok(P.briefStatus([bf]).state === 'missing', 'brief status: no file is "missing"');
  writeFileSync(bf, '# written by hand\n');
  ok(P.briefStatus([bf]).state === 'unstamped' && /not generated/.test(P.briefWarning(P.briefStatus([bf]))), 'brief status: a hand-written or copied brief is "unstamped" and the warning says how to regenerate it');
  writeFileSync(bf, '<!-- brief-rules: 000000000000 -->\nold\n');
  ok(P.briefStatus([bf]).state === 'stale' && /older rules/.test(P.briefWarning(P.briefStatus([bf]))), 'brief status: a brief made from other rules is "stale"');
  writeFileSync(bf, b.text);
  ok(P.briefStatus([bf]).state === 'current' && P.briefWarning(P.briefStatus([bf])) === '', 'brief status: the generated brief is "current" and silent');
  rmSync(bd, { recursive: true, force: true });
}


/* ---------------- script lettering (lettering.mjs): exempt from no-names / identity-profile-leak, like dialogue ---------------- */
{
  const { letteringIn, letteringSpans } = await imp('lettering.mjs');
  const spans = (t) => letteringSpans(t).map((x) => `${x.kind}:${x.text}`);
  ok(JSON.stringify(spans('The marquee reads CONGRATULATIONS ELENA LAURENT.')) === JSON.stringify(['text:CONGRATULATIONS ELENA LAURENT.']), 'lettering: an ALL-CAPS run after "reads" is lettering');
  ok(JSON.stringify(spans('One line reads: Never apologizes first. Right hand only.')) === JSON.stringify(['text:Never apologizes first. Right hand only.']), 'lettering: mixed-case text after "reads:" runs to the end of the beat');
  ok(spans('She reads the contract again.').length === 0 && spans('A SECURITY GUARD blocks the doorway of the office.').length === 0, 'lettering: "reads" with no colon and a cue in capitals are not lettering');
  ok(JSON.stringify(letteringIn('Letters read JANE DOE and nothing more.', [{ text: 'JANE DOE. GRADY MEMORIAL. 1996.' }])) === JSON.stringify(['JANE DOE']), 'lettering: a run of whole sentence-chunks of the lettering may appear alone');
  const i4 = structuredClone(input);
  const sc4 = i4.scenes.find((x) => x.id === 'SC-4');
  sc4.beats[0].text += ' The last page reads: ELENA LAURENT. AUBURN WAVES.';
  const seg4 = plan.segments.findIndex((x) => x.scene === 'SC-4' && x.cuts.some((c) => c.beats[0] <= 1 && c.beats[1] >= 1));
  const planWith = (fn) => { const p = structuredClone(plan); fn(p.segments[seg4].cuts[0]); return p; };
  const idsOf = (p, inp) => gateFailures(gateReport(p, inp, { constraints: [] })).map((g) => g.id);
  const lettered = planWith((c) => { c.action += ' The last page reads ELENA LAURENT. AUBURN WAVES.'; });
  const idsL = idsOf(lettered, i4);
  ok(seg4 >= 0 && !idsL.includes('no-names') && !idsL.includes('identity-profile-leak'), `lettering: a name and a profile phrase reproduced from the covered action beat pass no-names and identity-profile-leak (${idsL.join(',')})`);
  ok(idsOf(lettered, input).includes('no-names') && idsOf(lettered, input).includes('identity-profile-leak'), 'lettering: the same text is refused when the script has no such lettering');
  ok(idsOf(planWith((c) => { c.action += ' The last page reads ELENA LAURENT. AUBURN WAVES. Elena Laurent looks at it.'; }), i4).includes('no-names'), 'lettering: a name the author adds beside the lettering is still refused');
  ok(idsOf(planWith((c) => { c.action += ' The last page reads ELENA LAURENT. She has auburn waves.'; }), i4).includes('identity-profile-leak'), 'lettering: a profile phrase outside the lettering is still a leak');
  ok(idsOf(plan, input).every((id) => !['no-names', 'identity-profile-leak'].includes(id)), 'lettering: a plan with no lettering is judged exactly as before');
}

/* ---------------- position lock (continuity.mjs): a continuing segment opens on the previous closing image ---------------- */
{
  const { castTags, lockContinuity, lockOpeningOf, positionLockOn, positionLockSummary } = await imp('continuity.mjs');
  const LOCKED = { ...structuredClone(input), positionLock: 1 };
  const cl = (fn) => { const x = structuredClone(plan); fn(x); return x; };
  const baseSrc = { script: { title: script.title, scenes: expanded.map(({ beats, ...sc }) => ({ ...sc, beats })) }, characters, locations: [{ id: 'LOC-OFFICE', name: 'Office', reference: 'refs/LOC-OFFICE.png' }], props: [{ id: 'PROP-CONTRACT', name: 'contract', reference: 'refs/PROP-CONTRACT.png' }] };
  ok(!positionLockOn(input) && positionLockOn(LOCKED) && !('positionLock' in input), 'position lock: an input without the pin is off (the pin is opt-in)');
  ok(adaptInput({ ...baseSrc, positionLock: 1 }).positionLock === 1 && !('positionLock' in adaptInput({ ...baseSrc, positionLock: 0 })) && checkInput(adaptInput({ ...baseSrc, positionLock: 1 })).length === 0, 'position lock: the adapter writes the pin only when it is 1; the input check accepts it');
  let bad = ''; try { adaptInput({ ...baseSrc, positionLock: 2 }); } catch (e) { bad = e.message; }
  ok(/positionLock/.test(bad), 'position lock: a pin other than 0 or 1 is refused');
  const off = lockContinuity(input, plan);
  ok(off.plan === plan && off.report.on === false, 'position lock: off = the very same plan object comes back');
  const agree = cl((x) => { x.segments.forEach((seg, i) => { if (i > 0 && lockOpeningOf(LOCKED, seg) === null) seg.startState = x.segments[i - 1].endState; }); });
  const same = lockContinuity(LOCKED, agree);
  ok(same.report.counts.replaced === 0 && same.plan !== agree && same.plan.segments.every((x, i) => x.startState === agree.segments[i].startState), 'position lock: states that already agree are not changed');
  const tagged = cl((x) => {
    x.segments[1].endState = '@CHAR-DANTE stands at the window with his back to the door.';
    x.segments[2].startState = '@CHAR-DANTE stands by the desk facing the door.';
  });
  const pre = JSON.stringify(tagged);
  const r = lockContinuity(LOCKED, tagged, { guard: false });
  ok(JSON.stringify(tagged) === pre, 'position lock: the plan given is never changed');
  ok(r.plan.segments[2].startState === tagged.segments[1].endState && r.report.rows[2].changed && r.report.rows[2].carriedFrom === 'E01-02', 'position lock: a continuing segment opens on the previous closing state (the author put Dante at the desk, the closing image has him at the window)');
  ok(openingOf(LOCKED, tagged.segments[6]) === 'scene' && r.plan.segments[6].startState === tagged.segments[6].startState && r.report.rows[6].action === 'kept', 'position lock: a segment that opens a scene keeps its own opening');
  ok(openingOf(LOCKED, tagged.segments[9]) === 'jump' && r.plan.segments[9].startState === tagged.segments[9].startState && lockOpeningOf(LOCKED, tagged.segments[9]) === 'jump', 'position lock: a segment that opens a jump in time keeps its own opening');
  const away = cl((x) => { x.segments[1].endState = '@CHAR-ELENA sits at the desk; @CHAR-DANTE stands at the window.'; x.segments[2].startState = '@CHAR-DANTE stands at the window.'; });
  const rAway = lockContinuity(LOCKED, away, { guard: false });
  ok(castTags(LOCKED, away.segments[2]).has('@CHAR-DANTE') && !castTags(LOCKED, away.segments[2]).has('@CHAR-ELENA') && rAway.plan.segments[2].startState === '@CHAR-DANTE stands at the window.' && rAway.report.rows[2].mode === 'partial', 'position lock: the clause that names a person this segment does not attach is left out, the other clause is copied');
  const added = cl((x) => { x.segments[1].endState = '@CHAR-DANTE stands at the window.'; x.segments[2].startState = '@CHAR-DANTE stands at the window; @CHAR-ELENA waits in the doorway.'; });
  ok(lockContinuity(LOCKED, added, { guard: false }).plan.segments[2].startState === added.segments[2].startState, 'position lock: an opening that shows somebody the closing state did not stays as the author wrote it');
  const withLook = cl((x) => { x.segments[1].endState = '@CHAR-DANTE stands at the window.'; x.segments[2].startState = '@CHAR-DANTE stands by the desk.'; x.segments[2].appearanceChange = 'Dante now wears the dark coat.'; });
  ok(lockContinuity(LOCKED, withLook, { guard: false }).plan.segments[2].startState === withLook.segments[2].startState, 'position lock: a segment that opens a new look keeps its own opening');
  ok(positionLockSummary(r.report)[0].startsWith('POSITION LOCK:') && positionLockSummary(off.report).length === 0, 'position lock: the run summary says how many openings were carried');
  const compiled = compilePlan(LOCKED, r.plan, { constraints: [] });
  ok(compiled[2].prompt.includes('stands at the window with his back to the door') && !compiled[2].prompt.includes('stands by the desk facing the door'), 'position lock: the compiled opening state is the carried text');
}

/* ---------------- speech fusion (planner.fusesWithLine, gate action-with-line): a gesture is made while its line is spoken ---------------- */
{
  const { fusesWithLine, speechFusionOn } = await imp('planner.mjs');
  const DELIV = 'low and measured, the pace unhurried and the breath held even, the volume steady and the last word landing quietly';
  const EL = (line) => ({ speaker: 'CHAR-ELENA', line, delivery: DELIV });
  const DA = (line) => ({ speaker: 'CHAR-DANTE', line, delivery: DELIV });
  const LONGER = 'You always knew exactly what it would cost me, and you let me sign the page anyway, every single time.'; // 19 words: 7.6s
  const fusionBeats = [
    { action: 'Rain runs down the dark office window.' }, // 1 establishing: names nobody
    { action: 'Elena points at Dante.' }, // 2 names the speaker of beat 3
    EL('You signed it.'), // 3
    { action: 'Dante slams the contract on the desk.' }, // 4 names the speaker of beat 5
    DA(LONGER), // 5 long: the fused unit is a run of two cuts
    { action: 'Mara watches from the doorway.' }, // 6 names Mara, the line after it is Elena's
    EL('Leave.'), // 7
    { action: 'Elena looks at her phone.' }, // 8 the line after it is spoken on the phone
    { speaker: 'CHAR-MARA', line: 'Pick up.', delivery: 'urgent', channel: 'on_phone' }, // 9
    { action: 'Elena stares at the last page.' }, // 10 the line after it is a thought
    { voice: 'internal_voice', speaker: 'CHAR-ELENA', line: 'I should have run.' }, // 11
    { action: 'Rain keeps falling on the glass.' }, // 12 names nobody
    DA('Go.'), // 13 short: it never pulls the fusing action after it into its own cut
    { action: 'Elena slaps Dante across the desk.' }, // 14
    EL('Never.'), // 15
    { action: 'Two hours later, Dante raises his glass toward Elena.' }, // 16 opens a jump, names the speaker of beat 17
    DA('To the end of it.'), // 17
  ];
  const fusionSrc = (beats, extra = {}) => ({ script: { title: 'Fusion', scenes: [{ id: 'SC-1', location: 'LOC-OFFICE', time: 'NIGHT', beats }] }, characters, locations: [{ id: 'LOC-OFFICE', name: 'Office', reference: 'refs/LOC-OFFICE.png' }], ...extra });
  const old = adaptInput(fusionSrc(fusionBeats));
  const pinned = adaptInput(fusionSrc(fusionBeats, { speechFusion: 1 }));
  const sc = pinned.scenes[0];
  // the pin: written only when 1, 0 / absent write nothing, anything else is refused, the input check accepts it
  ok(pinned.speechFusion === 1 && !('speechFusion' in old) && !('speechFusion' in adaptInput(fusionSrc(fusionBeats, { speechFusion: 0 }))) && checkInput(pinned).length === 0 && checkInput(old).length === 0, 'speech fusion: the adapter writes the pin only when it is 1; the input check accepts it');
  let badPin = ''; try { adaptInput(fusionSrc(fusionBeats, { speechFusion: 2 })); } catch (e) { badPin = e.message; }
  ok(/speechFusion/.test(badPin) && checkInput({ ...pinned, speechFusion: 2 }).some((m) => /speechFusion/.test(m)), 'speech fusion: a pin other than 0 or 1 is refused');
  ok(speechFusionOn(pinned) && !speechFusionOn(old) && !speechFusionOn({ ...old, speechFusion: 0 }), 'speech fusion: only an input carrying the pin is on');
  // which pairs fuse: the action names the on-screen speaker of the line right after it
  const fusing = sc.beats.map((_, k) => k + 1).filter((k) => fusesWithLine(pinned, sc, k));
  ok(fusing.join() === '2,4,14,16', `speech fusion: an action fuses only with the line of the on-screen speaker it names (got ${fusing.join()})`);
  ok(!fusesWithLine(pinned, sc, 1) && !fusesWithLine(pinned, sc, 6) && !fusesWithLine(pinned, sc, 8) && !fusesWithLine(pinned, sc, 10), 'speech fusion: an establishing paragraph, another person\'s action, a phone line and a thought never fuse');
  // seed: the fused unit is one unit whose cuts all claim [a, a+1]; seconds = max, not the sum; the first cut owns the beats; a run of continues cuts when > 5s
  const planOld = seedPlan(old);
  const planNew = seedPlan(pinned);
  const cutsOf = (pl) => pl.segments.flatMap((s) => s.cuts.map((c) => ({ seg: s.id, beats: c.beats.join('-'), seconds: c.seconds - (c.endHold?.seconds ?? 0), cont: Boolean(c.continues) })));
  const shape = (pl) => cutsOf(pl).map((c) => `${c.beats}${c.cont ? 'c' : ''}`).join(' ');
  ok(shape(planOld).includes('2-2') && !shape(planOld).includes('2-3') && !shape(planOld).includes('4-5c'), `speech fusion: an unpinned input keeps the action and the line in separate cuts (${shape(planOld)})`);
  ok(shape(planNew) === '1-1 2-3 4-5 4-5c 6-6 7-8 9-10 11-12 13-13 14-15 16-17', `speech fusion: the fused skeleton claims each pair together, the second cut of the long pair continues it (${shape(planNew)})`);
  const cut23 = cutsOf(planNew).find((c) => c.beats === '2-3');
  const run45 = cutsOf(planNew).filter((c) => c.beats === '4-5');
  ok(cut23.seconds === 2.5 && run45.length === 2 && !run45[0].cont && run45[1].cont && run45.reduce((n, c) => n + c.seconds, 0) === 8, `speech fusion: a unit takes the longer of the gesture (2.5s) and the line, not the sum (${cut23.seconds}s; the long pair ${run45.map((c) => c.seconds).join('+')}s)`);
  ok(planNew.segments.every((s) => contentSeconds(s) <= 9 + 1e-9 && s.cuts.every((c) => c.seconds - (c.endHold?.seconds ?? 0) <= 5 + 1e-9 && c.seconds - (c.endHold?.seconds ?? 0) >= 2 - 1e-9)), 'speech fusion: the 9s content ceiling and the 2-5s cut length hold');
  // packing: a unit is whole (never divided by a segment boundary), a jump still opens a segment, every beat is covered once in order
  const owned = planNew.segments.flatMap(ownedBeats);
  ok(JSON.stringify(owned) === JSON.stringify(sc.beats.map((b) => b.n)), 'speech fusion: every beat is covered exactly once, in order');
  const segOfCut = (beats) => new Set(planNew.segments.filter((s) => s.cuts.some((c) => c.beats.join('-') === beats)).map((s) => s.id));
  ok(['2-3', '4-5', '14-15', '16-17'].every((b) => segOfCut(b).size === 1), 'speech fusion: a fused unit is never divided by a segment boundary');
  ok(planNew.segments.find((s) => s.cuts.some((c) => c.beats.join('-') === '16-17')).cuts[0].beats[0] === 16, 'speech fusion: a fused unit that opens with a jump in time still opens its own segment');
  const cutShape = shape(planNew);
  ok(/ 13-13 14-15/.test(` ${cutShape}`), 'speech fusion: a short line does not pull the fusing action after it into its own cut');
  // the gates: a filled plan passes them all, the new gate exists only on a pinned run
  const filledNew = fill(structuredClone(planNew), pinned);
  const gNew = gateReport(filledNew, pinned, { constraints: [] });
  ok(gateFailures(gNew).length === 0, `speech fusion: every gate passes on a filled fused plan: ${gateFailures(gNew).map((g) => `${g.id}: ${g.detail}`).join(' | ')}`);
  ok(gNew.some((g) => g.id === 'action-with-line' && g.ok), 'speech fusion: the action-with-line gate exists and passes on a pinned run');
  const gOld = gateReport(fill(structuredClone(planOld), old), old, { constraints: [] });
  ok(gateFailures(gOld).length === 0 && !gOld.some((g) => g.id === 'action-with-line'), 'speech fusion: an unpinned run has no such gate and passes as before');
  ok(['segment-packing', 'beat-coverage', 'segment-cap', 'cut-length', 'dialogue-fit', 'no-padding'].every((id) => gNew.find((g) => g.id === id)?.ok), 'speech fusion: packing, coverage, cap, cut-length, dialogue-fit and no-padding all hold for the fused skeleton');
  // negative: the same pair claimed by two cuts (the gesture first, the words after) fails the new gate
  const apart = structuredClone(filledNew);
  const sA = apart.segments.find((s) => s.cuts.some((c) => c.beats.join('-') === '2-3'));
  const iA = sA.cuts.findIndex((c) => c.beats.join('-') === '2-3');
  sA.cuts.splice(iA, 1, { ...structuredClone(sA.cuts[iA]), beats: [2, 2], seconds: 2.5 }, { ...structuredClone(sA.cuts[iA]), beats: [3, 3], seconds: 2 });
  const gApart = gateFailures(gateReport(apart, pinned, { constraints: [] }));
  ok(gApart.some((g) => g.id === 'action-with-line' && /beat 2 /.test(g.detail) && /beat 3/.test(g.detail)), `negative: an action that names the speaker and the line right after it in different cuts fails action-with-line (${gApart.map((g) => g.id).join()})`);
  ok(gateFailures(gateReport(apart, old, { constraints: [] })).every((g) => g.id !== 'action-with-line'), 'negative control: the same split plan on an unpinned input is not judged by that gate');
  // the compiler: the fused cut carries the gesture (the author's Action) AND the words in ONE timeline block; the continuing cut carries the speech on
  const compiledNew = compilePlan(pinned, filledNew, { constraints: [] });
  const blocks = (prompt) => (prompt.split('\n\n\n').find((x) => x.startsWith('TIMELINE\n\n')) ?? '').split('\n\n').filter((x) => /^\[[\d.]+-[\d.]+s\]/.test(x));
  const fusedBlock = blocks(compiledNew[filledNew.segments.findIndex((s) => s.cuts.some((c) => c.beats.join('-') === '2-3'))].prompt).find((b) => /You signed it/.test(b));
  ok(fusedBlock && /^Action: /m.test(fusedBlock) && /^Dialogue:\n- @CHAR-ELENA/m.test(fusedBlock), 'speech fusion: the compiled cut shows the Action and the spoken line in the same timeline block');
  const longBlocks = blocks(compiledNew[filledNew.segments.findIndex((s) => s.cuts.some((c) => c.beats.join('-') === '4-5'))].prompt);
  const firstOf = longBlocks.findIndex((b) => /^Dialogue:\n- @CHAR-DANTE/m.test(b));
  ok(firstOf >= 0 && /Action: /.test(longBlocks[firstOf]) && /Dialogue continuation: /m.test(longBlocks[firstOf + 1] ?? ''), 'speech fusion: the first cut of a long pair carries the gesture and the line, the next one the continuation');
}

/* ---------------- scene staging (scene-staging.mjs): the sheet that anchors the position lock ---------------- */
{
  const SS = await import(pathToFileURL(join(TOOLS, 'scene-staging.mjs')).href);
  const dir = mkdtempSync(join(tmpdir(), 'omni-staging-'));
  const sc = input.scenes.find((x) => (x.characters ?? []).length >= 2) ?? input.scenes[0];
  const who = sc.characters[0];
  const file = join(dir, 'scene-staging.json');
  const write = (list) => writeFileSync(file, JSON.stringify({ schema: 'scene-staging/1', scenes: list }));
  ok(SS.loadSceneStaging(join(dir, 'none.json'), input.scenes).errors.length === 0, 'scene staging: no file is no sheets and no error');
  write([{ scene: sc.id, origin: 'ai', why: 'the script does not place anyone', positions: [{ who, place: 'at the desk', facing: 'the door' }] }]);
  const good = SS.loadSceneStaging(file, input.scenes);
  ok(good.errors.length === 0 && good.entries.length === 1 && good.entries[0].beat === 1 && /AI-CHOSEN/.test(SS.describeStaging(good.entries[0])), 'scene staging: a sheet the AI chose loads and says so when printed');
  write([{ scene: sc.id, origin: 'script', quote: 'words the script never says', positions: [{ who, place: 'at the desk' }] }]);
  ok(SS.loadSceneStaging(file, input.scenes).errors.some((e) => /verbatim/.test(e)), 'scene staging: a "script" sheet needs a verbatim quote');
  write([{ scene: sc.id, origin: 'ai', why: 'x', positions: [{ who: 'CHAR-NOT-HERE', place: 'at the desk' }] }]);
  ok(SS.loadSceneStaging(file, input.scenes).errors.some((e) => /not a character of scene/.test(e)), 'scene staging: a character that is not in the scene is refused');
  ok(SS.stagingCoverage(input, good.entries).missing.every((id) => id !== sc.id), 'scene staging: coverage does not list a scene that has a sheet');
  rmSync(dir, { recursive: true, force: true });
}

/* ---------------- prompt mode compact (protocol.isCompact / bindingLines, omni-prompt/4 only): the same rules, what the prompt already says elsewhere is not said twice ---------------- */
{
  const PR = await imp('protocol.mjs');
  const { adaptInput: adapt, checkInput: check } = await imp('adapter.mjs');
  const cs = [
    { id: 'CHAR-RIA', name: 'Ria Vale', aliases: ['Ria'], reference: 'refs/CHAR-RIA.png' },
    { id: 'CHAR-LEO', name: 'Leo Marsh', aliases: ['Leo'], reference: 'refs/CHAR-LEO.png' },
    { id: 'CHAR-MARA', name: 'Mara Cole', aliases: ['Mara'], reference: 'refs/CHAR-MARA.png' },
  ];
  const beats = [
    { action: 'Mara watches as Leo leans over the table toward Ria.' },
    { speaker: 'CHAR-LEO', line: 'You signed it. Who benefits from that signature?' },
    { speaker: 'CHAR-RIA', line: 'I signed nothing.' },
  ];
  const src = (extra = {}) => ({ script: { title: 'Compact fixture', scenes: [{ id: 'S-HEARING', location: 'LOC-ROOM', time: 'DAY', beats: structuredClone(beats) }] }, characters: cs, locations: [{ id: 'LOC-ROOM', name: 'room', reference: 'refs/LOC-ROOM.png' }], props: [], promptBuilder: 'omni-prompt/4', ...extra });
  const full = adapt(src());
  const compact = adapt(src({ promptMode: 'compact' }));
  const giveWardrobe = (inp) => { inp.scenes[0].wardrobe = [{ id: 'WS-TEST-SUIT', who: 'CHAR-LEO', state: 'a grey suit with the jacket buttoned' }]; return inp; };
  // the pin
  ok(compact.promptMode === 'compact' && !('promptMode' in full) && !('promptMode' in adapt(src({ promptMode: 'full' }))) && JSON.stringify(full) === JSON.stringify(adapt(src({ promptMode: 'full' }))), 'prompt mode: the adapter writes the key only for compact; absent and "full" are the same input');
  ok(check(compact).length === 0 && check(full).length === 0, 'prompt mode: the input check accepts a compact omni-prompt/4 input');
  const refused = (extra) => { try { adapt(src(extra)); return ''; } catch (e) { return e.message; } };
  ok(/promptMode/.test(refused({ promptMode: 'tiny' })) && /omni-prompt\/4/.test(refused({ promptMode: 'compact', promptBuilder: 'omni-prompt/3' })) && /omni-prompt\/4/.test(refused({ promptMode: 'compact', promptBuilder: undefined })), 'prompt mode: an unknown mode, and compact on a builder other than omni-prompt/4, are refused');
  const v3 = adapt(src({ promptBuilder: 'omni-prompt/3' }));
  ok(check({ ...compact, promptMode: 'tiny' }).some((m) => /promptMode/.test(m)) && check({ ...v3, promptMode: 'compact' }).some((m) => /promptMode/.test(m)), 'prompt mode: the input check refuses a bad mode and compact on omni-prompt/3');
  ok(PR.isCompact(compact) && !PR.isCompact(full) && !PR.isCompact({ ...v3, promptMode: 'compact' }), 'prompt mode: only an omni-prompt/4 input carrying the pin is compact (a forged key on v3 is ignored)');
  // an authored plan (the skeleton does not depend on the mode)
  const CUTS = [
    { action: '@CHAR-MARA watches from the end of the table as @CHAR-LEO leans over it toward @CHAR-RIA, his eyes fixed on her.',
      performance: [{ who: 'CHAR-LEO', stimulus: 'her silence', reaction: 'his eyes narrow in a smug, contemptuous half-smile', shift: 'mock patience turns into a public taunt', response: 'he leans over the table toward her' }, { who: 'CHAR-RIA', stimulus: 'his leaning in', reaction: 'she looks up bewildered, brows drawn together, eyes on him', shift: 'shock turns into confusion', response: 'she holds his stare' }, { who: 'CHAR-MARA', stimulus: 'the taunt', reaction: 'she watches from the end of the table with her lips pressed tight', shift: 'unease turns into resolve', response: 'she keeps her eyes on him' }] },
    { dialogueIntent: { 2: 'taunts her about the signature, then presses her to name who benefits' }, dialogueDelivery: { 2: 'scornful and smug, fast and flowing, hard hit on ‘signed’; then louder and commanding on ‘Who’' },
      action: '@CHAR-LEO presses across the table with his eyes on @CHAR-RIA, a smug half-smile as he waits for the room to side with him.',
      performance: [{ who: 'CHAR-LEO', stimulus: 'her silence', reaction: 'his eyes narrow in a smug, contemptuous half-smile', shift: 'mock patience turns into a public taunt', response: 'he looks along the table to make the room share it' }, { who: 'CHAR-RIA', stimulus: 'the accusation', reaction: 'she looks up bewildered, brows drawn together, eyes on him', shift: 'shock turns into confusion', response: 'she holds his stare' }] },
    { dialogueIntent: { 3: 'stammers a confused denial' }, dialogueDelivery: { 3: 'confused and defensive, one beat of hesitation before speaking, low and flat, pitch rising on ‘nothing’' },
      action: '@CHAR-RIA answers after a beat with a bewildered frown, eyes on @CHAR-LEO.',
      performance: [{ who: 'CHAR-RIA', stimulus: 'the accusation hanging in the room', reaction: 'she answers with a puzzled frown, eyes on him', shift: 'confusion turns into worry', response: 'she does not look away' }] },
  ];
  const authorPlan = (inp, order) => {
    const p = seedPlan(inp);
    const seg = p.segments[0];
    seg.blocking = 'In @LOC-ROOM, @CHAR-LEO stands at the table facing @CHAR-RIA, who sits across from him';
    seg.startState = 'The room waits after the evidence on the wall screen';
    seg.endState = '@CHAR-LEO at the table with his eyes lowered and his mouth set, @CHAR-RIA facing him with her frown held';
    seg.soundscape = 'Faint air-conditioning hum';
    seg.music = '';
    seg.voiceAcoustics = 'A dry boardroom acoustic: raised voices stay clear and punchy at table distance.';
    seg.intent = '@CHAR-LEO is using the signature to humiliate her in front of the room';
    seg.cuts.forEach((cut, i) => {
      const c = CUTS[i];
      Object.assign(cut, { size: 'medium', camera: 'static', stability: 'stable', lens: '50mm', cameraPosition: 'across the table at eye level', composition: 'the faces around the table', eyeline: 'each looks at the other', focus: 'faces sharp' });
      cut.characters = i === 0 ? order : i === 1 ? ['CHAR-LEO', 'CHAR-RIA'] : ['CHAR-RIA'];
      cut.action = c.action; cut.performance = c.performance; cut.dialogueDelivery = c.dialogueDelivery ?? {}; if (c.dialogueIntent) cut.dialogueIntent = c.dialogueIntent;
      if (cut.endHold) cut.endHold = { ...cut.endHold, state: '@CHAR-LEO with his eyes lowered, @CHAR-RIA facing him' };
    });
    return p;
  };
  const fails = (plan, inp, ctx = {}) => gateFailures(gateReport(plan, inp, { constraints: [], ...ctx }));
  const secOf = (prompt, t) => parseSections(prompt).find((x) => x.title === t)?.body ?? '';
  const flat = (p) => p.replace(/\n/g, ' ');
  const lines = (p) => p.split('\n').filter((l) => /^- @CHAR-.*: ".*"$/.test(l));
  const ranges = (p) => (p.match(/^\[[\d.]+-[\d.]+s\]$/gm) ?? []).join('|');
  for (const [name, order, stated] of [['grouped run + stated character', ['CHAR-RIA', 'CHAR-MARA', 'CHAR-LEO'], true], ['stated character first', ['CHAR-LEO', 'CHAR-RIA', 'CHAR-MARA'], true], ['stated character between two plain ones', ['CHAR-RIA', 'CHAR-LEO', 'CHAR-MARA'], true], ['three plain characters', ['CHAR-RIA', 'CHAR-LEO', 'CHAR-MARA'], false]]) {
    const fi = structuredClone(full); const ci = structuredClone(compact);
    if (stated) { giveWardrobe(fi); giveWardrobe(ci); }
    const fp = authorPlan(fi, order); const cp = authorPlan(ci, order);
    const ff = fails(fp, fi); const cf = fails(cp, ci);
    ok(ff.length === 0 && cf.length === 0, `prompt mode (${name}): every gate passes in full AND in compact (${[...ff, ...cf].map((g) => `${g.id}: ${g.detail}`).join(' | ')})`);
    const F = compilePlan(fi, fp, { constraints: [] })[0]; const C = compilePlan(ci, cp, { constraints: [] })[0];
    ok(JSON.stringify(F.manifest) === JSON.stringify(C.manifest) && JSON.stringify(lines(F.prompt)) === JSON.stringify(lines(C.prompt)) && lines(C.prompt).length === 2 && ranges(F.prompt) === ranges(C.prompt), `prompt mode (${name}): attachments in the same order, the same dialogue lines, the same time ranges`);
    ok(flat(C.prompt).length < flat(F.prompt).length, `prompt mode (${name}): the compact prompt is shorter (${flat(C.prompt).length} < ${flat(F.prompt).length})`);
    for (const t of ['GENERATION GOAL', 'AUDIO', 'VISUAL', 'CONSTRAINTS']) ok(secOf(C.prompt, t) === secOf(F.prompt, t), `prompt mode (${name}): ${t} is untouched`);
    const bind = secOf(C.prompt, 'REFERENCE BINDING');
    ok(JSON.stringify(bind.split('\n').filter((l) => l.startsWith('@'))) === JSON.stringify(C.manifest.map((m) => m.tag)), `prompt mode (${name}): REFERENCE BINDING lists every tag once, in the attachment order`);
    ok(bind === PR.bindingLines(C.manifest, (m) => stated && (m.characterId ?? m.id) === 'CHAR-LEO', true).join('\n'), `prompt mode (${name}): REFERENCE BINDING is the canonical compact binding`);
    const stateSentence = 'the wardrobe is the source-supported state stated in CONSTRAINTS.';
    ok(bind.includes('@CHAR-LEO\nAuthoritative identity reference.\nPreserve face, facial proportions, apparent age, hair and body proportions; ' + stateSentence) === stated, `prompt mode (${name}): a character with a source-supported wardrobe state keeps its own block`);
    const plainOf = (m) => m.kind === 'character' && !(stated && m.id === 'CHAR-LEO');
    const runs = []; // lengths of the runs of consecutive plain characters in the attachment order
    C.manifest.forEach((m, k) => { if (!plainOf(m)) return; if (k > 0 && plainOf(C.manifest[k - 1])) runs[runs.length - 1] += 1; else runs.push(1); });
    const adjacent = Math.max(0, ...runs);
    ok((bind.match(/Authoritative identity references\./g) ?? []).length === runs.filter((n) => n >= 2).length && (bind.match(/complete current outfit/g) ?? []).length === runs.length, `prompt mode (${name}): the preservation sentence is said once per run of plain characters (runs ${runs.join('+') || 'none'}), a stated character keeps its own block`);
    if (adjacent < 2) ok(bind === secOf(F.prompt, 'REFERENCE BINDING'), `prompt mode (${name}): with no run of two plain characters the binding is exactly the full one`);
    ok(!/^Closing state: /m.test(C.prompt) && /^Closing state: /m.test(F.prompt) && !/^Hard cut from the previous shot\.$/m.test(C.prompt) && /^Hard cut from the previous shot\.$/m.test(F.prompt) && !/^Dialogue: none$/m.test(C.prompt) && /^Dialogue: none$/m.test(F.prompt), `prompt mode (${name}): compact prints no "Closing state:", "Hard cut" or "Dialogue: none"; full still does`);
    ok(C.prompt.includes(`[final hold]\nHeld composition: ${cp.segments[0].endState}.\n`) && PR.FINAL_HOLD_LINES.every((l) => C.prompt.includes(l)), `prompt mode (${name}): the closing state is the held composition of the final hold, with the canonical hold lines`);
    ok(secOf(C.prompt, 'PERFORMANCE') === PR.PERFORMANCE_LINES_V4_COMPACT.join('\n') && !/Each spoken line follows the voice direction|Keep every action anchored to the TIMELINE/.test(secOf(C.prompt, 'PERFORMANCE')) && secOf(F.prompt, 'PERFORMANCE') === PR.PERFORMANCE_LINES_V4.join('\n'), `prompt mode (${name}): PERFORMANCE drops the two sentences AUDIO and CAMERA carry; full keeps them`);
    ok(secOf(C.prompt, 'CAMERA') === PR.CAMERA_LINES_COMPACT.join('\n') && /each timeline block is a hard cut/.test(secOf(C.prompt, 'CAMERA')) && /Use only the cuts explicitly defined in TIMELINE\./.test(secOf(F.prompt, 'CAMERA')), `prompt mode (${name}): CAMERA states the limits once; full keeps its two lines`);
    ok(PR.V4_SPOKEN_LINES.every((l) => secOf(C.prompt, 'AUDIO').split('\n').includes(l)), `prompt mode (${name}): AUDIO still carries the voice-direction lines`);
    // negatives: a compact prompt that is edited back toward the full form, or that loses its held composition, is caught
    const tamper = (fn) => fails(cp, ci, { prompts: new Map([[cp.segments[0].id, fn(C.prompt)]]) }).some((g) => g.id === 'prompt-schema');
    ok(tamper((p) => p.replace('SCENE STATE\n\n', `SCENE STATE\n\nClosing state: ${cp.segments[0].endState}.\n`)), `prompt mode (${name}) negative: a "Closing state:" line in a compact prompt is caught`);
    ok(tamper((p) => p.replace(/Held composition: [^\n]*/, 'Held composition: somebody else.')), `prompt mode (${name}) negative: a held composition that is not the closing state is caught`);
    ok(tamper((p) => p.replace(secOf(p, 'REFERENCE BINDING'), secOf(F.prompt, 'REFERENCE BINDING'))) === (adjacent >= 2), `prompt mode (${name}) negative: the full binding in a compact prompt is caught (when a run was grouped)`);
    ok(tamper((p) => p.replace(/\n\[[\d.]+-[\d.]+s\]\n(?=Shot size)/, (m) => `${m}Hard cut from the previous shot.\n`)), `prompt mode (${name}) negative: a "Hard cut" line in a compact prompt is caught`);
  }
  // full is untouched: an input without the pin compiles exactly like one with an explicit "full", and a v3 input with a forged key like the same v3 input without it
  const pf = authorPlan(structuredClone(full), ['CHAR-RIA', 'CHAR-MARA', 'CHAR-LEO']);
  ok(compilePlan(full, pf, { constraints: [] })[0].prompt === compilePlan(adapt(src({ promptMode: 'full' })), pf, { constraints: [] })[0].prompt, 'prompt mode: no key and "full" compile to the same prompt');
  const p3 = seedPlan(v3);
  ok(compilePlan(v3, p3, { constraints: [] })[0].prompt === compilePlan({ ...v3, promptMode: 'compact' }, p3, { constraints: [] })[0].prompt, 'prompt mode: a forged compact key on an omni-prompt/3 input changes nothing');
  /* ---- prompt mode lean (level 2 = compact + shorter fixed blocks): no scene content is touched ---- */
  const lean = adapt(src({ promptMode: 'lean' }));
  ok(lean.promptMode === 'lean' && check(lean).length === 0 && adapt(src({ promptMode: 'lean' })).promptMode === 'lean', 'lean: the adapter writes the key and the input check accepts a lean omni-prompt/4 input');
  ok(/omni-prompt\/4/.test(refused({ promptMode: 'lean', promptBuilder: 'omni-prompt/3' })) && /omni-prompt\/4/.test(refused({ promptMode: 'lean', promptBuilder: undefined })) && check({ ...v3, promptMode: 'lean' }).some((m) => /promptMode/.test(m)), 'lean: lean on a builder other than omni-prompt/4 is refused (adapter and input check)');
  ok(PR.isLean(lean) && PR.isCompact(lean) && !PR.isLean(compact) && !PR.isLean(full) && !PR.isLean({ ...v3, promptMode: 'lean' }) && !PR.isCompact({ ...v3, promptMode: 'lean' }), 'lean: only an omni-prompt/4 input carrying the pin is lean (and then also takes every compact branch); a forged key on v3 is ignored');
  ok(PR.sectionsOf(lean).join('|') === PR.SECTIONS.filter((t) => t !== 'VISUAL').join('|') && PR.sectionsOf(full) === PR.SECTIONS && PR.sectionsOf(compact) === PR.SECTIONS, 'lean: eight sections (no VISUAL); every other mode keeps the nine');
  ok(compilePlan(v3, p3, { constraints: [] })[0].prompt === compilePlan({ ...v3, promptMode: 'lean' }, p3, { constraints: [] })[0].prompt, 'lean: a forged lean key on an omni-prompt/3 input changes nothing');
  // the AUDIO lines: the fixed paragraph, the turn-taking line, then exactly the unseen-voice lines the full builder writes
  {
    const voices = [{ mode: 'indistinct', voice: 'male', trait: null, channel: 'on_phone' }, { mode: 'clear', voice: 'female', trait: null, channel: 'off_screen' }];
    const args = { hasDialogue: true, multi: true, voices, signal: true, acrossCuts: true, v3: true, v4: true };
    const v2 = PR.audioLinesV2(args);
    const tail = v2.slice(v2.length - 4); // indistinct cue · voice continuity · clear voice · signal-only
    ok(JSON.stringify(PR.audioLinesLean(args)) === JSON.stringify([...PR.AUDIO_LINES_LEAN, PR.AUDIO_VOICE_LEAN, PR.AUDIO_TURNS_LEAN, ...tail]) && tail.length === 4 && tail.every((l) => l && !PR.AUDIO_LINES_LEAN.includes(l)), 'lean AUDIO: fixed paragraph + voice-direction line + turn-taking line + the unseen-voice lines exactly as the full builder writes them');
    const none = PR.audioLinesLean({ hasDialogue: false });
    ok(none.length === 1 && none[0] === PR.AUDIO_LINES_LEAN[0] && JSON.stringify(PR.audioLinesLean({ hasDialogue: true, multi: false })) === JSON.stringify([PR.AUDIO_LINES_LEAN[0], PR.AUDIO_VOICE_LEAN]), 'lean AUDIO: no dialogue carries only the fixed paragraph; one speaker adds the voice-direction line (attitude, rhythm, pitch, force, stress)');
  }
  for (const [name, order, stated] of [['grouped run + stated character', ['CHAR-RIA', 'CHAR-MARA', 'CHAR-LEO'], true], ['stated character between two plain ones', ['CHAR-RIA', 'CHAR-LEO', 'CHAR-MARA'], true], ['three plain characters', ['CHAR-RIA', 'CHAR-LEO', 'CHAR-MARA'], false]]) {
    const ci = structuredClone(compact); const li = structuredClone(lean);
    if (stated) { giveWardrobe(ci); giveWardrobe(li); }
    const cp = authorPlan(ci, order); const lp = authorPlan(li, order);
    ok(JSON.stringify(cp) === JSON.stringify(lp), `lean (${name}): the plan and its cut skeleton do not depend on the mode`);
    const lf = fails(lp, li);
    ok(lf.length === 0, `lean (${name}): every gate passes (${lf.map((g) => `${g.id}: ${g.detail}`).join(' | ')})`);
    const C = compilePlan(ci, cp, { constraints: [] })[0]; const L = compilePlan(li, lp, { constraints: [] })[0];
    ok(JSON.stringify(C.manifest) === JSON.stringify(L.manifest) && JSON.stringify(lines(C.prompt)) === JSON.stringify(lines(L.prompt)) && lines(L.prompt).length === 2 && ranges(C.prompt) === ranges(L.prompt), `lean (${name}): attachments in the same order, the same dialogue lines, the same time ranges as compact`);
    ok(flat(L.prompt).length < flat(C.prompt).length, `lean (${name}): the lean prompt is shorter than compact (${flat(L.prompt).length} < ${flat(C.prompt).length})`);
    ok(parseSections(L.prompt).map((x) => x.title).join('|') === PR.sectionsOf(li).join('|') && !/^VISUAL$/m.test(L.prompt), `lean (${name}): the sections are the eight of the lean mode, in order`);
    ok(secOf(L.prompt, 'GENERATION GOAL') === secOf(C.prompt, 'GENERATION GOAL'), `lean (${name}): GENERATION GOAL is untouched`);
    ok(secOf(L.prompt, 'SCENE STATE') === secOf(C.prompt, 'SCENE STATE') && /^Opening state: /m.test(L.prompt), `lean (${name}): SCENE STATE is untouched when "Opening state:" differs from the description`);
    const tlC = secOf(C.prompt, 'TIMELINE').split('\n');
    ok(tlC.filter((l) => l === 'Stability: Stable').length === 3 && JSON.stringify(tlC.filter((l) => l !== 'Stability: Stable')) === JSON.stringify(secOf(L.prompt, 'TIMELINE').split('\n')), `lean (${name}): TIMELINE is compact's TIMELINE line for line, minus the three constant "Stability: Stable" lines`);
    const bind = secOf(L.prompt, 'REFERENCE BINDING');
    ok(bind === PR.bindingLines(L.manifest, (m) => stated && (m.characterId ?? m.id) === 'CHAR-LEO', 'lean').join('\n') && JSON.stringify(bind.split('\n').filter((l) => l.startsWith('@'))) === JSON.stringify(L.manifest.map((m) => m.tag)), `lean (${name}): REFERENCE BINDING is the canonical lean binding and lists every tag once, in the attachment order`);
    ok(bind.includes(`@LOC-ROOM\n${PR.BINDING_LEAN.location}`) && !/Preserve architecture, materials, spatial layout/.test(bind), `lean (${name}): the location block is its tag and one short environment line`);
    ok((bind.match(/complete current outfit/g) ?? []).length === (bind.match(/Authoritative identity reference; preserve face, hair, body proportions/g) ?? []).length && !/Authoritative identity references\./.test(bind) && !/facial proportions, apparent age/.test(bind.replace(PR.BINDING_CHARACTER_WARDROBE_STATE, '')), `lean (${name}): every plain character (or run) is bound by the one short identity line`);
    ok(bind.includes('@CHAR-LEO\nAuthoritative identity reference.\n' + PR.BINDING_CHARACTER_WARDROBE_STATE) === stated, `lean (${name}): a character with a source-supported wardrobe state keeps its own full block`);
    ok(secOf(L.prompt, 'PERFORMANCE') === PR.PERFORMANCE_LINES_LEAN.join('\n') && secOf(L.prompt, 'CAMERA') === PR.CAMERA_LINES_LEAN.join('\n'), `lean (${name}): PERFORMANCE and CAMERA are the lean paragraphs`);
    const audio = secOf(L.prompt, 'AUDIO').split('\n');
    ok(audio[0] === PR.AUDIO_LINES_LEAN[0] && audio[1] === PR.AUDIO_VOICE_LEAN && audio[2] === PR.AUDIO_TURNS_LEAN && audio.some((l) => l.startsWith('Scene ambience: ')) && audio.some((l) => l.startsWith('Vocal acoustics: ')) && !audio.includes('No background music.'), `lean (${name}): AUDIO = fixed paragraph, the voice-direction line, the turn-taking line (two speakers), then Scene ambience and Vocal acoustics`);
    const cons = secOf(L.prompt, 'CONSTRAINTS').split('\n');
    ok(PR.CONSTRAINT_LINES_LEAN.every((l) => cons.includes(l)) && !cons.includes(PR.WARDROBE_LOCK_RULE) && !cons.includes('Do not merge or swap characters.') && cons.includes(PR.silentRule('@CHAR-MARA')) && (cons.filter((l) => l.startsWith('Source-supported wardrobe for ')).length === (stated ? 1 : 0)), `lean (${name}): CONSTRAINTS = the two fixed lines + the rules of this segment (mouth rule of the silent character${stated ? ', source-supported wardrobe' : ''}); no long wardrobe lock`);
    // negatives: a lean prompt that is edited back toward compact / full, or loses a fixed line, is caught
    const tamper = (fn) => fails(lp, li, { prompts: new Map([[lp.segments[0].id, fn(L.prompt)]]) }).some((g) => g.id === 'prompt-schema');
    ok(tamper((p) => p.replace(/(\n\[0-[\d.]+s\]\n)/, '$1Stability: Stable\n')), `lean (${name}) negative: a "Stability: Stable" line is caught`);
    ok(tamper((p) => p.replace(secOf(p, 'CONSTRAINTS'), `${PR.WARDROBE_LOCK_RULE}\n${secOf(p, 'CONSTRAINTS')}`)), `lean (${name}) negative: the long WARDROBE CONTINUITY LOCK in a lean prompt is caught`);
    ok(tamper((p) => p.replace(PR.CONSTRAINT_LINES_LEAN[1], 'No overlaid text.')), `lean (${name}) negative: a changed fixed CONSTRAINTS line is caught`);
    ok(tamper((p) => p.replace(secOf(p, 'CAMERA'), secOf(C.prompt, 'CAMERA'))), `lean (${name}) negative: the compact CAMERA block in a lean prompt is caught`);
    ok(tamper((p) => p.replace(secOf(p, 'REFERENCE BINDING'), secOf(C.prompt, 'REFERENCE BINDING'))), `lean (${name}) negative: the compact binding in a lean prompt is caught`);
    ok(tamper((p) => `${p}\n\n\nVISUAL\n\n${PR.VISUAL_LINES.join('\n')}`), `lean (${name}) negative: a VISUAL section in a lean prompt is caught`);
    ok(tamper((p) => p.replace(/\nHold final composition naturally\.\n/, '\n')), `lean (${name}) negative: a final hold that lost its canonical lines is caught`);
  }
  // "Opening state:": left out only when it IS the description without its leading clause; a stability other than stable is still said
  {
    const li = structuredClone(lean);
    const lp = authorPlan(li, ['CHAR-RIA', 'CHAR-MARA', 'CHAR-LEO']);
    const seg = lp.segments[0];
    seg.startState = '@CHAR-LEO stands at the table facing @CHAR-RIA, who sits across from him'; // = blocking minus "In @LOC-ROOM, "
    seg.cuts[1].stability = 'slight-shake';
    const L = compilePlan(li, lp, { constraints: [] })[0];
    ok(fails(lp, li).length === 0 && !/^Opening state: /m.test(L.prompt) && /^Dramatic intent: /m.test(L.prompt), 'lean: a word-for-word repeat of the description is not printed as "Opening state:" (the description and "Dramatic intent:" stay)');
    ok(/^Stability: Slight handheld shake$/m.test(L.prompt) && (L.prompt.match(/^Stability: /gm) ?? []).length === 1, 'lean: a stability other than stable is still printed, the constant one is not');
    const bad = fails(lp, li, { prompts: new Map([[seg.id, L.prompt.replace('SCENE STATE\n\n', `SCENE STATE\n\n`).replace(/(\nDramatic intent: [^\n]*)/, `$1\nOpening state: ${seg.startState}.`)]]) });
    ok(bad.some((g) => g.id === 'prompt-schema' && /Opening state/.test(g.detail)), 'lean negative: an "Opening state:" that only repeats the description is caught');
    seg.startState = '@CHAR-LEO stands at the table facing @CHAR-RIA, who sits across from him, a folder open before him'; // differs → kept
    const K = compilePlan(li, lp, { constraints: [] })[0];
    ok(fails(lp, li).length === 0 && /^Opening state: /m.test(K.prompt), 'lean: an "Opening state:" that differs from the description by even a few words is kept');
    const bad2 = fails(lp, li, { prompts: new Map([[seg.id, K.prompt.replace(/\nOpening state: [^\n]*/, '')]]) });
    ok(bad2.some((g) => g.id === 'prompt-schema' && /Opening state/.test(g.detail)), 'lean negative: an "Opening state:" that differs from the description cannot be dropped');
  }
}

/* ---------------- camera position that names a seat: a WARNING for the author, never a gate (gates.cameraSeatWarnings) ---------------- */
{
  const { cameraSeatWarnings } = await imp('gates.mjs');
  const w = (...cps) => cameraSeatWarnings({ segments: [{ id: 'X-1', cuts: cps.map((cameraPosition) => ({ cameraPosition })) }] });
  ok(w('from the rear seat between the two front seats').length === 1 && w('in the back seat behind the driver').length === 1 && w('over the shoulder from the driver seat').length === 1, 'seat warning: a camera put in a rear / back / driver seat is reported, with the segment and cut');
  ok(w('on the dashboard, looking back across the front seats toward the passenger window', 'across the table at seated eye level', 'at the foot of the bed, low', 'between the two front seats').length === 0, 'seat warning: a camera on a fixed object, a seated eye level and a seat that is only in the picture are not reported');
  ok(/^X-1#1 /.test(w('from the rear seat')[0]) && cameraSeatWarnings({}).length === 0, 'seat warning: names the segment and the cut; an empty plan has none');
}

/* ---------------- frame cast (input.frameCast): everyone in the picture of a cut is listed and named in that cut ---------------- */
{
  const { frameCastIssues, OFF_FRAME_RE, OVER_SHOULDER_RE } = await imp('gates.mjs');
  const { frameCastOn } = await imp('planner.mjs');
  const A = { id: 'CHAR-ELENA', tags: ['@CHAR-ELENA'] };
  const B = { id: 'CHAR-DANTE', tags: ['@CHAR-DANTE', '@CHAR-DANTE-SUIT'] };
  const people = [A, B];
  const cut = (o) => ({ characters: ['CHAR-ELENA'], incidentals: [], ...o });
  // the pin: written only when 1, validated, off for an input without it
  const src = { script: { title: script.title, scenes: expanded.map(({ beats, ...sc }) => ({ ...sc, beats })) }, characters, locations: [{ id: 'LOC-OFFICE', name: 'Office', reference: 'refs/LOC-OFFICE.png' }], props: [{ id: 'PROP-CONTRACT', name: 'contract', reference: 'refs/PROP-CONTRACT.png' }] };
  const pinned = adaptInput({ ...src, frameCast: 1 });
  ok(pinned.frameCast === 1 && !('frameCast' in adaptInput(src)) && !('frameCast' in adaptInput({ ...src, frameCast: 0 })) && checkInput(pinned).length === 0, 'frame cast: the adapter writes the pin only when it is 1; the input check accepts it');
  let badPin = ''; try { adaptInput({ ...src, frameCast: 2 }); } catch (e) { badPin = e.message; }
  ok(/frameCast/.test(badPin) && checkInput({ ...pinned, frameCast: 2 }).some((m) => /frameCast/.test(m)), 'frame cast: a pin other than 0 or 1 is refused');
  ok(frameCastOn(pinned) && !frameCastOn(input) && !frameCastOn({ ...pinned, frameCast: 0 }), 'frame cast: only an input carrying the pin is gated');
  // rule 1: a tag in the picture text that is not in characters
  const r1 = frameCastIssues(cut({ composition: '@CHAR-ELENA in the foreground, @CHAR-DANTE soft behind her at the right of the frame' }), people);
  ok(r1.length === 1 && /CHAR-DANTE is named in the composition/.test(r1[0]) && /soft behind her/.test(r1[0]), 'frame cast rule 1: a person named in the composition but not listed is reported, with the words');
  ok(frameCastIssues(cut({ composition: '@CHAR-ELENA in the foreground, @CHAR-DANTE off frame to her right' }), people).length === 0 && frameCastIssues(cut({ cameraPosition: 'at the desk, @CHAR-DANTE out of the frame', composition: '@CHAR-ELENA alone' }), people).length === 0, 'frame cast rule 1: a sentence that says the person is outside the frame is accepted');
  ok(frameCastIssues(cut({ characters: ['CHAR-ELENA', 'CHAR-DANTE'], composition: '@CHAR-ELENA at the left of the frame, @CHAR-DANTE soft behind her' }), people).length === 0, 'frame cast rule 1: a listed person who is named is fine');
  ok(frameCastIssues(cut({ composition: '@CHAR-ELENA at the centre', action: '@CHAR-ELENA fixes her eyes on @CHAR-DANTE and speaks' }), people).length === 0, 'frame cast rule 1: an action that only says who a look or a line is aimed at does not put that person in the picture');
  ok(frameCastIssues(cut({ composition: '@CHAR-ELENA at the centre', action: '@CHAR-ELENA waits as @CHAR-DANTE\'s shoulder fills the left edge' }), people).length === 1 && frameCastIssues(cut({ composition: '@CHAR-ELENA at the centre', action: '@CHAR-DANTE nods softly behind her' }), people).length === 1, 'frame cast rule 1: an action that names a body part of the person or puts them behind / soft is reported');
  ok(frameCastIssues(cut({ composition: '@CHAR-ELENA at the left, the back of @CHAR-DANTE-SUIT\'s head at the right edge' }), people).some((m) => /CHAR-DANTE/.test(m)), 'frame cast rule 1: an outfit variant tag counts as the person');
  ok(frameCastIssues(cut({ eyeline: 'looks at @CHAR-DANTE past the camera', lighting: '@CHAR-DANTE\'s lamp on the left', composition: '@CHAR-ELENA at the centre' }), people).length === 0, 'frame cast rule 1: eyeline and light text are not picture text');
  // rule 2: a framing over someone's shoulder with someone of the segment neither listed nor named
  ok(OVER_SHOULDER_RE.test('over-the-shoulder shot') && OVER_SHOULDER_RE.test('dirty single on @CHAR-ELENA') && OVER_SHOULDER_RE.test('the back of a head at the left') && !OVER_SHOULDER_RE.test('her head turned over her shoulder') && !OVER_SHOULDER_RE.test('the back of her head'), 'frame cast: the over-the-shoulder cues are the framings, not a turn of the head');
  const r2 = frameCastIssues(cut({ composition: '@CHAR-ELENA facing camera in an over-the-shoulder framing' }), people);
  ok(r2.length === 1 && /whose shoulder/.test(r2[0]) && /CHAR-DANTE/.test(r2[0]), 'frame cast rule 2: an over-the-shoulder framing with a person of the segment neither listed nor named is reported');
  ok(frameCastIssues(cut({ composition: '@CHAR-ELENA facing camera in an over-the-shoulder framing past @CHAR-DANTE off frame' }), people).length === 0 && frameCastIssues(cut({ characters: ['CHAR-ELENA', 'CHAR-DANTE'], composition: '@CHAR-ELENA at the left, @CHAR-DANTE at the right, over-the-shoulder framing' }), people).length === 0 && frameCastIssues(cut({ incidentals: ['INC-GUARD'], composition: '@CHAR-ELENA, the guard\'s shoulder in the foreground over-the-shoulder' }), [A]).length === 0, 'frame cast rule 2: naming the person (off frame), listing them or an incidental in the foreground satisfies it');
  // rule 3: with two or more people listed everyone has a place in the frame
  const r3 = frameCastIssues(cut({ characters: ['CHAR-ELENA', 'CHAR-DANTE'], composition: '@CHAR-ELENA at the left of the frame facing right', action: 'They argue.' }), people);
  ok(r3.length === 1 && /CHAR-DANTE is on screen with others/.test(r3[0]) && frameCastIssues(cut({ characters: ['CHAR-ELENA'], composition: 'the desk', action: 'she reads' }), people).length === 0, 'frame cast rule 3: with two people listed each is named in the position / composition / action; a single person is not asked');
  ok(OFF_FRAME_RE.test('just off frame') && OFF_FRAME_RE.test('out of the shot') && !OFF_FRAME_RE.test('the frame of the door'), 'frame cast: the off-frame markers');
  // the gates: the pinned input refuses an unlisted soft person, the same plan passes unpinned, a partial entry needs no readable face
  const pin = { ...input, frameCast: 1 };
  const filledPlan = fill(structuredClone(plan), pin);
  const perfGate = (pl, inp) => gateReport(pl, inp, { constraints: [] }).find((g) => g.id === 'performance');
  const target = filledPlan.segments.find((sg) => sg.cuts.length >= 2);
  if (target) { // a segment of two people: the first cut shows one, the second both
    const [x, y] = ['CHAR-ELENA', 'CHAR-DANTE'];
    const entry = (who) => ({ who, stimulus: 'the quiet in the room', reaction: 'her jaw sets and her eyes narrow in cold contempt', shift: 'doubt hardens into resolve', response: 'she lifts her chin' });
    target.cuts[0].characters = [x]; target.cuts[0].performance = [entry(x)];
    target.cuts[1].characters = [x, y]; target.cuts[1].performance = [entry(x), entry(y)]; target.cuts[1].composition = '@' + x + ' at the left of the frame, @' + y + ' at the right'; target.cuts[1].action = '@' + x + ' and @' + y + ' face each other.';
  }
  if (target) {
    const base = perfGate(filledPlan, pin);
    ok(!/is named in the|on screen with others|whose shoulder/.test(base.detail), 'frame cast gate: the filled fixture raises none of the frame-cast messages');
    const broken = structuredClone(filledPlan);
    const bs = broken.segments.find((sg) => sg.id === target.id);
    const bc = bs.cuts[0];
    const other = [...new Set(bs.cuts.flatMap((c) => c.characters))].find((id) => id !== bc.characters[0]);
    bc.composition = `@${bc.characters[0]} in the foreground, @${other} soft behind`;
    ok(/is named in the composition/.test(perfGate(broken, pin).detail) && !/is named in the/.test(perfGate(broken, input).detail), 'frame cast gate: a pinned input refuses an unlisted person named in the composition; the same plan passes without the pin');
    const fixed = structuredClone(broken);
    const fc = fixed.segments.find((sg) => sg.id === target.id).cuts[0];
    fc.characters.push(other);
    fc.performance.push({ who: other, partial: true, reaction: 'his shoulder stays turned away and his head dips' });
    ok(!/is named in the|performs a chain|readable expression|performance is one beat/.test(perfGate(fixed, pin).detail), 'frame cast gate: listing the person with a partial performance entry (one visible reaction is enough) satisfies it');
    const unfixed = structuredClone(fixed);
    delete unfixed.segments.find((sg) => sg.id === target.id).cuts[0].performance.find((e) => e.partial).partial;
    ok(/CHAR-DANTE performance is one beat/.test(perfGate(unfixed, pin).detail), 'frame cast gate: without partial: true the same one-reaction entry is still refused (a full chain is asked)');
  } else ok(false, 'frame cast gate: the fixture has a segment with two people over its cuts');
}

if (failures.length) {
  console.log(`OMNI SMOKE TEST FAILED — ${failures.length} of ${checks} assertions\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log(`OMNI SMOKE TEST PASSED — ${checks} assertions (${plan.segments.length} segments, ${rows.length} external rows, ${onScreen.length} on-screen lines, ${splitBeats.length} split parts)`);
