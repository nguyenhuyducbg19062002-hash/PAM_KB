// Name matching (pin source/name-matching.json { "nameMatching": 1 }; the template pins it; an input without it matches and gates exactly as before).
//
// adapter.mjs gives every person the first word of a multi-word name as an alias ("Dana Reyes" also answers to "Dana"), and every name was matched in any case. That is right for a
// person's name and wrong for a role label written as a name: "Stage Staff" answered to "stage", "News Anchor" to "news", "Male Doctor" to "male", "Dr. Naomi Ellis" to "Dr.".
// The film The Woman They Erased had to write "dais" for "stage" and could not call a phone voice male, and any beat saying "on stage" counted as naming the Stage Staff.
//
// With the pin:
//   - the alias is the first word that is not a title or an article ("Dr. Naomi Ellis" -> "Naomi", "The Mayor" -> "Mayor");
//   - a ONE-word alias counts only in the case a name is written in (Stage, STAGE, not stage), so a person is still caught and a common word goes free;
//   - a name or alias of several words still matches in any case ("the news anchor" does name the News Anchor);
//   - the names gate treats a one-word NAME the same way ("Host" and "HOST", not "host"), but a beat that says "the host" still counts as naming the Host when the cast is worked out;
//   - a numbered role keeps its role in any case, singular or plural: "Security Guard 1" is named by "the two security guards", "Investigator 1" by "the investigator".
// A lower-case word that used to cast someone and no longer does is never dropped silently: lowerCaseMentions lists it for the lead (planning/NAME-MATCHING-REPORT.md). When the word did mean that
// person ("the hall's security staff"), add it to the Aliases of characters.md as a phrase of several words.

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wrap = (body, flags) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${body})(?![\\p{L}\\p{N}])`, flags);
const NOT_A_FIRST_NAME = /^(?:the|a|an|mr|mrs|ms|miss|mx|dr|prof|professor|captain|capt|lieutenant|lt|sergeant|sgt|colonel|col|major|maj|general|gen|officer|detective|det|agent|judge|director|sheriff|chief|sir|madam|lady|lord)\.?$/i;

export const nameMatchingOn = (input) => Number(input?.nameMatching) >= 1;

/** The word a person is called by: the first that is not a title or an article; null when there is none or it is the whole name. */
export function firstWordOf(name) {
  const words = String(name).trim().split(/\s+/);
  const first = words.find((w) => !NOT_A_FIRST_NAME.test(w));
  return first && words.length > 1 ? first : null;
}

/** A name as prose writes it. One word: as written, capitalised, or all capitals. Several words: any case. */
export function proseNameRe(name) {
  const n = String(name).trim();
  if (/\s/.test(n)) return wrap(esc(n), 'iu');
  const forms = [...new Set([n, n[0].toUpperCase() + n.slice(1), n.toUpperCase()])];
  return wrap(forms.map(esc).join('|'), 'u');
}

/** The role of a numbered label: "Security Guard 1" -> "Security Guard". */
const rolesOf = (person) => [...new Set([person.name, ...(person.aliases ?? [])].map((n) => String(n).trim().match(/^(.*\S)\s+\d+$/)?.[1]).filter(Boolean))];
const roleRe = (role) => wrap(`${esc(role)}s?`, 'iu');

/** Does this text name the person? The full name in any case; an alias as prose writes it; a numbered role in any case. */
export function mentionsPerson(person, text) {
  return wrap(esc(person.name), 'iu').test(text) || (person.aliases ?? []).some((a) => proseNameRe(a).test(text)) || rolesOf(person).some((r) => roleRe(r).test(text));
}

/** The names of this person found in prompt text, for the names gate. */
export const namesInProse = (person, text) => [...[person.name, ...(person.aliases ?? [])].filter((n) => proseNameRe(n).test(text)), ...rolesOf(person).filter((r) => roleRe(r).test(text))];

/** Beats where a one-word alias appears in lower case and, for that reason alone, does not put the person in the scene: { scene, who, word, beat, text }. */
export function lowerCaseMentions(input) {
  const rows = [];
  for (const scene of input?.scenes ?? []) {
    for (const person of input?.characters ?? []) {
      if ((scene.characters ?? []).includes(person.id)) continue;
      for (const word of (person.aliases ?? []).filter((a) => !/\s/.test(String(a).trim()) && /\p{L}/u.test(a))) {
        const beat = (scene.beats ?? []).find((b) => b.kind !== 'voice' && wrap(esc(word), 'iu').test(String(b.text ?? '')));
        if (beat) rows.push({ scene: scene.id, who: person.id, word, beat: beat.n, text: String(beat.text) });
      }
    }
  }
  return rows;
}

// Mention cast (pin source/mention-cast.json { "mentionCast": 1 }; without it a scene's cast is worked out exactly as before).
// A person named only inside someone's dialogue ("Save your excuses for Carter.") or only as the owner of another person ("Elena's mother's necklace") is talked about,
// not standing in the room. With the pin those two mentions no longer put the person in the scene cast (adapter.finishScene), so the cut skeleton neither counts a
// reference for them nor splits a segment around them. A person named in an action beat in any other way, or who speaks, is cast as before.
const KIN = 'mother|father|mom|mum|dad|parents?|wife|husband|son|daughter|sister|brother|siblings?|grandmother|grandfather|grandma|grandpa|grandparents?|aunt|uncle|cousin|nephew|niece|family|fianc[eé]e?|ex-wife|ex-husband|boyfriend|girlfriend|child|children|baby|stepmother|stepfather|mother-in-law|father-in-law';
// an owner is one or more capitalised words ("Elena", "Dana Reyes") followed by 's or a bare ' after a final s ("Reyes'")
const OWNER = String.raw`\p{Lu}[\p{L}\-]*(?:\s+\p{Lu}[\p{L}\-]*)*(?:['’]s|(?<=s)['’])`;
const KIN_POSSESSIVE = new RegExp(String.raw`(?<![\p{L}\p{N}])${OWNER}\s+(?:late\s+)?(?=(?:${KIN})(?![\p{L}\p{N}]))`, 'gu');
export const mentionCastOn = (input) => Number(input?.mentionCast) >= 1;
/** Action text with every "<Name>'s mother/father/…" owner removed (the relative stays): what is left names the people who are there. */
export const presenceText = (text) => String(text ?? '').replace(KIN_POSSESSIVE, '');
