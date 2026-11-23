#!/usr/bin/env node
// Creates a new story workspace next to this file:
//
//   node new-story.mjs <slug>                  production-<slug>/  (copy of production-template/)  +  input-<slug>/  (put characters.md + "final script.md" here)
//   node new-story.mjs <slug> --example selftest  the same, but pre-filled with the worked example (input, spec modules, source/*.json, one plan file)
//
// Why a sibling folder: every tool finds the engine at  <trial>/../production/seedance/shuohao-skills/...  so a trial folder MUST sit directly
// next to `production/` (do not move it deeper). Folder names are free.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const [slug, ...rest] = process.argv.slice(2);
const exIdx = rest.indexOf('--example');
const pbIdx = rest.indexOf('--prompt-builder');
const builder = pbIdx >= 0 ? rest[pbIdx + 1] : null;
const example = exIdx >= 0 ? rest[exIdx + 1] : null;

if (!slug || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(slug)) {
  console.error('usage: node new-story.mjs <slug> [--example selftest] [--prompt-builder omni-prompt/4]      (slug: letters, digits, . _ -)');
  process.exit(1);
}
const trial = join(ROOT, `production-${slug}`);
const input = join(ROOT, `input-${slug}`);
if (existsSync(trial) || existsSync(input)) { console.error(`refusing to overwrite: ${existsSync(trial) ? trial : input} already exists`); process.exit(1); }

cpSync(join(ROOT, 'production-template'), trial, { recursive: true });
mkdirSync(input, { recursive: true });
if (builder && builder !== 'omni-prompt/4') { console.error(`--prompt-builder: "${builder}" must be omni-prompt/4 (v5 and v6 were removed)`); process.exit(1); }

if (example) {
  const ex = join(ROOT, 'examples', example);
  if (!existsSync(ex)) { console.error(`no such example: ${ex} (have: ${readdirSync(join(ROOT, 'examples')).join(', ')})`); process.exit(1); }
  cpSync(join(ex, 'input'), input, { recursive: true });
  for (const d of ['tools', 'source', 'planning']) if (existsSync(join(ex, d))) cpSync(join(ex, d), join(trial, d), { recursive: true, force: true });
}

const q = (p) => (/\s/.test(p) ? `"${p}"` : p);
console.log(`created ${trial}\ncreated ${input}${example ? `   (filled from examples/${example})` : ''}\n`);
console.log('next (PowerShell):');
console.log(`  $env:INPUT_DIR = ${q(input)}`);
console.log(`  cd ${q(trial)}`);
console.log('  node tools/pipeline.mjs prepare-assets');
console.log('\nThen follow CLAUDE.md, section "Workflow". INPUT_DIR is only needed for parse-source / prepare-assets.');
