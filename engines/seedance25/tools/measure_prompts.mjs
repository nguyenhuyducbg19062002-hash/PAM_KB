#!/usr/bin/env node
// Prompt budget of a Continuity V1.1 film, measured on the compiler's own IR (Implementation Plan §6.3).
// Dev tool, offline, read-only: it reads segments/<SEG>/prompt.ir.json (prompt-ir/2) and prompt.txt, and never
// a hand-written prompt: a segment whose IR does not rebuild its prompt.txt byte for byte is refused.
//
//   node tools/measure_prompts.mjs <v11 film dir> [--old <film dir>] [--json <out.json>]
//
// Per segment: total characters; continuity characters (sentences of kind binding_state, text_sub, opening,
// now, in_frame, facing, view) and their share; characters per kind; facts said twice (the same person or
// object, attribute and value asserted again while it still holds) and sentences printed twice; and, with
// --old, the difference to the old prompt of the SAME segment when its boundaries (segment.json beats and
// duration) are equal. A segment with other boundaries is reported apart (continuity share only).
// Targets (judged officially only on the pilot, P6a): continuity < 20 % per segment; total <= about +5 %.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONTINUITY_KINDS } from '../src/compile.mjs';

export const TARGETS = { continuity_share: 0.2, total_growth: 0.05 };
const readJ = (p) => JSON.parse(readFileSync(p, 'utf8').replace(/^﻿/, ''));
const readT = (p) => readFileSync(p, 'utf8').replace(/^﻿/, '');

// Rebuild the prompt text from the IR exactly as the compiler joins it.
export function irText(ir) {
  return ir.sections.map((s) => (s.sentences || []).map((x, k) => (k ? x.join : '') + x.text).join('')).join('\n\n') + '\n';
}

// Time order of an assert: start < shot 1 < after 1 < shot 2 < after 2 ...
const timeKey = (at) => (at === 'start' ? 0 : at.startsWith('shot:') ? Number(at.slice(5)) * 2 - 1 : Number(at.slice(6)) * 2);

export function measureIR(ir) {
  if (ir?.schema !== 'prompt-ir/2') throw new Error(`${ir?.segment ?? '?'}: not a compiler prompt-ir/2 (schema ${ir?.schema})`);
  const sentences = ir.sections.flatMap((s) => (s.sentences || []).map((x) => ({ ...x, section: s.key })));
  const byKind = {};
  for (const x of sentences) byKind[x.kind] = (byKind[x.kind] || 0) + x.text.length;
  const total = irText(ir).length;
  const continuity = sentences.filter((x) => CONTINUITY_KINDS.includes(x.kind)).reduce((a, x) => a + x.text.length, 0);
  // Facts said twice: per (who, attr), walk the asserts in time order; the same value asserted again with no
  // other value in between is a repeat (a board phrase and the Opening state saying the same, say).
  const facts = new Map();
  for (const x of sentences) for (const a of x.asserts || []) {
    const k = `${a.who}|${a.attr}`; (facts.get(k) || facts.set(k, []).get(k)).push({ ...a, t: timeKey(a.at), text: x.text, section: x.section, kind: x.kind });
  }
  const repeats = [];
  for (const list of facts.values()) {
    list.sort((p, q) => p.t - q.t);
    for (let i = 1; i < list.length; i++) {
      const p = list[i - 1]; const q = list[i];
      // In frame names who is in a wide shot: that repeats presence by design, not a repeat of a state.
      if (q.attr === 'presence' && q.kind === 'in_frame') continue;
      // facing is said once in the Opening state and again in a shot that shows the target (state model §4.2b).
      if (p.value === q.value && p.attr !== 'presence') repeats.push({ who: q.who, attr: q.attr, value: q.value, first: `${p.section} (${p.at})`, again: `${q.section} (${q.at})`, sentence: q.text, by_design: q.kind === 'facing' && q.at.startsWith('shot:') });
    }
  }
  const seenText = new Map(); const sameSentence = [];
  for (const x of sentences.filter((y) => CONTINUITY_KINDS.includes(y.kind) && y.kind !== 'view')) { // a view label belongs to each shot
    const k = x.text.replace(/^(Opening state|Now|In frame): /, '').trim().toLowerCase();
    if (seenText.has(k)) sameSentence.push({ sentence: x.text, first: seenText.get(k), again: x.section }); else seenText.set(k, x.section);
  }
  return { segment: ir.segment, total, continuity, continuity_share: total ? continuity / total : 0, by_kind: byKind, repeated_facts: repeats, repeated_sentences: sameSentence, images: ir.bindings.length };
}

export function measureFilm(filmDir, { oldDir = null } = {}) {
  const segRoot = join(filmDir, 'segments');
  const rows = []; const refused = [];
  for (const seg of existsSync(segRoot) ? readdirSync(segRoot).sort() : []) {
    const irPath = join(segRoot, seg, 'prompt.ir.json'); const txtPath = join(segRoot, seg, 'prompt.txt');
    if (!existsSync(irPath) || !existsSync(txtPath)) continue;
    const ir = readJ(irPath);
    if (ir.schema !== 'prompt-ir/2') { refused.push({ segment: seg, why: `IR schema ${ir.schema}, not the V1.1 compiler's prompt-ir/2` }); continue; }
    if (irText(ir) !== readT(txtPath)) { refused.push({ segment: seg, why: 'prompt.txt is not the text of its prompt.ir.json (edited by hand or stale); not measured' }); continue; }
    const m = measureIR(ir);
    if (oldDir) {
      const segNew = join(segRoot, seg, 'segment.json'); const segOld = join(oldDir, 'segments', seg, 'segment.json');
      const oldTxt = join(oldDir, 'segments', seg, 'prompt.txt');
      if (existsSync(segOld) && existsSync(oldTxt) && existsSync(segNew)) {
        const a = readJ(segNew); const b = readJ(segOld);
        const same = a.beats[0] === b.beats[0] && a.beats[1] === b.beats[1] && a.duration_s === b.duration_s;
        const oldChars = readT(oldTxt).length;
        m.old = same ? { same_boundaries: true, chars: oldChars, diff: m.total - oldChars, growth: (m.total - oldChars) / oldChars } : { same_boundaries: false, old_beats: b.beats, new_beats: a.beats };
      } else m.old = null;
    }
    m.within_targets = { continuity: m.continuity_share < TARGETS.continuity_share, total: m.old?.same_boundaries ? m.old.growth <= TARGETS.total_growth : null };
    rows.push(m);
  }
  const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
  return { film: filmDir, segments: rows, refused, totals: { total: sum('total'), continuity: sum('continuity'), continuity_share: sum('total') ? sum('continuity') / sum('total') : 0 }, targets: TARGETS };
}

export function markdown(r) {
  const pct = (x) => `${(x * 100).toFixed(1)} %`;
  const out = [`# Prompt budget (compiler IR, prompt-ir/2): ${r.film}`, '', '| Segment | Total | Continuity | Share | Images | Repeated facts | Repeated sentences | Old (same boundaries) | Growth |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |'];
  for (const s of r.segments) out.push(`| ${s.segment} | ${s.total} | ${s.continuity} | ${pct(s.continuity_share)}${s.within_targets.continuity ? '' : ' (over 20 %)'} | ${s.images} | ${s.repeated_facts.length}${s.repeated_facts.some((x) => x.by_design) ? ` (${s.repeated_facts.filter((x) => x.by_design).length} by design)` : ''} | ${s.repeated_sentences.length} | ${s.old === undefined ? '—' : s.old === null ? 'no old prompt' : s.old.same_boundaries ? s.old.chars : `other boundaries (${s.old.old_beats.join('-')} vs ${s.old.new_beats.join('-')})`} | ${s.old?.same_boundaries ? `${s.old.diff >= 0 ? '+' : ''}${s.old.diff} (${pct(s.old.growth)})` : '—'} |`);
  out.push(`| **Sum** | ${r.totals.total} | ${r.totals.continuity} | ${pct(r.totals.continuity_share)} | | | | | |`, '');
  for (const s of r.segments) {
    out.push(`- ${s.segment} by kind: ${Object.entries(s.by_kind).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    for (const x of s.repeated_facts) out.push(`  - repeated fact ${x.who} ${x.attr}=${x.value}: ${x.first} and again ${x.again}${x.by_design ? ' (by design: facing in a shot that shows the target)' : ''}`);
    for (const x of s.repeated_sentences) out.push(`  - repeated sentence "${x.sentence}" (${x.first}, ${x.again})`);
  }
  for (const x of r.refused) out.push(`- REFUSED ${x.segment}: ${x.why}`);
  out.push('', `Targets: continuity < ${TARGETS.continuity_share * 100} % per segment; total growth <= ${TARGETS.total_growth * 100} % against the old prompt of a segment with the same boundaries. Official only on the pilot data (P6a).`);
  return out.join('\n') + '\n';
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [dir, ...rest] = process.argv.slice(2);
  if (!dir) { console.error('usage: node tools/measure_prompts.mjs <v11 film dir> [--old <film dir>] [--json <out.json>]'); process.exit(1); }
  const arg = (k) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : null; };
  const r = measureFilm(resolve(dir), { oldDir: arg('--old') ? resolve(arg('--old')) : null });
  if (arg('--json')) writeFileSync(arg('--json'), JSON.stringify(r, null, 2) + '\n', 'utf8');
  process.stdout.write(markdown(r));
  process.exit(r.refused.length ? 2 : 0);
}
