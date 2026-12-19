// Cast limit and heard-only voices (PAM 2026-12-08, renders of the test film the-last-ferry; gate logic copied from Script-Studio-2 profile2.mjs).
//
//   people      a segment attaches more than maxCharacters people (pin source/prompt-budget.json): Script-Studio-2 IDEA _05_12_01, a segment attaching 3+
//               people broke in 13 of 31 clips against 5 of 90 with 1-2; the-last-ferry run 2: 5 of its 6 broken clips were mixed people in 3-4 person
//               segments. A segment whose on-screen speakers are more than the limit keeps exactly its speakers (a line is never moved off screen to pass).
//   faces       a medium or closer cut shows more than maxFacesPerCut faces (S2: a cut with 3+ faces broke in 6 of 10). A wide shot may keep a whole room:
//               the establishing picture of a scene is storytelling, and the faces in it are small.
//   heard-only  pin source/heard-only.json: the script gives a person's line as heard only (O.S., on phone, speakerphone) and the plan shows them in the cut
//               that speaks it (the-last-ferry 004: FERRY WORKER (O.S.) was shown at the window, so his reference image was attached and his face went onto
//               Noah). A person whose every line in the film is heard only and whom no action of the script names is never framed at all.

import { claimedBeats, otsOwners, ownsBeats } from './planner.mjs';
import { seenFromBehind } from './stagingchecks.mjs';
import { channelOf, isAudibleChannel } from './protocol.mjs';

const WIDE = /\b(?:wide|full|establishing|long)\b/i;
const uniq = (xs) => [...new Set(xs)];

/** the people of a cut seen with a face: listed, not the foreground shoulder of an over-the-shoulder shot, not marked partial */
export function facesOf(cut) {
  const owners = otsOwners(cut);
  return uniq(cut?.characters ?? []).filter((w) => !seenFromBehind(cut, w, owners) && !(cut?.performance ?? []).some((e) => e?.who === w && e?.partial === true));
}

/**
 * @param {{maxCharacters?: number, maxFacesPerCut?: number}} B input.promptBudget
 * @param {object} seg the plan segment
 * @param {object} compiled the compiled segment (manifest)
 * @param {(cut) => string[]} speakersOf the on-screen speakers of a cut (cutDialogue without heard voices)
 * @returns {string[]} failure details "SEG: …" / "SEG#N: …"
 */
// isAnimal(id) (IDEA_18_12_02, 2026-12-19): a character with a spec `species` (a dog) is not counted against maxCharacters / maxFacesPerCut — four dogs of
// THE DOG WHO KNEW THE TRUTH made Claude untag owners and dogs to pass a limit that is about mixing human faces and clothes.
export function castLimitFailures(B, seg, compiled, speakersOf = () => [], isAnimal = () => false) {
  if (!B || !seg) return [];
  const out = [];
  const id = seg.id ?? compiled?.segmentId ?? '?';
  const speakers = uniq((seg.cuts ?? []).flatMap((c) => speakersOf(c)));
  const cast = uniq((compiled?.manifest ?? []).filter((m) => m.kind === 'character').map((m) => m.characterId ?? m.id)).filter((w) => !isAnimal(w));
  const cap = Math.max(Number(B.maxCharacters) || 0, speakers.length);
  if (B.maxCharacters > 0 && cast.length > cap) {
    out.push(`${id}: ${cast.length} people are attached (${cast.join(', ')}), at most ${cap}${speakers.length ? ` (its on-screen speakers: ${speakers.join(', ')})` : ''}: the video model mixes the faces and clothes of more people. Keep the people who do not speak in this segment out of every cut (off frame, not in characters); a reaction of theirs that the story needs goes in a segment of its own`);
  }
  if (B.maxFacesPerCut > 0) (seg.cuts ?? []).forEach((cut, i) => {
    if (WIDE.test(String(cut?.size ?? ''))) return;
    const faces = facesOf(cut).filter((w) => !isAnimal(w));
    const capCut = Math.max(B.maxFacesPerCut, uniq(speakersOf(cut)).length);
    if (faces.length > capCut) out.push(`${id}#${i + 1}: ${faces.length} faces in a ${cut?.size ?? 'medium'} shot (${faces.join(', ')}), at most ${capCut}: keep the person who speaks or acts and the one they face; the others out of this cut, seen from behind, or in a wide shot`);
  });
  return out;
}

/** people whose every line in the film is heard only (off screen, phone, speakerphone) and whom no action beat names: never framed */
export function heardOnlyPeople(input) {
  const lines = new Map();
  const actions = [];
  for (const sc of input?.scenes ?? []) for (const b of sc?.beats ?? []) {
    if (b?.kind === 'line' && b.speaker) { const l = lines.get(b.speaker) ?? []; l.push(b); lines.set(b.speaker, l); }
    else if (b?.kind === 'action') actions.push(String(b.text ?? ''));
  }
  const text = actions.join('\n').toLowerCase();
  const names = (id) => {
    const ch = (input?.characters ?? []).find((c) => c.id === id);
    // every name and alias counts (an alias that is a common word, "Ferry" of "Ferry Worker", only makes the check more careful: the person may be framed)
    return uniq([ch?.name, ...(ch?.aliases ?? [])].map((n) => String(n ?? '').trim().toLowerCase()).filter((n) => n.length >= 3));
  };
  const out = [];
  for (const [who, bs] of lines) {
    if (!bs.every((b) => isAudibleChannel(channelOf(b)))) continue;
    if (names(who).some((n) => new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(text))) continue;
    out.push(who);
  }
  return out;
}

/** a heard-only line whose speaker the plan frames in the cut that speaks it, or a heard-only person framed anywhere */
export function heardOnlyFailures(input, seg, scene, onlyHeard = heardOnlyPeople(input)) {
  if (!seg) return [];
  const out = [];
  const id = seg.id ?? '?';
  (seg.cuts ?? []).forEach((cut, i) => {
    const listed = new Set(cut?.characters ?? []);
    if (ownsBeats(cut)) for (const b of claimedBeats(scene, cut) ?? []) {
      if (b?.kind !== 'line' || !b.speaker || !isAudibleChannel(channelOf(b)) || !listed.has(b.speaker)) continue;
      out.push(`${id}#${i + 1}: the script gives ${b.speaker}'s line (beat ${b.n}) as heard only (${channelOf(b).replace('_', ' ')}), but this cut frames ${b.speaker}: keep ${b.speaker} out of the cut's characters and film the people who hear the voice`);
    }
    for (const w of onlyHeard) if (listed.has(w) && !out.some((x) => x.startsWith(`${id}#${i + 1}:`) && x.includes(w))) out.push(`${id}#${i + 1}: ${w} is only heard in the whole script (no action shows them), but this cut frames ${w}: keep ${w} out of every cut's characters; their reference image is never attached`);
  });
  return out;
}
