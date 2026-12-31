// Story and continuity checks of a compiled segment (code over the pipeline's own data: contract, ledger slice, Rhythm
// Map, Shot Plan, compiled prompt). They ask whether the audience can follow what happens: a cause before its effect, an
// object the scene turns on in frame, a posture, a prop or a person that does not jump at a cut, an action that has its
// time. Whether the acting is good is never asked here: it is the director's, and it is judged on the video.
// Every finding carries its evidence and one level (src/gate.mjs): BLOCK, HOLD or NOTE. Nothing here knows a film.
import { fingerprint } from './chain.mjs';
import { norm, issue, sha256, callName } from './util.mjs';
import { opCost, screenTextBeats } from './objstate.mjs';

export const CODES = ['WRONG_PERSON', 'MISSING_TRIGGER', 'MISSING_ACTION_LINK', 'INVISIBLE_STORY_EVIDENCE',
  'POSE_DISCONTINUITY', 'PROP_STATE_DISCONTINUITY', 'PRESENCE_DISCONTINUITY', 'UNCLEAR_TIME_OR_LOCATION_SHIFT', 'SHOT_OVERLOAD', 'REACTION_CUT_TOO_EARLY',
  'WARDROBE_GAP'];

// ---- general vocabulary -----------------------------------------------------------------------------------------
// Zones where a person is seated unless told otherwise (a bench, a desk, a table ...). A different posture there
// must be said in a shot, not only in the Opening state (the model takes the zone's default).
export const SEAT_ZONES = ['bench', 'desk', 'table', 'seats', 'seat', 'booth', 'daybed', 'cabin', 'visitor', 'sofa', 'couch', 'bed', 'chair', 'pew', 'car', 'stool', 'dining'];
// Present forms only: "where Amelia sat" is the past, not her posture now.
const POSTURE_WORD = [
  ['sitting', /\b(sits|sitting|seated)\b/i], ['standing', /\b(stands|standing|on (?:his|her|their) feet)\b/i],
  ['kneeling', /\b(kneels|kneeling|on (?:his|her|their) knees)\b/i], ['lying', /\b(lies|lying)\b/i],
];
// Between a person and their posture word only these may stand ("Adrian Thorne seated", "she is still kneeling");
// anything else means the word has another subject ("the letter lies", "the minute hand sits").
const SUBJECT_GAP = /^(?:\s*,?\s*(?:is|are|was|still|now|also|then|remains|stays|already|alone|just|half|right|back|quietly|\w+ly)\b)*\s*,?\s*$/i;
const POSTURE_CHANGE = /\b(rises?|rising|gets? up|getting up|stands? up|standing up|sits? down|sitting down|sinks? (?:into|onto|down)|drops? (?:to|onto) (?:his|her|their) knees|kneels? down|lies? down|sits? up)\b/i;
const GROUP_RE = /\b(crowds?|guests|audience|spectators|onlookers|bystanders|passers-?by|bidders|buyers|diners|patrons|customers|shoppers|passengers|commuters|reporters|journalists|photographers|the press|paparazzi|jury|jurors|congregation|mourners|students|workers|dealers|investors|fans|everyone|everybody|(?:back|front|middle) row|rows of (?:people|guests|bidders|seats filled))\b/i;
const PEOPLE_RE = /\b(people|guests|crowds?|bidders|buyers|audience|men|women|figures|strangers|customers|diners|passengers|reporters|photographers|officers|staff|dealers|investors|onlookers|spectators|attendees|bystanders|patrons|students|workers|fans|jurors|mourners|collectors|room full)\b/i;
// A person the cast does not list ("a bidder", "the waiter"): a pronoun may be theirs.
const GENERIC_PERSON = /\b(man|men|woman|women|boy|girl|guy|lady|gentleman|person|someone|somebody|stranger|figure|child|kid|waiter|waitress|guard|officer|driver|clerk|customer|vendor|worker|nurse|doctor|bartender|attendant|assistant|servant|maid|cop|soldier|bidders?|buyers?|guests?|crowd|audience|people)\b/i;
const TIME_RE =/\b(night(?:time|fall)?|midnight|dawn|sunrise|morning|noon|afternoon|dusk|sunset|evening|twilight|later|next day|hours later|days later|darkness|dark (?:window|room|street|glass)|window(?:s)? (?:is |are )?dark|lamplight|lamp(?:s)? (?:is |are )?(?:on|lit)|lit lamp|moonlight|daylight|sunlight|streetlights?|first light|grey light|blue light|clock)\b/i;
const HANDLING = /\b(picks? up|puts?|sets? (?:down|on)|drops?|takes?|lifts?|opens?|closes?|shuts?|locks?|unlocks?|types?|swipes?|tears?|hands (?:over|it|her|him)|slides?|pulls?|pushes?|throws?|tosses?|grabs?|snatches?|presses?|writes?|signs?|dumps?|yanks?|pockets?|unscrews?|unfolds?|folds?|flips?|buttons?|catches?|shoves?|pours?|dials?|stamps?|unhooks?|hooks?|wraps?|slips? (?:off|on)|turns? (?:it|over))\b/gi;
const ACTION_VERB = /\b(picks?|puts?|sets?|drops?|takes?|lifts?|opens?|closes?|shuts?|locks?|unlocks?|types?|swipes?|tears?|hands?|gives?|slides?|pulls?|pushes?|throws?|tosses?|grabs?|snatches?|presses?|writes?|signs?|stamps?|dumps?|yanks?|pockets?|unfolds?|folds?|flips?|catches?|shoves?|pours?|drinks?|dials?|unhooks?|hooks?|wraps?|slips?|crosses|walks?|steps?|runs?|enters?|leaves|exits?|sits?|stands?|kneels?|rises?|kisses?|hugs?|embraces?|slaps?|shakes?|rubs?|guides?|files?|turns?|holds?|reaches?|hammers?|strikes?|falls?|bangs?|knocks?|swings?)\b/i;
const FAST = /\b(runs?|running|rush(?:es|ing)?|hurr(?:y|ies|ying)|bolts?|lunges?|lunging|dash(?:es)?|races?|sprints?|charges?|scrambles?|strides?)\b/i;
const SLOW = /\b(strolls?|strolling|ambles?|unhurried|slowly|saunters?|wanders?)\b/i;
const GARMENTS = ['coat', 'overcoat', 'raincoat', 'jacket', 'windbreaker', 'cardigan', 'sweater', 'hoodie', 'vest', 'gloves', 'glove', 'hat', 'cap', 'scarf', 'shawl', 'apron', 'tie', 'bow tie', 'shoes', 'boots', 'heels', 'dress', 'gown', 'suit', 'tuxedo', 'uniform', 'shirt', 'blouse', 'robe', 'veil', 'mask', 'glasses', 'sunglasses', 'badge', 'lanyard', 'belt', 'bag', 'purse', 'backpack', 'briefcase', 'keycard', 'wallet'];
export const FEAS = { posture: 1.2, handling: 0.8, speeds: { slow: 0.9, walk: 1.3, fast: 3.0 }, min_move_m: 1.5, speech_wps: 2.6, reaction_min_s: 0.5 };
const STOP = new Set('the a an and or but of to in on at by for with from into onto over under as is are was were be been his her their its this that these those then than so it he she they him them who what when where which while one not no just very only up out off back down away again still once more there here into without'.split(' '));

// ---- small helpers ------------------------------------------------------------------------------------------------
const isChar = (x) => typeof x === 'string' && x.startsWith('CHAR-');
const lower = (t) => norm(t).toLowerCase();
const stem = (w) => w.toLowerCase().replace(/'s$/, '').replace(/ies$/, '').replace(/(ing|ed|es|s)$/, '');
const contentWords = (t) => lower(t).replace(/[^a-z0-9' -]+/g, ' ').split(/[\s-]+/).map((w) => w.replace(/'s$|'$/, '')).filter((w) => w.length >= 3 && !STOP.has(w));
const idWords = (id) => String(id).replace(/^(CHAR|PROP|LOC)-/, '').toLowerCase().split('-').filter((w) => w.length >= 3);
const shotText = (s) => norm(`${s.framing || ''}. ${s.action || ''}. ${s.performance || ''}`);
const speechOf = (s, lines, wps) => (s.dialogue || []).reduce((t, d) => { const ln = lines.find((l) => l.beat === d.beat); return t + (d.sentences || []).reduce((u, n) => u + String(ln?.sentences?.[n - 1] || '').split(/\s+/).filter(Boolean).length, 0); }, 0) / wps;
const len = (s) => (s.t?.[1] ?? 0) - (s.t?.[0] ?? 0);

function people(contract, spec) {
  const all = new Map();
  for (const c of [...(spec?.characters || []), ...(contract?.characters || [])]) if (c?.id) all.set(c.id, c.name || all.get(c.id) || c.id);
  const re = new Map();
  // A name word two people share (a family name: four Mitchells) names neither of them (2026-12-02, the-empty-chair).
  const count = new Map();
  for (const name of all.values()) for (const w of new Set(String(name).replace(/^(Det|Mr|Mrs|Ms|Dr)\.?\s+/, '').split(/\s+/))) count.set(w, (count.get(w) || 0) + 1);
  for (const [id, name] of all) {
    const parts = String(name).replace(/^(Det|Mr|Mrs|Ms|Dr)\.?\s+/, '').split(/\s+/).filter((w) => w.length >= 3 && count.get(w) === 1);
    const alts = [...new Set([name, ...parts])].map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    re.set(id, new RegExp(`\\b(?:${alts.join('|')})\\b`));
  }
  // "his" / "her" read against the spec's subject line ("one adult woman, age 29"); unknown stays unknown.
  const sex = new Map((spec?.characters || []).map((c) => [c.id, /\b(woman|girl|female|lady)\b/i.test(c.subject || '') ? 'f' : /\b(man|boy|male)\b/i.test(c.subject || '') ? 'm' : null]));
  return { name: (id) => all.get(id) || id, re, sex: (id) => sex.get(id) || null };
}
// The owner of "in her hand" / "in his palm": the nearest name before it whose sex fits the pronoun.
function ownerOf(cl, i, pronoun, ids, P) {
  const want = /^her$/i.test(pronoun) ? 'f' : /^his$/i.test(pronoun) ? 'm' : null;
  const cands = nameHits(cl, ids, P).filter((n) => n.end <= i).sort((a, b) => b.end - a.end);
  return (want ? cands.find((n) => P.sex(n.w) === want) : cands[0])?.w || null;
}
// A seat by the anchor's own name when it names the seat itself ("client-chair", "holding-stool"), else by its zone
// ("bench", "desk"), else by the anchor's other words when no zone is known. A zone that is not a seat place with a
// seat word in the anchor name ("behind-desk" in "office", "foot-of-table" in "floor") is ambiguous: null, so the QC
// does not guess a default and the compiler (C3) always says the posture (QC calibration 2026-12-01: "table" /
// "visitor" in an anchor name made zone "floor" / "office" a seat place).
export const SEAT_OBJECTS = ['chair', 'armchair', 'stool', 'seat', 'seats', 'sofa', 'couch', 'bed', 'daybed', 'pew', 'booth', 'bench'];
const words_ = (t) => String(t || '').toLowerCase().split(/[-_\s]+/).filter(Boolean);
export const seatDefault = (zone, anchor, seatZones = SEAT_ZONES) => {
  if (words_(anchor).some((w) => SEAT_OBJECTS.includes(w))) return true;
  const inAnchor = words_(anchor).some((w) => seatZones.includes(w));
  if (zone) return words_(zone).some((w) => seatZones.includes(w)) ? true : inAnchor ? null : false;
  return inAnchor;
};
// Clauses of a text attributed to people: a clause names someone, or continues the last person named (pronoun).
function clausesBy(text, ids, P, single = null) {
  const out = new Map(ids.map((w) => [w, []]));
  let last = single;
  for (const c of norm(text).split(/[.;!?]|,\s*(?:then|while|as)\b|\s+and then\s+/)) {
    const cl = c.trim(); if (!cl) continue;
    const named = ids.filter((w) => P.re.get(w)?.test(cl));
    if (named.length) { for (const w of named) out.get(w).push(cl); last = named.length === 1 ? named[0] : last; }
    else if (last && out.has(last) && /\b(he|she|they|his|her|their|him|them)\b/i.test(cl)) out.get(last).push(cl);
    else if (single && out.has(single)) out.get(single).push(cl);
  }
  return out;
}
// "Eyes rise", "her chin lifts": a body part that rises is not the person getting up.
const PART_RISE = /\b(eyes?|gaze|brows?|eyebrows?|chin|voice|hands?|fingers?|head|shoulders?|chest|smoke|steam|light|sun|camera|glass|paddles?|cards?)\s+(?:\w+\s+){0,2}?(rise[sn]?|rising|stands? up|lifts?)\b/gi;
const nameHits = (t, ids, P) => ids.flatMap((w) => [...String(t).matchAll(new RegExp(P.re.get(w)?.source || '(?!)', 'g'))].map((m) => ({ w, i: m.index, end: m.index + m[0].length })));
// The person a verb at position i is said of: a name right before it (only SUBJECT_GAP words between), or a pronoun
// right before it when the clause names nobody else before it (then the fallback, the clause's person).
function subjectAt(t, i, ids, P, fallback) {
  const before = nameHits(t, ids, P).filter((n) => n.end <= i).sort((a, b) => b.end - a.end)[0];
  const gap = before ? t.slice(before.end, i).replace(/'s\b/, '') : '';
  if (before && SUBJECT_GAP.test(gap)) return before.w;
  // "Amelia Novak, close-up, sitting on the floor": a participle after short comma phrases still belongs to the name.
  if (before && /^(\w+ing|seated)\b/i.test(t.slice(i)) && /^(?:\s*,\s*[\w'-]+(?:\s+[\w'-]+){0,2})+\s*,\s*$/.test(gap)) return before.w;
  const pro = /\b(he|she|they)\s*$/i.exec(t.slice(Math.max(0, i - 30), i).replace(/(?:\s*,?\s*(?:is|are|still|now|also|then|\w+ly))*\s*$/i, ''));
  if (pro && !before) return fallback;
  return null;
}
// w speaks an exclamation in this shot (a line of theirs with "!"): the script itself gives the loudness.
// The person a whole clause is about: the first name in it, or the fallback when it names nobody.
const postureChange = (cl, ids, P, fallback) => {
  const t = String(cl).replace(PART_RISE, (m) => ' '.repeat(m.length));
  const m = POSTURE_CHANGE.exec(t); if (!m) return null;
  // A clause cut from its sentence ("gets up and hurries to Amelia") keeps its own subject: the fallback person is used
  // only when the clause names nobody at all.
  const who = subjectAt(t, m.index, ids, P, fallback) || (/^\s*(?:and\s+)?$/.test(t.slice(0, m.index)) && !nameHits(t, ids, P).length ? fallback : null);
  return who ? { word: m[0], who } : null;
};
function postureClaims(cl, ids, P, fallback = null) {
  const out = []; const t = String(cl).replace(POSTURE_CHANGE, (m) => ' '.repeat(m.length));
  for (const [p, re] of POSTURE_WORD) for (const m of t.matchAll(new RegExp(re.source, 'gi'))) {
    const who = subjectAt(t, m.index, ids, P, fallback);
    if (who) out.push({ w: who, posture: p });
  }
  return out;
}

// Hand actions of a sentence: "opens the drawer", not "the open drawer", "opens her eyes" or "closes her mouth".
const BODY_OBJ = /^\s+(?:(?:his|her|their|its|both)\s+)?(?:eyes?|mouth|lips|gaze|head|chin|brows?|lids|breath|jaw|face)\b/i;
const BODY_SUBJ = /\b(eyes?|gaze|eyelids?|lids|chin|head|jaw|mouth|lips|brows?|face|shoulders?)\s+(?:\w+\s+)?$/i;
function handActs(text) {
  const t = String(text || ''); const out = [];
  for (const m of t.matchAll(new RegExp(HANDLING.source, 'gi'))) {
    if (/\b(the|an?|her|his|their|its|half|wide)\s*$/i.test(t.slice(Math.max(0, m.index - 8), m.index))) continue;
    if (BODY_OBJ.test(t.slice(m.index + m[0].length)) || BODY_SUBJ.test(t.slice(Math.max(0, m.index - 24), m.index))) continue; // "her eyes drop"
    const sentence = t.slice(t.lastIndexOf('.', m.index) + 1, (t.indexOf('.', m.index) + 1 || t.length + 1) - 1);
    if (/^\s+them\b/i.test(t.slice(m.index + m[0].length)) && /\beyes\b/i.test(sentence)) continue; // "shuts her eyes, then opens them"
    out.push(m[0]);
  }
  return out;
}

// A long way over open ground (a field, a street) that sets off in one shot and arrives in a later one: the cut leaves
// out the middle, as every film does, and nobody measures it. A way across a room, or a run played in one shot, is
// seen whole and keeps its real time (a son across a ball field, 43 m, 2026-12-30).
export const LONG_WAY_M = 15;
export const cutShortens = (metres, begins, completes) => metres >= LONG_WAY_M && begins >= 0 && begins < completes;

// ---- per segment ------------------------------------------------------------------------------------------------
// p = {seg, rhythm, plan, ir, text, slice, expected}; ctx = {contract, scene, spec, film, dna, world, prev (previous
// segment's p and its contract/scene, or null), first (first segment of its scene)}.
// Clauses of a shot's action or performance: split at sentence and clause ends and at "then" / ", and" / " and <verb>s".
const PROSE_ACTS = /[.;:]\s+|,\s*(?:then|and|as|while)\s+|\s+then\s+|\s+and\s+(?!(?:his|hers|its|this|is|was|has|as|us)\b)(?=(?:\w+ly\s+)?\w+s\b)/;
// What is not a change to play (the-million-dollar-junk, 2026-12-21: 79 shots flagged, nearly all for these): a hold
// ("his eyes stay on Sarah", "keeps still", "waits"), a thing not done ("he does not reach for the money", "says
// nothing"), a state ("her eyes are wet"), an inner meaning ("it is a test", "she is working out what it costs") and a
// simile ("as though it might burn"). They tell the actor how to play the changes; counting them pushed the Director
// to strip the stillness a scene needs.
const SIMILE = /,?\s*\b(?:as though|as if|the way|like (?:a|an|someone|somebody|something))\b.*$/i;
const HOLD = /\b(?:stay|stays|stayed|staying|remain|remains|remained|keep|keeps|kept|still|wait|waits|waiting|holds? (?:still|steady|on|there|(?:his|her|their|its|the) (?:gaze|eyes|look|breath|ground|place|pose)))\b/i;
const NOT_DONE = /\b(?:not|never|no|nothing|nobody|none|without|cannot|can't|can’t|doesn't|doesn’t|don't|don’t|didn't|didn’t|won't|won’t)\b/i;
const STATE = /^[^,]{0,40}?\b(?:is|are|was|were)\b(?!\s+(?:\w+ly\s+)?\w+ing\b)/i;
const INNER = /^(?:this|it|that|there|here)\s+(?:is|was)\b|^(?:this|it|that)['’]s\b|\b(?:thinks?|knows?|knew|realis\w*|realiz\w*|working out|wants?|wanted|means?|meant|remembers?|feels?|felt|had every|has just been)\b/i;
// A performance that tells the action's own move again, with its manner ("comes in quietly ... stops at the stack"
// after "comes in and stops at the stack"), is the same change: its verb is the action's.
const NOUN_S = new Set(['eyes', 'hands', 'arms', 'lips', 'shoulders', 'fingers', 'knees', 'legs', 'tears', 'others', 'stairs', 'steps', 'beams', 'stars', 'words', 'papers', 'glasses', 'guests', 'people', 'his', 'hers', 'its', 'this', 'was', 'has', 'as', 'us', 'is', 'thus', 'always', 'perhaps', 'across', 'towards', 'afterwards', 'sometimes']);
const verbOf = (c) => String(c).toLowerCase().split(/[^a-z']+/).find((w) => w.length >= 4 && /[^s]s$/.test(w) && !NOUN_S.has(w) && !/(?:ss|ous|ness|less|ics)$/.test(w)) || null;
const SIMILE_RUN = /,?\s*\b(?:as though|as if|as (?:a|an|one|someone|somebody)|the way|like (?:a|an|someone|somebody|something))\b[^.;]*/gi;
const changesOf = (t) => String(t || '').replace(/<[^>]*>/g, ' ').replace(SIMILE_RUN, '').split(PROSE_ACTS)
  .map((c) => c.replace(SIMILE, '').trim())
  .filter((c) => c.split(/\s+/).length >= 2 && !HOLD.test(c) && !NOT_DONE.test(c) && !STATE.test(c) && !INNER.test(c));
export function playedChanges(action, performance = '') {
  const a = changesOf(action); const told = new Set(a.map(verbOf).filter(Boolean));
  return a.length + changesOf(performance).filter((c) => !told.has(verbOf(c))).length;
}
export function checkSegment(p, ctx) {
  const { contract, scene, spec, film, prev = null } = ctx;
  const { seg, rhythm, plan, slice, expected } = p;
  const shots = plan?.shots || []; const xs = expected?.shots || [];
  const lines = seg.lines || []; const wps = film?.speech_wps || FEAS.speech_wps;
  const P = people(contract, spec);
  const res = Object.fromEntries(CODES.map((c) => [c, { status: 'PASS', items: [] }]));
  const na = (c, why) => { res[c] = { status: 'N/A', items: [], why }; };
  // level (optional): "BLOCK" or "NOTE" when the check itself knows how certain it is (src/gate.mjs qcLevel otherwise).
  const add = (code, tag, reason, evidence, data, level) => {
    if (res[code].status === 'N/A') res[code] = { status: 'PASS', items: [] };
    const id = `${code}-${seg.segment}${tag ? `-${tag}` : ''}`;
    const twin = res[code].items.find((x) => x.id === id);
    if (twin) { twin.evidence.push(...evidence.filter((e) => e && !twin.evidence.includes(e))); return; }
    res[code].items.push({ id: `${code}-${seg.segment}${tag ? `-${tag}` : ''}`, rule: code, scene: seg.scene, segments: [seg.segment], reason, evidence: evidence.filter(Boolean), fingerprint: fingerprint({ code, seg: seg.segment, tag, data }), ...(level ? { level } : {}) });
  };
  const castIds = [...new Set(shots.flatMap((s) => (s.cast || []).map((c) => c.who)))].filter(isChar);
  const segBeats = (scene?.beats || []).filter((b) => b.n >= seg.beats[0] && b.n <= seg.beats[1]);
  const segScript = lower(segBeats.map((b) => [b.parenthetical, b.text].filter(Boolean).join(' ')).join(' '));
  const rIdx = new Map((rhythm?.beats || []).map((b) => [b.id, b]));
  const shotsOfBeat = (n) => shots.map((s, k) => ((s.beats || []).some((b) => (rIdx.get(b.id)?.source_beats || []).includes(n)) ? k : -1)).filter((k) => k >= 0);
  const shotsOfR = (id) => shots.map((s, k) => ((s.beats || []).some((b) => b.id === id) ? k : -1)).filter((k) => k >= 0);
  const prompt = lower(p.text || '');
  const promptStems = new Set(contentWords(p.text || '').map(stem));

  // WRONG_PERSON: a shot's action opens with "He"/"She" while everyone readable in the shot is known to
  // be of the other sex and no other person is named (identity: the model plays the wrong person or a stranger).
  shots.forEach((s, k) => {
    const inShot = (s.cast || []).filter((c) => isChar(c.who) && c.read !== 'offscreen').map((c) => c.who);
    if (!inShot.length || GENERIC_PERSON.test(`${s.framing || ''} ${s.action || ''}`)) return;
    for (const m of norm(s.action || '').matchAll(/(?:^|[.;!?]\s+)(He|She)\b/g)) {
      const want = m[1] === 'He' ? 'm' : 'f';
      const sexes = inShot.map((w) => P.sex(w));
      if (sexes.some((x) => x === want || x === null)) continue;
      add('WRONG_PERSON', `S${k + 1}-pronoun-${m[1].toLowerCase()}`, `Shot ${k + 1} says "${m[1]}", but ${inShot.map(P.name).join(', ')} ${inShot.length > 1 ? 'are' : 'is'} ${want === 'm' ? 'a woman' : 'a man'} in the reference spec and no one else is named: the model plays the wrong person.`, [`shot ${k + 1} action: ${norm(s.action)}`, ...inShot.map((w) => `${w}: ${(spec?.characters || []).find((c) => c.id === w)?.subject || ''}`)], { k, p: m[1], inShot });
    }
  });

  // MISSING_TRIGGER: a reaction played before its cause; acting whose trigger beat comes later.
  shots.forEach((s, k) => {
    for (const b of s.beats || []) {
      const rb = rIdx.get(b.id); if (rb?.kind !== 'reaction') continue;
      const i = (rhythm.beats || []).indexOf(rb);
      // The cause is the earlier scripted beat that shares most words with the reaction ("as the cuffs click" ->
      // the cuffs beat), the nearest one on a tie or with none shared (calibration 2026-12-01: the nearest beat alone
      // took a later line for the cause of a reaction listed last).
      const nameWords = new Set(castIds.flatMap((w) => contentWords(P.name(w)).map(stem)));
      const fw = (t) => new Set(contentWords(t).map(stem).filter((x) => !nameWords.has(x)));
      const own = fw(rb.function);
      const prior = (rhythm.beats || []).slice(0, i).filter((x) => (x.source_beats || []).length).reverse();
      const score = (x) => [...fw(x.function)].filter((y) => own.has(y)).length;
      const cause = prior.reduce((best, x) => (score(x) > score(best) ? x : best), prior[0]);
      if (!cause) continue;
      const cs = shotsOfR(cause.id);
      if (cs.length && Math.min(...cs) > k) add('MISSING_TRIGGER', `S${k + 1}-${b.id}`, `Shot ${k + 1} plays the reaction ${b.id} before shot ${Math.min(...cs) + 1} plays its cause ${cause.id} (${cause.function}).`, [`${b.id}: ${rb.function}`, `${cause.id}: shots ${cs.map((x) => x + 1).join(', ')}`], { k, b: b.id, c: cause.id });
    }
  });

  // MISSING_ACTION_LINK: a scripted action never played on screen; a result printed before its action.
  const shotTxt = lower(shots.map((s) => shotText(s)).join(' '));
  for (const b of segBeats.filter((x) => x.kind === 'action')) {
    for (const cl of norm(b.text).split(/[.;]|,\s*(?:and\s+)?|\s+and\s+(?=(?:he|she|they|[A-Z][a-z]+)\b)/).map((x) => x.trim()).filter(Boolean)) {
      if (!ACTION_VERB.test(cl) || /n't\b|\b(not|never|nothing|nobody)\b/i.test(cl)) continue; // what does not happen is not an action
      const verb = stem(ACTION_VERB.exec(cl)[1]);
      const words = contentWords(cl).filter((w) => !P.re.size || ![...P.re.values()].some((re) => re.test(w[0].toUpperCase() + w.slice(1))));
      const found = words.filter((w) => promptStems.has(stem(w)));
      const verbSeen = new RegExp(`\\b${verb}`, 'i').test(shotTxt);
      // Another verb for the same act ("lifts the draft" for "picks up the draft"): the object is handled in one sentence.
      const objSeen = found.some((fw) => shots.some((s) => norm(shotText(s)).split(/[.;]/).some((c) => new RegExp(`\\b${stem(fw)}`, 'i').test(c) && ACTION_VERB.test(c))));
      if (verbSeen || objSeen || found.length >= Math.ceil(words.length * 2 / 3)) continue;
      const slack = Math.max(0, seg.duration_s - (rhythm?.beats || []).reduce((t, x) => t + (x.est_s || 0), 0));
      add('MISSING_ACTION_LINK', `B${b.n}-${stem(verb)}`, `Beat ${b.n}: "${cl}" is not played: no shot shows it (prompt words found: ${found.join(', ') || 'none'}). The audience sees the result without the action${slack >= 1 ? `; the Rhythm Map leaves ${slack.toFixed(1)} s unused` : ''}.`, [`beat ${b.n}: ${b.text}`], { n: b.n, cl, found });
    }
  }
  for (const e of contract?.state_events || []) {
    if (!(e.initial === true || e.beat === 0) || ['scene_presence', 'anchor', 'posture', 'facing'].includes(e.attr) || seg.beats[0] !== 1) continue;
    const cited = [...String(e.cause?.why || '').matchAll(/\bbeat (\d+)/gi)].map((m) => +m[1]);
    const qb = e.cause?.quote ? (scene?.beats || []).find((b) => lower(b.text).includes(lower(e.cause.quote)))?.n : null;
    const later = Math.max(0, ...cited, qb ?? 0);
    if (later > 1) add('MISSING_ACTION_LINK', `${e.who.replace(/^CHAR-/, '')}-${e.attr}-backfill`, `${P.name(e.who)} ${e.attr} -> ${e.to} is set at the START of ${seg.scene}, but its cause is beat ${later}: the first shots show the result before the action.`, [`contract ${seg.scene}: ${e.who} ${e.attr} -> ${e.to} (initial)`, e.cause?.why || e.cause?.quote], { e: [e.who, e.attr, e.to], later });
  }

  // INVISIBLE_STORY_EVIDENCE: an object the segment's words are about that no shot shows; an action done outside the
  // frame of a face close-up; a required reaction no shot lets the audience read; a display never shown.
  const segText = lower(segBeats.map((b) => b.text).join(' '));
  for (const pr of contract?.props || []) {
    const ws = idWords(pr.id).filter((w) => !['the', 'and'].includes(w));
    // A state that puts the object out of view (off screen, or carried in a pocket or bag) is not what the segment
    // turns on, even when it cites a line of these beats (2026-12-02: a ring, a pin, a notepad put away).
    // A quote that names the object itself still counts (a lot announced while the watch is off screen).
    const outOfView = (s) => (s.holder === 'offscreen' || s.at === 'offscreen' || ['pocket', 'bag', 'hidden'].includes(s.carry)) && !ws.some((w) => new RegExp(`\\b${w}`, 'i').test(String(s.quote || '')));
    // Only its states in these beats: a paper that stays in a bag here is not on view because a later segment lays it out.
    const own = (contract.prop_states || []).filter((s) => s.prop === pr.id && (!Array.isArray(s.beats) || (s.beats[0] <= seg.beats[1] && s.beats[1] >= seg.beats[0])));
    const quoted = own.some((s) => s.quote && !outOfView(s) && segText.includes(lower(s.quote)));
    // About this object: its own quote is in these beats, every word of its id is, or it changes here.
    const named = ws.length > 0 && ws.every((w) => new RegExp(`\\b${w}`, 'i').test(segText));
    const changes = (slice?.events || []).some((e) => e.kind === 'prop' && e.who === pr.id) && !(own.length && own.every(outOfView));
    if (!named && !quoted && !changes) continue;
    const shown = shots.some((s) => (s.props || []).some((x) => x.id === pr.id && x.read !== 'present') || ws.some((w) => new RegExp(`\\b${w}`, 'i').test(`${s.framing} ${s.action}`)) || (s.display || []).some((d) => d.side === 'face' && (contract.displays || []).find((x) => x.id === d.id)?.shows && ws.some((w) => lower((contract.displays || []).find((x) => x.id === d.id).shows).includes(w))));
    // Level (RC6): an object whose state CHANGES here (ledger) and that no shot lists is structure (BLOCK); an object
    // found only by its words in the script is wording (NOTE).
    const listed = shots.some((s) => (s.props || []).some((x) => x.id === pr.id));
    if (!shown) add('INVISIBLE_STORY_EVIDENCE', pr.id.replace(/^PROP-/, ''), `${seg.segment} is about ${pr.desc || pr.id} (the script names it here), but no shot frames it: the audience cannot see what the scene turns on.`, [`script: ${segBeats.filter((b) => ws.some((w) => lower(b.text).includes(w)) || (contract.prop_states || []).some((s) => s.prop === pr.id && s.quote && lower(b.text).includes(lower(s.quote)))).map((b) => `beat ${b.n}: ${b.text}`).join(' | ')}`, `shots: ${shots.map((s, k) => `${k + 1}: ${s.framing}`).join(' | ').slice(0, 300)}`], { id: pr.id }, changes && !listed ? 'BLOCK' : 'NOTE');
  }
  shots.forEach((s, k) => {
    if (s.shot_type !== 'close' || !/\b(face|eyes)\b/i.test(s.framing || '')) return;
    const acts2 = handActs(s.action);
    const handsInFrame = /\b(hands?|fingers?|palm|wrist|insert|object|lap)\b/i.test(s.framing || '');
    if (acts2.length && !handsInFrame) add('INVISIBLE_STORY_EVIDENCE', `S${k + 1}-offframe`, `Shot ${k + 1} frames a face close-up while the action is done by hands ("${acts2.join('", "')}"): the action happens outside the frame.`, [`shot ${k + 1}: ${s.framing} / ${s.action}`], { k, acts2 }, 'NOTE');
  });
  for (const d of (contract?.displays || []).filter((x) => x.caption !== true && x.beat >= seg.beats[0] && x.beat <= seg.beats[1])) {
    if (!shots.some((s) => (s.display || []).some((x) => x.id === d.id && x.side === 'face'))) add('INVISIBLE_STORY_EVIDENCE', `display-${d.id}`, `${d.surface} shows ${d.shows}, but no shot shows its face: the audience never reads it.`, [`display ${d.id} beat ${d.beat}: "${d.quote}"`], { id: d.id });
  }

  // Story Clarity Map (rhythm.json "clarity", written with the Rhythm Map when Performance DNA is on): every step of
  // each important event must be SEEN in the prompt, in order (prep -> action -> result -> reaction), never two of
  // them at the same moment, and the evidence in a frame that can read it.
  if (Array.isArray(rhythm?.clarity)) clarityChecks({ p, shots, add, P, seg, shotsOfBeat, lines });

  // POSE_DISCONTINUITY: a posture other than the zone's default never said in a shot; shot words that contradict the
  // posture state; a posture change in words with no posture event.
  const visibleBody = (s, w) => (s.cast || []).some((c) => c.who === w && ['face', 'body'].includes(c.read)) || (s.visible_entities || []).some((v) => v.who === w && v.read === 'present');
  const irPosture = new Set(((p.ir?.sections || []).filter((x) => x.key.startsWith('shot')).flatMap((x) => x.sentences.filter((y) => y.kind === 'posture').flatMap((y) => (y.asserts || []).map((a) => a.who)))));
  const assertedText = new Map();
  shots.forEach((s, k) => {
    const x = xs[k]; if (!x) return;
    const byWho = clausesBy(shotText(s), castIds, P, (s.cast || []).length === 1 ? s.cast[0].who : null);
    for (const [w, cls] of byWho) {
      const before = x.before?.people?.[w]?.posture; const after = x.after?.people?.[w]?.posture;
      const moving = (x.playing || []).some((id) => (slice?.events || []).find((e) => e.event_id === id && e.who === w && ['posture', 'anchor', 'scene_presence'].includes(e.attr)));
      for (const cl of cls) {
        const words = postureClaims(cl, castIds, P, w).filter((c) => c.w === w).map((c) => c.posture);
        if (words.length && !assertedText.has(w)) assertedText.set(w, { k, posture: words[0], cl });
        const pc = postureChange(cl, castIds, P, w);
        if (!moving && pc?.who === w) add('POSE_DISCONTINUITY', `S${k + 1}-${w.replace(/^CHAR-/, '')}-change`, `Shot ${k + 1} has ${P.name(w)} change posture ("${pc.word}") with no posture event: the next clip starts from the old posture.`, [`shot ${k + 1}: ${cl}`, `state: ${before || '?'} -> ${after || '?'}`], { k, w, cl });
        else if (!moving && before && words.length && !words.includes(before) && !(after && words.includes(after))) add('POSE_DISCONTINUITY', `S${k + 1}-${w.replace(/^CHAR-/, '')}-words`, `Shot ${k + 1} says ${P.name(w)} is ${words.join('/')}, but the state at that shot is ${before}.`, [`shot ${k + 1}: ${cl}`], { k, w, words, before });
      }
    }
  });
  for (const w of castIds) {
    // Only a frame that shows the body can show a posture: a clip of face close-ups is not checked for it.
    const k0 = shots.findIndex((s) => visibleBody(s, w) && s.shot_type !== 'close'); if (k0 < 0) continue;
    const st = xs[k0]?.before?.people?.[w]; if (!st?.posture) continue;
    // Someone who moves, changes posture, enters or leaves in that shot is played by the move (the compiler does the same).
    if ((xs[k0]?.playing || []).some((id) => (slice?.events || []).some((e) => e.event_id === id && e.who === w && ['posture', 'anchor', 'scene_presence'].includes(e.attr)))) continue;
    const zone = st.zone ?? slice?.anchor_zones?.[st.anchor] ?? null;
    const seatP = seatDefault(zone, st.anchor); if (seatP === null) continue;
    const dflt = seatP ? 'sitting' : 'standing';
    if (st.posture === dflt || !['sitting', 'standing', 'kneeling', 'lying'].includes(st.posture)) continue;
    if (irPosture.has(w) || (assertedText.get(w)?.posture === st.posture)) continue;
    add('POSE_DISCONTINUITY', `${w.replace(/^CHAR-/, '')}-unsaid`, `${P.name(w)} is ${st.posture} at ${st.anchor}${zone ? ` (zone "${zone}"${dflt === 'sitting' ? ', a seat place: people sit there by default' : ', where people stand by default'})` : ''}, but only the Opening state says so; no shot of ${seg.segment} shows or says it, so the clip can render them ${dflt} and the next clip cuts to ${st.posture}.`, [`Opening: ${st.posture} at ${st.anchor}`, `shots with ${P.name(w)}: ${shots.map((s, k) => (visibleBody(s, w) ? `${k + 1} (${s.shot_type || ''}: ${s.framing})` : null)).filter(Boolean).join(' | ').slice(0, 260)}`], { w, posture: st.posture, zone });
  }

  // PROP_STATE_DISCONTINUITY: shot words that contradict the prop's state; an object shown with someone before it
  // comes to them; a person "holding" what someone else has.
  const CONTRA = { folded: ['unfolded', 'open', 'opened', 'spread out'], unfolded: ['folded'], closed: ['open', 'opened', 'ajar'], shut: ['open', 'opened', 'ajar'], open: ['closed', 'shut'], opened: ['closed', 'shut'], locked: ['unlocked', 'open', 'opened'], unlocked: ['locked'], whole: ['torn', 'two halves', 'ripped'], 'torn-halves': ['whole', 'intact'], torn: ['whole', 'intact'], lit: ['unlit', 'switched off'], off: ['lit', 'glowing', 'switched on'] };
  // A state word said OF this object (calibration 2026-12-01: "flips the sketchbook open" next to "the case", or "the
  // shut staff door", is not the case's state): "<object> [is/stands/...] <state>", "<verb> the <object> <state>",
  // "<state> [one word] <object>" in one clause.
  const LINK = '(?:\\s+(?:is|are|was|stays|stands|lies|hangs|swings|sits|remains|still|now|already|fully|half|wide|left|kept|swung|pulled|slid|lying|standing|sitting|hanging))*';
  const stateOf = (text, ws, word) => {
    const t = lower(text); const noun = ws[ws.length - 1]; if (!noun) return false;
    const w = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${noun}s?\\b${LINK}\\s+${w}\\b`).test(t) || new RegExp(`\\b${w}\\s+(?:${ws.slice(0, -1).join('\\s+')}\\s+)?${noun}s?\\b`).test(t);
  };
  const byId = new Map((slice?.events || []).map((e) => [e.event_id, e]));
  shots.forEach((s, k) => {
    const x = xs[k]; if (!x) return;
    const playing = new Set([...(x.playing || []), ...(x.completes || [])].map((id) => byId.get(id)).filter((e) => e?.kind === 'prop').map((e) => e.who));
    const T = `${s.framing || ''}. ${s.action || ''}`;
    for (const [pid, st] of Object.entries(x.before?.props || {})) {
      if (playing.has(pid)) continue;
      const noun = idWords(pid).slice(-1)[0]; if (!noun) continue;
      const bad = st?.state ? (CONTRA[String(st.state).toLowerCase()] || []).find((wd) => stateOf(T, idWords(pid), wd)) : null;
      if (bad) add('PROP_STATE_DISCONTINUITY', `S${k + 1}-${pid.replace(/^PROP-/, '')}-state`, `Shot ${k + 1} says the ${idWords(pid).join(' ')} is "${bad}", but it is ${st.state} there and no event of it plays in the shot.`, [`shot ${k + 1}: ${T}`], { k, pid, bad });
      // Several objects share the noun (three phones): only a clause that names this one ("Brynn's phone") is read.
      const twins = Object.keys(x.before?.props || {}).filter((o) => o !== pid && idWords(o).slice(-1)[0] === noun);
      const own = idWords(pid).slice(0, -1);
      for (const cl of norm(T).split(/[.;]/)) {
        if (twins.length && !own.some((w) => new RegExp(`\\b${w}(?:'s)?\\s+(?:\\w+\\s+)?${noun}`, 'i').test(cl))) continue;
        // "X holds the N" -> X; "the N in her hand" -> the clause's subject.
        const a = new RegExp(`\\b(holds?|holding|clutch(?:es|ing)?|grips?|gripping|carries|carrying)\\s+(?:the|her|his|their|a|an)?\\s*(?:\\w+\\s+){0,2}${noun}`, 'i').exec(cl);
        const b = new RegExp(`\\b${noun}\\w*\\s+(?:\\w+\\s+){0,2}in (his|her|their) (?:hand|hands|palm|fist)`, 'i').exec(cl);
        if (!a && !b) continue;
        const holderNamed = a ? subjectAt(cl, a.index, castIds, P, null) : ownerOf(cl, b.index + b[0].length, b[1], castIds, P);
        if (holderNamed && isChar(st.holder) && st.holder !== holderNamed && !(x.after?.props?.[pid]?.holder === holderNamed)) add('PROP_STATE_DISCONTINUITY', `S${k + 1}-${pid.replace(/^PROP-/, '')}-holder`, `Shot ${k + 1} has ${P.name(holderNamed)} holding the ${idWords(pid).join(' ')}, which ${P.name(st.holder)} has at that shot.`, [`shot ${k + 1}: ${cl.trim()}`], { k, pid, holderNamed, holder: st.holder });
      }
    }
    for (let j = k + 1; j < xs.length; j++) for (const id of xs[j].completes || []) {
      const e = byId.get(id); if (!e || e.kind !== 'prop') continue;
      const b0 = xs[j].before?.props?.[e.who]; const a1 = xs[j].after?.props?.[e.who];
      if (!b0 || !a1 || b0.holder === a1.holder || !isChar(a1.holder)) continue;
      const nm = callName(P.name(a1.holder), a1.holder); const noun = idWords(e.who).slice(-1)[0];
      const clause = norm(T).split(/[.;]/).find((c) => c.includes(nm) && new RegExp(`\\b(holds?|holding|with|in (?:her|his|their) hands?)\\b[^.;]{0,40}\\b${noun}`, 'i').test(c));
      if (clause) add('PROP_STATE_DISCONTINUITY', `S${k + 1}-${e.who.replace(/^PROP-/, '')}-early`, `Shot ${k + 1} shows ${nm} with the ${idWords(e.who).join(' ')}, but it comes to ${nm} only in shot ${j + 1}.`, [`shot ${k + 1}: ${clause.trim()}`, `shot ${j + 1}: ${id}`], { k, j, id });
    }
  });

  // PRESENCE_DISCONTINUITY: the script implies other people (a crowd, bidders, a back row) and nothing puts them in the
  // place; the place reads as empty.
  const fixedText = (Array.isArray(contract?.fixed) ? contract.fixed : []).map((x) => (typeof x === 'string' ? x : x?.text || '')).join(' ');
  // Only ACTION beats place people: a line that says "everyone" or "the jury" does not put them in the room.
  const onScreen = new Set(screenTextBeats(scene).map((t) => t.n));
  const gm = segBeats.filter((b) => b.kind === 'action' && !onScreen.has(b.n)).map((b) => [b, GROUP_RE.exec(b.text)]).find(([, m]) => m);
  if (gm && !PEOPLE_RE.test(fixedText) && !shots.some((s) => PEOPLE_RE.test(`${s.framing} ${s.action}`))) add('PRESENCE_DISCONTINUITY', `implied-${gm[1][0].replace(/\W+/g, '_').toLowerCase()}`, `Beat ${gm[0].n} implies other people ("${gm[1][0]}"), but the contract's fixed scenery and every shot leave the place with only ${castIds.map(P.name).join(', ') || 'nobody'}: the event loses its logic (who else is there, who acts on it).`, [`beat ${gm[0].n}: ${gm[0].text}`, `fixed: ${fixedText || '(none)'}`], { n: gm[0].n, m: gm[1][0] });

  // SHOT_OVERLOAD: physical actions one after another, speech, moves on the ground plan and acting changes, against
  // the shot's length.
  const loc = (spec?.locations || []).find((l) => l.id === contract?.location?.id);
  const at = new Map((loc?.anchors || []).filter((a) => Array.isArray(a?.at)).map((a) => [a.id, a.at]));
  const srcOf = new Map((rhythm?.beats || []).map((b) => [b.id, b.source_beats || []]));
  const shotBeats = shots.map((s) => new Set((s.beats || []).flatMap((b) => srcOf.get(b.id) || [])));
  const shown = (k, w) => (shots[k]?.cast || []).some((c) => c.who === w && c.read !== 'offscreen') || (shots[k]?.visible_entities || []).some((v) => v.who === w && v.read === 'present');
  shots.forEach((s, k) => {
    const x = xs[k]; if (!x) return;
    const T = shotText(s);
    for (const id of x.completes || []) {
      const e = byId.get(id); if (!e || e.kind === 'prop' || e.attr !== 'anchor' || !isChar(e.who)) continue;
      const j0 = xs.findIndex((y) => (y.playing || []).includes(id) || (y.completes || []).includes(id));
      const from = xs[j0 >= 0 ? j0 : k]?.before?.people?.[e.who]?.anchor; const to = e.to;
      if (!from || !to || from === to || !at.has(from) || !at.has(to)) continue;
      const [a, b] = [at.get(from), at.get(to)]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (d < FEAS.min_move_m || (e.beat >= seg.beats[0] && cutShortens(d, j0, k))) continue; // a walk begun in the clip before is timed below
      const first = (callName(P.name(e.who), e.who) || '').toLowerCase();
      const own = T.split(/[.;]/).filter((c) => c.toLowerCase().includes(first)).join(' ') || T;
      const pace = FAST.test(own) ? 'fast' : SLOW.test(own) ? 'slow' : 'walk';
      const sitting = xs[j0 >= 0 ? j0 : k]?.before?.people?.[e.who]?.posture;
      const need = d / FEAS.speeds[pace] + (sitting && sitting !== 'standing' ? FEAS.posture : 0);
      const beatStart = shots.findIndex((_, q) => shotBeats[q].has(e.beat));
      // seen before the move: a shot that already plays the move (begins it) is part of the walk, not a wait before it
      let lastSeen = -1; for (let q = (j0 >= 0 && j0 < k ? j0 : k) - 1; q >= 0; q--) if (shown(q, e.who)) { lastSeen = q; break; }
      // A walk that began in the clip before goes on under this one from its first second (the-bus-that-never-stopped EP09-S2-C, 2026-12-25).
      const pp = e.beat < seg.beats[0] && prev?.p?.seg?.scene === seg.scene ? prev.p.plan?.shots || [] : [];
      const began = pp.find((y) => (y.state_event_refs || []).some((r) => r?.event_id === id && r.phase === 'begins'));
      const start = began && lastSeen < 0 ? began.t[0] - pp[pp.length - 1].t[1] : Math.max(beatStart >= 0 ? shots[beatStart].t[0] : s.t[0], lastSeen >= 0 ? shots[lastSeen].t[1] : 0);
      const avail = s.t[1] - start;
      if (need > avail) add('SHOT_OVERLOAD', `S${k + 1}-${e.who.replace(/^CHAR-/, '')}-move`, `${P.name(e.who)} must go ${from} -> ${to} (${d.toFixed(1)} m on the ground plan) at a ${pace} pace: about ${need.toFixed(1)} s, and ${avail.toFixed(1)} s are left by the end of shot ${k + 1}.`, [`shot ${k + 1} [${s.t[0]}-${s.t[1]}s]: ${norm(s.action)}`, `event ${id} (beat ${e.beat}) ${from} -> ${to}`], { from, to, d: +d.toFixed(2), pace, need: +need.toFixed(2), avail });
    }
    const postures = (x.completes || []).map((id) => byId.get(id)).filter((e) => e && e.kind !== 'prop' && e.attr === 'posture').length;
    const handling = (String(s.action || '').match(HANDLING) || []).length;
    const speech = speechOf(s, lines, wps);
    // Object-state contracts declare the shot's ops: their time comes from the op and the object (gloves are not one
    // 0.8 s action; a thing taken out of a pocket first costs one more), not from counting verbs in the action text.
    const opIds = Array.isArray(contract?.handling) && Array.isArray(s.handling) && s.handling.length ? s.handling : null;
    const opsAll = opIds ? contract.handling.flatMap((h) => (Array.isArray(h.ops) ? h.ops.map((o) => ({ ...o, beat: h.beat })) : [])) : [];
    // One time authority (RC6, 2026-12-03): this check; an op done while walking (during_move) overlaps the walk, which
    // the move check above times.
    const handS = opIds ? opIds.map((id) => opsAll.find((o) => o.id === id)).filter((o) => o && !o.with && !o.during_move).reduce((t2, o) => t2 + opCost(o, contract, spec).s, 0) : handling * FEAS.handling;
    const physical = postures * FEAS.posture + handS;
    const need = Math.max(physical, speech);
    if (physical && need > len(s) + 0.05) add('SHOT_OVERLOAD', `S${k + 1}-load`, `Shot ${k + 1} lasts ${len(s)} s and asks for ${postures} posture change(s), ${handling} handling action(s)${speech ? `, ${speech.toFixed(1)} s of speech` : ''}: about ${need.toFixed(1)} s. The model rushes or drops an action.`, [`shot ${k + 1} [${s.t[0]}-${s.t[1]}s]: ${norm(s.action)}`], { postures, handling, speech: +speech.toFixed(2), len: len(s) });
    // What the shot's own words ask the actor for (Owner 2026-12-21): every separate move and change of face in its
    // action and performance takes real time; more than two in each second is more than a person can play naturally,
    // and the model rushes or drops some ("snatches the ring, laughs too bright, eyes to the lens, away from him" in 2 s).
    // A NOTE, never a block: it is counted from prose, which cannot tell one person from a crowd reacting at once; as a
    // block it made the Director strip a planted closed hand (the-perfect-couple EP01-S1-A) and refused 79 shots of
    // the-million-dollar-junk, most of them stillness and crowds (2026-12-21). The timed check above stays a block.
    {
      const acts = playedChanges(s.action, s.performance);
      if (acts > 2 * len(s)) add('SHOT_OVERLOAD', `S${k + 1}-acts`, `Shot ${k + 1} lasts ${len(s)} s and its action and performance ask for ${acts} separate moves and changes of face: more than two a second cannot be played naturally. Give the shot more time, or move a move to the shot before or after; never drop one the story needs (a thing hidden in a hand, a look that plants a later beat).`, [`shot ${k + 1} [${s.t[0]}-${s.t[1]}s]: ${norm(s.action)} / ${norm(s.performance || '')}`], { acts, len: len(s) }, 'NOTE');
    }
    // Count, not only time (Owner, 2026-12-01): one story action, one emotional change and one camera goal
    // per shot. Story actions = scripted action beats the shot carries as main; emotional changes = Scene Performance
    // Map shifts at those beats; camera = movements chained in the camera direction.
    // One Rhythm Map beat is one story action (the map already joined what belongs together).
    const mainSrc = [...new Set((s.beats || []).filter((b) => b.how === 'main').flatMap((b) => srcOf.get(b.id) || []))];
    const isAct = (n) => { const sb = (scene?.beats || []).find((b) => b.n === n); return sb?.kind === 'action' && ACTION_VERB.test(sb.text || ''); };
    const storyActs = (s.beats || []).filter((b) => b.how === 'main').map((b) => rIdx.get(b.id)).filter((rb) => rb && !['line', 'reaction'].includes(rb.kind) && (rb.source_beats || []).some(isAct));
    // (S3, docs/CUT_TEST_ROOT_FIX.md): what a shot must play is counted in changes of state, not in Rhythm Map
    // beats (one beat can hold "gets up, crosses, seizes her wrist"). Per person at most three kinds: a move (place,
    // entering or leaving, turning: one movement), a posture change, and handling (that person's ops: taking a thing up
    // and holding it out is one piece of handling). A hand-over (give/take of one object) is one change for both people.
    // More than one in a shot is the overload the renders showed (walk + grab, two people's actions in one frame).
    {
      const done = (x.completes || []).map((id) => byId.get(id)).filter(Boolean);
      const opsHere = opIds ? opIds.map((id) => opsAll.find((o) => o.id === id)).filter((o) => o && !o.with && !o.during_move) : [];
      const units = new Map(); const put = (key, what) => units.set(key, [...(units.get(key) || []), what]);
      const alias = new Map(); for (const o of opsHere) if (o.to && isChar(o.to)) alias.set(o.to, o.who);
      const hKey = (w) => `handling:${alias.get(w) || w}`;
      // People who move together (the same destination, or entering / leaving together) make one movement on screen; a
      // look or outfit is the board's, not an action; an object that arrives or leaves with its holder is carried.
      const MOVE = ['anchor', 'scene_presence', 'facing', 'at'];
      const moveKey = new Map();
      for (const e of done) if (e.kind !== 'prop' && ['anchor', 'scene_presence'].includes(e.attr)) moveKey.set(e.who, `move:${e.attr}=${e.to}`);
      const groupPosture = (e) => { const k2 = moveKey.get(e.who); return k2 && done.some((o) => o.who !== e.who && o.kind !== 'prop' && o.attr === 'posture' && o.to === e.to && moveKey.get(o.who) === k2) ? k2 : null; };
      const ev = (e) => `${e.event_id} (${e.kind === 'prop' ? e.who : P.name(e.who)} ${e.attr} -> ${typeof e.to === 'object' ? e.to?.holder ?? '' : e.to})`;
      for (const e of done) {
        if (e.kind === 'prop') {
          if (opsHere.some((o) => o.obj === e.who)) continue;
          const h = typeof e.to === 'object' ? e.to?.holder : null;
          // An object put down or gone with no op in this shot is the result of an op the plan plays (here or in
          // another shot); placing it is the ledger's, not one more action for the model.
          if (isChar(h)) put(moveKey.get(h) || hKey(h), ev(e)); continue;
        }
        if (e.attr === 'facing' && /:CHAR-/.test(e.to)) continue; // who is turned to whom is staging (P2), not one more change to play
        // A group that goes to one place and takes one posture there (all onto the ladder) is that one movement too.
        if (e.attr === 'posture') put(groupPosture(e) || `posture:${e.who}`, ev(e));
        else if (MOVE.includes(e.attr)) put(moveKey.get(e.who) || `move:${e.who}`, ev(e));
        // outfit / look / appearance: the binding shows it; not a change the shot plays
      }
      // One person pulls another to their feet: the hands and the rise are one action, like a hand-over. The op's own
      // words name the person it is done to (2026-12-18).
      const doneTo = (o) => done.find((e) => e.kind !== 'prop' && e.attr === 'posture' && e.who !== o.who && P.re.get(e.who)?.test(String(o.note || '')));
      for (const o of opsHere) put(doneTo(o) ? `posture:${doneTo(o).who}` : hKey(o.who), `op ${o.id} (${P.name(o.who)} ${o.op}${o.obj ? ` ${o.obj}` : ''})`);
      if (units.size > 1) { const changes = [...units.entries()].map(([kk, v]) => `${kk.split(':')[0]}: ${v.join('; ')}`); add('SHOT_OVERLOAD', `S${k + 1}-changes`, `Shot ${k + 1} plays ${units.size} changes in ${len(s)} s (${[...units.keys()].map((kk) => kk.split(/[:=]/)[0]).join(', ')}): one change per shot; give each its own shot (getting up, crossing and taking hold are three). A view added between them carries no change.`, [`shot ${k + 1} [${s.t[0]}-${s.t[1]}s]: ${norm(s.action)}`, ...changes], { k, units: [...units.keys()] }); }
    }
    if (storyActs.length > 1) add('SHOT_OVERLOAD', `S${k + 1}-actions`, `Shot ${k + 1} carries ${storyActs.length} story actions as main (${storyActs.map((rb) => rb.id).join(', ')}) in ${len(s)} s: one story action per shot; split the shot or make one of them background.`, storyActs.map((rb) => `${rb.id}: ${rb.function}`), { k, ids: storyActs.map((rb) => rb.id) });
    const moves = (String(s.camera || '').match(/->|→|\bthen\b/gi) || []).length;
    if (moves > 1) add('SHOT_OVERLOAD', `S${k + 1}-camera`, `Shot ${k + 1}'s camera chains ${moves + 1} movements ("${norm(s.camera)}"): one camera goal per shot, or the movement hides the action.`, [`shot ${k + 1} camera: ${norm(s.camera)}`], { k, moves });
  });

  // REACTION_CUT_TOO_EARLY: a shot that carries a reaction the audience must read leaves it less than the minimum
  // after the speech in it; an acting hold that does not fit.
  shots.forEach((s, k) => {
    const sp = speechOf(s, lines, wps); const left = len(s) - sp;
    const reacts = (s.beats || []).filter((b) => rIdx.get(b.id)?.kind === 'reaction' || rIdx.get(b.id)?.tempo === 'hold');
    if (reacts.length && left < FEAS.reaction_min_s) add('REACTION_CUT_TOO_EARLY', `S${k + 1}`, `Shot ${k + 1} carries ${reacts.map((b) => b.id).join(', ')} (a reaction to read) but its ${len(s)} s hold ${sp.toFixed(1)} s of speech: ${Math.max(0, left).toFixed(1)} s are left for the reaction (minimum ${FEAS.reaction_min_s} s).`, [`shot ${k + 1} [${s.t[0]}-${s.t[1]}s]`, ...reacts.map((b) => `${b.id}: ${rIdx.get(b.id)?.function || ''}`)], { k, sp: +sp.toFixed(2), len: len(s) });
  });

  // The cut checks: against the segment before (same scene, or the scene before).
  const b = slice?.boundary || { kind: 'segment' };
  if (!prev) { na('UNCLEAR_TIME_OR_LOCATION_SHIFT', 'first segment of the film'); }
  else boundaryChecks(p, ctx, { add, na, P, castIds, b });
  if (seg.beats[0] !== 1 && prev) na('UNCLEAR_TIME_OR_LOCATION_SHIFT', 'inside one scene');
  for (const c of ['WARDROBE_GAP']) if (!res[c].items.length) res[c] = ctx.sceneItems ? res[c] : { status: 'N/A', items: [], why: 'scene check runs on the first segment' };
  for (const it of ctx.sceneItems || []) if (it.segments.includes(seg.segment)) { if (res[it.rule].status === 'N/A') res[it.rule] = { status: 'PASS', items: [] }; res[it.rule].items.push(it); }
  for (const c of CODES) if (res[c].items.length) res[c].status = 'FAIL';
  return { segment: seg.segment, scene: seg.scene, codes: res };
}

// ---- Story Clarity Map against the prompt (Owner 2026-12-01) ------------------------------------------------
// clarity: [{turn, event, steps: [{role prep|action|result|reaction, see (the words a frame must show), who?, ...}],
// evidence?: {see, size close|insert|display|medium|wide}}]. Each step is found in the compiled prompt (what Seedance
// reads): the IR sentences of each shot, by the stems of its "see" words (voice parentheses and camera sentences are
// not read). Order inside one shot is compared only between sentences of the same layer (events: action, notes,
// display, posture; or lines), because acting and the line are printed in a fixed order, not in time order. A
// reaction needs only to be in the same shot as its result or later. Nothing here knows a film.
const SIMUL = /\b(as|while|at the same (?:moment|time)|simultaneously|at once|together with)\b/i;
const CLARITY_ORDER = ['prep', 'action', 'result', 'reaction'];
const LAYER = { action: 'event', display: 'event', posture: 'event', facing: 'event', in_frame: 'event', end: 'event', dialogue: 'line', acting: 'acting' };
// Shots as lists of {kind, text}: from the IR when there is one, else from the prompt text (one sentence per block).
export function shotSentences(p) {
  const secs = (p.ir?.sections || []).filter((x) => /^shot\d+$/.test(x.key));
  if (secs.length) return secs.map((x) => x.sentences.filter((y) => y.kind !== 'timing' && y.kind !== 'camera' && !(y.trace || []).some((t) => /\.cam$/.test(t))).map((y) => ({ kind: y.kind, text: String(y.text).replace(/\([^()]*\)/g, ' ') })));
  const t = String(p.text || '').split(/\n\s*Throughout:/)[0];
  const ms = [...t.matchAll(/\[\d+(?:\.\d+)?-\d+(?:\.\d+)?s\] Shot \d+/g)];
  return ms.map((m, k) => t.slice(m.index, ms[k + 1]?.index ?? t.length).replace(/\([^()]*\)/g, ' ').split(/(?<=[.!?}])\s+/).map((x) => ({ kind: 'action', text: x })));
}
const stemRe = (x) => new RegExp(`\\b${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
// The first shot holding every stem of "see"; in it, the earliest sentence holding most of them.
export function locateSee(sh, see) {
  const st = contentWords(see).map(stem).filter(Boolean); if (!st.length) return null;
  for (let k = 0; k < sh.length; k++) {
    const all = sh[k].map((x) => x.text).join(' ');
    if (!st.every((x) => stemRe(x).test(all))) continue;
    let best = -1; let n = 0;
    sh[k].forEach((x, i) => { const c = st.filter((y) => stemRe(y).test(x.text)).length; if (c > n) { n = c; best = i; } });
    const sen = sh[k][best];
    return { k, i: best, layer: LAYER[sen.kind] || 'event', pos: Math.min(...st.map((y) => { const m = stemRe(y).exec(sen.text); return m ? m.index : Infinity; })), text: sen.text };
  }
  return null;
}
// RC6 (2026-12-03): a step is linked to the shots by its beat; what proves it depends on what it is. A line is proven
// by the shot that speaks it (never by searching its words in the action); an action, result or object by its beat
// being played (structure: BLOCK when no shot plays it) and its words being found there (wording: NOTE when not).
function clarityChecks({ p, shots, add, P, seg, shotsOfBeat = () => [], lines = [] }) {
  const sh = shotSentences(p);
  const shotTxt = (k) => norm(sh[k].map((x) => x.text).join(' ')).slice(0, 240);
  for (const e of p.rhythm.clarity) {
    const tag = `T${e.turn}`;
    const found = (e.steps || []).map((st, j) => ({ st, j, at: locateSee(sh, st.see) }));
    for (const { st, j, at } of found) {
      const isLine = Number.isInteger(st.beat) && lines.some((l) => l.beat === st.beat);
      if (isLine) {
        if (!shots.some((s) => (s.dialogue || []).some((d) => d.beat === st.beat))) add('INVISIBLE_STORY_EVIDENCE', `${tag}-${j + 1}-line`, `Turn at beat ${e.turn} (${e.event}): the ${st.role} is the line of beat ${st.beat}, and no shot of ${seg.segment} speaks it.`, [`clarity ${tag} ${st.role}: ${st.see}`], { turn: e.turn, j, beat: st.beat }, 'BLOCK');
        continue;
      }
      if (!at) {
        const inSeg = Number.isInteger(st.beat) && st.beat >= seg.beats[0] && st.beat <= seg.beats[1];
        const unplayed = inSeg && !shotsOfBeat(st.beat).length;
        add('INVISIBLE_STORY_EVIDENCE', `${tag}-${j + 1}-${st.role}`, unplayed ? `Turn at beat ${e.turn} (${e.event}): the ${st.role} "${st.see}" (beat ${st.beat}) is played by no shot of ${seg.segment}.` : `Turn at beat ${e.turn} (${e.event}): the ${st.role} "${st.see}" is played, but its words are not in the prompt (check that the shot shows it).`, [`clarity ${tag} ${st.role}: ${st.see}`], { turn: e.turn, j, role: st.role }, unplayed ? 'BLOCK' : 'NOTE');
        continue;
      }
      // A reaction with a beat is linked by that beat (the shots that play it), as the other steps are; the word match
      // alone may land on another shot ("goes" in "gold").
      const rk = st.role === 'reaction' && Number.isInteger(st.beat) ? shotsOfBeat(st.beat) : [];
      if (st.role === 'reaction' && st.who && ![at.k, ...rk].some((k) => (shots[k]?.cast || []).some((c) => c.who === st.who && ['face', 'body'].includes(c.read)))) add('INVISIBLE_STORY_EVIDENCE', `${tag}-${j + 1}-reaction-${st.who.replace(/^CHAR-/, '')}`, `Turn at beat ${e.turn}: the reaction "${st.see}" is in shot ${at.k + 1}, where ${P.name(st.who)} is not readable (face or body).`, [`shot ${at.k + 1}: ${shots[at.k]?.framing || ''}`], { turn: e.turn, k: at.k });
    }
    const seen = found.filter((x) => x.at).sort((a, b) => CLARITY_ORDER.indexOf(a.st.role) - CLARITY_ORDER.indexOf(b.st.role) || a.j - b.j);
    for (let j = 1; j < seen.length; j++) {
      const a = seen[j - 1]; const b = seen[j];
      const sameShot = b.at.k === a.at.k;
      const react = b.st.role === 'reaction';
      const before = b.at.k < a.at.k || (sameShot && !react && a.at.layer === b.at.layer && (b.at.i < a.at.i || (b.at.i === a.at.i && b.at.pos < a.at.pos)));
      // One sentence that plays the cause and its effect together ("brings the gavel down as a paddle rises").
      const same = !before && !react && sameShot && a.at.i === b.at.i && SIMUL.test(a.at.text);
      if (before || same) add('MISSING_ACTION_LINK', `${tag}-${a.st.role}-${b.st.role}`, `Turn at beat ${e.turn} (${e.event}): the ${b.st.role} "${b.st.see}" is played ${before ? 'before' : 'at the same moment as'} the ${a.st.role} "${a.st.see}" (shot ${b.at.k + 1}${sameShot ? ', same shot' : `; the ${a.st.role} is in shot ${a.at.k + 1}`}): the audience cannot read cause -> effect.`, [`shot ${a.at.k + 1}: ${sameShot ? norm(b.at.text) : shotTxt(a.at.k)}`, ...(sameShot ? [] : [`shot ${b.at.k + 1}: ${shotTxt(b.at.k)}`])], { turn: e.turn, a: a.st.role, b: b.st.role, ka: a.at.k, kb: b.at.k });
    }
    const ev = e.evidence;
    if (ev?.see) {
      const at = locateSee(sh, ev.see);
      // Any shot that shows it in a frame of the right size proves it (not only the first shot holding its words).
      const fits = (k) => (ev.size === 'display' ? (shots[k]?.display || []).some((d) => d.side === 'face') : ['close', 'insert'].includes(ev.size) ? shots[k]?.shot_type === 'close' : true);
      const st = contentWords(ev.see).map(stem).filter(Boolean);
      const ok = !!at && sh.some((x, k) => st.every((y) => stemRe(y).test(x.map((z) => z.text).join(' '))) && fits(k));
      // A frame too small for the evidence it shows is structure (BLOCK); words not found are wording (NOTE). Evidence
      // with a ref (a display or prop id) is the object-state gate's (EVIDENCE_NOT_READABLE), not checked twice.
      if (!ok && !ev.ref) add('INVISIBLE_STORY_EVIDENCE', `${tag}-evidence`, `Turn at beat ${e.turn}: the evidence "${ev.see}" needs a ${ev.size} frame, but ${at ? `shot ${at.k + 1} is ${shots[at.k]?.shot_type}${ev.size === 'display' ? ' without the display face' : ''}` : 'no shot shows it'}.`, [at ? `shot ${at.k + 1}: ${shots[at.k]?.framing || ''}` : `clarity ${tag} evidence: ${ev.see}`], { turn: e.turn, ev }, at ? 'BLOCK' : 'NOTE');
    }
  }
}

// ---- cuts: the segment before against this one --------------------------------------------------------------------
function boundaryChecks(p, ctx, { add, na, P, castIds, b }) {
  const { prev, spec } = ctx; const { seg, plan, slice } = p;
  const q = prev.p; const qShots = q.plan?.shots || []; const shots = plan?.shots || [];
  const sameScene = q.seg.scene === seg.scene;
  const kind = sameScene ? 'segment' : b.kind;
  const cont = ['segment', 'continuous'].includes(kind);
  const qP = people(prev.contract, spec);
  const both = [...new Set([...Object.keys(q.slice?.end?.people || {}), ...Object.keys(slice?.start?.people || {})])].filter(isChar);
  const tag = `${q.seg.segment}>`;
  // Data across the cut (same place, same moment): presence, posture, props.
  if (cont) {
    for (const w of both) {
      const a = q.slice?.end?.people?.[w]; const z = slice?.start?.people?.[w];
      if ((a?.presence === 'present') !== (z?.presence === 'present')) add('PRESENCE_DISCONTINUITY', `${tag}${w.replace(/^CHAR-/, '')}`, `${P.name(w)} is ${a?.presence || 'absent'} at the end of ${q.seg.segment} and ${z?.presence || 'absent'} at the start of ${seg.segment}, in the same moment, with no entrance or exit.`, [`${q.seg.segment} end: ${a?.presence}`, `${seg.segment} start: ${z?.presence}`], { w, a: a?.presence, z: z?.presence });
      else if (a?.presence === 'present' && a.posture && z?.posture && a.posture !== z.posture) add('POSE_DISCONTINUITY', `${tag}${w.replace(/^CHAR-/, '')}`, `${P.name(w)} ends ${q.seg.segment} ${a.posture} and starts ${seg.segment} ${z.posture} with no posture change between.`, [`${q.seg.segment} end: ${a.posture}`, `${seg.segment} start: ${z.posture}`], { w, a: a.posture, z: z.posture });
    }
    for (const pid of new Set([...Object.keys(q.slice?.end?.props || {}), ...Object.keys(slice?.start?.props || {})])) {
      const a = q.slice?.end?.props?.[pid]; const z = slice?.start?.props?.[pid];
      if (a && z && (a.holder !== z.holder || (a.state ?? null) !== (z.state ?? null))) add('PROP_STATE_DISCONTINUITY', `${tag}${pid.replace(/^PROP-/, '')}`, `${pid} ends ${q.seg.segment} ${a.holder}${a.state ? ` (${a.state})` : ''} and starts ${seg.segment} ${z.holder}${z.state ? ` (${z.state})` : ''}, in the same moment.`, [`${q.seg.segment} end`, `${seg.segment} start`], { pid, a: [a.holder, a.state], z: [z.holder, z.state] });
    }
    // Words across the cut: the posture the last words of the clip before give, against the first words here.
    for (const w of castIds) {
      const said = (s, PP, ids) => norm(shotText(s)).split(/[.;]/).flatMap((c) => postureClaims(c, ids, PP)).filter((c) => c.w === w).map((c) => c.posture);
      const qIds = [...new Set(qShots.flatMap((s) => (s.cast || []).map((c) => c.who)))].filter(isChar);
      const lastSaid = [...qShots].reverse().map((s) => said(s, qP, qIds)).find((x) => x.length)?.[0];
      const firstSaid = shots.map((s) => said(s, P, castIds)).find((x) => x.length)?.[0];
      const moved = (slice?.events || []).some((e) => e.who === w && e.attr === 'posture');
      if (lastSaid && firstSaid && lastSaid !== firstSaid && !moved) add('POSE_DISCONTINUITY', `${tag}${w.replace(/^CHAR-/, '')}-words`, `The words of ${q.seg.segment} last have ${P.name(w)} ${lastSaid}; the first words of ${seg.segment} have them ${firstSaid}.`, [], { w, lastSaid, firstSaid });
    }
  }
  // A cut in time or place: shot 1 must make it readable.
  if (!sameScene && ['gap', 'location_change'].includes(kind)) {
    const s1 = shots[0] || {}; const t1 = `${s1.framing || ''} ${s1.action || ''}`;
    const qLoc = q.slice?.scene ? prev.contract?.location?.id : null; const loc = ctx.contract?.location?.id;
    const samePlace = qLoc && qLoc === loc;
    const common = castIds.filter((w) => (prev.p.plan?.shots || []).some((s) => (s.cast || []).some((c) => c.who === w)));
    const wide = ['wide', 'establishing'].includes(s1.shot_type);
    const placeWords = idWords(loc || '').concat(contentWords(ctx.contract?.location?.name || '').slice(0, 3));
    if (samePlace && !TIME_RE.test(t1)) add('UNCLEAR_TIME_OR_LOCATION_SHIFT', `${tag}time`, `${seg.segment} follows ${q.seg.segment} in the same place after a time gap (${b.reason || kind}), but shot 1 shows no change of time (light, window, clock, a marker): the audience reads it as the same moment, so positions${common.length ? ` of ${common.map(P.name).join(', ')}` : ''} and feelings seem to jump.`, [`${q.seg.segment} light: ${prev.contract?.location?.light || ''}`, `${seg.segment} light: ${ctx.contract?.location?.light || ''}`, `shot 1: ${t1}`], { kind, t1 });
    else if (!samePlace && common.length && !wide && !TIME_RE.test(t1) && !placeWords.some((w) => w && lower(t1).includes(w))) add('UNCLEAR_TIME_OR_LOCATION_SHIFT', `${tag}place`, `${seg.segment} moves ${common.map(P.name).join(', ')} to another place (${b.reason || kind}), but shot 1 (${s1.shot_type || '?'}) shows neither the new place nor a change of time.`, [`shot 1: ${t1}`], { kind, t1 });
  }
}

// ---- per scene (S5 of the chain audit): wardrobe the script names that no look gives; rain and nobody wet ---------
export function sceneChecks({ key, contract, spec, scene, segs, world }) {
  const items = [];
  const first = segs?.[0]?.segment; if (!first) return items;
  const beats = scene?.beats || [];
  const add = (rule, tag, reason, evidence, data, segments = [first]) => items.push({ id: `${rule}-${key}-${tag}`, rule, scene: key, segments, reason, evidence, fingerprint: fingerprint({ rule, key, tag, data }) });
  const segOfBeat = (n) => segs.find((s) => s.beats[0] <= n && n <= s.beats[1])?.segment || first;
  const ch = new Map((spec?.characters || []).map((c) => [c.id, c]));
  const texts = [...(contract?.characters || []).map((c) => ch.get(c.id)).filter(Boolean).flatMap((c) => [c.subject, JSON.stringify(c.design || {}), JSON.stringify(c.colours || []), ...(c.traits || []).map((t) => t.text || t), ...(c.looks || []).flatMap((l) => [l.phrase, l.look_note])]),
    ...(contract?.props || []).map((p) => p.desc), ...(spec?.props || []).map((p) => `${p.subject} ${p.id}`)].map((t) => String(t || '').toLowerCase().replace(/-/g, ' '));
  const covered = (noun) => texts.some((t) => new RegExp(`\\b${noun.replace(/-/g, ' ')}s?\\b`).test(t));
  const seen = new Set();
  for (const b of beats) for (const m of String(b.text).matchAll(new RegExp(`\\b(her|his|their|[A-Z][a-z]+'s)\\s+(${GARMENTS.join('|')})\\b`, 'g'))) {
    const noun = m[2].toLowerCase(); if (seen.has(noun) || covered(noun)) continue; seen.add(noun);
    add('WARDROBE_GAP', noun.replace(/\s+/g, '_'), `Beat ${b.n} names "${m[0]}", but no look, board or prop of ${key}'s people gives a ${noun}: the model invents one, or it appears from nowhere.`, [`${key} beat ${b.n}: ${b.text}`], { noun, beat: b.n }, [segOfBeat(b.n)]);
  }
  return items;
}

// ---- report ---------------------------------------------------------------------------------------------------------
export function qcMarkdown({ film, results, levels }) {
  const L = [`# STORY QC — ${film.title || film.slug}`, '', 'Generated on every run (src/storycheck.mjs). Every finding with its evidence; a segment with none is not listed. Each FAIL has one level (src/gate.mjs qcLevel): BLOCK goes back to the file that wrote it (PENDING.md, bounded repair), HOLD keeps the segment from render-ready (a code fault), NOTE is for reading only.', ''];
  const tot = Object.fromEntries(CODES.map((c) => [c, { FAIL: 0, PASS: 0, 'N/A': 0 }]));
  for (const r of results) for (const c of CODES) tot[c][r.codes[c].status]++;
  L.push('| Code | FAIL | PASS | N/A |', '|---|---|---|---|', ...CODES.map((c) => `| ${c} | ${tot[c].FAIL} | ${tot[c].PASS} | ${tot[c]['N/A']} |`), '');
  for (const r of results) {
    const fails = CODES.filter((c) => r.codes[c].status === 'FAIL');
    const objects = r.objects || []; // objects, hands and light (src/objstate.mjs gateObjectState)
    if (!fails.length && !objects.length) continue;
    L.push(`## ${r.segment}${fails.length ? ` — ${fails.join(', ')}` : ''}`);
    for (const it of objects) L.push(`- **${levels(it)}** ${it.rule} (${it.id}): ${it.reason}`);
    for (const c of fails) for (const it of r.codes[c].items) { L.push(`- **${levels(it)}** ${it.id}: ${it.reason}`); for (const e of it.evidence) L.push(`  - ${e}`); }
    L.push('');
  }
  return L.join('\n');
}

// ---- Story Clarity Map (rhythm.json "clarity", Owner 2026-12-01) ------------------------------------------
// One entry per turn of the segment (segment.json turns = its important events): what the audience must SEE, in
// order, for cause -> effect to read: prep (how they know the cause) -> action -> result -> reaction. Steps need not be
// separate shots, but each is seen and none plays at the same moment as the one before. Every step has a source: the
// script's words, a fixed note or display of the contract, an Owner-chosen decision; "director" only for a prep framing
// or a reaction (an action or result the script does not write is an Owner decision, never a director choice).
export const CLARITY_ROLES = ['prep', 'action', 'result', 'reaction'];
export const EVIDENCE_SIZES = ['close', 'insert', 'display', 'medium', 'wide'];
export function validateClarity(rhythm, { seg, scene, contract }) {
  const E = [];
  const at = (w) => `segments/${seg.segment}/rhythm.json clarity${w ? ' ' + w : ''}`;
  const turns = [...new Set((seg.turns || []).map((x) => x.beat))];
  if (!turns.length) return { errors: E };
  const cl = rhythm?.clarity;
  if (!Array.isArray(cl)) { E.push(issue('CL1', at(''), `the Story Clarity Map is required: one entry per turn of ${seg.segment} (beats ${turns.join(', ')})`)); return { errors: E }; }
  for (const b of turns) if (!cl.some((e) => e.turn === b)) E.push(issue('CL1', at(''), `turn at beat ${b} has no entry`));
  cl.forEach((e, i) => {
    const w = (f) => at(`[${i}]${f ? '.' + f : ''}`);
    if (!turns.includes(e.turn)) E.push(issue('CL1', w('turn'), `${e.turn} is not a turn beat of ${seg.segment} (${turns.join(', ')})`));
    if (!String(e.event || '').trim()) E.push(issue('CL2', w('event'), 'event: the event in a few words'));
    const steps = Array.isArray(e.steps) ? e.steps : [];
    const roles = steps.map((s) => s?.role);
    for (const r of ['action', 'result']) if (!roles.includes(r)) E.push(issue('CL2', w('steps'), `a ${r} step is required`));
    if (!roles.includes('reaction') && !String(e.no_reaction || '').trim()) E.push(issue('CL2', w('steps'), 'a reaction step (who confirms what it means), or no_reaction: why'));
    const idx = roles.map((r) => CLARITY_ROLES.indexOf(r));
    if (idx.some((x) => x < 0) || idx.some((x, j) => j && x < idx[j - 1])) E.push(issue('CL3', w('steps'), `roles in time order: ${CLARITY_ROLES.join(' -> ')} (a role may repeat: a bid, then the final call)`));
    steps.forEach((s, j) => {
      const sw = (f) => w(`steps[${j}]${f ? '.' + f : ''}`);
      const n = String(s?.see || '').trim().split(/\s+/).filter(Boolean).length;
      if (!n || n > 6) E.push(issue('CL2', sw('see'), 'see: 1-6 words a frame must show (distinct words: the QC finds them in the prompt)'));
      if (s?.beat !== undefined && !(Number.isInteger(s.beat) && s.beat <= seg.beats[1])) E.push(issue('CL2', sw('beat'), `beat ${s.beat}: a beat of this scene up to ${seg.beats[1]}`));
      if (s?.role === 'reaction' && !(contract?.characters || []).some((c) => c.id === s.who)) E.push(issue('CL2', sw('who'), `who reacts: a character of the contract (${s?.who})`));
      if (['action', 'result'].includes(s?.role) && !Number.isInteger(s?.beat)) E.push(issue('CL4', sw('beat'), `beat: the script beat that writes this ${s.role} (one the script does not write is an open decision of the contract, never a director choice)`));
    });
    if (e.evidence !== undefined && (!String(e.evidence?.see || '').trim() || !EVIDENCE_SIZES.includes(e.evidence?.size))) E.push(issue('CL2', w('evidence'), `evidence: {see, size ${EVIDENCE_SIZES.join('|')}} (the proof the audience must read, and the frame that can read it)`));
  });
  return { errors: E };
}
// An object named as changed in the direction (tears the letter): a change to an object is an op of the contract at its beat.
const PROP_VERBS = /\b(crush|crumple|scrunch|tear|rip|shred|drop|throw|toss|break|snap|smash|spill|fling)(e?s|ed|ing)?\b/i;
const NOT_HANDS = /\b(eyes?|gaze|look|voice|shoulders?|head|chin|face|smile|jaw|breath|lids?|brows?|mouth|lips?)\s+(\w+\s+)?$/i;
export function propChange(text, props) {
  const t = String(text || ''); const m = PROP_VERBS.exec(t); if (!m) return null;
  if (NOT_HANDS.test(t.slice(0, m.index))) return null;
  const after = t.slice(m.index + m[0].length).toLowerCase();
  if (/^\s+(to|toward|towards|away|back|low|lower|down to|into silence)\b/.test(after)) return null;
  const near = [...t.slice(0, m.index).toLowerCase().split(/\s+/).slice(-4), ...after.split(/\s+/).slice(0, 5)].join(' ');
  return props.find((p) => [p.label, ...(p.aliases || [])].filter(Boolean).some((w) => { const k = String(w).toLowerCase().replace(/^(the|a|an) /, ''); return k && near.includes(k); })) || null;
}

// ---- the hidden truth ---------------------------------------------------------------------------------------------
const hiddenWords = (s) => contentWords(s).filter((w) => w.length >= 4);
const stem6 = (w) => w.replace(/(ingly|edly|ing|ed|es|s|ly)$/, '').slice(0, 6);
const sentencesOf = (t) => String(t || '').split(/(?<=[.!?}])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
// HIDDEN FROM VIEWER in the script's Scene Intent: the hidden truth's own words (not
// on the page of this scene, not a name) in one sentence of the prompt.
export const hiddenIntent = (scene) => (scene.intent || []).map((x, i) => ({ ...x, n: i + 1 })).filter((x) => x.kind === 'hidden').map((x) => ({ tag: `I${x.n}`, from: `Scene Intent ${x.n}`, text: x.text }));
export function hiddenLeaks(p, { secrets, contract, scene, nameOf }) {
  const items = []; const seg = p.seg;
  const add = (rule, tag, reason, evidence, level) => items.push({ id: `${rule}-${seg.segment}-${tag}`, rule, scene: seg.scene, segments: [seg.segment], reason, evidence, level, fingerprint: sha256(`${rule}|${seg.segment}|${tag}|${reason}`).slice(0, 16) });
  const page = new Set(hiddenWords(scene.beats.map((y) => [y.speakerLabel, y.parenthetical, y.text].join(' ')).join(' ')).map(stem6));
  const names = new Set((contract.characters || []).flatMap((c) => hiddenWords(nameOf(c.id)).map(stem6)));
  for (const mb of secrets) {
    const secret = [...new Set(hiddenWords(mb.text).map(stem6))].filter((w) => !page.has(w) && !names.has(w));
    if (secret.length < 2) continue;
    const need = Math.min(3, secret.length);
    for (const s of sentencesOf(p.text)) {
      const found = secret.filter((w) => hiddenWords(s).map(stem6).includes(w));
      if (found.length >= 2) { add('HIDDEN_LEAK', `${mb.tag}-${sha256(s).slice(0, 6)}`, `${mb.from}: HIDDEN FROM VIEWER "${mb.text}" — this prompt sentence carries its words (${found.join(', ')}): the audience could be shown what they must not know yet. Keep it in the person's subtext, not in the prompt.`, [s.slice(0, 300)], found.length >= need ? 'BLOCK' : 'NOTE'); }
    }
  }
  return items;
}
