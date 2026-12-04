#!/usr/bin/env node
// Omni Flash pipeline CLI — asset stage WITHOUT image generation.
//
//   prepare-assets      script + characters → extract characters/locations/props → refresh planning/ (Omni segmentation: content <= 9s, <= 10s generated)
//                       → write copy-ready prompt files → assets/asset-manifest.json (all WAITING_FOR_REFERENCE) → STOP (WAITING_FOR_REFERENCES)
//   (you)               generate the images in an external tool, save them under assets/references/…
//   ingest-references   scan assets/references, validate the files are real images, mark assets APPROVED_REFERENCE
//   build-omni          runs only if every mandatory reference is approved; otherwise exits 2 with the missing list
//   status              print the current state
//
// This file imports NO image backend and makes NO network call.
// Options: --root <dir> overrides the trial root (default: the folder above tools/).

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { outfitsOfSpec } from './outfits.mjs';
import { writeWardrobePlan } from './wardrobe-plan.mjs';
import { locationUseOn } from './location-use.mjs';
import { characterSheetProblems, referenceSheetsVersion } from './reference-sheets.mjs';
import { SPACE_BRIEF, spaceProblems, spatialModelOn } from './space.mjs';
import { FRAME_BRIEF, frameProgressionOn } from './frame-progression.mjs';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const rootFlag = argv.indexOf('--root');
if (rootFlag >= 0) process.env.TRIAL_ROOT = resolve(argv[rootFlag + 1]);
const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(TOOLS, '..');
const A = (...p) => join(TRIAL, 'assets', ...p);
const rel = (p) => relative(TRIAL, p).replace(/\\/g, '/');
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const writeJson = (p, o) => {
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, `${JSON.stringify(o, null, 2)}\n`);
};
const norm = (s) => String(s).replace(/[’‘]/g, "'").replace(/\s+/g, ' ').toLowerCase();
const imp = (f) => import(pathToFileURL(join(TOOLS, f)).href);

export const STATUS = { WAITING: 'WAITING_FOR_REFERENCE', APPROVED: 'APPROVED_REFERENCE' };
/** source/reference-layout.json { "schema": "reference-layout/1", "layout": "five-panel" } pins the five-panel character sheets; without the file the sheets are the two-panel ones, byte for byte. */
export function referenceLayout() {
  const f = join(TRIAL, 'source', 'reference-layout.json');
  if (!existsSync(f)) return null;
  const v = readJson(f).layout;
  if (v !== 'five-panel') throw new Error(`reference-layout: "${v}" must be "five-panel"`);
  return v;
}
export const EXT = ['.png', '.jpg', '.jpeg', '.webp'];
export const FOLDER = { character: 'characters', location: 'locations', prop: 'props' }; // PROMPT sub-folders only (references are flat)
export const REFERENCE_ROOT = 'assets/references'; // every reference image sits directly here; the CHAR-/LOC-/PROP- prefix classifies it
export const PROMPTS_FILE = 'assets/reference-prompts.txt';
export const ID_LIST_FILE = 'assets/reference-id-list.txt';

/** Real-image check by magic bytes (never trusts the extension). */
export function imageKind(buf) {
  if (buf.length > 8 && buf.readUInt32BE(0) === 0x89504e47) return 'png';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

/* ------------------------------ prepare-assets ------------------------------ */

export async function prepareAssets() {
  const parse = await imp('parse-source.mjs');
  const { extractLocations } = await imp('extract-locations.mjs');
  const spec = await imp('assets-spec.mjs');
  const sheets = await imp('asset-sheets.mjs');
  const layout = referenceLayout();
  const sheetsV = layout ? 1 : referenceSheetsVersion(TRIAL); // source/reference-sheets.json: the 16:9 sheets (reference-sheets.mjs); a five-panel film keeps its own
  const spatial = spatialModelOn(TRIAL); // source/spatial-model.json: the space of every location is data (space.mjs)
  const layoutOpts = layout ? { layout } : sheetsV === 2 ? { sheets: 2 } : {};

  const src = parse.run(); // reads characters.md + the script (final script.md / final-script.txt …) from INPUT_DIR (default <root>/input) and writes source/normalized-input.json; tools/INPUT-FORMAT.md lists what it understands
  const inputText = Object.fromEntries(src.inputFiles.map((f) => [f.role, norm(readFileSync(f.path, 'utf8'))]));
  const ex = extractLocations(src);
  writeJson(join(TRIAL, 'source', 'locations.auto.json'), ex);
  const propsDoc = readJson(join(TRIAL, 'source', 'props.curated.json'));
  // planning/ is rebuilt from the same source, so "required" always reflects the current Omni segment skeleton (assets used by at least one planned segment)
  const planning = await (await imp('build-input.mjs')).writePlanning();
  const sceneLoc = new Map(planning.input.scenes.map((s) => [s.id, s.location]));
  const sel = {
    segments: planning.all.segments.map((s) => ({
      n: s.seedId, scene: s.scene, location: sceneLoc.get(s.scene),
      characters: [...new Set(s.cuts.flatMap((c) => c.characters))],
      props: [...new Set(s.cuts.flatMap((c) => c.props))],
    })),
  };

  /* every cited fact must exist verbatim in the real input */
  const sceneText = new Map(src.scenes.map((s) => [s.key, norm(s.beats.map((b) => b.text).join(' | '))]));
  const problems = [];
  for (const [id, c] of Object.entries(sheets.CHARACTER_SPEC)) for (const q of c.canon) if (!inputText[q.src]?.includes(norm(q.quote))) problems.push(`${id} canon quote not in ${q.src}: "${q.quote}"`);
  for (const l of spec.LOCATIONS) for (const f of l.facts) if (!sceneText.get(f.scene)?.includes(norm(f.quote))) problems.push(`${l.id} fact not in ${f.scene}: "${f.quote}"`);
  for (const p of propsDoc.props) for (const f of p.scriptFacts) if (!sceneText.get(f.src)?.includes(norm(f.quote))) problems.push(`${p.id} fact not in ${f.src}: "${f.quote}"`);
  const sceneKeys = src.scenes.map((x) => x.key);
  const { markProblems } = await imp('look.mjs');
  for (const [id, c] of Object.entries(sheets.CHARACTER_SPEC)) {
    for (const msg of markProblems(id, c)) problems.push(msg);
    for (const mk of [...(Array.isArray(c.marks) ? c.marks : []), ...(c.outfits ?? []).flatMap((o) => (Array.isArray(o.marks) ? o.marks : []))]) if (mk?.quote && !Object.values(inputText).some((t) => t.includes(norm(mk.quote)))) problems.push(`${id} mark quote not in the source: "${mk.quote}"`);
    let resolved = [];
    try { resolved = outfitsOfSpec(c, sceneKeys, id); } catch (e) { problems.push(e.message); }
    for (const o of c.outfits ?? []) {
      for (const ev of o.evidence ?? []) if (!sceneText.get(ev.scene)?.includes(norm(ev.quote))) problems.push(`${id} outfit ${o.code} evidence not in ${ev.scene}: "${ev.quote}"`);
      if (!resolved.find((x) => x.code === o.code)?.scenes.length) problems.push(`${id} outfit ${o.code} covers no scene`);
    }
  }
  if (sheetsV === 2) for (const [id, c] of Object.entries(sheets.CHARACTER_SPEC)) problems.push(...characterSheetProblems(id, c));
  if (spatial) for (const l of spec.LOCATIONS) problems.push(...spaceProblems(l, { layout: sheets.LOCATION_LAYOUT[l.id] ?? null }));
  const unknownSpec = src.characters.filter((c) => !sheets.CHARACTER_SPEC[c.id]).map((c) => c.id);
  if (unknownSpec.length) problems.push(`characters without a sheet spec: ${unknownSpec.join(', ')}`);
  const locIds = new Set(ex.locations.map((l) => l.id));
  for (const l of spec.LOCATIONS) if (!locIds.has(l.id)) problems.push(`spec location ${l.id} is not in the script`);
  for (const l of ex.locations) if (!spec.LOCATIONS.some((x) => x.id === l.id)) problems.push(`script location ${l.id} has no spec`);
  if (problems.length) throw new Error(`asset facts failed verification:\n  ${problems.join('\n  ')}`);

  const needed = { chars: new Set(), locs: new Set(), props: new Set() };
  const neededBy = (set, id, n) => (needed[set].has(id) ? needed[set].get(id).push(n) : needed[set].set(id, [n]));
  needed.chars = new Map(); needed.locs = new Map(); needed.props = new Map();
  for (const s of sel.segments) {
    for (const c of s.characters) neededBy('chars', c, s.n);
    neededBy('locs', s.location, s.n);
    for (const p of s.props) neededBy('props', p, s.n);
  }

  const mentionRe = (n) => new RegExp(`(?<![\\p{L}\\p{N}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu');
  const scenesMentioning = (names) => {
    const res = names.map(mentionRe);
    return src.scenes.filter((s) => s.beats.some((b) => res.some((r) => r.test(b.text)) || (b.speaker && names.includes(b.speaker)))).map((s) => s.key);
  };

  for (const d of ['characters', 'props']) mkdirSync(A('prompts', d), { recursive: true });
  rmSync(A('prompts', 'locations'), { recursive: true, force: true }); // stale per-view prompt files from the old 4-view model
  mkdirSync(A('references'), { recursive: true });
  for (const d of ['characters', 'locations', 'props']) { try { rmdirSync(A('references', d)); } catch { /* absent or not empty: ingest reports non-empty legacy folders as unmatched */ } }
  rmSync(A('export'), { recursive: true, force: true }); // stale NN-reference-*.txt batch files are no longer production output
  const assets = [];
  const emit = (kind, file, text) => {
    writeFileSync(A('prompts', FOLDER[kind], file), `${text}\n`);
    return rel(A('prompts', FOLDER[kind], file));
  };

  /* characters */
  for (const c of src.characters) {
    const sp = sheets.CHARACTER_SPEC[c.id];
    const first = c.name.split(' ')[0];
    assets.push({
      id: c.id, kind: 'character', name: c.name,
      promptFile: emit('character', `${c.id}.txt`, sheets.characterPrompt(c, sp, layoutOpts)),
      referenceFiles: [], status: STATUS.WAITING,
      usedByScenes: scenesMentioning([c.id, first, c.name]),
      required: needed.chars.has(c.id), requiredBySelectedSegments: needed.chars.get(c.id) ?? [],
      expectedReferenceFile: `${REFERENCE_ROOT}/${c.id}.png`,
      source: { file: 'input/characters.md', age: c.age, canonFacts: sp.canon, derivedDesign: sp.derived, designBrief: sp.design, derivedDesignNote: 'characters.md gives no hair/eye colour, ethnicity, build (except where quoted), grooming, bearing or wardrobe; these are design decisions (role, status, temperament, age marks, build, bearing, face, hair/grooming, wardrobe, silhouette), listed so they can be reviewed and overridden.' },
      sheet: { views: layout ? sheets.CHARACTER_VIEWS_FIVE : sheetsV === 2 ? sheets.CHARACTER_VIEWS_V2 : sheets.CHARACTER_VIEWS, ...(sheetsV === 2 && !layout ? { details: sp.details ?? [], wear: sp.design?.wear ?? '' } : {}), ...(layout ? { layout, marks: sheets.marksOf(sp).map((m) => ({ kind: m.kind, area: m.area, side: m.side ?? null, frameSide: m.side ? (m.frameSide ?? (m.side === 'left' ? 'right' : 'left')) : null })) } : {}), naturalColors: sp.colors.map((k) => `${k.label}: ${k.descriptor}`) },
    });
    // OUTFIT VARIANTS: the same person in another outfit. One reference each, made FROM the base image (identity is never described again), used only by the scenes that list it.
    for (const o of sp.outfits ?? []) {
      const vid = `${c.id}-${o.code}`;
      const scenes = outfitsOfSpec({ outfits: [o] }, sceneKeys, c.id)[0].scenes;
      const usedBy = sel.segments.filter((x) => x.characters.includes(c.id) && scenes.includes(x.scene)).map((x) => x.n);
      assets.push({
        id: vid, kind: 'character', name: `${c.name} — outfit ${o.code}`, variantOf: c.id, outfit: o.code,
        identitySource: `${REFERENCE_ROOT}/${c.id}.png`,
        promptFile: emit('character', `${vid}.txt`, sheets.outfitVariantPrompt(c, sp, o, layoutOpts)),
        referenceFiles: [], status: STATUS.WAITING,
        usedByScenes: scenes, required: usedBy.length > 0, requiredBySelectedSegments: usedBy,
        expectedReferenceFile: `${REFERENCE_ROOT}/${vid}.png`,
        source: { file: 'input/final script.md', basis: o.evidence?.length ? 'script' : 'inferred', evidence: o.evidence ?? [], inferred: o.inferred ?? null, wardrobe: o.wardrobe, garmentColors: o.colors, changes: o.changes ?? [], ...(o.appearance ? { appearance: o.appearance } : {}), ...(o.fromBeat != null ? { fromBeat: o.fromBeat } : {}) },
        sheet: { naturalColors: (o.colors ?? []).map((k) => `${k.label}: ${k.descriptor}`), note: o.appearance ? 'a lasting change of the person (see source.appearance); everything else stays that of the base image' : 'outfit only; skin / hair / eyes stay those of the base image' },
      });
    }
  }

  /* locations — one canonical environment, ONE prompt, ONE image (2x2 multi-view sheet) */
  for (const l of spec.LOCATIONS) {
    const u = ex.locations.find((x) => x.id === l.id);
    const pr = sheets.locationPrompt(l, { use: locationUseOn(TRIAL), ...(sheetsV === 2 ? { sheets: 2 } : {}), ...(spatial ? { spatial: true } : {}) }); // source/location-use.json (location-use.mjs): the place in use instead of an empty space; reference-sheets / spatial-model pins: realism and the space plan
    assets.push({
      id: l.id, kind: 'location', name: l.name, intExt: l.intExt,
      promptFile: null, // the single prompt lives in `prompt` and is delivered via assets/reference-prompts.txt
      prompt: pr.text,
      exportPromptFile: null, exportPromptLine: null, // filled by exportPrompts
      referenceFile: `${REFERENCE_ROOT}/${l.id}.png`,
      expectedReferenceFile: `${REFERENCE_ROOT}/${l.id}.png`,
      sheetType: sheets.LOCATION_SHEET_TYPE,
      viewsIncluded: sheets.LOCATION_PANELS.map((p) => p.key),
      referenceFiles: [], status: STATUS.WAITING,
      usedByScenes: u.scenes, recurring: u.scenes.length >= 2, required: needed.locs.has(l.id), requiredBySelectedSegments: needed.locs.get(l.id) ?? [],
      layoutDerived: pr.layoutDerived,
      ...(pr.spaceDerived ? { spaceDerived: true } : {}),
      source: { sluglines: u.scenes.map((k) => `${k}: ${src.scenes.find((s) => s.key === k).heading}`), scriptFacts: l.facts, inferredForReference: l.inferred, mergeNotes: ex.notes.filter((n) => u.scenes.includes(n.scene)) },
    });
  }

  /* props */
  for (const p of propsDoc.props) {
    const pr = sheets.propPrompt(p);
    assets.push({
      id: p.id, kind: 'prop', name: p.name, scale: p.scale,
      promptFile: emit('prop', `${p.id}.txt`, pr.text),
      referenceFiles: [], status: STATUS.WAITING,
      usedByScenes: scenesMentioning([...p.aliases]),
      required: needed.props.has(p.id), requiredBySelectedSegments: needed.props.get(p.id) ?? [],
      expectedReferenceFile: `${REFERENCE_ROOT}/${p.id}.png`,
      source: { why: p.why, scriptFacts: p.scriptFacts, inferredForReference: p.inferredForReference },
    });
  }

  const manifest = {
    schema: 'production-trial-asset-manifest/1',
    generatedAt: new Date().toISOString(),
    imageGeneration: 'DISABLED — this pipeline writes prompts only. References are produced externally and ingested.',
    styleLock: { character: 'professional photorealistic live-action full-color character reference (one real person per image: full-body + head-and-shoulders portrait of the same individual)', location: 'professional realistic full-color environment reference sheet (one 2x2 multi-view sheet per image)', prop: 'professional realistic full-color prop reference sheet' },
    referenceNaming: 'assets/references/<ID>.(png|jpg|webp) — every reference image directly in assets/references/, no sub-folders; CHAR-/LOC-/PROP- prefix classifies it. A location file is its whole 2x2 multi-view sheet.',
    locationSheet: 'Each location has ONE ID, ONE prompt and ONE final image: a 2x2 sheet (top-left establishing, top-right reverse, bottom-left 90-degree side, bottom-right key interaction zone). Views are panels inside that image, never separate files. An Omni segment attaches the one sheet as a multi-angle environment reference.',
    selectionNote: 'required = used by at least one segment of the current planning/all-segments.json skeleton (rebuilt by prepare-assets; no Omni prompts built).',
    assets,
  };
  exportPrompts(manifest);
  writeJson(A('asset-manifest.json'), manifest);
  writeChecklist(manifest);
  writeLocationReview(manifest);
  writeWardrobePlan(A('WARDROBE-PLAN.md'), manifest, src);
  const st = writeState(manifest, 'prepare-assets');
  return { src, manifest, st };
}

/* ------------------------------ single-file export ------------------------------ */
// The whole handoff is exactly two files (no batching):
//   assets/reference-prompts.txt   line k  = prompt for image #k, one physical line each, no blank/header/separator lines
//   assets/reference-id-list.txt   line k  = "k. <ID>", numbering 1..N, same order
// Order: mandatory first, then optional, manifest order inside each group. Recorded in asset-manifest.json -> export.

export const flattenPrompt = (text) => text.replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();

export function exportItems(manifest) {
  const items = [];
  for (const a of manifest.assets) items.push({ id: a.id, kind: a.kind, required: a.required, promptFile: a.promptFile, prompt: a.prompt, expectedReferenceFile: a.expectedReferenceFile });
  // mandatory first, stable inside each group (manifest order)
  return [...items.filter((x) => x.required), ...items.filter((x) => !x.required)];
}

export function exportPrompts(manifest) {
  const items = exportItems(manifest);
  const lines = items.map((it) => {
    const line = flattenPrompt(it.promptFile ? readFileSync(join(TRIAL, it.promptFile), 'utf8') : it.prompt);
    if (!line || /\n/.test(line)) throw new Error(`prompt for ${it.id} is empty or multi-line`);
    return line;
  });
  writeFileSync(join(TRIAL, PROMPTS_FILE), `${lines.join('\n')}\n`);
  writeFileSync(join(TRIAL, ID_LIST_FILE), `${items.map((it, k) => `${k + 1}. ${it.id}`).join('\n')}\n`);
  items.forEach((it, k) => { if (it.kind === 'location') { const a = manifest.assets.find((x) => x.id === it.id); a.exportPromptFile = 'reference-prompts.txt'; a.exportPromptLine = k + 1; } });
  delete manifest.exportBatches;
  delete manifest.exportNote;
  manifest.export = {
    promptsFile: PROMPTS_FILE, idListFile: ID_LIST_FILE, count: items.length,
    note: 'Line k of the prompts file = image #k = "k. ID" in the id list. Prompts are flattened to one physical line each. No batching.',
    items: items.map((it, k) => ({ n: k + 1, id: it.id, promptFile: it.promptFile, saveAs: it.expectedReferenceFile })),
  };
  return manifest.export;
}

/* --------------------------------- ingest --------------------------------- */

function filesFor(dir, base) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => EXT.includes(extname(f).toLowerCase()) && f.slice(0, -extname(f).length) === base).sort();
}

export function ingestReferences() {
  const manifest = readJson(A('asset-manifest.json'));
  const report = { approved: [], waiting: [], invalid: [], unmatched: [] };
  const known = new Set();
  const dir = A('references');
  const check = (rec, kind, id) => {
    known.add(id);
    const files = filesFor(dir, id);
    const good = [];
    for (const f of files) {
      const p = join(dir, f);
      const buf = readFileSync(p);
      const k = imageKind(buf);
      if (!k || statSync(p).size < 64) report.invalid.push(`${rel(p)} is not a valid image (${k ?? 'unrecognised bytes'})`);
      else good.push({ file: rel(p), bytes: buf.length, format: k, sha256: createHash('sha256').update(buf).digest('hex') });
    }
    rec.referenceFiles = good.map((g) => g.file);
    rec.referenceInfo = good;
    rec.status = good.length ? STATUS.APPROVED : STATUS.WAITING;
    (good.length ? report.approved : report.waiting).push(id);
  };
  for (const a of manifest.assets) {
    check(a, a.kind, a.id);
  }
  if (existsSync(dir)) {
    for (const f of readdirSync(dir)) {
      if (statSync(join(dir, f)).isDirectory()) { report.unmatched.push(`${rel(join(dir, f))} (sub-folders are not scanned; references go directly in assets/references/)`); continue; }
      const base = f.slice(0, f.length - extname(f).length);
      if (!known.has(base) || !EXT.includes(extname(f).toLowerCase())) if (!f.startsWith('.') && !/\.(md|txt)$/i.test(f)) report.unmatched.push(rel(join(dir, f)));
    }
  }
  manifest.lastIngestAt = new Date().toISOString();
  writeJson(A('asset-manifest.json'), manifest);
  writeChecklist(manifest);
  writeState(manifest, 'ingest-references');
  return { manifest, report };
}

/* ------------------------------ gate + state ------------------------------ */

export function missingRequired(manifest) {
  const out = [];
  for (const a of manifest.assets.filter((x) => x.required)) {
    if (a.status !== STATUS.APPROVED) out.push({ id: a.id, folder: `${REFERENCE_ROOT}/`, file: a.expectedReferenceFile, prompt: a.promptFile ?? `${PROMPTS_FILE} line ${a.exportPromptLine}` });
  }
  return out;
}

function writeState(manifest, by) {
  const missing = missingRequired(manifest);
  const st = { status: missing.length ? 'WAITING_FOR_REFERENCES' : 'REFERENCES_READY', updatedAt: new Date().toISOString(), by, mandatoryMissing: missing.map((m) => m.id), mandatoryTotal: manifest.assets.filter((a) => a.required).length };
  writeJson(join(TRIAL, 'pipeline-state.json'), st);
  return st;
}

function writeChecklist(manifest) {
  const rows = [];
  for (const a of manifest.assets) rows.push([a.required ? 'MANDATORY' : 'optional', a.id, a.status, a.promptFile ?? `${PROMPTS_FILE} line ${a.exportPromptLine}`, a.expectedReferenceFile, a.identitySource ?? '—']);
  rows.sort((x, y) => (x[0] === y[0] ? x[1].localeCompare(y[1]) : x[0] === 'MANDATORY' ? -1 : 1));
  const md = ['# Reference checklist', '', 'Generate each image in an external tool from its prompt file, save it at exactly the path shown, directly under assets/references/ (png/jpg/webp), then run `ingest-references`.', 'One image per file. An OUTFIT VARIANT (`CHAR-<ID>-<CODE>`) is made FROM its base image: attach the file named in the last column together with the prompt; the prompt does not describe the person again. Each location is listed once: its single image is a 2x2 multi-view sheet (establishing, reverse, 90-degree side, key interaction zone as four panels in one image).', '', '| Priority | Asset | Status | Prompt (file or export line) | Save the image as | Attach this image to the image tool (OUTFIT VARIANT only) |', '| --- | --- | --- | --- | --- | --- |', ...rows.map((r) => `| ${r.map((c) => `\`${c}\``).join(' | ')} |`), ''].join('\n');
  writeFileSync(A('REFERENCE-CHECKLIST.md'), md + fivePanelChecklist(manifest));
}

/**
 * Acceptance of the five-panel character sheets (films pinned to source/reference-layout.json): look at every image BEFORE it is used, because a mark on the wrong side or a mark that
 * turned into freckles cannot be repaired by the video prompt. Empty for a film that is not pinned.
 */
export function fivePanelChecklist(manifest) {
  const chars = manifest.assets.filter((a) => a.kind === 'character' && a.sheet?.layout === 'five-panel');
  if (!chars.length) return '';
  const base = new Map(chars.filter((a) => !a.variantOf).map((a) => [a.id, a]));
  const rows = chars.map((a) => {
    const marks = (a.variantOf ? base.get(a.variantOf) : a)?.sheet?.marks ?? [];
    const none = a.variantOf && /no marks|none/i.test(String(a.source?.wardrobe ?? '')) ? 'this look declares NO marks' : '';
    const m = marks.length ? marks.map((k) => `${k.kind} on the person's ${k.side ?? '—'} ${k.area} → image ${k.frameSide ?? '—'} side when facing the camera`).join('; ') : 'no lasting mark';
    return `| \`${a.id}\` | ${a.variantOf ? 'variant of `' + a.variantOf + '`' : 'base'} | ${none || m} |`;
  });
  return [
    '',
    '## Five-panel acceptance (do this for EVERY image before it is used)',
    '',
    'Layout: A full-body front (left half) · B face close-up front · C side profile · D back view · E detail of the marks. Reject and regenerate the image if any line below is false.',
    '',
    '- [ ] All five panels are present and show ONE person (a variant: the same person as its base image, same face, same marks).',
    '- [ ] A mark is on the SAME side in panels B, C and E. In B (front) the person\'s left is on the RIGHT of the image, and the reverse.',
    '- [ ] The mark is readable in panel A when the image is shrunk to a thumbnail.',
    '- [ ] Panel C turns toward the mark (a profile facing the LEFT edge shows the person\'s LEFT side).',
    '- [ ] A scar is one smooth, glossy, pale band — not freckles, not a rash, not speckles, not a thin line.',
    '- [ ] A variant keeps every mark of its base on the same side, unless this table says the look has none; a "no marks" look shows smooth skin on both sides in every panel.',
    '- [ ] If the mark is on the wrong side: fix the IMAGE (regenerate or flip it) — the video prompt states the side from the spec and cannot repair a wrong picture.',
    '',
    '| Image | Kind | Marks the spec requires |',
    '| --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}

export function writeLocationReview(manifest) {
  const locs = manifest.assets.filter((a) => a.kind === 'location');
  const out = [
    '# Location canon review',
    '',
    'Each location is ONE canonical environment with ONE prompt and ONE final image: a professional realistic full-color 2x2 multi-view sheet. The four views are panels inside that single image, not separate files, and there is no phase-1 / phase-2 generation.',
    '',
    'Required panels in every sheet:',
    '- top-left: establishing view',
    '- top-right: reverse view (180 degrees)',
    '- bottom-left: 90-degree side view',
    '- bottom-right: key interaction-zone view',
    '',
    'All four panels must show identical architecture, furniture, layout, materials, doors, windows, fixed fixtures, lighting fixtures and spatial relationships; only the camera viewpoint changes. No characters, no story action, not a storyboard frame; every panel is rendered in realistic full color, with no palette, swatch or color-lock board on the sheet.',
    '',
    `${locs.length} locations (${locs.filter((l) => l.required).length} mandatory for the selected-10 segments).`,
    '',
  ];
  locs.forEach((a, i) => {
    out.push(`## ${i + 1}. ${a.id}`, '',
      `- Name: ${a.name} (${a.intExt}); ${a.required ? `MANDATORY (segments ${a.requiredBySelectedSegments.join(', ')})` : 'optional'}`,
      `- Scenes: ${a.usedByScenes.join(', ')}`,
      `- Sheet: ${a.sheetType}; panels: ${a.viewsIncluded.join(', ')}`,
      `- Prompt: ${PROMPTS_FILE} line ${a.exportPromptLine} (one prompt, one image)`,
      `- Save the image as: ${a.expectedReferenceFile}`,
      `- Spatial layout: ${a.spaceDerived ? 'from the space plan (tools/spec-locations.mjs `space`, compass directions): the four panels are computed from it; the plan is a design decision where the script is silent, review it' : a.layoutDerived ? 'DERIVED design decision (source is silent) — repeated identically in every panel; review it' : 'none specified — the four panels use the generic viewpoint definitions'}`,
      `- Script facts: ${a.source.scriptFacts.map((f) => `${f.scene} "${f.quote}"`).join('; ')}`,
      `- Inferred for the reference: ${a.source.inferredForReference.join('; ') || 'nothing'}`, '');
  });
  writeFileSync(A('LOCATION-CANON-REVIEW.md'), out.join('\n'));
}

/* ------------------------------ build-omni ------------------------------ */

export async function buildOmni() {
  const p = A('asset-manifest.json');
  if (!existsSync(p)) return { code: 3, message: 'No asset manifest: run prepare-assets first.' };
  const manifest = readJson(p);
  // re-verify files on disk, not just the recorded status
  for (const a of manifest.assets) for (const f of a.referenceFiles ?? []) if (!existsSync(join(TRIAL, f))) a.status = STATUS.WAITING;
  const missing = missingRequired(manifest);
  if (missing.length) {
    const st = writeState(manifest, 'build-omni');
    return { code: 2, status: 'WAITING_FOR_REFERENCES', missing, state: st };
  }
  const { buildInput } = await imp('build-input.mjs');
  const refs = {};
  // a location reference is ONE multi-view 2x2 sheet; a segment attaches that single file as its multi-angle environment reference
  for (const a of manifest.assets) if (a.referenceFiles[0]) refs[a.id] = a.referenceFiles[0];
  const { input } = await buildInput({ references: refs });
  writeJson(join(TRIAL, 'planning', 'omni-input.json'), input);
  return { code: 0, status: 'REFERENCES_READY', message: 'References are ready and planning/omni-input.json was rebuilt with them. Next: the planner fills planning/full-plan/*.mjs (creative fields per segment), then run tools/build-full-video-prompts.mjs.' };
}

/* ------------------------------------ brief ------------------------------------ */
// The brief the authors work from is GENERATED, never copied from an earlier run: the rules in it belong to the skill (references/author-brief.template.md), the film's own part
// (story, cast tags, staging) is the lead's source/brief-film.md. The file carries the hash of the template it was made from; when the skill's rules change, the stamp
// no longer matches and the author tools say so. (`brief` writes it, `brief --check` reports on it; nothing here is a gate.)

const SKILL_DIR = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production');
export const BRIEF_FILE = join(TRIAL, 'planning', 'AUTHOR-BRIEF.md');
const BRIEF_STAMP = /^<!-- brief-rules: ([0-9a-f]{12}) -->/;
const lf = (s) => String(s).replace(/\r\n/g, '\n');
/** The rules of the brief: the skill's template (the stamp covers it). */
export const briefTemplate = () => {
  const base = lf(readFileSync(join(SKILL_DIR, 'references', 'author-brief.template.md'), 'utf8'));
  return base;
};
export const briefStamp = (template) => createHash('sha256').update(lf(template)).digest('hex').slice(0, 12);

/** the content ceiling the brief states: the film's source/segment-length.json, or the default */
function briefContentCeiling() {
  const f = join(TRIAL, 'source', 'segment-length.json');
  const pin = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
  return pin && Number(pin.segmentLength) >= 1 ? pin.maxContentSeconds : 9;
}

/** the brief of this run: the template's rules + the workspace paths + the lead's film section */
export function renderBrief() {
  const template = briefTemplate();
  const filmFile = join(TRIAL, 'source', 'brief-film.md');
  const film = existsSync(filmFile) ? lf(readFileSync(filmFile, 'utf8')).trim() : '## The film\n\n(The lead has not written source/brief-film.md: the film, its characters and their tags, the staging rules of its scenes go there. Write it, then regenerate this brief.)';
  const body = template.replace(/<!--[\s\S]*?-->\n\n?/, '')
    .split('{{WORKSPACE_FWD}}').join(TRIAL.replace(/\\/g, '/'))
    .split('{{WORKSPACE}}').join(TRIAL)
    .split('{{SKILL_REFS}}').join(join(SKILL_DIR, 'references'))
    .split('content ≤ 9s + a ~1s end hold').join(`content ≤ ${briefContentCeiling()}s + a ~1s end hold`)
    .split('{{FILM}}').join(`${spatialModelOn(TRIAL) ? `${SPACE_BRIEF}
` : ''}${frameProgressionOn(TRIAL) ? `${FRAME_BRIEF}
` : ''}${film}`); // source/spatial-model.json: how the authors use the space (space.mjs); source/frame-progression.json: how close the camera comes (frame-progression.mjs)
  return { text: `<!-- brief-rules: ${briefStamp(template)} -->\n${body}`, stamp: briefStamp(template), hasFilm: existsSync(filmFile) };
}

/** 'missing' | 'current' | 'stale' (made from older rules) | 'unstamped' (not generated at all: written by hand or copied from another run) */
export function briefStatus(candidates = [BRIEF_FILE]) {
  const files = candidates.filter((f) => existsSync(f));
  if (!files.length) return { state: 'missing', file: BRIEF_FILE };
  const file = files[0];
  const m = lf(readFileSync(file, 'utf8')).match(BRIEF_STAMP);
  const now = briefStamp(briefTemplate());
  return { state: !m ? 'unstamped' : m[1] === now ? 'current' : 'stale', file, stamp: m?.[1] ?? null, now };
}
export function briefWarning(status = briefStatus()) {
  const s = status;
  if (s.state === 'missing' || s.state === 'current') return '';
  return `WARNING: ${rel(s.file)} ${s.state === 'stale' ? 'was generated from older rules' : 'was not generated from the skill\'s template'}: it may still carry rules the skill no longer has. Regenerate it: node tools/pipeline.mjs brief`;
}

/* ----------------------------------- CLI ----------------------------------- */

const USAGE = `pipeline.mjs <command> [--root <dir>]
  prepare-assets     extract assets, write prompt files + asset-manifest.json, stop at WAITING_FOR_REFERENCES
  ingest-references  register images placed under assets/references/
  export-prompts     (re)write assets/reference-prompts.txt + assets/reference-id-list.txt (single files, no batching)
  build-omni         continue only when every mandatory reference is approved
  brief              write planning/AUTHOR-BRIEF.md from the skill's template + source/brief-film.md (--check: is the existing one made from the current rules?)
  status             show pipeline-state.json`;

async function main() {
  const cmd = argv[0];
  if (cmd === 'prepare-assets') {
    const { src, manifest, st } = await prepareAssets();
    const n = (k) => manifest.assets.filter((a) => a.kind === k);
    const promptCount = manifest.assets.length;
    console.log(`scenes ${src.stats.scenes}, beats ${src.stats.beats}; characters ${n('character').length}, locations ${n('location').length}, props ${n('prop').length}; prompt files ${promptCount}`);
    console.log(`STATUS: ${st.status} (${st.mandatoryMissing.length}/${st.mandatoryTotal} mandatory references missing)`);
    console.log('Next: generate images externally from assets/reference-prompts.txt (one line per image; locations: one 2x2 sheet each), save per assets/REFERENCE-CHECKLIST.md, run ingest-references.');
  } else if (cmd === 'ingest-references') {
    const { report, manifest } = ingestReferences();
    console.log(`approved ${report.approved.length}, still waiting ${report.waiting.length}`);
    for (const x of report.invalid) console.log(`INVALID: ${x}`);
    for (const x of report.unmatched) console.log(`UNMATCHED (name does not match any asset): ${x}`);
    const miss = missingRequired(manifest);
    console.log(miss.length ? `STATUS: WAITING_FOR_REFERENCES (${miss.length} mandatory missing)` : 'STATUS: REFERENCES_READY');
  } else if (cmd === 'build-omni') {
    const r = await buildOmni();
    if (r.code === 2) {
      console.log('STATUS: WAITING_FOR_REFERENCES\nMISSING REFERENCES:');
      for (const m of r.missing) console.log(`  ${m.id}  →  save as ${m.file}   (prompt: ${m.prompt})`);
      console.log(`\nPlace the files at the paths above (relative to ${TRIAL}) and run ingest-references.`);
    } else console.log(r.status ? `STATUS: ${r.status}\n${r.message}` : r.message);
    process.exitCode = r.code;
  } else if (cmd === 'export-prompts') {
    const m = readJson(A('asset-manifest.json'));
    const b = exportPrompts(m);
    writeJson(A('asset-manifest.json'), m);
    writeLocationReview(m);
    console.log(`${b.count} prompts in ${b.promptsFile} + ${b.idListFile}`);
  } else if (cmd === 'brief') {
    if (argv.includes('--check')) {
      const s = briefStatus();
      console.log(s.state === 'current' ? `BRIEF current (${rel(s.file)}, rules ${s.stamp})` : s.state === 'missing' ? `BRIEF missing: node tools/pipeline.mjs brief` : briefWarning());
    } else {
      const b = renderBrief();
      mkdirSync(dirname(BRIEF_FILE), { recursive: true });
      writeFileSync(BRIEF_FILE, b.text);
      console.log(`BRIEF written: ${rel(BRIEF_FILE)} (rules ${b.stamp})${b.hasFilm ? '' : '\n  source/brief-film.md is missing: the film section of the brief is a placeholder until the lead writes it.'}`);
    }
  } else if (cmd === 'status') {
    console.log(existsSync(join(TRIAL, 'pipeline-state.json')) ? readFileSync(join(TRIAL, 'pipeline-state.json'), 'utf8') : 'no state yet: run prepare-assets');
  } else console.log(USAGE);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`✗ ${e.message}`);
    process.exitCode = 1;
  });
}
