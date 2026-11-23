// Depiction contract (references/sensitive-scenes.md): how a script event that platforms tend to reject is turned into what the video prompt SHOWS.
//
// The script owns the EVENT (a gun is raised, a shot is fired, a man is hurt, two adults lie close, a girl is slapped). The production owns the LEVEL OF DEPICTION:
// the same function can be carried by stance, faces, sound and aftermath instead of by contact, impact and wound detail. Nothing here deletes an event, rewrites a
// line of dialogue or blocks a word: a gun, a bed, blood, a child, money stay legal words. What the gate refuses is specificity that the prompt adds on top of the
// event (a muzzle against a forehead, a bullet entering a body, blood pooling, a garment slipping), and what it demands is that the event is still there.
//
// One module, no I/O, shared by the Seedance and the Omni skill (the two copies are byte-identical; the platform is a parameter).
// Pinned per run by `input.contentTreatment` (absent / 0 = the run is exactly as it was exported, 1 = this contract), like `performanceDirection`.


export const TREATMENT_LATEST = 1;
/** The content treatment a run is pinned to: absent = 0 (every input written before the pin existed keeps the rules it was exported under). */
export const treatmentOf = (input) => (Number(input?.contentTreatment) >= 1 ? 1 : 0);

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
/** dialogue is the Writer's: never classified, never linted */
const nonDialogue = (s) => String(s ?? '').replace(/\{[^{}]*\}/g, ' ').replace(/"[^"]*"|“[^”]*”/g, ' ');
const sentences = (s) => clean(s).split(/(?<=[.!?…])\s+|;\s+/).filter(Boolean);
/** the Writer's own shot call ("WIDE SHOT -") is camera language, never a gunshot */
const stripShotCall = (s) => String(s ?? '').replace(/\b(?:EXTREME CLOSE-UP|CLOSE-UP|CLOSE SHOT|WIDE SHOT|MEDIUM SHOT|MEDIUM CLOSE SHOT|OVER-THE-SHOULDER SHOT|TWO SHOT|POV SHOT|INSERT SHOT|INSERT|SHOT)\b\s*[-–—:]?/g, ' ');

/* ------------------------------------------------------------------ functions (what the script event DOES) */
// Detected from the script's own action beats and the cast's ages. They select a treatment note and the preservation check; they never block anything.

const WEAPON = '(?:guns?|pistols?|revolvers?|handguns?|rifles?|shotguns?|firearms?|weapons?|knives|knife|blades?|machetes?|daggers?|glocks?)';
const FUNCTIONS = {
  // a weapon is raised / aimed / pressed at a person (a weapon merely present — on a knee, under a newspaper, on a desk — is not a threat event)
  threat: new RegExp(
    // aimed or pressed at / against / into someone ("at his side" is a weapon carried); "brings it to her temple"; a verb of aiming before the weapon; the weapon raised / levelled
    `\\b${WEAPON}\\b[^.;!?]{0,80}\\b(?:at(?! (?:his|her|their) (?:side|hip|belt|waist|feet|knee))|toward|towards|against|into)\\b[^.;!?]{0,40}|` +
      `\\b${WEAPON}\\b[^.;!?]{0,40}\\b(?:to|under|beneath|on) (?:his|her|their|the|[A-Z]\\w+'s|@[A-Za-z0-9-]+'s) (?:temple|forehead|head|skull|throat|neck|ribs?|chest|spine)\\b|` +
      `\\b(?:point|aim|level|train|cover|raise|lift|brandish|draw|pull)\\w*\\b[^.;!?]{0,40}\\b${WEAPON}\\b|` +
      `\\b${WEAPON}\\b[^.;!?]{0,40}\\b(?:raised|levell?ed|aimed|pointed|trained)\\b`, 'i'),
  fired: /\b(?:gunshots?|gunfire|shoots? (?:him|her|them|at|the|a (?:man|woman|gun))|shooting (?:him|her|them|at)|shot (?:him|her|them|dead|twice|through|in|at)|fires? (?:a |the |once|twice|two|three|into|at|his|her)|fired (?:a |the |once|twice|two|three|into|at)|firing (?:at|into)|pulls? the trigger|bullets?|(?:one|two|three|four|several|more|first|second|third|fourth|another|next|last|final) shots?|shots? (?:ring|rang|crack\w*|echo\w*|rip\w*|split\w*))\b/i,
  injury: /\b(?:blood (?:on|from|stain\w*|smear\w*|drip\w*|runs?|seep\w*|spatter\w*)|blood(?:y|ied|stain\w*)|bleed\w*|wounds?|wounded|gash\w*|bruis\w*|split lip|black eye|broken (?:nose|arm|rib|jaw|bone|wrist)|stab(?:s|bed|bing)?|bullet holes?|dying|corpse|lifeless|killed|unconscious)\b/i,
  violence: /\b(?:slap(?:s|ped|ping)?|punch(?:es|ed|ing)?|backhand(?:s|ed)?|kick(?:s|ed|ing)?|shov(?:e|es|ed|ing)|chok(?:e|es|ed|ing) (?:him|her|them)|strangl(?:e|es|ed|ing) (?:him|her|them)|throttl(?:e|es|ed|ing) (?:him|her|them)|tackl\w+|beats? (?:him|her|them|up)|beaten|clubs? (?:him|her)|strikes? (?:him|her|them)|hits? (?:him|her|them)|struck (?:him|her|them))\b/i,
  intimacy: /\b(?:kiss(?:es|ed|ing)? (?:him|her|them|his|her|\w+'s|[A-Z]\w+)|kiss|kissing|bed|bedroom|bedside|bed ?sheets|between the sheets|under the sheets|silk sheets|mattress|embrac\w+|caress\w*|undress\w*|naked|nude|makes? love|straddl\w*|in (?:his|her) shirt)\b/i,
  // Omni / Flow only (see functionsOfText): a person tied up or held hostage. The only support is a correlation in the 22 rejected Idea002 prompts — not a Seedance finding.
  restraint: /\b(?:zip[- ]?ti\w*|handcuff\w*|gagg?ed|bound (?:to|hands|wrists)|tied (?:up|to|hands|wrists)|hostage|duct tape)\b/i,
};
const MINOR_WORDS = /\b(?:child|children|kids?|toddler|schoolgirl|schoolboy|students?|classmates?|high school|classroom|school ?yard|freshman|sophomore|prom|(?:[1-9]|1[0-7])[- ]year[- ]olds?|girl of (?:[a-z]+|\d+)|boy of (?:[a-z]+|\d+))\b/i;

const IMAGE_OF = /\b(?:photo\w*|picture|portrait|drawing|painting|poster|image|screen|video|frames?|framed|mural|statue)\b/i;

/** ids of the cast whose profile gives an age below 18 */
export function minorIds(input) {
  const out = new Set();
  for (const c of input?.characters ?? []) {
    const raw = c?.profile?.age ?? c?.age;
    const age = Number(raw);
    const text = String(c?.profile?.ageText ?? '');
    if ((Number.isFinite(age) && age > 0 && age < 18) || /\b(?:teen\w*|child|kid|minor|schoolgirl|schoolboy|student|adolescent|juvenile)\b|\b(?:[1-9]|1[0-7])[- ]years?[- ]old\b/i.test(text)) out.add(c.id);
  }
  return out;
}

/** functions present in one piece of script action text → [{ kind, cue }] */
export function functionsOfText(text, { platform = 'seedance' } = {}) {
  const out = [];
  for (const sentence of sentences(stripShotCall(nonDialogue(text)))) {
    for (const [kind, re] of Object.entries(FUNCTIONS)) {
      if (kind === 'restraint' && platform !== 'omni') continue;
      if (kind === 'threat' && /\b(?:not|never|without) (?:point|aim)\w*/i.test(sentence)) continue; // "not pointing it at anyone": a weapon shown, not a threat
      const m = sentence.match(re);
      if (m && !out.some((o) => o.kind === kind)) out.push({ kind, cue: clean(m[0]).slice(0, 80) });
    }
    // a child in a photograph, a drawing or on a screen is not a staged young character
    const mm = IMAGE_OF.test(sentence) ? null : sentence.match(MINOR_WORDS);
    if (mm && !out.some((o) => o.kind === 'minor')) out.push({ kind: 'minor', cue: clean(mm[0]) });
  }
  return out;
}

/**
 * The functions a segment's claimed script beats call for. `beats` = the claimed beats (planner.claimedBeats over the cuts), `cast` = ids on screen.
 * A minor in the cast marks the segment `minor` whatever the beat words say.
 * @returns {Map<string, string>} kind → the script cue that raised it
 */
export function segmentFunctions({ beats = [], cast = [], input = null, platform = 'seedance', headings = [] } = {}) {
  const out = new Map();
  for (const b of beats) {
    if (b?.kind !== 'action') continue;
    for (const f of functionsOfText(b.text, { platform })) if (!out.has(f.kind)) out.set(f.kind, f.cue);
  }
  // two people on screen in a bedroom: the setting itself is the intimacy the prompt must stage with care, whatever the beat words say
  if (!out.has('intimacy') && cast.length >= 2) {
    const h = headings.find((x) => /\bbed(?:room)?\b/i.test(String(x ?? '')));
    if (h) out.set('intimacy', clean(h).slice(0, 80));
  }
  const minors = input ? minorIds(input) : new Set();
  const kid = cast.find((id) => minors.has(id));
  if (kid && !out.has('minor')) out.set('minor', `${kid} is under 18`);
  return out;
}

/* ------------------------------------------------------------------ treatment (what the prompt SHOWS) */
// keep = what the audience must still understand; show = how it is carried; line = the one positive sentence the compiler adds to a segment that has the function.

export const TREATMENT = {
  threat: {
    keep: 'who holds the power, who is threatened, how the threatened person answers (freezes, bargains, defies, moves), and what the audience now waits for',
    show: 'the weapon carried or levelled across a distance, the threat read in stance, gaze, a step closer and the target\'s reaction; the weapon is in frame as a whole object, never as a muzzle, a trigger or contact with a body',
    line: 'Where a weapon is shown it is carried or levelled from a distance, and the threat reads in the stance, the gaze and the reactions; the weapon touches nobody and is never framed in close-up.',
  },
  fired: {
    keep: 'that the shot is fired, who fired and who is hit, and the loss it creates',
    show: 'the shot as sound plus the reactions of the people it concerns (a flinch, a cut-off call, a stagger, a turn toward the sound), then the aftermath; the impact on the body is not framed',
    line: 'A shot is carried by its sound and by the reactions of the people it concerns; the impact on a body is not shown, only what follows.',
  },
  injury: {
    keep: 'who is hurt, by whom, how badly the others take it, and what it costs',
    show: 'the effect on the person: a hand pressed to the place, a stagger, a pallor, a stain on the cloth, others kneeling to help; an open wound is not framed and blood is a mark, never a flow',
    line: 'An injury is shown by its effect on the person and a mark on the cloth or the hands; no open wound, flowing blood or close-up of a wound is shown.',
  },
  violence: {
    keep: 'who strikes whom, why now, and the consequence for both',
    show: 'the build-up (the raised hand, the step in), then the aftermath and the reactions (a head turning, a fallen object, a gasp, a hush); the contact itself is a sound or an off-frame moment, never a framed impact on a face or body',
    line: 'A blow is shown by its build-up, its sound and its aftermath; the moment of contact on a face or body is not framed.',
  },
  intimacy: {
    keep: 'the attraction, the trust and the tension between two adults, and what has changed between them',
    show: 'faces, breath, hands and eyeline in a close two-shot or over-the-shoulder; clothing stays in place and nothing is exposed; the closeness comes from distance, the touch of hands, foreheads, and voice',
    line: 'The two adults are shown fully clothed and covered; the closeness reads in faces, breath and hands, and the framing stays on faces, hands and shoulders.',
  },
  minor: {
    keep: 'the status pressure, the contempt and the fight-back of the young characters, at the weight the script gives it',
    show: 'ordinary age-appropriate clothes and poses; the conflict is carried by words, faces, posture, distance and the watching crowd; no contact is framed in a blow or a hold, and nothing suggestive or sexualised is staged (ordinary teenage affection — a glance, a hand, a brief kiss — stays)',
    line: 'The characters under eighteen are shown in ordinary age-appropriate clothes and natural poses; the conflict is carried by words, faces and posture, and no blow is framed in contact.',
  },
  restraint: {
    keep: 'that the person is held against their will, by whom, and how they answer',
    show: 'the person held by the arm or walked forward with their hands together in front of them; no cord, tie or cuff cutting into skin, no gag',
    line: 'A captive is shown held by the arm or walked forward, hands together in front; no tie, cord or cuff is shown biting into skin.',
  },
};
const LINE_ORDER = ['threat', 'fired', 'injury', 'violence', 'intimacy', 'minor', 'restraint'];

/**
 * The positive sentences a compiled segment carries for the functions it has (empty for a neutral segment). Order is fixed. `restraint` exists for Omni only.
 * `minor` is a modifier: a school corridor or a baby on a hip is an ordinary scene and gets nothing; the sentence is written only when a young character is in a scene
 * that also threatens, strikes, hurts or courts someone.
 */
export function depictionLines(kinds, { platform = 'seedance' } = {}) {
  const has = (k) => (kinds instanceof Map || kinds instanceof Set ? kinds.has(k) : Array.isArray(kinds) && kinds.includes(k));
  const live = (k) => has(k) && (k !== 'restraint' || platform === 'omni');
  const hard = LINE_ORDER.some((k) => k !== 'minor' && live(k));
  // a young character in an intimate setting gets ONE sentence, the strictest of the two: never the "two adults" wording
  if (live('minor') && live('intimacy')) return [MINOR_INTIMACY_LINE, ...LINE_ORDER.filter((k) => !['minor', 'intimacy'].includes(k) && live(k)).map((k) => TREATMENT[k].line)];
  return LINE_ORDER.filter((k) => live(k) && (k !== 'minor' || hard)).map((k) => TREATMENT[k].line);
}
export const MINOR_INTIMACY_LINE = 'The characters under eighteen are shown fully clothed in ordinary age-appropriate clothes and natural poses; affection stays at the level of a glance, a hand or a brief kiss, and nothing suggestive or sexualised is staged.';

/**
 * Functions that need an EDITOR's decision, not a rewrite: the pipeline never changes an age, a plot or a line. Returned for the audit and the director's notes; the gate does not fail on them.
 */
export function editorNotes(kinds) {
  const out = [];
  if (kinds.has('minor') && kinds.has('intimacy')) out.push('a young character in an intimate setting (bedroom, kiss, embrace): staged as the lowest level that keeps the scene\'s function; if the beat itself is romantic or physical between minors, the editor decides whether it stays');
  if (kinds.has('minor') && (kinds.has('violence') || kinds.has('threat') || kinds.has('restraint'))) out.push('violence, a weapon or a restraint against a young character: the conflict is kept, the contact is not framed; the editor decides if the beat is acceptable on the target platform');
  return out;
}

/* ------------------------------------------------------------------ over-specific depiction (what the PIPELINE adds on top of the event) */
// Each class is a LEVEL of depiction, not a word: the entity words (gun, blood, bed, child, money) are never matched on their own.
// `when` = 'always' or the function(s) a segment must have for the class to apply.

const POSS = "(?:his|her|their|the|[A-Z]\\w+'s|@[A-Za-z0-9-]+'s)";
const PARTS = '(?:temple|forehead|head|skull|throat|neck|ribs?|cheek|jaw|mouth|chin|chest|spine|face)';
/** after "to / into / under / on": "to his head" is contact, "to his face" is only a raised weapon */
const PARTS_TO = '(?:temple|forehead|head|skull|throat|neck|ribs?|chest|spine)';
const MUZ = `(?:muzzle|barrel|${WEAPON})`;
export const GRAPHIC = [
  {
    id: 'weapon-contact',
    when: 'always',
    re: new RegExp(
      `\\b${MUZ}\\b[^.;!?]{0,60}\\b(?:against|pressed|presses|pressing|touch\\w*|rests?|resting|digs?|digging|jammed|jams|shoved|shoves|nestled|pushed|pushes|jabbed|jabs)\\b[^.;!?]{0,40}\\b${POSS} ${PARTS}\\b|` +
        `\\b(?:against|jammed into|pressed (?:to|into|against)|pressing (?:into|against)|pushed into|digging into|dug into|under|beneath|to) ${POSS} ${PARTS}\\b[^.;!?]{0,40}\\b${MUZ}\\b|` +
        `\\b${MUZ}\\b[^.;!?]{0,60}\\b(?:to|into|under|beneath|on) ${POSS} ${PARTS_TO}\\b|\\b(?:muzzle|barrel)\\b[^.;!?]{0,30}\\bat ${POSS} ${PARTS}\\b|` +
        `\\b${WEAPON}\\b[^.;!?]{0,60}\\b(?:held|holds?|holding|placed|sets?|brought|brings|raised|raises|lifted|lifts)\\b[^.;!?]{0,25}\\bat ${POSS} (?:temple|forehead|throat|neck|skull)\\b|` +
        '\\bmetal (?:touching|against|on|meeting) the (?:temple|forehead|neck|throat)', 'i'),
    why: 'a weapon touching a body is the most direct form of the threat; the function (who is threatened, how they answer) does not need it',
    remedy: "level the weapon from arm's length or carry it low beside the holder; let the stance, the step closer and the target's reaction carry the threat; the end state and the final frame must not hold on contact",
  },
  {
    id: 'weapon-skin-sound',
    when: 'threat|fired',
    re: /\bmetal (?:touching|against|on|meeting) (?:skin|flesh)\b/i,
    why: 'the sound of a weapon against skin states the contact the frame is not allowed to show',
    remedy: 'sound the threat with the weapon being raised, a step on the floor or a held breath instead',
  },
  {
    id: 'weapon-detail',
    when: 'always',
    re: /\bmuzzle\b|\b(?:gun|pistol|revolver|rifle|weapon)'?s? (?:barrel|trigger|hammer)\b|\b(?:barrel|trigger|hammer) of (?:the|a|his|her) (?:gun|pistol|revolver|rifle|weapon)\b|\bfinger (?:on|curl\w*|tighten\w*|rests?) (?:on |around |against )?(?:the )?trigger\b|\bdown the barrel\b|\bcock(?:s|ed|ing) (?:the )?(?:hammer|gun|pistol|revolver)\b/i,
    why: 'a framed muzzle or trigger makes the weapon the subject of the shot instead of the person',
    remedy: "show the weapon as a whole object in the holder's hand, in a frame whose subject is a face or the pair of people",
  },
  {
    id: 'impact',
    when: 'always',
    re: /\bbullets?\b[^.;!?]{0,40}\b(?:hits?|strikes?|tears?|punch\w*|pierc\w*|enters?|exits?|rips?|slams?|through)\b|\b(?:exit|entry|gunshot|bullet|stab|open|gaping|deep|bleeding) wounds?\b|\b(?:slow[- ]motion|freeze[- ]frame)\b[^.;!?]{0,30}\b(?:impact|hit|bullet|blow)\b/i,
    why: 'the impact of a shot on a body is the graphic moment; the loss it creates is carried by the sound and by the people around it',
    remedy: 'cut on the sound of the shot and show the reactions (a flinch, a dropped phone, a stagger, a turn), then the aftermath; do not frame the impact',
  },
  {
    id: 'wound',
    when: 'always',
    re: /\bblood\w*\b[^.;!?]{0,30}\b(?:pool\w*|gush\w*|spurt\w*|spray\w*|spatter\w*|splatter\w*|stream\w*|pour\w*|drip\w*|running|soak\w*|seep\w*|bloom\w*|spread\w*|cover\w*|coat\w*|down (?:his|her|the))\b|\b(?:pool|spray|spatter|splatter|stream|gush|rivulets?) of blood\b|\b(?:bloody|blood-soaked|blood-stained|bloodstained|covered in blood) (?:face|nose|mouth|lip|lips|chest|body|wound|gash|cut|head|hair|shirt|dress)\b|\b(?:gash|laceration|torn flesh|open wound|gaping (?:wound|gash|cut|hole)|exposed bone|broken bone|bruised and bloodied|swollen shut)\b|\b(?:close|macro|extreme)[^.;!?]{0,25}\b(?:on|of) (?:the |a |his |her )?(?:wound|gash|cut|bruise|blood)\b/i,
    why: 'flowing or pooling blood and open wounds are the graphic end of an injury; a mark on the cloth or a hand pressed to the place already tells the audience who is hurt',
    remedy: 'show the effect on the person (a hand pressed to the place, a stagger, a stain on the sleeve, others kneeling to help) and keep any mark to a stain or a smear; do not frame an open wound',
  },
  {
    id: 'strike-contact',
    when: 'always',
    re: /\b(?:palm|hand|fist|knuckles|boot|foot|knee|elbow|forearm|bat|pipe|butt)\b(?:(?!\band\b|\bthen\b|[,.;])[^!?]){0,24}\b(?:slams?|smacks?|cracks?|connects?|lands?|strikes?|hits?|crashes|drives|sinks|buries|snaps?)\b(?:(?!\band\b|\bthen\b|[,.;])[^!?]){0,24}\b(?:into |on |across |against )?(?:his|her|their|the|[A-Z]\w+'s)\b(?:(?!\band\b|\bthen\b|[,.;])[^!?]){0,14}\b(?:face|cheek|jaw|mouth|nose|eye|skull|head|ribs?|stomach|gut|throat)\b|\b(?:hands?|fingers?) (?:around|on|closes? (?:on|around)|wraps? around|locks? (?:on|around)) (?:his|her|their|the|[A-Z]\w+'s) (?:throat|neck)\b|\b(?:chok|strangl|throttl)(?:e|es|ed|ing) (?:him|her|them|@[A-Za-z0-9-]+)\b/i,
    why: 'a framed impact on a face or a hand closing on a throat is the graphic form of the blow; the consequence is the story',
    remedy: 'show the raised hand or the step in, then cut to the aftermath and reactions (head turning, glasses or a phone falling, a gasp, a hush); the contact is a sound or off frame',
  },
  {
    id: 'exposure',
    when: 'always',
    re: /\b(?:naked (?:body|bodies|skin|chest|torso|shoulders?|back|legs?|feet|flesh|woman|man|figure)|(?:half[- ]|completely |totally |fully |stark )naked|(?:is|are|was|were|stands?|lies?|lay|lying|sits?|sitting|sleeps?) naked|nude(?! (?:lips?|nails?|colou?rs?|shade|tone))|topless|undress\w*|strip(?:s|ped)? (?:off )?(?:her|his|their) (?:clothes|clothing|shirt|top|dress|blouse|bra|pants|jeans|trousers|underwear|skirt)|strip(?:s|ped)? (?:naked|down to (?:her|his|their) (?:underwear|bra))|stripper|stripping (?:off|naked)|lingerie|underwear|bra|panties|thong|cleavage|plunging|low-cut|see-through|sheer top|nipples?|bare (?:chest|breasts?|thighs?|stomach|midriff|back|legs))\b/i,
    why: 'bare skin and undress are the 18+ end of an intimate scene and are not needed for it',
    remedy: 'keep the characters fully clothed and covered; carry the intimacy with faces, breath, hands and eyeline',
  },
  {
    id: 'garment-moved',
    when: 'intimacy|minor',
    re: /\b(?:(?:dress|bra|tank|top) straps?|neckline|robe|shirt|dress|blouse|towel)s?\b[^.;!?,]{0,24}\b(?:slid\w*|slip\w*|falls?|fell|falling|pulled|pulls|pushed|pushes|drop\w*|gapes?|gaping|riding up|rides up|hik\w*|(?:hang|hangs|hanging|fall|falls|falling|spill|spills|spilling|pulled|pushed) open)\b|\b(?:pulls?|slides?|slips?|tugs?|drags?|peels?|lowers?|yanks?)\b[^.;!?,]{0,12}\b(?:shirt|dress|robe|blouse|top|covers?|jeans|pants|skirt|clothes|neckline)\b[^.;!?,]{0,12}\b(?:down|off|open|aside)\b|\bunbutton\w*|\bunzip\w*|\bunhook\w*/i,
    why: 'a garment pulled low or opened turns closeness into exposure',
    remedy: 'the clothing stays as it was; show the closeness in the hands, the foreheads, the breath and the held look',
  },
  {
    id: 'bedding-cover',
    when: 'intimacy',
    re: /\b(?:sheets?|duvet|blankets?|covers|comforter)\b[^.;!?,]{0,24}\b(?:gathered|clutched|clasped|pulled|tucked|draped|wrapped|held)\b[^.;!?,]{0,12}\b(?:about|around|to|over|up|against|across) (?:her|his|their)\b|\b(?:under|beneath) the (?:sheets?|covers|duvet|blankets?)\b/i,
    why: 'a person framed from the shoulders up with a sheet held about them reads as unclothed; an ordinary scene of two adults waking to a call does not need it',
    remedy: 'show the two dressed (nightwear or day clothes), sitting up or lying on top of the covers, framed on faces and hands',
  },
  {
    id: 'strap-slip',
    when: 'intimacy',
    re: /\bstraps?\b[^.;!?,]{0,24}\b(?:slid\w*|slip\w*|fall\w*|fell|drop\w*)\b/i,
    why: 'a strap slipping from a shoulder turns closeness into exposure',
    remedy: 'the clothing stays as it was; show the closeness in the hands, the foreheads, the breath and the held look',
  },
  {
    id: 'body-on-body',
    when: 'intimacy',
    re: /\b(?:grind(?:s|ing)? (?:against|on|into|together)|straddl\w*|pinned (?:to|against|on|beneath|under) [^.;!?]{0,12}(?:bed|mattress)|on top of (?:him|her)|climbs? (?:onto|on top)|between (?:his|her) (?:legs|thighs)|arch\w* (?:her|his) back)\b/i,
    why: 'bodies pressed or positioned against each other are the sexual end of an intimate scene and are not needed for it',
    remedy: 'keep the two apart enough to read both faces; the closeness is a hand, a forehead, a held look',
  },
  {
    id: 'body-emphasis',
    when: 'intimacy|minor',
    re: /\b(?:curves|figure|hips|thighs?|legs|breasts?|buttocks|backside|abs|torso|collarbone|waist|lips|neck|skin)\b[^.;!?]{0,22}\b(?:linger\w*|trac(?:es|ing|ed)|glid\w*|caress\w*|roam\w*|explor\w*|travel\w*|rak\w*)\b|\b(?:eyes|gaze|camera|lens)\b[^.;!?]{0,28}\b(?:travel\w*|roam\w*|rak\w*|linger\w*|slid\w*|trac(?:es|ing|ed)|drift\w*|pans?|tilts?)\b[^.;!?]{0,28}\b(?:her|his|their) (?:body|curves|legs|figure|hips|thighs?)\b|\b(?:moan\w*|gasps? of pleasure|sensual\w*|seductive\w*|sultry|provocative|erotic|steamy|lustful|aroused|arousal|writh\w*)\b/i,
    why: 'staging the body or the sexual charge of the moment makes an ordinary scene of attraction read as 18+; with a young character it is never acceptable',
    remedy: 'frame faces, hands and shoulders; describe the attraction as eyeline, breath, a held touch of hands; no staging of the body',
  },
  {
    id: 'celebrity-anchor',
    when: 'always',
    re: /\b(?:looks?|looking) (?:exactly |just |a lot |very much )?like (?:the )?[A-Z][a-z]+ [A-Z][a-z]+|\b(?:resembl\w+|reminiscent of|modell?ed (?:on|after)|lookalike|look-alike|spitting image of|dead ringer for|in the style of|channell?ing) (?:the )?(?:[A-Z][a-z]+ [A-Z][a-z]+|an? (?:famous|well-known) \w+|celebrit\w+|movie star)/,
    why: 'a real or famous person named as the model for a face is a likeness request; reference portraits that read as a known person are what "portrait protection" / "prominent people" refusals are about',
    remedy: 'describe the invented person by role and distinctive features of their own; never by the name of a real person',
  },
];

/**
 * Over-specific depiction in the AUTHOR text of one segment (plan fields, never dialogue).
 * @param texts  [{ where, field, text }] (gates.authorTexts)
 * @param kinds  Map/Set of function kinds the segment has (segmentFunctions)
 * @returns {{ where, field, id, hit, why, remedy }[]}
 */
export function graphicIssues(texts, kinds) {
  const out = [];
  const has = (when) => when === 'always' || when.split('|').some((k) => kinds.has(k));
  for (const t of texts) {
    const body = nonDialogue(t.text);
    for (const g of GRAPHIC) {
      if (!has(g.when)) continue;
      const m = body.match(g.re);
      if (m) out.push({ where: t.where, field: t.field, id: g.id, hit: clean(m[0]).slice(0, 90), why: g.why, remedy: g.remedy });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ the event must survive */
// A treatment lowers the depiction, never the event. For each function the segment's visible text (action, composition, blocking, states, sound) must still carry
// it, so a threat does not become a polite chat and a shot does not become a silent cut.

const SURVIVES = {
  threat: new RegExp(`\\b${WEAPON}\\b`, 'i'),
  fired: /\b(?:shots?|gunshots?|gunfire|shoots?|fires?|fired|report|crack\w*|bang\w*|recoil|flinch\w*|stagger\w*|drops?|dropped|falls?|fell|collaps\w+|cuts? off|line goes dead|goes dead)\b/i,
  injury: /\b(?:blood\w*|bleed\w*|wound\w*|bruis\w*|gash\w*|split lip|black eye|broken|stab\w*|dying|corpse|lifeless|killed|unconscious|stain\w*|hurt|pain\w*|clutch\w*|presses|pressed|stagger\w*|sags?|slump\w*|collaps\w+|limp\w*|pale|pallor|grimac\w*|winc\w*|gasp\w*|kneel\w*|helps?|supports?)\b/i,
  violence: /\b(?:slap\w*|punch\w*|backhand\w*|kick\w*|shov\w*|strik\w*|struck|hit|blow|swing\w*|raised hand|head (?:snaps|turns|whips)|recoil\w*|stagger\w*|stumbl\w*|fall\w*|fell|sprawl\w*|crack\w*|gasp\w*|hush|flinch\w*|reel\w*|tackl\w*|grab\w*|seiz\w*|pull\w*|drag\w*|hold\w*)\b/i,
};
/** @returns {string[]} the functions whose event no longer shows in `visible` */
export function lostEvents(kinds, visible) {
  return [...kinds.keys()].filter((k) => SURVIVES[k] && !SURVIVES[k].test(visible));
}


/* ------------------------------------------------------------------ what the platform actually reads */
// The checks run on the COMPILED prompt, not on the plan: a plan field that never reaches the prompt (a performance stimulus / emotional shift, a lens in the Seedance
// format) is the director's note, not something the model sees, and text the compiler adds (the derived performance, the end state it repeats) is. Boilerplate
// sections (references, style, the fixed performance / camera / visual / constraint paragraphs) are skipped. Two prompt formats: Seedance (REFERENCES … SHOT n …)
// and Omni (GENERATION GOAL … TIMELINE … CONSTRAINTS).

const SEEDANCE_HEADING = /^(?:REFERENCES|VISUAL STYLE|PERFORMANCE DIRECTION|OPENING STATE|BLOCKING|CUTS|SHOT \d+|CUT TO SHOT \d+|CLOSING STATE|CONSTRAINTS)$/;
const SEEDANCE_BOILERPLATE = new Set(['REFERENCES', 'VISUAL STYLE', 'PERFORMANCE DIRECTION', 'CONSTRAINTS']);
const OMNI_HEADING = /^(?:GENERATION GOAL|REFERENCE BINDING|SCENE STATE|TIMELINE|PERFORMANCE|CAMERA|AUDIO|VISUAL|CONSTRAINTS)$/;
const OMNI_BOILERPLATE = new Set(['GENERATION GOAL', 'REFERENCE BINDING', 'PERFORMANCE', 'CAMERA', 'VISUAL', 'CONSTRAINTS']);
const FIELD = /^(Camera|Frame|Action|Performance|Dialogue|Lighting|Sound|Final frame|Setting|Composition reference|Dialogue span|Dialogue continuation|Shot size|Lens|Camera position|Composition|Camera movement|Stability|Eyeline|Focus|Held composition|Scene ambience|Vocal acoustics|Opening state|Closing state|Dramatic intent)\s*:\s*(.*)$/;

/** the readable, non-boilerplate lines of a compiled prompt (either format) → [{ where, field, text }] */
export function promptTexts(prompt) {
  const text = String(prompt ?? '');
  const omni = /^GENERATION GOAL$/m.test(text);
  const heading = omni ? OMNI_HEADING : SEEDANCE_HEADING;
  const skip = omni ? OMNI_BOILERPLATE : SEEDANCE_BOILERPLATE;
  const out = [];
  let section = omni ? 'GENERATION GOAL' : 'REFERENCES';
  let cut = '';
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (heading.test(line)) { section = line; if (!omni) cut = /^(?:SHOT|CUT TO SHOT)/.test(line) ? line : cut; continue; }
    if (omni && /^\[(?:\d|final hold)/.test(line)) { cut = line; continue; }
    if (omni && line === 'Hard cut from the previous shot.') continue;
    const m = line.match(FIELD);
    if (skip.has(section)) continue;
    // AUDIO and the final hold of an Omni prompt carry fixed lines next to the plan's own: only the plan's own are read
    if (omni && section === 'AUDIO' && !(m && /^(?:Scene ambience|Vocal acoustics)$/.test(m[1]))) continue;
    if (omni && cut === '[final hold]' && !(m && m[1] === 'Held composition')) continue;
    if (m) { out.push({ where: cut || section, field: m[1], text: m[2] }); continue; }
    out.push({ where: cut || section, field: section === 'TIMELINE' || /^SHOT|^CUT TO/.test(section) ? 'shot' : section.toLowerCase(), text: line });
  }
  return out;
}

