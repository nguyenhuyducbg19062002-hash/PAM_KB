// View geometry (omni-prompt/4, pinned by input.viewGeometry from source/view-geometry.json).
// Why: renders of "The Dishwasher with the Million-Dollar Taste", prompt 7 (E01-07). Cut 1 shows the pass from the dining-room side: Miles stands on the kitchen
// side, looking out through the pass window at Graham. Cut 2 was written as a close-up of Miles with the glowing dining room "behind him", the camera "on the
// kitchen side" and Dane "out of the frame to the right". The model drew what the words said: Miles with his back to the dining room, outside the kitchen.
// Two facts were wrong in the words, and no rule looked at either:
//   1. BEHIND. A face shot shows, behind a person, the side they are NOT looking at. Miles looks at Graham, who is on the dining-room side, so what lies behind
//      his face is the kitchen (his own side), never the dining room.
//   2. REVERSE. When the camera crosses a divider (the pass, a counter, a door) between two cuts, left and right swap. Cut 1 had Dane on the right of the frame;
//      cut 2, shot from the other side, still had him on the right.
// The checks read only what the plan states in the words it already has to write (blocking / startState / endState for who is on which side of what, the
// cameraPosition for which side the camera is on, composition / focus / eyeline for the picture). They stay silent whenever a fact is missing or two readings are
// possible: a false alarm would send an author away from a correct cut. The author's rule (references/performance.md, "Sides, behind and reverse") is wider than
// the checks. An input without the pin is gated as before.

export const viewGeometryOn = (input) => Number(input?.viewGeometry) >= 1;

const norm = (s) => String(s ?? '').toLowerCase().replace(/[-‐-―]/g, ' ').replace(/\s+/g, ' ').trim();
const TAG = /@CHAR-[A-Z0-9][A-Z0-9-]*/g;
const tagsIn = (s) => String(s ?? '').match(TAG) ?? [];
/** the character an @tag stands for, outfit suffix aside is NOT removed: the same plan uses one tag per person in one segment */
const clausesOf = (s) => String(s ?? '').split(/[;.]|,(?!\d)|\s+and\s+(?=@)/).map((c) => c.trim()).filter(Boolean);

// "on the kitchen side of the pass", "from the dining-room side of the pass", "on the kitchen side" (the divider may be left out for a person)
const SIDE_RE = /\b(?:on|from|at|in) the ([a-z][a-z -]{1,30}?) side(?: of (?:the )?([a-z][a-z -]{1,30}?)(?=[ ,;.]|$))?/i;
const NOT_A_ZONE = /^(?:left|right|far|near|other|same|opposite|back|front|top|bottom|upper|lower|camera|lens)(?: hand)?$/;
const NOT_A_DIVIDER = /^(?:frame|screen|picture|shot|image)$/;
export const sideOf = (text) => {
  const m = SIDE_RE.exec(String(text ?? ''));
  if (!m) return null;
  const zone = norm(m[1]);
  const divider = norm(m[2] ?? '');
  if (NOT_A_ZONE.test(zone) || NOT_A_DIVIDER.test(divider)) return null;
  return { zone, divider };
};

/** tag → the side (zone) it stands on, from the sentences that say it; a tag that is given two different zones is left out (it moves) */
export function zonesOfPeople(texts) {
  const seen = new Map();
  for (const text of texts) {
    for (const piece of clausesOf(text)) {
      const side = sideOf(piece);
      const first = tagsIn(piece)[0];
      if (!side || !first) continue;
      if (!seen.has(first)) seen.set(first, new Set());
      seen.get(first).add(side.zone);
    }
  }
  const out = new Map();
  for (const [t, zs] of seen) if (zs.size === 1) out.set(t, [...zs][0]);
  return out;
}

/** looker tag → the tags it looks at, from the eyeline field ("@A looks at @B; @B looks at @A") */
export function gazeTargets(eyeline) {
  const out = new Map();
  for (const piece of String(eyeline ?? '').split(/;/)) {
    const ts = tagsIn(piece);
    if (ts.length < 2 || !/\b(?:looks?|eyes?|gaze|stares?|watch(?:es)?)\b/i.test(piece)) continue;
    out.set(ts[0], [...(out.get(ts[0]) ?? []), ...ts.slice(1)]);
  }
  return out;
}

/** the one person whose face / head / eyes the cut shows, or null (none or several: no check) */
export function faceSubject(cut) {
  const text = `${cut?.composition ?? ''}. ${cut?.focus ?? ''}`;
  const found = new Set();
  for (const m of text.matchAll(/(@CHAR-[A-Z0-9][A-Z0-9-]*)(?:'s)? (?:face|head|eyes|profile)/g)) found.add(m[1]);
  const on = /\bon (@CHAR-[A-Z0-9][A-Z0-9-]*)\b/.exec(String(cut?.focus ?? ''));
  if (on && /\bface\b/.test(norm(text))) found.add(on[1]);
  return found.size === 1 ? [...found][0] : null;
}

/** side of the frame a tag is put on by one clause, from its own words only (up to the next tag): "@A on the right of the frame", "@A out of the frame to the left" */
const frameSide = (clause, tag, next) => {
  const i = clause.indexOf(tag);
  if (i < 0) return null;
  const end = next > i ? next : clause.length;
  const rest = clause.slice(i + tag.length, end);
  const m = /\b(left|right)\b(?: side)? of the frame|\bframe (left|right)\b|\bto the (left|right)\b(?! of)|\bon the (left|right)\b(?! of)/i.exec(rest);
  const v = m?.slice(1).find(Boolean);
  return v ? v.toLowerCase() : null;
};
/** tag → 'left' | 'right' for one cut (a tag that gets both is left out) */
export function frameSides(cut) {
  const seen = new Map();
  for (const text of [cut?.cameraPosition, cut?.composition]) {
    for (const clause of clausesOf(text)) {
      const ts = tagsIn(clause);
      ts.forEach((t, k) => {
        const s = frameSide(clause, t, k + 1 < ts.length ? clause.indexOf(ts[k + 1], clause.indexOf(t) + t.length) : -1);
        if (s) seen.set(t, new Set([...(seen.get(t) ?? []), s]));
      });
    }
  }
  const out = new Map();
  for (const [t, ss] of seen) if (ss.size === 1) out.set(t, [...ss][0]);
  return out;
}

/** the zone a clause names as "behind" or "beyond" the subject ("the dining room … blurred beyond the window behind him"), when exactly one known zone is named */
function zoneBehind(text, zones, subject) {
  const hits = new Set();
  for (const clause of clausesOf(text)) {
    const n = norm(clause);
    if (!/\b(?:behind|beyond)\b/.test(n)) continue;
    if (!(/\b(?:him|her|them)\b/.test(n) || n.includes(norm(subject)))) continue;
    for (const z of zones) if (n.includes(z)) hits.add(z);
  }
  return hits.size === 1 ? [...hits][0] : null;
}

/**
 * The geometry problems of one segment: [{ cut: 1-based, msg }]. `seg` is a plan segment: blocking, startState, endState, cuts[].
 *  - behind: a close shot of a person's face puts, behind them, the zone they are looking into (the zone of the person they look at)
 *  - reverse: between two consecutive cuts the camera is on opposite sides of the same divider, yet a character keeps the same side of the frame
 */
export function viewGeometryIssues(seg) {
  const out = [];
  const cuts = seg?.cuts ?? [];
  const people = zonesOfPeople([seg?.blocking, seg?.startState, seg?.endState]);
  const zones = new Set([...people.values()]);
  const cams = cuts.map((c) => sideOf(c?.cameraPosition));
  for (const c of cams) if (c) zones.add(c.zone);

  cuts.forEach((cut, i) => {
    const p = faceSubject(cut);
    if (!p || !people.has(p)) return;
    const behind = zoneBehind(`${cut.composition ?? ''}. ${cut.focus ?? ''}`, zones, p);
    if (!behind || behind === people.get(p)) return;
    const looksAt = (gazeTargets(cut.eyeline).get(p) ?? []).filter((q) => people.get(q) === behind);
    if (looksAt.length) {
      out.push({ cut: i + 1, msg: `the ${behind} is put behind ${p}'s face, but ${p} looks at ${looksAt.join(' / ')}, who is on the ${behind} side: a face shot shows, behind a person, the side they are NOT looking at (here the ${people.get(p)} side, their own). Put that behind them, or shoot over their shoulder` });
    }
  });

  for (let i = 1; i < cuts.length; i += 1) {
    const a = cams[i - 1];
    const b = cams[i];
    if (!a || !b || !a.divider || a.divider !== b.divider || a.zone === b.zone) continue;
    const before = frameSides(cuts[i - 1]);
    const now = frameSides(cuts[i]);
    for (const [t, side] of now) {
      if (before.get(t) === side) out.push({ cut: i + 1, msg: `the camera crossed the ${b.divider} (from the ${a.zone} side in #${i} to the ${b.zone} side here) but ${t} is still on the ${side} of the frame: a reverse angle swaps left and right, so write the sides again for this cut` });
    }
  }
  return out;
}

/**
 * NOT a gate (nothing is refused): the author's check loop prints these, like the camera-seat warning. Two rules of references/performance.md, "Sides, behind and reverse",
 * that code can see but cannot decide:
 *  - rule 4: "left" / "right" against a person in blocking / startState / endState ("one step to the right of @CHAR-X") has no owner and was read both ways;
 *  - rule 5: `blocking` and `startState` are both printed as the opening moment; a person named in `blocking` and not in `startState` (somebody who arrives) is in one
 *    description of the opening and absent from the other.
 * Returns ["<segment>: …"].
 */
export function viewGeometryWarnings(plan) {
  const out = [];
  for (const seg of plan?.segments ?? []) {
    const sid = seg?.id ?? seg?.seedId ?? '?';
    for (const f of ['blocking', 'startState', 'endState']) {
      const m = /\b(?:to the |on the )?(?:left|right)(?: hand)? of (?:the )?@CHAR-[A-Z0-9][A-Z0-9-]*/i.exec(String(seg?.[f] ?? ''));
      if (m) out.push(`${sid} ${f}: "${m[0]}" has no owner (left of whom, seen from where?): say "beside" / "next to" / a fixed object; left and right belong to the frame of a cut`);
    }
    const inStart = new Set(tagsIn(seg?.startState));
    const inBlocking = [...new Set(tagsIn(seg?.blocking))];
    if (inStart.size && inBlocking.length) {
      const only = inBlocking.filter((t) => !inStart.has(t));
      if (only.length) out.push(`${sid}: blocking names ${only.join(' ')}, startState does not: both describe the opening moment and both are printed; write them for the same moment (somebody who arrives is in neither, the first cut's action brings them in)`);
    }
  }
  return out;
}
