// Position lock: a segment that CONTINUES the one before it opens on the image the previous segment closed on.
//
// The authors of a plan write `startState` and `endState` of every segment (and, in parallel, of different parts of the film). Nothing made
// segment N+1 open where N ended: one author's guess at the opening of a part, or a re-worded closing image, put a character on the other side
// of the room, in the other hand, or on the other foot between two shots. The lock is code, not a request to the authors:
//
//   a segment whose opening is CONTINUOUS (planner.openingOf = null: it does not open a scene, does not open a jump in time or place, and does not
//   open a new look) gets, as its OPENING STATE, the previous segment's CLOSING STATE.
//
// Nothing here compares meaning and nothing here reads names: the lock copies text between two fields of the same plan, clause by clause (a clause
// ends at . ; ! or ?), and only so far as that cannot put a person or object into a segment that does not attach it or take one out of it:
//   - a clause of the closing state that names an @tag this segment does not attach (its characters, props, locations) is left out; when leaving
//     it out would leave an attached @tag of the closing state with no position at all, the author's own opening stands;
//   - when the author's opening names an @tag the closing state does not show (somebody who enters, somebody seen only now), the author's own opening
//     stands: adding the clause could show one person twice;
//   - the copy is also withdrawn for a segment where it makes a content gate fail that the author's own opening did not (a closing state may use a
//     word or a name the beats of THIS segment do not allow): the author's opening stands.
// Every decision is recorded in the report. An author's opening that was replaced but read differently is listed for the lead: the BLOCKING of that
// segment was written against the author's opening, and the lead makes the two agree. (The two differ only where the author and the closing image
// disagreed about where somebody is or what they hold, which is the drift this module exists to stop.)
//
// It is a pin per run: `input.positionLock` (>= 1 = on). An input without the field is an older run and compiles exactly as it was exported.

import { gateFailures, gateReport } from './gates.mjs';
import { indexInput, lookChangeBeats, openingOf } from './planner.mjs';
import { TAG_RE } from './protocol.mjs';

export const POSITION_LOCK_LATEST = 1;
/** Whether this run locks positions. Absent = 0 (every input written before the pin existed keeps the text it was exported with). */
export const positionLockOn = (input) => Number(input?.positionLock) >= 1;

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const norm = (s) => clean(s).toLowerCase().replace(/[.;,!\s]+$/, '');
const tagsOf = (s) => new Set(String(s ?? '').match(TAG_RE) ?? []);
// the scene a cut is in: its own `scene` when a segment joins two scenes (Seedance), else the scene of the segment (Omni: one scene per segment)
const sceneOf = (seg, cut) => cut?.scene ?? seg?.scene;
const clausesOf = (s) => clean(s).split(/(?<=[.;!?])\s+/).map((c) => c.replace(/[.;!?\s]+$/, '').trim()).filter(Boolean);

/** the @tags a segment attaches: its characters, props and the locations of the scenes its cuts are in */
export function castTags(input, seg) {
  const ix = indexInput(input);
  const tags = new Set();
  for (const cut of seg?.cuts ?? []) {
    for (const id of [...(cut.characters ?? []), ...(cut.props ?? [])]) tags.add(`@${id}`);
    const loc = ix.scenes.get(sceneOf(seg, cut))?.location;
    if (loc) tags.add(`@${loc}`);
  }
  return tags;
}

/** how a segment opens for the lock: 'look' (a new look starts here), 'scene', 'jump', or null (continuous) */
export function lockOpeningOf(input, seg) {
  if (clean(seg?.appearanceChange)) return 'look';
  const opening = openingOf(input, seg);
  if (opening) return opening;
  const first = (seg?.cuts ?? []).find((c) => c?.continues !== true && Array.isArray(c.beats));
  const scene = indexInput(input).scenes.get(seg?.scene);
  return first && scene && lookChangeBeats(input, scene).has(first.beats[0]) ? 'look' : null;
}

/**
 * What the opening of `seg` becomes when it continues a segment that closed on `prevEnd`.
 * @returns {{ text: string, mode: 'full'|'partial' } | { reason: string }}
 */
function carryFor(input, seg, prevEnd) {
  const cast = castTags(input, seg);
  const closing = clausesOf(prevEnd);
  const tagsClosing = tagsOf(prevEnd);
  const kept = closing.filter((c) => [...tagsOf(c)].every((t) => cast.has(t)));
  if (!kept.length) return { reason: 'no clause of the previous closing state can be copied (each names something this segment does not attach): the author\'s opening stands' };
  const keptTags = tagsOf(kept.join(' '));
  const lost = [...tagsClosing].filter((t) => cast.has(t) && !keptTags.has(t));
  if (lost.length) return { reason: `copying would leave ${lost.join(', ')} without a position (their clause names something this segment does not attach): the author's opening stands` };
  // somebody or something the author's opening shows and the closing state did not (an entrance, a person seen only now): the author's opening stands; adding the
  // clause to the copy could show the same person twice (once by role in the closing state, once by tag here)
  const added = [...tagsOf(seg.startState)].filter((t) => !tagsClosing.has(t));
  if (added.length) return { reason: `the author's opening names ${added.join(', ')}, which the previous closing state does not show: the author's opening stands` };
  if (kept.length === closing.length) return { text: clean(prevEnd), mode: 'full' };
  return { text: `${kept.join('; ')}.`, mode: 'partial' };
}

/** the gate items (strings that start with a segment id) a plan fails */
const failItems = (input, plan) => new Set(gateFailures(gateReport(plan, input, { constraints: [] })).flatMap((g) => String(g.detail ?? '').split('; ').filter(Boolean).map((it) => `${g.id}|${it}`)));

/**
 * @param input  the adapted input (positionLock pin, scenes, characters, ...)
 * @param plan   { segments: [...] } in canonical order
 * @param opts.guard  false skips the gate guard (tests); default true
 * @returns {{ plan, report }}  `plan` is a copy whose continuing segments carry the previous closing state as their opening state (the plan given is not changed);
 *                              with the lock off the very same plan object comes back and the report says so
 */
export function lockContinuity(input, plan, { guard = true } = {}) {
  const segments = plan?.segments ?? [];
  if (!positionLockOn(input)) return { plan, report: { schema: 'position-lock-report/1', on: false, counts: {}, rows: [] } };
  const out = segments.map((s) => ({ ...s }));
  const rows = [];
  out.forEach((seg, k) => {
    const row = { id: seg.id, opening: k === 0 ? 'first' : lockOpeningOf(input, seg) ?? 'continues', action: 'kept', mode: '', reason: '', changed: false };
    rows.push(row);
    if (k === 0) { row.reason = 'first segment of the film'; return; }
    if (row.opening !== 'continues') { row.reason = `opens its own ${row.opening === 'look' ? 'look' : row.opening === 'jump' ? 'place or time' : 'scene'}: the author's opening stands`; return; }
    const prevEnd = clean(out[k - 1].endState);
    if (!prevEnd) { row.reason = 'the previous segment has no closing state'; return; }
    const own = clean(seg.startState);
    const got = carryFor(input, seg, prevEnd);
    if (got.reason) { row.reason = got.reason; return; }
    row.action = 'carried';
    row.mode = got.mode;
    row.changed = norm(own) !== norm(got.text);
    row.reason = row.changed ? "the author's opening differed from the previous closing state and was replaced" : 'the opening already was the previous closing state';
    if (row.changed) { row.authorOpening = own; row.carriedFrom = out[k - 1].id; }
    row.ownStart = seg.startState;
    seg.startState = got.text;
  });

  // guard: a copied text that makes a content gate fail which the author's own opening did not (the words a segment may use depend on ITS beats) is withdrawn
  if (guard) {
    const before = failItems(input, { ...plan, segments: out.map((s, k) => (rows[k].action === 'carried' ? { ...s, startState: rows[k].ownStart } : s)) });
    for (let round = 0; round < 6; round += 1) {
      const now = failItems(input, { ...plan, segments: out });
      const fresh = [...now].filter((it) => !before.has(it));
      const bad = new Set();
      for (const it of fresh) {
        const body = it.slice(it.indexOf('|') + 1);
        const hit = rows.findIndex((r, i) => r.action === 'carried' && (body.startsWith(`${out[i].id} `) || body.startsWith(`${out[i].id}:`) || body.startsWith(`${out[i].id},`)));
        if (hit >= 0) bad.add(hit);
      }
      if (!bad.size) break;
      for (const i of bad) {
        out[i].startState = rows[i].ownStart;
        Object.assign(rows[i], { action: 'kept', mode: '', changed: false, reason: "copying the previous closing state makes a content gate fail in this segment: the author's opening stands" });
        delete rows[i].authorOpening; delete rows[i].carriedFrom;
      }
    }
  }
  for (const r of rows) delete r.ownStart;

  const count = (f) => rows.filter(f).length;
  const counts = {
    segments: rows.length,
    carried: count((r) => r.action === 'carried'),
    partial: count((r) => r.action === 'carried' && r.mode === 'partial'),
    replaced: count((r) => r.action === 'carried' && r.changed),
    keptOwnOpening: count((r) => r.action === 'kept' && ['scene', 'jump', 'look'].includes(r.opening)),
    keptForSafety: count((r) => r.action === 'kept' && r.opening === 'continues'),
  };
  return { plan: { ...plan, segments: out }, report: { schema: 'position-lock-report/1', on: true, counts, rows } };
}

/** the lines a run prints about the lock */
export function positionLockSummary(report) {
  if (!report?.on) return [];
  const c = report.counts;
  const out = [`POSITION LOCK: ${c.carried} of ${c.segments} segments open on the previous closing image (${c.partial} by clause, ${c.replaced} author opening(s) replaced), ${c.keptOwnOpening} open a scene / jump / look of their own, ${c.keptForSafety} keep the author's opening (the cast does not allow the copy)`];
  for (const r of report.rows.filter((x) => x.changed).slice(0, 12)) out.push(`  ${r.id}: opening replaced by the closing state of ${r.carriedFrom}; check its BLOCKING`);
  if (c.replaced > 12) out.push(`  ... ${c.replaced - 12} more in planning/POSITION-LOCK-REPORT.md`);
  return out;
}
