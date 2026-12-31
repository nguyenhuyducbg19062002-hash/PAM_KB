// M7 Seedance 2.5 compiler (code). Arranges data in the prompt-guide order; adds no direction.
// Output text is platform-neutral: image slots are written {{slot:N}} and resolved at export.
// Every printed line carries a trace back to the field (and rhythm beat) it came from.
import { joinNames, numberWord, sentenceEnd, cap, issue, norm, callName, isPlural, LOCATIVE } from './util.mjs';
import { cameWords } from './chain.mjs';
import { sketchSentence, sideInView, ofSeveral } from './sketch.mjs';
import { NON_NAMED, representationOf, catalogInitial, coveredAttrs } from './resolver.mjs';
import { WIDE_TYPES } from './shots.mjs';
import { cameraSentence, camPeople, isInsertCam } from './camera.mjs';
import { displaysIn, postureBound } from './contract.mjs';
import { isGroup, worldLaws } from './references.mjs';
import { seatDefault } from './storycheck.mjs';

export const SLOT = (n) => `{{slot:${n}}}`;
// The audio policy of a clip, from what its lines and shots hold. A voice-over or a voice on the phone is named: "spoken
// dialogue only" ruled it out (r045). Also used for a joined clip, with the parts' values put together (clips.mjs).
//   a: { music, vo, phone, heard: [sound words], captions }
export function audioHeadText(a) {
  // Rendered clips spoke delivery notes, acting notes and sound tags aloud (12 of 60 clips, 2026-12-18; that this line stops it is not yet seen in a render).
  // Words the script puts in a sound ("a voice on the message says …") are heard: the policy must not rule them out (2026-12-24).
  const quoted = (a.heard || []).some((h) => /["“][^"”]*[a-z][^"”]*["”]/i.test(h));
  const subs = `The only words anyone speaks are those inside { }${quoted ? ' and those quoted in the sounds heard in the scene' : ''}. ${a.captions ? 'No subtitles; the only lettering laid over the picture is the caption a shot names.' : 'No subtitles or captions.'}`;
  if (a.music) return subs;
  const voices = ['spoken dialogue', a.vo ? 'the scripted voice-over' : '', a.phone ? 'the scripted voice on the phone' : '', ...(a.over || []).map((d) => `the scripted voice over the ${d}`), a.video ? 'the scripted voices in the video' : '', a.tape ? 'the scripted recorded voices' : ''].filter(Boolean).join(', ');
  return a.heard?.length ? `Audio: ${voices}, natural ambience and, heard in the scene, ${joinNames(a.heard)}; no background score, BGM or ambient pad. ${subs}`
    : `Audio: ${voices} and natural ambience only; no background music, score, BGM, melody or ambient pad. ${subs}`;
}

// ==== Compiler =============================================================================================
// Inputs are code results, never prose: the World State slice and the expected state per
// shot (contract.mjs), the Reference Resolver's payload (resolver.mjs) and the Shot Plan (shot-plan/2).
//   bindings  one sentence per image file of the payload, worded by its layout (legacy-sheet keeps the old
//             wording, char-board-5/v1 = five views of one look, env-board-2/v1 = one place in two views);
//             a look phrase / hybrid clause; a text sentence for every image the Resolver turned into text.
//   Opening state:  the state at the segment START of the named people of cast ∪ visible_entities who are
//             present then: position (anchor + phrase), posture, facing, text-represented appearance the board
//             does not show, held objects the shots list. Never the whole ledger; never a covered attribute.
//   Now:      after the shot that completes events: only what those events changed, one sentence for all.
//   In frame: a wide / establishing / group shot names the people it shows (names only).
//   facing:   a short clause in a shot that has the person and the facing target; nowhere else.
//   view:     retired 2026-11-27 (spatial repair): no view tag is printed; environment_view stays in the IR.
// prompt-ir/2: every sentence has a kind and a trace; continuity sentences carry `asserts` (entity, attr,
// value, time), which B10 (checkIR) compares with each other and with the ledger. The IR holds no file path,
// hash or "missing" flag, so adding a board image later changes neither the IR nor the prompt (T-X4).
export const IR_KINDS = ['binding', 'binding_state', 'text_sub', 'audio', 'summary', 'opening', 'now', 'in_frame', 'facing', 'view', 'timing', 'action', 'display', 'dialogue', 'end', 'throughout', 'acting', 'posture', 'camera', 'performance', 'arc'];
export const CONTINUITY_KINDS = ['binding_state', 'text_sub', 'opening', 'now', 'in_frame', 'facing', 'view', 'posture'];
// A posture other than the zone's default is said in the first shot that shows
// the body, not only in the Opening state (a seat zone renders people seated by default: clips 18 -> 19).
const POSTURE_IS = { standing: 'is standing', sitting: 'is seated', kneeling: 'is kneeling', lying: 'is lying down' };
const TRACE_RE = /^(event|ledger|binding|resolver|decision|spec|seam):\S/;
const POSTURE_VERB = { standing: 'stands', sitting: 'sits', kneeling: 'kneels', down_on_hand: 'is down on one hand', lying: 'lies', held: 'is held', climbing: 'climbs' };
const FACING = /^(toward|away_from):(.+)$/;
const noDot = (s) => String(s ?? '').trim().replace(/[\s.;,]+$/, '');
const idWords = (id) => String(id).replace(/^(CHAR|PROP|LOC)-/, '').toLowerCase().replace(/[-_]/g, ' ');
const hv = (v) => String(v).replace(/[-_]/g, ' ');
// Content words of a place phrase (no articles, place words or possessives): "the workbench beside the hope chest" ->
// workbench, hope, chest. Used to see that two place phrases name the same place.
const PLACE_STOP = new Set(['the', 'a', 'an', 'his', 'her', 'their', 'its', 'and', 'of', 'on', 'onto', 'at', 'by', 'beside', 'near', 'in', 'inside', 'against', 'under', 'behind', 'before', 'outside', 'atop', 'over', 'above', 'below', 'across', 'along', 'between', 'next', 'to', 'front', 'just', 'right', 'left', 'side']);
const contentWords = (t) => norm(t).toLowerCase().replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter((w) => w && !PLACE_STOP.has(w));
// A place name as the object of "At": "At the workshop of Dorothy's", never "At The workshop".
const placeWords = (t) => noDot(t).replace(/^(A|An|The) /, (m) => m.toLowerCase());
const verbOf = (posture) => POSTURE_VERB[posture] || 'is';
export const LAYOUT_TAIL = {
  'char-board-5/v1': ['(character: one person in five views of one look; take face, hair, body and clothes from it; ignore the background).', '(characters: each image is one person in five views of one look; take face, hair, body and clothes from it; show each person once; ignore the backgrounds).'],
  'group-board/v1': ['(a group: several different people, each once, side by side; take the face, hair, body and clothes of each from it; the same people in every shot, each shown once; ignore the background and their order in it).', '(groups: each image is several different people, each once, side by side; take the face, hair, body and clothes of each from it; the same people in every shot, each shown once; ignore the backgrounds and their order in them).'],
  'views-board/v1': ['(character: one character in several views of one look; take its whole body, surfaces and proportions from it; ignore the background).', '(characters: each image is one character in several views of one look; take its whole body, surfaces and proportions from it; show each character once; ignore the backgrounds).'],
  legacy: ['(character: take face, hair, body and outfit from it; ignore the image background).', '(characters: take face, hair, body and outfit from each; ignore the image backgrounds).'],
};
// RC2 (2026-12-03): the tail never places people; where each one is seen (in the room, through a
// glass door, only in a picture) is said once, next to their own binding, by presenceClause.
const IN_PICTURES_OS = 'show each person once, and also inside a photo or on a screen where a shot says so;';
export const layoutOf = (img) => (img.layout in LAYOUT_TAIL ? img.layout : 'legacy');
export const layoutTail = (lay, count, inPictures = false) => {
  const t = LAYOUT_TAIL[lay][count === 1 ? 0 : 1];
  return inPictures ? t.replace(/show each (person|character) once;/, (_, w) => IN_PICTURES_OS.replace('person', w)) : t;
};

// A camera that does not move (the shot plan's word for almost every shot).
const STILL = /^(still|static|locked|locked off|fixed)$/i;
const wordIn = (w, text) => new RegExp(`\\b${String(w).replace(/[.*+?^${}()|[\]\\]/g, (m) => `\\${m}`)}\\b`).test(String(text || ''));

// A place looked at is named without which way it faces and without the word that puts a person there ("inside at the
// screen door", "in front of the office window": the lens looks at the door, at the window; 2026-12-30).
export const targetWords = (t) => String(t ?? '').replace(/,?\s+(?:facing|looking|overlooking)\b.*$/, '').replace(/^(?:inside )?at (?=the |a |an )/i, '').replace(/^(?:in )?front of (?=the |a |an )/i, '');
// "at the window table, in the chair that faces the door", said of someone on their feet, stands them on the seat (2026-12-30).
export const seatBeside = (t) => t.replace(/,\s+(?:in|on)\s+(the\s+(?:[\w-]+\s+){0,3}?(?:chair|armchair|seat|stool)\b)/i, ', beside $1');
// A thing that stays where it is: "are still at the front door", never "still are at" (2026-12-30).
export const stillRest = (t) => (/^(?:is|are|stands?|hangs?|lies?)\s/.test(t) ? t.replace(/^(\w+)\s/, '$1 still ') : `still ${t}`);
// A back with writing on it is not plain: "plain" would wipe the line a later shot shows (2026-12-30).
const WRITTEN_BACK = /\b(?:handwrit\w+|written|writing|inscri\w+|words?|note)\b[^.;]*\bon (?:its|the) back\b/i;
export const backWords = (desc) => (WRITTEN_BACK.test(desc || '') ? 'its back, the writing on it too small to read' : 'its plain back');
// Words that measure a place from another one ("four cars ahead in the same lane", "two steps behind him") name no thing (2026-12-30).
export const MEASURED = /^(?:(?:two|three|four|five|six|seven|eight|nine|ten|several|(?:a|the) few|a couple of)\s+(?:\w+\s+)?(?:cars?|seats?|rows?|doors?|houses|floors|stairs|blocks|tables|places|lanes|steps|paces|feet|yards|met(?:er|re)s|inches)|(?:a|an|one|half a)\s+(?:\w+\s+)?(?:step|pace|foot|yard|met(?:er|re)|inch|hand's breadth|arm's length|row|seat|floor|block))\s+(?:ahead|away|down|up|back|off|behind|below|above|past|along|from|in front|to the|inside|outside|over|apart)\b/i;
// A child in someone's arms is there and nowhere else: the anchor's words put him beside the chair (2026-12-30).
export const IN_ARMS = /^(?:held |asleep |lying )?in [\w'’ -]+['’]s? arms\b/i;
// A scene that plays wholly in another time: its `places` with `when` hold every beat the contract knows, from the first.
export function memoryScene(contract) {
  const P = Array.isArray(contract?.places) ? contract.places : [];
  if (!P.length || P.some((pl) => !pl?.when || !Array.isArray(pl.beats))) return false;
  const last = Math.max(1, ...(contract.prop_states || []).map((e) => e?.beats?.[1] || 0), ...[...(contract.state_events || []), ...(contract.handling || []), ...(contract.emotional_turns || [])].map((e) => e?.beat || 0));
  for (let b = 1; b <= last; b++) if (!P.some((pl) => pl.beats[0] <= b && b <= pl.beats[1])) return false;
  return true;
}

export function compileV11({ film, contract, seg, plan, slice, expected, resolution, spec, rhythm = null, overrides = [], seam = null }) {
  const shots = plan.shots || [];
  // A thing carried on from an earlier scene keeps the name that scene gave it (film_labels, run-v11.mjs), never its id
  // in words ("the lift car", "the jack chair").
  const labelOf = (id) => ((contract.props || []).find((p) => p.id === id)?.label || contract.film_labels?.get(id) || null);
  const carryWords = (c) => ({ hand: ' in hand', both_hands: ' in both hands', lap: ' on the lap', eye: ' at the eye', pocket: ' in a pocket', bag: ' tucked away out of sight' }[c] || '');
  // A phrase whose content words all belong to the anchor's description says the same place again ("at the hope chest
  // in front of the workbench" + "at the workbench beside the hope chest"): it is not printed (RC7, 2026-12-03).
  const repeatsPlace = (anchor, phrase) => { if (!phrase) return false; const a = (loc?.anchors || []).find((x) => x?.id === anchor); const core = (t) => norm(t).replace(/^(standing|sitting|seated|kneeling|lying)\s+/, ''); if (!a?.desc) return false; if (core(phrase).includes(core(a.desc))) return true; const cw = contentWords(phrase); const dw = new Set(contentWords(a.desc)); return cw.length > 0 && cw.every((x) => dw.has(x)); };
  const phraseOk = (anchor, phrase) => (repeatsPlace(anchor, phrase) ? null : phrase);
  const loc = (spec?.locations || []).find((l) => l.id === contract.location?.id) || null;
  // A voice with no face ("ROCHELLE'S VOICE", ingest.mjs) is a recording that is heard; nothing shows its speaker.
  const isTape = (id) => /-S-VOICE$/.test(id);
  // A role written "The gate guard" in the data reads "the gate guard" inside a sentence; a line that starts with it is capitalised (2026-12-25).
  const fullName = (id) => rawName(id).replace(/^The (?=[a-z])/, 'the ');
  const rawName = (id) => contract.characters?.find((c) => c.id === id)?.name || (spec?.characters || []).find((c) => c.id === id)?.name || (isTape(id) ? `the ${idWords(id).replace(/ s voice$/i, "'s recorded voice")}` : '') || idWords(id).replace(/\b\w/g, (m) => m.toUpperCase());
  // Lean prompt (2026-12-11): the binding line gives each person's full name once; after it a person is called
  // by the name the script calls them (callName), unless two people of the scene share it. "Marcus Reed" thirty times
  // in one prompt was length with nothing to execute (the-last-key, B18 hand prompt).
  let shortNames = false;
  const callOf = (id) => {
    const full = fullName(id);
    if (/^the\s/i.test(full)) return full;
    const c = callName(full, id);
    const all = [...(contract.characters || []), ...(spec?.characters || [])].filter((x) => x?.id && x.id !== id);
    return all.some((x) => callName(x.name, x.id) === c) ? full : c;
  };
  const nameOf = (id) => (shortNames ? callOf(id) : fullName(id));
  const personWords = new Set([...(contract.characters || []), ...(spec?.characters || [])].flatMap((c) => String(c.name || '').split(/\s+/)).filter((w) => /^[A-Z]/.test(w)));
  const anchorText = (id) => { const a = (loc?.anchors || []).find((x) => x?.id === id); const d = a?.desc ? noDot(a.desc) : `the ${idWords(id)}`; return LOCATIVE.test(d) ? d : `at ${d}`; };
  // A spot written for someone seated in it ("in the west armchair, facing ...") said of someone standing there reads as
  // standing on the seat (the-perfect-couple EP01-S2-B, 2026-12-21): a person who is up stands beside it.
  const upright = (posture) => !posture || /^stand/i.test(posture);
  // Only a seat or a bed is stood beside: a person stands on a floor mark, the floor itself or a ladder. Only the spot
  // the words begin with counts ("on the west cross of white tape on the floor" is a cross; 2026-12-24).
  const onSeat = (t) => { const [, lead, rest] = /^(on the edge of|in|on|inside)\s+(.*)$/i.exec(t) || []; if (!lead) return false; const spot = `${lead} ${rest.split(/,|\s+(?:of|on|at|by|beside|under|against|near|with|facing|in)\s/)[0]}`; return postureBound(spot) && !/\b(?:floor|ground|step ?ladder)$/i.test(spot); };
  const personAt = (id, posture) => { const t = /^l(?:ying|ies)/i.test(posture || '') ? anchorText(id).replace(/,\s*against the headboard\b/i, '') : anchorText(id); if (!upright(posture) || !postureBound(t)) return t; const u = seatBeside(t); if (u !== t) return u; if (!onSeat(t)) return t; const m = /^(?:on the edge of|in|on|inside)\s+((?:the|a|an|his|her|their)\s+.*)$/i.exec(t); return m ? `beside ${m[1]}` : t; };
  // The ledger holds where an object is, not how it rests: a wall calendar or a hung door never "lies" there.
  const stands = (id) => (spec?.props || []).find((p) => p.id === id)?.rests === 'stands';
  const beOf = (id) => (isPlural(nounOf(id)) ? 'are' : 'is');
  const restOf = (id) => (stands(id) ? (isPlural(nounOf(id)) ? 'stand' : 'stands') : beOf(id));
  // A prop id that starts with its owner's name (PROP-SABRINA-CLUTCH) is said as theirs ("Sabrina's clutch"), never
  // "the sabrina clutch" (RC7).
  const ownerWords = (id) => { const w = idWords(id).split(' '); const c = (contract.characters || []).find((x) => callName(x.name, x.id).toLowerCase() === w[0]); return c && w.length > 1 ? `${callName(c.name, c.id)}'s ${w.slice(1).join(' ')}` : null; };
  const nounOf = (id) => {
    if (String(id).startsWith('CHAR-')) return nameOf(id);
    if (String(id).startsWith('PROP-')) return labelOf(id) || ownerWords(id) || `the ${idWords(id)}`;
    const a = (loc?.anchors || []).find((x) => x?.id === id); const d = a?.desc ? noDot(a.desc).replace(LOCATIVE, '').replace(/,\s*(?:inside|outside)$/i, '').trim() : idWords(id);
    return /^the\b/i.test(d) ? d : `the ${d}`;
  };
  // An object at an anchor named after itself (the hope chest at anchor "the hope chest in front of the workbench") is
  // placed by the rest of the anchor's words: "is in front of the workbench", never "is at the hope chest" (RC7).
  const selfAt = (pid, at) => {
    if (!at || String(at).startsWith('PROP-')) return null;
    const d = noDot((loc?.anchors || []).find((x) => x?.id === at)?.desc || '').replace(LOCATIVE, '').trim();
    const head = contentWords(nounOf(pid)).pop();
    const m = head ? new RegExp(`^(?:the\\s+)?(?:[\\w'-]+\\s+){0,3}?${head}\\b\\s*(.*)$`, 'i').exec(d) : null;
    // An anchor placed by the object itself ("on the shoulder beside the black car"): the car is "on the shoulder", never beside itself.
    const by = !m && head ? new RegExp(`^(.+?)\\s+(?:beside|behind|by|next to|in front of|near|with)\\s+(?:the|an?|her|his)\\s+(?:[\\w'-]+\\s+){0,3}?${head}$`, 'i').exec(noDot((loc?.anchors || []).find((x) => x?.id === at)?.desc || '')) : null;
    if (by) return `${restOf(pid)} ${by[1].replace(/,$/, '')}`;
    if (!m) return null;
    const rest = m[1].replace(/^\s*,?\s*(?:inside|outside)$/i, '').trim();
    return !rest ? (isPlural(nounOf(pid)) ? 'are in their place' : 'is in its place') : LOCATIVE.test(rest) ? `${restOf(pid)} ${rest}` : null;
  };
  const propAt = (pid, at) => selfAt(pid, at) || `${restOf(pid)} ${anchorText(at)}`;
  // Where an object rests is the contract's own words for it (prop_states "where") when the entry that holds at this
  // beat is a resting state (no change in it) and the ledger agrees with it: an anchor is a spot for a person ("in the
  // east armchair, facing the west armchair"), and an object left behind the chair, inside a light fixture or on the
  // counter above the floor anchor was put on that spot by the anchor's words (the-perfect-couple, 2026-12-21).
  // When the first beat itself moves the object, the ledger's start is still the entry before it ("held level, just clear
  // of its stand", then carried off at this beat): that entry's words are the place, not its floor anchor (2026-12-24).
  const restingWhere = (pid, st, beat) => {
    if (!st) return null;
    const mine = (contract.prop_states || []).filter((x) => x?.prop === pid && Array.isArray(x.beats));
    const now = mine.find((x) => x.beats[0] <= beat && beat <= x.beats[1]);
    return restingEntry(now, st) ?? (now?.beats[0] === beat ? restingEntry(mine.find((x) => x.beats[1] === beat - 1), st) : null);
  };
  // An object with no place on the floor plan is where the contract's words put it ("in the passenger door"), also when
  // its state changes in that entry; "on the ground" is only for one the contract gives no words (2026-12-24).
  const whereWords = (pid, st) => {
    const e = (contract.prop_states || []).find((x) => x?.prop === pid && Array.isArray(x.beats) && x.beats[0] <= seg.beats[0] && seg.beats[0] <= x.beats[1]);
    const w = e && e.holder === st?.holder && !(e.at ?? null) && typeof e.where === 'string' ? noDot(e.where.trim()) : '';
    return LOCATIVE.test(w) && !/\bthen\b/i.test(w) ? `${beOf(pid)} ${w}` : null;
  };
  const restingEntry = (e, st) => {
    // An entry that ends in a hand-over (to, with the new holder's to_carry) says where the thing rests until then: the ledger still holding it there
    // (same holder and place) is that time. A change of state or carry, or words that tell the change ("then"), do not.
    if (!e || typeof e.where !== 'string' || !e.where.trim() || e.to_state || (e.to_carry && !e.to) || /\bthen\b/i.test(e.where)) return null;
    if (e.holder !== st.holder || (e.at ?? null) !== (st.at ?? null) || (e.state && st.state && e.state !== st.state) || (e.carry && st.carry && e.carry !== st.carry)) return null; // a phone taken out on this beat is still in the pocket
    // Only words that say a place ("on the bench", "hanging on the wall", "open on the table"): words that name the
    // thing first keep only their resting part ("a single page lying on the desk" -> "lying on the desk"), and a name
    // with none ("the beam ends of the bar, a star on every end") is no place (the-million-dollar-junk EP14-S3, 2026-12-21).
    const w = noDot(e.where.trim());
    if (MEASURED.test(w)) return w;
    if (!/^(?:the|a|an|its|his|her|their|one|two|three|four|five|every|each|all|some)\b/i.test(w)) return w;
    const m = /\b(?:lying|hanging|resting|standing|leaning|leaned|propped|set|parked|taped|pinned|stacked|left)\s+(?:on|in|at|by|beside|against|under|inside|atop|over|across|behind|near)\b.*$/i.exec(w);
    return m ? m[0] : null;
  };
  // Facing is the BODY against a fixed thing (never the eyes, never the camera): spatial repair 2026-11-27.
  const facingText = (f) => { const m = FACING.exec(f || ''); return m ? (m[1] === 'away_from' ? `back to ${nounOf(m[2])}` : m[2].startsWith('CHAR-') ? `facing ${nounOf(m[2])}` : `body turned toward ${nounOf(m[2])}`) : null; };
  // P2 (director/1, 2026-12-15): a place phrase that is a place of its own ("in the leather armchair", "behind the walnut
  // desk inside her office") is said instead of the anchor's words, never after them: two places for one person is what
  // the model cannot draw. A phrase built on another person ("at Vivian's left", "beside Damon") adds to the anchor.
  const ownPlace = (ph) => { if (!ph) return null; if (IN_ARMS.test(ph)) return noDot(ph); const t = noDot(ph).replace(/^(?:standing|sitting|seated|kneeling|lying)\s+/i, ''); const m = /^(?:just )?(?:on|in|inside|outside|at|behind|in front of)\s+(?:the\s+)?([\w]+)/i.exec(t); return m && !personWords.has(m[1]) ? t : null; };
  // Where a person is and how, in the words of the Opening state; the seating sketch says the same words.
  const seatWords = (p, ph, own = ownPlace(ph)) => `${verbOf(p.posture)}${own ? ` ${own}` : `${p.anchor ? ` ${personAt(p.anchor, p.posture)}` : ''}${ph ? `, ${noDot(ph)}` : ''}`}`;
  // A position phrase that names another person ("at Richard's left hand") holds only while that person stays where
  // they were when the phrase was set; once they move or leave, the phrase is not printed (spatial repair 2026-11-27).
  const sceneIdx = new Map((film.scenes || []).map((k, i) => [k, i]));
  const when = (t) => [t?.scene != null ? sceneIdx.get(t.scene) ?? -1 : -1, t?.land ?? t?.beat ?? -1];
  const laterThan = (a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
  const freshPhrase = (w, p, people) => {
    if (!p?.phrase) return null;
    return p.phrase; // the ledger itself ends a relation when one of the two moves (contract.mjs endRelations)
    const set = when(p.trace?.phrase);
    for (const [o, q] of Object.entries(people || {})) {
      if (o === w || NON_NAMED.test(o)) continue;
      const full = fullName(o); const alts = [...new Set([full, full.split(' ').pop()])].map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      if (!new RegExp(`\\b(?:${alts.join('|')})\\b`).test(p.phrase)) continue;
      if (q?.presence !== 'present' || laterThan(when(q.trace?.anchor), set)) return null;
    }
    return p.phrase;
  };
  const propDesc = (id) => noDot(contract.props?.find((p) => p.id === id)?.desc || (spec?.props || []).find((p) => p.id === id)?.subject || idWords(id));
  const isFixture = (id) => (spec?.props || []).find((p) => p.id === id)?.persistence === 'fixture';
  // An object with a person: its container (`at` another prop) or its state when not the default. A prop `at`
  // a fixture (a case, a bench, a table) is at it, not inside it: the state does not say which.
  const inProp = (at) => `${isFixture(at) ? 'at' : 'in'} ${nounOf(at)}`;
  // Someone on their feet has no lap: what lay there is in the hand once they stand (2026-12-25).
  const carried = (pid, st0, posture) => { const st = st0.carry === 'lap' && posture === 'standing' ? { ...st0, carry: 'hand' } : st0; const def = (spec?.props || []).find((x) => x.id === pid)?.default_state; const kept = ['pocket', 'bag'].includes(st.carry) ? restingWhere(pid, st, seg.beats[0]) : null; return `${nounOf(pid)}${kept ? ` ${kept}` : carryWords(st.carry)}${st.at && String(st.at).startsWith('PROP-') ? ` ${inProp(st.at)}` : ''}${st.state && st.state !== def ? `, ${hv(st.state)}` : ''}`; };
  const binding = (id) => resolution.bindings.find((b) => b.id === id);
  const lev = (p, k) => (p?.trace?.[k]?.event_id ? `event:${p.trace[k].event_id}` : null);
  const A = (who, attr, value, at) => ({ who, attr, value: value ?? null, at });
  const ir = {
    schema: 'prompt-ir/2', continuity: 'v1.1', segment: seg.segment,
    bindings: resolution.images.map((i) => {
      const b = binding(i.bindings[0]);
      return { slot: i.slot, id: i.image_id ?? `${i.entity}@?`, image_id: i.image_id, entity: i.entity, kind: i.kind, class: i.class, layout: i.layout ?? null, bindings: i.bindings,
        ...(b?.look ? { look: { key: b.look.key, phrase: b.look.phrase ?? null, occluded: b.look.occluded || [], hybrid: b.look.hybrid || [] } } : {}),
        ...(b?.state ? { state: { key: b.state.key, phrase: b.state.phrase ?? null, shows: b.state.shows || [] } } : {}) };
    }),
    resolution: {
      route: resolution.route?.id ?? null, count: resolution.count, max_images: resolution.max_images,
      covered: resolution.bindings.filter((b) => b.covered_by).map((b) => ({ id: b.id, by: b.covered_by })),
      converted_to_text: resolution.converted_to_text.map((c) => ({ id: c.id, image: c.image, reason: c.reason, sentence: c.sentence })),
      dropped: resolution.dropped.map((d) => ({ id: d.id, image: d.image, reason: d.reason })),
      transitions: resolution.transitions.map((t) => ({ entity: t.entity, start: t.start, target: t.target, events: t.events })),
      environment_views: shots.map((s, k) => (s.environment_view ? { shot: k + 1, view: s.environment_view } : null)).filter(Boolean),
    },
    sections: [],
  };
  const sec = (key) => { const s = { key, sentences: [] }; ir.sections.push(s); return s; };
  // Lean prompt: once the binding line has given the full names, every later sentence (the shot plan's own words too)
  // calls a person by their call name; spoken words inside {…} and words quoted as printed ("PAY TO Raymond Cole")
  // are never touched.
  let nameSwaps = null;
  const shorten = (text) => {
    if (!shortNames || typeof text !== 'string') return text;
    nameSwaps ||= [...new Map([...(contract.characters || []), ...(spec?.characters || [])].filter((c) => c?.id && c.name).map((c) => [fullName(c.id), callOf(c.id)])).entries()]
      .filter(([a, b]) => a !== b).sort((a, b) => b[0].length - a[0].length).map(([a, b]) => [new RegExp(`\\b${a.replace(/[.*+?^${}()|[\]\\]/g, (m) => `\\${m}`)}\\b`, 'g'), b]);
    // A family name's bare possessive ("Loretta Brooks' hand") becomes the call name's own ("Loretta's hand").
    return text.split(/(\{[^}]*\}|"[^"]*")/).map((part) => (/^[{"]/.test(part) ? part : nameSwaps.reduce((x, [re, b]) => x.replace(new RegExp(`(?<!['‘"“])${re.source}['’](?=\\s)`, 'g'), `${b}'s`).replace(re, b), part))).join('');
  };
  // A sentence that opens with a role ("the guard ends the shot...") after a full stop, or first in its section, starts with a capital.
  const put = (s, kind, text, trace, extra = {}) => { text = shorten(text); const before = s.sentences.at(-1)?.text; if (/^the [a-z]/.test(text) && (before == null || /[.!?]['")}\]]*\s*$/.test(before))) text = cap(text); s.sentences.push({ kind, text, join: extra.join ?? (s.sentences.length ? ' ' : ''), trace, ...(extra.asserts?.length ? { asserts: extra.asserts } : {}) }); };
  // Display as data (2026-11-30): the displays of this segment, and whether a shot shows people inside one.
  const displays = new Map(displaysIn(contract, seg.beats).map((d) => [d.id, d]));
  // The first mention of each person in the picture gets their image token, as the binding line does for the room.
  const bindNames = (text, who) => who.reduce((t, w) => {
    const img = resolution.images.find((x) => x.kind === 'character' && (x.entity === w || x.bindings?.[0] === w));
    if (!img) return t;
    // A family name two people of the scene share ("the Mitchell living room") names neither of them (2026-12-02).
    const full = fullName(w); const last = full.split(' ').pop();
    const sharedLast = (contract.characters || []).filter((c) => String(c.name || '').split(' ').pop() === last).length > 1;
    const alts = [...new Set([full, full.split(' ')[0], ...(sharedLast ? [] : [last])])].map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const m = new RegExp(`\\b(?:${alts.join('|')})\\b`).exec(t);
    return m ? `${t.slice(0, m.index)}${SLOT(img.slot)} ${t.slice(m.index)}` : `${t} (${SLOT(img.slot)} is ${full})`;
  }, text);
  if (shots.some((s) => (s.display || []).some((d) => d.side === 'face' && displays.get(d.id)?.depicts?.length))) ir.in_pictures = true;
  // RC2 (2026-12-03): one source for where a bound person is seen in this segment, from the ledger
  // and the displays: in the room (nothing to add), through a glass door or a window from its far side (side
  // "beyond"), or only inside a photo or on a screen.
  const enterBeyond = (w) => (slice.events || []).find((e) => e.who === w && e.attr === 'scene_presence' && e.to === 'present' && e.initial_state?.side === 'beyond');
  function presenceClause(w) {
    const p = slice.start?.people?.[w];
    const eb = enterBeyond(w);
    // Who comes over from the far side in this segment is not a person "seen through the window" (2026-12-30).
    if ((slice.events || []).some((e) => e.who === w && e.attr === 'anchor')) return null;
    const beyond = p?.presence === 'present' && p.side === 'beyond' ? p.anchor : eb?.initial_state?.anchor;
    if (beyond) return { text: `seen through ${nounOf(beyond)} from outside`, trace: [p?.side ? `ledger:${w}.side@start` : `event:${eb.event_id}`] };
    const inRoom = p?.presence === 'present' || shots.some((s) => (s.cast || []).some((c) => c.who === w && c.read !== 'offscreen')) || (slice.events || []).some((e) => e.who === w && e.attr === 'scene_presence' && e.to === 'present');
    const dsp = [...displays.values()].find((d) => (d.depicts || []).includes(w));
    if (!inRoom && dsp) return { text: `seen only inside ${noDot(dsp.surface || 'a picture')}, never in the room`, trace: [`contract.displays ${dsp.id} depicts`, `ledger:${w}.presence@start`] };
    return null;
  }
  const beyondWords = (w, st) => `${nameOf(w)} ${verbOf(st.posture)} ${st.phrase ? noDot(st.phrase) : `on the far side of ${nounOf(st.anchor)}`}${/\bseen through\b/i.test(st.phrase || '') ? '' : `, seen through ${nounOf(st.anchor)}`}`;
  // A fixed note true only at some beats ({text, beat, until_beat?}) is printed in the shot that plays its script beat
  // (shot beats -> rhythm source_beats), never in "Throughout". A shot that only has the beat in its background does not
  // play it, and a note that any shot of the beat already says in its own words is not printed again anywhere: printed
  // in an earlier shot it made the video play the event twice (the glass broken in shot 1 and again in shot 5, 2026-12-18).
  const shownDisplays = new Set();
  const sourceOf = new Map((rhythm?.beats || []).map((b) => [b.id, b.source_beats || []]));
  const beatNotes = new Map();
  const plays = (s, a, b, hows = null) => (s.beats || []).some((x) => (!hows || hows.includes(x.how)) && (sourceOf.get(x.id) || []).some((n) => n >= a && n <= b));
  const shotOf = (a, b) => { const lead = shots.findIndex((s) => plays(s, a, b, ['main', 'continued', 'camera_beat'])); return lead >= 0 ? lead : shots.findIndex((s) => plays(s, a, b)); };
  // "There is a knock" says no more than "a knock": such filler words never count as what a note says.
  const FILLER = new Set(['there', 'here', 'this', 'that', 'these', 'those', 'with', 'from', 'into', 'then', 'still', 'some']);
  const stemmed = (t) => contentWords(t).map((w) => w.replace(/'s?$/, '')).filter((w) => w.length > 3 && !FILLER.has(w)).map((w) => w.replace(/(?:ing|ed|es|s)$/, ''));
  const shotWords = (s) => `${s.framing || ''} ${s.action || ''} ${(s.sfx || []).join(' ')}`;
  const share = (s, t) => { const said = new Set(stemmed(shotWords(s))); const w = [...new Set(stemmed(t))]; return w.length ? w.filter((v) => said.has(v)).length / w.length : 0; };
  const saysIt = (s, t) => { const said = new Set(stemmed(shotWords(s))); const w = [...new Set(stemmed(t))]; const n = w.filter((v) => said.has(v)).length; return w.length > 0 && (n === w.length || (n >= 3 && n / w.length >= 0.66)); };
  for (const [k, x] of (Array.isArray(contract.fixed) ? contract.fixed : []).entries()) {
    if (typeof x === 'string') continue;
    // RC4 (2026-12-03): `text` is the event of its beat and is printed once, in the shot that plays
    // that beat; a later segment of the span (until_beat) prints `state` (how it stays), which the contract must write
    // (CS8): the compiler never decides whether a text is an event or a lasting fact.
    const at = shotOf(x.beat, x.beat);
    const later = at < 0 && x.until_beat ? shotOf(x.beat + 1, x.until_beat) : -1;
    const [a, b, words] = at >= 0 ? [x.beat, x.beat, x.text] : [x.beat + 1, x.until_beat, x.state];
    if ((at >= 0 || later >= 0) && shots.some((s) => plays(s, a, b) && saysIt(s, words))) continue;
    // A note that stays true over several beats goes to a frame that shows it: when the shot of its own beat has none of
    // its words (a face high on a ladder, "the floor lies bare"), the shot of the span that shares most of them takes it.
    const home = at >= 0 ? at : later;
    if (home >= 0 && x.until_beat > x.beat && !share(shots[home], words)) {
      const best = shots.map((s, i) => [plays(s, a, x.until_beat) && !plays(s, x.until_beat + 1, 1e9) ? share(s, words) : 0, i]).sort((p, q) => q[0] - p[0] || p[1] - q[1])[0];
      if (best[0] >= 0.3) { if (!saysIt(shots[best[1]], words)) (beatNotes.get(best[1]) || beatNotes.set(best[1], []).get(best[1])).push([k, x, x.state || x.text]); continue; }
    }
    if (at >= 0) (beatNotes.get(at) || beatNotes.set(at, []).get(at)).push([k, x, x.text]);
    else if (later >= 0) (beatNotes.get(later) || beatNotes.set(later, []).get(later)).push([k, x, x.state]);
  }
  // (os) A caption (display caption: true) is laid over the picture in the first shot that plays its beat.
  const captionsAt = new Map();
  for (const d of displays.values()) if (d.caption === true) { const at = shots.findIndex((s) => plays(s, d.beat, d.until_beat ?? d.beat)); if (at >= 0) (captionsAt.get(at) || captionsAt.set(at, []).get(at)).push(d); }

  // V1: the seam. A clip that goes straight on from the clip before (same scene, or a scene that is continuous)
  // opens on that clip's last moment, in the words that clip ended on, and a sound still going is still heard.
  function seamSentence() {
    const pIr = seam?.ir; const pPlan = seam?.plan; if (!pIr || !pPlan) return null;
    const last = (pPlan.shots || []).length; const S = pIr.sections.find((x) => x.key === `shot${last}`); if (!S) return null;
    const words = S.sentences.filter((x) => x.kind === 'action' && x.trace.some((t) => /^shots\[\d+\]\.action$/.test(t)) && !/^Caption laid over/.test(x.text)).map((x) => x.text.replace(/@Image \d+ /g, '').trim()).filter(Boolean);
    if (!words.length) return null;
    // The quoted picture belongs in this opening only when it really goes on (2026-12-18): the same moment and place
    // (seam.unbroken, and neither shot plays elsewhere), and whoever does that last action is in the first frame. An action
    // of the place itself (the train stops, the lights die) goes on for everyone there. Otherwise the Opening state says it all.
    const lastShot = pPlan.shots[last - 1]; const here = new Set((shots[0].cast || []).filter((c) => c.read !== 'offscreen').map((c) => c.who));
    const doers = (contract.characters || []).map((c) => c.id).filter((id) => wordIn(callOf(id), words.join(' ')) || wordIn(nameOf(id), words.join(' ')));
    const meets = seam.unbroken !== false && (lastShot.place ?? null) === (shots[0].place ?? null) && (!doers.length || doers.some((w) => here.has(w)));
    const mine = new Set((plan.audio?.source || []).map((x) => x?.who).filter(Boolean));
    const still = (pPlan.audio?.source || []).filter((x) => x?.who && mine.has(x.who)).map((x) => noDot(x.sound));
    if (!meets) return still.length ? { text: `Still heard from the clip before: ${joinNames(still)}.`, trace: [`seam:${seam.segment} audio.source`] } : null;
    const body = words.map((t) => noDot(t)).join('; ');
    return { text: `This clip goes straight on from the previous clip, which ends on: ${body}${still.length ? `; still heard across the cut: ${joinNames(still)}` : ''}.`, trace: [`seam:${seam.segment} shot${last}`, ...(still.length ? [`seam:${seam.segment} audio.source`] : [])] };
  }

  // 1. Bindings, in slot order. Runs of characters with the same layout share one closing clause.
  const B = sec('bindings');
  const runs = [];
  for (const img of resolution.images.filter((i) => i.kind === 'character')) {
    const lay = layoutOf(img);
    if (runs.length && runs[runs.length - 1].lay === lay) runs[runs.length - 1].imgs.push(img); else runs.push({ lay, imgs: [img] });
  }
  for (const run of runs) {
    run.imgs.forEach((img, j) => {
      const b = binding(img.bindings[0]);
      put(B, 'binding', `${SLOT(img.slot)} is ${nameOf(b.id)}`, [`binding:${img.image_id ?? `${b.id}@?`}`, `resolver:${b.class} (${b.class_trace})`, `spec:layout ${img.layout ?? 'none'}`], { join: j === 0 ? (B.sentences.length ? ' ' : '') : j === run.imgs.length - 1 ? ' and ' : ', ' });
      const p = slice.start?.people?.[b.id];
      // G5 repair (Owner 2026-12-02): a person bound only because a photo or screen shows them, and never in the
      // room in this segment, is said to be only in that picture, so the model never draws them in the room.
      { const pc = presenceClause(b.id); if (pc) put(B, 'binding_state', pc.text, pc.trace, { join: ', ' }); }
      if (b.look?.phrase) {
        const occ = new Set(b.look.occluded || []);
        // V1: a look bound because most shots show it holds from the first of those shots, not from the start.
        const asserts = Object.entries(b.look.depicts || {}).filter(([a]) => !a.startsWith('PROP-') && !occ.has(a)).map(([a, v]) => A(b.id, `appearance.${a}`, v, 'start'));
        put(B, 'binding_state', noDot(b.look.phrase), [`binding:${img.image_id}`, `spec:look ${b.look.key} phrase`, ...asserts.map((x) => lev(p, x.attr)).filter(Boolean)], { join: ', ', asserts });
      }
      for (const a of b.look?.hybrid || []) {
        const v = p?.appearance?.[a];
        put(B, 'binding_state', `${hv(a)}: ${hv(v)}`, [`binding:${img.image_id}`, `resolver:hybrid ${a}`, lev(p, `appearance.${a}`) || `ledger:${b.id}.appearance.${a}@start`], { join: ', ', asserts: [A(b.id, `appearance.${a}`, v, 'start')] });
      }
    });
    put(B, 'binding', layoutTail(run.lay, run.imgs.length, ir.in_pictures), [`spec:layout ${run.lay === 'legacy' ? 'legacy-sheet' : run.lay}`, ...(ir.in_pictures ? ['contract.displays depicts (shot display side face)'] : [])]);
  }
  for (const img of resolution.images.filter((i) => i.kind === 'location')) {
    const b = binding(img.bindings[0]);
    // A montage place's own location (resolver, G5 repair) is named from its spec, not from the contract's location.
    const own = b.id === contract.location?.id; const Lx = own ? loc : (spec?.locations || []).find((l) => l.id === b.id) || null;
    const board = img.layout === 'env-board-2/v1' && Lx?.views;
    // The views' `camera` text is written for the board image prompt; the video prompt names the two halves by
    // their short `label` (asset system §5), or only as upper and lower when the spec gives no label.
    const labels = board && Lx.views.primary?.label && Lx.views.secondary?.label ? ` (upper: ${noDot(Lx.views.primary.label)}; lower: ${noDot(Lx.views.secondary.label)})` : board ? ', upper and lower' : '';
    // A state with no phrase (the base board) still shows its objects in place; the binding says so to
    // the QC (asserts only, the text is unchanged), as the phrase sentence does for another state (Owner 2026-12-11:
    // the Opening leaves out what the board shows, and REQUIRED_NOT_STATED held the bungalow's buckets and calendar).
    const shownBy = !b.state?.phrase ? (b.state?.shows || []) : [];
    put(B, 'binding', `${SLOT(img.slot)} is ${noDot(own ? contract.location.desc : String(Lx?.place || Lx?.name || b.id).replace(/^(A|An|The) /, (m) => m.toLowerCase()))}${board ? `, one place in two views${labels}` : ''}`, [`binding:${img.image_id ?? `${b.id}@?`}`, own ? 'spec:contract.location.desc' : `spec:${b.id} place`, ...(board ? [`spec:${Lx.id} views`] : []), ...shownBy.map((id) => `ledger:${id}.holder@start`)], { asserts: shownBy.map((id) => A(id, 'holder', 'ground', 'start')) });
    if (b.state?.phrase) put(B, 'binding_state', noDot(b.state.phrase), [`binding:${img.image_id}`, `spec:state ${b.state.key} phrase`, ...(b.state.shows || []).map((id) => `ledger:${id}.holder@start`)], { join: '; ', asserts: (b.state.shows || []).map((id) => A(id, 'holder', 'ground', 'start')) });
    put(B, 'binding', board ? '(location only; take no people from it).' : '(location: architecture, materials and light only; take no people from it).', [`spec:layout ${img.layout ?? 'none'}`]);
  }
  for (const img of resolution.images.filter((i) => i.kind === 'picture')) {
    const b = binding(img.bindings[0]); const d = displays.get(b.display); const L = (spec?.locations || []).find((l) => `${b.id}`.startsWith(l.id));
    put(B, 'binding', `${SLOT(img.slot)} is only what ${noDot(d.surface)} shows: ${String(L?.name || L?.place || '').replace(/^(A|An|The) /, (x) => x.toLowerCase())}${b.state?.phrase ? `, ${noDot(b.state.phrase)}` : ''} (use it inside that picture, never for the place around it; take no people from it).`, [`binding:${img.image_id}`, `contract.displays ${d.id} place`]);
  }
  // The board of a state (PROP-X@faded) is described by that state's own words: the subject describes the base board and
  // may say the opposite ("fully restored", 2026-12-24).
  const boardWords = (img) => { const pid = img.bindings[0]; const key = String(img.image_id || '').split('@')[1]; const st = key && (spec?.props || []).find((p) => p.id === pid)?.state_boards?.find((b) => b.state === key); return st?.phrase ? `${nounOf(pid)}: ${noDot(st.phrase)}` : propDesc(pid); };
  for (const img of resolution.images.filter((i) => i.kind === 'prop')) put(B, 'binding', `${SLOT(img.slot)} is ${boardWords(img)} (prop).`, [`binding:${img.image_id}`, `resolver:${img.class}`, 'spec:contract.props desc']);
  shortNames = true;
  for (const img of resolution.images.filter((i) => i.kind === 'sketch')) {
    const P = slice.start.people; const who = resolution.sketch.who;
    const specOf = (w) => (spec?.characters || []).find((c) => c.id === w); const Lx = (spec?.locations || []).find((l) => l.id === contract.location?.id);
    const people = who.map((w) => {
      const seat = seatWords(P[w], phraseOk(P[w].anchor, freshPhrase(w, P[w], P)));
      // A group sits on more than its one anchor: its own words say where, never a side of the picture.
      return { id: w, image: binding(w).image, name: nameOf(w), ...(isGroup(specOf(w)) ? { seat: ofSeveral(seat), group: true, side: null } : { seat, side: sideInView(Lx, P[w].anchor) }) };
    });
    const others = Object.entries(P).some(([w, p]) => p.presence === 'present' && !who.includes(w)) || (slice.events || []).some((e) => e.attr === 'scene_presence' && e.to === 'present');
    put(B, 'binding', sketchSentence(SLOT(img.slot), people.map((p) => [p.name, p.seat]), others, spec?.style?.look), [`binding:${img.image_id}`, `resolver:${img.class} (${binding(img.image_id).class_trace})`, ...who.map((w) => `ledger:${w}.anchor@start`)]);
    const L = resolution.images.find((i) => i.kind === 'location');
    const { segment, seats, scene: from } = resolution.sketch;
    ir.sketch = { id: img.image_id, scene: from, segment, who, seats, place: contract.location?.id ?? null, location: { id: L?.image_id ?? contract.location?.id, layout: L?.layout ?? null }, people };
  }
  for (const c of resolution.converted_to_text) put(B, 'text_sub', c.sentence, [`resolver:converted_to_text ${c.id} (${c.reason})`, `binding:${c.image}`, ...(c.override ? [`decision:${c.override.decision}`] : [])]);

  // How a line is heard. A voice-over is heard by the audience alone; a line of a phone call is spoken by a person a shot
  // shows with the phone, or comes out of the phone (the far end is never in frame).
  // Words said by all of them together (the script's own ALL cue) come from the people in the picture: "off screen" over
  // the open mouths of the family saying it, or "listens without speaking", is false (the-father-she-rented EP01-S1).
  const TOGETHER = /^CHAR-(?:ALL|EVERYONE|EVERYBODY|BOTH|TOGETHER)$/;
  const inCast = (s, w) => (s.cast || []).some((c) => (c.who === w || TOGETHER.test(w)) && c.read !== 'offscreen');
  // A cue of several people at once ("ALL THREE DRIVERS"): the contract names them (characters[].members). They are the
  // ones who speak the line, seen and named; the group is nobody of its own (2026-12-24).
  const membersOf = (w) => { const m = (contract.characters || []).find((c) => c.id === w)?.members; return Array.isArray(m) && m.length ? m : [w]; };
  const farVoices = [...new Set(shots.flatMap((s) => (s.dialogue || []).map((d) => seg.lines.find((l) => l.beat === d.beat)).filter((l) => l?.channel === 'on_phone' && !inCast(s, l.speaker)).map((l) => l.speaker)))];
  // What a far voice comes out of (ingest.mjs deviceOf); a phone unless the cue names a radio or a speaker.
  const overOf = (w) => seg.lines.find((l) => l.speaker === w && l.channel === 'on_phone' && l.over)?.over || 'phone';
  const videoVoices = [...new Set(seg.lines.filter((l) => l.channel === 'on_video').map((l) => l.speaker))]; // a recording that plays: never spoken in the room
  // 2. Audio policy (head), 3. summary.
  const noMusic = (film.audio?.music ?? 'none') === 'none' && (plan.audio?.music ?? 'none') === 'none';
  // Sound heard in the scene that is not a line (shots audio.source): named, never banned.
  const heard = Array.isArray(plan.audio?.source) ? plan.audio.source.filter((x) => x && String(x.sound || '').trim()) : [];
  // A caption of this clip is the one lettering laid over the picture; subtitles stay the editor's.
  const audio = { ...(noMusic ? {} : { music: true }), ...(seg.lines.some((l) => l.channel === 'voiceover') ? { vo: true } : {}), ...(farVoices.some((w) => overOf(w) === 'phone') ? { phone: true } : {}), ...(farVoices.some((w) => overOf(w) !== 'phone') ? { over: [...new Set(farVoices.map(overOf).filter((d) => d !== 'phone'))] } : {}), ...(videoVoices.some((w) => !isTape(w)) ? { video: true } : {}), ...(videoVoices.some(isTape) ? { tape: true } : {}), ...(heard.length ? { heard: heard.map((x) => noDot(x.sound)) } : {}), ...(captionsAt.size ? { captions: true } : {}) };
  if (Object.keys(audio).length) ir.audio = audio; // absent = the plain policy
  put(sec('audio_head'), 'audio', audioHeadText(audio), ['film.audio', 'shots.audio.music', ...(heard.length ? ['shots.audio.source'] : []), ...(captionsAt.size ? ['contract.displays caption'] : [])]);
  const n = shots.length;
  const allHard = shots.slice(0, -1).every((s) => (s.cut_out || 'hard') === 'hard');
  const count = n === 1 ? 'one continuous shot' : allHard ? `${numberWord(n)} shots joined by hard cuts` : `${numberWord(n)} shots`;
  put(sec('summary'), 'summary', `${sentenceEnd(plan.intent)} ${film.style_line}, ${count}.`, ['shots.intent', 'film.style_line', 'shots.length / cut_out']);
  // Acting v2 (U11, Owner 2026-12-15): one Performance line per clip, built from data the pipeline already has: the
  // film's acting register (film.json acting_line), each person's attitude path in this segment (Scene Performance Map
  // tone at carry_in, shifts, exit; only people whose attitude moves), and that voices and moods carry across cuts.
  // Director performance (P1, 2026-12-15): the director's own words for the clip, kept whole (kind "arc": in a joined
  // clip each scene's paragraph stays in its own block).
  if (String(plan.performance || '').trim()) put(sec('performance'), 'arc', `Performance: ${sentenceEnd(plan.performance)}`, ['shots.performance']);
  // 4. Opening state.
  const listedProps = [...new Set(shots.flatMap((s) => (s.props || []).map((p) => p.id)))];
  // The Opening states what this segment needs (plan rev 2 §10.1): objects its shots list, objects its ops handle,
  // the prop of a display that is on, Story Clarity evidence; held objects a present person visibly holds.
  const needed = new Set([...listedProps, ...(slice.handling || []).map((o) => o.obj).filter(Boolean),
    ...(contract.displays || []).filter((d) => d.prop && d.beat <= seg.beats[1] && (d.until_beat ?? d.beat) >= seg.beats[0]).map((d) => d.prop),
    // What is changed about the place itself (the water on the floor, a main door) is part of every clip there until it
    // changes again, whether a shot handles it or not: only the objects of this scene, only in a state that is not the first.
    ...(contract.prop_states || []).map((p) => p?.prop).filter((id) => isFixture(id) && slice.start?.props?.[id]?.state && slice.start.props[id].state !== (spec?.props || []).find((x) => x.id === id)?.default_state),
    ...(rhythm?.clarity || []).map((c) => c.evidence?.ref).filter(Boolean).flatMap((r) => [r, (contract.displays || []).find((d) => d.id === r)?.prop]).filter((r) => r && String(r).startsWith('PROP-'))]);
  // V1: what a present person wears that their bound image does not show (the watch on her wrist) is stated.
  const shownProps = [...new Set([...listedProps, ...needed, ...Object.entries(slice.start?.props || {}).filter(([, st]) => ['hand', 'both_hands', 'lap', 'eye'].includes(st?.carry)).map(([id]) => id)])];
  const groups = []; const gPlace = [];
  // Lean Opening (2026-12-11): groups at one anchor are said under it once ("At the workbench: Marcus stands …;
  // Brandon stands …; the key and the toolbox are there."), not "at the long steel workbench on the north wall" five times.
  const gMeta = [];
  // G5 repair (Owner 2026-12-02): a montage in more than one location opens per place, in the order the shots reach
  // them; a person the place lists is there even though the scene's fold has one presence for all its places.
  const mPlaces = []; if (Array.isArray(contract.places)) for (const [k, s] of shots.entries()) { const pl = contract.places.find((x) => x.id === s.place); if (pl && !mPlaces.some((q) => q.pl.id === pl.id)) mPlaces.push({ pl, first: k + 1, last: k + 1 }); else if (pl) mPlaces.find((q) => q.pl.id === pl.id).last = k + 1; }
  const montage = new Set(mPlaces.map((q) => q.pl.location)).size > 1;
  // The ledger's state is the present one: a person in both a memory (`when`) and the present opens in the present.
  const placeOfWho = (w) => { const at = mPlaces.filter((q) => (q.pl.present || []).includes(w)); return (at.find((q) => !q.pl.when) || at[0])?.pl.id ?? null; };
  const placeOfAt = (at) => mPlaces.find((q) => ((spec?.locations || []).find((l) => l.id === q.pl.location)?.anchors || []).some((a) => a.id === at))?.pl.id ?? null;
  // (Render 2026-12-10, the-last-key EP03-S1-B) A walk that plays over several beats (state event until_beat)
  // and began before this clip has not landed at its start, so the ledger still has the person at the old place.
  // Said as "stands at <old place>", the clip set them back there and the video walked them in again from the far
  // side. The Opening says the walk is under way: from where, toward where (data: the contract event, the anchors).
  const placeNoun = (id) => anchorText(id).replace(LOCATIVE, '').trim();
  function movingAtStart(w, p) {
    if (!p?.anchor) return null;
    const k = (contract.state_events || []).findIndex((e) => e?.who === w && e.attr === 'anchor' && Number.isInteger(e.until_beat) && e.beat < seg.beats[0] && e.until_beat >= seg.beats[0] && e.to && e.to !== p.anchor);
    if (k < 0) return null;
    const e = contract.state_events[k];
    const ev = (slice.events || []).find((x) => x.who === w && x.attr === 'anchor' && x.beat === e.beat);
    return { e, trace: ev ? `event:${ev.event_id} (beats ${e.beat}-${e.until_beat})` : `contract.state_events[${k}] (beats ${e.beat}-${e.until_beat})` };
  }
  for (const b of resolution.bindings.filter((x) => x.kind === 'character')) {
    const w = b.id; const p0 = slice.start?.people?.[w];
    const listedHere = montage && placeOfWho(w) && p0?.presence !== 'present';
    const p = listedHere ? { ...(p0 || {}), presence: 'present', anchor: null, posture: null } : p0;
    if (NON_NAMED.test(w) || p?.presence !== 'present') continue;
    const cl = []; // [kind, text, trace, asserts]
    const ph = phraseOk(p.anchor, freshPhrase(w, p, slice.start?.people))?.replace(/^(?:standing|sitting|seated|kneeling|lying)\s+(?=\S)/i, '') || null;
    // S2: a person who comes here from another place in the same moment is said to, so the first shots read as what
    // follows that ending (EP03-S2-A: put out of the salon, not walking in).
    const cameText = cameWords(spec, slice.arrived_from?.[w]?.location, contract.location?.id);
    const mv = movingAtStart(w, p);
    const own = ownPlace(ph);
    const meta = p.side !== 'beyond' && !mv && p.anchor && !montage && !own && personAt(p.anchor, p.posture) === anchorText(p.anchor) ? { anchor: p.anchor, text: `${nameOf(w)}${cameText} ${verbOf(p.posture)}${ph ? ` ${noDot(ph)}` : ' there'}`, name: nameOf(w), bare: !ph && !cameText ? verbOf(p.posture) : null } : null;
    if (p.side === 'beyond') cl.push(['opening', beyondWords(w, p), [lev(p, 'anchor') || `ledger:${w}.side@start`], [A(w, 'presence', 'present', 'start'), A(w, 'anchor', p.anchor, 'start')]]);
    else if (mv) cl.push(['opening', `${nameOf(w)} is already walking from ${placeNoun(p.anchor)} toward ${placeNoun(mv.e.to)}, partway there`,
      [mv.trace, lev(p, 'anchor') || `ledger:${w}.anchor@start`], [A(w, 'presence', 'present', 'start'), A(w, 'anchor', p.anchor, 'start')]]);
    else if (p.anchor || p.posture) cl.push(['opening', `${nameOf(w)}${cameText} ${seatWords(p, ph, own)}`,
      [lev(p, 'anchor') || lev(p, 'presence') || `ledger:${w}.anchor@start`, ...(p.posture ? [lev(p, 'posture') || `ledger:${w}.posture@start`] : [])],
      [A(w, 'presence', 'present', 'start'), ...(p.anchor ? [A(w, 'anchor', p.anchor, 'start')] : []), ...(p.posture ? [A(w, 'posture', p.posture, 'start')] : [])]]);
    if (facingText(p.facing)) cl.push(['facing', facingText(p.facing), [lev(p, 'facing') || `ledger:${w}.facing@start`], [A(w, 'facing', p.facing, 'start')]]);
    const hide = new Set([...(b.look?.occluded || []), ...coveredAttrs(spec, w, p.appearance)]);
    const init = catalogInitial((spec?.characters || []).find((c) => c.id === w));
    for (const [a, v] of Object.entries(p.appearance || {})) {
      if (hide.has(a) || v === init[a] || (b.look?.depicts || {})[a] === v || (b.look?.hybrid || []).includes(a)) continue;
      if (representationOf(w, a, p, overrides).repr !== 'text' && b.image) continue; // the bound board shows it (B4 checks the board)
      cl.push(['opening', `${hv(a)}: ${hv(v)}`, [lev(p, `appearance.${a}`) || `ledger:${w}.appearance.${a}@start`], [A(w, `appearance.${a}`, v, 'start')]]);
    }
    for (const pid of shownProps) {
      const st = slice.start?.props?.[pid];
      const isWorn = st?.state === 'worn' || st?.carry === 'worn';
      if (st?.holder !== w || (isWorn && !needed.has(pid))) continue; // worn: the board shows it, unless this segment handles it
      if (!needed.has(pid) && !['hand', 'both_hands', 'lap', 'eye'].includes(st.carry)) continue; // stowed and untouched here
      if (isWorn) { const how = restingWhere(pid, st, seg.beats[0]); const def = (spec?.props || []).find((x) => x.id === pid)?.default_state; cl.push(['opening', `${/\b(?:hand)?bag\b|\bpurse\b|\bbackpack\b/i.test(nounOf(pid)) ? 'carrying' : 'wearing'} ${how ? nounOf(pid).replace(/\s+(?:on|in|at|around)\s+.*$/i, '') : nounOf(pid)}${how ? ` ${how.replace(/^(?:worn|wearing)\s+/i, '')}` : st.state && st.state !== def && st.state !== 'worn' ? ` ${hv(st.state)}` : ''}`, [st.trace?.event_id ? `event:${st.trace.event_id}` : `ledger:${pid}.holder@start`], [A(pid, 'holder', w, 'start'), ...(st.carry ? [A(pid, 'carry', st.carry, 'start')] : [])]]); continue; }
      // holder = this person means the object is theirs (in a pocket, a bag, on a wrist or in a hand): the state has
      // no "in hand", so the prompt says possession ("with"), its container and its own state, never "holding".
      const more = !montage && cl.length && (/^with /.test(cl[cl.length - 1][1]) || (cl[cl.length - 1][1].startsWith(`${nameOf(w)} has `)) || (cl[cl.length - 1][4] === ' and '));
      // director/1: after words that name someone else ("..., facing Vivian") a bare "with the pen" would read as theirs.
      const other = !more && !montage && cl.length && !/ has /.test(cl[cl.length - 1][1]) && resolution.bindings.some((q) => q.kind === 'character' && q.id !== w && cl.some((c) => wordIn(callOf(q.id), c[1])));
      cl.push(['opening', `${more ? '' : other ? `${nameOf(w)} has ` : 'with '}${carried(pid, st, p.posture)}`, [st.trace?.event_id ? `event:${st.trace.event_id}` : `ledger:${pid}.holder@start`], [A(pid, 'holder', w, 'start'), ...(st.at ? [A(pid, 'at', st.at, 'start')] : []), ...(st.carry ? [A(pid, 'carry', st.carry, 'start')] : [])], ...(more ? [' and '] : other ? ['; '] : [])]);
    }
    if (!cl.length) continue;
    if (listedHere && !cl.length) continue;
    if (!cl[0][1].startsWith(nameOf(w))) cl.unshift(['opening', nameOf(w), [listedHere ? `spec:contract.places ${placeOfWho(w)} present` : lev(p, 'presence') || `ledger:${w}.presence@start`], listedHere ? [] : [A(w, 'presence', 'present', 'start')]]);
    groups.push(cl); gPlace.push(montage ? placeOfWho(w) : null); gMeta.push(meta && cl[0][1].startsWith(nameOf(w)) ? meta : null);
  }
  const locShows = new Set(binding(contract.location?.id)?.state?.shows || []);
  for (const pid of shownProps) {
    const st = slice.start?.props?.[pid]; const b = binding(pid);
    // An object the location board already shows in place (or that a board carries) is not said again.
    if (!st || st.holder !== 'ground' || b?.covered_by || locShows.has(pid)) continue;
    const def = (spec?.props || []).find((x) => x.id === pid)?.default_state;
    const odd = st.state && st.state !== def ? hv(st.state) : null;
    // A fixture with no `at` stands where the place has it (the location line and board say where): only a
    // state other than its default is said; it never "lies on the ground".
    if (!st.at && isFixture(pid)) {
      // A fixture whose state this segment changes (a lamp switched off) says its state at the start.
      const changes = st.state && (slice.events || []).some((e) => e.kind === 'prop' && e.who === pid && e.attr === 'state');
      if (changes && !odd) { groups.push([['opening', `${nounOf(pid)} ${beOf(pid)} ${hv(st.state)}`, [st.trace?.event_id ? `event:${st.trace.event_id}` : `ledger:${pid}.state@start`], [A(pid, 'holder', 'ground', 'start'), A(pid, 'state', st.state, 'start')]]]); gPlace.push(montage ? placeOfAt(st.at) : null); gMeta.push(null); continue; }
      if (odd) { groups.push([['opening', `${nounOf(pid)} ${beOf(pid)} ${odd}`, [st.trace?.event_id ? `event:${st.trace.event_id}` : `ledger:${pid}.state@start`], [A(pid, 'holder', 'ground', 'start'), A(pid, 'state', st.state, 'start')]]]); gPlace.push(montage ? placeOfAt(st.at) : null); gMeta.push(null); }
      continue;
    }
    const own = restingWhere(pid, st, seg.beats[0]);
    const where = own ? `${beOf(pid)} ${own}` : st.at ? (String(st.at).startsWith('PROP-') ? `${beOf(pid)} ${inProp(st.at)}` : propAt(pid, st.at)) : whereWords(pid, slice.start?.props?.[pid]) ?? `${restOf(pid)} on the ground`;
    gPlace.push(montage ? placeOfAt(st.at) : null);
    gMeta.push(!own && !montage && st.at && !String(st.at).startsWith('PROP-') && !selfAt(pid, st.at) ? { anchor: st.at, prop: { noun: nounOf(pid), stands: stands(pid), rest: restOf(pid), odd } } : null);
    // The contract's own words may already say the state ("open on the table"): it is not said twice.
    const oddSaid = odd && own && new RegExp(`\\b${odd.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(own);
    groups.push([['opening', `${nounOf(pid)} ${where}${odd && !oddSaid ? `, ${odd}` : ''}`, [st.trace?.event_id ? `event:${st.trace.event_id}` : `ledger:${pid}.holder@start`], [A(pid, 'holder', 'ground', 'start'), ...(st.at ? [A(pid, 'at', st.at, 'start')] : [])]]]);
  }
  // A clip that opens in another time (place "when") meets the present only later: the Opening state is the present's
  // and says from which shot, so the first picture is the memory its shot names, not the present positions.
  const whenOf = (s) => (Array.isArray(contract.places) ? contract.places.find((x) => x.id === s.place)?.when : null);
  const firstNow = shots.findIndex((s) => !whenOf(s));
  // A scene that is all another time has no present: its state is what the clip shows (2026-12-24), when every one of its beats is (2026-12-30).
  const allThen = memoryScene(contract);
  const openHead = allThen ? 'Opening state: ' : firstNow > 0 ? `Opening state (in the present, from shot ${firstNow + 1}): ` : firstNow < 0 && shots.length ? 'In the present, outside this clip: ' : 'Opening state: ';
  const seamText = seamSentence();
  if (seamText && !groups.length) put(sec('opening'), 'opening', seamText.text, seamText.trace);
  if (groups.length) {
    const O = sec('opening');
    if (seamText) put(O, 'opening', seamText.text, seamText.trace);
    if (montage) {
      // One sentence per place, in shot order: "At <place> (shots 1-2): …".
      const home = mPlaces.find((q) => q.pl.location === contract.location?.id)?.pl.id ?? null;
      const order = mPlaces.map((q) => [q, groups.map((cl, gi) => [cl, gi]).filter(([, gi]) => (gPlace[gi] ?? home) === q.pl.id)]).filter(([, gs]) => gs.length);
      order.forEach(([q, gs], qi) => gs.forEach(([cl], gi) => cl.forEach(([kind, text, trace, asserts], ci) => {
        const first = gi === 0 && ci === 0; const last = gi === gs.length - 1 && ci === cl.length - 1;
        const head = `${qi === 0 ? openHead : ''}At ${placeWords(q.pl.desc || q.pl.id)} (${q.first === q.last ? `shot ${q.first}` : `shots ${q.first}-${q.last}`}): `;
        O.sentences.push({ kind, text: `${first ? head + cap(text) : text}${last ? '.' : ''}`, join: first ? (O.sentences.length ? ' ' : '') : ci === 0 ? '; ' : ', ', trace: first ? [...trace, `contract.places ${q.pl.id}`] : trace, ...(asserts.length ? { asserts } : {}) });
      })));
    } else {
      const byAnchor = new Map(); gMeta.forEach((m, gi) => { if (m) (byAnchor.get(m.anchor) || byAnchor.set(m.anchor, []).get(m.anchor)).push(gi); });
      const done = new Set(); const out = []; let inRun = false;
      const endSentence = () => { if (out.length) out[out.length - 1].text += '.'; inRun = false; };
      groups.forEach((cl, gi) => {
        if (done.has(gi)) return;
        const block = gMeta[gi] && byAnchor.get(gMeta[gi].anchor).length >= 2 ? byAnchor.get(gMeta[gi].anchor) : null;
        if (!block) { cl.forEach(([kind, text, trace, asserts, j], ci) => out.push({ kind, text: ci === 0 && !inRun ? cap(text) : text, join: ci === 0 ? (inRun ? '; ' : ' ') : j ?? ', ', trace, asserts })); inRun = true; return; }
        if (inRun) endSentence();
        block.forEach((g) => done.add(g));
        let first = true;
        const lead = (t) => { const r = first ? `${cap(anchorText(gMeta[gi].anchor))}: ${t}` : t; return r; };
        // People of whom only the same posture is known are one sentence ("Lena, Mateo and June sit there"), not one each.
        const plain = new Map(); for (const g of block) if (!gMeta[g].prop && gMeta[g].bare && groups[g].length === 1) (plain.get(gMeta[g].bare) || plain.set(gMeta[g].bare, []).get(gMeta[g].bare)).push(g);
        const told = new Set();
        for (const [verb, gs] of plain) if (gs.length >= 2) {
          gs.forEach((g) => told.add(g));
          out.push({ kind: 'opening', text: lead(`${joinNames(gs.map((g) => gMeta[g].name))} ${verb === 'is' ? 'are' : verb.replace(/(ch|sh|x|ss)es\b/, '$1').replace(/^(\w+[^s])s\b/, '$1')} there`), join: first ? ' ' : '; ', trace: gs.flatMap((g) => groups[g][0][2]), asserts: gs.flatMap((g) => groups[g][0][3]) }); first = false;
        }
        for (const g of block.filter((g) => !gMeta[g].prop && !told.has(g))) groups[g].forEach(([kind, text, trace, asserts, j], ci) => { out.push({ kind, text: ci === 0 ? lead(gMeta[g].text) : text, join: ci === 0 ? (first ? ' ' : '; ') : j ?? ', ', trace, asserts }); first = false; });
        const props = block.filter((g) => gMeta[g].prop);
        for (const up of [...new Set(props.filter((g) => !gMeta[g].prop.odd).map((g) => gMeta[g].prop.stands))]) {
          const gs = props.filter((g) => !gMeta[g].prop.odd && gMeta[g].prop.stands === up);
          const verb = gs.length > 1 ? (up ? 'stand' : 'are') : gMeta[gs[0]].prop.rest;
          out.push({ kind: 'opening', text: lead(`${joinNames(gs.map((g) => gMeta[g].prop.noun))} ${verb} there`), join: first ? ' ' : '; ', trace: gs.flatMap((g) => groups[g][0][2]), asserts: gs.flatMap((g) => groups[g][0][3]) }); first = false;
        }
        for (const g of props.filter((g) => gMeta[g].prop.odd)) { out.push({ kind: 'opening', text: lead(`${gMeta[g].prop.noun} ${gMeta[g].prop.rest} there, ${gMeta[g].prop.odd}`), join: first ? ' ' : '; ', trace: groups[g][0][2], asserts: groups[g][0][3] }); first = false; }
        endSentence();
      });
      if (inRun) endSentence();
      out.forEach((x, k) => O.sentences.push({ kind: x.kind, text: k === 0 ? `${openHead}${cap(x.text)}` : x.join === ' ' && /\.$/.test(out[k - 1].text) ? cap(x.text) : x.text, join: k === 0 ? (O.sentences.length ? ' ' : '') : x.join, trace: x.trace, ...(x.asserts?.length ? { asserts: x.asserts } : {}) }));
    }
    const moves = (slice.events || []).filter((e) => e.kind !== 'prop' && ['scene_presence', 'anchor', 'posture'].includes(e.attr));
    // A walk still under way at the start, or begun here and landing in a later clip, is a change of place
    // too (EP03-S1-A said "No one changes place" while Marcus walked to the bay door).
    const underWay = (contract.state_events || []).some((e) => e && e.kind !== 'prop' && ['scene_presence', 'anchor', 'posture'].includes(e.attr) && Number.isInteger(e.until_beat) && e.beat <= seg.beats[1] && e.until_beat >= seg.beats[0]);
    if (!moves.length && !underWay) put(O, 'opening', 'No one changes place in this clip.', [`ledger:${seg.segment} events (no presence, anchor or posture event)`]);
  }

  // an object in someone's hand that another person acts on in this shot (their handling op on it, or the
  // shot's main beat is theirs) and that does not change hands here: the holder is said, so the model does not hand it
  // over. Data only: the shot's props and handling, the ledger's holder and carry, the Rhythm Map beat's "who".
  const rWho = new Map((rhythm?.beats || []).map((b) => [b.id, b.who]));
  const opsById = new Map((contract.handling || []).flatMap((h) => (Array.isArray(h.ops) ? h.ops : [])).map((o) => [o.id, o]));
  function holdSentences(S, s, x, i) {
    const onFrame = (w) => (s.cast || []).some((c) => c.who === w && ['face', 'body'].includes(c.read));
    const mainWho = (s.beats || []).filter((b) => b.how === 'main').map((b) => rWho.get(b.id)).filter(Boolean);
    const ops = (s.handling || []).map((id) => opsById.get(id)).filter(Boolean);
    for (const q of s.props || []) {
      const st = x?.before?.props?.[q.id]; const h = st?.holder ?? q.holder; const carry = st?.carry ?? q.carry;
      // P2 (director/1): the director's own words for this object stand; the code adds its holder only when they are silent.
      if (new RegExp(`\\b${(nounOf(q.id).split(/ of /)[0].trim().split(/\s+/).pop() || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(`${s.framing} ${s.action} ${s.performance || ''}`)) continue;
      if (!h || (q.to && q.to !== h) || !['hand', 'both_hands'].includes(carry) || !onFrame(h)) continue;
      const other = [...ops.filter((o) => o.who !== h && o.obj === q.id).map((o) => o.who), ...mainWho.filter((w) => w !== h)].find((w) => onFrame(w));
      if (!other) continue;
      const nm = callOf(h); // two people whose names share the first word (First Deputy, Second Deputy) keep the full name
      const noun = nounOf(q.id);
      put(S, 'action', `${cap(noun)} ${isPlural(noun) ? 'stay' : 'stays'} in ${nm}'s ${carry === 'both_hands' ? 'hands' : 'hand'}.`, [`ledger:${q.id}.holder@shot ${i + 1}`, `shots[${i}].props`], { asserts: [A(q.id, 'holder', h, `shot:${i + 1}`)] });
    }
    // Render 2026-12-10 (the-last-key EP01-S1-D): a shot works on an object in its place ("unscrews the plate from the
    // wall") whose change the script gives only at a later beat, in a later clip ("The plate drops into Tyler's hand").
    // The verb alone has no end, and the model finished it: the plate came off here and again in the next clip. The
    // shot says how the object still is when it ends, from the contract's own state (its `where`, or its place).
    const said = new Set();
    for (const o of ops) {
      if (!o.obj || said.has(o.obj)) continue;
      const b = opBeat.get(o.id); if (!Number.isInteger(b)) continue;
      const states = (contract.prop_states || []).filter((p) => p?.prop === o.obj && Array.isArray(p.beats));
      const cur = states.find((p) => p.beats[0] <= b && p.beats[1] >= b);
      if (!cur || cur.holder !== 'ground' || cur.beats[1] < seg.beats[1] || !states.some((p) => p.beats[0] === cur.beats[1] + 1)) continue;
      // An entry with `to` changes holder inside its own beats (the-man-with-a-thousand-stolen-talents EP26-S3-C: the
      // violin goes from its case into S. Park's hands within beats 1-19): the object is not "still" in place here.
      if (cur.to && cur.to !== cur.holder) continue;
      // Only a change of holder or of place needs the sentence. A door that shuts, a chair pulled out or a wall stripped bare
      // changes state where it is: "still at the door" says nothing, and beside the change itself it denies it. A state that
      // changes inside this clip leaves the old `where` untrue too (the-daughter-on-the-payroll EP02-S1-A, EP06-S1-B).
      const next = states.find((p) => p.beats[0] === cur.beats[1] + 1);
      const moved = next.holder !== cur.holder || (next.at || '') !== (cur.at || '') || !!(cur.where && next.where && norm(cur.where) !== norm(next.where));
      if (!moved || (cur.to_state && cur.to_state !== cur.state && cur.beats[1] <= seg.beats[1])) continue;
      // `where` is the place only: what follows a ";" there is the beat's action ("…; Ray pushes it back"), not a state.
      const place = cur.where ? noDot(String(cur.where).split(';')[0].replace(/\s*\([^)]*\)/g, '').trim()) : '';
      const where = place ? `${beOf(o.obj)} still ${place}` : cur.at ? stillRest(propAt(o.obj, cur.at)) : null;
      if (!where) continue;
      said.add(o.obj);
      put(S, 'action', `${cap(nounOf(o.obj))} ${where} when the shot ends.`, [`contract.prop_states ${o.obj} beats ${cur.beats[0]}-${cur.beats[1]} (changes at beat ${cur.beats[1] + 1}, after this clip)`, `shots[${i}].handling ${o.id}`], { asserts: [A(o.obj, 'holder', 'ground', `shot:${i + 1}`)] });
    }
  }
  const opBeat = new Map((contract.handling || []).flatMap((h) => (Array.isArray(h.ops) ? h.ops.map((o) => [o.id, h.beat]) : [])));
  // 5. Timeline.
  const visibleIn = (s) => [...new Set([...(s.cast || []).filter((c) => c.read !== 'offscreen').map((c) => c.who), ...(s.visible_entities || []).filter((v) => v.read === 'present').map((v) => v.who)])].filter((w) => w && !NON_NAMED.test(w));
  const byId = new Map((slice.events || []).map((e) => [e.event_id, e]));
  const postured = new Set();
  let lastSpot = null; let stillShots = 0;
  shots.forEach((s, i) => {
    const S = sec(`shot${i + 1}`); const x = expected?.shots?.[i];
    const prevCut = i > 0 ? shots[i - 1].cut_out || 'hard' : 'hard';
    put(S, 'timing', `[${s.t[0]}-${s.t[1]}s] ${prevCut === 'hard' ? `Shot ${i + 1}` : `Shot ${i + 1} (${prevCut} cut)`}`, [`shots[${i}].t`, ...(i ? [`shots[${i - 1}].cut_out`] : [])]);
    // A shot in another place than the shot before says where it is and who is there.
    if (Array.isArray(contract.places) && s.place && (i === 0 || shots[i - 1].place !== s.place)) {
      const pl = contract.places.find((x) => x.id === s.place); const L = (spec?.locations || []).find((l) => l.id === pl?.location);
      const where = noDot(pl?.desc || L?.place || L?.name || pl?.location || s.place);
      // Someone who comes into the place later in the clip is not "here" yet (an early arrival spoils the entrance, 2026-12-24).
      const comes = (w) => x?.before?.people?.[w]?.presence !== 'present' && (slice.events || []).some((e) => e.who === w && e.attr === 'scene_presence' && (e.to === 'present' || e.kind === 'enter')) || (contract.state_events || []).some((e) => e.who === w && e.attr === 'scene_presence' && e.to === 'present' && e.beat > seg.beats[1]);
      // Who has left before this shot is not here any more, although the place's list is of all its beats (seven-days-to-save-main-street EP14-S1-D, 2026-12-25).
      const left = (w) => !!x && x.before?.people?.[w]?.presence !== 'present' && (contract.state_events || []).some((e) => e.who === w && e.attr === 'scene_presence' && (e.to === 'absent' || e.kind === 'exit') && e.beat <= seg.beats[1]);
      // Who is here: the place's own list (the driver beside the one in the picture is here too). The list is of the whole
      // stretch of beats: when it lacks someone this shot shows, the people shown are named instead, so a picture of one is
      // never introduced by the name of another alone (the-daughter-on-the-payroll EP07-S1); a picture of a thing alone (an empty chair) names nobody.
      const listed = (pl?.present || []).filter((w) => !comes(w) && !left(w)); const shown = pl?.when || !x ? listed : visibleIn(s).filter((w) => x.may_appear.includes(w));
      const who = (shown.length && shown.every((w) => listed.includes(w)) ? listed : shown).map((w) => nameOf(w));
      // Another time (place "when"): the shot opens on its visible sign; the first shot back says it is now again.
      const prevPl = i > 0 ? contract.places.find((x) => x.id === shots[i - 1].place) : null;
      const lead = pl?.when ? `${cap(noDot(pl.when))}, ${noDot(pl.look)}: at` : prevPl?.when ? 'Back in the present, at' : 'At';
      if (pl) put(S, 'action', `${lead} ${placeWords(where)}${who.length ? `: ${joinNames(who)} ${who.length > 1 ? 'are' : 'is'} here` : ''}.`, [`contract.places ${pl.id}`, ...(pl.when ? [`contract.places ${pl.id} when/look`] : [])], { join: ': ' });
    }
    // No "(upper view)" / "(lower view)" tag: Seedance copied the layout of that half of the board instead of the
    // shot's framing (spatial repair 2026-11-27, RC-2). environment_view stays in the IR for the Resolver and QC.
    // After a montage place sentence ("Shot 1: At X: A is here.") the framing is a new sentence, not a second colon.
    const fj = S.sentences.length > 1 ? ' ' : ': ';
    put(S, 'action', sentenceEnd(noDot(s.framing)), [`shots[${i}].framing`], { join: fj });
    // Camera as data (2026-11-27): where the camera stands and looks, written by code from shots[].cam and the
    // location's ground data; the Director's framing then gives only subject, size and what else is in frame.
    let camLine = null; let camParts = null;
    if (s.cam && x && !isInsertCam(s.cam)) {
      const { people, moving } = camPeople(x, byId);
      const spread = (w) => isGroup((spec?.characters || []).find((c) => c.id === w));
      camLine = cameraSentence({ loc, shot: s, people, props: x.before.props, nameOf, moving, spread });
      camParts = cameraSentence({ loc, shot: s, people, props: x.before.props, nameOf, moving, spread, parts: true });
    }
    const names = visibleIn(s).filter((w) => !x || x.may_appear.includes(w));
    if (WIDE_TYPES.includes(s.shot_type) && names.length >= 2) {
      // Names the shot's own framing or action already gives are not listed again.
      const said = `${s.framing} ${s.action}`;
      const rest = names.filter((w) => !new RegExp(`\\b${nameOf(w).split(' ').pop().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(said));
      if (rest.length) put(S, 'in_frame', `${rest.length < names.length ? 'Also in frame' : 'In frame'}: ${joinNames(rest.map(nameOf))}.`, [`ledger:presence at shot ${i + 1}`, `shots[${i}].cast + visible_entities`], { asserts: rest.map((w) => A(w, 'presence', 'present', `shot:${i + 1}`)) });
    }
    // Order of a shot (Owner 2026-12-01): continuity first (who is where, in what posture, facing what, what a
    // display shows, the beat's standing notes), then the story action, the trigger and reaction (acting), the line
    // and voice, the state handed on, the camera last.
    const emitAction = () => {
      put(S, 'action', sentenceEnd(cap(s.action)), [`shots[${i}].action`, ...(s.beats || []).map((b) => `rhythm:${b.id}(${b.how})`)]);
      // The director's words for this shot, word for word, right after the story action; nothing is cut or reordered.
      if (String(s.performance || '').trim()) put(S, 'acting', sentenceEnd(cap(s.performance)), [`shots[${i}].performance`]); return;
    };
    const emitPosture = () => {
      // One sentence for everyone whose posture must be said in this shot ("Amelia Novak and Adrian Thorne are standing.").
      const postureNow = new Map();
      if (x) for (const w of visibleIn(s)) {
        if (postured.has(w) || s.shot_type === 'close') continue;
        const c = (s.cast || []).find((y) => y.who === w);
        if (c && !['face', 'body'].includes(c.read)) continue;
        const st = x.before?.people?.[w]; if (!st?.posture) continue;
        postured.add(w);
        if ((x.playing || []).some((id) => byId.get(id)?.who === w && ['posture', 'anchor', 'scene_presence'].includes(byId.get(id)?.attr))) continue;
        const zone = st.zone ?? slice.anchor_zones?.[st.anchor] ?? null;
        const seatP = seatDefault(zone, st.anchor);
        const dflt = seatP === null ? null : seatP ? 'sitting' : 'standing';
        // director/1: the Opening state has said the posture; it is said again only against a seat the place suggests.
        if (st.posture === dflt || !POSTURE_IS[st.posture] || (dflt === null)) continue;
        const first = callOf(w);
        if (new RegExp(`\\b${first}\\b[^.;]{0,40}\\b(stands?|standing|sits?|sitting|seated|kneels?|kneeling|lies|lying)\\b`, 'i').test(`${s.framing} ${s.action} ${s.performance || ''}`)) continue;
        if (!postureNow.has(st.posture)) postureNow.set(st.posture, []);
        postureNow.get(st.posture).push([w, st]);
      }
      for (const [pz, list] of postureNow) {
        const names = list.map(([w]) => nameOf(w));
        const verb = POSTURE_IS[pz].replace(/^is /, list.length > 1 ? 'are ' : 'is ');
        put(S, 'posture', `${joinNames(names)} ${verb}.`, list.map(([w, st]) => lev(st, 'posture') || `ledger:${w}.posture@shot ${i + 1}`), { asserts: list.map(([w]) => A(w, 'posture', pz, `shot:${i + 1}`)) });
      }
    };
    const emitNotes = () => {
      for (const [k, x, t] of beatNotes.get(i) || []) put(S, 'action', sentenceEnd(cap(noDot(t))), [`contract.fixed[${k}]${t === x.text ? '' : '.state'} (beat ${x.beat}${x.until_beat ? `-${x.until_beat}` : ''})`]);
    };
    // An object can be turned to someone (a phone, a page: prop); words in the air or on a wall are seen by them (os).
    const toward = (d, sd) => (!sd.faces ? '' : !d.prop ? `, seen by ${nameOf(sd.faces)},` : `, turned to ${nameOf(sd.faces)},`);
    const emitDisplay = () => {
      // Display as data (2026-11-30): which side of a screen, page or photo the camera sees, and what it shows.
      // A shot whose own words already put the caption's words on screen does not get them twice (two captions).
      const capNorm = (t) => String(t || '').toLowerCase().replace(/["“”']/g, '').replace(/\s+/g, ' ').trim();
      for (const d of (captionsAt.get(i) || []).filter((x) => !capNorm(`${s.framing} ${s.action}`).includes(capNorm((String(x.shows).match(/["“]([^"”]+)["”]/) || [])[1] || noDot(x.shows))))) put(S, 'display', `Caption laid over the picture: ${noDot(d.shows)}.`, [`contract.displays ${d.id} caption (beat ${d.beat})`]);
      for (const [j, sd] of (s.display || []).entries()) {
        const d = displays.get(sd.id); if (!d || d.caption === true) continue;
        const trace = [`shots[${i}].display[${j}]`, `contract.displays ${d.id} (beat ${d.beat})`];
        if (sd.side === 'back') { const [be, back] = isPlural(noDot(d.surface)) ? ['are', 'their plain backs'] : ['is', backWords(d.prop ? propDesc(d.prop) : '')]; put(S, 'display', `${cap(noDot(d.surface))} ${be} turned ${sd.faces ? `to ${nameOf(sd.faces)}` : 'away from the camera'}; the camera sees only ${back}.`, trace); continue; }
        // The content is printed once per clip; a later shot says it is still there only when the audience must read it (sharp).
        if (shownDisplays.has(d.id)) { if (sd.focus !== 'soft') put(S, 'display', `${cap(noDot(d.surface))}${toward(d, sd)} ${isPlural(noDot(d.surface)) ? 'still show' : 'still shows'} the same.`, trace); continue; }
        shownDisplays.add(d.id);
        const look = d.device ? noDot((spec?.devices || []).find((v) => v.id === d.device)?.look) : '';
        put(S, 'display', `${cap(noDot(d.surface))}${toward(d, sd)} ${isPlural(noDot(d.surface)) ? 'show' : 'shows'} ${bindNames(noDot(d.shows), d.depicts || [])}.${look ? ` ${sentenceEnd(cap(look))}` : ''}`, [...trace, ...(look ? [`spec:devices ${d.device}`] : []), ...(d.depicts || []).map((w) => `binding:${binding(w)?.image ?? w}`)]);
      }
    };
    // P2 (director/1): how people stand to each other is said in the Opening state and then only where it changes: in the
    // shot that ends a move or a turn, unless the director's own words already say it. Never again in every shot.
    const emitRelations = () => {
      const prose = `${s.framing} ${s.action} ${s.performance || ''}`;
      // said = one clause of the director's holds every word of the phrase, "beside" and "behind" included
      const words = (t) => norm(t).toLowerCase().replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter((v) => v && !/^(?:the|a|an|of)$/.test(v));
      const saidBy = (t) => prose.split(/[.;]/).some((c) => { const h = new Set(words(c)); return words(t).every((v) => h.has(v)); });
      const ends = new Map(); // people who end the shot the same way are one sentence: said once each, the model plays it once each
      for (const w of new Set((x?.completes || []).map((id) => byId.get(id)).filter((e) => e && e.kind !== 'prop' && ['anchor', 'scene_presence', 'facing'].includes(e.attr)).map((e) => e.who))) {
        const p = x.after.people?.[w]; if (p?.presence !== 'present' || !visibleIn(s).includes(w)) continue;
        const evs = x.completes.map((id) => byId.get(id)).filter((e) => e?.who === w);
        const ph = evs.some((e) => e.attr !== 'facing') ? phraseOk(p.anchor, p.phrase) : null;
        const f = FACING.exec(p.facing || ''); const tgt = f ? nounOf(f[2]).split(' ').pop().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : null;
        const parts = [ph && !saidBy(ph) ? noDot(ph) : null, f && !new RegExp(`\\b(?:fac(?:e|es|ing)|turns?|back|toward|towards)\\b[^.;]{0,30}\\b${tgt}s?\\b`, 'i').test(prose) ? facingText(p.facing) : null].filter(Boolean);
        if (!parts.length) continue;
        const how = parts.join(', '); const g = ends.get(how) || ends.set(how, { who: [], trace: [], asserts: [] }).get(how);
        g.who.push(nameOf(w)); g.trace.push(...evs.map((e) => `event:${e.event_id}`));
        g.asserts.push(...(ph ? [A(w, 'anchor', p.anchor, `after:${i + 1}`)] : []), ...(f ? [A(w, 'facing', p.facing, `after:${i + 1}`)] : []));
      }
      for (const [how, g] of ends) put(S, 'facing', `${joinNames(g.who)} ${g.who.length > 1 ? 'end' : 'ends'} the shot ${how}.`, g.trace, { asserts: g.asserts });
    };
    emitPosture(); emitNotes(); emitAction(); emitRelations(); emitDisplay();
    if (s.sfx?.length) put(S, 'action', `<${s.sfx.join(', ')}>`, [`shots[${i}].sfx`]);
    holdSentences(S, s, x, i);
    for (const [j, d] of (s.dialogue || []).entries()) {
      const line = seg.lines.find((l) => l.beat === d.beat);
      const spk = line.speaker;
      const voices = membersOf(spk); const inFrame = voices.some((w) => inCast(s, w));
      // The speaker's face on a screen in this shot (a video call, a recording): the lips on that screen say the line.
      const onScreen = (s.display || []).some((sd) => sd.side === 'face' && (displays.get(sd.id)?.depicts || []).includes(spk));
      const tag = line.channel === 'voiceover' ? ' (V.O., heard by the audience only, no lips move to it)' : line.channel === 'on_phone' ? (onScreen ? ', spoken on the screen of the video call' : inFrame ? `, spoken into the ${line.over === 'radio' ? 'radio' : 'phone'}` : line.over ? ` (voice over the ${line.over}, not seen)` : ' (voice on the phone, not seen)') : line.channel === 'on_video' ? (onScreen ? ', spoken inside the video on the screen' : isTape(spk) ? ' (a recording heard in the room, its speaker not seen, no lips in the room move to it)' : ' (recorded voice from the video, no lips in the room move to it)') : inFrame ? '' : ', off screen';
      put(S, 'dialogue', `${voices.length > 1 ? `${joinNames(voices.map((w) => callName(nameOf(w), w)))}, all together${tag}` : `${cap(nameOf(spk))}'s line${tag}`} (${noDot(norm(d.delivery))}): {${d.sentences.map((k) => line.sentences[k - 1]).join(' ')}}`, [`script beat ${d.beat} sentences ${d.sentences.join(',')}`, `shots[${i}].dialogue[${j}].delivery`], { join: '\n' });
    }
    // S2: a line heard over someone else's face; that face listens and does not mouth the words. No one in the scene
    // hears a voice-over: that face is only silent (it can be the thinker's own).
    {
      const said = (s.dialogue || []).map((d) => seg.lines.find((l) => l.beat === d.beat)).filter(Boolean);
      const spk = new Set(said.flatMap((l) => membersOf(l.speaker)));
      const unseen = said.filter((l) => !membersOf(l.speaker).some((w) => inCast(s, w)));
      const listeners = (s.cast || []).filter((c) => c.read === 'face' && !spk.has(c.who) && ![...spk].some((w) => TOGETHER.test(w)) && !NON_NAMED.test(c.who)).map((c) => c.who);
      const one = listeners.length === 1;
      if (unseen.length && listeners.length) put(S, 'acting', `${joinNames(listeners.map(callOf))} ${unseen.every((l) => l.channel === 'voiceover') ? `${one ? 'stays' : 'stay'} silent` : `${one ? 'listens' : 'listen'} without speaking`}, no lip-sync.`, [`shots[${i}].cast`, `shots[${i}].dialogue`]);
    }
    {
      // Lean camera line (2026-12-11): the spot is said in full the first time the clip uses it and as "same
      // spot as shot N" after; "looking at X" is left out when X is the shot's own subject (its framing names them),
      // keeping only up or down; "still", the default of almost every shot, is said once in the summary. Where the
      // camera stands is never dropped: the hand prompt that dropped it put people in the wrong places (S6).
      const move = STILL.test(noDot(s.camera || '')) ? '' : noDot(s.camera || '');
      if (!move) stillShots++;
      let spot = '';
      if (camParts) {
        // "behind Loretta" is another spot once she, or the person looked at, is another way round: the target is part of it.
        const spotKey = (s.cam.over || String(s.cam.from).startsWith('CHAR-')) ? `${camParts.where}|${[].concat(s.cam.toward).join()}|${x?.before?.people?.[s.cam.over || s.cam.from]?.facing ?? ''}` : camParts.where;
        // The spot is said each time the camera has moved to it, and what is behind the people whenever the plan knows it.
        // "Same spot as shot N" sent the model to look something up (112 times in one film, no shot it put right, 2026-12-18).
        const said = (t) => { const w = contentWords(t); const h = new Set(contentWords(s.framing || '')); return w.length > 0 && w.filter((v) => h.has(v)).length >= Math.ceil(w.length / 2); };
        const back = camParts.behind && !said(camParts.behind) ? `${camParts.behind} in the background` : '';
        // Said in every shot (Owner 2026-12-21): a shot with no camera line left the model to guess where it stands.
        spot = camParts.where; lastSpot = spotKey;
        // director/1: a close shot of an object names its subject in the framing; the plan's far target ("the driveway
        // facing the front steps") is not what is seen. A place is named without which way it faces.
        const own = camParts.toward.every((tw) => String(tw).startsWith('CHAR-') && wordIn(callOf(tw), s.framing)) || (s.shot_type === 'close' && !camParts.toward.some((tw) => String(tw).startsWith('CHAR-')));
        camParts.target = targetWords(camParts.target);
        // Frame sides the director wrote stand alone (L5 checks them on the ground plan); "behind X" already puts X in front.
        camParts.sides = camParts.sides.filter((t) => (/ at frame /.test(t) ? !/\bframe[- ](?:left|right)\b/i.test(s.framing) : t !== `${nameOf(s.cam.over)} in the foreground`));
        // A camera place named by the thing it looks at ("behind the phone rig", toward the rig) says it once: "behind the
        // phone rig, looking at the phone rig" reads as a lens turned on itself (the-perfect-couple EP12-S1-C, 2026-12-21).
        const named = camParts.target && norm(camParts.where).toLowerCase().includes(norm(camParts.target).toLowerCase().replace(/^(?:the|a|an) /, ''));
        const look = own || named ? (camParts.dir === 'at' || named ? '' : `looking ${camParts.dir.replace(/ at$/, '')}`) : `looking ${camParts.dir} ${camParts.target}`;
        // A camera place may name its own direction ("on the porch looking down the steps"); the shot's own direction wins.
        spot = [look ? spot.replace(/,?\s+looking\b[^,]*$/, '') : spot, look, back].filter(Boolean).join(', ');
      }
      // A screen insert (cam.insert: a flash of what a screen showed, a page, a photo) stands to the surface, not to the
      // room: square on it, close, filling the frame (the-perfect-couple EP11-S2-B shot 4 had no camera line, 2026-12-21).
      const ins = isInsertCam(s.cam) ? displays.get(s.cam.insert) : null;
      if (ins) spot = `close and square on ${noDot(ins.surface || 'the screen').replace(/^(?:A|An|The) /, (m) => m.toLowerCase())}, which fills the frame`;
      // A plan without cam keeps the Director's own camera words: a generic "square on the screen" there was said of
      // calendars, clocks and pallets, and against a written camera move (the-million-dollar-junk regression, 2026-12-21).
      const body = [move, spot, ...(camParts?.sides?.length ? [camParts.sides.join(', ')] : [])].filter(Boolean).join('; ');
      if (body) put(S, 'camera', `Camera: ${body}.`, [`shots[${i}].camera`, ...(camParts ? [`shots[${i}].cam`, `spec:${loc.id} ground`] : ins ? [`shots[${i}].cam.insert`, `contract.displays ${ins.id}`] : [])], { join: '\n' });
    }
  });

  if (stillShots) { const sm = ir.sections.find((x) => x.key === 'summary')?.sentences[0]; if (sm) { sm.text += ' The camera is still unless a shot says it moves.'; sm.trace.push('shots[].camera (still)'); } }

  // 6. Throughout: light, stateless scenery (contract.fixed), who speaks; 7. audio tail.
  // Who speaks aloud, and the voices that are heard with no one speaking them: said together, or the first rules out the second.
  const speakers = [...new Set(seg.lines.filter((l) => l.channel !== 'voiceover' && l.channel !== 'on_video' && !(l.channel === 'on_phone' && farVoices.includes(l.speaker))).flatMap((l) => membersOf(l.speaker)))];
  const unspoken = [audio.vo ? 'the voice-over' : '', ...[...new Set(farVoices.map(overOf))].map((d) => `${joinNames(farVoices.filter((w) => overOf(w) === d).map((w) => nameOf(w)))} ${d === 'phone' ? 'on' : 'over'} the ${d}`), videoVoices.some((w) => !isTape(w)) ? `${joinNames(videoVoices.filter((w) => !isTape(w)).map((w) => nameOf(w)))} in the video` : '', videoVoices.some(isTape) ? joinNames(videoVoices.filter(isTape).map((w) => nameOf(w))) : ''].filter(Boolean);
  const aloud = speakers.length ? `only ${joinNames(speakers.map((s) => nameOf(s)))} speak${speakers.length === 1 ? 's' : ''}` : '';
  const who = unspoken.length ? `${aloud ? `${aloud} aloud` : 'no one speaks aloud'}; ${unspoken.join(' and ')} ${unspoken.length > 1 || farVoices.length > 1 || videoVoices.length > 1 ? 'are' : 'is'} heard as scripted` : aloud;
  // A screen, page or photo of this segment shows only what a shot prints (the location board may show other content).
  const dspRest = displays.size ? 'screens, pages and photos show only what a shot says they show' : '';
  // A light that depends on a source whose state changes inside this segment is never stated for the whole segment.
  const steadyLight = (contract.location?.light_by_state || []).filter((l) => Object.entries(l?.when || {}).every(([pid, v]) => slice.start?.props?.[pid]?.state === v && slice.end?.props?.[pid]?.state === v && !(slice.events || []).some((e) => e.kind === 'prop' && e.who === pid))).map((l) => l.text);
  // G5 repair (Owner 2026-12-02): a montage in more than one location states light and ambience per place, never one
  // place's light and sound for the whole clip.
  const usedPlaces = Array.isArray(contract.places) ? contract.places.filter((pl) => shots.some((s) => s.place === pl.id)) : [];
  // Another time is another place for light and scenery even on the same location id: the scene's light and its fixed
  // scenery hold only for now.
  const otherTime = usedPlaces.some((pl) => pl.when);
  // A clip that plays wholly in a second place of the scene (the hall after the kitchen) has that place's light too.
  const perPlace = new Set(usedPlaces.map((pl) => pl.location)).size > 1 || otherTime || (usedPlaces.length > 0 && usedPlaces.every((pl) => pl.location !== contract.location?.id));
  // The light of a place with none of its own: the scene's in the scene's location, elsewhere that of the board state this clip uses (night, not the base board's day).
  const lightOf = (id) => { if (id === contract.location?.id) return contract.location.light || ''; const L = (spec?.locations || []).find((l) => l.id === id); const key = binding(id)?.state?.key; return (key && (L?.states || []).find((q) => q.key === key)?.light) || L?.light || ''; };
  const placeLabel = (pl) => { const L = (spec?.locations || []).find((l) => l.id === pl.location); return placeWords(pl.desc || (otherTime && !pl.when ? `the ${String(L?.name || L?.place || '').replace(/^(a|an|the) /i, '')}` : '') || pl.id); };
  // A place in another time states only its own light: never the present location's (a memory is not lit by today's sun).
  // Two contract places can be one place to the eye (the shop before and after a flash): each light and label is said once.
  const once = (xs) => [...new Set(xs)]; const lower = (x) => x.charAt(0).toLowerCase() + x.slice(1);
  const lightParts = perPlace ? once(usedPlaces.map((pl) => [pl, noDot(pl.light || (pl.when ? (allThen ? contract.location.light || '' : '') : lightOf(pl.location)))]).filter(([pl, l]) => l || !pl.when).map(([pl, l]) => `at ${placeLabel(pl)}, ${lower(l)}`)) : null;
  const placeLight = lightParts?.length ? `Light: ${lightParts.join('; ')}` : null;
  const fixedNow = (Array.isArray(contract.fixed) ? contract.fixed.filter((x) => typeof x === 'string') : []).map((x) => noDot(x));
  const nowPlaces = usedPlaces.filter((pl) => !pl.when);
  const fixedLine = otherTime && fixedNow.length ? (nowPlaces.length ? `in the present only (${once(nowPlaces.map((pl) => placeLabel(pl))).join(', ')}): ${fixedNow.map(lower).join('; ')}` : null) : null;
  const thr = [placeLight || (perPlace ? null : contract.location.light), ...steadyLight, ...(otherTime ? (fixedLine ? [fixedLine] : []) : fixedNow), dspRest, who].filter(Boolean).map((v) => v.replace(/\.$/, ''));
  // A law of nature of this film's own (references.json `world`): said in every clip that plays where it holds.
  const laws = worldLaws(spec, perPlace ? usedPlaces.map((pl) => pl.location) : [contract.location.id]);
  let throughout = `Throughout: ${thr.join('; ')}.${laws.length ? ` In this place, instead of ordinary physics: ${laws.join('; ')}.` : ''}`;
  if (perPlace && usedPlaces.every((pl) => pl.ambience?.length)) throughout += ` Ambience: ${once(usedPlaces.map((pl) => `at ${placeLabel(pl)} <${pl.ambience.join(', ')}>`)).join('; ')}.`;
  else if (plan.audio?.ambience?.length) throughout += ` Ambience: <${plan.audio.ambience.join(', ')}>.`;
  if (film.texture_line) throughout += ` ${film.texture_line}`;
  put(sec('throughout'), 'throughout', throughout, ['contract.location.light', 'contract.fixed', ...(dspRest ? ['contract.displays'] : []), 'non-speakers from shots.cast vs lines', 'shots.audio.ambience', 'film.texture_line']);

  for (const s of ir.sections) { for (const x of s.sentences) x.trace = [...new Set(x.trace)]; s.text = s.sentences.map((x, k) => (k ? x.join : '') + x.text).join(''); }
  const text = ir.sections.map((s) => s.text).join('\n\n') + '\n';
  ir.chars = text.length;
  ir.words = text.split(/\s+/).filter(Boolean).length;
  ir.fixed_chars = ir.sections.filter((s) => !s.key.startsWith('shot')).reduce((a, s) => a + s.text.length, 0);
  ir.continuity_chars = ir.sections.flatMap((s) => s.sentences).filter((x) => CONTINUITY_KINDS.includes(x.kind)).reduce((a, x) => a + x.text.length, 0);
  // V1 (Đ7, a measure, not a rule): how much each shot asks per second, and the room left after the last line.
  return { ir, text };
}

// B10 (reconciliation §3.1): a code check of the compiler's own IR. It finds (1) a sentence with no kind or an
// unknown kind, (2) a continuity sentence with no trace to an event, the ledger, a binding, the Resolver, a
// decision or the spec, (3) two state sentences that say different things about one person or object at one
// time, (4) a state sentence that disagrees with the ledger at its time, (5) a covered attribute printed as
// visible outside the board's own phrase. Without `slice` / `expected` / `spec` only (1)–(3) run.
export function checkIR(ir, { slice = null, expected = null, spec = null } = {}) {
  const E = [];
  const where = (s, k) => `segments/${ir.segment}/prompt.ir.json ${s.key}[${k}]`;
  for (const g of ir.look_gaps || []) E.push(issue('B11', `references/references.json characters ${g.who} looks[${g.look}].phrase`, `${ir.segment} shows ${g.who} change to look "${g.look}" (${g.attrs.join(', ')}) while the clip binds another look of ${g.who}: that image is not attached, so the prompt needs the look in words. Give looks[${g.look}].phrase (what the look shows: garments, colours, hair), as for any other look.`));
  const seen = new Map();
  const snapsAt = (at) => {
    if (!slice?.start) return null;
    if (at === 'start') return [slice.start];
    const [kind, n] = String(at).split(':'); const sh = expected?.shots?.[Number(n) - 1];
    if (!sh) return null;
    return kind === 'after' ? [sh.after] : [sh.before, sh.after];
  };
  const valueIn = (snap, a) => {
    if (String(a.who).startsWith('PROP-')) { const p = snap.props?.[a.who]; return p ? (a.attr === 'holder' ? p.holder : a.attr === 'at' ? p.at ?? null : a.attr === 'carry' ? p.carry ?? null : p.state ?? null) : undefined; }
    const p = snap.people?.[a.who]; if (!p) return undefined;
    if (a.attr === 'presence') return p.presence;
    if (a.attr.startsWith('appearance.')) return p.appearance?.[a.attr.slice(11)] ?? null;
    return p[a.attr] ?? null;
  };
  for (const s of ir.sections || []) (s.sentences || []).forEach((x, k) => {
    const said = String(x.text).slice(0, 70);
    if (!IR_KINDS.includes(x.kind)) E.push(issue('B10', where(s, k), `sentence "${said}" has ${x.kind ? `unknown kind "${x.kind}"` : 'no kind'}`));
    if (CONTINUITY_KINDS.includes(x.kind) && !(Array.isArray(x.trace) && x.trace.some((t) => TRACE_RE.test(String(t))))) E.push(issue('B10', where(s, k), `${x.kind} sentence "${said}" has no trace to an event, the ledger, a binding, the Resolver, a decision or the spec`));
    for (const a of x.asserts || []) {
      const key = `${a.who}|${a.attr}|${a.at}`; const prev = seen.get(key);
      if (prev && prev.value !== a.value) E.push(issue('B10', where(s, k), `two states for ${a.who} ${a.attr} at ${a.at}: "${prev.value}" (${prev.where}) and "${a.value}"`));
      else if (!prev) seen.set(key, { value: a.value, where: where(s, k) });
      const snaps = snapsAt(a.at);
      if (!snaps) continue;
      const vals = snaps.map((q) => valueIn(q, a)).filter((v) => v !== undefined);
      if (vals.length && !vals.includes(a.value)) E.push(issue('B10', where(s, k), `"${said}" says ${a.who} ${a.attr} = ${a.value} at ${a.at}; the ledger has ${[...new Set(vals)].join(' / ')}`));
      if (spec && x.kind !== 'binding_state' && a.attr.startsWith('appearance.') && coveredAttrs(spec, a.who, snaps[snaps.length - 1].people?.[a.who]?.appearance).has(a.attr.slice(11))) E.push(issue('B10', where(s, k), `${a.who} ${a.attr.slice(11)} is covered at ${a.at} (occludes) but is printed as visible`));
    }
  });
  return E;
}

export function traceMarkdownV11(ir) {
  const out = [`# Trace ${ir.segment} (prompt-ir/2)`, '', `${ir.chars} characters, ${ir.words} words; fixed part ${ir.fixed_chars}; continuity sentences ${ir.continuity_chars} (${ir.chars ? ((ir.continuity_chars / ir.chars) * 100).toFixed(1) : 0} %).`, '',
    '| Slot | Image | Entity | Kind | Class | Layout | Bindings |', '| --- | --- | --- | --- | --- | --- | --- |',
    ...ir.bindings.map((b) => `| ${b.slot} | ${b.image_id ?? '(board needed)'} | ${b.entity} | ${b.kind} | ${b.class} | ${b.layout ?? ''} | ${b.bindings.join(', ')} |`), ''];
  if (ir.resolution.converted_to_text.length) out.push(`Converted to text: ${ir.resolution.converted_to_text.map((c) => `${c.id} (${c.reason})`).join('; ')}.`);
  if (ir.resolution.dropped.length) out.push(`Dropped: ${ir.resolution.dropped.map((d) => `${d.id} (${d.reason})`).join('; ')}.`);
  if (ir.resolution.covered.length) out.push(`Carried by a board (no slot): ${ir.resolution.covered.map((c) => `${c.id} in ${c.by}`).join('; ')}.`);
  out.push('');
  for (const s of ir.sections) {
    out.push(`## ${s.key}`, '');
    for (const x of s.sentences) out.push(`- \`${x.kind}\` ${x.text.replace(/\n/g, ' ')}`, `  ← ${(x.trace || []).join(' · ')}${x.asserts ? ` · asserts ${x.asserts.map((a) => `${a.who}.${a.attr}=${a.value}@${a.at}`).join(', ')}` : ''}`);
    out.push('');
  }
  return out.join('\n');
}
