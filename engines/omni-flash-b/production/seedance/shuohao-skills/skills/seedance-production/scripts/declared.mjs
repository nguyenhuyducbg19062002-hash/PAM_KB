// Declared references (omni-prompt/4, pinned by input.declaredReferences from source/reference-declaration.json; decided by the owner 2026-10-29).
//
// The compiler writes every prompt with reference TAGS (@CHAR-ELENA, @LOC-CHURCH): the gates, the audits and the round trip all read that canonical text.
// With the pin on, the text that is DELIVERED is that same prompt rewritten once, by code, in this form:
//
//   REFERENCE BINDING
//   @CHAR-DOMINIC = Dominic (man, 35 years old).
//   @CHAR-ELENA = Elena (woman, 25 years old).
//   @LOC-CHURCH = the church.
//   <the preservation sentences of the canonical binding, unchanged>
//
// and every later mention of a reference is its assigned name ("Elena kisses Dominic"), never the id. The declarations are in alphabetical order of id, and the
// attachment order of the images is the same order (buildManifest sorts the manifest when the pin is on), so declaration n is image n.
// Nothing else in the prompt is touched: sections, timings, dialogue text, rules.

import { indexInput } from './planner.mjs';
import { mayMove, moversOf, onlyMoversMove, stagingChecksOn } from './stagingchecks.mjs';
import { sepStyle, sepStyleOn } from './sepstyle.mjs';

export const declaredOn = (input) => Number(input?.declaredReferences) >= 1;

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const lowerThe = (s) => s.replace(/^The /, 'the ');
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TAG_LEFT = /@(?:CHAR|LOC|PROP)-/;

/** Alphabetical order of reference ids; keyframes (no id) stay last, in cut order. */
export const sortedManifest = (items) => {
  const refs = items.filter((m) => m.kind !== 'keyframe').sort((a, b) => (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0));
  return [...refs, ...items.filter((m) => m.kind === 'keyframe')].map((m, i) => ({ ...m, attachment: i + 1 }));
};

/*
 * Identity lines (pin input.identityLines, source/identity-lines.json; Script Studio 2026-12-04, film IDEA_03_12_01). The 58 rendered clips swapped look-alike people
 * whenever two of them shared a segment: Grace and her coworker (one navy uniform for both, "woman, 49" / "woman, 45" in the text) in most of episode 1, Dylan's
 * bleached hair on his father in episode 3, a close-up taking the body of the shot before it. The declaration of a character then also says, in the spec's own
 * words (tools/look.mjs), the skin, the hair and the outfit of the reference that is attached; two people of the same gender are told apart in one line.
 */
export const identityLinesOn = (input) => Number(input?.identityLines) >= 1;
function identityText(input, ch, m) {
  if (!identityLinesOn(input)) return '';
  const look = ch?.look ?? {};
  const outfit = m.outfit ? (ch?.outfits ?? []).find((o) => o.code === m.outfit)?.look ?? {} : {};
  const hair = clean(outfit.hair ?? look.hair);
  const wear = clean(outfit.outfit ?? look.outfit);
  const body = [clean(look.skin), hair].filter(Boolean).join(', ');
  return [body, wear && `wearing ${wear.replace(/^(?:wearing|in)\s+/i, '')}`].filter(Boolean).join('; ');
}
/** "Grace and Coworker are two different women: …" for each pair of declared people of one gender (at most three lines, the closest look-alikes first) */
export function apartLines(decls) {
  const people = decls.filter((d) => d.kind === 'character' && d.who && d.gender);
  const words = (s) => new Set((String(s).toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !['wearing', 'with', 'from', 'over', 'under'].includes(w)));
  const pairs = [];
  for (let i = 0; i < people.length; i += 1) for (let j = i + 1; j < people.length; j += 1) {
    const a = people[i]; const b = people[j];
    if (a.gender !== b.gender) continue;
    const A = words(a.who); let shared = 0;
    for (const w of words(b.who)) if (A.has(w)) shared += 1;
    pairs.push({ a, b, shared });
  }
  const plural = (g) => ({ woman: 'women', man: 'men', girl: 'girls', boy: 'boys' }[g] ?? 'people');
  return pairs.filter((p) => p.shared >= 2).sort((x, y) => y.shared - x.shared).slice(0, 3)
    .map(({ a, b }) => `${a.name} and ${b.name} are two different ${plural(a.gender)} (${a.name}: ${a.who.split('; ')[0]}; ${b.name}: ${b.who.split('; ')[0]}); never swap or blend their faces, hair or clothes.`);
}

/** "Subject: @CHAR-X — <skin, hair; wearing …>." for a close shot of exactly one person seen whole (not a shoulder), '' otherwise. IDEA01 025 / 026: a close-up right after
 * another person's shot took that person's body (June's cardigan on Grace, Dylan's hoodie on Grace). */
export function subjectLine(input, manifest, cut) {
  const partial = new Set((cut?.performance ?? []).filter((p) => p?.partial).map((p) => String(p.who ?? '').replace(/^@/, '')));
  const ids = [...new Set(cut?.characters ?? [])].filter((id) => !partial.has(id) && ![...partial].some((p) => p.startsWith(`${id}-`)));
  if (ids.length !== 1) return '';
  const m = manifest.find((x) => x.kind === 'character' && (x.characterId ?? x.id) === ids[0]);
  if (!m) return '';
  const text = identityText(input, indexInput(input).chars.get(ids[0]), m);
  return text ? `Subject: ${m.tag}, the same person as declared: ${text}.` : '';
}

/** The hair in a few words, up to the word "hair" ("short white hair" of "short white hair in loose soft curls"): the prompt has 5,000 characters. '' when none. */
export const hairCore = (h) => {
  const x = clean(h).split(/,\s*|;\s*/)[0];
  const m = x.match(/^(.{0,40}?\bhair)\b/i);
  return m ? m[1] : x.split(/\s+/).slice(0, 5).join(' ');
};

/**
 * "Clothes in this shot: @A in <outfit>; @B in <outfit>; each keeps their own clothes …" for a medium or wider cut that lists two or more people of one gender
 * (identity lines pin). PAM test the-spare-key 005 (2026-12-08): a wide shot of two women, one running in past the lens, was drawn with the seated landlady in the
 * tenant's blue scrubs and white sneakers — only a close shot of ONE person restated who wears what (subjectLine), a shot of several restated nothing.
 */
export function castLine(input, manifest, cut) {
  if (!identityLinesOn(input)) return '';
  const ix = indexInput(input);
  const people = [...new Set(cut?.characters ?? [])].map((id) => {
    const m = manifest.find((x) => x.kind === 'character' && (x.characterId ?? x.id) === id);
    const ch = ix.chars.get(id);
    if (!m || !ch) return null;
    const outfit = m.outfit ? (ch.outfits ?? []).find((o) => o.code === m.outfit)?.look ?? {} : {};
    // the main garment only (first clause): enough to tell two people apart in the shot, the full outfit is already in REFERENCE BINDING
    const main = clean(outfit.outfit ?? ch.look?.outfit).replace(/^(?:wearing|in)\s+/i, '').split(/,\s*|;\s*/)[0];
    // footwear too (PAM test the-spare-key 009: the landlady in her hospital bed wore the tenant's white sneakers): an outfit reference takes the outfit's own
    // footwear only, never the base outfit's (her pumps do not go with the hospital gown)
    const foot = clean(m.outfit ? outfit.footwear : ch.look?.footwear);
    const wear = main && foot && !main.toLowerCase().includes(foot.toLowerCase()) ? `${main}, ${foot}` : main;
    // and the hair in a few words (PAM test the-last-ferry 016, both runs: the aunt took the young woman's curly bob in a shot of both women)
    const hair = hairCore(outfit.hair ?? ch.look?.hair);
    return wear ? { tag: m.tag, gender: clean(ch.look?.gender), wear: hair ? `with ${hair}, in ${wear}` : `in ${wear}` } : null;
  }).filter(Boolean);
  const shared = people.filter((p) => p.gender && people.filter((q) => q.gender === p.gender).length >= 2);
  if (shared.length < 2) return '';
  return `Clothes in this shot: ${shared.map((p) => `${p.tag} ${p.wear}`).join('; ')}; each keeps their own hair and clothes for the whole shot.`;
}

/**
 * "One person, once: @X appears in this shot only as described here; the back and shoulder … are gone …" for a cut that shows whole a person who was seen
 * only in part (performance partial: a back, a shoulder in the foreground) in the cut before. PAM test the-recipe-box 005 (2026-12-08): a shot past Marta's
 * back toward her daughters, then a shot of Marta's face — the model kept her back in the foreground and drew two Martas. '' when nobody is in that case.
 */
export function onceLine(manifest, prev, cut) {
  const partialOf = (c) => new Set((c?.performance ?? []).filter((p) => p?.partial).map((p) => String(p.who ?? '').replace(/^@/, '')));
  const partialNow = partialOf(cut);
  const faced = [...partialOf(prev)].filter((w) => (cut?.characters ?? []).includes(w) && !partialNow.has(w));
  if (!faced.length) return '';
  const tagW = (w) => manifest.find((x) => x.kind === 'character' && (x.characterId ?? x.id) === w)?.tag ?? `@${w}`;
  const who = faced.map(tagW).join(' and ');
  const clear = partialNow.size ? '' : `, and nobody stands between the camera and ${faced.length > 1 ? 'them' : who}`;
  return `One person, once: ${who} ${faced.length > 1 ? 'appear' : 'appears'} in this shot only as described here; the back and shoulder that were in the foreground of the shot before are gone${clear}.`;
}

/** "Who moves: only @A moves across the floor in this shot (…); @B and @C stay on their own spots …" for a cut whose action sends some of its people walking or
 * running while others stay (stagingchecks.mjs moversOf; IDEA01 037, 038, 047), '' otherwise. */
export function moverLine(input, manifest, cut) {
  const ix = indexInput(input);
  const movers = moversOf(cut?.action, (id) => ix.chars.get(id)?.look?.gender).filter((id) => (cut?.characters ?? []).includes(id));
  const others = [...new Set(cut?.characters ?? [])].filter((id) => !movers.includes(id));
  if (!movers.length || !others.length || others.some((id) => mayMove(cut?.action, id))) return '';
  // called still only when the author's words say so: the one the walk goes to ("hurries to @B", "rushes at @B") or a person the action keeps in place ("@B stays
  // where he stands", "@B waits", "@B keeps her seat"); a person the action does not speak of is not promised anything (IDEA01 audit 053, 155, 273: "Dylan stays"
  // while his back disappears into the hall, "Blonde … meets her")
  const action = String(cut?.action ?? '');
  const esc = (id) => id.replace(/-/g, '\\-');
  const certain = onlyMoversMove(action, (id) => ix.chars.get(id)?.look?.gender);
  const still = certain ? others : others.filter((id) => new RegExp(`\\b(?:to|toward|towards|at|up to|over to|beside|under)\\s+(?:@${esc(id)}(?![A-Z0-9-])|[^,;.]{0,20}@${esc(id)}['’]s\\b)`).test(action)
    || new RegExp(`@${esc(id)}(?![A-Z0-9-])[^,;.]{0,25}\\b(?:stays|stand(?:s)? where|remains|waits|keeps (?:his|her|their) (?:seat|place|ground|arms)|sits|is seated|stands rigid|stands with|holds (?:his|her|their) ground|does not move)\\b`).test(action));
  const tagOf = (id) => manifest.find((x) => x.kind === 'character' && (x.characterId ?? x.id) === id)?.tag ?? `@${id}`;
  const list = (ids) => (ids.length < 2 ? tagOf(ids[0]) : `${ids.slice(0, -1).map(tagOf).join(', ')} and ${tagOf(ids.at(-1))}`);
  const many = (ids, one, more) => (ids.length > 1 ? more : one);
  if (!still.length) return '';
  return `Who moves: ${list(movers)} ${many(movers, 'moves', 'move')} across the floor in this shot, exactly as the action says; ${list(still)} ${many(still, 'stays', 'stay')} on ${many(still, 'that spot', 'their own spots')} and ${many(still, 'does', 'do')} not walk, run or come toward anyone (turning, rising or sitting in place is allowed).`;
}

/** { tag, id, kind, name, declaration } for every attached reference (no keyframes), in manifest order. */
export function declarations(input, manifest) {
  const ix = indexInput(input);
  const refs = manifest.filter((m) => m.kind !== 'keyframe');
  const firstNames = refs.filter((m) => m.kind === 'character').map((m) => clean(ix.chars.get(m.characterId ?? m.id)?.name).split(/\s+/)[0].toLowerCase());
  return refs.map((m) => {
    if (m.kind === 'character') {
      const ch = ix.chars.get(m.characterId ?? m.id);
      const full = clean(ch?.name);
      const first = full.split(/\s+/)[0];
      const name = firstNames.filter((f) => f === first.toLowerCase()).length > 1 ? full : first; // two people who share a first name are called by their full names
      const look = ch?.look ?? {};
      const gender = clean(look.gender);
      const age = look.minor === true ? clean(look.ageYears) : clean(ch?.profile?.age);
      const bits = [gender, age && `${age} years old`].filter(Boolean);
      const who = identityText(input, ch, m);
      return { tag: m.tag, id: m.id, kind: m.kind, name, gender, who, declaration: `@${m.id} = ${name}${bits.length ? ` (${bits.join(', ')})` : ''}${who ? `: ${who}` : ''}.` };
    }
    const ent = (m.kind === 'location' ? ix.locs : ix.props).get(m.id);
    const phrase = lowerThe(clean(ent?.profile?.declare?.phrase ?? ent?.name ?? m.id));
    return { tag: m.tag, id: m.id, kind: m.kind, name: phrase, declaration: `@${m.id} = ${phrase}.` };
  });
}

/** Replace every occurrence of every tag in `text` by its assigned name (capitalised at the start of a sentence or a line). */
export function nameTags(text, decls) {
  let out = text;
  for (const d of [...decls].sort((a, b) => b.tag.length - a.tag.length)) {
    out = out.replace(new RegExp(`( ?)${escapeRe(d.tag)}(?![A-Za-z0-9-])`, 'g'), (_, sp, at, whole) => {
      const before = whole.slice(0, at);
      if (d.kind !== 'character' && sp) { const e = echoOf(before, d.name); if (e != null) return e; }
      return sp + (/(?:^|\n|- |[.!?:]\s+)$/.test(before + sp) ? d.name[0].toUpperCase() + d.name.slice(1) : d.name);
    });
  }
  return applyMarks(out);
}

/*
 * IDEA_03_12_01 (2026-12-04): the plan authors write a prop as their own words followed by its tag ("the food container @PROP-FOOD-CONTAINER", "her shoes
 * @PROP-GRACE-OLD-SHOES"), so naming the tag gave "the food container the food container", "her shoes the old black work shoes" (about a thousand times in
 * 328 prompts). A prop or place tag that directly follows the author's own noun phrase for it is not named twice:
 *   - the author's head noun is the name's (bag / brown luggage bag, phone / smartphone, keys / pickup truck keys): the author's words stay, the tag goes;
 *   - the name lists several things (a group reference, "the bars, rest chair and water cup"): the author's words stay, the tag goes;
 *   - else, a phrase that starts with an article or a possessive becomes the name ("the cup of coffee" -> "the white porcelain coffee cup",
 *     "her mug" -> "her white porcelain coffee cup").
 * A tag after a verb or a preposition ("holding @PROP-X", "on @LOC-Y") is named as before.
 */
const ARTICLES = new Set(['the', 'a', 'an', 'this', 'that', 'these', 'those', 'one', 'two', 'three', 'four', 'five', 'six', 'some', 'several']);
const POSSESSIVES = new Set(['her', 'his', 'their', 'its', 'my', 'your', 'our']);
const BREAKS = new Set(['and', 'or', 'but', 'nor', 'with', 'without', 'of', 'in', 'on', 'at', 'by', 'to', 'from', 'into', 'onto', 'beside', 'behind', 'toward',
  'towards', 'over', 'under', 'near', 'past', 'across', 'through', 'around', 'against', 'up', 'down', 'off', 'out', 'is', 'are', 'was', 'were', 'be', 'as', 'like',
  'for', 'than', 'then', 'while', 'where', 'when', 'who', 'which', 'holds', 'holding', 'held', 'grips', 'gripping', 'carries', 'carrying', 'takes', 'taking',
  'puts', 'putting', 'sets', 'setting', 'lifts', 'lifting', 'picks', 'picking', 'pushes', 'pushing', 'pulls', 'pulling', 'drops', 'dropping', 'opens',
  'opening', 'closes', 'closing', 'snatches', 'grabs', 'hands', 'passes', 'shows', 'showing', 'reads', 'reading', 'looks', 'looking', 'stares', 'staring',
  'touches', 'touching', 'raises', 'lowers', 'sweeping', 'clutches', 'clutching', 'wipes', 'wiping', 'cradles', 'cradling']);
const singular = (w) => w.replace(/(?:es|s)$/, '');
const headOf = (phrase) => (String(phrase).toLowerCase().match(/[a-z]+/g) ?? []).at(-1) ?? '';
const sameHead = (a, b) => Boolean(a && b) && a.length >= 3 && b.length >= 3 && (singular(b).endsWith(singular(a)) || singular(a).endsWith(singular(b)));
const MARK = '\u0001';
/** '' (drop the tag), a marked rewrite of the author's phrase, or null (name the tag as before) */
function echoOf(before, name) {
  const m = before.match(/(?:[A-Za-z][A-Za-z'’-]*\s+){0,6}[A-Za-z][A-Za-z'’-]*$/);
  if (!m) return null;
  const toks = [...m[0].matchAll(/[A-Za-z][A-Za-z'’-]*/g)];
  const low = (i) => toks[i][0].toLowerCase();
  const last = low(toks.length - 1);
  if (BREAKS.has(last) || ARTICLES.has(last) || POSSESSIVES.has(last)) return null;
  let start = -1; // back from the tag to an article or a possessive ("Chloe's"), never across a verb or a preposition
  for (let i = toks.length - 1; i >= 0; i -= 1) {
    if (ARTICLES.has(low(i)) || POSSESSIVES.has(low(i)) || /['’]s$/.test(low(i))) { start = i; break; }
    if (BREAKS.has(low(i)) && low(i) !== 'of') break; // "the cup of coffee", "the bottle of painkillers" are one phrase
  }
  if (sameHead(last, headOf(name))) return '';
  if (start < 0) return null;
  if (/,| and /.test(name)) return '';
  const det = low(start);
  const named = POSSESSIVES.has(det) || /['’]s$/.test(det) ? `${toks[start][0]} ${name.replace(/^the /i, '')}` : name;
  return `${MARK}${m[0].length - toks[start].index}${MARK}${named}`;
}
/*
 * IDEA_03_12_01 (2026-12-04, segments 051, 053, 055): the prop-persistence and cast gates make the author say where a pinned prop is in every wide cut, and when
 * it is not in the picture the author writes "the shoes @PROP-X are out of the frame". The gates read that canonical text and keep it; the delivered prompt
 * does not: a thing named in a shot is a thing the model draws, and the old shoes were drawn at Grace's feet and on the sofa. A clause of a line that only says
 * a THING (no person tag) is out of the frame is left out of the delivered text; a person who is off frame is still said so (the model otherwise brings them in).
 */
const OFF_FRAME_CLAUSE = /\b(?:is|are|stays?|remains?|lies|lie|sits?|stands?)\s+(?:\w+\s+)?out of (?:the )?(?:frame|shot|picture)\b|\boff[- ]?frame\b|\bout of (?:the )?(?:frame|shot)\b/i;
export function dropOffFrameThings(text) {
  return String(text).split('\n').map((line) => {
    if (!line.includes(';') && !/^[A-Z][a-z ]+: /.test(line)) return line;
    if (line.startsWith('- ') || line.includes('"')) return line; // dialogue
    const head = line.match(/^[A-Z][A-Za-z ]+: /)?.[0] ?? '';
    const parts = line.slice(head.length).split(/;\s+/);
    const keep = parts.filter((p) => !(OFF_FRAME_CLAUSE.test(p) && !/@CHAR-/.test(p) && /\b(?:is|are)\b[^;]*out of (?:the )?frame/i.test(p) && /@PROP-|^(?:the|her|his|their|a|an)\s/i.test(p.trim())));
    if (keep.length === parts.length || !keep.length) return line;
    return head + keep.join('; ');
  }).join('\n');
}

/*
 * Plain words for the video model (pin stagingChecks; IDEA01 audit 2026-12-04, segments 041, 042, 053-055, 259-274, 159):
 *   - compass words of the staging ("the north-east corner", "one step west", "facing west", "a step to the north… looking south") mean nothing to the model: the
 *     corner / the end / the wall stay, the direction goes; "a step west" is "a step aside";
 *   - "Static locked-off shot" next to "Stability: Slight handheld shake" is two orders: the camera does not pan or travel and is held by hand.
 * Dialogue lines are never touched.
 */
const COMPASS = '(?:north|south|east|west)(?:-(?:east|west))?';
export function plainWords(text) {
  return String(text).split('\n').map((line) => {
    if (line.startsWith('- ') && line.includes('"')) return line;
    return line
      .replace(new RegExp(`\\b(the|its|a) ${COMPASS} (corner|wall|end|side|edge|half|window|doorway)\\b`, 'gi'), '$1 $2')
      .replace(new RegExp(`\\b(steps?|paces?) (?:to the )?${COMPASS}\\b`, 'gi'), '$1 aside')
      .replace(new RegExp(`,?\\s*\\b(?:facing|looking|turned|faces|looks) (?:to the )?${COMPASS}\\b`, 'gi'), '')
      .replace(new RegExp(`\\b(?:to|toward|towards) the ${COMPASS}\\b`, 'gi'), 'aside')
      .replace(new RegExp(`\\b(?:on|at|in) the ${COMPASS}\\b(?! of)`, 'gi'), '')
      .replace(/(\S) {2,}/g, '$1 ').replace(/ ([,;.])/g, '$1');
  }).join('\n').replace(/^Camera movement: Static locked-off shot(?=\nStability: (?:Slight handheld shake|Handheld))/gm, 'Camera movement: Static shot held by hand: no pan, no travel');
}

/** puts subjects[i] after the Composition line and movers[i] after the Action line of the i-th timed block of the TIMELINE ("[0-2.5s]"; the final hold is not a cut) */
function withSubjects(text, subjects, movers = []) {
  if (!subjects.some(Boolean) && !movers.some(Boolean)) return text;
  let cut = -1;
  const out = [];
  for (const l of String(text).split('\n')) {
    if (/^\[\d/.test(l)) cut += 1;
    out.push(l);
    if (cut >= 0 && subjects[cut] && /^Composition: /.test(l)) out.push(subjects[cut]);
    if (cut >= 0 && movers[cut] && /^Action: /.test(l)) out.push(movers[cut]);
  }
  return out.join('\n');
}

/** applies the rewrites of echoOf: MARK n MARK words replaces the n characters before the mark with the words */
function applyMarks(text) {
  let out = text;
  for (let i = out.indexOf(MARK); i >= 0; i = out.indexOf(MARK)) {
    const j = out.indexOf(MARK, i + 1);
    const from = Math.max(0, i - Number(out.slice(i + 1, j)));
    const head = out.slice(0, from);
    let rest = out.slice(j + 1);
    if (/(?:^|\n|- |[.!?:]\s+)$/.test(head)) rest = rest[0].toUpperCase() + rest.slice(1);
    out = head + rest;
  }
  return out;
}

/**
 * The delivered form of a canonical prompt: declarations replace the tag lines of REFERENCE BINDING, then every remaining tag becomes its name.
 * Throws when the prompt has no REFERENCE BINDING section or a tag survives, so a prompt that is not in the new form can never be written.
 */
/**
 * The screen direction of a segment (pin source/axis-rule.json; app patch 2026-12-04): for each pair of people who look at each other, who stays on the left
 * of the frame. The builder has already refused a cut that crosses the line (tools/space.mjs sceneAxisIssues), so the sentence is true of every shot.
 */
export function axisLine(sides = [], tagOf = (w) => `@${w}`) {
  const pairs = (sides ?? []).filter((x) => x?.left && x?.right).slice(0, 3);
  if (!pairs.length) return '';
  const one = ({ left, right }) => `${tagOf(left)} stays on the left of ${tagOf(right)} and looks toward frame right at them, ${tagOf(right)} looks toward frame left`;
  return `Screen direction (180-degree rule): ${pairs.map(one).join('; ')}. This holds in every shot, also when only one of them is in the frame: the camera never crosses to the other side of the line between them, and nobody swaps sides.`;
}

/** CONSTRAINTS lines that repeat one sentence per person become one sentence for all of them (app patch 2026-12-04, prompt length) */
export function mergeSilentLines(text) {
  const names = (xs) => (xs.length === 1 ? xs[0] : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
  const RULES = [
    [/^Outside the explicitly written dialogue, (.+?) does not add speech or silent mouthing\.$/, (xs) => `Outside the explicitly written dialogue, ${names(xs)} do not add speech or silent mouthing.`],
    [/^(.+?) does not speak\. Do not lip-sync or silently mouth words\. Breathing, swallowing and involuntary facial movement are allowed\.$/, (xs) => `${names(xs)} do not speak. Do not lip-sync or silently mouth words. Breathing, swallowing and involuntary facial movement are allowed.`],
  ];
  const lines = String(text).split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const rule = RULES.find(([re]) => re.test(lines[i]));
    if (!rule) { out.push(lines[i]); i += 1; continue; }
    const xs = [];
    while (i < lines.length && rule[0].test(lines[i])) { xs.push(lines[i].match(rule[0])[1]); i += 1; }
    out.push(xs.length > 1 ? rule[1](xs) : lines[i - 1]);
  }
  return out.join('\n');
}

/**
 * Composition clauses that only repeat the background the camera position of the same shot already gives (app patch 2026-12-04, prompt length: the author
 * copies the set-up's walls and doors into the composition). A clause that names a person (a tag) or holds a word the camera position does not have is kept.
 */
const STOP = new Set(['the', 'and', 'with', 'behind', 'them', 'him', 'her', 'his', 'its', 'their', 'into', 'onto', 'from', 'frame', 'beyond', 'over', 'under', 'deep', 'soft', 'out', 'focus', 'far', 'end', 'room']);
const contentWords = (s) => (String(s).toLowerCase().match(/[a-z]{3,}/g) ?? []).filter((w) => !STOP.has(w));
export function dropRepeatedBackground(text) {
  return String(text).split('\n').reduce((acc, line, i, lines) => {
    if (!line.startsWith('Composition: ')) { acc.push(line); return acc; }
    let k = i - 1;
    while (k >= 0 && !lines[k].startsWith('Camera position: ') && !/^\[/.test(lines[k])) k -= 1;
    const cam = k >= 0 && lines[k].startsWith('Camera position: ') ? new Set(contentWords(lines[k])) : null;
    if (!cam) { acc.push(line); return acc; }
    const clauses = line.slice('Composition: '.length).split(/;\s*/);
    const kept = clauses.filter((c) => {
      if (/@(?:CHAR|PROP)-/.test(c) || /\bpositions in this shot\b/i.test(c)) return true;
      const ws = contentWords(c);
      return ws.length < 3 || ws.some((w) => !cam.has(w));
    });
    acc.push(kept.length ? `Composition: ${kept.join('; ')}` : line);
    return acc;
  }, []).join('\n');
}

/* ---- prompt budget: copied from Script-Studio-2 (app patch 2026-12-04b + profile 2), PAM 2026-12-08: PAM prompts ran 9,300-17,000 characters, Seedance runs at most 5,000 ---- */
/**
 * Prompt budget (pin source/prompt-budget.json; app patch 2026-12-04b, renders of IDEA_03_12_01): the delivered prompts ran 1,765–3,718 words. Seedance asks for at
 * most 1,000 English words ("the model may ignore details and only focus on key points"), and the details the renders lost were exactly the ones buried in the long
 * text (who sits where, who has the back to the lens, who is out of the frame). This pass keeps every decision of the plan and drops what repeats or what the model
 * cannot show:
 *   - the "two different women (…descriptions…)" lines keep the warning, not a second copy of both descriptions (REFERENCE BINDING already has them)
 *   - "Inner state of …" lines (wants, hides, intensity numbers: not visible; the renders turned them into crying faces)
 *   - per-cut Performance keeps the visible reaction (or the response when no reaction is written), not stimulus / emotional shift
 *   - "X is not in the shot, off frame" clauses (naming an absent person drew that person into close shots)
 *   - Focus lines, and Lighting lines after the first cut
 *   - the eight fixed final-hold lines become one sentence
 *   - the global 180-degree sentence: it contradicted the per-shot positions (003, 004, 005, 006, 007, 027, 030); the side of every person is already written
 *     per shot, from the same geometry that refused the crossing cuts
 *   - a segment with no spoken line says so in AUDIO (030: a sobbed "I'm sorry" was invented)
 * Dialogue lines, section titles, time ranges and the held composition are never touched.
 */
export const FINAL_HOLD_SLIM = 'Hold this last shot to the very end of the video: the same camera, framing, set and people; no new cut, action, dialogue or camera movement; only subtle breathing.';
export const CLOSE_FRAMING = (size) => `Framing: stays a tight ${String(size).toLowerCase()} to the end, never wider.`;
export const NO_SPEECH_SLIM ='No one speaks in this clip: no words, whispers or sobbed phrases.';
export const NO_SPEECH_ON_SCREEN = 'Nobody in the picture speaks or moves their lips.';
/**
 * Profile 2: an indistinct voice is a sound, not a text. "A male voice is clearly audible through the speakerphone … His exact words are indistinct." came back
 * as a voice saying "indistinct compressed tone from phone speaker" (test 3, 003): the model voiced the description. The line names the sound only.
 */
export function murmurLine(l) {
  const m = String(l).match(/^(An? [^.]*?voice) is clearly audible ([^,.]+), [^.]*\.\s*(?:His|Her|The) exact words are indistinct\.(?: No additional intelligible dialogue\.)?$/);
  return m ? `${m[1]} murmurs ${m[2]}, faint and muffled, too low to make out a single word.` : l;
}
export const wordCount = (s) => (String(s).match(/\S+/g) ?? []).length;
export function slimPrompt(text, opts = {}) {
  const lines = String(text).split('\n');
  const out = [];
  let section = '';
  let inHold = false;
  let firstLight = false;
  let lastSize = '';
  const hasDialogue = lines.some((l) => /^- [^\n]*: "[^"]+"/.test(l));
  // a voice heard from a phone or from off-screen: "no one speaks" would contradict it (test 3, 003): only the people in the picture are silent
  const heard = lines.some((l) => /\bis clearly audible\b|\bvoice murmurs\b/.test(l));
  for (const raw of lines) {
    let l = raw;
    if (/^[A-Z][A-Z ]+$/.test(l)) { section = l; inHold = false; out.push(l); continue; }
    if (section === 'REFERENCE BINDING') {
      const m = l.match(/^(.+? and .+? are two different (?:women|men|people|girls|boys)) \(.*\); (never swap or blend their faces, hair or clothes\.)$/);
      if (m) l = `${m[1]}; ${m[2]}`;
    }
    if (section === 'SCENE STATE' && /^Inner state of /.test(l)) continue;
    if (section === 'TIMELINE') {
      const size = l.match(/^Shot size: (.+)$/);
      if (size) lastSize = size[1].split(' — ')[0].trim(); // the hour after ' — ' (pin time-of-day) is not part of the size
      if (l === '[final hold]') { inHold = true; out.push(l); continue; }
      if (inHold) {
        // app patch 2026-12-07 (IDEA _05_12_01: 29 clips widened the hold to a two-shot or cut away — 055, 070, 078, 081, 197): the hold names the size of the last shot
        if (/^Held composition: /.test(l)) out.push(opts?.v2 && lastSize ? l.replace(/^Held composition: /, `Held composition: same ${lastSize.toLowerCase()}, no wider: `) : l, FINAL_HOLD_SLIM);
        if (l === '') out.push(l);
        if (/^\[[\d.]+-[\d.]+s\]$/.test(l)) inHold = false; else continue;
      }
      if (/^Focus: /.test(l)) continue;
      if (/^Lighting: /.test(l)) { if (!firstLight) { firstLight = true; out.push(l); } continue; }
      if (/^Composition: /.test(l)) {
        const kept = l.slice('Composition: '.length).split(/;\s*/).filter((c) => !/\b(?:is|are) not in the shot, off frame\.?$/.test(c.trim()));
        if (kept.length) l = `Composition: ${kept.join('; ')}`;
        // app patch 2026-12-07 (IDEA _05_12_01: 32 close-ups came back as medium or over-the-shoulder shots — 104, 106, 122, 143, 145): a close shot says it stays tight
        if (opts?.v2 && /^(?:extreme )?close-up$/i.test(lastSize)) { out.push(l, CLOSE_FRAMING(lastSize)); continue; }
      }
      const p = l.match(/^- (.+?) — (.*)$/);
      if (p && !/"/.test(l)) {
        const field = (k) => (p[2].match(new RegExp(`(?:^|; )${k}: (.*?)(?=; (?:stimulus|visible reaction|emotional shift|response): |\\s*\\(seen only from behind|$)`)) ?? [])[1];
        const tail = (p[2].match(/(\s*\(seen only from behind[^)]*\))$/) ?? [])[1] ?? '';
        const keep = field('visible reaction') || field('response');
        if (keep) l = `- ${p[1]}: ${keep.trim()}${tail}`;
      }
    }
    if (section === 'CAMERA' && /^Screen direction \(180-degree rule\):/.test(l)) continue;
    out.push(l);
    if (section === 'AUDIO' && !hasDialogue && /^Natural diegetic ambience/.test(l)) out.push(heard ? NO_SPEECH_ON_SCREEN : NO_SPEECH_SLIM);
  }
  const slim = out.join('\n');
  const max = Number(opts?.maxChars) || 0;
  // pin source/prompt-style.json (sepstyle.mjs): the ceiling is measured on the form that is delivered (the owner's layout), not on this one
  const flatLength = (x) => flatLen(opts?.measure ? opts.measure(x) : x);
  // profile 2: the short form is the form, not a rescue (levels 2 and 4 and the v2 pass always run); only what is still over the ceiling is shortened further
  let t = opts?.v2 ? compressLevel(compressLevel(compressLevel(slim, 2), 4), 'v2') : slim;
  if (opts?.v2 && Array.isArray(opts.durations) && opts.durations.length) t = fitDuration(t, opts.durations);
  if (!max) return t;
  const levels = opts?.v2 ? [3, 5, 6, 7, 8] : [2, 3, 4, 5, 6, 7, 8];
  for (const level of levels) { if (flatLength(t) <= max) break; t = compressLevel(t, level); }
  if (flatLength(t) > max) t = compactPamLines(t);
  if (flatLength(t) > max) t = compactClothes(t);
  if (flatLength(t) > max) t = compactCloseHour(t, 1);
  if (flatLength(t) > max) t = compactCloseHour(t, 2);
  if (flatLength(t) > max) t = compactCloseHour(t, 3);
  return t;
}

/**
 * PAM level 11 (2026-12-09, time-of-day pin version 2): the hour on a close-up's size line, added for THE SECOND FACE (a daylit window behind a close-up of a
 * night scene), is the first thing to go when a prompt is still over the ceiling: step 1 keeps the hour word ("Close-up — night"), step 2 drops it from close-ups;
 * step 3 (still over: the hour now inherited by CONTINUOUS scenes put 7 of its 335 prompts 5-30 characters over) shortens the medium and wider cuts to the hour word.
 */
export function compactCloseHour(text, step) {
  return String(text).split('\n').map((l) => {
    const x = l.replace(/^(Shot size: (?:Extreme close-up|Close-up|Medium close-up)\b[^—\n]*?) — (night|dawn|dusk|evening)(?:, .*)?$/i, (m0, head, hour) => (step >= 2 ? head : `${head} — ${hour}`));
    return step >= 3 ? x.replace(/^(Shot size: [^—\n]+? — (?:night|dawn|dusk|evening)), .*$/i, '$1') : x;
  }).join('\n');
}

/**
 * PAM level 10 (2026-12-08): the "Clothes in this shot" line with each main garment to its core ("dark green waxed cotton field jacket" of "… with a corduroy
 * collar over a grey wool crew-neck sweater"), hair and footwear kept. Only for a prompt still over the ceiling after level 9: the hair and the hour added for
 * the-last-ferry 005 / 016 put seven of its eighteen prompts 6-150 characters over, and the full outfit is in REFERENCE BINDING already.
 */
export function compactClothes(text) {
  return String(text).split('\n').map((l) => {
    const m = l.match(/^Clothes in this shot: (.+?)(; each keeps their own (?:hair and )?clothes for the whole shot\.|\.)$/);
    if (!m) return l;
    const items = m[1].split('; ').map((it) => {
      const k = it.lastIndexOf(' in ');
      if (k < 0) return it;
      const [main, ...rest] = it.slice(k + 4).split(', ');
      return [`${it.slice(0, k + 4)}${main.split(/ (?:with|over|under) /)[0]}`, ...rest].join(', ');
    });
    return `Clothes in this shot: ${items.join('; ')}${m[2]}`;
  }).join('\n');
}

/**
 * PAM level 9 (2026-12-08): the lines PAM's engine writes itself (Who moves, Foreground figure, One person once, Clothes) in their short form, only for a prompt
 * still over the ceiling after levels 2-8. Every fact stays — who walks where, who stays, whose shoulder is on which edge, who appears once, who wears what —
 * only the explanations go. The test films ran 5,000-7,200 characters after levels 2-8, these lines alone 700-1,000 of them.
 */
export function compactPamLines(text) {
  return String(text).split('\n').map((l) => {
    let m = l.match(/^Who moves: only (.+?) moves? in this shot: (.+)\.$/);
    if (m) {
      const parts = m[2].split(/;\s*/).map((p) => p
        .replace(/^(.+?) is still on the way from the shot before and goes on to (.+?)(?: and reaches \2 before the shot ends|, still on the way when the shot ends)$/, '$1 keeps going to $2')
        .replace(/^(.+?) goes to (.+?) and reaches \2 before the shot ends$/, '$1 goes to $2')
        .replace(/^(.+?) goes to (.+?), still on the way when the shot ends$/, '$1 heads for $2')
        .replace(/ stays on that spot and does not walk, run or come toward anyone \(turning, rising or sitting in place is allowed\)$/, ' stays in place')
        .replace(/ stay on their own spots and do not walk, run or come toward anyone \(turning, rising or sitting in place is allowed\)$/, ' stay in place'));
      return `Who moves: ${parts.join('; ')}.`;
    }
    m = l.match(/^Who moves: nobody walks or runs in this shot; (.+?) (stays on that spot and does|stay on their own spots and do) not walk.*$/);
    if (m) return `Who moves: nobody; ${m[1]} ${m[2].startsWith('stays') ? 'stays' : 'stay'} in place.`;
    m = l.match(/^Foreground figure: the shoulder and back of the head in the foreground(?:, at the (left|right) edge of the frame,)? are (.+?)'s, .*?(?: The (left|right) side of the frame is open: .*)?$/);
    if (m) return `Foreground figure: the shoulder and back of the head${m[1] ? ` at the ${m[1]} edge` : ''} are ${m[2]}'s (same person and outfit as the reference), seen only from behind; nobody else in the foreground${m[3] ? `; the ${m[3]} side is open room` : ''}.`;
    m = l.match(/^(.*)One person, once: (.+?) appears? in this shot only as described here; .*$/);
    if (m) return `${m[1]}${m[2]} appear${/ and /.test(m[2]) ? '' : 's'} once only, as described here; the foreground of the shot before is gone.`;
    return l.replace(/; each keeps their own (?:hair and )?clothes for the whole shot\.$/, '.');
  }).join('\n');
}

/**
 * Character ceiling (pin source/prompt-budget.json maxChars; owner 2026-12-04: Seedance does not run a prompt over 5,000 characters). Each level runs only when
 * the prompt is still over the ceiling, and each keeps the dialogue words, the time ranges, the section titles, the held composition and who is in each shot:
 *   2  the fixed blocks in a few short sentences; the generic "Authoritative …" lines, Opening state (the first shot shows it), Lens, a static camera line,
 *      Sound lines and vocal acoustics; the "two different people" warnings in one sentence
 *   3  Eyeline lines; the camera position to its first clause; a reaction or a voice direction to its first clauses (about twelve words)
 *   4  a person's description to the whole look (skin, hair) plus the first two garments (the attached image carries the rest); Lighting; scene ambience; the mouth rules in
 *      one sentence (AUDIO already says nobody else speaks); the goal in one line
 *   5  a composition to its first clause plus the "positions in this shot" clause (an action is never shortened: it is the story beat)
 *   6  the per-person reactions of people who do not speak in the shot
 *   7  the held composition to about thirty words
 *   8  the scene description to about thirty words, no dramatic intent, the CAMERA paragraph and the final-hold sentence in their shortest form
 * A prompt still over the ceiling fails the prompt-budget gate (build-full-video-prompts.mjs), so nothing over it is ever delivered.
 */
/**
 * The video tool makes only some lengths (Omni 1.2 on Flow: 4/6/8/10/15 s). A 13 s prompt came back 15 s long and the model filled the two seconds with a shot
 * of its own (test 003: the pour shown twice). The requested duration becomes the next length the tool makes, and the LAST SHOT runs into the extra seconds
 * (its time range ends later), so the end is the same shot going on, never a gap. A prompt already at a made length, or longer than all of them, is unchanged.
 */
export function fitDuration(text, durations) {
  const m = String(text).match(/Requested duration: (\d+(?:\.\d+)?) seconds\./);
  if (!m) return text;
  const want = Number(m[1]);
  const to = durations.find((d) => d >= want - 1e-9);
  if (!to || to === want) return text;
  const lines = String(text).split('\n');
  const hold = lines.indexOf('[final hold]');
  let k = (hold > 0 ? hold : lines.length) - 1;
  while (k >= 0 && !/^\[[\d.]+-[\d.]+s\]$/.test(lines[k])) k -= 1;
  if (k < 0) return text;
  const fmt = (x) => String(Math.round(x * 100) / 100);
  lines[k] = lines[k].replace(/^\[([\d.]+)-([\d.]+)s\]$/, (_, a, b) => `[${a}-${fmt(Number(b) + (to - want))}s]`);
  return lines.join('\n').replace(m[0], `Requested duration: ${to} seconds.`);
}
export const flatLength = (s) =>String(s).replace(/\s+/g, ' ').trim().length;
const flatLen = (s) => flatLength(s);
/**
 * The first clauses of a text up to about n words. Only whole clauses: a text is never cut inside a clause ("her whole face breaks open into a"), so a first
 * clause longer than n is kept whole, and a clause that ends on "and" / "while" (the start of the next action) loses that word.
 */
const firstWords = (s, n) => {
  const t = String(s).trim();
  if (t.split(/\s+/).length <= n) return t;
  const parts = t.split(/(?<=[,;])\s+/);
  let acc = '';
  for (const p of parts) { const next = acc ? `${acc} ${p}` : p; if (acc && next.split(/\s+/).length > n) break; acc = next; }
  return acc.replace(/[,;:]+$/, '').replace(/\s+(?:and|while|as|then|but)$/i, '');
};
/** What a person carries on the body that the story depends on: never cut from a description (test 3, 2026-12-05: "a white plaster cast in a navy sling" was the 3rd item and was cut; the clip drew Marcus without it). */
export const BODY_MARKS = /\b(?:cast|sling|bandages?|bandaged|gauze|brace|splint|crutch(?:es)?|cane|wheelchair|eye ?patch|glasses|spectacles|scar|stitches|bruis\w*|wound|plaster|hearing aid|pregnan\w*|tattoo)\b/i;
/** "Name (woman, 22 years old): skin, hair…; wearing a, b, c, d." → the whole look (skin and hair tell two people apart), the first two garments and every body mark. */
const shortDescription = (l) => {
  const m = l.match(/^(@[A-Z0-9-]+ = [^:]+?): (.*)$/);
  if (!m) return l;
  const [look, wear] = m[2].split(/;\s*wearing\s+/);
  const items = (wear ?? '').replace(/\.$/, '').split(/,\s*/);
  const garments = items.filter((x, i) => i < 2 || BODY_MARKS.test(x)).join(', ');
  return `${m[1]}: ${look.replace(/\.$/, '')}${garments ? `; wearing ${garments}` : ''}.`;
};
/** A composition's clauses (split on ";"): the first, and everything from "positions in this shot:" to the end (its items are ";"-separated too). */
const compositionCore = (body) => {
  const cl = body.split(/;\s*/);
  const at = cl.findIndex((c) => /^positions in this shot:/.test(c));
  return at > 0 ? [cl[0], ...cl.slice(at)] : at === 0 ? cl : [cl[0]];
};
/**
 * A camera position's first clause, every clause that says where it looks (looking / toward / over a shoulder / facing) and the over-the-shoulder side
 * ("Liam in the right foreground"); the background clauses go. Each kept clause keeps the separator that came before it.
 */
const cameraCore = (body) => {
  const parts = String(body).split(/(,\s*|;\s*)/);
  let out = parts[0];
  for (let i = 1; i < parts.length; i += 2) {
    const c = parts[i + 1] ?? '';
    if (/\b(?:looking|toward|towards|over-the-shoulder|shoulder|facing)\b|\b(?:left|right) foreground\b/.test(c)) out += `${parts[i]}${c}`;
  }
  return out;
};
/** Words of an inner state, not of a face or a body: a reaction clause with one of them is not printed (profile 2). */
export const INNER_WORDS = /\b(?:hides?|hiding|hidden|wants?|wanting|wish(?:es)?|feels?|feeling|secretly|inside|inwardly|pretends?|pretending|trying not to)\b/i;
const STATIC_CAMERA_NOTE ='Every shot is a static locked-off camera unless its block names a camera movement.';
export const FIXED_SHORT = {
  PERFORMANCE: 'One readable expression per beat that agrees with the voice; speakers sound different; no comedy or mugging.',
  AUDIO: 'Natural ambience only, no music or narration. Each written line is spoken once, by its speaker; the directions are never read aloud; nobody else speaks or mouths words.',
};
export function compressLevel(text, level) {
  const lines = String(text).split('\n');
  const out = [];
  let section = '';
  let cut = [];
  const apart = [];
  const flushCut = () => {
    if (level === 6) {
      const spoke = new Set(cut.filter((l) => /^- [^\n]*?: "/.test(l)).map((l) => l.match(/^- (.+?)(?:, |: ")/)?.[1]));
      cut = cut.filter((l) => !(/^- [^"\n]+$/.test(l) && !spoke.has(l.match(/^- (.+?):/)?.[1])));
    }
    // a Performance: heading left with no person under it goes too
    cut = cut.filter((l, i) => !(l === 'Performance:' && !/^- /.test(cut[i + 1] ?? '')));
    out.push(...cut);
    cut = [];
  };
  for (const raw of lines) {
    let l = raw;
    if (/^[A-Z][A-Z ]+$/.test(l)) {
      flushCut();
      if (section === 'REFERENCE BINDING' && apart.length) {
        let k = out.length; while (k > 0 && out[k - 1] === '') k -= 1; // the merged warning goes before the blank lines that close the section
        out.splice(k, 0, `${apart.join(', ')}: different people; never swap or blend their faces, hair or clothes.`);
        apart.length = 0;
      }
      section = l; out.push(l);
      if (level === 2 && section === 'CAMERA') out.push(STATIC_CAMERA_NOTE);
      continue;
    }
    if (section === 'TIMELINE' && /^\[[\d.]+-[\d.]+s\]$|^\[final hold\]$/.test(l)) { flushCut(); out.push(l); continue; }
    const sink = section === 'TIMELINE' ? cut : out;
    if (level === 2) {
      if (section === 'REFERENCE BINDING') {
        if (/^\s*Authoritative /.test(l)) continue;
        const a = l.match(/^(.+? and .+?) are two different (?:women|men|people|girls|boys); never swap or blend their faces, hair or clothes\.$/);
        if (a) { apart.push(a[1]); continue; }
      }
      if (section === 'SCENE STATE' && /^Opening state: /.test(l)) continue;
      if (section === 'TIMELINE' && (/^Lens: /.test(l) || /^Sound: /.test(l) || /^Camera movement: Static locked-off shot\.?$/.test(l))) continue;
      if (section === 'AUDIO' && /^Vocal acoustics: /.test(l)) continue;
      if (section === 'PERFORMANCE' && l.trim()) { if (!out.includes(FIXED_SHORT.PERFORMANCE)) out.push(FIXED_SHORT.PERFORMANCE); continue; }
      if (section === 'AUDIO' && (/^Natural diegetic ambience/.test(l) || /^Each spoken line follows the voice direction/.test(l))) { if (!out.includes(FIXED_SHORT.AUDIO)) out.push(FIXED_SHORT.AUDIO); continue; }
      if (section === 'CONSTRAINTS' && /^Maintain supplied prop identity\.?$/.test(l)) continue;
      const fg = l.match(/^Foreground figure: the shoulder and back of the head in the foreground are (.+?)'s, /);
      if (section === 'TIMELINE' && fg) l = `Foreground figure: ${fg[1]}'s shoulder and back of the head, seen from behind in ${fg[1]}'s own outfit; not a new person, and ${fg[1]} appears nowhere else in the frame.`;
      const wm = l.match(/^Who moves: (.+?) moves? across the floor in this shot, exactly as the action says; (.+?) stays? on (?:their|his|her) own spots?\b/);
      if (section === 'TIMELINE' && wm) l = `Who moves: only ${wm[1]} walks; ${wm[2]} stay in place.`;
    }
    if (level === 4 && section === 'TIMELINE') {
      // the face and hair stay (they tell the person from the one in the foreground: test 001); the clothes are the attached image's
      const sj = l.match(/^Subject: (.+?), the same person as declared: ([^;]*)/);
      if (sj) l = `Subject: ${sj[1]}, the same person as declared: ${sj[2].replace(/[.\s]+$/, '')}.`;
    }
    if (level === 3 && section === 'TIMELINE') {
      if (/^Eyeline: /.test(l)) continue;
      if (/^Camera position: /.test(l)) l = `Camera position: ${cameraCore(l.slice('Camera position: '.length))}`;
      const p = l.match(/^- ([^"\n]+?): ([^"\n]+)$/);
      if (p) {
        const behind = /\(seen only from behind[^)]*\)$/.test(p[2]) ? ' (seen from behind, face away from the lens)' : '';
        l = `- ${p[1]}: ${firstWords(p[2].replace(/\s*\(seen only from behind[^)]*\)$/, ''), 12)}${behind}`;
      }
      const d = l.match(/^- (.+?), (.+?): (".*")$/);
      if (d) l = `- ${d[1]}, ${firstWords(d[2].includes('; voice ') ? `voice ${d[2].split('; voice ')[1]}` : d[2], 12)}: ${d[3]}`;
    }
    if (level === 4) {
      if (section === 'GENERATION GOAL' && l.trim()) {
        if (/^Requested duration: /.test(l)) out.push('Cinematic live-action micro-drama, 16:9; the supplied images are the authoritative look of each person, place and object, not starting frames.', l);
        continue;
      }
      if (section === 'REFERENCE BINDING' && /^@CHAR-/.test(l)) l = shortDescription(l);
      if (section === 'TIMELINE' && /^Lighting: /.test(l)) continue;
      if (section === 'AUDIO' && /^Scene ambience: /.test(l)) continue;
      if (section === 'CONSTRAINTS' && (/does not add speech or silent mouthing\.$|do not add speech or silent mouthing\.$/.test(l) || / speak\. Do not lip-sync or silently mouth words\./.test(l))) continue;
    }
    if (level === 5 && section === 'TIMELINE') {
      if (/^Composition: /.test(l)) l = `Composition: ${compositionCore(l.slice('Composition: '.length)).join('; ')}`;
      // an action is never shortened: it is the story beat (the renders that lost a gesture or the spill lost the scene); a prompt still too long goes back to its author
    }
    if (level === 7 && section === 'TIMELINE') {
      if (/^Held composition: /.test(l)) l = `Held composition: ${firstWords(l.slice('Held composition: '.length).replace(/\.$/, ''), 30)}.`;
    }
    // profile 2 (always): the scene line is the place and the hour only (who sits where belongs to each shot, from the space plan: "her back to the aisle" for
    // the whole clip contradicted the shots, 001); a reaction is what the camera sees (no wants / hides / feels: they came back as crying, 002, 005, 021) and is
    // left out for a person seen from behind (the face is not in the picture); a voice direction keeps its first clauses
    if (level === 'v2') {
      if (section === 'AUDIO') l = murmurLine(l);
      if (section === 'SCENE STATE' && l.trim() && !/^[A-Z][A-Za-z ]+: /.test(l)) {
        const place = l.match(/^((?:In|At|Inside|Outside|On|Under|By)\b[^,;.]*)/);
        if (place) l = `${place[1]}.`;
      }
      if (section === 'TIMELINE') {
        const p = l.match(/^- ([^"\n]+?): ([^"\n]+)$/);
        if (p) {
          if (/\(seen (?:only )?from behind/.test(p[2])) continue;
          const kept = p[2].split(/(?<=[,;])\s+/).filter((c) => !INNER_WORDS.test(c)).join(' ').replace(/[,;]\s*$/, '');
          if (!kept.trim()) continue;
          l = `- ${p[1]}: ${firstWords(kept, 15)}`;
        }
        const d = l.match(/^- (.+?), (.+?): (".*")$/);
        if (d) l = `- ${d[1]}, ${firstWords(d[2].includes('; voice ') ? `voice ${d[2].split('; voice ')[1]}` : d[2], 14)}: ${d[3]}`;
      }
    }
    if (level === 8) {
      if (section === 'SCENE STATE' && /^Dramatic intent: /.test(l)) continue;
      if (section === 'SCENE STATE' && l.trim()) l = `${firstWords(l.replace(/\.$/, ''), 30)}.`;
      if (section === 'CAMERA' && /^Grounded cinematic framing/.test(l)) l = 'Use only the cuts, actions and speech written here; each block is a hard cut.';
      if (section === 'TIMELINE' && l === FINAL_HOLD_SLIM) l = 'Hold this shot to the end: no new cut, action, speech or camera move.';
      // the hair stays (PAM test the-last-ferry 016, both runs: the aunt in a close-up took the curly bob of the young woman of the shot before)
      if (section === 'TIMELINE') { const sj = l.match(/^Subject: (.+?), the same person as declared: ([^;]*)/); if (sj) { const hair = hairCore(sj[2].split(/,\s*/).find((c) => /\bhair\b/i.test(c))); l = `Subject: ${sj[1]}, the same person as declared${hair ? `, ${hair.replace(/[.\s]+$/, '')}` : ''}.`; } }
    }
    sink.push(l);
  }
  flushCut();
  return out.join('\n');
}

export function declareReferences(prompt, manifest, input, subjects = [], movers = [], axis = []) {
  const decls = declarations(input, manifest);
  const m = String(prompt).match(/^REFERENCE BINDING\n([\s\S]*?)\n\n\n(?=SCENE STATE\n)/m);
  if (!m) throw new Error('declareReferences: the prompt has no REFERENCE BINDING section followed by SCENE STATE');
  const characters = decls.filter((d) => d.kind === 'character');
  const byTag = new Map(decls.map((d) => [d.tag, d]));
  const rest = [];
  for (const block of m[1].split('\n\n')) {
    const lines = block.split('\n');
    const tags = lines.filter((l) => byTag.has(l));
    const text = lines.filter((l) => !byTag.has(l));
    if (!text.length) continue;
    // a block about one particular character (it states its own wardrobe) says whose it is when several people are declared
    const lead = tags.length === 1 && byTag.get(tags[0]).kind === 'character' && characters.length > 1 ? `${byTag.get(tags[0]).name}: ` : '';
    rest.push(`${lead}${text.join(' ')}`);
  }
  const binding = [...decls.map((d) => d.declaration), ...apartLines(decls), ...[...new Set(rest)]].join('\n');
  const before = prompt.slice(0, m.index);
  const after = prompt.slice(m.index + m[0].length);
  // the screen direction goes at the end of the CAMERA section (its fixed lines are read by the gates in the canonical prompt, not here)
  // pin source/axis-rule.json (input.axisRule): the screen direction sentence and the shorter prompt; absent = as before, byte for byte
  const tight = Number(input?.axisRule) >= 1;
  const ax = tight ? axisLine(axis, (w) => manifest.find((x) => x.kind === 'character' && (x.characterId ?? x.id) === w)?.tag ?? `@${w}`) : '';
  const after1 = tight ? dropRepeatedBackground(after) : after;
  const after2 = ax ? after1.replace(/(\nCAMERA\n\n[^\n]+(?:\n[^\n]+)*)/, `$1\n${ax}`) : after1;
  const named = nameTags(dropOffFrameThings((stagingChecksOn(input) ? plainWords(withSubjects(after2, subjects, movers)) : withSubjects(after2, subjects, movers))), decls);
  // pin source/prompt-budget.json (input.promptBudget): the slim pass, then shorter step by step until it fits maxChars (slimPrompt, copied from Script-Studio-2);
  // absent = as before, byte for byte
  const out0 = `${before}REFERENCE BINDING\n${binding}\n\n\n${tight ? mergeSilentLines(named) : named}`;
  const sep = sepStyleOn(input); // pin source/prompt-style.json: the owner's layout (sepstyle.mjs), measured for the budget in that form
  const out1 = input?.promptBudget ? slimPrompt(out0, { maxChars: input.promptBudget.maxChars, ...(sep ? { measure: sepStyle } : {}) }) : out0;
  const out = sep ? sepStyle(out1) : out1;
  const outside = out.replace(/^@(?:CHAR|LOC|PROP)-[A-Z0-9-]+ = .*$/gm, ''); // the declaration lines carry the @ of their id on purpose; any other tag is a bug
  if (TAG_LEFT.test(outside)) throw new Error(`declareReferences: a tag is left in the delivered prompt: ${outside.match(/@(?:CHAR|LOC|PROP)-[A-Z0-9-]+/)[0]}`);
  return out;
}
