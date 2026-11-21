// Body continuity (omni-prompt/4): wounds, stains, bandages and marks the SOURCE gives a character, with the exact span of the story they cover.
// Why: render of KB Hà Tập 3 — Dominic's bandage changed place, appeared and disappeared from scene to scene. The reference image carries one
// outfit for a whole scene, but a bandage is put on in the middle of a scene and is hidden under the next outfit, so neither the image nor
// the free plan text could hold it. The state now comes from one quote-verified file (source/body-states.json, loaded by tools/build-input.mjs
// into input.bodyStates) and is printed the same way in every segment it covers; the gate refuses plan text that contradicts it.
// An input without input.bodyStates compiles and is gated exactly as before.

export const BODY_VISIBILITY = ['visible', 'faint', 'hidden'];

export const BODY_STATE_RULE =
  'BODY CONTINUITY LOCK: every wound, stain, bandage and mark written under Body continuity in SCENE STATE stays on the same person, on the same side and the same place of the body in every shot and after every cut, and is exactly as visible as written there; a mark written as hidden under the clothing is never shown. Never move it, mirror it to the other side, add a mark that is not written or leave out one that is.';

/** The run carries body states (source/body-states.json). */
export const bodyStatesOn = (input) => Array.isArray(input?.bodyStates) && input.bodyStates.length > 0;

const sceneOrder = (input) => new Map((input?.scenes ?? []).map((s, k) => [s.id, k]));
const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]);

/** First and last [sceneIndex, beat] a segment covers, or null. */
function segmentSpan(input, seg) {
  const k = sceneOrder(input).get(seg?.scene);
  const ranges = (seg?.cuts ?? []).map((c) => c?.beats).filter((r) => Array.isArray(r) && Number.isInteger(r[0]));
  if (k == null || !ranges.length) return null;
  return [[k, Math.min(...ranges.map((r) => r[0]))], [k, Math.max(...ranges.map((r) => r[1]))]];
}

/** Characters listed on screen in any cut of the segment. */
const onScreen = (seg) => [...new Set((seg?.cuts ?? []).flatMap((c) => c?.characters ?? []))];

/**
 * The body states that apply to a segment: { who, states: [entry…] } for every on-screen character whose state span overlaps the
 * segment's beats, states in story order (two when the state changes inside the segment).
 */
export function bodyStatesOf(input, seg) {
  if (!bodyStatesOn(input)) return [];
  const span = segmentSpan(input, seg);
  if (!span) return [];
  const order = sceneOrder(input);
  const out = [];
  for (const who of onScreen(seg)) {
    const states = input.bodyStates
      .filter((e) => e.who === who)
      .map((e) => ({ e, a: [order.get(e.from.scene), e.from.beat], b: [order.get(e.to.scene), e.to.beat] }))
      .filter(({ a, b }) => before(a, span[1]) && before(span[0], b))
      .sort((x, y) => (before(x.a, y.a) ? -1 : 1))
      .map(({ e }) => e);
    if (states.length) out.push({ who, states });
  }
  return out;
}

const visibilityWords = (e) => (e.visibility === 'hidden' ? ' (hidden under the clothing, not visible)' : e.visibility === 'faint' ? ' (only faintly visible)' : '');

/** The SCENE STATE line of one character: one state, or the state before and after the change shown in the TIMELINE. */
export function bodyStateLine(tag, states) {
  const s = states.map((e) => `${String(e.state).replace(/[.;]+$/, '')}${visibilityWords(e)}`);
  return s.length === 1
    ? `Body continuity: ${tag}: ${s[0]}.`
    : `Body continuity: ${tag}: ${s[0]}; from the moment the TIMELINE shows the change: ${s.slice(1).join('; then ')}.`;
}

/* ---------------- gate: plan text against the body states ---------------- */

const BODY_SIDE_RE = /(?:\b(?:his|her|their)|['’]s)\s+(left|right)\s+(?:shoulder|side|arm|ribs|hip|leg|foot|heel|hand|wrist|temple|cheek|brow)\b/i;
const HIDDEN_RE = /\b(?:under|beneath|hidden|not visible|unseen|covered by)\b/i;
const clauses = (text) => String(text ?? '').split(/(?<=[.;!?])\s+|;\s*/).map((x) => x.trim()).filter(Boolean);
const mentions = (clause, who) => new RegExp(`@${who}(?:-[A-Z0-9-]+)?(?![A-Z0-9-])`).test(clause);
const otherTag = (clause, who) => [...clause.matchAll(/@CHAR-[A-Z0-9-]+/g)].some((m) => !m[0].startsWith(`@${who}`));

/**
 * Plan text that contradicts the body states. For each on-screen character the film gives body states to, every clause that concerns them
 * (names their tag, or is in a cut where they are the only person listed and names nobody else) and uses one of their state words must
 *   - fall in a segment covered by one of their states (a bandage the source does not give at this point of the story is refused),
 *   - not show a mark the state keeps hidden under the clothing,
 *   - name only the side the state is on.
 */
export function bodyStateIssues(input, seg, sid = seg?.id) {
  if (!bodyStatesOn(input)) return [];
  const bad = [];
  const applied = new Map(bodyStatesOf(input, seg).map((x) => [x.who, x.states]));
  const people = onScreen(seg).filter((who) => input.bodyStates.some((e) => e.who === who));
  const texts = [
    ...['blocking', 'startState', 'endState', 'intent', 'appearanceChange'].map((k) => ({ where: k, text: seg?.[k], only: null })),
    ...(seg?.cuts ?? []).flatMap((c, i) => [
      ...['cameraPosition', 'composition', 'action', 'focus', 'eyeline'].map((k) => ({ where: `#${i + 1} ${k}`, text: c?.[k], only: (c?.characters ?? []).length === 1 ? c.characters[0] : null })),
      ...(c?.performance ?? []).flatMap((p) => ['stimulus', 'reaction', 'shift', 'response'].map((k) => ({ where: `#${i + 1} performance`, text: p?.[k], only: p?.who ?? null }))),
      { where: `#${i + 1} endHold`, text: c?.endHold?.state, only: null },
    ]),
  ];
  const genderOf = (who) => String((input.characters ?? []).find((c) => c.id === who)?.profile?.fields?.gender ?? '').toLowerCase();
  for (const who of people) {
    const g = genderOf(who);
    const otherPerson = g.startsWith('m') ? /\b(?:her|hers|she)\b/i : g.startsWith('f') ? /\b(?:his|him|he)\b/i : /(?!)/; // "her heel" in his performance entry is somebody else's
    const all = input.bodyStates.filter((e) => e.who === who);
    const words = new RegExp(all.map((e) => e.words).filter(Boolean).join('|') || '(?!)', 'i');
    const here = applied.get(who) ?? [];
    const sides = new Set(here.map((e) => e.side).filter(Boolean));
    for (const t of texts) {
      for (const cl of clauses(t.text)) {
        if (!(mentions(cl, who) || (t.only === who && !otherTag(cl, who) && !otherPerson.test(cl)))) continue;
        const w = cl.match(words);
        if (!w) continue;
        const quote = cl.length > 90 ? `${cl.slice(0, 87)}…` : cl;
        if (!here.length) { bad.push(`${sid} ${t.where}: "${quote}" gives ${who} a ${w[0]} where the source gives no body state (source/body-states.json)`); continue; }
        if (here.every((e) => e.visibility === 'hidden') && !HIDDEN_RE.test(cl)) bad.push(`${sid} ${t.where}: "${quote}" shows ${who}'s ${w[0]}, but here it is hidden under the clothing (body state ${here.map((e) => e.id).join(', ')})`);
        const side = cl.match(BODY_SIDE_RE)?.[1]?.toLowerCase(); // "his left shoulder", "@X's right side" — not "at the right side of the car"
        if (side && sides.size && !sides.has(side)) bad.push(`${sid} ${t.where}: "${quote}" puts ${who}'s ${w[0]} on the ${side}, the body state is on the ${[...sides].join('/')}`);
      }
    }
  }
  return bad;
}

/** Structural check of input.bodyStates (input-integrity). */
export function checkBodyStates(input) {
  if (input?.bodyStates == null) return [];
  const bad = [];
  if (!Array.isArray(input.bodyStates)) return ['bodyStates must be a list'];
  const order = sceneOrder(input);
  const chars = new Set((input.characters ?? []).map((c) => c.id));
  for (const e of input.bodyStates) {
    const tag = `bodyStates ${e?.id ?? '?'}`;
    if (!chars.has(e?.who)) bad.push(`${tag}: unknown character ${e?.who}`);
    if (!BODY_VISIBILITY.includes(e?.visibility)) bad.push(`${tag}: visibility must be one of ${BODY_VISIBILITY.join('/')}`);
    if (!String(e?.state ?? '').trim()) bad.push(`${tag}: no state`);
    if (e?.side != null && !['left', 'right'].includes(e.side)) bad.push(`${tag}: side must be left or right`);
    const a = order.get(e?.from?.scene);
    const b = order.get(e?.to?.scene);
    if (a == null || b == null || !Number.isInteger(e.from.beat) || !Number.isInteger(e.to.beat) || !before([a, e.from.beat], [b, e.to.beat])) bad.push(`${tag}: span ${e?.from?.scene}#${e?.from?.beat} … ${e?.to?.scene}#${e?.to?.beat} is not a range of the input`);
    try { new RegExp(e?.words ?? ''); } catch { bad.push(`${tag}: words is not a valid pattern`); }
  }
  return bad;
}
