// Reference images (code, not Director). Two jobs:
// 1. Find each asset ID's image across the film's reference sources, in priority order, without renaming IDs or
//    changing slot binding.
// 2. Write the image prompts of references.json (references/2): character, location and prop boards and their states.
// No network, no image generation: the Owner generates the images from the prompts.
import { isAbsolute, resolve, relative, sep } from 'node:path';
import { rmSync, readFileSync } from 'node:fs';
import { boardGate } from './resolver.mjs';
import { groundShape } from './camera.mjs';
import { characterSection } from './director.mjs';
import { TIMES } from './contract.mjs';
import { sketchPrompt } from './sketch.mjs';
import { join, exists, writeText, listDir, sha256 } from './util.mjs';

export const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'webp'];
const DEFAULT_CHARACTER_STYLE = 'photoreal';

// Sources in priority order.
export function referenceSources(film, filmDir) {
  return (film.references?.sources || []).map((s) => ({ dir: isAbsolute(s.dir) ? s.dir : resolve(filmDir, s.dir), character_style: s.character_style || null }));
}
export const characterStyle = (film) => (film.references ? film.references.character_style || DEFAULT_CHARACTER_STYLE : null);

export function findReference(sources, id) {
  for (const s of sources) for (const ext of IMAGE_EXT) {
    const path = join(s.dir, `${id}.${ext}`);
    if (exists(path)) return { path, ext, character_style: id.startsWith('CHAR-') ? s.character_style : null };
  }
  return null;
}
// Writes reference-prompts/; returns notes for PENDING.md about images the film's scenes need.
export function writeReferencePrompts(args) {
  return args.spec ? writeBoardPrompts(args) : [];
}

// ---- New films: references.json (LLM-written from the characters file and the script) ---------------
// One entry per person seen on screen, per location and per prop the scenes need. Facts from the
// source are quoted verbatim; everything else is a design decision and is listed for the Owner.

const CHAR_DESIGN = ['role', 'temperament', 'age', 'build', 'posture', 'face', 'hair', 'wardrobe', 'silhouette'];
const DESIGN_LABEL = { role: 'ROLE IN THE STORY', status: 'SOCIAL STATUS (seen in the clothes and grooming, not in the face or body)', temperament: 'TEMPERAMENT', age: 'AGE', build: 'BUILD AND PROPORTIONS', posture: 'POSTURE AND BEARING', face: 'FACE', hair: 'HAIR AND GROOMING', wardrobe: 'WARDROBE', silhouette: 'SILHOUETTE' };
// A design (2026-12-26): {idea, parts, at_rest, profile}. `parts` are named by the designer, after the body this character
// really has: nothing here knows what a face is. `idea` and `profile` are control data and never reach a prompt. The nine
// fields of CHAR_DESIGN are the form of the films made before it; their designs and prompts stay as they are.
const DESIGN_KEYS = ['idea', 'casting', 'form', 'parts', 'at_rest', 'profile'];
// casting (2026-12-27): who a screen drama would cast; printed first, and the board is then lit and groomed as for a screen test. A design
// without it (the films before) keeps its prompt.
const castingOf = (c) => (isParts(c) && typeof c.design.casting === 'string' && c.design.casting.trim()) || null;
const CAST_OPEN = 'real photographs of one screen actor in costume, cast for this part in a commercial film drama and camera-ready, with an original face that does not resemble any real actor or public figure. Healthy, well-cared-for real skin with fine natural texture, shaped brows, groomed hair, natural screen make-up that does not show; true-to-life colours, real fabrics.';
const isParts = (c) => !!c?.design && typeof c.design === 'object' && 'parts' in c.design;
const filled = (v) => typeof v === 'string' && !!v.trim();
const ID_RE = { characters: /^CHAR-[A-Z0-9]+(-[A-Z0-9]+)*$/, locations: /^LOC-[A-Z0-9]+(-[A-Z0-9]+)*$/, props: /^PROP-[A-Z0-9]+(-[A-Z0-9]+)*$/ };
const HEX = /^#[0-9A-Fa-f]{6}$/;
const nrm = (s) => String(s ?? '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\*+/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

// The fingerprint of a character's profile: the words of their section, whatever its markup or spacing. The design carries
// the one it was made from, so a profile that changed, in this film or since the film a design was taken from, shows.
export const profilePrint = (section) => (section ? sha256(nrm(section)).slice(0, 12) : 'none');
export const profileOf = (md, c) => profilePrint(characterSection(md, c.name, c.id));
function profileList(md) {
  const heads = String(md || '').split(/\r?\n/).map((x) => /^##\s+(.+)$/.exec(x)?.[1] ?? /^(?:[-*]\s+)?\*\*([^*]+)\*\*/.exec(x)?.[1]).filter(Boolean);
  return [...new Set(heads.map((h) => h.trim().replace(/:$/, '')))].filter((h) => !/\.$/.test(h)).map((h) => { const s = characterSection(md, h.split(/\s[—–-]\s/)[0], ''); return s ? `- ${h}: ${profilePrint(s)}` : null; }).filter(Boolean);
}

// ---- The film's own look and laws (Owner 2026-12-26): both optional, both from the script or the Owner's words -------
// style {look, quote | owner_quote}: one visual style for every image and clip; without it a film is photoreal.
// world [{seen, quote, places?}]: a law of nature that is not ours, as a camera sees it. A film with neither keeps its
// prompts to the letter.
const styleOf = (spec) => (filled(spec?.style?.look) ? noDot(spec.style.look) : null);
export const filmInStyle = (film, spec) => (styleOf(spec) ? { ...film, style_line: styleOf(spec), texture_line: null } : film);
export const worldLaws = (spec, places = null) => (Array.isArray(spec?.world) ? spec.world : []).filter((x) => !places || !x.places?.length || x.places.some((p) => places.includes(p))).map((x) => noDot(x.seen));
function styleAndWorldFaults(spec, src) {
  const E = []; const err = (w, msg) => E.push({ rule: 'RF18', where: `references/references.json ${w}`, msg });
  const quoted = (x, w) => { if (!filled(x?.quote) || !src.includes(nrm(x.quote))) err(`${w}.quote`, 'the words of the script or the characters file this comes from, verbatim'); };
  if ('style' in spec) {
    if (!filled(spec.style?.look)) err('style.look', 'one sentence: medium, line or surface, colour, light, how it moves; or leave `style` out (photoreal live action)');
    if (!filled(spec.style?.owner_quote)) quoted(spec.style, 'style');
  }
  if ('world' in spec && !Array.isArray(spec.world)) err('world', 'a list of {seen, quote, places?}');
  else for (const [i, x] of (spec.world || []).entries()) {
    if (!filled(x?.seen)) err(`world[${i}].seen`, 'what a camera sees because of this law, in one sentence');
    quoted(x, `world[${i}]`);
    if (x?.places !== undefined && (!Array.isArray(x.places) || !x.places.length || x.places.some((p) => !(spec.locations || []).some((l) => l.id === p)))) err(`world[${i}].places`, 'ids of locations of this file; leave it out when the law holds everywhere');
  }
  return E;
}
// The templates below are written for photographs. A film with its own style has the same boards, layouts and checks in
// that style: only the template's words for the medium change, never a word that comes from the spec (a prop may BE a photograph).
const leaves = (x) => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(leaves) : []);
function inFilmStyle(prompt, spec) {
  const look = styleOf(spec); if (!look) return prompt;
  const own = [...new Set(leaves(spec).map(noDot))].filter((t) => /photo|live-action|pencil sketch/i.test(t)).sort((a, b) => b.length - a.length);
  let p = prompt; own.forEach((t, k) => { p = p.split(t).join(`\u0001${k}\u0002`); });
  for (const w of ['sheet', 'photograph', 'board']) p = p.replace(LOC_HEAD.replace('location reference sheet', `location reference ${w}`), `Location reference ${w} of one place, seen with a normal lens at eye level.`);
  p = p.replace(PROP_BOARD_HEAD, 'Reference pictures of one object: accurate shape, proportions, colour and material; any marking or printed text the subject states is shown legibly, exactly as written. Clean, even light on a plain seamless light-grey background.')
    .replace(V2_STYLE, `${look}. The same style in both panels; architecture, light, depth and materials consistent within it.`)
    .replace(CAST_OPEN, 'one person, an original character who does not resemble any real actor, public figure or known character.')
    .replace('real photographs of one real-looking person, an original character who does not resemble any real actor or public figure. Natural skin texture, true-to-life colours, real fabrics.', 'one person, an original character who does not resemble any real actor, public figure or known character.')
    .replace('real photographs of one character that physically stands in front of the camera, an original design', 'one character, an original design').replace(' True-to-life materials, surfaces and colours.', '')
    .replace('Photorealistic live-action character reference board', 'Character reference board').replace('ONE photorealistic cinematic environment', 'ONE environment')
    .replace(/pencil sketch, [^.]*?(?:cinematic colour grade|heavy colou?r grade)/g, 'any other visual style or medium than the one named')
    .replace(/PHOTOGRAPH/g, 'PICTURE').replace(/Photograph/g, 'Picture').replace(/photograph/g, 'picture');
  own.forEach((t, k) => { p = p.split(`\u0001${k}\u0002`).join(t); });
  return p.includes(look) ? p : `VISUAL STYLE of the whole film, kept exactly in this image: ${look}. ${p}`;
}
function underItsLaws(prompt, spec, image) {
  const laws = worldLaws(spec, [String(image).split(/[@.]/)[0]]); if (!laws.length) return prompt;
  const p = prompt.replace('Physically believable architecture', 'Believable architecture').replace(/Keep the floor (?:of the zones )?where people will stand clear\./, 'Keep the places where the characters will be clear.');
  const text = `LAWS OF THIS PLACE (they replace ordinary physics; everything in every view obeys them): ${laws.join('; ')}. `;
  const at = p.indexOf('CURRENT ENVIRONMENT STATE:'); return at < 0 ? `${text}${p}` : p.slice(0, at) + text + p.slice(at);
}
// For the contract and the direction of a scene: what this film has that the handbooks cannot know.
export function filmNature(spec, { who = null, places = null } = {}) {
  const laws = worldLaws(spec, places); const others = (spec?.characters || []).filter((c) => isViews(c) && isParts(c) && (!who || who.includes(c.id)));
  const rows = [
    styleOf(spec) ? `Visual style of the film: ${styleOf(spec)}. Acting, light and camera work in this style.` : '',
    laws.length ? `Laws of this world, instead of ordinary physics (every action, object and pose obeys them; the code prints them in the prompt):\n${laws.map((x) => `- ${x}`).join('\n')}` : '',
    others.length ? `Not built like a person. Each acts only with the body it has: never a face, eyes, hands, breath or a human gesture that is not listed. Leave \`posture\` out where none of its words is true of this body, and say in \`phrase\` how it is there.\n${others.map((c) => `- ${c.name} (${c.id}), ${noDot(c.subject)}. ${Object.entries(c.design.parts).map(([k, t]) => `${humanAttr(k)}: ${noDot(t)}`).join('. ')}. At rest: ${end(c.design.at_rest)} How it shows what it feels: ${end(c.design.idea)}`).join('\n')}` : '',
  ].filter(Boolean);
  return rows.length ? `\n## This film\n${rows.join('\n')}\n` : '';
}

export function specIds(spec) {
  const ids = [];
  for (const c of spec.characters || []) ids.push(c.id);
  for (const l of spec.locations || []) ids.push(l.id);
  for (const p of spec.props || []) ids.push(p.id);
  return ids;
}

// references/2: boards per look and per location state, anchors with zones, two camera views, reference classes. Old
// character images can stay as they are ("legacy-sheet").
export function validateReferenceSpecV2(spec, { sourceText, speakers = [], charMd = null }) {
  const E = []; const W = []; const at = (w) => `references/references.json ${w}`;
  const src = nrm(sourceText);
  if (spec.schema !== 'references/2') E.push({ rule: 'RF0', where: at('schema'), msg: 'schema must be "references/2"' });
  E.push(...styleAndWorldFaults(spec, src));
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
      for (const c of [...(Array.isArray(x.colours) ? x.colours : [])]) if (!c.part || !HEX.test(c.hex || '') || !c.desc) E.push({ rule: 'RF3', where: w('colours'), msg: 'each colour: {part, hex "#RRGGBB", desc}' });
    });
  }
  for (const [i, c] of (spec.characters || []).entries()) {
    if (c.colours !== undefined && !Array.isArray(c.colours)) E.push({ rule: 'RF3', where: at(`characters[${i}].colours`), msg: 'colours: a list of {part, hex, desc}' });
    if (!c.name || !c.subject) E.push({ rule: 'RF4', where: at(`characters[${i}]`), msg: 'name and subject ("one adult woman, age 30") are required' });
    if (!isParts(c)) { for (const k of CHAR_DESIGN) if (!c.design?.[k]) E.push({ rule: 'RF4', where: at(`characters[${i}].design.${k}`), msg: `${k} is required` }); continue; }
    const d = c.design; const dw = (k) => at(`characters[${i}].design.${k}`);
    for (const k of Object.keys(d)) if (!DESIGN_KEYS.includes(k)) E.push({ rule: 'RF4', where: dw(k), msg: `"${k}" is not a design field (${DESIGN_KEYS.join(', ')}); what the body has is a part` });
    for (const k of ['idea', 'at_rest']) if (!filled(d[k])) E.push({ rule: 'RF4', where: dw(k), msg: `${k} is required` });
    if (!d.parts || typeof d.parts !== 'object' || Array.isArray(d.parts) || !Object.keys(d.parts).length || Object.values(d.parts).some((v) => !filled(v))) E.push({ rule: 'RF4', where: dw('parts'), msg: 'parts: {<a part this character has>: "what a camera sees of it"}, at least one' });
    if (charMd !== null) {
      const now = profileOf(charMd, c);
      if (d.profile !== now) E.push({ rule: 'RF17', where: dw('profile'), msg: filled(d.profile) && d.profile !== 'none' ? `the profile of ${c.name} is not the one this design was made from (${d.profile}): read it again, redo what no longer fits the character, then write "${now}"; a design that changed needs its images made again` : `profile: the fingerprint of the profile this design was made from, "${now}"` });
    }
  }
  for (const [i, l] of (spec.locations || []).entries()) {
    for (const k of ['place', 'plan', 'light', 'zones']) if (!l[k]) E.push({ rule: 'RF5', where: at(`locations[${i}].${k}`), msg: `${k} is required` });
  }
  for (const [i, p] of (spec.props || []).entries()) {
    if (!p.subject || !p.colours || !p.views?.main || !p.views?.details) E.push({ rule: 'RF6', where: at(`props[${i}]`), msg: 'subject, colours, views {main, details} are required' });
  }
  const imageIds = new Set([...(spec.characters || []).flatMap((c) => [c.id, ...(c.looks || []).filter((k) => k.key !== 'base').map((k) => `${c.id}@${k.key}`)]), ...(spec.props || []).flatMap((p) => [p.id, ...(p.state_boards || []).map((b) => `${p.id}@${b.state}`)])]);
  for (const [i, p] of (spec.props || []).entries()) if ('pictures' in p) {
    if (!Array.isArray(p.pictures) || !p.pictures.length) { E.push({ rule: 'RF8', where: at(`props[${i}].pictures`), msg: 'pictures: a list of {id, as}' }); continue; }
    for (const [k, x] of p.pictures.entries()) if (!imageIds.has(x?.id) || x.id.split('@')[0] === p.id || !String(x?.as || '').trim()) E.push({ rule: 'RF8', where: at(`props[${i}].pictures[${k}]`), msg: 'pictures {id: a character, look or prop of this spec that has an image, as: who or what it is in the picture}' });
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
      // A state the Resolver can never choose: with no claim and no time of its own, base always fits as well and comes
      // first, so its image is made and never bound (2026-12-18: three boards of a flooding place, all unused).
      if (s.key !== 'base' && !Object.keys(s.depicts || {}).length && !s.time) E.push({ rule: 'RF8', where: w(`[${k}].depicts`), msg: `state ${s.key} can never be chosen: say what makes it true in depicts {PROP-ID: "present" | "absent" | {state}} (water, power, a door: a fixture prop with states that a beat changes), or time for another hour` });
      if (s.key !== 'base' && !s.delta && !s.light) E.push({ rule: 'RF8', where: w(`[${k}].delta`), msg: 'a state image needs `delta`: what differs from the base image' });
      for (const [id, v] of Object.entries(s.depicts || {})) {
        if (!propIds.has(id)) E.push({ rule: 'RF8', where: w(`[${k}].depicts`), msg: `${id} is not a prop of this spec` });
        const okv = v === 'absent' || v === 'present' || (v && typeof v === 'object' && ['present', 'at', 'state'].some((f) => f in v) && Object.keys(v).every((f) => ['present', 'at', 'state'].includes(f)));
        if (!okv) E.push({ rule: 'RF8', where: w(`[${k}].depicts.${id}`), msg: 'depicts value: "absent" | "present" | {present?, at?, state?}' });
      }
    });
  }
  const old = (spec.characters || []).filter((c) => c.design && !isParts(c)).map((c) => c.id);
  if (old.length && charMd !== null) W.push({ rule: 'RF17', where: at('characters'), msg: `designs in the form of the films before 2026-12-26, not checked against the profiles: ${old.join(', ')}` });
  checkSpecV2(spec, at, propIds, E, W);
  const charIds = new Set((spec.characters || []).map((c) => c.id));
  const missing = speakers.filter((s) => !charIds.has(s));
  if (missing.length) W.push({ rule: 'RF7', where: at('characters'), msg: `speakers with no character entry: ${missing.join(', ')} (no image: a contract that lists them in its characters places them in a shot, said in words)` });
  return { errors: E, warnings: W };
}

// ---- references/2  ----------------------------------------------------------------
// char-board-5/v1: the five views of a body built like a person's. views-board/v1: any other body, in the views it needs.
// group-board/v1 (Owner 2026-12-29): one image of a few unnamed people who are always seen together (the men at a table), so
// that they are the same people in every clip. Each part of the design is one of them.
export const CHAR_LAYOUTS = ['char-board-5/v1', 'views-board/v1', 'group-board/v1', 'legacy-sheet'];
export const isGroup = (c) => c?.board?.layout === 'group-board/v1';
export const LOC_LAYOUTS = ['env-board-2/v1'];
export const REFERENCE_CLASSES = ['reference_required', 'text_eligible', 'optional'];
export const TRAIT_CLASSES = ['permanent_identity', 'stable_design', 'removable_attachment', 'held_prop'];
const KEY_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const ATTR_RE = /^[a-z][a-z0-9_]*$/;
const RESERVED_ATTRS = ['scene_presence', 'anchor', 'posture', 'facing', 'look'];

export const lookImageId = (id, key) => (key === 'base' ? id : `${id}@${key}`);

function checkSpecV2(spec, at, propIds, E, W) {
  const err = (rule, where, msg) => E.push({ rule, where: at(where), msg });
  for (const [i, c] of (spec.characters || []).entries()) {
    const w = (f) => `characters[${i}]${f ? '.' + f : ''}`;
    const layout = c.board?.layout;
    if (!CHAR_LAYOUTS.includes(layout)) err('RF9', w('board.layout'), `board.layout must be ${CHAR_LAYOUTS.map((x) => `"${x}"`).join(' or ')} (an old character image kept as it is)`);
    if (layout === 'views-board/v1' && (!isParts(c) || !Array.isArray(c.board.views) || c.board.views.length < 2 || c.board.views.length > 5 || c.board.views.some((v) => !filled(v)))) err('RF9', w('board.views'), 'views-board/v1: a design with parts, and views: 2-5 texts, the first the whole body, each what that photograph shows and from where');
    if (isGroup(c) && (!isParts(c) || Object.keys(c.design.parts || {}).length < 2 || Object.keys(c.design.parts || {}).length > 6 || (c.looks || []).some((l) => l?.key !== 'base') || c.evolves_from || c.board.source_sheet || c.design.form)) err('RF9', w('board'), 'group-board/v1: a design with 2-6 parts, each part one person of the group (age, face, build, hair, clothes); no look other than base, no form, evolves_from or source_sheet: somebody the script changes or singles out is a character of their own');
    if (layout !== 'views-board/v1' && c.board?.views !== undefined) err('RF9', w('board.views'), 'views are for "views-board/v1"; the other layouts have their own');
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
      if (lk?.changes !== undefined && (!Array.isArray(lk.changes) || !lk.changes.length || lk.changes.some((x) => !IDENTITY.includes(x) && !(isParts(c) && x in (c.design.parts || {}))) || (lk.key === 'base' && !samePersonAs(c, spec)))) err('RF10', lw('changes'), `changes: a non-empty list of ${IDENTITY.join('|')} or of the design's own parts (what this look changes in the person, e.g. a flashback: age, build); on base only with board.source_sheet = another character's board`);
      if (!KEY_RE.test(lk?.key || '')) err('RF10', lw('key'), 'key: lower-case words joined by "-"');
      if (keys.has(lk?.key)) err('RF10', lw('key'), `duplicate look ${lk?.key}`);
      keys.add(lk?.key);
      if (lk?.key !== 'base' && layout === 'legacy-sheet') err('RF9', lw('key'), 'a legacy-sheet character keeps its one existing image (look "base"); a new look is a board edited from an approved base board');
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
  // RF19: forms of one body. The link, what changes and how far are said; everything else is the same text as in the form
  // before, so the prompt can never describe the body twice in two ways.
  const people = spec.characters || []; const viewed = (c) => isParts(c) && isViews(c) && c.design.parts && typeof c.design.parts === 'object';
  for (const [i, c] of people.entries()) {
    const w = (f) => `characters[${i}]${f ? '.' + f : ''}`; const e = c.evolves_from;
    if (e === undefined) {
      const twin = viewed(c) && people.slice(0, i).find((x) => viewed(x) && Object.entries(c.design.parts).filter(([k, v]) => x.design.parts[k] === v).length * 2 >= Object.keys(c.design.parts).length);
      if (twin) err('RF19', w('evolves_from'), `${c.id} has the body of ${twin.id} in the same words but no link to it, so it would be drawn a second time from text alone: evolves_from {id: "${twin.id}", changes, degree}, or a body of its own`);
      continue;
    }
    if (!e || typeof e !== 'object' || Array.isArray(e) || Object.keys(e).some((k) => !['id', 'changes', 'degree', 'with'].includes(k))) { err('RF19', w('evolves_from'), 'evolves_from: {id, changes: [parts], degree, with?: {id, takes}}'); continue; }
    const [pid, look] = String(e.id || '').split('@'); const from = people.slice(0, i).find((x) => x.id === pid);
    if (!from) { err('RF19', w('evolves_from.id'), `"${e.id}" must be a character listed before ${c.id} (the form before this one, its image is made first)`); continue; }
    if (look !== undefined && !(from.looks || []).some((l) => l.key === look && l.key !== 'base')) err('RF19', w('evolves_from.id'), `${pid} has no look "${look}"`);
    if (!isParts(c) || !isParts(from) || c.board?.source_sheet || c.board?.layout === 'legacy-sheet') { err('RF19', w('evolves_from'), 'both forms need a design with parts, and the later one a new board without source_sheet (its source is the form before it)'); continue; }
    if (e.with !== undefined) {
      const [who, wl] = String(e.with?.id || '').split('@'); const other = people.slice(0, i).find((x) => x.id === who);
      if (!other || who === pid || (wl !== undefined && !(other.looks || []).some((l) => l.key === wl && l.key !== 'base'))) err('RF19', w('evolves_from.with.id'), `"${e.with?.id}" must be a character (or a look of one) listed before ${c.id}, other than ${pid}`);
      if (!filled(e.with?.takes)) err('RF19', w('evolves_from.with.takes'), 'takes: the few elements of that body this form has, as a camera sees them');
    }
    // A person who takes elements of another body (Owner 2026-12-28). A remark, never a stop: a change of one arm only is a design too.
    if (e.with !== undefined && castingOf(from)) {
      const same = ['face', 'wardrobe'].filter((k) => from.design.parts?.[k] && c.design.parts?.[k] === from.design.parts[k]);
      const none = [castingOf(c) ? null : 'casting', formOf(c) ? null : 'form'].filter(Boolean);
      if (formOf(c) ? same.length || none.length : !same.length) W.push({ rule: 'RF19', where: at(w('design')), msg: `${c.id}: a whole body that changed${none.length ? `, without ${none.join(' and ')}` : ''}${same.length ? `, with the ${same.join(' and ')} of ${pid} untouched` : ''}: this is what made such images look like a costume. Right as it is only when the script wants it` });
    }
    if (!filled(e.degree)) err('RF19', w('evolves_from.degree'), 'degree: how far this form is from the one before, in one sentence a camera can check');
    const now = c.design.parts || {}; const old = from.design.parts || {}; const ch = Array.isArray(e.changes) ? e.changes : [];
    if (!ch.length || ch.some((k) => !(k in now) && !(k in old))) err('RF19', w('evolves_from.changes'), 'changes: the names of the parts that are new, different or gone, at least one');
    for (const k of new Set([...Object.keys(old), ...Object.keys(now)])) if (!ch.includes(k) && old[k] !== now[k]) err('RF19', w(`design.parts.${k}`), `not in changes, so its text must be that of ${pid} to the letter (or name it in changes)`);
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
    // Time of day (P4, 2026-12-15): the resolver never binds a board at an hour it does not show.
    const timeOk = (t) => [].concat(t ?? []).length > 0 && [].concat(t).every((x) => [...TIMES, 'any'].includes(x));
    if (!timeOk(l.time)) err('RF15', w('time'), `time: the time of day its board shows: ${TIMES.join(' | ')}, a list of them, or "any" (no window: the same light at every hour)`);
    for (const [k, st] of (Array.isArray(l.states) ? l.states : []).entries()) if (st?.time !== undefined) {
      if (!timeOk(st.time)) err('RF15', w(`states[${k}].time`), `time: ${TIMES.join(' | ')}, a list of them, or "any"`);
      if (st.key !== 'base' && !String(st.light || '').trim()) err('RF15', w(`states[${k}].light`), 'light: the light of the same place at this time (its sources, what the windows show)');
    }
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
  // A picture that is not the present has one look for the whole film (a vision, a memory, a feed): contract displays[].device.
  if ('devices' in spec && !Array.isArray(spec.devices)) err('RF16', 'devices', 'devices: a list of {id, look}');
  for (const [i, d] of (Array.isArray(spec.devices) ? spec.devices : []).entries()) {
    if (!KEY_RE.test(d?.id || '') || spec.devices.some((o, k) => k < i && o?.id === d.id)) err('RF16', `devices[${i}].id`, 'id: lower-case words joined by "-", each once');
    const n = String(d?.look || '').trim().split(/\s+/).filter(Boolean).length;
    if (!n || n > 35) err('RF16', `devices[${i}].look`, 'look: how the audience tells it from the present, at most 35 words');
  }
  for (const [i, p] of (spec.props || []).entries()) if (!REFERENCE_CLASSES.includes(p.reference_class)) err('RF13', `props[${i}].reference_class`, `reference_class must be ${REFERENCE_CLASSES.join(' | ')}`);
}

const colourList = (cs) => cs.map((c) => `${c.part.toUpperCase()} — ${c.hex.toUpperCase()} — ${c.desc}`).join(' ');
const end = (s) => String(s).trim().replace(/[\s.]+$/, '') + '.';

const LOC_HEAD = 'Photorealistic location reference sheet of a real place in use, photographed on location by a film location scout with a normal lens at eye level: true-to-life color and white balance, real materials with their texture and age (wood grain, worn edges, scuffs at thresholds and handles, marks on glass, the slight unevenness of real walls and floors), depth from foreground to background, light that comes from visible sources with natural falloff and shadow. Not an advertisement, not an architectural or real-estate photograph, not a 3D render.';
// Prop board (Owner, 2026-11-29): two photographs that fill a 16:9 frame, with no text but the object's own markings;
// the real size is said in words (the subject), never drawn.
const PROP_BOARD_HEAD = 'Photorealistic product reference photographs of one real physical object for a live-action film: accurate shape and proportions, true-to-material color, clear surface texture and material detail; any marking or printed text the subject states is shown legibly, exactly as written. Clean, even studio light with soft natural shadows on a plain seamless light-grey background.';
const PROP_BOARD_AVOID = 'pencil sketch, drawing, line art, illustration, painting, monochrome, grayscale, cartoon, anime, 3D render look, heavy color grade, any text that is not on the object (labels, captions, panel or view titles, letters or numbers naming the panels, a scale note, a ruler or scale bar), empty or blank panels, wide margins or unused background, a third panel, color swatches, a palette strip, hands, fingers, people, scene background, watermark, signature';
export const STATE_BOARD_WHY = ['evidence', 'design', 'continuity'];
// A prop state board: an edit of the approved prop board; the same object, changed only as the state says.
export function propStatePrompt(p, b) {
  return `Edit the supplied approved prop board ${p.id} (image 1). Image 1 is the only source of this object's design: shape, materials, colours, printed text and proportions. Keep exactly as in the input: the board layout, every view, camera, light and background. Change only this, the same way in every view: the object is now ${b.state}: ${end(b.phrase)} Same single object, not a copy; no hands, no people, no scene. AVOID: a different object, a changed layout, any change not named here.`;
}
// A picture in the film (a snapshot, a team photograph) shows people and things that have their own images: `pictures` [{id, as}] makes
// those images its inputs, or the face the story must recognise is another man's in every picture (2026-12-30).
const picturesText = (p) => ((p.pictures || []).length ? ` REFERENCE IMAGES, for what the picture shows: ${p.pictures.map((x) => `@${x.id} = ${noDot(x.as)}`).join('; ')}. The people and things in the picture are these same ones, recognisably; take nothing else from those images (no board layout, panels, background or pose).` : '');
export function propBoardPrompt(p) {
  return `${PROP_BOARD_HEAD}${picturesText(p)} SUBJECT: ${end(p.subject)} TRUE COLORS (on the object only): ${end(p.colours)} The object is alone: no hands, no fingers, no people, no scene, and nothing beside it for scale (no ruler, scale bar or comparison object). BOARD LAYOUT: one 16:9 landscape image (1920x1080) filled edge to edge by photographs of this same object, separated by one thin white vertical gutter, no outer margin. LEFT PHOTOGRAPH (about 60 % of the width, full height): ${end(p.views.main)} The object fills about 80 % of this photograph's height, centered. RIGHT COLUMN (about 40 % of the width, full height): ${end(p.views.details)} Each close-up is its own photograph filled by the object; two close-ups are stacked with one thin white gutter, each filling half of the column; one close-up fills the whole column. Every photograph is filled by the object: no empty area, no third panel. NO TEXT on the board other than the markings on the object itself: no labels, captions, panel letters, view titles or scale notes. AVOID: ${PROP_BOARD_AVOID}.`;
}

// films read references/2 (validateReferenceSpecV2): boards
// per look and per location state, anchors, two board views, reference classes. Text only (F1).
export function referenceSpecBriefV11({ film, script, specRel, charMd = null }) {
  const speakers = [...new Set(script.scenes.flatMap((s) => s.beats.filter((b) => b.kind === 'line').map((b) => `${b.speakerLabel} → ${b.speaker}${b.channel ? ` (${b.channel})` : ''}`)))];
  const scenes = script.scenes.map((s) => `- ${s.key}: ${s.heading}${s.listed?.length ? ` — listed: ${s.listed.join(', ')}` : ''}`);
  return `# Brief: Reference spec (references/2)

Write \`${specRel}\` (one JSON file, \`"schema": "references/2"\`). It is the only place where people, places and props get their look and their board: the pipeline turns it into board prompts (\`reference-prompts/\`), the Owner makes the boards, and every Scene Contract uses these IDs, anchors and looks. First read in full the characters file \`${film.source.characters}\` and the script \`${film.source.script}\`.

Style: **photoreal live-action** for every character, location and prop, never a sketch, drawing or illustration, unless the script, the characters file or the Owner names another look for the film (drawn animation, stop motion, ink ...). Then write \`style\` {look, quote}: \`look\` one sentence that holds for every image and every clip (medium, line or surface, colour, light, how it moves; no lens, no artist, studio or film title), \`quote\` the words that say so, or \`owner_quote\` the Owner's. Where this brief says photographed, read: made in that style. Never choose a style yourself. Every character is original and does not resemble any real actor, public figure or known film character. Photoreal is how it is photographed, not what may exist: a being, a place or a law of nature the script invents is shown as if it stood in front of the camera, by the script's rules and not by ours.

World: when the script gives the film or a place a law of nature that is not ours (things fall upward, sound can be seen, water keeps a shape), write \`world\` [{seen, quote, places?}], one entry per law: \`seen\` what a camera sees because of it, by the things it happens to and which way they go ("every loose thing falls up: ropes, hair and chains stand straight up from where they are tied"), \`quote\` the words that say so, \`places\` the LOC ids it holds in (left out: everywhere). The code prints it for every image of those places and every clip there; \`place\` and \`plan\` are written by the same law, each object the way the law leaves it. Ordinary physics, magic that happens once and a feeling are not laws: no entry.

## Scenes (from the script)
${scenes.join('\n')}

## Speakers (label -> character id)
${speakers.join('\n') || '- none'}

## Profiles (section of the characters file -> fingerprint)
${profileList(charMd).join('\n') || '- none'}

## Characters
- One entry for every character seen on screen: a person, a machine, a creature, or anything else that acts in the story (a voice only heard needs none). id = \`CHAR-<NAME>\`, stable. \`name\`, \`subject\` ("one adult woman, age 30"; "one salvage robot the height of a child"), \`source_quotes\` (verbatim lines that state age, look, clothes, build, nature or role, not an action or a passing state; the validator checks each), \`design\` {idea, casting | form, parts, at_rest, profile}, \`evolves_from\`?, \`colours\` [{part, hex "#RRGGBB", desc}], \`back_view_because\`?.
- \`idea\` comes first and is never printed: this character's weight in the story (lead, main opponent, supporting, background); what the audience should feel at first sight, and what it finds out later; the two states furthest apart it has to play, and by what in its body each will show. Every part below serves it. Name its instrument, the part that will carry most of the acting: it is large and clear enough to read from across a room, it can visibly move, and \`board.detail\` or a view shows it from close by (a garment or a prop only when the story turns on it). A being without a face needs one that turns, bows, opens, lifts, dims or sinks. A lead or a friend is somebody the audience wants to be near at first sight; a lead the audience has to trust must not look like a threat at rest.
- \`parts\` {name: one or two sentences}: the lasting body and what is worn, in the parts this character really has, named by you. A person has an age, a face, a build, hair, a wardrobe; another being has what the script and its world give it, and never a face, eyes, a mouth, bones or limbs only because people do. Say its real size, and an age as the source gives it, not older. Each text is what a camera sees: shape, proportion, spacing, material, colour, wear. Not the story, a trait, a comparison or a feeling: "watchful eyes" or "holds a joke back" locks one mood in or draws nothing; the set of the lids, the width and corners of the mouth, the weight of a plate can be drawn.
- \`casting\` (every adult; left out for a child, who is simply a natural, likeable child of that age, and for a being without a human body): one sentence, printed first on the board. The whole film is cast as a commercial screen drama casts it: every part, small ones too, is played by an actor the audience enjoys looking at, at the age the source gives. Say in visible words what makes this one good to look at (the line of the face, the eyes, the mouth, the bearing), and use a plain word for it: beautiful, handsome, striking, elegant, distinguished, charming. A lead is the most compelling face of the film; a love rival or an opponent is attractive in another way; an older person is a handsome older person; a comic or a rough part has a face with charm. Do not make them models, younger than their age, or alike: each has a face, a build and a beauty of their own, and two parts of one film are never described with the same words.
- \`form\` (every being without a human body; left out for a person): one or two sentences, printed first on the board: the single shape its whole body makes. Find it before any part, in this order. (1) What the script lets it do, how it moves, what it does to people: which body would have to grow for that? Push that one organ or proportion far past any animal, and let the rest of the body shrink, bend or serve. (2) Fill the outline in black, a thumb high: it is known at once, it is no animal, golem, dragon or lizard we have seen, and no other being of this film has it. (3) Its material behaves: how it opens, slides, folds, lights or sounds, and why the body needs that. (4) One mark is known from across a street and also in the dark. Strange comes from proportion, joints and structure, never from a count: no extra horns, eyes, teeth, spikes or patterns the script does not have, and nothing set on a body it does not grow from. Everything the script says of it stays true, and so does what the audience should feel: a gentle one is strange and still wanted near.
- \`parts\` of such a being carry that form out and are countable: how many limbs, joints, fingers, plates or bones, how long each is against another, where each begins and ends, and what it does not have (no tail, no ears). What is left open is drawn differently in every image.
- \`face\`, \`build\` and \`hair\` carry that casting out: features that sit well together, clear living eyes, shaped brows, healthy skin, hair that is cared for and frames the face. Work, poverty, grief or a hard past are told by clothes, wear and hands, never by a plainer, wider, tired or older face. Pores, wrinkles, dark circles, blemishes, crooked teeth, a heavy or uneven feature: only when a source line names it. A build the source names (sturdy, big, thin) stays, and is attractive as it is. What the sources say always stands.
- Before you finish, read the adults side by side: a lead is not outshone by another part; if one is, make the lead stronger, never the other plainer. Characters who share scenes are told apart at a glance, also from behind and in poor light, by outline and main colour.
- \`at_rest\`: one sentence, in terms of its own body: how strangers first meet this character, awake and with nothing asked of it (a person: gaze, lids, brow, corners of the mouth, how the head sits; another being: what is still, what moves or glows, how it leans). Its own nature shows already: a warm one is warm, a sly one a little amused, a hard one hard. It is the middle the acting starts from, so never the peak of a feeling, and never a phrase that would fit another character of the film.
- \`profile\`: the fingerprint listed above for the section this character comes from ("none" when they have no section). When the profile changes, the pipeline asks for the design to be read again; so it does for a design taken over from another film.
- \`parts\` are the same in every scene. A passing state (bloodshot eyes, a hangover, a fresh cut, sweat, dirt, grief) is played in the video; only when the script keeps it across scenes or changes it is it \`tracked\` with its looks.
- A thing carried in the hand (a phone, a cane, a bag) is never in a part: the board shows empty hands, and the thing is a prop. When a source line you quote names it, add it to \`traits\` as \`held_prop\` and the board leaves it out.
- One person seen at two ages is one identity. Under one id: a look with \`changes\`. Under two ids (the script gives the older self its own name): the second entry comes after the first, has \`board.source_sheet\`: "references/<first id>.png", describes the same bone structure and eye colour, and its \`base\` look lists in \`changes\` what the years changed.
- A being seen in more than one lasting body (it evolves, grows, transforms; a person takes the body of a creature; one individual of a kind carries its own mark) has one id per body, and every later body has \`evolves_from\` {id, changes, degree}: \`id\` the form it comes from ("CHAR-X", or "CHAR-X@look"), listed before it: in a chain the form just before, in a branch the one that branch leaves; a person who turns into a creature comes from that person's own board (the look that shows the marks which stay), never from the creature's, and has \`with\` {id, takes}: \`id\` the creature's board, \`takes\` the few elements of it that grow out of the person (its material, one weapon or limb, its light). How a body that changes is designed: the two lists below. Only when the script itself says that nothing of the person can be seen does the form come from the creature. \`changes\` the names of its parts that are new, different or gone; every other part has the same text as there, to the letter, so put a new mark in a part of its own. \`degree\` one sentence: how far it is from that form and what stays recognisable. Leave \`form\` out unless the outline itself changes; when it does, write the new one. Its image is an edit of those images, made only after the Owner approved them; choose the views of the first form so that the later marks have a place in them.
- **Every body that changes** (\`evolves_from\`). The script decides the kind; these are examples, not a list to choose from, and one film may mix them: the same one grown stage by stage (a person, a machine, an animal), a person joined with another body, one part changed and all the rest untouched (then no \`form\`: the contrast is the design), a body wholly replaced, a decline. What holds for all of them:
  1. The thread. One to three things that never change, by which it is known at every stage: a person's face, the front, the lamps, the colour or an old dent of a machine. Each has a part of its own, with the same text throughout.
  2. The reason. What can it do now that it could not before, or what did it lose? The organ or the piece that does it leads the new design; nothing changes that has no such reason.
  3. The whole row before any single stage. In black outline, side by side: each stage has an outline of its own, the steps are clear and grow towards the last one, and the first leaves room for them. A stage also drops things: the last is the first idea carried to its end, not the first one with the most parts, lights or muscles added.
  4. Each stage is one finished body with one line, in proportion, and has a bearing of its own: \`form\`, \`at_rest\` and, for a person, \`casting\` change with it. A person who grows by himself stays the same actor: what the change did shows in build, stance, skin, hair, eyes and clothes. A machine stays a machine that works: how it stands, what drives, turns, opens and cools it, and its materials, not decoration.
  5. Look for the joke, unless the script wants one: name the everyday thing each part could be taken for (a T-shirt, a skirt, a toy, a costume, an instrument, a small head on a big body), and draw anew whatever has such a name.
- **A person whose whole body joins with another one** (\`with\` and \`form\`; not for the other kinds), on top of that list; what the script says, and the feeling it wants there (a comic or a pitiful change too), stands above it:
  1. The person first. In black outline, from behind and in a wide shot one still sees a person's upright build and bearing, and in the face this very person, bone for bone. It is this person with a few elements of the creature, never the creature with this person's head or eyes.
  2. One image before any part. \`casting\`: what the audience feels at the sight of it, in this person's character (a wall nobody passes, a hunter, an old god). \`form\`: the one line that whole body makes for it. A part that does not serve that line is left out.
  3. Two to four elements of the creature, no more: its material, its strongest limb or organ, its light. Each keeps its use in the story and is redrawn on a person's anatomy, large and simple, following the muscles, in the direction of the line; not many small pieces, not a copy of the creature's part set on.
  4. Head and body are one being. The material climbs the neck and runs out over jaw, cheekbones and temples in shapes of its own; the middle of the face may stay skin, but it takes the tone of the body. Hair and eyes change too. Each border is a gradient or long points, never a rim, a collar line or a cuff.
  5. The proportions of a statue: say how many heads high, the head in proportion to the shoulders, plain joints, hands and feet that belong to that body.
  6. No everyday clothes unless the script shows them: say what covers hips and loins as part of the body.
  7. \`at_rest\`: a stance and a look that belong to this body. The smile and the pose of the other board are never copied. First view: the whole of it, a little from below; second: the face with neck and shoulders, where the join would show.
  8. The marks that stay (a scar, the eyes) are the same in every form, at the same place, stronger than on the person, and readable in a wide shot; of a mark on one side, say that the other side has none.
- \`board.layout\`: \`"char-board-5/v1"\` (a new five-view board of one look, for a body built like a person's: full front, face, profile, back, one detail), \`"views-board/v1"\` with \`views\` (2-5 texts: the photographs that together show any other body, the first the whole of it from where it reads best; each says what is seen, from where, and which way the body points in the picture; every side that has something of its own, or that a later look changes, is seen in one of them) or \`"legacy-sheet"\` (an existing image kept as it is; only look \`base\`), or \`"group-board/v1"\`: a few unnamed people who are always seen together and come back in more than one clip (the men at a table, a crew), one entry and one image for all of them, so that they are the same people every time: \`design.parts\` has one part for each person (2-6: age, build, face, hair, clothes, each plainly unlike the others and unlike the named cast), \`at_rest\` holds for all; no other look. A crowd that passes once needs none. Any other board may add \`detail\` (what the identity-detail view shows) and \`profile_side\` ("left" | "right", default right). \`board.source_sheet\`? (char-board-5/v1 only, film-relative path): the old character image this new base board is made from (its identity source, image 1; never bound as a board).
- \`traits\`? [{text, class: permanent_identity | stable_design | removable_attachment | held_prop}].
- \`tracked\` {attr: {initial, values?}}: only an appearance the script changes and the audience would notice (e.g. coat worn → off). lower_snake_case; never scene_presence, anchor, posture, facing or look. \`initial\` is the value at the film start.
- \`looks\` [{key, depicts, phrase?, occludes?, look_note?, changes?}]: \`base\` shows the film-start values only (with a person who has other looks, give base a \`phrase\` too: a clip that binds another look and returns to base says it in words); a later state is its own look, with \`phrase\` (the short clause the binding line adds, e.g. "coatless, his shirt ripped open down his back") and \`depicts\` {tracked attr: value, PROP-ID: "worn" | "absent"}. A wet, dirty or torn look's \`phrase\` keeps the garment's colour ("her teal scrubs soaked dark teal"), never only "dark" or "black". \`occludes\` {by: a tracked garment this look shows worn, attrs: [tracked attrs it covers completely]}. A garment worn through a scene that the person's other images do not show (an overcoat over the suit) is a tracked attribute with its own look, not only a prop: said in words alone it is lost from shot to shot. No \`outfits\` (they are looks in references/2). A look that changes one side of a body has a \`look_note\` that says, view by view, where in the picture the change is and which views do not show it. Add a look only when a scene needs it. \`changes\` [age|build|face|hair|facial_hair|skin, or a name of \`parts\`]: only for a look that changes the person (a flashback years earlier, a weight change, a shaved head), or for the \`base\` of a person made from another id's board; those change and the rest is kept.

## Locations
- One per place the headings name (id \`LOC-<PLACE>\`): \`name\`, \`source_quotes\`, \`place\`, \`plan\` (size and what is on each side; every door, window and fixed object in one place; a door, window or opening people go through or act at stands in one of the two views, from the side they use it, because the video draws the one it sees), \`light\`, \`zones\` (where people stand), all as the place is when the script plays there (a yard the story has emptied is empty), \`time\`: the time of day the board shows (day | evening | night, a list when one image serves both, or "any" for a place with no window whose light never changes).
- A place the script plays at another time of day too gets one more state for it, only if the script does: {key "night", time "night", light (the same place at that hour: its lamps, what the windows show)}. Its image \`LOC-<PLACE>@night\` is made by changing only the light of the approved board. A scene whose hour no image shows waits for one; the wrong hour is never used.
- \`board.layout\`: \`"env-board-2/v1"\` (two views of one place, joined top/bottom). \`board.generation\`? \`"chain"\` (default: views, state edits, then joined) or \`"one-pass"\` (the whole board of one state in one prompt, only when the Owner asks for it). \`board.source_sheet\`? (film-relative path): an existing location image of another layout that the new board is made from (its design source, never bound as a board); with \`"one-pass"\` it is image 1 of the one board prompt (no views to join). A state's \`edit_of\`? (one-pass only): the key of an approved state whose board this state edits.
- \`anchors\` [{id, zone, level?, desc?}]: the places people and objects stand (lower-case ids; \`desc\` the prompt words, e.g. "on the bottom step"); 1-3 rough areas for a simple place. Positions in contracts use these ids. A seat or a work place that faces one way says what is in front and what is behind ("in the driver's seat, facing the windshield, the bus and its passengers behind"): nothing else tells the video model. A side is named by something seen there ("on the sideboard side of the table"), never by the compass: north and west mean nothing in a picture (they stay in \`plan\`, \`layout\` and \`at\`). The same for the words of \`ground.cameras\`.
- \`ground\`? {rise, cameras: {<id>: {at: [x, y], level?, words}}, fixtures?: {<PROP-id>: [x, y]}} with \`at\`: [x, y] on every anchor (metres, x east, y north): the ground plan shots place their camera on (\`cam\`). \`rise\` = metres of height per anchor \`level\` (0 for a flat place); \`cameras\` = the usual camera places, each with the prompt words for where it stands; \`fixtures\` = where fixed objects stand (a statue). Give it to every place with levels, several rooms or zones, or people facing different ways: without it no camera of a shot there is checked or said.
- \`views\` {primary, secondary}: each {\`camera\` (for the board prompt: where the camera stands, which way it looks, what is left and right), \`label\` (at most 10 words for the video prompt, e.g. "from the square toward the steps"), \`visible_anchors\` [anchor ids]}. The secondary is a real second camera, never a mirrored copy. Every place people play at is seen in one of the two with what surrounds it; a camera standing at a place does not show it. With \`layout\`, \`camera\` says only where it stands and looks, and \`visible_anchors\` lists the places that view is for: every place the film plays at is listed in at least one of the two. The code turns the camera to hold them.
- \`states\`? [{key, depicts {PROP-ID: "absent" | "present" | {present?, at?, state?}}, delta? (what differs from base, for the board prompt: only place, size, facing and state; never the look of a \`reference_required\` prop, whose own image is its design), phrase? (short clause for the binding line)}], with \`base\` = what the location's own board shows. What the script changes about a place and the audience must see (water, power, fire, wreckage, a main door, what is outside the windows of a vehicle) is a \`fixture\` prop with \`states\`; a look of the place that lasts beyond the segment that changes it gets a state whose \`depicts\` names that prop state, and \`base\` then names the starting one. The code chooses the image by these claims alone: a state without them is refused. \`adjoins\`? [other LOC ids of one physical place].

## Props
- Every object the script makes matter (handled, passed, read, torn), id \`PROP-<THING>\`: \`subject\` (shape, material, size, any printed text verbatim), \`colours\` (text), \`views\` {main, details}. All three describe one object in one state, its \`default_state\`: one image cannot show before and after. What a later state looks like is written only in that state's \`phrase\`.
- \`reference_class\`: \`reference_required\` only for an object the audience must recognise as this very one in two or more scenes (or whose marking they read there); every other object, one seen in a single scene included, is \`text_eligible\` (only the kind of object matters: it gets no image and the video prompt says it in words) or \`optional\`. Each image is one the Owner makes by hand (Owner 2026-12-13).
- \`persistence\`? fixture | personal | loose; \`default_state\`? one lower-case word (e.g. standing).
- \`pictures\`? [{id, as}] for a photograph, a painting or a poster that shows people or things of this film: the image (a character, a look, a prop) and who or what it is in the picture ("the groom, thirty years younger"); those images become its inputs, so the face the story recognises is the same one. A picture of nobody and nothing of the film has none.
- \`state_boards\`? [{state (of \`states\`, not the default), why evidence|design|continuity, phrase}]: an image of the object in a later state, decided by need, not by how often it appears: \`evidence\` the audience must read the changed object (a torn or mended document), \`design\` the change is too large for words to keep the same object (burnt, rebuilt), \`continuity\` it must match across cuts and the model would redraw it differently. A small change words can carry (open, folded once, a cup now empty) gets none. One appearance can be enough.

## Pictures that are not the present
- \`devices\`? [{id, look}]: only when the film keeps returning to pictures that are not the present (visions, memories, a game, a camera feed): one entry per kind. \`look\` (at most 35 words): how the audience knows it at first glance from the real place, the same every time: the surface or edge it lives in, its light, colour and sound, what the real place never has. A contract's display names it (\`device\`) and the code prints it with that picture.

Facts come from the source; everything else is a design decision, listed for the Owner in \`_notes\`. Do not add events, people or objects the script does not have.${''}

## Shape
{ "schema": "references/2", "style"?, "world"?, "characters": [{ "id", "name", "subject", "source_quotes": [], "design": {...}, "colours": [], "board": { "layout" }, "traits"?, "tracked"?, "looks"? }], "locations": [{ "id", "name", "source_quotes": [], "place", "plan", "light", "time", "zones", "board": { "layout": "env-board-2/v1" }, "anchors": [], "views": { "primary": { "camera", "label", "visible_anchors" }, "secondary": {...} }, "states"? }], "props": [{ "id", "source_quotes": [], "subject", "colours", "views": { "main", "details" }, "reference_class", "persistence"?, "default_state"? }] }
`;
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
  return t ? noDot(t.text) : 'one distinctive identity detail of this person from the brief (never a held object, never small removable jewellery)';
}
// A board shows a neutral pose with empty hands (asset system §3.3, §3.4): posture and silhouette describe how
// the person stands and moves (acting, for the video prompt), so they stay out; a held prop is cut from the
// wardrobe sentence and from the colour list.
const BOARD_SKIP = new Set(['posture', 'silhouette']);
const withoutHeld = (s, held) => held.reduce((t, h) => t.split(`, and ${h}`).join('').split(`, ${h}`).join('').split(` and ${h}`).join(''), String(s));
// The head noun of a phrase: "a plain hickory walking cane with a worn crook handle" -> "cane".
// The head noun ends before a size ("bench about 1.2 m wide", "case 70 cm square"): its last word is not the thing.
const headNoun = (s) => noDot(s).split(/\s+(?:(?:completely|fully|partly|half)\s+)?(?:wrapped|covered|filled|lettered|printed)\b|\s+(?:with|of|holding|that|which|on|in|about)\s+|\s+(?=\d)|[,;:]/)[0].trim().split(/\s+/).pop().toLowerCase();
// Board only: cut the clauses that put a held prop in his hands ("walks with a cane and", "on a cane", ", a cane")
// from the subject and source lines; the spec and the video prompts keep them. The prop is then named once.
const reEsc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function withoutHeldMentions(s, nouns) {
  return nouns.reduce((t, n) => t
    .replace(new RegExp(`,\\s*(?:and\\s+)?(?:(?:a|an|the|his|her|their) (?:[\\w-]+ ){0,3})?${reEsc(n)}s?\\b`, 'gi'), '')
    .replace(new RegExp(`\\s*\\b(?:(?:walks|walking|leans|leaning|limps|limping)\\s+)?(?:with|on) (?:a|an|the|his|her|their) (?:[\\w-]+ ){0,3}${reEsc(n)}s?\\b(?: and)?`, 'gi'), ''), String(s));
}
function identityText(c, spec) {
  const held = heldOf(c); const nouns = held.map(headNoun);
  if (evolved(c)) return evolutionText(c, spec);
  const own = isParts(c) ? Object.entries(c.design.parts).map(([k, v]) => `${k.replace(/_/g, ' ').toUpperCase()}: ${end(withoutHeld(v, held))}`).join(' ') : null;
  const brief = own ?? ['role', 'status', ...CHAR_DESIGN.slice(1)].filter((k) => c.design?.[k] && !BOARD_SKIP.has(k)).map((k) => `${DESIGN_LABEL[k]}: ${end(k === 'wardrobe' ? withoutHeld(c.design[k], held) : c.design[k])}`).join(' ');
  // A design made of parts already holds what the sources say; quoted, a line about a later look would be drawn on the base.
  const quotes = !isParts(c) && (c.source_quotes || []).length ? ` FROM THE CHARACTER SOURCE (identity facts to preserve; any action or walk in these lines is acted in the video, not posed on this board): ${end(c.source_quotes.map((q) => withoutHeldMentions(q, nouns)).join('; '))}` : '';
  const cols = (c.colours || []).filter((x) => !held.some((h) => new RegExp(`\\b${reEsc(x.part)}\\b`, 'i').test(h)));
  const colours = cols.length ? ` COLOUR FIDELITY (the photographs carry the colours, no swatch panel): ${colourList(cols)}.` : '';
  return `SUBJECT: ${end(withoutHeldMentions(c.subject || c.name || c.id, nouns))}${castingOf(c) ? ` CASTING: ${end(castingOf(c))}` : ''}${formOf(c) ? ` FORM, the one shape the whole body makes and the first thing seen: ${end(formOf(c))}` : ''}${quotes}${brief ? ` DESIGN BRIEF: ${brief}` : ''}${colours}`;
}

// A later form of a body (evolves_from {id, changes, degree}, src/forms.mjs): image 1 is the approved image of the form
// before it. Kept parts are its own words (RF19 holds both texts equal); only the parts in `changes` are described anew.
const evolved = (c) => (c?.evolves_from?.id ? c.evolves_from : null);
const formOf = (c) => (isParts(c) && typeof c.design.form === 'string' && c.design.form.trim()) || null;
const formBefore = (c, spec) => (spec?.characters || []).find((x) => x.id === String(evolved(c)?.id).split('@')[0]) || null;
function evolutionText(c, spec) {
  const e = evolved(c); const was = formBefore(c, spec); const old = was?.design?.parts || {}; const now = c.design.parts;
  const part = (k, v) => `${humanAttr(k).toUpperCase()}: ${end(v)}`;
  const kept = Object.keys(now).filter((k) => !e.changes.includes(k));
  const cols = (c.colours || []).filter((x) => !(was?.colours || []).some((y) => y.part === x.part && y.hex.toUpperCase() === x.hex.toUpperCase()));
  return [
    `SUBJECT: ${end(c.subject || c.name || c.id)} LATER FORM OF AN EXISTING BODY: image 1 is the approved board of the form before it. ${formOf(c) && !e.with ? 'This is that same one after a change that reshapes it: a new outline, and still known at once as the same one by all that is kept.' : 'This is that same body after a change, not a new design and not another body of the same kind.'}`,
    `DEGREE OF CHANGE: ${end(e.degree)}`,
    `KEEP exactly as image 1 shows it, with the same shape, number, arrangement, proportions, surface and colour: ${[e.with && castingOf(was) ? `LOOKS: ${end(castingOf(c) || castingOf(was))}` : null, formOf(c) ? null : formOf(was) ? `OUTLINE: ${end(formOf(was))}` : null, ...kept.map((k) => part(k, now[k]))].filter(Boolean).join(' ')} Where these words and image 1 differ, image 1 wins.`,
    `CHANGE only this: ${[!e.with && castingOf(c) && castingOf(c) !== castingOf(was) ? `LOOKS: ${end(castingOf(c))}` : null, formOf(c) ? `OUTLINE: ${end(formOf(c))}` : null, ...e.changes.map((k) => (k in now ? part(k, now[k]) : `${humanAttr(k).toUpperCase()}: gone, the surface around it closed over its place.`))].filter(Boolean).join(' ')}${cols.length ? ` Colours that are new: ${colourList(cols)}.` : ''} Every colour not named here is the one of image 1.`,
    `From image 1 take the body only: not its panels, camera positions${(e.with || castingOf(c) !== castingOf(was)) && formOf(c) ? ', pose or expression' : ' or pose'}.`,
    e.with ? `ELEMENTS OF ANOTHER BODY: image 2 is the approved board of ${noDot((spec?.characters || []).find((x) => x.id === String(e.with.id).split('@')[0])?.name || e.with.id)}. Take from it only these, in its material, surface and colour, grown out of the body of image 1 and not worn: ${end(e.with.takes)} Nothing else of image 2 is seen: not its head, its outline or its stance. The result is first of all the one of image 1, known at once by face, hair and build, and only then the other.${formOf(c) ? ' Both are one being, head and body alike: nowhere a line at which the one stops and the other is put on.' : ' All the rest of image 1 stays untouched; where the new part begins it grows out of the body.'}` : '',
  ].filter(Boolean).join(' ');
}

// A board made from another character's board (board.source_sheet = "references/CHAR-X.png"): the same person at another
// age under another id (r045: Hale at 35 and Victor at 53 came out as two men).
const samePersonAs = (c, spec) => { const id = /(?:^|\/)(CHAR-[A-Z0-9-]+)\.\w+$/.exec(c.board?.source_sheet || '')?.[1]; return id && id !== c.id && (spec?.characters || []).some((x) => x.id === id) ? id : null; };
// Any body that is not built like a person's: the views the designer chose, and no word that expects a face or hands.
const VIEWS_AVOID = 'pencil sketch, drawing, illustration, painting, monochrome, cartoon, anime, comic style, toy or video-game look, cinematic colour grade, coloured or dramatic light, scenery, any printed text (names, labels, captions, view titles, numbers, colour swatches), watermark, signature, a second character, any human feature the text does not give it';
const isViews = (c) => c.board?.layout === 'views-board/v1';
function viewsBoardPrompt(c, spec) {
  const base = lookOf(c, 'base') || { key: 'base', depicts: {} }; const v = c.board.views; const shaped = formOf(c) || evolved(c);
  return [
    `Photorealistic live-action character reference board: real photographs of one character that physically stands in front of the camera, an original design that does not resemble any known film character. True-to-life materials, surfaces and colours. ${identityText(c, spec)}`,
    c.board.source_sheet ? 'IDENTITY SOURCE: image 1 is the existing image of this very character. Keep its body, proportions, surfaces, colours and details; where the text above differs from image 1 in these, image 1 wins. Take nothing of its layout, background or pose.' : '',
    `ONE LOOK, ONE MOMENT: every view shows the same single character with the same parts, the same number of them and the same proportions, in this one state; its left and right are its own: what is on its right side is on the left of the picture seen from the front, on the right of the picture seen from behind, and hidden or behind it seen from its left side. State: ${lookStateLines(c, base, spec).join('; ') || 'as described above'}.`,
    `BOARD LAYOUT views-board/v1: one 16:9 image (1920x1080), a plain white outer margin and thin white gutters, exactly ${v.length} photographs, each in its own panel, the same plain seamless background in all of them, ${shaped ? 'of the one neutral tone, light for a dark body, dark for a pale, glowing or translucent one, that shows the outline best' : 'of the light tone that shows the outline best'}:`,
    ...v.map((t, k) => `P${k + 1}${k === 0 ? ', the largest panel, the whole body with margin' : ''}: ${end(t)}`),
    `At rest in every view: ${end(c.design.at_rest)}`,
    `Light: soft, even and neutral, the same in every panel; a glow of its own stays as described. No action, nothing carried, no other character. No printed text anywhere on the board. AVOID: ${evolved(c)?.with ? VIEWS_AVOID.replace(', any human feature the text does not give it', '') : VIEWS_AVOID}${formOf(c) ? ', a known animal with another skin, a stock fantasy creature, a person in a suit, ornaments set on a body they do not grow from' : ''}${evolved(c)?.with ? `, the creature of image 2 with a human head, a different person${formOf(c) ? ', an ordinary head set on a changed body' : ''}, a mask, a costume, any change not named above` : evolved(c) && formOf(c) ? ', a kept part that looks different from image 1, the old body with new parts stuck on, any change not named above' : evolved(c) ? ', a redesigned body, another number or arrangement of any part than image 1 shows, any change not named above' : ''}.`,
  ].filter(Boolean).join(' ');
}
function groupBoardPrompt(c, spec) {
  const people = Object.values(c.design.parts); const n = people.length;
  return [
    `Photorealistic live-action character reference board of ${n} different people: real photographs of ${n} screen actors in costume, cast for one group in a commercial film drama, each with an original face that does not resemble any real actor or public figure. Healthy real skin with fine natural texture, groomed hair, true-to-life colours, real fabrics. GROUP: ${end(c.subject)}${castingOf(c) ? ` CASTING: ${end(castingOf(c))}` : ''}`,
    `BOARD LAYOUT group-board/v1: one 16:9 image (1920x1080), a plain white outer margin and thin white gutters, exactly ${n} panels of equal width side by side in one row, each the full height of the image, the same plain light-grey seamless background in all of them. One person in each panel, seen from the front from the crown of the head to the middle of the thigh, the head about a quarter of the panel height, eyes open to the lens:`,
    ...people.map((t, k) => `P${k + 1}: ${end(t)}`),
    `Told apart at a glance by face, hair and build; no two alike, nobody twice. At rest: ${end(c.design.at_rest)}${(c.colours || []).length ? ` COLOUR FIDELITY (the photographs carry the colours, no swatch panel): ${colourList(c.colours)}.` : ''}`,
    `Light: soft, even and neutral (about 5600 K), the same in every panel. Standing, arms relaxed, hands empty, no action. No other people. No printed text anywhere on the board. AVOID: ${BOARD_AVOID.replace('a second person, a duplicate figure of the same size beside the first', 'the same person twice, look-alikes, twins')}.`,
  ].join(' ');
}
export function charBoardPrompt(c, spec) {
  if (isGroup(c)) return groupBoardPrompt(c, spec);
  if (isViews(c)) return viewsBoardPrompt(c, spec);
  const base = lookOf(c, 'base') || { key: 'base', depicts: {} };
  const side = c.board?.profile_side || 'right';
  const held = heldOf(c);
  return [
    `Photorealistic live-action character reference board: ${castingOf(c) ? CAST_OPEN : 'real photographs of one real-looking person, an original character who does not resemble any real actor or public figure. Natural skin texture, true-to-life colours, real fabrics.'} ${identityText(c, spec)}`,
    // A base board rebuilt from an old character image (board.source_sheet, D1 2026-11-27): image 1 is the identity source.
    samePersonAs(c, spec) ? `IDENTITY SOURCE: image 1 is the approved board of this same person at another age. It is the same human being, recognisable at once: keep the bone structure, the eyes and their colour, the nose, mouth, jaw and ears${(base.changes || []).length ? `; only the ${changeWords(base.changes)} ${base.changes.length > 1 ? 'have' : 'has'} changed with the years, as the text above says` : ''}. Take nothing of its clothes, layout, poses or background.`
      : c.board?.source_sheet ? 'IDENTITY SOURCE: image 1 is the existing character sheet of this very person. Keep from it the same face, eyes, nose, mouth, jaw, hair and hairline, apparent age, build and skin, and every garment, colour and detail of the outfit; where the text above differs from image 1 in these, image 1 wins. Take nothing of its layout, panel borders, captions, labels, background, poses or held objects; the board below is made new.' : '',
    `ONE LOOK, ONE MOMENT: all five views show the same person in this one state and nothing from any other time: ${lookStateLines(c, base, spec).join('; ') || 'the outfit described above'}.`,
    'BOARD LAYOUT char-board-5/v1: one 16:9 image (1920x1080), a plain white outer margin and gutters of about 2.5 % of the width, the same plain light-grey seamless background inside every panel, five photographs:',
    'P1, left column, full height, about 34 % of the width: main full-body view from the front, head to feet with margin, the figure about 85-90 % of the panel height.',
    `P2, middle column top, about 58 % of the height: front face close-up of head, neck and top of the shoulders, chin to crown about 70 % of the panel height, eyes open to the lens.${isParts(c) ? ` Caught between two takes, the attention alive, brow and mouth loose; looking the age given, no older. ${end(c.design.at_rest)}` : ''}`,
    `P3, right column top, about 42 % of the height: side-profile view of head and shoulders, turned 90 degrees to the ${side}.`,
    'P4, right column bottom, about 58 % of the height: rear view, full body from behind, the figure about 0.55-0.6 times the size of P1.',
    `P5, middle column bottom, about 42 % of the height: identity-detail inset, a macro of ${detailOf(c)}, filling at least half the panel.`,
    'Only two full-body figures (P1 and P4), in columns that do not touch and clearly different in size, so the board reads as one person.',
    `Light: ${castingOf(c) ? 'soft, neutral (about 5600 K) and flattering, a large key a little above the eyes and slightly to one side with gentle fill, so the bones of the face are shaped and both eyes hold a light' : 'soft, even and neutral (about 5600 K), key from the front with fill'}, the same in every panel. Pose: P1 and P4 stand straight and neutral, arms hanging slightly away from the body, hands open and empty, both feet visible, no action; ${isParts(c) ? 'the same resting face in P1, P2 and P3, nothing put on for the camera' : 'neutral expression, mouth closed'}, nothing over the face.`,
    `Holds nothing: both hands open and empty${held.length ? `; his ${[...new Set(held.map(headNoun))].join(' and ')} is a held prop added only in the video, never on this board` : ''}; no small removable jewellery the brief does not name. No other people. No printed text anywhere on the board. AVOID: ${castingOf(c) ? `${BOARD_AVOID}, a passport or police photograph, a tired or worn face, a face older than the age given, lines or blemishes the brief does not name` : BOARD_AVOID}.`,
  ].filter(Boolean).join(' ');
}

// A new look: edit the approved base board; change only what the look changes (look_note of the contract
// event that opens it, else the look's own look_note, else its phrase); identity and everything else stay.
// RC5 (2026-12-03): a look that declares `changes` (age, build ...) is not told to keep them.
export const IDENTITY = ['age', 'build', 'face', 'hair', 'facial_hair', 'skin'];
const ID_WORDS = { face: 'the face, eyes, nose, mouth, jaw', hair: 'hair and hairline', age: 'apparent age', build: 'build', skin: 'skin' };
const keepIdentity = (ch) => Object.entries(ID_WORDS).filter(([k]) => !ch.includes(k)).map(([, v]) => v);
const keepOf = (c, ch) => (isViews(c) ? Object.keys(c.design.parts).filter((k) => !ch.includes(k)).map((k) => `the ${humanAttr(k)}`) : keepIdentity(ch));
const changeWords = (ch) => ch.map((k) => (k === 'facial_hair' ? 'facial hair' : k === 'age' ? 'apparent age' : k)).join(', ');
// A look's phrase says the whole look and its note adds to it: one alone lost the clothes (jeans under a painted shirt) or the side of a haircut (2026-12-30).
const lookWords = (look) => { const [a, b] = [look.phrase, look.look_note].map((x) => noDot(String(x || '').trim())); return a && b && !a.includes(b) && !b.includes(a) ? `${a}. ${b}` : b && b.includes(a) ? b : a; };
export function lookEditPrompt(c, look, spec, note = null) {
  const ch = Array.isArray(look.changes) ? look.changes : [];
  if (isViews(c)) {
    const was = lookStateLines(c, lookOf(c, 'base') || { key: 'base', depicts: {} }, spec); const now = lookStateLines(c, look, spec);
    const changed = now.filter((x) => !was.includes(x));
    return [
      `Edit the supplied approved base board ${c.id} (image 1, layout views-board/v1). Image 1 is the only source of this character's body and of the board layout; this text describes only what changes. The output is the same board of the same character in another look.`,
      `Keep exactly as in the input: the ${c.board.views.length} views, panel sizes, camera angles, crops and sizes, ${keepOf(c, ch).join(', ')}, the light and the background.`,
      `Change only this, on the same place of the body in every view that shows that place: ${end(note || look.look_note || look.phrase || changed.join('; '))} A view that does not show that place stays as it is. New state: ${(changed.length ? changed : now).join('; ')}. Every other part, surface and detail stays exactly as in the base board.`,
      `Same single character, not a look-alike; nothing carried; no printed text. AVOID: ${VIEWS_AVOID}, a changed layout or number of views, any change not named above.`,
    ].join(' ');
  }
  if (ch.length) {
    const was = lookStateLines(c, lookOf(c, 'base') || { key: 'base', depicts: {} }, spec); const now = lookStateLines(c, look, spec);
    const changed = now.filter((x) => !was.includes(x));
    const what = note || lookWords(look) || changed.join('; ');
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
  const what = note || lookWords(look) || changed.join('; ');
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
export function envPrimaryPrompt(l, spec, imgs = numbered(stateImageProps(baseState(l), spec))) {
  const v = l.views?.primary || {}; const base = baseState(l); const imgOf = finder(imgs);
  const st = stateLines(base, spec, imgOf);
  return [
    `${LOC_HEAD.replace('location reference sheet', 'location reference photograph')} ONE photograph, landscape 16:9: the PRIMARY view of ${l.id}. Camera: ${end(v.camera || '')}`,
    l.board?.source_sheet ? SHEET_SOURCE(1, 'ESTABLISHING') : '',
    designOnly(imgs),
    `THE PLACE: ${end(l.place || '')} LOCKED TOPOLOGY (every later view and state keeps it exactly${precedence(imgs)}): ${end(l.plan || '')}`,
    `ANCHORS (fixed places; this view shows ${(v.visible_anchors || []).join(', ')}): ${anchorList(l)}. LIGHT: ${end(l.light || '')}`,
    [frameGuide(l, 'primary'), orientation(l, base, spec, 'primary', imgOf)].filter(Boolean).join(' '),
    `${st.length ? `Base state, scenery only: ${st.join('; ')}.${trueSize(imgs)} ` : ''}Keep the floor of the zones where people will stand clear. No people anywhere. One photograph, not a sheet or a grid. ${textRule(l, base, spec, 'primary')} AVOID: ${ENV_AVOID}.`,
  ].filter(Boolean).join(' ');
}
// The second view is made FROM the approved primary view, never as a new place; image 1 carries every object.
export function envSecondaryPrompt(l, spec) {
  const v = l.views?.secondary || {}; const base = baseState(l);
  const same = finder(stateImageProps(base, spec).map((id) => ({ n: 1, id, same: true })));
  return [
    `Image-to-image from the supplied approved PRIMARY view of ${l.id} (image 1). Make the SECONDARY view of the very same place at the same moment: camera ${noDot(v.camera)}; this view must show ${(v.visible_anchors || []).join(', ')}.`,
    l.board?.source_sheet ? `Image 2 is the existing location sheet of this place: its REVERSE panel shows what this side of the place looks like; take only that, never its camera, grid, captions or labels, and where it differs from image 1, image 1 wins.` : '',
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
  const pts = [...(layout.landmarks || []), ...extra].map((m) => ({ id: m.id, what: noDot(m.short || m.what), rel: wrapDeg(bearingOf(cam.at, m.at) - axis), d: Math.hypot(m.at[0] - cam.at[0], m.at[1] - cam.at[1]) }));
  // A landmark within a metre of the camera is where the camera stands, not a thing in the picture.
  const inFrame = pts.filter((q) => Math.abs(q.rel) <= fov / 2 && q.d >= 1).sort((a, b) => a.rel - b.rel);
  const far = Math.max(...inFrame.map((q) => q.d), 1e-9);
  const side = (r) => (r < -fov / 6 ? 'left' : r > fov / 6 ? 'right' : 'centre');
  const depth = (d) => (d <= far / 3 ? 'foreground' : d >= (far * 2) / 3 ? 'background' : 'middle distance');
  return {
    fov, axis,
    in: inFrame.map((q) => ({ id: q.id, what: q.what, side: side(q.rel), depth: depth(q.d), rel: Math.round(q.rel) })),
    out: pts.filter((q) => Math.abs(q.rel) > fov / 2 || q.d < 1).map((q) => ({ id: q.id, what: q.what, where: q.d < 1 ? 'at the camera position' : Math.abs(q.rel) > 100 ? 'behind the camera' : `just out of frame on the ${q.rel < 0 ? 'left' : 'right'}` })),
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
  if (w.length) return w;
  const lock = aimed(l);
  // The camera's words are written by hand and the panel list is computed: a thing the camera "looks at" that the list puts out of frame (2026-12-30).
  for (const v of ['primary', 'secondary']) {
    const words = /\blook(?:s|ing)?\b(.*)$/i.exec(cameraWords(l.views?.[v] || {}, lock))?.[1]; // before that word it is where the camera stands ("From the door looking north")
    if (!words) continue;
    const miss = layoutView(lock, v).out.map((x) => noDot(x.what).split(/\s+(?:with|under|to|of|for|in|on|over|beside|right|above)\s+|,/)[0].trim().split(/\s+/).slice(-2).join(' ')).filter((n) => n && new RegExp(`\\b${reEsc(n)}\\b`, 'i').test(words) || new RegExp(`\\b${reEsc(n.split(' ').pop())}\\b`, 'i').test(words) && !/wall|window|door/i.test(n));
    if (miss.length) w.push(`references.json ${l.id} views.${v}.camera looks at ${miss.join(', ')}, but layout.cameras.${v} leaves it out of the frame: turn, widen (fov) or move that camera, or take it out of the camera's words`);
  }
  if (!layoutShared(lock).length) w.push(`references.json ${l.id} layout: the two cameras share no landmark; choose cameras that both see at least one fixed landmark`);
  const views = ['primary', 'secondary'];
  const lost = [...new Set(views.flatMap((v) => l.views?.[v]?.visible_anchors || []))].filter((id) => { const s = spotsOf(l, id); return s.length && !views.some((v) => inView(lock, v, s)); });
  if (lost.length) w.push(`references.json ${l.id} layout: no view can hold ${lost.join(', ')}; move a camera (cameras.*.at)`);
  // A place with no point and no landmark was passed over in silence: the board then never showed where the film plays.
  const unplaced = (l.anchors || []).map((a) => a.id).filter((id) => !spotsOf(l, id).length);
  if (unplaced.length) w.push(`references.json ${l.id} layout: ${unplaced.join(', ')} ${unplaced.length > 1 ? 'have' : 'has'} no point on the plan, so nothing checks that a view shows ${unplaced.length > 1 ? 'them' : 'it'}: give the anchor at: [x, y]`);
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
// (the part before its colon or semicolon), so nothing is said twice.
const cameraWords = (v, lock) => end(lock ? String(v.camera || '').split(/[:;]/)[0] : v.camera || '');
// Where a standing place is on the ground plan: its own point, the landmark with its id, or the landmarks its words name.
function spotsOf(l, id) {
  const a = (l.anchors || []).find((x) => x.id === id); const lms = (l.layout?.landmarks || []).filter((m) => isPt(m.at));
  if (isPt(a?.at)) return [{ id: `anchor:${id}`, what: id, at: a.at }];
  const own = lms.filter((m) => m.id === id);
  return own.length ? own : lms.filter((m) => String(a?.desc || '').toLowerCase().includes(noDot(m.short || m.what).toLowerCase()));
}
const inView = (layout, which, spots) => { const ids = new Set(layoutView(layout, which, spots).in.map((x) => x.id)); return spots.some((m) => ids.has(m.id)); };
// The two views together hold every place they list. The AI writes camera numbers without seeing the frame: a place it
// lists can fall outside both (r045: the couch and the stairs, the bay door). The camera that lists it then turns, and
// widens to LAYOUT_FOV at most, keeping its first direction (the camera words say it), its other listed places and what only it shows; it never moves.
function aimed(l) {
  const views = ['primary', 'secondary']; if (views.some((v) => !layoutView(l.layout, v))) return l.layout;
  const layout = { ...l.layout, cameras: { ...l.layout.cameras } };
  for (const [which, other] of [views, [...views].reverse()]) {
    const cam = layout.cameras[which]; const off = (m) => Math.hypot(m.at[0] - cam.at[0], m.at[1] - cam.at[1]) >= 1; // nearer is the camera's own place
    const listed = (l.views?.[which]?.visible_anchors || []).map((id) => spotsOf(l, id).filter(off)).filter((s) => s.length);
    const lost = listed.filter((s) => !views.some((v) => inView(layout, v, s))); if (!lost.length) continue;
    const keep = [...listed, ...(l.layout.landmarks || []).map((m) => [m]).filter((s) => !inView(layout, other, s))].filter((s) => inView(layout, which, s));
    const axis = bearingOf(cam.at, cam.look); const rel = [0, ...[...lost, ...keep].flat().filter(off).map((m) => wrapDeg(bearingOf(cam.at, m.at) - axis))];
    const [lo, hi] = [Math.min(...rel), Math.max(...rel)]; const wide = cam.fov ?? LAYOUT_FOV; const fov = Math.max(wide, hi - lo + 6);
    if (fov > Math.max(wide, LAYOUT_FOV)) continue;
    const to = (axis + (lo + hi) / 2) / DEG;
    layout.cameras[which] = { ...cam, look: [cam.at[0] + Math.sin(to), cam.at[1] + Math.cos(to)], fov };
  }
  return layout;
}
// The standing places a panel must hold: the listed ones, less those the ground plan puts out of this frame. Asked for
// next to a camera that does not see them, they contradicted "Not in this panel" (r045: the bay door behind the camera).
const placesIn = (l, v, which, lock) => (v.visible_anchors || []).filter((id) => { const s = lock ? spotsOf(l, id) : []; return !s.length || inView(lock, which, s); });
const LOCK = 'Between the panels only the camera position and direction change: no landmark is added, removed, moved, turned or redesigned, and each appears at most once in a panel.';

// imgs: the prop inputs [{n, id}] in upload order. sheet: image 1 is the old sheet of this place (Case A).
// from: image 1 is the approved board of state `from` of this place (Case D). Neither: the text designs the place (Case B).
// layout (spatial lock, above): the ground plan replaces the plan text and the frame guide; Case D keeps the cameras and
// places of image 1 (an approved two-view board) and does not use it.
export function envBoardV2Prompt(l, st, spec, { imgs = [], sheet = false, from = null, setting = null, visualStyle = null } = {}) {
  const pv = l.views?.primary || {}; const sv = l.views?.secondary || {}; const byImage = !!(sheet || from);
  const lock = !from && layoutView(l.layout, 'primary') && layoutView(l.layout, 'secondary') ? aimed(l) : null;
  const marks = lock ? fixtureMarks(l, st) : [];
  const ed = from ? editAdds(l, { ...st, edit_of: from }, spec) : null;
  const imgOf = (id) => (imgs.find((i) => i.id === id) ? { ...imgs.find((i) => i.id === id), natural: true } : null) || (ed?.shown(id) ? (JSON.stringify(ed.prev[id]) === JSON.stringify(st.depicts?.[id]) ? { n: 1, same: true } : { n: 1 }) : null);
  const now = stateLines(st, spec, imgOf); const sc = sculptureOf(st, spec, imgOf);
  // The template's own view-B sentences already forbid a mirror: the frame guide keeps only its compass sides.
  const frame = (w) => (lock ? framed({ ...l, layout: lock }, w, marks) : (byImage ? sheetFrame(l, w) : frameGuide(l, w)).replace(/ This is a second real camera position[^.]*\./, ''));
  const rules = [
    // An old multi-view sheet is one place seen several times: identity and layout guide, never pieces to recombine.
    sheet ? `Image 1 shows this one place in several camera views. Use its views together as the identity source of this single place (architecture, materials, colors, light and the look of every fixed object) and as a guide to where things stand; they are not separate places, and pieces of different views must not be recombined into a new arrangement.${lock ? ' Where a view of image 1 places a door, window, stair or piece of furniture differently from the ground plan below, follow the ground plan.' : ''} Use it as the design source, not as a layout template.` : '',
    from ? `Image 1 is this very location in another state (${from}), already approved. It sets the architecture, materials, ${st.light ? '' : 'light, '}both camera positions and the design and place of every object it shows; keep all of it and change only what CURRENT ENVIRONMENT STATE names${st.light ? ' and the light and time of day below' : ''}.` : '',
    imgs.length ? `${joinWords(imgs.map((i) => placeWords(i.id))).replace(/^./, (c) => c.toUpperCase())} ${imgs.length > 1 ? 'each take their look only from their own reference image' : 'takes its look only from its own reference image'}.` : '',
  ].filter(Boolean);
  const change = st?.delta && st.key !== 'base' ? (from ? `Change from image 1 only this: ${end(st.delta)}` : `Placement and state: ${end(st.delta)}`) : '';
  // The camera comes from views.*.camera (and layout.cameras): view B is whatever second camera the data names.
  const view = (v, panel, which) => [
    `Camera: ${cameraWords(v, lock)}`,
    from ? `The same camera as the ${panel} panel of image 1.` : '',
    frame(which),
    // Case D: image 1 already fixes this camera and what it shows; the places are not listed again (template §7).
    !from && placesIn(l, v, which, lock).length ? `It must show these places where people will stand: ${anchorPlaces(l, placesIn(l, v, which, lock)).join('; ')}.` : '',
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
    from ? (st.light ? v2Section('LIGHT AND TIME OF DAY', `It is ${[].concat(st.time || []).join(' or ') || 'another time of day'} now: ${end(st.light)} The place itself is the one in image 1, unchanged: the same architecture, layout, materials, furniture and objects, the same two cameras.`) : '') : v2Section('LOCATION IDENTITY', !byImage && l.place ? end(l.place) : '', l.light ? `Light${byImage ? ' and time of day' : ''}: ${end(l.light)}` : ''),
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
// A picture is made after what it shows, also when that is another picture.
function picturesLast(props) {
  const ids = new Set(props.map((p) => p.id)); const out = []; const done = new Set(); let rest = [...props];
  while (rest.length) {
    const ready = rest.filter((p) => (p.pictures || []).every((x) => { const b = x.id.split('@')[0]; return !ids.has(b) || done.has(b); }));
    const take = ready.length ? ready : rest; const plain = take.filter((p) => !(p.pictures || []).length); const now = plain.length ? plain : take;
    out.push(...now); now.forEach((p) => done.add(p.id)); rest = rest.filter((p) => !now.includes(p));
  }
  return out;
}
const METHOD = (inputs, edit) => (!inputs.length ? 'Text-to-image (no input image)' : inputs.length === 1 && edit ? 'Image-to-image (edit of image 1)' : `Multi-reference generation (${inputs.length} reference image${inputs.length > 1 ? 's' : ''}${edit ? ', image 1 is the image to edit' : ''})`);

// Status of every job in batch order: an input is ready when its file exists, or when an EARLIER job of the list makes
// it (the tool runs the rows in order). Otherwise the job is BLOCKED; nothing is dropped and nothing becomes text.
function settle(jobs, forms = null) {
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
    const old = forms?.outdated(j.reference_id); if (old) { j.remake = old; j.status = `${j.status}; MAKE AGAIN: ${old}`; }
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
// (Owner 2026-12-13) A prop whose reference_class is not reference_required (only its
// kind matters) gets no board; the Resolver describes it in words.
export function boardPrompts(spec, { looksNeeded = [], sources = null, filmDir = null, saveDir = 'references', visualStyle = null, forms = null, sketches = [] } = {}) {
  const ctx = { sources, filmDir, saveDir, spec }; const out = [];
  const job = (o) => ({ ...o, reference_id: o.reference_id ?? o.image });
  for (const c of spec.characters || []) {
    if (c.board?.layout === 'legacy-sheet') { out.push({ id: c.id, image: c.id, kind: 'legacy-sheet', input: null, prompt: null, note: 'old character image kept as it is (legacy-sheet); no board prompt' }); continue; }
    const kin = samePersonAs(c, spec); const evo = evolved(c);
    const sheet = evo ? [{ n: 1, id: evo.id, ...locate(ctx, evo.id), required: true, role: `the body: the approved board of ${evo.id}, the form before this one`, keep: `every part this form does not change (${Object.keys(c.design.parts).filter((k) => !evo.changes.includes(k)).map(humanAttr).join(', ') || 'none'})`, notFrom: `its panels, cameras and pose; its ${evo.changes.map(humanAttr).join(', ')}` },
      ...(evo.with ? [{ n: 2, id: evo.with.id, ...locate(ctx, evo.with.id), required: true, role: `elements only: the approved board of ${evo.with.id}`, keep: noDot(evo.with.takes), notFrom: 'its head, outline and stance; its panels and background' }] : [])]
      : kin ? [{ n: 1, id: kin, ...locate(ctx, kin), required: true, role: `identity: the approved board of ${kin}, the same person at another age`, keep: 'bone structure, eyes and eye colour, nose, mouth, jaw, ears', notFrom: 'its clothes, layout, poses and background' }]
      : c.board?.source_sheet ? [{ n: 1, id: c.id, rel: c.board.source_sheet, found: ctx.filmDir ? exists(join(ctx.filmDir, c.board.source_sheet)) : null, required: true,
      role: `identity source: the existing character sheet of ${c.id} (old layout, not a board); it sets the face, hair, age, build, skin and the whole outfit`,
      keep: 'face, eyes, nose, mouth, jaw, hair and hairline, apparent age, build, skin, every garment, colour and detail', notFrom: 'its layout, panel borders, captions, labels, background, poses and held objects' }] : [];
    out.push(job({ id: c.id, image: c.id, kind: 'character board', output: `${saveDir}/${c.id}.png`, method: METHOD(sheet, !!evo), inputs: sheet, prompt: charBoardPrompt(c, spec) }));
    const base = lookOf(c, 'base') || { key: 'base', depicts: {} };
    for (const lk of (c.looks || []).filter((x) => x.key !== 'base')) {
      const need = looksNeeded.find((n) => n.image === `${c.id}@${lk.key}` && n.look_note);
      const was = lookStateLines(c, base, spec); const now = lookStateLines(c, lk, spec);
      const from = was.filter((x) => !now.includes(x)); const to = now.filter((x) => !was.includes(x));
      const b = { n: 1, id: c.id, ...locate(ctx, c.id), required: true, role: lk.changes?.length ? `identity and layout: the approved base board of ${c.id}, the source of who this person is and of the board layout (this look changes their ${changeWords(lk.changes)})` : `identity and layout: the approved base board of ${c.id}, the only source of this person's face, hair, age, build and skin and of the board layout`,
        keep: lk.changes?.length ? `the same person (${keepIdentity(lk.changes).join(', ')}), the five-view layout, panel sizes, cameras, crops, figure sizes, light and background, and every garment and detail this look does not change` : 'the same person (face, eyes, nose, mouth, jaw, hair and hairline, apparent age, build, skin), the five-view layout, panel sizes, cameras, crops, figure sizes, light and background, and every garment and detail this look does not change',
        notFrom: lk.changes?.length ? `its ${changeWords(lk.changes)}${from.length ? `; ${from.join('; ')}` : ''} (this look changes them)` : from.length ? `${from.join('; ')} (this look changes ${from.length > 1 ? 'them' : 'it'} to ${to.join('; ')})` : 'nothing: this look changes only what the prompt names' };
      if (isViews(c)) { b.role = `identity and layout: the approved base board of ${c.id}, the only source of this character's body and of the board layout`; b.keep = `the same character (${keepOf(c, lk.changes || []).join(', ')}), the views, panel sizes, cameras, light and background, and every part and detail this look does not change`; }
      const id = `${c.id}@${lk.key}`;
      out.push(job({ id, image: id, kind: 'look edit', output: `${saveDir}/${id}.png`, method: METHOD([b], true), inputs: [b], prompt: lookEditPrompt(c, lk, spec, need?.look_note || null) }));
    }
  }
  for (const p of picturesLast(spec.props || [])) if (p.subject && p.colours && p.views?.main && p.views?.details && propImageClass(spec, p.id) === 'reference_required') {
    const shown = (p.pictures || []).map((x, k) => ({ n: k + 1, id: x.id, ...locate(ctx, x.id), required: true, role: `what the picture shows: ${noDot(x.as)}`, keep: 'who or what it is, recognisably', notFrom: 'its layout, panels, background and pose' }));
    out.push(job({ id: p.id, image: p.id, kind: 'prop', output: `${saveDir}/${p.id}.png`, method: METHOD(shown), inputs: shown, prompt: propBoardPrompt(p) }));
    for (const b of p.state_boards || []) {
      const id = `${p.id}@${b.state}`;
      const base = { n: 1, id: p.id, ...locate(ctx, p.id), required: true, role: `design: the approved board of ${p.id}, the only source of this object's design`, keep: 'shape, materials, colours, printed text, proportions, layout, views, light and background', notFrom: `its state: this image shows it ${b.state}` };
      out.push(job({ id, image: id, kind: 'prop state edit', output: `${saveDir}/${id}.png`, method: METHOD([base], true), inputs: [base], prompt: propStatePrompt(p, b) }));
    }
  }
  // The same place at another time of day: an edit of its approved board that changes the light only (and what its
  // `delta` names), so architecture, layout, materials and objects stay the ones of the film.
  const timeVariant = (l, st) => {
    const from = st.edit_of || 'base'; const fromId = lookImageId(l.id, from); const image = lookImageId(l.id, st.key);
    const b = { n: 1, id: fromId, ...locate(ctx, fromId), required: true, role: 'the place: its approved board; it sets both cameras, the layout, every object and the materials', keep: 'architecture, layout, cameras, framing, materials and every object', notFrom: 'its light and time of day' };
    const props = editAdds(l, { ...st, edit_of: from }, spec).design.map((id, k) => propInput(ctx, k + 2, id)); const inputs = [b, ...props];
    out.push(job({ id: image, image, kind: 'environment board, another time of day (edit)', template: 'env-master/v2', output: `${saveDir}/${image}.png`, method: METHOD(inputs, true), inputs,
      prompt: envBoardV2Prompt(l, st, spec, { setting: typeof spec.setting === 'string' && spec.setting.trim() ? spec.setting : null, visualStyle, imgs: props, from }), warnings: deltaEchoes(l, st, spec) }));
  };
  for (const l of spec.locations || []) {
    // The location's own image is its "base" state, also when the spec only lists the others (a night variant): the
    // same rule as the resolver's statesOf, so the board it binds is always one the Owner is asked to make.
    const states = (l.states || []).some((s) => s.key === 'base') ? l.states : [{ key: 'base', depicts: {} }, ...(l.states || [])];
    if (envGeneration(l) === 'one-pass') {
      const tpl = envTemplate(l); const v2 = tpl === 'env-master/v2';
      const v2opts = { setting: typeof spec.setting === 'string' && spec.setting.trim() ? spec.setting : null, visualStyle };
      for (const st of states) {
        const image = lookImageId(l.id, st.key);
        if (st.key !== 'base' && st.light) { timeVariant(l, st); continue; }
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
    for (const st of states.filter((s) => s.key !== 'base' && s.light)) timeVariant(l, st);
    const work = (name) => ({ reference_id: name, output: `board-work/${name}.png` });
    const sheet = sheetInput(ctx, l);
    const bp = [...(sheet ? [{ n: 1, ...sheet }] : []), ...stateImageProps(base, spec).map((id, k) => propInput(ctx, k + 1 + (sheet ? 1 : 0), id))];
    out.push(job({ id: `${l.id} (primary view)`, image: l.id, kind: 'environment master', ...work(`${l.id}.primary`), method: METHOD(bp), inputs: bp, prompt: envPrimaryPrompt(l, spec, bp.filter((i) => i.id !== l.id)) }));
    const pIn = { n: 1, id: `${l.id}.primary`, ...locate(ctx, `${l.id}.primary`, true), required: true, role: `the place: the approved base PRIMARY view of ${l.id}; it sets every landmark and object, their design, place and distances, the materials and the light`,
      keep: 'every landmark and object with its design, place and distance; materials, time of day, light and weather', notFrom: 'its camera position, framing and frame-left/right (this is a second camera at another place, never a mirror)' };
    const sIn = [pIn, ...(sheet ? [{ n: 2, ...sheet, role: `the far side of the place: the REVERSE panel of the existing location sheet of ${l.id}`, keep: 'what the far side of the place looks like', notFrom: 'its camera, grid, captions and labels; where it differs from image 1, image 1 wins' }] : [])];
    out.push(job({ id: `${l.id} (secondary view)`, image: null, kind: 'environment second view', ...work(`${l.id}.secondary`), method: METHOD(sIn, true), inputs: sIn, prompt: envSecondaryPrompt(l, spec) }));
    for (const st of states.filter((s) => s.key !== 'base' && !s.light)) {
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
  // Seating sketches (src/sketch.mjs) last: they are drawn from the finished place and character boards.
  for (const sk of sketches) {
    const inputs = [{ n: 1, id: sk.location.id, ...locate(ctx, sk.location.id), required: true, role: 'the place: its approved board; it sets the camera, the framing and the furniture', keep: 'camera position, framing, furniture, doors and windows', notFrom: 'its colours and photographic look; the lower view of a two-view board' },
      ...sk.people.map((p, k) => ({ n: k + 2, id: p.image, ...locate(ctx, p.image), required: true, role: `who ${p.name} is`, keep: 'hair, build and clothes, as outlines', notFrom: 'its layout, poses, background and colours' }))];
    out.push(job({ id: sk.id, image: sk.id, kind: 'seating sketch', output: `${saveDir}/${sk.id}.png`, method: METHOD(inputs), inputs, prompt: sketchPrompt(sk) }));
  }
  for (const n of looksNeeded.filter((x) => !x.image)) out.push({ id: n.entity, image: null, kind: 'look needed', input: null, prompt: null, note: `no look/state in references.json shows ${Object.entries(n.needed || {}).map(([a, v]) => `${a}=${v}`).join(', ')} (${n.for}); add it to references.json${n.look_note ? `; look_note: ${n.look_note}` : ''}` });
  const jobs = out.filter((r) => r.prompt);
  jobs.forEach((j, k) => { j.stt = k + 1; j.warnings = j.warnings || []; });
  for (const j of jobs) { if (j.kind !== 'seating sketch') j.prompt = inFilmStyle(j.prompt, spec); if (/^LOC-/.test(j.image || j.reference_id || '')) j.prompt = underItsLaws(j.prompt, spec, j.image || j.reference_id); }
  settle(jobs, forms);
  return out;
}

// The control manifest the workbook exporter reads (no timestamps: the same data gives the same bytes).
export function boardManifest(rows, { film = null, spec = null } = {}) {
  return { schema: 'board-prompts/1', film, spec, columns: { 'Reference ID': 'reference_id', 'Prompt tạo reference': 'prompt', 'ID reference': 'id_reference ("; "-joined, image 1 first; empty when none)' },
    rows: rows.filter((r) => r.prompt).map((r) => ({ stt: r.stt, reference_id: r.reference_id, id_reference: r.refs, kind: r.kind, ...(r.template ? { template: r.template } : {}), method: r.method, output: r.output, status: r.status, blocked_by: r.blocked_by, warnings: r.warnings,
      inputs: r.inputs.map((i) => ({ n: i.n, id: i.id, required: i.required, on_disk: i.found === true ? i.rel : null, made_by_row: i.made_by, role: i.role, keep: i.keep, not_from: i.notFrom })), prompt: r.prompt })) };
}

const jobFile = (r) => `${String(r.stt).padStart(2, '0')}_${String(r.reference_id).replace(/[^A-Za-z0-9@.-]+/g, '_')}.txt`;
function writeBoardPrompts({ film, filmDir, sources, neededIds, spec, looksNeeded = [], forms = null, sketches = [] }) {
  const notes = []; const style = styleOf(spec) || characterStyle(film);
  const saveDir = film.references.sources?.[0]?.dir || 'references';
  const rows = boardPrompts(spec, { looksNeeded, sources, filmDir, saveDir, visualStyle: !styleOf(spec) && typeof film.style_line === 'string' && film.style_line.trim() ? film.style_line : null, forms, sketches });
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
    const needed = r.image && (r.kind === 'seating sketch' || neededIds?.has?.(r.image.split('@')[0]));
    if (needed && !ref) notes.push(`references: ${r.image} has no image yet; prompt in reference-prompts/boards/${jobFile(r)}`);
    if (r.status.startsWith('BLOCKED')) notes.push(`references: ${r.reference_id} ${r.status}`);
    for (const w of r.warnings) if (!notes.includes(`references: ${w}`)) notes.push(`references: ${w}`);
  }
  const table = rows.map((r) => {
    const ref = r.image ? findReference(sources, r.image) : null;
    return `| ${r.stt ?? ''} | ${r.reference_id ?? r.id} | ${r.kind} | ${r.prompt ? `boards/${jobFile(r)}` : ''} | ${r.method || ''} | ${r.prompt ? (r.refs.join('; ') || '(none)') : ''} | ${r.status || ''} | ${r.image ? (ref ? relPath(filmDir, ref.path) : 'none') : r.prompt ? '(step)' : ''} | ${r.note || (r.remake ? 'make again' : r.status?.startsWith('BLOCKED') ? 'blocked' : !r.image || ref ? 'ok' : 'generate')} |`;
  });
  writeText(join(dir, 'README.md'), `# Board prompts (${style})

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
