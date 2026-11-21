// Beat timing (pin source/beat-timing.json, schema beat-timing/1; contract docs/audit-2026-11-10-omni-seedance/HOP-DONG-NHIP-THOAI.md, shared with the Seedance pipeline).
//
// Why (audit 2026-11-10): the skeleton fused an action beat with the line after it whenever the action named the speaker (planner.fusesWithLine), gave every action
// beat 2.5 s whatever it held (a taxi stopping, a walk across a lobby and a badge refused were 2.5 s), and took the longer of the two as the length of the pair. A line
// that the script puts AFTER a chain of actions ("Ethan calls only once she has turned away", "A while later Margaret walks in") was spoken over the start of the chain,
// and the plan could not move it: the skeleton is locked. The order and the time of a line were decided by a name match, before anyone had read the scene.
//
// With the pin the AI decides, at stage TIMING (after STAGING, before the skeleton is seeded for the plans), from the scene itself:
//   beats[k]  { quote, seconds, why }   every action beat: how long it takes on screen (sequential work adds up, parallel work overlaps, a walk takes its distance,
//                                       a result stays long enough to be read). `quote` = the first words of the beat (guards the numbering).
//   links     [{ from, to: from + 1, start, pause?, why }]   the relation of two neighbouring beats:
//               'with'   `to` starts when `from` starts           a number t   `to` starts t seconds after `from` starts
//               'after'  `to` starts when `from` has ended, + `pause` seconds (a functional silence or reaction)
//             required for every pair of a spoken / voice beat and an action beat (any channel); optional for action-action and line-line ('after').
//   breaks    [k]  beats where the AI wants a new segment to open (only at a block boundary).
// The engine (seedPlan) schedules from that data: a block is a chain of beats tied by 'with' / a number; its length is the latest end inside it; an 'after' starts a new block,
// and its pause opens that block. A block longer than one cut is a run of `continues` cuts, and every line belongs to the cut that holds its start (`lineStarts: [{ beat, at }]`,
// seconds from the start of that cut). A block longer than the content ceiling of a segment is an error for TIMING: nothing is sped up or cut. Name matching never fuses beats
// in a scene the pin covers. A film without the file is seeded, gated and compiled byte for byte as before.

import { beatSeconds, lookChangeBeats, r1 } from './planner.mjs';
import { isHardBoundary } from './protocol.mjs';

export const BEAT_TIMING_SCHEMA = 'beat-timing/1';
const EPS = 1e-6;
const r2 = (n) => Math.round(n * 100) / 100;
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const fold = (s) => clean(String(s ?? '').replace(/\*+/g, '').replace(/[“”"‘’']/g, '')).toLowerCase();

export const isSpeechBeat = (b) => b?.kind === 'line' || b?.kind === 'voice';

/** The pin carried by the input (build-input writes it from source/beat-timing.json): { scenes: 'all' | [ids], timing: { [scene]: { beats, links, breaks } } } or null. */
export const beatTimingOf = (input) => (input?.beatTiming && typeof input.beatTiming === 'object' ? input.beatTiming : null);
/** Does the pin cover this scene? */
export const beatTimingOn = (input, sceneId) => {
  const bt = beatTimingOf(input);
  if (!bt) return false;
  return bt.scenes === 'all' || bt.scenes === '*' || (Array.isArray(bt.scenes) && bt.scenes.includes(sceneId));
};
export const anyBeatTiming = (input) => Boolean(beatTimingOf(input));
const timingOf = (input, sceneId) => beatTimingOf(input)?.timing?.[sceneId] ?? null;
/** Is beat k a break the AI asked for in source/beat-timing.json (a segment opens there even when the beats before it would fit one segment with it)? */
export const isTimingBreak = (input, sceneId, k) => beatTimingOn(input, sceneId) && (timingOf(input, sceneId)?.breaks ?? []).includes(k);

/** The relation of beat k to beat k+1: { start: 'with' | 'after' | number, pause } (no link = 'after', pause 0). */
export function linkAt(input, sceneId, k) {
  const l = (timingOf(input, sceneId)?.links ?? []).find((x) => x?.from === k);
  if (!l) return { start: 'after', pause: 0, given: false };
  return { start: l.start, pause: l.start === 'after' ? Number(l.pause) || 0 : 0, given: true, why: l.why };
}

/** Seconds of beat n under the pin: an action beat its declared seconds, a spoken / voice beat its words (planner.beatSeconds). */
export function timedSeconds(input, scene, beat, p) {
  if (isSpeechBeat(beat)) return beatSeconds(beat, p);
  const e = timingOf(input, scene.id)?.beats?.[String(beat.n)];
  return Number.isFinite(Number(e?.seconds)) ? Number(e.seconds) : NaN;
}

/** The pairs (k, k+1) that need a link: a spoken / voice beat next to an action beat. */
export const requiredLinks = (scene) => (scene?.beats ?? []).slice(0, -1).map((b, i) => [b, scene.beats[i + 1]]).filter(([a, b]) => isSpeechBeat(a) !== isSpeechBeat(b)).map(([a]) => a.n);

/**
 * Form and completeness of one scene's timing (the pin covers it). Every message names the scene; empty = the scene can be scheduled.
 * `p` = paramsOf(...) (content ceiling, words per second).
 */
export function sceneTimingIssues(input, scene, p) {
  const out = [];
  const id = scene.id;
  const t = timingOf(input, id);
  const n = scene.beats.length;
  if (!t || typeof t !== 'object') return [`${id}: no timing (source/beat-timing.json timing["${id}"])`];
  const beats = t.beats ?? {};
  if (typeof beats !== 'object' || Array.isArray(beats)) out.push(`${id}: "beats" must be an object keyed by beat number`);
  for (const [k, e] of Object.entries(beats)) {
    const b = scene.beats[Number(k) - 1];
    if (!b) { out.push(`${id}: beats["${k}"] is not a beat of the scene (1..${n})`); continue; }
    if (b.kind !== 'action') { out.push(`${id} beat ${k}: is ${b.kind === 'line' ? 'a spoken line' : 'a voice'}, timed by its words: no entry in beats`); continue; }
    if (!(Number(e?.seconds) > 0)) out.push(`${id} beat ${k}: "seconds" must be a number above 0`);
    else if (Number(e.seconds) > p.maxContentSeconds + EPS) out.push(`${id} beat ${k}: ${e.seconds}s is longer than the content of one segment (${p.maxContentSeconds}s): a beat this long has to overlap with less, or the scene cannot be generated`);
    if (!clean(e?.quote)) out.push(`${id} beat ${k}: "quote" (the first words of the beat) is required`);
    else if (!fold(b.text).startsWith(fold(e.quote))) out.push(`${id} beat ${k}: quote "${clean(e.quote).slice(0, 40)}" is not the start of the beat ("${clean(b.text).slice(0, 50)}…"): the numbering is off`);
    if (!clean(e?.why)) out.push(`${id} beat ${k}: "why" (one sentence) is required`);
  }
  for (const b of scene.beats) if (b.kind === 'action' && !beats[String(b.n)]) out.push(`${id} beat ${b.n}: action beat without seconds ("${clean(b.text).slice(0, 60)}")`);
  const links = Array.isArray(t.links) ? t.links : (t.links == null ? [] : (out.push(`${id}: "links" must be a list`), []));
  const seen = new Set();
  for (const l of links) {
    const tag = `${id} link ${l?.from}→${l?.to}`;
    if (!Number.isInteger(l?.from) || l.from < 1 || l.from >= n) { out.push(`${tag}: "from" must be a beat 1..${n - 1}`); continue; }
    if (l.to !== l.from + 1) out.push(`${tag}: "to" must be from + 1`);
    if (seen.has(l.from)) out.push(`${tag}: declared twice`);
    seen.add(l.from);
    const s = l.start;
    if (!(s === 'with' || s === 'after' || (typeof s === 'number' && s > 0))) out.push(`${tag}: "start" must be "with", "after" or a number of seconds above 0`);
    if (l.pause != null && s !== 'after') out.push(`${tag}: "pause" belongs to "after" only`);
    if (l.pause != null && !(Number(l.pause) >= 0 && Number(l.pause) <= p.maxContentSeconds)) out.push(`${tag}: "pause" must be 0..${p.maxContentSeconds} seconds`);
    if (!clean(l?.why)) out.push(`${tag}: "why" (one sentence) is required`);
  }
  for (const k of requiredLinks(scene)) {
    if (!seen.has(k)) {
      const a = scene.beats[k - 1];
      const b = scene.beats[k];
      out.push(`${id} beats ${k}→${k + 1}: a ${isSpeechBeat(a) ? 'line' : 'action'} next to a${isSpeechBeat(b) ? ' line' : 'n action'} needs a link (with / a number of seconds / after + pause): "${clean(a.text).slice(0, 40)}" → "${clean(b.text).slice(0, 40)}"`);
    }
  }
  const breaks = Array.isArray(t.breaks) ? t.breaks : (t.breaks == null ? [] : (out.push(`${id}: "breaks" must be a list of beat numbers`), []));
  for (const k of breaks) if (!Number.isInteger(k) || k < 2 || k > n) out.push(`${id}: break ${k} must be a beat 2..${n}`);
  if (out.length) return out;
  return scheduleScene(input, scene, p).errors;
}

/**
 * Schedule one scene from its timing: blocks of beats tied by 'with' / a number; an 'after' opens a new block (its pause first).
 * Returns { blocks: [{ from, to, pause, length, beats: [{ n, off, dur, speech }] }], breaks: Set, errors }. `off` counts from the start of the block, pause included.
 */
export function scheduleScene(input, scene, p) {
  const errors = [];
  const id = scene.id;
  const looks = lookChangeBeats(input, scene);
  const breaks = new Set((timingOf(input, id)?.breaks ?? []).filter(Number.isInteger));
  const blocks = [];
  let cur = null;
  scene.beats.forEach((b, i) => {
    const k = i + 1;
    const dur = timedSeconds(input, scene, b, p);
    if (!(dur > 0)) errors.push(`${id} beat ${k}: no seconds`);
    const rel = k > 1 ? linkAt(input, id, k - 1) : null;
    if (!cur || rel.start === 'after') {
      if (cur && breaks.has(k)) { /* a break at a block boundary: honoured by the packing */ }
      cur = { from: k, to: k, pause: rel ? rel.pause : 0, beats: [] };
      blocks.push(cur);
      cur.beats.push({ n: k, off: cur.pause, dur, speech: isSpeechBeat(b) });
      return;
    }
    // a 'with' or a number: the beat starts inside the block
    if (looks.has(k)) errors.push(`${id} beat ${k}: someone starts another look here, so this beat cannot start ${rel.start === 'with' ? 'with' : 'inside'} beat ${k - 1}: link them with "after"`);
    if (isHardBoundary(b)) errors.push(`${id} beat ${k}: opens a jump in time or place, so it cannot start ${rel.start === 'with' ? 'with' : 'inside'} beat ${k - 1}: link them with "after" (or list the beat in source/flash-beats.json if it is no jump)`);
    if (breaks.has(k)) errors.push(`${id}: break ${k} falls inside a block (beat ${k - 1} → ${k} is "${rel.start}"): a segment can only open where the previous beat has ended`);
    const prev = cur.beats[cur.beats.length - 1];
    cur.beats.push({ n: k, off: prev.off + (rel.start === 'with' ? 0 : Number(rel.start)), dur, speech: isSpeechBeat(b) });
    cur.to = k;
  });
  for (const bl of blocks) {
    bl.length = r2(Math.max(...bl.beats.map((x) => x.off + (x.dur > 0 ? x.dur : 0))));
    if (bl.length > p.maxContentSeconds + EPS) errors.push(`${id} beats ${bl.from}–${bl.to}: these beats are tied together (with / a number of seconds) and last ${bl.length}s, more than the content of one segment (${p.maxContentSeconds}s). Let more of it overlap, or link a pair with "after" so a segment can open there; nothing is sped up or cut`);
  }
  return { blocks, breaks, errors };
}

/**
 * The cuts of a timed scene (planner.seedPlan calls this instead of its name-matching loop): consecutive blocks are grouped into one cut while it stays under the minimum
 * cut length (never across a new look, a jump or a break); a cut longer than `cutMax` is a run of `continues` cuts of even length. Every cut carries lineStarts.
 * Returns [{ unit: [cut, ...], firstBeat }] and uses `blankCut(from, to, seconds)` for the creative-empty cut.
 */
export function timedUnits(input, scene, p, cutMax, blankCut, sched = scheduleScene(input, scene, p)) {
  const looks = lookChangeBeats(input, scene);
  const blocks = sched.blocks;
  const units = [];
  const ceilHalf = (n) => Math.ceil(n * 2 - EPS) / 2;
  let bi = 0;
  while (bi < blocks.length) {
    const group = [blocks[bi]];
    let est = blocks[bi].length;
    while (est < p.minCutSeconds && bi + group.length < blocks.length) {
      const nb = blocks[bi + group.length];
      if (looks.has(nb.from) || sched.breaks.has(nb.from) || isHardBoundary(scene.beats[nb.from - 1]) || est + nb.length > p.maxCutSeconds + EPS) break;
      group.push(nb);
      est = r2(est + nb.length);
    }
    const starts = [];
    let t0 = 0;
    for (const bl of group) {
      for (const x of bl.beats) if (x.speech) starts.push({ beat: x.n, abs: r2(t0 + x.off) });
      t0 = r2(t0 + bl.length);
    }
    const total = Math.max(p.minCutSeconds, ceilHalf(est));
    const parts = Math.ceil(total / cutMax - EPS);
    const halves = Math.round(total * 2);
    const from = group[0].from;
    const to = group[group.length - 1].to;
    let acc = 0;
    const unit = Array.from({ length: parts }, (_, k) => {
      const secs = (Math.floor(halves / parts) + (k < halves % parts ? 1 : 0)) / 2;
      const cut = blankCut(from, to, secs);
      if (k > 0) cut.continues = true;
      const a = acc;
      const b = r2(acc + secs);
      acc = b;
      cut.lineStarts = starts.filter((s) => s.abs >= a - EPS && (s.abs < b - EPS || k === parts - 1)).map((s) => ({ beat: s.beat, at: r2(s.abs - a) }));
      return cut;
    });
    units.push(unit);
    bi += group.length;
  }
  return units;
}

/* ---------------- the plan side: line starts carried by the cuts ---------------- */

const cutContent = (c) => (Number(c?.seconds) || 0) - (c?.endHold == null ? 0 : Number(c.endHold?.seconds) || 0);

/**
 * Line starts of the PLAN cuts, derived from the locked skeleton cuts of the segment (the plan may split a skeleton cut into parts; a line goes with the part that
 * holds its start). planCuts must already match skelCuts (cutsplit.matchSkeleton, or one to one). Returns { cuts: [lineStarts per plan cut], errors }.
 */
export function planLineStarts(planCuts, skelCuts) {
  const out = planCuts.map(() => []);
  const errors = [];
  let k = 0;
  skelCuts.forEach((s, si) => {
    if (k >= planCuts.length) return;
    const parts = [k];
    let sum = Number(planCuts[k].seconds) || 0;
    k += 1;
    if (planCuts[parts[0]].split) {
      while (k < planCuts.length && planCuts[k].split && sum < (Number(s.seconds) || 0) - EPS) {
        parts.push(k);
        sum = r2(sum + (Number(planCuts[k].seconds) || 0));
        k += 1;
      }
    }
    let acc = 0;
    const ranges = parts.map((pi) => { const a = acc; acc = r2(acc + (Number(planCuts[pi].seconds) || 0)); return { pi, a, b: acc }; });
    for (const ls of s.lineStarts ?? []) {
      const hit = ranges.find((r, ri) => ls.at >= r.a - EPS && (ls.at < r.b - EPS || ri === ranges.length - 1));
      if (!hit) { errors.push(`skeleton cut ${si + 1}: the line of beat ${ls.beat} starts at ${ls.at}s, outside the planned parts`); continue; }
      const c = planCuts[hit.pi];
      const [a, b] = c.beats ?? [];
      if (!(ls.beat >= a && ls.beat <= b)) errors.push(`cut ${hit.pi + 1}: the line of beat ${ls.beat} starts ${r2(ls.at - hit.a)}s into this part, which does not claim beat ${ls.beat} (beats [${c.beats}]): the line goes with the part that holds its start (source/beat-timing.json decides when it starts); split where the line can stay in its part`);
      out[hit.pi].push({ beat: ls.beat, at: r2(ls.at - hit.a) });
    }
  });
  return { cuts: out, errors };
}

/**
 * A plan cut marked `sameTake: true` (the key shared with the Seedance pipeline), or (accepted alias) `continues: true` on a locked cut whose beats are NOT the beats of the cut before it, continues the previous SHOT (the same take, no cut), not a beat run:
 * it becomes `sameTake: true` and loses `continues` (it owns its beats as every locked cut does). Only on a scene the pin covers. Returns the cuts (new objects where changed).
 */
export function normalizeShotContinues(cuts, skelCuts = null) {
  // a cut that the skeleton itself continues (a run of `continues` cuts over the same beats) stays a beat run, even when split parts before it claim sub-ranges
  // (found by the author of EP01-S3: parts [1,2], [3,4] and then the skeleton's continues cut [1,4] were read as a new shot)
  const runBeats = new Set((skelCuts ?? []).filter((s) => s?.continues === true && Array.isArray(s.beats)).map((s) => `${s.beats[0]},${s.beats[1]}`));
  return (cuts ?? []).map((c, i) => {
    const prev = cuts[i - 1];
    if (c?.continues === true && Array.isArray(c.beats) && runBeats.has(`${c.beats[0]},${c.beats[1]}`)) return c;
    if (c?.continues === true && prev && Array.isArray(c.beats) && Array.isArray(prev.beats) && (c.beats[0] !== prev.beats[0] || c.beats[1] !== prev.beats[1])) {
      const { continues, ...rest } = c;
      return { ...rest, sameTake: true };
    }
    return c;
  });
}

/**
 * The speech of a segment as the plan schedules it (pin on for its scene): [{ beat, cut, at, abs, dur, end, cuts }], `cut` the index of the cut that holds its start,
 * `abs` the second inside the segment, `cuts` the indices of every cut the line sounds in. Lines without a start are left out (the gate reports them).
 */
export function segmentLineSchedule(input, seg, p, scene) {
  const out = [];
  let t = 0;
  const starts = (seg?.cuts ?? []).map((c) => { const a = t; t = r2(t + (Number(c?.seconds) || 0)); return a; });
  const ends = (seg?.cuts ?? []).map((c, i) => r2(starts[i] + cutContent(c)));
  (seg?.cuts ?? []).forEach((c, ci) => {
    for (const ls of [...(c?.lineStarts ?? [])].sort((x, y) => x.beat - y.beat)) {
      const beat = scene?.beats?.[ls.beat - 1];
      if (!beat) continue;
      const dur = beatSeconds(beat, p);
      const abs = r2(starts[ci] + ls.at);
      const end = r2(abs + dur);
      const cuts = [ci];
      for (let j = ci + 1; j < seg.cuts.length && starts[j] < end - 0.05; j += 1) cuts.push(j);
      out.push({ beat: ls.beat, cut: ci, at: ls.at, abs, dur, end, cuts, cutEnd: ends[ci] });
    }
  });
  return out.sort((a, b) => a.beat - b.beat);
}

/** A line that starts after the beginning of its cut and is not simply the next turn after speech in the same cut needs the author's `lineCue`. */
export function needsCue(scene, cut, ls) {
  if (!(ls.at > 0.05)) return false;
  const prev = scene?.beats?.[ls.beat - 2];
  const prevStarts = (cut?.lineStarts ?? []).some((x) => x.beat === ls.beat - 1);
  return !(prev && isSpeechBeat(prev) && prevStarts);
}

/** The author's cue for the line of `beat` in this cut: lineCue as an object keyed by beat, or as a string for the first line of the cut that needs one. */
export function cueFor(scene, cut, beat) {
  const lc = cut?.lineCue;
  if (lc && typeof lc === 'object') return clean(lc[beat] ?? lc[String(beat)]);
  if (typeof lc !== 'string' || !clean(lc)) return '';
  const first = [...(cut?.lineStarts ?? [])].sort((a, b) => a.beat - b.beat).find((x) => needsCue(scene, cut, x));
  return first?.beat === beat ? clean(lc) : '';
}

/**
 * Checks of a plan against its line starts (pin on for the scene): every spoken / voice beat of the segment's claimed beats starts in exactly one cut that claims it,
 * inside that cut's content, and a line that waits for something has the author's lineCue. `scene` is the input scene. Returns messages naming `${seg.id}#n`.
 */
export function lineStartIssues(input, seg, scene) {
  const out = [];
  const claimed = new Set();
  for (const c of seg?.cuts ?? []) { const [a, b] = c?.beats ?? []; for (let n = a; n <= b; n += 1) claimed.add(n); }
  const seen = new Map();
  (seg?.cuts ?? []).forEach((c, ci) => {
    const cid = `${seg.id}#${ci + 1}`;
    if (!Array.isArray(c?.lineStarts)) { out.push(`${cid}: no lineStarts (the skeleton of a scene under source/beat-timing.json carries them; rebuild the skeleton)`); return; }
    const [a, b] = c.beats ?? [];
    for (const ls of c.lineStarts) {
      const beat = scene?.beats?.[ls.beat - 1];
      if (!beat || !isSpeechBeat(beat)) { out.push(`${cid}: lineStarts names beat ${ls.beat}, which is not a spoken or voice beat`); continue; }
      if (!(ls.beat >= a && ls.beat <= b)) out.push(`${cid}: the line of beat ${ls.beat} starts in this cut, which does not claim it (beats [${c.beats}])`);
      if (!(ls.at >= -EPS && ls.at < cutContent(c) + EPS)) out.push(`${cid}: the line of beat ${ls.beat} starts at ${ls.at}s, outside the ${r1(cutContent(c))}s of this cut`);
      seen.set(ls.beat, (seen.get(ls.beat) ?? 0) + 1);
      if (needsCue(scene, c, ls) && beat.kind === 'line' && !cueFor(scene, c, ls.beat)) out.push(`${cid}: the line of beat ${ls.beat} starts ${r1(ls.at)}s into the cut (source/beat-timing.json): lineCue says what the viewer sees or hears it wait for ("once the glass doors have shut", "as she reaches the counter")`);
    }
    if (c.lineCue != null) {
      const texts = typeof c.lineCue === 'string' ? [c.lineCue] : typeof c.lineCue === 'object' ? Object.values(c.lineCue) : [null];
      for (const x of texts) if (typeof x !== 'string' || !clean(x)) out.push(`${cid}: lineCue must be a phrase (or { beat: phrase })`);
      else if (/[:"{}<>\d]/.test(x)) out.push(`${cid}: lineCue "${clean(x).slice(0, 40)}" has a colon, a quote, a brace or a digit`);
    }
  });
  for (const n of claimed) {
    const beat = scene?.beats?.[n - 1];
    if (!isSpeechBeat(beat)) continue;
    // a beat claimed by continues parts only counts once (the run owns it)
    const k = seen.get(n) ?? 0;
    if (k !== 1) out.push(`${seg.id}: the line of beat ${n} starts in ${k} cuts (exactly one cut holds the start of a line)`);
  }
  return out;
}

/**
 * Seconds the claimed beats of consecutive cuts need under the pin: the cuts are grouped until their beats end at a block boundary; each group needs the length of its blocks.
 * Returns [{ cuts: [indices], from, to, need, seconds, lastSpeechEnd }].
 */
export function scheduledGroups(input, seg, scene, p) {
  const sched = scheduleScene(input, scene, p);
  const blockEnds = new Set(sched.blocks.map((b) => b.to));
  const lengthOf = (from, to) => r2(sched.blocks.filter((b) => b.from >= from && b.to <= to).reduce((n, b) => n + b.length, 0));
  const groups = [];
  let cur = null;
  (seg?.cuts ?? []).forEach((c, ci) => {
    const [a, b] = c?.beats ?? [];
    if (!cur) cur = { cuts: [], from: a, to: b, seconds: 0 };
    cur.cuts.push(ci);
    cur.to = Math.max(cur.to, b);
    cur.seconds = r2(cur.seconds + cutContent(c));
    const next = seg.cuts[ci + 1];
    const runsOn = next && (next.continues === true || (Array.isArray(next.beats) && next.beats[0] <= cur.to));
    if (!runsOn && blockEnds.has(cur.to)) { groups.push(cur); cur = null; }
  });
  if (cur) groups.push(cur);
  const lines = segmentLineSchedule(input, seg, p, scene);
  let t = 0;
  const starts = (seg?.cuts ?? []).map((c) => { const a = t; t = r2(t + (Number(c?.seconds) || 0)); return a; });
  for (const g of groups) {
    g.need = lengthOf(g.from, g.to);
    const g0 = starts[g.cuts[0]];
    const mine = lines.filter((l) => g.cuts.includes(l.cut));
    g.lastSpeechEnd = mine.length ? r2(Math.max(...mine.map((l) => l.end - g0))) : 0;
  }
  return groups;
}

/**
 * A locked cut marked as the same take as the cut before it (sameTake) keeps that cut's camera: the same set-up (or the same camera position) and lens, and the same
 * size unless a camera moves. Returns messages naming `${seg.id}#n`.
 */
export function sameTakeIssues(seg) {
  const out = [];
  (seg?.cuts ?? []).forEach((c, i) => {
    if (c?.sameTake !== true) return;
    const cid = `${seg.id}#${i + 1}`;
    const prev = seg.cuts[i - 1];
    if (!prev) { out.push(`${cid}: the first cut of a segment cannot continue a shot (a segment is generated alone)`); return; }
    const sameSetup = clean(c.setup) && c.setup !== 'new' && c.setup === prev.setup;
    const samePos = clean(c.cameraPosition) && clean(c.cameraPosition) === clean(prev.cameraPosition);
    if (!sameSetup && !samePos) out.push(`${cid}: continues the shot of #${i} (sameTake: true) but its set-up / camera position differs: the same take keeps the camera, or make it a cut`);
    if (clean(c.lens) !== clean(prev.lens)) out.push(`${cid}: continues the shot of #${i} with another lens (${clean(prev.lens)} → ${clean(c.lens)})`);
    if (c.size !== prev.size && c.camera === 'static' && prev.camera === 'static') out.push(`${cid}: continues the shot of #${i} but jumps from ${prev.size} to ${c.size} with a fixed camera: a size change in one take needs a camera move`);
  });
  return out;
}

const OPEN_PLACE_RE = /\b(?:in|at|on|by|beside|near|inside|outside|behind|under|across|against|into|onto)\b/i;
const OPEN_STOP = new Set(('about above across after against along among around away back before behind below beside between beyond corner down during edge else every face facing from front hand hands head held here holding into just left level looking near next onto other over own part right seated side sitting some standing still that their them then there these they this those through toward towards under upon very what when where which while with within without '
  + 'arms arm body chin eyes gaze shoulder shoulders step steps feet foot moment line').split(/\s+/));
const contentWords = (s) => (String(s ?? '').replace(/@[A-Z0-9][A-Z0-9-]*(?:'s)?/g, ' ').toLowerCase().match(/[a-z][a-z'-]{3,}/g) ?? []).map((w) => w.replace(/'s$/, '').replace(/(?:ies)$/, 'y').replace(/(?<=[a-z]{3})s$/, '')).filter((w) => !OPEN_STOP.has(w));

/**
 * The opening state is the first frame of cut 1 (found on The Woman They Erased, 083: the opening said "in a taxi stopping at the curb" while cut 1 already stood at the badge
 * gate in the lobby, because the author left the taxi out and kept the staging line). For every clause of startState that places ONE person who is seen whole in cut 1, at least
 * one word of where it puts them (the taxi, the curb, the sign) is in cut 1's own picture text (action, composition, camera position, eyeline). Returns messages.
 */
export function openingFrameIssues(seg) {
  const out = [];
  const c1 = seg?.cuts?.[0];
  if (!c1) return out;
  const whole = new Set((c1.characters ?? []).filter((id) => !(c1.performance ?? []).some((p) => p?.who === id && p?.partial === true)));
  const picture = new Set(contentWords(['action', 'composition', 'cameraPosition', 'eyeline', 'focus'].map((f) => c1[f]).join(' ')));
  if (!['wide', 'extreme-wide', 'medium'].includes(c1.size)) return out; // a close shot does not show the place, so it agrees with any opening place
  for (const clause of String(seg?.startState ?? '').split(/;/)) {
    const tags = [...new Set(clause.match(/@(?:CHAR)-[A-Z0-9][A-Z0-9-]*/g) ?? [])].map((t) => t.slice(1));
    const lead = clause.trim().match(/^@(CHAR-[A-Z0-9][A-Z0-9-]*)/);
    if (tags.length !== 1 || !lead || lead[1] !== tags[0] || !whole.has(tags[0])) continue; // a clause that places that one person (its subject)
    // where the clause puts them: the words after its first place word, up to the next comma or place word ("in a taxi", "on the gray sofa")
    const place = clause.match(/\b(?:in|at|on|by|beside|near|inside|outside|behind|under|across|against|into|onto)\s+([^,;]*?)(?=,|;|\s+\b(?:in|at|on|by|beside|near|behind|facing|holding|with|and|while)\b|$)/i);
    if (!place) continue;
    const words = contentWords(place[1]);
    if (words.length && !words.some((w) => picture.has(w))) out.push(`${seg.id}#1: the opening state puts @${tags[0]} "${clean(clause).slice(0, 90)}", but cut 1 shows nothing of that place (none of: ${[...new Set(words)].slice(0, 6).join(', ')}): the opening state is the first frame of cut 1, so either cut 1 starts there or startState says where cut 1 starts`);
  }
  return out;
}
