#!/usr/bin/env node
// Sinh docs/patches/engine-tong-hop.patch = MỌI sửa đổi engine so với bản gốc của sếp (engines/MANIFEST.sha256),
// tức đủ các file trong engines/PATCH-DAO-DIEN.sha256 (sửa/thêm) và engines/PATCH-CONTEXT-REMOVED.txt (xóa).
// Bản gốc của từng file: blob trong lịch sử git hoặc file trong docs/patches/goc-manifest/ có hash (CRLF→LF) khớp MANIFEST.
// Vá thêm một file engine chưa từng vá mà không có trong git → chép bản gốc vào docs/patches/goc-manifest/<đường dẫn trong engines>.
// Script tự áp thử patch lên bản gốc rồi so hash với PATCH-DAO-DIEN.sha256; lệch là báo lỗi, không ghi file.
// Ghi kèm engine-tong-hop.stamp để luật R-DEV-9 (ProjectRulesTest) bắt được khi engine đổi mà quên sinh lại patch.
//
// Chạy: tools\node\node.exe docs\patches\make-engine-patch.mjs
// Sếp gửi engine mới: chép engine mới vào engines/, rồi trong thư mục gốc repo: patch -p1 < docs/patches/engine-tong-hop.patch
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const ENG = join(ROOT, 'engines');
const OUT_PATCH = join(ROOT, 'docs', 'patches', 'engine-tong-hop.patch');
const OUT_STAMP = join(ROOT, 'docs', 'patches', 'engine-tong-hop.stamp');

const lf = (buf) => Buffer.from(buf.toString('latin1').replace(/\r\n/g, '\n'), 'latin1');
const sha = (buf) => createHash('sha256').update(lf(buf)).digest('hex');
const git = (args, opts = {}) => execFileSync('git', ['-C', ROOT, ...args], { maxBuffer: 1 << 28, ...opts });

function readList(file) {
  const m = new Map();
  for (const l of readFileSync(join(ENG, file), 'utf8').split(/\r?\n/)) {
    if (!l.trim()) continue;
    const i = l.indexOf('  ');
    m.set(l.slice(i + 2), l.slice(0, i));
  }
  return m;
}
const manifest = readList('MANIFEST.sha256');
const patched = readList('PATCH-DAO-DIEN.sha256');
const removed = readFileSync(join(ENG, 'PATCH-CONTEXT-REMOVED.txt'), 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

// Nơi tìm bản gốc (chỉ nhận file có hash khớp MANIFEST, nên thêm nguồn không làm sai kết quả):
// lịch sử git repo này, các thư mục docs/patches/goc-*, và engine của app anh em Script-Studio-2 (cùng engine gốc 23/11).
const SIBLING = resolve(ROOT, '..', 'Script-Studio-2');
const GOC = join(ROOT, 'docs', 'patches');

function fromGit(repo, rel, want) {
  if (!existsSync(join(repo, '.git'))) return null;
  let commits;
  try {
    commits = execFileSync('git', ['-C', repo, 'log', '--all', '--reverse', '--format=%H', '--', `engines/${rel}`], { encoding: 'utf8' }).split('\n').filter(Boolean);
  } catch { return null; }
  for (const c of commits) {
    let buf;
    try { buf = execFileSync('git', ['-C', repo, 'show', `${c}:engines/${rel}`], { stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 }); } catch { continue; }
    if (sha(buf) === want) return lf(buf);
  }
  return null;
}

function fromDirs(rel, want) {
  const inEngine = rel.replace(/^omni-flash-b\//, '');
  const base = rel.split('/').pop();
  const cands = [join(GOC, 'goc-manifest', rel), join(SIBLING, 'engines', rel)];
  for (const d of readdirSync(GOC)) if (d.startsWith('goc-')) cands.push(join(GOC, d, inEngine), join(GOC, d, base));
  for (const p of cands) if (existsSync(p) && sha(readFileSync(p)) === want) return lf(readFileSync(p));
  return null;
}

/** bản gốc của engines/<rel>, hoặc null nếu file không có trong bản gốc (file mới thêm) */
function original(rel) {
  const want = manifest.get(rel);
  if (!want) return null;
  const got = fromGit(ROOT, rel, want) ?? fromDirs(rel, want) ?? fromGit(SIBLING, rel, want);
  if (got) return got;
  throw new Error(`Không tìm thấy bản gốc (hash MANIFEST) của engines/${rel} — đặt bản gốc vào docs/patches/goc-<ngày>/ rồi chạy lại`);
}

// engine đã vá phải còn chạy trọn: không lưu patch của một engine hỏng (commit 02c2a07 từng làm --selftest FAILED mà không ai biết)
{
  const r = spawnSync(process.execPath, ['run-pipeline.mjs', '--selftest'], { cwd: join(ENG, 'omni-flash-b'), encoding: 'utf8', maxBuffer: 1 << 28 });
  const out = `${r.stdout}${r.stderr}`;
  if (!/SELFTEST PASSED/.test(out)) {
    console.error(`engine --selftest không qua — sửa engine trước, không sinh patch:\n${out.split('\n').filter((l) => /SELFTEST|^ {2}- /.test(l)).join('\n')}`);
    process.exit(1);
  }
  console.log('engine --selftest: PASSED');
}

const tmp = mkdtempSync(join(tmpdir(), 'pam-engine-patch-'));
try {
  const put = (dir, rel, buf) => { const p = join(tmp, dir, 'engines', rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, buf); };
  const all = [...new Set([...patched.keys(), ...removed])].sort();
  for (const rel of all) {
    const orig = original(rel);
    if (orig) put('a', rel, orig);
    if (patched.has(rel)) {
      const cur = join(ENG, rel);
      if (!existsSync(cur)) throw new Error(`PATCH-DAO-DIEN.sha256 liệt kê engines/${rel} nhưng file không tồn tại`);
      const buf = lf(readFileSync(cur));
      if (sha(buf) !== patched.get(rel)) throw new Error(`engines/${rel} khác hash trong PATCH-DAO-DIEN.sha256 — cập nhật hash trước khi sinh patch`);
      put('b', rel, buf);
    }
  }
  // git diff --no-index trả mã 1 khi có khác biệt
  let diff;
  try {
    diff = execFileSync('git', ['-c', 'core.autocrlf=false', 'diff', '--no-index', '--no-color', '--full-index', 'a', 'b'], { cwd: tmp, maxBuffer: 1 << 28 });
  } catch (e) {
    if (e.status !== 1) throw e;
    diff = e.stdout;
  }
  const text = diff.toString('utf8').replace(/^(diff --git |--- |\+\+\+ )a\/a\//gm, '$1a/').replace(/ b\/b\//g, ' b/').replace(/^\+\+\+ b\/b\//gm, '+++ b/');

  // tự kiểm: áp patch lên bản gốc → phải ra đúng hash PATCH-DAO-DIEN và các file xóa phải mất
  const check = join(tmp, 'check');
  for (const rel of all) {
    const p = join(tmp, 'a', 'engines', rel);
    if (existsSync(p)) { const q = join(check, 'engines', rel); mkdirSync(dirname(q), { recursive: true }); writeFileSync(q, readFileSync(p)); }
  }
  mkdirSync(check, { recursive: true });
  execFileSync('git', ['-c', 'core.autocrlf=false', 'apply', '--whitespace=nowarn', '-'], { cwd: check, input: text });
  const bad = [];
  for (const [rel, h] of patched) {
    const p = join(check, 'engines', rel);
    if (!existsSync(p) || sha(readFileSync(p)) !== h) bad.push(rel);
  }
  for (const rel of removed) if (existsSync(join(check, 'engines', rel))) bad.push(`${rel} (đáng lẽ bị xóa)`);
  if (bad.length) throw new Error(`Áp thử patch không ra đúng bản hiện hành:\n  ${bad.join('\n  ')}`);

  const header = [
    '# PAM Studio — tổng hợp MỌI sửa đổi engine so với bản gốc của sếp (engines/MANIFEST.sha256).',
    `# ${patched.size} file sửa/thêm, ${removed.length} file xóa. Sinh bằng docs/patches/make-engine-patch.mjs — không sửa tay.`,
    '# Áp vào engine mới (trong thư mục gốc repo): patch -p1 < docs/patches/engine-tong-hop.patch',
    '',
  ].join('\n');
  writeFileSync(OUT_PATCH, header + text, 'utf8');
  writeFileSync(OUT_STAMP, `${stamp()}\n`, 'utf8');
  console.log(`Xong: ${OUT_PATCH}\n  ${patched.size} file sửa/thêm, ${removed.length} file xóa; áp thử lên bản gốc khớp đủ hash.`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

/** dấu của trạng thái engine lúc sinh patch — R-DEV-9 tính lại y hệt và so */
function stamp() {
  const norm = (f) => readFileSync(join(ENG, f), 'utf8').replace(/\r\n/g, '\n').trim();
  return createHash('sha256').update(`${norm('PATCH-DAO-DIEN.sha256')}\n--\n${norm('PATCH-CONTEXT-REMOVED.txt')}`, 'utf8').digest('hex');
}
