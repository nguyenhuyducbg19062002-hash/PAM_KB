// M5 knowledge router (code). Signals come from the Rhythm Map, not only from the contract.
// cards = core (+ rhythm-and-cutting unless one-take) + the best 3 matches; total <= 6 KB.
import { readText, exists, join } from './util.mjs';
import { presentAt } from './contract.mjs';

const MAX_EXTRA = 3;
const MAX_BYTES = 6 * 1024;

// always: cards loaded for every segment of a film on top of the 6 KB budget (space3d v1: camera-placement).
export function route(rhythm, seg, contract, cardsDir, { always = [] } = {}) {
  const kinds = new Set((rhythm.beats || []).map((b) => b.kind));
  const nReq = Object.values(rhythm.required_reactions || {}).flat().length;
  const people = presentAt(contract, seg.beats[1]);
  const speakers = new Set(seg.lines.map((l) => l.speaker));
  const roles = new Map((contract.characters || []).map((c) => [c.id, c.role]));
  const speechShare = seg.estimate.speech_s / seg.duration_s;
  const turnTypes = new Set(seg.turns.map((t) => t.type));
  const signals = {
    scene_type: rhythm.scene_type, kinds: [...kinds], required_reactions: nReq, people: people.length,
    speech_share: Math.round(speechShare * 100) / 100, turn_types: [...turnTypes],
    sensitive: (contract.sensitive || []).length > 0, failure_flags: contract.failure_flags || [],
  };
  const candidates = [
    { card: 'humiliation-resistance', score: 3, when: kinds.has('humiliation_peak') && kinds.has('resistance'), why: 'humiliation_peak + resistance in the Rhythm Map' },
    { card: 'power-reversal', score: 3, when: kinds.has('power_reversal'), why: 'power_reversal beat (passed RM7)' },
    { card: 'reaction-coverage', score: 2, when: nReq >= 2, why: `${nReq} required reactions` },
    { card: 'quiet-two-hander', score: 2, when: people.length === 2 && !kinds.has('resistance') && !kinds.has('power_reversal') && !kinds.has('humiliation_peak') && speechShare < 0.5, why: 'two people, no power shift, low speech' },
    { card: 'confrontation', score: 1, when: turnTypes.has('resistance') || turnTypes.has('power_reversal') || [...speakers].some((s) => /antagonist/.test(roles.get(s) || '')) && [...speakers].some((s) => /protagonist/.test(roles.get(s) || '')), why: 'protagonist and antagonist both speak / resistance turn' },
  ];
  const matched = candidates.filter((c) => c.when);
  const extra = matched.slice(0, MAX_EXTRA);
  const dropped = matched.slice(MAX_EXTRA).map((c) => ({ card: c.card, why: `matched (${c.why}) but over the ${MAX_EXTRA}-card limit; lower score` }));
  const cards = ['core'];
  if (rhythm.scene_type !== 'one-take') cards.push('rhythm-and-cutting');
  if (signals.failure_flags.length) cards.push('failure-guards');
  cards.push(...extra.map((c) => c.card));
  let budget = MAX_BYTES;
  for (const c of always) { const p = join(cardsDir, `${c}.md`); if (exists(p)) { cards.splice(1, 0, c); budget += Buffer.byteLength(readText(p).trim()) + 2; } }
  let text = ''; const loaded = [];
  for (const c of cards) {
    const p = join(cardsDir, `${c}.md`);
    if (!exists(p)) { dropped.push({ card: c, why: 'card file missing' }); continue; }
    const t = readText(p).trim();
    if (Buffer.byteLength(text + t) > budget) { dropped.push({ card: c, why: 'over the 6 KB budget' }); continue; }
    text += (text ? '\n\n' : '') + t; loaded.push(c);
  }
  const notMatched = candidates.filter((c) => !c.when).map((c) => c.card);
  return { log: { schema: 'knowledge-log/1', segment: seg.segment, signals, loaded, dropped, not_matched: notMatched, bytes: Buffer.byteLength(text), reasons: Object.fromEntries(extra.map((c) => [c.card, c.why])) }, text };
}
