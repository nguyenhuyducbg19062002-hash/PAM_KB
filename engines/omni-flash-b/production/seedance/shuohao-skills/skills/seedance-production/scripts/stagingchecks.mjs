// Staging checks (pin input.stagingChecks, source/staging-checks.json; Script Studio 2026-12-04, film IDEA_03_12_01, 58 clips reviewed).
// Plan words that the reviewed renders turned into a second person, a person who should not be there or a readable screen. Each check reads one cut
// (or two cuts in a row) of the plan and says what to write instead; the authors fix it at PLANS like every other gate.
//
//   ots-face        a person seen only from behind (performance partial: true) is given a facial reaction: the model turns them to the lens (005, 010, 012)
//   kin-off-frame   a shot of one person names an absent relative by kinship ("his father", "the couple"): the model brings that person in (058, 063)
//   screen-words    a phone or screen is described by its app, its steps or its text: the model draws a sharp, garbled interface (016, 017, 019, 055)
//   short-travel    a cut under 3 s carries a walk across the room: the start and the end are drawn as two people (039)
//   twin-cuts       two cuts in a row from the same set-up at the same size: the model merges them and an off-frame person comes back (050, 051, 052)
//
// An input without input.stagingChecks is gated exactly as before.

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
export const stagingChecksOn = (input) => Number(input?.stagingChecks) >= 1;

const FACE_WORDS = /\b(?:smil\w*|grin\w*|frown\w*|eyes?|eyebrows?|brows?|lips?|mouth|face|laugh\w*|smirk\w*|sneer\w*|tears?|cries|crying|scowl\w*|wink\w*|glare\w*|blink\w*)\b/i;
const KIN_WORDS = /\b(?:his|her|their) (?:father|mother|mom|mum|dad|son|daughter|brother|sister|husband|wife|parents|children|kids|grandmother|grandfather)\b(?!['’]s)|\bthe couple\b|\bthe two (?:of them|across|at|on|by)\b/i;
const SCREEN_WORDS = /\b(?:banking app|(?:the|an?) app\b|app (?:open|screen)|opens the app|taps in|types (?:in|out)|enters (?:the|an?) (?:amount|number|pin|code|password)|the screen (?:shows|reads|displays)|notification (?:card|banner)|message preview|text on the screen|(?:words|numbers|digits) on the screen)\b/i;
const TRAVEL = /\b(?:cross(?:es|ing)? (?:the )?(?:room|floor|hall|kitchen|yard|street|aisle|lobby)|walks? (?:across|over to|the length of)|strides? (?:across|over|to)|hurries (?:across|over|to)|gets? up\b[^.;]{0,40}\band (?:crosses|walks|goes))\b/i;

const LONG_WALK = /\b(?:cross(?:es|ing) (?:to|toward|towards|over|the)|walks? (?:across|over|to|down|up|away|out|round|toward|towards|the length)|strides? (?:across|over|to|toward|towards|straight)|hurries (?:across|over|to|along|down|up|toward|towards)|runs? (?:across|to|toward|towards|down|up|over)|rushes (?:to|toward|towards|across|into|over)|races (?:to|toward|towards|across)|sets? off|storms? (?:off|out|away|across))\b/i;
/** GATED kinds (IDEA01: 8 screen, 6 travel, 0 twin hits in 1190 cuts). ots-face (367 hits) and kin-off-frame (131) would send half the plans back: they are
 * PLANS rules (STAGING_RULES) and the compiler's partial line instead, and stagingIssues(seg, ADVICE) lists them for a report. */
export const GATED = ['screen-words', 'short-travel', 'twin-cuts'];
export const ADVICE = ['ots-face', 'kin-off-frame', 'crowded-cut'];
/** Problems of one segment of the plan, as "SEG#N: …" messages, of the given kinds (default: the gated ones). */
export function stagingIssues(seg, kinds = GATED) {
  const all = [];
  const out = { push: (kind, msg) => { if (kinds.includes(kind)) all.push(msg); } };
  const cuts = seg?.cuts ?? [];
  const id = seg?.id ?? seg?.seedId ?? '?';
  cuts.forEach((cut, i) => {
    const cid = `${id}#${i + 1}`;
    for (const e of cut?.performance ?? []) {
      if (e?.partial !== true) continue;
      const said = [e.reaction, e.response, e.shift].map(clean).join(' ');
      const m = said.match(FACE_WORDS);
      if (m) out.push('ots-face', `${cid}: ${e.who} is seen only from behind (partial) but the performance gives the face ("${m[0]}"): the model turns them to the lens. Give a body reaction (shoulders, head angle, hands), or film them in their own shot`);
    }
    const listed = [...new Set(cut?.characters ?? [])];
    if (listed.length === 1) {
      const words = [cut?.action, ...(cut?.performance ?? []).flatMap((e) => [e?.stimulus, e?.reaction, e?.shift, e?.response])].map(clean).join(' ');
      const m = words.match(KIN_WORDS);
      if (m) out.push('kin-off-frame', `${cid}: a shot of one person names someone who is not in it ("${m[0]}"): the model brings that person in. Say where the look goes ("toward the sofa", "toward the head of the table") instead`);
    }
    const shown = [cut?.composition, cut?.action, cut?.focus].map(clean).join(' ');
    const sm = shown.match(SCREEN_WORDS);
    if (sm) out.push('screen-words', `${cid}: a screen is described by its app, its steps or its text ("${sm[0]}"): the model draws a sharp, garbled interface. Say only light ("a pale blue glow on her thumb", "the screen turned away, soft and out of focus"); the editor adds the text`);
    const secs = Number(cut?.seconds) || 0;
    // a walk is a person's (moversOf): "her eyes cross the floor to her husband" is not one (IDEA01 051); and every long walk counts, not only the listed phrases
    // (038, 053, 151, 153, 267, 269, 274 passed with a whole room crossed in 1.3-2.5 s)
    // a walk out of the picture shows only its start ("walks away", "storms off", "out of the frame"): one person, no second end to draw
    const exits = /\bwalks? (?:away|out)\b|\bstorms? (?:off|away|out)\b|\bout of (?:the )?(?:frame|shot)\b|\bpast the camera\b|\bleaves? the frame\b/i.test(clean(cut?.action));
    const tm = moversOf(cut?.action).length ? (clean(cut?.action).match(TRAVEL) ?? (exits ? null : clean(cut?.action).match(LONG_WALK))) : null;
    if (secs > 0 && secs < 3 && tm) out.push('short-travel', `${cid}: ${secs}s is too short for "${tm[0]}": the start and the end of the walk are drawn as two people. Start the person where the walk ends, or give the walk a cut of 3 s or more`);
    // crowded-cut (advice; IDEA01 audit: 144 cuts of 2.5 s carried five or more actions, and the model dropped or merged them): a cut under 3 s holds one or two moves
    const joints = (clean(cut?.action).match(/,| and |;| then /g) ?? []).length;
    if (secs > 0 && secs < 3 && joints >= 5) out.push('crowded-cut', `${cid}: ${secs}s carries ${joints + 1} actions: the model drops or merges them. Keep one or two moves in a short cut; move the rest to a longer cut or to the cut before`);
    const prev = cuts[i - 1];
    const who = (c) => [...new Set(c?.characters ?? [])].sort().join('|'); // the same people from the same camera is one shot going on (selftest E01-12); a different cast is the merge
    if (prev && cut?.setup && cut.setup !== 'new' && cut.setup === prev.setup && clean(cut.size) === clean(prev.size) && clean(cut.lens) === clean(prev.lens) && who(cut) !== who(prev))
      out.push('twin-cuts', `${cid}: the same set-up (${cut.setup}), size and lens as the cut before: the model merges the two shots and an off-frame person comes back. Change the size or the set-up, or join the two cuts`);
  });
  return all;
}

/** the words added to the performance line of a person seen only from behind (compiler, pin stagingChecks): IDEA01 005, 010, 012 */
export const PARTIAL_PERFORMANCE = 'seen only from behind: this shows in the shoulders, the back of the head and the hands; the face stays turned away from the lens';
/**
 * true when the cut really shows person `who` from behind: the foreground shoulder of an over-the-shoulder shot, or a clause about them that says back / shoulder /
 * back of the head, and none that turns them to the lens. IDEA01 audit 255-274: "partial" also means a profile, a blur or a hand, and the line above was added to
 * people the same cut placed "facing the camera" (257, 261, 262), so the model got two opposite orders about one face.
 */
export function seenFromBehind(cut, who, owners = []) {
  const id = String(who ?? '').replace(/^@/, '');
  if (owners.map((x) => String(x).replace(/^@/, '')).includes(id)) return true;
  const tag = new RegExp(`@${id.replace(/[-]/g, '\\-')}(?![A-Z0-9-])`);
  const clauses = [cut?.cameraPosition, cut?.composition].map(clean).join('; ').split(/;\s*|\.\s+/).filter((c) => tag.test(c));
  if (clauses.some((c) => /\bfacing (?:the )?(?:camera|lens)\b|\bfaces (?:the )?(?:camera|lens)\b|\btoward the lens\b|\bin profile\b/i.test(c))) return false;
  return clauses.some((c) => /\bback of (?:the|his|her|their) head\b|\bback to (?:the )?(?:camera|lens)\b|\bwith (?:his|her|their) back\b|\bfrom behind\b|\bover-the-shoulder\b|\bshoulder\b/i.test(c));
}

export const STAGING_RULES = [
  'A person seen only from behind (a shoulder, the back of a head) gets a body reaction only: shoulders, head angle, hands. Their face reaction belongs to their own shot.',
  "In a shot of one person, an absent person is named by place, never by kinship: \"looks toward the sofa\", not \"looks at his father\".",
  'A phone or a screen is light only: "a pale blue glow on her thumb", "the screen turned away, soft and out of focus". Never name the app, the steps or the text; the editor adds them.',
  'A walk across a room needs a cut of 3 s or more; in a shorter cut the person starts where the walk ends.',
  'Two cuts in a row never come from the same set-up at the same size: change the size or the set-up, or join them.',
  'When one person goes to another (to catch, hold up or hug them), the mover is the subject of the move ("Grace hurries from the cabinet to Frank"), the composition opens with them apart and the other stays put; nobody else’s lines use the move verbs.',
];

/*
 * Who moves (pin stagingChecks; Script Studio 2026-12-04, film IDEA_03_12_01, segments 037, 038, 047: "Grace hurries over to catch Frank" was drawn as Frank walking
 * in, then a cut to Grace). The cut said what Grace does, but nothing said that Frank, Chloe and Dylan stay put, and the other people's lines carried the same verbs
 * ("her mother rushing to him"); the model gave the walk to whoever the shot looked at. moversOf finds the people an action sends across the floor, and the
 * delivered prompt says it once after the Action line: only they move, everyone else listed in the shot keeps their spot.
 */
const MOVE_VERB = /\b(?:runs?|running|ran|rush(?:es|ing)?|hurr(?:y|ies|ying|ied)|dash(?:es|ing)?|darts?|darting|lunges?|lunging|races?|racing|sprints?|sprinting|charges?|charging|strides?|striding|walks?|walking|cross(?:es|ing)|steps? (?:over|forward|across|in|inside|toward|towards|up to|out)|stepping (?:over|forward|across|in|toward|towards|up to|out)|comes? (?:over|in|inside|toward|towards|up to|running|hurrying)|coming (?:over|in|toward|towards|up to)|goes (?:over|to|toward|towards)|heads? (?:over|to|toward|towards|for)|approach(?:es|ing)|sets? off|bursts? in|bursts? into (?:the|a) (?:room|house|kitchen|hall|hallway|office|bedroom|yard|porch)|stumbles? (?:over|toward|towards|forward|across)|follows?|following|falls? in (?:behind|beside|step)|storms? (?:off|out|away|in|across)|stalks? (?:off|out|away)|marches|marching|walks? off|paces?|pacing|takes? (?:a|one|two|three|a few|several) (?:quick |small |slow |short |long |hesitant )?steps?)\b/gi;
// "runs her eyes down", "runs a hand through", "tears run", "the line runs on", "words rush out", "walks a stuffed animal along the rim": not a walk
const NOT_A_WALK = /^(?:runs?|running|ran) (?:(?:her|his|their|a|one) (?:eyes?|hand|hands|finger|fingers|thumb|gaze|tongue)|through (?:her|his|their) (?:mind|head)|down (?:her|his|their) (?:cheeks?|face))|^rush(?:es|ing)? out\b|^walks? (?:a|an) (?!few|couple|short|little|step|pace)|^follows? (?:her|his|their|the) (?:gaze|eyes?|look|finger)|^follow(?:s|ing)?\b[^,;.]{0,30}\bwith (?:his|her|their) (?:eyes|gaze|look)|^com(?:es?|ing) (?:upright|up\b(?! to)|to (?:a stop|rest|life))|^mov(?:es?|ing) (?:her|his|their|a|one) (?:hand|hands|head|eyes|arm|lips|mouth|thumb|fingers?)|^go(?:es|ing) (?:still|quiet|pale|red|white|rigid|silent|stiff|slack|cold)\b/i;
// any word that puts a person on their feet and away from their spot: a person the line would call still but whom the action moves drops the whole line
const ANY_MOTION = /^(?:walks?|walking|runs?|running|steps?|stepping|comes?|coming|goes|going|moves?|moving|storms?|leaves|leaving|enters?|entering|exits?|crosses|crossing|joins?|trails?|trailing|backs? (?:away|off|up)|retreats?|approach(?:es|ing)|follows?|following|hurr(?:y|ies|ying)|rush(?:es|ing)|heads?|heading|strides?|stalks?|marches|wanders?|paces?|pacing|takes? (?:a|one|two|a few) (?:\w+ )?steps?|gets? up and|darts?|lunges?|disappears? (?:into|through|down|round)|meets?|bursts? in)\b/i;
// the verb's subject: a person named right before it (not "@CHAR-X's eyes dart"), a pronoun, or a joint of a list of actions
const SUBJECT_BEFORE = /(?:^|[\s,;])(?:@CHAR-[A-Z0-9-]+|she|he|they|and|then|now|quickly|suddenly|at once|already|immediately|forward|straight|both|together|also|soon|instinct)\s*,?\s*$/i;
const possessive = (before, t) => /^['’]s\b/.test(before.slice(t.index + t[0].length));
const PREPOSITION = /\b(?:in|into|on|onto|to|toward|towards|at|from|of|with|beside|behind|under|over|past|for|by|near|around|across|after|than|like|between|about|against)\s*$/i;

/** The ids of the people the action of one cut sends walking or running. genderOf(id) -> 'woman' | 'man' | … picks the person a she / he points at. */
export function moversOf(action, genderOf = () => '') {
  return moverHits(action, genderOf).movers;
}

/**
 * true when every word of motion in the action belongs to a walk moversOf gave to a person: the people it does not move are then still for certain
 * ("@CHAR-GRACE hurries two quick steps … under her husband's arm, taking his weight as he comes upright, while @CHAR-CHLOE keeps her arms folded": Frank is never
 * named, yet nothing moves him). One unexplained word ("her eyes following her son", "his back disappears into the hall") and nothing is promised.
 */
export function onlyMoversMove(action, genderOf = () => '') {
  const text = clean(action);
  const { spans } = moverHits(action, genderOf);
  for (const w of text.matchAll(/\S+/g)) {
    const rest = text.slice(w.index);
    if (ANY_MOTION.test(rest) && !NOT_A_WALK.test(rest) && !spans.some(([a, b]) => w.index >= a && w.index < b)) return false;
  }
  return true;
}

function moverHits(action, genderOf) {
  const text = clean(action);
  const movers = new Set();
  const spans = []; // the walk phrase of each attributed verb, up to the next comma or clause end ("hurries two quick steps across the corner")
  let cursor = 0;
  for (const clause of text.split(/(?<=[.;])\s+|;\s*/)) {
    const base = text.indexOf(clause, cursor);
    cursor = base + clause.length;
    for (const m of clause.matchAll(MOVE_VERB)) {
      const at = m.index;
      const mark = () => { const end = clause.slice(at).search(/[,;]/); spans.push([base + at, base + (end < 0 ? clause.length : at + end)]); };
      if (NOT_A_WALK.test(clause.slice(at))) continue;
      const before = clause.slice(0, at);
      // "… with @CHAR-DYLAN following close beside": the person of the -ing walks
      const withWho = /ing$/i.test(m[0].split(' ')[0]) ? before.match(/\bwith (@CHAR-[A-Z0-9-]+)\s+$/) : null;
      if (withWho) { movers.add(withWho[1].slice(1)); mark(); continue; }
      if (!SUBJECT_BEFORE.test(before)) continue;
      // the people named before the verb who are not the object of a preposition ("in @CHAR-FRANK's hand"), nearest last
      const tags = [...before.matchAll(/@CHAR-[A-Z0-9-]+/g)].filter((t) => !PREPOSITION.test(before.slice(0, t.index)) && !/\b(?:at|to|toward|towards)\s+$/i.test(before.slice(Math.max(0, t.index - 12), t.index)));
      if (!tags.length) continue;
      const pron = before.match(/\b(she|he)\s*$/i)?.[1]?.toLowerCase();
      const female = (id) => /woman|girl|female/i.test(String(genderOf(id) ?? ''));
      const male = (id) => /\b(?:man|boy|male)\b/i.test(String(genderOf(id) ?? '')) && !female(id);
      // a possessive ("catches @CHAR-DYLAN's eyes, then steps over") is not the one who walks, unless only a she / he can point at it ("@CHAR-GRACE's eyes go wide … and she lunges")
      const plain = tags.filter((t) => !possessive(before, t));
      const pool = plain.length ? plain : pron ? tags : [];
      if (!pool.length) continue;
      let pick = pool.at(-1);
      if (pron) {
        // "Grace looks at @CHAR-DYLAN … while he paces": a she / he is the nearest person of that gender, even one named after a preposition; none → not sure, no mover
        const fits = (t) => (pron === 'she' ? female : male)(t[0].slice(1));
        pick = [...pool].reverse().find(fits) ?? [...before.matchAll(/@CHAR-[A-Z0-9-]+/g)].reverse().find(fits);
        if (!pick) continue;
      }
      movers.add(pick[0].slice(1));
      mark();
      // "@CHAR-A and @CHAR-B rush in": both
      const pair = before.slice(0, pick.index).match(/(@CHAR-[A-Z0-9-]+)\s+and\s+$/);
      if (pair) movers.add(pair[1].slice(1));
    }
  }
  return { movers: [...movers], spans };
}

/** true when the action may move person `id` (named, then within four words a word of motion): such a person is never called still (IDEA01 074, 261) */
export function mayMove(action, id) {
  const text = clean(action);
  for (const m of text.matchAll(new RegExp(`@${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Z0-9-])(?!['’]s)`, 'g'))) {
    const words = text.slice(m.index + m[0].length).split(/[,;.]/)[0].trim().split(/\s+/);
    for (let k = 0; k < Math.min(5, words.length); k += 1) {
      const rest = words.slice(k).join(' ');
      if (ANY_MOTION.test(rest) && !NOT_A_WALK.test(rest)) return true;
    }
  }
  return false;
}

/*
 * Declared travel (pin input.whoMoves, source/who-moves.json; Script Studio 2026-12-04 after IDEA01 037, 038, 047). Reading the verbs of an action is a guess;
 * on a pinned film the plan author SAYS who travels in each cut, and the prompt prints exactly that, from one cut to the next:
 *
 *   travel: [{ who: 'CHAR-GRACE', to: 'CHAR-FRANK' | 'the front door', arrives: true | false }]     travel: [] = nobody walks or runs in this cut
 *
 *   - a cut whose action reads as a walk or a run (moversOf), or that shows a person still on the way from the cut before, must carry `travel`;
 *   - who: a person listed in the cut's characters, once; to: a person of the cut's segment (CHAR id) or a place in words; arrives: a boolean;
 *   - arrives: false leaves the person on the way: the next cut that shows them lists them again in travel (the walk goes on, never restarts or reverses);
 *     nobody is still on the way when the segment ends (the held composition holds no walk).
 * The compiler then adds after the Action line: "Who moves: only Grace moves in this shot: Grace goes to Frank and reaches Frank before the shot ends;
 * Frank, Chloe and Dylan stay on their own spots …", and in the cut after a walk, "nobody walks or runs in this shot" when travel is [].
 */
export const whoMovesOn = (input) => Number(input?.whoMoves) >= 1;
const TRAVEL_KEYS = ['who', 'to', 'arrives'];
const charId = (s) => String(s ?? '').trim().replace(/^@/, '');

/** gate messages "SEG#N: …" for the travel of one segment (pinned films only) */
export function travelIssues(seg, genderOf = () => '') {
  const out = [];
  const cuts = seg?.cuts ?? [];
  const id = seg?.id ?? seg?.seedId ?? '?';
  const segPeople = new Set(cuts.flatMap((c) => c?.characters ?? []));
  let onWay = new Set();
  cuts.forEach((cut, i) => {
    const cid = `${id}#${i + 1}`;
    const listed = new Set(cut?.characters ?? []);
    const t = cut?.travel;
    const pending = [...onWay].filter((w) => listed.has(w));
    if (t === undefined) {
      const seen = moversOf(cut?.action, genderOf).filter((w) => listed.has(w));
      if (seen.length || pending.length) {
        const why = seen.length ? `the action moves @${seen.join(', @')}` : `@${pending.join(', @')} ${pending.length > 1 ? 'are' : 'is'} still on the way from the cut before`;
        out.push(`${cid}: ${why}: say who travels in this cut with travel: [{ who: 'CHAR-X', to: 'CHAR-Y' or a place in words, arrives: true | false }] (travel: [] when nobody walks or runs). The prompt then says who moves and who stays. Without it the model gives the walk to the person the shot looks at (IDEA01 047)`);
      }
      return;
    }
    if (!Array.isArray(t)) { out.push(`${cid}: travel must be a list: [{ who, to, arrives }] or []`); return; }
    const whos = new Set();
    t.forEach((e, k) => {
      const w = `${cid} travel[${k + 1}]`;
      for (const key of Object.keys(e ?? {})) if (!TRAVEL_KEYS.includes(key)) out.push(`${w}: unknown field "${key}" (travel: who, to, arrives)`);
      const who = charId(e?.who);
      if (!/^CHAR-/.test(who) || !listed.has(who)) out.push(`${w}: who must be a person listed in this cut's characters (got ${JSON.stringify(e?.who ?? null)})`);
      if (whos.has(who)) out.push(`${w}: @${who} is listed twice`);
      whos.add(who);
      const to = String(e?.to ?? '').trim();
      if (!to) out.push(`${w}: to is missing: the person (CHAR id) or the place in words they go to`);
      else if (/^@?CHAR-/.test(to) && (!segPeople.has(charId(to)) || charId(to) === who)) out.push(`${w}: to ${to} must be another person of this segment`);
      if (typeof e?.arrives !== 'boolean') out.push(`${w}: arrives must be true (they reach it in this cut) or false (still on the way when the cut ends)`);
    });
    for (const p of pending) if (!whos.has(p)) out.push(`${cid}: @${p} is still on the way at the end of the cut before (arrives: false): list them in this cut's travel and say whether they arrive. A walk does not stop or restart between two shots`);
    const next = new Set(onWay);
    for (const e of t) { const who = charId(e?.who); if (e?.arrives === false) next.add(who); else next.delete(who); }
    onWay = next;
  });
  if (cuts.length && onWay.size) out.push(`${id}#${cuts.length}: @${[...onWay].join(', @')} ${onWay.size > 1 ? 'are' : 'is'} still on the way when the segment ends: the held composition holds no walk. Set arrives: true in the last cut where they travel`);
  return out;
}

/** the "Who moves: …" line of every cut of a segment, from the declared travel only (tags in canonical form; tagOf maps a CHAR id to its reference tag) */
export function travelLines(seg, tagOf = (w) => `@${w}`) {
  const cuts = seg?.cuts ?? [];
  let onWay = new Set();
  let before = false; // the cut before had someone travel
  const list = (ids) => (ids.length < 2 ? tagOf(ids[0]) : `${ids.slice(0, -1).map(tagOf).join(', ')} and ${tagOf(ids.at(-1))}`);
  const stayText = (still) => (still.length ? `${list(still)} ${still.length > 1 ? 'stay on their own spots and do' : 'stays on that spot and does'} not walk, run or come toward anyone (turning, rising or sitting in place is allowed)` : '');
  return cuts.map((cut) => {
    const t = Array.isArray(cut?.travel) ? cut.travel : null;
    const listed = [...new Set(cut?.characters ?? [])];
    let line = '';
    if (t && t.length) {
      const movers = t.map((e) => charId(e?.who));
      const still = listed.filter((w) => !movers.includes(w));
      const goes = t.map((e) => {
        const who = charId(e?.who);
        const to = String(e?.to ?? '').trim();
        // a place given as an id of the space ("FRONT-DOOR", "NIGHTSTAND-SIDE") is printed in words: PAM test the-recipe-box 006, 010 (2026-12-08) delivered
        // "Rosa goes to FRONT-DOOR and reaches FRONT-DOOR", a code the video model cannot read
        const dest = /^@?CHAR-/.test(to) ? tagOf(charId(to)) : /^[A-Z0-9]+(?:-[A-Z0-9]+)+$/.test(to) ? `the ${to.toLowerCase().replace(/-/g, ' ')}` : to;
        const start = onWay.has(who) ? `${tagOf(who)} is still on the way from the shot before and goes on to ${dest}` : `${tagOf(who)} goes to ${dest}`;
        return `${start}${e?.arrives ? ` and reaches ${dest} before the shot ends` : ', still on the way when the shot ends'}`;
      });
      const head = movers.length > 1 ? `only ${list(movers)} move in this shot` : `only ${tagOf(movers[0])} moves in this shot`;
      line = `Who moves: ${head}: ${goes.join('; ')}${still.length ? `; ${stayText(still)}` : ''}.`;
    } else if (t && listed.length && (before || onWay.size)) {
      line = `Who moves: nobody walks or runs in this shot; ${stayText(listed)}.`;
    }
    before = Boolean(t && t.length);
    if (t) for (const e of t) { const who = charId(e?.who); if (e?.arrives === false) onWay.add(who); else onWay.delete(who); }
    return line;
  });
}
