#!/usr/bin/env node
// Omni Flash production workflow (CLI entry kept as seedance.mjs). Zero dependencies, Node 18+.
//
//   adapt     screenplay + character/location/prop data → omni-input.json
//   seed      input → plan skeleton (beat ownership and cut lengths only)
//   validate  plan + input → deterministic gates
//   compile   plan + input → copy-ready prompts + production sheet (runs the gates first)

import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { adaptInput } from './adapter.mjs';
import { compilePlan, renderSheet } from './compiler.mjs';
import { gateFailures, gateReport } from './gates.mjs';
import { seedPlan } from './planner.mjs';
import { slug } from './upstream.mjs';

const USAGE = `seedance.mjs — Omni Flash production workflow (content ≤ 9s + natural end hold ≤ 10s, or the ceilings of source/segment-length.json; no outline, no H3, keyframes optional)

  adapt    --script <screenplay.txt|script.json> --characters <file> --locations <file>
           [--props <file>] [--references <file>] [--title <t>] [--episode <n>] [--prompt-builder omni-prompt/2]     > input.json
  seed     <input.json>                                                              > plan.json
  validate <plan.json> --input <input.json> [--check-files <dir>] [--prompts <dir>] [--constraints <file>]
  compile  <plan.json> --input <input.json> --out <dir> [--check-files <dir>] [--constraints <file>] [--force]
           writes <dir>/<segment>/prompt.txt, <dir>/production.json, <dir>/production.md
`;

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const flag = (rest, name) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 ? rest[i + 1] : null;
};
const need = (rest, name) => {
  const v = flag(rest, name);
  if (!v || v.startsWith('--')) throw new Error(`missing --${name}`);
  return v;
};
const lines = (p) => (p ? readFileSync(p, 'utf8').split('\n').map((l) => l.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean) : []);

function fileExistsIn(dir) {
  if (!dir) return null;
  return (f) => existsSync(isAbsolute(f) ? f : join(resolve(dir), f));
}

function printGates(gates) {
  for (const g of gates) console.log(`${g.ok ? '✓' : '✗'} ${g.id} — ${g.label}${g.detail ? `\n    ${g.ok ? 'note: ' : ''}${g.detail}` : ''}`);
  const bad = gateFailures(gates);
  console.log(bad.length ? `\n${bad.length} gate(s) failed.` : `\nAll ${gates.length} gates passed.`);
  return bad.length;
}

function loadPrompts(dir, plan) {
  if (!dir) return undefined;
  const m = new Map();
  for (const seg of plan.segments ?? []) {
    const f = join(resolve(dir), seg.id, 'prompt.txt');
    if (existsSync(f)) m.set(seg.id, readFileSync(f, 'utf8'));
  }
  return m;
}

export function main(argv) {
  const [cmd, ...rest] = argv;
  if (!cmd || cmd === '--help' || cmd === '-h') return console.log(USAGE);

  if (cmd === 'adapt') {
    const scriptPath = flag(rest, 'script');
    if (!scriptPath) throw new Error('adapt needs --script');
    const raw = readFileSync(scriptPath, 'utf8');
    const script = /\.json$/i.test(scriptPath) ? JSON.parse(raw) : raw;
    const refPath = flag(rest, 'references');
    const input = adaptInput({
      script,
      characters: readJson(need(rest, 'characters')),
      locations: readJson(need(rest, 'locations')),
      props: flag(rest, 'props') ? readJson(flag(rest, 'props')) : [],
      references: refPath ? readJson(refPath) : {},
      title: flag(rest, 'title') ?? undefined,
      episode: flag(rest, 'episode') ? Number(flag(rest, 'episode')) : undefined,
      contentTreatment: flag(rest, 'content-treatment') ? Number(flag(rest, 'content-treatment')) : undefined, // opt-in (references/sensitive-scenes.md); omitted → the input carries no pin and compiles as before
      promptBuilder: flag(rest, 'prompt-builder') ?? undefined, // explicit opt-in for a NEW script (omni-prompt/2); omitted → legacy omni-prompt/1
    });
    return console.log(JSON.stringify(input, null, 2));
  }

  const [path] = rest;
  if (!path || path.startsWith('--')) throw new Error(`${cmd} needs a file\n${USAGE}`);

  if (cmd === 'seed') return console.log(JSON.stringify(seedPlan(readJson(path)), null, 2));

  if (cmd === 'validate' || cmd === 'compile') {
    const plan = readJson(path);
    const input = readJson(need(rest, 'input'));
    const constraints = lines(flag(rest, 'constraints'));
    const fileExists = fileExistsIn(flag(rest, 'check-files'));
    const prompts = loadPrompts(flag(rest, 'prompts'), plan);
    const gates = gateReport(plan, input, { constraints, fileExists, prompts });
    if (cmd === 'validate') {
      process.exitCode = printGates(gates) ? 1 : 0;
      return;
    }
    const failed = printGates(gates);
    if (failed && !rest.includes('--force')) {
      process.exitCode = 1;
      console.error('compile stopped: fix the gates above (or pass --force to write anyway).');
      return;
    }
    const out = resolve(need(rest, 'out'));
    mkdirSync(out, { recursive: true });
    const compiled = compilePlan(input, plan, { constraints, fileExists });
    for (const c of compiled) {
      const dir = join(out, slug(c.segmentId));
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'prompt.txt'), `${c.prompt}\n`);
    }
    writeFileSync(join(out, 'production.json'), JSON.stringify({ title: input.title, gates: gates.map(({ id, ok }) => ({ id, ok })), segments: compiled }, null, 2));
    writeFileSync(join(out, 'production.md'), `${renderSheet(input, plan, compiled)}\n`);
    console.log(`✓ ${compiled.length} segment(s) → ${out}`);
  } else throw new Error(`unknown command ${cmd}\n${USAGE}`);
}

const isMain = () => {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
};
if (isMain()) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    console.error(`✗ ${e.message}`);
    process.exitCode = 1;
  }
}
