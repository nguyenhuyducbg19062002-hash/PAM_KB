// C3 G1–G4 backward-compatibility check (Owner, 2026-12-02): run the CURRENT pipeline on throw-away copies of films
// and hash everything it writes that a render would read (segment prompts, prompt IR, export prompts, state, pending
// list). Run it before a change (--write) and after (--compare): a film without the new flags must come out
// byte-identical. Films are copied without export/, stale/, handoff/, "video test"/ and videos; the real folders are
// never written. A manifest is never overwritten.
//
//   node tools/ab-compat.mjs --write <manifest.json> [--film <dir>]...
//   node tools/ab-compat.mjs --compare <manifest.json>
import { cpSync, mkdtempSync, rmSync, readdirSync, readFileSync, existsSync, writeFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, relative, dirname, sep, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['export', 'stale', 'handoff', 'video test']);
const sha = (b) => createHash('sha256').update(b).digest('hex');
const VOLATILE = new Set(['updated', 'generated', 'recorded', 'taken', 'at']);
const KEEP = (r) => /^segments\/[^/]+\/(prompt\.txt|prompt\.ir\.json|lint\.json)$/.test(r) || /^export\/.+\/prompt\.txt$/.test(r) || /^(state\.json|PENDING\.md|DECISIONS\.md|clips\.json)$/.test(r) || /^continuity\/[^/]+\.json$/.test(r) || /^work\/(performance-qc\.json|CONTINUITY-STATE\.md|CHAIN-REVIEW\.md)$/.test(r);
const norm = (r, buf, dst = '') => {
  const fwd = dst.split(sep).join('/'); const esc = JSON.stringify(dst).slice(1, -1);
  const unpath = (t) => (dst ? [dst, fwd, esc].reduce((x, d) => x.split(d).join('<FILM>'), t) : t);
  if (!r.endsWith('.json')) return unpath(buf.toString('utf8')).replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z/g, 'TS');
  const strip = (o) => (Array.isArray(o) ? o.map(strip) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k]) => !VOLATILE.has(k)).map(([k, v]) => [k, strip(v)])) : o);
  try { return unpath(JSON.stringify(strip(JSON.parse(buf.toString('utf8'))))); } catch { return unpath(buf.toString('utf8')); }
};
function walk(dir, base, out) {
  let es; try { es = readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of es) { const p = join(dir, e.name); if (e.isDirectory()) walk(p, base, out); else { const r = relative(base, p).split(sep).join('/'); if (KEEP(r)) out.push(r); } }
}
export function runCopy(filmDir) {
  const tmp = mkdtempSync(join(tmpdir(), 'abc-'));
  const dst = join(tmp, basename(filmDir));
  try {
    cpSync(filmDir, dst, { recursive: true, filter: (p) => { const rel = relative(filmDir, p); const top = rel.split(sep)[0]; return !SKIP.has(top) && !/\.(mp4|mov)$/i.test(p); } });
    const r = spawnSync(process.execPath, [join(ROOT, 'src', 'cli.mjs'), 'run', dst], { encoding: 'utf8', maxBuffer: 1 << 28 });
    const files = []; walk(dst, dst, files);
    const hashes = Object.fromEntries(files.sort().map((f) => [f, sha(norm(f, readFileSync(join(dst, f)), dst))]));
    const last = (r.stdout || '').trim().split('\n').pop();
    return { exit: r.status, last, files: hashes };
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
function main(argv) {
  const arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
  const extra = argv.flatMap((v, i) => (argv[i - 1] === '--film' ? [resolve(v)] : []));
  const w = arg('--write'); const c = arg('--compare');
  if (w) {
    if (existsSync(w)) { console.error(`${w} exists: never overwritten`); return 2; }
    const films = extra.length ? extra : readdirSync(join(ROOT, 'films')).map((d) => join(ROOT, 'films', d)).filter((p) => statSync(p).isDirectory() && existsSync(join(p, 'film.json')));
    const out = { schema: 'ab-compat/1', films: {} };
    for (const f of films) { const k = relative(ROOT, f).split(sep).join('/'); const t0 = Date.now(); out.films[k] = runCopy(f); console.log(`${k}: exit ${out.films[k].exit}, ${Object.keys(out.films[k].files).length} files, ${((Date.now() - t0) / 1000).toFixed(0)} s — ${out.films[k].last}`); }
    writeFileSync(w, JSON.stringify(out, null, 1) + '\n');
    return 0;
  }
  if (c) {
    const a = JSON.parse(readFileSync(c, 'utf8')); let diff = 0;
    for (const [k, x] of Object.entries(a.films)) {
      const y = runCopy(resolve(ROOT, k));
      const changed = Object.keys({ ...x.files, ...y.files }).filter((f) => x.files[f] !== y.files[f]);
      diff += changed.length + (x.exit !== y.exit ? 1 : 0);
      console.log(`${k}: exit ${x.exit} -> ${y.exit}; ${changed.length} file(s) differ${changed.length ? `: ${changed.slice(0, 12).join(', ')}` : ''}`);
    }
    console.log(diff ? `DIFFERENT (${diff})` : 'IDENTICAL');
    return diff ? 1 : 0;
  }
  console.error('usage: --write <new.json> [--film <dir>]... | --compare <manifest.json>'); return 2;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
