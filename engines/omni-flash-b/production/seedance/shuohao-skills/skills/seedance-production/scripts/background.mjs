// Background people (omni-prompt/4): extras the SOURCE puts in a place (guests, guards, a butler, police officers…), with the beats they are there.
// Why: renders of KB Hà Tập 3 — guests, guards and staff vanished from one shot to the next or were never drawn, because only the people who
// speak were tracked. The groups come from one quote-verified file (source/background-cast.json, loaded by tools/build-input.mjs into
// input.backgroundCast); every segment they are present in prints them in one short SCENE STATE line and locks them in CONSTRAINTS, and the gate
// asks every wide or medium shot of that time to place them (or to say they are out of the frame). An input without it is as before.

export const BACKGROUND_RULE =
  'BACKGROUND: the people under Background stay in the place for the whole video, in the same number and the same area; every shot whose framing takes in that area shows them, and they never step forward into the action unless the TIMELINE says so.';

export const backgroundOn = (input) => Array.isArray(input?.backgroundCast) && input.backgroundCast.length > 0;

const overlaps = (a, b) => a[0] <= b[1] && b[0] <= a[1];
const span = (cuts) => {
  const r = (cuts ?? []).map((c) => c?.beats).filter((x) => Array.isArray(x) && Number.isInteger(x[0]));
  return r.length ? [Math.min(...r.map((x) => x[0])), Math.max(...r.map((x) => x[1]))] : null;
};

/** The groups present during a segment (or during one cut when `cut` is given). */
export function backgroundOf(input, seg, cut = null) {
  if (!backgroundOn(input)) return [];
  const s = cut ? (Array.isArray(cut.beats) ? cut.beats : null) : span(seg?.cuts);
  if (!s) return [];
  return input.backgroundCast.filter((g) => g.scene === seg?.scene && overlaps([g.from, g.to], s));
}

/** One SCENE STATE line for the groups of a segment. */
export const backgroundLine = (groups) => (groups.length ? `Background: ${groups.map((g) => `${g.label}${g.count ? ` (${g.count})` : ''}, ${String(g.where).replace(/[.;]+$/, '')}`).join('; ')}.` : null);

/** Gate: a wide or medium shot taken while a group is present names it (or says it is out of the frame). [message] without the segment id. */
export function backgroundIssues(input, seg) {
  if (!backgroundOn(input)) return [];
  const out = [];
  (seg?.cuts ?? []).forEach((c, i) => {
    if (!['wide', 'extreme-wide', 'medium'].includes(c?.size)) return;
    const text = ['cameraPosition', 'composition', 'action', 'focus'].map((k) => String(c?.[k] ?? '')).join(' ');
    for (const g of backgroundOf(input, seg, c)) {
      if (new RegExp(g.words, 'i').test(text)) continue;
      out.push(`#${i + 1}: a ${c.size} shot while ${g.label} are in the place (${g.id}) does not show them — place them in the composition (where, how many, soft or sharp), or say they are out of the frame`);
    }
  });
  return out;
}

/** Structural check of input.backgroundCast (input-integrity). */
export function checkBackground(input) {
  if (input?.backgroundCast == null) return [];
  if (!Array.isArray(input.backgroundCast)) return ['backgroundCast must be a list'];
  const scenes = new Map((input.scenes ?? []).map((s) => [s.id, s]));
  const bad = [];
  for (const g of input.backgroundCast) {
    const sc = scenes.get(g?.scene);
    const tag = `backgroundCast ${g?.id ?? '?'}`;
    if (!sc) { bad.push(`${tag}: unknown scene ${g?.scene}`); continue; }
    if (!(Number.isInteger(g.from) && Number.isInteger(g.to) && g.from >= 1 && g.to <= sc.beats.length && g.from <= g.to)) bad.push(`${tag}: beats ${g.from}–${g.to} are not a range of ${sc.id}`);
    if (!String(g.label ?? '').trim() || !String(g.where ?? '').trim()) bad.push(`${tag}: needs label and where`);
    try { new RegExp(g.words); } catch { bad.push(`${tag}: words is not a valid pattern`); }
  }
  return bad;
}
