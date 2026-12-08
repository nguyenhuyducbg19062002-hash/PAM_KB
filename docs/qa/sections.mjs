// Đo số ký tự theo từng mục của một prompt (dòng VIẾT HOA là tiêu đề mục), và theo loại dòng trong TIMELINE.
import { readFileSync } from 'node:fs';
const lines = readFileSync(process.argv[2], 'utf8').split('\n');
const by = new Map();
const kinds = new Map();
let sec = '(đầu)';
for (const l of lines) {
  if (/^[A-Z][A-Z ]+$/.test(l)) { sec = l; continue; }
  by.set(sec, (by.get(sec) ?? 0) + l.length + 1);
  if (sec === 'TIMELINE') { const k = (l.match(/^([A-Za-z ,]+?):/)?.[1] ?? (l.startsWith('- ') ? '- (người)' : l.startsWith('[') ? '[mốc]' : 'khác')).slice(0, 28); kinds.set(k, (kinds.get(k) ?? 0) + l.length + 1); }
}
console.log('Theo mục:', [...by].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}=${v}`).join(' · '));
console.log('TIMELINE theo loại dòng:', [...kinds].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k}=${v}`).join(' · '));
