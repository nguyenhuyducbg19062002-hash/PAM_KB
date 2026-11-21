// Script lettering: the words a script ACTION beat puts on an object or a screen (a sign, banner, marquee, plaque, caption, label, wristband, deed ...), and
// the words a beat reports verbatim from a recording or a speaker system. Pure functions, no I/O, nothing script-specific.
//
// Why: a prompt may show lettering only as the script gives it, but lettering often carries a character's name or a phrase from a character profile
// ("CONGRATULATIONS <NAME>", "<ALIAS>. <HOSPITAL>. <YEAR>"), and the no-names / identity-profile-leak gates refuse both outside dialogue. Lettering that is
// verbatim in an action beat the segment covers is exempt from those two gates, exactly as dialogue is. Everything else keeps its gate.
//
// The exempt strings are never taken from the plan: they are derived from the covered beats, and a prompt string is exempt only where it matches
// the beat's lettering (case-insensitive, quotes and punctuation between words ignored). A name the author invented is still refused.

import { claimedBeats, indexInput } from './planner.mjs';

/** The scene a cut belongs to (a cut may carry its own scene; Omni segments have one scene). */
const cutScene = (seg, cut) => cut?.scene ?? seg?.scene;

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const norm = (s) => String(s ?? '').replace(/[‘’‛]/g, "'").replace(/[“”„]/g, '"');
const WORD = /[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu;
const wordsOf = (s) => norm(s).toLowerCase().match(WORD) ?? [];
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Words that introduce lettering ON an object or a screen. */
const TEXT_INTRO = /\b(?:reads?|labell?ed|labell?ing|label|stamped|stamp|engraved|printed|written|lettered|lettering|inscribed|inscription|embossed|spelled|marked|titled|caption|captions|banner|marquee|plaque|nameplate|signs?|signage|wristband|bracelet|badge|deed|screen|displays?|shows?|words?)\b/i;
/** For an ALL-CAPS run the introducer must be a word that names lettering itself: a prop's capitals after "screen" / "shows" ("shows the AUDIT FOLDER") are not lettering. */
const CAPS_INTRO = new RegExp(TEXT_INTRO.source.replace('|screen|displays?|shows?', ''), 'i');
/** Words that introduce speech the beat reports verbatim from a recording or a speaker system (no one on screen speaks it). */
const HEARD_INTRO = /\b(?:voice|voices|recording|recordings|recorded|voicemail|announcement|announcer|broadcast|intercom|loudspeaker|tape|playback)\b/i;
/** Introducers that, before a colon, make the mixed-case text after it lettering (a message on a phone, a note, a caption). The bare word "words" (lips shape two words:) is not one. */
const COLON_INTRO = new RegExp(`${TEXT_INTRO.source.replace('|words?', '')}|\\b(?:messages?|notifications?|notes?|letters?|emails?|memo|chat)\\b`, 'i');
const SCREENISH = /\b(?:screen|phone|display|tablet|monitor|caption|sign|label|page|card)\b/i;

/** One token of an ALL-CAPS run: upper-case letters / digits, with the punctuation of lettering. */
const capsToken = (tok) => {
  const core = tok.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  return core.length > 0 && /[\p{Lu}\p{N}]/u.test(core) && core === core.toUpperCase() && /^[\p{L}\p{N}'’&.\-/]+$/u.test(core);
};
const longToken = (tok) => (tok.match(/[\p{L}\p{N}]/gu) ?? []).length >= 2;
/** The Writer's own shot call (WIDE SHOT -, CLOSE-UP -, INSERT -) is direction, not lettering. */
const SHOT_CALL = /\b(?:SHOT|CLOSE-?UP|CUT TO|ANGLE|POV|INSERT|FLASHBACK)\b/;

/**
 * Lettering spans of one action beat: [{ text, kind: 'text' | 'heard' }]. Three shapes, always after an introducing word of the beat:
 *   1. a quoted string                  (a card that says "…")
 *   2. an ALL-CAPS run of tokens        (the marquee reads FOUNDERS' DAY.  the word FAMILY  one word written across it: SISSY.)
 *   3. mixed-case text after a colon    (One line reads: …   A caption appears on the screen: …   a voice … rolls through the room: …)
 * A mixed-case string with no colon and no quote is never lettering ("she reads the letter" is not a span).
 */
export function letteringSpans(beatText) {
  const text = clean(norm(beatText));
  if (!text) return [];
  const out = [];
  const add = (span, kind) => { const t = clean(span); if (t && wordsOf(t).length) out.push({ text: t, kind }); };

  /* (3) colon: the introducer sits in the 60 characters before the colon, with no sentence end between */
  const colonAt = [...text.matchAll(/:\s+/g)];
  for (const m of colonAt) {
    const head = text.slice(Math.max(0, m.index - 60), m.index);
    const clause = head.split(/[.!?]\s+/).pop();
    const kind = HEARD_INTRO.test(clause) && !SCREENISH.test(clause) ? 'heard' : COLON_INTRO.test(clause) ? 'text' : HEARD_INTRO.test(clause) ? 'heard' : null;
    if (!kind) continue;
    const rest = text.slice(m.index + m[0].length);
    const first = rest.split(' ')[0];
    if (!capsToken(first)) add(rest, kind); // an ALL-CAPS opening is read as a caps run below; mixed case runs to the end of the beat
  }

  /* (1) quotes after an introducer */
  for (const m of text.matchAll(/"([^"]{1,300})"/g)) {
    const before = text.slice(Math.max(0, m.index - 60), m.index).split(/[.!?]\s+/).pop();
    const kind = HEARD_INTRO.test(before) && !SCREENISH.test(before) ? 'heard' : COLON_INTRO.test(before) ? 'text' : HEARD_INTRO.test(before) ? 'heard' : null;
    if (kind) add(m[1], kind);
  }

  /* (2) ALL-CAPS runs */
  const tokens = text.split(' ');
  let i = 0;
  let seen = 0; // characters of `text` before tokens[i]
  const starts = tokens.map((t, k) => { const s = seen; seen += t.length + 1; return s; });
  while (i < tokens.length) {
    if (!capsToken(tokens[i])) { i++; continue; }
    let j = i;
    while (j + 1 < tokens.length && capsToken(tokens[j + 1])) j++;
    const run = tokens.slice(i, j + 1);
    const before = text.slice(0, starts[i]);
    const sentenceBefore = before.split(/[.!?]\s+/).pop();
    const hasLong = run.some(longToken) && !(run.length <= 4 && SHOT_CALL.test(run.join(' ')));
    // a run is lettering when an introducer stands before it in its own sentence (a lone ALL-CAPS word with none before it, "OLIVIA enters" or "the AUDIT FOLDER", is a cue or a prop, not lettering)
    if (hasLong && CAPS_INTRO.test(sentenceBefore)) add(run.join(' '), 'text');
    i = j + 1;
  }

  // the longest span wins when one contains another
  const uniq = [];
  for (const s of out.sort((a, b) => b.text.length - a.text.length)) if (!uniq.some((u) => u.text.toLowerCase().includes(s.text.toLowerCase()))) uniq.push(s);
  return uniq;
}

/** Pin source/lettering-intro.json { "letteringIntro": 1 }; the template pins it. An input without it reads each beat on its own, as before. */
export const letteringIntroOn = (input) => Number(input?.letteringIntro) >= 1;

/**
 * The lettering of a beat that holds nothing else, introduced by the beat right before it (`A folder appears, labeled:` then `AURORA — CLAIRE BENNETT — 2021`).
 * The earlier beat must end on a colon after a word that names lettering. This beat must be only the words: one quoted string, all capitals, or title case
 * (every word of four letters or more capitalised). A plain sentence ("She reads it twice.") is prose and is not lettering, so a name in it stays refused.
 * Returns the text, or null. Only the next beat: lettering that runs over further beats is not read.
 */
export function introducedLettering(prevText, beatText) {
  const prev = clean(norm(prevText));
  if (!prev.endsWith(':')) return null;
  const clause = prev.slice(Math.max(0, prev.length - 61), -1).split(/[.!?]\s+/).pop();
  if (HEARD_INTRO.test(clause) && !SCREENISH.test(clause)) return null;
  if (!COLON_INTRO.test(clause) && !/\breading\b/i.test(clause)) return null;
  const text = clean(norm(beatText));
  const quoted = text.match(/^"([^"]+)"[.!?]?$/);
  if (quoted) return quoted[1];
  const tokens = text.split(' ').filter((t) => /[\p{L}\p{N}]/u.test(t));
  if (!tokens.length) return null;
  const core = (t) => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  const titleCase = tokens.every((t) => (core(t).match(/\p{L}/gu) ?? []).length < 4 || /^[\p{Lu}\p{N}]/u.test(core(t)));
  return tokens.every(capsToken) || titleCase ? text : null;
}

/** Lettering of the action beats a segment covers: [{ text, kind, beat, scene }] in script order. */
export function segmentLettering(input, seg) {
  if (!seg || !Array.isArray(seg.cuts)) return [];
  const ix = indexInput(input);
  const seen = new Set();
  const out = [];
  for (const cut of seg.cuts) {
    const scene = ix.scenes.get(cutScene(seg, cut));
    for (const b of claimedBeats(scene, cut) ?? []) {
      if (b.kind !== 'action') continue;
      const key = `${scene.id}#${b.n}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const spans = letteringSpans(b.text);
      const before = letteringIntroOn(input) && !spans.length ? scene.beats[b.n - 2] : null;
      const introduced = before?.kind === 'action' ? introducedLettering(before.text, b.text) : null;
      if (introduced) spans.push({ text: introduced, kind: 'text' });
      for (const s of spans) out.push({ ...s, beat: b.n, scene: scene.id });
    }
  }
  return out;
}

/** True when a segment's covered beats carry lettering that sits on an object or screen (the "no on-screen text" constraint is then reworded). */
export const hasScriptLettering = (input, seg) => segmentLettering(input, seg).some((s) => s.kind === 'text');

/** The windows of a span that a prompt may carry: any run of consecutive sentence-chunks (a chunk is never cut at a comma). */
function windowsOf(spanText) {
  const chunks = norm(spanText).split(/(?<=[.!?])\s+/).map((c) => ({ tokens: c.match(WORD) ?? [], upper: c === c.toUpperCase() && c !== c.toLowerCase() })).filter((c) => c.tokens.length);
  const wins = [];
  for (let a = 0; a < chunks.length; a++) {
    for (let b = a; b < chunks.length; b++) {
      const part = chunks.slice(a, b + 1);
      wins.push({ tokens: part.flatMap((c) => c.tokens), upper: part.every((c) => c.upper) });
    }
  }
  return wins.filter((w) => w.tokens.join('').length >= 2);
}
// Lettering in capitals is reproduced in capitals (verbatim): an author's prose "Dana Reyes" is not the plate that reads DANA REYES. Mixed-case lettering matches regardless of case.
const winRe = (w) => new RegExp(`(?<![\p{L}\p{N}])${w.tokens.map((t) => esc(t).replace(/'/g, "['’]")).join('[^\p{L}\p{N}]+')}(?![\p{L}\p{N}])`, w.upper ? 'gu' : 'giu');

/**
 * The exact substrings of `text` that reproduce a lettering span of the segment (the whole span, or a run of whole sentence-chunks of it).
 * They are what the no-names / identity-profile-leak gates strip before checking. Longest windows are matched first.
 * @param spans [{ text }] from segmentLettering
 */
export function letteringIn(text, spans) {
  const src = String(text ?? '');
  if (!src || !spans?.length) return [];
  const key = (w) => `${w.upper ? 'U' : 'l'}:${w.tokens.join(' ')}`;
  const wins = [...new Map(spans.flatMap((s) => windowsOf(s.text)).map((w) => [key(w), w])).values()].sort((a, b) => b.tokens.join(' ').length - a.tokens.join(' ').length);
  let rest = src;
  const found = [];
  for (const w of wins) rest = rest.replace(winRe(w), (m) => { found.push(m); return ' '.repeat(m.length); });
  return [...new Set(found.map((m) => m.trim()).filter(Boolean))].sort((a, b) => b.length - a.length);
}
