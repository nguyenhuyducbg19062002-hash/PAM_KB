#!/usr/bin/env node
// Deterministic packaging: the lookup workbooks. No model, no re-authoring, no new prompt text.
//
//   node tools/export-xlsx.mjs reference            write assets/reference-prompts.xlsx  (STT | Reference ID | Prompt tạo reference)
//   node tools/export-xlsx.mjs video                write assets/all-video-prompts.xlsx  (STT segment | Nội dung prompt của segment | Reference IDs)
//   node tools/export-xlsx.mjs voice-overlay       write assets/voice-overlay.xlsx      (ID segment | Nội dung thoại tạo ngoài) — exactly two columns
//                                                  (+ a second sheet "Cue nhạc" when source/music-cues.json pins it; the first sheet does not change)
//   node tools/export-xlsx.mjs all                  all three
//   node tools/export-xlsx.mjs verify reference|video|voice-overlay|all   re-open the workbook(s) and run every assertion; no writing
//
// Sources of truth (never a second copy of any prompt):
//   reference:  assets/asset-manifest.json (+ promptFile) -> assets/reference-prompts.txt + assets/reference-id-list.txt
//               The cell holds the source prompt with its real line breaks; its flattened form must equal the TXT line.
//   video:      assets/all-video-prompts.txt (omni-flat-line/1: ONE prompt per physical line, newline -> space) read line by line; the XLSX prompt cell is the same single line; each must equal the flattened
//               canonical compiled prompt (video-full/NNN/prompt.txt and a fresh recompile from plan.json).
//   voice-overlay: video-full/input.json + plan.json -> one row per EXTERNAL audio unit (see tools/voice-overlay.mjs): internal voice, narration,
//               voice-over, and every speaker who is not visible in the segment. The text is the source text, never paraphrased, and appears in no
//               video prompt; on-screen dialogue of a visible speaker is never a row (it lives in the Omni prompt).
// XLSX I/O is done by tools/xlsx_io.py (openpyxl); all content decisions and assertions live here.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { decodeFlatLines, flattenPrompt } from './prompt-flat-format.mjs';
import { attachedReferenceIds, parseReferenceIds } from './reference-ids.mjs';
import { MUSIC_CUES_PIN, MUSIC_CUE_HEADERS, MUSIC_CUE_SHEET, OVERLAY_HEADERS, OVERLAY_XLSX, musicCueCells, musicCueRows, overlayRows, verifyOverlay } from './voice-overlay.mjs';
import { VOICE_TAGS_FILE, checkVoiceTags, loadVoiceTags, nameWords, stripTags } from './voice-tags.mjs';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(TOOLS, '..');
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const A = (f) => join(TRIAL, 'assets', f);
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const PY = process.env.PYTHON || 'python';
const CELL_LIMIT = 32767; // Excel's per-cell character limit

export const REF_XLSX = 'assets/reference-prompts.xlsx';
export const VIDEO_XLSX = 'assets/all-video-prompts.xlsx';
export const REF_HEADERS = ['STT', 'Reference ID', 'Prompt tạo reference'];
export const VIDEO_HEADERS = ['STT segment', 'Nội dung prompt của segment', 'Reference IDs'];

const flat = (t) => t.replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim(); // same normalisation as pipeline.flattenPrompt

function py(args, opts = {}) {
  const r = spawnSync(PY, [join(TOOLS, 'xlsx_io.py'), ...args], { encoding: 'utf8', maxBuffer: 1 << 29, ...opts });
  if (r.error || r.status !== 0) throw new Error(`xlsx_io.py ${args[0]} failed: ${r.error?.message ?? ''}${r.stderr}`);
  return r.stdout;
}
function writeXlsx(spec, outPath) {
  const dir = mkdtempSync(join(tmpdir(), 'xlsx-spec-'));
  try {
    const specPath = join(dir, 'spec.json');
    writeFileSync(specPath, JSON.stringify(spec));
    py(['write', specPath, outPath]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const readXlsx = (p) => JSON.parse(py(['read', p]));

/** Layout promises shared by both workbooks. */
function checkLayout(book, headers, textCols, wrapCol, N, fails, label, sheets = 1) {
  const fail = (m) => fails.push(`${label}: ${m}`);
  if (book.sheets.length !== sheets) fail(`expected ${sheets === 1 ? 'one sheet' : `${sheets} sheets`}, found ${book.sheets.length}`);
  if (book.maxCol !== headers.length) fail(`expected exactly ${headers.length} columns, found ${book.maxCol}`);
  if (JSON.stringify(book.rows[0]?.map((c) => c.v)) !== JSON.stringify(headers)) fail(`header row is ${JSON.stringify(book.rows[0]?.map((c) => c.v))}`);
  if (book.maxRow !== N + 1) fail(`data rows ${book.maxRow - 1} != ${N}`);
  if (book.freeze !== 'A2') fail(`header row is not frozen (freeze=${book.freeze})`);
  if (book.autoFilter !== `A1:${'ABCDEFGH'[headers.length - 1]}${N + 1}`) fail(`autofilter is ${book.autoFilter}`);
  if (book.merged.length) fail(`merged cells: ${book.merged.join(',')}`);
  for (const [col, w] of Object.entries(book.widths)) if (!(w >= 6)) fail(`column ${col} width ${w}`);
  if (!(book.widths.B >= 20 && book.widths[wrapCol] >= 60)) fail(`column widths too small (${JSON.stringify(book.widths)})`);
  book.rows.slice(1).forEach((row, i) => {
    textCols.forEach((c) => { if (row[c - 1].t !== 's' || row[c - 1].fmt !== '@') fail(`row ${i + 2} col ${c} is not a text-format string (${row[c - 1].t}/${row[c - 1].fmt})`); });
    if (!row['ABC'.indexOf(wrapCol)]?.wrap) fail(`row ${i + 2}: wrap text is off in column ${wrapCol}`);
  });
}

/* ------------------------------------ reference ------------------------------------ */

async function referenceRows() {
  const { exportItems } = await import(pathToFileURL(join(TOOLS, 'pipeline.mjs')).href);
  const manifest = readJson(A('asset-manifest.json'));
  const items = exportItems(manifest);
  const idLines = readFileSync(A('reference-id-list.txt'), 'utf8').replace(/\n$/, '').split('\n');
  const promptLines = readFileSync(A('reference-prompts.txt'), 'utf8').replace(/\n$/, '').split('\n');
  const rows = items.map((it, k) => {
    const src = it.promptFile ? readFileSync(join(TRIAL, it.promptFile), 'utf8') : it.prompt;
    return { n: k + 1, id: it.id, prompt: src.replace(/\r\n/g, '\n').trimEnd() };
  });
  return { rows, idLines, promptLines, manifest };
}

function assertReference(book, ctx) {
  const fails = [];
  const { rows, idLines, promptLines, manifest } = ctx;
  const N = idLines.length;
  const data = book.rows.slice(1);
  checkLayout(book, REF_HEADERS, [2, 3], 'C', N, fails, 'reference');
  if (data.length !== N || data.length !== manifest.assets.length || data.length !== promptLines.length) fails.push(`row count ${data.length} != id list ${N} / prompt lines ${promptLines.length} / manifest assets ${manifest.assets.length}`);
  const ids = data.map((r) => r[1].v);
  data.forEach((r, i) => {
    const m = idLines[i]?.match(/^(\d+)\. (\S+)$/);
    if (r[0].v !== i + 1) fails.push(`row ${i + 2}: STT ${r[0].v} is not ${i + 1}`);
    if (!m || Number(m[1]) !== i + 1) { fails.push(`id list line ${i + 1} is malformed: ${idLines[i]}`); return; }
    if (r[1].v !== m[2]) fails.push(`row ${i + 2}: ID ${r[1].v} != id-list line ${i + 1} (${m[2]})`);
    const cell = r[2].v;
    if (typeof cell !== 'string' || !cell.trim()) { fails.push(`row ${i + 2}: empty prompt`); return; }
    if (cell.length > CELL_LIMIT) fails.push(`row ${i + 2}: prompt is ${cell.length} chars (> Excel cell limit)`);
    if (flat(cell) !== promptLines[i]) fails.push(`row ${i + 2} (${m[2]}): prompt differs from reference-prompts.txt line ${i + 1}`);
    if (!cell.includes('\n')) fails.push(`row ${i + 2} (${m[2]}): the multi-line source prompt lost its line breaks`);
    if (cell !== ctx.rows[i].prompt) fails.push(`row ${i + 2} (${m[2]}): prompt differs from its source (promptFile / manifest)`);
  });
  if (new Set(ids).size !== ids.length) fails.push('duplicate reference IDs');
  const missing = manifest.assets.map((a) => a.id).filter((id) => !ids.includes(id));
  if (missing.length) fails.push(`missing IDs: ${missing.join(', ')}`);
  return { fails, N };
}

async function doReference(write) {
  const ctx = await referenceRows();
  const pre = [];
  if (ctx.rows.length !== ctx.idLines.length || ctx.rows.length !== ctx.promptLines.length) pre.push(`source counts disagree: ${ctx.rows.length} assets / ${ctx.idLines.length} id lines / ${ctx.promptLines.length} prompt lines`);
  if (pre.length) return { ok: false, fails: pre };
  if (write) {
    writeXlsx({ sheet: 'reference-prompts', headers: REF_HEADERS, widths: [8, 42, 130], textColumns: [2, 3], wrapColumns: [3], rows: ctx.rows.map((r) => [r.n, r.id, r.prompt]) }, A('reference-prompts.xlsx'));
  }
  if (!existsSync(A('reference-prompts.xlsx'))) return { ok: false, fails: [`${REF_XLSX} does not exist`] };
  const { fails, N } = assertReference(readXlsx(A('reference-prompts.xlsx')), ctx);
  return { ok: fails.length === 0, fails, N, path: REF_XLSX };
}

/* ------------------------------------ video ------------------------------------ */

async function doVideo(write) {
  const FINAL = A('all-video-prompts.txt');
  if (!existsSync(FINAL)) return { ok: false, fails: [`${'assets/all-video-prompts.txt'} does not exist — the video export is blocked, so there is no canonical prompt set to package (run tools/build-full-video-prompts.mjs; no partial XLSX is written)`] };
  const OUT = join(TRIAL, 'video-full');
  const { compileSegment, finalPrompt, segmentPresence } = await import(pathToFileURL(join(SKILL, 'compiler.mjs')).href);
  const canonical = [...readJson(join(TRIAL, 'planning', 'all-segments.json')).segments].sort((a, b) => a.allIndex - b.allIndex);
  const input = readJson(join(OUT, 'input.json'));
  const plan = readJson(join(OUT, 'plan.json'));
  const raw = readFileSync(FINAL, 'utf8');
  let lines = [];
  const pre = [];
  try { lines = decodeFlatLines(raw); } catch (e) { pre.push(`all-video-prompts.txt is not a one-prompt-per-line file: ${e.message}`); }
  const N = canonical.length;
  const width = Math.max(2, String(N).length);
  const knownIds = new Set([...input.characters, ...input.locations, ...input.props].map((e) => e.id).concat(input.characters.flatMap((c) => (c.outfits ?? []).map((o) => o.id))));
  if (!pre.length && lines.length !== N) pre.push(`all-video-prompts.txt has ${lines.length} lines, canonical segments ${N}`);
  if (pre.length) return { ok: false, fails: pre };
  // Reference IDs = the images attached to the segment (real ids: an outfit variant is listed as CHAR-X-CODE although the prompt names @CHAR-X), in attachment order
  const manifests = lines.map((_, i) => compileSegment(input, plan.segments[i], { constraints: [] }).manifest);
  const rows = lines.map((l, i) => ({ n: i + 1, prompt: l, ids: attachedReferenceIds(manifests[i]) }));
  if (write) {
    writeXlsx({ sheet: 'video-prompts', headers: VIDEO_HEADERS, widths: [14, 130, 70], textColumns: [2, 3], wrapColumns: [2], rows: rows.map((r) => [r.n, r.prompt, r.ids.join('; ')]) }, A('all-video-prompts.xlsx'));
  }
  if (!existsSync(A('all-video-prompts.xlsx'))) return { ok: false, fails: [`${VIDEO_XLSX} does not exist`] };
  const book = readXlsx(A('all-video-prompts.xlsx'));
  const fails = [];
  checkLayout(book, VIDEO_HEADERS, [2, 3], 'B', N, fails, 'video');
  const data = book.rows.slice(1);
  if (data.length !== N) fails.push(`row count ${data.length} != canonical ${N}`);
  const seenPrompts = new Set();
  data.forEach((r, i) => {
    const seg = canonical[i];
    const tag = `row ${i + 2} (${seg?.seedId})`;
    if (r[0].v !== i + 1) fails.push(`${tag}: STT ${r[0].v} is not ${i + 1}`);
    const cell = r[1].v;
    if (typeof cell !== 'string' || !cell.trim()) { fails.push(`${tag}: empty prompt`); return; }
    if (cell.length > CELL_LIMIT) fails.push(`${tag}: prompt is ${cell.length} chars (> Excel cell limit)`);
    // the cell is the SAME single-line prompt as the TXT: no LF, no CR, no literal backslash escape
    if (/[\n\r]/.test(cell)) fails.push(`${tag}: prompt cell contains a real line break (LF / CR)`);
    if (cell.includes('\\n') || cell.includes('\\r')) fails.push(`${tag}: cell contains a literal backslash escape (\\n / \\r)`);
    // row N == TXT line N == flattened canonical compiled prompt N
    if (cell !== lines[i]) fails.push(`${tag}: prompt differs from all-video-prompts.txt line ${i + 1}`);
    const stored = join(OUT, String(i + 1).padStart(width, '0'), 'prompt.txt');
    if (!existsSync(stored) || flattenPrompt(readFileSync(stored, 'utf8')) !== cell) fails.push(`${tag}: prompt differs from the flattened canonical compiled ${stored.split(/[\\/]/).slice(-2).join('/')}`);
    const fresh = compileSegment(input, plan.segments[i], { constraints: [] });
    if (plan.segments[i].id !== seg.seedId || flattenPrompt(finalPrompt(fresh)) !== cell) fails.push(`${tag}: prompt differs from a fresh recompile of ${seg.seedId}`);
    if (seenPrompts.has(cell)) fails.push(`${tag}: duplicate prompt`);
    seenPrompts.add(cell);
    // Reference IDs = the images attached to the segment, by their real ids (an outfit variant is CHAR-X-CODE although the prompt names the tag @CHAR-X), in attachment order
    const want = attachedReferenceIds(fresh.manifest);
    const got = typeof r[2].v === 'string' ? r[2].v.split('; ').filter(Boolean) : [];
    if (JSON.stringify(got) !== JSON.stringify(want)) fails.push(`${tag}: Reference IDs "${r[2].v}" != the segment's attached images ${want.join('; ')}`);
    if (r[2].v !== want.join('; ')) fails.push(`${tag}: Reference IDs cell is not "; "-joined real reference IDs`);
    if (new Set(got).size !== got.length || got.some((id) => /^@|\s/.test(id))) fails.push(`${tag}: duplicate or malformed IDs`);
    for (const id of got) if (!knownIds.has(id)) fails.push(`${tag}: ${id} is not a known entity`);
    // every attached reference is named in the prompt by its tag (in REFERENCE BINDING at least), and the prompt names nothing that is not attached: a speaker who is not
    // visible (external audio) is never named in the prompt
    const tagIds = fresh.manifest.filter((m) => m.kind !== 'keyframe').map((m) => m.tag.slice(1));
    if (JSON.stringify(parseReferenceIds(cell)) !== JSON.stringify(tagIds)) fails.push(`${tag}: the tags named in the prompt ${parseReferenceIds(cell).join('; ')} are not the attached tags ${tagIds.join('; ')}`);
    for (const sp of segmentPresence(input, plan.segments[i]).externalSpeakers) if (sp.id && tagIds.includes(sp.id)) fails.push(`${tag}: ${sp.id} is not visible in the segment (external audio) and must not be listed in Reference IDs`);
  });
  const ids = data.map((r) => r[0].v);
  if (new Set(ids).size !== N || ids.some((v, i) => v !== i + 1)) fails.push('STT is not 1..N without gaps or duplicates');
  return { ok: fails.length === 0, fails, N, path: VIDEO_XLSX };
}

/* ------------------------------------ voice overlay (external audio) ------------------------------------ */

async function doOverlay(write) {
  const OUT = join(TRIAL, 'video-full');
  if (!existsSync(join(OUT, 'input.json')) || !existsSync(join(OUT, 'plan.json'))) return { ok: false, fails: ['video-full/input.json + plan.json do not exist — run tools/build-full-video-prompts.mjs first'] };
  const { compilePlan } = await import(pathToFileURL(join(SKILL, 'compiler.mjs')).href);
  const input = readJson(join(OUT, 'input.json'));
  const plan = readJson(join(OUT, 'plan.json'));
  const rows = overlayRows(input, plan);
  const srcPath = join(TRIAL, 'source', 'normalized-input.json');
  const src = existsSync(srcPath) ? readJson(srcPath) : null;
  // ElevenLabs v3/v4 audio tags: with a complete, valid source/voice-tags.json every workbook line is "[emotion, delivery] line" (tools/voice-tags.mjs);
  // without the file the workbook keeps the plain lines (older films). While writing, a stale or incomplete file falls back to plain lines so the build never
  // fails on it (run-pipeline's VOICETAGS stage asks for the tags); verifying a stale or invalid file is a failure.
  const tagFile = loadVoiceTags(join(TRIAL, VOICE_TAGS_FILE));
  const fails = [];
  let texts = rows.map((r) => r.text);
  if (tagFile.errors.length) { if (!write) fails.push(...tagFile.errors); } else if (tagFile.doc) {
    const chk = checkVoiceTags(rows, tagFile.doc, nameWords(src?.characters));
    const bad = [...chk.invalid, ...chk.missing.map((k) => `${k}: no entry in ${VOICE_TAGS_FILE}`), ...chk.stale.map((k) => `${k}: entry for a row that no longer exists`)];
    if (bad.length) { if (!write) fails.push(...bad.map((m) => `voice tags: ${m}`)); } else texts = chk.texts;
  }
  // music cue sheet (source/music-cues.json): a second sheet after the unchanged first one; absent = the one-sheet workbook as before
  const cuePin = join(TRIAL, MUSIC_CUES_PIN);
  const cues = existsSync(cuePin) && Number(readJson(cuePin).musicCues) >= 1 ? musicCueCells(musicCueRows(input, plan, src)) : null;
  const cueSheet = cues && { sheet: MUSIC_CUE_SHEET, headers: MUSIC_CUE_HEADERS, widths: [14, 26, 70, 26, 34, 22, 40], textColumns: [1, 2, 3, 4, 5, 6, 7], wrapColumns: [3, 4, 5, 7], rows: cues };
  if (write) writeXlsx({ sheet: 'voice-overlay', headers: OVERLAY_HEADERS, widths: [14, 120], textColumns: [1, 2], wrapColumns: [2], rows: rows.map((r, i) => [r.segmentId, texts[i]]), ...(cueSheet ? { extraSheets: [cueSheet] } : {}) }, A('voice-overlay.xlsx'));
  if (!existsSync(A('voice-overlay.xlsx'))) return { ok: false, fails: [`${OVERLAY_XLSX} does not exist`] };
  const book = readXlsx(A('voice-overlay.xlsx'));
  checkLayout(book, OVERLAY_HEADERS, [1, 2], 'B', rows.length, fails, 'voice-overlay', cueSheet ? 2 : 1);
  if (book.title !== 'voice-overlay') fails.push(`voice-overlay: the first sheet is "${book.title}", expected "voice-overlay"`);
  if (cueSheet) {
    const cs = (book.extra ?? []).find((x) => x.title === MUSIC_CUE_SHEET);
    if (!cs || book.sheets[1] !== MUSIC_CUE_SHEET) fails.push(`voice-overlay: the second sheet "${MUSIC_CUE_SHEET}" is missing (sheets: ${book.sheets.join(', ')})`);
    else {
      if (JSON.stringify(cs.rows[0]?.map((c) => c.v)) !== JSON.stringify(MUSIC_CUE_HEADERS)) fails.push(`${MUSIC_CUE_SHEET}: header row is ${JSON.stringify(cs.rows[0]?.map((c) => c.v))}`);
      if (cs.maxRow !== cues.length + 1 || cs.maxCol !== MUSIC_CUE_HEADERS.length) fails.push(`${MUSIC_CUE_SHEET}: ${cs.maxRow - 1} rows × ${cs.maxCol} columns, expected ${cues.length} × ${MUSIC_CUE_HEADERS.length}`);
      cs.rows.slice(1).forEach((r, i) => { r.forEach((c, k) => { if ((c.v ?? '') !== (cues[i]?.[k] ?? '')) fails.push(`${MUSIC_CUE_SHEET}: row ${i + 2} column ${k + 1} is "${String(c.v ?? '').slice(0, 40)}", expected "${String(cues[i]?.[k] ?? '').slice(0, 40)}"`); }); });
    }
  } else if (book.sheets.length > 1) fails.push(`voice-overlay: extra sheet(s) ${book.sheets.slice(1).join(', ')} without ${MUSIC_CUES_PIN}`);
  const sheet = book.rows.slice(1).map((r) => [r[0].v, r[1].v]);
  // the workbook shows exactly the tagged lines (or the plain ones); the exact-text routing checks run on the lines without their tags
  sheet.forEach((r, i) => { if (rows[i] && r[1] !== texts[i]) fails.push(`voice-overlay: row ${i + 2} is "${String(r[1]).slice(0, 60)}", expected "${String(texts[i]).slice(0, 60)}"`); });
  const sheetPlain = sheet.map((r) => [r[0], stripTags(r[1])]);
  const prompts = compilePlan(input, plan, { constraints: [] }).map((c) => c.prompt);
  fails.push(...verifyOverlay({ input, plan, rows, sheet: sheetPlain, prompts, src }));
  return { ok: fails.length === 0, fails, N: rows.length, path: OVERLAY_XLSX };
}

/* ------------------------------------ cli ------------------------------------ */

const args = process.argv.slice(2);
const verifyOnly = args[0] === 'verify';
const what = verifyOnly ? args[1] : args[0];
if (!['reference', 'video', 'voice-overlay', 'all'].includes(what ?? '')) {
  console.log('usage: node tools/export-xlsx.mjs [verify] reference|video|voice-overlay|all');
  process.exit(2);
}
let blocked = false;
for (const part of what === 'all' ? ['reference', 'video', 'voice-overlay'] : [what]) {
  let res;
  try { res = await (part === 'reference' ? doReference(!verifyOnly) : part === 'voice-overlay' ? doOverlay(!verifyOnly) : doVideo(!verifyOnly)); } catch (e) { res = { ok: false, fails: [e.message] }; }
  if (res.ok) console.log(`${part} workbook ${verifyOnly ? 'verified' : 'written + verified'}: ${res.path} — ${res.N} data rows`);
  else { blocked = true; console.log(`${part} workbook BLOCKED:\n  ${res.fails.slice(0, 30).join('\n  ')}`); }
}
console.log(blocked ? 'PROMPT PACKAGING EXPORT BLOCKED' : 'PROMPT PACKAGING EXPORT COMPLETE');
process.exitCode = blocked ? 1 : 0;
