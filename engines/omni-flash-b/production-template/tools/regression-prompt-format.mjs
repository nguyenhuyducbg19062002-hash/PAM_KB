#!/usr/bin/env node
// Regression for the user-facing prompt export: ONE segment = ONE prompt = ONE physical line (newline -> space, never LF, never a literal backslash-n).
//
//   node tools/regression-prompt-format.mjs [--baseline <older all-video-prompts.xlsx>]
//
//  A  TXT has exactly N physical lines                      B  all N lines are non-empty
//  C  each line = exactly one complete segment prompt       D  literal backslash+n (0x5C 0x6E) count in the TXT = 0
//  E  XLSX prompt cells contain no LF                       F  XLSX prompt cells contain no CR
//  G  XLSX prompt cells contain no literal backslash+n      H  TXT line i and XLSX prompt cell i are text-identical
//  I  N/N segment mapping preserved (line i = canonical segment i; recompiled prompt flattens to it)
//  J  dialogue text preserved exactly (every spoken line verbatim and in order; vs baseline workbook when given)
//  K  Reference IDs preserved (cell, parsed ids, attachment manifest)
//  L  24/24 content gates, 0 global failures
// N is the canonical segment count. Byte level: LF = 0x0A, CR = 0x0D, serialized newline = the two bytes 0x5C 0x6E.

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { decodeFlatLines, flattenPrompt } from './prompt-flat-format.mjs';
import { attachedReferenceIds, parseReferenceIds } from './reference-ids.mjs';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(TOOLS, '..');
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const bi = process.argv.indexOf('--baseline');
const baseline = bi >= 0 ? resolve(process.argv[bi + 1]) : null;
const BS = Buffer.from([0x5c, 0x6e]);
const fails = [];
let n = 0;
const ok = (cond, msg) => { n += 1; if (!cond) fails.push(msg); };
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const readXlsx = (p) => JSON.parse(spawnSync(process.env.PYTHON || 'python', ['-I', join(TOOLS, 'xlsx_io.py'), 'read', p], { encoding: 'utf8', maxBuffer: 1 << 29 }).stdout);
const cellsOf = (book) => book.rows.slice(1).map((r) => r[1].v);
const dialogueOf = (text) => [...text.matchAll(/: "([^"]*)"/g)].map((m) => m[1]);

const { compileSegment, cutDialogue, finalPrompt } = await import(pathToFileURL(join(SKILL, 'compiler.mjs')).href);
const canonical = [...readJson(join(TRIAL, 'planning', 'all-segments.json')).segments].sort((a, b) => a.allIndex - b.allIndex);
const N = canonical.length;
const input = readJson(join(TRIAL, 'video-full', 'input.json'));
const plan = readJson(join(TRIAL, 'video-full', 'plan.json'));
const scenes = new Map(input.scenes.map((s) => [s.id, s]));

// TXT
const txtBuf = readFileSync(join(TRIAL, 'assets', 'all-video-prompts.txt'));
let lines = [];
try { lines = decodeFlatLines(txtBuf.toString('utf8')); } catch (e) { fails.push(`TXT is not a one-prompt-per-line file: ${e.message}`); }
ok(lines.length === N, `A: TXT has ${lines.length} physical lines, expected ${N}`);
ok([...txtBuf].filter((b) => b === 0x0a).length === N && !txtBuf.includes(0x0d), 'A: the only LF bytes are the N line terminators and there is no CR');
ok(lines.filter((l) => l.trim()).length === N, 'B: not every line is non-empty');
ok(!txtBuf.includes(BS), `D: TXT contains literal backslash+n (${txtBuf.toString('latin1').split('\\n').length - 1})`);

const attached = [];
lines.forEach((l, i) => {
  const seg = canonical[i];
  const planSeg = plan.segments[i];
  const fresh = compileSegment(input, planSeg, { constraints: [] });
  ok(planSeg.id === seg.seedId, `I: plan segment ${i + 1} is ${planSeg.id}, canonical ${seg.seedId}`);
  ok(l === flattenPrompt(finalPrompt(fresh)), `C/I: line ${i + 1} (${seg.seedId}) is not exactly the flattened recompiled prompt`);
  ok(fresh.prompt.includes('\n') && !/[\n\r]/.test(l), `C: ${seg.seedId} internal prompt is structured, exported line has no LF/CR`);
  const spoken = seg.cuts.flatMap((cut) => cutDialogue(input, planSeg, cut, scenes.get(seg.scene))).map((b) => b.text);
  ok(JSON.stringify(dialogueOf(l)) === JSON.stringify(spoken), `J: ${seg.seedId} spoken lines differ from the script`);
  attached[i] = attachedReferenceIds(fresh.manifest);
  ok(JSON.stringify(parseReferenceIds(l)) === JSON.stringify(fresh.manifest.filter((m) => m.kind !== 'keyframe').map((m) => m.tag.slice(1))) /* tag form names the character; an outfit reference ID is in the attachment map / exported binding */, `K: ${seg.seedId} reference ids differ from the manifest`);
});

// XLSX
const xPath = join(TRIAL, 'assets', 'all-video-prompts.xlsx');
const book = readXlsx(xPath);
const cells = cellsOf(book);
ok(cells.length === N, `XLSX has ${cells.length} rows, expected ${N}`);
ok(JSON.stringify(book.rows[0].map((c) => c.v)) === JSON.stringify(['STT segment', 'Nội dung prompt của segment', 'Reference IDs']), 'XLSX schema (STT / prompt / Reference IDs) changed');
cells.forEach((c, i) => {
  ok(typeof c === 'string' && !c.includes('\n'), `E: XLSX row ${i + 2} cell contains LF`);
  ok(typeof c === 'string' && !c.includes('\r'), `F: XLSX row ${i + 2} cell contains CR`);
  ok(typeof c === 'string' && !c.includes('\\n') && !Buffer.from(String(c), 'utf8').includes(BS), `G: XLSX row ${i + 2} cell contains literal backslash+n`);
  ok(c === lines[i], `H: XLSX row ${i + 2} differs from TXT line ${i + 1}`);
  ok(book.rows[i + 1][0].v === i + 1, `I: XLSX row ${i + 2} STT is ${book.rows[i + 1][0].v}`);
  ok(book.rows[i + 1][2].v === attached[i].join('; '), `K: XLSX row ${i + 2} Reference IDs differ from the segment's attached images (real ids, attachment order)`);
});

// older export: same prompt content, same dialogue
if (baseline) {
  const old = cellsOf(readXlsx(baseline));
  ok(old.length === N, `baseline has ${old.length} rows`);
  old.forEach((o, i) => {
    ok(flattenPrompt(o) === lines[i], `I: prompt ${canonical[i].seedId} differs (after flattening) from the baseline workbook`);
    ok(JSON.stringify(dialogueOf(o)) === JSON.stringify(dialogueOf(lines[i])), `J: dialogue of ${canonical[i].seedId} differs from the baseline`);
  });
}

// gates
const val = readJson(join(TRIAL, 'video-full', 'validation.json'));
const wantGates = (['omni-prompt/2', 'omni-prompt/3', 'omni-prompt/4'].includes(input.promptBuilder) ? 25 : 24) + (Number(input.contentTreatment) >= 1 ? 1 : 0) + (Number(input.speechFusion) >= 1 ? 1 : 0) + (Number(input.musicGate) >= 1 ? 1 : 0) + (Number(input.direction) >= 1 ? 1 : 0); // a run pinned with source/direction.json adds end-hold-match // omni-prompt/2 adds the audio-consistency gate; a legacy job keeps its 24; a run pinned to the content treatment adds the depiction gate; a run pinned to speech fusion adds the action-with-line gate; a run pinned to the music gate (source/music-gate.json) adds no-music-in-clip
ok(val.contentGates.length === wantGates && val.contentGates.every((g) => g.ok), `L: ${val.contentGates.filter((g) => g.ok).length}/${val.contentGates.length} content gates pass`);
ok(val.globalFailures.length === 0 && val.perSegment.length === N && val.perSegment.every((s) => s.pass), 'L: every segment passes, no global failure');

if (fails.length) { console.log(`PROMPT FORMAT REGRESSION FAILED — ${fails.length} of ${n}\n  ${fails.slice(0, 30).join('\n  ')}`); process.exit(1); }
console.log(`PROMPT FORMAT REGRESSION PASSED — ${n} assertions${baseline ? ' (incl. comparison with the baseline workbook: prompts equal after flattening, dialogue identical)' : ''}`);
