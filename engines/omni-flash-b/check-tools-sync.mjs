#!/usr/bin/env node
// One source for the engine tools: production-template/tools/ is the only place a tool is changed.
// A film workspace (production-<film>/tools/) holds a copy of every template tool, byte for byte, plus the film's own data files
// (spec-*.mjs written at the SPECS stage) and tools that are explicitly film-only (named in FILM_ONLY below).
// Exit 0 = in sync; exit 1 = a film copy drifted (a tool was patched inside a workspace) or a template tool is missing there.
//   node check-tools-sync.mjs            check every production-<film>/
//   node check-tools-sync.mjs --fix      copy the template version over every drifted engine tool (film data is never touched)
import { copyFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const TEMPLATE = join(ROOT, 'production-template', 'tools');
const FILM_DATA = new Set(['spec-characters.mjs', 'spec-locations.mjs', 'spec-props.mjs']);
const FILM_ONLY = { 'the-dons-forgotten-queen': ['film-cards-finalize.mjs'] };
const fix = process.argv.includes('--fix');

const same = (a, b) => readFileSync(a).equals(readFileSync(b));
const engineTools = readdirSync(TEMPLATE).filter((f) => !FILM_DATA.has(f));
let drift = 0;
for (const d of readdirSync(ROOT).filter((x) => x.startsWith('production-') && x !== 'production-template')) {
  const tools = join(ROOT, d, 'tools');
  if (!existsSync(tools)) continue;
  const film = d.slice('production-'.length);
  const problems = [];
  for (const f of engineTools) {
    const w = join(tools, f);
    if (existsSync(w) && same(join(TEMPLATE, f), w)) continue;
    problems.push(`${existsSync(w) ? 'khác template' : 'thiếu'}: ${f}`);
    if (fix) copyFileSync(join(TEMPLATE, f), w);
  }
  const extra = readdirSync(tools).filter((f) => !engineTools.includes(f) && !FILM_DATA.has(f) && !(FILM_ONLY[film] ?? []).includes(f));
  for (const f of extra) problems.push(`tool chỉ có trong phim, chưa khai FILM_ONLY: ${f}`);
  drift += problems.length;
  console.log(problems.length ? `${d}: ${problems.length} chỗ lệch${fix ? ' (đã chép bản template cho tool lệch)' : ''}\n${problems.map((p) => `  - ${p}`).join('\n')}` : `${d}: đồng bộ với template`);
}
process.exit(drift && !fix ? 1 : 0);
