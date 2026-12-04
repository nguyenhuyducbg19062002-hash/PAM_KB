#!/usr/bin/env node
// Depiction contract test for the Omni skill (references/sensitive-scenes.md): the shared classifier / lint, and the contract applied to REAL segments of this run
// (no model call, no write, nothing in the run is changed — plans are cloned in memory).
//
//   node tools/omni-depiction-test.mjs
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(TOOLS, '..');
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const D = await imp('depiction.mjs');
const { compileSegment, treatmentKinds } = await imp('compiler.mjs');
const { gateReport } = await imp('gates.mjs');

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };
const kindsOf = (text, platform = 'omni') => D.functionsOfText(text, { platform }).map((f) => f.kind);
const issuesOf = (text, kinds = []) => D.graphicIssues([{ where: 'x', field: 'f', text }], new Set(kinds)).map((i) => i.id);

/* ---------------- classifier and lint (sentences taken from the rejected Idea002 prompts and from the scripts) ---------------- */
ok(kindsOf('Dunne brings the revolver to Nora\'s temple.').includes('threat'), 'a revolver brought to a temple is a threat event');
ok(!kindsOf('Dunne sits opposite, a revolver on his knee.').includes('threat'), 'a revolver on a knee is not');
ok(kindsOf('Nora zip-tied on a bench, split lip.').includes('restraint') && !kindsOf('Nora zip-tied on a bench, split lip.', 'seedance').includes('restraint'), 'restraint is an Omni-only function');
ok(kindsOf('Nora\'s foot kicks the revolver out of his hand. Luca tackles Pike.').includes('violence'), 'a kick and a tackle are violence');
ok(!kindsOf('She chokes up, choked on tears, her voice strangled.').includes('violence'), 'choked tears and a strangled voice are not violence');
ok(issuesOf('the revolver\'s muzzle at her temple').includes('weapon-contact') && issuesOf('@CHAR-DUNNE\'s revolver held at @CHAR-NORA\'s temple, her eyes on the black sedan').includes('weapon-contact'), 'the two phrasings of rejected prompt 258 are caught');
ok(!issuesOf('the revolver raised in his other hand and levelled across the planks at the men by the sedan').length, 'the levelled version is allowed');
ok(issuesOf('the sheet gathered about her, framed from the shoulders up', ['intimacy']).includes('bedding-cover'), 'rejected prompt 235: a sheet gathered about a person in a bedroom is caught');
ok(!issuesOf('wounded warmth cracks into naked venom and is smothered').length, 'an emotional "naked venom" is not nudity');
ok(D.depictionLines(new Map([['minor', 'x']]), { platform: 'omni' }).length === 0, 'students alone get no sentence');
ok(D.depictionLines(new Map([['restraint', 'x']]), { platform: 'omni' }).length === 1 && D.depictionLines(new Map([['restraint', 'x']]), { platform: 'seedance' }).length === 0, 'the restraint sentence is Omni-only');

/* ---------------- the contract on this run's real segments ---------------- */
const dir = join(TRIAL, 'video-full');
if (!existsSync(join(dir, 'input.json')) || !existsSync(join(dir, 'plan.json'))) {
  // the part above (classifier and lint on fixed sentences) already ran; the rest needs a built workspace (production-<film>/ after the full build)
  if (failures.length) { console.log(`OMNI DEPICTION TEST FAILED (${failures.length})\n  ${failures.join('\n  ')}`); process.exit(1); }
  console.log(`OMNI DEPICTION TEST PASSED — ${checks} checks (the checks on this run's segments were skipped: video-full/ does not exist; run the full build first)`);
  process.exit(0);
}
const input = JSON.parse(readFileSync(join(dir, 'input.json'), 'utf8'));
const plan = JSON.parse(readFileSync(join(dir, 'plan.json'), 'utf8'));
const pinned = (inp, v = 1) => ({ ...inp, contentTreatment: v });
const plain = { ...input };
delete plain.contentTreatment;
const n0 = gateReport(plan, plain, { constraints: [] }).length;
const n1 = gateReport(plan, pinned(input), { constraints: [] }).length;
ok(n1 === n0 + 1 && gateReport(plan, pinned(input), { constraints: [] }).some((g) => g.id === 'depiction'), `an input pinned to the content treatment runs one more gate (${n0} → ${n1}): depiction`);

// a neutral segment is byte-identical with and without the pin; sensitive ones differ only by the sentences of their functions
let neutral = 0;
let changed = 0;
for (const seg of plan.segments) {
  const a = compileSegment(plain, seg, { constraints: [] }).prompt;
  const b = compileSegment(pinned(input), seg, { constraints: [] }).prompt;
  if (a === b) neutral += 1;
  else {
    changed += 1;
    const added = D.depictionLines(treatmentKinds(pinned(input), seg), { platform: 'omni' }).join('\n');
    ok(added && b === `${a}\n\n${added}`, `${seg.id}: a pinned prompt is the unpinned one plus the sentence(s) of its function, nothing else`);
  }
}
ok(neutral > plan.segments.length * 0.85 && changed > 0, `${neutral}/${plan.segments.length} prompts are byte-identical with the content treatment on; ${changed} gain the sentence of their function`);

// the real school slap of this run: the contact is refused, the event stays, the patched version passes
const slap = plan.segments.find((s) => JSON.stringify(s).includes('palm cracks against the girl'));
if (slap) {
  const g = (p) => gateReport({ ...plan, segments: plan.segments.map((s) => (s.id === slap.id ? p : s)) }, pinned(input), { constraints: [] }).find((x) => x.id === 'depiction');
  const before = g(slap);
  ok(!before.ok && before.detail.includes(`${slap.id} `) && /strike-contact/.test(before.detail), `${slap.id}: the exported slap with the palm meeting the cheek fails the depiction gate`);
  const patched = JSON.parse(JSON.stringify(slap)
    .split("her palm cracks against the girl's cheek, snapping @CHAR-CLARA's head sideways").join("out of frame; a sharp crack sounds and @CHAR-CLARA's head snaps sideways")
    .split("her palm meeting the girl's cheek in a blur").join('out of the frame')
    .split('the palm cracking against her cheek').join('the sharp crack of the blow')
    .split('on the hand meeting the cheek').join("on @CHAR-CLARA's face as her head snaps sideways"));
  const after = g(patched);
  ok(!/E01-\d+ [^;]*strike-contact/.test(after.detail.split('; ').filter((d) => d.startsWith(`${slap.id} `)).join('; ')), `${slap.id}: the same slap carried by the swing, the crack and the head snapping sideways passes — the event stays (a blow, a reaction), the contact is not framed`);
  ok(/violence/.test(JSON.stringify([...D.segmentFunctions({ beats: input.scenes.find((s) => s.id === slap.scene).beats.filter((b) => b.kind === 'action'), cast: slap.cuts.flatMap((c) => c.characters), input, platform: 'omni' }).keys()])), `${slap.id}: the script calls for a blow`);
}

// the Omni prompt format is read as the platform reads it
const sample = compileSegment(pinned(input), plan.segments[0], { constraints: [] }).prompt;
const texts = D.promptTexts(sample);
ok(texts.length > 3 && texts.every((t) => !/Authoritative|Preserve face|No illustration|Do not merge/.test(t.text)), 'promptTexts keeps the plan text of an Omni prompt and drops the fixed paragraphs');

if (failures.length) {
  console.log(`✗ OMNI DEPICTION TEST FAILED — ${failures.length} of ${checks} checks:\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log(`OMNI DEPICTION TEST PASSED — ${checks} checks (${neutral} byte-identical neutral prompts, ${changed} with a function)`);
