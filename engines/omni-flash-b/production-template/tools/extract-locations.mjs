#!/usr/bin/env node
// Stage 2a — LOCATION EXTRACTION (mechanical part).
// Stable id + canonical name + scene usage come straight from the sluglines.
// Merge rule (the only one): a slugline marked CONTINUOUS whose INT/EXT matches the previous scene and whose
// name is a trailing part of the previous scene's location name is the SAME location (e.g. "BOARDROOM —
// CONTINUOUS" after "LAURENT BOARDROOM"). Everything else stays a separate location; near-duplicates are listed
// for a human to confirm instead of being merged by guesswork.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(dirname(fileURLToPath(import.meta.url)), '..');
const slugUpper = (s) => String(s).toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export function extractLocations(src) {
  const locs = new Map();
  const notes = [];
  let prev = null;
  for (const s of src.scenes) {
    let name = s.locationName;
    let mergedInto = null;
    if (prev && /CONTINUOUS/i.test(s.time) && prev.intExt === s.intExt && prev.locationName !== name && prev.locationName.endsWith(` ${name}`)) {
      mergedInto = prev.locationName;
      name = prev.locationName;
      notes.push({ scene: s.key, slugline: s.heading, mergedInto, rule: 'CONTINUOUS + same INT/EXT + trailing name of previous location' });
    }
    const id = `LOC-${slugUpper(name)}`;
    const key = `${s.intExt}|${name}`;
    // INT and EXT of the same name are different spaces → distinct ids
    const uid = [...locs.values()].some((l) => l.name === name && l.intExt !== s.intExt) ? `LOC-${slugUpper(name)}-${s.intExt}` : id;
    const rec = locs.get(key) ?? { id: uid, name, intExt: s.intExt, aliases: [], scenes: [], times: [] };
    rec.scenes.push(s.key);
    rec.times.push(s.time);
    if (mergedInto && !rec.aliases.includes(s.locationName)) rec.aliases.push(s.locationName);
    locs.set(key, rec);
    prev = { intExt: s.intExt, locationName: name };
    s.locationId = rec.id;
  }
  const list = [...locs.values()];
  const nearDuplicates = [];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i].name.split(' ');
      const b = list[j].name.split(' ');
      const shared = a.filter((w) => b.includes(w) && !['PRIVATE', 'THE', 'INT', 'EXT'].includes(w));
      if (shared.length && (a.includes(b[b.length - 1]) || b.includes(a[a.length - 1]))) nearDuplicates.push([list[i].id, list[j].id, `share "${shared.join(' ')}"`]);
    }
  }
  return { locations: list, notes, nearDuplicates };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const src = JSON.parse(readFileSync(join(TRIAL, 'source', 'normalized-input.json'), 'utf8'));
  const r = extractLocations(src);
  writeFileSync(join(TRIAL, 'source', 'locations.auto.json'), JSON.stringify(r, null, 2));
  console.log(r.locations.length, 'locations;', r.notes.length, 'merges');
  for (const l of r.locations) console.log(l.id.padEnd(38), l.intExt, String(l.scenes.length).padStart(2), l.scenes.join(','));
  console.log('merges:', JSON.stringify(r.notes));
  console.log('near-duplicates (NOT merged, need human confirmation):');
  for (const d of r.nearDuplicates) console.log('  ', d.join('  '));
}
