// Location use (pin: source/location-use.json { "locationUse": 1 }; absent = the LOC prompts and the spec check are exactly as before).
//
// Why (2026-11-05, docs/audit-2026-11-05/TRIEN-KHAI-V4.md, "Địa điểm"): the location step pushed every reference toward an empty, even, showroom space.
//   - the spec template and the worked example ask for "the EMPTY space" built from "the MINIMUM generic design"; models copied "shown empty" / "unset"
//     into `core` (Wedding: 14 of 16 locations), so "no people" and "no objects, no traces" became one word;
//   - the LOC prompt adds "Nothing is invented", "Space, architecture, furniture, visible materials and light are the whole content",
//     "Keep the zone clear and unobstructed", an editorial style line and the well-kept finish B by default;
//   - objects the script names were turned into room for them ("One hundred forty chairs" → "space for two hundred seats", "Dishes stacked" → "stacked clean plates");
//   - nothing separated the fixed structure, the stable dressing and what changes from scene to scene.
//
// With the pin a location spec carries three layers (references/performance.md "Scene design"; tools/spec-locations.mjs header):
//   core       the structure and the fixed landmarks (as before; it no longer says "empty": the image has no people, the place is not empty of use)
//   decor      the stable dressing that stays the same in every scene and every angle (furniture, fixtures, things that live there)
//   use        { by, for, before, traces }: who uses the place and for what, what was going on just before the scenes that use this image
//              (an unfinished task, a half-full / half-empty thing), and the visible traces of it; objects stand where their use puts them
// What changes from scene to scene (a spill, a party set-up, a moved table) is NOT in the image: it is the scene's own state (scene-staging
// `design.setting`, scene-notes `state`) and the video prompt says it, so one image never invents a different arrangement per angle.
// Realism is not dirt, age or clutter: a clean, expensive place stays clean and expensive; use shows in what is out, open, moved, half-done.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const locationUseOn = (trial) => {
  const f = join(trial, 'source', 'location-use.json');
  return existsSync(f) && Number(JSON.parse(readFileSync(f, 'utf8')).locationUse) >= 1;
};

const filled = (s) => typeof s === 'string' && s.trim().length > 0;
const end = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return /[.!?]$/.test(t) ? t : `${t}.`; };
export const USE_KEYS = ['by', 'for', 'before', 'traces'];
/** words that made "no people" mean "no objects, no use" in the old specs */
export const EMPTY_RE = /\b(?:shown empty|empty and unset|unset|an empty (?:room|space|hall|kitchen|office)|bare and empty|completely empty)\b/i;
/** temporary story events the fixed LOC line forbids drawing: a core that contains one contradicts the prompt (Dishwasher VOSS-EXT "Rain falls in thin lines") */
export const TEMPORARY_RE = /\b(?:rain(?:ing|s)?|raindrops?|smoke|smoking|fire|flames?|burning|shattered|broken glass|crowds?)\b/i;
/** lettering or quoted signage forbidden in static location specs */
export const LETTERING_SPEC_RE = /\b(?:sign\s+reads|labeled\s*:|plaque\s+reads|banner\s+reads|words?\s+on\s+the)\b|"[^"]{2,}"/i;

/** spec problems under the pin (empty list = fine). `l` is one L(...) entry of tools/spec-locations.mjs. */
export function locationUseProblems(l) {
  const out = [];
  if (!filled(l.decor)) out.push(`${l.id}: decor missing (the stable dressing that stays in every scene and every angle)`);
  const u = l.use ?? {};
  for (const k of ['by', 'for', 'traces']) if (!filled(u[k])) out.push(`${l.id}: use.${k} missing (${k === 'by' ? 'who uses this place' : k === 'for' ? 'what they use it for' : 'the visible traces of that use: things out, open, half-done, moved by use'})`);
  for (const k of Object.keys(u)) if (!USE_KEYS.includes(k)) out.push(`${l.id}: use.${k} is not a field (use: ${USE_KEYS.join(', ')})`);
  for (const [k, v] of [['core', l.core], ['decor', l.decor], ['use.before', u.before], ['use.traces', u.traces]]) {
    if (EMPTY_RE.test(String(v ?? ''))) out.push(`${l.id}: ${k} says "${String(v).match(EMPTY_RE)[0]}": the image has no people, but the place is not empty of its use; say what is there`);
    if (TEMPORARY_RE.test(String(v ?? ''))) out.push(`${l.id}: ${k} has a temporary story event ("${String(v).match(TEMPORARY_RE)[0]}"), which the location image never draws: move it to the scenes that have it (design.setting / scene-notes)`);
    if (LETTERING_SPEC_RE.test(String(v ?? ''))) out.push(`${l.id}: ${k} carries lettering/quoted signage ("${String(v).match(LETTERING_SPEC_RE)[0]}"); keep text off static location specs`);
  }
  return out;
}

/** the LOC prompt lines that replace the old "empty space" block under the pin */
export function useLines(l) {
  const u = l.use ?? {};
  return [
    ...(filled(l.decor) ? [`STABLE DRESSING (the same objects in the same places in all four panels): ${end(l.decor)}`] : []),
    `STATE OF USE (the same in all four panels): used by ${String(u.by ?? '').trim()} for ${String(u.for ?? '').trim()}${filled(u.before) ? `; ${String(u.before).trim()}` : ''}. Visible traces: ${end(u.traces)} Objects stand where their use puts them, not in even decorative rows; the asymmetry is the one that use makes. Wear, dirt and clutter only as far as the description says.`,
  ];
}

/** The fixed "no people" line under the pin: no people, no temporary events, nothing beyond the three layers. */
export const NO_PEOPLE_USE = 'Absolutely no people anywhere, and no figures, silhouettes or reflections of people; the place is not empty of its use. Nothing is invented beyond the described structure, dressing and state of use. Do not depict temporary story events (fire, smoke, rain, damage, crowds).';
export const ZONE_USE = 'Keep the floor of the zone free where people will stand and move; the objects of its use stay on their surfaces.';
export const CONTENT_USE = 'Space, architecture, furniture, the dressing, the traces of use and light are the whole content of the image.';
export const STYLE_LOCATION_USE =
  'Professional realistic full-color environment reference sheet. Photorealistic, full-color rendering of a real physical space in use, with natural, clearly readable color in every material, surface, furnishing, fixture and light source; accurate architecture, visible material texture and natural, physically plausible lighting; presented as realistic location reference photographs, suitable as a visual reference for video generation.';
