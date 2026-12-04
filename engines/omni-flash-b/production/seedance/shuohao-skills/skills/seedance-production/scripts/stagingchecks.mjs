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

/** GATED kinds (IDEA01: 8 screen, 6 travel, 0 twin hits in 1190 cuts). ots-face (367 hits) and kin-off-frame (131) would send half the plans back: they are
 * PLANS rules (STAGING_RULES) and the compiler's partial line instead, and stagingIssues(seg, ADVICE) lists them for a report. */
export const GATED = ['screen-words', 'short-travel', 'twin-cuts'];
export const ADVICE = ['ots-face', 'kin-off-frame'];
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
    const tm = clean(cut?.action).match(TRAVEL);
    if (secs > 0 && secs < 3 && tm) out.push('short-travel', `${cid}: ${secs}s is too short for "${tm[0]}": the start and the end of the walk are drawn as two people. Start the person where the walk ends, or give the walk a cut of 3 s or more`);
    const prev = cuts[i - 1];
    const who = (c) => [...new Set(c?.characters ?? [])].sort().join('|'); // the same people from the same camera is one shot going on (selftest E01-12); a different cast is the merge
    if (prev && cut?.setup && cut.setup !== 'new' && cut.setup === prev.setup && clean(cut.size) === clean(prev.size) && clean(cut.lens) === clean(prev.lens) && who(cut) !== who(prev))
      out.push('twin-cuts', `${cid}: the same set-up (${cut.setup}), size and lens as the cut before: the model merges the two shots and an off-frame person comes back. Change the size or the set-up, or join the two cuts`);
  });
  return all;
}

/** the words added to the performance line of a person seen only from behind (compiler, pin stagingChecks): IDEA01 005, 010, 012 */
export const PARTIAL_PERFORMANCE = 'seen only from behind: this shows in the shoulders, the back of the head and the hands; the face stays turned away from the lens';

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
const NOT_A_WALK = /^(?:runs?|running|ran) (?:(?:her|his|their|a|one) (?:eyes?|hand|hands|finger|fingers|thumb|gaze|tongue)|through (?:her|his|their) (?:mind|head)|down (?:her|his|their) (?:cheeks?|face))|^rush(?:es|ing)? out\b|^walks? (?:a|an) (?!few|couple|short|little|step|pace)|^follows? (?:her|his|their|the) (?:gaze|eyes?|look|finger)|^follow(?:s|ing)?\b[^,;.]{0,30}\bwith (?:his|her|their) (?:eyes|gaze|look)/i;
// any word that puts a person on their feet and away from their spot: a person the line would call still but whom the action moves drops the whole line
const ANY_MOTION = /^(?:walks?|walking|runs?|running|steps?|stepping|comes?|coming|goes|going|moves?|moving|storms?|leaves|leaving|enters?|entering|exits?|crosses|crossing|joins?|trails?|trailing|backs? (?:away|off|up)|retreats?|approach(?:es|ing)|follows?|following|hurr(?:y|ies|ying)|rush(?:es|ing)|heads?|heading|strides?|stalks?|marches|wanders?|paces?|pacing|takes? (?:a|one|two|a few) (?:\w+ )?steps?|gets? up and|darts?|lunges?)\b/i;
// the verb's subject: a person named right before it (not "@CHAR-X's eyes dart"), a pronoun, or a joint of a list of actions
const SUBJECT_BEFORE = /(?:^|[\s,;])(?:@CHAR-[A-Z0-9-]+|she|he|they|and|then|now|quickly|suddenly|at once|already|immediately|forward|straight|both|together|also|soon|instinct)\s*,?\s*$/i;
const possessive = (before, t) => /^['’]s\b/.test(before.slice(t.index + t[0].length));
const PREPOSITION = /\b(?:in|into|on|onto|to|toward|towards|at|from|of|with|beside|behind|under|over|past|for|by|near|around|across|after|than|like|between|about|against)\s*$/i;

/** The ids of the people the action of one cut sends walking or running. genderOf(id) -> 'woman' | 'man' | … picks the person a she / he points at. */
export function moversOf(action, genderOf = () => '') {
  const text = clean(action);
  const movers = new Set();
  for (const clause of text.split(/(?<=[.;])\s+|;\s*/)) {
    for (const m of clause.matchAll(MOVE_VERB)) {
      const at = m.index;
      if (NOT_A_WALK.test(clause.slice(at))) continue;
      const before = clause.slice(0, at);
      // "… with @CHAR-DYLAN following close beside": the person of the -ing walks
      const withWho = /ing$/i.test(m[0].split(' ')[0]) ? before.match(/\bwith (@CHAR-[A-Z0-9-]+)\s+$/) : null;
      if (withWho) { movers.add(withWho[1].slice(1)); continue; }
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
      // "@CHAR-A and @CHAR-B rush in": both
      const pair = before.slice(0, pick.index).match(/(@CHAR-[A-Z0-9-]+)\s+and\s+$/);
      if (pair) movers.add(pair[1].slice(1));
    }
  }
  return [...movers];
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
