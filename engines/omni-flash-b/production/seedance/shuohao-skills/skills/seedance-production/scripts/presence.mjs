// R3 (2026-11-13) — who the SCRIPT puts in the picture, read from the script's action beats only (never from what a plan declares).
//
// One source of the rule for three users:
//   gates.mjs  scriptPresenceIssues (G1): a cast member who is the SUBJECT of an action sentence a segment owns must be attached to that segment (listed in a cut),
//              and the segment's written action must still carry them. Checked per SEGMENT, never per cut: in the narrative prompt of branch B the model chooses the camera
//              and the cut points, so nothing here asks for a person in a given cut, size, angle or second.
//   tools/parse-source.mjs (G2): a personal name with no characters.md entry who is the subject of action sentences counts as on screen in that scene, also when the
//              person never speaks and the scene has no "Characters:" line.
//   tests: production-template/tools/script-presence-test.mjs.
//
// What counts as presence (all of it deterministic, English present-tense prose):
//   - the name opens a sentence or a clause (after an optional "Then", "Now", "Behind her," …) and is followed, after an optional appositive (", walking her dog,") and
//     adverbs, by a lower-case verb: "Lauren, walking her dog, slows down.", "Martin won't meet her gaze.", "Camila takes Marisol's hand.", "CYNTHIA and BRENDA arrive";
//   - a one-word name is matched as names are written (Lauren, LAUREN), never in lower case ("the stage" is not Stage Staff);
// What does not:
//   - a possessive ("Tessa's van"), an object ("she looks at Lauren"), someone reached remotely ("Vanessa is calling.", "A text arrives from Martin", "Cynthia calls"),
//     backstory ("Thomas approved it.", "Hector was fired"), an absence ("Martin never arrives"), lettering ("GUEST CHEF GRANT HALE"), quoted words, footage;
//   - a sentence that itself says the person is not seen ("Lauren, unseen, listens at the door").
// The rule is narrow on purpose: a missed case is reported by R4 (tools/cast-check.mjs); a false alarm would send a correct plan back to FIX.

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

const BODY = 'hand|hands|arm|arms|wrist|wrists|face|eyes|shoulder|shoulders|back|head|hair|lap|feet|foot|fingers|chin|mouth|cheek|neck|knees|side';
const REMOTE_VERB = 'texts|texted|calls|called|messages|messaged|emails|emailed|posts|posted|appears on|is on (?:the )?(?:phone|speaker|screen|line)|on the phone|on speaker|on screen';
const REMOTE_NOUN = 'text|message|call|email|video|clip|photo|picture|post|footage|recording|voicemail|letter|note|signature|caption|profile|feed|livestream|account';
const TITLE = /^(?:the|a|an|mr|mrs|ms|miss|mx|dr|prof|professor|captain|capt|lieutenant|lt|sergeant|sgt|colonel|col|major|maj|general|gen|officer|detective|det|agent|judge|director|sheriff|chief|sir|madam|lady|lord)\.?$/i;

/** The forms of a name as prose writes it: one word as written, Capitalised or in CAPITALS (never lower case); several words in any case. */
export function nameRe(name, flags = 'u') {
  const n = String(name).trim();
  if (/\s/.test(n)) return new RegExp(`(?<![\\p{L}\\p{N}])${esc(n)}(?![\\p{L}\\p{N}])`, `i${flags.replace('i', '')}`);
  const forms = [...new Set([n, n[0].toUpperCase() + n.slice(1), n.toUpperCase()])];
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${forms.map(esc).join('|')})(?![\\p{L}\\p{N}])`, flags);
}

/** The names a character is called by in action prose: name, aliases, the first word that is not a title. At least 3 letters, starting with a capital, not ending in ".". */
export function namesOf(c) {
  const out = [];
  for (const n of [c?.name, ...(c?.aliases ?? [])].filter(Boolean).map((x) => String(x).trim())) {
    out.push(n);
    const words = n.split(/\s+/);
    const first = words.find((w) => !TITLE.test(w));
    if (first && words.length > 1) out.push(first);
  }
  return [...new Set(out)].filter((n) => n.length >= 3 && /^\p{Lu}/u.test(n) && !/\.$/.test(n) && !TITLE.test(n));
}

/** does the sentence put `name` in the picture? (moved from tools/cast-check.mjs, R4; `exact` matches the name as written instead of in any case) */
export function presentIn(sentence, name, { exact = false } = {}) {
  const n = esc(name);
  const hit = exact ? nameRe(name) : new RegExp(`(?<![\\p{L}\\p{N}])${n}(?![\\p{L}\\p{N}])`, 'iu');
  if (!hit.test(sentence)) return false;
  const body = exact ? nameRe(name).source : `(?<![\\p{L}\\p{N}])${n}(?![\\p{L}\\p{N}])`;
  const occurrences = [...sentence.matchAll(new RegExp(`${body}(['’]s\\s+(\\w+))?`, exact ? 'gu' : 'giu'))];
  return occurrences.some((m) => {
    if (m[1] && !new RegExp(`^(?:${BODY})$`, 'i').test(m[2])) return false; // "Tessa's van" names a thing, "Camila's arm" a person in the frame
    const after = sentence.slice(m.index + m[0].length);
    const before = sentence.slice(0, m.index);
    if (new RegExp(`^\\s*(?:${REMOTE_VERB})\\b`, 'i').test(after)) return false; // "Martin texts", "Cynthia calls the guardhouse phone"
    if (new RegExp(`\\b(?:${REMOTE_NOUN})s?\\s+(?:arrives\\s+)?(?:from|of|by)\\s+$`, 'i').test(before)) return false; // "a text arrives from Martin", "a clip of Tessa"
    if (/\b(?:calls|called|calling|texts|texted|messages|emails|phones|rings|signed by|sender is|written by|addressed to)\s+$/i.test(before)) return false; // "Martin calls Cynthia", "signed by Cynthia"
    if (/\b(?:video|clip|footage|screen|photo|post|feed|recording)\b[^.]*:\s[^.]*$/i.test(before)) return false; // "Paige's edited video: Tessa's finger, Paige falling" describes footage
    if (/^\s+(?:(?:can|could|will|would)\s+)?no longer\b/i.test(after)) return false; // "With Cynthia no longer chair": a status, not a place in the frame
    if (/\b(?:on|to|with)\s+(?:the\s+)?(?:phone|speaker|line)\s+(?:to|with)\s+$/i.test(before)) return false; // "Priya is on the phone to Ellison", "on speaker with Vivian"
    if (/\b(?:writes|types|texts|messages|replies|wires)\s+(?:\w+\s+){0,2}to\s+$/i.test(before)) return false; // "she quietly types to Priya", "writes to Marisol"
    if (/^\s+(?:answers|is|stays|comes)\s+(?:on\s+)?(?:the\s+)?(?:speaker|line|phone)\b|^\s+hangs up\b|^\s*:/i.test(after)) return false; // "Marisol answers on speaker", "Derek: …" (a caller id)
    if (/\bphone\b/i.test(sentence) && /^\s+(?:replies|writes|texts|types)\b/i.test(after)) return false; // "On Ava's phone, Marisol replies"
    if (/\b(?:footage|video|clip|recording|livestream|photo)\s+of\b/i.test(before)) return false; // "Brianna's footage of Vivian ordering Hector …"
    if ((/\bwhere\s+$/i.test(before) && /^\s+(?:\w+ed|did|had|was|were|put|left|sat|stood|said|told|made|took|gave)\b/i.test(after)) || /\bas\s+(?:she|he|they|it)\s+did\s+(?:from|to|with|for)?\s*$/i.test(before)) return false; // "where Ava emptied her bag": an earlier moment
    if (/^\s+(?:was|were|had|has been|have been)\s+(?:fired|told|ordered|sent|asked|gone|dead|let go)\b/i.test(after)) return false; // "Hector was fired": backstory
    return true;
  });
}

/** the text of an action that can put a person in the picture: quoted words (a message, a sign, a screen), what follows a colon after a phone / screen / message,
 *  a writer's note joined to the paragraph ("> 🎣 End Hook: …") and a caller id standing alone ("Hollis.") are not (moved from tools/cast-check.mjs, R4) */
export function visibleText(t) {
  return String(t)
    .replace(/\s*>\s*\S*\s*(?:End Hook|End|Hook|Next|Previously|Runtime|Pressure|Phase|Key Words|Hook Type)\s*:.*$/is, '')
    .replace(/"[^"]*"|“[^”]*”/g, ' ')
    .replace(/\b(phone|text|message|screen|footage|video|livestream|display|list)\b([^.:]*):[^.]*\.?/gi, '$1$2.')
    .split(/(?<=[.!?])\s+/).filter((s) => (s.trim().split(/\s+/).length > 2 || !/^\p{Lu}\p{Ll}+\.$/u.test(s.trim())) && /\p{Ll}/u.test(s)).join(' '); // a sentence in capitals only is lettering on a screen or a sign
}
export const sentences = (t) => String(t).split(/(?<!\b(?:Dr|Mr|Mrs|Ms|St|Jr|Sr|Prof))(?<=[.!?])\s+(?=[A-Z"“‘'(])/).filter((s) => !/\bfills the screen\b|\bname (?:on|lights|appears)\b/i.test(s));
/** the clauses of a sentence that can open with a subject: the sentence itself, and what follows "; ", " — ", ", and ", ", then ", ", while ", ", as " */
export const clauses = (s) => String(s).split(/\s*;\s+|\s+[—–]\s+|,\s+(?=(?:and|then|while|as|but)\s+\p{Lu})/u).map((x) => x.replace(/^(?:and|then|while|as|but)\s+/i, '').trim()).filter(Boolean);

const LEAD = String.raw`(?:(?:And|But|Then|Now|Finally|Meanwhile|Suddenly|Outside|Inside|Later|Still|Again|Slowly|Quietly|Silently|At last|At the [\p{Ll} ]{1,20}|Behind (?:her|him|them|the [\p{Ll}]+)|Beside (?:her|him|them)|Across the [\p{Ll}]+|On the [\p{Ll}]+|In the [\p{Ll}]+),?\s+)?`;
const ADV = String.raw`(?:quietly|slowly|silently|suddenly|finally|still|just|already|also|now|then|only|barely|carefully|gently|instantly|immediately|calmly|nervously|stiffly|wordlessly|visibly|won't|doesn't|can't|cannot|does not|do not|don't|starts to|tries to|begins to|keeps|almost|nearly|abruptly|briefly|firmly|softly|tightly|awkwardly)`;
/** a verb after the subject that does not put the person in the picture now */
const NOT_NOW = /^(?:was|were|had|'d|used|would have|could have|should have)\b|^(?:is|are)\s+(?:calling|texting|on the (?:phone|line|speaker)|on speaker|on screen|gone|dead|away|absent|missing|nowhere|not (?:here|there|home))\b|^(?:has|have)\s+(?:been|gone|left|\p{Ll}+ed)\b|^(?:never|no longer)\b|^(?:(?:doesn't|does not|won't|will not|didn't|did not|never)\s+)(?:come|show|arrive|appear|return|answer|pick up|turn up)\b/u;
const PAST = /^\p{Ll}+(?<![e])ed$/u; // "approved", "slipped" (not "needs", "feeds", "bleed")
const LOCATIVE = /^(?:at|in|on|by|beside|behind|near|inside|outside|under|against|across|between)$/;
const MEDIA_PLACE = /^\S+\s+(?:(?:the|a|an|her|his|their)\s+)?(?:photo|photograph|picture|frame|screen|video|clip|footage|feed|livestream|memory|flashback|dream|portrait|poster|newspaper|article|letter|message|text|post|story|stories|news|headline|caption|phone|call|line|speaker)\b/i;
const FUNCTION_WORD = /^(?:and|or|nor|but|of|to|from|with|for|as|than|the|a|an|its|their|his|her|our|my|your|this|that|these|those|who|whom|whose|which|into|onto|over|around|through|toward|towards|upon|about|after|before|during|without|within|via|per|like|unlike|plus|minus|both|either|neither|each|every|all|some|any|no|not|too|very|so|such)$/;

/**
 * The subjects of one clause among the given people: [{ id, name, verb }]. `people` = [{ id, names }].
 * "CYNTHIA and BRENDA arrive" gives both; a lower-case name, a possessive, an object never count.
 */
export function subjectsOf(clause, people) {
  const s = clean(clause).replace(/^[*_>"“‘(]+/, '');
  const all = people.flatMap((p) => p.names.map((n) => ({ id: p.id, n }))).sort((a, b) => b.n.length - a.n.length);
  if (!all.length) return [];
  const NAME = all.map((x) => nameRe(x.n).source).join('|');
  const re = new RegExp(String.raw`^${LEAD}((?:${NAME})(?:\s*\(\d{1,2}\))?(?:(?:\s*,\s*|\s+and\s+|\s*,\s+and\s+)(?:${NAME})(?:\s*\(\d{1,2}\))?)*)(?:\s*,[^,]{1,60},)?(?:\s+${ADV})*\s+(\p{Ll}[\p{Ll}'’-]*(?:\s+\p{Ll}+){0,3})`, 'u');
  const m = s.match(re);
  if (!m) return [];
  const verb = m[2];
  const first = verb.split(/\s+/)[0];
  // "Vivian in an armchair", "Derek on a small stage": a screenplay places a person without a verb; a photo, a screen or a memory is no place in the picture
  const locative = LOCATIVE.test(first);
  if (locative && (MEDIA_PLACE.test(verb) || verb.split(/\s+/).length < 2 || /^\s*:/.test(s.slice(s.indexOf(m[2]) + first.length)))) return []; // "Submitted by: Dr." is a form, not a place
  if (!locative && FUNCTION_WORD.test(first)) return []; // "Blair, Harriet and twenty industry guests": a list, no verb
  if (PAST.test(first) || NOT_NOW.test(verb) || NOT_NOW.test(s.slice(s.indexOf(m[2])))) return [];
  if (/^(?:is|are)\s+(?:on|in)\s+(?:the\s+)?(?:phone|video|screen|footage|photo|clip)\b/i.test(s.slice(s.indexOf(m[2])))) return [];
  const out = [];
  for (const x of all) if (nameRe(x.n).test(m[1]) && !out.some((o) => o.id === x.id)) out.push({ id: x.id, name: x.n, verb });
  return out;
}

/** the script says in this very sentence that the person is not seen */
export const UNSEEN_RE = /\b(?:unseen|off[- ]?(?:screen|frame|camera)|out of (?:sight|frame|shot|view)|(?:o\.s\.|v\.o\.))/i;

/** [{ id, name, verb, sentence }]: the people whose name is the subject of a sentence / clause of the action text, present now and not said to be unseen */
export function actionSubjects(text, people) {
  const out = [];
  for (const sentence of sentences(visibleText(text))) {
    if (UNSEEN_RE.test(sentence)) continue;
    if (/^\W*(?:in|on|inside)\s+(?:the|a|an|her|his|their|\p{Lu}\p{Ll}+['’]s)\s+(?:[\p{Ll}-]+\s+)?(?:photo|photograph|picture|drawing|painting|video|clip|footage|recording|livestream|feed|screen|frame|memory|dream|flashback|story|post|message|text|phone|newspaper|article|portrait)s?\b/iu.test(sentence)) continue; // "In the photo, Claire is wearing …": a picture of her, not her
    for (const cl of clauses(sentence)) {
      for (const h of subjectsOf(cl, people)) {
        if (!presentIn(cl, h.name, { exact: true })) continue;
        if (!out.some((o) => o.id === h.id)) out.push({ ...h, sentence: clean(sentence) });
      }
    }
  }
  return out;
}

/** a physical contact with someone or something: the person who does it is part of the picture (a hand, at least) */
export const CONTACT_RE = /^(?:takes?|grabs?|holds?|hugs?|embraces?|kiss(?:es)?|slaps?|push(?:es)?|pulls?|touch(?:es)?|hands?|gives?|pass(?:es)?|squeezes?|shakes?|lifts?|carr(?:y|ies)|drags?|pats?|strokes?|wipes?|helps?|catch(?:es)?|clutch(?:es)?|grips?|tugs?|shoves?|steadies|steady|leads?|guides?|cradles?|rocks?|feeds?|dresses?|tucks?|places?|puts?|sets?|offers?|snatch(?:es)?|yanks?)\b/i;

const AUX = new Set(["won't", "doesn't", "can't", 'cannot', 'does', 'do', "don't", 'not', 'never', 'starts', 'start', 'tries', 'try', 'begins', 'begin', 'to', 'keeps', 'keep', 'almost', 'nearly', 'is', 'are', 'still', 'just',
  'already', 'also', 'now', 'then', 'only', 'barely', 'suddenly', 'quietly', 'slowly', 'silently', 'finally', 'immediately', 'instantly', 'carefully', 'gently', 'calmly', 'nervously', 'stiffly', 'wordlessly', 'visibly', 'abruptly', 'briefly', 'firmly', 'softly', 'tightly', 'awkwardly']);
/** the stem of the main verb of a subject's verb phrase ("won't meet her gaze" -> "meet", "leaves" -> "leav", "is filming" -> "film"); '' for a place without a verb or a verb under 3 letters */
export function verbStem(verbPhrase) {
  const ws = String(verbPhrase ?? '').toLowerCase().split(/[\s,]+/).filter(Boolean);
  const w = ws.find((x) => !AUX.has(x));
  if (!w || LOCATIVE.test(w)) return '';
  let v = w.replace(/['’].*$/, '');
  if (/ing$/.test(v) && v.length > 5) { v = v.slice(0, -3); if (/([^aeiouls])\1$/.test(v)) v = v.slice(0, -1); } // "sitting" -> "sit", "filming" -> "film"
  else if (/ies$/.test(v)) v = `${v.slice(0, -3)}y`;
  else if (/(?:ss|sh|ch|x|zz|o)es$/.test(v)) v = v.slice(0, -2);
  else if (/[^s]s$/.test(v)) v = v.slice(0, -1);
  v = v.replace(/e$/, '');
  return v.length >= 3 ? v : '';
}
// a few verbs a plan routinely says in other words (a REVIEW only: none of this blocks)
const SAME_ACT = [
  ['arriv', 'enter', 'pull', 'walk', 'step', 'come', 'appear', 'reach', 'cross', 'approach', 'drive'], ['leav', 'exit', 'walk', 'go', 'head', 'step', 'cross', 'turn', 'disappear'], ['enter', 'arriv', 'walk', 'step', 'come'],
  ['look', 'glanc', 'star', 'gaz', 'watch', 'eye', 'turn', 'study', 'fix', 'meet'], ['watch', 'look', 'star', 'gaz', 'eye', 'study'], ['stand', 'wait', 'stay', 'remain', 'plant', 'stop', 'hold', 'stand'], ['sit', 'seat'],
  ['tak', 'pick', 'grab', 'lift', 'accept', 'pull', 'draw', 'hold'], ['put', 'set', 'plac', 'lay', 'drop', 'rest', 'slid'], ['set', 'put', 'plac', 'lay', 'drop', 'rest', 'slid'], ['plac', 'put', 'set', 'lay', 'drop', 'rest', 'slid'],
  ['show', 'hold', 'rais', 'turn', 'lift', 'tilt'], ['giv', 'hand', 'pass', 'offer', 'hold'], ['hand', 'giv', 'pass', 'offer', 'hold'], ['walk', 'step', 'cross', 'mov', 'head', 'stride'], ['mov', 'step', 'walk', 'shift', 'lean'],
  ['answer', 'repl', 'speak', 'say'], ['hug', 'hold', 'embrac', 'wrap', 'pull'], ['carr', 'hold', 'lift', 'bring'], ['bring', 'carr', 'hold', 'set'],
];
const wordsIn = (text) => String(text ?? '').toLowerCase().match(/[\p{L}][\p{L}'’-]*/gu) ?? [];
export const keepsVerb = (text, stem) => {
  if (!stem) return true;
  const alt = [stem, ...SAME_ACT.filter((g) => g[0] === stem).flatMap((g) => g.slice(1))];
  return wordsIn(text).some((w) => alt.some((s) => w.startsWith(s)));
};
const OFF_RE = /\b(?:off[- ]?(?:screen|frame|camera)|out of (?:the )?(?:frame|shot|sight)|outside (?:of )?(?:the )?(?:frame|shot)|not in (?:the )?(?:frame|shot)|beyond (?:the )?(?:frame|shot)|unseen)\b/i;
const tagRe = (tags) => new RegExp(`(?:${tags.map(esc).join('|')})(?![A-Za-z0-9-])`);
/** the part of a sentence that is about one tag: from the tag to the next tag ("@CHAR-DANE shoves forward … at " in "… at @CHAR-ROSA off frame") */
const tagChunks = (sentence, tags) => {
  const parts = String(sentence).split(/(?=@[A-Z][A-Z0-9-]*)/);
  return parts.filter((p) => new RegExp(`^(?:${tags.map(esc).join('|')})(?![A-Za-z0-9-])`).test(p));
};
/** the verb touches another person: a contact verb with a person right after it ("takes Marisol's hand", "hugs her"), not "shoves forward" */
function touchesPerson(h, people) {
  const verb = h.verb.replace(/^(?:(?:quietly|slowly|gently|silently|carefully|firmly|tightly|still|just)\s+)+/, '');
  if (!CONTACT_RE.test(verb)) return false;
  const v = verb.split(/\s+/)[0];
  const at = h.sentence.search(new RegExp(`(?<![\\p{L}])${esc(v)}(?![\\p{L}])`, 'u'));
  if (at < 0) return false;
  const rest = h.sentence.slice(at + v.length).replace(/^\s+(?:out|up|over|back|down)\b/, '');
  const others = people.filter((p) => p.id !== h.id).flatMap((p) => p.names);
  return /^\s+(?:him|her|them)\b(?!\s+(?:own|phone|bag|keys|coat|hand|hands|cart|car|van|drink|glass|cup|plate))/.test(rest) || (others.length > 0 && new RegExp(`^\\s+(?:${others.map((n) => nameRe(n).source).join('|')})`, 'u').test(rest));
}
const ownedBeats = (seg) => new Set((seg?.cuts ?? []).flatMap((c) => { const [a, b] = Array.isArray(c?.beats) ? c.beats : [0, -1]; return Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => a + k); }));
const HEARD_CHANNELS = ['on_phone', 'speakerphone', 'off_screen'];
/** only heard in this scene (every line of theirs is a phone / speaker / off-screen line, a voice-over or an internal voice): never asked to be on screen */
export const heardOnlyIn = (scene, id) => { const ls = (scene?.beats ?? []).filter((x) => (x.kind === 'line' || x.kind === 'voice') && x.speaker === id); return ls.length > 0 && ls.every((x) => x.voiceover || HEARD_CHANNELS.includes(x.channel) || x.kind === 'voice'); };
const isCastOrNote = (t) => /^\s*(?:>|\**\s*Characters\s*:)/i.test(String(t ?? ''));

/** pin source/script-presence.json { "scriptPresence": 1 } (R3; the template pins it for new films; a film without the file is gated as before) */
export const scriptPresenceOn = (input) => Number(input?.scriptPresence) >= 1;

/**
 * G1 (R3): the people the script's action beats of this segment put in the scene as the subject of an action, checked against the plan of the SEGMENT.
 * @param seg    plan segment ({ id, scene, cuts, offFrame? })
 * @param input  omni input (characters, scenes)
 * @param scene  the segment's scene
 * @param opts   { maxRefs: 7, refs: number of reference images of the segment as planned }
 * @returns { errors: [message], reviews: [{ seg, who, beat, kind, text }], hits: [{ who, beat, verb, sentence, state }] }
 *   errors   go to the existing FIX loop (gate performance): a subject with no reference in the segment; a subject listed but whose action is gone; a contact action written off frame
 *   reviews  never block: what code cannot decide (an action verb not found in the plan's words for that person, a subject written off frame, a person kept off frame at the 7-image limit)
 */
export function scriptPresenceIssues(seg, input, scene, { maxRefs = 7, refs = null } = {}) {
  const errors = [];
  const reviews = [];
  const hits = [];
  if (!seg || !scene) return { errors, reviews, hits };
  const sid = seg.id ?? '?';
  const cuts = seg.cuts ?? [];
  const owned = ownedBeats(seg);
  const chars = new Map((input?.characters ?? []).map((c) => [c.id, c]));
  const people = (scene.characters ?? []).filter((id) => chars.has(id) && !heardOnlyIn(scene, id)).map((id) => ({ id, names: namesOf(chars.get(id)) })).filter((p) => p.names.length);
  const listed = new Set(cuts.flatMap((c) => c?.characters ?? []));
  const nRefs = refs ?? 1 + listed.size + new Set(cuts.flatMap((c) => c?.props ?? [])).size;
  const waivers = Array.isArray(seg.offFrame) ? seg.offFrame : [];
  const narrative = input?.promptStyle === 'narrative'; // protocol.narrativeOn: the delivered prompt leaves the camera to the model (branch B)
  const actionSentences = cuts.flatMap((c) => String(c?.action ?? '').split(/(?<=[.;!?])\s+/)).map(clean).filter(Boolean);
  const seen = new Set();
  for (const b of (scene.beats ?? []).filter((x) => owned.has(x.n) && x.kind === 'action' && !isCastOrNote(x.text))) {
    for (const h of actionSubjects(b.text, people)) {
      const key = `${h.id}|${b.n}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const quote = h.sentence.length > 110 ? `${h.sentence.slice(0, 109)}…` : h.sentence;
      const stem = verbStem(h.verb);
      const contact = touchesPerson(h, people);
      const tags = ['@' + h.id, ...(chars.get(h.id)?.outfits ?? []).map((o) => '@' + o.id)];
      const hit = (state) => hits.push({ who: h.id, beat: b.n, verb: h.verb, sentence: h.sentence, state });
      if (!listed.has(h.id)) {
        const w = waivers.find((x) => x?.who === h.id && (x.beat == null || Number(x.beat) === b.n));
        if (w && clean(w.why) && nRefs >= maxRefs && !contact) {
          reviews.push({ seg: sid, who: h.id, beat: b.n, kind: 'OFF-FRAME-AT-LIMIT', text: `beat ${b.n} ("${quote}"): ${h.id} is kept off the reference list at the ${maxRefs}-image limit (offFrame: "${clean(w.why)}"); check that the action is still told in the segment's action words` });
          hit('off-frame-at-limit');
          continue;
        }
        hit('missing');
        const why = w && clean(w.why)
          ? (contact ? ` The offFrame entry is refused: "${h.verb}" touches someone or something on screen, so ${h.id} is in the picture (a hand at least).` : ` The offFrame entry is refused: the segment has ${nRefs}/${maxRefs} reference images, so there is room for ${h.id}.`)
          : '';
        const limit = nRefs >= maxRefs
          ? ` The segment already has ${nRefs}/${maxRefs} images: free one (a prop reference the action does not need), or, when every image is needed and the action does not touch anyone on screen, add offFrame: [{ who: '${h.id}', beat: ${b.n}, why: '…' }] to the segment and tell the action in words; never drop the action.`
          : '';
        errors.push(`${sid}: beat ${b.n} of the script ("${quote}") has ${h.id} do this in the scene, and no cut of this segment lists ${h.id} - the segment would have no reference for them and the model would draw a stranger or drop the action. List ${h.id} in the characters of the cut that carries beat ${b.n} (with a performance entry; partial: true when only part of them is seen) and keep "${h.verb}" in that cut's action. This fixes who is in the scene, not the camera: ${narrative ? 'the model still chooses the angles and the cuts' : 'no size, angle or cut is asked for'}.${limit}${why} (script-presence, R3)`);
        continue;
      }
      if (!stem) { hit('ok'); continue; } // placed without a verb ("Vivian in an armchair"): being attached is what the beat asks
      const named = actionSentences.filter((s) => tagRe(tags).test(s));
      // what the delivered prompt says about this person: the action, the performance, the looks, the opening and closing states. With the narrative prompt (source/prompt-style.json)
      // the composition and the camera fields are not delivered, so they do not count; with the timed shot prompt they are delivered and count too
      const shotText = narrative ? [] : cuts.flatMap((c) => [c?.composition, c?.cameraPosition, c?.focus]);
      const otherText = [...cuts.map((c) => c?.eyeline), seg.startState, seg.endState, ...shotText].flatMap((t) => String(t ?? '').split(/(?<=[.;!?])\s+/)).filter((s) => tagRe(tags).test(s));
      const perf = cuts.flatMap((c) => (c?.performance ?? []).filter((p) => p?.who === h.id)).map((p) => [p.stimulus, p.reaction, p.shift, p.response].join(' ')).join(' ');
      const own = (list) => list.flatMap((s) => tagChunks(s, tags)).join(' ');
      const kept = keepsVerb(`${own(named)} ${own(otherText)} ${perf}`, stem);
      if (named.length && named.every((s) => tagChunks(s, tags).every((ch) => OFF_RE.test(ch))) && !keepsVerb(perf, stem)) {
        if (contact) {
          hit('contact-off-frame');
          errors.push(`${sid}: beat ${b.n} of the script ("${quote}") has ${h.id} ${h.verb}: a touch the viewer must see, and every action sentence of this segment that names ${h.id} says they are out of the frame. Write the action with ${h.id} in the picture (partial: true when only a hand or an arm is seen); do not write it off frame (script-presence, R3)`);
          continue;
        }
        reviews.push({ seg: sid, who: h.id, beat: b.n, kind: 'SUBJECT-OFF-FRAME', text: `beat ${b.n} ("${quote}"): ${h.id} does this in the script and the plan writes them out of the frame; check the action is not lost` });
        hit('review');
        continue;
      }
      if (!named.length && !kept) {
        hit('action-lost');
        errors.push(`${sid}: beat ${b.n} of the script ("${quote}") has ${h.id} ${h.verb}; ${h.id} is listed, but no action of this segment names ${h.id} and their performance does not carry it - the delivered prompt tells the model what each person does only through the action and the performance, so the action would be lost. Write it in the action of the cut that carries beat ${b.n}, with ${tags[0]} (script-presence, R3)`);
        continue;
      }
      if (!kept) {
        reviews.push({ seg: sid, who: h.id, beat: b.n, kind: 'VERB-NOT-FOUND', text: `beat ${b.n} ("${quote}"): ${h.id} is named in the action, but the word "${h.verb.split(/\s+/)[0]}" (or its stem) is not in the action or performance written for them; check the action is kept in other words` });
        hit('review');
        continue;
      }
      hit('ok');
    }
  }
  // gates join the messages of a gate with '; ' and the build splits them back by segment id: no message may carry '; ' itself
  return { errors: errors.map((m) => m.replace(/;\s+/g, ', ')), reviews: reviews.map((r) => ({ ...r, text: r.text.replace(/;\s+/g, ', ') })), hits };
}

/** planning/SCRIPT-PRESENCE.md: what the gate refused (already a FIX item), what a person should look at, and the weak signals (counted, listed last) */
export function scriptPresenceMarkdown(r) {
  const n = (s) => r.hits.filter((h) => h.state === s).length;
  const strong = r.reviews.filter((x) => x.kind !== 'VERB-NOT-FOUND');
  const weak = r.reviews.filter((x) => x.kind === 'VERB-NOT-FOUND');
  const L = ['# Người kịch bản đặt làm chủ ngữ hành động ↔ segment (R3, source/script-presence.json)', '',
    `${r.hits.length} lượt nhân vật là chủ ngữ của câu hành động trong các beat mà segment đảm nhận. Đạt: ${n('ok')} · thiếu ảnh/tag trong segment: ${n('missing')} · có tag nhưng mất hành động: ${n('action-lost')} · hành động chạm người khác bị ghi ngoài khung: ${n('contact-off-frame')} · ngoài khung ở giới hạn 7 ảnh (offFrame): ${n('off-frame-at-limit')}.`,
    'Kiểm theo SEGMENT, không theo cut: prompt narrative của nhánh B để model tự chọn góc máy và điểm cắt; luật này chỉ đòi người đó có ảnh trong segment và hành động của họ còn trong chữ của segment.', ''];
  L.push(`## Lỗi gate (đã đưa vào FIX): ${r.errors.length}`, '');
  for (const e of r.errors) L.push(`- ${e}`);
  if (!r.errors.length) L.push('Không có.');
  L.push('', `## Cần người kiểm (không chặn): ${strong.length}`, '', 'Code không tự quyết được: người là chủ ngữ hành động nhưng plan ghi ngoài khung, hoặc được giữ ngoài danh sách ảnh vì segment đã đủ 7 ảnh.', '');
  for (const x of strong) L.push(`- ${x.seg} · ${x.kind} · ${x.text}`);
  if (!strong.length) L.push('Không có.');
  L.push('', `## Tín hiệu yếu (không chặn): ${weak.length}`, '', 'Người có tag và được nêu trong action, nhưng động từ của kịch bản không xuất hiện nguyên gốc trong chữ của plan. Đo trên Street: phần lớn là diễn đạt lại ("strikes the gavel" → "brings it down"), nên chỉ để tra khi nghi ngờ.', '');
  for (const x of weak) L.push(`- ${x.seg} · ${x.text}`);
  if (!weak.length) L.push('Không có.');
  return `${L.join('\n')}\n`;
}
