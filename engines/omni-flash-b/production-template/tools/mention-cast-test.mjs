#!/usr/bin/env node
// PAM 08/12/2026, phim THE SECOND FACE EP08-S1 (FIX lặp 11 vòng):
//   M1 người chỉ được nhắc trong thoại / chỉ là chủ của người thân ("Elena's mother's necklace") không vào cast của cảnh   skill namematch.presenceText, adapter.finishScene (ghim mention-cast.json)
//   M2 không có ghim: cast như cũ
//   M3 segment-packing không đòi gộp hai segment mà khung khóa không gộp được                                         skill gates.mjs ctx.frameLock (ghim frame-lock-packing.json)
//   node tools/mention-cast-test.mjs

import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(TOOLS, '..', '..');
const SKILL = resolve(ROOT, 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const { presenceText } = await imp('namematch.mjs');
const { adaptInput, checkInput } = await imp('adapter.mjs');
const { gateReport, gateFailures } = await imp('gates.mjs');
const { seedPlan } = await imp('planner.mjs');

let checks = 0;
const failures = [];
const eq = (a, b, msg) => { checks += 1; if (JSON.stringify(a) !== JSON.stringify(b)) failures.push(`${msg}\n    got:      ${JSON.stringify(a)}\n    expected: ${JSON.stringify(b)}`); };
const ok = (c, msg) => { checks += 1; if (!c) failures.push(msg); };

/* M1 presenceText */
eq(presenceText("Evelyn picks up Elena's mother's necklace and stands up."), "Evelyn picks up mother's necklace and stands up.", 'M1 the owner of a relative is dropped');
eq(presenceText("She hugs Dana Reyes' late father's coat."), "She hugs father's coat.", 'M1 a two-word owner and a bare apostrophe after s');
eq(presenceText("Marcus's hand trembles."), "Marcus's hand trembles.", 'M1 a body part keeps its owner (the owner is there)');
eq(presenceText("Zola glares at Marcus."), 'Zola glares at Marcus.', 'M1 a plain mention is untouched');

/* M1 / M2 scene cast */
const ref = (id, name) => ({ id, name, aliases: [], reference: `refs/${id}.png` });
const characters = [ref('CHAR-EVELYN', 'Evelyn'), ref('CHAR-MARCUS', 'Marcus'), ref('CHAR-ELENA', 'Elena'), ref('CHAR-CARTER', 'Carter')];
const script = { title: 'cast', scenes: [{ id: 'S', location: 'LOC-D', time: 'DAY', beats: [
  { action: 'Marcus slams the table.' },
  { action: "Evelyn picks up Elena's mother's necklace and stands up." },
  { speaker: 'CHAR-EVELYN', line: 'Save your excuses for Carter.' },
  { speaker: 'CHAR-MARCUS', line: 'Evelyn, wait.' },
] }] };
const build = (pin) => adaptInput({ script, characters, locations: [{ id: 'LOC-D', name: 'dining room', reference: 'refs/D.png' }], props: [], ...(pin == null ? {} : { mentionCast: pin }) });
const on = build(1);
const off = build();
eq([...on.scenes[0].characters].sort(), ['CHAR-EVELYN', 'CHAR-MARCUS'], 'M1 with the pin: Elena (owner of a relative) and Carter (named in dialogue) are not cast');
eq(on.mentionCast, 1, 'M1 the input carries the pin');
eq(checkInput(on).filter((m) => /mentionCast/.test(m)), [], 'M1 checkInput accepts the pin');
eq([...off.scenes[0].characters].sort(), ['CHAR-CARTER', 'CHAR-ELENA', 'CHAR-EVELYN', 'CHAR-MARCUS'], 'M2 without the pin: cast as before');
eq(off.mentionCast, undefined, 'M2 without the pin the input has no field');
eq([...build(0).scenes[0].characters].sort(), [...off.scenes[0].characters].sort(), 'M2 pin 0 = as before');
let threw = false; try { build(2); } catch { threw = true; }
ok(threw, 'M2 a pin other than 0/1 is refused');
{
  const seed = seedPlan(on);
  ok(seed.segments.every((s) => s.cuts.every((c) => !c.characters.includes('CHAR-ELENA') && !c.characters.includes('CHAR-CARTER'))), 'M1 the seeded skeleton frames neither absent person');
}

/* M3 frame lock */
{
  const input = off; // the old cast: the skeleton counts Elena and Carter
  const tight = seedPlan(input, { maxRefs: 3 }); // force the skeleton apart on references
  const plan = { ...tight, segments: tight.segments.map((s) => ({ ...s, cuts: s.cuts.map((c) => ({ ...c, characters: c.characters.filter((id) => id !== 'CHAR-ELENA' && id !== 'CHAR-CARTER') })) })) };
  ok(plan.segments.length >= 2, `M3 fixture: the skeleton has at least two segments (${plan.segments.length})`);
  const pack = (ctx) => gateFailures(gateReport(plan, input, { constraints: [], ...ctx })).filter((g) => g.id === 'segment-packing' && /would fit one segment/.test(g.detail));
  ok(pack({}).length === 1, 'M3 without the pin the plan with fewer people is asked to pack (as before)');
  // the locked skeleton counts more people than the plan (as EP08-S1 did): pad each locked cut so any two neighbours need more than 7 references
  const crowd = ['X1', 'X2', 'X3', 'X4'];
  const lockTight = new Map(tight.segments.map((s, i) => [s.id, { ...s, cuts: s.cuts.map((c) => ({ ...c, characters: [...c.characters, ...crowd.map((x) => `${x}-${i}`)] })) }]));
  const lockedRefs = (a, b) => 1 + new Set([...a.cuts, ...b.cuts].flatMap((c) => c.characters)).size + new Set([...a.cuts, ...b.cuts].flatMap((c) => c.props)).size;
  ok(lockedRefs(lockTight.get(tight.segments[0].id), lockTight.get(tight.segments[1].id)) > 7, 'M3 fixture: the locked skeleton needs more than 7 references for the two together');
  eq(pack({ frameLock: lockTight }), [], 'M3 with the pin: no demand to pack what the locked skeleton could not pack');
  const lockSame = new Map(plan.segments.map((s) => [s.id, s]));
  ok(pack({ frameLock: lockSame }).length === 1, 'M3 with the pin: a pair the locked skeleton could pack is still asked to pack');
}

if (failures.length) {
  console.error(`mention-cast-test: ${failures.length} of ${checks} checks FAILED`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`mention-cast-test: all ${checks} checks pass`);
