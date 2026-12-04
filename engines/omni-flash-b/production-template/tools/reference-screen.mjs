#!/usr/bin/env node
// Reference screening (references/sensitive-scenes.md, section 5): a refusal about a real or famous person is decided by the IMAGE, not by a segment's wording.
// This tool changes nothing. It answers three questions:
//   1. does any reference PROMPT ask for a likeness (a named real person, "looks like …", a lookalike)?          → reference-prompts.txt
//   2. which references did the owner see refused for their likeness, is that record still bound to the image, and
//      which segments use them (so one image is replaced instead of N prompts being reworded)?                   → source/reference-screening.json
//   3. what kind of reference is each character (a monochrome sketch or a photoreal photograph)? A photoreal face is the kind that can read as a known person.
//
//   node tools/reference-screen.mjs [--ledger source/reference-screening.json] [--strict] [--out report.md]
//
// The ledger is written by hand from the owner's own test, e.g.
//   { "schema": "reference-screening/1", "entries": [ { "id": "CHAR-<ID>", "platform": "flow", "verdict": "rejected", "reason": "prominent people",
//       "message": "This prompt might violate our policies about generating prominent people …", "date": "2026-10-10", "image": "assets/references/CHAR-<ID>.png", "sha256": "<of the image that was refused>" } ] }
// An entry whose sha256 no longer matches the image (a replacement was made) is STALE and ignored. Nothing here knows a script.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(TOOLS, '..');
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const LIKENESS = (await import(pathToFileURL(join(SKILL, 'depiction.mjs')).href)).GRAPHIC.find((g) => g.id === 'celebrity-anchor');

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const lines = (p) => (existsSync(p) ? readFileSync(p, 'utf8').split(/\r?\n/).filter((l) => l.trim()) : []);
const ids = lines(join(TRIAL, 'assets', 'reference-id-list.txt')).map((l) => l.replace(/^\d+\.\s*/, '').trim());
const prompts = lines(join(TRIAL, 'assets', 'reference-prompts.txt'));
const inputFile = ['seedance-input.json', 'omni-input.json'].map((f) => join(TRIAL, 'planning', f)).find(existsSync);
const input = inputFile ? readJson(inputFile) : { scenes: [], characters: [] };
// the segments as they were really planned (video-full/plan.json) when the run has been built, else the packed skeleton
const planFile = join(TRIAL, 'video-full', 'plan.json');
const all = existsSync(planFile) ? { segments: readJson(planFile).segments.map((s) => ({ seedId: s.id, scene: s.scene, cuts: s.cuts })) } : existsSync(join(TRIAL, 'planning', 'all-segments.json')) ? readJson(join(TRIAL, 'planning', 'all-segments.json')) : { segments: [] };
const ledgerPath = resolve(flag('--ledger') ?? join(TRIAL, 'source', 'reference-screening.json'));
const ledger = existsSync(ledgerPath) ? readJson(ledgerPath) : { entries: [] };
const sha = (p) => (existsSync(p) ? createHash('sha256').update(readFileSync(p)).digest('hex') : null);

// 1 · likeness anchors in the reference prompts (the same rule as the plan-text lint) and phrases that ask for a real person
const REAL_PERSON = /\b(?:of one real (?:adult )?human being|real, recognizable|recognizable and faithful individual|a real(?:, living)? person|look-?alike|celebrity|famous (?:actor|actress|singer|model|person)|movie star)\b/i;
const anchors = [];
ids.forEach((id, i) => {
  const text = prompts[i] ?? '';
  const a = text.match(LIKENESS.re);
  const b = text.match(REAL_PERSON);
  if (a) anchors.push({ id, hit: a[0], kind: 'names a real person as the model' });
  if (b) anchors.push({ id, hit: b[0], kind: 'asks for a real or recognizable individual' });
});

// 3 · kind of reference
const kindOf = (text) => (/\bgraphite|pencil|monochrome|sketch\b/i.test(text.slice(0, 400)) ? 'sketch' : /\bphotograph|photoreal|casting-style\b/i.test(text.slice(0, 600)) ? 'photoreal' : 'other');
const kinds = new Map(ids.map((id, i) => [id, id.startsWith('CHAR-') ? kindOf(prompts[i] ?? '') : null]).filter(([, k]) => k));

// 2 · the owner's own refusals, bound to the image by hash
const outfitBase = (id) => id.replace(/^(CHAR-[A-Z0-9]+)(?:-[A-Z0-9]+)*$/, '$1');
const sceneLoc = new Map((input.scenes ?? []).map((s) => [s.id, s.location]));
const usesOf = (id) => {
  const hit = [];
  for (const seg of all.segments ?? []) {
    const cast = new Set(seg.cuts.flatMap((c) => c.characters ?? []));
    const props = new Set(seg.cuts.flatMap((c) => c.props ?? []));
    const locs = new Set((seg.spans ?? [{ scene: seg.scene }]).map((s) => sceneLoc.get(s.scene)).filter(Boolean));
    if (cast.has(id) || [...cast].some((c) => outfitBase(c) === id) || props.has(id) || locs.has(id)) hit.push(seg.seedId);
  }
  return hit;
};
const entries = (ledger.entries ?? []).map((e) => {
  const img = resolve(TRIAL, e.image ?? `assets/references/${e.id}.png`);
  const now = sha(img);
  const status = !e.sha256 ? 'unbound (no hash recorded)' : !now ? 'image not found' : now === e.sha256 ? 'current' : 'stale (the image changed since the refusal)';
  return { ...e, status, uses: usesOf(e.id) };
});

const out = [];
const P = (s = '') => out.push(s);
P(`# Reference screening — ${input.title ?? 'run'}`);
P(`references: ${ids.length} · character references: ${kinds.size} (${[...new Set(kinds.values())].map((k) => `${[...kinds.values()].filter((x) => x === k).length} ${k}`).join(', ') || '—'}) · ledger: ${existsSync(ledgerPath) ? `${entries.length} entr${entries.length === 1 ? 'y' : 'ies'}` : 'none'}`);
P();
P('## 1 · Likeness requests in the reference prompts');
if (anchors.length) {
  const groups = new Map();
  for (const a of anchors) { const k = `"${a.hit}" — ${a.kind}`; groups.set(k, [...(groups.get(k) ?? []), a.id]); }
  for (const [k, who] of groups) P(`- ${who.length} reference(s) (${who.slice(0, 6).join(', ')}${who.length > 6 ? ', …' : ''}): ${k}. Describe an invented person by role and features of their own.`);
}
else P('none: no reference prompt names a real person or asks for a real or recognizable individual.');
P();
P('## 2 · Refusals recorded by the owner');
if (!entries.length) P('none recorded. A refusal is recorded only from the platform\'s own message on a test of the image (see the header of this tool).');
for (const e of entries) {
  P(`- **${e.id}** — ${e.platform ?? '?'} · ${e.verdict} · "${e.reason ?? ''}" · ${e.date ?? ''} · record: ${e.status}`);
  if (e.status === 'current' && e.verdict === 'rejected') {
    P(`  - used by ${e.uses.length} segment(s): ${e.uses.join(', ') || '—'} — replace THIS image; do not reword those prompts.`);
    P('  - replacement: regenerate the BASE image from the same reference prompt and add: "an invented person; give the face two or three distinctive features of their own (taken from the character design) and do not model it on any real or famous person". Record the new image\'s result here.');
  } else if (e.status !== 'current') P(`  - ${e.uses.length} segment(s) use it: ${e.uses.join(', ') || '—'}; the record does not bind to the current image, so it is not acted on.`);
}
P();
P('## 3 · Kind of character reference');
const photoreal = [...kinds].filter(([, k]) => k === 'photoreal').map(([id]) => id);
P(photoreal.length ? `photoreal faces (${photoreal.length}): ${photoreal.join(', ')}` : 'no photoreal face among the character references.');
P();
P('A sketch sheet is the lower-risk kind; a photoreal face can read as a known person even when the prompt never says so (the verified Flow case). The only test that decides it is the platform\'s, on the image.');
const text = `${out.join('\n')}\n`;
if (flag('--out')) { writeFileSync(resolve(flag('--out')), text); console.log(`reference screening → ${flag('--out')}`); } else process.stdout.write(text);
const bad = anchors.length || entries.some((e) => e.status === 'current' && e.verdict === 'rejected');
if (args.includes('--strict') && bad) process.exitCode = 1;
