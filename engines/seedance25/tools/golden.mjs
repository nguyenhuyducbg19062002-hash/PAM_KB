#!/usr/bin/env node
// Baseline / golden tool for Continuity V1.1 (Implementation Plan §2). Dev tool, not a pipeline step.
// It never writes under films/ or _baselines/: films are copied to <os.tmpdir>/sd25-golden/films/<slug>
// and run there with `node --permission` (writes only allowed inside that folder) and tools/offline-guard.mjs
// (network, DNS, child processes and workers throw and are logged).
//
//   node tools/golden.mjs hash-tree <out.sha256> <path> [<path> ...] sha256 of every file under the dirs (or the files)
//   node tools/golden.mjs verify-tree <file.sha256>                    re-hash; report added/removed/changed
//   node tools/golden.mjs selftest <outDir>                            prove the guard and the write limit work
//   node tools/golden.mjs capture <outDir>                             copy the control films, run, snapshot
//   node tools/golden.mjs diff-runs <runA> <runB> <out.json>           every differing file and line, A vs B
//   node tools/golden.mjs compare <goldenDir> <runDir> <VOLATILE.json> [<out.json>]
//   node tools/golden.mjs offline-static <out.json>                    import graph of src/cli.mjs
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { builtinModules } from 'node:module';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FILMS = ['the-street', 'pilot-ep01-s2', 'hero-name']; // fixed order: pilot-ep01-s2 reads ../the-street/references
const RUN_ROOT = join(tmpdir(), 'sd25-golden');
const CLI = join(REPO, 'src', 'cli.mjs');
const GUARD = join(REPO, 'tools', 'offline-guard.mjs');
const TEXT = /\.(md|json|txt|csv|ya?ml|log)$/i;
// Prompt and RenderSpec files are compared raw, always (plan §2.2.4).
const PROTECTED = [/(^|\/)prompt\.[^/]+$/, /(^|\/)renderspec\.json$/, /(^|\/)FINAL_VIDEO_PROMPTS\.txt$/];

const posix = (p) => p.split(sep).join('/');
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const writeJSON = (p, o) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, JSON.stringify(o, null, 2) + '\n'); };
const readJSON = (p) => JSON.parse(readFileSync(p, 'utf8'));

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (e.isFile()) out.push(p); else out.push(p + ' [not a regular file]');
  }
  return out;
}
// Map relpath -> sha256 for every file under dir (relpath relative to `base`).
function hashTree(dir, base) {
  const m = new Map();
  for (const f of (statSync(dir).isFile() ? [dir] : walk(dir)).sort()) m.set(posix(relative(base, f)), f.endsWith('[not a regular file]') ? 'NOT-A-FILE' : sha(readFileSync(f)));
  return m;
}
const manifestText = (m) => [...m].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([p, h]) => `${h}  ${p}`).join('\n') + '\n';
function parseManifest(text) {
  const roots = []; const m = new Map();
  for (const line of text.split('\n')) {
    if (line.startsWith('# root: ')) roots.push(line.slice(8).trim());
    else if (line && !line.startsWith('#')) { const i = line.indexOf('  '); m.set(line.slice(i + 2), line.slice(0, i)); }
  }
  return { roots, m };
}
function diffMaps(a, b) {
  const added = [...b.keys()].filter((k) => !a.has(k)).sort();
  const removed = [...a.keys()].filter((k) => !b.has(k)).sort();
  const changed = [...a.keys()].filter((k) => b.has(k) && a.get(k) !== b.get(k)).sort();
  return { added, removed, changed };
}

function hashTreeCmd(out, dirs) {
  const all = new Map(); const header = [`# sha256 manifest, ${new Date().toISOString()}`];
  for (const d of dirs) { const abs = resolve(d); header.push(`# root: ${posix(relative(REPO, abs))}`); for (const [k, v] of hashTree(abs, REPO)) all.set(k, v); }
  writeFileSync(out, header.join('\n') + '\n' + manifestText(all));
  console.log(`hash-tree: ${all.size} files -> ${out}`);
}
function verifyTreeCmd(file) {
  const { roots, m } = parseManifest(readFileSync(file, 'utf8'));
  const now = new Map();
  for (const r of roots) for (const [k, v] of hashTree(join(REPO, r), REPO)) now.set(k, v);
  const d = diffMaps(m, now);
  const n = d.added.length + d.removed.length + d.changed.length;
  console.log(`verify-tree: ${now.size} files now, ${m.size} recorded; added ${d.added.length}, removed ${d.removed.length}, changed ${d.changed.length}`);
  for (const k of ['added', 'removed', 'changed']) for (const p of d[k]) console.log(`  ${k}: ${p}`);
  return n ? 1 : 0;
}

function guardedNode(args, logPath) {
  // --allow-fs-write limits every write of the child to RUN_ROOT; the guard blocks network and processes.
  return spawnSync(process.execPath, ['--permission', '--allow-fs-read=*', `--allow-fs-write=${RUN_ROOT}${sep}*`, '--import', pathToFileURL(GUARD).href, ...args],
    { cwd: RUN_ROOT, encoding: 'utf8', env: { ...process.env, SD25_GUARD_LOG: logPath }, maxBuffer: 64 * 1024 * 1024, windowsHide: true });
}
function freshRoot() {
  const rel = relative(REPO, RUN_ROOT);
  if (!rel.startsWith('..') && !/^[A-Za-z]:/.test(rel)) throw new Error(`run root ${RUN_ROOT} is inside the repo`);
  rmSync(RUN_ROOT, { recursive: true, force: true });
  mkdirSync(join(RUN_ROOT, 'films'), { recursive: true });
}

function selftestCmd(outDir) {
  freshRoot();
  const probe = join(REPO, 'films', '_golden_write_probe.txt');
  const script = join(RUN_ROOT, 'selftest.mjs');
  writeFileSync(script, `import { writeFileSync } from 'node:fs';
const r = {};
const tryIt = async (k, f) => { try { await f(); r[k] = 'NOT BLOCKED'; } catch (e) { r[k] = 'blocked: ' + (e.code || e.message).slice(0, 80); } };
await tryIt('fetch', () => fetch('http://127.0.0.1:9/'));
await tryIt('http.get', async () => (await import('node:http')).get('http://127.0.0.1:9/'));
await tryIt('https.request', async () => (await import('node:https')).request('https://127.0.0.1:9/'));
await tryIt('net.connect', async () => (await import('node:net')).connect(9, '127.0.0.1'));
await tryIt('net.Socket.connect', async () => { const n = await import('node:net'); new n.Socket().connect(9, '127.0.0.1'); });
await tryIt('dns.lookup', async () => (await import('node:dns')).lookup('localhost', () => {}));
await tryIt('dns.promises.lookup', async () => (await import('node:dns/promises')).lookup('localhost'));
await tryIt('child_process.spawnSync', async () => (await import('node:child_process')).spawnSync('cmd', ['/c', 'echo']));
await tryIt('child_process.exec', async () => (await import('node:child_process')).exec('echo'));
await tryIt('worker_threads.Worker', async () => new (await import('node:worker_threads')).Worker('0', { eval: true }));
await tryIt('write into repo films/', () => writeFileSync(${JSON.stringify(probe)}, 'x'));
await tryIt('write into run root (must be allowed)', () => writeFileSync(${JSON.stringify(join(RUN_ROOT, 'allowed.txt'))}, 'x'));
console.log(JSON.stringify(r));
`);
  const log = join(RUN_ROOT, 'guard-selftest.log');
  const res = guardedNode([script], log);
  const result = (() => { try { return JSON.parse(res.stdout.trim().split('\n').pop()); } catch { return { parse_error: res.stdout, stderr: res.stderr }; } })();
  const guardLog = existsSync(log) ? readFileSync(log, 'utf8') : '';
  const expectAllowed = 'write into run root (must be allowed)';
  const ok = Object.entries(result).every(([k, v]) => (k === expectAllowed ? v === 'NOT BLOCKED' : String(v).startsWith('blocked'))) && !existsSync(probe) && Object.keys(result).length === 12;
  const report = { ok, node: process.version, flags: ['--permission', '--allow-fs-read=*', `--allow-fs-write=<run root>${sep}*`, '--import tools/offline-guard.mjs'], result, probe_file_exists_after: existsSync(probe), guard_log: guardLog.trim().split('\n').map((l) => l.replace(/argv=.*/, 'argv=…')), exit: res.status };
  writeJSON(join(outDir, 'selftest.json'), report);
  console.log(`selftest: ${ok ? 'PASS' : 'FAIL'}`); console.log(JSON.stringify(result, null, 1));
  return ok ? 0 : 1;
}

function captureCmd(outDir) {
  freshRoot();
  const summary = { run_root: posix(RUN_ROOT), node: process.version, films: {} };
  for (const slug of FILMS) cpSync(join(REPO, 'films', slug), join(RUN_ROOT, 'films', slug), { recursive: true });
  for (const slug of FILMS) {
    const filmDir = join(RUN_ROOT, 'films', slug);
    const prod = hashTree(join(REPO, 'films', slug), join(REPO, 'films', slug));
    const pre = hashTree(filmDir, filmDir);
    const copyDiff = diffMaps(prod, pre);
    const log = join(RUN_ROOT, `guard-${slug}.log`);
    rmSync(log, { force: true });
    const res = guardedNode([CLI, 'run', `films/${slug}`], log);
    const post = hashTree(filmDir, filmDir);
    const guardLog = existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').filter(Boolean) : [];
    const dst = join(outDir, slug);
    rmSync(dst, { recursive: true, force: true });
    mkdirSync(dst, { recursive: true });
    writeFileSync(join(dst, 'MANIFEST.sha256'), manifestText(post));
    for (const [rel] of post) if (TEXT.test(rel)) { const p = join(dst, 'files', ...rel.split('/')); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, readFileSync(join(filmDir, ...rel.split('/')))); }
    const vsProd = diffMaps(prod, post);
    const run = { slug, cmd: `node src/cli.mjs run films/${slug} (cwd = run root)`, exit: res.status, signal: res.signal, stdout: res.stdout, stderr: res.stderr,
      guard: { active_lines: guardLog.filter((l) => l.startsWith('ACTIVE')).length, blocked: guardLog.filter((l) => l.startsWith('BLOCKED')) },
      copy_equals_production: copyDiff.added.length + copyDiff.removed.length + copyDiff.changed.length === 0,
      files_after_run: post.size, vs_production: vsProd };
    writeJSON(join(dst, 'run.json'), run);
    summary.films[slug] = { exit: run.exit, files: post.size, guard_active: run.guard.active_lines, guard_blocked: run.guard.blocked.length, copy_equals_production: run.copy_equals_production,
      vs_production: { added: vsProd.added.length, removed: vsProd.removed.length, changed: vsProd.changed.length } };
    console.log(`capture ${slug}: exit ${run.exit}; ${post.size} files; guard active ${run.guard.active_lines}, blocked ${run.guard.blocked.length}; vs production +${vsProd.added.length} -${vsProd.removed.length} ~${vsProd.changed.length}`);
  }
  writeJSON(join(outDir, 'capture.json'), summary);
  return Object.values(summary.films).every((f) => f.guard_active === 1 && f.guard_blocked === 0 && f.copy_equals_production) ? 0 : 1;
}

const loadRun = (dir, slug) => ({ m: parseManifest(readFileSync(join(dir, slug, 'MANIFEST.sha256'), 'utf8')).m, run: readJSON(join(dir, slug, 'run.json')), text: (rel) => readFileSync(join(dir, slug, 'files', ...rel.split('/')), 'utf8') });

function lineDiff(a, b) {
  const A = a.split('\n'); const B = b.split('\n');
  if (A.length !== B.length) return { structural: true, lines_a: A.length, lines_b: B.length };
  return { lines: A.map((l, i) => (l !== B[i] ? { line: i + 1, a: l, b: B[i] } : null)).filter(Boolean) };
}
function diffRunsCmd(a, b, out) {
  const rep = { a: posix(a), b: posix(b), films: {} };
  for (const slug of FILMS) {
    const A = loadRun(a, slug); const B = loadRun(b, slug);
    const d = diffMaps(A.m, B.m);
    rep.films[slug] = { exit: [A.run.exit, B.run.exit], stdout_equal: A.run.stdout === B.run.stdout, stderr_equal: A.run.stderr === B.run.stderr,
      files: A.m.size, identical: [...A.m.keys()].filter((k) => B.m.get(k) === A.m.get(k)).length, added: d.added, removed: d.removed,
      changed: d.changed.map((rel) => ({ file: rel, ...(TEXT.test(rel) ? lineDiff(A.text(rel), B.text(rel)) : { binary: true }) })) };
    console.log(`diff-runs ${slug}: ${rep.films[slug].identical}/${A.m.size} identical; changed ${d.changed.length}, added ${d.added.length}, removed ${d.removed.length}`);
  }
  writeJSON(out, rep);
}

function compareCmd(golden, runDir, volatilePath, out) {
  const vol = readJSON(volatilePath);
  for (const r of vol.rules) if (PROTECTED.some((re) => re.test(r.path))) throw new Error(`VOLATILE rule ${r.id} targets a protected file (${r.path})`);
  const rep = { golden: posix(golden), run: posix(runDir), volatile: posix(volatilePath), films: {}, real_diffs: 0 };
  for (const slug of FILMS) {
    const G = loadRun(golden, slug); const R = loadRun(runDir, slug);
    const d = diffMaps(G.m, R.m);
    const f = { exit: [G.run.exit, R.run.exit], stdout_equal: G.run.stdout === R.run.stdout, byte_identical: 0, normalized_equal: [], real: [], missing: d.removed, extra: d.added };
    for (const [rel, h] of G.m) {
      if (!R.m.has(rel)) continue;
      if (R.m.get(rel) === h) { f.byte_identical++; continue; }
      const rules = vol.rules.filter((r) => (r.films.includes('*') || r.films.includes(slug)) && r.path === rel);
      if (rules.length && !PROTECTED.some((re) => re.test(rel))) {
        const norm = (t) => { let n = 0; const lines = t.split('\n').map((l) => { const r = rules.find((x) => new RegExp(x.line_regex).test(l)); if (r) { n++; return `<<VOLATILE:${r.id}>>`; } return l; }); return { t: lines.join('\n'), n }; };
        const a = norm(G.text(rel)); const b = norm(R.text(rel));
        const max = rules.reduce((s, r) => s + r.max_lines, 0);
        if (a.t === b.t && a.n <= max && b.n <= max) { f.normalized_equal.push({ file: rel, rules: rules.map((r) => r.id), lines_normalized: b.n }); continue; }
      }
      f.real.push({ file: rel, protected: PROTECTED.some((re) => re.test(rel)), ...(TEXT.test(rel) ? lineDiff(G.text(rel), R.text(rel)) : { binary: true }) });
    }
    const realCount = f.real.length + f.missing.length + f.extra.length + (f.exit[0] !== f.exit[1] ? 1 : 0) + (f.stdout_equal ? 0 : 1);
    rep.films[slug] = { ...f, files: G.m.size, real_count: realCount };
    rep.real_diffs += realCount;
    console.log(`compare ${slug}: exit ${f.exit.join('/')}; byte-identical ${f.byte_identical}/${G.m.size}; normalized-equal ${f.normalized_equal.length}; real ${realCount}`);
  }
  if (out) writeJSON(out, rep);
  console.log(`compare: real differences ${rep.real_diffs}`);
  return rep.real_diffs ? 1 : 0;
}

function offlineStaticCmd(out) {
  const FORBIDDEN = ['http', 'https', 'http2', 'net', 'tls', 'dgram', 'dns', 'dns/promises', 'child_process', 'cluster', 'worker_threads', 'inspector', 'vm', 'wasi'];
  const TOKENS = [/\bfetch\s*\(/, /\bWebSocket\b/, /\bXMLHttpRequest\b/, /\bEventSource\b/, /\beval\s*\(/, /new\s+Function\s*\(/, /\bimport\s*\(/, /\brequire\s*\(/, /process\.binding/, /process\.dlopen/, /createRequire/, /globalThis\s*\[/, /https?:\/\//];
  const seen = new Map(); const builtins = new Set(); const external = []; const tokens = [];
  const visit = (file) => {
    if (seen.has(file)) return; const src = readFileSync(file, 'utf8'); seen.set(file, true);
    const specs = [...src.matchAll(/(?:^|\n)\s*(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g)].map((m) => m[1] || m[2]);
    for (const s of specs) {
      if (s.startsWith('.')) visit(resolve(dirname(file), s));
      else { const b = s.replace(/^node:/, ''); if (builtinModules.includes(b)) builtins.add(b); else external.push({ file: posix(relative(REPO, file)), spec: s }); }
    }
    src.split('\n').forEach((l, i) => { for (const re of TOKENS) if (re.test(l)) tokens.push({ file: posix(relative(REPO, file)), line: i + 1, token: String(re), text: l.trim().slice(0, 160) }); });
  };
  visit(CLI);
  // Every src module, also the ones cli.mjs does not import yet (built phase by phase).
  for (const f of readdirSync(join(REPO, 'src')).filter((f) => f.endsWith('.mjs')).sort()) visit(join(REPO, 'src', f));
  const pkg = readJSON(join(REPO, 'package.json'));
  const rep = { entry: 'src/cli.mjs + src/*.mjs', modules: [...seen.keys()].map((f) => posix(relative(REPO, f))).sort(), builtins: [...builtins].sort(),
    forbidden_builtins: [...builtins].filter((b) => FORBIDDEN.includes(b)), external_packages: external,
    package_dependencies: Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}), ...(pkg.optionalDependencies || {}) }), node_modules_present: existsSync(join(REPO, 'node_modules')), suspicious_tokens: tokens };
  rep.ok = !rep.forbidden_builtins.length && !rep.external_packages.length && !rep.package_dependencies.length && !rep.node_modules_present && !rep.modules.some((m) => !m.startsWith('src/'));
  writeJSON(out, rep);
  console.log(`offline-static: ${rep.ok ? 'PASS' : 'FAIL'}; ${rep.modules.length} modules; builtins ${rep.builtins.join(', ')}; suspicious tokens ${tokens.length}`);
  return rep.ok ? 0 : 1;
}

const [cmd, ...a] = process.argv.slice(2);
const cmds = {
  'hash-tree': () => hashTreeCmd(a[0], a.slice(1)) || 0,
  'verify-tree': () => verifyTreeCmd(a[0]),
  selftest: () => selftestCmd(resolve(a[0])),
  capture: () => captureCmd(resolve(a[0])),
  'diff-runs': () => diffRunsCmd(resolve(a[0]), resolve(a[1]), resolve(a[2])) || 0,
  compare: () => compareCmd(resolve(a[0]), resolve(a[1]), resolve(a[2]), a[3] && resolve(a[3])),
  'offline-static': () => offlineStaticCmd(resolve(a[0])),
};
if (!cmds[cmd]) { console.error('usage: see the header of tools/golden.mjs'); process.exit(2); }
process.exit(cmds[cmd]());
