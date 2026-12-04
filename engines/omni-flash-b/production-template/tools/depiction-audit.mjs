#!/usr/bin/env node
// Read-only depiction audit of an EXISTING Omni export (references/sensitive-scenes.md): for every segment, which depiction functions the script calls for (a weapon levelled,
// a shot, an injury, a blow, two adults in a bedroom, a young character with another sensitive function, a captive) and which over-specific depictions the exported prompt
// carries on top of them. It changes nothing and needs no pin: it is how you find the segments to re-author before moving a finished run onto the content treatment.
//
//   node tools/depiction-audit.mjs [--dir video-full] [--ids E01-258,E01-259] [--out report.md]
//
// Generic: reads <dir>/input.json + <dir>/plan.json + <dir>/NNN/prompt.txt. Nothing here knows a script.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(TOOLS, '..');
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (dir, f) => import(pathToFileURL(join(dir, f)).href);
const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };

const { editorNotes, segmentFunctions, graphicIssues, promptTexts } = await imp(SKILL, 'depiction.mjs');
const dir = resolve(flag('--dir') ?? join(TRIAL, 'video-full'));
const input = JSON.parse(readFileSync(join(dir, 'input.json'), 'utf8'));
const plan = JSON.parse(readFileSync(join(dir, 'plan.json'), 'utf8'));
const only = flag('--ids') ? new Set(flag('--ids').split(',')) : null;
const scenes = new Map(input.scenes.map((s) => [s.id, s]));

const rows = [];
plan.segments.forEach((seg, i) => {
  if (only && !only.has(seg.id)) return;
  const sc = scenes.get(seg.scene);
  const beats = [];
  for (const c of seg.cuts) {
    if (c.continues) continue;
    for (let n = c.beats[0]; n <= c.beats[1]; n++) if (sc?.beats[n - 1]) beats.push(sc.beats[n - 1]);
  }
  const kinds = segmentFunctions({ beats, cast: [...new Set(seg.cuts.flatMap((c) => c.characters ?? []))], input, platform: 'omni', headings: [sc?.heading] });
  const f = join(dir, String(i + 1).padStart(3, '0'), 'prompt.txt');
  const prompt = existsSync(f) ? readFileSync(f, 'utf8') : '';
  rows.push({ id: seg.id, stt: i + 1, kinds: [...kinds.keys()], cues: Object.fromEntries(kinds), editor: editorNotes(kinds), issues: graphicIssues(promptTexts(prompt), kinds) });
});

const flagged = rows.filter((r) => r.kinds.length);
const dirty = rows.filter((r) => r.issues.length);
const out = [];
const P = (s = '') => out.push(s);
P(`# Depiction audit — ${input.title}`);
P(`prompts: ${dir}/NNN/prompt.txt · segments audited: ${rows.length} · input pinned to content treatment: ${input.contentTreatment ?? 0}`);
P();
P(`- segments whose script beats call for a depiction function: ${flagged.length}`);
for (const k of ['threat', 'fired', 'injury', 'violence', 'intimacy', 'minor', 'restraint']) P(`  - ${k}: ${rows.filter((r) => r.kinds.includes(k)).map((r) => r.id).join(', ') || '—'}`);
P(`- segments whose exported prompt carries an over-specific depiction (the gate \`depiction\` would stop them): ${dirty.length}`);
P();
const edit = rows.filter((r) => r.editor.length);
P(`- segments that need an EDITOR's decision (the pipeline never changes an age, a plot or a line): ${edit.length}`);
P();
if (edit.length) { P('## Editor decisions'); for (const r of edit) P(`- ${r.id} (STT ${r.stt}): ${r.editor.join('; ')}`); P(); }
P('## Segments to re-author before this run moves onto the content treatment');
for (const r of dirty) {
  P(`### ${r.id} (STT ${r.stt}) — functions: ${r.kinds.join(', ') || 'none'}${r.kinds.length ? ` (${r.kinds.map((k) => `${k}: "${r.cues[k]}"`).join('; ')})` : ''}`);
  const seen = new Set();
  for (const i of r.issues) { const key = `${i.id}|${i.hit}`; if (seen.has(key)) continue; seen.add(key); P(`- [${i.id}] "${i.hit}" (${i.where} ${i.field}) — ${i.remedy}`); }
  P();
}
if (!dirty.length) P('none');
const text = `${out.join('\n')}\n`;
if (flag('--out')) { writeFileSync(resolve(flag('--out')), text); console.log(`${rows.length} segments audited → ${flag('--out')} (${flagged.length} with a function, ${dirty.length} with over-specific depiction)`); }
else process.stdout.write(text);
