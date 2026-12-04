#!/usr/bin/env node
// Writes the six delivered files into <outDir> from the verified assets of the workspace (run-pipeline calls it after export-xlsx verify all).
// Nothing is re-authored: every character id becomes its delivered id CHAR-<NAME>-<n> (places and props LOC-<n>, PROP-<n> when the film pins declared references; tools/reference-aliases.mjs), the two prompt workbooks get one more
// column, "Chú thích ID nhân vật" (which outfit, colours and style each character id of the row stands for), and voice-overlay.xlsx is copied as it is.
// Every prompt starts with its running number and a full stop ("1. GENERATION GOAL …", "1. Professional photorealistic …"): the line number of FINAL_VIDEO_PROMPTS.txt / reference-prompts.txt, which is the "STT" of the workbook
// row and the number in reference-id-list.txt, so a batch of generations can be matched back to its row. The number is only in the delivered files; assets/ keeps the bare prompts.
// all-video-prompts.xlsx has one more column between "Reference IDs" and that note: "Tóm tắt segment (tiếng Việt)" (source/segment-summaries-vi.json, tools/segment-summaries.mjs); --no-summaries leaves it out.
// A film pinned with source/segment-length.json also gets "Thời lượng (giây)" right after "Reference IDs": the whole seconds to request for that clip (the "Requested duration" of its prompt), for the person who renders and for the editor.
// Every file is read back: turning the delivered ids back into the internal ones must give the assets byte for byte (text) or cell for cell (workbooks).
//
//   node tools/deliver-output.mjs <outDir> [--no-summaries]

import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NOTE_HEADER, characterIdsIn, loadAliases } from './reference-aliases.mjs';
import { SUMMARY_HEADER, listSegments, loadSummaries } from './segment-summaries.mjs';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(TOOLS, '..');
const A = (f) => join(TRIAL, 'assets', f);
const PY = process.env.PYTHON || 'python';
export const DURATION_HEADER = 'Thời lượng (giây)';
/** the running number at the start of a delivered prompt, and the prompt without it */
export const NUMBER_RE = /^\d+\. /;
export const stripNumber = (s) => String(s).replace(NUMBER_RE, '');
/** every non-empty line of a text file gets "<its position>. " in front; a trailing newline stays */
export const numberLines = (text) => { let n = 0; return text.split(String.fromCharCode(10)).map((l) => (l ? `${(n += 1)}. ${l}` : l)).join(String.fromCharCode(10)); };
function py(args) {
  const r = spawnSync(PY, [join(TOOLS, 'xlsx_io.py'), ...args], { encoding: 'utf8', maxBuffer: 1 << 29 });
  if (r.error || r.status !== 0) throw new Error(`xlsx_io.py ${args[0]} failed: ${r.error?.message ?? ''}${r.stderr}`);
  return r.stdout;
}
const readXlsx = (p) => JSON.parse(py(['read', p]));
function writeXlsx(spec, outPath) {
  const dir = mkdtempSync(join(tmpdir(), 'xlsx-spec-'));
  try { writeFileSync(join(dir, 'spec.json'), JSON.stringify(spec)); py(['write', join(dir, 'spec.json'), outPath]); } finally { rmSync(dir, { recursive: true, force: true }); }
}

export async function deliver(outDir, { summaries: withSummaries = true } = {}) {
  const { alias, unalias, notes } = await loadAliases(TRIAL);
  const fails = [];
  const summaries = withSummaries ? loadSummaries(TRIAL).summaries : null;
  const idAt = withSummaries ? new Map(listSegments(TRIAL).map((x) => [x.position, x.segmentId])) : null;
  const durationOn = Boolean(JSON.parse(readFileSync(join(TRIAL, 'video-full', 'input.json'), 'utf8')).segmentLength); // pin source/segment-length.json; no pin = the workbook as before
  const secondsAt = durationOn ? new Map(listSegments(TRIAL).map((x) => [x.position, x.durationSeconds])) : null;
  const noteOf = (text) => characterIdsIn(text).map((id) => notes[id] ?? `${id}`).join('\n');
  mkdirSync(outDir, { recursive: true });

  for (const [name, from] of [['FINAL_VIDEO_PROMPTS.txt', 'all-video-prompts.txt'], ['reference-id-list.txt', 'reference-id-list.txt'], ['reference-prompts.txt', 'reference-prompts.txt']]) {
    const src = readFileSync(A(from), 'utf8');
    const numbered = name !== 'reference-id-list.txt'; // the id list is already "1. CHAR-MILES-1"
    const out = alias(numbered ? numberLines(src) : src);
    writeFileSync(join(outDir, name), out);
    const back = readFileSync(join(outDir, name), 'utf8');
    const NL = String.fromCharCode(10);
    if (unalias(numbered ? back.split(NL).map(stripNumber).join(NL) : back) !== src) fails.push(`${name}: turning the delivered ids back (and the line numbers off) does not give assets/${from}`);
    if (numbered && !back.replace(/\n$/, '').split(NL).every((l, i) => l.startsWith(`${i + 1}. `))) fails.push(`${name}: a line does not start with its running number`);
  }

  // the two prompt workbooks: same rows and layout as the verified assets workbooks, ids delivered, one note column at the end
  for (const [name, idCol, widths, textCols, wrapCols, promptCol] of [['all-video-prompts.xlsx', 2, [14, 130, 70, 70, 90], [2, 3, 4, 5], [2, 4, 5], 1], ['reference-prompts.xlsx', 1, [8, 42, 130, 90], [2, 3, 4], [3, 4], 2]]) {
    const book = readXlsx(A(name));
    const ins = name === 'all-video-prompts.xlsx' && withSummaries ? 1 : 0; // the summary column is the 4th of all-video-prompts.xlsx (after Reference IDs), so only the note moves one to the right
    const dur = name === 'all-video-prompts.xlsx' && durationOn ? 1 : 0; // the duration column comes right after Reference IDs, before the summary
    const secondsOf = (n) => {
      const s = secondsAt.get(Number(n));
      if (!Number.isInteger(s)) fails.push(`${name}: STT ${n} lasts ${s}s, a whole number of seconds is expected`);
      return s ?? null;
    };
    const summaryOf = (n) => {
      const id = idAt.get(Number(n));
      const t = id ? summaries?.[id] : null;
      if (typeof t !== 'string' || !t.trim()) fails.push(`${name}: segment ${id ?? `STT ${n}`} has no summary in source/segment-summaries-vi.json`);
      return t ?? '';
    };
    const headers = [...book.rows[0].map((c) => c.v), ...(dur ? [DURATION_HEADER] : []), ...(ins ? [SUMMARY_HEADER] : []), NOTE_HEADER];
    const rows = book.rows.slice(1).map((r) => {
      const cells = r.map((c, k) => (typeof c.v === 'string' ? alias(k === promptCol ? `${r[0].v}. ${c.v}` : c.v) : c.v));
      return [...cells, ...(dur ? [secondsOf(cells[0])] : []), ...(ins ? [summaryOf(cells[0])] : []), noteOf(cells[idCol])];
    });
    const spec = dur
      ? (ins ? { widths: [14, 130, 70, 12, 70, 90], textColumns: [2, 3, 5, 6], wrapColumns: [2, 5, 6] } : { widths: [14, 130, 70, 12, 90], textColumns: [2, 3, 5], wrapColumns: [2, 5] })
      : name === 'all-video-prompts.xlsx' && !ins ? { widths: [14, 130, 70, 90], textColumns: [2, 3, 4], wrapColumns: [2, 4] } : { widths, textColumns: textCols, wrapColumns: wrapCols };
    writeXlsx({ sheet: book.title, headers, widths: spec.widths, textColumns: spec.textColumns, wrapColumns: spec.wrapColumns, rows }, join(outDir, name));
    const back = readXlsx(join(outDir, name));
    if (JSON.stringify(back.rows[0].map((c) => c.v)) !== JSON.stringify(headers)) fails.push(`${name}: header row is ${JSON.stringify(back.rows[0].map((c) => c.v))}`);
    if (back.maxRow !== book.maxRow || back.maxCol !== book.maxCol + 1 + ins + dur) fails.push(`${name}: ${back.maxRow}×${back.maxCol}, expected ${book.maxRow}×${book.maxCol + 1 + ins + dur}`);
    back.rows.slice(1).forEach((r, i) => {
      const orig = book.rows[i + 1];
      if (!String(r[promptCol]?.v ?? '').startsWith(`${r[0].v}. `) || r[0].v !== i + 1) fails.push(`${name}: row ${i + 2}: the prompt does not start with its running number ${i + 1}`);
      orig.forEach((c, k) => { const v = r[k]?.v; if ((typeof v === 'string' ? unalias(k === promptCol ? stripNumber(v) : v) : v) !== c.v) fails.push(`${name}: row ${i + 2} column ${k + 1} differs from the assets workbook once the ids are turned back`); });
      if (dur && (r[book.maxCol]?.v !== rows[i][book.maxCol] || !String(r[promptCol]?.v ?? '').includes(`Requested duration: ${r[book.maxCol]?.v} seconds.`))) fails.push(`${name}: row ${i + 2}: the duration column is not the requested duration of the prompt`);
      if (ins && String(r[book.maxCol + dur]?.v ?? '') !== String(rows[i][book.maxCol + dur] ?? '')) fails.push(`${name}: row ${i + 2}: the summary column differs from source/segment-summaries-vi.json`);
      const ids = characterIdsIn(r[idCol].v);
      if (ids.some((id) => !/^CHAR-[A-Z0-9-]+-\d+$/.test(id))) fails.push(`${name}: row ${i + 2} names a character id that is not CHAR-<NAME>-<n>`);
      if (ids.length && !ids.every((id) => String(r[book.maxCol + ins + dur]?.v ?? '').includes(`${id} = `))) fails.push(`${name}: row ${i + 2}: the note column does not explain every character id of the row`);
    });
  }
  copyFileSync(A('voice-overlay.xlsx'), join(outDir, 'voice-overlay.xlsx'));
  return fails;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const outDir = process.argv.slice(2).find((a) => !a.startsWith('--'));
  if (!outDir) { console.log('usage: node tools/deliver-output.mjs <outDir>'); process.exit(2); }
  const fails = await deliver(resolve(outDir), { summaries: !process.argv.includes('--no-summaries') });
  if (fails.length) { console.log(`DELIVERY BLOCKED:\n  ${fails.slice(0, 30).join('\n  ')}`); process.exit(1); }
  console.log(`delivered: ${resolve(outDir)} (character ids CHAR-<NAME>-<n>, note column "${NOTE_HEADER}")`);
}
