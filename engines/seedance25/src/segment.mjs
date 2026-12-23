// M2 segmenter (code). Cuts a scene into generations of at most max_s seconds.
// 1. Estimate content seconds per beat: speech (words / wps) or the contract's action_s.
// 2. A scene whose content fits in max_s * fill is one segment.
// 3. Otherwise sections end after each turn beat (trailing beats join the last section), so a
//    segment carries one main turn where possible; forced splits from resegment.json apply next;
//    a section that is still too long is split at beat boundaries (never inside a line).
// Names: sections A, B, ...; a split section becomes A1, A2.
import { words, sentences, speechSeconds } from './util.mjs';
import { presentAt, propStateAt } from './contract.mjs';
import { cutOn } from './objstate.mjs';

export function beatSeconds(scene, contract, wps) {
  const timing = new Map((contract.beat_timing || []).map((t) => [t.beat, t.action_s]));
  return scene.beats.map((b) => (b.kind === 'line' ? speechSeconds(words(b.text), wps) : (timing.get(b.n) ?? 2)));
}

function splitBalanced(beats, secs, k) {
  // beats: array of beat numbers; secs: seconds per beat (same index). Greedy to the running target.
  const total = secs.reduce((a, b) => a + b, 0);
  const parts = []; let cur = []; let acc = 0; let done = 0;
  beats.forEach((b, i) => {
    cur.push(b); acc += secs[i];
    const target = (total * (parts.length + 1)) / k;
    if (parts.length < k - 1 && done + acc >= target - secs[i] / 2 && i < beats.length - 1) { parts.push(cur); done += acc; cur = []; acc = 0; }
  });
  if (cur.length) parts.push(cur);
  return parts;
}

// ranges (episode-packing only): the beat ranges planEpisodes chose for this scene; without them the scene is
// packed on its own exactly as need-packing does.
export function segmentScene(scene, contract, film, resegment = {}, ranges = null) {
  const alg = (film.segment || {}).algorithm;
  if (alg === 'need-packing' || alg === 'episode-packing') return packScene(scene, contract, film, resegment, alg === 'episode-packing' ? ranges : null);
  const { max_s = 30, min_s = 8, fill = 0.75 } = film.segment || {};
  const wps = film.speech_wps;
  const cap = max_s * fill;
  const secs = beatSeconds(scene, contract, wps);
  const all = scene.beats.map((b) => b.n);
  const sum = (bs) => Math.round(bs.reduce((a, n) => a + secs[n - 1], 0) * 10) / 10;
  const turns = new Set((contract.emotional_turns || []).map((t) => t.beat));

  let sections;
  if (sum(all) <= cap) sections = [all];
  else {
    sections = []; let cur = [];
    for (const n of all) { cur.push(n); if (turns.has(n)) { sections.push(cur); cur = []; } }
    if (cur.length) { if (sections.length) sections[sections.length - 1].push(...cur); else sections.push(cur); }
  }

  const out = [];
  sections.forEach((sec, si) => {
    const letter = String.fromCharCode(65 + si);
    const baseId = sections.length === 1 && sum(sec) <= cap ? `${scene.key}-A` : `${scene.key}-${letter}`;
    let parts = [sec];
    const forced = Object.entries(resegment).filter(([, r]) => r.scene === scene.key && sec.includes(r.split_after_beat) && r.split_after_beat !== sec[sec.length - 1]);
    if (forced.length) {
      const cuts = forced.map(([, r]) => r.split_after_beat).sort((a, b) => a - b);
      parts = []; let cur = [];
      for (const n of sec) { cur.push(n); if (cuts.includes(n)) { parts.push(cur); cur = []; } }
      if (cur.length) parts.push(cur);
    }
    parts = parts.flatMap((p) => (sum(p) > cap ? splitBalanced(p, p.map((n) => secs[n - 1]), Math.ceil(sum(p) / cap)) : [p]));
    parts.forEach((p, pi) => out.push({ id: parts.length > 1 ? `${baseId}${pi + 1}` : baseId, beats: p }));
  });

  return out.map(({ id, beats }) => describe(scene, contract, secs, id, beats, Math.min(max_s, Math.max(min_s, Math.ceil(sum(beats) / fill)))));
}

// One segment's data (shared by both algorithms; the legacy field order is kept so existing
// segment.json files and their input locks do not change).
function describe(scene, contract, secs, id, beats, duration, extra) {
    const from = beats[0]; const to = beats[beats.length - 1];
    const sum = (bs) => Math.round(bs.reduce((a, n) => a + secs[n - 1], 0) * 10) / 10;
    const lines = scene.beats.filter((b) => b.n >= from && b.n <= to && b.kind === 'line').map((b) => ({
      beat: b.n, speaker: b.speaker, channel: b.channel || null,
      sentences: sentences(b.text), words: words(b.text), est_s: secs[b.n - 1],
      ...(b.together?.length ? { together: b.together } : {}), // PAM 23/12/2026: a line said together (ingest.mjs)
    }));
    const speech = Math.round(lines.reduce((a, l) => a + l.est_s, 0) * 10) / 10;
    const content = sum(beats);
    const propIds = (contract.props || []).map((p) => p.id);
    const stateAt = (beat) => ({
      cast: presentAt(contract, beat),
      props: Object.fromEntries(propIds.map((p) => {
        const s = propStateAt(contract, p, beat);
        if (!s) return [p, { holder: 'absent' }];
        if (s.holder === null) return [p, { holder: null, open_decision: s.open_decision }];
        return [p, { holder: beat === s.beats[1] && s.to ? s.to : s.holder }];
      })),
    });
    const startState = stateAt(from);
    // At the opening beat a prop that changes hands during that beat starts with its first holder.
    for (const p of propIds) { const s = propStateAt(contract, p, from); if (s && s.holder) startState.props[p] = { holder: s.holder }; }
    return {
      schema: 'segment/1', segment: id, scene: scene.key, beats: [from, to], duration_s: duration,
      estimate: { speech_s: speech, action_s: Math.round((content - speech) * 10) / 10, content_s: content, fill: Math.round((content / duration) * 100) / 100 },
      turns: (contract.emotional_turns || []).filter((t) => t.beat >= from && t.beat <= to),
      lines,
      start: startState, end: stateAt(to),
      ...(extra || {}),
    };
}

// ---- Need-based packing (film.json segment.algorithm = "need-packing") ------------------------------
// Replaces the fixed fill ratio and the mandatory cut after every turn (HERO-NAME-SEGMENTER-AUDIT.md).
// 1. What each beat needs, from what the beat is: its words (speech) or the contract's action_s, plus a
//    reaction allowance where the scene gives one (a main turn, by type; a change of speaker; a scripted
//    "(beat)" or "(pause)"), plus one opening allowance per segment. A contract may set its own
//    `beat_timing[].reaction_s` (added) or `emotional_turns[].reaction_s` (replaces the type default).
// 2. Within ONE scene (never across scenes) the cut points are the beat boundaries (never inside a
//    line). A segment is feasible when its need fits max_s and its load fits the limits (speech, main
//    turns, action beats, lines, predicted prompt length); a single beat that alone breaks a limit stays
//    alone and is flagged. Forced cuts from resegment.json are kept.
// 3. Dynamic programming picks, in this order: the fewest segments; the fewest avoidable short segments
//    (< short_s); the fewest cuts inside one speaker's run of lines (cut v1: or between a line and the action beat right after it); the most cuts right after a turn;
//    the most even lengths. Duration = ceil(need), clamped to [min_s, max_s]: no fixed padding.
// 4. resegment.json "extend" entries (RM5 feedback: the Rhythm Map needs more than the duration but still
//    fits max_s) raise that segment's duration instead of cutting it.
export const PACKING_DEFAULTS = {
  speaker_change_s: 0.4,
  scripted_pause_s: 1.0,
  turn_reaction_s: { information: 1.0, pressure: 1.0, state_change: 1.5, resistance: 1.5, power_reversal: 2.0, relationship: 1.5 },
  segment_open_s: 1.0,
  short_s: 15,
  // Load limits per segment: the highest loads the hero-name V1 segments carried without a lint error
  // (speech 21.9 s, 3 turns, 5 action beats, 6 lines) with a small margin, and the prompt budget.
  limits: { speech_s: 24, turns: 3, action_beats: 6, lines: 8, prompt_chars: 4250 },
  // Compiled prompt length = base + per_beat*beats + per_person*people on set + per_prop*props + per_second*duration.
  // Fitted on the 78 hero-name segments of 2026-11-25 (residual sd 246 chars); prompt_chars keeps about 1 sd under the 4,500 budget.
  prompt_model: { base: 1464, per_beat: 72, per_person: 75, per_prop: 41, per_second: 50 },
};

// Cut v1 films (Owner 2026-12-11, "Duyệt cả hai": clips as close to 30 s as the prompt allows, prompts kept lean).
// The prompt model is refitted on the lean compiler's output (the-last-key, 159 segments compiled 2026-12-11, residual
// sd 716 chars); the old one predicted 1,700 chars short, so "4,250" really meant about 5,900. One budget for a
// segment and for a clip, in real characters: 6,500, under the longest prompts the Owner rendered well (the-last-key,
// up to 7,888) and the point past which packing stops gaining (5,500: 160 clips; 6,500: 128; 7,900: 122). Turns,
// action beats and lines have no cap: those caps were the hero-name V1 maxima, never a fault seen on video, and the
// cut v1 renders carried 14-18 shots in 30 s. Speech keeps its cap (24 s of words in 30 s).
export const CUT_PACKING = {
  limits: { speech_s: 24, turns: null, action_beats: null, lines: null, prompt_chars: 6500 },
  prompt_model: { base: 1238, per_beat: 258, per_person: 69, per_prop: 71, per_second: 70 },
};

const PAUSE = /\b(beat|pause|long beat)\b/i;
const r1 = (x) => Math.round(x * 10) / 10;
// Lexicographic comparison of two score vectors (smaller is better).
const better = (s, t) => { for (let k = 0; k < s.length; k++) if (s[k] !== t[k]) return s[k] < t[k]; return false; };

export function packingConfig(film) {
  const s = film.segment || {}; const d = cutOn(film) ? { ...PACKING_DEFAULTS, ...CUT_PACKING } : PACKING_DEFAULTS; const p = s.packing || {};
  return { max_s: s.max_s ?? 30, min_s: s.min_s ?? 8, ...d, ...p,
    turn_reaction_s: { ...d.turn_reaction_s, ...(p.turn_reaction_s || {}) }, limits: { ...d.limits, ...(p.limits || {}) }, prompt_model: { ...d.prompt_model, ...(p.prompt_model || {}) } };
}

// Per-beat need with its reasons (used by the packer and written into segment.json for audit).
export function beatNeeds(scene, contract, film) {
  const cfg = packingConfig(film);
  const base = beatSeconds(scene, contract, film.speech_wps);
  const timing = new Map((contract.beat_timing || []).map((t) => [t.beat, t]));
  const turns = new Map((contract.emotional_turns || []).map((t) => [t.beat, t]));
  let lastSpeaker = null;
  return scene.beats.map((b, i) => {
    const why = []; let extra = 0;
    if (b.kind === 'line') {
      if (lastSpeaker && lastSpeaker !== b.speaker) { extra += cfg.speaker_change_s; why.push(`speaker change +${cfg.speaker_change_s}`); }
      if (PAUSE.test(b.parenthetical || '')) { extra += cfg.scripted_pause_s; why.push(`scripted (${b.parenthetical}) +${cfg.scripted_pause_s}`); }
      lastSpeaker = b.speaker;
    }
    const t = turns.get(b.n);
    if (t) { const s = t.reaction_s ?? cfg.turn_reaction_s[t.type] ?? 1; extra += s; why.push(`${t.type} turn reaction +${s}${t.reaction_s != null ? ' (contract)' : ''}`); }
    const own = timing.get(b.n)?.reaction_s;
    if (own) { extra += own; why.push(`contract reaction_s +${own}`); }
    return { beat: b.n, kind: b.kind, base_s: base[i], extra_s: r1(extra), need_s: r1(base[i] + extra), why };
  });
}

// The need and load model of one scene (shared by packScene and planEpisodes).
function sceneModel(scene, contract, film, resegment = {}) {
  const cfg = packingConfig(film);
  const secs = beatSeconds(scene, contract, film.speech_wps);
  const needs = beatNeeds(scene, contract, film);
  const n = scene.beats.length;
  const turnBeats = new Set((contract.emotional_turns || []).map((t) => t.beat));
  const forced = new Set(Object.values(resegment).filter((r) => r.scene === scene.key && r.split_after_beat).map((r) => r.split_after_beat));
  const extend = Object.values(resegment).filter((r) => r.scene === scene.key && r.kind === 'extend');
  const propRanges = (contract.prop_states || []).map((p) => ({ id: p.prop, a: p.beats[0], b: p.beats[1] }));
  const pm = cfg.prompt_model;
  const sceneNeed = needs.reduce((a, x) => a + x.need_s, 0) + cfg.segment_open_s;

  // Need, duration and load of beats a..b (1-based, inclusive).
  const measure = (a, b) => {
    const bs = scene.beats.slice(a - 1, b); const nd = needs.slice(a - 1, b);
    const need = r1(nd.reduce((t, x) => t + x.need_s, 0) + cfg.segment_open_s);
    const duration = Math.min(cfg.max_s, Math.max(cfg.min_s, Math.ceil(need)));
    const speech = r1(bs.filter((x) => x.kind === 'line').reduce((t, x) => t + secs[x.n - 1], 0));
    const people = presentAt(contract, b).length;
    const props = new Set(propRanges.filter((p) => p.b >= a && p.a <= b).map((p) => p.id)).size;
    const load = { speech_s: speech, turns: bs.filter((x) => turnBeats.has(x.n)).length, action_beats: bs.filter((x) => x.kind === 'action').length,
      lines: bs.filter((x) => x.kind === 'line').length, people, props,
      predicted_prompt_chars: Math.round(pm.base + pm.per_beat * bs.length + pm.per_person * people + pm.per_prop * props + pm.per_second * duration) };
    const over = [];
    if (need > cfg.max_s) over.push(`need ${need} s > ${cfg.max_s} s`);
    for (const k of ['speech_s', 'turns', 'action_beats', 'lines']) if (cfg.limits[k] != null && load[k] > cfg.limits[k]) over.push(`${k} ${load[k]} > ${cfg.limits[k]}`);
    // prompt_chars null = no prompt cap (Owner 2026-12-13, route 888api-30img): the other limits bound the clip.
    if (cfg.limits.prompt_chars != null && load.predicted_prompt_chars > cfg.limits.prompt_chars) over.push(`predicted prompt ${load.predicted_prompt_chars} > ${cfg.limits.prompt_chars} chars`);
    return { need, duration, load, over };
  };
  // Cut v1 (Owner unlock 2026-12-11, the-last-key render 2026-12-10): a line and the action beat right after it are
  // one exchange (a call and the answer to it: "Hey. Wrench. Seats." / "Marcus keeps walking."). A cut there ends a
  // clip on the cue with no answer and opens the next on a reaction to nothing seen. It weighs like a cut inside one
  // speaker's lines, and outranks the cut after a turn (a turn line split from its reaction is not a good turn cut).
  const exchange = cutOn(film);
  const cutKind = (c) => { // the cut after beat c
    if (c >= n) return 'scene_end';
    if (forced.has(c)) return 'forced';
    const x = scene.beats[c - 1]; const y = scene.beats[c];
    if (exchange && x.kind === 'line' && y.kind === 'action') return 'cue_response';
    if (turnBeats.has(c)) return 'turn';
    if (x.kind === 'line' && y.kind === 'line' && x.speaker === y.speaker) return 'mid_cue';
    return 'beat';
  };
  // Duration of beats a..b as a segment: the measured one, raised by an RM5 "extend" entry for exactly that range.
  const durationOf = (a, b, m = measure(a, b)) => {
    const ext = extend.find((e) => e.beats?.[0] === a && e.beats?.[1] === b);
    return ext ? Math.min(cfg.max_s, Math.max(m.duration, ext.duration_s)) : m.duration;
  };
  const crossesForced = (a, b) => { for (const c of forced) if (c >= a && c < b) return true; return false; };
  // Reference images a segment of beats a..b is expected to bind (an estimate: the Resolver decides from the shots):
  // everyone present at some beat of it, the location, and the props someone holds in it. Measured on the-thiefs-
  // daughter's 128 exports: mean error 1.6 images, under by 3 at most; the clip export checks the real count.
  const entities = (a, b) => {
    const out = new Set(); for (let x = a; x <= b; x++) for (const w of presentAt(contract, x)) out.add(w);
    if (contract.location?.id) out.add(contract.location.id);
    for (const p of contract.prop_states || []) if (p.beats?.[1] >= a && p.beats?.[0] <= b && String(p.holder ?? '').startsWith('CHAR-')) out.add(p.prop);
    return out;
  };
  return { cfg, secs, needs, n, turnBeats, forced, extend, sceneNeed, measure, cutKind, durationOf, crossesForced, entities };
}

function packScene(scene, contract, film, resegment = {}, given = null) {
  const model = sceneModel(scene, contract, film, resegment);
  const { cfg, secs, needs, n, forced, extend, sceneNeed, measure, cutKind } = model;
  // best[j]: best split of beats 1..j, compared lexicographically (also computed when the episode plan gives the
  // ranges: a range the scene alone would also cut keeps its need-packing notes, so its segment.json is unchanged).
  const best = Array(n + 1).fill(null); best[0] = { score: [0, 0, 0, 0, 0], prev: -1 };
  for (let j = 1; j <= n; j++) for (let i = 0; i < j; i++) {
    if (!best[i]) continue;
    let crosses = false; for (const c of forced) if (c > i && c < j) crosses = true;
    if (crosses) continue;
    const m = measure(i + 1, j);
    if (m.over.length && j - i > 1) continue;
    const k = cutKind(j);
    const short = m.duration < cfg.short_s && sceneNeed >= cfg.short_s ? 1 : 0;
    const s0 = best[i].score;
    const score = [s0[0] + 1, s0[1] + short, s0[2] + (k === 'mid_cue' || k === 'cue_response' ? 1 : 0), s0[3] - (k === 'turn' ? 1 : 0), s0[4] + (cfg.max_s - m.duration) ** 2];
    if (!best[j] || better(score, best[j].score)) best[j] = { score, prev: i };
  }
  const own = []; for (let j = n; j > 0; j = best[j].prev) own.unshift([best[j].prev + 1, j]);
  const isOwn = (a, b) => own.some(([x, y]) => x === a && y === b);
  let ranges = own;
  if (given) {
    ranges = given.map(([a, b]) => [a, b]);
    const okCover = ranges.length && ranges[0][0] === 1 && ranges[ranges.length - 1][1] === n && ranges.every(([a, b], k) => a <= b && (k === 0 || a === ranges[k - 1][1] + 1));
    if (!okCover) throw new Error(`${scene.key}: episode plan ranges ${JSON.stringify(given)} do not cover beats 1-${n}`);
  }
  return ranges.map(([a, b], idx) => {
    const m = measure(a, b);
    const ext = extend.find((e) => e.beats?.[0] === a && e.beats?.[1] === b);
    const duration = ext ? Math.min(cfg.max_s, Math.max(m.duration, ext.duration_s)) : m.duration;
    const id = `${scene.key}-${String.fromCharCode(65 + idx)}`;
    const beatsList = []; for (let x = a; x <= b; x++) beatsList.push(x);
    const notes = [];
    if (m.over.length) notes.push(`single beat over a limit: ${m.over.join('; ')}`);
    if (duration < cfg.short_s && given && !isOwn(a, b) && sceneNeed >= cfg.short_s) notes.push('short: cut so that the scene shares a clip with the scene before or after it (episode-packing)');
    else if (duration < cfg.short_s) {
      if (sceneNeed < cfg.short_s) notes.push(`short: the whole scene needs ${r1(sceneNeed)} s`);
      else if (sceneNeed > cfg.max_s) notes.push(`short: the scene needs ${r1(sceneNeed)} s > ${cfg.max_s} s, so it is split, and no split with this many segments keeps every part at ${cfg.short_s} s or more`);
      else {
        const whole = measure(1, n);
        notes.push(`short: the whole scene in one segment would break ${whole.over.join('; ') || 'a forced cut'}`);
      }
    }
    if (ext) notes.push(`extended to ${ext.duration_s} s by RM5 feedback`);
    return describe(scene, contract, secs, id, beatsList, duration, {
      packing: { algorithm: 'need-packing', need_s: m.need, opening_s: cfg.segment_open_s, cut_after: cutKind(b), load: m.load, notes,
        beat_needs: needs.slice(a - 1, b).filter((x) => x.why.length).map((x) => ({ beat: x.beat, need_s: x.need_s, why: x.why.join('; ') })) },
    });
  });
}

// ---- Episode packing (film.json segment.algorithm = "episode-packing", Owner unlock 2026-11-29) --------------
// A clip is the render unit: 1..max_segments segments of consecutive scenes of ONE episode, joined by hard cuts
// (src/clips.mjs; tested on video, _experiments/joined-clips-test-2026-11-29/REVIEW.md). A segment stays inside
// one scene (same schema, same Director files). This planner chooses the segment cuts of every scene of an
// episode together, so the tail of one scene and the head of the next can share a clip:
// 1. Every part of a clip is a feasible need-packing segment (same need model, same limits, beat boundaries only,
//    forced cuts kept, RM5 "extend" durations used). A clip holds at most one part per scene.
// 2. A clip of 2+ parts also fits: the sum of part durations <= clips.max_s; the summed loads (speech, turns,
//    action beats, lines) <= the segment limits; the predicted prompt <= clips.max_prompt_chars; the estimated
//    reference images <= clips.max_images (and the route's limit).
// 3. Dynamic programming over the episode's beats picks, in this order: the fewest clips; the fewest segments
//    whose beats differ from `keep` (the segments already on disk, so the fewest Director files to redo); the
//    fewest avoidable short segments; the fewest cuts inside one speaker's lines (cut v1: or between a line and the action beat after it); the most cuts after a turn;
//    the fullest clips.
// Scenes without a valid contract break the episode into runs; a clip never spans them.
export const CLIP_DEFAULTS = { max_segments: 2, max_images: 10, max_prompt_chars: 7200, join_same_scene: false };

export function clipConfig(film) {
  const pc = packingConfig(film); const c = film.clips || {};
  // Cut v1: a clip has the same prompt budget as a segment (one number, CUT_PACKING).
  return { ...CLIP_DEFAULTS, ...(cutOn(film) ? { max_prompt_chars: pc.limits.prompt_chars } : {}), max_s: pc.max_s, ...c, limits: { ...pc.limits, ...(c.limits || {}) } };
}

// disk(scene): the segments of that scene already compiled on disk, [{ beats: [a, b], images: [image ids], chars,
// predicted }] (the runner reads them from segments/<SEG>/prompt.ir.json and segment.json). Images are counted per entity (a look suffix "@x" is dropped).
// A range on disk counts its real images. A new range counts the estimate plus the real images of every segment on
// disk that overlaps it: an estimate can only be too high, never lower than what the Director files already show, so
// a re-cut is chosen only when it still fits once planned (an optimistic estimate made the plan swing between runs).
// Prompt length the same way: a range on disk counts its compiled length; a new range counts the model's prediction
// times this film's median ratio of compiled to predicted length (1 with fewer than 5 compiled segments). The joined
// prompt is the sum of its parts plus JOIN_CHARS (measured on the-thiefs-daughter's 16 joins: -515..+101).
const JOIN_CHARS = 150;
// locked (S8, render ledger): { fixed: Map(scene -> [{a, b}]), groups: [['scene:a-b', ...]] }. A rendered clip is
// immutable: a candidate that touches a locked range must be exactly one locked clip (same segments, same join), and
// that clip needs no budget check (it was rendered as it is). No plan that keeps them all = stop (Owner decides).
export function planEpisodes({ film, script, contracts, scenes, resegment = {}, keep = new Set(), maxImages = null, disk = null, locked = null }) {
  const entityOf = (id) => String(id).split('@')[0];
  const imagesOf = (r, a, b) => {
    const on = disk?.(r.key) || [];
    const exact = on.find((d) => d.beats[0] === a && d.beats[1] === b);
    if (exact) return exact.images.map(entityOf);
    const out = new Set(r.m.entities(a, b));
    for (const d of on) if (d.beats[1] >= a && d.beats[0] <= b) for (const i of d.images) out.add(entityOf(i));
    return [...out];
  };
  const ratios = scenes.flatMap((k) => disk?.(k) || []).filter((d) => d.chars && d.predicted).map((d) => d.chars / d.predicted).sort((x, y) => x - y);
  const charRatio = ratios.length >= 5 ? ratios[Math.floor(ratios.length / 2)] : 1;
  const charsOf = (r, a, b, m) => { const exact = (disk?.(r.key) || []).find((d) => d.beats[0] === a && d.beats[1] === b && d.chars); return exact ? exact.chars : m.load.predicted_prompt_chars * charRatio; };
  const cc = clipConfig(film);
  const maxImg = Math.min(cc.max_images, maxImages ?? Infinity);
  const LOADS = ['speech_s', 'turns', 'action_beats', 'lines'];
  const runs = []; let cur = [];
  for (const key of scenes) {
    const scene = script.scenes.find((s) => s.key === key); const contract = contracts.get(key);
    const ep = scene?.episode ?? key.split('-')[0];
    // clips.cross_episode (Owner 2026-12-11, HJ-Happywan "phương án B"): a clip may hold the end of one episode and
    // the start of the next (the editor cuts at the hard cut the prompt names); otherwise an episode is its own run.
    if (cur.length && (!scene || !contract || (!cc.cross_episode && cur[0].ep !== ep))) { runs.push(cur); cur = []; }
    if (scene && contract) cur.push({ key, ep, scene, contract, m: sceneModel(scene, contract, film, resegment) });
  }
  if (cur.length) runs.push(cur);

  const ranges = new Map(); const clips = [];
  for (const run of runs) {
    const flat = run.flatMap((r, si) => r.scene.beats.map((b) => ({ si, n: b.n })));
    const N = flat.length;
    const best = Array(N + 1).fill(null); best[0] = { score: [0, 0, 0, 0, 0, 0], prev: -1, parts: [] };
    for (let j = 1; j <= N; j++) {
      const parts = [];
      for (let i = j - 1; i >= 0; i--) {
        const f = flat[i]; const first = parts[0];
        if (first && first.si === f.si) first.a = f.n; else parts.unshift({ si: f.si, a: f.n, b: f.n });
        if (parts.length > cc.max_segments) break;
        if (!best[i]) continue;
        let lockedExact = false;
        if (locked) {
          const keys = parts.map((p) => `${run[p.si].key}:${p.a}-${p.b}`);
          const touch = parts.some((p) => (locked.fixed.get(run[p.si].key) || []).some((f) => f.a <= p.b && f.b >= p.a));
          if (touch) { lockedExact = locked.groups.some((g) => g.length === keys.length && g.every((x, q) => x === keys[q])); if (!lockedExact) continue; }
        }
        const measured = []; let dur = 0; let feasible = true;
        for (const p of parts) {
          const r = run[p.si]; const m = r.m.measure(p.a, p.b);
          if (!lockedExact && (r.m.crossesForced(p.a, p.b) || (m.over.length && p.b > p.a))) { feasible = false; break; }
          const d = r.m.durationOf(p.a, p.b, m); dur += d; measured.push({ p: { ...p }, m, d, r });
        }
        if (!feasible) continue;
        if (parts.length > 1 && !lockedExact) {
          if (dur > cc.max_s) break; // more beats only add seconds
          if (measured.some((x) => x.m.over.length)) continue; // a single beat over a limit stays alone
          if (LOADS.some((k) => cc.limits[k] != null && measured.reduce((t, x) => t + x.m.load[k], 0) > cc.limits[k])) continue;
          if (measured.reduce((t, x) => t + charsOf(x.r, x.p.a, x.p.b, x.m), 0) + JOIN_CHARS > (cc.max_prompt_chars ?? Infinity)) continue;
          const ents = new Set(); for (const x of measured) for (const e of imagesOf(x.r, x.p.a, x.p.b)) ents.add(e);
          if (ents.size > maxImg) continue;
        }
        let changed = 0; let short = 0; let mid = 0; let turn = 0;
        for (const { p, d, r } of measured) {
          if (!keep.has(`${r.key}:${p.a}-${p.b}`)) changed++;
          if (d < r.m.cfg.short_s && r.m.sceneNeed >= r.m.cfg.short_s) short++;
          const k = r.m.cutKind(p.b); if (k === 'mid_cue' || k === 'cue_response') mid++; if (k === 'turn') turn++;
        }
        const s0 = best[i].score;
        const score = [s0[0] + 1, s0[1] + changed, s0[2] + short, s0[3] + mid, s0[4] - turn, s0[5] + (cc.max_s - Math.min(dur, cc.max_s)) ** 2];
        if (!best[j] || better(score, best[j].score)) best[j] = { score, prev: i, parts: measured.map((x) => ({ scene: x.r.key, beats: [x.p.a, x.p.b], duration_s: x.d })), dur };
      }
    }
    if (!best[N]) throw new Error(`LOCKED: no episode plan of ${run[0].ep} keeps every rendered clip of the render ledger as it is; the clip cuts would have to change. Stop: the Owner decides (unlock a clip by name, or revert the change).`);
    const picked = []; for (let j = N; j > 0; j = best[j].prev) picked.unshift(best[j]);
    for (const c of picked) {
      clips.push({ episode: run[0].ep, parts: c.parts, duration_s: c.dur });
      for (const p of c.parts) { if (!ranges.has(p.scene)) ranges.set(p.scene, []); ranges.get(p.scene).push(p.beats); }
    }
  }
  return { ranges, clips, config: cc };
}
