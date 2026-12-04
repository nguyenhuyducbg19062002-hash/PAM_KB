// Direction pin (source/direction.json { "direction": 1 }): the prompt carries ONE opening description and the held image the author wrote,
// and a scene can carry a short design block the authors work from (scene-staging.json `design`, never printed into a prompt).
//
// Why (audit 2026-11-05, docs/audit-2026-11-05/):
//   - compact / lean printed `endState` as the "Held composition" of the final hold, so the `endHold.state` the author wrote for the last frame was
//     lost (Wedding: 159 of 257 segments), and 52% of the held compositions named people who are not in the final cut;
//   - SCENE STATE printed two openings, the author's `blocking` and the locked `Opening state` (continuity.mjs copies it from the previous
//     segment's closing state), which could disagree inside one prompt (Wedding E01-55: one woman "facing Dahlia" and "facing Mason").
//
// What it changes when pinned (an input without the pin compiles byte for byte as before):
//   1. Opening: the locked `startState` owns every person it places. A `blocking` clause about such a person is left out of the prompt; the setting
//      (the words before the first person) and clauses about people or things the opening does not place stay. Nothing is reworded.
//   2. Held composition: the author's `endHold.state`; without one, the clauses of `endState` whose subject is in the final cut (the people who are
//      not in the last frame are not held in it). `endState` itself stays the data the next segment opens on (continuity.mjs).
//   3. Gate `end-hold-match`: the held composition must agree with `endState` (the next clip opens on endState): every person it holds is in the
//      final cut and is placed by endState, and a person both texts turn toward someone faces the same person in both.
//   4. Camera vocabulary: a push in / pull out is not "slow" by default (the speed belongs to the cut); the lean CAMERA line asks for the size each
//      shot states instead of "faces large enough to read" for every shot.

import { TAG_RE } from './protocol.mjs';

export const DIRECTION_LATEST = 1;
export const directionOn = (input) => Number(input?.direction) >= 1;

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const CHAR_TAG_RE = /@CHAR-[A-Z0-9]+(?:-[A-Z0-9]+)*/g;
/** tags of a text without the possessive ("@CHAR-TESSA's hand" → @CHAR-TESSA) */
const charTags = (s) => [...String(s ?? '').matchAll(CHAR_TAG_RE)].map((m) => m[0]);
/** clauses split at ; and sentence ends, punctuation dropped */
export const clausesOf = (s) => clean(s).split(/(?<=[;.!?])\s+/).map((c) => c.replace(/[.;!?\s]+$/, '').trim()).filter(Boolean);
/** clauses per person: also split where a comma is followed by a new person ("@CHAR-A by the desk, @CHAR-B in front of it facing @CHAR-A") */
const personClausesOf = (s) => clausesOf(s).flatMap((c) => c.split(/,\s+(?=@CHAR-)/)).map((c) => c.trim()).filter(Boolean);
/** the person a clause is about: the first character tag, when it comes before any other tag-free verb phrase of length (the clause starts with it, or with a short setting phrase before it) */
export const subjectOf = (clause) => {
  const m = clean(clause).match(CHAR_TAG_RE);
  return m ? m[0] : null;
};
const OFF_FRAME = /\boff[- ]?(?:frame|screen|camera)\b|\bout of (?:the )?(?:frame|shot)\b/i;
/** whom a person faces / turns to / looks at in a clause: the tag right after facing / turned to face / toward / looks at, or a pronoun (null) */
const FACING_RE = /\b(?:facing|faces|turned to face|turns to face|turned toward|turns toward|looking at|looks at|eyes on)\s+(@CHAR-[A-Z0-9]+(?:-[A-Z0-9]+)*)/i;
export const facingOf = (clause) => clause.match(FACING_RE)?.[1] ?? null;

const words = (s) => new Set(clean(s).toLowerCase().replace(/@[a-z0-9-]+/g, ' ').match(/[a-z]+/g) ?? []);
const overlap = (a, b) => {
  const A = words(a); const B = words(b);
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const w of A) if (B.has(w)) n += 1;
  return n / Math.min(A.size, B.size);
};

/**
 * The opening of a segment as ONE description: the setting and the blocking clauses the locked opening does not cover, then the opening state.
 * @returns {{ blocking: string, dropped: {clause, who, facing, opening}[] }} blocking = the text to print in place of `seg.blocking` ('' = none)
 */
export function mergedOpening(blocking, startState) {
  const b = clean(blocking);
  const s = clean(startState);
  if (!b || !s) return { blocking: b, dropped: [] };
  const opening = personClausesOf(s);
  const placed = new Map();
  for (const c of opening) { const who = subjectOf(c); if (who && !placed.has(who)) placed.set(who, c); }
  const keep = [];
  const dropped = [];
  let setting = '';
  clausesOf(b).forEach((c, i) => {
    let clause = c;
    if (i === 0) {
      // the words before the first person ("On the gravel path of @LOC-X near the drive,") are the setting, kept whatever happens to the person clause
      const at = clause.search(CHAR_TAG_RE);
      if (at > 0 && /,\s*$/.test(clause.slice(0, at))) { setting = clause.slice(0, at).replace(/,\s*$/, '').trim(); clause = clause.slice(at); }
    }
    const who = subjectOf(clause);
    if (who && clause.indexOf(who) === 0 && placed.has(who)) {
      dropped.push({ clause, who, facing: facingOf(clause), opening: placed.get(who) });
      return;
    }
    // never the setting: the first clause, or one that names the place (@LOC-…), stays even when the opening repeats part of it (it carries the place and the time, e.g. "In @LOC-X at night")
    if (!who && i > 0 && !/@LOC-/.test(clause) && opening.some((o) => !subjectOf(o) && overlap(o, clause) >= 0.6)) { dropped.push({ clause, who: null, facing: null, opening: null }); return; } // the same thing the opening already places
    keep.push(clause);
  });
  const text = [setting && keep.length ? `${setting}, ${keep[0]}` : setting || keep[0], ...keep.slice(1)].filter(Boolean).join('; ');
  return { blocking: text ? text[0].toUpperCase() + text.slice(1) : '', dropped };
}

/** Opening clauses where the author's blocking turned a person toward someone else than the locked opening does (the disagreement the merge resolves for the lead). */
export const openingConflicts = (seg) => mergedOpening(seg?.blocking, seg?.startState).dropped
  .filter((d) => d.who && d.facing && facingOf(d.opening) && facingOf(d.opening) !== d.facing)
  .map((d) => ({ who: d.who, blocking: d.facing, opening: facingOf(d.opening) }));

/** The held composition of the final hold under the pin: the author's endHold.state, else the endState clauses whose subject is in the final cut. */
export function heldComposition(seg, cut) {
  const own = clean(cut?.endHold?.state);
  if (own) return own;
  const inFrame = new Set((cut?.characters ?? []).map((id) => `@${id}`));
  // IDEA_03_12_01 (2026-12-04): a clause without a person subject was always kept, so a phone close-up held "her shoes by the front door" (segment 055: the
  // clause of the two people was dropped because it starts with the one off frame) and a two-shot held "the couple on the sofa across the room" (060: an extra
  // figure was drawn). A clause with no subject is held only when every reference it names is in the final cut and it names no person in plain words; when
  // no clause of a person in the cut is left, the held image is the final cut's own composition.
  const shown = new Set([...inFrame, ...(cut?.props ?? []).map((id) => `@${id}`), ...(String(cut?.composition ?? '').match(TAG_RE) ?? [])]);
  const keep = clausesOf(seg?.endState).filter((c) => {
    const who = subjectOf(c);
    if (who) return inFrame.has(who) || OFF_FRAME.test(c);
    const tags = String(c).match(TAG_RE) ?? [];
    if (tags.some((t) => !t.startsWith('@LOC-') && !shown.has(t))) return false; // the place is the picture itself
    return !PEOPLE_WORDS.test(c);
  });
  const placed = keep.some((c) => inFrame.has(subjectOf(c)));
  if (!placed && clean(cut?.composition) && (inFrame.size || !keep.length)) return clean(cut.composition);
  return keep.join('; ');
}
const PEOPLE_WORDS = /\b(?:couple|people|family|crowd|man|woman|men|women|boys?|girls?|kids?|children|he|she|they|them|him|his|her|their|everyone|somebody|someone)\b/i;

/**
 * Gate end-hold-match: what the final hold shows must be what the next clip opens on (endState, copied by the position lock).
 *   - a person the held composition shows (a clause subject, not "off frame") is in the final cut;
 *   - endState places that person;
 *   - a person both texts turn toward somebody faces the same person in both.
 */
export function endHoldIssues(seg) {
  const cuts = seg?.cuts ?? [];
  const last = cuts[cuts.length - 1];
  if (!last || last.endHold == null) return [];
  const held = clean(last.endHold?.state);
  if (!held) return [];
  const id = `${seg?.id ?? seg?.seedId}`;
  const inFrame = new Set((last.characters ?? []).map((x) => `@${x}`));
  const endClauses = personClausesOf(seg?.endState);
  const endBy = new Map();
  for (const c of endClauses) { const who = subjectOf(c); if (who && !endBy.has(who)) endBy.set(who, c); }
  const issues = [];
  for (const c of personClausesOf(held)) {
    if (OFF_FRAME.test(c) && clean(c).search(CHAR_TAG_RE) !== 0) continue;
    const who = subjectOf(c);
    if (!who || clean(c).indexOf(who) !== 0) continue;
    if (!inFrame.has(who)) { issues.push(`${id}: the held composition shows ${who}, who is not in the final cut (list them in that cut, or hold only the people it shows)`); continue; }
    if (!charTags(seg?.endState).includes(who)) { issues.push(`${id}: the held composition shows ${who}, but endState (what the next segment opens on) does not name them`); continue; }
    const a = facingOf(c);
    const b = endBy.has(who) ? facingOf(endBy.get(who)) : null;
    if (a && b && a !== b) issues.push(`${id}: the held composition turns ${who} toward ${a}, endState toward ${b}: the next segment would open on a different image`);
  }
  return issues;
}

/** tags of a text (any kind), for callers that check references */
export const tagsOf = (s) => new Set(String(s ?? '').match(TAG_RE) ?? []);
export { charTags };
