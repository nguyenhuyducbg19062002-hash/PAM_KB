#!/usr/bin/env node
// Look-alike characters (read-only report; run in production-<film>/): pairs of people of the same sex who share segments
// (both attached as references in the same prompt) and whose spec anchors (hair + outfit) read alike.
// Why: render bộ chuẩn 01 — Marcus, Dominic and Vincent (all dark clothes) were drawn with each other's face or suit whenever two or three of
// their references were attached together. The image is the truth for identity, so this report only finds the pairs to LOOK AT first;
// the spec anchors can differ from the real image (Marcus: spec "dark brown hair", image blond).
//   node tools/character-lookalikes.mjs [--min 0.5] [--out FILE.md]
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const FILM = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const MIN = Number(opt('min', '0.5'));

const { CHARACTER_SPEC: SPEC } = await import(pathToFileURL(join(FILM, 'tools', 'spec-characters.mjs')).href);
const prompts = readFileSync(join(FILM, 'assets', 'all-video-prompts.txt'), 'utf8').split('\n').filter((l) => l.trim());

// words that carry the look: colours, hair, garments
const COLOUR = ['black', 'white', 'gray', 'grey', 'navy', 'blue', 'brown', 'chocolate', 'cream', 'ruby', 'red', 'gold', 'golden', 'blonde', 'emerald', 'green', 'pink', 'champagne', 'silver'];
const GARMENT = ['suit', 'tuxedo', 'shirt', 'tie', 'bow', 'coat', 'overcoat', 'gown', 'dress', 'pajama', 'pajamas', 'apron', 'jacket', 'trousers', 'cardigan'];
const HAIR = ['hair', 'waves', 'bun', 'knot'];
const tokens = (anchor) => {
  const w = String(anchor ?? '').toLowerCase().replace(/[^a-z\- ]/g, ' ').split(/[\s-]+/).filter(Boolean);
  const [hairPart, ...rest] = String(anchor ?? '').toLowerCase().split(/,\s*/);
  const hairW = new Set(String(hairPart).replace(/[^a-z\- ]/g, ' ').split(/[\s-]+/).filter((x) => COLOUR.includes(x)));
  const outW = new Set(rest.join(' ').replace(/[^a-z\- ]/g, ' ').split(/[\s-]+/).filter((x) => COLOUR.includes(x) || GARMENT.includes(x)));
  return { hair: hairW, outfit: outW, all: w };
};
const charOf = (id) => Object.keys(SPEC).filter((k) => id === k || id.startsWith(`${k}-`)).sort((a, b) => b.length - a.length)[0];
const anchorOf = (id) => {
  const k = charOf(id); if (!k) return null;
  if (id === k) return { char: k, anchor: SPEC[k].anchor, sex: SPEC[k].gender };
  const code = id.slice(k.length + 1);
  const o = (SPEC[k].outfits ?? []).find((x) => (x.id ?? x.code) === code || `${k}-${x.id ?? x.code}` === id);
  return { char: k, anchor: o?.anchor ?? SPEC[k].anchor, sex: SPEC[k].gender };
};
const jac = (a, b) => { const u = new Set([...a, ...b]); if (!u.size) return 0; let n = 0; for (const x of a) if (b.has(x)) n += 1; return n / u.size; };

const pairs = new Map();
prompts.forEach((t, i) => {
  const refs = [...(t.match(/REFERENCES (.*?) SETTING /)?.[1] ?? '').matchAll(/@(CHAR-[A-Z0-9-]+)/g)].map((m) => m[1]).filter((v, k, a) => a.indexOf(v) === k);
  for (let a = 0; a < refs.length; a += 1) for (let b = a + 1; b < refs.length; b += 1) {
    const A = anchorOf(refs[a]); const B = anchorOf(refs[b]);
    if (!A || !B || A.char === B.char || !A.sex || A.sex !== B.sex) continue;
    const key = [refs[a], refs[b]].sort().join(' + ');
    const p = pairs.get(key) ?? { a: refs[a], b: refs[b], A, B, segs: [] };
    p.segs.push(i + 1); pairs.set(key, p);
  }
});

const rows = [...pairs.values()].map((p) => {
  const ta = tokens(p.A.anchor); const tb = tokens(p.B.anchor);
  const hair = jac(ta.hair, tb.hair); const outfit = jac(ta.outfit, tb.outfit);
  return { ...p, hair, outfit, score: 0.4 * hair + 0.6 * outfit };
}).sort((x, y) => y.score - x.score || y.segs.length - x.segs.length);

const flagged = rows.filter((r) => r.score >= MIN);
const lines = [];
lines.push(`# Nhân vật na ná nhau (cùng giới, cùng xuất hiện trong một prompt)`, '',
  `Phim: ${FILM.split(/[\\/]/).pop()} · ${prompts.length} đoạn · ${rows.length} cặp cùng giới từng được gắn chung · ${flagged.length} cặp giống từ ${MIN} trở lên (thang 0–1, 1 = tóc và đồ cùng màu, cùng loại).`, '',
  'Điểm dựa trên chữ trong spec (tóc, màu, loại quần áo), không phải trên ảnh. Ảnh mới là sự thật về nhận dạng: cặp nào bị gắn cờ thì mở ảnh ra xem trước.', '',
  '| Điểm | Tóc | Đồ | Số đoạn chung | Người 1 | Người 2 |', '| --- | --- | --- | --- | --- | --- |',
  ...flagged.map((r) => `| ${r.score.toFixed(2)} | ${r.hair.toFixed(1)} | ${r.outfit.toFixed(1)} | ${r.segs.length} | \`${r.a}\`: ${r.A.anchor} | \`${r.b}\`: ${r.B.anchor} |`));
const frequent = [...rows].sort((x, y) => y.segs.length - x.segs.length).slice(0, 12);
lines.push('', `## Cặp cùng giới gặp nhau nhiều nhất (nguy cơ nhầm cao dù điểm chữ thấp: spec có thể lệch ảnh, ví dụ Marcus spec "tóc nâu", ảnh tóc vàng)`, '',
  '| Số đoạn chung | Điểm chữ | Người 1 | Người 2 |', '| --- | --- | --- | --- |',
  ...frequent.map((r) => `| ${r.segs.length} | ${r.score.toFixed(2)} | \`${r.a}\`: ${r.A.anchor} | \`${r.b}\`: ${r.B.anchor} |`));
const text = `${lines.join('\n')}\n`;
if (opt('out')) writeFileSync(resolve(opt('out')), text);
console.log(text);
