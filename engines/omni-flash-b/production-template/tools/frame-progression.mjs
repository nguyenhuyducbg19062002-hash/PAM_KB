// Frame progression: how close the camera comes to the people, set against how much they feel (pin source/frame-progression.json { "frameProgression": 1 };
// a film without the file builds exactly as before).
//
// Why (2026-11-08, after the render of the-last-key and its close-up variant): the first plan held 11 of 14 cuts at medium while the inner intensity of the
// two people rose from 4 to 8, so the peak of the scene ("Where were you?") was played at the size of the calm opening, the keys of the title were never
// seen close, and the care with the mug the brief points at was never a picture. The design block said where the peak was (`reveal`), but nothing turned
// it into a size, and nothing showed the plan's sizes beside its intensity. The owner chose the variant with close-ups as the more gripping film.
//
// What this adds, without a quota (no count of angles, sizes or cuts):
//   * the lead, at STAGING, writes in the design block of each scene with people:
//       closest: { beat, size, why }       the beat where the camera is closest to the people, how close (a shot size), and why that moment;
//                                           a scene that keeps its distance on purpose says so (size: 'medium' or 'wide', with the why)
//       details: [{ beat, what, why }]      optional: the objects, hands or small actions the scene must show close, at which beat
//   * the build prints, per scene, each cut's size beside the intensity of the people in it (the `level` of their performance), and WARNS (never refuses)
//     when the cuts that play `closest.beat` are wider than `closest.size`, or when a detail's beat has no close or extreme-close cut.
//   * planning/FRAME-PROGRESSION-REPORT.md and REPORT.md carry the same table and warnings for the owner.
// Honesty: whether a closer frame makes a render more moving is not something code can measure; the table only makes the choice visible.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const SIZE_ORDER = ['extreme-wide', 'wide', 'medium', 'close', 'extreme-close'];
const SIZE_WORDS = { 'extreme-wide': 'extreme wide', wide: 'wide', medium: 'medium', close: 'close-up', 'extreme-close': 'extreme close-up' };
const rank = (s) => SIZE_ORDER.indexOf(String(s ?? ''));
const filled = (s) => typeof s === 'string' && s.trim().length > 0;
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const wordCount = (s) => clean(s).split(' ').filter(Boolean).length;
const MAX_TEXT = 300;

export const frameProgressionOn = (trial) => {
  const f = join(trial, 'source', 'frame-progression.json');
  return existsSync(f) && Number(JSON.parse(readFileSync(f, 'utf8')).frameProgression) >= 1;
};

/** form of design.closest and design.details (checked whenever they are written; required only under the pin, by frameProgressionMissing) */
export function frameDesignErrors(d, scene) {
  const out = [];
  const beats = (scene?.beats ?? []).length;
  const beatOk = (b) => Number.isInteger(b) && b >= 1 && b <= beats;
  if (d?.closest != null) {
    const c = d.closest;
    if (typeof c !== 'object' || Array.isArray(c)) out.push('design: "closest" must be { beat, size, why }');
    else {
      for (const k of Object.keys(c)) if (!['beat', 'size', 'why'].includes(k)) out.push(`design: closest has an unknown field "${k}"`);
      if (!beatOk(c.beat)) out.push(`design: closest "beat" must be a beat of the scene, inside 1..${beats} (the moment the camera comes closest)`);
      if (!SIZE_ORDER.includes(c.size)) out.push(`design: closest "size" must be one of ${SIZE_ORDER.join(', ')} (how close; a scene that keeps its distance on purpose writes medium or wide)`);
      if (!filled(c.why) || wordCount(c.why) < 4) out.push('design: closest "why" is required (at least four words: why this moment is the closest)');
      else if (clean(c.why).length > MAX_TEXT) out.push(`design: closest "why" is ${clean(c.why).length} characters (at most ${MAX_TEXT})`);
    }
  }
  if (d?.details != null) {
    if (!Array.isArray(d.details)) out.push('design: "details" must be a list of { beat, what, why } (leave it out when the scene needs no close detail)');
    else d.details.forEach((x, i) => {
      const at = `details[${i + 1}]`;
      if (typeof x !== 'object' || x === null || Array.isArray(x)) { out.push(`design: ${at} must be { beat, what, why }`); return; }
      for (const k of Object.keys(x)) if (!['beat', 'what', 'why'].includes(k)) out.push(`design: ${at} has an unknown field "${k}"`);
      if (!beatOk(x.beat)) out.push(`design: ${at} "beat" must be a beat of the scene, inside 1..${beats}`);
      if (!filled(x.what)) out.push(`design: ${at} "what" is required (the object, hand or small action seen close)`);
      if (!filled(x.why) || wordCount(x.why) < 4) out.push(`design: ${at} "why" is required (at least four words: what the detail tells that a face cannot)`);
      for (const k of ['what', 'why']) if (filled(x[k]) && clean(x[k]).length > MAX_TEXT) out.push(`design: ${at} "${k}" is ${clean(x[k]).length} characters (at most ${MAX_TEXT})`);
    });
  }
  return out;
}

/** the scenes with people whose design block has no `closest` (only on a run pinned with source/frame-progression.json) */
export function frameProgressionMissing(input, designOf) {
  return (input?.scenes ?? []).filter((s) => (s.characters ?? []).length && !designOf(s.id)?.closest).map((s) => s.id);
}

const beatsOf = (c) => { const [a, b = a] = c?.beats ?? []; return [a, b]; };
const covers = (c, beat) => { const [a, b] = beatsOf(c); return Number.isInteger(a) && beat >= a && beat <= b; };
/** the intensity a cut shows: the highest `level` among the people seen whole in it (null when nobody acts in it) */
const levelOf = (c) => { const ls = (c?.performance ?? []).filter((p) => !p?.partial && Number.isFinite(p?.level)).map((p) => p.level); return ls.length ? Math.max(...ls) : null; };

/**
 * The frame progression of every scene of a plan: { scenes: [{ scene, closest, details, rows: [{ seg, cuts: [{ n, beats, size, level }] }], peak, warnings }] }.
 * designOf(sceneId) gives the design block. Warnings only; nothing is refused.
 */
export function frameProgression(plan, designOf) {
  const byScene = new Map();
  for (const seg of plan?.segments ?? []) {
    if (!byScene.has(seg.scene)) byScene.set(seg.scene, []);
    byScene.get(seg.scene).push(seg);
  }
  const scenes = [];
  for (const [scene, segs] of byScene) {
    const d = designOf(scene) ?? {};
    const all = segs.flatMap((s) => (s.cuts ?? []).map((c, i) => ({ seg: s.id, n: i + 1, c })));
    const rows = segs.map((s) => ({ seg: s.id, cuts: (s.cuts ?? []).map((c, i) => ({ n: i + 1, beats: beatsOf(c), size: c.size ?? '?', level: levelOf(c) })) }));
    const warnings = [];
    const sizesAt = (beat) => all.filter((x) => covers(x.c, beat));
    const name = (xs) => xs.map((x) => `${x.seg}#${x.n} ${SIZE_WORDS[x.c.size] ?? x.c.size}`).join(', ');
    if (d.closest && Number.isInteger(d.closest.beat) && SIZE_ORDER.includes(d.closest.size)) {
      const at = sizesAt(d.closest.beat);
      const best = Math.max(-1, ...at.map((x) => rank(x.c.size)));
      if (!at.length) warnings.push(`${scene}: design.closest names beat ${d.closest.beat}, but no cut of the plan plays it`);
      else if (best < rank(d.closest.size)) warnings.push(`${scene}: the design comes closest at beat ${d.closest.beat} (${SIZE_WORDS[d.closest.size]}: ${clean(d.closest.why)}), but the cuts that play it are ${name(at)}: frame it at that size, or change design.closest if the scene keeps its distance on purpose`);
    }
    for (const x of Array.isArray(d.details) ? d.details : []) {
      if (!Number.isInteger(x?.beat)) continue;
      const at = sizesAt(x.beat);
      if (!at.some((y) => rank(y.c.size) >= rank('close'))) warnings.push(`${scene}: the design asks to see ${clean(x.what)} close at beat ${x.beat} (${clean(x.why)}), but the cuts that play it are ${name(at) || 'none'}: give it a close or extreme-close cut (a split part of the cut is enough), or take it out of design.details`);
    }
    const leveled = all.filter((x) => levelOf(x.c) != null);
    const top = leveled.length ? Math.max(...leveled.map((x) => levelOf(x.c))) : null;
    const peak = top == null ? null : { level: top, cuts: leveled.filter((x) => levelOf(x.c) === top).map((x) => `${x.seg}#${x.n} ${SIZE_WORDS[x.c.size] ?? x.c.size}`) };
    scenes.push({ scene, closest: d.closest ?? null, details: Array.isArray(d.details) ? d.details : [], rows, peak, warnings });
  }
  return { scenes };
}

/** one line per segment: each cut as "b<beats> <size> <level>" */
export const progressionLine = (row) => `${row.seg}: ${row.cuts.map((c) => `b${c.beats[0]}${c.beats[1] !== c.beats[0] ? `-${c.beats[1]}` : ''} ${SIZE_WORDS[c.size] ?? c.size} ${c.level ?? '-'}`).join(' · ')}`;

/** planning/FRAME-PROGRESSION-REPORT.md */
export function frameProgressionMarkdown(fp) {
  const L = ['# Frame progression', '', 'How close the camera comes to the people, set against how much they feel. Each cut reads `b<beats> <size> <intensity>`: the intensity is the highest `level` of the people seen whole in the cut (`-` when nobody acts). Warnings are not gates: a scene may keep its distance on purpose, said in `design.closest`. No count of angles or sizes is made.', ''];
  for (const s of fp.scenes) {
    L.push(`## ${s.scene}`, '');
    L.push(s.closest ? `- Closest (design): beat ${s.closest.beat}, ${SIZE_WORDS[s.closest.size] ?? s.closest.size}: ${clean(s.closest.why)}` : '- Closest (design): not written');
    for (const x of s.details) L.push(`- Detail (design): beat ${x.beat}, ${clean(x.what)}: ${clean(x.why)}`);
    if (s.peak) L.push(`- Highest intensity in the plan: ${s.peak.level}, at ${s.peak.cuts.join(', ')}`);
    L.push('', ...s.rows.map((r) => `    ${progressionLine(r)}`), '');
    L.push(...(s.warnings.length ? s.warnings.map((w) => `- WARNING: ${w}`) : ['- No warning.']), '');
  }
  return `${L.join('\n')}\n`;
}

/** the authors' part of the brief (appended to AUTHOR-BRIEF under the pin) */
export const FRAME_BRIEF = [
  '## How close the camera comes (source/frame-progression.json is pinned)',
  '',
  '- The design block of the scene says where the camera comes closest to the people (`closest: { beat, size, why }`) and which objects, hands or small actions must be seen close (`details: [{ beat, what, why }]`). They come from the scene: its peak, its turn, the thing the brief says a person shows without words.',
  '- Let the size follow the inner life: as `level` rises toward the closest beat, the frame tightens; a release (someone leaves, the fight is spent) can open it again. A scene that keeps its distance on purpose says so in `closest`.',
  '- A detail is usually a split part of a locked cut (`split: true`, `continues: true`): the line runs on over the hands or the object. A close shot names the object itself (the generated sentence about scene objects is only added to medium and wide cuts).',
  '- The build prints each cut\'s size beside its intensity (planning/FRAME-PROGRESSION-REPORT.md) and warns when the closest beat or a detail is played wider than the design asks. It counts nothing and refuses nothing.',
  '',
].join('\n');
