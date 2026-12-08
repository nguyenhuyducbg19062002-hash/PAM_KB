// Đồng bộ bản cài PAM Studio từ dist: chỉ chép file khác, cất bản cũ vào backup-<giờ>/; không đụng data/ và thư mục phim của engine.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
const [SRC, DST, apply] = process.argv.slice(2);
const SKIP = /^(data|tools|app)([\\/]|$)|^engines[\\/]omni-flash-b[\\/](production-(?!template([\\/]|$))[^\\/]+|input-[^\\/]+|work|output|inbox)([\\/]|$)/;
const h = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
const ts = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '').replace(/^(\d{8})/, '$1-');
const backup = join(DST, `backup-${ts}`);
let changed = 0;
const walk = (d) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    const rel = relative(SRC, p);
    if (SKIP.test(rel)) continue;
    if (statSync(p).isDirectory()) { walk(p); continue; }
    const q = join(DST, rel);
    if (existsSync(q) && h(p) === h(q)) continue;
    changed++;
    console.log(`${existsSync(q) ? 'SỬA' : 'MỚI'}  ${rel}`);
    if (apply !== '--apply') continue;
    if (existsSync(q)) { mkdirSync(dirname(join(backup, rel)), { recursive: true }); copyFileSync(q, join(backup, rel)); }
    mkdirSync(dirname(q), { recursive: true });
    copyFileSync(p, q);
  }
};
walk(SRC);
console.log(`${changed} file khác${apply === '--apply' && changed ? `; bản cũ cất ở ${backup}` : ''}`);
