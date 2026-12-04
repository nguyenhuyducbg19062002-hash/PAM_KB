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
const { nameTags, dropOffFrameThings } = await imp('declared.mjs');
const { heldComposition } = await imp('direction.mjs');
const { cutHandsText } = await import(pathToFileURL(join(TOOLS, 'space.mjs')).href);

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

if (failures.length) {
  console.log(`TOI-UU-OMNI TEST FAILED — ${failures.length} of ${checks}`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`toi-uu-omni: ${checks} passed, 0 failed`);
