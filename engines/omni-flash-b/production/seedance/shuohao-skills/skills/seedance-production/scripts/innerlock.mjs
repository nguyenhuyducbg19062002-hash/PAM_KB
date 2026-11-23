// Inner life lock (pin source/inner-life.json; see inner.mjs). The performance of a segment ends on a state (`inner[].to`); the next segment, when it CONTINUES this one
// (it does not open a scene, a jump in time or place, or a new look: continuity.lockOpeningOf is null), opens with that state. The lock copies `to.feeling` and
// `to.level` of a person into the next segment's `feeling` and `level` for the same person, so a clip starts with what the clip before it built and a part of the
// film written by another author cannot restart a person from zero. A segment that opens a scene or a jump keeps the author's own opening state (time passed).
// Same shape as the position lock: a copy of the plan comes back, the plan given is not changed, every decision is in the report, a run without the pin gets its plan back.

import { lockOpeningOf } from './continuity.mjs';
import { innerLifeOn } from './inner.mjs';

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

export function lockInner(input, plan) {
  const segments = plan?.segments ?? [];
  if (!innerLifeOn(input)) return { plan, report: { schema: 'inner-lock-report/1', on: false, rows: [] } };
  const rows = [];
  const out = segments.map((s) => ({ ...s, ...(Array.isArray(s.inner) ? { inner: s.inner.map((e) => ({ ...e, to: e.to ? { ...e.to } : e.to })) } : {}) }));
  out.forEach((seg, k) => {
    if (!Array.isArray(seg.inner) || k === 0) return;
    const opening = lockOpeningOf(input, seg);
    const prev = out[k - 1];
    for (const e of seg.inner) {
      const row = { id: seg.id, who: e.who, action: 'kept', reason: '' };
      rows.push(row);
      if (opening) { row.reason = `opens its own ${opening === 'look' ? 'look' : opening === 'jump' ? 'place or time' : 'scene'}: the author's opening state stands`; continue; }
      const before = (prev.inner ?? []).find((x) => x?.who === e.who);
      if (!before || !clean(before.to?.feeling) || !Number.isInteger(before.to?.level)) { row.reason = 'the person was not in the previous segment, or it has no closing state for them: the author\'s opening state stands'; continue; }
      row.action = 'carried';
      row.from = prev.id;
      row.replaced = clean(e.feeling) !== clean(before.to.feeling) || e.level !== before.to.level;
      if (row.replaced) { row.authorFeeling = e.feeling; row.authorLevel = e.level; }
      e.feeling = before.to.feeling;
      e.level = before.to.level;
    }
  });
  return { plan: { ...plan, segments: out }, report: { schema: 'inner-lock-report/1', on: true, rows } };
}

export function innerLockSummary(report) {
  if (!report?.on) return [];
  const carried = report.rows.filter((r) => r.action === 'carried');
  const replaced = carried.filter((r) => r.replaced);
  return [`INNER LIFE: ${carried.length} opening state(s) carried from the segment before, ${replaced.length} of them replaced what the author wrote`];
}
