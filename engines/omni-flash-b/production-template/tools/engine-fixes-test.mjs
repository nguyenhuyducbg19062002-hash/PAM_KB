#!/usr/bin/env node
// Engine and tool fixes found on the film The Woman They Erased (2026-11-07).
//   S-1 every tool of this folder parses (a stray quote in spec-worklist.mjs once stopped the SPECS stage of every new film without any test noticing)
//   A-1 the intensity levels the compiler prints are not an age: a child of four, or ten, does not fail on "Intensity 5, 4 out of 10"; the age written by an author still fails
//   M-1 the image of a minor follows the age; a teenager and an age with no number keep the words they had, byte for byte
//   C-1 a writer's wardrobe code in a canon quote is not printed in the image prompt
//   N-1 pin source/name-matching.json: role words go free in lower case, a person is still caught, titles are not aliases; no pin = as before
//   D-1 a prompt whose delivered form cannot be written is a gate failure of that segment, not a crash
//   L-1 pin source/lettering-intro.json: a beat of nothing but lettering is read with the colon that ends the beat before it; prose and further beats are not; no pin = as before
//   F-1 source/flash-beats.json: a listed beat is no jump, in the seed and in the packing gate; a wrong entry is refused; no list = as before
//   K-1 pin source/leak-scope.json: the leak gate reads the people the segment attaches and lets a word pair stand when the beats say it; the age and the people in the segment stay checked; no pin = as before
//
//   node tools/engine-fixes-test.mjs

import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const { profileLeaks, gateReport } = await imp('gates.mjs');
const { withoutIntensity, innerLines } = await imp('inner.mjs');
const { firstWordOf, lowerCaseMentions, mentionsPerson, namesInProse, proseNameRe } = await imp('namematch.mjs');
const { adaptInput, checkInput } = await imp('adapter.mjs');
const { seedPlan } = await imp('planner.mjs');
const { compileSegment, finalPrompt } = await imp('compiler.mjs');
const { ageNumber, canonText, minorSubject } = await import(pathToFileURL(join(TOOLS, 'asset-sheets.mjs')).href);

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

// S-1
for (const f of readdirSync(TOOLS).filter((x) => x.endsWith('.mjs'))) {
  const r = spawnSync(process.execPath, ['--check', join(TOOLS, f)], { encoding: 'utf8' });
  ok(r.status === 0, `S-1 ${f} does not parse: ${String(r.stderr).split('\n').slice(0, 4).join(' ')}`);
}

// A-1
const seg = { inner: [{ who: 'CHAR-A', feeling: 'dread of the room', want: 'to get out', hides: 'the letter', level: 4, to: { feeling: 'relief', level: 4 } }], cuts: [{ performance: [{ who: 'CHAR-A', level: 5 }] }, { performance: [{ who: 'CHAR-A', level: 4 }] }] };
const [line] = innerLines(seg, () => '@CHAR-A');
ok(/Intensity 5, 4 out of 10 across the shots/.test(line), `A-1 the sentence the fix depends on changed: ${line}`);
for (const age of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
  const text = `Inner state of @CHAR-A: carries dread. Intensity ${age}, ${age} out of 10 across the shots, ending relief. Later: Intensity ${age} out of 10, ending calm.`;
  ok(profileLeaks({ age }, text).length > 0, `A-1 without the fix age ${age} is reported (the test no longer shows the bug)`);
  ok(profileLeaks({ age }, withoutIntensity(text)).length === 0, `A-1 age ${age} still fails on the printed levels`);
}
ok(profileLeaks({ age: 4 }, withoutIntensity('Intensity 5 out of 10, ending calm. She is 4 this year.')).length === 1, 'A-1 an age the author wrote is still caught');
ok(profileLeaks({ wardrobe: 'silver heels' }, withoutIntensity('Intensity 5 out of 10, ending in silver heels.')).length === 1, 'A-1 the words around the levels stay checked');

// M-1
const teen = (ageYears, gender = 'girl') => `one teenage ${gender}, a high-school student about ${ageYears} years old (a fictional minor character shown in ordinary, age-appropriate school and everyday clothing)`;
ok(minorSubject({ minor: true, gender: 'girl', ageYears: 'sixteen to seventeen' }) === teen('sixteen to seventeen'), 'M-1 a teenager keeps the words');
ok(minorSubject({ minor: true, gender: 'boy', ageYears: '15' }) === teen('15', 'boy'), 'M-1 digits, teenager');
ok(minorSubject({ minor: true, gender: 'girl', ageYears: 'thirteen' }) === teen('thirteen'), 'M-1 13 is a teenager');
ok(minorSubject({ minor: true, gender: 'girl', ageYears: 'in her teens' }) === teen('in her teens'), 'M-1 an age with no number keeps the words');
ok(minorSubject({ minor: true, gender: 'girl' }) === teen(undefined), 'M-1 no age keeps the words');
for (const [gender, ageYears, want] of [
  ['girl', 'four', 'one little girl, a preschool-age child about four years old'],
  ['boy', '5', 'one little boy, a preschool-age child about 5 years old'],
  ['girl', 'eleven', 'one girl, a school-age child about eleven years old'],
  ['boy', 'twelve', 'one boy, a school-age child about twelve years old'],
  ['girl', 'two', 'one small girl, a toddler about two years old'],
  ['boy', 'one', 'one small boy, a toddler about one year old'],
  ['woman', 'nine', 'one girl, a school-age child about nine years old'],
  ['man', 'six', 'one boy, a school-age child about six years old'],
]) {
  const s = minorSubject({ minor: true, gender, ageYears });
  ok(s.startsWith(`${want} (`), `M-1 ${gender} ${ageYears}: ${s}`);
  ok(!/teenage|high-school|school and everyday/.test(s), `M-1 ${gender} ${ageYears} is worded as a teenager: ${s}`);
}
ok(ageNumber('almost six') === 6 && ageNumber('sixteen to seventeen') === 16 && ageNumber('11') === 11 && ageNumber('in her teens') === null, 'M-1 ageNumber');

// C-1
ok(canonText('CHAR-CLAIRE-1 navy knee-length dress, low black heels.') === 'navy knee-length dress, low black heels', 'C-1 the code at the head goes');
ok(canonText('Worn with CHAR-LILY-PAST-1 clothes') === 'Worn with clothes', 'C-1 anywhere in the quote');
ok(canonText('a tall woman, navy dress.') === 'a tall woman, navy dress', 'C-1 a plain quote only loses its full stop, as before');

// N-1
ok(firstWordOf('Dr. Naomi Ellis') === 'Naomi' && firstWordOf('The Mayor') === 'Mayor' && firstWordOf('Dana Reyes') === 'Dana' && firstWordOf('Stage Staff') === 'Stage', 'N-1 the alias skips titles and articles');
ok(firstWordOf('Host') === null && firstWordOf('Dr.') === null, 'N-1 one word is not an alias of itself');
ok(proseNameRe('Stage').test('Stage hands wait') && proseNameRe('Stage').test('STAGE') && !proseNameRe('Stage').test('she walks on stage'), 'N-1 one word: as a name is written');
ok(proseNameRe('Claire').test('Claire looks up') && !proseNameRe('Claire').test('Claire’s'.replace('Claire', 'Clairex')), 'N-1 whole words only');
ok(proseNameRe('news anchor').test('The News Anchor reads') && proseNameRe('News Anchor').test('the news anchor reads'), 'N-1 several words: any case');
ok(proseNameRe('mom').test('Mom turns') && proseNameRe('mom').test('her mom'), 'N-1 a lower-case alias also counts capitalised');
const host = { name: 'Host', aliases: ['Medical Frontline'] };
ok(mentionsPerson(host, 'the host lifts the card') && !proseNameRe('Host').test('the host lifts the card'), 'N-1 "the host" still names the Host for the cast, and goes free in the names gate');

const guard = { name: 'Security Guard 1', aliases: ['Security'] };
const inv = { name: 'Investigator 1', aliases: ['Investigator'] };
ok(mentionsPerson(guard, 'The two security guards come close') && mentionsPerson(guard, 'the security guard nods'), 'N-1 a numbered role is named by its role, any case, plural too');
ok(!mentionsPerson(guard, 'the hall has security cameras'), 'N-1 the first word alone is not the role');
ok(mentionsPerson(inv, 'the investigator holds papers') && mentionsPerson(inv, 'Two investigators walk in'), 'N-1 a one-word role keeps any case');
ok(namesInProse(inv, 'the investigator holds papers').length === 1 && namesInProse(guard, 'the security cameras').length === 0, 'N-1 the names gate agrees');
const report = lowerCaseMentions({ scenes: [{ id: 'S', characters: ['CHAR-A'], beats: [{ n: 2, kind: 'action', text: 'The hall has security staff.' }, { n: 3, kind: 'voice', text: 'stage' }] }], characters: [{ id: 'CHAR-A', aliases: ['Security'] }, { id: 'CHAR-B', aliases: ['Security', 'Guard Two'] }, { id: 'CHAR-C', aliases: ['Stage'] }] });
ok(report.length === 1 && report[0].who === 'CHAR-B' && report[0].word === 'Security' && report[0].beat === 2, `N-1 the report lists who a lower-case word left out, not the cast, not voice text (${JSON.stringify(report)})`);

const chars = () => [
  { id: 'CHAR-CLAIRE', name: 'Claire Ward', reference: 'c.png' },
  { id: 'CHAR-STAGE', name: 'Stage Staff', reference: 's.png' },
  { id: 'CHAR-NAOMI', name: 'Dr. Naomi Ellis', reference: 'n.png' },
];
const build = (extra = {}) => adaptInput({
  title: 'Names',
  characters: chars(),
  locations: [{ id: 'LOC-ROOM', name: 'the hall', reference: 'r.png' }],
  script: { title: 'Names', scenes: [{ id: 'S', location: 'LOC-ROOM', time: 'NIGHT', beats: [{ action: 'Claire walks on stage.' }, { speaker: 'CHAR-CLAIRE', line: 'Thank you.' }] }] },
  ...extra,
});
const off = build();
const on = build({ nameMatching: 1 });
ok(off.characters.find((c) => c.id === 'CHAR-NAOMI').aliases.includes('Dr.'), 'N-1 no pin: the alias stays as it was');
ok(off.scenes[0].characters.includes('CHAR-STAGE'), 'N-1 no pin: "on stage" still casts the Stage Staff, as before');
ok(!('nameMatching' in off) && on.nameMatching === 1 && !checkInput(on).some((x) => /nameMatching/.test(x)), 'N-1 the pin is carried only when set');
ok(!on.scenes[0].characters.includes('CHAR-STAGE') && on.scenes[0].characters.includes('CHAR-CLAIRE'), `N-1 pin: "on stage" does not cast the Stage Staff (${on.scenes[0].characters})`);
ok(!on.characters.some((c) => 'proseNames' in c), 'N-1 the working flag does not reach the input');
const naomi = on.characters.find((c) => c.id === 'CHAR-NAOMI');
ok(naomi.aliases.includes('Naomi') && !naomi.aliases.includes('Dr.'), `N-1 pin: the alias is Naomi (${naomi.aliases})`);
let badPin = '';
try { build({ nameMatching: 2 }); } catch (e) { badPin = e.message; }
ok(/nameMatching/.test(badPin), 'N-1 a wrong pin value is refused');

const plainPlan = (input, text) => {
  const plan = seedPlan(input);
  for (const s of plan.segments) for (const c of s.cuts) c.composition = text;
  return plan;
};
const nameFails = (input, text) => gateReport(plainPlan(input, text), input).find((g) => g.id === 'no-names');
for (const [input, label] of [[off, 'no pin'], [on, 'pin']]) ok(nameFails(input, 'the camera faces the Claire Ward banner') && !nameFails(input, 'the camera faces the Claire Ward banner').ok, `N-1 ${label}: a person's name in the prompt is still refused`);
ok(!nameFails(off, 'the camera faces the stage').ok, 'N-1 no pin: lower-case "stage" is refused, as before');
ok(nameFails(on, 'the camera faces the stage').ok, `N-1 pin: lower-case "stage" goes free (${nameFails(on, 'the camera faces the stage').detail})`);
ok(!nameFails(on, 'the camera faces Stage left').ok, 'N-1 pin: capital "Stage" is still refused');

// D-1
const declared = build({ declaredReferences: 1 });
const plan = seedPlan(declared);
const clean = compileSegment(declared, plan.segments[0]);
ok(typeof clean.final === 'string' && !('declareError' in clean), 'D-1 a sound prompt still gets its delivered form');
const brokenSeg = { ...plan.segments[0], cuts: plan.segments[0].cuts.map((c, i) => (i === 0 ? { ...c, composition: 'the camera finds @CHAR-NOBODY at the door' } : c)) };
let thrown = null;
let broken = null;
try { broken = compileSegment(declared, brokenSeg); } catch (e) { thrown = e; }
ok(!thrown, `D-1 compileSegment does not throw: ${thrown?.message}`);
ok(broken && !('final' in broken) && /a tag is left/.test(broken.declareError ?? ''), `D-1 the reason is carried: ${broken?.declareError}`);
ok(broken && finalPrompt(broken) === broken.prompt, 'D-1 the draft of a failed segment is the canonical text');
let gateRows = null;
const brokenPlan = { ...plan, segments: [brokenSeg, ...plan.segments.slice(1)] };
try { gateRows = gateReport(brokenPlan, declared); } catch (e) { thrown = e; }
ok(!thrown && gateRows, `D-1 gateReport does not throw: ${thrown?.message}`);
const tagGate = gateRows?.find((g) => /@CHAR-NOBODY/.test(String(g.detail)));
ok(tagGate && !tagGate.ok && new RegExp(brokenSeg.id).test(String(tagGate.detail)), 'D-1 the failure names the segment');

// L-1
const { introducedLettering, segmentLettering } = await imp('lettering.mjs');
ok(introducedLettering('An old folder appears, labeled:', 'AURORA — CLAIRE BENNETT — 2021') === 'AURORA — CLAIRE BENNETT — 2021', 'L-1 capitals after a label');
ok(introducedLettering('A message from Thomas appears on the screen, reading:', '“Did you take the AURORA files?”') === 'Did you take the AURORA files?', 'L-1 one quoted string after "reading:"');
ok(introducedLettering('A confirmation email appears, reading:', 'AURORA — Original Research Submission Received') === 'AURORA — Original Research Submission Received', 'L-1 title case');
ok(introducedLettering('In the door, a hand-lettered sign:', 'DISHWASHER WANTED — $20/HR CASH — TONIGHT.') === 'DISHWASHER WANTED — $20/HR CASH — TONIGHT.', 'L-1 a sign, as the film The Dishwasher writes it');
ok(introducedLettering('The page reads:', 'She reads it twice.') === null, 'L-1 a plain sentence is prose');
ok(introducedLettering('The page reads:', 'Claire Bennett stares at it.') === null, 'L-1 a name in prose stays out');
ok(introducedLettering('An old folder appears, labeled', 'CLAIRE BENNETT') === null, 'L-1 no colon, no introduction');
ok(introducedLettering('She looks up:', 'CLAIRE BENNETT') === null, 'L-1 a colon with no word of lettering');
ok(introducedLettering('A voice rolls through the room:', 'CLAIRE BENNETT') === null, 'L-1 heard words are not lettering');

const letterInput = (extra = {}) => {
  const input = adaptInput({
    title: 'Letters',
    characters: [{ id: 'CHAR-CLAIRE', name: 'Claire Ward', reference: 'c.png' }],
    locations: [{ id: 'LOC-ROOM', name: 'the hall', reference: 'r.png' }],
    script: { title: 'Letters', scenes: [{ id: 'S', location: 'LOC-ROOM', time: 'NIGHT', beats: [{ action: 'An old folder appears, labeled:' }, { action: 'AURORA — CLAIRE WARD' }, { action: 'CLAIRE WARD' }] }] },
  });
  return { ...input, ...extra };
};
const letterOn = letterInput({ letteringIntro: 1 });
const letterOff = letterInput();
const letterSeg = (input) => seedPlan(input).segments[0];
ok(segmentLettering(letterOff, letterSeg(letterOff)).length === 0, 'L-1 no pin: each beat on its own, as before');
const spansOn = segmentLettering(letterOn, letterSeg(letterOn));
ok(spansOn.length === 1 && spansOn[0].text === 'AURORA — CLAIRE WARD' && spansOn[0].kind === 'text', `L-1 pin: the next beat only, the one after is not read (${JSON.stringify(spansOn)})`);
const namesGate = (input, text) => gateReport(plainPlan(input, text), input).find((g) => g.id === 'no-names');
ok(!namesGate(letterOff, 'the folder cover reads AURORA — CLAIRE WARD').ok, 'L-1 no pin: refused, as before');
ok(namesGate(letterOn, 'the folder cover reads AURORA — CLAIRE WARD').ok, `L-1 pin: the words of the beat pass (${namesGate(letterOn, 'the folder cover reads AURORA — CLAIRE WARD').detail})`);
ok(!namesGate(letterOn, 'the camera finds Claire Ward at the drawer').ok, 'L-1 pin: the name in prose is still refused');

// F-1
const { loadFlashBeats } = await import(pathToFileURL(join(TOOLS, 'build-input.mjs')).href);
const { HARD_BOUNDARY, isHardBoundary } = await imp('protocol.mjs');
const { openingOf } = await imp('planner.mjs');
const FLASH = 'A flash of memory of that afternoon three years ago: Claire signs the page.';
const flashInput = () => adaptInput({
  title: 'Flash',
  characters: [{ id: 'CHAR-CLAIRE', name: 'Claire Ward', reference: 'c.png' }],
  locations: [{ id: 'LOC-ROOM', name: 'the hall', reference: 'r.png' }],
  script: { title: 'Flash', scenes: [{ id: 'S', location: 'LOC-ROOM', time: 'NIGHT', beats: [{ action: 'Claire walks in.' }, { action: FLASH }, { action: 'Claire puts the paper down.' }] }] },
});
const flashDir = mkdtempSync(join(tmpdir(), 'flash-'));
const flashFile = (body) => { const p = join(flashDir, 'flash-beats.json'); writeFileSync(p, JSON.stringify(body)); return p; };
const flashError = (input, body) => { try { loadFlashBeats(input, HARD_BOUNDARY, flashFile(body)); return ''; } catch (e) { return e.message; } };
const fNone = flashInput();
ok(loadFlashBeats(fNone, HARD_BOUNDARY, join(flashDir, 'absent.json')) === null && !fNone.scenes[0].beats.some((b) => 'flash' in b), 'F-1 no file: nothing changes');
const emptyList = loadFlashBeats(fNone, HARD_BOUNDARY, flashFile({ flashBeats: 1, beats: [] }));
ok(emptyList.jumps.length === 1 && emptyList.declared === 0 && !fNone.scenes[0].beats.some((b) => 'flash' in b), 'F-1 an empty list marks nothing and still reports the jump');
ok(isHardBoundary(fNone.scenes[0].beats[1]), 'F-1 the beat reads as a jump');
const fOn = flashInput();
const listed = loadFlashBeats(fOn, HARD_BOUNDARY, flashFile({ flashBeats: 1, beats: [{ scene: 'S', quote: 'A flash of memory', why: 'inside the moment' }] }));
ok(listed.declared === 1 && fOn.scenes[0].beats[1].flash === true && !isHardBoundary(fOn.scenes[0].beats[1]), 'F-1 a listed beat is no jump');
const planOff = seedPlan(fNone);
const planOn = seedPlan(fOn);
ok(planOff.segments.length === 2 && planOn.segments.length === 1, `F-1 the segment runs across a listed beat (${planOff.segments.length} then ${planOn.segments.length})`);
ok(openingOf(fNone, planOff.segments[1]) === 'jump', 'F-1 no list: the next segment opens on a jump, as before');
const packFails = (input, plan) => gateReport(plan, input).filter((g) => !g.ok && /jump in time or place/.test(String(g.detail)));
ok(packFails(fOn, planOn).length === 0, 'F-1 the packing gate accepts a listed beat');
ok(packFails(fNone, { ...planOn }).length === 1, 'F-1 the same packing without the list is still refused');
ok(/not a planned scene/.test(flashError(flashInput(), { flashBeats: 1, beats: [{ scene: 'X', quote: 'A flash' }] })), 'F-1 a wrong scene is refused');
ok(/matches 0/.test(flashError(flashInput(), { flashBeats: 1, beats: [{ scene: 'S', quote: 'not in the script' }] })), 'F-1 a quote that is not in the script is refused');
ok(/matches 3/.test(flashError(flashInput(), { flashBeats: 1, beats: [{ scene: 'S', quote: 'Claire' }] })), 'F-1 a quote of several beats is refused');
ok(/not read as a jump/.test(flashError(flashInput(), { flashBeats: 1, beats: [{ scene: 'S', quote: 'Claire walks in' }] })), 'F-1 a beat that is no jump needs no entry');
rmSync(flashDir, { recursive: true, force: true });

// K-1
ok(profileLeaks({ wardrobe: 'cream sweater' }, 'she folds a cream sweater').length === 1, 'K-1 no option: as before');
ok(profileLeaks({ notes: 'the next room' }, 'a call from the next room', { scriptText: 'Lily calls from the next room.' }).length === 0, 'K-1 a pair the beats say stands');
ok(profileLeaks({ notes: 'cream sweater' }, 'she folds a cream sweater', { scriptText: 'Lily calls from the next room.' }).length === 1, 'K-1 a pair the beats do not say is caught');
ok(profileLeaks({ age: '35' }, 'at 35 she leaves', { scriptText: 'at 35 she leaves' }).length === 1, 'K-1 the age stays checked, even in the beats');
const leakInput = (beat, extra = {}) => ({ ...adaptInput({
  title: 'Leak',
  characters: [{ id: 'CHAR-CLAIRE', name: 'Claire Ward', reference: 'c.png', wardrobe: 'silver heels' }, { id: 'CHAR-NAOMI', name: 'Naomi Ellis', reference: 'n.png', wardrobe: 'cream sweater' }],
  locations: [{ id: 'LOC-ROOM', name: 'the hall', reference: 'r.png' }],
  script: { title: 'Leak', scenes: [{ id: 'S', location: 'LOC-ROOM', time: 'NIGHT', beats: [{ action: beat }] }] },
}), ...extra });
const leakGate = (input, text) => gateReport(plainPlan(input, text), input).find((g) => g.id === 'identity-profile-leak');
const CLAIRE_ONLY = 'Claire walks in.';
ok(!leakGate(leakInput(CLAIRE_ONLY), 'a cream sweater on the chair').ok, 'K-1 no pin: a person who is not in the segment still fails, as before');
ok(leakGate(leakInput(CLAIRE_ONLY, { leakScope: 1 }), 'a cream sweater on the chair').ok, 'K-1 pin: a person who is not in the segment is not read');
ok(!leakGate(leakInput(CLAIRE_ONLY, { leakScope: 1 }), 'the silver heels on the floor').ok, 'K-1 pin: the person in the segment is still read');
ok(!leakGate(leakInput('Claire drops the silver heels.'), 'the silver heels on the floor').ok, 'K-1 no pin: the words of the beat still fail, as before');
ok(leakGate(leakInput('Claire drops the silver heels.', { leakScope: 1 }), 'the silver heels on the floor').ok, 'K-1 pin: the words of the beat stand');

if (failures.length) {
  console.log(`engine-fixes-test: ${failures.length} of ${checks} FAILED`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log(`engine-fixes-test: ${checks} checks passed`);
