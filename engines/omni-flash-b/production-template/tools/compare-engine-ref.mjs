#!/usr/bin/env node
// Byte-for-byte check of the CURRENT engine against the engine of a git ref, on the films' own video-full/{input,plan}.json (what was delivered).
//
//   node tools/compare-engine-ref.mjs <git-ref> <production-dir> [<production-dir> …]
//   e.g. node production-template/tools/compare-engine-ref.mjs a894e97 production-the-wedding-she-won-t-save production-heard-chef
//
// Each segment is compiled twice (old engine, new engine) and the canonical and delivered (declared) prompts compared. A film whose source/
// carries none of the new pins must print diff 0: that proves the change is opt-in. It does NOT prove a pinned film is better.

import { execSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [ref, ...films] = process.argv.slice(2);
if (!ref || !films.length) { console.log('usage: node tools/compare-engine-ref.mjs <git-ref> <production-dir> [...]'); process.exit(2); }
const ROOT = resolve(execSync('git rev-parse --show-toplevel').toString().trim());
const ENGINE = 'production/seedance/shuohao-skills/skills/seedance-production/scripts';
const tmp = mkdtempSync(join(tmpdir(), 'engine-ref-'));
execSync(`git archive ${ref} ${ENGINE} production/seedance/shuohao-skills/skills/novel-storyboard | tar -x -C "${tmp.replace(/\\/g, '/')}"`, { cwd: ROOT, shell: 'bash' });
const O = await import(pathToFileURL(join(tmp, ENGINE, 'compiler.mjs')).href);
const N = await import(pathToFileURL(join(ROOT, ENGINE, 'compiler.mjs')).href);
let bad = 0;
for (const f of films) {
  const dir = resolve(f);
  const i = join(dir, 'video-full', 'input.json');
  const p = join(dir, 'video-full', 'plan.json');
  if (!existsSync(i) || !existsSync(p)) { console.log(`${f}: skipped (no video-full/input.json + plan.json)`); continue; }
  const input = JSON.parse(readFileSync(i, 'utf8'));
  const plan = JSON.parse(readFileSync(p, 'utf8'));
  let same = 0; const diff = [];
  for (const seg of plan.segments) {
    const a = O.compileSegment(input, seg); const b = N.compileSegment(input, seg);
    if (a.prompt === b.prompt && (a.final ?? null) === (b.final ?? null)) same += 1; else diff.push(seg.id);
  }
  bad += diff.length;
  console.log(`${f}: ${same}/${plan.segments.length} identical${diff.length ? `, DIFFERENT: ${diff.slice(0, 10).join(', ')}${diff.length > 10 ? ' …' : ''}` : ''}`);
}
rmSync(tmp, { recursive: true, force: true });
process.exit(bad ? 1 : 0);
