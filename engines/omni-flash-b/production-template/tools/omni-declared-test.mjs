#!/usr/bin/env node
// Declared references test (skill declared.mjs, pinned by source/reference-declaration.json → input.declaredReferences). In memory, writes nothing.
//
//   D-1 without the pin the compiled segment is exactly what it was (no `final`, manifest in location → characters → props order)
//   D-2 with the pin the manifest is in the alphabetical order of the ids and `final` declares every reference once ("CHAR-X = Name (gender, N years old).")
//   D-3 after the declarations every reference is called by its name; no @ tag is left; the canonical prompt (what the gates read) keeps its tags
//   D-4 two characters with one first name are called by their full names; a prop and a place are called by their phrase
//
//   node tools/omni-declared-test.mjs

import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(TOOLS, '..', '..');
const SKILL = resolve(ROOT, 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const { adaptInput } = await imp('adapter.mjs');
const { buildManifest, compileSegment, finalPrompt } = await imp('compiler.mjs');
const { declareReferences } = await imp('declared.mjs');
const { seedPlan } = await imp('planner.mjs');

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

const characters = (second = 'Dominic Rossi') => [
  { id: 'CHAR-ELENA', name: 'Elena Marsh', aliases: ['Elena'], reference: 'refs/CHAR-ELENA.png', age: 25, look: { gender: 'woman' } },
  { id: 'CHAR-DOMINIC', name: second, aliases: [second.split(' ')[0]], reference: 'refs/CHAR-DOMINIC.png', age: 35, look: { gender: 'man' } },
];
const build = (pin, chars = characters()) => adaptInput({
  script: { title: 'declared fixture', scenes: [{ id: 'S-WEDDING', location: 'LOC-CHURCH', time: 'DAY', beats: [{ action: `${chars[0].aliases[0]} kisses ${chars[1].aliases[0]} at the altar and the two trade rings.` }] }] },
  characters: chars,
  locations: [{ id: 'LOC-CHURCH', name: 'CHURCH', reference: 'refs/LOC-CHURCH.png', declare: { phrase: 'The church' } }],
  props: [],
  promptBuilder: 'omni-prompt/4',
  promptMode: 'lean',
  ...(pin ? { declaredReferences: 1 } : {}),
});
const segOf = (input) => {
  const seg = seedPlan(input, {}).segments[0];
  seg.blocking = 'In @LOC-CHURCH, @CHAR-ELENA stands at the altar facing @CHAR-DOMINIC';
  seg.startState = '@CHAR-ELENA and @CHAR-DOMINIC face each other at the altar';
  seg.endState = '@CHAR-ELENA and @CHAR-DOMINIC hold hands at the altar';
  seg.cuts.forEach((c) => {
    c.size = 'wide'; c.lens = '35mm'; c.cameraPosition = 'at the back of the nave'; c.composition = '@CHAR-ELENA at the left, @CHAR-DOMINIC at the right';
    c.camera = 'static'; c.stability = 'stable'; c.action = '@CHAR-ELENA kisses @CHAR-DOMINIC and the two trade rings.';
    c.performance = [{ who: 'CHAR-ELENA', stimulus: 'the vow', reaction: 'she smiles', shift: 'nerves turn to joy', response: 'she lifts her chin' }];
    c.eyeline = '@CHAR-ELENA looks at @CHAR-DOMINIC'; c.focus = 'on @CHAR-ELENA'; c.lighting = 'warm window light'; c.sfx = 'a quiet organ';
    if (c.endHold) c.endHold.state = 'both stand still';
  });
  return seg;
};

/* D-1 */
{
  const input = build(false);
  const c = compileSegment(input, segOf(input), {});
  ok(c.final === undefined && finalPrompt(c) === c.prompt, 'D-1: without the pin there is no final text and the prompt is delivered as it is');
  ok(c.manifest.map((m) => m.id).join() === 'LOC-CHURCH,CHAR-ELENA,CHAR-DOMINIC', 'D-1: without the pin the manifest keeps location → characters in order of appearance');
}

/* D-2 / D-3 */
{
  const input = build(true);
  const seg = segOf(input);
  const c = compileSegment(input, seg, {});
  ok(c.manifest.map((m) => m.id).join() === 'CHAR-DOMINIC,CHAR-ELENA,LOC-CHURCH', `D-2: the manifest is alphabetical by id (got ${c.manifest.map((m) => m.id).join()})`);
  ok(c.manifest.map((m) => m.attachment).join() === '1,2,3', 'D-2: attachments are numbered in that order');
  const f = c.final;
  ok(typeof f === 'string' && finalPrompt(c) === f, 'D-2: the delivered text is `final`');
  const binding = f.match(/REFERENCE BINDING\n([\s\S]*?)\n\n\nSCENE STATE/)?.[1] ?? '';
  const lines = binding.split('\n');
  ok(lines[0] === '@CHAR-DOMINIC = Dominic (man, 35 years old).' && lines[1] === '@CHAR-ELENA = Elena (woman, 25 years old).' && lines[2] === '@LOC-CHURCH = the church.', `D-2: declarations carry the @ of their id, are alphabetical and complete (got ${JSON.stringify(lines.slice(0, 3))})`);
  ok(lines.length > 3 && !/^@/.test(lines[3]), 'D-2: the preservation sentences of the canonical binding follow the declarations');
  ok(!/@(?:CHAR|LOC|PROP)-/.test(f.replace(/^@(?:CHAR|LOC|PROP)-[A-Z0-9-]+ = .*$/gm, '')), 'D-3: no @ tag is left in the delivered text outside the three declaration lines');
  ok(/Action: Elena kisses Dominic and the two trade rings\./.test(f), 'D-3: later mentions are the assigned names');
  ok(/In the church, Elena stands at the altar facing Dominic/.test(f), 'D-3: a place is called by its phrase');
  ok(/@CHAR-ELENA/.test(c.prompt) && /@LOC-CHURCH/.test(c.prompt) && /^@CHAR-DOMINIC$/m.test(c.prompt), 'D-3: the canonical prompt (what the gates read) keeps its tags');
  const sections = f.split('\n\n\n').map((s) => s.split('\n')[0]);
  ok(sections.includes('REFERENCE BINDING') && sections.includes('TIMELINE') && sections.includes('CONSTRAINTS'), 'D-3: the section order of the prompt is unchanged');
  ok(buildManifest(input, seg).map((m) => m.tag).join() === '@CHAR-DOMINIC,@CHAR-ELENA,@LOC-CHURCH', 'D-2: buildManifest agrees');
}

/* D-4 */
{
  const input = build(true, characters('Elena Rossi'));
  const c = compileSegment(input, segOf(input), {});
  ok(/CHAR-DOMINIC = Elena Rossi \(man/.test(c.final) && /CHAR-ELENA = Elena Marsh \(woman/.test(c.final), 'D-4: two people with one first name are declared by their full names');
}
{
  const input = build(true);
  let threw = false;
  try { declareReferences('GENERATION GOAL\nx\n\n\nSCENE STATE\ny', [], input); } catch { threw = true; }
  ok(threw, 'D-4: a prompt without a REFERENCE BINDING section is refused, never written half-converted');
}

if (failures.length) { console.error(`OMNI DECLARED TEST FAILED — ${failures.length} of ${checks}:\n  ${failures.join('\n  ')}`); process.exit(1); }
console.log(`OMNI DECLARED TEST PASSED — ${checks} assertions`);
