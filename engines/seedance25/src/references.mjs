// Reference images (code, not Director). Two jobs:
// 1. Find each asset ID's image across the film's reference sources, in priority order, so photoreal
//    character images can be used without renaming IDs or changing slot binding.
// 2. Write Character Reference prompts in the film's character style (default "photoreal"). Each
//    character's identity text (subject, source facts, design brief, differentiation rules, sheet views,
//    colours) is taken unchanged from the film's identity source; only the medium is replaced.
// No network, no image generation: the Owner generates the images from the prompts.
import { isAbsolute, resolve, relative, sep } from 'node:path';
import { rmSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { boardGate } from './resolver.mjs';
import { groundShape, cameraView, camPeople, shotView, VIEW_LENS } from './camera.mjs';
import { spaceSize, cellWords, space3dOn, fovMm, markView } from './space3d.mjs';
import { join, exists, readText, writeText, listDir, sha256, issue, FILM_SET } from './util.mjs';
import { cameraPlanPng } from './plan-image.mjs';
import { promptV1On, objectStateOn } from './objstate.mjs';

export const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'webp'];
const DEFAULT_CHARACTER_STYLE = 'photoreal';

// Sources in priority order. A film without `references` keeps the old single assets_dir.
export function referenceSources(film, filmDir) {
  const r = film.references;
  if (!r) return [{ dir: film.assets_dir, character_style: null }];
  return (r.sources || []).map((s) => ({ dir: isAbsolute(s.dir) ? s.dir : resolve(filmDir, s.dir), character_style: s.character_style || null }));
}
export const characterStyle = (film) => (film.references ? film.references.character_style || DEFAULT_CHARACTER_STYLE : null);

export function findReference(sources, id) {
  for (const s of sources) for (const ext of IMAGE_EXT) {
    const path = join(s.dir, `${id}.${ext}`);
    if (exists(path)) return { path, ext, character_style: id.startsWith('CHAR-') ? s.character_style : null };
  }
  return null;
}
export function referenceIds(sources) {
  const ids = new Set();
  for (const s of sources) for (const f of listDir(s.dir)) {
    const m = f.match(/^([A-Z0-9][A-Z0-9-]*)\.([a-z]+)$/i);
    if (m && IMAGE_EXT.includes(m[2].toLowerCase())) ids.add(m[1]);
  }
  return [...ids].sort();
}
// A character whose image comes from a source of another style than the film's character style.
export function offStyle(film, ref) {
  const want = characterStyle(film);
  return !!(want && ref && ref.character_style && ref.character_style !== want);
}

// ---- Character Reference prompts ------------------------------------------------------------------

const MEDIUM = {
  photoreal: {
    head: 'Photorealistic live-action character reference sheet: real photographs of one real-looking person, an original character who does not resemble any real actor or public figure, shot as a casting and costume-continuity sheet for a live-action film. Natural skin texture with pores and fine lines, true-to-life colours, real fabrics and materials, soft even studio light from the front and slightly above, a plain seamless light-grey background, sharp focus, neutral colour, no stylisation. The same single person in every photograph, with strong likeness consistency across all views.',
    layout: 'SHEET LAYOUT — landscape 3:2, clean margins, thin light-grey divider lines between areas, one photograph per area: A. MAIN REFERENCE (left, about 40% of the sheet): full-body photograph standing in the posture and bearing described, facing the camera, whole figure head to feet visible with margin, hands and shoes fully visible. B. FACE CLOSE-UP (upper right): large head-and-shoulders photograph, face turned to the camera, eyes open, sharp detail of facial structure, eyes, brows, nose, lips, jaw, skin, hairline and hair. C. USEFUL VIEWS (lower right, one full-body photograph each, same person, same outfit, same light): 3/4 VIEW, SIDE VIEW (profile facing right), BACK VIEW. No duplicate front views.',
    details: 'D. No separate detail callouts; signature garment details are visible on the full-body photographs.',
    colours: 'COLOUR FIDELITY (no swatch panel; the photographs carry the colours): skin, hair, eyes, lips and every garment match these values:',
    avoid: 'pencil sketch, graphite drawing, line art, illustration, painting, monochrome, black-and-white, cartoon, anime, comic style, 3D render, CGI or plastic skin, heavy beauty retouching, airbrushed skin, color swatches or a color-lock panel, cinematic color grade, dramatic or colored lighting, background scenery, other people, props not named in the brief, watermark, signature, extra text beyond the requested labels',
    identityAvoid: 'a generic fashion-catalog model look, identical faces or builds from one character to the next, a default dark suit with white shirt and tie unless specified, over-polished glamour styling, perfectly symmetric idealized faces',
  },
};

const between = (s, a, b) => { const i = s.indexOf(a); if (i < 0) return null; const j = b ? s.indexOf(b, i + a.length) : s.length; return s.slice(i + a.length, j < 0 ? s.length : j).trim(); };
// The identity text was written for drawings; only the verbs of the medium change ("drawstring" stays).
const toPhoto = (s) => s.replace(/\bdrawings\b/g, 'photographs').replace(/\bdrawing\b/g, 'photograph').replace(/\bdrawn\b/g, 'shown').replace(/\bdraw\b/g, 'show');

export function parseIdentity(prompt) {
  if (prompt.startsWith('OUTFIT VARIANT REFERENCE')) {
    return { variant: true, text: (between(prompt, '', 'CHARACTER COLOR LOCK:') || '').trim(),
      colours: between(prompt, 'short descriptor:', 'Every other colour'), avoid: between(prompt, 'AVOID:', 'photorealistic photograph') };
  }
  const identity = between(prompt, '', 'SHEET LAYOUT'); const start = identity && identity.indexOf('BASE CHARACTER REFERENCE:');
  if (!identity || start < 0) return null;
  return { variant: false, text: identity.slice(start).trim(),
    backView: between(prompt, 'The back view is included because:', 'D. No separate'),
    colours: between(prompt, 'short descriptor in clean small capitals:', 'The swatches are the only') };
}

export function characterPrompt(identity, style = DEFAULT_CHARACTER_STYLE) {
  const m = MEDIUM[style];
  if (!m) throw new Error(`character style "${style}" has no prompt medium (known: ${Object.keys(MEDIUM).join(', ')})`);
  const colours = identity.colours ? ` ${m.colours} ${identity.colours.replace(/[\s.]+$/, '')}.` : '';
  if (identity.variant) {
    const garmentColours = identity.colours ? ` COLOUR FIDELITY (no swatch panel; the photographs carry the colours): the new garments match these values: ${identity.colours.replace(/[\s.]+$/, '')}.` : '';
    return `${toPhoto(identity.text)} Keep the photographic presentation of the supplied sheet.${garmentColours} Every other colour stays as in the supplied reference. AVOID: ${identity.avoid ? identity.avoid.replace(/[\s,]+$/, '') + ', ' : ''}${m.avoid}.`;
  }
  const back = identity.backView ? ` The back view is included because: ${identity.backView.replace(/[\s.]+$/, '')}.` : '';
  return `${m.head} ${toPhoto(identity.text)} ${m.layout}${back} ${m.details}${colours} AVOID: ${m.identityAvoid}, ${m.avoid}.`;
}

// Writes reference-prompts/ for every character of the identity source; says which images exist in
// which style. Returns notes for PENDING.md about characters the film's scenes need.
export function writeReferencePrompts(args) {
  const r = args.film.references;
  if (!r) return [];
  if (r.spec && args.spec?.schema === 'references/2') return writeBoardPrompts(args);
  if (r.spec) return writeSpecReferencePrompts(args);
  return writeIdentitySourcePrompts(args);
}

function writeIdentitySourcePrompts({ film, filmDir, sources, neededIds }) {
  const r = film.references; const notes = [];
  const style = characterStyle(film);
  const src = r.identity_source;
  if (!src || !exists(src.prompts) || !exists(src.ids)) { notes.push(`references: identity_source not found; Character Reference prompts not written`); return notes; }
  const prompts = readText(src.prompts).split(/\r?\n/); const ids = readText(src.ids).split(/\r?\n/);
  const out = []; const rows = [];
  ids.forEach((line, k) => {
    const id = (line.match(/^\d+\.\s*(CHAR-[A-Z0-9-]+)\s*$/) || [])[1];
    if (!id) return;
    const identity = parseIdentity(prompts[k] || '');
    if (!identity) { notes.push(`references: ${id}: identity text not recognised in the identity source`); return; }
    const ref = findReference(sources, id);
    const have = ref ? `${ref.character_style || 'unknown style'} (${ref.path})` : 'none';
    const needed = neededIds.has(id);
    const todo = !ref || offStyle(film, ref) ? 'generate' : 'ok';
    out.push({ id, prompt: characterPrompt(identity, style) });
    rows.push(`| ${id} | ${needed ? 'yes' : ''} | ${have} | ${todo} |`);
    if (needed && todo === 'generate') notes.push(`references: ${id} is used by this film's scenes but has no ${style} image (current: ${ref ? ref.character_style : 'none'}); prompt in reference-prompts/CHARACTER-REFERENCE-PROMPTS.txt`);
  });
  const dir = join(filmDir, 'reference-prompts');
  writeText(join(dir, 'CHARACTER-REFERENCE-PROMPTS.txt'), out.map((o) => `${o.id}\t${o.prompt}`).join('\n') + '\n');
  writeText(join(dir, 'README.md'), `# Character Reference prompts (${style})

Generated by \`src/references.mjs\` on every run. Character style: **${style}** (film.json \`references.character_style\`).
Identity text (subject, source facts, design brief, differentiation rules, views, colours) is copied unchanged from
\`${src.prompts}\` (sha256 ${sha256(readText(src.prompts)).slice(0, 12)}); only the medium (photographs instead of pencil) changes.

Save each generated image as \`<ID>.png\` (or .jpg) in the first source folder of film.json \`references.sources\`; the export then binds it to the same ID and slot.

| ID | used by this film's scenes | image found | to do |
| --- | --- | --- | --- |
${rows.join('\n')}

\`CHARACTER-REFERENCE-PROMPTS.txt\`: one line per character, \`<ID><TAB><prompt>\`.
`);
  return notes;
}

// ---- New films: references.json (LLM-written from the characters file and the script) ---------------
// One entry per person seen on screen, per location and per prop the scenes need. Facts from the
// source are quoted verbatim; everything else is a design decision and is listed for the Owner.

const CHAR_DESIGN = ['role', 'temperament', 'age', 'build', 'posture', 'face', 'hair', 'wardrobe', 'silhouette'];
// Animals (species, 2026-12-20; same idea as Omni commit 78627bc): a real animal, no clothes; size sets its eye height for
// the camera rules (camera.mjs animalEye). eye_h (metres) overrides the size.
const ANIMAL_DESIGN = ['role', 'temperament', 'age', 'build', 'coat', 'markings'];
export const ANIMAL_SIZES = { small: 0.3, medium: 0.5, large: 0.7, huge: 1.7 };
export const animalOf = (spec, id) => { const c = (spec?.characters || []).find((x) => x.id === id); return c?.species ? { species: String(c.species), eye_h: typeof c.eye_h === 'number' ? c.eye_h : ANIMAL_SIZES[c.size] ?? 0.5 } : null; };
export const animalsOf = (spec) => new Map((spec?.characters || []).filter((c) => c.species).map((c) => [c.id, animalOf(spec, c.id)]));
const designKeys = (c) => (c?.species ? ANIMAL_DESIGN : CHAR_DESIGN);
const DESIGN_LABEL = { coat: 'COAT AND COLOUR', markings: 'MARKINGS', role: 'ROLE SIGNAL', status: 'SOCIAL STATUS SIGNAL', temperament: 'TEMPERAMENT', age: 'AGE', build: 'BUILD AND PROPORTIONS', posture: 'POSTURE AND BEARING', face: 'FACE', hair: 'HAIR AND GROOMING', wardrobe: 'WARDROBE', silhouette: 'SILHOUETTE' };
const ID_RE = { characters: /^CHAR-[A-Z0-9]+(-[A-Z0-9]+)*$/, locations: /^LOC-[A-Z0-9]+(-[A-Z0-9]+)*$/, props: /^PROP-[A-Z0-9]+(-[A-Z0-9]+)*$/ };
const HEX = /^#[0-9A-Fa-f]{6}$/;
const nrm = (s) => String(s ?? '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\*+/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

export function specIds(spec) {
  const ids = [];
  for (const c of spec.characters || []) { ids.push(c.id); for (const o of c.outfits || []) ids.push(`${c.id}-${o.code}`); }
  for (const l of spec.locations || []) ids.push(l.id);
  for (const p of spec.props || []) ids.push(p.id);
  return ids;
}

// A scene contract against the spec (PAM 2026-12-20): a person or place with no entry has no board at all, so the
// run stops on it (RF-UNDECLARED); a prop with none is said in words (textProps), so it is only noted.
export function contractGaps(contract, declared, key, specFile) {
  const out = (ids) => ids.filter(Boolean).filter((id) => !declared.includes(id));
  const missing = out([...(contract.characters || []).map((c) => c.id), contract.location?.id]);
  const one = missing.length === 1;
  return {
    error: missing.length ? issue('RF-UNDECLARED', `contracts/${key}.json`, `${key}: ${missing.join(', ')} ${one ? 'is' : 'are'} in the scene contract but not in ${specFile}: no board and no reference prompt exist, so every clip of the scene would render without ${one ? 'it' : 'them'}. Add ${one ? 'it' : 'each'} to ${specFile} (briefs/references.md), or use the id already declared there for the same person or place.`) : null,
    props: out((contract.props || []).map((x) => x.id)),
  };
}

export function validateReferenceSpec(spec, ctx) { return checkReferenceSpec(spec, ctx, false); }
// Continuity V1.1 (references/2): boards per look and per location state, anchors with zones, two camera
// views, reference classes. Old character images can stay as they are ("legacy-sheet").
export function validateReferenceSpecV2(spec, ctx) { return checkReferenceSpec(spec, ctx, true); }

function checkReferenceSpec(spec, { sourceText, speakers = [] }, v2) {
  const E = []; const W = []; const at = (w) => `references/references.json ${w}`;
  const src = nrm(sourceText);
  const schema = v2 ? 'references/2' : 'references/1';
  if (spec.schema !== schema) E.push({ rule: 'RF0', where: at('schema'), msg: `schema must be "${schema}"` });
  const seen = new Set();
  for (const kind of ['characters', 'locations', 'props']) {
    if (!Array.isArray(spec[kind]) || !spec[kind].length) { E.push({ rule: 'RF0', where: at(kind), msg: `${kind}: at least one entry` }); continue; }
    spec[kind].forEach((x, i) => {
      const w = (f) => at(`${kind}[${i}]${f ? '.' + f : ''}`);
      if (!ID_RE[kind].test(x.id || '')) E.push({ rule: 'RF1', where: w('id'), msg: `id "${x.id}" must look like ${ID_RE[kind].source}` });
      if (seen.has(x.id)) E.push({ rule: 'RF1', where: w('id'), msg: `duplicate id ${x.id}` });
      seen.add(x.id);
      if (!Array.isArray(x.source_quotes) || !x.source_quotes.length) E.push({ rule: 'RF2', where: w('source_quotes'), msg: 'quote at least one source line verbatim (characters file or script)' });
      for (const q of x.source_quotes || []) if (!q || !src.includes(nrm(q))) E.push({ rule: 'RF2', where: w('source_quotes'), msg: `not verbatim in the characters file or script: "${String(q).slice(0, 80)}"` });
      for (const c of [...(Array.isArray(x.colours) ? x.colours : []), ...(x.outfits || []).flatMap((o) => o.colours || [])]) if (!c.part || !HEX.test(c.hex || '') || !c.desc) E.push({ rule: 'RF3', where: w('colours'), msg: 'each colour: {part, hex "#RRGGBB", desc}' });
    });
  }
  for (const [i, c] of (spec.characters || []).entries()) {
    if (c.colours !== undefined && !Array.isArray(c.colours)) E.push({ rule: 'RF3', where: at(`characters[${i}].colours`), msg: 'colours: a list of {part, hex, desc}' });
    if (!c.name || !c.subject) E.push({ rule: 'RF4', where: at(`characters[${i}]`), msg: 'name and subject ("one adult woman, age 30") are required' });
    for (const k of designKeys(c)) if (!c.design?.[k]) E.push({ rule: 'RF4', where: at(`characters[${i}].design.${k}`), msg: `${k} is required` });
    if (c.species !== undefined) {
      if (!v2) E.push({ rule: 'RF4', where: at(`characters[${i}].species`), msg: 'an animal needs references/2 (continuity v1.1): its own board and binding words' });
      if (typeof c.species !== 'string' || !/^[a-z][a-z -]{1,30}$/.test(c.species)) E.push({ rule: 'RF4', where: at(`characters[${i}].species`), msg: 'species: the animal in plain lower-case words ("dog", "tabby cat", "horse")' });
      if (!(c.size in ANIMAL_SIZES)) E.push({ rule: 'RF4', where: at(`characters[${i}].size`), msg: `size: ${Object.keys(ANIMAL_SIZES).join(' | ')} (eye height ${Object.values(ANIMAL_SIZES).join(' / ')} m)` });
      if (c.eye_h !== undefined && !(typeof c.eye_h === 'number' && c.eye_h >= 0.1 && c.eye_h <= 2.5)) E.push({ rule: 'RF4', where: at(`characters[${i}].eye_h`), msg: 'eye_h: the eye height in metres, 0.1-2.5' });
      if (c.gender !== undefined && !['male', 'female'].includes(c.gender)) E.push({ rule: 'RF4', where: at(`characters[${i}].gender`), msg: 'an animal\'s gender: male | female' });
      if (c.design?.wardrobe) E.push({ rule: 'RF4', where: at(`characters[${i}].design.wardrobe`), msg: 'an animal wears no clothes: a collar or harness the script names goes in markings' });
      if ((c.board?.layout || 'char-board-5/v1') !== 'char-board-5/v1') E.push({ rule: 'RF4', where: at(`characters[${i}].board.layout`), msg: 'an animal has a new char-board-5/v1 board' });
    }
    for (const o of c.outfits || []) if (!/^[A-Z0-9]+$/.test(o.code || '') || !o.outfit) E.push({ rule: 'RF4', where: at(`characters[${i}].outfits`), msg: 'outfit: {code (A-Z0-9), outfit, colours}' });
  }
  for (const [i, l] of (spec.locations || []).entries()) {
    for (const k of ['place', 'plan', 'light', 'zones']) if (!l[k]) E.push({ rule: 'RF5', where: at(`locations[${i}].${k}`), msg: `${k} is required` });
    if (!v2) for (const k of ['establishing', 'reverse', 'side', 'interaction']) if (!l.views?.[k]) E.push({ rule: 'RF5', where: at(`locations[${i}].views.${k}`), msg: `views.${k} (where the camera stands and looks) is required` });
  }
  for (const [i, p] of (spec.props || []).entries()) {
    if (!p.subject || !p.colours || !p.views?.main || !p.views?.details) E.push({ rule: 'RF6', where: at(`props[${i}]`), msg: 'subject, colours, views {main, details} are required' });
  }
  // World state (optional): prop persistence and location image states (see src/contract.mjs buildWorld).
  const propIds = new Set((spec.props || []).map((p) => p.id));
  for (const [i, p] of (spec.props || []).entries()) {
    if ('persistence' in p && !['fixture', 'personal', 'loose'].includes(p.persistence)) E.push({ rule: 'RF8', where: at(`props[${i}].persistence`), msg: 'persistence must be fixture | personal | loose' });
    if ('default_state' in p && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.default_state || '')) E.push({ rule: 'RF8', where: at(`props[${i}].default_state`), msg: 'default_state: one lower-case word (e.g. standing)' });
    // RC5 (2026-12-03): a prop state the text cannot carry gets its own image, decided by need, not by a count.
    if ('state_boards' in p) {
      if (!Array.isArray(p.state_boards)) E.push({ rule: 'RF8', where: at(`props[${i}].state_boards`), msg: 'state_boards: a list of {state, why, phrase}' });
      else for (const [k, b] of p.state_boards.entries()) {
        const bw = at(`props[${i}].state_boards[${k}]`);
        if (!(p.states || []).includes(b?.state) || b?.state === (p.default_state || p.states?.[0])) E.push({ rule: 'RF8', where: bw, msg: `state: one of props[${i}].states other than the default (the base board shows the default)` });
        if (!STATE_BOARD_WHY.includes(b?.why)) E.push({ rule: 'RF8', where: bw, msg: `why: ${STATE_BOARD_WHY.join(' | ')}` });
        if (!String(b?.phrase || '').trim()) E.push({ rule: 'RF8', where: bw, msg: 'phrase: what the object looks like in this state (visible, one sentence)' });
      }
    }
  }
  const locIds = new Set((spec.locations || []).map((l) => l.id));
  for (const [i, l] of (spec.locations || []).entries()) for (const o of l.adjoins || []) if (!locIds.has(o) || o === l.id) E.push({ rule: 'RF8', where: at(`locations[${i}].adjoins`), msg: `${o} is not another location of this spec` });
  // S2 (2026-11-30): a door two places share: [{anchor (of this place), to_location, to_anchor (of that place)}].
  const anchorIds = (l) => new Set((l?.anchors || []).map((a) => a?.id));
  for (const [i, l] of (spec.locations || []).entries()) for (const [k, x] of (l.links || []).entries()) {
    const other = (spec.locations || []).find((o) => o.id === x?.to_location);
    if (!x || !anchorIds(l).has(x.anchor) || !other || other.id === l.id || !anchorIds(other).has(x.to_anchor)) E.push({ rule: 'RF8', where: at(`locations[${i}].links[${k}]`), msg: 'links: {anchor of this location, to_location (another location id), to_anchor (an anchor of it)}' });
  }
  for (const [i, l] of (spec.locations || []).entries()) if ('states' in l) {
    const w = (f) => at(`locations[${i}].states${f}`); const keys = new Set();
    if (!Array.isArray(l.states) || !l.states.length) { E.push({ rule: 'RF8', where: w(''), msg: 'states: a list of {key, depicts, delta?, phrase?}' }); continue; }
    l.states.forEach((s, k) => {
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.key || '')) E.push({ rule: 'RF8', where: w(`[${k}].key`), msg: 'key: lower-case words joined by "-"' });
      if (keys.has(s.key)) E.push({ rule: 'RF8', where: w(`[${k}].key`), msg: `duplicate state ${s.key}` });
      keys.add(s.key);
      if (s.key !== 'base' && !s.delta) E.push({ rule: 'RF8', where: w(`[${k}].delta`), msg: 'a state image needs `delta`: what differs from the base image' });
      for (const [id, v] of Object.entries(s.depicts || {})) {
        if (!propIds.has(id)) E.push({ rule: 'RF8', where: w(`[${k}].depicts`), msg: `${id} is not a prop of this spec` });
        const okv = v === 'absent' || v === 'present' || (v && typeof v === 'object' && ['present', 'at', 'state'].some((f) => f in v) && Object.keys(v).every((f) => ['present', 'at', 'state'].includes(f)));
        if (!okv) E.push({ rule: 'RF8', where: w(`[${k}].depicts.${id}`), msg: 'depicts value: "absent" | "present" | {present?, at?, state?}' });
      }
    });
    if (!keys.has('base')) E.push({ rule: 'RF8', where: w(''), msg: 'states must include "base" (what the location\'s own image shows)' });
  }
  if (v2) checkSpecV2(spec, at, propIds, E);
  const charIds = new Set((spec.characters || []).map((c) => c.id));
  const missing = speakers.filter((s) => !charIds.has(s));
  if (missing.length) W.push({ rule: 'RF7', where: at('characters'), msg: `speakers with no character entry: ${missing.join(', ')} (fine only for voices never seen on screen)` });
  return { errors: E, warnings: W };
}

// ---- references/2 (Continuity V1.1) ----------------------------------------------------------------
export const CHAR_LAYOUTS = ['char-board-5/v1', 'legacy-sheet'];
export const LOC_LAYOUTS = ['env-board-2/v1'];
export const REFERENCE_CLASSES = ['reference_required', 'text_eligible', 'optional'];
export const TRAIT_CLASSES = ['permanent_identity', 'stable_design', 'removable_attachment', 'held_prop'];
const KEY_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const ATTR_RE = /^[a-z][a-z0-9_]*$/;
const RESERVED_ATTRS = ['scene_presence', 'anchor', 'posture', 'facing', 'look'];

// Board layout of a character or location image id ("CHAR-X" or "CHAR-X@look"): the compiler binds a
// char-board-5/v1 board and a legacy-sheet image with different sentences, so the two are never mixed up.
export function boardLayout(spec, imageId) {
  const id = String(imageId).split('@')[0];
  const x = [...(spec?.characters || []), ...(spec?.locations || [])].find((e) => e.id === id);
  return x?.board?.layout ?? null;
}
export const lookImageId = (id, key) => (key === 'base' ? id : `${id}@${key}`);

function checkSpecV2(spec, at, propIds, E) {
  const err = (rule, where, msg) => E.push({ rule, where: at(where), msg });
  for (const [i, c] of (spec.characters || []).entries()) {
    const w = (f) => `characters[${i}]${f ? '.' + f : ''}`;
    const layout = c.board?.layout;
    if (!CHAR_LAYOUTS.includes(layout)) err('RF9', w('board.layout'), `board.layout must be ${CHAR_LAYOUTS.map((x) => `"${x}"`).join(' or ')} (an old character image kept as it is)`);
    if ('outfits' in c) err('RF10', w('outfits'), 'outfits are looks in references/2');
    for (const [k, t] of (c.traits || []).entries()) if (!t || !t.text || !TRAIT_CLASSES.includes(t.class)) err('RF10', w(`traits[${k}]`), `trait {text, class: ${TRAIT_CLASSES.join(' | ')}}`);
    const tracked = c.tracked ?? {};
    if (typeof tracked !== 'object' || Array.isArray(tracked)) { err('RF10', w('tracked'), 'tracked: {attr: {initial, values?}} for each appearance the script changes'); continue; }
    for (const [a, d] of Object.entries(tracked)) {
      if (!ATTR_RE.test(a) || RESERVED_ATTRS.includes(a)) err('RF10', w(`tracked.${a}`), `"${a}" cannot be a tracked appearance attribute (lower_snake_case, not ${RESERVED_ATTRS.join('/')})`);
      if (!d || typeof d.initial !== 'string' || !d.initial) err('RF10', w(`tracked.${a}`), 'initial (the value at the film start) is required');
      if ('values' in (d || {}) && (!Array.isArray(d.values) || !d.values.includes(d.initial))) err('RF10', w(`tracked.${a}.values`), 'values: a list that includes initial');
    }
    const valueOk = (a, v) => typeof v === 'string' && !!v && (!Array.isArray(tracked[a]?.values) || tracked[a].values.includes(v));
    if (!('looks' in c)) continue;
    if (!Array.isArray(c.looks) || !c.looks.length) { err('RF10', w('looks'), 'looks: a list of {key, depicts, occludes?, phrase?}'); continue; }
    const keys = new Set();
    c.looks.forEach((lk, k) => {
      const lw = (f) => w(`looks[${k}]${f ? '.' + f : ''}`);
      for (const f of Object.keys(lk || {})) if (!['key', 'depicts', 'occludes', 'phrase', 'look_note', 'changes'].includes(f)) err('RF10', lw(f), `"${f}" is not a look field (key, depicts, occludes, phrase, look_note, changes)`);
      if (lk?.changes !== undefined && (!Array.isArray(lk.changes) || !lk.changes.length || lk.changes.some((x) => !IDENTITY.includes(x)) || lk.key === 'base')) err('RF10', lw('changes'), `changes: a non-empty list of ${IDENTITY.join('|')} (what this look changes in the person, e.g. a flashback: age, build), never on base`);
      if (!KEY_RE.test(lk?.key || '')) err('RF10', lw('key'), 'key: lower-case words joined by "-"');
      if (keys.has(lk?.key)) err('RF10', lw('key'), `duplicate look ${lk?.key}`);
      keys.add(lk?.key);
      if (lk?.key !== 'base' && layout === 'legacy-sheet') err('RF9', lw('key'), 'a legacy-sheet character keeps its one existing image (look "base"); a new look is a char-board-5/v1 board edited from an approved base board');
      if (lk?.key !== 'base' && (typeof lk?.phrase !== 'string' || !lk.phrase.trim())) err('RF10', lw('phrase'), 'a look other than base needs phrase (the short clause the binding line adds)');
      const dep = lk?.depicts;
      if (!dep || typeof dep !== 'object' || Array.isArray(dep)) { err('RF10', lw('depicts'), 'depicts: {tracked attr: value, PROP-ID: "worn" | "absent"}'); return; }
      for (const [a, v] of Object.entries(dep)) {
        if (a.startsWith('PROP-')) { if (!propIds.has(a)) err('RF10', lw(`depicts.${a}`), `${a} is not a prop of this spec`); else if (!['worn', 'absent'].includes(v)) err('RF10', lw(`depicts.${a}`), 'a worn prop is "worn" or "absent" in a look'); }
        else if (!(a in tracked)) err('RF10', lw(`depicts.${a}`), `${a} is not a tracked attribute of ${c.id}`);
        else if (!valueOk(a, v)) err('RF10', lw(`depicts.${a}`), `"${v}" is not a value of ${a}`);
      }
      if ('occludes' in lk) {
        const o = lk.occludes;
        if (!o || typeof o !== 'object' || Array.isArray(o)) { err('RF11', lw('occludes'), 'occludes: {by, attrs: [...]}'); return; }
        for (const f of Object.keys(o)) if (!['by', 'attrs'].includes(f)) err('RF11', lw(`occludes.${f}`), `"${f}" is not a field (by, attrs)`);
        if (!(o.by in tracked) || dep[o.by] !== 'worn') err('RF11', lw('occludes.by'), `by must be a tracked garment this look shows "worn" (got ${JSON.stringify(o.by)})`);
        if (!Array.isArray(o.attrs) || !o.attrs.length) err('RF11', lw('occludes.attrs'), 'attrs: the tracked attributes the outer layer covers completely');
        for (const a of Array.isArray(o.attrs) ? o.attrs : []) {
          if (!(a in tracked)) err('RF11', lw('occludes.attrs'), `${a} is not a tracked attribute of ${c.id} (attribute keys only, no free text)`);
          if (a === o.by) err('RF11', lw('occludes.attrs'), `${a} cannot cover itself`);
        }
        if (Array.isArray(o.attrs) && new Set(o.attrs).size !== o.attrs.length) err('RF11', lw('occludes.attrs'), 'an attribute is listed twice');
      }
    });
    if (!keys.has('base')) err('RF10', w('looks'), 'looks must include "base" (the character\'s own image)');
  }
  if ('setting' in spec && (typeof spec.setting !== 'string' || !spec.setting.trim())) err('RF9', 'setting', 'setting: one short phrase for the era and region of the film (e.g. "a Colorado mining town in 1887"), used by the env-master/v2 board prompt; or leave it out');
  for (const [i, l] of (spec.locations || []).entries()) {
    const w = (f) => `locations[${i}]${f ? '.' + f : ''}`;
    if (!LOC_LAYOUTS.includes(l.board?.layout)) err('RF9', w('board.layout'), `board.layout must be ${LOC_LAYOUTS.map((x) => `"${x}"`).join(' or ')}`);
    if (l.board && 'generation' in l.board && !['chain', 'one-pass'].includes(l.board.generation)) err('RF9', w('board.generation'), 'board.generation must be "chain" (default: views and state edits, then joined) or "one-pass" (the whole board of a state in one prompt)');
    if ('layout' in l) {
      const lw = (f) => w(`layout${f ? '.' + f : ''}`); const L = l.layout; const ids = new Set();
      if (!L || typeof L !== 'object' || !Array.isArray(L.landmarks) || !L.landmarks.length) err('RF12', lw(), 'layout: {landmarks: [{id, what, where, at: [x, y]}], cameras: {primary, secondary}} (x east, y north)');
      for (const [k, m] of (Array.isArray(L?.landmarks) ? L.landmarks : []).entries()) {
        if (!KEY_RE.test(m?.id || '') || ids.has(m?.id)) err('RF12', lw(`landmarks[${k}].id`), 'id: lower-case words joined by "-", unique');
        ids.add(m?.id);
        for (const f of ['what', 'where']) if (typeof m?.[f] !== 'string' || !m[f].trim()) err('RF12', lw(`landmarks[${k}].${f}`), `${f}: words for the ground plan`);
        if ('short' in (m || {}) && (typeof m.short !== 'string' || !m.short.trim())) err('RF12', lw(`landmarks[${k}].short`), 'short: a short name for the panel lists');
        if (!isPt(m?.at)) err('RF12', lw(`landmarks[${k}].at`), 'at: [x, y] (numbers; x east, y north)');
      }
      for (const v of ['primary', 'secondary']) {
        const c = L?.cameras?.[v];
        if (!c || !isPt(c.at) || !isPt(c.look) || (c.at[0] === c.look[0] && c.at[1] === c.look[1])) err('RF12', lw(`cameras.${v}`), `cameras.${v}: {at: [x, y], look: [x, y] (another point), fov?}`);
        else if ('fov' in c && (typeof c.fov !== 'number' || c.fov < 30 || c.fov > 150)) err('RF12', lw(`cameras.${v}.fov`), 'fov: degrees, 30-150');
      }
    }
    if (l.board && 'template' in l.board) {
      if (!ENV_TEMPLATES.includes(l.board.template)) err('RF9', w('board.template'), `board.template must be ${ENV_TEMPLATES.map((x) => `"${x}"`).join(' or ')} (or left out: the default one-pass prompt)`);
      else if (l.board.generation !== 'one-pass') err('RF9', w('board.template'), `board.template "${l.board.template}" makes the whole board in one pass: it needs board.generation "one-pass"`);
    }
    const anchors = new Set();
    if (!Array.isArray(l.anchors) || !l.anchors.length) err('RF12', w('anchors'), 'anchors: [{id, zone, level?, desc?}] (1-3 rough areas for a simple place)');
    for (const [k, a] of (Array.isArray(l.anchors) ? l.anchors : []).entries()) {
      if (!KEY_RE.test(a?.id || '')) err('RF12', w(`anchors[${k}].id`), 'id: lower-case words joined by "-"');
      if (anchors.has(a?.id)) err('RF12', w(`anchors[${k}].id`), `duplicate anchor ${a?.id}`);
      anchors.add(a?.id);
      if (!KEY_RE.test(a?.zone || '')) err('RF12', w(`anchors[${k}].zone`), 'zone: the rough area this anchor belongs to (lower-case words joined by "-")');
      if ('level' in (a || {}) && typeof a.level !== 'number') err('RF12', w(`anchors[${k}].level`), 'level must be a number');
    }
    for (const v of ['primary', 'secondary']) {
      const view = l.views?.[v];
      if (!view || typeof view.camera !== 'string' || !view.camera.trim()) { err('RF12', w(`views.${v}.camera`), `views.${v}.camera (where the camera stands and looks) is required`); continue; }
      if ('label' in view && (typeof view.label !== 'string' || !view.label.trim() || view.label.trim().split(/\s+/).length > 10)) err('RF12', w(`views.${v}.label`), 'label: a short name of the view for the video prompt (at most 10 words, e.g. "from the square toward the steps")');
      if (!Array.isArray(view.visible_anchors) || !view.visible_anchors.length) err('RF12', w(`views.${v}.visible_anchors`), 'visible_anchors: the anchors this view shows');
      for (const a of Array.isArray(view.visible_anchors) ? view.visible_anchors : []) if (!anchors.has(a)) err('RF12', w(`views.${v}.visible_anchors`), `${a} is not an anchor of ${l.id}`);
    }
    groundShape(l, w, err);
    // Spatial repair 2026-11-27: `topology` = the fixed structures both views must keep identical (short sentences by
    // key); states[].board_checks = the topology check of each made board file, by sha256 (resolver boardGate).
    if ('topology' in l && (!l.topology || typeof l.topology !== 'object' || Array.isArray(l.topology) || !Object.keys(l.topology).length || Object.values(l.topology).some((t) => typeof t !== 'string' || !t.trim()))) err('RF14', w('topology'), 'topology: {key: one sentence} for each fixed structure both views must show the same way (rails, foot of the steps, scaffold, …)');
    for (const [k, st] of (Array.isArray(l.states) ? l.states : []).entries()) {
      if (!('board_checks' in (st || {}))) continue;
      const cw = (f) => w(`states[${k}].board_checks${f}`);
      if (!Array.isArray(st.board_checks)) { err('RF14', cw(''), 'board_checks: a list of {sha256, verdict, checked, by, reason, anchors?}'); continue; }
      for (const [j, c] of st.board_checks.entries()) {
        if (!/^[0-9a-f]{64}$/.test(c?.sha256 || '')) err('RF14', cw(`[${j}].sha256`), 'sha256: the 64-hex hash of the checked image file');
        if (!['PASS', 'FAIL'].includes(c?.verdict)) err('RF14', cw(`[${j}].verdict`), 'verdict: "PASS" or "FAIL"');
        for (const f of ['checked', 'by', 'reason']) if (typeof c?.[f] !== 'string' || !c[f].trim()) err('RF14', cw(`[${j}].${f}`), `${f} is required`);
        for (const v of ['primary', 'secondary']) for (const kk of ['visible', 'offscreen', 'absent']) for (const a of c?.anchors?.[v]?.[kk] || []) if (!anchors.has(a)) err('RF14', cw(`[${j}].anchors.${v}.${kk}`), `${a} is not an anchor of ${l.id}`);
        if (c?.verdict === 'PASS' && !c.anchors) err('RF14', cw(`[${j}].anchors`), 'a PASS record lists, per view, the anchors the image shows (visible), those out of frame that exist (offscreen) and those the design does not have (absent)');
      }
    }
  }
  for (const [i, p] of (spec.props || []).entries()) if (!REFERENCE_CLASSES.includes(p.reference_class)) err('RF13', `props[${i}].reference_class`, `reference_class must be ${REFERENCE_CLASSES.join(' | ')}`);
}

const DIFFERENTIATION = "DIFFERENTIATION RULES: this person is one member of an ensemble cast and must be told apart from every other character at a glance, even as a small thumbnail and even as a pure silhouette. Build the figure from the brief above, not from a generic template. Wardrobe follows who this person is — role, social position, habits, temperament, age and dramatic function — not a default office look: do not fall back to a dark suit, white shirt and tie unless the WARDROBE line says so, and even then give the garments this person's own cut, fit, fabric weight and wear. Do not idealize: this is not a fashion-catalog model, with no stock handsome or beautiful face, no uniformly symmetric features and no over-polished styling unless the brief calls for it; age, tiredness, severity or plain practicality must show wherever the brief lists them. Show personality through stance, gesture and expression. Add no scars, tattoos, glasses or makeup effects, and no jewelry or accessories beyond those named in the brief; nothing else is specified.";
const colourList = (cs) => cs.map((c) => `${c.part.toUpperCase()} — ${c.hex.toUpperCase()} — ${c.desc}`).join(' ');
const end = (s) => String(s).trim().replace(/[\s.]+$/, '') + '.';

export function specCharacterPrompt(c, style = DEFAULT_CHARACTER_STYLE) {
  if (!MEDIUM[style]) throw new Error(`character style "${style}" has no prompt medium`);
  const brief = ['role', 'status', ...CHAR_DESIGN.slice(1)].filter((k) => c.design?.[k]).map((k) => `- ${DESIGN_LABEL[k]}: ${end(c.design[k])}`).join(' ');
  const identity = `BASE CHARACTER REFERENCE: this sheet creates the master identity of this character (face, hair, build, apparent age, base outfit). Any later outfit of the same person is made from this image and changes the clothes only. SUBJECT: ${end(c.subject)} Recognizable and faithful; the same single person in every view; consistent proportions across all views. FROM THE CHARACTER SOURCE (must be preserved): ${end(c.source_quotes.join('; '))} CHARACTER DESIGN BRIEF (design decisions where the source is silent — show exactly this and nothing more, and make every item visibly readable in the photographs): ${brief} ${DIFFERENTIATION}`;
  return characterPrompt({ variant: false, text: identity, backView: c.back_view_because || null, colours: c.colours?.length ? colourList(c.colours) : null }, style);
}

export function specOutfitPrompt(c, o, style = DEFAULT_CHARACTER_STYLE) {
  const text = `OUTFIT VARIANT REFERENCE — the same character as the supplied reference image ${c.id}, in the outfit "${o.code}". The supplied image is the input of this generation. Use the supplied original character reference as the authoritative identity source. Preserve the exact same character, including facial structure, eyes, nose, lips, jawline, hairstyle, hairline, apparent age, body proportions and all distinguishing features. Change ONLY the specified outfit and its directly associated accessories. Do not redesign, reinterpret, beautify, age, rejuvenate or replace the character. Keep the character reference sheet's existing visual presentation, viewpoints, framing and identity details consistent wherever possible. The new output must depict the same character wearing the new specified outfit, not a newly generated similar-looking person. NEW OUTFIT: ${end(o.outfit)}`;
  return characterPrompt({ variant: true, text, colours: o.colours?.length ? colourList(o.colours) : null, avoid: 'a different face, hairstyle, apparent age or body, a new or look-alike person, the previous outfit, garments or accessories that are not listed above, a changed sheet layout or number of views' }, style);
}

const LOC_HEAD = 'Photorealistic location reference sheet of a real place in use, photographed on location by a film location scout with a normal lens at eye level: true-to-life color and white balance, real materials with their texture and age (wood grain, worn edges, scuffs at thresholds and handles, marks on glass, the slight unevenness of real walls and floors), depth from foreground to background, light that comes from visible sources with natural falloff and shadow. Not an advertisement, not an architectural or real-estate photograph, not a 3D render.';
const LOC_AVOID = 'pencil sketch, graphite drawing, line art, monochrome, grayscale, black-and-white, hand-drawn or illustrated look, concept-sketch style, cartoon, anime, comic style, painterly or stylized rendering, desaturated or washed-out color, heavy cinematic color grade, camera noise, watermark, signature, extra text beyond the requested labels, people, human figures, silhouettes, faces, a showroom or catalogue look, real-estate or hotel advertising photography, HDR, over-saturated or glowing light with no source, plastic or CGI surfaces, perfectly clean untouched surfaces, a mechanically symmetric arrangement, a mirrored or flipped panel, panels that show different rooms or a different arrangement, objects that move between panels, warped perspective, a floor plan, callouts, color swatches, any footer or sidebar';
export function specLocationPrompt(l) {
  const v = l.views;
  return `${LOC_HEAD} THE PLACE: ${end(l.place)} No people. SPACE PLAN (one single fixed space; every panel shows this same space and nothing else): ${end(l.plan)} LIGHT: ${end(l.light)} Light has a visible source and direction: brighter near the source, falling off with distance, with real shadows, reflections on glossy surfaces and darker corners away from it. WHERE PEOPLE WILL BE (keep the floor of these zones free; the objects of their use stay on their surfaces): ${end(l.zones)} Lived-in and used, with the wear this place really takes; not a ruin. Absolutely no people anywhere. Nothing is invented that is not part of the described space. Do not depict temporary story events (fire, smoke, rain, damage, crowds). SHEET LAYOUT — ONE single image, landscape 16:9, a 2x2 grid of four equal panels separated by thin neutral light-grey divider lines, each with one small printed caption in clean small capitals, exactly: ESTABLISHING, REVERSE, SIDE 90, INTERACTION ZONE. The four panels are four photographs of the one space described above, taken from four camera positions. TOP-LEFT PANEL — ESTABLISHING: ${end(v.establishing)} TOP-RIGHT PANEL — REVERSE: ${end(v.reverse)} This is a real reverse shot from a new camera position, never a mirrored copy of the establishing panel. BOTTOM-LEFT PANEL — SIDE 90: ${end(v.side)} BOTTOM-RIGHT PANEL — INTERACTION ZONE: ${end(v.interaction)} ONE SPACE, FOUR CAMERAS: the architecture and every door, window and object keep one place in all four panels; only the camera position and direction change. Never mirror or flip a panel. No characters and no story action; not a storyboard frame. The four panels fill the entire canvas; no text other than the four captions. AVOID: ${LOC_AVOID}.`;
}

// A location state image is made by editing the base sheet, so the architecture cannot drift.
export function specLocationStatePrompt(l, st) {
  return `Edit the supplied location reference sheet ${l.id} (the input image). Keep every panel, camera position, caption, architecture, material, object placement and light exactly as they are. Change only this: ${end(st.delta)} Show the change consistently in every panel where that spot is visible, at true scale and in the same light. Absolutely no people. AVOID: ${LOC_AVOID}, any other change to the place.`;
}

const PROP_HEAD = 'Professional realistic full-color prop reference sheet. Photorealistic, full-color photograph of a real physical object with accurate shape, natural true-to-material color, clear surface texture and material detail, and any story-relevant marking or printed detail stated below shown legibly and consistently; clean, even studio lighting with soft natural shadows.';
const PROP_AVOID = 'pencil sketch, graphite drawing, line art, monochrome, grayscale, black-and-white, hand-drawn or illustrated look, cartoon, anime, comic style, painterly or stylized rendering, desaturated or washed-out color, heavy cinematic color grade, watermark, signature, extra text beyond the requested labels, hands, fingers, people, human figures, cinematic scene background, color swatches, a color palette strip, a spec-board panel, a side or footer color column';
export function specPropPrompt(p) {
  return `${PROP_HEAD} SUBJECT: ${end(p.subject)} Absolutely no hands, no fingers, no people, and no scene background; the object stands alone on a plain neutral light studio background. TRUE COLORS (shown only on the object itself): ${end(p.colours)} SHEET LAYOUT — landscape 3:2, clean margins, thin neutral light-grey divider lines between areas: A. MAIN VIEW (large, left): ${end(p.views.main)} B. DETAIL VIEWS (middle, small views): ${end(p.views.details)} C. SCALE NOTE: one printed line reading exactly "HANDHELD SCALE"; no hands or people are shown for scale. The sheet holds only the object views and the one printed scale line. AVOID: ${PROP_AVOID}.`;
}

// Prop board for references/2 films (Owner, 2026-11-29). The old sheet above (references/1, golden) asked for a
// third area holding only the printed line "HANDHELD SCALE" and named its areas "A. …"/"B. …": the image model drew
// an empty column with that line and printed the area letters. This board is two photographs that fill a 16:9 frame,
// with no text but the object's own markings; the real size is said in words (the subject), never drawn.
const PROP_BOARD_HEAD = 'Photorealistic product reference photographs of one real physical object for a live-action film: accurate shape and proportions, true-to-material color, clear surface texture and material detail; any marking or printed text the subject states is shown legibly, exactly as written. Clean, even studio light with soft natural shadows on a plain seamless light-grey background.';
const PROP_BOARD_AVOID = 'pencil sketch, drawing, line art, illustration, painting, monochrome, grayscale, cartoon, anime, 3D render look, heavy color grade, any text that is not on the object (labels, captions, panel or view titles, letters or numbers naming the panels, a scale note, a ruler or scale bar), empty or blank panels, wide margins or unused background, a third panel, color swatches, a palette strip, hands, fingers, people, scene background, watermark, signature';
export const STATE_BOARD_WHY = ['evidence', 'design', 'continuity'];
// A prop state board: an edit of the approved prop board; the same object, changed only as the state says.
export function propStatePrompt(p, b) {
  return `Edit the supplied approved prop board ${p.id} (image 1). Image 1 is the only source of this object's design: shape, materials, colours, printed text and proportions. Keep exactly as in the input: the board layout, every view, camera, light and background. Change only this, the same way in every view: the object is now ${b.state}: ${end(b.phrase)} Same single object, not a copy; no hands, no people, no scene. AVOID: a different object, a changed layout, any change not named here.`;
}
export function propBoardPrompt(p) {
  return `${PROP_BOARD_HEAD} SUBJECT: ${end(p.subject)} TRUE COLORS (on the object only): ${end(p.colours)} The object is alone: no hands, no fingers, no people, no scene, and nothing beside it for scale (no ruler, scale bar or comparison object). BOARD LAYOUT: one 16:9 landscape image (1920x1080) filled edge to edge by photographs of this same object, separated by one thin white vertical gutter, no outer margin. LEFT PHOTOGRAPH (about 60 % of the width, full height): ${end(p.views.main)} The object fills about 80 % of this photograph's height, centered. RIGHT COLUMN (about 40 % of the width, full height): ${end(p.views.details)} Each close-up is its own photograph filled by the object; two close-ups are stacked with one thin white gutter, each filling half of the column; one close-up fills the whole column. Every photograph is filled by the object: no empty area, no third panel. NO TEXT on the board other than the markings on the object itself: no labels, captions, panel letters, view titles or scale notes. AVOID: ${PROP_BOARD_AVOID}.`;
}

export function referenceSpecBrief({ film, script, specRel }) {
  const speakers = [...new Set(script.scenes.flatMap((s) => s.beats.filter((b) => b.kind === 'line').map((b) => `${b.speakerLabel} → ${b.speaker}${b.channel ? ` (${b.channel})` : ''}`)))];
  const scenes = script.scenes.map((s) => `- ${s.key}: ${s.heading}${s.listed?.length ? ` — listed: ${s.listed.join(', ')}` : ''}`);
  return `# Brief: Reference spec (photoreal)

Write \`${specRel}\` (one JSON file). It is the only place where people, places and props get their look: the pipeline turns it into image prompts (\`reference-prompts/\`), the Owner generates the images, and every Scene Contract uses these IDs. First read in full the characters file \`${film.source.characters}\` and the script \`${film.source.script}\`.

Style: **photoreal live-action** for every character, location and prop; never a sketch, drawing or illustration. Every character is an original person who does not resemble any real actor or public figure.

## Scenes (from the script)
${scenes.join('\n')}

## Speakers (label -> character id)
${speakers.join('\n') || '- none'}

## Rules
- One \`characters\` entry for every person seen on screen in the film (a voice only heard on a phone, a speaker or off screen needs none). id = \`CHAR-<NAME>\` as above; keep it stable.
- \`source_quotes\`: copy verbatim (characters file or script) every line that states this person's age, look, clothes, build or role. The validator checks each quote.
- \`design\` (one or two visible sentences each; decide where the source is silent and keep to what a camera can see): role, status (optional), temperament, age, build, posture, face, hair, wardrobe, silhouette. Wardrobe follows who the person is; no jewellery, glasses, scars or tattoos the brief does not name. Make each person easy to tell apart from the others.
- \`subject\`: "one adult woman, age 30" form. \`colours\`: [{part, hex "#RRGGBB", desc}] for skin, hair, eyes, lips and each garment. \`back_view_because\` (optional, one sentence).
- \`outfits\` [{code, outfit, colours}] only when the script states a lasting change of clothes; the image id becomes \`CHAR-<NAME>-<CODE>\`.
- \`locations\`: one per place the scene headings name (id \`LOC-<PLACE>\`): place (what it is, materials, age), plan (size and what is on each side; every door, window and fixed object in one place), light (sources and direction for the scene's time of day), zones (where people will stand, kept clear), views {establishing, reverse, side, interaction}: where the camera stands, which way it looks, what is left, right and behind. A reverse view is a real camera from the other side, never a mirrored copy.
- \`props\`: every object the script makes matter (handled, passed, read, torn), id \`PROP-<THING>\`: subject (shape, material, size, any printed text verbatim), colours (text), views {main, details}.
- Facts come from the source; everything else is a design decision, listed for the Owner. Do not add events, people or objects the script does not have.

## Shape
{ "schema": "references/1", "characters": [{ "id", "name", "subject", "source_quotes": [], "design": {...}, "colours": [], "back_view_because"?, "outfits"? }], "locations": [{ "id", "name", "source_quotes": [], "place", "plan", "light", "zones", "views": {...} }], "props": [{ "id", "source_quotes": [], "subject", "colours", "views": { "main", "details" } }] }
`;
}

// Continuity V1.1 films (film.json "continuity": "v1.1") read references/2 (validateReferenceSpecV2): boards
// per look and per location state, anchors, two board views, reference classes. Text only (F1).
export function referenceSpecBriefV11({ film, script, specRel }) {
  const speakers = [...new Set(script.scenes.flatMap((s) => s.beats.filter((b) => b.kind === 'line').map((b) => `${b.speakerLabel} → ${b.speaker}${b.channel ? ` (${b.channel})` : ''}`)))];
  const scenes = script.scenes.map((s) => `- ${s.key}: ${s.heading}${s.listed?.length ? ` — listed: ${s.listed.join(', ')}` : ''}`);
  return `# Brief: Reference spec (photoreal, references/2, Continuity V1.1)

Write \`${specRel}\` (one JSON file, \`"schema": "references/2"\`). It is the only place where people, places and props get their look and their board: the pipeline turns it into board prompts (\`reference-prompts/\`), the Owner makes the boards, and every Scene Contract uses these IDs, anchors and looks. First read in full the characters file \`${film.source.characters}\` and the script \`${film.source.script}\`.

Style: **photoreal live-action** for every character, location and prop; never a sketch, drawing or illustration. Every character is an original person who does not resemble any real actor or public figure.

## Scenes (from the script)
${scenes.join('\n')}

## Speakers (label -> character id)
${speakers.join('\n') || '- none'}

${FILM_SET}

## Characters
- An animal the camera sees (a dog, a horse) is a character too, with \`species\` ("dog"), \`size\` (small | medium | large | huge: eye height 0.3 / 0.5 / 0.7 / 1.7 m; \`eye_h\` in metres when the script says more), \`gender\`? (male | female), \`subject\` ("one adult male border collie"), and \`design\` {role, temperament, age, build, coat, markings} (no wardrobe; a collar the script names goes in markings). Two animals of one species differ in coat colour or markings at a glance.
- One entry for every person seen on screen (a voice only heard needs none). id = \`CHAR-<NAME>\`, stable. \`name\`, \`subject\` ("one adult woman, age 30"), \`source_quotes\` (verbatim lines that state age, look, clothes, build or role; the validator checks each), \`design\` {role, status?, temperament, age, build, posture, face, hair, wardrobe, silhouette} (one or two visible sentences each), \`colours\` [{part, hex "#RRGGBB", desc}], \`back_view_because\`?.
- \`board.layout\`: \`"char-board-5/v1"\` (a new five-view board of one look) or \`"legacy-sheet"\` (an existing image kept as it is; only look \`base\`). A board may add \`detail\` (what the identity-detail view shows) and \`profile_side\` ("left" | "right", default right). \`board.source_sheet\`? (char-board-5/v1 only, film-relative path): the old character image this new base board is made from (its identity source, image 1; never bound as a board).
- \`traits\`? [{text, class: permanent_identity | stable_design | removable_attachment | held_prop}].
- \`tracked\` {attr: {initial, values?}}: only an appearance the script changes and the audience would notice (e.g. coat worn → off). lower_snake_case; never scene_presence, anchor, posture, facing or look. \`initial\` is the value at the film start.
- \`looks\` [{key, depicts, phrase?, occludes?, look_note?, changes?}]: \`base\` shows the film-start values only (with a person who has other looks, give base a \`phrase\` too: a clip that binds another look and returns to base says it in words); a later state is its own look, with \`phrase\` (the short clause the binding line adds, e.g. "coatless, his shirt ripped open down his back") and \`depicts\` {tracked attr: value, PROP-ID: "worn" | "absent"}. \`occludes\` {by: a tracked garment this look shows worn, attrs: [tracked attrs it covers completely]}. No \`outfits\` (they are looks in references/2). Add a look only when a scene needs it. \`changes\` [age|build|face|hair|facial_hair|skin]: only for a look that changes the person (a flashback years earlier, a weight change, a shaved head); the look edit then lets those change and keeps the rest.

## Locations
- One per place the headings name (id \`LOC-<PLACE>\`): \`name\`, \`source_quotes\`, \`place\`, \`plan\` (size and what is on each side; every door, window and fixed object in one place), \`light\`, \`zones\` (where people stand).
- \`board.layout\`: \`"env-board-2/v1"\` (two views of one place, joined top/bottom). \`board.generation\`? \`"chain"\` (default: views, state edits, then joined) or \`"one-pass"\` (the whole board of one state in one prompt, only when the Owner asks for it). \`board.source_sheet\`? (film-relative path): an existing location image of another layout that the new board is made from (its design source, never bound as a board); with \`"one-pass"\` it is image 1 of the one board prompt (no views to join). A state's \`edit_of\`? (one-pass only): the key of an approved state whose board this state edits.
- \`anchors\` [{id, zone, level?, desc?}]: the places people and objects stand (lower-case ids; \`desc\` the prompt words, e.g. "on the bottom step"); 1-3 rough areas for a simple place. Positions in contracts use these ids.
- \`ground\`? {rise, cameras: {<id>: {at: [x, y], level?, words}}, fixtures?: {<PROP-id>: [x, y]}} with \`at\`: [x, y] on every anchor (metres, x east, y north): the ground plan shots place their camera on (\`cam\`). \`rise\` = metres of height per anchor \`level\` (0 for a flat place); \`cameras\` = the usual camera places, each with the prompt words for where it stands; \`fixtures\` = where fixed objects stand (a statue). Give it to places with levels, several rooms or zones, or people facing different ways.
- \`views\` {primary, secondary}: each {\`camera\` (for the board prompt: where the camera stands, which way it looks, what is left and right), \`label\` (at most 10 words for the video prompt, e.g. "from the square toward the steps"), \`visible_anchors\` [anchor ids]}. The secondary is a real second camera, never a mirrored copy.
- \`states\`? [{key, depicts {PROP-ID: "absent" | "present" | {present?, at?, state?}}, delta? (what differs from base, for the board prompt: only place, size, facing and state; never the look of a \`reference_required\` prop, whose own image is its design), phrase? (short clause for the binding line)}], with \`base\` = what the location's own board shows. \`adjoins\`? [other LOC ids of one physical place].

## Props
- Every object the script makes matter (handled, passed, read, torn), id \`PROP-<THING>\`: \`subject\` (shape, material, size, any printed text verbatim), \`colours\` (text), \`views\` {main, details}.
- \`reference_class\` (the props master's call, Owner 2026-12-20): \`reference_required\` for a hero prop: handled or read in two or more clips, lingered on by the script (a gift looked at, a letter read, an object handed over and kept), or carrying a mark the audience reads. Set dressing that only stands in the place is a fixture (\`persistence: fixture\`, its point in \`ground.fixtures\`), not an image of its own. Every other object is \`text_eligible\` (said in words). The pipeline also raises a prop shown in an insert (a close shot reading it in detail) or read in detail in two or more clips. The Owner makes each image by hand.
- \`persistence\`? fixture | personal | loose; \`default_state\`? one lower-case word (e.g. standing).
- \`state_boards\`? [{state (of \`states\`, not the default), why evidence|design|continuity, phrase}]: an image of the object in a later state, decided by need, not by how often it appears: \`evidence\` the audience must read the changed object (a torn or mended document), \`design\` the change is too large for words to keep the same object (burnt, rebuilt), \`continuity\` it must match across cuts and the model would redraw it differently. A small change words can carry (open, folded once, a cup now empty) gets none. One appearance can be enough.

Facts come from the source; everything else is a design decision, listed for the Owner in \`_notes\`. Do not add events, people or objects the script does not have.${promptV1On(film) ? `

## Prompt V1 (film.json "prompt": "v1")
- A prop's \`subject\` says what the object is (shape, material, size, printed text), never where it is, what it stands on or how it is held: where it is comes from the contracts, once.
- A surface the story shows words or pictures on again and again that is not a physical object (a notice only one person sees, a recurring interface) is a prop too: its designed carrier. \`subject\` = the carrier's shape, frame, colour and lettering style, never its content; \`reference_class\`: \`reference_required\`, so every scene shows the same design.` : ''}

## Shape
{ "schema": "references/2", "characters": [{ "id", "name", "subject", "source_quotes": [], "design": {...}, "colours": [], "board": { "layout" }, "traits"?, "tracked"?, "looks"? }], "locations": [{ "id", "name", "source_quotes": [], "place", "plan", "light", "zones", "board": { "layout": "env-board-2/v1" }, "anchors": [], "views": { "primary": { "camera", "label", "visible_anchors" }, "secondary": {...} }, "states"? }], "props": [{ "id", "source_quotes": [], "subject", "colours", "views": { "main", "details" }, "reference_class", "persistence"?, "default_state"? }] }
`;
}

function writeSpecReferencePrompts({ film, filmDir, sources, neededIds, spec }) {
  const notes = [];
  if (!spec) return notes;
  const style = characterStyle(film); const rows = []; const out = [];
  const add = (id, kind, prompt) => {
    const ref = findReference(sources, id);
    const todo = !ref || (kind === 'character' && offStyle(film, ref)) ? 'generate' : 'ok';
    out.push(`${id}\t${prompt}`);
    rows.push(`| ${id} | ${kind} | ${neededIds.has(id) ? 'yes' : ''} | ${ref ? `${ref.character_style || 'found'} (${ref.path})` : 'none'} | ${todo} |`);
    if (neededIds.has(id) && todo === 'generate') notes.push(`references: ${id} is used by the selected scenes and has no ${kind === 'character' ? style + ' ' : ''}image yet; prompt in reference-prompts/REFERENCE-PROMPTS.txt`);
  };
  for (const c of spec.characters) { add(c.id, 'character', specCharacterPrompt(c, style)); for (const o of c.outfits || []) add(`${c.id}-${o.code}`, 'outfit', specOutfitPrompt(c, o, style)); }
  for (const l of spec.locations) {
    add(l.id, 'location', specLocationPrompt(l));
    for (const st of (l.states || []).filter((s) => s.key !== 'base')) add(`${l.id}@${st.key}`, 'location state', specLocationStatePrompt(l, st));
  }
  for (const p of spec.props) { add(p.id, 'prop', specPropPrompt(p)); for (const b of p.state_boards || []) add(`${p.id}@${b.state}`, 'prop state', propStatePrompt(p, b)); }
  const dir = join(filmDir, 'reference-prompts');
  writeText(join(dir, 'REFERENCE-PROMPTS.txt'), out.join('\n') + '\n');
  writeText(join(dir, 'README.md'), `# Reference prompts (${style})

Generated by \`src/references.mjs\` on every run from \`${film.references.spec}\`. Characters: **${style}**; locations and props: photographs.
Generate each image from its line in \`REFERENCE-PROMPTS.txt\` (\`<ID><TAB><prompt>\`) and save it as \`<ID>.png\` in \`${film.references.sources?.[0]?.dir}\`. An outfit variant is generated from its base character image.

| ID | kind | used by the selected scenes | image found | to do |
| --- | --- | --- | --- | --- |
${rows.join('\n')}
`);
  return notes;
}

// ---- Board prompts (Continuity V1.1, references/2; asset system §3–§4) -------------------------------------
// Text for the Owner's image tool only: no image is generated here. A character board is one 16:9 image with
// five views of one person in one look; a new look is an EDIT of the approved base board that changes only
// what the look changes. An environment board is two views of one place: the primary view is made first
// (from the locked topology), the secondary view is made FROM the approved primary, and a state variant edits
// both views of the approved base board; the two views are then joined top/bottom with no text.
const BOARD_AVOID = 'pencil sketch, drawing, illustration, painting, monochrome, cartoon, anime, comic style, 3D render, CGI or plastic skin, heavy retouching or airbrushing, cinematic colour grade, coloured or dramatic light, scenery behind the person, any printed text (names, labels, captions, view titles, numbers, colour swatches), watermark, signature, a second person, a duplicate figure of the same size beside the first, anything held in the hands, a second outfit or a second state of any garment';
const ENV_AVOID = 'pencil sketch, drawing, illustration, painting, monochrome, cartoon, 3D render, CGI surfaces, HDR, heavy colour grade, people, human figures, silhouettes, faces, any printed text, captions, labels or view titles (only an inscription the source names may appear), a grid, panels or a contact sheet, a mirrored or flipped view, a landmark shown twice, a rearranged or rebuilt place, temporary story events (fire, smoke, crowds, damage)';
const humanAttr = (a) => a.replace(/_/g, ' ');
const initialOf = (c) => Object.fromEntries(Object.entries(c?.tracked && typeof c.tracked === 'object' ? c.tracked : {}).filter(([, d]) => d && typeof d.initial === 'string').map(([a, d]) => [a, d.initial]));
const lookOf = (c, key) => (Array.isArray(c.looks) && c.looks.length ? c.looks : [{ key: 'base', depicts: {} }]).find((l) => l.key === key);
const noDot = (s) => String(s ?? '').trim().replace(/[\s.]+$/, '');
// Every tracked value and worn object one look shows: film-start values, then base, then the look itself.
export function lookStateLines(c, look, spec) {
  const base = lookOf(c, 'base') || { depicts: {} };
  const all = { ...initialOf(c), ...(base.depicts || {}), ...(look.key === 'base' ? {} : look.depicts || {}) };
  const subject = (id) => noDot((spec?.props || []).find((p) => p.id === id)?.subject || id);
  return Object.entries(all).map(([a, v]) => (a.startsWith('PROP-') ? `${v === 'worn' ? 'wearing' : 'not wearing'} ${subject(a)}` : `${humanAttr(a)}: ${v}`));
}
const heldOf = (c) => (c.traits || []).filter((t) => t.class === 'held_prop').map((t) => noDot(t.text));
function detailOf(c) {
  if (c.board?.detail) return noDot(c.board.detail);
  const t = (c.traits || []).find((x) => x.class === 'permanent_identity') || (c.traits || []).find((x) => x.class === 'stable_design');
  if (t) return noDot(t.text);
  return c.species && c.design?.markings ? `its markings: ${noDot(c.design.markings)}` : 'one distinctive identity detail of this person from the brief (never a held object, never small removable jewellery)';
}
// A board shows a neutral pose with empty hands (asset system §3.3, §3.4): posture and silhouette describe how
// the person stands and moves (acting, for the video prompt), so they stay out; a held prop is cut from the
// wardrobe sentence and from the colour list.
const BOARD_SKIP = new Set(['posture', 'silhouette']);
const withoutHeld = (s, held) => held.reduce((t, h) => t.split(`, and ${h}`).join('').split(`, ${h}`).join('').split(` and ${h}`).join(''), String(s));
// The head noun of a phrase: "a plain hickory walking cane with a worn crook handle" -> "cane".
// The head noun ends before a size ("bench about 1.2 m wide", "case 70 cm square"): its last word is not the thing.
const headNoun = (s) => noDot(s).split(/\s+(?:with|of|holding|that|which|on|in|about)\s+|\s+(?=\d)|[,;:]/)[0].trim().split(/\s+/).pop().toLowerCase();
// Board only: cut the clauses that put a held prop in his hands ("walks with a cane and", "on a cane", ", a cane")
// from the subject and source lines; the spec and the video prompts keep them. The prop is then named once.
const reEsc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function withoutHeldMentions(s, nouns) {
  return nouns.reduce((t, n) => t
    .replace(new RegExp(`,\\s*(?:and\\s+)?(?:a|an|the|his|her|their) (?:[\\w-]+ ){0,3}${reEsc(n)}s?\\b`, 'gi'), '')
    .replace(new RegExp(`\\s*\\b(?:(?:walks|walking|leans|leaning|limps|limping)\\s+)?(?:with|on) (?:a|an|the|his|her|their) (?:[\\w-]+ ){0,3}${reEsc(n)}s?\\b(?: and)?`, 'gi'), ''), String(s));
}
function identityText(c) {
  const held = heldOf(c); const nouns = held.map(headNoun);
  const brief = ['role', 'status', ...designKeys(c).slice(1)].filter((k) => c.design?.[k] && !BOARD_SKIP.has(k)).map((k) => `${DESIGN_LABEL[k]}: ${end(k === 'wardrobe' ? withoutHeld(c.design[k], held) : c.design[k])}`).join(' ');
  const quotes = (c.source_quotes || []).length ? ` FROM THE CHARACTER SOURCE (identity facts to preserve; any action or walk in these lines is acted in the video, not posed on this board): ${end(c.source_quotes.map((q) => withoutHeldMentions(q, nouns)).join('; '))}` : '';
  const cols = (c.colours || []).filter((x) => !held.some((h) => new RegExp(`\\b${reEsc(x.part)}\\b`, 'i').test(h)));
  const colours = cols.length ? ` COLOUR FIDELITY (the photographs carry the colours, no swatch panel): ${colourList(cols)}.` : '';
  return `SUBJECT: ${end(withoutHeldMentions(c.subject || c.name || c.id, nouns))}${quotes}${brief ? ` DESIGN BRIEF: ${brief}` : ''}${colours}`;
}

// An animal's board (species): the same five-panel layout, so every board check and the video binding stay the same; a
// real animal photographed like a casting sheet, true size against a person, no clothes, no human features.
function animalBoardPrompt(c) {
  const side = c.board?.profile_side || 'right'; const other = side === 'right' ? 'left' : 'right';
  const sex = c.gender ? `${c.gender} ` : '';
  const eye = animalOf({ characters: [c] }, c.id).eye_h;
  // markings on one side only: the rear panel becomes the other side, so the model never invents that side
  const oneSide = /\b(left|right)\b/i.test(c.design?.markings || '');
  return [
    `Photorealistic animal reference board: real photographs of one real ${sex}${c.species}, an original animal (not a famous animal or a breed-show champion). Natural fur or skin texture, true-to-life colours. ${identityText(c)}`,
    `ONE ANIMAL, ONE MOMENT: all five views show the same single ${c.species} with the same coat, markings and size. TRUE SIZE: its eyes are about ${Math.round(eye * 100)} cm above the ground.`,
    'BOARD LAYOUT char-board-5/v1: one 16:9 image (1920x1080), a plain white outer margin and gutters of about 2.5 % of the width, the same plain light-grey seamless background inside every panel, five photographs:',
    `P1, left column, full height, about 34 % of the width: full-body side view, nose to tail, all legs and paws visible, the body about 85-90 % of the panel width, turned to the ${side}.`,
    'P2, middle column top, about 58 % of the height: front face close-up at the animal\'s own eye level, both eyes open to the lens.',
    `P3, right column top, about 42 % of the height: head in side profile, turned 90 degrees to the ${side}.`,
    oneSide ? `P4, right column bottom, about 58 % of the height: full-body side view turned to the ${other}, showing the other side of the body and its markings.` : 'P4, right column bottom, about 58 % of the height: rear three-quarter view, full body from behind.',
    `P5, middle column bottom, about 42 % of the height: a macro of ${detailOf(c)}, filling at least half the panel.`,
    'Light: soft, even and neutral (about 5600 K), the same in every panel. The animal stands calm and natural, no action, no props, no costume.',
    'No people, no human hands, no clothes, no human features or expression, no anthropomorphic pose, no text, labels or arrows. AVOID: cartoon, plush toy, 3D render, CGI fur, a different animal or coat in any panel.',
  ].join(' ');
}

export function charBoardPrompt(c, spec, style = DEFAULT_CHARACTER_STYLE) {
  if (!MEDIUM[style]) throw new Error(`character style "${style}" has no prompt medium`);
  if (c.species) return animalBoardPrompt(c);
  const base = lookOf(c, 'base') || { key: 'base', depicts: {} };
  const side = c.board?.profile_side || 'right';
  const held = heldOf(c);
  return [
    `Photorealistic live-action character reference board: real photographs of one real-looking person, an original character who does not resemble any real actor or public figure. Natural skin texture, true-to-life colours, real fabrics. ${identityText(c)}`,
    // A base board rebuilt from an old character image (board.source_sheet, D1 2026-11-27): image 1 is the identity source.
    c.board?.source_sheet ? 'IDENTITY SOURCE: image 1 is the existing character sheet of this very person. Keep from it the same face, eyes, nose, mouth, jaw, hair and hairline, apparent age, build and skin, and every garment, colour and detail of the outfit; where the text above differs from image 1 in these, image 1 wins. Take nothing of its layout, panel borders, captions, labels, background, poses or held objects; the board below is made new.' : '',
    `ONE LOOK, ONE MOMENT: all five views show the same person in this one state and nothing from any other time: ${lookStateLines(c, base, spec).join('; ') || 'the outfit described above'}.`,
    'BOARD LAYOUT char-board-5/v1: one 16:9 image (1920x1080), a plain white outer margin and gutters of about 2.5 % of the width, the same plain light-grey seamless background inside every panel, five photographs:',
    'P1, left column, full height, about 34 % of the width: main full-body view from the front, head to feet with margin, the figure about 85-90 % of the panel height.',
    'P2, middle column top, about 58 % of the height: front face close-up of head, neck and top of the shoulders, chin to crown about 70 % of the panel height, eyes open to the lens.',
    `P3, right column top, about 42 % of the height: side-profile view of head and shoulders, turned 90 degrees to the ${side}.`,
    'P4, right column bottom, about 58 % of the height: rear view, full body from behind, the figure about 0.55-0.6 times the size of P1.',
    `P5, middle column bottom, about 42 % of the height: identity-detail inset, a macro of ${detailOf(c)}, filling at least half the panel.`,
    'Only two full-body figures (P1 and P4), in columns that do not touch and clearly different in size, so the board reads as one person.',
    'Light: soft, even and neutral (about 5600 K), key from the front with fill, the same in every panel. Pose: P1 and P4 stand straight and neutral, arms hanging slightly away from the body, hands open and empty, both feet visible, no action; neutral expression, mouth closed, nothing over the face.',
    `Holds nothing: both hands open and empty${held.length ? `; his ${[...new Set(held.map(headNoun))].join(' and ')} is a held prop added only in the video, never on this board` : ''}; no small removable jewellery the brief does not name. No other people. No printed text anywhere on the board. AVOID: ${BOARD_AVOID}.`,
  ].filter(Boolean).join(' ');
}

// A new look: edit the approved base board; change only what the look changes (look_note of the contract
// event that opens it, else the look's own look_note, else its phrase); identity and everything else stay.
// RC5 (2026-12-03): a look that declares `changes` (age, build ...) is not told to keep them.
export const IDENTITY = ['age', 'build', 'face', 'hair', 'facial_hair', 'skin'];
const ID_WORDS = { face: 'the face, eyes, nose, mouth, jaw', hair: 'hair and hairline', age: 'apparent age', build: 'build', skin: 'skin' };
const keepIdentity = (ch) => Object.entries(ID_WORDS).filter(([k]) => !ch.includes(k)).map(([, v]) => v);
const changeWords = (ch) => ch.map((k) => (k === 'facial_hair' ? 'facial hair' : k === 'age' ? 'apparent age' : k)).join(', ');
// An animal's later look (wet, hurt, a new collar): the same edit, said of an animal (species).
const ANIMAL_WORDS = [[/\bthis person's\b/g, 'this animal\'s'], [/\bthe person's\b/g, 'the animal\'s'], [/\bsame person\b/g, 'same animal'], [/\ba different person\b/g, 'a different animal'], [/\bperson\b/g, 'animal'], [/; hands open and empty/g, ''], [/the face, eyes, nose, mouth, jaw, hair and hairline, apparent age, build and skin/g, 'the face, eyes, muzzle, coat, markings, apparent age, build and size'], [/Every garment, object and detail/g, 'Every marking, object and detail']];
export function lookEditPrompt(c, look, spec, note = null) {
  const t = personLookEdit(c, look, spec, note);
  return c.species ? ANIMAL_WORDS.reduce((s, [a, b]) => s.replace(a, b), t) : t;
}
function personLookEdit(c, look, spec, note) {
  const ch = Array.isArray(look.changes) ? look.changes : [];
  if (ch.length) {
    const was = lookStateLines(c, lookOf(c, 'base') || { key: 'base', depicts: {} }, spec); const now = lookStateLines(c, look, spec);
    const changed = now.filter((x) => !was.includes(x));
    const what = note || look.phrase || look.look_note || changed.join('; ');
    const keep = keepIdentity(ch);
    return [
      `Edit the supplied approved base board ${c.id} (image 1, layout char-board-5/v1). Image 1 is the source of this person's identity and of the board layout; this text describes only what changes. The output is the same board of the same person in another look.`,
      `Keep exactly as in the input: the five-view layout, panel sizes and gutters, every camera angle, crop and figure size, ${keep.join(', ')}, the light and the light-grey background; the same person, recognisably.`,
      `This look changes the person's ${changeWords(ch)}: ${end(what)}${changed.length ? ` New state: ${changed.join('; ')}.` : ''} Every garment, object and detail not named here stays exactly as in the base board.`,
      'P5 keeps its subject unless this change bares a permanent mark (scar, wound, tattoo) named above; then P5 shows that mark, and P4 shows it where it is on the body.',
      `Same single person, not a look-alike; hands open and empty; no other people; no printed text. AVOID: ${BOARD_AVOID}, a different person, a changed layout or number of views, any change not named above.`,
    ].join(' ');
  }
  const base = lookOf(c, 'base') || { key: 'base', depicts: {} };
  const was = lookStateLines(c, base, spec); const now = lookStateLines(c, look, spec);
  const changed = now.filter((x) => !was.includes(x));
  const what = note || look.look_note || look.phrase || changed.join('; ');
  return [
    `Edit the supplied approved base board ${c.id} (image 1, layout char-board-5/v1). Image 1 is the only source of this person's identity and of the board layout; this text describes only what changes. The output is the same board of the same person in a later look.`,
    'Keep exactly as in the input: the five-view layout, panel sizes and gutters, every camera angle, crop and figure size, the face, eyes, nose, mouth, jaw, hair and hairline, apparent age, build and skin, the light and the light-grey background.',
    `Change only this, the same way in all five views: ${end(what)} New state: ${(changed.length ? changed : now).join('; ')}. Every other garment, object and detail stays exactly as in the base board.`,
    'P5 keeps its subject unless this change bares a permanent mark (scar, wound, tattoo) named above; then P5 shows that mark, and P4 shows it where it is on the body.',
    `Same single person, not a look-alike; hands open and empty; no other people; no printed text. AVOID: ${BOARD_AVOID}, a different face, hair, age or body, a changed layout or number of views, any change not named above.`,
  ].join(' ');
}

const anchorList = (l) => (l.anchors || []).map((a) => `${a.id} (zone ${a.zone}${typeof a.level === 'number' ? `, level ${a.level}` : ''}${a.desc ? `: ${noDot(a.desc)}` : ''})`).join('; ');
// A state value is a string ('present', 'absent') or an object {present?, at?, state?}; only an object has
// `at`/`state` (a string's .at is String.prototype.at). `at` names a prop or anchor id; it is printed as words.
// P6b repair: an absent prop is written as the state of the place it leaves ("the ... pedestal stands empty",
// "nothing else in the glass case") with its bare noun, never its full description, so the model is not shown
// the object it must leave out. A canon inscription is not quoted in a wide view: the exact words stay in the
// spec and on the prop sheet.
const placeWords = (id) => `the ${String(id).replace(/^(PROP|LOC|CHAR)-/, '').toLowerCase().replace(/-/g, ' ')}`;
const noInscription = (s) => String(s).replace(/\s+(?:that\s+)?reads exactly:[\s\S]*$/, ' with its inscription (the exact words are on its prop sheet)');
const propSubject = (spec, id) => noDot((spec?.props || []).find((p) => p.id === id)?.subject || id);
const isAbsent = (v) => v === 'absent' || (v && typeof v === 'object' && v.present === false);
// One design source per object (P6b reference-inputs fix): a prop whose look comes from its own image is named
// by that image and placed, never described again in words; `imgOf(id)` returns {n, file} for such a prop, or
// {n, file, same: true} for an object an edit keeps exactly as its input image shows it.
// Owner rule 2026-11-27 (env-master/v2 prompts): the prompt starts with one line per input image, "@ID = name", and
// after it every person and object is called by its plain name; an object with its own image is never described
// again. An input marked `natural` is that case; other prompts keep numbered images.
const imgRef = (img) => (img?.natural ? 'its reference image' : `image ${img.n}`);
function stateLines(st, spec, imgOf = () => null) {
  return Object.entries(st?.depicts || {}).map(([id, v]) => {
    const subject = propSubject(spec, id);
    const o = v && typeof v === 'object' ? v : {};
    if (isAbsent(v)) {
      const noun = headNoun(subject); const on = subject.match(/\bstanding on (?:a|an|the) ([^,.;]+)/i);
      if (o.at) return `nothing else in ${placeWords(o.at)} (no ${noun})`;
      return on ? `the ${noDot(on[1])} stands empty, its top bare (no ${noun})` : `no ${noun}`;
    }
    const img = imgOf(id);
    if (img?.same) return `${placeWords(id)}: unchanged, exactly as in ${imgRef(img)}`;
    if (img?.natural) return `${placeWords(id)}${o.at ? `, at ${placeWords(o.at)}` : ''}${o.state ? `, ${o.state}` : ''}`;
    if (img) return `${placeWords(id)}: the exact ${placeWords(id).slice(4)} of ${imgRef(img)}${o.at ? `, at ${placeWords(o.at)}` : ''}${o.state ? `, ${o.state}` : ''}`;
    const state = o.state && !new RegExp(`\\b${reEsc(o.state)}\\b`, 'i').test(subject) ? `, ${o.state}` : '';
    return `${o.at ? `at ${placeWords(o.at)}: ` : ''}${noInscription(subject)}${state}`;
  });
}
// Frame geometry (P6b repair). Left/right in the topology text are as seen from the primary camera; the compass
// direction each view looks in comes from its camera text ("looking north"). Each view gets its own frame-left
// and frame-right, so the secondary view (looking the other way) is a second camera position, not a mirror.
const DIRS = ['north', 'east', 'south', 'west'];
const turn = (d, k) => DIRS[(DIRS.indexOf(d) + k + 8) % 4];
const facingOf = (v) => (String(v?.camera || '').match(/\blooking (north|south|east|west)\b/i) || [])[1]?.toLowerCase() || null;
const frameSide = (f, dir) => (dir === turn(f, 1) ? 'frame-right' : dir === turn(f, -1) ? 'frame-left' : dir === f ? 'far side' : 'near side');
function sideObjects(l) {
  const out = { left: [], right: [] };
  for (const m of String(l.views?.primary?.camera || '').matchAll(/\bthe ([a-z][a-z -]*?) on the (left|right)\b/gi)) out[m[2].toLowerCase()].push(m[1].toLowerCase());
  for (const m of String(l.plan || '').matchAll(/\bat the [a-z]+'s (left|right) side[^.]*?,\s*(?:a|an) ([a-z][a-z ]*?) on\b/gi)) out[m[1].toLowerCase()].push(m[2].toLowerCase());
  return out;
}
function frameGuide(l, which) {
  const pf = facingOf(l.views?.primary); const f = facingOf(l.views?.[which]);
  if (!pf || !f) return '';
  const sides = sideObjects(l); const comp = { left: turn(pf, -1), right: turn(pf, 1) };
  const items = ['left', 'right'].filter((s) => sides[s].length).map((s) => `the ${sides[s].join(' and the ')} (${comp[s]}) on the ${frameSide(f, comp[s])}`);
  const head = `FRAME GUIDE: the camera stands at the ${turn(f, 2)} end and looks ${f}; ${turn(f, -1)} is frame-left, ${turn(f, 1)} is frame-right${items.length ? `: ${items.join('; ')}` : ''}.`;
  if (which === 'primary') return `${head} Left and right in the topology text are as seen from this camera.`;
  return `${head} Left and right in the topology text are as seen from the primary camera (looking ${pf}); this camera looks ${f}, so ${f === turn(pf, 2) ? 'they are swapped' : 'they turn with it'}. This is a second real camera position${f === turn(pf, 2) ? ' at the other end of the place' : ''}, not the primary photograph mirrored or flipped.`;
}
// Which way fronts face: a fixture whose back touches the steps ("... with a bronze plaque on its front face, its
// back touching the riser ...") faces away from them, toward the primary camera. A statue standing on it faces
// the same way; its hands keep their compass sides in every view.
function orientation(l, st, spec, which, imgOf = () => null) {
  const pf = facingOf(l.views?.primary); const f = facingOf(l.views?.[which]);
  const m = String(l.plan || '').match(/(\w+) with an? ([a-z ]+?) on its front face, its back touching/i);
  if (!pf || !f || !m) return '';
  const front = turn(pf, 2); const obj = m[1].toLowerCase(); const mark = m[2].toLowerCase(); const seesFront = f === turn(front, 2);
  const out = [seesFront
    ? `The ${obj}'s front, with its ${mark}, faces ${front}, away from the steps and toward this camera.`
    : `The ${obj}'s front, with its ${mark}, faces ${front}, away from the steps and away from this camera: this view sees the plain back of the ${obj}; the ${mark} is on the far face and is not visible; never move it to the back.`];
  for (const [id, v] of Object.entries(st?.depicts || {})) {
    const s = propSubject(spec, id);
    if (isAbsent(v) || !/\b(statue|sculpture|bust|effigy)\b/i.test(s) || !new RegExp(`\\b${reEsc(obj)}\\b`, 'i').test(s)) continue;
    const img = imgOf(id);
    // With its own image the pose is the image's; the prompt gives only which compass side its own right and left
    // are on (so the second camera cannot mirror it), never what it holds.
    const pose = img
      ? ` Keep its pose exactly as in ${imgRef(img)}, never mirrored: its own right side is to the ${turn(front, 1)} (${frameSide(f, turn(front, 1))}), its own left side to the ${turn(front, -1)} (${frameSide(f, turn(front, -1))}).`
      : (() => {
        const hands = [...s.matchAll(/\b(?:holding|and) (?:a|an) ([a-z -]+?) (on|in) his (left|right) (arm|hand)\b/gi)].map((h) => {
          const dir = h[3].toLowerCase() === 'right' ? turn(front, 1) : turn(front, -1);
          return `the ${h[1]} ${h[2]} its ${h[3].toLowerCase()} ${h[4]}, on the ${dir} side (${frameSide(f, dir)})`;
        });
        return hands.length ? ` Same pose in both views: ${hands.join('; ')}.` : '';
      })();
    out.push(`The ${headNoun(s)} faces ${front} like the ${mark}: ${seesFront ? 'this view sees it from the front.' : 'this view sees it from behind; do not turn it toward this camera.'}${pose}`);
  }
  return out.join(' ');
}
// Sculpted human forms are not people: a state with a statue allows exactly its figures and no real person.
const HUMAN = /\b(man|woman|child|boy|girl|baby|infant|soldier|rider)\b/gi;
const NUM = ['no', 'one', 'two', 'three', 'four', 'five'];
function sculptureOf(st, spec, imgOf = () => null) {
  for (const [id, v] of Object.entries(st?.depicts || {})) {
    const s = propSubject(spec, id);
    if (isAbsent(v) || !/\b(statue|sculpture|bust|effigy)\b/i.test(s)) continue;
    const img = imgOf(id);
    if (img) return { noun: headNoun(s), text: `The ${headNoun(s)} is a sculpture, not people: its sculpted figures are exactly those of ${imgRef(img)}, all part of the one ${headNoun(s)}. No other ${headNoun(s)}, figure or person.` };
    const clause = noDot(s.split(/[,;.]/)[0]); const figs = clause.match(HUMAN) || [];
    const what = (clause.match(/\b(?:statue|sculpture|bust|effigy) of (.+)$/i) || [])[1] || clause;
    return { noun: headNoun(s), text: `The ${headNoun(s)} is a sculpture, not people: ${figs.length ? `exactly ${NUM[figs.length] || figs.length} sculpted human figure${figs.length > 1 ? 's' : ''}, ${figs.map((x) => `the ${x.toLowerCase()}`).join(' and ')}, ` : 'its figures, '}all bronze and cast as the one ${headNoun(s)}, exactly as its prop sheet shows: ${what}. No other statue, figure or person.` };
  }
  return null;
}
const sculptureAvoid = (sc) => (sc ? ENV_AVOID.replace('people, human figures, silhouettes, faces', `real people, actors, a crowd, any living person, any human figure that is not part of the one ${sc.noun}, a second ${sc.noun}`) : ENV_AVOID);
// Text on an environment view: only the canon inscriptions of the props shown, small, never enlarged or mirrored.
function textRule(l, st, spec, which, lead = 'From this camera') {
  const names = [...new Set(Object.entries(st?.depicts || {}).filter(([, v]) => !isAbsent(v)).flatMap(([id]) => [...propSubject(spec, id).matchAll(/(\w+)\s+(?:that\s+)?reads exactly/gi)].map((m) => m[1].toLowerCase())))];
  if (!names.length) return 'No printed text.';
  const pf = facingOf(l.views?.primary); const f = facingOf(l.views?.[which]);
  const back = pf && f && f === turn(pf, 2) ? ` ${lead} the ${names.join(' and the ')} ${names.length > 1 ? 'are' : 'is'} seen from behind and need not be readable.` : '';
  return `TEXT: only the canon inscription${names.length > 1 ? 's' : ''} of the ${names.join(' and the ')} may appear, small and true to scale; at this distance ${names.length > 1 ? 'they' : 'it'} need not be legible; never enlarged, never mirrored.${back} No other lettering: no signs, labels, captions, panel or view titles.`;
}
const baseState = (l) => (l.states || []).find((s) => s.key === 'base');

// ---- Reference inputs (P6b reference-inputs fix, 2026-11-27) ----------------------------------------------------
// Which images a board prompt needs comes from references.json only, never from file names or prose:
// - a prop shown present in a state takes its look from its own image when its reference_class is
//   reference_required (the Resolver's default when the class is missing); text_eligible / optional props are
//   designed by their text;
// - a look edit needs the approved base board of its character; a chained location view needs the approved view it
//   is made from.
// An image named in a prompt is only an instruction to the operator: the header lists every image to upload, in
// order (required first, optional last, so the numbers in the prompt stay right when an optional one is left out).
const propOf = (spec, id) => (spec?.props || []).find((p) => p.id === id);
export const propImageClass = (spec, id) => { const p = propOf(spec, id); return p ? (p.reference_class ?? 'reference_required') : null; };
export function stateImageProps(st, spec) {
  return Object.entries(st?.depicts || {}).filter(([id, v]) => !isAbsent(v) && propImageClass(spec, id) === 'reference_required').map(([id]) => id);
}
const numbered = (ids, first = 1) => ids.map((id, k) => ({ n: first + k, id }));
const finder = (list) => (id) => list.find((i) => i.id === id) || null;
const wordsOf = (ids) => ids.map((id) => placeWords(id)).join(' and ');
const imageList = (imgs) => imgs.map((i) => `${imgRef(i)} = ${placeWords(i.id)}`).join('; ');
const designOnly = (imgs) => (imgs.length ? `REFERENCE IMAGES (each sets only the look of its object and is its only design source; take nothing else from it: no studio background or light, no sheet layout, close-up panels, labels or scale line, and not its size on the sheet): ${imageList(imgs)}.` : '');
const precedence = (imgs) => (imgs.length ? '; where an object has a reference image, that image sets its look and this text sets only its place, size and facing' : '');
const trueSize = (imgs) => (imgs.length ? ' Every object from a reference image appears at its true real-world size in this place, never at the size it has on its sheet.' : '');
// A delta that repeats the design words of an object that has its own image makes two design sources: warn.
const wordList = (s) => String(s ?? '').toLowerCase().match(/[a-z0-9][a-z0-9'-]*/g) || [];
export function designEcho(text, design, n = 5) {
  const d = new Set(); const w = wordList(design);
  for (let i = 0; i + n <= w.length; i++) d.add(w.slice(i, i + n).join(' '));
  const t = wordList(text);
  for (let i = 0; i + n <= t.length; i++) { const g = t.slice(i, i + n).join(' '); if (d.has(g)) return g; }
  return null;
}
function deltaEchoes(l, st, spec) {
  if (!st?.delta) return [];
  return stateImageProps(st, spec).map((id) => [id, designEcho(st.delta, propOf(spec, id)?.subject)]).filter(([, g]) => g)
    .map(([id, g]) => `references.json ${l.id} state "${st.key}" delta repeats the look of ${id} ("${g}"): its image decides its look; write only place, size, facing and state in delta`);
}

// The master environment photograph: the primary view of the base state, from the locked topology.
// A location rebuilt from its old four-camera sheet (references.json locations[].board.source_sheet, full-film
// rollout 2026-11-27): the old sheet is image 1 and the design source of the place; the prompt sets only the camera.
const SHEET_SOURCE = (n, panel) => `DESIGN SOURCE: image ${n} is the existing location sheet of this very place (several camera panels with captions). It sets the architecture, materials, colours, every door, window and fixed object and where each one is; build this view of that same place from its ${panel} panel; take nothing of its grid, panel borders, captions, labels or sheet layout.`;
export function envPrimaryPrompt(l, spec, imgs = numbered(stateImageProps(baseState(l), spec)), { space = null, sheetN = 1 } = {}) {
  const v = l.views?.primary || {}; const base = baseState(l); const imgOf = finder(imgs);
  const st = stateLines(base, spec, imgOf);
  return [
    `${space ? LOC_HEAD.replace('location reference sheet', 'location reference photograph').replace(' with a normal lens at eye level', ' at eye level') : LOC_HEAD.replace('location reference sheet', 'location reference photograph')} ONE photograph, landscape 16:9: the PRIMARY view of ${l.id}. Camera: ${end(v.camera || '')}${space && layoutView(l.layout, 'primary') ? ` Lens: a ${fovMm(layoutView(l.layout, 'primary').fov)} mm lens on full frame, about ${Math.round(layoutView(l.layout, 'primary').fov)} degrees across, level, 1.5 m above the floor.` : ''}`,
    space ? SPACE_SOURCE(space) : '',
    l.board?.source_sheet ? SHEET_SOURCE(sheetN, 'ESTABLISHING') : '',
    designOnly(imgs),
    space ? framed(l, 'primary') : '',
    `THE PLACE: ${end(l.place || '')} LOCKED TOPOLOGY (every later view and state keeps it exactly${precedence(imgs)}): ${end(l.plan || '')}`,
    `ANCHORS (fixed places; this view shows ${(v.visible_anchors || []).join(', ')}): ${anchorList(l)}. LIGHT: ${end(l.light || '')}`,
    [frameGuide(l, 'primary'), orientation(l, base, spec, 'primary', imgOf)].filter(Boolean).join(' '),
    `${st.length ? `Base state, scenery only: ${st.join('; ')}.${trueSize(imgs)} ` : ''}Keep the floor of the zones where people will stand clear. No people anywhere. One photograph, not a sheet or a grid. ${textRule(l, base, spec, 'primary')} AVOID: ${ENV_AVOID}.`,
  ].filter(Boolean).join(' ');
}
// Space first (space3d v1, src/space3d.mjs): the 3D overview of the empty place, made before any camera view. A real
// built set with its two near walls removed, photographed from a crane above the south-west corner: the floor plan in
// one picture, with every landmark where layout puts it. Image 1 of the primary view; the secondary sees the far side
// from it. The compass words come from the numbers (cellWords), never from the camera of a view.
const SPACE_SOURCE = (n) => `SPACE SOURCE: image ${n} is the approved 3D cut-away model of this very place, empty, seen from high above its south side, with the compass letters N, S, W, E printed around it (north at the top of that image). It is the one source of the architecture and of where every door, window and fixed object stands and how far apart they are; build this camera view of that same space, reading every direction from its compass letters. Take nothing of its high camera, its cut-away walls, its missing ceiling, its white background or its letters.`;
export function envSpacePrompt(l, spec, imgs = []) {
  const size = spaceSize(l); const base = baseState(l); const imgOf = finder(imgs);
  const st = stateLines(base, spec, imgOf); const outdoor = !!l.layout?.outdoor;
  const marks = [...(l.layout?.landmarks || []), ...fixtureMarks(l, base)].map((m) => `${noDot(m.what)}${m.where ? ` (${noDot(m.where)})` : ''}: ${cellWords(size, m.at)}`);
  const zones = (l.anchors || []).filter((a) => Array.isArray(a.at)).map((a) => `${noDot(a.desc || a.id.replace(/-/g, ' '))}: ${cellWords(size, a.at)}`);
  return [
    // Owner 2026-12-18 (sample: a dollhouse cut-away of the room on white with N/S/E/W around it): the overview is a
    // highly detailed 3D cut-away model seen from above the south side, square to the room, with the four compass
    // letters, so every camera view can be read from it by direction ("looking north" = toward the N side).
    `Highly detailed photorealistic 3D cut-away model of ${outdoor ? 'this whole outdoor area, built as one block of ground' : 'this whole room, built like a full-size film set'}, isolated on a plain white background, seen from high above its south side, square to the room, looking north and down at about 50 degrees, with a moderate lens and no fisheye. ${outdoor ? 'The whole area and its edges are in frame, its ground cut off cleanly at the edges.' : 'The north wall runs straight across the back of the picture, the west wall along the left side and the east wall along the right side, each at full height with its top edge cut clean; the south wall in front is cut down to about knee height (its doors and windows still visible in that low wall) and there is no ceiling, so the whole floor and everything on it is visible.'} Every object at true scale and in its real place, real materials, warm even light. ONE image, landscape 16:9; the model fills the frame with a white margin around it.`,
    `COMPASS (the only text in the image): large plain letters on the white background outside the model, "N" centred above the north wall, "S" centred below the south wall, "W" left of the west wall, "E" right of the east wall, and a small compass rose with N at the top in the top-right corner.`,
    designOnly(imgs),
    `THE PLACE: ${end(l.place || '')} SIZE: about ${size.width} m from west to east and ${size.depth} m from south to north; keep these proportions. PLAN: ${end(l.plan || '')}`,
    `WHERE EVERYTHING STANDS (x from the west side, y from the south side; keep every one of these places, distances and sizes): ${marks.join('; ')}.${zones.length ? ` Open floor kept clear where people will stand: ${zones.join('; ')}.` : ''}`,
    `${st.length ? `Base state, scenery only: ${st.join('; ')}.${trueSize(imgs)} ` : ''}LIGHT: ${end(l.light || '')} Real materials with their wear, true colour, even exposure so every corner is readable.`,
    `Each landmark appears exactly once. No people, no figures; no text other than the four compass letters; no arrows, measurements, grid or floor-plan lines; not a flat drawing, a diagram or a sketch. AVOID: ${LOC_AVOID.replace('a floor plan, ', '').replace('plastic or CGI surfaces, ', 'plastic or toy-like surfaces, ').replace('extra text beyond the requested labels', 'any text beyond the four compass letters')}.`,
  ].filter(Boolean).join(' ');
}
// The second view is made FROM the approved primary view, never as a new place; image 1 carries every object.
// Space first with a camera plan (PAM 2026-12-20, LAST ORBIT test): an image-to-image edit of the primary view kept
// its composition and came back MIRRORED (the window still in front, hatch and bench swapped), and every camera view
// that took its look from it came out flipped. Like the camera views (envCameraPrompt v2), the 3D model and the
// camera plan now come first and decide the camera; the primary view comes last and decides only the look.
export function envSecondaryPrompt(l, spec, { space = null, plan = null, primary = null } = {}) {
  const v = l.views?.secondary || {}; const base = baseState(l);
  const same = finder(stateImageProps(base, spec).map((id) => ({ n: 1, id, same: true })));
  const lv = space && plan && primary ? layoutView(l.layout, 'secondary') : null; const size = spaceSize(l);
  if (lv && size) {
    const cam = l.layout.cameras.secondary; const letters = compassOf(lv.axis).split('-').map((x) => x[0].toUpperCase()).join('');
    return [
      `The SECONDARY view of ${l.id}: a new photograph of the place shown in image ${primary}, empty, from its second camera. ${LOC_HEAD.replace('location reference sheet', 'location photograph').replace(' with a normal lens at eye level', ' at eye level')}`,
      `INPUTS: image ${space} is the 3D cut-away model of ${l.id} (WHERE everything stands and how far apart), seen from above its south side with the compass letters N, S, W, E around it (north at the top of image ${space}). Image ${plan} is the camera plan, a flat diagram of this place from straight above: north at the top (N), walls as dark lines, grey dots for the fixed objects, the red dot is this camera and the red wedge is what its lens sees. Images ${space} and ${plan} decide the camera spot, its direction and what is on the left and on the right of the frame. Image ${primary} is the approved PRIMARY view of ${l.id}: it decides ONLY the look (architecture details, materials, colours, light, every object's design), never the composition; this camera stands at another place and looks another way, so never repeat or mirror its framing. Take nothing of the model's cut-away walls, its white background or its letters, and nothing at all of image ${plan} in the picture.`,
      `CAMERA: standing in ${cellWords(size, cam.at)}, 1.5 m above the floor, looking ${compassOf(lv.axis)} (toward the ${letters} side of image ${space}), level, with a ${fovMm(lv.fov)} mm lens (full frame; about ${Math.round(lv.fov)} degrees across)${v.camera ? ` (${noDot(String(v.camera).split(/[:;]/)[0])})` : ''}. Put yourself inside the model of image ${space} at the red dot of image ${plan}, face along the red wedge, and photograph what is in front of you. ONE photograph, landscape 16:9.`,
      framed(l, 'secondary') || 'No landmark of the place is in this frame: only the wall or floor in front of the camera.',
      `Keep the locked topology (its left and right are as seen from the primary camera, which looks north; this camera's left and right come only from images ${space} and ${plan} and the list above): ${end(l.plan || '')} The same position, size and design of every door, window, fixed object and landmark, the same distances between them, the same materials, time of day, light and weather as image ${primary}.`,
      `Do not mirror or flip any input, do not add or move any landmark. No people. ${textRule(l, base, spec, 'secondary')} AVOID: ${ENV_AVOID}.`,
    ].filter(Boolean).join(' ');
  }
  return [
    `Image-to-image from the supplied approved PRIMARY view of ${l.id} (image 1). Make the SECONDARY view of the very same place at the same moment: camera ${noDot(v.camera)}; this view must show ${(v.visible_anchors || []).join(', ')}.`,
    l.board?.source_sheet ? `Image 2 is the existing location sheet of this place: its REVERSE panel shows what this side of the place looks like; take only that, never its camera, grid, captions or labels, and where it differs from image 1, image 1 wins.` : '',
    space ? `Image ${space} is the 3D cut-away model of this whole place (empty, seen from high above its south side, compass letters N, S, W, E around it, north at the top): use it for every part of the place this camera sees that image 1 does not show, reading directions from its letters; never its high camera, its cut-away walls, its white background or its letters. Where image 1 shows a thing, image 1 wins.` : '',
    space ? framed(l, 'secondary') : '',
    `Keep the locked topology exactly as in the input: ${end(l.plan || '')} Anchors: ${anchorList(l)}. The same number of steps, the same position, size and design of every door, pedestal, case, rail, scaffold and landmark, the same distances between them, the same materials, time of day, light and weather.`,
    [frameGuide(l, 'secondary'), orientation(l, base, spec, 'secondary', same)].filter(Boolean).join(' '),
    `Do not rebuild the place from scratch, do not mirror the input, do not add or move any landmark. One photograph, landscape 16:9. No people. ${textRule(l, base, spec, 'secondary')} AVOID: ${ENV_AVOID}.`,
  ].filter(Boolean).join(' ');
}
// A location state: edit BOTH views of the approved base board, the same change at the same place. Image 1 (the base
// view of the same camera) is the only image that sets the layout; the images of the added props set only their
// look; the approved primary state view (secondary only, optional, last) sets only how the added objects look.
export function stateEditInputs(l, st, spec) {
  const base = baseState(l)?.depicts || {};
  const added = Object.entries(st?.depicts || {}).filter(([id, v]) => !isAbsent(v) && (!(id in base) || isAbsent(base[id]))).map(([id]) => id);
  const same = Object.entries(st?.depicts || {}).filter(([id, v]) => !isAbsent(v) && id in base && JSON.stringify(base[id]) === JSON.stringify(v)).map(([id]) => id);
  return { added, same, design: added.filter((id) => propImageClass(spec, id) === 'reference_required') };
}
export function envStateEditPrompts(l, st, spec) {
  const { added, same, design } = stateEditInputs(l, st, spec);
  const props = numbered(design, 2);
  const objs = added.length ? wordsOf(added) : 'the new objects';
  const one = (view) => {
    const imgOf = (id) => props.find((p) => p.id === id) || (same.includes(id) ? { n: 1, same: true } : null);
    const now = stateLines(st, spec, imgOf); const sc = sculptureOf(st, spec, imgOf);
    const opt = view === 'secondary' ? { n: props.length + 2 } : null;
    const inputs = `INPUTS: image 1 is the only image that sets the camera, framing, layout and every object's place.${props.length ? ` ${props.map((p) => `Image ${p.n} sets only the look of ${placeWords(p.id)}`).join('; ')}; take nothing else from ${props.length > 1 ? 'them' : 'it'} (no background, studio light, sheet layout, scale line or label).` : ''}${opt ? ` Image ${opt.n}, the approved primary view of this state, sets only how ${objs} look and their state, never the camera, framing or left and right.` : ''}`;
    return [
      `Edit the supplied approved ${view} view of the base board ${l.id} (image 1). ${inputs} Keep the camera, architecture, materials, every object's place and the light exactly as they are. Change only this: ${end(st.delta || now.join('; '))}${now.length ? ` This state shows: ${now.join('; ')}.` : ''}${trueSize(props)}`,
      [sc?.text, frameGuide(l, view), orientation(l, st, spec, view, imgOf)].filter(Boolean).join(' '),
      `Show it at true scale, in the same light and at the same place as in the other view. ${sc ? 'No real people, actors or crowd.' : 'No people.'} ${textRule(l, st, spec, view)} AVOID: ${sculptureAvoid(sc)}, any other change to the place.`,
    ].filter(Boolean).join(' ');
  };
  return { primary: one('primary'), secondary: one('secondary') };
}

// One-pass environment board (references.json locations[].board.generation "one-pass"): the whole env-board-2/v1
// board of one state in one generation, both views stacked, every reference_required prop from its own image.
// Same layout as the joined board (primary on top, secondary below); only the way it is made changes.
const BOARD_ENV_LAYOUT = (l) => `ONE image made in one pass: two photographs of ${l.id} at the same moment, stacked one above the other: TOP = the PRIMARY view, BOTTOM = the SECONDARY view. Each photograph is landscape 16:9 and spans the full width of the image; one thin plain white horizontal gap separates them; nothing else (no border, caption, label, title or extra panel). Canvas: portrait, about 7:8 (1920x2190); if the tool offers only fixed ratios, take the closest (4:5 or 1:1).`;
const BOARD_ENV_AVOID = (sc) => sculptureAvoid(sc).replace('a grid, panels or a contact sheet', 'a grid, more than two photographs, side-by-side photographs or a contact sheet');
export function envBoardPrompt(l, st, spec, imgs = numbered(stateImageProps(st, spec))) {
  const imgOf = finder(imgs); const pv = l.views?.primary || {}; const sv = l.views?.secondary || {};
  const now = stateLines(st, spec, imgOf); const sc = sculptureOf(st, spec, imgOf);
  const placement = st?.key !== 'base' && st?.delta ? ` PLACEMENT AND STATE: ${end(st.delta)}` : '';
  return [
    `${LOC_HEAD.replace('location reference sheet', 'location reference board')} ${BOARD_ENV_LAYOUT(l)}`,
    designOnly(imgs),
    `THE PLACE: ${end(l.place || '')} LOCKED TOPOLOGY (both photographs keep it exactly${precedence(imgs)}): ${end(l.plan || '')}`,
    `ANCHORS (fixed places): ${anchorList(l)}. LIGHT: ${end(l.light || '')}`,
    now.length ? `IN THIS STATE: ${now.join('; ')}.${placement}${trueSize(imgs)}` : placement.trim(),
    sc?.text,
    `TOP PHOTOGRAPH, PRIMARY VIEW: camera ${noDot(pv.camera)}; it shows ${(pv.visible_anchors || []).join(', ')}. ${[frameGuide(l, 'primary'), orientation(l, st, spec, 'primary', imgOf)].filter(Boolean).join(' ')}`,
    `BOTTOM PHOTOGRAPH, SECONDARY VIEW: camera ${noDot(sv.camera)}; it shows ${(sv.visible_anchors || []).join(', ')}. ${[frameGuide(l, 'secondary'), orientation(l, st, spec, 'secondary', imgOf)].filter(Boolean).join(' ')}`,
    `BOTH PHOTOGRAPHS: the very same place, objects, materials, time of day, light and weather; every landmark and object appears once in each photograph, at its one place; the bottom photograph is a second real camera position, never the top one mirrored, flipped or repeated. Keep the floor of the zones where people will stand clear. ${sc ? 'No real people, actors or crowd.' : 'No people anywhere.'} ${textRule(l, st, spec, 'secondary', 'In the bottom photograph')} AVOID: ${BOARD_ENV_AVOID(sc)}.`,
  ].filter(Boolean).join(' ');
}
// One-pass board rebuilt from the old four-camera sheet (board.generation "one-pass" + board.source_sheet, Owner
// 2026-11-27): image 1 is the old sheet and the only design source of the place; the prompt sets only the board
// layout, the two cameras, the places that must be visible and the spatial rules. It never redesigns the place.
// The sheet prompt has no topology text: the frame guide keeps its compass sides, not its reference to that text.
const sheetFrame = (l, which) => frameGuide(l, which).replace(/ Left and right in the topology text [^.]*\./, '');
const anchorWords = (l, ids) => (ids || []).map((id) => noDot((l.anchors || []).find((a) => a.id === id)?.desc || id)).join('; ');
export function envBoardSheetPrompt(l, st, spec, imgs = []) {
  const imgOf = finder(imgs); const pv = l.views?.primary || {}; const sv = l.views?.secondary || {};
  const now = stateLines(st, spec, imgOf); const sc = sculptureOf(st, spec, imgOf);
  const placement = st?.key !== 'base' && st?.delta ? ` PLACEMENT AND STATE: ${end(st.delta)}` : '';
  return [
    `${LOC_HEAD.replace('location reference sheet', 'location reference board')} ${BOARD_ENV_LAYOUT(l)}`,
    'DESIGN SOURCE: image 1 is the existing location sheet of this very place (several camera panels with captions). It alone sets the architecture, materials, colours, light, every door, window and fixed object and where each one is. Make both photographs of that same place; take nothing of its grid, panel borders, captions, labels or sheet layout.',
    designOnly(imgs),
    now.length ? `IN THIS STATE: ${now.join('; ')}.${placement}${trueSize(imgs)}` : placement.trim(),
    sc?.text,
    `TOP PHOTOGRAPH, PRIMARY VIEW (the sheet's ESTABLISHING panel): camera ${noDot(pv.camera)}; the places people stand that it must show: ${anchorWords(l, pv.visible_anchors)}. ${[sheetFrame(l, 'primary'), orientation(l, st, spec, 'primary', imgOf)].filter(Boolean).join(' ')}`,
    `BOTTOM PHOTOGRAPH, SECONDARY VIEW (the sheet's REVERSE panel): camera ${noDot(sv.camera)}; the places people stand that it must show: ${anchorWords(l, sv.visible_anchors)}. ${[sheetFrame(l, 'secondary'), orientation(l, st, spec, 'secondary', imgOf)].filter(Boolean).join(' ')}`,
    `BOTH PHOTOGRAPHS: the very same place as image 1 at the same moment; every door, window and fixed object appears once in each photograph, at its one place in image 1; never mirror or flip the place and never swap the positions of objects; the bottom photograph is a second real camera position, never the top one mirrored, flipped or repeated. Keep the floor of the zones where people will stand clear. ${sc ? 'No real people, actors or crowd.' : 'No people anywhere.'} ${textRule(l, st, spec, 'secondary', 'In the bottom photograph')} AVOID: ${BOARD_ENV_AVOID(sc)}.`,
  ].map((x) => (x || '').trim()).filter(Boolean).join(' ');
}
// A one-pass state made by editing the approved board of another state (references.json states[].edit_of, full-film
// rollout 2026-11-27): image 1 is that board and sets everything; the prompt says only what changes.
export function envBoardEditPrompt(l, st, from) {
  return [
    `Edit the supplied approved location board ${lookImageId(l.id, from)} (image 1): two photographs of ${l.id} stacked one above the other (TOP = the primary view, BOTTOM = the secondary view), one thin plain white gap between them. Keep both cameras, the framing, the canvas, the gap, the architecture, materials, light and every object exactly as they are, at the same place and size in both photographs.`,
    `Change only this, the same change in both photographs where that spot is visible, at true scale and in the same light: ${end(st.delta || '')}`,
    `No people. No new lettering, captions, labels or titles. AVOID: ${BOARD_ENV_AVOID(null)}, any other change to the place.`,
  ].join(' ');
}
export const ENV_GENERATIONS = ['chain', 'one-pass'];
const envGeneration = (l) => l.board?.generation || 'chain';

// ---- Environment board master template V2.0 (GEPA Studio, Owner 2026-11-27) --------------------------------------
// Opt-in per location: references.json locations[].board.template "env-master/v2" (layout env-board-2/v1, generation
// "one-pass"). Any film can choose it; nothing else changes without it. ONE landscape 16:9 image: two full-width
// panoramic panels stacked (TOP = camera view A = views.primary, BOTTOM = camera view B = views.secondary), one thin
// white divider. The fixed sentences are the Owner's template; each {{field}} is filled from references.json and the
// film; a field with no data is left out with its heading, never printed empty. One design source per object:
// image 1 (old sheet, or the approved board of another state) sets the place; a prop image sets only that prop.
//   {{LOCATION_NAME}} name | {{ERA_AND_SETTING}} spec.setting? | {{REFERENCE_IMAGE_RULES}} inputs in upload order |
//   {{LOCATION_IDENTITY}} place + light (text-designed place only) | {{SPATIAL_TOPOLOGY}} plan + anchors, or image 1 |
//   {{ENVIRONMENT_STATE}} depicts + delta | {{PRIMARY_CAMERA}} / {{SECONDARY_CAMERA}} views + frame guide + facing |
//   {{CROSS_VIEW_CONSTRAINTS}} canon inscriptions + image 1 places | {{VISUAL_STYLE}} film.json style_line
export const ENV_TEMPLATES = ['env-master/v2'];
const envTemplate = (l) => l.board?.template || null;
const V2_LAYOUT = 'STRICT OUTPUT LAYOUT: The complete output must be a single LANDSCAPE 16:9 image. Divide the canvas into EXACTLY TWO equally sized horizontal panoramic panels, stacked vertically. TOP PANEL: camera view A. BOTTOM PANEL: camera view B. Each panel fills the entire canvas width. Each panel occupies approximately half the canvas height. Separate the panels with one thin, clean white horizontal divider. No side margins, no unused canvas space. No third panel, inset, collage, or alternative layout. No panel titles, labels, captions, or watermarks. The two panels must show the SAME physical location from two different camera positions. This is one unified environment reference board, not two separate places.';
const V2_REF = 'Reference images define the appearance of their assigned subjects only. Preserve the approved architecture, object designs, materials, colors and distinctive visual features. Do not copy reference-sheet panel arrangements, labels, studio backgrounds, or presentation layouts. Do not redesign any object whose appearance is already established by a reference image.';
const V2_TOPO = 'Every fixed landmark must occupy one consistent physical position across both panels. Preserve the correct relative distances, scale, orientation, and connections between architectural elements.';
const V2_STATE = 'Include only the objects and states required for this reference board.';
const V2_STATE_IMG = 'For every reference-backed object, use its exact approved visual design. Adjust only its placement, real-world scale, orientation, or explicitly required state.';
const V2_A = 'Show the scene from the specified camera position, with natural perspective and readable spatial relationships.';
const V2_B = 'Show the EXACT SAME physical environment from the second specified camera position. Preserve all permanent landmarks and their real positions. Do not horizontally mirror, rotate, relocate, duplicate, or redesign the environment to produce this view.';
const V2_CROSS = 'Both panels must preserve: the same location identity; the same architectural design; the same fixed-object positions; the same object designs and states; consistent environmental conditions unless otherwise specified. Camera perspective may change. Physical geography must not.';
const V2_STYLE = 'Photorealistic live-action film environment. Physically believable architecture, lighting, materials, perspective, spatial depth and natural imperfections.';
const V2_FINAL = 'FINAL LAYOUT ENFORCEMENT: One 16:9 landscape image. Exactly TWO full-width horizontal panoramic panels. TOP = view A. BOTTOM = view B. Equal panel heights. One thin white horizontal divider. No wide side margins. No third panel. No collage. No embedded labels. Preserve one coherent physical location across both views.';
const v2Section = (head, ...parts) => { const body = parts.map((x) => String(x || '').trim()).filter(Boolean).join(' '); return body ? `${head}: ${body}` : ''; };
// The places people stand, in words (desc), never the anchor ids.
const anchorPlaces = (l, ids) => (ids || []).map((id) => noDot((l.anchors || []).find((a) => a.id === id)?.desc || String(id).replace(/-/g, ' ')));
// Props a state shows that the board of the state it edits (edit_of) does not show: they need their own image.
function editAdds(l, st, spec) {
  const prev = (l.states || []).find((s) => s.key === st.edit_of)?.depicts || {};
  const shown = (id) => id in prev && !isAbsent(prev[id]);
  return { prev, shown, design: Object.entries(st.depicts || {}).filter(([id, v]) => !isAbsent(v) && !shown(id) && propImageClass(spec, id) === 'reference_required').map(([id]) => id) };
}
// ---- Spatial lock (Owner 2026-11-27, V2.0 follow-up): ONE ground plan that both panels use ----------------------
// references.json locations[].layout (optional; read only by the env-master/v2 prompt):
//   { landmarks: [{ id, what, where, at: [x, y] }], cameras: { primary: { at, look, fov? }, secondary: { at, look, fov? } } }
// x grows to the east, y to the north (metres). `what` + `where` are the words of the ground plan (from the spec's
// plan); `at` is only for the geometry. Each camera stands at `at` and looks at `look` (fov in degrees, default 100:
// a wide panoramic panel). From the numbers the code says, for each panel, which landmarks are in frame from left to
// right and how far, which are out of frame, and which both panels share. Nothing is guessed from prose; a change of
// camera moves only the camera, never a landmark.
export const LAYOUT_FOV = 100;
const DEG = 180 / Math.PI;
const isPt = (p) => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === 'number' && Number.isFinite(n));
const bearingOf = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * DEG;
const wrapDeg = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
// extra: fixed props the state shows (fixtureMarks), placed like landmarks.
export function layoutView(layout, which, extra = []) {
  const cam = layout?.cameras?.[which];
  if (!cam || !isPt(cam.at) || !isPt(cam.look)) return null;
  const fov = cam.fov ?? LAYOUT_FOV; const axis = bearingOf(cam.at, cam.look);
  // `short` (optional) names the landmark in the panel lists; the ground plan gives its full words once.
  // A long landmark (span) is in the panel when part of it is (space3d.mjs markView).
  const pts = [...(layout.landmarks || []), ...extra].map((m) => ({ id: m.id, what: noDot(m.short || m.what), ...markView(cam.at, axis, fov, m) }));
  // A landmark within a metre of the camera is where the camera stands, not a thing in the picture.
  const inFrame = pts.filter((q) => q.seen).sort((a, b) => a.rel - b.rel);
  const far = Math.max(...inFrame.map((q) => q.d), 1e-9);
  const side = (r) => (r < -fov / 6 ? 'left' : r > fov / 6 ? 'right' : 'centre');
  const depth = (d) => (d <= far / 3 ? 'foreground' : d >= (far * 2) / 3 ? 'background' : 'middle distance');
  return {
    fov, axis,
    in: inFrame.map((q) => ({ id: q.id, what: q.what, side: side(q.rel), depth: depth(q.d), rel: Math.round(q.rel) })),
    out: pts.filter((q) => !q.seen).map((q) => ({ id: q.id, what: q.what, where: q.d < 1 ? 'at the camera position' : Math.abs(q.rel) > 100 ? 'behind the camera' : `just out of frame on the ${q.rel < 0 ? 'left' : 'right'}` })),
  };
}
export function layoutShared(layout, extra = []) {
  const a = layoutView(layout, 'primary', extra); const b = layoutView(layout, 'secondary', extra);
  if (!a || !b) return [];
  const inB = new Set(b.in.map((x) => x.id));
  return a.in.filter((x) => inB.has(x.id)).map((x) => x.what);
}
// Control data only (never in the prompt): a layout whose two panels share no landmark is hard to keep in sync.
export function layoutWarnings(l) {
  if (!l.layout) return [];
  const w = [];
  for (const v of ['primary', 'secondary']) if (!layoutView(l.layout, v)) w.push(`references.json ${l.id} layout.cameras.${v}: {at: [x, y], look: [x, y], fov?} is missing`);
  if (!w.length && !layoutShared(l.layout).length) w.push(`references.json ${l.id} layout: the two cameras share no landmark; choose cameras that both see at least one fixed landmark`);
  return w;
}
// A fixed prop the state shows (states[].depicts present) with a point in ground.fixtures joins the ground plan and
// the panel lists like a landmark, placed in words by its nearest landmark; without this the plan named every
// landmark but not the prop, and the image model put the prop where the plan had room (the oak bench became the
// work table, 2026-11-29). A fixture at a landmark's own point is that landmark. A state without the prop leaves it out.
function fixtureMarks(l, st) {
  const fx = l.ground?.fixtures || {}; const lms = (l.layout?.landmarks || []).filter((m) => isPt(m.at));
  return Object.entries(st?.depicts || {}).filter(([id, v]) => !isAbsent(v) && isPt(fx[id])).flatMap(([id]) => {
    const at = fx[id]; const near = lms.map((m) => ({ m, d: Math.hypot(m.at[0] - at[0], m.at[1] - at[1]) })).sort((a, b) => a.d - b.d)[0];
    if (near && near.d < 0.25) return [];
    return [{ id, what: placeWords(id), where: near ? `by ${noDot(near.m.short || near.m.what)} (${noDot(near.m.where)})` : '', at }];
  });
}
const groundPlan = (l, extra = []) => `One ground plan for both panels: ${[...(l.layout.landmarks || []), ...extra].map((m) => `${noDot(m.what)}${m.where ? `: ${noDot(m.where)}` : ''}`).join('; ')}.`;
function framed(l, which, extra = []) {
  const v = layoutView(l.layout, which, extra); if (!v) return '';
  return [v.in.length ? `In this panel, from left to right: ${v.in.map((x) => `${x.what} (${x.side}, ${x.depth})`).join('; ')}.` : '',
    v.out.length ? `Not in this panel: ${v.out.map((x) => `${x.what} (${x.where})`).join('; ')}.` : ''].filter(Boolean).join(' ');
}
// With a ground plan the panel list says what is where; the camera text keeps only where it stands and looks
// (the part before its colon), so nothing is said twice.
const cameraWords = (v, lock) => end(lock ? String(v.camera || '').split(':')[0] : v.camera || '');
const LOCK = 'Between the panels only the camera position and direction change: no landmark is added, removed, moved, turned or redesigned, and each appears at most once in a panel.';

// imgs: the prop inputs [{n, id}] in upload order. sheet: image 1 is the old sheet of this place (Case A).
// from: image 1 is the approved board of state `from` of this place (Case D). Neither: the text designs the place (Case B).
// layout (spatial lock, above): the ground plan replaces the plan text and the frame guide; Case D keeps the cameras and
// places of image 1 (an approved two-view board) and does not use it.
export function envBoardV2Prompt(l, st, spec, { imgs = [], sheet = false, from = null, setting = null, visualStyle = null } = {}) {
  const pv = l.views?.primary || {}; const sv = l.views?.secondary || {}; const byImage = !!(sheet || from);
  const lock = !from && layoutView(l.layout, 'primary') && layoutView(l.layout, 'secondary') ? l.layout : null;
  const marks = lock ? fixtureMarks(l, st) : [];
  const ed = from ? editAdds(l, { ...st, edit_of: from }, spec) : null;
  const imgOf = (id) => (imgs.find((i) => i.id === id) ? { ...imgs.find((i) => i.id === id), natural: true } : null) || (ed?.shown(id) ? (JSON.stringify(ed.prev[id]) === JSON.stringify(st.depicts?.[id]) ? { n: 1, same: true } : { n: 1 }) : null);
  const now = stateLines(st, spec, imgOf); const sc = sculptureOf(st, spec, imgOf);
  // The template's own view-B sentences already forbid a mirror: the frame guide keeps only its compass sides.
  const frame = (w) => (lock ? framed(l, w, marks) : (byImage ? sheetFrame(l, w) : frameGuide(l, w)).replace(/ This is a second real camera position[^.]*\./, ''));
  const rules = [
    // An old multi-view sheet is one place seen several times: identity and layout guide, never pieces to recombine.
    sheet ? `Image 1 shows this one place in several camera views. Use its views together as the identity source of this single place (architecture, materials, colors, light and the look of every fixed object) and as a guide to where things stand; they are not separate places, and pieces of different views must not be recombined into a new arrangement.${lock ? ' Where a view of image 1 places a door, window, stair or piece of furniture differently from the ground plan below, follow the ground plan.' : ''} Use it as the design source, not as a layout template.` : '',
    from ? `Image 1 is this very location in another state (${from}), already approved. It sets the architecture, materials, light, both camera positions and the design and place of every object it shows; keep all of it and change only what CURRENT ENVIRONMENT STATE names.` : '',
    imgs.length ? `${joinWords(imgs.map((i) => placeWords(i.id))).replace(/^./, (c) => c.toUpperCase())} ${imgs.length > 1 ? 'each take their look only from their own reference image' : 'takes its look only from its own reference image'}.` : '',
  ].filter(Boolean);
  const change = st?.delta && st.key !== 'base' ? (from ? `Change from image 1 only this: ${end(st.delta)}` : `Placement and state: ${end(st.delta)}`) : '';
  // The camera comes from views.*.camera (and layout.cameras): view B is whatever second camera the data names.
  const view = (v, panel, which) => [
    `Camera: ${cameraWords(v, lock)}`,
    from ? `The same camera as the ${panel} panel of image 1.` : '',
    frame(which),
    // Case D: image 1 already fixes this camera and what it shows; the places are not listed again (template §7).
    !from && (v.visible_anchors || []).length ? `It must show these places where people will stand: ${anchorPlaces(l, v.visible_anchors).join('; ')}.` : '',
    orientation(l, st, spec, which, imgOf),
  ];
  const text = textRule(l, st, spec, 'secondary', 'In the bottom panel');
  const shared = lock ? layoutShared(lock, marks) : [];
  const text0 = [
    `Create ONE photorealistic cinematic environment reference image of this location: ${noDot(l.name || placeWords(l.id).slice(4))}${setting ? `, set in ${noDot(setting)}` : ''}.`,
    V2_LAYOUT,
    rules.length ? v2Section('REFERENCE IMAGE AUTHORITY', ...rules, V2_REF) : '',
    // The light and time of day are kept even when an old sheet sets the look (a sheet image alone let a night place
    // come out in daylight); Case D keeps the light of its approved board.
    from ? '' : v2Section('LOCATION IDENTITY', !byImage && l.place ? end(l.place) : '', l.light ? `Light${byImage ? ' and time of day' : ''}: ${end(l.light)}` : ''),
    v2Section('PERMANENT SPATIAL LAYOUT',
      lock ? `${groundPlan(l, marks)}${imgs.length ? ' Where an object has a reference image, that image sets its look and this plan sets only its place, size and facing.' : ''}`
        : byImage ? 'The fixed layout is the one image 1 shows: every door, window and fixed object stays at its place there; never swap the positions of objects.'
          : `${l.plan ? end(l.plan) : ''}${l.plan && imgs.length ? ' Where an object has a reference image, that image sets its look and this text sets only its place, size and facing.' : ''}`,
      lock ? LOCK : '',
      // Spatial repair 2026-11-27: fixed structures that both panels must show the same way (count, type, ends).
      l.topology ? `Fixed structures, identical in both panels${byImage ? ' (where image 1 differs, follow these)' : ''}: ${Object.values(l.topology).map(noDot).join('; ')}.` : '',
      V2_TOPO),
    v2Section('CURRENT ENVIRONMENT STATE', now.length ? `In this state: ${now.join('; ')}.` : '', change, trueSize(imgs), sc?.text,
      `${sc ? 'No real people, actors or crowd.' : 'No people anywhere.'} Keep the floor where people will stand clear.`, V2_STATE, imgs.length || from ? V2_STATE_IMG : ''),
    v2Section('TOP PANEL, CAMERA VIEW A', ...view(pv, 'top', 'primary'), V2_A),
    v2Section('BOTTOM PANEL, CAMERA VIEW B', ...view(sv, 'bottom', 'secondary'), V2_B),
    v2Section('CROSS-VIEW CONSISTENCY', shared.length ? `Seen in both panels, each at its one place in the ground plan: ${shared.join('; ')}.` : '', text === 'No printed text.' ? '' : text,
      byImage && !lock ? 'Every door, window and fixed object keeps its one place in image 1.' : '', V2_CROSS),
    v2Section('VISUAL STYLE', visualStyle ? `Film look: ${end(visualStyle)}` : '', V2_STYLE),
    V2_FINAL,
  ].filter(Boolean).join(' ');
  return namedInputs(text0, { one: sheet ? { id: l.id, name: 'the old sheet', what: 'the old sheet of this place (design source)' } : from ? { id: lookImageId(l.id, from), name: 'the approved board', what: `the approved board of this place in state ${from}` } : null, imgs });
}
// Owner rule 2026-11-27: the prompt opens with "@ID = name" once per input image; the text after it uses plain names
// ("the old sheet", "the approved board", "the statue"), never "image N" and never the ID again.
const joinWords = (w) => (w.length < 2 ? w.join('') : `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}`);
function namedInputs(text, { one = null, imgs = [] }) {
  const head = [one ? `@${one.id} = ${one.what}` : null, ...imgs.map((i) => `@${i.id} = ${placeWords(i.id)}`)].filter(Boolean);
  let t = text;
  if (one) t = t.replace(/\bImage 1\b/g, one.name[0].toUpperCase() + one.name.slice(1)).replace(/\bimage 1\b/g, one.name);
  for (const i of imgs) t = t.replace(new RegExp(`\\b[Ii]mage ${i.n}\\b`, 'g'), placeWords(i.id));
  return head.length ? `REFERENCE IMAGES: ${head.join('; ')}.
${t}` : t;
}

// ---- Jobs: one board prompt, its output ID and its reference inputs ---------------------------------------------
// The prompt holds only what the image model needs. Everything for the tool (output ID, input IDs in upload order,
// whether each input exists, the status) is control data: reference-prompts/BOARD-PROMPTS.json, README.md and
// PENDING.md; tools/export_reference_xlsx.py turns the JSON into the reference workbook (column "ID reference").
const PROP_KEEP = (id) => `${placeWords(id)} as the sheet shows it: shape, design, materials, colours, details, proportions and any lettering on it`;
const PROP_NOT = 'the sheet\'s studio background and light, its layout and close-up panels, any label or scale line, and its size on the sheet (size comes from the place)';
function relPath(filmDir, p) { const r = filmDir ? relative(filmDir, p) : p; return r.split(sep).join('/'); }
function locate(ctx, id, work = false) {
  if (work) {
    for (const ext of IMAGE_EXT) { const p = ctx.filmDir && join(ctx.filmDir, 'board-work', `${id}.${ext}`); if (p && exists(p)) return { rel: `board-work/${id}.${ext}`, found: true }; }
    return { rel: `board-work/${id}.png`, found: ctx.filmDir ? false : null };
  }
  const ref = ctx.sources ? findReference(ctx.sources, id) : null;
  // A board on disk that failed its topology check (or still needs one) is not an input: a row that edits it waits
  // for the row that makes it again (spatial repair 2026-11-27); it is never chained into another state.
  const gate = ref && ctx.spec ? boardGate(ctx.spec, id, () => sha256(readFileSync(ref.path))) : null;
  if (gate?.rejected) return { rel: relPath(ctx.filmDir, ref.path), found: false, rejected: gate.rejected.code };
  if (ref) return { rel: relPath(ctx.filmDir, ref.path), found: true };
  return { rel: `${ctx.saveDir}/${id}.png`, found: ctx.sources ? false : null };
}
const propInput = (ctx, n, id) => ({ n, id, ...locate(ctx, id), required: true, role: `design of ${placeWords(id)}: its only design source`, keep: PROP_KEEP(id), notFrom: PROP_NOT });
const METHOD = (inputs, edit) => (!inputs.length ? 'Text-to-image (no input image)' : inputs.length === 1 && edit ? 'Image-to-image (edit of image 1)' : `Multi-reference generation (${inputs.length} reference image${inputs.length > 1 ? 's' : ''}${edit ? ', image 1 is the image to edit' : ''})`);

// Status of every job in batch order: an input is ready when its file exists, or when an EARLIER job of the list makes
// it (the tool runs the rows in order). Otherwise the job is BLOCKED; nothing is dropped and nothing becomes text.
function settle(jobs) {
  const made = new Map();
  for (const j of jobs) {
    for (const i of j.inputs) i.made_by = i.found === true ? null : made.get(i.id) ?? null;
    const missing = j.inputs.filter((i) => i.found === false && !i.made_by);
    j.blocked_by = missing.map((i) => i.id);
    for (const i of j.inputs.filter((x) => x.rejected)) j.warnings = [...(j.warnings || []), `image ${i.n} ${i.id} on disk (${i.rel}) is ${i.rejected}: ${i.made_by ? `use the new image of row ${i.made_by} once its topology check is recorded as PASS` : 'make it again and record its PASS check first'}; never the old file`];
    const waits = j.inputs.filter((i) => i.made_by).map((i) => `${i.id} (row ${i.made_by})`);
    j.status = missing.length ? `BLOCKED: missing reference image ${missing.map((i) => i.id).join(', ')}; no earlier row makes it`
      : j.inputs.some((i) => i.found === null && !i.made_by) ? 'NOT CHECKED (no reference sources given)'
        : waits.length ? `READY after ${waits.join(', ')}` : 'READY';
    j.refs = j.inputs.map((i) => i.id);
    j.input = j.inputs.length ? j.inputs.map((i) => `${i.n}. ${i.id}${i.required ? '' : ' (optional)'}${i.found === true ? '' : i.made_by ? ` (row ${i.made_by})` : i.found === false ? ' MISSING' : ''}`).join('; ') : null;
    made.set(j.reference_id, j.stt);
  }
  return jobs;
}

// Every board prompt of a references/2 spec, plus a line for each look the Resolver found missing. Batch order:
// characters (base, then its looks), props, then locations (their prop images and chain steps come first).
// ctx: { sources, filmDir, saveDir } (from the film); without sources the inputs are listed but not checked.
// The old four-camera sheet of a location (board.source_sheet): the design source of its new board (chain or one-pass).
const sheetInput = (ctx, l) => (l.board?.source_sheet ? { id: l.id, rel: l.board.source_sheet, found: ctx.filmDir ? exists(join(ctx.filmDir, l.board.source_sheet)) : null, required: true,
  role: `design source: the existing location sheet of ${l.id} (old layout, not a board); it sets the architecture, materials, colours and every door, window and fixed object and their places`,
  keep: 'architecture, materials, colours, every door, window and fixed object and where each one is', notFrom: 'its grid, panel borders, captions, labels and sheet layout; its cameras other than the panel the prompt names' } : null);
// textProps (object_state films, Owner 2026-12-13): a prop whose reference_class is not reference_required (only its
// kind matters) gets no board; the Resolver describes it in words.
// raisedProps: props the segments bind as reference_required though references.json says words (contract raise, hero
// props): they get their image prompt too, or the clip waits for an image nobody can make.
export function boardPrompts(spec, { style = DEFAULT_CHARACTER_STYLE, looksNeeded = [], sources = null, filmDir = null, saveDir = 'references', visualStyle = null, textProps = false, space = false, cameraSetups = [], raisedProps = new Set() } = {}) {
  const ctx = { sources, filmDir, saveDir, spec }; const out = [];
  const job = (o) => ({ ...o, reference_id: o.reference_id ?? o.image });
  for (const c of spec.characters || []) {
    if (c.board?.layout === 'legacy-sheet') { out.push({ id: c.id, image: c.id, kind: 'legacy-sheet', input: null, prompt: null, note: 'old character image kept as it is (legacy-sheet); no board prompt' }); continue; }
    const sheet = c.board?.source_sheet ? [{ n: 1, id: c.id, rel: c.board.source_sheet, found: ctx.filmDir ? exists(join(ctx.filmDir, c.board.source_sheet)) : null, required: true,
      role: `identity source: the existing character sheet of ${c.id} (old layout, not a board); it sets the face, hair, age, build, skin and the whole outfit`,
      keep: 'face, eyes, nose, mouth, jaw, hair and hairline, apparent age, build, skin, every garment, colour and detail', notFrom: 'its layout, panel borders, captions, labels, background, poses and held objects' }] : [];
    out.push(job({ id: c.id, image: c.id, kind: 'character board', output: `${saveDir}/${c.id}.png`, method: METHOD(sheet), inputs: sheet, prompt: charBoardPrompt(c, spec, style) }));
    const base = lookOf(c, 'base') || { key: 'base', depicts: {} };
    for (const lk of (c.looks || []).filter((x) => x.key !== 'base')) {
      const need = looksNeeded.find((n) => n.image === `${c.id}@${lk.key}` && n.look_note);
      const was = lookStateLines(c, base, spec); const now = lookStateLines(c, lk, spec);
      const from = was.filter((x) => !now.includes(x)); const to = now.filter((x) => !was.includes(x));
      const b = { n: 1, id: c.id, ...locate(ctx, c.id), required: true, role: lk.changes?.length ? `identity and layout: the approved base board of ${c.id}, the source of who this person is and of the board layout (this look changes their ${changeWords(lk.changes)})` : `identity and layout: the approved base board of ${c.id}, the only source of this person's face, hair, age, build and skin and of the board layout`,
        keep: lk.changes?.length ? `the same person (${keepIdentity(lk.changes).join(', ')}), the five-view layout, panel sizes, cameras, crops, figure sizes, light and background, and every garment and detail this look does not change` : 'the same person (face, eyes, nose, mouth, jaw, hair and hairline, apparent age, build, skin), the five-view layout, panel sizes, cameras, crops, figure sizes, light and background, and every garment and detail this look does not change',
        notFrom: lk.changes?.length ? `its ${changeWords(lk.changes)}${from.length ? `; ${from.join('; ')}` : ''} (this look changes them)` : from.length ? `${from.join('; ')} (this look changes ${from.length > 1 ? 'them' : 'it'} to ${to.join('; ')})` : 'nothing: this look changes only what the prompt names' };
      const id = `${c.id}@${lk.key}`;
      out.push(job({ id, image: id, kind: 'look edit', output: `${saveDir}/${id}.png`, method: METHOD([b], true), inputs: [b], prompt: lookEditPrompt(c, lk, spec, need?.look_note || null) }));
    }
  }
  for (const p of spec.props || []) if (p.subject && p.colours && p.views?.main && p.views?.details && (!textProps || propImageClass(spec, p.id) === 'reference_required' || raisedProps.has(p.id))) {
    out.push(job({ id: p.id, image: p.id, kind: 'prop', output: `${saveDir}/${p.id}.png`, method: METHOD([]), inputs: [], prompt: propBoardPrompt(p) }));
    for (const b of p.state_boards || []) {
      const id = `${p.id}@${b.state}`;
      const base = { n: 1, id: p.id, ...locate(ctx, p.id), required: true, role: `design: the approved board of ${p.id}, the only source of this object's design`, keep: 'shape, materials, colours, printed text, proportions, layout, views, light and background', notFrom: `its state: this image shows it ${b.state}` };
      out.push(job({ id, image: id, kind: 'prop state edit', output: `${saveDir}/${id}.png`, method: METHOD([base], true), inputs: [base], prompt: propStatePrompt(p, b) }));
    }
  }
  for (const l of spec.locations || []) {
    const states = l.states?.length ? l.states : [{ key: 'base', depicts: {} }];
    if (envGeneration(l) === 'one-pass') {
      const tpl = envTemplate(l); const v2 = tpl === 'env-master/v2';
      const v2opts = { setting: typeof spec.setting === 'string' && spec.setting.trim() ? spec.setting : null, visualStyle };
      for (const st of states) {
        const image = lookImageId(l.id, st.key);
        if (st.edit_of) {
          const fromId = lookImageId(l.id, st.edit_of);
          const b = { n: 1, id: fromId, ...locate(ctx, fromId), required: true, role: `the place: the approved board of state "${st.edit_of}"; the only image that sets both cameras, the layout, every object's look and place, the materials and the light`,
            keep: 'both photographs, cameras, framing, gap, architecture, materials, light and every object this state does not change', notFrom: 'only what the prompt changes' };
          if (v2) { // Case D: the approved board of the other state is image 1; a prop it does not show comes from its own image (2..).
            const props = editAdds(l, st, spec).design.map((id, k) => propInput(ctx, k + 2, id)); const inputs = [b, ...props];
            out.push(job({ id: image, image, kind: 'environment board edit (one pass)', template: tpl, output: `${saveDir}/${image}.png`, method: METHOD(inputs, true), inputs,
              prompt: envBoardV2Prompt(l, st, spec, { ...v2opts, imgs: props, from: st.edit_of }), warnings: deltaEchoes(l, st, spec) }));
            continue;
          }
          out.push(job({ id: image, image, kind: 'environment board edit (one pass)', output: `${saveDir}/${image}.png`, method: METHOD([b], true), inputs: [b], prompt: envBoardEditPrompt(l, st, st.edit_of), warnings: deltaEchoes(l, st, spec) }));
          continue;
        }
        const sheet = sheetInput(ctx, l);
        const props = stateImageProps(st, spec).map((id, k) => propInput(ctx, k + 1 + (sheet ? 1 : 0), id));
        const inputs = [...(sheet ? [{ n: 1, ...sheet }] : []), ...props];
        const prompt = v2 ? envBoardV2Prompt(l, st, spec, { ...v2opts, imgs: props, sheet: !!sheet }) : sheet ? envBoardSheetPrompt(l, st, spec, props) : envBoardPrompt(l, st, spec, inputs);
        out.push(job({ id: image, image, kind: 'environment board (one pass)', ...(v2 ? { template: tpl } : {}), output: `${saveDir}/${image}.png`, method: `${METHOD(inputs)}, one pass`, inputs, prompt, warnings: [...deltaEchoes(l, st, spec), ...(v2 ? layoutWarnings(l) : [])] }));
      }
      continue;
    }
    const base = baseState(l) || states[0];
    const work = (name) => ({ reference_id: name, output: `board-work/${name}.png` });
    const sheet = sheetInput(ctx, l);
    // Space first (space3d v1): the 3D overview of the empty place is made first and is image 1 of the primary view.
    const sp = space && spaceSize(l) ? { n: 1, id: `${l.id}.space`, ...locate(ctx, `${l.id}.space`, true), required: true, role: `the space: the approved 3D overview of ${l.id}; it sets the architecture and where every door, window and fixed object stands`,
      keep: 'the architecture, every landmark and fixed object with its place, size and distance, the materials and the light', notFrom: 'its high corner camera, cut-away walls and missing ceiling' } : null;
    if (sp) {
      const spIn = stateImageProps(base, spec).map((id, k) => propInput(ctx, k + 1, id));
      out.push(job({ id: `${l.id} (3D space)`, image: null, kind: 'environment space (3D overview)', ...work(`${l.id}.space`), method: METHOD(spIn), inputs: spIn, prompt: envSpacePrompt(l, spec, spIn) }));
    }
    const off = sp ? 1 : 0;
    const bp = [...(sp ? [sp] : []), ...(sheet ? [{ n: 1 + off, ...sheet }] : []), ...stateImageProps(base, spec).map((id, k) => propInput(ctx, k + 1 + off + (sheet ? 1 : 0), id))];
    out.push(job({ id: `${l.id} (primary view)`, image: l.id, kind: 'environment master', ...work(`${l.id}.primary`), method: METHOD(bp), inputs: bp, prompt: envPrimaryPrompt(l, spec, bp.filter((i) => i.id !== l.id && i.id !== `${l.id}.space`), sp ? { space: 1, sheetN: 1 + off } : {}) }));
    const pIn = { n: 1, id: `${l.id}.primary`, ...locate(ctx, `${l.id}.primary`, true), required: true, role: `the place: the approved base PRIMARY view of ${l.id}; it sets every landmark and object, their design, place and distances, the materials and the light`,
      keep: 'every landmark and object with its design, place and distance; materials, time of day, light and weather', notFrom: 'its camera position, framing and frame-left/right (this is a second camera at another place, never a mirror)' };
    const sIn = [pIn, ...(sheet ? [{ n: 2, ...sheet, role: `the far side of the place: the REVERSE panel of the existing location sheet of ${l.id}`, keep: 'what the far side of the place looks like', notFrom: 'its camera, grid, captions and labels; where it differs from image 1, image 1 wins' }] : [])];
    // Space first with the board layout: the model and a PAM-drawn camera plan decide the secondary camera, the
    // primary view only its look (envSecondaryPrompt). Without a layout camera the old image-to-image chain stays.
    const secPlan = sp && !sheet && layoutView(l.layout, 'secondary') ? `${l.id}.secondary.plan` : null;
    if (secPlan) {
      const g = boardCamGeom(l, 'secondary');
      out.push(job({ id: `${secPlan} (camera plan)`, image: null, kind: 'camera plan (drawn by PAM, no AI)', ...work(secPlan), method: 'Drawn by PAM from the measured plan (no AI): the file is in board-work/ and in the delivered Ảnh tham chiếu/', inputs: [], prompt: cameraPlanNote(l, { key: `${l.id}.secondary` }, g) }));
      const sIn2 = [{ ...sp, n: 1, keep: 'where everything stands and how far apart: with image 2 it decides the camera', notFrom: 'its high camera, cut-away walls, white background and letters' },
        { n: 2, id: secPlan, ...locate(ctx, secPlan, true), required: true, role: `the camera plan of the secondary view of ${l.id}: where this camera stands and what it sees, north at the top`, keep: 'only the camera position and direction', notFrom: 'everything else: it is a diagram, nothing of it appears in the photograph' },
        { ...pIn, n: 3, keep: "only the look: architecture details, materials, colours, light, every object's design", notFrom: 'its framing: this camera stands elsewhere and looks another way (never a mirror)' }];
      out.push(job({ id: `${l.id} (secondary view)`, image: null, kind: 'environment second view', ...work(`${l.id}.secondary`), method: METHOD(sIn2), inputs: sIn2, prompt: envSecondaryPrompt(l, spec, { space: 1, plan: 2, primary: 3 }) }));
    } else {
    if (sp) sIn.push({ ...sp, n: sIn.length + 1, role: `the far side of the place: the 3D overview of ${l.id}`, keep: 'what the parts of the place that image 1 does not show look like and where they stand', notFrom: 'its high corner camera, cut-away walls and missing ceiling; where it differs from image 1, image 1 wins' });
    out.push(job({ id: `${l.id} (secondary view)`, image: null, kind: 'environment second view', ...work(`${l.id}.secondary`), method: METHOD(sIn, true), inputs: sIn, prompt: envSecondaryPrompt(l, spec, sp ? { space: sIn.length } : {}) }));
    }
    for (const st of states.filter((s) => s.key !== 'base')) {
      const { added, design } = stateEditInputs(l, st, spec); const objs = added.length ? wordsOf(added) : 'the new objects';
      const view = (v, n) => ({ n, id: `${l.id}.${v}`, ...locate(ctx, `${l.id}.${v}`, true), required: true, role: `layout: the approved base ${v.toUpperCase()} view; the only image that sets the camera, framing, layout and every object's place`,
        keep: 'camera, framing, architecture, materials, light and every object this state does not change', notFrom: `nothing for ${objs}: they come from their own images and the prompt` });
      const props = (first) => design.map((id, k) => propInput(ctx, first + k, id));
      const pInputs = [view('primary', 1), ...props(2)];
      const stPrim = { n: design.length + 2, id: `${l.id}@${st.key}.primary`, ...locate(ctx, `${l.id}@${st.key}.primary`, true), required: true, role: `the look and state of ${objs} as approved in the primary view of this state`, keep: `the look and state of ${objs}`, notFrom: 'its camera, framing, layout and frame-left/right' };
      const sInputs = [view('secondary', 1), ...props(2), stPrim];
      const p = envStateEditPrompts(l, st, spec); const warnings = deltaEchoes(l, st, spec);
      out.push(job({ id: `${l.id}@${st.key} (primary view)`, image: `${l.id}@${st.key}`, kind: 'state edit', ...work(`${l.id}@${st.key}.primary`), method: METHOD(pInputs, true), inputs: pInputs, prompt: p.primary, warnings }));
      out.push(job({ id: `${l.id}@${st.key} (secondary view)`, image: null, kind: 'state edit', ...work(`${l.id}@${st.key}.secondary`), method: METHOD(sInputs, true), inputs: sInputs, prompt: p.secondary, warnings }));
    }
  }
  // Space first (space3d v1): the camera views, after every location (they are made from its board and its overview).
  // FB reel 1097753559526226 (Owner 2026-12-18): each camera still goes with a camera plan (机位示意: where the camera
  // stands and what it sees, drawn by PAM, no AI), and a side of the place the two board views barely show is made first
  // as a wide fill view (空间补全), so no camera view has to imagine a hidden wall from the high model alone.
  const stepOut = (name) => ({ reference_id: name, output: `board-work/${name}.png` });
  const camJobs = (space ? cameraSetups : []).map((c) => { const l = (spec.locations || []).find((x) => x.id === c.loc); const g = l && spaceSize(l) ? cameraGeom(l, c) : null; return g ? { c, l, g } : null; }).filter(Boolean);
  const views = new Map(); // location id -> [{id, axis, words}]: the made views a camera view may start from
  for (const l of spec.locations || []) {
    const mine = camJobs.filter((j) => j.l === l); if (!mine.length) continue;
    const list = ['primary', 'secondary'].map((v) => ({ v, lv: layoutView(l.layout, v) })).filter((x) => x.lv).map(({ v, lv }) => ({ id: `${l.id}.${v}`, axis: lv.axis, words: `${v} view` }));
    for (const d of fillDirs(list.map((x) => x.axis), mine.map((j) => j.g.axis))) {
      const fill = fillView(l, d); const id = `${l.id}.look-${'nesw'[d / 90]}`;
      const near = [...list].sort((p, q) => Math.abs(wrapDeg(p.axis - d)) - Math.abs(wrapDeg(q.axis - d))).slice(0, 2);
      const ins = near.map((x, k) => ({ n: k + 1, id: x.id, ...locate(ctx, x.id, true), required: true, role: `the place: the approved ${x.words} of ${l.id}`, keep: 'the architecture, materials, colours, light and every object with its look and place', notFrom: 'its camera: this camera looks at another side' }));
      ins.push({ n: ins.length + 1, id: `${l.id}.space`, ...locate(ctx, `${l.id}.space`, true), required: true, role: `the space: the 3D overview of ${l.id}`, keep: 'where everything stands and how far apart, above all on the side this camera faces', notFrom: 'its high camera, cut-away walls, white background and letters' });
      out.push(job({ id: `${id} (fill view)`, image: null, kind: 'environment fill view', ...stepOut(id), method: METHOD(ins), inputs: ins, prompt: envFillPrompt(l, spec, fill, near.map((x) => x.words)) }));
      list.push({ id, axis: d, words: `wide view looking ${COMPASS[d / 45]}` });
    }
    views.set(l.id, list);
  }
  for (const { c, l, g } of camJobs) {
    const plan = `${c.key}.plan`;
    out.push(job({ id: `${c.key} (camera plan)`, image: null, kind: 'camera plan (drawn by PAM, no AI)', ...stepOut(plan), method: 'Drawn by PAM from the measured plan (no AI): the file is in board-work/ and in the delivered Ảnh tham chiếu/', inputs: [], prompt: cameraPlanNote(l, c, g) }));
    const list = views.get(l.id) || []; const byNear = [...list].sort((p, q) => Math.abs(wrapDeg(p.axis - g.axis)) - Math.abs(wrapDeg(q.axis - g.axis)));
    const one = byNear[0]; const two = byNear.find((x) => x !== one && /\.(primary|secondary)$/.test(x.id));
    const prompt = envCameraPrompt(l, c, spec, one && two ? { one: one.words, two: two.words, plan: true } : {}); if (!prompt) continue;
    // Inputs: the made view closest to this camera's direction first, then a board view, the overview, the plan.
    const view = (x, n) => ({ n, id: x.id, ...locate(ctx, x.id, true), required: true, role: `the place: the approved ${x.words} of ${l.id}`, keep: 'the architecture, materials, colours, light and every object with its look and place', notFrom: 'its camera: this is another camera' });
    const spIn = { n: 3, id: `${l.id}.space`, ...locate(ctx, `${l.id}.space`, true), required: true, role: `the space: the 3D overview of ${l.id}`, keep: 'where everything stands and how far apart', notFrom: 'its high corner camera, cut-away walls and missing ceiling' };
    const planIn = (n) => ({ n, id: plan, ...locate(ctx, plan, true), required: true, role: `the camera plan of ${c.key}: where this camera stands and what it sees, north at the top`, keep: 'only the camera position and direction', notFrom: 'everything else: it is a diagram, nothing of it appears in the photograph' });
    // v2 (step 4): the model and the plan first (they decide the camera), the made views after (only the look)
    const ins = one && two && c.view ? [{ ...spIn, n: 1, keep: 'where everything stands and how far apart: with image 2 it decides the camera' }, planIn(2), { ...view(one, 3), keep: "only the look: architecture details, materials, colours, light, every object's design", notFrom: 'its framing: this camera stands elsewhere and looks another way' }, { ...view(two, 4), keep: 'only the look', notFrom: 'its framing' }]
      : one && two ? [view(one, 1), view(two, 2), spIn, planIn(4)]
      : [view({ id: `${l.id}.primary`, words: 'primary view' }, 1), view({ id: `${l.id}.secondary`, words: 'secondary view' }, 2), spIn];
    out.push(job({ id: `${c.key} (camera view)`, image: c.key, kind: 'camera view', output: `${saveDir}/${c.key}.png`, method: METHOD(ins), inputs: ins, prompt, note: `used by ${c.uses.join(', ')}` }));
  }
  for (const n of looksNeeded.filter((x) => !x.image)) out.push({ id: n.entity, image: null, kind: 'look needed', input: null, prompt: null, note: `no look/state in references.json shows ${Object.entries(n.needed || {}).map(([a, v]) => `${a}=${v}`).join(', ')} (${n.for}); add it to references.json${n.look_note ? `; look_note: ${n.look_note}` : ''}` });
  const jobs = out.filter((r) => r.prompt);
  jobs.forEach((j, k) => { j.stt = k + 1; j.warnings = j.warnings || []; });
  settle(jobs);
  return out;
}

// The control manifest the workbook exporter reads (no timestamps: the same data gives the same bytes).
export function boardManifest(rows, { film = null, spec = null } = {}) {
  return { schema: 'board-prompts/1', film, spec, columns: { 'Reference ID': 'reference_id', 'Prompt tạo reference': 'prompt', 'ID reference': 'id_reference ("; "-joined, image 1 first; empty when none)' },
    rows: rows.filter((r) => r.prompt).map((r) => ({ stt: r.stt, reference_id: r.reference_id, id_reference: r.refs, kind: r.kind, ...(r.template ? { template: r.template } : {}), method: r.method, output: r.output, status: r.status, blocked_by: r.blocked_by, warnings: r.warnings,
      inputs: r.inputs.map((i) => ({ n: i.n, id: i.id, required: i.required, on_disk: i.found === true ? i.rel : null, made_by_row: i.made_by, role: i.role, keep: i.keep, not_from: i.notFrom })), prompt: r.prompt })) };
}

const jobFile = (r) => `${String(r.stt).padStart(2, '0')}_${String(r.reference_id).replace(/[^A-Za-z0-9@.-]+/g, '_')}.txt`;
function writeBoardPrompts({ film, filmDir, sources, neededIds, spec, looksNeeded = [], cameraSetups = [], raisedProps = new Set() }) {
  const notes = []; const style = characterStyle(film);
  const saveDir = film.references.sources?.[0]?.dir || 'references';
  if (space3dOn(film)) notes.push(...writeCameraPlans(filmDir, spec, cameraSetups));
  const rows = boardPrompts(spec, { style, looksNeeded, sources, filmDir, saveDir, visualStyle: typeof film.style_line === 'string' && film.style_line.trim() ? film.style_line : null, textProps: objectStateOn(film), space: space3dOn(film), cameraSetups, raisedProps });
  const dir = join(filmDir, 'reference-prompts'); const jobsDir = join(dir, 'boards');
  const jobs = rows.filter((r) => r.prompt);
  // Prompt files hold the prompt only, numbered "N. " with the row's STT (Owner practice, 2026-11-29; the same number
  // as the reference workbook); the tool's data is in BOARD-PROMPTS.json (prompt without the number).
  const numbered = (r) => `${r.stt}. ${r.prompt}`;
  writeText(join(dir, 'BOARD-PROMPTS.txt'), jobs.map((r) => `${r.reference_id}\t${numbered(r)}`).join('\n') + '\n');
  writeText(join(dir, 'BOARD-PROMPTS.json'), JSON.stringify(boardManifest(rows, { film: film.slug ?? null, spec: film.references.spec }), null, 2) + '\n');
  const names = jobs.map(jobFile);
  // Old job files (any width: a film with 100+ boards writes 100_…) that this run does not write are removed.
  for (const f of listDir(jobsDir)) if (/^\d{2,}_.*\.txt$/.test(f) && !names.includes(f)) rmSync(join(jobsDir, f));
  jobs.forEach((r, k) => writeText(join(jobsDir, names[k]), numbered(r) + '\n'));
  for (const r of jobs) {
    const ref = r.image ? findReference(sources, r.image) : null;
    const needed = r.image && neededIds?.has?.(r.image.split('@')[0]);
    if (needed && !ref) notes.push(`references: ${r.image} has no image yet; prompt in reference-prompts/boards/${jobFile(r)}`);
    if (r.status.startsWith('BLOCKED')) notes.push(`references: ${r.reference_id} ${r.status}`);
    for (const w of r.warnings) if (!notes.includes(`references: ${w}`)) notes.push(`references: ${w}`);
  }
  const table = rows.map((r) => {
    const ref = r.image ? findReference(sources, r.image) : null;
    return `| ${r.stt ?? ''} | ${r.reference_id ?? r.id} | ${r.kind} | ${r.prompt ? `boards/${jobFile(r)}` : ''} | ${r.method || ''} | ${r.prompt ? (r.refs.join('; ') || '(none)') : ''} | ${r.status || ''} | ${r.image ? (ref ? relPath(filmDir, ref.path) : 'none') : r.prompt ? '(step)' : ''} | ${r.note || (r.status?.startsWith('BLOCKED') ? 'blocked' : !r.image || ref ? 'ok' : 'generate')} |`;
  });
  writeText(join(dir, 'README.md'), `# Board prompts (Continuity V1.1, ${style})

Generated by \`src/references.mjs\` from \`${film.references.spec}\` (references/2). The pipeline makes no image.
- \`boards/NN_<ID>.txt\` and \`BOARD-PROMPTS.txt\`: the prompt only, as the image model gets it. Input images are uploaded in the order of the ID reference list; a location board prompt (env-master/v2) opens with "@ID = name" once per input image and then uses plain names; an object with its own image is never described again (Owner rule 2026-11-27).
- \`BOARD-PROMPTS.json\`: the tool's data per row (Reference ID = the image to make, ID reference = the input image IDs in upload order, status, what each input is for). \`python -I tools/export_reference_xlsx.py <film dir>\` writes the reference workbook from it (STT | Reference ID | Prompt tạo reference | ID reference) and refuses while a row is BLOCKED.
- Inputs come from references.json: a prop shown in a state takes its look from its own image when it is \`reference_required\`; a look edit needs the approved base board; a chained view needs the view it is made from. An input is ready when its file exists or an earlier row makes it. A prompt never describes again what an input image decides.
- Location (\`board.generation\` "chain", the default): primary view, secondary view from it, state edits of both views (steps in \`board-work/\`), then \`tools/pack_env_board.py\`. Location ("one-pass"): one prompt makes the whole env-board-2/v1 board of a state (with \`board.source_sheet\`, the old sheet is image 1); no join step. With \`board.template\` "env-master/v2" the prompt is the environment board master template V2.0: one landscape 16:9 image, two full-width panels stacked (TOP = view A = primary, BOTTOM = view B = secondary), one thin white divider.
Save each board as \`<ID>.png\` in \`${saveDir}\`.

| STT | Reference ID | kind | prompt file | method | ID reference | status | image found | to do |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
${table.join('\n')}
`);
  return notes;
}

// ---- Space first (space3d v1, PAM Studio 2026-12-18): camera views ---------------------------------------------
// Every distinct camera setup (location + cam) the shot plans use, with the shots that use it, in film order. People
// stand where that shot's camera sees them (camPeople, as the compiler writes the camera sentence): a person who
// enters during the segment is placed too. The first use whose camera resolves on the ground plan gives the view;
// every bound view then has its row (2026-12-18: 16 views were bound in prompts with no row to make them).
export function cameraSetupsOf(spec, sceneResults) {
  const out = new Map();
  for (const r of sceneResults || []) {
    const l = (spec?.locations || []).find((x) => x.id === r.contract?.location?.id); if (!l) continue;
    for (const p of r.plans || []) {
      const byId = new Map((p.slice?.events || []).map((e) => [e.event_id, e]));
      (p.plan?.shots || []).forEach((s, k) => {
        if (!s.cam || s.place) return;
        const use = `${p.seg.segment} shot ${k + 1}`;
        const st = p.expected?.shots?.[k];
        const people = st ? camPeople(st, byId).people : p.slice?.start?.people || {};
        // v2 (19/12/2026): one wide view per camera spot + direction (camera.mjs shotView), as the resolver binds it
        const view = shotView(l, s, people); if (!view || view.poor) return; // B3: no view image (camera.mjs shotView)
        const had = out.get(view.key);
        if (had) { had.uses.push(use); return; }
        out.set(view.key, { key: view.key, loc: l.id, view, uses: [use] });
      });
    }
  }
  return [...out.values()];
}
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const compassOf = (deg) => COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
// The camera view prompt: the empty place from one setup's camera (place, height, direction, lens), with what is in
// frame from left to right, computed from layout like the board panels. No people: they come from their own boards.
export function envCameraPrompt(l, setup, spec, { one = null, two = null, plan = false } = {}) {
  const size = spaceSize(l);
  const C = setup.view ? { ...setup.view, look: null } : cameraView({ loc: l, cam: setup.cam, people: setup.people, props: {}, shotType: setup.shotType })?.C;
  if (!size || !C) return null;
  const fov = C.fov;
  const marks = [...(l.layout?.landmarks || []), ...fixtureMarks(l, baseState(l))].filter((m) => isPt(m.at)).map((m) => ({ what: noDot(m.short || m.what), ...markView(C.at, C.axis, fov, m) }));
  const inFrame = marks.filter((q) => q.seen).sort((a, b) => a.rel - b.rel);
  const side = (r) => (r < -fov / 6 ? 'left' : r > fov / 6 ? 'right' : 'centre');
  const dist = (d) => `${Math.round(d * 10) / 10} m away`;
  const height = Math.round(C.z * 10) / 10; const tilt = !C.look ? 'level' : C.look[2] - C.z > 0.4 ? 'tilted slightly up' : C.look[2] - C.z < -0.4 ? 'tilted slightly down' : 'level';
  const lens = setup.view ? `a ${VIEW_LENS} mm wide lens (full-frame; about ${fov} degrees across)` : setup.cam.lens ? `a ${setup.cam.lens} mm lens (full-frame; about ${fov} degrees across)` : `a lens about ${fov} degrees across`;
  const letters = (w) => w.split('-').map((x) => x[0].toUpperCase()).join('');
  // v2 (19/12/2026, step 4): the model and the plan come FIRST and decide the camera; the made views come after and decide only the look
  // (THE FLOWER SHOP test: with the nearest view as image 1 the picture kept that view's framing - cam-1852d8 came back as the primary view)
  if (setup.view && one && two && plan) return [
    `A new photograph of the place shown in images 1, 3 and 4, empty, seen from one more camera. ${LOC_HEAD.replace('location reference sheet', 'location photograph').replace(' with a normal lens at eye level', ' at eye level')}`,
    `INPUTS: image 1 is the 3D cut-away model of ${l.id} (WHERE everything stands and how far apart), seen from above its south side with the compass letters N, S, W, E around it (north at the top of image 1). Image 2 is the camera plan, a flat diagram of this place from straight above: north at the top (N), walls as dark lines, grey dots for the fixed objects, the red dot is this camera and the red wedge is what its lens sees. Images 1 and 2 decide the camera spot, its direction and what is on the left and on the right of the frame. Image 3 is the approved ${one} of ${l.id} and image 4 its approved ${two}: they decide ONLY the look (architecture details, materials, colours, light, every object's design), never the composition; this camera stands somewhere else and looks another way, so never repeat their framing. Take nothing of the model's cut-away walls, its white background or its letters, and nothing at all of image 2 in the picture.`,
    `CAMERA: standing in ${cellWords(size, C.at)}, ${height} m above the floor, looking ${compassOf(C.axis)} (toward the ${letters(compassOf(C.axis))} side of image 1), ${tilt}, with ${lens}. Put yourself inside the model of image 1 at the red dot of image 2, face along the red wedge, and photograph what is in front of you. ONE photograph, landscape 16:9.`,
    inFrame.length ? `IN FRAME, from left to right: ${inFrame.map((q) => `${q.what} (${side(q.rel)}, ${dist(q.d)})`).join('; ')}. Everything else of the place is outside this frame.` : 'No landmark of the place is in this frame: only the wall or floor in front of the camera.',
    `The light, time of day and every object are exactly as in image 3. No people, no figures, no text. One photograph, not a sheet, a grid, a plan or a diagram. AVOID: ${LOC_AVOID}.`,
  ].join(' ');
  return [
    `A new photograph of the same place as images 1-3, empty, seen from one more camera. ${LOC_HEAD.replace('location reference sheet', 'location photograph').replace(' with a normal lens at eye level', ' at eye level')}`,
    one && two ? `INPUTS: image 1 is the approved ${one} of ${l.id}, the one closest to this camera's direction, and image 2 its approved ${two} (its look: architecture, materials, colours, light, every object's design); image 3 is its 3D cut-away model (where everything stands), seen from above its south side with the compass letters N, S, W, E around it (north at the top of image 3).${plan ? ' Image 4 is the camera plan, a flat diagram of this place from straight above: north at the top (N), walls as dark lines, grey dots for the fixed objects, the red dot is this camera and the red wedge is what its lens sees; it only says where the camera stands and which way it looks.' : ''} Take nothing of their cameras, the model's cut-away walls, its white background or its letters${plan ? ', and nothing at all of image 4 in the picture' : ''}.`
      : `INPUTS: images 1 and 2 are the approved primary and secondary views of ${l.id} (its look: architecture, materials, colours, light, every object's design); image 3 is its 3D cut-away model (where everything stands), seen from above its south side with the compass letters N, S, W, E around it (north at the top of image 3). Take nothing of their cameras, the model's cut-away walls, its white background or its letters.`,
    `CAMERA: standing in ${cellWords(size, C.at)}, ${height} m above the floor, looking ${compassOf(C.axis)} (toward the ${compassOf(C.axis).split('-').map((w) => w[0].toUpperCase()).join('')} side of image 3), ${tilt}, with ${lens}. Put yourself inside the model of image 3 at that spot and height, and photograph what is in front of you.${plan ? ' Image 4 shows the same spot (red dot) and direction (red wedge).' : ''} ONE photograph, landscape 16:9.`,
    inFrame.length ? `IN FRAME, from left to right: ${inFrame.map((q) => `${q.what} (${side(q.rel)}, ${dist(q.d)})`).join('; ')}. Everything else of the place is outside this frame.` : 'No landmark of the place is in this frame: only the wall or floor in front of the camera.',
    `The light, time of day and every object are exactly as in image 1. No people, no figures, no text. One photograph, not a sheet, a grid, a plan or a diagram. AVOID: ${LOC_AVOID}.`,
  ].join(' ');
}

// Where a setup's camera stands, which way it looks (0 = north, 90 = east) and how wide; null when it does not resolve.
export function cameraGeom(l, setup) {
  if (setup?.view) return { at: setup.view.at, axis: setup.view.axis, fov: setup.view.fov };
  const C = cameraView({ loc: l, cam: setup.cam, people: setup.people, props: {}, shotType: setup.shotType })?.C;
  return C ? { at: C.at, axis: ((C.axis % 360) + 360) % 360, fov: C.fov } : null;
}
// 空间补全 (fill the hidden sides): the compass directions (0, 90, 180, 270) a fill view must be made for, so every
// camera has a made view within 67.5 degrees of its own direction. covered: the board views' axes.
export function fillDirs(covered, axes) {
  const have = [...covered]; const out = [];
  for (const a of axes) {
    if (have.some((c) => Math.abs(wrapDeg(c - a)) <= 67.5)) continue;
    const d = (Math.round(a / 90) * 90) % 360; if (!out.includes(d)) { out.push(d); have.push(d); }
  }
  return out;
}
// A wide fill view: standing near the wall behind, mid-way along it, at eye height, looking straight toward d.
const FILL_FOV = 84; const FILL_LENS = 20;
export function fillView(l, d) {
  const size = spaceSize(l); const u = [Math.round(Math.sin((d * Math.PI) / 180)), Math.round(Math.cos((d * Math.PI) / 180))];
  const half = u[0] ? size.width / 2 : size.depth / 2; const back = Math.max(0.3, Math.min(0.8, half * 0.15));
  const c = [size.width / 2, size.depth / 2]; const at = [c[0] - u[0] * (half - back), c[1] - u[1] * (half - back)];
  const look = [c[0] + u[0] * half, c[1] + u[1] * half];
  return { d, at, look, fov: FILL_FOV, v: layoutView({ ...l.layout, cameras: { fill: { at, look, fov: FILL_FOV } } }, 'fill', fixtureMarks(l, baseState(l))) };
}
export function envFillPrompt(l, spec, f, words = ['primary view', 'secondary view']) {
  const size = spaceSize(l); const dir = COMPASS[f.d / 45]; const letter = dir[0].toUpperCase();
  return [
    `A new photograph of the same place as images 1-${words.length + 1}, empty: a wide view looking ${dir}, made to show a side of the place that the approved views barely show. ${LOC_HEAD.replace('location reference sheet', 'location photograph').replace(' with a normal lens at eye level', ' at eye level')}`,
    `INPUTS: image 1 is the approved ${words[0]} of ${l.id}${words[1] ? ` and image 2 its approved ${words[1]}` : ''} (its look: architecture, materials, colours, light, every object's design); image ${words.length + 1} is its 3D cut-away model (where everything stands), seen from above its south side with the compass letters N, S, W, E around it (north at the top of that image). Build the ${dir} side from the model, in the look of the approved views. Take nothing of their cameras, the model's cut-away walls, its white background or its letters.`,
    `CAMERA: standing in ${cellWords(size, f.at)}, 1.6 m above the floor, looking ${dir} (toward the ${letter} side of the model), level, with a ${FILL_LENS} mm lens (full-frame; about ${f.fov} degrees across). ONE photograph, landscape 16:9.`,
    f.v?.in.length ? `IN FRAME, from left to right: ${f.v.in.map((x) => `${x.what} (${x.side}, ${x.depth})`).join('; ')}. Everything else of the place is outside this frame.` : `The ${dir} wall of the place fills the back of the frame.`,
    `The light, time of day and every object are exactly as in image 1. No people, no figures, no text. One photograph, not a sheet, a grid, a plan or a diagram. AVOID: ${LOC_AVOID}.`,
  ].join(' ');
}
// The camera plan row of the reference workbook: the file is drawn by PAM; the text only says what it is.
const cameraPlanNote = (l, c, g) => `CAMERA PLAN of ${c.key} (drawn by PAM from the measured plan of ${l.id}, not made by AI; the file is board-work/${c.key}.plan.png and Ảnh tham chiếu/${c.key}.plan.png): a flat diagram from straight above, north at the top, the camera in ${cellWords(spaceSize(l), g.at)}, looking ${compassOf(g.axis)}, about ${Math.round(g.fov)} degrees across. Do not generate it.`;
const planMarks = (l) => [...(l.layout?.landmarks || []), ...fixtureMarks(l, baseState(l))].filter((m) => isPt(m.at));
// Draws board-work/<setup>.plan.png for every camera setup of a space3d film, only when the bytes change (a sync by
// date never sees a "newer" file that is the same plan). Returns notes for the reference report.
// The two board cameras (layout.cameras) as a plan geometry: where the camera stands, its bearing, its lens.
export function boardCamGeom(l, which) {
  const lv = layoutView(l?.layout, which); return lv ? { at: l.layout.cameras[which].at, axis: ((lv.axis % 360) + 360) % 360, fov: lv.fov } : null;
}
export function writeCameraPlans(filmDir, spec, setups) {
  const dir = join(filmDir, 'board-work'); let made = 0;
  // The board cameras too (PAM 2026-12-20): the secondary view is made from its plan, and the eye check of both board
  // views (src/camcheck.mjs) compares each picture with its plan.
  for (const l of spec?.locations || []) {
    const size = spaceSize(l); if (!size) continue;
    for (const which of ['primary', 'secondary']) {
      const g = boardCamGeom(l, which); if (!g) continue;
      const buf = cameraPlanPng(size, planMarks(l), g, { outdoor: !!l.layout?.outdoor });
      const p = join(dir, `${l.id}.${which}.plan.png`);
      if (exists(p) && Buffer.compare(readFileSync(p), buf) === 0) continue;
      mkdirSync(dir, { recursive: true }); writeFileSync(p, buf); made++;
    }
  }
  for (const c of setups || []) {
    const l = (spec?.locations || []).find((x) => x.id === c.loc); const size = l && spaceSize(l); if (!size) continue;
    const g = cameraGeom(l, c); if (!g) continue;
    const buf = cameraPlanPng(size, planMarks(l), g, { outdoor: !!l.layout?.outdoor });
    const p = join(dir, `${c.key}.plan.png`);
    if (exists(p) && Buffer.compare(readFileSync(p), buf) === 0) continue;
    mkdirSync(dir, { recursive: true }); writeFileSync(p, buf); made++;
  }
  return made ? [`camera plans drawn: ${made} (board-work/*.plan.png)`] : [];
}
