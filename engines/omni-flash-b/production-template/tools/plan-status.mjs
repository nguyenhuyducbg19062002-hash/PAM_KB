#!/usr/bin/env node
// How much of the creative plan exists? Reads planning/all-segments.json (the locked skeleton) and every planning/full-plan/*.mjs, and says which segments
// have no plan entry yet, by scene, with the allIndex range to hand to an author (`node tools/_show-full.mjs <from> <to>`). It does NOT run the gates
// (that is `build-full-video-prompts.mjs --check <file>` for one file, or the full build for all of them).
//
//   node tools/plan-status.mjs            human summary, exit 0 = every segment has an entry, exit 1 = something is missing or broken
//   node tools/plan-status.mjs --json     the same as JSON
//
// A plan file that cannot be loaded (syntax error), a seedId defined twice, an entry for a segment that does not exist, and an entry whose scene differs
// from the skeleton are reported as `problems`.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(dirname(fileURLToPath(import.meta.url)), '..');
const asJson = process.argv.includes('--json');

export async function planStatus(trial = TRIAL) {
  const skeleton = JSON.parse(readFileSync(join(trial, 'planning', 'all-segments.json'), 'utf8'));
  const segs = [...skeleton.segments].sort((a, b) => a.allIndex - b.allIndex);
  const dir = join(trial, 'planning', 'full-plan');
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.mjs')).sort() : [];
  const problems = [];
  const owner = new Map();
  for (const f of files) {
    let mod;
    try { mod = await import(`${pathToFileURL(join(dir, f)).href}?t=${Date.now()}`); } catch (e) { problems.push({ file: f, problem: `cannot be loaded: ${String(e.message).split('\n')[0]}` }); continue; }
    if (!Array.isArray(mod.default)) { problems.push({ file: f, problem: 'does not default-export an array of segment plans' }); continue; }
    for (const p of mod.default) {
      if (owner.has(p.seedId)) problems.push({ file: f, problem: `${p.seedId} is also defined in ${owner.get(p.seedId)}` });
      else owner.set(p.seedId, f);
      const s = segs.find((x) => x.seedId === p.seedId);
      if (!s) problems.push({ file: f, problem: `${p.seedId} is not a segment of the skeleton` });
      else if (p.scene !== s.scene) problems.push({ file: f, problem: `${p.seedId}: scene ${p.scene} but the skeleton says ${s.scene}` });
    }
  }
  const missing = segs.filter((s) => !owner.has(s.seedId));
  // contiguous runs of missing segments inside one scene → { scene, from, to, count, seedIds }
  const runs = [];
  for (const s of missing) {
    const last = runs[runs.length - 1];
    if (last && last.scene === s.scene && last.to + 1 === s.allIndex) { last.to = s.allIndex; last.count += 1; last.toSeedId = s.seedId; } else runs.push({ scene: s.scene, from: s.allIndex, to: s.allIndex, count: 1, fromSeedId: s.seedId, toSeedId: s.seedId });
  }
  const scenes = [...new Set(segs.map((s) => s.scene))].map((scene) => {
    const all = segs.filter((s) => s.scene === scene);
    return { scene, segments: all.length, planned: all.filter((s) => owner.has(s.seedId)).length, from: all[0].allIndex, to: all[all.length - 1].allIndex };
  });
  return { total: segs.length, planned: segs.length - missing.length, missing: missing.length, files: files.length, scenes, runs, problems, complete: !missing.length && !problems.length };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const st = await planStatus();
  if (asJson) console.log(JSON.stringify(st, null, 2));
  else {
    console.log(`PLAN STATUS: ${st.planned}/${st.total} segments have a plan entry (${st.files} plan file(s))`);
    for (const p of st.problems) console.log(`  PROBLEM ${p.file}: ${p.problem}`);
    if (st.runs.length) {
      console.log('  MISSING (scene · allIndex range · seedIds):');
      for (const r of st.runs) console.log(`    ${r.scene}  ${r.from}-${r.to}  (${r.count})  ${r.fromSeedId}${r.count > 1 ? `..${r.toSeedId}` : ''}   → node tools/_show-full.mjs ${r.from} ${r.to}`);
    }
    if (st.complete) console.log('  every segment has an entry; next: the full build (it applies the gates)');
  }
  process.exit(st.complete ? 0 : 1);
}
