#!/usr/bin/env node
// Static lint & tests for agent-facing context files in engines/omni-flash-b:
//   1) Context byte budgets
//   2) Removal of obsolete/redundant docs and legacy branch terms
//   3) Sync between STAGEs thrown by run-pipeline.mjs and CLAUDE.md
//   4) Deterministic location-use lettering guard
//
//   node tools/agent-context-lint.mjs

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { locationUseProblems } from './location-use.mjs';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(TOOLS, '..', '..');
const SKILL = join(ROOT, 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production');
const UPSTREAM = join(ROOT, 'production', 'seedance', 'shuohao-skills', 'skills', 'novel-storyboard');

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

const BUDGETS = [
  ['CLAUDE.md', join(ROOT, 'CLAUDE.md'), 6500],
  ['seedance-production/SKILL.md', join(SKILL, 'SKILL.md'), 6500],
  ['references/performance.md', join(SKILL, 'references', 'performance.md'), 10000],
  ['references/contract.md', join(SKILL, 'references', 'contract.md'), 14000],
  ['references/author-brief.template.md', join(SKILL, 'references', 'author-brief.template.md'), 13000],
  ['references/director-craft.md', join(SKILL, 'references', 'director-craft.md'), 7500],
  ['references/set-dressing.md', join(SKILL, 'references', 'set-dressing.md'), 2800],
  ['references/sensitive-scenes.md', join(SKILL, 'references', 'sensitive-scenes.md'), 4500],
  ['tools/INPUT-FORMAT.md', join(TOOLS, 'INPUT-FORMAT.md'), 3500],
  ['tools/VOICE-TAGS.md', join(TOOLS, 'VOICE-TAGS.md'), 2500],
];

for (const [label, path, maxBytes] of BUDGETS) {
  const exists = existsSync(path);
  ok(exists, `${label} exists`);
  if (!exists) continue;
  const size = Buffer.byteLength(readFileSync(path, 'utf8'));
  ok(size <= maxBytes, `${label} within context budget (${size} <= ${maxBytes} bytes)`);
}

for (const [label, path] of [
  ['docs/', join(ROOT, 'docs')],
  ['novel-storyboard/SKILL.md', join(UPSTREAM, 'SKILL.md')],
  ['novel-storyboard/references/', join(UPSTREAM, 'references')],
  ['references/prompt-builder-v2.md', join(SKILL, 'references', 'prompt-builder-v2.md')],
  ['references/performance-direction.md', join(SKILL, 'references', 'performance-direction.md')],
]) {
  ok(!existsSync(path), `redundant/obsolete doc removed: ${label}`);
}

ok(existsSync(join(UPSTREAM, 'scripts', 'novel-storyboard.mjs')), 'upstream novel-storyboard.mjs remains intact');

const LEGACY_TERMS = [
  /omni-prompt\/[56]/i,
  /production-trial\//,
  /@Image\d/,
  /\b(?:the-dons-forgotten-queen|kbha-tap3-v4|Bennett|Dishwasher|Ruined Engagement Gown|Woman They Erased|the-last-key)\b/,
];
for (const [label, path] of [
  ['CLAUDE.md', join(ROOT, 'CLAUDE.md')],
  ['seedance-production/SKILL.md', join(SKILL, 'SKILL.md')],
  ['references/performance.md', join(SKILL, 'references', 'performance.md')],
  ['references/author-brief.template.md', join(SKILL, 'references', 'author-brief.template.md')],
]) {
  const txt = readFileSync(path, 'utf8');
  for (const re of LEGACY_TERMS) {
    ok(!re.test(txt), `${label} contains no legacy/anecdote reference (${re})`);
  }
}
ok(!/on the dining-room side|Behind a face is the side NOT looked at/i.test(readFileSync(join(SKILL, 'references', 'performance.md'), 'utf8')), 'performance.md keeps manual spatial prose pruned in favor of space.mjs');
ok(readFileSync(join(SKILL, 'references', 'performance.md'), 'utf8').includes('space.mjs'), 'performance.md points to space.mjs as single source of truth');

const runner = readFileSync(join(ROOT, 'run-pipeline.mjs'), 'utf8');
const claude = readFileSync(join(ROOT, 'CLAUDE.md'), 'utf8');
const stages = [...new Set([...runner.matchAll(/new Stop\(\s*\d+\s*,\s*'([A-Z]+)'/g)].map((m) => m[1]))]
  .filter((s) => s !== 'ENVIRONMENT' && s !== 'DONE');
ok(stages.length > 0, 'extracted stages from run-pipeline.mjs');
for (const st of stages) {
  ok(claude.includes(`\`${st}\``), `CLAUDE.md documents stage ${st}`);
}

const cleanLoc = { id: 'LOC-OFFICE', core: 'Glass office with oak desk.', decor: 'Oak desk and leather chair.', use: { by: 'staff', for: 'meetings', before: 'notes left out', traces: 'open notebook' } };
ok(locationUseProblems(cleanLoc).length === 0, 'locationUseProblems accepts clean spec');
const textLoc = { ...cleanLoc, core: 'Glass office with a sign reads "EXIT" over the door.' };
ok(locationUseProblems(textLoc).some((p) => /lettering|quoted signage/i.test(p)), 'locationUseProblems rejects lettering/quoted signage in core');

if (failures.length) {
  console.log(`AGENT CONTEXT LINT FAILED — ${failures.length} of ${checks}`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`AGENT CONTEXT LINT PASSED — ${checks} assertions`);
