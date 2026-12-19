#!/usr/bin/env node
// Animal characters (IDEA_18_12_02 THE DOG WHO KNEW THE TRUTH, PAM 19/12/2026). The spec only knew man / woman / girl / boy, so the four dogs were written
// "gender: man" — every prompt said "Scout (man, 5 years old)", "Ethan and Scout are two different men", the reference said "one adult man", the dogs filled the
// 3-people limit, and the script-coverage check flagged it again in every round. Spec `species: 'dog'` + gender male / female fixes all of it.
//
//   A-1 the reference sheet shows a real animal, not "one adult man"
//   A-2 the declaration says "male dog", two dogs are "two different dogs", a dog and a man are never paired, a dog gets no "Clothes in this shot" entry
//   A-3 a dog is not counted against maxCharacters / maxFacesPerCut
//
//   node tools/animal-cast-test.mjs

import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(TOOLS, '..', '..');
const SKILL = resolve(ROOT, 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const { castLimitFailures } = await imp('castlimit.mjs');
const { declarations, apartLines } = await imp('declared.mjs');
const { subjectText } = await import(pathToFileURL(join(TOOLS, 'asset-sheets.mjs')).href);

let checks = 0;
const failures = [];
const ok = (c, msg) => { checks += 1; if (!c) failures.push(msg); };

/* A-1 */
const dog = subjectText({ age: 5 }, { species: 'dog', gender: 'male' });
ok(/^one male dog, a real animal and not a person, about 5 years old/.test(dog), `A-1 animal subject: ${dog}`);
ok(!/\badult man\b/.test(dog), 'A-1 never "adult man"');
ok(subjectText({ age: 40 }, { gender: 'woman' }) === 'one adult woman, age 40', 'A-1 a person is unchanged');

/* A-2 */
const input = {
  identityLines: 1,
  characters: [
    { id: 'CHAR-SCOUT', name: 'Scout', aliases: [], species: 'dog', profile: { age: '5' }, look: { gender: 'dog', animal: true, sex: 'male', skin: 'shiny golden coat', outfit: 'black GPS collar with a tracker' } },
    { id: 'CHAR-MILO', name: 'Milo', aliases: [], species: 'dog', profile: { age: '3' }, look: { gender: 'dog', animal: true, sex: 'male', skin: 'golden coat', outfit: 'black collar with a tracker' } },
    { id: 'CHAR-ETHAN', name: 'Ethan Bennett', aliases: [], profile: { age: '32' }, look: { gender: 'man', skin: 'golden tan skin', outfit: 'black collar shirt' } },
  ],
};
const manifest = input.characters.map((c) => ({ kind: 'character', id: c.id, characterId: c.id, tag: `@${c.id}` }));
const decls = declarations(input, manifest);
const scout = decls.find((d) => d.id === 'CHAR-SCOUT');
ok(/^@CHAR-SCOUT = Scout \(male dog, 5 years old\)/.test(scout.declaration), `A-2 declaration: ${scout.declaration}`);
ok(decls.find((d) => d.id === 'CHAR-ETHAN').declaration.includes('(man, 32 years old)'), 'A-2 a person keeps "man"');
const apart = apartLines(decls).join('\n');
ok(!/two different men/.test(apart), `A-2 a dog and a man are never "two different men": ${apart}`);
ok(/Scout and Milo are two different dogs/.test(apart), `A-2 two look-alike dogs are told apart: ${apart}`);

/* A-3 */
const B = { maxCharacters: 2, maxFacesPerCut: 1 };
const seg = { id: 'E01-1', cuts: [{ size: 'medium shot', characters: ['CHAR-ETHAN', 'CHAR-SCOUT', 'CHAR-MILO'] }] };
const isAnimal = (id) => Boolean(input.characters.find((c) => c.id === id)?.species);
ok(castLimitFailures(B, seg, { manifest }, () => [], isAnimal).length === 0, 'A-3 dogs are not counted');
ok(castLimitFailures(B, seg, { manifest }).length === 2, 'A-3 without isAnimal the limits still apply');

if (failures.length) { console.error(`ANIMAL CAST TEST FAILED — ${failures.length} of ${checks}\n  ${failures.join('\n  ')}`); process.exit(1); }
console.log(`ANIMAL CAST TEST PASSED — ${checks} assertions`);
