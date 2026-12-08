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
    return wear ? { tag: m.tag, gender: clean(ch.look?.gender), wear } : null;
  }).filter(Boolean);
  const shared = people.filter((p) => p.gender && people.filter((q) => q.gender === p.gender).length >= 2);
  if (shared.length < 2) return '';
  return `Clothes in this shot: ${shared.map((p) => `${p.tag} in ${p.wear}`).join('; ')}; each keeps their own clothes for the whole shot.`;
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
  const out = `${before}REFERENCE BINDING\n${binding}\n\n\n${tight ? mergeSilentLines(named) : named}`;
  const outside = out.replace(/^@(?:CHAR|LOC|PROP)-[A-Z0-9-]+ = .*$/gm, ''); // the declaration lines carry the @ of their id on purpose; any other tag is a bug
  if (TAG_LEFT.test(outside)) throw new Error(`declareReferences: a tag is left in the delivered prompt: ${outside.match(/@(?:CHAR|LOC|PROP)-[A-Z0-9-]+/)[0]}`);
  return out;
}
