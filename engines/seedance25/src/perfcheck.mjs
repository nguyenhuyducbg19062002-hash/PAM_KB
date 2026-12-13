// C3 QC (Owner, 2026-12-01): story clarity, action causality, continuity at shot / segment / scene cuts, and acting.
// Deterministic code over the pipeline's own data (contract, slice and expected states, Rhythm Map, Shot Plan, the
// compiled prompt) and, with Performance DNA on, the DNA, the Scene Performance Map and the shots' acting / voice.
// Every code gets PASS / FAIL / N/A per segment, and every FAIL carries its evidence (shot, words, numbers). Nothing
// here is tied to a film, a scene id or a prompt number: the vocabulary is general English (perfcheck tests run it on
// an invented fixture too). A FAIL says the data cannot show the story works; it never rewrites a plan.
// With film.json "performance": "dna/1" a FAIL is a REVIEW item (gate REVIEW, not render-ready until fixed or
// confirmed in review-confirmations.json); without it the report is written and nothing is gated.
import { fingerprint } from './chain.mjs';
import { norm, callName } from './util.mjs';
import { CHANNEL_RE, ABSTRACT_RE, CLICHE_RE, labelOnly, dnaOf, acts, actingSentence } from './performance.mjs';
import { opCost, cutOn } from './objstate.mjs';

export const CODES = ['GENERIC_PERFORMANCE', 'PERSONA_VIOLATION', 'MISSING_TRIGGER', 'EMOTIONAL_JUMP', 'MISSING_ACTION_LINK', 'INVISIBLE_STORY_EVIDENCE',
  'POSE_DISCONTINUITY', 'PROP_STATE_DISCONTINUITY', 'PRESENCE_DISCONTINUITY', 'UNCLEAR_TIME_OR_LOCATION_SHIFT', 'SHOT_OVERLOAD', 'REACTION_CUT_TOO_EARLY',
  'VOICE_PERFORMANCE_MISMATCH', 'WARDROBE_GAP', 'WEATHER_STATE'];

// ---- general vocabulary -----------------------------------------------------------------------------------------
// Zones where a person is seated unless told otherwise (a bench, a desk, a table ...). A different posture there
// must be said in a shot, not only in the Opening state (the model takes the zone's default). film.json
// "c3": {"seat_zones": [...]} replaces the list.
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
const HOLD_RE = /\b(holds?|holding|clutch(?:es|ing)?|grips?|gripping|carries|carrying|in (?:his|her|their) (?:hand|hands|palm|fist))\b/i;
const GROUP_RE = /\b(crowds?|guests|audience|spectators|onlookers|bystanders|passers-?by|bidders|buyers|diners|patrons|customers|shoppers|passengers|commuters|reporters|journalists|photographers|the press|paparazzi|jury|jurors|congregation|mourners|students|workers|dealers|investors|fans|everyone|everybody|(?:back|front|middle) row|rows of (?:people|guests|bidders|seats filled))\b/i;
const PEOPLE_RE = /\b(people|guests|crowds?|bidders|buyers|audience|men|women|figures|strangers|customers|diners|passengers|reporters|photographers|officers|staff|dealers|investors|onlookers|spectators|attendees|bystanders|patrons|students|workers|fans|jurors|mourners|collectors|room full)\b/i;
// A person the cast does not list ("a bidder", "the waiter"): a pronoun may be theirs.
const GENERIC_PERSON = /\b(man|men|woman|women|boy|girl|guy|lady|gentleman|person|someone|somebody|stranger|figure|child|kid|waiter|waitress|guard|officer|driver|clerk|customer|vendor|worker|nurse|doctor|bartender|attendant|assistant|servant|maid|cop|soldier|bidders?|buyers?|guests?|crowd|audience|people)\b/i;
const TIME_RE =/\b(night(?:time|fall)?|midnight|dawn|sunrise|morning|noon|afternoon|dusk|sunset|evening|twilight|later|next day|hours later|days later|darkness|dark (?:window|room|street|glass)|window(?:s)? (?:is |are )?dark|lamplight|lamp(?:s)? (?:is |are )?(?:on|lit)|lit lamp|moonlight|daylight|sunlight|streetlights?|first light|grey light|blue light|clock)\b/i;
const NEG_HIGH = /\b(voice (?:breaks|breaking|cracks|cracking)|breaks? down|in tears|tears (?:well|fill|run|stream|spill)|eyes (?:fill|well|brim)|tearful|crying|cries|sobs?|sobbing|trembl\w*|chokes?|choking|furious|rage|screams?|shaking with)\b/i;
const POS = /\b(laughs?|laughing|laughter|smil\w*|grins?|grinning|amused|teasing|playful|giggl\w*|beams?|beaming)\b/i;
const QUIET = /\b(whisper\w*|quiet(?:ly)?|soft(?:ly)?|low|hushed|murmur\w*|under (?:his|her|their) breath)\b/i;
const LOUD = /\b(shouts?|shouting|yells?|yelling|raised voice|voice raised|raises (?:his|her|their) voice|loud(?:ly)?|barks?|bellows?|roars?)\b/i;
const CALM = /\b(calm(?:ly)?|steady|level|even|flat|composed|controlled|unhurried)\b/i;
const BREAK = /\b(break(?:s|ing)?|crack(?:s|ing)?|trembl\w*|shaky|sob\w*|tearful|chok\w*)\b/i;
const WARM = /\b(warm(?:ly)?|amused|teasing|playful|fond(?:ly)?|laughing|tender(?:ly)?|gentle|smil\w*|sweet)\b/i;
const COLD = /\b(cold(?:ly)?|cool|icy|hostile|contempt\w*|venom\w*|cutting|glacial)\b/i;
const HANDLING = /\b(picks? up|puts?|sets? (?:down|on)|drops?|takes?|lifts?|opens?|closes?|shuts?|locks?|unlocks?|types?|swipes?|tears?|hands (?:over|it|her|him)|slides?|pulls?|pushes?|throws?|tosses?|grabs?|snatches?|presses?|writes?|signs?|dumps?|yanks?|pockets?|unscrews?|unfolds?|folds?|flips?|buttons?|catches?|shoves?|pours?|dials?|stamps?|unhooks?|hooks?|wraps?|slips? (?:off|on)|turns? (?:it|over))\b/gi;
const ACTION_VERB = /\b(picks?|puts?|sets?|drops?|takes?|lifts?|opens?|closes?|shuts?|locks?|unlocks?|types?|swipes?|tears?|hands?|gives?|slides?|pulls?|pushes?|throws?|tosses?|grabs?|snatches?|presses?|writes?|signs?|stamps?|dumps?|yanks?|pockets?|unfolds?|folds?|flips?|catches?|shoves?|pours?|drinks?|dials?|unhooks?|hooks?|wraps?|slips?|crosses|walks?|steps?|runs?|enters?|leaves|exits?|sits?|stands?|kneels?|rises?|kisses?|hugs?|embraces?|slaps?|shakes?|rubs?|guides?|files?|turns?|holds?|reaches?|hammers?|strikes?|falls?|bangs?|knocks?|swings?)\b/i;
const FAST = /\b(runs?|running|rush(?:es|ing)?|hurr(?:y|ies|ying)|bolts?|lunges?|lunging|dash(?:es)?|races?|sprints?|charges?|scrambles?|strides?)\b/i;
const SLOW = /\b(strolls?|strolling|ambles?|unhurried|slowly|saunters?|wanders?)\b/i;
const RAIN = /\b(rain|raining|rainy|downpour|drizzle|storm)\b/i;
const SHELTER = /\b(doorway|inside|under the|under an|awning|car|cab|window)\b/i;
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
const postureIn = (t) => POSTURE_WORD.filter(([, re]) => re.test(t)).map(([p]) => p);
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
// Is the word at i said of w? Its grammatical subject when one is found; otherwise the clause names only w (or
// nobody: it continues w), or w is the name nearest before it ("Brynn's eyes widen").
function saidOf(cl, i, w, ids, P) {
  const sub = subjectAt(String(cl), i, ids, P, null);
  if (sub) return sub === w;
  const named = ids.filter((x) => P.re.get(x)?.test(cl));
  if (!named.length || (named.length === 1 && named[0] === w)) return true;
  return nameHits(cl, ids, P).filter((n) => n.end <= i).sort((a, b) => b.end - a.end)[0]?.w === w;
}
// w speaks an exclamation in this shot (a line of theirs with "!"): the script itself gives the loudness.
const exclaims = (s, w, lines) => (s.dialogue || []).some((d) => { const ln = lines.find((l) => l.beat === d.beat); return ln?.speaker === w && (d.sentences || []).some((n) => /!/.test(String(ln.sentences?.[n - 1] || ''))); });
// The person a whole clause is about: the first name in it, or the fallback when it names nobody.
const clauseSubject = (t, ids, P, fallback) => nameHits(t, ids, P).sort((a, b) => a.i - b.i)[0]?.w || fallback;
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

// ---- per segment ------------------------------------------------------------------------------------------------
// p = {seg, rhythm, plan, ir, text, slice, expected}; ctx = {contract, scene, spec, film, dna, world, prev (previous
// segment's p and its contract/scene, or null), first (first segment of its scene)}.
export function checkSegment(p, ctx) {
  const { contract, scene, spec, film, dna = null, prev = null } = ctx;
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
  const actingOf = (s) => (s.acting || []);
  const textWithActing = (s) => `${shotText(s)} ${actingOf(s).map((a) => actingSentence(a, P.name)).join(' ')}`;
  const performers = shots.some((s) => String(s.performance || '').trim() || actingOf(s).length);

  // GENERIC_PERFORMANCE: an emotion's name with no visible sign; a default cliché the person's DNA does not hold;
  // with DNA, an acting character who never uses one sign of their own.
  if (!performers) na('GENERIC_PERFORMANCE', 'no shot asks for acting');
  shots.forEach((s, k) => {
    const T = `${s.performance || ''}`;
    for (const cl of norm(T).split(/[.;]/).map((x) => x.trim()).filter(Boolean)) {
      if (ABSTRACT_RE.test(cl) && !CHANNEL_RE.test(cl)) add('GENERIC_PERFORMANCE', `S${k + 1}-label`, `Shot ${k + 1} names a feeling ("${cl}") with no visible sign: Seedance plays an average version of it.`, [`shot ${k + 1} performance: ${T}`], { k, cl });
    }
    const byWho = clausesBy(textWithActing(s), castIds, P, (s.cast || []).length === 1 ? s.cast[0].who : null);
    for (const [w, cls] of byWho) for (const cl of cls) {
      const m = CLICHE_RE.exec(cl); if (!m) continue;
      // Calibration 2026-12-01: the reaction is said OF someone ("Celeste screams Dale's name" is not Dale's scream);
      // a loud reaction over the person's own exclamation line, or words the script itself writes, are not defaults.
      if (!saidOf(cl, m.index, w, castIds, P)) continue;
      if (/\b(scream|shout|yell)/i.test(m[0]) && exclaims(s, w, lines)) continue;
      if (segScript.includes(lower(m[0]))) continue;
      const own = dnaOf(dna, w); const vocab = lower([...(own?.gestures || []), ...(own?.micro || []), ...Object.values(own?.ladder || {}).flat().map((x) => x.signs)].join(' '));
      if (own && vocab.includes(lower(m[0]))) continue;
      add('GENERIC_PERFORMANCE', `S${k + 1}-${w.replace(/^CHAR-/, '')}-cliche`, `Shot ${k + 1}: "${m[0]}" for ${P.name(w)} is a default reaction${own ? ' that is not in their Performance DNA' : ''}; give the reaction this person would have.`, [`shot ${k + 1}: ${cl}`], { k, w, m: m[0] });
    }
  });
  // RC1 (Owner 2026-12-03): no rule asks for a DNA signature sign in every segment (it pushed the same signs into
  // every shot). How often a sign repeats across the film is a signal in the report (repetitionSignal), never a FAIL.

  // PERSONA_VIOLATION: (always) a shot's action opens with "He"/"She" while everyone readable in the shot is known to
  // be of the other sex and no other person is named (identity: the model plays the wrong person or a stranger);
  // (DNA) words of the person's "never" list in their acting, performance, emotion or voice.
  shots.forEach((s, k) => {
    const inShot = (s.cast || []).filter((c) => isChar(c.who) && c.read !== 'offscreen').map((c) => c.who);
    if (!inShot.length || GENERIC_PERSON.test(`${s.framing || ''} ${s.action || ''}`)) return;
    for (const m of norm(s.action || '').matchAll(/(?:^|[.;!?]\s+)(He|She)\b/g)) {
      const want = m[1] === 'He' ? 'm' : 'f';
      const sexes = inShot.map((w) => P.sex(w));
      if (sexes.some((x) => x === want || x === null)) continue;
      add('PERSONA_VIOLATION', `S${k + 1}-pronoun-${m[1].toLowerCase()}`, `Shot ${k + 1} says "${m[1]}", but ${inShot.map(P.name).join(', ')} ${inShot.length > 1 ? 'are' : 'is'} ${want === 'm' ? 'a woman' : 'a man'} in the reference spec and no one else is named: the model plays the wrong person.`, [`shot ${k + 1} action: ${norm(s.action)}`, ...inShot.map((w) => `${w}: ${(spec?.characters || []).find((c) => c.id === w)?.subject || ''}`)], { k, p: m[1], inShot });
    }
  });
  if (!dna) { if (!res.PERSONA_VIOLATION.items.length) na('PERSONA_VIOLATION', 'no Performance DNA and no identity mismatch'); }
  else shots.forEach((s, k) => {
    const byWho = clausesBy(textWithActing(s), castIds, P, (s.cast || []).length === 1 ? s.cast[0].who : null);
    for (const d of s.dialogue || []) { const spk = lines.find((l) => l.beat === d.beat)?.speaker; if (byWho.has(spk)) byWho.get(spk).push(`${d.emotion || ''} ${d.voice ? Object.values(d.voice).flat().join(' ') : ''}`); }
    for (const [w, cls] of byWho) for (const f of dnaOf(dna, w)?.forbidden || []) for (const m of f.match) {
      const re = new RegExp(`\\b${m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      const cl = cls.find((c) => re.test(c));
      if (cl) add('PERSONA_VIOLATION', `S${k + 1}-${w.replace(/^CHAR-/, '')}-${m.replace(/\W+/g, '_')}`, `Shot ${k + 1}: ${P.name(w)} "${m}", but their DNA says never: ${f.text}.`, [`shot ${k + 1}: ${cl}`], { k, w, m });
    }
  });

  // MISSING_TRIGGER: a reaction played before its cause; acting whose trigger beat comes later.
  shots.forEach((s, k) => {
    for (const b of s.beats || []) {
      const rb = rIdx.get(b.id); if (rb?.kind !== 'required_reaction') continue;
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
    for (const a of actingOf(s)) if (Number.isInteger(a.trigger_beat)) {
      const ts = shotsOfBeat(a.trigger_beat);
      if (a.trigger_beat >= seg.beats[0] && (!ts.length || Math.min(...ts) > k)) add('MISSING_TRIGGER', `S${k + 1}-${a.who.replace(/^CHAR-/, '')}`, `Shot ${k + 1}: ${P.name(a.who)} reacts to beat ${a.trigger_beat}, which is not shown or heard before this shot.`, [`acting: ${a.perceives}`], { k, a });
    }
  });

  // EMOTIONAL_JUMP is decided at cuts (boundary below) and by the map validator (PM4/PM5); here: two acting
  // entries of one person in consecutive shots that jump more than the DNA allows is left to PM4.

  // MISSING_ACTION_LINK: a scripted action never played on screen; a result printed before its action.
  const shotTxt = lower(shots.map((s) => textWithActing(s)).join(' '));
  for (const b of segBeats.filter((x) => x.kind === 'action')) {
    for (const cl of norm(b.text).split(/[.;]|,\s*(?:and\s+)?|\s+and\s+(?=(?:he|she|they|[A-Z][a-z]+)\b)/).map((x) => x.trim()).filter(Boolean)) {
      if (!ACTION_VERB.test(cl) || /n't\b|\b(not|never|nothing|nobody)\b/i.test(cl)) continue; // what does not happen is not an action
      const verb = stem(ACTION_VERB.exec(cl)[1]);
      const words = contentWords(cl).filter((w) => !P.re.size || ![...P.re.values()].some((re) => re.test(w[0].toUpperCase() + w.slice(1))));
      const found = words.filter((w) => promptStems.has(stem(w)));
      const verbSeen = new RegExp(`\\b${verb}`, 'i').test(shotTxt);
      // Another verb for the same act ("lifts the draft" for "picks up the draft"): the object is handled in one sentence.
      const objSeen = found.some((fw) => shots.some((s) => norm(textWithActing(s)).split(/[.;]/).some((c) => new RegExp(`\\b${stem(fw)}`, 'i').test(c) && ACTION_VERB.test(c))));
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
    const own = (contract.prop_states || []).filter((s) => s.prop === pr.id);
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
  for (const [w, ids] of Object.entries(rhythm?.required_reactions || {})) for (const id of ids) {
    const ks = shotsOfR(id);
    if (ks.length && !ks.some((k) => (shots[k].cast || []).some((c) => c.who === w && ['face', 'body'].includes(c.read)))) add('INVISIBLE_STORY_EVIDENCE', `${w.replace(/^CHAR-/, '')}-${id}`, `${P.name(w)}'s required reaction ${id} is carried by shot(s) ${ks.map((k) => k + 1).join(', ')}, where the audience cannot read them (not in cast with face or body).`, [`${id}: ${rIdx.get(id)?.function || ''}`], { w, id, ks });
  }
  for (const d of (contract?.displays || []).filter((x) => x.caption !== true && x.beat >= seg.beats[0] && x.beat <= seg.beats[1])) {
    if (!shots.some((s) => (s.display || []).some((x) => x.id === d.id && x.side === 'face'))) add('INVISIBLE_STORY_EVIDENCE', `display-${d.id}`, `${d.surface} shows ${d.shows}, but no shot shows its face: the audience never reads it.`, [`display ${d.id} beat ${d.beat}: "${d.quote}"`], { id: d.id });
  }

  // Story Clarity Map (rhythm.json "clarity", written with the Rhythm Map when Performance DNA is on): every step of
  // each important event must be SEEN in the prompt, in order (prep -> action -> result -> reaction), never two of
  // them at the same moment, and the evidence in a frame that can read it.
  if (Array.isArray(rhythm?.clarity)) clarityChecks({ p, shots, add, P, seg, shotsOfBeat, lines });

  // POSE_DISCONTINUITY: a posture other than the zone's default never said in a shot; shot words that contradict the
  // posture state; a posture change in words with no posture event.
  const seatZones = film?.c3?.seat_zones || SEAT_ZONES;
  const visibleBody = (s, w) => (s.cast || []).some((c) => c.who === w && ['face', 'body'].includes(c.read)) || (s.visible_entities || []).some((v) => v.who === w && v.read === 'present');
  const irPosture = new Set(((p.ir?.sections || []).filter((x) => x.key.startsWith('shot')).flatMap((x) => x.sentences.filter((y) => y.kind === 'posture').flatMap((y) => (y.asserts || []).map((a) => a.who)))));
  const assertedText = new Map();
  shots.forEach((s, k) => {
    const x = xs[k]; if (!x) return;
    const byWho = clausesBy(textWithActing(s), castIds, P, (s.cast || []).length === 1 ? s.cast[0].who : null);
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
    const seatP = seatDefault(zone, st.anchor, seatZones); if (seatP === null) continue;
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
  const gm = segBeats.filter((b) => b.kind === 'action').map((b) => [b, GROUP_RE.exec(b.text)]).find(([, m]) => m);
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
    const T = textWithActing(s);
    for (const id of x.completes || []) {
      const e = byId.get(id); if (!e || e.kind === 'prop' || e.attr !== 'anchor' || !isChar(e.who)) continue;
      const j0 = xs.findIndex((y) => (y.playing || []).includes(id) || (y.completes || []).includes(id));
      const from = xs[j0 >= 0 ? j0 : k]?.before?.people?.[e.who]?.anchor; const to = e.to;
      if (!from || !to || from === to || !at.has(from) || !at.has(to)) continue;
      const [a, b] = [at.get(from), at.get(to)]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (d < FEAS.min_move_m) continue;
      const first = (callName(P.name(e.who), e.who) || '').toLowerCase();
      const own = T.split(/[.;]/).filter((c) => c.toLowerCase().includes(first)).join(' ') || T;
      const pace = FAST.test(own) ? 'fast' : SLOW.test(own) ? 'slow' : 'walk';
      const sitting = xs[j0 >= 0 ? j0 : k]?.before?.people?.[e.who]?.posture;
      const need = d / FEAS.speeds[pace] + (sitting && sitting !== 'standing' ? FEAS.posture : 0);
      const beatStart = shots.findIndex((_, q) => shotBeats[q].has(e.beat));
      // seen before the move: a shot that already plays the move (begins it) is part of the walk, not a wait before it
      let lastSeen = -1; for (let q = (j0 >= 0 && j0 < k ? j0 : k) - 1; q >= 0; q--) if (shown(q, e.who)) { lastSeen = q; break; }
      const start = Math.max(beatStart >= 0 ? shots[beatStart].t[0] : s.t[0], lastSeen >= 0 ? shots[lastSeen].t[1] : 0);
      const avail = s.t[1] - start;
      if (need > avail) add('SHOT_OVERLOAD', `S${k + 1}-${e.who.replace(/^CHAR-/, '')}-move`, `${P.name(e.who)} must go ${from} -> ${to} (${d.toFixed(1)} m on the ground plan) at a ${pace} pace: about ${need.toFixed(1)} s, and ${avail.toFixed(1)} s are left by the end of shot ${k + 1}.`, [`shot ${k + 1} [${s.t[0]}-${s.t[1]}s]: ${norm(s.action)}`, `event ${id} (beat ${e.beat}) ${from} -> ${to}`], { from, to, d: +d.toFixed(2), pace, need: +need.toFixed(2), avail });
    }
    const postures = (x.completes || []).map((id) => byId.get(id)).filter((e) => e && e.kind !== 'prop' && e.attr === 'posture').length;
    const handling = (String(s.action || '').match(HANDLING) || []).length;
    const speech = speechOf(s, lines, wps);
    // Acting changes of DIFFERENT people play at the same time (RC6): only one person's own changes add time, and SA5
    // already allows one acting entry per person per shot, so acting adds no time here.
    const shifts = 0;
    // Object-state contracts declare the shot's ops: their time comes from the op and the object (gloves are not one
    // 0.8 s action; a thing taken out of a pocket first costs one more), not from counting verbs in the action text.
    const opIds = Array.isArray(contract?.handling) && Array.isArray(s.handling) && s.handling.length ? s.handling : null;
    const opsAll = opIds ? contract.handling.flatMap((h) => (Array.isArray(h.ops) ? h.ops.map((o) => ({ ...o, beat: h.beat })) : [])) : [];
    // One time authority (RC6, 2026-12-03): this check; an op done while walking (during_move) overlaps the walk, which
    // the move check above times.
    const handS = opIds ? opIds.map((id) => opsAll.find((o) => o.id === id)).filter((o) => o && !o.with && !o.during_move).reduce((t2, o) => t2 + opCost(o, contract, spec).s, 0) : handling * FEAS.handling;
    const physical = postures * FEAS.posture + handS;
    const need = Math.max(physical, speech) + Math.max(0, shifts - 1) * 0.5;
    if ((physical || shifts > 1) && need > len(s) + 0.05) add('SHOT_OVERLOAD', `S${k + 1}-load`, `Shot ${k + 1} lasts ${len(s)} s and asks for ${postures} posture change(s), ${handling} handling action(s)${speech ? `, ${speech.toFixed(1)} s of speech` : ''}${shifts > 1 ? ` and ${shifts} acting changes` : ''}: about ${need.toFixed(1)} s. The model rushes or drops an action.`, [`shot ${k + 1} [${s.t[0]}-${s.t[1]}s]: ${norm(s.action)}`], { postures, handling, speech: +speech.toFixed(2), shifts, len: len(s) });
    // Count, not only time (Owner, C3 close 2026-12-01): one story action, one emotional change and one camera goal
    // per shot. Story actions = scripted action beats the shot carries as main; emotional changes = Scene Performance
    // Map shifts at those beats; camera = movements chained in the camera direction.
    // One Rhythm Map beat is one story action (the map already joined what belongs together).
    const mainSrc = [...new Set((s.beats || []).filter((b) => b.how === 'main').flatMap((b) => srcOf.get(b.id) || []))];
    const isAct = (n) => { const sb = (scene?.beats || []).find((b) => b.n === n); return sb?.kind === 'action' && ACTION_VERB.test(sb.text || ''); };
    const storyActs = (s.beats || []).filter((b) => b.how === 'main').map((b) => rIdx.get(b.id)).filter((rb) => rb && !['line', 'required_reaction'].includes(rb.kind) && (rb.source_beats || []).some(isAct));
    // Cut v1 (S3, docs/CUT_TEST_ROOT_FIX.md): what a shot must play is counted in changes of state, not in Rhythm Map
    // beats (one beat can hold "gets up, crosses, seizes her wrist"). Per person at most three kinds: a move (place,
    // entering or leaving, turning: one movement), a posture change, and handling (that person's ops: taking a thing up
    // and holding it out is one piece of handling). A hand-over (give/take of one object) is one change for both people.
    // More than one in a shot is the overload the renders showed (walk + grab, two people's actions in one frame).
    if (cutOn(film)) {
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
      const ev = (e) => `${e.event_id} (${e.kind === 'prop' ? e.who : P.name(e.who)} ${e.attr} -> ${typeof e.to === 'object' ? e.to?.holder ?? '' : e.to})`;
      for (const e of done) {
        if (e.kind === 'prop') {
          if (opsHere.some((o) => o.obj === e.who)) continue;
          const h = typeof e.to === 'object' ? e.to?.holder : null;
          // An object put down or gone with no op in this shot is the result of an op the plan plays (here or in
          // another shot); placing it is the ledger's, not one more action for the model.
          if (isChar(h)) put(moveKey.get(h) || hKey(h), ev(e)); continue;
        }
        if (e.attr === 'posture') put(`posture:${e.who}`, ev(e));
        else if (MOVE.includes(e.attr)) put(moveKey.get(e.who) || `move:${e.who}`, ev(e));
        // outfit / look / appearance: the binding shows it; not a change the shot plays
      }
      for (const o of opsHere) put(hKey(o.who), `op ${o.id} (${P.name(o.who)} ${o.op}${o.obj ? ` ${o.obj}` : ''})`);
      if (units.size > 1) { const changes = [...units.entries()].map(([kk, v]) => `${kk.split(':')[0]}: ${v.join('; ')}`); add('SHOT_OVERLOAD', `S${k + 1}-changes`, `Shot ${k + 1} plays ${units.size} changes in ${len(s)} s (${[...units.keys()].map((kk) => kk.split(/[:=]/)[0]).join(', ')}): one change per shot; give each its own shot (getting up, crossing and taking hold are three). A view added between them carries no change.`, [`shot ${k + 1} [${s.t[0]}-${s.t[1]}s]: ${norm(s.action)}`, ...changes], { k, units: [...units.keys()] }); }
    }
    if (storyActs.length > 1) add('SHOT_OVERLOAD', `S${k + 1}-actions`, `Shot ${k + 1} carries ${storyActs.length} story actions as main (${storyActs.map((rb) => rb.id).join(', ')}) in ${len(s)} s: one story action per shot; split the shot or make one of them background.`, storyActs.map((rb) => `${rb.id}: ${rb.function}`), { k, ids: storyActs.map((rb) => rb.id) });
    // One main emotional change per PERSON per shot (RC6, 2026-12-03): three people reacting in one group shot is
    // normal coverage; one person asked for two changes in a few seconds is the overload.
    for (const m of rhythm?.performance || []) {
      const mine = (m.shifts || []).filter((x) => mainSrc.includes(x.beat));
      const mapShifts = mine.map((x) => `${P.name(m.who)} -> ${x.family} ${x.to_level} at beat ${x.beat}`);
      // Two steps the map writes at the SAME beat are one change on screen (the shot plays the beat once).
      if (new Set(mine.map((x) => x.beat)).size > 1) add('SHOT_OVERLOAD', `S${k + 1}-shifts-${String(m.who).replace(/^CHAR-/, '')}`, `Shot ${k + 1} asks ${P.name(m.who)} for ${mapShifts.length} emotional changes (${mapShifts.join('; ')}): one main change per person per shot; give the second its own shot or play it as the reaction after the cut.`, [`shot ${k + 1} [${s.t[0]}-${s.t[1]}s]`], { k, who: m.who, mapShifts });
    }
    const moves = (String(s.camera || '').match(/->|→|\bthen\b/gi) || []).length;
    if (moves > 1) add('SHOT_OVERLOAD', `S${k + 1}-camera`, `Shot ${k + 1}'s camera chains ${moves + 1} movements ("${norm(s.camera)}"): one camera goal per shot, or the movement hides the action.`, [`shot ${k + 1} camera: ${norm(s.camera)}`], { k, moves });
  });

  // Cut v1 (S5a): a reaction here whose trigger the previous segment played only in its last shot: the action that
  // causes it sits at the clip's edge, where the model squeezes or drops it (renders 2026-12-09). NOTE on this segment:
  // the plan to change is the previous one's.
  const pv = prev?.p || prev;
  if (cutOn(film) && pv?.plan?.shots?.length) {
    const ps = pv.plan.shots; const pr = new Map((pv.rhythm?.beats || []).map((b) => [b.id, b]));
    const playsIn = (t) => ps.map((q, j) => ((q.beats || []).some((b) => b.how === 'main' && (pr.get(b.id)?.source_beats || []).includes(t)) ? j : -1)).filter((j) => j >= 0);
    shots.forEach((s, k) => { for (const a of actingOf(s)) if (Number.isInteger(a.trigger_beat)) {
      const w = playsIn(a.trigger_beat);
      if (w.length && Math.min(...w) === ps.length - 1) add('REACTION_CUT_TOO_EARLY', `S${k + 1}-${String(a.who).replace(/^CHAR-/, '')}-edge`, `Shot ${k + 1}: ${P.name(a.who)} reacts to beat ${a.trigger_beat}, which ${pv.seg?.segment || 'the previous segment'} plays only in its last shot (${len(ps.at(-1))} s at the clip's end): give that action its own room and its reaction in that segment, or open this one on its aftermath.`, [`${pv.seg?.segment || 'previous'} shot ${ps.length}: ${norm(ps.at(-1).action || '')}`, `acting: ${a.perceives || ''}`], { k, t: a.trigger_beat }, 'NOTE');
    } });
  }
  // REACTION_CUT_TOO_EARLY: a shot that carries a reaction the audience must read leaves it less than the minimum
  // after the speech in it; an acting hold that does not fit.
  shots.forEach((s, k) => {
    const sp = speechOf(s, lines, wps); const left = len(s) - sp;
    const reacts = (s.beats || []).filter((b) => rIdx.get(b.id)?.kind === 'required_reaction' || rIdx.get(b.id)?.tempo === 'hold');
    if (reacts.length && left < FEAS.reaction_min_s) add('REACTION_CUT_TOO_EARLY', `S${k + 1}`, `Shot ${k + 1} carries ${reacts.map((b) => b.id).join(', ')} (a reaction to read) but its ${len(s)} s hold ${sp.toFixed(1)} s of speech: ${Math.max(0, left).toFixed(1)} s are left for the reaction (minimum ${FEAS.reaction_min_s} s).`, [`shot ${k + 1} [${s.t[0]}-${s.t[1]}s]`, ...reacts.map((b) => `${b.id}: ${rIdx.get(b.id)?.function || ''}`)], { k, sp: +sp.toFixed(2), len: len(s) });
    for (const a of actingOf(s)) if (a.hold_s && left < a.hold_s) add('REACTION_CUT_TOO_EARLY', `S${k + 1}-${a.who.replace(/^CHAR-/, '')}-hold`, `Shot ${k + 1}: ${P.name(a.who)}'s reaction must hold ${a.hold_s} s, but only ${Math.max(0, left).toFixed(1)} s are left after the speech.`, [`shot ${k + 1} [${s.t[0]}-${s.t[1]}s]`], { k, hold: a.hold_s, left });
  });

  // VOICE_PERFORMANCE_MISMATCH: the voice direction against itself and against the speaker's face in the same shot.
  shots.forEach((s, k) => {
    const byWho = clausesBy(textWithActing(s), castIds, P, (s.cast || []).length === 1 ? s.cast[0].who : null);
    for (const d of s.dialogue || []) {
      const spk = lines.find((l) => l.beat === d.beat)?.speaker; if (!spk) continue;
      const v = d.voice || {};
      const voice = `${d.emotion || ''} ${v.volume || ''} ${v.control === 'cracking' ? 'cracking' : ''} ${v.ending === 'breaks' ? 'breaks' : ''}`;
      const face = (byWho.get(spk) || []).join(' ');
      // Physical contradictions only (volume, steadiness): a warm face over a cold voice is a mask, not a mismatch.
      const pairs = [[QUIET, LOUD, 'quiet', 'loud'], [CALM, BREAK, 'steady', 'breaking']];
      for (const [A, B, a, b] of pairs) {
        // A warm surface over a cold intent is a mask, not a mismatch: only volume and steadiness contradict themselves.
        const mask = a === 'warm' && ((A.test(voice) && B.test(voice)) || (A.test(face) && B.test(face)));
        if (mask) continue;
        const self = a !== 'warm' && A.test(d.emotion || '') && B.test(d.emotion || '');
        // A speaker with two entries in one shot changes voice inside it (by design): only one entry is compared.
        const one = (s.dialogue || []).filter((y) => lines.find((l) => l.beat === y.beat)?.speaker === spk).length === 1;
        const cross = one && ((A.test(voice) && B.test(face) && !A.test(face)) || (B.test(voice) && A.test(face) && !B.test(face)));
        if (self || cross) add('VOICE_PERFORMANCE_MISMATCH', `S${k + 1}-${spk.replace(/^CHAR-/, '')}-${a}`, `Shot ${k + 1}: ${P.name(spk)}'s voice and ${self ? 'its own direction' : 'face'} disagree (${a} / ${b}).`, [`voice: (${norm(voice)})`, self ? null : `face: ${face}`], { k, spk, a, voice: norm(voice), face });
      }
      const ac = actingOf(s).find((x) => x.who === spk);
      if (ac && ['raised', 'shout'].includes(v.volume) && ac.mask === 'hides') add('VOICE_PERFORMANCE_MISMATCH', `S${k + 1}-${spk.replace(/^CHAR-/, '')}-mask`, `Shot ${k + 1}: ${P.name(spk)} hides the feeling in the face but ${v.volume === 'shout' ? 'shouts' : 'raises the voice'}.`, [`acting mask: hides; voice volume: ${v.volume}`], { k, spk });
      if (ac && (v.control === 'cracking' || v.ending === 'breaks') && ac.mask !== 'none' && !(ac.leak || []).some((l) => ['voice', 'breath', 'throat'].includes(l.channel))) add('VOICE_PERFORMANCE_MISMATCH', `S${k + 1}-${spk.replace(/^CHAR-/, '')}-crack`, `Shot ${k + 1}: ${P.name(spk)}'s voice breaks, but the acting leaks nothing through breath, throat or voice.`, [`voice: ${v.control}, ends ${v.ending}`], { k, spk });
    }
  });

  // EMOTIONAL_JUMP and the cut checks: against the segment before (same scene, or the scene before).
  const b = slice?.boundary || { kind: 'segment' };
  if (!prev) { for (const c of ['EMOTIONAL_JUMP', 'UNCLEAR_TIME_OR_LOCATION_SHIFT']) na(c, 'first segment of the film'); }
  else boundaryChecks(p, ctx, { add, na, P, castIds, b });
  if (seg.beats[0] !== 1 && prev) na('UNCLEAR_TIME_OR_LOCATION_SHIFT', 'inside one scene');
  for (const c of ['WARDROBE_GAP', 'WEATHER_STATE']) if (!res[c].items.length) res[c] = ctx.sceneItems ? res[c] : { status: 'N/A', items: [], why: 'scene check runs on the first segment' };
  for (const it of ctx.sceneItems || []) if (it.segments.includes(seg.segment)) { if (res[it.rule].status === 'N/A') res[it.rule] = { status: 'PASS', items: [] }; res[it.rule].items.push(it); }
  for (const c of CODES) if (res[c].items.length) res[c].status = 'FAIL';
  return { segment: seg.segment, scene: seg.scene, codes: res };
}

// ---- Story Clarity Map against the prompt (C3 close, Owner 2026-12-01) ------------------------------------------------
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
  // Feelings across the cut: the last feeling a person shows before it against the first after it.
  const readable = !sameScene && ['gap', 'location_change'].includes(kind) && TIME_RE.test(`${shots[0]?.framing || ''} ${shots[0]?.action || ''}`);
  // Same moment: the shot of the person just before the cut against their first shot after it. Across a time gap: the
  // feeling the clip before leaves in its second half against the one this clip opens with in its first half.
  const qIds2 = [...new Set(qShots.flatMap((s) => (s.cast || []).map((c) => c.who)))].filter(isChar);
  const feel = (s, w, PP, ids, segLines) => `${clausesBy(shotText(s), ids, PP, (s.cast || []).length === 1 ? s.cast[0].who : null).get(w)?.join(' ') || ''} ${(s.dialogue || []).filter((d) => segLines.find((l) => l.beat === d.beat)?.speaker === w).map((d) => d.emotion).join(' ')}`;
  const has = (s, w) => (s.cast || []).some((c) => c.who === w && c.read !== 'offscreen');
  for (const w of castIds) {
    const qDur = q.seg.duration_s || qShots[qShots.length - 1]?.t?.[1] || 0; const dur = seg.duration_s || shots[shots.length - 1]?.t?.[1] || 0;
    const qPool = cont ? [[...qShots].reverse().find((s) => has(s, w))].filter(Boolean) : [...qShots].reverse().filter((s) => s.t?.[1] > qDur / 2);
    const pool = cont ? [shots.find((s) => has(s, w))].filter(Boolean) : shots.filter((s) => s.t?.[0] < dur / 2);
    const lastT = qPool.map((s) => feel(s, w, qP, qIds2, q.seg.lines)).find((t) => NEG_HIGH.test(t) || POS.test(t)) || '';
    const firstT = pool.map((s) => feel(s, w, P, castIds, seg.lines)).find((t) => NEG_HIGH.test(t) || POS.test(t)) || '';
    const flip = (NEG_HIGH.test(lastT) && POS.test(firstT) && !NEG_HIGH.test(firstT)) || (POS.test(lastT) && !NEG_HIGH.test(lastT) && NEG_HIGH.test(firstT) && !POS.test(firstT));
    if (flip && !readable) add('EMOTIONAL_JUMP', `${tag}${w.replace(/^CHAR-/, '')}`, `${P.name(w)} leaves ${q.seg.segment} "${norm(lastT).slice(0, 80)}" and enters ${seg.segment} "${norm(firstT).slice(0, 80)}"${cont ? ' in the same moment' : ' with no visible passage of time'}: the feeling turns with no trigger on screen.`, [`${q.seg.segment}: ${norm(lastT)}`, `${seg.segment}: ${norm(firstT)}`], { w, lastT: norm(lastT), firstT: norm(firstT) });
  }
  // With DNA: the map's exits and carry-ins (PM5 blocks the file; here the cut is reported).
  if (ctx.dna) for (const m of p.rhythm?.performance || []) {
    const pm = (q.rhythm?.performance || []).find((x) => x.who === m.who); if (!pm) continue;
    const ex = pm.exit || {}; const ci = m.carry_in || {};
    if ((ex.family !== ci.family || ex.level !== ci.level) && (cont || (!readable && !String(ci.from || '').trim()))) add('EMOTIONAL_JUMP', `${tag}${m.who.replace(/^CHAR-/, '')}-map`, `${P.name(m.who)} exits ${q.seg.segment} at ${ex.family} ${ex.level} and enters ${seg.segment} at ${ci.family} ${ci.level}${cont ? ' in the same moment' : ' with nothing on screen or in carry_in.from to bridge it'}.`, [`exit: ${ex.state}`, `carry_in: ${ci.state}`], { w: m.who, ex, ci });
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
  const heading = scene?.heading || '';
  const rainy = /^\s*\**\s*EXT\b/i.test(heading) && (RAIN.test(contract?.location?.light || '') || (contract?.fixed || []).some((f) => RAIN.test(typeof f === 'string' ? f : f?.text)) || beats.some((b) => RAIN.test(b.text)));
  const rec = world?.scenes?.get(key)?.ledger;
  if (rainy && rec) {
    const who = new Set([...Object.entries(rec.start?.people || {}).filter(([, q]) => q.presence === 'present').map(([w]) => w), ...(rec.events || []).filter((e) => e.attr === 'scene_presence' && e.to === 'present').map((e) => e.who)]);
    for (const w of who) {
      if (!isChar(w) || !(contract.characters || []).some((c) => c.id === w)) continue;
      const states = [rec.start?.people?.[w], rec.end?.people?.[w]].filter(Boolean);
      if (states.some((q) => Object.values(q.appearance || {}).some((v) => /wet|soak|drench|rain/i.test(String(v))))) continue;
      const ph = String(states[0]?.phrase || (contract.initial || []).find((i) => i.who === w)?.initial_state?.phrase || '');
      if (SHELTER.test(ph)) continue;
      add('WEATHER_STATE', w.replace(/^CHAR-/, ''), `${key} is outdoors in rain and ${w} is in it, but no state of ${w} says wet: clothes and hair stay dry in the prompt and on the board.`, [`${key}: "${heading}"`, ...beats.filter((b) => RAIN.test(b.text)).slice(0, 2).map((b) => `beat ${b.n}: ${b.text}`)], { w, heading });
    }
  }
  return items;
}

// ---- report ---------------------------------------------------------------------------------------------------------
// RC1 signal (Owner 2026-12-03): acting signs one person repeats across the film (same content words). A habit can be
// the person's own; the count is for review of tics, never a FAIL and never a target.
export function repetitionSignal(plans, nameOf = (w) => w, min = 4) {
  const by = new Map();
  for (const p of plans) for (const [k, s] of (p.plan?.shots || []).entries()) for (const a of s.acting || []) for (const t of [a.instinct, ...(a.leak || []).map((l) => l.sign)]) {
    const key = contentWords(t || '').map(stem).join(' '); if (key.split(' ').length < 2) continue;
    if (!by.has(a.who)) by.set(a.who, new Map()); const m = by.get(a.who);
    const x = m.get(key) || { n: 0, text: norm(t), where: [] }; x.n++; if (x.where.length < 3) x.where.push(`${p.seg.segment} shot ${k + 1}`); m.set(key, x);
  }
  const rows = [];
  for (const [w, m] of by) for (const x of m.values()) if (x.n >= min) rows.push({ who: w, name: nameOf(w), n: x.n, text: x.text, where: x.where });
  return rows.sort((a, b) => b.n - a.n);
}
export function qcMarkdown({ film, results, gated, levels = null, signal = [] }) {
  const L = [`# PERFORMANCE & STORY QC — ${film.title || film.slug}`, '', `Generated on every run (src/perfcheck.mjs). PASS / FAIL / N/A per segment and code, with the evidence of every FAIL. ${levels ? 'Each FAIL has one level (src/gate.mjs qcLevel): BLOCK goes back to the file that wrote it (PENDING.md, bounded repair), HOLD keeps the segment from render-ready (a code fault), NOTE is for review only.' : gated ? 'Performance DNA is on: each FAIL is a REVIEW item (gate REVIEW) until the data is fixed or the item is confirmed in review-confirmations.json.' : 'Report only: film.json has no "performance": "dna/1", so nothing is gated.'}`, ''];
  const tot = Object.fromEntries(CODES.map((c) => [c, { FAIL: 0, PASS: 0, 'N/A': 0 }]));
  for (const r of results) for (const c of CODES) tot[c][r.codes[c].status]++;
  L.push('| Code | FAIL | PASS | N/A |', '|---|---|---|---|', ...CODES.map((c) => `| ${c} | ${tot[c].FAIL} | ${tot[c].PASS} | ${tot[c]['N/A']} |`), '');
  for (const r of results) {
    const fails = CODES.filter((c) => r.codes[c].status === 'FAIL');
    L.push(`## ${r.segment} — ${fails.length ? `FAIL: ${fails.join(', ')}` : 'PASS'}`);
    L.push(CODES.map((c) => `${c.replace(/_/g, ' ').toLowerCase()} ${r.codes[c].status}`).join(' · '));
    for (const c of fails) for (const it of r.codes[c].items) { L.push(`- **${levels ? levels(it) : it.status === 'confirmed' ? 'CONFIRMED' : 'FAIL'}** ${it.id}: ${it.reason}`); for (const e of it.evidence) L.push(`  - ${e}`); }
    L.push('');
  }
  if (signal.length) {
    L.push('## Signal: acting signs a person repeats across the film (review, not a fault)', '');
    for (const x of signal) L.push(`- ${x.name}: "${x.text}" ×${x.n} (${x.where.join(', ')}${x.n > x.where.length ? ', …' : ''})`);
    L.push('');
  }
  return L.join('\n');
}
