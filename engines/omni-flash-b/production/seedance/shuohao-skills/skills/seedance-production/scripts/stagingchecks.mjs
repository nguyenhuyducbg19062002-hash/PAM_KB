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
];
