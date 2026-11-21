// Splits one over-long spoken / voice beat into parts at phrase boundaries, so that no part needs more than the Omni content ceiling.
//
// A part is a beat of its own (own number, own cut run, own segment); `split: { source, part, of }` records where it came from.
// Joining the parts with single spaces gives back the source text exactly: nothing is paraphrased, dropped or repeated.
// Boundaries are chosen at sentence ends first, clause punctuation second; a plain word gap is so expensive that one more part
// is preferred over cutting a phrase in the middle (and a gap right after an article / preposition / conjunction costs even more).

import { r1 } from './planner.mjs';
import { paramsOf } from './protocol.mjs';

const EPS = 1e-9;
const WORD = /[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu;
const wc = (s) => (String(s).match(WORD) ?? []).length;
const FUNCTION_END = new Set('a an the to of in on at by for with from and but or nor so as if that than into onto over under about your my his her their our'.split(' '));
const SENTENCE_END = /[.!?…]["'”’)\]]*$/;
const CLAUSE_END = /[,;:—–]["'”’)\]]*$/;

const normalize = (text) => String(text).replace(/\s+/g, ' ').trim();

/** Cost of cutting the token list after token `i` (1-based count of tokens kept on the left). */
function boundaryCost(toks, i) {
  const left = toks[i - 1];
  const right = toks[i];
  if (SENTENCE_END.test(left)) return 0;
  if (CLAUSE_END.test(left) || /^[—–]$/.test(right)) return 4;
  const bare = left.toLowerCase().replace(/[^\p{L}\p{N}'’-]/gu, '');
  return FUNCTION_END.has(bare) ? 60 : 40;
}

/** Seconds a text of `words` words needs on screen (same formula as planner.beatSeconds for a spoken line). */
const secondsOf = (words, p) => r1(words / p.wordsPerSecond + p.dialoguePad);

/**
 * @returns {string[]} the parts (one entry when the text already fits). `limit` defaults to the Omni content ceiling.
 */
export function splitText(text, params = {}, limit) {
  const p = paramsOf({ params });
  const max = limit ?? p.maxContentSeconds;
  const clean = normalize(text);
  const toks = clean.split(' ');
  const n = toks.length;
  const prefix = [0];
  for (const t of toks) prefix.push(prefix[prefix.length - 1] + wc(t));
  const sec = (a, b) => secondsOf(prefix[b] - prefix[a], p);
  const total = sec(0, n);
  if (total <= max + EPS) return [clean];

  const k0 = Math.ceil(total / max - EPS);
  let best = null;
  for (let K = k0; K <= Math.min(n, k0 + 2); K += 1) {
    const target = total / K;
    // f[k][j]: cheapest way to cut the first j tokens into k parts, each within the limit
    const f = Array.from({ length: K + 1 }, () => Array(n + 1).fill(Infinity));
    const from = Array.from({ length: K + 1 }, () => Array(n + 1).fill(-1));
    f[0][0] = 0;
    for (let k = 1; k <= K; k += 1) {
      for (let j = k; j <= n; j += 1) {
        for (let i = k - 1; i < j; i += 1) {
          if (f[k - 1][i] === Infinity) continue;
          const d = sec(i, j);
          if (d > max + EPS) continue;
          const cost = f[k - 1][i] + (d - target) ** 2 + (i > 0 ? boundaryCost(toks, i) : 0);
          if (cost < f[k][j]) { f[k][j] = cost; from[k][j] = i; }
        }
      }
    }
    if (f[K][n] === Infinity) continue;
    if (best && f[K][n] >= best.cost) continue;
    const cuts = [];
    for (let k = K, j = n; k > 0; j = from[k][j], k -= 1) cuts.unshift([from[k][j], j]);
    best = { cost: f[K][n], parts: cuts.map(([a, b]) => toks.slice(a, b).join(' ')) };
  }
  if (best) return best.parts;
  throw new Error(`cannot split a ${total}s text into parts of at most ${max}s: "${clean.slice(0, 40)}…"`);
}

/**
 * Expand the over-long spoken / voice beats of a scene (structured-script beat shape: { speaker, line, … } | { voice, … } | { action }).
 * Every other beat passes through untouched. The adapter numbers the resulting beats 1..n.
 * @returns {{ beats: object[], splits: { source: number, parts: number }[] }}
 */
export function expandBeats(beats, params = {}) {
  const p = paramsOf({ params });
  const out = [];
  const splits = [];
  beats.forEach((b, i) => {
    const source = i + 1;
    const text = b.line ?? b.text;
    const kind = b.voice ? 'voice' : typeof b.line === 'string' ? 'line' : 'action';
    if (kind === 'action' || typeof text !== 'string') { out.push(b); return; }
    const parts = splitText(text, p);
    if (parts.length === 1) { out.push(b); return; }
    splits.push({ source, parts: parts.length });
    parts.forEach((part, k) => out.push({ ...b, line: part, split: { source, part: k + 1, of: parts.length } }));
  });
  return { beats: out, splits };
}

/** Groups of input beats that came from one source beat, in order: [{ source, beats: [beat…] }]. */
export function splitGroups(sceneBeats) {
  const groups = [];
  for (const b of sceneBeats ?? []) {
    if (!b.split) continue;
    const last = groups[groups.length - 1];
    if (last && last.source === b.split.source && b.split.part === last.beats.length + 1) last.beats.push(b);
    else groups.push({ source: b.split.source, beats: [b] });
  }
  return groups;
}

export const joinParts = (beats) => beats.map((b) => b.text).join(' ');

