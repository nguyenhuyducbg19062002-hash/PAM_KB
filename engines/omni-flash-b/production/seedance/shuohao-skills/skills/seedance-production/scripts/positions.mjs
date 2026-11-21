// Position and facing lock (omni-prompt/4, pinned by input.positionFacing from source/position-facing.json).
// Why: renders of KB Hà Tập 3 — people changed place and turned the other way between shots and between videos. The opening / closing state
// prose says it, but in long sentences the model reads loosely. The plan now also gives a short structured lock per segment:
//   positions: { start: [{ who: 'CHAR-X', at: 'beside the desk', facing: '@CHAR-Y' }], end: [...] }
// `at` is a place in the room (a fixed object or area, never a side of the frame); `facing` is a person, an object or a part of the room.
// The code fills what an author must not guess: a segment that continues the one before it starts where that one ended (for everyone in
// both), and `end` defaults to `start`. The prompt prints one short line; the gate checks that every on-screen person has a place and a
// facing, that a change between start and end is an action written in the TIMELINE, and that a wide shot shows everyone placed in it.
// An input without the pin compiles and is gated as before.

import { openingOf } from './planner.mjs';

export const positionFacingOn = (input) => Number(input?.positionFacing) >= 1;

export const POSITION_RULE =
  'POSITION LOCK: everyone stays at the place and faces the way the Positions line says, in every shot and across every cut, until an action in the TIMELINE moves or turns them.';

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().replace(/[.;,]+$/, '');
const words = (s) => clean(s).split(' ').filter(Boolean).length;
const onScreen = (seg) => [...new Set((seg?.cuts ?? []).flatMap((c) => c?.characters ?? []))];
const same = (a, b) => clean(a?.at).toLowerCase() === clean(b?.at).toLowerCase() && clean(a?.facing).toLowerCase() === clean(b?.facing).toLowerCase();
const GONE = /\b(?:out of the (?:room|frame|house|building|car)|off screen|gone|has left)\b/i;
const MOVE = /\b(?:walks?|steps?|crosses|turns?|turning|moves?|sits?|sitting|sinks?|stands? up|rises?|gets? (?:up|in|out|into|out of)|kneels?|crouches?|goes|comes?|leans?|backs?|paces?|follows?|leads?|climbs?|runs?|hurries|strides?|approaches|retreats?|spins?|swivels?|lowers? (?:himself|herself)|lies? (?:down|back)|slides? (?:in|over|across)|enters?|leaves?|exits?|drives?|rolls?)\b/i;

/**
 * Resolve every segment's positions in story order: a continuing segment starts where the previous segment of the same scene ended (for every
 * character on screen in both); an author's start is kept for anyone new on screen; end defaults to start. Returns a new plan; adds
 * `positionsReport` entries for starts the code replaced.
 */
export function resolvePositions(input, plan) {
  if (!positionFacingOn(input)) return { plan, report: [] };
  const report = [];
  let prev = null;
  const segments = (plan?.segments ?? []).map((seg) => {
    const p = seg?.positions ?? {};
    const vis = onScreen(seg);
    const authorStart = new Map((p.start ?? []).map((e) => [e.who, e]));
    const carried = new Map();
    if (prev && prev.scene === seg.scene && openingOf(input, seg) === null) {
      for (const e of prev.positions?.end ?? []) if (vis.includes(e.who) && !GONE.test(e.at)) carried.set(e.who, e);
    }
    const start = vis.map((who) => {
      const c = carried.get(who);
      const a = authorStart.get(who);
      if (c && a && !same(a, c)) report.push({ segment: seg.id, who, author: a, carried: c });
      return c ? { who, at: clean(c.at), facing: clean(c.facing) } : a ? { who, at: clean(a.at), facing: clean(a.facing) } : null;
    }).filter(Boolean);
    const authorEnd = new Map((p.end ?? []).map((e) => [e.who, e]));
    const end = start.map((s) => { const e = authorEnd.get(s.who); return e ? { who: s.who, at: clean(e.at), facing: clean(e.facing) } : s; });
    for (const [who, e] of authorEnd) if (!end.some((x) => x.who === who)) end.push({ who, at: clean(e.at), facing: clean(e.facing) }); // someone who arrives during the segment
    prev = { ...seg, positions: { start, end } }; // the raw text is what the next segment carries: a tag stays a tag where that person is on screen again
    const sub = (list) => list.map((e) => ({ ...e, at: offFrame(input, vis, e.at), facing: offFrame(input, vis, e.facing) }));
    return { ...seg, positions: { start: sub(start), end: sub(end) } };
  });
  return { plan: { ...plan, segments }, report };
}

/**
 * A person who is not on screen in a segment has no reference attached there, so no tag may name them (a tag of a person who is not in the picture
 * is how a face gets drawn onto somebody else). Their tag in a position text becomes the plain role the film gives them in input.positionNames
 * ({ "CHAR-ELENA": "the painter", … }, source/position-facing.json); a person with no name stays a tag and the gate refuses it.
 */
const offFrame = (input, vis, text) => String(text ?? '').replace(/@(CHAR-[A-Z0-9-]+)/g, (m, id) => (vis.some((v) => id === v || id.startsWith(`${v}-`)) ? m : (input?.positionNames?.[id] ?? m)));

/** positions as written or resolved: start and end are always lists (an unresolved plan: end = start) */
const normalized = (seg) => { const p = seg?.positions ?? {}; const start = p.start ?? []; return { start, end: p.end ?? start }; };

const entryText = (tagOf, e) => `${tagOf(e.who)} ${e.at}, facing ${e.facing}`;

/** The SCENE STATE lines: positions at the start, and at the end only when someone moved or turned. */
export function positionLines(seg, tagOf) {
  const p = normalized(seg);
  if (!p.start.length && !p.end.length) return [];
  const lines = [`Positions: ${p.start.map((e) => entryText(tagOf, e)).join('; ')}.`];
  const moved = (p.end ?? []).filter((e) => { const s = p.start.find((x) => x.who === e.who); return !s || !same(s, e); });
  if (moved.length) lines.push(`Positions at the end: ${moved.map((e) => entryText(tagOf, e)).join('; ')}.`);
  return lines;
}

/** Gate messages for one resolved segment (without the segment id). */
export function positionIssues(input, seg) {
  if (!positionFacingOn(input)) return [];
  const out = [];
  const p = normalized(seg);
  const vis = onScreen(seg);
  for (const who of vis) if (!p.start.some((e) => e.who === who)) out.push(`${who} is on screen but has no start position (positions.start: { who, at, facing })`);
  for (const e of [...p.start, ...p.end]) {
    if (!clean(e.at) || !clean(e.facing)) out.push(`${e.who}: a position needs both "at" and "facing"`);
    if (words(e.at) > 14) out.push(`${e.who}: "at" is ${words(e.at)} words — keep it short (a place in the room, ≤ 14 words)`);
    if (words(e.facing) > 8) out.push(`${e.who}: "facing" is ${words(e.facing)} words — keep it short (≤ 8 words)`);
    // a person who is not on screen in this segment has no reference attached: name them by what they are ("the man at the desk"), never by tag
    for (const t of `${e.at} ${e.facing}`.match(/@CHAR-[A-Z0-9-]+/g) ?? []) {
      const id = t.slice(1);
      if (!vis.some((v) => id === v || id.startsWith(`${v}-`))) out.push(`${e.who}: "${clean(e.at)} / ${clean(e.facing)}" names ${t}, who is not on screen in this segment (no reference attached) — say who they are by role or place ("the man at the desk"), not by tag`);
    }
    if (/\b(?:left|right) (?:of|side of) (?:the )?frame\b|\bframe (?:left|right)\b/i.test(e.at)) out.push(`${e.who}: "at" names a side of the frame ("${clean(e.at)}") — name a place in the room; the frame changes with every shot`);
  }
  const actions = (seg?.cuts ?? []).map((c) => String(c?.action ?? '')).join(' ');
  for (const e of p.end) {
    const s = p.start.find((x) => x.who === e.who);
    if (!s || same(s, e)) continue;
    const mention = actions.split(/(?<=[.;!?])\s+/).some((cl) => new RegExp(`@${e.who}(?:-[A-Z0-9-]+)?(?![A-Z0-9-])`).test(cl) && MOVE.test(cl));
    if (!mention) out.push(`${e.who} ends somewhere else or facing another way than at the start, but no TIMELINE action moves or turns them`);
  }
  // a wide shot shows everyone placed in the room at that moment (unless the cut says they are out of the frame)
  (seg?.cuts ?? []).forEach((c, i) => {
    if (!['wide', 'extreme-wide'].includes(c?.size)) return;
    const text = ['cameraPosition', 'composition', 'action', 'focus'].map((k) => String(c?.[k] ?? '')).join(' ');
    for (const e of p.start) {
      if (GONE.test(e.at) || (c.characters ?? []).includes(e.who)) continue;
      if (i > 0 && p.end.some((x) => x.who === e.who && GONE.test(x.at))) continue;
      if (new RegExp(`@${e.who}(?:-[A-Z0-9-]+)?[^.;]{0,40}\\b(?:off frame|out of (?:the )?frame)`).test(text)) continue;
      out.push(`#${i + 1}: a ${c.size} shot of the place leaves out ${e.who}, who is placed there (${e.at}) — list them in the cut, or say they are out of the frame`);
    }
  });
  return out;
}
