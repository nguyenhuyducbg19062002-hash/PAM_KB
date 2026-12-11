// Planning helpers: beat timing, lookups, and the deterministic plan skeleton (`seed`).
//
// The skeleton fixes only what is mechanical — which beats each cut claims and how long each cut
// is — and leaves every creative field empty. Filling them (action, performance, camera, blocking,
// start/end state) is the planner's job and the gates refuse the plan until it is done.

import { segSeconds } from './upstream.mjs';
import { cutMaxOf } from './cameramotion.mjs';
import { mentionsPerson, nameMatchingOn } from './namematch.mjs';
import { channelOf, cueKindOf, endHoldFor, isAudibleChannel, isHardBoundary, isIncidentalBeat, isSpokenBeat, isVisibleIncidentalBeat, isVoiceBeat, paramsOf } from './protocol.mjs';

export const r1 = (n) => Math.round(n * 10) / 10;
const wordCount = (s) => (String(s).match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length;

/**
 * Seconds one beat needs on screen. A beat may carry its own `seconds`. Spoken lines and voice beats (internal voice / narration) are timed by their words.
 * A cue beat (a bare sound, a shot call, a transition marker: protocol.cueKindOf) is timed by `p.cueSeconds` when the plan sets it, otherwise like any action beat.
 */
export function beatSeconds(beat, p) {
  if (Number.isFinite(beat?.seconds)) return beat.seconds;
  if (beat?.kind === 'line' || beat?.kind === 'voice') return r1(wordCount(beat.text) / p.wordsPerSecond + p.dialoguePad);
  if (Number.isFinite(p.cueSeconds) && cueKindOf(beat)) return p.cueSeconds;
  return p.actionSeconds;
}

/**
 * The look (outfit variant) a character wears in a scene ({ id, code, scenes, fromBeat?, reference }), or null for the base look (the plain CHAR-<ID> reference).
 * A variant that declares `fromBeat: { <scene>: n }` starts at beat n of that scene: with a `beat` given, the beats before it still wear the previous look.
 * Without `beat` (or without `fromBeat`) the whole scene wears the variant, exactly as before.
 */
export const outfitOf = (char, sceneId, beat = null) => (char?.outfits ?? []).find((o) => o.scenes?.includes(sceneId) && !(beat != null && beat < (o.fromBeat?.[sceneId] ?? 1))) ?? null;
/** The reference ID a character is attached with in a scene (at a beat): its look's ID, or the character's own ID for the base look. */
export const referenceIdOf = (char, sceneId, beat = null) => outfitOf(char, sceneId, beat)?.id ?? char?.id;
/**
 * Beats of a scene at which someone of its cast starts another look (a variant with `fromBeat`). A segment may open there and never run across it, because a
 * person is attached with ONE reference per segment. Empty for every film that declares no `fromBeat`.
 */
export function lookChangeBeats(input, scene) {
  const out = new Set();
  const chars = new Map((input?.characters ?? []).map((c) => [c.id, c]));
  for (const id of scene?.characters ?? []) for (const o of chars.get(id)?.outfits ?? []) if (Number.isInteger(o.fromBeat?.[scene.id])) out.add(o.fromBeat[scene.id]);
  return out;
}
/** The looks that start at a beat of a scene: [{ who, outfit }] for each cast member whose variant begins there. */
export function looksStartingAt(input, scene, beat) {
  const chars = new Map((input?.characters ?? []).map((c) => [c.id, c]));
  return (scene?.characters ?? []).flatMap((id) => (chars.get(id)?.outfits ?? []).filter((o) => o.fromBeat?.[scene.id] === beat).map((o) => ({ who: id, outfit: o })));
}

export function indexInput(input) {
  const by = (list) => new Map((list ?? []).map((e) => [e.id, e]));
  return {
    chars: by(input?.characters),
    locs: by(input?.locations),
    props: by(input?.props),
    scenes: new Map((input?.scenes ?? []).map((s) => [s.id, s])),
  };
}

/** Beats a cut claims, or null when its range is not valid for the scene. */
export function claimedBeats(scene, cut) {
  const [from, to] = cut?.beats ?? [];
  if (!scene || !Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to > scene.beats.length || from > to) return null;
  return scene.beats.slice(from - 1, to);
}

/**
 * One source beat may be executed over several consecutive visual cuts (a long speech: medium → close-up → reaction → insert → back).
 * The first cut of such a run OWNS the beats: dialogue, coverage and timing are counted once, there. Every following cut
 * carries `continues: true` and the SAME `beats` range — it adds visual coverage, never words.
 */
export const ownsBeats = (cut) => cut?.continues !== true;

/** A segment's cuts grouped into beat runs: [{ owner, cuts: [owner, ...continuations] }]. */
export function beatRuns(seg) {
  const runs = [];
  for (const cut of seg?.cuts ?? []) {
    if (ownsBeats(cut) || !runs.length) runs.push({ owner: cut, cuts: [cut] });
    else runs[runs.length - 1].cuts.push(cut);
  }
  return runs;
}

/**
 * Reference IMAGES a set of cuts attaches: the scene location + each distinct CHAR + each distinct PROP (a Reference ID counts once).
 * A visible incidental character (`incidentals`) and an audible-only speaker have no reference and are not counted.
 */
export const referenceCount = (cuts) => 1 + new Set((cuts ?? []).flatMap((c) => c?.characters ?? [])).size + new Set((cuts ?? []).flatMap((c) => c?.props ?? [])).size;

/** End hold of a cut in seconds (0 when none). */
export const holdOf = (cut) => (cut?.endHold == null ? 0 : Number(cut.endHold?.seconds) || 0);

/** Generated video length: natural content + the natural end hold. */
export const segmentDuration = (seg) => segSeconds(seg);

/** Natural content of a segment: everything except the end hold(s). */
export const contentSeconds = (seg) => r1((seg?.cuts ?? []).reduce((n, c) => n + (Number(c?.seconds) || 0) - holdOf(c), 0));

/**
 * How a segment opens, read from the scene data alone: 'scene' when its first cut claims beat 1 of its scene, 'jump' when its first beat opens a jump in time
 * or place inside the scene (the same boundary the seed packs on), null when it continues the segment before it. Only a null opening continues the
 * previous segment's closing image; the other two open on their own place.
 */
export function openingOf(input, seg) {
  const scene = indexInput(input).scenes.get(seg?.scene);
  const first = (seg?.cuts ?? []).find((c) => ownsBeats(c) && Array.isArray(c.beats)) ?? seg?.cuts?.[0];
  if (!scene || !Array.isArray(first?.beats)) return null;
  if (first.beats[0] === 1) return 'scene';
  return isHardBoundary(scene.beats[first.beats[0] - 1]) ? 'jump' : null;
}

/** Cut, segment and scene identifiers a downstream consumer can quote. */
export const segmentSource = (input, seg) => {
  const scene = indexInput(input).scenes.get(seg.scene);
  const ranges = (seg.cuts ?? []).map((c) => c.beats).filter(Array.isArray);
  return {
    episode: input.episode,
    sceneId: seg.scene,
    sceneIndex: scene?.index ?? null,
    heading: scene?.heading ?? null,
    beats: ranges.length ? [Math.min(...ranges.map((r) => r[0])), Math.max(...ranges.map((r) => r[1]))] : null,
  };
};

/* ---------------- speech fusion (input.speechFusion) ---------------- */

/** The run is pinned to speech fusion (`input.speechFusion: 1`, written by adaptInput from source/speech-fusion.json). An input without the pin keeps the skeleton and the gates it was built with. */
export const speechFusionOn = (input) => Number(input?.speechFusion) >= 1;

/**
 * The run is pinned to the frame-cast rule (`input.frameCast: 1`, written by adaptInput from source/frame-cast.json): every character who has a reference and is IN the frame of a cut
 * (even only a shoulder, the back of a head, a profile, a blurred figure, a hand) is listed in that cut's `characters` and named by tag in the cut's own text. It changes no prompt text
 * and no skeleton, only what the gates accept. An input without the pin is gated as before.
 */
export const frameCastOn = (input) => Number(input?.frameCast) >= 1;

/**
 * OVER-THE-SHOULDER IDENTITY (input.otsIdentity, pin source/ots-identity.json). Found in the render of 2026-11-06 (The Ruined Engagement Gown): a cut written as
 * "@CHAR-X's shoulder dark in the foreground" got a stranger in a dark suit in the foreground: the prompt never said WHOSE shoulder it is in words the model can act on,
 * and the frame-cast gate only fired on the literal words "over-the-shoulder" / "back of the head", so authors who wrote "behind X's shoulder" were never asked.
 * With the pin: (1) a cut whose picture text puts a character's shoulder / the back of a head / an OTS framing in the foreground must say, in cameraPosition,
 * "over-the-shoulder shot over @CHAR-X's shoulder" for a character listed in that cut with partial: true (gate, inside 'performance'); (2) the compiler prints, for every such cut,
 * the line "Foreground figure: ..." that says the foreground person IS that character (the same person as the reference, in that reference's outfit) and nobody else is there.
 * An input without the pin is compiled and gated exactly as before.
 */
export const otsIdentityOn = (input) => Number(input?.otsIdentity) >= 1;
export const OTS_WORDS_RE = /\bover[- ]the[- ]shoulder\b|\bOTS\b|\bdirty (?:single|over)\b|\bshoulder in (?:the )?foreground\b|\bback of (?:a|the) (?:head|neck)\b/i;
export const SHOULDER_OF_TAG_RE = /@[A-Z0-9][A-Z0-9-]*['’]s\s+(?:[a-z]+\s+){0,2}shoulder\b/i;
/** the picture text of a cut puts somebody's shoulder / back of the head in the foreground */
export const isOtsFraming = (cut) => {
  const text = ['cameraPosition', 'composition', 'action', 'focus'].map((f) => String(cut?.[f] ?? '')).join(' . ');
  return OTS_WORDS_RE.test(text) || SHOULDER_OF_TAG_RE.test(['cameraPosition', 'composition'].map((f) => String(cut?.[f] ?? '')).join(' . '));
};
/** characters listed in the cut as only partly seen (the foreground shoulder / back of head belongs to one of them) */
export const otsOwners = (cut) => {
  if (!isOtsFraming(cut)) return [];
  const owners = (cut?.performance ?? []).filter((e) => e?.partial === true && (cut?.characters ?? []).includes(e?.who)).map((e) => e.who);
  // only the person whose shoulder the camera is over: plans mark far or back-turned people partial too, and naming all of them as foreground figures put
  // six people in the foreground and merged their outfits (KB Test 2026-12-02, segments 009, 011, 037)
  const text = ['cameraPosition', 'composition'].map((f) => String(cut?.[f] ?? '')).join(' . ');
  const named = owners.filter((w) => new RegExp(`@${String(w).replace(/^@/, '').replace(/[-]/g, '\-')}(?:-\d+)?['’]s\s+(?:[a-z]+\s+){0,2}(?:shoulder|head|back)\b`, 'i').test(text));
  return named.length ? named : owners.slice(0, 1);
};
// side: 'left' | 'right' — the edge of the frame the foreground shoulder is on, read from the generated camera sentence ("Grace in the right foreground").
// PAM test the-spare-key 003 (2026-12-08): the side was said only in the camera sentence; the same over-the-shoulder set-up rendered right in 001 and flipped to the
// left in 003, putting the two women on swapped sides. The foreground line now says the side too.
export const otsForegroundLine = (tags, side = null) => {
  const who = tags.length === 1 ? tags[0] : `${tags.slice(0, -1).join(', ')} and ${tags[tags.length - 1]}`;
  // PAM test the-recipe-box 002, 003 (2026-12-08): with "(never the left)" two medium over-the-shoulder shots grew a second, strange back of a head on the left
  // edge — a negation names what it forbids. The other edge is now described as what it is: open room.
  const other = side === 'left' ? 'right' : 'left';
  const edge = side === 'left' || side === 'right' ? `, at the ${side} edge of the frame,` : '';
  const open = side === 'left' || side === 'right' ? ` The ${other} side of the frame is open: it shows only the room behind the person the shot looks at.` : '';
  return tags.length === 1
    ? `Foreground figure: the shoulder and back of the head in the foreground${edge} are ${who}'s, the same person as the ${who} reference in that reference's outfit; it is not a new person and nobody else stands in the foreground; ${who} is seen only from behind there, never turns the face to the lens and appears nowhere else in the frame.${open}`
    : `Foreground figures: the shoulders and backs of the heads in the foreground are ${who}'s, each the same person as their own reference in that reference's outfit; they are not new people and nobody else stands in the foreground.`;
};

/**
 * PROP PERSISTENCE (input.propPersistence = { props: [{ id, scenes, fromBeat?, toBeat? }] }, pin source/prop-persistence.json). Found in the same render: the gown that lies on the
 * floor for the whole scene was in the frame of 4 of 109 cuts; every other cut left it out and each segment is generated alone, so the model never saw it again. A prop that the
 * lead pins as staying in place for a scene (STAGING) must be in the props of at least one cut of every segment of that scene, and in every cut that shows the floor / the room
 * (wide, medium, or a composition / cameraPosition that names the rug, the floor or the ground), named in the composition or the action - or the sentence that names it says it is out of the frame.
 */
export const propPersistenceOf = (input) => (Array.isArray(input?.propPersistence?.props) ? input.propPersistence.props.filter((r) => r?.id && Array.isArray(r.scenes) && r.scenes.length) : []);

/**
 * SCENE PRESENCE (input.scenePresence = { groups: [{ who: [id, id, ...], scenes, fromBeat?, toBeat? }] }, pin source/scene-presence.json). Found in the render of 2026-11-06 (The Ruined Engagement Gown):
 * Sienna stands beside the General for the whole scene, but each segment is generated alone and attaches only the characters listed in a cut; the authors listed whoever the cut's subject
 * was, so Sienna (or the General) was left out of 21 of 32 segments, and where one of them was listed the other was named by function ("the woman across the rug", no reference) or not at all.
 * In the renders the pair came apart: one of them stood alone, the other was gone. A group the lead pins as standing together (STAGING) is kept together by the gates:
 *  1 a segment that lists any member in a cut lists every member in some cut (so every member has a reference) and names every member by tag in its startState and endState;
 *  2 a wide or medium cut that lists one member lists the others, or the sentence that names a missing member says it is out of the frame.
 * Close faces and inserts owe nothing. fromBeat / toBeat end the rule (when one of them leaves).
 */
export const scenePresenceOf = (input) => (Array.isArray(input?.scenePresence?.groups) ? input.scenePresence.groups.filter((g) => Array.isArray(g?.who) && g.who.length >= 2 && Array.isArray(g.scenes) && g.scenes.length) : []);

/**
 * CAST CONTINUITY (input.castContinuity = 1, pin source/cast-continuity.json; the template pins it on, a film without the file is gated as before). Found in a render of 2026-11-06 (the Bennett
 * dinner, segment 9): the first shot listed six people at the table, the third shot was a medium of two of them with "the laid table running away behind them", and the render drew the table
 * empty - the other four were gone, and one of the two was swapped for another woman. The scene-presence pin covers only the groups a lead remembers to list; this needs no list. Everyone a
 * segment has in the room is the cast of the segment: the people named by tag in its startState, and the people listed by a cut at or before the cut in question (a person who first
 * appears in a later cut, an entrance, is not owed to the earlier cuts). A wide or medium cut that lists some of them owes the rest: list them in characters with a performance entry (partial: true
 * when only part of them is seen) and say where they stand in the composition, or say in the sentence that names them that they are out of the frame. Close faces, inserts and cuts that list
 * nobody owe nothing. Where a pinned scene-presence group already covers a person in that cut, the pin's own message is the one given.
 */
export const castContinuityOn = (input) => Number(input?.castContinuity) >= 1;

/**
 * Does action beat k (1-based) of a scene fuse with the line beat right after it? True when beat k is a plain action (an event, not a bare cue), beat k+1 is a
 * spoken line of a character speaker who is on screen (not a voice-over, not a phone / speakerphone / off-screen channel, not an incidental) and the action
 * names that speaker. Then the gesture and the words are ONE event, spoken while the gesture is made: the two beats are claimed together, never one cut after the other.
 * A new look at beat k+1 never fuses (a person is attached with one reference per segment).
 */
export function fusesWithLine(input, scene, k) {
  const a = scene?.beats?.[k - 1];
  const l = scene?.beats?.[k];
  if (a?.kind !== 'action' || cueKindOf(a) || !isSpokenBeat(l) || !l.speaker || isIncidentalBeat(l) || l.voiceover || isAudibleChannel(channelOf(l))) return false;
  if (lookChangeBeats(input, scene).has(k + 1)) return false;
  return mentionsId(input, l.speaker, a.text);
}

/* ---------------- seed: mechanical plan skeleton ---------------- */

const ceilHalf = (n) => Math.ceil(n * 2) / 2;
const EPS = 1e-9;

export function seedPlan(input, params = {}) {
  const p = paramsOf({ params }, input);
  const cutMax = cutMaxOf(input, p); // source/cut-length.json: a beat is cut into parts only above this; grouping short beats into one cut still stops at p.maxCutSeconds
  const epTag = `E${String(input.episode ?? 1).padStart(2, '0')}`;
  const segments = [];
  const blankCut = (scene, from, to, seconds) => {
    const beats = scene.beats.slice(from - 1, to);
    // Who is pre-listed as visible. An on-screen speaker is on screen. An internal-voice speaker is pre-listed as probably on screen (the planner
    // may remove them). A speaker of a phone / speakerphone / off-screen / voice-over line is NOT pre-listed: that line goes to the external audio
    // overlay unless the planner shows the speaker in the segment. Voice / incidental / voice-over text never decides who or what is in a cut.
    const onScreenLine = (b) => isSpokenBeat(b) && !!b.speaker && !isIncidentalBeat(b) && !b.voiceover && !isAudibleChannel(channelOf(b));
    const speakers = beats.filter((b) => onScreenLine(b) || (isVoiceBeat(b) && b.speaker)).map((b) => b.speaker);
    // A role that is heard in this scene on a phone / speakerphone / off-screen / as a voice-over is never pre-listed by name-matching: being named in an
    // action beat ("Mara is calling.") or inside someone's dialogue does not put them in the frame, and must not turn their line into on-screen speech.
    // Their line goes to the external audio overlay until the planner deliberately shows them (lists them on screen in the segment).
    const heard = new Set(scene.beats.filter((b) => isSpokenBeat(b) && !isIncidentalBeat(b) && (b.voiceover || isAudibleChannel(channelOf(b)))).map((b) => b.speaker));
    const text = beats.filter((b) => !isVoiceBeat(b) && !isIncidentalBeat(b) && !b.voiceover).map((b) => b.text).join(' ');
    const chars = scene.characters.filter((id) => speakers.includes(id) || (!heard.has(id) && mentionsId(input, id, text)));
    const props = scene.props.filter((id) => mentionsId(input, id, text));
    // Visible incidental roles (no CHAR reference): pre-listed when one of their lines is in the cut (they are on screen by definition) or the cut's
    // action names the role (singular, exact words). The planner may add or remove them; the line of a visible incidental is never routed elsewhere.
    const incidentals = (scene.incidentals ?? [])
      .filter((r) => beats.some((b) => (isVisibleIncidentalBeat(b) && b.role === r.id) || (b.kind === 'action' && wordIn(r.label, b.text))))
      .map((r) => r.id);
    return {
      beats: [from, to], seconds, size: '', camera: '', lens: '', cameraPosition: '', composition: '', stability: '',
      characters: chars, incidentals, props, action: '', performance: chars.map((who) => ({ who, stimulus: '', reaction: '', shift: '', response: '' })),
      dialogueDelivery: {}, eyeline: '', focus: '',
    };
  };

  for (const scene of input.scenes) {
    // 1. cuts: group consecutive beats until a cut reaches the minimum length, never beyond the maximum.
    //    A single beat longer than the maximum becomes a run of consecutive cuts over the same beat (multi-cut execution)
    //    — never one over-long cut. A run is one unit: it is never split across segments. (A spoken / voice beat that is
    //    longer than the content ceiling was already divided into phrase-bounded parts before it reached the input.)
    //    With `params.cueSeconds` set, a cue beat takes no time of its own and never stands alone: a bare sound shares its cut with the action beat before it and
    //    the action beat after it (it belongs to one of them, and the source does not say which), a shot call or transition marker opens the cut of what it frames.
    //    A cut that has to end on the sound (the action after it does not fit) keeps the next cut in its segment (`glueNext`, see the packing below).
    const cueOn = Number.isFinite(p.cueSeconds);
    const looks = lookChangeBeats(input, scene); // a beat where someone starts another look opens a cut and a segment of its own
    const isEvent = (b) => b?.kind === 'action' && !cueKindOf(b);
    //    With `input.speechFusion` an action beat that names the speaker of the line right after it, and that line, are ONE unit (fusesWithLine): every cut of the unit claims
    //    both beats, and the unit takes as long as the longer of the two (the gesture is made while the words are spoken, the seconds do not add up). More than maxCutSeconds
    //    is a run of `continues` cuts; the first cut owns the beats, so the line opens with the gesture. A unit is whole: no segment boundary falls inside it.
    const fuseOn = speechFusionOn(input);
    const fuses = (k) => fuseOn && k < scene.beats.length && fusesWithLine(input, scene, k);
    const units = [];
    let i = 1;
    while (i <= scene.beats.length) {
      let j = i;
      let est = beatSeconds(scene.beats[i - 1], p);
      const fused = fuses(i);
      if (fused) {
        j = i + 1;
        est = Math.max(est, beatSeconds(scene.beats[j - 1], p));
      }
      // a short beat pulls the next one into its cut, but never an action that fuses with the line after it (that pair is a unit of its own)
      while (!fused && est < p.minCutSeconds && j < scene.beats.length && !looks.has(j + 1) && !fuses(j + 1) && est + beatSeconds(scene.beats[j], p) <= p.maxCutSeconds) {
        j += 1;
        est += beatSeconds(scene.beats[j - 1], p);
      }
      let glueNext = false;
      if (!fused && cueOn && isEvent(scene.beats[j - 1]) && cueKindOf(scene.beats[j]) === 'sound' && !looks.has(j + 1)) {
        j += 1;
        const after = scene.beats[j];
        if (isEvent(after) && !looks.has(j + 1) && !fuses(j + 1) && est + beatSeconds(after, p) <= p.maxCutSeconds) {
          j += 1;
          est += beatSeconds(after, p);
        } else glueNext = j < scene.beats.length;
      }
      const total = Math.max(p.minCutSeconds, ceilHalf(est));
      const parts = Math.ceil(total / cutMax - EPS);
      const halves = Math.round(total * 2);
      const unit = Array.from({ length: parts }, (_, k) => {
        const cut = blankCut(scene, i, j, (Math.floor(halves / parts) + (k < halves % parts ? 1 : 0)) / 2);
        if (k > 0) cut.continues = true;
        return cut;
      });
      if (glueNext) unit.glueNext = true;
      units.push(unit);
      i = j + 1;
    }
    // 2. segments: PACK consecutive units of one scene into one video segment while the natural content stays within the Omni
    //    content ceiling (9s, or the pin source/segment-length.json). Adjacent beats of one scene share location, time and cast by construction, so the packing is
    //    first-fit in source order (never reorders, never skips, never spans scenes). A pack is closed early only when packing
    //    would not be continuous: the next unit opens with a jump in time or place, or the merged segment would need more than maxRefs (7)
    //    reference images (a hard Omni Flash limit; no reference is ever dropped to fit — the pack is split at the unit boundary instead).
    //    The ceiling is not a target: a segment takes only the content that follows naturally and is never padded up to it. The end hold
    //    (step 3) comes on top of the content, so a segment never generates more than content + hold (≤ 10s, or the pinned ceiling).
    let cur = null;
    const packs = [];
    for (const unit of units) {
      const secs = unit.reduce((n, c) => n + c.seconds, 0);
      const first = scene.beats[unit[0].beats[0] - 1];
      const tooLong = cur && cur.secs + secs > p.maxContentSeconds + EPS;
      const jump = cur && (isHardBoundary(first) || looks.has(unit[0].beats[0]));
      const crowded = cur && referenceCount([...cur.units.flat(), ...unit]) > p.maxRefs;
      if (!cur || tooLong || jump || crowded) {
        // a boundary right after a cut that ends on a sound would part the sound from the action after it: that cut moves to the next segment, when the pack still fits
        let keep = cur ? cur.units.length : 0;
        while (keep > 1 && cur.units[keep - 1].glueNext && !jump) keep -= 1;
        const carry = cur ? cur.units.slice(keep) : [];
        const carried = carry.reduce((n, u) => n + u.reduce((m, c) => m + c.seconds, 0), 0);
        const movable = carry.length > 0 && carried + secs <= p.maxContentSeconds + EPS && referenceCount([...carry.flat(), ...unit]) <= p.maxRefs;
        if (movable) {
          cur.units.length = keep;
          cur.secs -= carried;
        }
        packs.push((cur = { secs: movable ? carried : 0, units: movable ? carry : [] }));
      }
      cur.units.push(unit);
      cur.secs += secs;
    }
    for (const pack of packs) segments.push({ id: '', scene: scene.id, blocking: '', startState: '', endState: '', soundscape: '', music: '', cuts: pack.units.flat() });
  }
  // 3. the reserved natural end hold closes every segment: it extends the last cut once its content is complete
  for (const seg of segments) {
    const last = seg.cuts[seg.cuts.length - 1];
    if (p.wholeSeconds && !Number.isInteger(r1(seg.cuts.reduce((n, c) => n + c.seconds, 0)))) {
      // the model takes whole seconds only (source/segment-length.json). The half second goes to the last cut whose seconds end in .5: that cut was rounded up to the half second from what its beats need, so it stays inside the no-padding slack
      const odd = [...seg.cuts].reverse().find((c) => !Number.isInteger(c.seconds));
      if (odd) odd.seconds = r1(odd.seconds + 0.5);
    }
    // source/segment-length.json fillContent (PAM 2026-12-11): the cuts grow, half a second at a time and each in proportion to its own length, until the content
    // reaches the content ceiling (14s of a 15s clip); the hold stays the reserved 1s. A stretched cut may pass the cut ceiling up to the content ceiling (a one-cut
    // segment is one 14s shot; gates.mjs allows it under the same pin); what still cannot be placed goes to the hold.
    if (p.fillContentSeconds) {
      const growMax = Math.max(cutMax, p.fillContentSeconds);
      const base = seg.cuts.map((c) => c.seconds);
      let extra = Math.round((p.fillContentSeconds - r1(seg.cuts.reduce((n, c) => n + c.seconds, 0))) * 2);
      for (; extra > 0; extra -= 1) {
        let pick = -1;
        seg.cuts.forEach((c, k) => { if (c.seconds + 0.5 <= growMax + EPS && (pick < 0 || c.seconds / base[k] < seg.cuts[pick].seconds / base[pick] - EPS)) pick = k; });
        if (pick < 0) break;
        seg.cuts[pick].seconds = r1(seg.cuts[pick].seconds + 0.5);
      }
    }
    const content = r1(seg.cuts.reduce((n, c) => n + c.seconds, 0));
    const hold = p.fillContentSeconds ? r1(Math.max(p.endHoldSeconds ?? 1, (p.maxSegmentSeconds ?? content + 1) - content)) : endHoldFor(content, p); // source/segment-length.json renderSeconds: lengthen the hold to a length the generator makes (protocol.endHoldFor)
    last.seconds = r1(last.seconds + hold);
    last.endHold = { seconds: hold };
  }
  segments.forEach((s, k) => (s.id = `${epTag}-${String(k + 1).padStart(2, '0')}`));
  return { schema: 'omni-plan/1', title: input.title, params: {}, segments };
}

/** The exact words `phrase` (singular, any case) occur in `text`. */
function wordIn(phrase, text) {
  return new RegExp(`(?<![\\p{L}\\p{N}])${String(phrase).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(text);
}

function mentionsId(input, id, text) {
  const e = [...input.characters, ...input.props].find((x) => x.id === id);
  if (!e) return false;
  if (nameMatchingOn(input) && input.characters.includes(e)) return mentionsPerson(e, text); // pin source/name-matching.json
  return [e.name, ...e.aliases].some((n) => new RegExp(`(?<![\\p{L}\\p{N}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(text));
}

