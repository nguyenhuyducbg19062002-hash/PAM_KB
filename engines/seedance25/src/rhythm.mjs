// The time plan of a segment (rhythm.json), written by the director together with the shots. What is checked is what the
// seconds depend on: every line and every action once, and enough time for the words. How the story beats is the director's.
import { words, issue } from './util.mjs';

// The seconds the beats take: beats that play at the same time (`may_share_shot_with`) count once, as long as the longest
// of them; lines are said one after another, so the lines of such a group are added up and never hidden in it.
export function rhythmSeconds(beats) {
  const by = new Map(beats.map((b) => [b.id, b])); const groups = [];
  const near = new Map(beats.map((b) => [b, []]));
  for (const b of beats) { const h = by.get(b.may_share_shot_with); if (h && h !== b) { near.get(b).push(h); near.get(h)?.push(b); } }
  const seen = new Set();
  for (const b of beats) { if (seen.has(b)) continue; const g = [b]; seen.add(b); for (const x of g) for (const y of near.get(x)) if (!seen.has(y)) { seen.add(y); g.push(y); } groups.push(g); }
  const s = (b) => b.est_s || 0; const said = (b) => (b.lines || []).length > 0;
  return Math.round(groups.reduce((t, g) => t + Math.max(g.filter(said).reduce((a, b) => a + s(b), 0), ...g.filter((b) => !said(b)).map(s)), 0) * 10) / 10;
}

export function validateRhythm(r, seg, scene, film) {
  const E = []; const W = [];
  const at = (w) => `segments/${seg.segment}/rhythm.json${w ? ' ' + w : ''}`;
  const [from, to] = seg.beats;
  if (r.schema !== 'rhythm-map/1') E.push(issue('RM0', at('schema'), 'schema must be "rhythm-map/1"'));
  if (r.segment !== seg.segment) E.push(issue('RM0', at('segment'), `segment must be "${seg.segment}"`));
  const beats = Array.isArray(r.beats) ? r.beats : [];
  if (!beats.length) E.push(issue('RM0', at('beats'), 'no beats'));
  const ids = new Set();
  for (const b of beats) {
    if (!b.id || ids.has(b.id)) E.push(issue('RM0', at('beats'), `missing or duplicate id ${b.id}`));
    ids.add(b.id);
    if (!(b.est_s > 0)) E.push(issue('RM0', at(b.id), 'est_s must be > 0'));
    for (const n of b.source_beats || []) if (n < from || n > to) E.push(issue('RM2', at(b.id), `source beat ${n} outside segment ${from}-${to}`));
  }
  // RM2: every sentence of every line once; every action beat covered.
  const covered = new Map();
  for (const b of beats) for (const l of b.lines || []) for (const s of l.sentences || []) {
    const k = `${l.beat}.${s}`; covered.set(k, (covered.get(k) || 0) + 1);
  }
  for (const l of seg.lines) l.sentences.forEach((_, i) => {
    const k = `${l.beat}.${i + 1}`; const n = covered.get(k) || 0;
    if (n !== 1) E.push(issue('RM2', at('lines'), `line beat ${l.beat} sentence ${i + 1} is in ${n} rhythm beats (must be exactly 1)`));
    covered.delete(k);
  });
  for (const k of covered.keys()) E.push(issue('RM2', at('lines'), `rhythm cites ${k}, which is not a sentence of this segment`));
  for (const sb of scene.beats.filter((b) => b.kind === 'action' && b.n >= from && b.n <= to)) {
    if (!beats.some((b) => (b.source_beats || []).includes(sb.n))) E.push(issue('RM2', at('beats'), `script action beat ${sb.n} is not covered`));
  }
  // RM5: the segment's length is a limit (Owner 2026-12-28: a longer plan used to lengthen the segment by itself, so
  // no word on pace held). Shorter is free (a smaller duration_s); longer only through the contract's seconds.
  const total = rhythmSeconds(beats);
  let resegment = null;
  const min = film.segment?.min_s ?? 8; const limit = seg.limit_s ?? seg.duration_s;
  const refit = !E.length && Number.isInteger(r.duration_s) && r.duration_s !== seg.duration_s && r.duration_s <= limit && r.duration_s >= Math.max(min, total);
  if (total > limit) {
    E.push(issue('RM5', at('beats'), `beats need ${total} s but the segment has ${limit} s: show less, not faster: play a small act or a look under a line (may_share_shot_with), drop the way to an act and the second look at one thing. Only when an act of the script or a silence the scene is for cannot be played in its seconds, correct that beat in the contract (beat_timing: action_s, reaction_s)`));
  } else if ((r.duration_s !== seg.duration_s || total > seg.duration_s) && !refit) {
    E.push(issue('RM0', at('duration_s'), `duration_s must be the segment's ${limit} s, or fewer whole seconds that still hold the beats (${Math.max(min, Math.ceil(total))} s or more here)`));
  } else if (refit) {
    resegment = { total, fit: r.duration_s };
  } else if (beats.length && total < 0.85 * seg.duration_s) W.push(issue('RM5', at('beats'), `beats fill ${total} of ${seg.duration_s} s: the model improvises in the rest; a segment that needs less gets a smaller duration_s`));
  // RM6: the words fit the beat's seconds.
  for (const b of beats) {
    const w = (b.lines || []).reduce((a, l) => {
      const line = seg.lines.find((x) => x.beat === l.beat);
      return a + (line ? (l.sentences || []).reduce((s, i) => s + words(line.sentences[i - 1] || ''), 0) : 0);
    }, 0);
    if (w && b.est_s < w / film.speech_wps - 0.05) E.push(issue('RM6', at(b.id), `${w} words need ${(w / film.speech_wps).toFixed(1)} s; est_s is ${b.est_s}`));
  }
  // A length of the director's is taken only from a time plan with no fault: every line and action in it, each with its seconds.
  if (resegment?.fit) { if (E.length) resegment = null; E.push(issue('RM0', at('duration_s'), `duration_s is ${r.duration_s} s and the segment has ${seg.duration_s} s: it is changed once its beats are right`)); }
  return { errors: E, warnings: W, resegment, total };
}
