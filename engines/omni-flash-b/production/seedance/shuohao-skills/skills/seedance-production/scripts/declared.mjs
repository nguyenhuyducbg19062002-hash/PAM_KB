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
import { firstWordOf, nameMatchingOn } from './namematch.mjs';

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

/** { tag, id, kind, name, declaration } for every attached reference (no keyframes), in manifest order. */
export function declarations(input, manifest) {
  const ix = indexInput(input);
  const refs = manifest.filter((m) => m.kind !== 'keyframe');
  // with source/name-matching.json the first word is the first that is not a title or an article (namematch.firstWordOf): audit 2026-11-10, "Dr. Naomi Ellis" was declared as "Dr."
  // and every later mention read "Dr. is showing Claire…". Without the pin: the first word, as before.
  // a role label written as a name ("Male Doctor", "Security Guard 1", "First Investigator") has no first name: it is called by the whole label, never "Male" or "First"
  const ROLE_LABEL_RE = /\d|\b(?:doctor|nurse|guard|staff|guest|woman|man|girl|boy|lady|gentleman|anchor|host|investigator|officer|representative|rep|waiter|waitress|driver|reporter|assistant|manager|clerk|security|receptionist|member|worker|attendant|police|stranger|passenger|customer|student|teacher|neighbor|neighbour)\b/i;
  const firstOf = (full) => (nameMatchingOn(input) ? (/\s/.test(full) && ROLE_LABEL_RE.test(full) ? full : firstWordOf(full) ?? full) : full.split(/\s+/)[0]);
  const firstNames = refs.filter((m) => m.kind === 'character').map((m) => firstOf(clean(ix.chars.get(m.characterId ?? m.id)?.name)).toLowerCase());
  return refs.map((m) => {
    if (m.kind === 'character') {
      const ch = ix.chars.get(m.characterId ?? m.id);
      const full = clean(ch?.name);
      const first = firstOf(full);
      const name = firstNames.filter((f) => f === first.toLowerCase()).length > 1 ? full : first; // two people who share a first name are called by their full names
      const look = ch?.look ?? {};
      const gender = clean(look.gender);
      const age = look.minor === true ? clean(look.ageYears) : clean(ch?.profile?.age);
      const bits = [gender, age && `${age} years old`].filter(Boolean);
      return { tag: m.tag, id: m.id, kind: m.kind, name, declaration: `@${m.id} = ${name}${bits.length ? ` (${bits.join(', ')})` : ''}.` };
    }
    const ent = (m.kind === 'location' ? ix.locs : ix.props).get(m.id);
    const phrase = lowerThe(clean(ent?.profile?.declare?.phrase ?? ent?.name ?? m.id));
    return { tag: m.tag, id: m.id, kind: m.kind, name: phrase, declaration: `@${m.id} = ${phrase}.` };
  });
}

/** Replace every occurrence of every tag in `text` by its assigned name (capitalised at the start of a sentence or a line). */
function nameTags(text, decls) {
  let out = text;
  for (const d of [...decls].sort((a, b) => b.tag.length - a.tag.length)) {
    out = out.replace(new RegExp(`${escapeRe(d.tag)}(?![A-Za-z0-9-])`, 'g'), (_, at, whole) => (/(?:^|\n|- |[.!?:]\s+)$/.test(whole.slice(0, at)) ? d.name[0].toUpperCase() + d.name.slice(1) : d.name));
  }
  return out;
}

/**
 * The delivered form of a canonical prompt: declarations replace the tag lines of REFERENCE BINDING, then every remaining tag becomes its name.
 * Throws when the prompt has no REFERENCE BINDING section or a tag survives, so a prompt that is not in the new form can never be written.
 */
export function declareReferences(prompt, manifest, input) {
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
  const binding = [...decls.map((d) => d.declaration), ...[...new Set(rest)]].join('\n');
  const before = prompt.slice(0, m.index);
  const after = prompt.slice(m.index + m[0].length);
  const out = `${before}REFERENCE BINDING\n${binding}\n\n\n${nameTags(after, decls)}`;
  const outside = out.replace(/^@(?:CHAR|LOC|PROP)-[A-Z0-9-]+ = .*$/gm, ''); // the declaration lines carry the @ of their id on purpose; any other tag is a bug
  if (TAG_LEFT.test(outside)) throw new Error(`declareReferences: a tag is left in the delivered prompt: ${outside.match(/@(?:CHAR|LOC|PROP)-[A-Z0-9-]+/)[0]}`);
  return out;
}
