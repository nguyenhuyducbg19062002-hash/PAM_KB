#!/usr/bin/env node
// What still has to be decided before the asset stage can run: writes planning/SPEC-WORKLIST.md for the model that writes the spec modules.
// Reads source/normalized-input.json (the reader's output) and source/locations.auto.json, and compares them with tools/spec-characters.mjs, tools/spec-locations.mjs,
// source/props.curated.json and source/incidental-speakers.json. It decides nothing: it lists, with the verbatim sentences the specs may quote as evidence.
//
//   node tools/spec-worklist.mjs            write planning/SPEC-WORKLIST.md, print a one-line summary per section (exit 0 = nothing to do, 1 = work owed)
//
// Run `node tools/pipeline.mjs prepare-assets` (or `node run-pipeline.mjs`) first: it writes the two source files this tool reads.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { garmentMentions } from './outfits.mjs';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(TOOLS, '..');
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const nameRe = (n) => new RegExp(`(?<![\\p{L}\\p{N}])${esc(n)}(?![\\p{L}\\p{N}])`, 'iu');
const clip = (s, n = 220) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const sentences = (t) => String(t).split(/(?<=[.!?])\s+|\n+/).map((x) => x.replace(/^[-*]\s+/, '').trim()).filter((x) => x.length >= 12);

export async function buildWorklist(trial = TRIAL) {
  const srcFile = join(trial, 'source', 'normalized-input.json');
  const locFile = join(trial, 'source', 'locations.auto.json');
  if (!existsSync(srcFile) || !existsSync(locFile)) throw new Error('source/normalized-input.json or source/locations.auto.json is missing: run `node tools/pipeline.mjs prepare-assets` first');
  const src = readJson(srcFile);
  const locs = readJson(locFile).locations;
  const imp = (f) => import(`${pathToFileURL(join(trial, 'tools', f)).href}?t=${Date.now()}`);
  const { CHARACTER_SPEC } = await imp('spec-characters.mjs');
  const { LOCATIONS } = await imp('spec-locations.mjs');
  const propsFile = join(trial, 'source', 'props.curated.json');
  const props = existsSync(propsFile) ? readJson(propsFile).props ?? [] : [];
  const { PROP_SHEET } = await imp('spec-props.mjs');

  const todo = { speakers: 0, characters: 0, locations: 0, props: 0 };
  const out = [];
  out.push('# Spec worklist', '',
    `Generated from \`source/normalized-input.json\` (${src.stats.scenes} scenes, ${src.stats.beats} beats, ${src.characters.length} characters, ${locs.length} locations). It lists what is NOT decided yet; it decides nothing.`,
    'Write the modules, then check them: `node tools/check-specs.mjs` (read-only), then `node run-pipeline.mjs` again.',
    'Formats and a complete example: the comments at the top of each module, and `examples/selftest/` of the package.',
    'Every `quote` / `canon` / `facts` entry must be a VERBATIM substring of the input (the checker refuses anything else). Copy the sentences listed below, do not paraphrase.', '');

  /* 1. speakers that block their scene */
  const unmapped = Object.entries(src.speakerReport.unmapped ?? {});
  todo.speakers = unmapped.length;
  out.push(`## 1. Speakers that are not in characters.md (${unmapped.length}) — they BLOCK their scenes until classified`, '');
  if (!unmapped.length) out.push('None.', '');
  else {
    out.push(`${src.stats.scenesBlockedByUnmappedSpeaker} of ${src.stats.scenes} scene(s) are blocked (a blocked scene is left out of the film). Never guess a speaker: classify each label in \`source/incidental-speakers.json\` (format in \`examples/selftest/source/incidental-speakers.json\`), or ask the owner to add a real character to characters.md.`,
      '- heard only (a voice that is never on screen: a system voice, a broadcast, a crowd shout) → `lines[]`: `{ scene, beat, label, channel: "off_screen"|"on_phone"|"speakerphone", evidence: [{ beat, quote }], why }` — one entry per spoken beat; goes to voice-overlay.xlsx.',
      '- visible but generic (a guard, a nurse, "the volunteer": no recurring identity) → `visibleRoles[]`: `{ scene, label, descriptor: "the security guard", classification: "incidental", recurring: false, evidence: [{ beat, quote }], why }` — the descriptor may use only words of the evidence; its lines are on-screen speech.',
      '- a person who recurs and matters is a CHARACTER: needs a characters.md entry (owner decision), not this route.', '');
    for (const [label, info] of unmapped) {
      const lines = [];
      for (const s of src.scenes) for (const b of s.beats) if ((b.kind === 'line' || b.kind === 'voice') && b.speakerLabel === label && !b.speaker && !b.incidental) lines.push({ scene: s.key, n: b.n, text: b.text, paren: b.parenthetical, channel: b.channel });
      out.push(`### ${label} — ${lines.length} line(s) in ${info.scenes.join(', ')}${info.ambiguousBetween ? ` — AMBIGUOUS between ${info.ambiguousBetween.join(', ')}` : ''}`);
      for (const l of lines.slice(0, 4)) out.push(`- ${l.scene} beat ${l.n}${l.paren ? ` (${l.paren})` : ''}${l.channel ? ` [${l.channel}]` : ''}: "${clip(l.text, 140)}"`);
      if (lines.length > 4) out.push(`- … ${lines.length - 4} more`);
      out.push('');
    }
  }

  /* 2. characters */
  const missingC = src.characters.filter((c) => !CHARACTER_SPEC[c.id]);
  todo.characters = missingC.length;
  const mentions = garmentMentions(src, nameRe);
  const appears = (id) => src.scenes.filter((s) => s.beats.some((b) => b.speaker === id) || s.beats.some((b) => b.kind === 'action' && nameRe(src.characters.find((c) => c.id === id).name.split(' ')[0]).test(b.text))).map((s) => s.key);
  out.push(`## 2. Characters without a spec (${missingC.length} of ${src.characters.length}) — tools/spec-characters.mjs`, '');
  if (!missingC.length) out.push('None.', '');
  for (const c of missingC) {
    const sc = appears(c.id);
    out.push(`### ${c.id} — ${c.name}${c.age ? `, ${c.age}` : c.ageText ? `, ${c.ageText}` : ', AGE NOT STATED'}`,
      `appears (speaks or is named) in ${sc.length} scene(s): ${sc.slice(0, 12).join(', ')}${sc.length > 12 ? ', …' : ''}${c.aliases?.length ? `\naliases: ${c.aliases.join(', ')}` : ''}`);
    const fields = c.fields ?? Object.fromEntries(['role', 'visual', 'drive', 'arc', 'voice', 'publicFace', 'realFunction', 'function'].filter((k) => c[k]).map((k) => [k, c[k]]));
    out.push('canon candidates (copy verbatim as `canon: [{ src: \'characters\', quote }]`):');
    let shown = 0;
    for (const [k, v] of Object.entries(fields)) {
      if (['trangPhuc', 'daoCu', 'dienXuat', 'drive', 'arc', 'voice'].includes(k) && shown > 6) continue;
      for (const s of sentences(v).slice(0, 3)) { out.push(`- [${k}] ${clip(s)}`); shown += 1; if (shown >= 10) break; }
      if (shown >= 10) break;
    }
    if (!shown) out.push('- (the character entry has no usable sentence: ask the owner)');
    const gm = mentions.get(c.id) ?? [];
    if (gm.length) { out.push('garment mentions in the script (evidence for `outfits` / `source/wardrobe-states.json` if the clothes change):'); for (const g of gm.slice(0, 6)) out.push(`- ${g.scene}: ${g.text}`); }
    out.push('');
  }
  const extraC = Object.keys(CHARACTER_SPEC).filter((id) => !src.characters.some((c) => c.id === id));
  if (extraC.length) { todo.characters += extraC.length; out.push(`Specs for ids that are not in characters.md (remove them): ${extraC.join(', ')}`, ''); }

  /* 3. locations */
  const specLoc = new Set(LOCATIONS.map((l) => l.id));
  const missingL = locs.filter((l) => !specLoc.has(l.id));
  todo.locations = missingL.length;
  const { spatialModelOn } = await imp('space.mjs');
  const spatial = spatialModelOn(trial); // source/spatial-model.json: the space of each place is data, the one source (tools/space.mjs)
  out.push(`## 3. Locations without a spec (${missingL.length} of ${locs.length}) — tools/spec-locations.mjs (${spatial ? 'LOCATIONS, each with its `space`' : 'LOCATIONS + LOCATION_LAYOUT'})`, '');
  if (missingL.length && spatial) out.push(
    'source/spatial-model.json is pinned: every location carries `space` (format at the head of tools/spec-locations.mjs, worked example in examples/selftest/tools/spec-locations.mjs). Decide the place once, on a compass grid: its size in metres (width west to east, depth south to north; the size never goes in shape), its shape, what each of its four sides is, its doors / windows / ways through, every object with its cell (or a point [x, y] in metres), its footprint and height when they matter (a long counter, a tall shelf that can hide a person), the wall it stands against, where it faces, fixed or movable and whether people walk around it, the zones where people will be, the light sources and the camera of the establishing panel. Write NO LOCATION_LAYOUT and NO anchors for it (both are computed); `core` says what the place is made of and is for, never where things are. The phrases of sides / what are printed into prompts: no compass word, no left / right, at most 12 words. What the script does not say is a design decision: list it in `inferred` (and basis: inferred on the object).',
    '',
  );
  if (!missingL.length) out.push('None.', '');
  const { locationUseOn } = await imp('location-use.mjs');
  if (missingL.length && locationUseOn(trial)) out.push(
    'source/location-use.json is pinned: each spec has three layers. `core` = the structure and fixed landmarks; `decor` = the stable dressing that looks the same in every scene and angle; `use` = { by, for, before, traces }: who uses the place, for what, what was going on just before the scenes that use this image, and the visible traces (something in use, a task left half-done, a half-full or half-empty thing, marks of contact, the asymmetry use makes). Pick a few details that follow from the use and from the people who use it (no object that carries writing, such as a chart, a label or a sign, unless the script names it: the image has no text); realism is not dirt, age or more objects, and a clean, expensive place stays clean and expensive. The image has no people, but never write "shown empty" or "unset". Objects the script names stay objects ("Dishes stacked." is stacked dishes). What changes between scenes (a spill, a party set-up, rain) is not in the spec: it is that scene\'s state.',
    '`light` is ONE state for the image: the scene times of each location are listed below; when they differ (night scenes in a daylight room), choose the state of most scenes and the other scenes say their own light in their design block. Do not merge two times into one light sentence.', '');
  const sceneByKey = new Map(src.scenes.map((s) => [s.key, s]));
  for (const l of missingL) {
    out.push(`### ${l.id} — ${l.name} (${l.intExt}), scenes ${l.scenes.map((k, i) => (l.times?.[i] ? `${k} (${l.times[i]})` : k)).join(', ')}${l.aliases?.length ? `; also written as ${l.aliases.join(' / ')}` : ''}${l.name.includes(' / ') ? ' — COMPOSITE place (one reference for all its parts)' : ''}`);
    const words = l.name.split(/[\s/]+/).filter((w) => w.length > 3).map((w) => w.toLowerCase());
    let shown = 0;
    out.push('fact candidates (copy verbatim as `facts: [{ scene, quote }]`; the quote must sit inside ONE beat of that scene):');
    for (const k of l.scenes.slice(0, 3)) {
      const sc = sceneByKey.get(k);
      const first = sc.beats.filter((b) => b.kind === 'action').slice(0, 2);
      const pool = [...first.flatMap((b) => sentences(b.text)), ...sc.beats.filter((b) => b.kind === 'action').flatMap((b) => sentences(b.text)).filter((t) => words.some((w) => t.toLowerCase().includes(w)))];
      for (const t of [...new Set(pool)].slice(0, 4)) { out.push(`- ${k}: ${clip(t)}`); shown += 1; }
    }
    if (!shown) out.push('- (no descriptive sentence in the script: the spec then rests on `inferred` design decisions; say so in the report)');
    out.push('');
  }
  const extraL = LOCATIONS.filter((l) => !locs.some((x) => x.id === l.id)).map((l) => l.id);
  if (extraL.length) { todo.locations += extraL.length; out.push(`Specs for ids that are not locations of the script (remove them): ${extraL.join(', ')}`, ''); }

  /* 4. props */
  const propIds = props.map((p) => p.id);
  const missingP = propIds.filter((id) => !PROP_SHEET[id]);
  todo.props = missingP.length;
  out.push(`## 4. Props (${propIds.length} declared in source/props.curated.json; ${missingP.length} without a sheet in tools/spec-props.mjs)`, '',
    'A prop is declared only if a character holds / hands over / opens / reads / tears it, or it carries story information, AND it needs one stable look across scenes. Generic objects stay in the prompt text. A story with no such prop leaves `props: []` and PROP_SHEET empty.');
  if (missingP.length) out.push('', `Sheets missing for: ${missingP.join(', ')}`);
  out.push('');

  mkdirSync(join(trial, 'planning'), { recursive: true });
  const file = join(trial, 'planning', 'SPEC-WORKLIST.md');
  writeFileSync(file, `${out.join('\n')}\n`);
  return { file, todo, total: Object.values(todo).reduce((a, b) => a + b, 0) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const r = await buildWorklist();
    console.log(`SPEC WORKLIST written: ${r.file.replace(TRIAL, '.')}`);
    console.log(`  speakers to classify: ${r.todo.speakers} · characters without spec: ${r.todo.characters} · locations without spec: ${r.todo.locations} · props without sheet: ${r.todo.props}`);
    process.exit(r.total ? 1 : 0);
  } catch (e) { console.error(`✗ ${e.message}`); process.exit(2); }
}
