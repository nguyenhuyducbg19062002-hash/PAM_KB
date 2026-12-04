// Delivered ids of the character reference images (Owner decision 2026-10-22).
//
// Inside the pipeline a character image keeps its descriptive id: the base sheet CHAR-<ID> and each outfit variant CHAR-<ID>-<CODE> (tools/outfits.mjs).
// The six delivered files name every character image CHAR-<ID>-<n> instead (CHAR-DOMINIC-1, CHAR-DOMINIC-2 …), so that a change of outfit never changes the
// way the id is built; the workbooks carry a note column saying which outfit, colours and style each id stands for.
// A film that pins declared references (source/reference-declaration.json) delivers its places and props as bare numbers: LOC-1, LOC-2, PROP-1, PROP-2 … (first assignment in the
// alphabetical order of the internal ids, so the declaration order stays alphabetical; a number once given is kept). Characters keep their name: CHAR-<NAME>-<n>.
// A film without the pin keeps its LOC-/PROP- ids unchanged.
//
// The numbers are kept in source/reference-id-aliases.json: once an id has a number it keeps it on every later build (the Owner names the image files after
// it); a new image gets the next free number of its character. The base sheet is n = 1, the variants follow in spec order.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { garmentColors } from './outfits.mjs';

export const ALIAS_FILE = 'source/reference-id-aliases.json';
export const NOTE_HEADER = 'Chú thích ID nhân vật';
const TOKEN_CHAR = /(?<![A-Za-z0-9-])CHAR-[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?/g;
const TOKEN_ALL = /(?<![A-Za-z0-9-])(?:CHAR|LOC|PROP)-[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?/g;
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

/** { aliases: internal id -> delivered id, notes: delivered id -> note, alias(text), unalias(text), changed } for the workspace `ws`. */
export async function loadAliases(ws, { write = true } = {}) {
  const manifest = JSON.parse(readFileSync(join(ws, 'assets', 'asset-manifest.json'), 'utf8'));
  const specPath = join(ws, 'tools', 'spec-characters.mjs');
  const SPEC = existsSync(specPath) ? (await import(pathToFileURL(specPath).href)).CHARACTER_SPEC ?? {} : {};
  const chars = manifest.assets.filter((a) => a.kind === 'character');
  const numbered = existsSync(join(ws, 'source', 'reference-declaration.json')); // declared references pinned: places and props are numbered too
  const TOKEN = numbered ? TOKEN_ALL : TOKEN_CHAR;
  const path = join(ws, ALIAS_FILE);
  const doc = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : { schema: 'reference-id-aliases/1', aliases: {} };
  const aliases = { ...doc.aliases };
  // the base sheet before its variants, so that it takes n = 1 even when the file is new
  const ordered = [...chars.filter((a) => !a.variantOf), ...chars.filter((a) => a.variantOf)];
  for (const a of ordered) {
    if (aliases[a.id]) continue;
    const root = a.variantOf ?? a.id;
    const used = new Set([...Object.values(aliases), ...Object.keys(doc.retired ?? {})]); // a retired number (the image of an earlier design) is never given again
    let n = a.variantOf ? 2 : 1;
    while (used.has(`${root}-${n}`)) n += 1;
    aliases[a.id] = `${root}-${n}`;
  }
  if (numbered) {
    for (const [kind, prefix] of [['location', 'LOC'], ['prop', 'PROP']]) {
      for (const id of manifest.assets.filter((x) => x.kind === kind).map((x) => x.id).sort()) {
        if (aliases[id]) continue;
        const used = new Set([...Object.values(aliases), ...Object.keys(doc.retired ?? {})]);
        let n = 1;
        while (used.has(`${prefix}-${n}`)) n += 1;
        aliases[id] = `${prefix}-${n}`;
      }
    }
  }
  const internal = new Set(manifest.assets.map((a) => a.id));
  const seen = new Map();
  for (const [from, to] of Object.entries(aliases)) {
    if (!/^(?:CHAR-[A-Z0-9-]+-\d+|LOC-\d+|PROP-\d+)$/.test(to)) throw new Error(`${ALIAS_FILE}: ${from} -> ${to} is not CHAR-<NAME>-<number>, LOC-<number> or PROP-<number>`);
    if (seen.has(to)) throw new Error(`${ALIAS_FILE}: ${seen.get(to)} and ${from} both become ${to}`);
    if (internal.has(to) && to !== from) throw new Error(`${ALIAS_FILE}: ${to} is already the id of another reference`);
    seen.set(to, from);
  }
  const changed = JSON.stringify(aliases) !== JSON.stringify(doc.aliases);
  if (changed && write) writeFileSync(path, `${JSON.stringify({ schema: 'reference-id-aliases/1', note: doc.note ?? 'internal reference id -> delivered id (CHAR-<NAME>-<n>); a number once given is never reused', aliases, ...(doc.retired ? { retired: doc.retired } : {}) }, null, 2)}\n`);

  const notes = {};
  for (const a of chars) {
    const spec = SPEC[a.variantOf ?? a.id];
    const outfit = a.variantOf ? (spec?.outfits ?? []).find((o) => o.code === a.outfit) : null;
    const style = clean(outfit ? outfit.wardrobeCategory || outfit.appearance : spec?.design?.wardrobeCategory) || clean(outfit?.wardrobe ?? spec?.design?.wardrobe).split(/[,;]/)[0];
    const colors = garmentColors(outfit ? outfit.colors ?? [] : spec?.colors ?? []);
    const name = clean(spec?.name ?? a.name.split(' — ')[0]);
    notes[aliases[a.id]] = [`${aliases[a.id]} = ${name}`, style && `trang phục: ${style}`, colors && `màu: ${colors}`, `mã cũ: ${a.id}`].filter(Boolean).join(' · ');
  }
  const back = Object.fromEntries(Object.entries(aliases).map(([k, v]) => [v, k]));
  const swap = (map, what) => (text) => String(text).replace(TOKEN, (t) => { if (!map[t]) throw new Error(`${what}: ${t} is not a reference id of this film (if it is a writer's code copied into a spec or a prompt, remove it from that text)`); return map[t]; });
  return { aliases, notes, changed, alias: swap(aliases, 'alias'), unalias: swap(back, 'unalias') };
}

/** The delivered character ids named in a text, in order, without repeats. */
export const characterIdsIn = (text) => [...new Set(String(text).match(TOKEN_CHAR) ?? [])];
