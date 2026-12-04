#!/usr/bin/env node
// Copies the Owner's character images named by the old internal ids (CHAR-DOMINIC-BLACK-SUIT.png) to the delivered ids (CHAR-DOMINIC-5.png),
// using source/reference-id-aliases.json (LOC-/PROP- too when the film numbers them). Nothing is moved or deleted: the copies go to <folder>/id-moi/.
//
//   node tools/rename-reference-images.mjs <folder with the images>

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALIAS_FILE } from './reference-aliases.mjs';

const TRIAL = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dir = process.argv[2] && resolve(process.argv[2]);
if (!dir || !existsSync(dir)) { console.log('usage: node tools/rename-reference-images.mjs <folder with the images>'); process.exit(2); }
if (!existsSync(join(TRIAL, ALIAS_FILE))) { console.log(`${ALIAS_FILE} does not exist yet: run the pipeline once (node run-pipeline.mjs <film>)`); process.exit(2); }
const { aliases } = JSON.parse(readFileSync(join(TRIAL, ALIAS_FILE), 'utf8'));
const out = join(dir, 'id-moi');
mkdirSync(out, { recursive: true });
const images = readdirSync(dir).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
const done = new Set();
let copied = 0;
for (const f of images) {
  const id = f.slice(0, -extname(f).length);
  const to = /^(CHAR|LOC|PROP)-/.test(id) ? aliases[id] ?? (/^(LOC|PROP)-/.test(id) ? id : null) : null; // LOC-/PROP- are copied unchanged unless the film numbers them too
  if (!to) { console.log(`  bỏ qua: ${f} (không phải ID của phim này)`); continue; }
  copyFileSync(join(dir, f), join(out, `${to}${extname(f).toLowerCase()}`));
  done.add(id);
  copied += 1;
}
const missing = Object.keys(aliases).filter((id) => !done.has(id));
console.log(`đã chép ${copied} ảnh sang ${out}`);
if (missing.length) console.log(`chưa có ảnh cho ${missing.length} ID: ${missing.map((id) => `${aliases[id]} (${id})`).join(', ')}`);
