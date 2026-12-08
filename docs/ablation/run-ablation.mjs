#!/usr/bin/env node
// Blind Ablation Evaluation harness (Step 4 of Agent Context Optimization).
// Usage:
//   node docs/ablation/run-ablation.mjs --dry-run
//   node docs/ablation/run-ablation.mjs --run [--trials 3]

import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const ENGINE = join(ROOT, 'engines', 'omni-flash-b');
const SKILL_REFS = join(ENGINE, 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'references');
const TOOLS = join(ENGINE, 'production-template', 'tools');
const OUT = join(ROOT, 'docs', 'ablation', '.ablation-out');

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run') || !args.includes('--run');
const tIdx = args.indexOf('--trials');
const trials = tIdx >= 0 ? Math.max(1, Number(args[tIdx + 1]) || 3) : 3;

const VARIANTS = {
  A: {
    desc: 'Full (domain refs + full brief + pre-prune baseline via git HEAD~2 if available)',
    files: ['CLAUDE.md', 'author-brief.template.md', 'performance.md', 'director-craft.md', 'set-dressing.md', 'contract.md'],
  },
  B: {
    desc: 'Domain-only (pruned spatial prose + space.mjs gates)',
    files: ['CLAUDE.md', 'author-brief.template.md', 'performance.md', 'director-craft.md', 'set-dressing.md', 'contract.md'],
  },
  C: {
    desc: 'Minimal (root CLAUDE.md + contract.md schema only, 0 craft/performance skills)',
    files: ['CLAUDE.md', 'contract.md'],
  },
};

function readGitAt(ref, relPath) {
  try {
    return execFileSync('git', ['-C', ROOT, 'show', `${ref}:${relPath}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
}

function resolveVariantTexts(variant) {
  const map = new Map();
  const relSkill = 'engines/omni-flash-b/production/seedance/shuohao-skills/skills/seedance-production/references';
  for (const f of VARIANTS[variant].files) {
    if (f === 'CLAUDE.md') {
      map.set(f, readFileSync(join(ENGINE, 'CLAUDE.md'), 'utf8'));
      continue;
    }
    if (variant === 'A') {
      const prev = readGitAt('HEAD~1', `${relSkill}/${f}`) ?? readGitAt('e32863f', `${relSkill}/${f}`);
      if (prev) { map.set(f, prev); continue; }
    }
    map.set(f, readFileSync(join(SKILL_REFS, f), 'utf8'));
  }
  return map;
}

function bytesOf(map) {
  let n = 0;
  for (const v of map.values()) n += Buffer.byteLength(v, 'utf8');
  return n;
}

console.log('=== ABLATION CONTEXT VARIANTS ===');
for (const k of ['A', 'B', 'C']) {
  const m = resolveVariantTexts(k);
  console.log(`Variant ${k}: ${bytesOf(m)} bytes (${m.size} files) — ${VARIANTS[k].desc}`);
}

const lintRes = spawnSync(process.execPath, [join(TOOLS, 'agent-context-lint.mjs')], { encoding: 'utf8' });
const spaceRes = spawnSync(process.execPath, [join(TOOLS, 'space-test.mjs')], { encoding: 'utf8' });
console.log('\n=== DETERMINISTIC CHECKS ===');
console.log((lintRes.stdout || lintRes.stderr).trim());
console.log((spaceRes.stdout || spaceRes.stderr).trim());
if (lintRes.status !== 0 || spaceRes.status !== 0) process.exit(1);

if (dryRun) {
  console.log('\nDry-run complete. Re-run with `--run --trials 3` when Claude CLI is signed in to generate blinded trial packets in docs/ablation/.ablation-out/.');
  process.exit(0);
}

// Prepare blinded trial packets (stripped of variant IDs and metadata)
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const planOrder = [];
let idx = 0;
for (const variant of ['A', 'B', 'C']) {
  const ctx = resolveVariantTexts(variant);
  const promptText = [...ctx.entries()].map(([name, txt]) => `===== ${name} =====\n${txt}`).join('\n\n');
  for (let t = 1; t <= trials; t += 1) {
    idx += 1;
    const blindId = `blind-${String(idx).padStart(2, '0')}`;
    const dir = join(OUT, blindId);
    mkdirSync(dir, { recursive: true });
    cpSync(join(ENGINE, 'examples', 'selftest'), join(dir, 'workspace'), { recursive: true });
    const outPlan = join(dir, 'workspace', 'planning', 'full-plan', 'sc-EP01-S1.mjs');
    rmSync(outPlan, { force: true });
    const taskPrompt = [
      'Write planning/full-plan/sc-EP01-S1.mjs for scene EP01-S1 using the workspace context.',
      'Strip all variant notes/comments; output valid JS module default-exporting the segment array.',
      '',
      promptText,
    ].join('\n');
    writeFileSync(join(dir, 'prompt.txt'), taskPrompt, 'utf8');
    const claude = spawnSync('claude', ['-p', taskPrompt, '--output-format', 'text'], { cwd: join(dir, 'workspace'), encoding: 'utf8', timeout: 300000 });
    writeFileSync(join(dir, 'stdout.txt'), claude.stdout || claude.stderr || '', 'utf8');
    planOrder.push({ blindId, variant, trial: t, exitCode: claude.status });
  }
}
writeFileSync(join(OUT, 'answer-key.PRIVATE.json'), `${JSON.stringify(planOrder, null, 2)}\n`, 'utf8');
console.log(`Generated ${planOrder.length} blinded trials in ${OUT} (answer key saved separately for post-grading reveal).`);
