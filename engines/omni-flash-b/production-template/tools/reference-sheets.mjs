// Reference sheets v2 (pin source/reference-sheets.json { "referenceSheets": 2 }; a film without the file gets the sheets it always had, byte for byte).
//
// Why (docs/audit-2026-11-08-khong-gian/BAO-CAO.md, "Ảnh tham chiếu"): the reference prompts asked for a clean, even, editorial picture.
//   CHARACTER: "clean casting-style reference photography", "neutral soft even studio lighting", a 3:2 two-panel sheet (full body + portrait) with nothing that
//   says how the clothes hang, how worn the shoes and bag are, or what the hair does; the design brief said nothing about the condition of what the person wears.
//   LOCATION: "presented as clean realistic reference images in a refined editorial visual-development layout", the well-kept finish B ("an even sheen and tight
//   joinery") by default, one line of light with no source or direction, and four panels described from one viewpoint's left and right.
// The v2 sheets (agreed after the owner's Nano Banana Pro tests):
//   CHARACTER  one 16:9 sheet: A full body (the design source), B face close-up of the same person, C 2-4 detail insets that only magnify what A shows.
//              The spec adds `design.wear` (the condition of clothes, shoes, accessories) and `details` (the 2-4 insets, each naming something the person wears).
//   LOCATION   realism lines (light with a source and falloff, material and wear, depth, no showroom, no advertising); with the spatial model (space.mjs) the
//              space plan and the four cameras come from the plan, never from one viewpoint's left and right.
// Code checks the form (2-4 details, each names a thing of the wardrobe / hair / face text; wear written; no passing state written as a fixed trait); it does
// not judge an image. Whether a model draws a real person is seen only in the image.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export function referenceSheetsVersion(trial) {
  const f = join(trial, 'source', 'reference-sheets.json');
  if (!existsSync(f)) return 1;
  const v = Number(JSON.parse(readFileSync(f, 'utf8')).referenceSheets);
  if (v !== 2) throw new Error(`source/reference-sheets.json: referenceSheets must be 2 (got ${v})`);
  return v;
}

const filled = (s) => typeof s === 'string' && s.trim().length > 0;
const STOP = new Set(['the', 'and', 'with', 'for', 'her', 'his', 'their', 'its', 'from', 'into', 'over', 'under', 'one', 'two', 'that', 'this', 'close', 'up', 'detail', 'inset', 'showing', 'texture', 'fabric', 'side']);
const wordsOf = (s) => String(s ?? '').toLowerCase().replace(/[^a-z\s-]/g, ' ').split(/[\s-]+/).filter((w) => w.length > 3 && !STOP.has(w)).map((w) => w.replace(/(?:es|s)$/, ''));

/** states of a moment written as a lasting trait of the person (they belong to source/wardrobe-states.json or a scene) */
export const PASSING_STATE_RE = /\b(?:soaked|drenched|wet through|dripping|bleeding|bloodied|blood-stained|tear-streaked|tear-stained|freshly bruised|fresh bruise|torn open|ripped open|mud-spattered|covered in mud|just woken|dishevelled from|messy from crying)\b/i;

/** spec problems under the v2 sheets for one character (empty list = fine) */
export function characterSheetProblems(id, spec) {
  const out = [];
  const d = spec?.design ?? {};
  if (!filled(d.wear)) out.push(`${id}: design.wear missing (the condition of the clothes, shoes and accessories: how new, how cared for, where they wear; it follows status and habits, not "poor = ragged, rich = model")`);
  const pool = [d.wardrobe, d.hairGrooming, d.face, d.silhouette, ...(spec?.canon ?? []).map((c) => c.quote)].join(' ');
  const check = (where, list, poolText) => {
    if (!Array.isArray(list) || list.length < 2 || list.length > 4) { out.push(`${id}: ${where} must list 2 to 4 detail insets (the fabric, the defining accessory, the shoes, the bag, the jewellery: what this person really needs shown closer)`); return; }
    const have = new Set(wordsOf(poolText));
    list.forEach((x, i) => {
      if (!filled(x)) out.push(`${id}: ${where}[${i + 1}] is empty`);
      else if (!wordsOf(x).some((w) => have.has(w))) out.push(`${id}: ${where}[${i + 1}] ("${x}") names nothing of the wardrobe / hair / face text: an inset only magnifies what the full-body panel already shows`);
    });
  };
  check('details', spec?.details, pool);
  for (const o of spec?.outfits ?? []) if (o.details != null) check(`outfit ${o.code} details`, o.details, [o.wardrobe, ...(o.changes ?? [])].join(' '));
  for (const [k, v] of Object.entries(d)) if (PASSING_STATE_RE.test(String(v ?? ''))) out.push(`${id}: design.${k} has a passing state ("${String(v).match(PASSING_STATE_RE)[0]}") written as a fixed trait of the person: it belongs to the scene (source/wardrobe-states.json or the plan), the reference shows the person as they are`);
  return out;
}
