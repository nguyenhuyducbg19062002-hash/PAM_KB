#!/usr/bin/env node
// Giảm lỗi video PAM 08/12/2026 (phim test the-last-ferry lần 2), đợt 2:
//   C1 giới hạn người mỗi segment / mặt mỗi cut trung-cận          skill castlimit.mjs castLimitFailures (ghim prompt-budget.json maxCharacters / maxFacesPerCut)
//   C2 người chỉ nghe tiếng (O.S. / điện thoại) không lộ mặt (004)  skill castlimit.mjs heardOnlyFailures (ghim heard-only.json)
//   C3 giờ trong ngày ở mọi cut trung / rộng (005 đêm thành ngày)   skill compiler.mjs timeOfDayPhrase (ghim time-of-day.json)
//   C4 tóc trong dòng trang phục và dòng Subject rút gọn (016)      skill declared.mjs castLine / compressLevel 8
//   node tools/cast-limit-test.mjs

import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(TOOLS, '..', '..');
const SKILL = resolve(ROOT, 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const { castLimitFailures, facesOf, heardOnlyFailures, heardOnlyPeople } = await imp('castlimit.mjs');
const { timeOfDayPhrase } = await imp('compiler.mjs');
const { castLine, compressLevel, compactClothes } = await imp('declared.mjs');

let checks = 0;
const failures = [];
const eq = (a, b, msg) => { checks += 1; if (JSON.stringify(a) !== JSON.stringify(b)) failures.push(`${msg}\n    got:      ${JSON.stringify(a)}\n    expected: ${JSON.stringify(b)}`); };
const ok = (c, msg) => { checks += 1; if (!c) failures.push(msg); };

/* C1 */
const B = { maxChars: 5000, maxCharacters: 3, maxFacesPerCut: 2 };
const man = (...ids) => ({ manifest: [...ids.map((id) => ({ kind: 'character', id, characterId: id })), { kind: 'location', id: 'LOC-A' }] });
const seg4 = { id: 'E01-016', cuts: [
  { size: 'wide', characters: ['A', 'B', 'C', 'D'] },
  { size: 'close', characters: ['A'] },
] };
const speaks = (map) => (cut) => map.get(cut) ?? [];
{
  const f = castLimitFailures(B, seg4, man('A', 'B', 'C', 'D'), speaks(new Map([[seg4.cuts[1], ['A']]])));
  eq(f.length, 1, 'C1 four people, one speaker: one failure');
  ok(/^E01-016: 4 people are attached .* at most 3 .*on-screen speakers: A/.test(f[0] ?? ''), `C1 the failure names the count, the cap and the speakers: ${f[0]}`);
  eq(castLimitFailures(B, seg4, man('A', 'B', 'C', 'D'), () => ['A', 'B', 'C', 'D']), [], 'C1 four on-screen speakers: the segment keeps all four (a line is never moved off screen)');
  eq(castLimitFailures(B, { id: 'S', cuts: [{ size: 'wide', characters: ['A', 'B', 'C'] }] }, man('A', 'B', 'C')), [], 'C1 three people: within the limit');
  eq(castLimitFailures(B, { id: 'S', cuts: [{ size: 'wide', characters: ['A', 'B', 'C'] }] }, { manifest: [{ kind: 'character', id: 'A-1', characterId: 'A' }, { kind: 'character', id: 'A-2', characterId: 'A' }, { kind: 'character', id: 'B', characterId: 'B' }, { kind: 'character', id: 'C', characterId: 'C' }] }), [], 'C1 two outfits of one person count once');
  eq(castLimitFailures({ maxChars: 5000 }, seg4, man('A', 'B', 'C', 'D')), [], 'C1 no maxCharacters in the pin: as before');
}
{
  const medium3 = { id: 'S', cuts: [{ size: 'medium', characters: ['A', 'B', 'C'] }] };
  const f = castLimitFailures(B, medium3, man('A', 'B', 'C'));
  ok(f.length === 1 && /^S#1: 3 faces in a medium shot/.test(f[0]), `C1 three faces in a medium shot: refused: ${f}`);
  eq(castLimitFailures(B, { id: 'S', cuts: [{ size: 'wide', characters: ['A', 'B', 'C'] }] }, man('A', 'B', 'C')), [], 'C1 a wide shot keeps the whole room');
  const ots = { size: 'medium', cameraPosition: "over @A's right shoulder", composition: "@B and @C facing the camera", characters: ['A', 'B', 'C'], performance: [{ who: 'A', partial: true }] };
  eq(facesOf(ots), ['B', 'C'], 'C1 the foreground shoulder is not a face');
  eq(castLimitFailures(B, { id: 'S', cuts: [ots] }, man('A', 'B', 'C')), [], 'C1 over-the-shoulder with two faces: passes');
  eq(castLimitFailures(B, medium3, man('A', 'B', 'C'), () => ['A', 'B', 'C']), [], 'C1 three speakers in one cut: their faces stay');
}

/* C2 */
const input = {
  characters: [{ id: 'CHAR-MILES', name: 'Miles Carter', aliases: ['Miles'] }, { id: 'CHAR-WORKER', name: 'Ferry Worker', aliases: [] }, { id: 'CHAR-MOM', name: 'Mom', aliases: [] }],
  scenes: [{ id: 'S1', beats: [
    { n: 1, kind: 'action', text: 'A ticket window with its shutter down. Miles waits.' },
    { n: 2, kind: 'line', speaker: 'CHAR-WORKER', text: 'Last ferry!', channel: 'off_screen' },
    { n: 3, kind: 'line', speaker: 'CHAR-MILES', text: 'Come on.' },
    { n: 4, kind: 'line', speaker: 'CHAR-MOM', text: 'I am home!', channel: 'off_screen' },
    { n: 5, kind: 'action', text: 'Mom comes in with the shopping.' },
  ] }],
};
const scene = input.scenes[0];
eq(heardOnlyPeople(input), ['CHAR-WORKER'], 'C2 only heard and never named in an action: the worker; Mom walks in later, so she may be framed');
{
  const seg = { id: 'E01-004', cuts: [
    { beats: [1, 1], characters: ['CHAR-MILES'] },
    { beats: [2, 2], characters: ['CHAR-WORKER'] },
    { beats: [3, 4], characters: ['CHAR-MILES', 'CHAR-MOM'] },
  ] };
  const f = heardOnlyFailures(input, seg, scene);
  ok(f.some((x) => /^E01-004#2: the script gives CHAR-WORKER's line \(beat 2\) as heard only \(off screen\)/.test(x)), `C2 the cut that speaks the O.S. line frames its speaker: refused: ${f.join(' | ')}`);
  ok(f.some((x) => /^E01-004#3: the script gives CHAR-MOM's line \(beat 4\)/.test(x)), 'C2 Mom framed in the cut of her O.S. line: refused');
  eq(f.filter((x) => x.startsWith('E01-004#2')).length, 1, 'C2 one failure per person and cut');
  const g = heardOnlyFailures(input, { id: 'E01-005', cuts: [{ beats: [5, 5], characters: ['CHAR-MOM', 'CHAR-WORKER'] }] }, scene);
  ok(g.length === 1 && /CHAR-WORKER is only heard in the whole script/.test(g[0]), `C2 the worker framed in a later cut: refused; Mom walking in: allowed: ${g}`);
  eq(heardOnlyFailures(input, { id: 'E01-004', cuts: [{ beats: [2, 2], characters: ['CHAR-MILES'] }] }, scene), [], 'C2 the voice heard over the listener: passes');
}

/* C3 */
eq(timeOfDayPhrase({ time: 'NIGHT', heading: 'EXT. FERRY DECK — NIGHT' }), 'night, dark sky', 'C3 exterior night');
eq(timeOfDayPhrase({ time: 'NIGHT', heading: 'INT. FERRY TERMINAL — NIGHT' }), 'night, dark windows', 'C3 interior night');
ok(/^dawn/.test(timeOfDayPhrase({ time: 'DAWN', heading: 'EXT. DECK — DAWN' })), 'C3 dawn');
eq(timeOfDayPhrase({ time: 'MORNING', heading: 'INT. KITCHEN — MORNING' }), '', 'C3 a day scene: nothing (the model draws day by default)');
eq(timeOfDayPhrase({ time: 'DAY' }), '', 'C3 day: nothing');
eq(timeOfDayPhrase({ time: 'CONTINUOUS', hour: 'NIGHT', heading: 'INT. HALL — CONTINUOUS' }, 2), 'night, dark windows', 'C3 v2: a CONTINUOUS scene says the inherited hour');
eq(timeOfDayPhrase({ time: 'CONTINUOUS', hour: 'NIGHT', heading: 'INT. HALL — CONTINUOUS' }), '', 'C3 v1: as before, nothing');
eq(timeOfDayPhrase({ time: 'LATE AFTERNOON', heading: 'INT. STUDY — LATE AFTERNOON' }, 2), '', 'C3 v2: late afternoon is not night');
eq(timeOfDayPhrase({ time: 'EVENING', heading: 'INT. LIVING ROOM — EVENING' }, 2), 'evening, dark windows', 'C3 v2: an interior evening says dark windows');
eq(timeOfDayPhrase({ time: 'EVENING', heading: 'INT. LIVING ROOM — EVENING' }), 'evening, lamps on', 'C3 v1: as before');
{
  const { inheritSceneHours } = await import(new URL('./build-input.mjs', import.meta.url));
  const sc = inheritSceneHours([{ time: 'NIGHT' }, { time: 'CONTINUOUS' }, { time: 'MOMENTS LATER' }, { time: 'MORNING' }, { time: 'CONTINUOUS' }, { time: 'ONE YEAR LATER' }, { time: 'CONTINUOUS' }]);
  eq(sc.map((s) => s.hour ?? ''), ['', 'NIGHT', 'NIGHT', '', 'MORNING', '', ''], 'C3 v2: hours carried through CONTINUOUS / MOMENTS LATER, not across a year jump');
  const { compactCloseHour } = await imp('declared.mjs');
  const tl = 'Shot size: Close-up — night, dark windows\nShot size: Wide shot — night, dark windows';
  eq(compactCloseHour(tl, 1), 'Shot size: Close-up — night\nShot size: Wide shot — night, dark windows', 'C3 v2 level 11 step 1: the close-up keeps the hour word');
  eq(compactCloseHour(tl, 2), 'Shot size: Close-up\nShot size: Wide shot — night, dark windows', 'C3 v2 level 11 step 2: the close-up loses it, the wide shot keeps it');
  eq(compactCloseHour(tl, 3), 'Shot size: Close-up\nShot size: Wide shot — night', 'C3 v2 level 11 step 3: the wide shot keeps the hour word');
}

/* C4 */
{
  const chars = [
    { id: 'CHAR-HANNAH', name: 'Hannah', look: { gender: 'woman', hair: 'short white hair in loose soft curls', outfit: 'lilac knit cardigan over a house dress', footwear: 'soft slippers' } },
    { id: 'CHAR-JUNE', name: 'June', look: { gender: 'woman', hair: 'short auburn hair in a loose curly bob, stops at the jaw', outfit: 'mustard-yellow belted raincoat', footwear: 'black ankle boots' } },
  ];
  const inp = { declaredReferences: 1, identityLines: 1, characters: chars, locations: [], props: [], scenes: [] };
  const m = [{ tag: '@CHAR-HANNAH', kind: 'character', id: 'CHAR-HANNAH', characterId: 'CHAR-HANNAH' }, { tag: '@CHAR-JUNE', kind: 'character', id: 'CHAR-JUNE', characterId: 'CHAR-JUNE' }];
  eq(castLine(inp, m, { size: 'wide', characters: ['CHAR-HANNAH', 'CHAR-JUNE'] }),
    'Clothes in this shot: @CHAR-HANNAH with short white hair, in lilac knit cardigan over a house dress, soft slippers; @CHAR-JUNE with short auburn hair, in mustard-yellow belted raincoat, black ankle boots; each keeps their own hair and clothes for the whole shot.',
    'C4 two women: each with her hair (first clause) and clothes');
  const text = 'TIMELINE\n[0-2s]\nSubject: Hannah, the same person as declared: pale freckled skin, short white hair in loose soft curls.\n';
  ok(compressLevel(text, 8).includes('Subject: Hannah, the same person as declared, short white hair.'), `C4 the shortest subject line keeps the hair: ${compressLevel(text, 8)}`);
  ok(compressLevel('TIMELINE\n[0-2s]\nSubject: Bob, the same person as declared: tanned skin.\n', 8).includes('Subject: Bob, the same person as declared.'), 'C4 no hair clause: as before');
}

/* C5 level 10: the clothes line with each main garment to its core, hair and footwear kept */
eq(compactClothes('Clothes in this shot: Miles with short dark brown hair, in dark green waxed cotton field jacket with a corduroy collar over a grey wool crew-neck sweater, brown leather lace-up work boots; Noah in black hooded nylon rain jacket with a front zip, white canvas sneakers.'),
  'Clothes in this shot: Miles with short dark brown hair, in dark green waxed cotton field jacket, brown leather lace-up work boots; Noah in black hooded nylon rain jacket, white canvas sneakers.',
  'C5 garments to their core');
eq(compactClothes('Action: Miles in a jacket with a hood.'), 'Action: Miles in a jacket with a hood.', 'C5 other lines untouched');

if (failures.length) {
  console.log(`CAST LIMIT TEST FAILED — ${failures.length} of ${checks}`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`CAST LIMIT TEST PASSED — ${checks} assertions`);
