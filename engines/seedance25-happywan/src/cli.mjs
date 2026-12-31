#!/usr/bin/env node
// Runner: one flow, rerunnable. LLM steps are files the operator (Claude Code or a person) writes
// from code-generated briefs; every other step is code. No network, no render, no paid calls.
//   node src/cli.mjs run films/<slug> [--scene EP08-S2]
// Exit: 0 done · 10 LLM files owed (see PENDING.md) · 11 an LLM file failed validation/lint · 1 input/code error
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { join, exists, readJSON, readText, writeJSON, writeText, sha256, moveFile, listDir, withRunLock } from './util.mjs';
import { ingest, readPerformanceMap } from './ingest.mjs';
import { checkScript, intakeReport, overview, overviewMarkdown, initFilm } from './intake.mjs';
import { runV11 } from './run-v11.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// The one architecture this pipeline runs (film.json "pipeline"). A film made before it keeps its prompts, exports and
// renders as they are; it is not re-run here.
export const PIPELINE = 'director/1';
export function run(filmDirArg, opts = {}) {
  const filmDir = resolve(filmDirArg);
  const film = { dir: filmDirArg, ...readJSON(join(filmDir, 'film.json')) };
  if (film.pipeline !== PIPELINE) throw new Error(`film.json "pipeline" is ${JSON.stringify(film.pipeline ?? null)}, not "${PIPELINE}". A new film gets it from tools/production_preset.mjs. A film made by an earlier pipeline is not changed: its prompts and exports stay as they are; to run it again, restore the code it was made with (work/checkpoints/*/RESTORE.md).`);
  return withRunLock(filmDir, () => runV11(filmDir, film, opts, { ROOT, checkInputs, markNotCurrent, staleIssue, staleSegment, pendingMarkdown }));
}

// Each file of the director is tied to what it was decided from (inputs.lock.json in its segment folder). A rewritten
// file is recorded against the current inputs; an unchanged file whose inputs changed is STALE: it is not compiled or
// exported until it is rewritten, or read again and accepted by name with the reason it still holds (--accept --reason).
// v2: what a field says, not how it is laid out: keys in sorted order, whitespace inside strings collapsed.
const FIELDS_V = 3;
const canon = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);
function fieldDigests(text, v = FIELDS_V) {
  // Top-level fields; a list of objects (shots, beats, performance) by item and field: "shots[3].action".
  let j; try { j = JSON.parse(text); } catch { return null; }
  if (!j || typeof j !== 'object' || Array.isArray(j)) return null;
  const out = {}; const d = (x) => sha256(JSON.stringify(v >= 2 ? canon(x) : x)).slice(0, 12);
  for (const [k, v] of Object.entries(j)) {
    if (Array.isArray(v) && v.length && v.every((x) => x && typeof x === 'object' && !Array.isArray(x))) v.forEach((x, i) => { for (const [f, y] of Object.entries(x)) out[`${k}[${i}].${f}`] = d(y); });
    else out[k] = d(v);
  }
  return out;
}
export function checkInputs(dir, kind, fileText, inputs, opts, segId, pending) {
  const p = join(dir, 'inputs.lock.json'); const lock = exists(p) ? readJSON(p) : {};
  const file = sha256(fileText); const rec = lock[kind];
  const changed = rec ? Object.keys({ ...rec.inputs, ...inputs }).filter((k) => rec.inputs[k] !== inputs[k]) : [];
  const accept = !!opts.accept?.includes(segId);
  if (rec && rec.file === file && !(accept && changed.length)) return changed.length ? changed : null;
  // Every clearance is kept in the lock (history) with what the file really changed, never silent.
  const fields = fieldDigests(fileText); const history = [...(rec?.history || [])];
  if (rec && changed.length) {
    const now = rec.fields ? fieldDigests(fileText, rec.fields_v || 1) : null;
    const moved = rec.fields && now ? [...new Set([...Object.keys(rec.fields), ...Object.keys(now)])].filter((k) => rec.fields[k] !== now[k]) : null;
    const how = rec.file === file ? 'accept' : 'rewrite';
    // A rewrite that changes no field (layout, key order, spacing) is no evidence the file was brought up to date.
    if (how === 'rewrite' && moved && !moved.length && !accept) {
      pending.notes.push(`${segId}: ${kind}.json was rewritten against changed inputs (${changed.join(', ')}) but no field changed (layout only): still STALE.`);
      return changed;
    }
    history.push({ at: new Date().toISOString(), how, inputs_changed: changed, fields_changed: how === 'rewrite' ? moved : [], ...(accept ? { reason: opts.reason } : {}) });
    pending.notes.push(how === 'rewrite' ? `${segId}: ${kind}.json rewritten against changed inputs (${changed.join(', ')}); fields changed: ${moved ? moved.join(', ') || 'none (layout only)' : 'not recorded before'}.` : `${segId}: ${kind}.json accepted against changed inputs (${changed.join(', ')}): "${opts.reason}".`);
  }
  lock[kind] = { file, inputs, recorded: new Date().toISOString(), ...(fields ? { fields, fields_v: FIELDS_V } : {}), ...(history.length ? { history } : {}) };
  writeJSON(p, lock);
  return null;
}
// A STALE segment is not exported again, so an earlier export of it would still look render-ready.
// A marker beside it says it is not current; exportSegment removes the marker when it exports again.
function markNotCurrent(filmDir, film, segId, kind, changed) {
  for (const pid of film.export?.platforms || []) {
    const dir = join(filmDir, 'export', pid, segId);
    if (exists(dir)) writeText(join(dir, 'NOT-CURRENT.md'), `# ${segId}: this export is NOT current

Its ${kind}.json is STALE (changed: ${changed.join(', ')}), so the run did not compile or export it. The prompt, refs/ and renderspec.json here are from an earlier run: do not render from them. Rewrite or, after review, accept the plan; the next export removes this file.
`);
  }
}
function staleIssue(segId, key, changed) {
  return { rule: 'STALE', where: `segments/${segId} rhythm.json + shots.json`, msg: `directed from older inputs (changed: ${changed.join(', ')}). Read briefs/direct-${key}.md again: rewrite what no longer holds, or, if all of it holds, run with --accept ${segId} --reason "<why>"` };
}

// Overview (code): ingest + intake check + per-scene estimate, for choosing the pilot scenes. Exit 1 if
// the intake check fails, so no scene is chosen on a misread script.
export function writeOverview(dirArg) {
  const filmDir = resolve(dirArg);
  const film = { dir: dirArg, ...readJSON(join(filmDir, 'film.json')) };
  const md = readText(join(filmDir, film.source.script));
  const check = checkScript(md);
  writeText(join(filmDir, 'work', 'INTAKE-REPORT.md'), intakeReport(check, film.source.script));
  if (check.fatal.length) { console.error(`intake check failed: ${check.fatal.join('; ')} (see work/INTAKE-REPORT.md)`); return 1; }
  const script = ingest(md, film.source.script);
  if (film.source.performance_map) script.intent_from = { file: film.source.performance_map, notes: readPerformanceMap(script, readText(join(filmDir, film.source.performance_map))) };
  writeJSON(join(filmDir, 'work', 'script.json'), script);
  writeText(join(filmDir, 'OVERVIEW.md'), overviewMarkdown(overview(script, film), film));
  console.log(`overview: ${script.stats.scenes} scenes, ${script.stats.lines} lines -> ${join(dirArg, 'OVERVIEW.md')}`);
  return 0;
}

function staleSegment(filmDir, id, why) {
  const dir = join(filmDir, 'segments', id);
  if (!listDir(dir).length) return; // an emptied folder from an earlier re-cut: nothing to move
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  for (const f of listDir(dir)) moveFile(join(dir, f), join(filmDir, 'stale', `${id}-${stamp}`, f));
  writeText(join(filmDir, 'stale', `${id}-${stamp}`, 'WHY.txt'), why + '\n');
}

function pendingMarkdown(p, film) {
  const out = ['# PENDING', ''];
  if (!p.owed.length && !p.errors.length) out.push('Nothing owed. All segments of the selected scenes are exported.', '');
  if (p.notes.length) out.push('## Notes', ...p.notes.map((n) => `- ${n}`), '');
  if (p.owed.length) out.push('## LLM files owed (exit 10)', 'Write each file from its brief, then run again.', '', ...p.owed.map((o) => `- ${o.step}: \`${o.file}\` ← \`${o.brief}\``), '');
  // Each finding has its class (src/gate.mjs): A fix it yourself, B repair with evidence,
  // C / D for the Owner (DECISIONS.md). Other films print as before.
  const tag = (e) => (p.classify ? ` (class ${e.class || p.classify(e.rule)})` : '');
  if (p.errors.length) out.push('## Fix these (exit 11) — edit the named file, then run again', '', ...p.errors.map((e) => `- [${e.rule}] ${e.where}: ${e.msg}${tag(e)}`), '');
  // The few signals that rendered clips proved worth a look (2026-12-29). Never a block: they are counted from words.
  if (p.review?.length) out.push(`## Read each before the export (${p.review.length})`, 'Look at the shot: fix the file when the finding is right; when it is not, leave the shot as it is. Never drop an act or a look the story needs to make a line go away. The report to the Owner says how many were fixed and why the others stand.', '', ...p.review.map((e) => `- [${e.rule}] ${e.where}: ${e.msg}`), '');
  if (p.warnings?.length) out.push('## Warnings (do not block; read them and fix the named file if they are right)', '', ...p.warnings.map((e) => `- [${e.rule}] ${e.where}: ${String(e.msg).split('\n')[0]}${tag(e)}`), '');
  out.push(`Run: \`node src/cli.mjs run ${film.dir}\``);
  return out.join('\n') + '\n';
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, dir, ...rest] = process.argv.slice(2);
  const sceneIdx = rest.indexOf('--scene'); const acceptIdx = rest.indexOf('--accept'); const assetsIdx = rest.indexOf('--accept-assets');
  const arg = (k) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : undefined; };
  if (cmd === 'init' && dir) {
    try { const f = initFilm({ filmDir: resolve(dir), script: arg('--script'), characters: arg('--characters'), title: arg('--title'), performanceMap: arg('--performance-map') || null }); const o = f.source.origin; console.log(`${o.verified ? `source: Writer run ${o.run}, handover checked` : `note: ${o.warning}`}\ninit: ${dir} (${f.slug}); next: node src/cli.mjs overview ${dir}`); process.exit(0); } catch (e) { console.error(e.message); process.exit(1); }
  }
  if (cmd === 'overview' && dir) {
    try { process.exit(writeOverview(dir)); } catch (e) { console.error(e.message); process.exit(1); }
  }
  if (cmd !== 'run' || !dir) { console.error('usage: node src/cli.mjs init films/<slug> --script <file> --characters <file> [--performance-map <file>] [--title <t>]\n       node src/cli.mjs overview films/<slug>\n       node src/cli.mjs run films/<slug> [--scene <KEY>] [--accept <SEG,...> --reason "<why>"] [--accept-assets <SEG,...>]\n       (--accept and --accept-assets take segment names, never all)'); process.exit(1); }
  try {
    const { code } = run(dir, { scene: sceneIdx >= 0 ? rest[sceneIdx + 1] : undefined, accept: acceptIdx >= 0 ? rest[acceptIdx + 1].split(',') : undefined, reason: arg('--reason'), ...(assetsIdx >= 0 ? { acceptAssets: rest[assetsIdx + 1].split(',') } : {}) });
    process.exit(code);
  } catch (e) { console.error(e.stack || e.message); process.exit(1); }
}
