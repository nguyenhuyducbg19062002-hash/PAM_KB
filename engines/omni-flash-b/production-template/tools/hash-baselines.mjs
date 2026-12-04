#!/usr/bin/env node
// Byte-for-byte guard for the frozen prompt builders (omni-prompt/1-4).
//
//   node tools/hash-baselines.mjs --write FILE     compile every segment of the films below with the CURRENT engine and store the SHA-256 of each prompt
//   node tools/hash-baselines.mjs --verify FILE    compile again and compare with FILE: any difference is a failure (exit 1)
//
// A film is { name, dir } where dir holds video-full/input.json + video-full/plan.json (the pair the delivered prompts were built from).
// Films whose folder is missing, or whose input cannot be compiled by the engine, are listed as skipped, never silently dropped.
// `matchesStored` counts the segments whose compiled prompt equals video-full/NNN/prompt.txt (the file the delivery was built from), as a check that the method reproduces the delivery.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
import { FILMS } from './films-registry.mjs';

const sha = (s) => createHash('sha256').update(s).digest('hex');
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const { compileSegment } = await import(pathToFileURL(join(SKILL, 'compiler.mjs')).href);

export function hashFilm(film) {
  const inputFile = join(film.dir, 'video-full', 'input.json');
  const planFile = join(film.dir, 'video-full', 'plan.json');
  if (!existsSync(inputFile) || !existsSync(planFile)) return { skipped: `missing ${existsSync(inputFile) ? 'plan.json' : 'input.json'}` };
  const input = readJson(inputFile);
  const plan = readJson(planFile);
  const hashes = {};
  let matchesStored = 0;
  let stored = 0;
  (plan.segments ?? []).forEach((seg, i) => {
    let prompt;
    try { prompt = compileSegment(input, seg).prompt; } catch (e) { hashes[seg.id] = `ERROR ${String(e.message).slice(0, 80)}`; return; }
    hashes[seg.id] = sha(prompt);
    const f = join(film.dir, 'video-full', String(i + 1).padStart(3, '0'), 'prompt.txt');
    if (existsSync(f)) { stored += 1; if (readFileSync(f, 'utf8').replace(/\r\n/g, '\n').trimEnd() === prompt.trimEnd()) matchesStored += 1; }
  });
  return { builder: input.promptBuilder ?? 'omni-prompt/1', mode: input.promptMode ?? 'full', segments: Object.keys(hashes).length, stored, matchesStored, hashes };
}

const [mode, file] = process.argv.slice(2);
if (!['--write', '--verify'].includes(mode) || !file) {
  console.log('usage: node tools/hash-baselines.mjs --write FILE | --verify FILE');
  process.exit(mode ? 2 : 0);
}
const out = { schema: 'baselines/1', films: {} };
for (const f of FILMS) {
  const r = hashFilm(f);
  out.films[f.name] = r;
  console.log(r.skipped ? `${f.name}: SKIPPED (${r.skipped})` : `${f.name}: ${r.builder}/${r.mode}, ${r.segments} segments, ${r.matchesStored}/${r.stored} equal the stored video-full prompt.txt`);
}
if (mode === '--write') {
  writeFileSync(file, `${JSON.stringify(out, null, 1)}\n`);
  console.log(`written ${file}`);
} else {
  const base = readJson(file);
  let bad = 0;
  let total = 0;
  for (const [name, r] of Object.entries(out.films)) {
    const b = base.films?.[name];
    if (!b || b.skipped || r.skipped) { console.log(`${name}: not compared (${b?.skipped ?? r.skipped ?? 'no baseline'})`); continue; }
    const diff = Object.keys(b.hashes).filter((id) => b.hashes[id] !== r.hashes[id]);
    total += Object.keys(b.hashes).length;
    bad += diff.length;
    console.log(`${name}: ${Object.keys(b.hashes).length - diff.length}/${Object.keys(b.hashes).length} identical${diff.length ? ` — DIFFERENT: ${diff.slice(0, 8).join(', ')}` : ''}`);
  }
  console.log(bad ? `BASELINE FAILED: ${bad} of ${total} prompts changed` : `BASELINE OK: ${total} prompts byte-identical`);
  process.exit(bad ? 1 : 0);
}
