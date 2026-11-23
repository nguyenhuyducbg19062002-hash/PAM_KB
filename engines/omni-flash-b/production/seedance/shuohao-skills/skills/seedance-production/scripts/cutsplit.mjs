// Cut split (pin: source/cut-split.json { "cutSplit": 1, "scenes": "all" | ["EP04-S3", …], "minSplitSeconds": 1.2 }; the production template pins it for every scene; a film without the file keeps the skeleton locked exactly as before).
//
// Why (docs/audit-2026-11-05/KE-HOACH-DIEU-CHINH.md §1): the seed gives one cut per line under 5 s and packs two short lines of two speakers into one cut
// (minCutSeconds 2), so a plan cannot open a line on its speaker and then cut to the listener or an insert, and a quick exchange is always a two-shot.
// The speaker rule is right (a line is given to a face that is in the frame when it starts) and stays: this changes only how a LISTED scene's locked
// cut may be divided.
//
// In an allowed scene ("all", or the listed ones) a plan may replace ONE skeleton cut by two or more parts, in order, that
//   - together keep the skeleton cut's beats and seconds exactly (the segment's length and every segment boundary are unchanged);
//   - either continue the beats of the part before them (`continues: true`, same `beats`: the line runs on over the listener or an insert,
//     printed as "Dialogue continuation"), or own the next beats of the skeleton cut (a quick exchange: each speaker's line in its own cut);
//   - the first part owns the skeleton cut's first beat (and keeps its `continues` flag), the end hold stays on the last part only;
//   - each part is at least `minSplitSeconds` long (default 1.2 s: a starting value, NOT render-tested; a part that owns a line also gets the
//     seconds of that line from the no-padding / speech budget gates, which are unchanged).
// Parts carry `split: true` so the gates apply `minSplitSeconds` instead of minCutSeconds to them; nothing else of a gate changes. A plan that
// does not split keeps the skeleton as is. Every split is listed by the build. The 1.2 s minimum is a starting value that no render has confirmed yet.

export const CUT_SPLIT_DEFAULT_MIN = 1.2;
const EPS = 1e-6;
const same = (a, b) => Array.isArray(a) && Array.isArray(b) && a[0] === b[0] && a[1] === b[1];

/** the scenes a run lets split, and the minimum part length; null when the run is not pinned */
export function cutSplitOf(input) {
  const c = input?.cutSplit;
  const every = c?.scenes === 'all' || c?.scenes === '*';
  if (!c || !(Number(c.cutSplit ?? c.on ?? 1) >= 1) || !(every || (Array.isArray(c.scenes) && c.scenes.length))) return null;
  return { scenes: every ? { has: () => true } : new Set(c.scenes), min: Number(c.minSplitSeconds) > 0 ? Number(c.minSplitSeconds) : CUT_SPLIT_DEFAULT_MIN };
}
export const splitAllowed = (input, sceneId) => Boolean(cutSplitOf(input)?.scenes.has(sceneId));

/**
 * Match a plan's cuts against the locked skeleton cuts of one segment, allowing splits.
 * @returns {{ ok: boolean, errors: string[], splits: { skeletonCut: number, parts: number }[] }}
 */
export function matchSkeleton(planCuts, skelCuts, { allowSplit = false, min = CUT_SPLIT_DEFAULT_MIN } = {}) {
  const errors = [];
  const splits = [];
  let k = 0;
  const endHoldSec = (c) => JSON.stringify(c?.endHold?.seconds ?? null);
  skelCuts.forEach((s, si) => {
    const first = planCuts[k];
    if (!first) { errors.push(`skeleton cut ${si + 1} has no planned cut`); return; }
    if (!same(first.beats, s.beats) && !(allowSplit && first.split && first.beats?.[0] === s.beats[0] && first.beats?.[1] <= s.beats[1])) {
      errors.push(`cut ${k + 1}: beats [${first.beats}] differ from the skeleton [${s.beats}]`); k += 1; return;
    }
    if (Boolean(first.continues) !== Boolean(s.continues)) errors.push(`cut ${k + 1}: continuation differs from the skeleton`);
    if (!allowSplit || !first.split) {
      if (Math.abs(first.seconds - s.seconds) > EPS) errors.push(`cut ${k + 1}: ${first.seconds}s, the skeleton says ${s.seconds}s`);
      if (endHoldSec(first) !== endHoldSec(s)) errors.push(`cut ${k + 1}: end hold differs from the skeleton`);
      if (first.split) errors.push(`cut ${k + 1}: split: true in a film without source/cut-split.json (or outside the scenes it lists)`);
      k += 1;
      return;
    }
    // a split: parts k.. while they are split parts that stay inside the skeleton cut's beats
    const parts = [first];
    let covered = first.beats[1];
    let j = k + 1;
    while (planCuts[j]?.split && Array.isArray(planCuts[j].beats)) {
      if (parts.reduce((n, p) => n + (Number(p.seconds) || 0), 0) >= s.seconds - EPS) break; // the skeleton cut is covered: what follows belongs to the next skeleton cut
      const c = planCuts[j];
      const cont = c.continues === true && same(c.beats, parts[parts.length - 1].beats);
      const next = !c.continues && c.beats[0] === covered + 1 && c.beats[1] <= s.beats[1];
      if (!cont && !next) break;
      if (next) covered = c.beats[1];
      parts.push(c);
      j += 1;
    }
    const sum = parts.reduce((t, c) => t + (Number(c.seconds) || 0), 0);
    if (parts.length < 2) errors.push(`cut ${k + 1}: split: true on a cut that is not divided into two or more parts`);
    if (covered !== s.beats[1]) errors.push(`skeleton cut ${si + 1} [${s.beats}]: the parts cover beats ${s.beats[0]}–${covered}, not the whole cut`);
    if (Math.abs(sum - s.seconds) > EPS) errors.push(`skeleton cut ${si + 1}: the parts last ${Math.round(sum * 100) / 100}s, the skeleton cut ${s.seconds}s (a split never changes the length)`);
    parts.forEach((c, pi) => {
      const hold = c.endHold == null ? 0 : Number(c.endHold.seconds) || 0;
      if ((Number(c.seconds) || 0) - hold < min - EPS) errors.push(`cut ${k + pi + 1}: a part of ${c.seconds}s is under ${min}s`);
      if (c.endHold != null && pi !== parts.length - 1) errors.push(`cut ${k + pi + 1}: only the last part keeps the end hold`);
    });
    if (endHoldSec(parts[parts.length - 1]) !== endHoldSec(s)) errors.push(`skeleton cut ${si + 1}: the last part must keep the skeleton's end hold`);
    splits.push({ skeletonCut: si + 1, parts: parts.length });
    k = j;
  });
  if (k < planCuts.length) errors.push(`${planCuts.length - k} planned cut(s) beyond the skeleton`);
  return { ok: errors.length === 0, errors, splits };
}
