#!/usr/bin/env node
// Read-only check of the three spec modules (spec-characters / spec-locations / spec-props) against the real source (no files written).
// Needs source/normalized-input.json and source/locations.auto.json: run `node tools/pipeline.mjs prepare-assets` once first (it stops on missing specs, but writes both).
//   node tools/check-specs.mjs [characters] [locations] [props]      (no argument = all three)
// Mirrors the verification inside `pipeline.mjs prepare-assets` so an author can iterate quickly.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { markProblems } from './look.mjs';
import { locationUseOn, locationUseProblems } from './location-use.mjs';
import { referenceSheetsVersion, characterSheetProblems } from './reference-sheets.mjs';
import { spatialModelOn, spaceProblems } from './space.mjs';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const TRIAL = resolve(TOOLS, '..');
process.env.TRIAL_ROOT = TRIAL;
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const norm = (s) => String(s).replace(/[’‘]/g, "'").replace(/\s+/g, ' ').toLowerCase();
const clean0 = (s) => String(s ?? '').trim();
const want = process.argv.slice(2);
const on = (k) => !want.length || want.includes(k);

const src = readJson(join(TRIAL, 'source', 'normalized-input.json'));
const inputText = Object.fromEntries(src.inputFiles.map((f) => [f.role, norm(readFileSync(f.path, 'utf8'))]));
const sceneText = new Map(src.scenes.map((s) => [s.key, norm(s.beats.map((b) => b.text).join(' | '))]));
const problems = [];

if (on('characters')) {
  const sheets = await import(pathToFileURL(join(TOOLS, 'asset-sheets.mjs')).href);
  const need = ['role', 'status', 'temperament', 'ageMarks', 'build', 'bearing', 'face', 'hairGrooming', 'wardrobeCategory', 'wardrobe', 'silhouette'];
  // footwear pin (source/footwear.json; PAM 2026-12-08, the-spare-key 009: a hospital gown with no word about the feet was drawn with another woman's sneakers)
  const footFile = join(TRIAL, 'source', 'footwear.json');
  const footwearOn = existsSync(footFile) && Number(readJson(footFile).footwear) >= 1;
  const FOOT_RE = /\b(?:barefoot|bare[- ]foot(?:ed)?|bare feet|shoes?|sneakers?|trainers?|boots?|pumps|heels|sandals?|slippers?|loafers?|flats|clogs|socks?|flip[- ]flops?|mules|oxfords|brogues|moccasins|espadrilles)\b/i;
  for (const c of src.characters) {
    const sp = sheets.CHARACTER_SPEC[c.id];
    if (!sp) { problems.push(`${c.id}: no CHARACTER_SPEC entry`); continue; }
    if (footwearOn && !String(sp.species ?? '').trim()) for (const [k, v] of [['design.wardrobe', sp.design?.wardrobe], ...(sp.outfits ?? []).map((o) => [`outfit ${o.code} wardrobe`, o.wardrobe])]) {
      if (String(v ?? '').trim() && !FOOT_RE.test(String(v))) problems.push(`${c.id}: ${k} does not say what is on the feet: name the footwear ("black leather pumps", "worn flat sneakers") or write "barefoot" (a hospital bed, a bath, a beach) — with no word, the video model gives this person the shoes of someone else in the shot (source/footwear.json)`);
    }
    if (!sp.canon?.length) problems.push(`${c.id}: canon is empty`);
    // an id in a design text reaches the image prompt and stops the delivery (reference-aliases.mjs); a writer's wardrobe code belongs only in a canon quote, which drops it when printed
    for (const [k, v] of [...Object.entries(sp.design ?? {}), ...(sp.outfits ?? []).flatMap((o) => [[`outfit ${o.code} wardrobe`, o.wardrobe], [`outfit ${o.code} appearance`, o.appearance]])]) { const m = typeof v === 'string' && v.match(/(?<![A-Za-z0-9-])(?:CHAR|LOC|PROP)-[A-Z0-9][A-Z0-9-]*/); if (m) problems.push(`${c.id}: ${k} contains the code ${m[0]}: describe the look in words, ids do not belong in an image prompt`); }
    for (const q of sp.canon ?? []) if (!inputText[q.src]?.includes(norm(q.quote))) problems.push(`${c.id}: canon quote not in ${q.src}: "${q.quote}"`);
    for (const k of need) if (!String(sp.design?.[k] ?? '').trim()) problems.push(`${c.id}: design.${k} missing`);
    // an animal (IDEA_18_12_02, 2026-12-19): species = what it is, in plain words; gender = male / female; never minor
    const species = String(sp.species ?? '').trim();
    if (species) {
      if (!/^[a-z][a-z -]{1,30}$/.test(species) || /^(?:human|person|people|man|woman|girl|boy|child)$/.test(species)) problems.push(`${c.id}: species is the animal in one or two lowercase words ("dog", "cat", "horse"); a person has no species field`);
      if (!['male', 'female'].includes(sp.gender)) problems.push(`${c.id}: an animal's gender must be male/female (species: "${species}")`);
      if (sp.minor) problems.push(`${c.id}: an animal is never minor: its age belongs in design.ageMarks`);
    } else if (!['man', 'woman', 'girl', 'boy'].includes(sp.gender)) problems.push(`${c.id}: gender must be man/woman/girl/boy (an animal: species "dog" + gender male/female)`);
    if (!sp.colors?.length || sp.colors.some((k) => !k.label || !/^#[0-9A-Fa-f]{6}$/.test(k.hex) || !k.descriptor)) problems.push(`${c.id}: colors need label/hex/descriptor`);
    for (const msg of markProblems(c.id, sp)) problems.push(msg);
    for (const mk of [...(Array.isArray(sp.marks) ? sp.marks : []), ...(sp.outfits ?? []).flatMap((o) => (Array.isArray(o.marks) ? o.marks : []))]) if (clean0(mk?.quote) && !Object.values(inputText).some((t) => t.includes(norm(mk.quote)))) problems.push(`${c.id}: a mark quote is not in the source: "${mk.quote}"`);
    if (referenceSheetsVersion(TRIAL) === 2) problems.push(...characterSheetProblems(c.id, sp)); // source/reference-sheets.json: the 16:9 sheet with detail insets (reference-sheets.mjs)
    try { sheets.characterPrompt(c, sp); sheets.characterPrompt(c, sp, { layout: 'five-panel' }); } catch (e) { problems.push(`${c.id}: characterPrompt failed: ${e.message}`); }
  }
  for (const id of Object.keys(sheets.CHARACTER_SPEC)) if (!src.characters.some((c) => c.id === id)) problems.push(`${id}: spec for a character that is not in characters.md`);
  // characters who can be told apart (tools/distinct.mjs), pinned by source/distinct-design.json; absent = checked as before
  const { distinctOn, distinctProblems } = await import(pathToFileURL(join(TOOLS, 'distinct.mjs')).href);
  if (distinctOn(TRIAL)) for (const msg of distinctProblems(sheets.CHARACTER_SPEC, src)) problems.push(`distinct: ${msg}`);
}

if (on('locations')) {
  const spec = await import(pathToFileURL(join(TOOLS, 'assets-spec.mjs')).href);
  const sheets = await import(pathToFileURL(join(TOOLS, 'asset-sheets.mjs')).href);
  const auto = readJson(join(TRIAL, 'source', 'locations.auto.json'));
  const ids = new Set(auto.locations.map((l) => l.id));
  for (const l of spec.LOCATIONS) {
    if (!ids.has(l.id)) problems.push(`${l.id}: spec location is not in the script`);
    const u = auto.locations.find((x) => x.id === l.id);
    if (u && u.intExt !== l.intExt) problems.push(`${l.id}: intExt is ${l.intExt}, the script says ${u.intExt}`);
    if (!l.facts?.length) problems.push(`${l.id}: no script facts`);
    for (const f of l.facts ?? []) if (!sceneText.get(f.scene)?.includes(norm(f.quote))) problems.push(`${l.id} fact not in ${f.scene}: "${f.quote}"`);
    for (const f of l.facts ?? []) if (u && !u.scenes.includes(f.scene)) problems.push(`${l.id}: fact scene ${f.scene} is not a scene of this location`);
    if (!String(l.core ?? '').trim() || !String(l.light ?? '').trim()) problems.push(`${l.id}: core/light missing`);
    if (!spec.FINISH[l.finish]) problems.push(`${l.id}: finish must be A or B`);
    const castNames = [...new Set(src.characters.flatMap((c) => [c.name, ...(c.aliases ?? []), ...String(c.name).split(/\s+/)]).filter((n) => n.length > 2))];
    if (castNames.length && new RegExp(`\\b(${castNames.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`).test(l.core ?? '')) problems.push(`${l.id}: core names a character`);
    const use = locationUseOn(TRIAL); // source/location-use.json: structure, stable dressing and state of use (location-use.mjs)
    if (use) problems.push(...locationUseProblems(l));
    const spatial = spatialModelOn(TRIAL); // source/spatial-model.json: the space of the place is data, the one source (space.mjs)
    if (spatial) problems.push(...spaceProblems(l, { layout: sheets.LOCATION_LAYOUT[l.id] ?? null }));
    if (!(spatial && problems.some((p) => p.startsWith(`${l.id}: space`)))) try { sheets.locationPrompt(l, { use, sheets: referenceSheetsVersion(TRIAL), spatial }); } catch (e) { problems.push(`${l.id}: locationPrompt failed: ${e.message}`); }
  }
  for (const id of ids) if (!spec.LOCATIONS.some((x) => x.id === id)) problems.push(`${id}: script location has no spec`);
  for (const id of Object.keys(sheets.LOCATION_LAYOUT)) if (!ids.has(id)) problems.push(`${id}: LOCATION_LAYOUT for a location that is not in the script`);
  for (const [id, lay] of Object.entries(sheets.LOCATION_LAYOUT)) for (const k of ['near', 'far', 'left', 'right', 'center', 'zone']) if (!String(lay[k] ?? '').trim()) problems.push(`${id}: layout.${k} missing`);
}

if (on('props')) {
  const sheets = await import(pathToFileURL(join(TOOLS, 'asset-sheets.mjs')).href);
  const props = readJson(join(TRIAL, 'source', 'props.curated.json')).props;
  for (const p of props) {
    try { sheets.propPrompt(p); } catch (e) { problems.push(`${p.id}: ${e.message}`); }
    for (const f of p.scriptFacts) if (!sceneText.get(f.src)?.includes(norm(f.quote))) problems.push(`${p.id} fact not in ${f.src}: "${f.quote}"`);
  }
}

if (problems.length) { console.log(`SPEC CHECK FAILED (${problems.length})\n  ${problems.join('\n  ')}`); process.exitCode = 1; }
else console.log(`SPEC CHECK OK${want.length ? ` (${want.join(', ')})` : ''}`);
