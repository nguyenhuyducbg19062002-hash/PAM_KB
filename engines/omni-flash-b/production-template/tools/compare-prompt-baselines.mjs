#!/usr/bin/env node
// Before/after regression for a performance-only pass: what MUST NOT change between two builds of the batch, and what may.
//
//   node tools/compare-prompt-baselines.mjs <baseline video-full dir> [<new video-full dir>]     (default new = this trial's video-full)
//
// Compared per segment (internal multiline prompts video-full/NNN/prompt.txt + source.json + attachment-map.txt):
//   MUST be identical   dialogue text AND order (verbatim, speaker prefix included) · REFERENCE BINDING · GENERATION GOAL · CONSTRAINTS (incl. wardrobe lock + mouth rules) ·
//                       TIMELINE time ranges and the [final hold] block · AUDIO minus the 'Vocal acoustics' line · attachment-map.txt · source.json (cuts, durations, external audio) ·
//                       the shot grammar of every cut (Shot size / Lens / Camera position / Composition / Camera movement / Stability / Focus / Lighting)
//   MAY change (wording; the @references they name may not)  SCENE STATE and Focus
//   MAY change          PERFORMANCE (canonical block replaced), per-cut Action / Performance / Eyeline / Sound, the dialogue delivery wording, Vocal acoustics, held-state wording
// Exit 1 on any MUST violation.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(TOOLS, '..');
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const { parseSections, dialogueParts, PERFORMANCE_LINES, PERFORMANCE_LINES_V3, V3_SPOKEN_LINES, V4_SPOKEN_LINES, cameraLines, isV3, isV4, performanceLines, promptModeOf } = await import(pathToFileURL(join(SKILL, 'protocol.mjs')).href);
const A = resolve(process.argv[2] ?? '');
const B = resolve(process.argv[3] ?? join(TRIAL, 'video-full'));
if (!process.argv[2] || !existsSync(A)) { console.log('usage: compare-prompt-baselines.mjs <baseline video-full dir> [<new video-full dir>]'); process.exit(2); }

// omni-prompt/3: the new build may carry the v3 global wording (PERFORMANCE, the CAMERA line that keeps faces readable, the AUDIO voice-contract lines), the
// segment intent line in SCENE STATE and `<speech act>; voice ...` on Dialogue lines; the plan may reword a Composition without changing the @references it names.
const NEW_INPUT = existsSync(join(B, 'input.json')) ? JSON.parse(readFileSync(join(B, 'input.json'), 'utf8')) : null;
const NEW_V3 = Boolean(NEW_INPUT) && isV3(NEW_INPUT); // true for omni-prompt/3 and /4 (v4 keeps every v3 structure, only the global voice wording differs)
const NEW_PERF = NEW_INPUT ? performanceLines(NEW_INPUT) : PERFORMANCE_LINES_V3; // the canonical block of the new build's own prompt mode
const OLD_INPUT = existsSync(join(A, 'input.json')) ? JSON.parse(readFileSync(join(A, 'input.json'), 'utf8')) : null;
if (promptModeOf(OLD_INPUT) !== promptModeOf(NEW_INPUT)) { console.log(`the two builds have different prompt modes (${promptModeOf(OLD_INPUT)} vs ${promptModeOf(NEW_INPUT)}): REFERENCE BINDING, SCENE STATE, CAMERA and the final hold differ by design. Compare builds of one mode; the size change itself is the compact mode (references/contract.md).`); process.exit(2); }
const NEW_SPOKEN = NEW_INPUT && isV4(NEW_INPUT) ? V4_SPOKEN_LINES : V3_SPOKEN_LINES;
const dirs = (d) => readdirSync(d).filter((x) => /^\d+$/.test(x)).sort();
const da = dirs(A);
const db = dirs(B);
const fails = [];
const fail = (m) => fails.push(m);
if (da.length !== db.length) fail(`segment dirs: ${da.length} vs ${db.length}`);
const stat = { segments: 0, performanceChanged: 0, actionChanged: 0, performanceBlockCanonical: 0, deliveryChanged: 0, acousticsChanged: 0, dialogueLines: 0, dialogueIdentical: 0, sceneStateReworded: [], focusReworded: [] };
const tags = (t) => [...new Set(String(t).match(/@(?:CHAR|LOC|PROP)-[A-Z0-9-]+/g) ?? [])].sort().join(',');
const CUT_FIELDS = ['Shot size', 'Lens', 'Camera position', 'Composition', 'Camera movement', 'Stability', 'Lighting'];

const cutsOf = (timeline) => {
  const out = [];
  let cur = null;
  for (const l of timeline.split('\n')) {
    if (/^\[(?:\d+(?:\.\d+)?-\d+(?:\.\d+)?s|final hold)\]$/.test(l)) { cur = { head: l, lines: [] }; out.push(cur); } else if (cur) cur.lines.push(l);
  }
  return out;
};
const field = (cut, name) => cut.lines.filter((l) => l.startsWith(`${name}: `) || l === `${name}:`).join(' | ');
const fieldBlock = (cut, name) => {
  const i = cut.lines.findIndex((l) => l.startsWith(`${name}:`));
  if (i < 0) return '';
  const out = [cut.lines[i]];
  for (let k = i + 1; k < cut.lines.length && !/^[A-Z][A-Za-z ]+:/.test(cut.lines[k]); k++) out.push(cut.lines[k]);
  return out.join('\n');
};

for (const d of da) {
  if (!db.includes(d)) { fail(`${d}: missing in new build`); continue; }
  const pa = join(A, d, 'prompt.txt');
  const pb = join(B, d, 'prompt.txt');
  if (!existsSync(pa) || !existsSync(pb)) { fail(`${d}: prompt.txt missing (${existsSync(pa) ? 'new' : 'baseline'})`); continue; }
  stat.segments += 1;
  const ta = readFileSync(pa, 'utf8');
  const tb = readFileSync(pb, 'utf8');
  const sa = parseSections(ta);
  const sb = parseSections(tb);
  const get = (s, t) => s.find((x) => x.title === t)?.body ?? '';
  // dialogue: verbatim text + speaker prefix, in order
  const dlg = (t) => t.split('\n').map(dialogueParts).filter(Boolean).map((x) => `${x.prefix.replace(/,.*$/, '')}|${x.text}`);
  const dA = dlg(ta);
  const dB = dlg(tb);
  stat.dialogueLines += dA.length;
  if (JSON.stringify(dA) === JSON.stringify(dB)) stat.dialogueIdentical += dA.length; else fail(`${d}: dialogue text/order differs`);
  for (const t of ['GENERATION GOAL', 'REFERENCE BINDING', 'CONSTRAINTS']) if (get(sa, t) !== get(sb, t)) fail(`${d}: ${t} differs`);
  if (get(sb, 'PERFORMANCE') === (NEW_V3 ? NEW_PERF : PERFORMANCE_LINES).join('\n')) stat.performanceBlockCanonical += 1; else fail(`${d}: PERFORMANCE is not the canonical block`);
  if (NEW_V3 && get(sb, 'CAMERA') !== cameraLines(NEW_INPUT).join('\n')) fail(`${d}: CAMERA is not the canonical block of its prompt mode`);
  if (!NEW_V3 && get(sa, 'CAMERA') !== get(sb, 'CAMERA')) fail(`${d}: CAMERA differs`);
  const GENERIC_CADENCE = 'Spoken lines keep natural breath, phrase rhythm and emotional stress, never a neutral text-to-speech cadence.';
  const stripAcoustics = (s) => s.split('\n').filter((l) => !l.startsWith('Vocal acoustics: ') && !(NEW_V3 && (NEW_SPOKEN.includes(l) || l === GENERIC_CADENCE))).join('\n');
  if (NEW_V3 && get(sb, 'AUDIO').split('\n').some((l) => l.startsWith('Spoken lines keep natural'))) fail(`${d}: AUDIO still carries the generic cadence line`);
  if (NEW_V3 && !NEW_SPOKEN.every((l) => get(sb, 'AUDIO').split('\n').includes(l))) fail(`${d}: AUDIO lacks the v3 voice-contract lines`);
  if (stripAcoustics(get(sa, 'AUDIO')) !== stripAcoustics(get(sb, 'AUDIO'))) fail(`${d}: AUDIO differs beyond the Vocal acoustics line`);
  if (get(sa, 'AUDIO') !== get(sb, 'AUDIO')) stat.acousticsChanged += 1;
  const tla = get(sa, 'TIMELINE');
  const tlb = get(sb, 'TIMELINE');
  const ca = cutsOf(tla);
  const cb = cutsOf(tlb);
  if (JSON.stringify(ca.map((c) => c.head)) !== JSON.stringify(cb.map((c) => c.head))) fail(`${d}: TIMELINE time ranges differ`);
  else {
    ca.forEach((c, k) => {
      if (c.head === '[final hold]') {
        // the held state sentence may change; the canonical lines may not
        const keep = (cut) => cut.lines.filter((l) => !l.startsWith('Held composition:')).join('\n');
        if (keep(c) !== keep(cb[k])) fail(`${d}: final hold block differs`);
        return;
      }
      for (const f of CUT_FIELDS) {
        if (field(c, f) === field(cb[k], f)) continue;
        if (NEW_V3 && f === 'Composition' && tags(field(c, f)) === tags(field(cb[k], f))) { (stat.compositionReworded ??= []).push(`${d} ${c.head}`); continue; }
        fail(`${d} ${c.head}: ${f} differs`);
      }
      if (field(c, 'Focus') !== field(cb[k], 'Focus')) { stat.focusReworded.push(`${d} ${c.head}`); if (tags(field(c, 'Focus')) !== tags(field(cb[k], 'Focus'))) fail(`${d} ${c.head}: Focus references differ`); }
      if (field(c, 'Action') !== field(cb[k], 'Action') || field(c, 'Sound') !== field(cb[k], 'Sound') || field(c, 'Eyeline') !== field(cb[k], 'Eyeline')) stat.actionChanged += 1;
      if (fieldBlock(c, 'Performance') !== fieldBlock(cb[k], 'Performance')) stat.performanceChanged += 1;
      const delivery = (cut) => cut.lines.filter((l) => dialogueParts(l)).join('\n');
      if (delivery(c) !== delivery(cb[k])) stat.deliveryChanged += 1;
    });
  }
  // SCENE STATE: the references it names must be identical; its wording may be tightened (e.g. an opening/closing smile that underplayed the beat)
  if (tags(get(sa, 'SCENE STATE')) !== tags(get(sb, 'SCENE STATE'))) fail(`${d}: SCENE STATE references differ`);
  if (get(sa, 'SCENE STATE') !== get(sb, 'SCENE STATE')) { stat.sceneStateReworded.push(d); }
  for (const f of ['attachment-map.txt']) if (readFileSync(join(A, d, f), 'utf8') !== readFileSync(join(B, d, f), 'utf8')) fail(`${d}: ${f} differs`);
  const ja = JSON.parse(readFileSync(join(A, d, 'source.json'), 'utf8'));
  const jb = JSON.parse(readFileSync(join(B, d, 'source.json'), 'utf8'));
  for (const k of ['segmentId', 'canonicalIndex', 'scene', 'sourceBeats', 'durationSeconds', 'contentSeconds', 'externalAudio', 'cuts', 'location', 'time', 'attachments']) if (JSON.stringify(ja[k]) !== JSON.stringify(jb[k])) fail(`${d}: source.json ${k} differs`);
}

// whole-batch artefacts
const rootA = join(A, 'voice-overlay.json');
const rootB = join(B, 'voice-overlay.json');
if (existsSync(rootA) && existsSync(rootB) && JSON.stringify(JSON.parse(readFileSync(rootA, 'utf8')).rows) !== JSON.stringify(JSON.parse(readFileSync(rootB, 'utf8')).rows)) fail('voice-overlay rows differ');

console.log(`compared ${stat.segments} segments  (baseline ${A}  →  new ${B})`);
console.log(`  dialogue lines ${stat.dialogueLines} · verbatim + same order in both builds: ${stat.dialogueIdentical}`);
console.log(`  PERFORMANCE section is the canonical heightened block in ${stat.performanceBlockCanonical}/${stat.segments}`);
console.log(`  cuts whose Performance lines changed ${stat.performanceChanged} · cuts whose Action/Eyeline/Sound changed ${stat.actionChanged} · cuts whose dialogue delivery wording changed ${stat.deliveryChanged} · segments whose Vocal acoustics changed ${stat.acousticsChanged}`);
console.log(`  Composition reworded by the plan (same @references; shot size / lens / position / movement identical): ${(stat.compositionReworded ?? []).length}${(stat.compositionReworded ?? []).length ? ` (${stat.compositionReworded.join(', ')})` : ''}`);
console.log(`  wording-only changes in SCENE STATE: ${stat.sceneStateReworded.length} (${stat.sceneStateReworded.join(', ') || 'none'}) · Focus: ${stat.focusReworded.length} (${stat.focusReworded.join(', ') || 'none'}) — same @references`);
console.log(fails.length ? `FAIL — ${fails.length} problem(s):\n  ${fails.slice(0, 60).join('\n  ')}` : 'PASS — locked parts identical (dialogue, references, wardrobe lock, mouth rules, timeline ranges, shot grammar, external audio, attachments, durations)');
process.exit(fails.length ? 1 : 0);
