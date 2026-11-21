// Omni Flash prompt compiler: structured plan + script beats + reference manifest → copy-ready prompt.
//
// Canonical sections, always in this order:
//   GENERATION GOAL · REFERENCE BINDING · SCENE STATE · TIMELINE · PERFORMANCE · CAMERA · AUDIO · VISUAL · CONSTRAINTS
//
// What the compiler is allowed to read:
//   - plan fields (action, performance, camera, …) written by the planner
//   - script beats. Every unit of speech / voice has ONE destination (see routeBeat):
//       OMNI      spoken dialogue of a speaker who is visible in the segment → written verbatim into TIMELINE
//       EXTERNAL  internal voice, narration, voice-over / recorded voice, off-screen / phone / speakerphone speakers who are not visible,
//                 incidental heard-only speakers → read for TIMING and MOUTH rules only; the text is never copied into the prompt
//                 (Omni would lip-sync it or fail on a speaker who is not in the picture) and goes to voice-overlay.xlsx instead
//   - the reference manifest: id, display kind, file path. NOTHING ELSE about a character.
// It never touches `character.profile` (appearance, biography, outfit). Identity belongs to the attached reference image.

import {
  BINDING, BINDING_CHARACTER_WARDROBE_STATE, CAMERA, CAMERA_LINES, cameraPhrase, DEST, FINAL_HOLD_LINES, GOAL_LINES, KINDS, OFFSCREEN_CUE_RULE, OFFSCREEN_VOICE_CLASSES,
  PROP_IDENTITY_RULE, SECTION_GAP, STABILITY, VISUAL_LINES, WARDROBE_LOCK_RULE, CONSTRAINT_LINES_LEAN, audioLines, audioLinesLean, audioLinesV2, channelOf, constraintGroups, fmtSeconds, heardVoiceRef, incidentalId, incidentalRule, isAudibleChannel,
  bindingLines, bindingModeOf, cameraLines, isCompact, isLean, isIncidentalBeat, isV2, isV3, isV4, isVisibleIncidentalBeat, performanceLines, silentRule, tagIn, wardrobeStateRule, whoOf,
  VOICE_CONTINUITY_LINE, clearVoiceLine, indistinctVoiceCue, SIGNAL_ONLY_LINE, paramsOf, SHOT_CONTINUES_LINE, cameraLinesFor, narrativeOn, NARRATIVE_CAMERA_LINES,
} from './protocol.mjs';
import { SHOT_SIZES } from './upstream.mjs';
import { holdFillLine, holdFillOf, secondsWord } from './holdfill.mjs';
import { depictionLines, segmentFunctions, treatmentOf } from './depiction.mjs';
import { claimedBeats, contentSeconds, holdOf, indexInput, otsForegroundLine, otsIdentityOn, otsOwners, outfitOf, ownsBeats, segmentDuration, segmentSource } from './planner.mjs';
import { BODY_STATE_RULE, bodyStateLine, bodyStatesOf } from './bodystate.mjs';
import { DOOR_RULE, doorRuleOn, hasDoorEvent } from './doors.mjs';
import { POSITION_RULE, positionFacingOn, positionLines } from './positions.mjs';
import { BACKGROUND_RULE, backgroundLine, backgroundOf } from './background.mjs';
import { declareReferences, declaredOn, sortedManifest } from './declared.mjs';
import { directionOn, heldComposition, mergedOpening } from './direction.mjs';
import { innerLifeOn, innerLines } from './inner.mjs';
import { cameraMotionOn, cameraMoveText } from './cameramotion.mjs';
import { beatTimingOn, cueFor, segmentLineSchedule } from './beattiming.mjs';

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const followingCuts = (seg, ci) => {
  let n = 0;
  while (seg.cuts[ci + 1 + n] && !ownsBeats(seg.cuts[ci + 1 + n])) n += 1;
  return n;
};
const endSentence = (s) => (/[.!?…]$/.test(s) ? s : `${s}.`);
/**
 * lean: "Opening state:" repeats the scene description when the opening text IS the description without its leading clause (the "In @LOC-X," / "Night, at @LOC-X:" that names the place),
 * compared word for word, case and spacing aside. Only then is the line left out; any difference keeps it (nothing is merged, shortened or reworded).
 */
export function openingIsDuplicate(blocking, startState) {
  const norm = (s) => clean(s).toLowerCase();
  const m = endSentence(clean(blocking)).match(/^[\s\S]*?[:,] ([\s\S]*)$/);
  return Boolean(clean(startState)) && Boolean(m) && norm(m[1]) === norm(endSentence(clean(startState)));
}
const capital = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/**
 * Attachments in upload order: location → characters → props → optional keyframes.
 * Characters are the on-screen cast of the segment's cuts, in order of first appearance.
 * Only character/location/prop references are required; keyframes appear only if the plan supplies them.
 */
export function buildManifest(input, seg, { fileExists = null } = {}) {
  const ix = indexInput(input);
  const scene = ix.scenes.get(seg?.scene);
  const items = [];
  const add = (kind, id, file, extra = {}) => {
    // the tag is the id of the reference that is attached: an outfit variant (CHAR-OLIVIA-DRESS) is a different image from the base (CHAR-OLIVIA), so it is named by its own id
    const tag = tagIn(extra.id ?? id);
    items.push({ tag, kind, id, attachment: items.length + 1, role: KINDS[kind].label, file: file ?? null, ...extra, ...(extra.id && extra.id !== id ? { authorTag: tagIn(id) } : {}) });
  };
  if (scene) {
    const loc = ix.locs.get(scene.location);
    add('location', scene.location, loc?.reference);
  }
  const chars = [...new Set((seg?.cuts ?? []).flatMap((c) => c?.characters ?? []))];
  // a character is attached ONCE, with the outfit it wears in the segment's scene: `id` / `file` / `tag` are those of that outfit's reference (the plain character reference for the base outfit),
  // `characterId` is the character and `authorTag` (outfit variants only) the character's own tag, which the plan text may use: compileSegment writes the prompt with the attached reference's
  // own tag everywhere (an ID that is attached is called by exactly that ID: CHAR-OLIVIA and CHAR-OLIVIA-DRESS are two reference images).
  for (const id of chars) {
    const ch = ix.chars.get(id);
    const outfit = outfitOf(ch, seg?.scene, (seg?.cuts ?? []).find((c) => c?.characters?.includes(id))?.beats?.[0]); // the look at the first cut that shows the person
    add('character', id, outfit ? outfit.reference : ch?.reference, { id: outfit?.id ?? id, characterId: id, outfit: outfit?.code ?? null });
  }
  const props = [...new Set((seg?.cuts ?? []).flatMap((c) => c?.props ?? []))];
  for (const id of props) add('prop', id, ix.props.get(id)?.reference);
  (seg?.cuts ?? []).forEach((c, i) => {
    if (typeof c?.keyframe === 'string' && c.keyframe.trim()) add('keyframe', `KEYFRAME-${i + 1}`, c.keyframe, { cut: i + 1 });
  });
  if (fileExists) for (const it of items) it.exists = it.file ? Boolean(fileExists(it.file)) : false;
  return declaredOn(input) ? sortedManifest(items) : items; // declared references (declared.mjs): the attachment order is the alphabetical order of the ids
}

/** The text that is delivered for a compiled segment: the canonical prompt, or (declared references pinned) the same prompt with its references declared once and called by name. */
/** The delivered form of a prompt, or the reason it cannot be written: gates.mjs reports that reason as a failure of this one segment (no delivered text exists for it). */
function declaredForm(canonical, manifest, input) {
  try {
    return { final: declareReferences(canonical, manifest, input) };
  } catch (e) {
    return { declareError: e.message };
  }
}

export const finalPrompt = (compiled) => compiled?.final ?? compiled?.prompt;

/* ---------------- speech routing ---------------- */

/**
 * The depiction functions a segment's claimed script beats call for (threat, fired, injury, violence, intimacy, minor, restraint): kind → the script cue.
 * Empty for a neutral segment and for a run that is not pinned to the content treatment (`input.contentTreatment`, references/sensitive-scenes.md).
 */
export function treatmentKinds(input, seg) {
  if (!treatmentOf(input)) return new Map();
  const scene = indexInput(input).scenes.get(seg?.scene);
  const beats = [];
  for (const cut of seg?.cuts ?? []) if (ownsBeats(cut)) beats.push(...(claimedBeats(scene, cut) ?? []));
  return segmentFunctions({ beats, cast: [...new Set((seg?.cuts ?? []).flatMap((c) => c?.characters ?? []))], input, platform: 'omni', headings: [scene?.heading] });
}

/** Everyone listed on screen in any cut of the segment, in order of first appearance. These (and only these) get a CHAR reference attachment. */
export const visibleCharacters = (seg) => [...new Set((seg?.cuts ?? []).flatMap((c) => c?.characters ?? []))];

/**
 * Source-supported wardrobe states that apply to this segment: one per visible CHAR whose scene carries a state for it (scene.wardrobe,
 * loaded from the quote-verified source/wardrobe-states.json). Every other visible character keeps the outfit of their reference image.
 */
export function wardrobeStates(input, seg) {
  const scene = indexInput(input).scenes.get(seg?.scene);
  const visible = visibleCharacters(seg);
  return (scene?.wardrobe ?? []).filter((w) => visible.includes(w.who)).map((w) => ({ who: w.who, state: w.state, id: w.id }));
}

/** Distinct speakers whose lines the video prompt speaks (visible speakers and visible incidental roles). */
export const onScreenSpeakers = (units) => [...new Set(units.filter((u) => u.kind === 'line' && u.dest === DEST.OMNI).map((u) => u.who))];

/** Visible incidental roles (no CHAR reference, no attachment) listed on screen in any cut of the segment, in order of first appearance. */
export const visibleIncidentals = (seg) => [...new Set((seg?.cuts ?? []).flatMap((c) => c?.incidentals ?? []))];

/** How a speaker is written in the prompt: @CHAR-X for a character, the functional descriptor ("The security guard") for a visible incidental role. */
export const speakerRef = (scene, id) => (String(id).startsWith('INC-') ? capital((scene?.incidentals ?? []).find((r) => r.id === id)?.descriptor ?? String(id)) : tagIn(id));

/**
 * The destination of one source beat in a segment, judged by VISIBILITY inside that segment (never by the channel name alone).
 * Returns null for a beat that is no speech at all (an action), else { dest, cls }:
 *   voice beat (internal voice / narration)            → EXTERNAL  (cls internal_voice | narration)
 *   incidental line (heard-only role, no character)    → EXTERNAL  (cls incidental)
 *   voice-over / recorded / memory voice               → EXTERNAL  (cls voice_over)
 *   line on a phone / speakerphone / off-screen channel→ OMNI when its speaker is visible in the segment (they lip-sync like any visible speaker),
 *                                                         EXTERNAL otherwise (cls = the channel)
 *   line on_screen                                     → OMNI (the validator requires its speaker to be listed on screen)
 *   line of a VISIBLE INCIDENTAL character             → OMNI (the source puts the role in the picture; the validator requires it listed in the cut)
 * omni-prompt/2 only (`v2`): an unseen phone / speakerphone / off-screen line the story declares `audio.mode: 'clear'` stays in the video prompt as
 *   specified dialogue → OMNI with `heard: true` (spoken by a voice, never by a person on screen; never exported to the overlay).
 */
export function routeBeat(beat, visible = [], v2 = false) {
  if (beat?.kind === 'voice') return { dest: DEST.EXTERNAL, cls: beat.voice };
  if (beat?.kind !== 'line') return null;
  if (v2 && beat.audio?.mode === 'clear' && !beat.voiceover && !isVisibleIncidentalBeat(beat) && isAudibleChannel(channelOf(beat)) && !visible.includes(beat.speaker)) return { dest: DEST.OMNI, cls: null, heard: true };
  if (isIncidentalBeat(beat)) return { dest: DEST.EXTERNAL, cls: 'incidental' };
  if (beat.voiceover) return { dest: DEST.EXTERNAL, cls: 'voice_over' };
  const channel = channelOf(beat);
  if (isAudibleChannel(channel) && !visible.includes(beat.speaker)) return { dest: DEST.EXTERNAL, cls: channel };
  return { dest: DEST.OMNI, cls: null };
}

/**
 * Every unit of speech / voice a segment owns, in order, each with its destination. A cut that only continues a beat run
 * (`continues: true`) owns nothing: the beats were counted once, at the cut that owns them.
 */
export function speechUnits(input, seg) {
  const scene = indexInput(input).scenes.get(seg?.scene);
  const visible = visibleCharacters(seg);
  const v2 = isV2(input);
  const v3 = isV3(input);
  const out = [];
  if (beatTimingOn(input, seg?.scene)) {
    // source/beat-timing.json (beattiming.mjs): a line belongs to the cut that holds its start, and runs over the cuts its seconds reach
    for (const l of segmentLineSchedule(input, seg, paramsOf({}, input), scene)) {
      const cut = seg.cuts[l.cut];
      const b = scene.beats[l.beat - 1];
      const route = routeBeat(b, visible, v2);
      if (!route) continue;
      out.push({
        segmentId: seg.id, scene: seg.scene, beat: b.n, kind: b.kind, voice: b.voice ?? null, speaker: b.speaker ?? null, who: route.heard ? (b.speaker ?? incidentalId(b.speakerLabel)) : whoOf(b), visibleIncidental: Boolean(b.visible && b.incidental), speakerLabel: b.speakerLabel ?? null,
        channel: b.kind === 'line' ? channelOf(b) : null, text: b.text, delivery: clean(cut?.dialogueDelivery?.[b.n] ?? b.delivery), ...(v3 ? { intent: clean(cut?.dialogueIntent?.[b.n]) } : {}), split: b.split ?? null, dest: route.dest, cls: route.cls,
        ...(v2 ? { heard: route.heard === true, audio: b.audio ?? null, runCuts: l.cuts.length } : {}),
        timing: { cut: l.cut + 1, at: l.at, start: l.abs, end: l.end },
      });
    }
    return out;
  }
  (seg?.cuts ?? []).forEach((cut, ci) => {
    if (!ownsBeats(cut)) return;
    for (const b of claimedBeats(scene, cut) ?? []) {
      const route = routeBeat(b, visible, v2);
      if (!route) continue;
      out.push({
        segmentId: seg.id, scene: seg.scene, beat: b.n, kind: b.kind, voice: b.voice ?? null, speaker: b.speaker ?? null, who: route.heard ? (b.speaker ?? incidentalId(b.speakerLabel)) : whoOf(b), visibleIncidental: Boolean(b.visible && b.incidental), speakerLabel: b.speakerLabel ?? null,
        channel: b.kind === 'line' ? channelOf(b) : null, text: b.text, delivery: clean(cut?.dialogueDelivery?.[b.n] ?? b.delivery), ...(v3 ? { intent: clean(cut?.dialogueIntent?.[b.n]) } : {}), split: b.split ?? null, dest: route.dest, cls: route.cls,
        // omni-prompt/2 only: the declared audio treatment of an unseen voice, whether the line is spoken by that unseen voice, how many cuts its run covers
        ...(v2 ? { heard: route.heard === true, audio: b.audio ?? null, runCuts: 1 + followingCuts(seg, ci) } : {}),
      });
    }
  });
  return out;
}

/** omni-prompt/2: a unit that is an unseen diegetic voice (phone / speakerphone / off-screen / heard-only role), whatever its destination. */
export const isUnseenVoice = (u) => u.kind === 'line' && (u.heard === true || (u.dest === DEST.EXTERNAL && OFFSCREEN_VOICE_CLASSES.includes(u.cls)));
/** The voice description of an unseen-voice unit: { mode, voice, trait, channel } with mode null when the story declared nothing (NEEDS CLARIFICATION). */
export const unseenVoiceOf = (u) => ({ mode: u.audio?.mode ?? null, voice: u.audio?.voice ?? null, trait: u.audio?.trait ?? null, channel: u.channel });

/**
 * The canonical AUDIO lines of a segment. v1: the original wording. v2: one line per declared unseen voice (see protocol VOICE_MODES), no contradiction
 * with the dialogue lines ("No generated dialogue." only when the segment has no dialogue, voice or signal cue).
 */
export function audioLinesFor(input, seg, units = speechUnits(input, seg)) {
  const hasDialogue = units.some((u) => u.kind === 'line' && u.dest === DEST.OMNI);
  const multi = onScreenSpeakers(units).length > 1;
  if (!isV2(input)) return audioLines(hasDialogue, { multi });
  const voices = [];
  let signal = false;
  let acrossCuts = false;
  for (const u of units.filter(isUnseenVoice)) {
    const v = unseenVoiceOf(u);
    if (v.mode === 'signal') signal = true;
    else if (v.mode === 'clear' || v.mode === 'indistinct') {
      if (v.mode === 'indistinct' && u.runCuts > 1) acrossCuts = true;
      if (!voices.some((x) => x.mode === v.mode && x.voice === v.voice && x.trait === v.trait && x.channel === v.channel)) voices.push(v);
    }
  }
  if (isLean(input)) return audioLinesLean({ hasDialogue, multi, voices, signal, acrossCuts });
  return audioLinesV2({ hasDialogue, multi, voices, signal, acrossCuts, v3: isV3(input), v4: isV4(input) });
}

/** Units the video prompt does NOT speak: exported to voice-overlay.xlsx. Their text never reaches a prompt. */
export const externalUnits = (input, seg) => speechUnits(input, seg).filter((u) => u.dest === DEST.EXTERNAL);

/** Who is seen and who is only heard, over the WHOLE segment. `externalSpeakers` are named speakers / roles whose speech goes to the overlay. */
export function segmentPresence(input, seg) {
  const external = externalUnits(input, seg).filter((u) => u.kind === 'line');
  const seen = new Set();
  const externalSpeakers = [];
  for (const u of external) {
    const key = u.speaker ?? `label:${u.speakerLabel}`;
    if (seen.has(key)) continue;
    seen.add(key);
    externalSpeakers.push({ id: u.speaker, label: u.speakerLabel, cls: u.cls, beats: external.filter((x) => (x.speaker ?? `label:${x.speakerLabel}`) === key).map((x) => x.beat) });
  }
  return { visibleCharacters: visibleCharacters(seg), visibleIncidentals: visibleIncidentals(seg), externalSpeakers };
}

/**
 * The spoken dialogue a cut speaks, straight from the script beats: only lines routed to OMNI (a visible speaker).
 * A cut that only continues a beat run speaks nothing of its own: the line was given once, in the cut that owns the beats.
 */
export function cutDialogue(input, seg, cut, scene = indexInput(input).scenes.get(seg?.scene)) {
  const timed = beatTimingOn(input, seg?.scene); // source/beat-timing.json: the lines whose start this cut holds (a continues part may hold one)
  if (!timed && !ownsBeats(cut)) return [];
  const visible = visibleCharacters(seg);
  const v2 = isV2(input);
  const v3 = isV3(input);
  const startAt = new Map((cut?.lineStarts ?? []).map((x) => [x.beat, x.at]));
  return (timed ? [...startAt.keys()].sort((a, b) => a - b).map((n) => scene?.beats?.[n - 1]).filter(Boolean) : claimedBeats(scene, cut) ?? [])
    .filter((b) => b.kind === 'line' && routeBeat(b, visible, v2).dest === DEST.OMNI)
    .map((b) => {
      const heard = routeBeat(b, visible, v2).heard === true; // omni-prompt/2: an unseen voice speaks a specified line
      return {
        beat: b.n, speaker: b.speaker, who: heard ? (b.speaker ?? incidentalId(b.speakerLabel)) : whoOf(b), ref: heard ? heardVoiceRef({ voice: b.audio.voice, trait: b.audio.trait, channel: channelOf(b) }) : speakerRef(scene, whoOf(b)),
        text: b.text, delivery: clean(cut?.dialogueDelivery?.[b.n] ?? b.delivery), ...(v3 ? { intent: clean(cut?.dialogueIntent?.[b.n]) } : {}), split: b.split ?? null, ...(heard ? { heard: true } : {}),
        ...(timed ? { at: startAt.get(b.n) ?? 0, cue: cueFor(scene, cut, b.n) } : {}),
      };
    });
}

/**
 * Visible characters (CHAR references and visible incidental roles alike) and the mouth rule each one gets (nobody visible may be left free to lip-sync words that are not written):
 *   no spoken dialogue in the segment → "does not speak, do not lip-sync or silently mouth words"
 *   spoken dialogue elsewhere in it   → "outside the explicitly written dialogue, does not add speech or silent mouthing" (`speaksElsewhere`)
 */
export function silentCharacters(input, seg) {
  const scene = indexInput(input).scenes.get(seg?.scene);
  const speakers = new Set(speechUnits(input, seg).filter((u) => u.kind === 'line' && u.dest === DEST.OMNI).map((u) => u.who));
  return [...visibleCharacters(seg), ...visibleIncidentals(seg)].map((id) => ({ id, ref: String(id).startsWith('INC-') ? speakerRef(scene, id).toLowerCase() : speakerRef(scene, id), speaksElsewhere: speakers.has(id) }));
}

const performanceLine = (p) => {
  const stages = [
    ['stimulus', p?.stimulus],
    ['visible reaction', p?.reaction],
    ['emotional shift', p?.shift],
    ['response', p?.response],
  ].filter(([, v]) => clean(v));
  return `- ${tagIn(p?.who)} — ${stages.map(([k, v]) => `${k}: ${clean(v).replace(/[.;]+$/, '')}`).join('; ')}`;
};

const speechContinuity = (d, who) => {
  if (!d.split) return '';
  const { part, of } = d.split;
  if (part === 1) return `Speech continuity: this is the first part of one longer speech by ${who} that continues in the next video; do not wrap it up or conclude it.`;
  if (part < of) return `Speech continuity: this carries on one longer speech by ${who} from the previous video and continues in the next video; do not restart, repeat or conclude it.`;
  return `Speech continuity: this carries on one longer speech by ${who} from the previous video; do not restart or repeat earlier words.`;
};

/** What follows the speaker on a Dialogue line. v3: the speech act, then the audible voice (`<act>; voice <direction>`); earlier builders: the delivery alone. */
export const deliveryText = (d) => {
  const del = String(d?.delivery ?? '').replace(/[.,;]+$/, '');
  const act = String(d?.intent ?? '').replace(/[.,;]+$/, '');
  return act ? (del ? `${act}; voice ${del}` : act) : del;
};

const section = (title, lines) => `${title}\n\n${lines.join('\n')}`;

const stagesOf = (p) => [['stimulus', p?.stimulus], ['visible reaction', p?.reaction], ['emotional shift', p?.shift], ['response', p?.response]].filter(([, v]) => clean(v)).map(([k, v]) => `${k}: ${clean(v).replace(/[.;]+$/, '')}`).join('; ');

/**
 * Narrative style (protocol.narrativeOn): the SEQUENCE section that stands in for TIMELINE. The scene is told as one continuous run: the written actions in order, what each person does and feels
 * (their entries in order), every line of dialogue with the second it starts at, where each person looks, the sounds, then the final hold with the second it starts at.
 * It reads the same plan fields as the timeline, minus everything that is the camera or a cut (size, lens, camera position, composition, movement, focus, lighting, time blocks).
 */
function narrativeSection(input, seg, scene) {
  const cuts = seg?.cuts ?? [];
  const content = contentSeconds(seg);
  const direction = directionOn(input);
  const compact = isCompact(input);
  const timed = beatTimingOn(input, seg?.scene);
  const out = [`One continuous scene: ${secondsWord(content)} seconds of story, then the final hold. You choose the camera angles, the shot sizes and where to cut; what is fixed is where each person stands and looks, the order of the actions, the second each line starts at and the second the final hold starts at.`];
  const actions = cuts.map((c) => clean(c?.action)).filter(Boolean).map(endSentence);
  if (actions.length) out.push(`Action: ${actions.join(' ')}`);
  const byWho = new Map();
  for (const c of cuts) for (const p of (c?.performance ?? []).filter((x) => x?.who)) { if (!byWho.has(p.who)) byWho.set(p.who, []); byWho.get(p.who).push(p); }
  if (byWho.size) out.push('Performance:', ...[...byWho].map(([who, list]) => `- ${tagIn(who)} — ${list.map(stagesOf).filter(Boolean).join('. Then ')}`));
  const spoken = [];
  let t = 0;
  for (const cut of cuts) {
    for (const d of cutDialogue(input, seg, cut, scene)) spoken.push({ d, abs: timed ? t + (d.at ?? 0) : t });
    t += (Number(cut?.seconds) || 0) - holdOf(cut);
  }
  spoken.sort((a, b) => a.abs - b.abs || a.d.beat - b.d.beat);
  if (spoken.length) {
    out.push('Dialogue:');
    for (const { d, abs } of spoken) out.push(`- ${d.ref} [from ${fmtSeconds(abs)}s${d.cue ? `, ${d.cue.replace(/[.;,]+$/, '')}` : ''}]${deliveryText(d) ? `, ${deliveryText(d)}` : ''}: "${d.text}"`);
    for (const { d } of spoken) { const c = speechContinuity(d, d.ref); if (c) out.push(c); }
  }
  const looks = cuts.map((c) => clean(c?.eyeline)).filter(Boolean).map((s) => s.replace(/[.;]+$/, ''));
  if (looks.length) out.push(`Looks: ${looks.join('. Then ')}.`);
  const sounds = [...new Set(cuts.map((c) => clean(c?.sfx)).filter(Boolean).map((s) => s.replace(/[.;]+$/, '')))];
  if (sounds.length) out.push(`Sound: ${sounds.join('; ')}.`);
  const last = cuts[cuts.length - 1];
  if (last?.endHold != null) {
    const held = clean(direction ? heldComposition(seg, last) : compact && clean(seg?.endState) ? seg.endState : last.endHold.state).replace(/[.;]+$/, '');
    out.push(...(held ? [`Held composition: ${held}.`] : []), holdFillLine(t, t + holdOf(last)), ...FINAL_HOLD_LINES);
  }
  return `SEQUENCE\n\n${out.join('\n')}`;
}

/**
 * @param opts.constraints  caller's global constraints (one string each), appended after the compiler's own
 * @param opts.fileExists   (path) → bool; when given the manifest records whether each file exists
 * @returns {{ prompt, manifest, durationSeconds, contentSeconds, startState, endState, source, segmentId, external, silent }}
 *   `prompt` is the canonical (timeline) prompt the gates read. With the narrative pin (protocol.narrativeOn) the result also carries `narrative` (the canonical narrative prompt, tags) and `final`
 *   (the narrative prompt in its delivered form): finalPrompt() returns it, so every writer of the delivered files delivers the narrative text.
 */
export function compileSegment(input, seg, opts = {}) {
  const c = compileSegmentStyle(input, seg, opts, 'timeline');
  if (!narrativeOn(input)) return c;
  const n = compileSegmentStyle(input, seg, opts, 'narrative');
  return { ...c, narrative: n.prompt, final: n.final ?? n.prompt, ...(n.declareError ? { declareError: n.declareError } : {}) };
}

function compileSegmentStyle(input, seg, { constraints = [], fileExists = null } = {}, style = 'timeline') {
  const narrative = style === 'narrative';
  const ix = indexInput(input);
  const scene = ix.scenes.get(seg?.scene);
  const manifest = buildManifest(input, seg, { fileExists });
  const duration = segmentDuration(seg);
  const sections = [];
  const units = speechUnits(input, seg);
  const visible = visibleCharacters(seg);
  const hasDialogue = units.some((u) => u.kind === 'line' && u.dest === DEST.OMNI);
  const v2 = isV2(input);
  const wardrobe = wardrobeStates(input, seg);

  /* GENERATION GOAL */
  sections.push(section('GENERATION GOAL', GOAL_LINES(duration)));

  /* REFERENCE BINDING */
  const compact = isCompact(input); // promptMode compact (protocol.mjs): what the prompt already says elsewhere is not said twice
  const lean = isLean(input); // promptMode lean = compact + shorter fixed blocks (protocol.mjs); no scene content is touched
  sections.push(section('REFERENCE BINDING', bindingLines(manifest, (m) => wardrobe.some((w) => w.who === (m.characterId ?? m.id)), bindingModeOf(input))));

  /* SCENE STATE */
  const state = [];
  const direction = directionOn(input); // source/direction.json (direction.mjs): one opening description, the author's held image
  const opening = Boolean(clean(seg?.startState)) && !(lean && openingIsDuplicate(seg?.blocking, seg.startState)); // "Opening state:" is printed
  const blockingText = direction && opening ? mergedOpening(seg?.blocking, seg?.startState).blocking : clean(seg?.blocking); // direction: the locked opening owns every person it places
  if (blockingText) state.push(endSentence(blockingText));
  if (isV3(input) && clean(seg?.intent)) state.push(`Dramatic intent: ${endSentence(clean(seg.intent))}`); // omni-prompt/3: who is doing what to whom, stated once
  const placed = positionFacingOn(input) ? positionLines(seg, tagIn) : []; // source/position-facing.json (positions.mjs): who is where and faces which way, one short line
  state.push(...placed);
  const crowd = backgroundLine(backgroundOf(input, seg)); // source/background-cast.json (background.mjs): extras the source puts in the place
  if (crowd) state.push(crowd);
  if (opening) state.push(`Opening state: ${endSentence(clean(seg.startState))}`); // lean: not when it only repeats the description above
  if (innerLifeOn(input)) state.push(...innerLines(seg, (id) => tagIn(id), { narrative })); // source/inner-life.json (inner.mjs): what each person feels, wants and hides, and how strongly across the shots (narrative: as a course, with no shots to count)
  if (clean(seg?.appearanceChange)) state.push(`Appearance change: ${endSentence(clean(seg.appearanceChange))}`); // the segment that opens a new look says how it comes about on screen
  if (clean(seg?.endState) && !compact) state.push(`Closing state: ${endSentence(clean(seg.endState))}`); // compact: printed once, as the held composition of the final hold
  const body = bodyStatesOf(input, seg); // source/body-states.json (bodystate.mjs): wounds, stains, bandages the source gives, the same words in every segment they cover
  for (const b of body) state.push(bodyStateLine(tagIn(b.who), b.states));
  sections.push(section('SCENE STATE', state));

  /* TIMELINE */
  const tl = [];
  let t = 0;
  const timed = beatTimingOn(input, seg?.scene); // source/beat-timing.json (beattiming.mjs): lines start where the timing puts them, and a locked cut may continue the previous shot
  const lineSched = timed ? segmentLineSchedule(input, seg, paramsOf({}, input), scene) : [];
  (narrative ? [] : seg?.cuts ?? []).forEach((cut, ci) => {
    const hold = holdOf(cut);
    const len = (Number(cut?.seconds) || 0) - hold;
    const out = [];
    const line = (k, v) => {
      const x = clean(v);
      if (x) out.push(`${k}: ${x}`);
    };
    const cutStart = t;
    out.push(`[${fmtSeconds(t)}-${fmtSeconds(t + len)}s]`);
    t += len;
    const sameShot = timed && ci > 0 && cut?.sameTake === true;
    if (sameShot) out.push(SHOT_CONTINUES_LINE); // the plan marked this locked cut as the same take as the one before it (same set-up): no cut
    else if (ci > 0 && !compact) out.push('Hard cut from the previous shot.'); // compact: CAMERA says every timeline block is a hard cut
    line('Shot size', SHOT_SIZES[cut?.size]?.phrase ? capital(SHOT_SIZES[cut.size].phrase) : '');
    if (!sameShot) line('Lens', cut?.lens);
    if (!sameShot) line('Camera position', cut?.cameraPosition);
    line('Composition', cut?.composition);
    if (otsIdentityOn(input)) { const owners = otsOwners(cut); if (owners.length) out.push(otsForegroundLine(owners.map((id) => tagIn(id)))); } // pin source/ots-identity.json: the foreground shoulder / head is said to be that character
    line('Camera movement', capital(cameraPhrase(input, cut?.camera)) + (cameraMotionOn(input) && cameraMoveText(cut) ? ` — ${cameraMoveText(cut).replace(/[.;]+$/, '')}` : '')); // source/camera-motion.json: what the move holds at the start and where it ends
    if (!(lean && cut?.stability === 'stable')) line('Stability', capital(STABILITY[cut?.stability] ?? '')); // lean: "Stable" is the constant of every cut, only a different stability is said
    line('Action', cut?.action);
    const perf = (cut?.performance ?? []).filter((p) => p?.who);
    if (perf.length) out.push('Performance:', ...perf.map(performanceLine));
    const spoken = cutDialogue(input, seg, cut, scene);
    if (timed) {
      // the lines whose start this cut holds, each with its second when it does not open the cut; a line still sounding from an earlier cut is carried on
      const running = lineSched.filter((l) => l.cut < ci && l.cuts.includes(ci) && routeBeat(scene.beats[l.beat - 1], visible, v2)?.dest === DEST.OMNI);
      if (spoken.length) {
        out.push('Dialogue:');
        for (const d of spoken) out.push(`- ${d.ref}${d.at > 0.05 ? ` [from ${fmtSeconds(cutStart + d.at)}s${d.cue ? `, ${d.cue.replace(/[.;,]+$/, '')}` : ''}]` : ''}${deliveryText(d) ? `, ${deliveryText(d)}` : ''}: "${d.text}"`);
        const follow = Math.max(0, ...lineSched.filter((l) => l.cut === ci && spoken.some((d) => d.beat === l.beat)).map((l) => l.cuts.length - 1));
        if (follow) out.push(`Dialogue span: this line is spoken once and runs unbroken across this shot and the next ${follow} shot${follow > 1 ? 's' : ''}, in one continuous delivery; pace, pitch, volume and breath do not reset at a cut.`);
        for (const d of spoken) { const c = speechContinuity(d, d.ref); if (c) out.push(c); }
      }
      if (running.length) {
        const who = [...new Set(running.map((l) => { const b = scene.beats[l.beat - 1]; return routeBeat(b, visible, v2).heard ? heardVoiceRef({ voice: b.audio.voice, trait: b.audio.trait, channel: channelOf(b) }) : speakerRef(scene, whoOf(b)); }))];
        out.push(`Dialogue continuation: ${who.join(' and ')} keeps speaking the same unbroken line begun in the previous shot; the voice carries across the cut without a break, with the same delivery and no reset of pace, pitch, volume or breath, and no word is repeated, restarted or added.`);
      }
      if (!spoken.length && !running.length && !compact) out.push('Dialogue: none');
    } else if (spoken.length) {
      out.push('Dialogue:');
      for (const d of spoken) out.push(`- ${d.ref}${deliveryText(d) ? `, ${deliveryText(d)}` : ''}: "${d.text}"`);
      const follow = followingCuts(seg, ci);
      if (follow) out.push(`Dialogue span: this line is spoken once and runs unbroken across this shot and the next ${follow} shot${follow > 1 ? 's' : ''}, in one continuous delivery; pace, pitch, volume and breath do not reset at a cut.`);
      for (const d of spoken) { const c = speechContinuity(d, d.ref); if (c) out.push(c); }
    } else if (!ownsBeats(cut)) {
      const who = [...new Set((claimedBeats(scene, cut) ?? []).filter((b) => b.kind === 'line' && routeBeat(b, visible, v2).dest === DEST.OMNI).map((b) => (routeBeat(b, visible, v2).heard ? heardVoiceRef({ voice: b.audio.voice, trait: b.audio.trait, channel: channelOf(b) }) : speakerRef(scene, whoOf(b)))))];
      if (who.length) out.push(`Dialogue continuation: ${who.join(' and ')} keeps speaking the same unbroken line begun in the previous shot; the voice carries across the cut without a break, with the same delivery and no reset of pace, pitch, volume or breath, and no word is repeated, restarted or added.`);
      else if (!compact) out.push('Dialogue: none');
    } else if (!compact) out.push('Dialogue: none');
    line('Eyeline', cut?.eyeline);
    line('Focus', cut?.focus);
    line('Lighting', cut?.lighting);
    line('Sound', cut?.sfx);
    const kf = manifest.find((m) => m.kind === 'keyframe' && m.cut === ci + 1);
    if (kf) out.push(`Composition reference: ${kf.tag} (framing only; identity comes from the character references).`);
    tl.push(out.join('\n'));
    if (cut?.endHold != null) {
      const held = clean(direction ? heldComposition(seg, cut) : compact && clean(seg?.endState) ? seg.endState : cut.endHold.state).replace(/[.;]+$/, ''); // compact: the closing state IS the held composition; direction: the author's endHold.state (direction.mjs)
      // pin source/hold-fill.json (holdfill.mjs): the hold starts where the content ends and runs to the end of the clip; it is said once, with what it is
      tl.push(['[final hold]', ...(held ? [`Held composition: ${held}.`] : []), ...(holdFillOf(input) != null ? [holdFillLine(t, t + holdOf(cut))] : []), ...FINAL_HOLD_LINES].join('\n'));
    }
  });
  sections.push(narrative ? narrativeSection(input, seg, scene) : `TIMELINE\n\n${tl.join('\n\n')}`); // narrative: one continuous sequence, no time blocks

  /* PERFORMANCE · CAMERA · AUDIO · VISUAL */
  sections.push(section('PERFORMANCE', performanceLines(input)));
  sections.push(section('CAMERA', narrative ? NARRATIVE_CAMERA_LINES : cameraLinesFor(input, timed ? seg : null))); // a segment whose plan continues a shot says so (cameraLinesFor); every other segment keeps cameraLines(input); narrative: the camera is the model's
  const sound = clean(seg?.soundscape);
  const acoustics = hasDialogue ? clean(seg?.voiceAcoustics) : '';
  sections.push(section('AUDIO', [...audioLinesFor(input, seg, units), ...(sound ? [`Scene ambience: ${endSentence(sound)}`] : []), ...(acoustics ? [`Vocal acoustics: ${endSentence(acoustics)}`] : [])]));
  if (!lean) sections.push(section('VISUAL', VISUAL_LINES));

  /* CONSTRAINTS */
  const silent = silentCharacters(input, seg);
  const offscreenCue = units.some((u) => u.kind === 'line' && (u.dest === DEST.EXTERNAL || u.heard === true)); // a voice that is heard but not seen (generated outside Omni, or v2 heard-only dialogue)
  const extra = [
    ...constraints.map(clean).filter(Boolean),
    ...(offscreenCue ? [OFFSCREEN_CUE_RULE] : []),
    ...(placed.length ? [POSITION_RULE] : []), // source/position-facing.json (positions.mjs)
    ...(crowd ? [BACKGROUND_RULE] : []), // source/background-cast.json (background.mjs)
    ...(doorRuleOn(input) && hasDoorEvent(seg) ? [DOOR_RULE] : []), // source/door-rule.json (doors.mjs)
    ...(visibleIncidentals(seg).length ? [incidentalRule(visibleIncidentals(seg).map((id) => speakerRef(scene, id).toLowerCase()))] : []),
    ...silent.map((s) => silentRule(s.ref, { speaksElsewhere: s.speaksElsewhere })),
  ];
  const cg = constraintGroups(input);
  const groups = lean
    ? [
      // lean: the two fixed lines replace both fixed groups and the WARDROBE CONTINUITY LOCK; every rule that depends on this segment stays
      [...CONSTRAINT_LINES_LEAN, ...(manifest.some((m) => m.kind === 'prop') ? [PROP_IDENTITY_RULE] : [])],
      ...(wardrobe.length || body.length ? [[...wardrobe.map((w) => wardrobeStateRule(tagIn(w.who), w.state)), ...(body.length ? [BODY_STATE_RULE] : [])]] : []),
      ...(extra.length ? [[...new Set(extra)]] : []),
      ...(treatmentOf(input) ? [depictionLines(treatmentKinds(input, seg), { platform: 'omni' })].filter((g) => g.length) : []),
    ]
    : [
      [...cg[0], ...(manifest.some((m) => m.kind === 'prop') ? [PROP_IDENTITY_RULE] : [])],
      ...(manifest.some((m) => m.kind === 'character') ? [[WARDROBE_LOCK_RULE, ...wardrobe.map((w) => wardrobeStateRule(tagIn(w.who), w.state)), ...(body.length ? [BODY_STATE_RULE] : [])]] : []),
      cg[1],
      ...(extra.length ? [[...new Set(extra)]] : []),
      ...(treatmentOf(input) ? [depictionLines(treatmentKinds(input, seg), { platform: 'omni' })].filter((g) => g.length) : []),
    ];
  sections.push(`CONSTRAINTS\n\n${groups.map((g) => g.join('\n')).join('\n\n')}`);

  return {
    segmentId: seg?.id,
    source: segmentSource(input, seg),
    durationSeconds: duration,
    contentSeconds: contentSeconds(seg),
    manifest,
    startState: clean(seg?.startState),
    endState: clean(seg?.endState),
    external: units.filter((u) => u.dest === DEST.EXTERNAL),
    silent: silent.map((s) => ({ ...s, ref: withOutfitTags(s.ref, manifest) })), // the mouth rule in the prompt names the attached reference (outfit variants: its own tag)
    wardrobe,
    prompt: withOutfitTags(sections.join(SECTION_GAP), manifest),
    ...(declaredOn(input) ? declaredForm(withOutfitTags(sections.join(SECTION_GAP), manifest), manifest, input) : {}),
  };
}

/**
 * A person attached with an OUTFIT reference is named by that reference's own id everywhere in the prompt (dialogue lines, performance, the authored text): the plan is written with the
 * character's tag (`authorTag`, @CHAR-OLIVIA), the prompt carries the tag of the image that is attached (@CHAR-OLIVIA-DRESS), exactly as the REFERENCE BINDING and the manifest say.
 * A tag that is already the outfit's own (or any longer id such as @CHAR-OLIVIA-GLOWUP) is not touched.
 */
export function withOutfitTags(prompt, manifest) {
  let out = prompt;
  for (const m of manifest) {
    if (!m.authorTag || m.authorTag === m.tag) continue;
    out = out.replace(new RegExp(`${m.authorTag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9-])`, 'g'), m.tag);
  }
  return out;
}

export function compilePlan(input, plan, opts = {}) {
  return (plan?.segments ?? []).map((seg) => compileSegment(input, seg, opts));
}

/** Human-readable production sheet: the items every segment must carry. */
export function renderSheet(input, plan, compiled) {
  const out = [`# ${input.title} — Omni Flash production sheet`, ''];
  for (const c of compiled) {
    const b = c.source.beats ? `beats ${c.source.beats[0]}–${c.source.beats[1]}` : 'beats ?';
    out.push(`## ${c.segmentId}`, '');
    out.push(`- **Source:** ${c.source.sceneId} (${c.source.heading ?? '?'}), ${b}`);
    out.push(`- **Duration:** ${fmtSeconds(c.durationSeconds)}s requested (content ${fmtSeconds(c.contentSeconds)}s + natural end hold; content ceiling ${paramsOf(plan, input).maxContentSeconds}s, total ceiling ${paramsOf(plan, input).maxSegmentSeconds}s)`);
    out.push('- **Reference manifest:**');
    for (const m of c.manifest) out.push(`  ${m.attachment}. \`${m.tag}\` — ${m.role} — ${m.file ?? 'NO FILE DECLARED'}${m.exists === false ? ' ⚠ file not found' : ''}`);
    if (c.external.length) out.push(`- **External audio (voice-overlay.xlsx only, not in the prompt):** ${c.external.map((v) => `beat ${v.beat} (${v.cls})`).join(', ')}`);
    out.push(`- **Start state:** ${c.startState}`, `- **End state:** ${c.endState}`, '', '**Final Omni prompt**', '', '```text', c.prompt, '```', '');
  }
  return out.join('\n');
}
