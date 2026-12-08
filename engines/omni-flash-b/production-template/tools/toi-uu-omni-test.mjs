#!/usr/bin/env node
// Tối ưu Omni sau phim IDEA_03_12_01 (04/12/2026), đợt 1: lỗi code chắc chắn, ví dụ thật từ 328 prompt của phim.
//   A1 tên đạo cụ lặp ("the food container the food container")      declared.mjs nameTags
//   A2 câu giữ cuối mất người / thêm người ngoài khung (055, 060)     direction.mjs heldComposition
//   A3 câu tay mẫu chép vào cận mặt ("holds the cleaning cart")       space.mjs cutHandsText
//   A4 đạo cụ nhắc khi ở ngoài khung ("the shoes are out of the frame") declared.mjs dropOffFrameThings
//   node tools/toi-uu-omni-test.mjs

import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(TOOLS, '..', '..');
const SKILL = resolve(ROOT, 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const { nameTags, dropOffFrameThings, declarations, apartLines, subjectLine, castLine, onceLine, compactPamLines, declareReferences } = await imp('declared.mjs');
const { otsForegroundLine } = await imp('planner.mjs');
const { heldComposition } = await imp('direction.mjs');
const { cutHandsText, placePeople } = await import(pathToFileURL(join(TOOLS, 'space.mjs')).href);
const { stagingIssues, ADVICE, GATED, moversOf, mayMove, travelIssues, travelLines } = await imp('stagingchecks.mjs');
const { moverLine } = await imp('declared.mjs');

let checks = 0;
const failures = [];
const eq = (a, b, msg) => { checks += 1; if (a !== b) failures.push(`${msg}\n    got:      ${a}\n    expected: ${b}`); };

/* A1 */
const d = (tag, kind, name) => ({ tag, kind, name });
const decls = [
  d('@PROP-FOOD-CONTAINER', 'prop', 'the food container'),
  d('@PROP-GRACE-OLD-SHOES', 'prop', 'the old black work shoes'),
  d('@PROP-FRANK-COFFEE-CUP', 'prop', 'the white porcelain coffee cup'),
  d('@PROP-REHAB-EQUIPMENT', 'prop', 'the rehabilitation support bars, rest chair and water cup'),
  d('@PROP-GRACE-NEW-TABLEWARE', 'prop', 'the four white plates and coffee cup'),
  d('@PROP-CAR-KEYS', 'prop', 'the pickup truck keys'),
  d('@PROP-GRACE-PHONE', 'prop', 'the plain black smartphone'),
  d('@PROP-MILLER-DINNERWARE', 'prop', 'the family dinner plates'),
  d('@LOC-MILLER-LIVING-ROOM', 'location', 'the Miller living room'),
  d('@CHAR-JUNE', 'character', 'June'),
];
eq(nameTags('June on the porch with the food container @PROP-FOOD-CONTAINER in both hands', decls), 'June on the porch with the food container in both hands', 'A1 same words: the tag is dropped');
eq(nameTags('her shoes @PROP-GRACE-OLD-SHOES by the front door', decls), 'her shoes by the front door', 'A1 same head noun (shoes)');
eq(nameTags('holding the truck keys @PROP-CAR-KEYS out to her', decls), 'holding the truck keys out to her', 'A1 keys / pickup truck keys');
eq(nameTags('the phone @PROP-GRACE-PHONE lights up', decls), 'the phone lights up', 'A1 phone / smartphone');
eq(nameTags('Frank lifts the cup of coffee @PROP-FRANK-COFFEE-CUP to his lips', decls), 'Frank lifts the white porcelain coffee cup to his lips', 'A1 other words: the phrase becomes the name (of inside a phrase)');
eq(nameTags('Grace sets down her mug @PROP-FRANK-COFFEE-CUP.', decls), 'Grace sets down her white porcelain coffee cup.', 'A1 possessive kept');
eq(nameTags('June rests on the padded rest chair @PROP-REHAB-EQUIPMENT', decls), 'June rests on the padded rest chair', 'A1 group reference: author words stay');
eq(nameTags('and four white plates @PROP-GRACE-NEW-TABLEWARE on the table', decls), 'and four white plates on the table', 'A1 numeral as determiner');
eq(nameTags('the dinnerware @PROP-MILLER-DINNERWARE is laid out', decls), 'The family dinner plates is laid out', 'A1 different head noun: name replaces (capital at the start)');
eq(nameTags('Grace picks up @PROP-GRACE-PHONE and holds @PROP-CAR-KEYS', decls), 'Grace picks up the plain black smartphone and holds the pickup truck keys', 'A1 after a verb: named as before');
eq(nameTags('Composition: @PROP-FOOD-CONTAINER on the table', decls), 'Composition: The food container on the table', 'A1 start of a line: capital as before');
eq(nameTags('Dinnerware @PROP-MILLER-DINNERWARE fills the frame. The dinnerware @PROP-MILLER-DINNERWARE shines', decls), 'Dinnerware the family dinner plates fills the frame. The family dinner plates shines', 'A1 no determiner: named as before; sentence start keeps its capital');
eq(nameTags('in @LOC-MILLER-LIVING-ROOM at night, @CHAR-JUNE waits', decls), 'in the Miller living room at night, June waits', 'A1 places and people unchanged');

/* A2 */
const seg55 = { endState: '@CHAR-GRACE and @CHAR-FRANK seated side by side on the worn three-seat sofa, @CHAR-FRANK holding his phone in his hand with its screen lit and soft; her shoes @PROP-GRACE-OLD-SHOES by the front door' };
const cut55 = { characters: ['CHAR-FRANK'], props: [], composition: "the phone held in @CHAR-FRANK's large hand at the centre of the frame, its lit screen a soft blur of light", endHold: { seconds: 1 } };
eq(heldComposition(seg55, cut55), cut55.composition, 'A2 (055) no clause of a person in the final cut: hold the final cut itself, not the shoes');
const seg60 = { endState: '@CHAR-DYLAN standing hidden in the dim mouth of the short hall, facing the sofa; @CHAR-CHLOE standing beside him, her arms folded; the couple on the sofa across the room in the warm light' };
const cut60 = { characters: ['CHAR-CHLOE', 'CHAR-DYLAN'], composition: '@CHAR-CHLOE at the centre of the frame and @CHAR-DYLAN at the right of the frame', endHold: { seconds: 1 } };
eq(heldComposition(seg60, cut60), '@CHAR-DYLAN standing hidden in the dim mouth of the short hall, facing the sofa; @CHAR-CHLOE standing beside him, her arms folded', 'A2 (060) people off frame in plain words are not held');
const segP = { endState: '@CHAR-JUNE seated at the table; the food container @PROP-FOOD-CONTAINER open on the table; the lamp still lit' };
eq(heldComposition(segP, { characters: ['CHAR-JUNE'], props: ['PROP-FOOD-CONTAINER'], composition: 'x' }), '@CHAR-JUNE seated at the table; the food container @PROP-FOOD-CONTAINER open on the table; the lamp still lit', 'A2 a prop the final cut shows and a plain thing stay');
eq(heldComposition(segP, { characters: ['CHAR-JUNE'], endHold: { state: 'own words' } }), 'own words', "A2 the author's own held image is untouched");

/* A3 */
const I = [{ what: 'the cleaning cart', holder: 'CHAR-GRACE' }];
eq(cutHandsText({ size: 'close', characters: ['CHAR-GRACE'], composition: "the phone in @CHAR-GRACE's two hands" }, { I0: I, I1: I }), '', 'A3 close-up of the phone: the cart is not printed');
eq(cutHandsText({ size: 'close', characters: ['CHAR-GRACE'], composition: 'her worn shoes beside the wheels of the cleaning cart' }, { I0: I, I1: I }), '', 'A3 close-up of the feet: no hand in the picture');
eq(cutHandsText({ size: 'close', characters: ['CHAR-GRACE'], composition: 'her hand on the handle of the cleaning cart' }, { I0: I, I1: I }), 'hands: @CHAR-GRACE holds the cleaning cart in one hand, the other hand free', 'A3 the cut names the cart and the hand: printed as before');
eq(cutHandsText({ size: 'medium', characters: ['CHAR-GRACE'], composition: 'Grace runs' }, { I0: I, I1: [] }), 'hands: @CHAR-GRACE puts down the cleaning cart during the shot', 'A3 a put-down is always printed');

/* A4 */
eq(dropOffFrameThings('Composition: @CHAR-GRACE at the left of the frame; her shoes @PROP-GRACE-OLD-SHOES by the front door are out of the frame; @CHAR-FRANK on the sofa'),
  'Composition: @CHAR-GRACE at the left of the frame; @CHAR-FRANK on the sofa', 'A4 a thing out of the frame is not named');
eq(dropOffFrameThings('Composition: @CHAR-GRACE at the left; the cleaning cart is out of the frame'), 'Composition: @CHAR-GRACE at the left', 'A4 untagged thing');
eq(dropOffFrameThings('Composition: @CHAR-GRACE at the left; @CHAR-DYLAN is out of the frame'), 'Composition: @CHAR-GRACE at the left; @CHAR-DYLAN is out of the frame', 'A4 a person off frame is still said');
eq(dropOffFrameThings('- @CHAR-GRACE: "the shoes are out of the frame; yes"'), '- @CHAR-GRACE: "the shoes are out of the frame; yes"', 'A4 dialogue untouched');

/* Đợt 2: identity lines (source/identity-lines.json) */
const ok = (c, msg) => { checks += 1; if (!c) failures.push(msg); };
const people = [
  { id: 'CHAR-GRACE', name: 'Grace Miller', profile: { age: '49' }, look: { gender: 'woman', skin: 'deep warm brown skin', hair: 'black curly hair gathered in a low bun', outfit: "navy cleaner's polo shirt, black trousers, a grey apron tied at the waist" },
    outfits: [{ id: 'CHAR-GRACE-OUTING', code: 'OUTING', scenes: ['S2'], look: { outfit: 'grey knit cardigan over a cream cotton top' } }] },
  { id: 'CHAR-COWORKER', name: 'Coworker', profile: { age: '45' }, look: { gender: 'woman', skin: 'light brown skin', hair: 'straight black hair pulled into a tight high bun', outfit: "navy cleaner's uniform shirt, black trousers, a grey apron" } },
  { id: 'CHAR-FRANK', name: 'Frank Miller', profile: { age: '53' }, look: { gender: 'man', skin: 'deep brown skin', hair: 'close-cropped hair flecked with grey', outfit: 'blue-grey flannel shirt' } },
];
const inp = (on) => ({ declaredReferences: 1, ...(on ? { identityLines: 1 } : {}), characters: people, locations: [], props: [], scenes: [] });
const man = [{ tag: '@CHAR-COWORKER', kind: 'character', id: 'CHAR-COWORKER', characterId: 'CHAR-COWORKER' }, { tag: '@CHAR-GRACE', kind: 'character', id: 'CHAR-GRACE', characterId: 'CHAR-GRACE' }, { tag: '@CHAR-FRANK', kind: 'character', id: 'CHAR-FRANK', characterId: 'CHAR-FRANK' }];
eq(declarations(inp(false), man)[1].declaration, '@CHAR-GRACE = Grace (woman, 49 years old).', 'B no pin: the declaration as before');
const dOn = declarations(inp(true), man);
eq(dOn[1].declaration, "@CHAR-GRACE = Grace (woman, 49 years old): deep warm brown skin, black curly hair gathered in a low bun; wearing navy cleaner's polo shirt, black trousers, a grey apron tied at the waist.", 'B1 skin, hair and outfit in the declaration');
eq(declarations(inp(true), [{ tag: '@CHAR-GRACE-OUTING', kind: 'character', id: 'CHAR-GRACE-OUTING', characterId: 'CHAR-GRACE', outfit: 'OUTING' }])[0].declaration, '@CHAR-GRACE-OUTING = Grace (woman, 49 years old): deep warm brown skin, black curly hair gathered in a low bun; wearing grey knit cardigan over a cream cotton top.', 'B5 the outfit of the attached reference');
const apart = apartLines(dOn);
eq(apart.length, 1, 'B1 one look-alike pair of the same gender (the man is not paired with a woman)');
ok(/^Coworker and Grace are two different women \(Coworker: light brown skin, straight black hair pulled into a tight high bun; Grace: deep warm brown skin, black curly hair gathered in a low bun\); never swap or blend/.test(apart[0] ?? ''), `B1 the pair is told apart by skin and hair: ${apart[0]}`);
eq(subjectLine(inp(true), man, { size: 'close', characters: ['CHAR-GRACE'] }), "Subject: @CHAR-GRACE, the same person as declared: deep warm brown skin, black curly hair gathered in a low bun; wearing navy cleaner's polo shirt, black trousers, a grey apron tied at the waist.", 'B4 a close shot of one person restates who it is');
eq(subjectLine(inp(true), man, { size: 'close', characters: ['CHAR-GRACE', 'CHAR-FRANK'], performance: [{ who: '@CHAR-FRANK', partial: true }] }).slice(0, 21), 'Subject: @CHAR-GRACE,', 'B4 a shoulder in the foreground is not the subject');
eq(subjectLine(inp(true), man, { size: 'close', characters: ['CHAR-GRACE', 'CHAR-FRANK'] }), '', 'B4 two people in a close shot: no subject line');
/* B6 PAM test the-spare-key 005 (2026-12-08): a wide shot of two women drew the landlady in the tenant's scrubs — a shot of several people of one gender says who wears what */
eq(castLine(inp(true), man, { size: 'wide', characters: ['CHAR-GRACE', 'CHAR-COWORKER', 'CHAR-FRANK'] }),
  "Clothes in this shot: @CHAR-GRACE with black curly hair, in navy cleaner's polo shirt; @CHAR-COWORKER with straight black hair, in navy cleaner's uniform shirt; each keeps their own hair and clothes for the whole shot.",
  'B6 two women in one wide shot: each with her main garment (the man, alone of his gender, is not listed)');
eq(castLine(inp(true), man, { size: 'medium', characters: ['CHAR-GRACE', 'CHAR-FRANK'] }), '', 'B6 a woman and a man: no clothes line');
eq(castLine(inp(false), man, { size: 'wide', characters: ['CHAR-GRACE', 'CHAR-COWORKER'] }), '', 'B6 no identity-lines pin: as before');
/* B8 PAM test the-spare-key 009: the landlady in her hospital bed wore the tenant's sneakers — the clothes line says the footwear; an outfit never borrows the base outfit's */
{
  const shod = [
    { id: 'CHAR-GRACE', name: 'Grace', look: { gender: 'woman', outfit: 'plain blue scrub top, blue scrub trousers', footwear: 'plain white sneakers' } },
    { id: 'CHAR-HELEN', name: 'Helen', look: { gender: 'woman', outfit: 'long camel wool coat', footwear: 'low-heeled black leather pumps' },
      outfits: [{ code: 'WARD', look: { outfit: 'pale blue hospital gown', footwear: 'barefoot' } }, { code: 'NIGHT', look: { outfit: 'grey flannel nightdress' } }] },
  ];
  const shodIn = { declaredReferences: 1, identityLines: 1, characters: shod, locations: [], props: [], scenes: [] };
  const mk = (helenOutfit) => [{ tag: '@CHAR-GRACE', kind: 'character', id: 'CHAR-GRACE', characterId: 'CHAR-GRACE' }, { tag: '@CHAR-HELEN', kind: 'character', id: helenOutfit ? `CHAR-HELEN-${helenOutfit}` : 'CHAR-HELEN', characterId: 'CHAR-HELEN', ...(helenOutfit ? { outfit: helenOutfit } : {}) }];
  const two = { size: 'medium', characters: ['CHAR-GRACE', 'CHAR-HELEN'] };
  ok(/@CHAR-GRACE in plain blue scrub top, plain white sneakers; @CHAR-HELEN in pale blue hospital gown, barefoot;/.test(castLine(shodIn, mk('WARD'), two)), `B8 footwear with the main garment, the hospital outfit barefoot: ${castLine(shodIn, mk('WARD'), two)}`);
  ok(/@CHAR-HELEN in grey flannel nightdress;/.test(castLine(shodIn, mk('NIGHT'), two)) && !/pumps/.test(castLine(shodIn, mk('NIGHT'), two)), 'B8 an outfit with no footwear of its own never borrows the base outfit\'s pumps');
  ok(/@CHAR-HELEN in long camel wool coat, low-heeled black leather pumps;/.test(castLine(shodIn, mk(null), two)), 'B8 the base outfit with its own footwear');
}
/* B9 PAM test the-recipe-box 005: Marta's back in the foreground, then Marta's face — two Martas; the cut that shows her whole says she appears once */
{
  const backShot = { characters: ['CHAR-GRACE', 'CHAR-FRANK'], performance: [{ who: 'CHAR-GRACE', partial: true }, { who: 'CHAR-FRANK' }] };
  ok(/^One person, once: @CHAR-GRACE appears in this shot only as described here; .* gone, and nobody stands between the camera and @CHAR-GRACE\.$/.test(onceLine(man, backShot, { characters: ['CHAR-GRACE'], performance: [] })), 'B9 back in the cut before, face now: said once, foreground clear');
  eq(onceLine(man, backShot, { characters: ['CHAR-FRANK'], performance: [] }), '', 'B9 the partial person is not in this cut: nothing');
  eq(onceLine(man, backShot, { characters: ['CHAR-GRACE'], performance: [{ who: 'CHAR-GRACE', partial: true }] }), '', 'B9 still seen in part: nothing');
  ok(!/nobody stands between/.test(onceLine(man, backShot, { characters: ['CHAR-GRACE', 'CHAR-FRANK'], performance: [{ who: 'CHAR-FRANK', partial: true }] })), 'B9 another person in the foreground now: the "nobody between" words are left out');
}
/* B10 prompt budget (PAM 2026-12-08: delivered prompts ran 9,300-17,000 characters, Seedance runs at most 5,000): the PAM lines in short form keep every fact */
{
  const long = [
    'Who moves: only Grace moves in this shot: Grace goes to one step below Helen and reaches one step below Helen before the shot ends; Helen stays on that spot and does not walk, run or come toward anyone (turning, rising or sitting in place is allowed).',
    "Foreground figure: the shoulder and back of the head in the foreground, at the right edge of the frame, are Rosa's, the same person as the Rosa reference in that reference's outfit; it is not a new person and nobody else stands in the foreground; Rosa is seen only from behind there, never turns the face to the lens and appears nowhere else in the frame. The left side of the frame is open: it shows only the room behind the person the shot looks at.",
    'Clothes in this shot: Grace in blue scrubs, white sneakers; Helen in pale blue hospital gown, barefoot; each keeps their own clothes for the whole shot.',
    'One person, once: Marta appears in this shot only as described here; the back and shoulder that were in the foreground of the shot before are gone, and nobody stands between the camera and Marta.',
    '- Grace, voice soft: "I know. Please, come in."',
  ].join('\n');
  const short = compactPamLines(long).split('\n');
  eq(short[0], 'Who moves: Grace goes to one step below Helen; Helen stays in place.', 'B10 who moves: who goes where, who stays');
  ok(/^Foreground figure: the shoulder and back of the head at the right edge are Rosa's .*; the left side is open room\.$/.test(short[1]) && short[1].length < long.split('\n')[1].length / 2, `B10 foreground: owner, edge and open side kept, half the length: ${short[1]}`);
  eq(short[2], 'Clothes in this shot: Grace in blue scrubs, white sneakers; Helen in pale blue hospital gown, barefoot.', 'B10 clothes: every garment and footwear kept');
  eq(short[3], 'Marta appears once only, as described here; the foreground of the shot before is gone.', 'B10 one person once: short form');
  eq(short[4], '- Grace, voice soft: "I know. Please, come in."', 'B10 a dialogue line is never touched');
}
/* B7 PAM test the-spare-key 003: the foreground shoulder rendered on the wrong side — the foreground line says the edge of the frame */
ok(/in the foreground, at the right edge of the frame, are @CHAR-GRACE's/.test(otsForegroundLine(['@CHAR-GRACE'], 'right')), 'B7 the foreground line names the edge of the frame');
// B7b the-recipe-box 002, 003: "(never the left)" grew a strange back of a head on the left edge — no negation, the other side is said to be open room
ok(/The left side of the frame is open: it shows only the room/.test(otsForegroundLine(['@CHAR-GRACE'], 'right')) && !/never the/.test(otsForegroundLine(['@CHAR-GRACE'], 'right')), 'B7b the other edge is described as open room, without a negation');
ok(!/edge of the frame/.test(otsForegroundLine(['@CHAR-GRACE'])), 'B7 without a side: as before');
const canon = 'GENERATION GOAL\nx\n\n\nREFERENCE BINDING\n@CHAR-GRACE\n\n\nSCENE STATE\ny\n\n\nTIMELINE\n[0-2s]\nComposition: @CHAR-GRACE at the sink\nAction: a\n[2-4s]\nComposition: the cup\n[final hold]\nHeld composition: z.';
const fin = declareReferences(canon, [man[1]], inp(true), ['', 'Subject: @CHAR-GRACE, the same person as declared: q.']);
ok(/\[2-4s\]\nComposition: the cup\nSubject: Grace, the same person as declared: q\./.test(fin) && !/\[0-2s\]\nComposition: Grace at the sink\nSubject/.test(fin), `B4 the subject goes after the Composition of its own cut, named: ${fin}`);

/* Đợt 3: staging checks (source/staging-checks.json) and positions */
const seg = (cuts) => ({ id: 'E01-39', cuts });
eq(stagingIssues(seg([{ seconds: 2.5, characters: ['CHAR-DYLAN'], action: '@CHAR-DYLAN gets up off the sofa and crosses the floor to Chloe' }])).length, 1, 'C2 (039) a walk across the room in 2.5 s');
eq(stagingIssues(seg([{ seconds: 4, characters: ['CHAR-DYLAN'], action: '@CHAR-DYLAN gets up off the sofa and crosses the floor to Chloe' }])).length, 0, 'C2 the same walk in 4 s passes');
eq(stagingIssues(seg([{ seconds: 3, characters: ['CHAR-GRACE'], composition: "the banking app open on Grace's phone", action: 'she taps in an amount' }])).length, 1, 'D3 (016) a screen named by its app');
eq(stagingIssues(seg([{ seconds: 3, characters: ['CHAR-GRACE'], composition: "a pale blue glow on Grace's thumb, the screen soft and out of focus" }])).length, 0, 'D3 light only passes');
eq(stagingIssues(seg([{ setup: 'A', size: 'medium', lens: '35mm', characters: ['CHAR-A', 'CHAR-B'] }, { setup: 'A', size: 'medium', lens: '35mm', characters: ['CHAR-A'] }])).length, 1, 'C10 two cuts in a row from one set-up and size, someone left');
eq(stagingIssues(seg([{ setup: 'F', size: 'close', lens: '85mm', characters: ['CHAR-A'] }, { setup: 'F', size: 'close', lens: '85mm', characters: ['CHAR-A'] }])).length, 0, 'C10 the same person from the same camera is one shot going on');
eq(stagingIssues(seg([{ setup: 'A', size: 'medium', lens: '35mm' }, { setup: 'A', size: 'close', lens: '35mm' }])).length, 0, 'C10 a different size passes');
eq(stagingIssues(seg([{ seconds: 3, characters: ['CHAR-DYLAN'], performance: [{ who: 'CHAR-DYLAN', reaction: 'his eyes go to his father' }] }])).length, 0, 'C8 kinship is advice, not a gate');
eq(stagingIssues(seg([{ seconds: 3, characters: ['CHAR-DYLAN'], performance: [{ who: 'CHAR-DYLAN', reaction: 'his eyes go to his father' }] }]), ADVICE).length, 1, 'C8 kinship is listed as advice');
ok(GATED.length === 3, 'C three gated kinds');
const room = { size: { width: 10, depth: 10 }, objects: [], openings: [] };
const P = placePeople(room, [{ who: 'A', place: 'seated at the round table for three', at: 'C' }, { who: 'B', place: 'standing beside the seated mother', at: 'N' }]);
ok(P.A.seated === true && !P.B.seated, 'C5 the staging place seats a person ("beside the seated mother" does not)');

/* D: who moves (037, 038, 047, 074, 086, 095, 261) */
const G = (id) => ({ 'CHAR-GRACE': 'woman', 'CHAR-CHLOE': 'woman', 'CHAR-FRANK': 'man', 'CHAR-DYLAN': 'man' }[id] ?? '');
const mv = (a) => moversOf(a, G).sort().join(',');
eq(mv("@CHAR-GRACE hurries two quick steps across the corner and slides an arm under her husband's arm, taking his weight as he comes upright, while @CHAR-CHLOE keeps her arms folded"), 'CHAR-GRACE', 'D1 047 Grace hurries to Frank');
eq(mv("As she says the line @CHAR-GRACE's eyes go wide, then fall away and she lunges forward past the frame edge toward @CHAR-FRANK"), 'CHAR-GRACE', 'D2 037 she lunges = Grace');
eq(mv("@CHAR-CHLOE spots the old luggage bag in @CHAR-FRANK's hand and rushes over"), 'CHAR-CHLOE', 'D3 038 not the owner of the hand');
eq(mv("@CHAR-CHLOE catches @CHAR-DYLAN's eyes, then at once steps over to stand beside @CHAR-GRACE"), 'CHAR-CHLOE', 'D4 095 not the possessive');
eq(mv("@CHAR-GRACE looks at @CHAR-DYLAN, completely confused, while he paces behind her focus."), 'CHAR-DYLAN', 'D5 086 he = Dylan');
eq(mv("Officer walks up the corridor with @CHAR-DYLAN following close beside, passing @CHAR-GRACE"), 'CHAR-DYLAN', 'D6 261 with X following');
eq(mv("@CHAR-GRACE runs her eyes down the papers; tears run down her cheeks; @CHAR-CHLOE bursts into laughter; the line runs on"), '', 'D7 eyes, tears, laughter, a line are not a walk');
eq(mayMove("@CHAR-DYLAN storms off; @CHAR-FRANK follows him with his eyes from the head of the table", 'CHAR-FRANK'), false, 'D8 074 following with the eyes is not a walk');
eq(mayMove("@CHAR-GRACE walks out. @CHAR-FRANK follows to the door", 'CHAR-FRANK'), true, 'D9 187 following to the door is');
const inputD = { characters: [{ id: 'CHAR-GRACE', name: 'Grace', look: { gender: 'woman' } }, { id: 'CHAR-FRANK', name: 'Frank', look: { gender: 'man' } }] };
const manD = [{ kind: 'character', id: 'CHAR-GRACE', tag: '@CHAR-GRACE' }, { kind: 'character', id: 'CHAR-FRANK', tag: '@CHAR-FRANK' }];
const lineD = moverLine(inputD, manD, { characters: ['CHAR-GRACE', 'CHAR-FRANK'], action: '@CHAR-GRACE hurries over to @CHAR-FRANK and takes his weight.' });
ok(/^Who moves: @CHAR-GRACE moves .*; @CHAR-FRANK stays on that spot and does not walk, run or come toward anyone/.test(lineD), `D10 the line: ${lineD}`);
eq(moverLine(inputD, manD, { characters: ['CHAR-GRACE', 'CHAR-FRANK'], action: '@CHAR-GRACE hurries over and @CHAR-FRANK walks to meet her.' }), '', 'D11 both walk: no line');
eq(moverLine(inputD, manD, { characters: ['CHAR-GRACE'], action: '@CHAR-GRACE hurries over.' }), '', 'D12 alone: no line');

/* E: declared travel (pin whoMoves): the author says who moves, the prompt prints it, cut after cut */
const segE = (cuts) => ({ id: 'E01-37', cuts });
const run3 = [
  { characters: ['CHAR-GRACE', 'CHAR-FRANK'], action: '@CHAR-GRACE lunges forward toward @CHAR-FRANK.', travel: [{ who: 'CHAR-GRACE', to: 'CHAR-FRANK', arrives: false }] },
  { characters: ['CHAR-FRANK'], action: '@CHAR-FRANK braces, smiling.', travel: [] },
  { characters: ['CHAR-FRANK', 'CHAR-GRACE'], action: '@CHAR-GRACE reaches him and they hug.', travel: [{ who: 'CHAR-GRACE', to: 'CHAR-FRANK', arrives: true }] },
];
eq(travelIssues(segE(run3), G).join(' | '), '', 'E1 a run over three cuts, declared, passes');
const L = travelLines(segE(run3));
eq(L[0], 'Who moves: only @CHAR-GRACE moves in this shot: @CHAR-GRACE goes to @CHAR-FRANK, still on the way when the shot ends; @CHAR-FRANK stays on that spot and does not walk, run or come toward anyone (turning, rising or sitting in place is allowed).', 'E2 first cut: Grace goes, Frank stays');
eq(L[1], 'Who moves: nobody walks or runs in this shot; @CHAR-FRANK stays on that spot and does not walk, run or come toward anyone (turning, rising or sitting in place is allowed).', 'E3 the cut on Frank: Frank does not run in (the IDEA01 bug)');
ok(/^Who moves: only @CHAR-GRACE moves in this shot: @CHAR-GRACE is still on the way from the shot before and goes on to @CHAR-FRANK and reaches @CHAR-FRANK before the shot ends; @CHAR-FRANK stays/.test(L[2]), `E4 the walk goes on and ends: ${L[2]}`);
const noField = travelIssues(segE([{ characters: ['CHAR-GRACE', 'CHAR-FRANK'], action: '@CHAR-GRACE hurries over to @CHAR-FRANK.' }]), G);
ok(noField.length === 1 && noField[0].includes('say who travels'), 'E5 a walk without travel is refused');
const broken = travelIssues(segE([run3[0], { characters: ['CHAR-FRANK', 'CHAR-GRACE'], action: '@CHAR-FRANK smiles.', travel: [] }]), G);
ok(broken.some((m) => m.includes('still on the way at the end of the cut before')) && broken.some((m) => m.includes('still on the way when the segment ends')), `E6 a walk dropped between two shots and left unfinished is refused: ${broken.join(' | ')}`);
const badEntry = travelIssues(segE([{ characters: ['CHAR-GRACE'], action: 'x', travel: [{ who: 'CHAR-FRANK', to: '', arrives: 'yes', speed: 1 }] }]), G);
eq(badEntry.length, 4, `E7 unknown field, who not listed, empty to, arrives not boolean: ${badEntry.join(' | ')}`);
eq(travelIssues(segE([{ characters: ['CHAR-GRACE'], action: '@CHAR-GRACE runs her eyes down the page.' }]), G).length, 0, 'E8 no walk, no field needed');
eq(travelLines(segE([{ characters: ['CHAR-GRACE', 'CHAR-FRANK'], action: 'x', travel: [] }]))[0], '', 'E9 travel [] with no walk before prints nothing');

/* F: generated lines never contradict the author (IDEA01 audit of 100 prompts, 2026-12-04) */
const { seenFromBehind } = await imp('stagingchecks.mjs');
const { plainWords } = await imp('declared.mjs');
ok(!seenFromBehind({ composition: '@CHAR-GRACE a small figure facing the camera with her handbag' }, 'CHAR-GRACE'), 'F1 a person facing the camera is not seen from behind');
ok(seenFromBehind({ composition: "the back of @CHAR-GRACE's head and shoulder in the right foreground" }, 'CHAR-GRACE'), 'F1 the back of a head is');
ok(seenFromBehind({ composition: 'x' }, 'CHAR-DYLAN', ['CHAR-DYLAN']), 'F1 the foreground shoulder of an over-the-shoulder shot is');
ok(!seenFromBehind({ composition: '@CHAR-CHLOE in profile at the left' }, 'CHAR-CHLOE'), 'F1 a profile is not');
eq(plainWords('Opening state: Grace standing in the north-east corner, one step west of the cabinet, facing west.'), 'Opening state: Grace standing in the corner, one step aside of the cabinet.', 'F2 compass words go');
eq(plainWords('- Grace: "We drive north tonight."'), '- Grace: "We drive north tonight."', 'F2 dialogue is never touched');
eq(plainWords('Camera movement: Static locked-off shot\nStability: Slight handheld shake'), 'Camera movement: Static shot held by hand: no pan, no travel\nStability: Slight handheld shake', 'F3 static and handheld are one order');
eq(stagingIssues(seg([{ seconds: 2.5, characters: ['CHAR-GRACE', 'CHAR-FRANK'], action: "@CHAR-GRACE's eyes cross the floor to her husband." }])).length, 0, 'F4 eyes that cross the floor are not a walk (051)');
eq(stagingIssues(seg([{ seconds: 2.5, characters: ['CHAR-CHLOE'], action: '@CHAR-CHLOE crosses to the sofa and lowers herself onto it.' }])).length, 1, 'F4 a walk across the room in 2.5 s is refused (274)');
eq(stagingIssues(seg([{ seconds: 2.5, characters: ['CHAR-DYLAN'], action: '@CHAR-DYLAN storms off out of the frame at the right.' }])).length, 0, 'F4 a walk out of the picture shows one end only');
eq(stagingIssues(seg([{ seconds: 2.5, characters: ['CHAR-CHLOE'], action: '@CHAR-CHLOE snaps the word, bends, snatches up the bag, pulls the door open, steps out and lets it swing.' }]), ADVICE).filter((m) => m.includes('actions: the model drops')).length, 1, 'F5 a crowded short cut is advised');

/* G: everyone the action does not move is still, when every word of motion is the walker's (IDEA01 047: Frank is "her husband", never named) */
const { onlyMoversMove } = await imp('stagingchecks.mjs');
const a047 = "@CHAR-GRACE hurries two quick steps across the corner and slides an arm under her husband's arm, taking his weight as he comes upright, while @CHAR-CHLOE keeps her arms folded beside them and @CHAR-DYLAN stands with his back to the camera watching.";
ok(onlyMoversMove(a047, G), 'G1 047: only Grace moves');
const inputG = { characters: [{ id: 'CHAR-GRACE', name: 'Grace', look: { gender: 'woman' } }, { id: 'CHAR-FRANK', name: 'Frank', look: { gender: 'man' } }, { id: 'CHAR-CHLOE', name: 'Chloe', look: { gender: 'woman' } }] };
const manG = ['CHAR-GRACE', 'CHAR-FRANK', 'CHAR-CHLOE'].map((id) => ({ kind: 'character', id, tag: `@${id}` }));
ok(/@CHAR-FRANK/.test(moverLine(inputG, manG, { characters: ['CHAR-GRACE', 'CHAR-FRANK', 'CHAR-CHLOE'], action: a047 }).split('; ')[1] ?? ''), 'G2 047: Frank is promised still');
ok(!onlyMoversMove("@CHAR-OFFICER walks on while @CHAR-GRACE stays, her eyes following her son", G), 'G3 an unexplained "following": nothing promised');

/* H: prompt length and screen direction (app patch 2026-12-04) */
const { mergeSilentLines, dropRepeatedBackground, axisLine } = await imp('declared.mjs');
eq(mergeSilentLines('X\nOutside the explicitly written dialogue, Grace does not add speech or silent mouthing.\nOutside the explicitly written dialogue, Chloe does not add speech or silent mouthing.\nBrunette does not speak. Do not lip-sync or silently mouth words. Breathing, swallowing and involuntary facial movement are allowed.'),
  'X\nOutside the explicitly written dialogue, Grace and Chloe do not add speech or silent mouthing.\nBrunette does not speak. Do not lip-sync or silently mouth words. Breathing, swallowing and involuntary facial movement are allowed.', 'H1 one silence sentence per kind, for all the people of that kind');
const bg = dropRepeatedBackground('Camera position: at shoulder height, over-the-shoulder shot over @CHAR-CHLOE\'s left shoulder toward @CHAR-GRACE; @CHAR-CHLOE in the right foreground, the wall with the double glass doors to the lobby and the host stand in the background; the double glass doors to the lobby, on the left of the frame in the background\nComposition: the back of @CHAR-CHLOE\'s head in the right foreground; @CHAR-GRACE at the centre; behind her the wall with the double glass doors to the lobby and the host stand, the double glass doors on the left of the frame in the background; a red umbrella by the stand');
ok(/^Composition: the back of @CHAR-CHLOE's head in the right foreground; @CHAR-GRACE at the centre; a red umbrella by the stand$/m.test(bg), `H2 a composition clause that only repeats the camera's background is dropped, people and new things kept (${bg.split('\n')[1]})`);
ok(/^Screen direction \(180-degree rule\): Grace stays on the left of Chloe/.test(axisLine([{ left: 'CHAR-GRACE', right: 'CHAR-CHLOE' }], (w) => ({ 'CHAR-GRACE': 'Grace', 'CHAR-CHLOE': 'Chloe' }[w]))) && axisLine([]) === '', 'H3 the screen direction sentence names who stays left; none without a pair');

if (failures.length) {
  console.log(`TOI-UU-OMNI TEST FAILED — ${failures.length} of ${checks}`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`toi-uu-omni: ${checks} passed, 0 failed`);
