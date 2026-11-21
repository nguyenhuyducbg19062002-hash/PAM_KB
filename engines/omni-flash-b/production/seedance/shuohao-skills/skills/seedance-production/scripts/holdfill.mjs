// Hold fill (pin: source/hold-fill.json { "holdFill": 1, "totalSeconds": 15 }; a film without the file keeps the 1s end hold, byte for byte as before).
//
// Every clip is generated at exactly `totalSeconds`. The content is what the story needs; the final hold is what is left: hold = totalSeconds - content
// (content 14s -> hold 1s, 11s -> 4s, 8s -> 7s). The hold belongs to the last cut only and is the same image held still: nothing moves on purpose, nothing is added,
// and no action, look or speech is stretched to fill it. The old ceilings of the hold (1.5s, 40% of the cut) belong to the 1s hold and are replaced by this rule.
// The hold is derived, never authored: an authored plan carries whatever hold it had (applyHoldFill aligns its last cut with the skeleton), so no plan file changes.

const r1 = (n) => Math.round(n * 10) / 10;
const EPS = 1e-6;

export function holdFillIssues(pin, { maxSegmentSeconds = 15, maxContentSeconds = 14, endHoldSeconds = 1 } = {}) {
  const bad = [];
  const t = pin?.totalSeconds;
  if (!Number.isInteger(t) || t < 3 || t > maxSegmentSeconds) bad.push(`totalSeconds must be a whole number from 3 to ${maxSegmentSeconds} (got ${t})`);
  else if (t < maxContentSeconds + endHoldSeconds) bad.push(`totalSeconds ${t} leaves no room for ${maxContentSeconds}s of content and a ${endHoldSeconds}s hold`);
  return bad;
}

/** the whole seconds every clip lasts, or null when the film is not pinned */
export const holdFillOf = (input) => (Number.isInteger(input?.holdFill?.totalSeconds) ? input.holdFill.totalSeconds : null);

/** the hold a segment with `content` seconds gets under the pin */
export const holdSecondsFor = (content, total) => r1(total - content);

/**
 * An authored plan carries the hold it was written with. Align its final cut with the skeleton's (the pin's hold): the last cut's seconds and `endHold.seconds`
 * become the skeleton's; the content of every cut is untouched. A plan whose last cut has no endHold is left for the hold gate to report.
 */
export function applyHoldFill(planCuts, skelCuts) {
  const want = Number(skelCuts?.[skelCuts.length - 1]?.endHold?.seconds);
  if (!planCuts?.length || !(want > 0)) return planCuts;
  const k = planCuts.length - 1;
  const last = planCuts[k];
  if (last?.endHold == null) return planCuts;
  const had = Number(last.endHold.seconds) || 0;
  if (Math.abs(had - want) < EPS) return planCuts;
  return planCuts.map((c, i) => (i === k ? { ...c, seconds: r1((Number(c.seconds) || 0) - had + want), endHold: { ...c.endHold, seconds: want } } : c));
}

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
/** whole seconds as words: a digit in prose can be read by the identity gates as an age */
export const secondsWord = (n) => (Number.isInteger(n) && n >= 0 && n < 20 ? ONES[n] : String(n));

/** the one line that says when the hold starts and what it is (the compiler prints it inside the final-hold block) */
export const holdFillLine = (start, end) =>
  `Final hold: from second ${secondsWord(Math.round(start))} to second ${secondsWord(Math.round(end))} the picture is the same held image, a technical pad for the edit. Nothing moves on purpose, nothing is added, and no action, look or speech is stretched to fill it.`;
