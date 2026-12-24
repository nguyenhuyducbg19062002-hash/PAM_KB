// The time plan of a segment (rhythm.json), written by the director together with the shots. What is checked is what the
// seconds depend on: every line and every action once, and enough time for the words. How the story beats is the director's.
import { words, issue } from './util.mjs';

export function validateRhythm(r, seg, scene, film) {
  const E = []; const W = [];
  const at = (w) => `segments/${seg.segment}/rhythm.json${w ? ' ' + w : ''}`;
  const [from, to] = seg.beats;
  if (r.schema !== 'rhythm-map/1') E.push(issue('RM0', at('schema'), 'schema must be "rhythm-map/1"'));
  if (r.segment !== seg.segment) E.push(issue('RM0', at('segment'), `segment must be "${seg.segment}"`));
  if (r.duration_s !== seg.duration_s) E.push(issue('RM0', at('duration_s'), `duration_s must equal the segment duration ${seg.duration_s}`));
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
  // RM5: what the beats need against the segment's length; shared beats count once. The runner extends or re-cuts.
  const shared = new Set(beats.filter((b) => b.may_share_shot_with && ids.has(b.may_share_shot_with)).map((b) => b.id));
  const total = Math.round(beats.filter((b) => !shared.has(b.id)).reduce((a, b) => a + (b.est_s || 0), 0) * 10) / 10;
  let resegment = null;
  if (total > seg.duration_s) {
    E.push(issue('RM5', at('beats'), `beats need ${total} s but the segment has ${seg.duration_s} s: the segment is extended or re-cut, not squeezed`));
    resegment = { total };
  } else if (beats.length && total < 0.85 * seg.duration_s) W.push(issue('RM5', at('beats'), `beats fill ${total} of ${seg.duration_s} s: the model improvises in the rest`));
  // RM6: the words fit the beat's seconds.
  for (const b of beats) {
    const w = (b.lines || []).reduce((a, l) => {
      const line = seg.lines.find((x) => x.beat === l.beat);
      return a + (line ? (l.sentences || []).reduce((s, i) => s + words(line.sentences[i - 1] || ''), 0) : 0);
    }, 0);
    if (w && b.est_s < w / film.speech_wps - 0.05) E.push(issue('RM6', at(b.id), `${w} words need ${(w / film.speech_wps).toFixed(1)} s; est_s is ${b.est_s}`));
  }
  return { errors: E, warnings: W, resegment, total };
}

// Split proposal when RM5 fails: the beat boundary nearest the middle of the content.
export function proposeSplit(seg, scene, secsByBeat) {
  const [from, to] = seg.beats;
  if (from === to) return null;
  const total = secsByBeat.slice(from - 1, to).reduce((a, b) => a + b, 0);
  let acc = 0; let best = null; let bestD = Infinity;
  for (let n = from; n < to; n++) { acc += secsByBeat[n - 1]; const d = Math.abs(acc - total / 2); if (d < bestD) { bestD = d; best = n; } }
  return best;
}
