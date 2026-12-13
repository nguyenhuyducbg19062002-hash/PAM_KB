// M4 Emotional Beat & Rhythm Map: validator (RM1-RM7) + brief. The map itself is LLM-written.
import { words, issue, norm } from './util.mjs';
import { presentAt } from './contract.mjs';

export const KINDS = ['hook', 'line', 'action', 'required_reaction', 'pressure', 'information', 'humiliation_peak',
  'state_change', 'resistance', 'power_reversal', 'payoff', 'cliffhanger', 'breath'];
export const KIND_NOTES = {
  state_change: "someone's feeling changes; the balance of power does not",
  resistance: 'the weaker side refuses or defies; the stronger side still holds its tools',
  power_reversal: 'the ability to impose passes to the other side inside this segment; needs verbatim evidence and a contract turn of type power_reversal',
  payoff: 'something set up earlier is paid off; needs setup_beats (or setup_note when the setup is in an earlier scene)',
};
const TEMPI = ['quick', 'normal', 'hold'];
// RM3: which beat kinds can carry each contract turn type (a refusal is never a power_reversal).
export const TURN_KINDS = {
  information: ['information', 'pressure', 'humiliation_peak', 'cliffhanger'],
  pressure: ['pressure', 'humiliation_peak', 'cliffhanger'],
  state_change: ['state_change', 'payoff', 'cliffhanger'],
  resistance: ['resistance', 'payoff'],
  power_reversal: ['power_reversal'],
  relationship: ['state_change', 'resistance', 'payoff', 'cliffhanger'],
};

export function validateRhythm(r, seg, contract, scene, film) {
  const E = []; const W = [];
  const at = (w) => `segments/${seg.segment}/rhythm.json${w ? ' ' + w : ''}`;
  const [from, to] = seg.beats;
  const wps = film.speech_wps;
  if (r.schema !== 'rhythm-map/1') E.push(issue('RM0', at('schema'), 'schema must be "rhythm-map/1"'));
  if (r.segment !== seg.segment) E.push(issue('RM0', at('segment'), `segment must be "${seg.segment}"`));
  if (r.duration_s !== seg.duration_s) E.push(issue('RM0', at('duration_s'), `duration_s must equal the segment duration ${seg.duration_s}`));
  const beats = r.beats || [];
  const ids = new Set();
  for (const b of beats) {
    if (!b.id || ids.has(b.id)) E.push(issue('RM0', at('beats'), `missing or duplicate id ${b.id}`));
    ids.add(b.id);
    if (!KINDS.includes(b.kind)) E.push(issue('RM0', at(b.id), `kind "${b.kind}" not in ${KINDS.join('|')}`));
    if (!TEMPI.includes(b.tempo)) E.push(issue('RM0', at(b.id), 'tempo must be quick|normal|hold'));
    if (b.origin && !['script', 'director'].includes(b.origin)) E.push(issue('RM0', at(b.id), 'origin must be script|director'));
    // RM1
    if (words(b.function) < 6) E.push(issue('RM1', at(b.id), 'function must say what the audience must notice (>= 6 words)'));
    const src = b.source_beats || [];
    if (!src.length && !['required_reaction', 'breath'].includes(b.kind)) E.push(issue('RM1', at(b.id), 'beat needs source_beats (only required_reaction and breath may have none)'));
    for (const n of src) if (n < from || n > to) E.push(issue('RM1', at(b.id), `source beat ${n} outside segment ${from}-${to}`));
    if (!(b.est_s > 0)) E.push(issue('RM0', at(b.id), 'est_s must be > 0'));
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
  // RM3
  if (beats[0]?.kind !== 'hook') E.push(issue('RM3', at('beats[0]'), 'first beat must be the hook'));
  for (const t of seg.turns) {
    const fits = TURN_KINDS[t.type] || [];
    if (!beats.some((b) => (b.source_beats || []).includes(t.beat) && fits.includes(b.kind))) {
      E.push(issue('RM3', at('beats'), `turn at beat ${t.beat} (${t.type}) must be carried by a beat of kind ${fits.join('|')} with source_beats including ${t.beat}`));
    }
  }
  // RM4: every present character has a required reaction or a stated reason.
  const present = presentAt(contract, to);
  const req = r.required_reactions || {};
  const noReact = new Map((r.no_reaction || []).map((n) => [n.who, n.why]));
  for (const who of present) {
    const list = req[who] || [];
    if (!list.length && !noReact.get(who)) E.push(issue('RM4', at('required_reactions'), `${who} is present: list a required reaction or a no_reaction reason`));
    for (const id of list) if (!ids.has(id)) E.push(issue('RM4', at('required_reactions'), `${who}: unknown beat ${id}`));
  }
  // RM5: feasibility; shared beats count once.
  const shared = new Set(beats.filter((b) => b.may_share_shot_with && ids.has(b.may_share_shot_with)).map((b) => b.id));
  const total = Math.round(beats.filter((b) => !shared.has(b.id)).reduce((a, b) => a + (b.est_s || 0), 0) * 10) / 10;
  let resegment = null;
  if (total > seg.duration_s) {
    E.push(issue('RM5', at('beats'), `beats need ${total} s but the segment has ${seg.duration_s} s: the segment is re-cut, not squeezed`));
    resegment = { total };
  } else if (total < 0.85 * seg.duration_s) {
    W.push(issue('RM5', at('beats'), `beats fill ${total} of ${seg.duration_s} s: a sparse window lets the model improvise`));
  }
  // RM6
  for (const b of beats) {
    if (b.tempo === 'hold' && b.est_s < 2) E.push(issue('RM6', at(b.id), 'a hold beat must be at least 2 s'));
    const w = (b.lines || []).reduce((a, l) => {
      const line = seg.lines.find((x) => x.beat === l.beat);
      return a + (line ? (l.sentences || []).reduce((s, i) => s + words(line.sentences[i - 1] || ''), 0) : 0);
    }, 0);
    if (w && b.est_s < w / wps - 0.05) E.push(issue('RM6', at(b.id), `${w} words need ${(w / wps).toFixed(1)} s; est_s is ${b.est_s}`));
  }
  // RM7: four kinds of change kept apart.
  const segText = norm(scene.beats.filter((b) => b.n >= from && b.n <= to).map((b) => b.text).join(' '));
  for (const b of beats) {
    if (b.kind === 'power_reversal') {
      if (!b.evidence || !segText.includes(norm(b.evidence))) E.push(issue('RM7', at(b.id), 'power_reversal needs verbatim "evidence" from this segment; a refusal alone is resistance'));
      const turn = (contract.emotional_turns || []).find((t) => t.type === 'power_reversal' && (b.source_beats || []).includes(t.beat));
      if (!turn) E.push(issue('RM7', at(b.id), 'power_reversal needs a contract turn of type power_reversal on one of its source beats'));
    }
    if (b.kind === 'payoff' && !(b.setup_beats?.length || b.setup_note)) E.push(issue('RM7', at(b.id), 'payoff needs setup_beats or setup_note'));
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

export function rhythmBrief(seg, contract, scene, film) {
  const [from, to] = seg.beats;
  const beatLines = scene.beats.filter((b) => b.n >= from && b.n <= to).map((b) => {
    if (b.kind === 'action') return `- beat ${b.n} ACTION (${contract.beat_timing.find((t) => t.beat === b.n)?.action_s ?? '?'} s): ${b.text}`;
    const l = seg.lines.find((x) => x.beat === b.n);
    return `- beat ${b.n} LINE ${b.speakerLabel}${b.parenthetical ? ` (${b.parenthetical})` : ''}, ${l.words} words ≈ ${l.est_s} s:\n` + l.sentences.map((s, i) => `    sentence ${i + 1}: "${s}"`).join('\n');
  }).join('\n');
  const pos = (contract.staging.positions || []).map((p) => `- ${p.who}: ${p.text}${p.from_beat ? ` (from beat ${p.from_beat})` : ''}`).join('\n');
  return `# Brief: Rhythm Map ${seg.segment}

Write \`segments/${seg.segment}/rhythm.json\`. Decide what the audience must feel and when, before any shot exists.
Duration: ${seg.duration_s} s (speech ≈ ${seg.estimate.speech_s} s, scripted action ≈ ${seg.estimate.action_s} s).
Scene ${scene.key}: ${scene.heading}. Audience goal: ${contract.audience}

## Script beats ${from}-${to}
${beatLines}

## Staging (fixed by the Scene Contract)
${pos}

## Turns in this segment
${seg.turns.map((t) => `- beat ${t.beat} ${t.type}: ${t.what}`).join('\n') || '- none'}

## Inner life
${(contract.inner || []).map((i) => `- ${i.who}: wants ${i.wants}; hides ${i.hides}`).join('\n') || '- none'}

## Rules
- Beat kinds: ${KINDS.join(', ')}. Keep four kinds of change apart:
${Object.entries(KIND_NOTES).map(([k, v]) => `  - ${k}: ${v}`).join('\n')}
  Do not label resistance as power_reversal. Do not add events to make one.
- Each beat: {id, kind, origin ("script" if the script has it, "director" for a reaction you read into the scene), who, function (what the audience must notice, >= 6 words), source_beats, lines [{beat, sentences:[...]}], tempo quick|normal|hold, est_s, may_share_shot_with?, evidence? (power_reversal), setup_beats?/setup_note? (payoff)}.
- First beat is the hook. Every sentence above belongs to exactly one beat; every ACTION beat is covered.
- Each turn above is carried by a beat whose source_beats include the turn's beat and whose kind fits the turn: ${Object.entries(TURN_KINDS).map(([k, v]) => `${k} → ${v.join('/')}`).join('; ')}.
- \`required_reactions\` {who: [beat ids]} for every character present (${presentAt(contract, to).join(', ')}), or \`no_reaction\` [{who, why}]. A reaction may be carried inside another beat (list that beat's id) but must be readable, not only present: say in \`function\` where it shows (eyes, face, hands, shoulders, posture, a movement). A reaction carried by hands, posture or movement rather than the face sets \`readable: "body"\` on its own beat.
- Σ est_s (beats with may_share_shot_with count once) ≤ ${seg.duration_s} s; if it cannot fit, say so in feasibility: the segment is re-cut, never squeezed. A hold beat ≥ 2 s; a line beat ≥ words / ${film.speech_wps} s.
- Also: \`scene_type\` (short label), \`dialogue\` {words, est_speech_s, share_of_runtime}, \`feasibility\` {fits, notes}.
`;
}
