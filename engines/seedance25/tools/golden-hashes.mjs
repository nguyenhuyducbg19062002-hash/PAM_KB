// G0 (Owner, 2026-12-01: "CHỈ PHÊ DUYỆT G0 CÓ ĐIỀU KIỆN"): a read-only snapshot of every prompt artifact on disk, to
// show that a change round left them byte-identical. It never runs the pipeline and never writes into a film.
//
//   node tools/golden-hashes.mjs --write <manifest.json> [--dir <film dir> ...]   snapshot (refuses an existing file)
//   node tools/golden-hashes.mjs --compare <manifest.json>                        exit 1 on any added/removed/changed file
//
// Films: every folder of films/ plus each --dir. Per film it records whether it has Continuity V1.1 IR
// (film.json "continuity": "v1.1" and at least one segments/*/prompt.ir.json of schema prompt-ir/2). A film without
// it is NOT_APPLICABLE for src/semcheck.mjs; that is a fact about the film, never an error. A manifest is never
// updated in place: a new snapshot needs a new file name, so a difference cannot be made to pass by re-recording.
import { readdirSync, readFileSync, statSync, existsSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
const rel = (p) => relative(ROOT, p).split('\\').join('/');

// The files that make up what a film hands to render: prompts, their IR, the export prompts and the run state.
const KEEP = (r) => /(^|\/)segments\/[^/]+\/(prompt\.txt|prompt\.ir\.json|shots\.json|rhythm\.json)$/.test(r)
  || /(^|\/)export\/.+\/prompt\.txt$/.test(r)
  || /^(state\.json|clips\.json|render-ledger\.json|film\.json)$/.test(r);

function walk(dir, base, out) {
  let es; try { es = readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of es.sort((a, b) => a.name.localeCompare(b.name))) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, base, out);
    else { const r = relative(base, p).split('\\').join('/'); if (KEEP(r)) out.push(p); }
  }
}

export function filmInfo(filmDir) {
  const fj = join(filmDir, 'film.json');
  if (!existsSync(fj)) return null;
  let film; try { film = JSON.parse(readFileSync(fj, 'utf8')); } catch { return { applicable: false, why: 'film.json does not parse' }; }
  const segDir = join(filmDir, 'segments');
  let irs = 0;
  if (existsSync(segDir)) for (const d of readdirSync(segDir)) {
    const p = join(segDir, d, 'prompt.ir.json');
    if (!existsSync(p)) continue;
    try { if (JSON.parse(readFileSync(p, 'utf8')).schema === 'prompt-ir/2') irs++; } catch { /* not IR */ }
  }
  const v11 = film.continuity === 'v1.1' && film.world_state === true;
  const applicable = v11 && irs > 0;
  return { applicable, irs, why: applicable ? 'Continuity V1.1 with prompt-ir/2' : !v11 ? 'NOT_APPLICABLE: no "continuity": "v1.1" world-state film' : 'NOT_APPLICABLE: no prompt-ir/2 file on disk' };
}

export function snapshot(dirs) {
  const films = {};
  for (const d of dirs) {
    const info = filmInfo(d); if (!info) continue;
    const list = []; walk(d, d, list);
    films[rel(d)] = { semcheck: info.applicable ? 'APPLICABLE' : 'NOT_APPLICABLE', why: info.why, ir_files: info.irs, files: Object.fromEntries(list.map((p) => [relative(d, p).split('\\').join('/'), sha(p)])) };
  }
  return { schema: 'golden-hashes/1', taken: new Date().toISOString(), films };
}

export function compare(a, b) {
  const out = { added: [], removed: [], changed: [] };
  for (const f of new Set([...Object.keys(a.films), ...Object.keys(b.films)])) {
    const x = a.films[f]?.files || {}; const y = b.films[f]?.files || {};
    for (const k of Object.keys(x)) if (!(k in y)) out.removed.push(`${f}/${k}`); else if (x[k] !== y[k]) out.changed.push(`${f}/${k}`);
    for (const k of Object.keys(y)) if (!(k in x)) out.added.push(`${f}/${k}`);
  }
  return out;
}

function main(argv) {
  const arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
  const extra = argv.flatMap((v, i) => (argv[i - 1] === '--dir' ? [resolve(v)] : []));
  const filmsDir = join(ROOT, 'films');
  const dirs = [...readdirSync(filmsDir).map((d) => join(filmsDir, d)).filter((p) => statSync(p).isDirectory()), ...extra];
  const w = arg('--write'); const c = arg('--compare');
  if (w) {
    if (existsSync(w)) { console.error(`${w} exists: a golden snapshot is never overwritten; write a new file`); return 2; }
    const s = snapshot(dirs);
    writeFileSync(w, JSON.stringify(s, null, 1) + '\n');
    for (const [f, x] of Object.entries(s.films)) console.log(`${f}: ${Object.keys(x.files).length} file(s); semcheck ${x.semcheck}${x.semcheck === 'NOT_APPLICABLE' ? ` (${x.why})` : ''}`);
    return 0;
  }
  if (c) {
    const a = JSON.parse(readFileSync(c, 'utf8'));
    const dirsOf = Object.keys(a.films).map((f) => resolve(ROOT, f));
    const b = snapshot(dirsOf);
    const d = compare(a, b);
    console.log(`compare ${c}: ${d.changed.length} changed, ${d.added.length} added, ${d.removed.length} removed`);
    for (const [k, l] of Object.entries(d)) for (const x of l.slice(0, 50)) console.log(`  ${k}: ${x}`);
    return d.changed.length + d.added.length + d.removed.length ? 1 : 0;
  }
  console.error('usage: node tools/golden-hashes.mjs --write <new.json> [--dir <film>]... | --compare <manifest.json>');
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
