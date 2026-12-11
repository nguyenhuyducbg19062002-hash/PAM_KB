// Deterministic validation gates for the Omni Flash production pipeline.
// Every gate is code, none calls a model. `gateReport` returns [{ id, label, ok, detail }].
//
// Gates read three things: the plan (planner's structured output), the input (script beats +
// reference data) and the compiled prompt. Prompts are recompiled from plan + input unless the
// caller passes `ctx.prompts` (segment id → text) to audit prompts that already exist on disk.

import { checkInput } from './adapter.mjs';
import { audioLinesFor, compileSegment, cutDialogue, externalUnits, isUnseenVoice, onScreenSpeakers, openingIsDuplicate, speakerRef, speechUnits, treatmentKinds, unseenVoiceOf, visibleIncidentals, withOutfitTags } from './compiler.mjs';
import { graphicIssues, lostEvents, promptTexts, treatmentOf } from './depiction.mjs';
import { letteringIn, segmentLettering } from './lettering.mjs';
import { beatRuns, beatSeconds, castContinuityOn, claimedBeats, contentSeconds, frameCastOn, fusesWithLine, otsIdentityOn, otsOwners, isOtsFraming, propPersistenceOf, scenePresenceOf, holdOf, indexInput, lookChangeBeats, looksStartingAt, outfitOf, ownsBeats, r1, referenceCount, referenceIdOf, speechFusionOn } from './planner.mjs';
import {
  ACT_RE, ACT_RE_V4, ADDED_TEXT_ASK_RE, AUTHORED_SECTIONS, AUTHOR_FORBIDDEN, BARE_EMOTION, CLARIFY, VOICE_IMPLIED_RE, heardVoiceRef, bindingLines, bindingModeOf, isCompact, isLean, sectionsOf, isV2, isV3, isV4, performanceLines, requiredConstraints, SIGNAL_ONLY_LINE, BINDING, BINDING_CHARACTER_WARDROBE_STATE, CAMERA, CAMERA_LINES, DEST, FINAL_HOLD_LINES, GOAL_LINES, H3_MARKERS, H3_PLAN_KEYS,
  DELIVERY_MAX_WORDS, GARMENT_CHANGE_RE, GARMENT_RE, HOLD_EVENT, IDENTITY_LEXICON, IDENTITY_PATTERNS, OFFSCREEN_CUE_RULE, incidentalRule, PROFILE_SKIP_KEYS, SECTIONS, STABILITY, STATIC_WORDS, UNDERPOWERED_PHRASES,
  ESCALATION_RE, EYE_CLASH, FACE_RE, FACE_RE_V4, FACE_TRANSITION_RE, LOUD_RE, MUTED_RE, QUIET_ACT_RE, QUIET_FUNCTION_RE, registerSig, STRAIN_TERMS, STRAIN_TERMS_V4, TAG_RE, TURN_RE, VISUAL_LINES, audibleFacets, cameraLines, WARDROBE_LOCK_RULE, deliveryQuality, dialogueParts, fmtSeconds, isHardBoundary, paramsOf, parseSections, silentRule, stressMarks, stripDialogue, stripTags, tagIn, wardrobeStateRule,
} from './protocol.mjs';
import { SHOT_SIZES, segSeconds } from './upstream.mjs';
import { BODY_STATE_RULE, bodyStateIssues, bodyStateLine, bodyStatesOf, bodyStatesOn, checkBodyStates } from './bodystate.mjs';
import { DOOR_RULE, doorBoundaryIssues, doorIssues, doorRuleOn, hasDoorEvent } from './doors.mjs';
import { viewGeometryIssues, viewGeometryOn, viewGeometryWarnings } from './viewgeometry.mjs';
import { stagingChecksOn, stagingIssues, travelIssues, whoMovesOn } from './stagingchecks.mjs';
import { MUSIC_RULE, musicGateOn, musicIssues } from './music.mjs';
import { directionOn, endHoldIssues, heldComposition } from './direction.mjs';
import { cutSplitOf } from './cutsplit.mjs';
import { innerIssues, innerLifeOn, innerSceneIssues, withoutIntensity } from './inner.mjs';
import { nameMatchingOn, namesInProse } from './namematch.mjs';
import { cameraMotionIssues, cameraMotionOn, cameraMoveIssues, cutMaxOf, reasonReuseIssues } from './cameramotion.mjs';
import { cutDirectionIssues, sceneDirectionOn, sceneTurnIssues } from './scenedirection.mjs';
export { viewGeometryWarnings };
import { POSITION_RULE, positionFacingOn, positionIssues, positionLines } from './positions.mjs';
import { BACKGROUND_RULE, backgroundIssues, backgroundLine, backgroundOf, backgroundOn, checkBackground } from './background.mjs';

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const EPS = 1e-9;
const nonDialogue = stripDialogue;
/** A delivery without its stress marks: the marked words are words of the line (‘even’, ‘quiet’), not register wording. */
const unstressed = (t) => String(t ?? '').replace(/‘[^‘’]*’/g, ' ');
const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordRe = (s) => new RegExp(`(?<![\\p{L}\\p{N}])${esc(s)}(?![\\p{L}\\p{N}])`, 'iu');

/** Every piece of free text the planner wrote for a segment. */
/**
 * NOT a gate (nothing is refused): the author's check loop prints these warnings. A `cameraPosition` that puts the CAMERA in a seat ("from the rear seat") was read by the model as where the
 * PEOPLE sit: the render test of E01-112 (2026-10-18) showed a character in the rear seat in one cut and the front seat in the next. Say where the camera stands against a fixed object
 * ("on the dashboard, looking back at the two front seats") and put every seat in the composition and the action of each cut (references/performance.md, "Where people are, cut by cut").
 * Measured on the 766 cuts of the KB Test A60 batch: one hit, and it is the case the rule is about.
 */
export const CAMERA_SEAT_RE = /\b(?:from|in|on|behind)\b[^,;.]{0,30}\b(?:rear|back|front|driver|passenger)(?:'s)?[ -]+seats?\b|\b(?:back|rear)[ -]?seat\b/i;
export const cameraSeatWarnings = (plan) => (plan?.segments ?? []).flatMap((seg) => (seg.cuts ?? []).map((c, i) => ({ seg, c, i })).filter(({ c }) => CAMERA_SEAT_RE.test(String(c?.cameraPosition ?? '')))
  .map(({ seg, c, i }) => `${seg.id}#${i + 1} cameraPosition "${String(c.cameraPosition).slice(0, 90)}" puts the camera in a seat; a model reads it as where the people sit. Say where the camera stands against a fixed object and name each person's seat in the composition and action`));

/**
 * FRAME CAST (input.frameCast): who is in the picture of a cut must be written in that cut. A character who has a reference and is in frame only as a shoulder, the back of a head, a profile,
 * a blurred figure or a hand was, in the renders, either left out of the prompt (the model then gave that body another face) or named in the composition but missing from `characters`
 * (no performance entry, no mouth rule). The text fields below describe the picture; `eyeline` and the sound / light fields do not (a look can go to someone outside the frame).
 *   1  a CHAR tag in the picture text that is not in `characters` is an error unless its sentence says the person is outside the frame
 *   2  a framing that is over somebody's shoulder (OTS, dirty single, a shoulder in the foreground, the back of a head) while a character of the segment is neither listed nor named in the cut is an error
 *   3  with two or more people listed every one is named by tag in the position / composition / action, so each has a place in the frame
 * Measured on the 1158 cuts of Đường Chỉ Đỏ (564 segments, written before the rule): rule 1 flags 85 cuts, rule 2 none (rule 1 gets there first), rule 3 one cut; 77 segments would need an edit.
 */
export const FRAME_TEXT_FIELDS = ['composition', 'cameraPosition', 'action', 'focus'];
export const OFF_FRAME_RE = /\b(?:off[- ]?(?:screen|frame|camera)|out of (?:the )?(?:frame|shot|sight)|outside (?:of )?(?:the )?(?:frame|shot)|not in (?:the )?(?:frame|shot)|beyond (?:the )?(?:frame|shot)|unseen)\b/i;
export const OVER_SHOULDER_RE = /\bover[- ]the[- ]shoulder\b|\bOTS\b|\bdirty (?:single|over)\b|\bshoulder in (?:the )?foreground\b|\bback of (?:a|the) (?:head|neck)\b/i;
const snippet = (text, tags) => { const t = clean(text); const at = Math.min(...tags.map((x) => t.indexOf(x)).filter((i) => i >= 0)); return t.slice(Math.max(0, at - 25), at + 45); };
/** A sentence of the action puts a named person in the picture: a part of their body ("@CHAR-X's shoulder"), or the background / foreground / behind / blurred / soft. */
export const ACTION_PRESENCE_RE = /@[A-Z0-9][A-Z0-9-]*'s\b|\b(?:in the (?:back|fore)ground|behind|beyond|blurred|out of focus|soft(?:ly)?)\b/i;
const tagHit = (text, tags) => tags.some((t) => new RegExp(`${esc(t)}(?![A-Za-z0-9-])`).test(text));
/**
 * @param cut     plan cut
 * @param people  [{ id: 'CHAR-X', tags: ['@CHAR-X', ...variant tag] }] — every character with a reference attached to the segment
 * @returns       [message] without the cut id
 */
export function frameCastIssues(cut, people) {
  const out = [];
  const listed = new Set(cut?.characters ?? []);
  const sentences = FRAME_TEXT_FIELDS.flatMap((f) => String(cut?.[f] ?? '').split(/[.;]/).map((s) => ({ f, s })).filter((x) => clean(x.s)));
  for (const pe of people) {
    if (listed.has(pe.id)) continue;
    const hit = sentences.find((x) => tagHit(x.s, pe.tags) && !OFF_FRAME_RE.test(x.s) && (x.f !== 'action' || ACTION_PRESENCE_RE.test(x.s))); // an action only says who it is aimed at ("her eyes on @CHAR-X"): it is flagged when it also puts that person in the picture
    if (hit) out.push(`${pe.id} is named in the ${hit.f} ("…${snippet(hit.s, pe.tags)}…") but is not in this cut's characters — if any part of them is in the frame (a shoulder, the back of a head, a profile, a blurred figure, a hand) list them in characters with a performance entry (partial: true when the face is not seen); if they are not in the frame say so in that sentence ("off frame")`);
  }
  const picture = [...FRAME_TEXT_FIELDS, 'eyeline'].map((f) => String(cut?.[f] ?? '')).join(' . ');
  if (OVER_SHOULDER_RE.test(FRAME_TEXT_FIELDS.map((f) => String(cut?.[f] ?? '')).join(' . ')) && !(cut?.incidentals ?? []).length) {
    const lost = people.filter((pe) => !listed.has(pe.id) && !tagHit(picture, pe.tags));
    if (lost.length) out.push(`the framing is over a shoulder / a back of a head, but ${lost.map((x) => x.id).join(', ')} (in this segment) is neither listed nor named in this cut — whose shoulder is it? List and name them, or name them with "off frame" if they are not in the picture`);
  }
  if (listed.size >= 2) {
    const placed = FRAME_TEXT_FIELDS.filter((f) => f !== 'focus').map((f) => String(cut?.[f] ?? '')).join(' . ');
    for (const pe of people) if (listed.has(pe.id) && !tagHit(placed, pe.tags)) out.push(`${pe.id} is on screen with others but is not named in the cameraPosition / composition / action — write where they are in the frame with their tag`);
  }
  return out;
}

/**
 * OVER-THE-SHOULDER IDENTITY gate (input.otsIdentity; text in planner.mjs). @returns [message] without the cut id
 */
export function otsIdentityIssues(cut, people) {
  if (!isOtsFraming(cut)) return [];
  const out = [];
  const partial = (cut?.performance ?? []).filter((e) => e?.partial === true).map((e) => e.who);
  const owners = people.filter((pe) => partial.includes(pe.id) && (cut?.characters ?? []).includes(pe.id));
  if (!owners.length) return ['the picture puts a shoulder / the back of a head in the foreground, but no character listed in this cut has partial: true - whose shoulder is it? List that character with a performance entry and partial: true'];
  const cam = String(cut?.cameraPosition ?? '');
  const said = owners.filter((pe) => pe.tags.some((t) => new RegExp('over[- ]the[- ]shoulder\\b[^.;]*\\bover\\s+' + esc(t) + '[\'’]s\\b[^.;]*shoulder', 'i').test(cam)));
  if (!said.length) out.push('the cameraPosition does not say whose shoulder it is in words the model can act on - write "over-the-shoulder shot over ' + owners[0].tags[0] + '\'s left/right shoulder" (the character listed with partial: true is the person in the foreground; do not describe that foreground figure as dark or as a silhouette)');
  return out;
}

/**
 * SPLIT BODY gate (Script Studio 2026-12-03, KB Tes 3: two doctors in 012, two Grants in 013 and 033, Dana with Kayla's face in 046). A person the cut shows
 * only in part (the over-the-shoulder foreground figure, or a hand and sleeve in a close shot) whom the action also moves (walks, rises, sits, turns round,
 * leaves) is drawn twice: the part in the foreground AND a whole second person doing the move. The move needs its own cut, where they are whole.
 * Only the sentences whose first named person is that person count ("@CHAR-A walks to @CHAR-B" moves A, not B); their own hand or shoulder moving does not.
 * @returns [message] without the cut id
 */
const MOVE_RE = /\b(?:walk(?:s|ing)?|step(?:s|ping)? (?:away|back|out|in|forward|aside|off|down|up|into|toward|towards|to)|rise(?:s)?|rising|stand(?:s|ing)? up|get(?:s|ting)? up|sit(?:s|ting)? (?:down|up)|sits|cross(?:es|ing)?|leave(?:s)?|leaving|enter(?:s|ing)?|come(?:s)? (?:in|back|over|round|around|toward|towards|to)|go(?:es)? (?:out|back|off|up|down|to|toward|towards)|run(?:s|ning)?|climb(?:s|ing)?|kneel(?:s|ing)?|crouch(?:es|ing)?|turn(?:s|ing)? (?:round |around )?(?:to face |toward |towards |into )?(?:the )?(?:camera|lens)|heads (?:to|for|toward|towards|out|off|up|down|back))\b/i; // a turn on the spot is fine ("spins on her, his face turned away from the lens", selftest sample); a turn TO the lens shows the face of a back
export function splitBodyIssues(cut, people) {
  const listed = new Set(cut?.characters ?? []);
  const partial = (cut?.performance ?? []).filter((e) => e?.partial === true && listed.has(e?.who)).map((e) => e.who);
  if (!partial.length) return [];
  const ots = new Set(otsOwners(cut));
  const close = /^(?:close|extreme-close|insert|detail|macro)/.test(String(cut?.size ?? ''));
  const watch = new Set(partial.filter((w) => ots.has(w) || close));
  if (!watch.size) return [];
  const tags = people.flatMap((pe) => pe.tags.map((t) => ({ id: pe.id, t })));
  const out = [];
  for (const sent of String(cut?.action ?? '').split(/[.;!?]/)) {
    if (!clean(sent) || OFF_FRAME_RE.test(sent)) continue;
    let first = null;
    let at = Infinity;
    for (const { id, t } of tags) {
      const m = new RegExp(`${esc(t)}(?![A-Za-z0-9-])(?!['’]s\\b)`).exec(sent);
      if (m && m.index < at) { at = m.index; first = id; }
    }
    // "the hand of @CHAR-X comes to rest", "the coffee of @CHAR-X sits": the thing moves, not the person
    if (!first || !watch.has(first) || /\bof\s+$/i.test(sent.slice(0, at))) continue;
    // only the person's own clause: "@CHAR-X opens her eyes in time to see the blazer go out" moves the blazer
    const own = sent.slice(at).split(/\b(?:to see|to watch|watching|as|while|who|which|that|until|when|before|after)\b/i)[0];
    if (!MOVE_RE.test(own)) continue;
    out.push(`${first} is only partly in this picture (${ots.has(first) ? 'the over-the-shoulder foreground figure' : 'a hand / a sleeve in a close shot'}), but the action moves them ("…${clean(sent).slice(0, 90)}…"): the model then draws a second, whole ${first} doing it (KB Tes 3: two doctors, two Grants). Keep them still in this cut and give the move its own cut where they are whole in the frame`);
  }
  return out;
}

/**
 * PROP PERSISTENCE gate (input.propPersistence; text in planner.mjs). @returns [message] with the segment / cut id inside it
 */
export function propPersistenceIssues(seg, rules) {
  const out = [];
  for (const r of rules) {
    if (!r.scenes.includes(seg?.scene)) continue;
    const tags = ['@' + r.id];
    const live = (seg.cuts ?? []).map((cut, i) => ({ cut, i })).filter(({ cut }) => {
      const b = Array.isArray(cut?.beats) ? cut.beats[0] : null;
      return b == null || ((r.fromBeat == null || b >= r.fromBeat) && (r.toBeat == null || b <= r.toBeat));
    });
    if (!live.length) continue;
    const names = (cut) => FRAME_TEXT_FIELDS.filter((f) => f !== 'focus').flatMap((f) => String(cut?.[f] ?? '').split(/[.;]/).map((s) => ({ f, s }))).filter((x) => tagHit(x.s, tags));
    const outOfFrame = (cut) => names(cut).some((x) => OFF_FRAME_RE.test(x.s));
    const shown = (cut) => (cut?.props ?? []).includes(r.id) && names(cut).some((x) => !OFF_FRAME_RE.test(x.s));
    // a cut frames the room when it is wide / medium, or when its composition (not the camera direction: "looking up the rug" is where the camera points) names the rug, floor or ground
    const framesRoom = (cut) => cut?.size === 'wide' || cut?.size === 'medium' || (/\b(?:rug|floor|ground)\b/i.test(String(cut?.composition ?? '')) && cut?.size !== 'extreme-close');
    const roomCuts = live.filter(({ cut }) => framesRoom(cut));
    // a segment made only of close faces owes nothing; one that frames the room lists the prop in at least one cut
    if (roomCuts.length && !live.some(({ cut }) => shown(cut))) out.push(seg.id + ': ' + r.id + ' stays in the scene (source/prop-persistence.json) but no cut of this segment lists it in props and names it in the composition / action - each segment is generated alone, so the reference would be missing');
    for (const { cut, i } of roomCuts) {
      if (!shown(cut) && !outOfFrame(cut)) out.push(seg.id + '#' + (i + 1) + ': ' + r.id + ' stays where it lies for the whole scene, and this ' + (cut?.size ?? '') + ' cut shows the room / floor; list it in props and name it in the composition (where it is in the frame), or say in the sentence that it is out of the frame');
    }
  }
  return out;
}

/**
 * SCENE PRESENCE gate (input.scenePresence; text in planner.mjs). @returns [message] with the segment / cut id inside it
 */
export function scenePresenceIssues(seg, groups) {
  const out = [];
  for (const g of groups) {
    if (!g.scenes.includes(seg?.scene)) continue;
    const live = (seg.cuts ?? []).map((cut, i) => ({ cut, i })).filter(({ cut }) => {
      const b = Array.isArray(cut?.beats) ? cut.beats[0] : null;
      return b == null || ((g.fromBeat == null || b >= g.fromBeat) && (g.toBeat == null || b <= g.toBeat));
    });
    if (!live.length) continue;
    const lists = (cut, id) => (cut?.characters ?? []).includes(id);
    if (!live.some(({ cut }) => g.who.some((id) => lists(cut, id)))) continue; // the segment attaches nobody of the group: it owes nothing
    const together = g.who.join(' + ');
    for (const id of g.who) {
      if (!live.some(({ cut }) => lists(cut, id))) out.push(seg.id + ': ' + id + ' stands with ' + g.who.filter((x) => x !== id).join(', ') + ' (source/scene-presence.json: ' + together + '), and this segment lists one of them, but no cut lists ' + id + ' - each segment is generated alone, so without a cut that lists them there is no reference and the pair comes apart; list ' + id + ' in a cut (a wide or medium one, with a performance entry) and name them in startState and endState');
      for (const f of ['startState', 'endState']) if (!tagHit(String(seg?.[f] ?? ''), ['@' + id])) out.push(seg.id + ': ' + f + ' does not name ' + id + ', who stands with ' + g.who.filter((x) => x !== id).join(', ') + ' (source/scene-presence.json); write where each of ' + together + ' stands, by tag');
    }
    for (const { cut, i } of live) {
      if (cut?.size !== 'wide' && cut?.size !== 'medium') continue;
      if (!g.who.some((id) => lists(cut, id))) continue;
      for (const id of g.who) {
        if (lists(cut, id)) continue;
        const named = FRAME_TEXT_FIELDS.filter((f) => f !== 'focus').flatMap((f) => String(cut?.[f] ?? '').split(/[.;]/)).filter((s) => tagHit(s, ['@' + id]));
        if (named.some((s) => OFF_FRAME_RE.test(s))) continue;
        out.push(seg.id + '#' + (i + 1) + ': this ' + cut.size + ' cut shows ' + g.who.filter((x) => lists(cut, x)).join(', ') + ', and ' + id + ' stands with them for the whole scene (source/scene-presence.json); list ' + id + ' in characters with a performance entry (partial: true when only part of them is seen) and say where they stand in the composition, or say in the sentence that names them that they are out of the frame');
      }
    }
  }
  return out;
}

/**
 * CAST CONTINUITY gate (input.castContinuity; text in planner.mjs). The cast of a segment is built from the plan itself, no list to fill in. @returns [message] with the segment / cut id inside it
 * @param groups  the pinned scene-presence groups (their own gate speaks for the people and cuts they cover)
 */
export function castContinuityIssues(seg, groups = []) {
  const out = [];
  const cuts = seg?.cuts ?? [];
  const ids = [...new Set(cuts.flatMap((c) => c?.characters ?? []))];
  if (ids.length < 2) return out;
  const named = (text, id) => tagHit(String(text ?? ''), ['@' + id]);
  const opening = ids.filter((id) => named(seg?.startState, id));
  const covered = (id, cut) => groups.some((g) => g.scenes.includes(seg?.scene) && g.who.includes(id) && g.who.some((x) => (cut?.characters ?? []).includes(x)) && (() => {
    const b = Array.isArray(cut?.beats) ? cut.beats[0] : null;
    return b == null || ((g.fromBeat == null || b >= g.fromBeat) && (g.toBeat == null || b <= g.toBeat));
  })());
  cuts.forEach((cut, i) => {
    if (cut?.size !== 'wide' && cut?.size !== 'medium') return;
    const listed = cut?.characters ?? [];
    if (!listed.length) return; // an establishing view or an insert shows no one of the cast
    const here = new Set([...opening, ...cuts.slice(0, i + 1).flatMap((c) => c?.characters ?? [])]);
    const sentences = FRAME_TEXT_FIELDS.filter((f) => f !== 'focus').flatMap((f) => String(cut?.[f] ?? '').split(/[.;]/));
    const missing = [];
    for (const id of here) {
      if (listed.includes(id) || covered(id, cut)) continue;
      if (sentences.filter((s) => named(s, id)).some((s) => OFF_FRAME_RE.test(s))) continue;
      missing.push(id);
    }
    if (missing.length) out.push(seg.id + '#' + (i + 1) + ': this ' + cut.size + ' cut shows ' + listed.join(', ') + ', but ' + missing.join(', ') + (missing.length > 1 ? ' are' : ' is') + ' in the room (source/cast-continuity.json) and each segment is generated alone - a person this cut leaves out is drawn as gone and the background behind the others empty. Either list them in characters with a performance entry (partial: true when only part of them is seen) and say where they stand in the composition, or say in the sentence that names them that they are out of the frame');
  });
  return out;
}

export function authorTexts(seg) {
  const t = [];
  const add = (where, field, text) => clean(text) && t.push({ where, field, text: String(text) });
  for (const f of ['blocking', 'startState', 'endState', 'soundscape', 'music', 'voiceAcoustics', 'intent', 'appearanceChange']) add(seg?.id, f, seg?.[f]);
  for (const e of seg?.inner ?? []) for (const f of ['feeling', 'want', 'hides']) add(seg?.id, `inner.${f}`, e?.[f]), add(seg?.id, 'inner.to.feeling', e?.to?.feeling); // inner.mjs: these words reach the prompt
  (seg?.cuts ?? []).forEach((c, i) => {
    const w = `${seg?.id}#${i + 1}`;
    for (const f of ['action', 'lens', 'cameraPosition', 'cameraMove', 'composition', 'eyeline', 'focus', 'sfx', 'lighting']) add(w, f, c?.[f]);
    add(w, 'endHold', c?.endHold?.state);
    for (const p of c?.performance ?? []) for (const f of ['stimulus', 'reaction', 'shift', 'response']) add(w, `performance.${f}`, p?.[f]);
    for (const v of Object.values(c?.dialogueDelivery ?? {})) add(w, 'dialogueDelivery', v);
    for (const v of Object.values(c?.dialogueIntent ?? {})) add(w, 'dialogueIntent', v);
  });
  return t;
}

/**
 * Does the text of an external audio unit reach a (dialogue-stripped) prompt? Returns what matched, or ''.
 * Verbatim (any case / spacing / punctuation) for every unit of two words or more, plus any run of five consecutive words of a longer one
 * (a quote, a partial quote, a broken-up quote). A one-word unit ("Help!") cannot be told from ordinary prose and is not matched.
 */
export function textReachesPrompt(text, prompt) {
  const w = (s) => String(s ?? '').toLowerCase().replace(/[’‘]/g, "'").match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) ?? [];
  const hay = ` ${w(prompt).join(' ')} `;
  const words = w(text);
  if (words.length < 2) return '';
  if (hay.includes(` ${words.join(' ')} `)) return 'verbatim';
  const K = 5;
  for (let i = 0; i + K <= words.length; i += 1) if (hay.includes(` ${words.slice(i, i + K).join(' ')} `)) return `a ${K}-word run of the speech: "${words.slice(i, i + K).join(' ')}"`;
  return '';
}

/* ---------------- profile leak machinery ---------------- */

const STOP = new Set(
  'a an the and or of in on at to with for from by is are was were be been it its his her their he she they them that this these those as but if then than so such not no into over under out up down off about after before while who whom which what when where why how also very more most some any each both either neither one two just'.split(' '),
);
const wordsOf = (s) => String(s).toLowerCase().match(/[a-z0-9][a-z0-9'’-]*/g) ?? [];

function flattenProfile(profile) {
  const out = [];
  const walk = (k, v) => {
    if (PROFILE_SKIP_KEYS.has(k)) return;
    if (Array.isArray(v)) v.forEach((x) => walk(k, x));
    else if (v && typeof v === 'object') Object.entries(v).forEach(([kk, vv]) => walk(kk, vv));
    else if (v != null) out.push({ key: k, text: String(v) });
  };
  Object.entries(profile ?? {}).forEach(([k, v]) => walk(k, v));
  return out;
}

const chunksOf = (s) => String(s).split(/[.;,:\n()—–]+/);
function bigrams(text, { filter }) {
  const set = new Set();
  for (const chunk of chunksOf(text)) {
    const w = wordsOf(chunk);
    for (let i = 0; i + 1 < w.length; i++) {
      if (filter && (STOP.has(w[i]) || STOP.has(w[i + 1]) || w[i].length < 3 || w[i + 1].length < 3)) continue;
      set.add(`${w[i]} ${w[i + 1]}`);
    }
  }
  return set;
}

/** What of a character's profile reappears in `text`. Returns human-readable hits. */
export function profileLeaks(profile, text, { scriptText } = {}) { // scriptText (pin source/leak-scope.json): word pairs the segment's own beats say are not a leak; single identity words and the age stay checked
  const fields = flattenProfile(profile);
  const hay = stripTags(nonDialogue(text));
  const hayBigrams = bigrams(hay, { filter: false });
  const hayWords = new Set(wordsOf(hay));
  const scriptPairs = scriptText ? bigrams(scriptText, { filter: false }) : null;
  const hits = [];
  for (const { key, text: v } of fields) {
    for (const b of bigrams(v, { filter: true })) if (hayBigrams.has(b) && !scriptPairs?.has(b)) hits.push(`"${b}" (profile.${key})`);
    for (const w of wordsOf(v)) if (IDENTITY_LEXICON.has(w) && hayWords.has(w)) hits.push(`"${w}" (profile.${key})`);
    if (/age/i.test(key) && /^\d{1,3}$/.test(v.trim()) && new RegExp(`(?<![\\w.])${v.trim()}(?![\\w.])`).test(hay)) hits.push(`"${v.trim()}" (profile.${key})`);
  }
  return [...new Set(hits)];
}

/* ---------------- the gates ---------------- */

export function gateReport(plan, input, ctx = {}) {
  const gates = [];
  const add = (id, label, ok, detail = '') => gates.push({ id, label, ok, detail });
  const p = paramsOf(plan, input); // the film's pin source/segment-length.json moves the two segment ceilings; no pin = OMNI_PARAMS as before
  const cameraReasons = new Map(); // camera-motion pin: reason sentence -> the segments that used it (the same sentence in a third segment is a stamp)
  // source/segment-length.json fillContent: the planner may stretch one cut up to the content ceiling (a short segment of one or two cuts still fills 14s)
  const cutMax = p.fillContentSeconds ? Math.max(cutMaxOf(input, p), p.fillContentSeconds) : cutMaxOf(input, p); // source/cut-length.json: the ceiling of one cut is the content ceiling of a segment; no pin = p.maxCutSeconds as before
  const v3 = isV3(input); // omni-prompt/3 job: v2 + the performance direction contract (segment intent, speech act + audible voice, readable faces, no tic lists)
  const v4 = isV4(input); // omni-prompt/4 job: v3 + revision 2 of the contract (situational voice, a reason for any quiet register, audible contrast between speakers)
  const v2 = isV2(input); // omni-prompt/2 job: builder-specific wording and the audio-consistency gate (a legacy job keeps every v1 rule unchanged)
  const ix = indexInput(input);
  const segs = Array.isArray(plan?.segments) ? plan.segments : [];
  const bad = Object.fromEntries(
    ['input', 'structure', 'coverage', 'pack', 'cap', 'id', 'cutLen', 'fit', 'verbatim', 'delivery', 'refs', 'files', 'tags', 'names', 'leak', 'identity', 'perf', 'static', 'comp', 'hold', 'pad', 'proto', 'schema', 'audio', 'avc'].map((k) => [k, []]),
  );

  bad.input.push(...checkInput(input));
  bad.input.push(...checkBodyStates(input)); // source/body-states.json (bodystate.mjs); absent = nothing to check
  bad.input.push(...checkBackground(input)); // source/background-cast.json (background.mjs); absent = nothing to check

  /* -- structure -- */
  if (!segs.length) bad.structure.push('plan has no segments');
  segs.forEach((seg) => {
    const sid = seg?.id ?? '?';
    if (typeof seg?.id !== 'string' || !seg.id) bad.structure.push('segment without id');
    if (!ix.scenes.has(seg?.scene)) bad.structure.push(`${sid}: scene "${seg?.scene}" is not in the input`);
    if (!Array.isArray(seg?.cuts) || !seg.cuts.length) bad.structure.push(`${sid}: no cuts`);
    (seg?.cuts ?? []).forEach((c, i) => {
      const cid = `${sid}#${i + 1}`;
      if (!Array.isArray(c?.beats) || c.beats.length !== 2) bad.structure.push(`${cid}: beats must be [from, to]`);
      if (typeof c?.seconds !== 'number') bad.structure.push(`${cid}: missing seconds`);
      if (!Array.isArray(c?.characters)) bad.structure.push(`${cid}: characters must be an array (empty for an insert)`);
      if (c?.incidentals != null && !Array.isArray(c.incidentals)) bad.structure.push(`${cid}: incidentals must be an array of visible incidental role ids`);
    });
  });
  const structural = bad.structure.length === 0;
  if (innerLifeOn(input) && structural) for (const msg of innerSceneIssues(segs)) bad.perf.push(msg); // pin source/inner-life.json: a person who never changes level over a scene says why
  if (sceneDirectionOn(input) && structural) for (const msg of sceneTurnIssues(segs, input)) bad.perf.push(msg); // pin source/scene-direction.json: every turn of a scene is served by a cut

  /* -- per segment -- */
  const epTag = `E${String(input?.episode ?? 1).padStart(2, '0')}`;
  const compiled = new Map();
  const safe = (seg) => ix.scenes.has(seg?.scene) && Array.isArray(seg?.cuts);

  segs.forEach((seg, si) => {
    const sid = seg?.id ?? '?';
    const want = `${epTag}-${String(si + 1).padStart(2, '0')}`;
    if (seg?.id !== want) bad.id.push(`segment ${si + 1} should be ${want}, got "${seg?.id}"`);
    if (!safe(seg)) return;
    const scene = ix.scenes.get(seg.scene);
    for (const msg of propPersistenceIssues(seg, propPersistenceOf(input))) bad.perf.push(msg); // pin source/prop-persistence.json; no pin = no rules = nothing
    for (const msg of scenePresenceIssues(seg, scenePresenceOf(input))) bad.perf.push(msg); // pin source/scene-presence.json; no pin = no groups = nothing
    if (castContinuityOn(input)) for (const msg of castContinuityIssues(seg, scenePresenceOf(input))) bad.perf.push(msg); // pin source/cast-continuity.json (the template pins it); no pin = as before
    if (sceneDirectionOn(input)) for (const msg of cutDirectionIssues(seg, input)) bad.perf.push(msg); // pin source/scene-direction.json: each cut names its set-up and says what it does; form only, nothing is counted
    if (cameraMotionOn(input)) for (const msg of [...cameraMotionIssues(seg, { reasons: !sceneDirectionOn(input) }), ...cameraMoveIssues(seg), ...(sceneDirectionOn(input) ? [] : reasonReuseIssues(seg, cameraReasons))]) bad.perf.push(msg); // pin source/camera-motion.json (the template pins it): a fixed camera is a written choice; no pin = as before
    const total = segSeconds(seg);
    const content = contentSeconds(seg);
    if (!(total > 0) || total > p.maxSegmentSeconds + EPS) bad.cap.push(`${sid} is ${total}s (generated video ceiling ${p.maxSegmentSeconds}s)`);
    else if (content > p.maxContentSeconds + EPS) bad.cap.push(`${sid} has ${content}s of content (ceiling ${p.maxContentSeconds}s; the natural end hold comes on top)`);
    else if (p.wholeSeconds && !Number.isInteger(r1(total))) bad.cap.push(`${sid} is ${r1(total)}s: this film generates whole seconds only (source/segment-length.json)`);

    const segVoices = []; // v3: every spoken line of the segment { who, intent, delivery }
    const claimedAll = (seg.cuts ?? []).flatMap((c) => claimedBeats(scene, c) ?? []);
    const segBeatText = claimedAll.map((b) => `${b.text} ${b.delivery ?? ''}`).join(' ');
    if (innerLifeOn(input)) for (const msg of innerIssues(seg, segBeatText)) bad.perf.push(msg); // pin source/inner-life.json (the template pins it): inner state <-> performance levels, shape and chain; no pin = as before
    for (const f of ['blocking', 'startState', 'endState']) if (!clean(seg[f])) bad.comp.push(`${sid}: missing ${f}`);

    const cp = compileSegment(input, seg, { constraints: ctx.constraints ?? [] });
    compiled.set(sid, cp);
    if (cp.declareError) bad.tags.push(`${sid}: ${cp.declareError}`); // the delivered form could not be written: a gate failure of this segment, not a crash of the whole build
    const prompt = ctx.prompts?.get?.(sid) ?? cp.prompt;
    const body = nonDialogue(prompt);

    /* references */
    const man = cp.manifest;
    if (man.length > p.maxRefs) bad.refs.push(`${sid}: ${man.length} reference images (hard Omni limit ${p.maxRefs}) — repack the beats at a boundary; never drop a reference`);
    for (const m of man) {
      if (m.kind !== 'keyframe' && !clean(m.file)) bad.refs.push(`${sid}: ${m.tag} has no reference declared`);
      if (m.kind === 'keyframe' && !clean(m.file)) bad.refs.push(`${sid}: ${m.tag} has no file`);
      if (ctx.fileExists && clean(m.file) && !ctx.fileExists(m.file)) bad.files.push(`${sid}: ${m.tag} → ${m.file} not found`);
    }
    const tagSet = new Set(man.flatMap((m) => [m.tag, ...(m.authorTag ? [m.authorTag] : [])])); // an outfit variant: plan text may use the character's tag or the variant's own tag; the prompt carries the variant's tag

    const runOf = new Map(beatRuns(seg).flatMap((run) => run.cuts.map((c) => [c, run])));
    // source/segment-length.json fillContent (planner step 3): the cuts were stretched on purpose to the content ceiling; a cut may run beyond its beats by
    // the stretch of its segment (content ceiling minus what the beats of the whole segment need), never more
    const fillSlack = p.fillContentSeconds ? Math.max(0, p.fillContentSeconds - seg.cuts.filter((c) => ownsBeats(c)).reduce((n, c) => n + (claimedBeats(scene, c) ?? []).reduce((m, b) => m + beatSeconds(b, p), 0), 0)) : 0;
    seg.cuts.forEach((cut, ci) => {
      const cid = `${sid}#${ci + 1}`;
      const beats = claimedBeats(scene, cut);
      const hold = cut?.endHold == null ? 0 : Number(cut.endHold?.seconds);

      /* lengths — the natural end hold is the quiet tail of the final shot, not editing rhythm: the maximum applies to the visual content */
      const split = cut.split === true && cutSplitOf(input)?.scenes.has(seg.scene) ? cutSplitOf(input) : null; // cut split (cutsplit.mjs): a part of a divided locked cut may be shorter, never below minSplitSeconds of content
      if (!(split ? cut.seconds - (hold > 0 ? hold : 0) >= split.min - EPS : cut.seconds >= p.minCutSeconds - EPS) || cut.seconds - (hold > 0 ? hold : 0) > cutMax + EPS) bad.cutLen.push(`${cid} is ${cut.seconds}s${hold > 0 ? ` (${r1(cut.seconds - hold)}s + ${hold}s hold)` : ''}`);
      if ((cut.characters ?? []).length > p.maxOnScreen && !clean(cut.note ?? seg.note)) bad.refs.push(`${cid}: ${(cut.characters ?? []).length} people on screen without a note`);

      /* cast / props vs scene */
      for (const id of cut.characters ?? []) {
        if (!ix.chars.has(id)) bad.refs.push(`${cid}: unknown character ${id}`);
        else if (!scene.characters.includes(id)) bad.refs.push(`${cid}: ${id} is not in the scene cast`);
        else if (!clean(ix.chars.get(id).reference)) bad.refs.push(`${cid}: ${id} has no reference image — identity would be uncontrolled`);
      }
      for (const id of cut.props ?? []) {
        if (!ix.props.has(id)) bad.refs.push(`${cid}: unknown prop ${id}`);
        else if (!scene.props.includes(id)) bad.refs.push(`${cid}: ${id} is not a prop of this scene`);
      }
      // Script Studio 2026-12-03 (KB Tes 3: a brown kraft cup for the white takeaway cup in 019-044, a leather portfolio for the blue folder in 035; KB test2:
      // a second trophy in 024): a prop of the scene that the cut's own words name, but that the cut does not list, is drawn by the model from its own idea.
      // Only a name or alias of two words or more counts ("takeaway cup", not "cup"), so a passing word is not caught.
      {
        const words = ['composition', 'action'].map((k) => String(cut?.[k] ?? '')).join(' ').toLowerCase();
        for (const id of scene.props ?? []) {
          if ((cut.props ?? []).includes(id) || !ix.props.has(id)) continue;
          const pr = ix.props.get(id);
          const hit = [pr.name, ...(pr.aliases ?? [])].map((x) => String(x ?? '').toLowerCase().replace(/^(?:the|a|an)\s+/, '').trim())
            .filter((x) => x.split(/\s+/).length >= 2).find((x) => new RegExp(`(?<![\\w-])${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`).test(words));
          if (hit) bad.refs.push(`${cid}: its words name ${id} ("${hit}") but the cut does not list it in props — list it (its reference keeps its look) or leave it out of the words`);
        }
      }
      // a visible incidental role is valid with NO characters.md entry and NO CHAR reference — it only has to be a role the scene's source puts in the picture
      for (const id of cut.incidentals ?? []) if (!(scene.incidentals ?? []).some((r) => r.id === id)) bad.refs.push(`${cid}: ${id} is not a visible incidental role of this scene`);
      if (!clean(ix.locs.get(scene.location)?.reference)) bad.refs.push(`${sid}: location ${scene.location} has no reference`);

      if (!beats) return;
      // a beat run (one source beat over several consecutive cuts) is judged once, at the cut that owns its beats
      if (ownsBeats(cut)) {
        // Speech routing is decided by visibility in the segment (compiler.routeBeat). Every line that stays in the video prompt is spoken by
        // a character listed on screen in the cut that carries it and needs a delivery; a line routed to the external overlay needs neither.
        const spoken = cutDialogue(input, seg, cut, scene);
        for (const d of spoken) {
          if (!d.heard && !(cut.characters ?? []).includes(d.who) && !(cut.incidentals ?? []).includes(d.who)) {
            bad.refs.push(`${cid}: ${d.who} speaks beat ${d.beat} in the video but is not listed on screen in this cut — list them on screen${String(d.who).startsWith('INC-') ? ' (cut.incidentals)' : ', or (a phone / speakerphone / off-screen line) leave them out of the whole segment so the line goes to the external audio overlay'}`);
          }
          if (v3) segVoices.push({ who: d.who, intent: d.intent ?? '', delivery: d.delivery ?? '' });
          if (v3) {
            // performance direction contract: a speech act aimed at the listener, an audible voice (>= 2 dimensions), a stated reason for a quiet register, the turn of a multi-sentence line
            if (!d.intent) bad.delivery.push(`${cid}: beat ${d.beat} has no speech act — plan dialogueIntent[${d.beat}] says what the speaker does to the listener with these words (mock, press, rebut, command, cut off, dismiss …)`);
            else {
              if (!(v4 ? ACT_RE_V4 : ACT_RE).test(d.intent)) bad.delivery.push(`${cid}: beat ${d.beat} intent "${d.intent.slice(0, 50)}" names no speech act — a verb aimed at the listener (mocks, presses, rebuts, commands, cuts off, dismisses, recruits …)`);
              if (d.intent.split(/\s+/).length > 22) bad.delivery.push(`${cid}: beat ${d.beat} intent is over 22 words`);
              if (/[:"]/.test(d.intent)) bad.delivery.push(`${cid}: beat ${d.beat} intent contains a colon or quote (it would break the dialogue line)`);
            }
            const af = audibleFacets(d.delivery, v4);
            if (d.delivery && af.length < 2) bad.delivery.push(`${cid}: beat ${d.beat} voice direction names ${af.length} audible dimension(s) (${af.join('/') || 'none'}) — name at least two of pace, volume, pitch movement, stressed words, pauses, attack; breath and body are not a voice direction`);
            if (MUTED_RE.test(unstressed(d.delivery)) && !QUIET_ACT_RE.test(`${d.intent} ${unstressed(d.delivery)}`) && !(v4 && QUIET_FUNCTION_RE.test(`${d.intent} ${unstressed(d.delivery)}`))) bad.delivery.push(`${cid}: beat ${d.beat} is delivered low / soft / slow / calm with no purpose that needs it — a quiet register must say what it does (${v4 ? 'confused and defensive, a threat, false sympathy, a verdict, a confidence, so that she has to lean in …' : 'a threat, false sympathy, a verdict, a confidence …'}); otherwise choose the register the situation asks for`);
            const nSent = (String(d.text).match(/[^.!?…]+[.!?…]+/g) ?? [d.text]).filter((x) => x.trim()).length;
            if (nSent >= 2 && !TURN_RE.test(`${d.intent} ${d.delivery}`)) bad.delivery.push(`${cid}: beat ${d.beat} has ${nSent} sentences but its direction does not say where the voice turns (e.g. "opening as …, then louder on ‘word’")`);
          }
          if (!d.delivery) bad.delivery.push(`${cid}: beat ${d.beat} has no delivery (script parenthetical or plan dialogueDelivery)`);
          else {
            const q = deliveryQuality(d.delivery);
            if (!v3 && q.state !== 'specific') bad.delivery.push(`${cid}: beat ${d.beat} has a generic delivery "${d.delivery.slice(0, 50)}" — name how the line is spoken (pace, volume, pitch, breath, stress, pause, landing: at least three facets, one of them pace / volume / pitch / breath)`);
            const nWords = d.delivery.split(/\s+/).length;
            if (nWords > DELIVERY_MAX_WORDS) bad.delivery.push(`${cid}: beat ${d.beat} delivery is ${nWords} words (max ${DELIVERY_MAX_WORDS}): it must not outweigh the dialogue and the action`);
            if (d.delivery.includes(':')) bad.delivery.push(`${cid}: beat ${d.beat} delivery contains a colon (it would break the dialogue line)`);
            if ((d.delivery.match(/‘/g) ?? []).length !== (d.delivery.match(/’/g) ?? []).length) bad.delivery.push(`${cid}: beat ${d.beat} delivery has unbalanced stress quotes`);
            const tokenize = (x) => norm(x).replace(/’/g, "'").match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) ?? [];
            const lineWords = tokenize(d.text);
            for (const mark of stressMarks(d.delivery)) {
              const mw = tokenize(mark);
              const inLine = mw.length > 0 && mw.length <= 3 && lineWords.some((_, k) => mw.every((w, j) => lineWords[k + j] === w));
              if (!inLine) bad.delivery.push(`${cid}: beat ${d.beat} stress mark ‘${mark}’ is not 1–3 consecutive words of the line itself`);
            }
          }
        }

        /* timing: the whole run of cuts carries the beats' natural content, minus any end hold inside it */
        const run = runOf.get(cut);
        const runSeconds = run.cuts.reduce((n, c) => n + (Number(c.seconds) || 0) - holdOf(c), 0);
        const dlg = beats.filter((b) => b.kind === 'line' || b.kind === 'voice').reduce((n, b) => n + beatSeconds(b, p), 0);
        if (dlg > runSeconds + EPS) bad.fit.push(`${cid}: dialogue / voice needs ~${r1(dlg)}s, ${run.cuts.length > 1 ? `its ${run.cuts.length} cuts give` : 'cut gives'} ${r1(runSeconds)}s`);
        const need = beats.reduce((n, b) => n + beatSeconds(b, p), 0);
        if (runSeconds > need + p.paddingSlackSeconds + fillSlack + EPS) {
          bad.pad.push(`${cid}: ${r1(runSeconds)}s for beats that need ~${r1(need)}s — a cut is not stretched to fill the segment; use an end hold or tighten`);
        }
      }

      /* hold */
      if (cut.endHold != null && ci !== seg.cuts.length - 1) bad.hold.push(`${cid}: the natural end hold belongs to the final cut only`);
      if (cut.endHold == null && ci === seg.cuts.length - 1) bad.hold.push(`${cid}: the final cut carries no natural end hold (endHold)`);
      if (cut.endHold != null) {
        const st = clean(cut.endHold?.state);
        if (!(hold > 0)) bad.hold.push(`${cid}: endHold.seconds must be > 0`);
        else {
          if (hold > p.maxHoldSeconds + EPS) bad.hold.push(`${cid}: hold ${hold}s exceeds ${p.maxHoldSeconds}s`);
          if (hold > cut.seconds * p.maxHoldRatio + EPS) bad.hold.push(`${cid}: hold is more than ${Math.round(p.maxHoldRatio * 100)}% of the cut`);
        }
        if (cut.endHold.state === undefined) { /* natural end hold with no state: the compiler holds the final composition as is */ }
        else if (!st) bad.hold.push(`${cid}: endHold needs a state description`);
        else if (HOLD_EVENT.test(st)) bad.hold.push(`${cid}: hold text "${st}" describes an event — a hold adds no action, dialogue, reaction or camera move`);
        else if (/["{}]/.test(st)) bad.hold.push(`${cid}: hold text carries speech`);
      }

      /* composition */
      for (const f of ['lens', 'cameraPosition', 'composition', 'eyeline', 'focus']) if (!clean(cut[f])) bad.comp.push(`${cid}: missing ${f}`);
      if (!SHOT_SIZES[cut.size]) bad.comp.push(`${cid}: size "${cut.size}" not in ${Object.keys(SHOT_SIZES).join('/')}`);
      if (!CAMERA[cut.camera]) bad.comp.push(`${cid}: camera "${cut.camera}" not in ${Object.keys(CAMERA).join('/')}`);
      if (!STABILITY[cut.stability]) bad.comp.push(`${cid}: stability "${cut.stability}" not in ${Object.keys(STABILITY).join('/')}`);

      /* performance */
      if (!clean(cut.action)) bad.perf.push(`${cid}: missing action`);
      const entries = cut.performance ?? [];
      for (const id of cut.characters ?? []) {
        const e = entries.find((x) => x?.who === id);
        if (!e) {
          bad.perf.push(`${cid}: ${id} is on screen with no performance entry`);
          continue;
        }
        const stages = ['stimulus', 'reaction', 'shift', 'response'].filter((k) => clean(e[k]));
        const partial = frameCastOn(input) && e.partial === true; // frameCast: only a shoulder, a back, a profile or a blur is seen — one visible reaction is enough
        if (!clean(e.reaction) && !clean(e.response)) bad.perf.push(`${cid}: ${id} needs a visible reaction or response`);
        if (stages.length < (partial ? 1 : 2)) bad.perf.push(`${cid}: ${id} performance is one beat (${stages.join('/') || 'empty'}) — chain at least two of stimulus → reaction → shift → response`);
        for (const k of stages) if (BARE_EMOTION.test(clean(e[k]))) bad.perf.push(`${cid}: ${id} ${k} names an emotion instead of showing it ("${clean(e[k])}")`);
      }
      for (const e of entries) if (!(cut.characters ?? []).includes(e?.who)) bad.perf.push(`${cid}: performance entry for ${e?.who}, who is not on screen in this cut`);
      // omni-prompt/3: every on-screen reaction names an expression the audience can read, not only a muscle
      if (v3) for (const e of entries) if (clean(e?.reaction) && !(frameCastOn(input) && e?.partial === true) && !(v4 ? FACE_RE_V4 : FACE_RE).test(`${e.reaction} ${e.response ?? ''}`)) bad.perf.push(`${cid}: ${e.who} reaction names no readable expression (${v4 ? 'contempt, smugness, offence, fear, shock, disbelief, bewilderment, a look that answers what was said, done or learned …' : 'frown, narrowed eyes, smirk, disbelief, offended look …'}): "${clean(e.reaction).slice(0, 60)}"`);

      /* frame cast: everyone in the picture is listed and named (input.frameCast) */
      if (frameCastOn(input)) {
        const people = man.filter((m) => m.kind === 'character').map((m) => ({ id: m.characterId ?? m.id, tags: [...new Set([`@${m.characterId ?? m.id}`, m.tag])] }));
        for (const msg of frameCastIssues(cut, people)) bad.perf.push(`${cid}: ${msg}`);
      }

      /* over-the-shoulder identity (input.otsIdentity): the foreground person is named, in words the model can act on */
      if (otsIdentityOn(input)) {
        const people = man.filter((m) => m.kind === 'character').map((m) => ({ id: m.characterId ?? m.id, tags: [...new Set(['@' + (m.characterId ?? m.id), m.tag])] }));
        for (const msg of otsIdentityIssues(cut, people)) bad.perf.push(cid + ': ' + msg);
        for (const msg of splitBodyIssues(cut, people)) bad.perf.push(cid + ': ' + msg); // KB Tes 3: a part of a person that also moves is drawn twice
      }

      /* doors (input.doorRule, doors.mjs): a hand at the handle moves every door; open before passing, closed after */
      if (doorRuleOn(input)) for (const msg of doorIssues(cut)) bad.comp.push(`${cid}: ${msg}`);

      /* tags inside this cut's action */
      for (const t of String(cut.action ?? '').match(TAG_RE) ?? []) if (!tagSet.has(t)) bad.tags.push(`${cid}: ${t} is not attached to this segment`);
    });

    /* view geometry (input.viewGeometry, viewgeometry.mjs): the background behind a face and the sides of the frame after a reverse angle */
    if (viewGeometryOn(input)) for (const { cut, msg } of viewGeometryIssues(seg)) bad.comp.push(`${sid}#${cut}: ${msg}`);
    /* staging checks (input.stagingChecks, stagingchecks.mjs; IDEA_03_12_01): readable screens, a walk too short for its cut, two cuts from one set-up */
    if (stagingChecksOn(input)) bad.comp.push(...stagingIssues(seg));
    /* declared travel (input.whoMoves, stagingchecks.mjs; IDEA01 037, 038, 047): who walks or runs in each cut, continued from one cut to the next */
    if (whoMovesOn(input)) bad.comp.push(...travelIssues(seg, (w) => ix.chars.get(w)?.look?.gender));

    /* omni-prompt/3 — segment-level performance contract */
    if (v3) {
      const onScreenSpeech = speechUnits(input, seg).some((u) => u.kind === 'line' && u.dest === DEST.OMNI);
      const intentText = clean(seg.intent);
      if (onScreenSpeech && !intentText) bad.perf.push(`${sid}: a segment with on-screen speech needs plan.intent — one sentence: who is doing what to whom (e.g. "@CHAR-X is using … to humiliate her")`);
      else if (intentText && (intentText.split(/\s+/).length < 6 || !(v4 ? ACT_RE_V4 : ACT_RE).test(intentText))) bad.perf.push(`${sid}: plan.intent "${intentText.slice(0, 60)}" does not say who is doing what to whom`);
      const speakers = new Set(segVoices.map((v) => v.who));
      if (speakers.size >= 2 && segVoices.every((v) => MUTED_RE.test(unstressed(v.delivery)) && !LOUD_RE.test(unstressed(v.delivery)))) bad.delivery.push(`${sid}: every speaker is delivered in a quiet / slow / calm register — a segment with two or more speakers needs audible contrast between them`);
      if (v4) segVoices.forEach((v, i) => { const prev = segVoices[i - 1]; if (i && v.who !== prev.who) { const a = registerSig(v.delivery); if (a.key !== '0|0||' && a.key === registerSig(prev.delivery).key) bad.delivery.push(`${sid}: a turn follows another speaker's with the same sound (${a.key}) — consecutive turns by different speakers differ in force / rhythm / pitch / attack`); } });
      // body-strain vocabulary: one script-grounded detail per segment at most, never repeated across cuts, never the default reaction
      const seen = new Map(); // term -> cuts
      seg.cuts.forEach((cut, ci) => {
        const exempt = (claimedBeats(scene, cut) ?? []).map((b) => `${b.text} ${b.delivery ?? ''}`).join(' ');
        const txt = [cut.action, ...(cut.performance ?? []).flatMap((e) => [e?.stimulus, e?.reaction, e?.shift, e?.response])].map(clean).filter(Boolean).join(' . ');
        for (const [k, re] of Object.entries(v4 ? STRAIN_TERMS_V4 : STRAIN_TERMS)) if (re.test(txt) && !re.test(exempt)) seen.set(k, [...(seen.get(k) ?? []), ci + 1]);
      });
      if (seen.size > 1) bad.perf.push(`${sid}: body-strain vocabulary (${[...seen.keys()].join(', ')}) stands in for emotion — at most one such detail per segment, and only when the script says it; show a readable expression instead`);
      for (const [k, cuts] of seen) if (cuts.length > 1) bad.perf.push(`${sid}: "${k}" tic repeats across cuts ${cuts.join(', ')} — a reaction is an expression aimed at someone, not a repeated tic`);
      // omni-prompt/4 — how a face moves from cut to cut (references/performance-direction.md, "Faces"). Only what code can verify: an expression is not counted, it is asked
      // for its cause. Strong expressions are never refused; an entry that raises or lowers an expression, or chains faces, without naming what happened is; holding the same expression across cuts is valid and never flagged.
      if (v4) {
        const norm = (t) => clean(t).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
        const last = new Map(); // who -> previous entry
        seg.cuts.forEach((cut, ci) => {
          for (const e of cut.performance ?? []) {
            if (!e?.who) continue;
            const where = `${sid}#${ci + 1}`;
            const prev = last.get(e.who);
            const newCause = Boolean(clean(e.stimulus)) && (!prev || norm(e.stimulus) !== norm(prev.stimulus)); // something in the scene happened since the last entry of this person
            const face = [e.reaction, e.shift, e.response].map(clean).filter(Boolean).join(' ; ');
            if (ESCALATION_RE.test(face) && !newCause) bad.perf.push(`${where}: ${e.who} changes the strength of the expression (“${(face.match(ESCALATION_RE) ?? [''])[0]}”) with no new stimulus — an expression holds until what is said or done, a loss of position, new information or a realisation changes it; name that stimulus or keep the state`);
            if ((face.match(FACE_TRANSITION_RE) ?? []).length >= 3) bad.perf.push(`${where}: ${e.who} changes expression ${(face.match(FACE_TRANSITION_RE) ?? []).length} times inside one cut — each change needs its own cause; keep to the change the stimulus produces`);
            if (EYE_CLASH[0].test(clean(e.reaction)) && EYE_CLASH[1].test(clean(e.reaction)) && !(clean(e.reaction).match(FACE_TRANSITION_RE) ?? []).length) bad.perf.push(`${where}: ${e.who} has wide and narrowed eyes in one expression with no change between them`);
            last.set(e.who, e);
          }
        });
      }
    }

    /* on-screen dialogue: the prompt's dialogue lines are exactly the OMNI-routed lines — verbatim, in order, none missing, none repeated, none extra */
    const units = speechUnits(input, seg);
    const omniLines = units.filter((u) => u.kind === 'line' && u.dest === DEST.OMNI);
    const multiSpeaker = onScreenSpeakers(units).length > 1;
    const acoustics = clean(seg.voiceAcoustics);
    if (omniLines.length && !acoustics) bad.delivery.push(`${sid}: the segment speaks on screen but carries no voiceAcoustics (AUDIO: how the voices sit in the room)`);
    if (!omniLines.length && acoustics) bad.delivery.push(`${sid}: voiceAcoustics on a segment with no on-screen dialogue`);
    if (omniLines.length && acoustics && !prompt.split('\n').includes(`Vocal acoustics: ${/[.!?…]$/.test(acoustics) ? acoustics : `${acoustics}.`}`)) bad.delivery.push(`${sid}: the Vocal acoustics line is missing from AUDIO`);
    const inPrompt = prompt.split('\n').map(dialogueParts).filter(Boolean).map((d) => d.text);
    omniLines.forEach((b, k) => { if (inPrompt[k] !== b.text) bad.verbatim.push(`${sid}: line ${b.beat} "${b.text.slice(0, 28)}…" is missing, altered or out of order in the prompt`); });
    if (inPrompt.length !== omniLines.length) bad.verbatim.push(`${sid}: the prompt has ${inPrompt.length} dialogue lines, the on-screen speakers have ${omniLines.length}`);

    /* external audio: its text never reaches the video prompt (not verbatim, not in long fragments), and every visible character has a mouth rule */
    const speechFree = stripDialogue(prompt);
    for (const u of externalUnits(input, seg)) {
      const hit = textReachesPrompt(u.text, speechFree);
      if (hit) bad.audio.push(`${sid}: external ${u.cls} beat ${u.beat} reached the video prompt (${hit})`);
    }
    for (const sc of cp.silent) {
      const want = silentRule(sc.ref, { speaksElsewhere: sc.speaksElsewhere });
      if (!prompt.split('\n').includes(want)) bad.audio.push(`${sid}: ${sc.id} is on screen but its mouth constraint is missing`);
    }
    const incs = visibleIncidentals(seg);
    const lines = prompt.split('\n');
    if (incs.length) { if (!lines.includes(incidentalRule(incs.map((id) => speakerRef(scene, id).toLowerCase())))) bad.audio.push(`${sid}: the visible incidental role constraint is missing`); }
    else if (lines.some((l) => / visible incidental roles?\b/.test(l))) bad.audio.push(`${sid}: the visible incidental role constraint is present without a visible incidental role`);
    const wantCue = units.some((u) => u.kind === 'line' && (u.dest === DEST.EXTERNAL || u.heard === true));
    if (wantCue !== prompt.split('\n').includes(OFFSCREEN_CUE_RULE)) bad.audio.push(`${sid}: the off-screen voice cue constraint is ${wantCue ? 'missing' : 'present without an external voice'}`);
    // a source line split over several segments keeps ONE destination (never half in the video, half in the overlay)
    for (const u of units) {
      if (!u.split) continue;
      for (const sb of (scene.beats ?? []).filter((b) => b.split?.source === u.split.source && b.n !== u.beat)) {
        const owner = segs.find((s2) => s2?.scene === seg.scene && (s2.cuts ?? []).some((c) => ownsBeats(c) && c.beats?.[0] <= sb.n && sb.n <= c.beats?.[1]));
        const other = owner && ix.scenes.has(owner.scene) && speechUnits(input, owner).find((x) => x.beat === sb.n);
        if (other && other.dest !== u.dest) bad.audio.push(`${sid}: source ${seg.scene}#${u.split.source} is split over segments with different destinations (part ${u.split.part} → ${u.dest}, part ${sb.split.part} → ${other.dest})`);
      }
    }

    /* omni-prompt/2 audio-consistency: only contradictions the prompt itself contains (no story QC, no word ban) */
    if (v2) {
      const audioBody = (parseSections(prompt).find((x) => x.title === 'AUDIO')?.body ?? '').split('\n');
      const unseen = units.filter(isUnseenVoice);
      const modes = unseen.map((u) => unseenVoiceOf(u).mode);
      // 1 every voice that is heard but not seen is classified by the story source (clear / indistinct / signal); nothing is guessed
      for (const u of unseen) {
        if (!unseenVoiceOf(u).mode) bad.avc.push(`${sid}: ${CLARIFY}: ${scene.id}#${u.beat} (${u.speaker ?? u.speakerLabel ?? 'unknown speaker'}, ${u.channel}) "${u.text.slice(0, 30)}…" is an unseen voice with no audio declaration — say in source/offscreen-audio.json whether its words must be heard (clear), only a voice is needed (indistinct) or only signal sounds (signal)`);
      }
      // 2 the AUDIO lines do not contradict the dialogue or the voice cues
      const noGen = audioBody.includes('No generated dialogue.');
      if (noGen && (omniLines.length || modes.some((m) => m === 'clear' || m === 'indistinct' || m === 'signal'))) bad.avc.push(`${sid}: AUDIO says "No generated dialogue." while the segment has ${omniLines.length ? 'specified dialogue' : 'a declared off-screen voice / signal cue'}`);
      const indistinctLines = audioBody.filter((l) => / exact words are indistinct\./.test(l)).length;
      const wantIndistinct = new Set(unseen.filter((u) => unseenVoiceOf(u).mode === 'indistinct').map((u) => `${unseenVoiceOf(u).voice}|${unseenVoiceOf(u).trait}|${u.channel}`)).size;
      if (indistinctLines !== wantIndistinct) bad.avc.push(`${sid}: AUDIO has ${indistinctLines} indistinct-voice cue(s), the declared voices need ${wantIndistinct} — a line that must be heard clearly may not be turned into indistinct speech`);
      if (modes.includes('signal') !== audioBody.includes(SIGNAL_ONLY_LINE)) bad.avc.push(`${sid}: the signal-only AUDIO line ${modes.includes('signal') ? 'is missing' : 'is present without a signal-only cue'}`);
      // 3 plan text must not describe a human voice from a phone / off-screen source that the segment does not define as audible
      const voiceDefined = modes.some((m) => m === 'clear' || m === 'indistinct');
      if (!voiceDefined && (unseen.length || !omniLines.length)) {
        for (const t of authorTexts(seg)) {
          if (t.field === 'dialogueDelivery' || t.field === 'music') continue;
          const m = t.text.match(VOICE_IMPLIED_RE);
          if (m) bad.avc.push(`${t.where} ${t.field}: describes a voice ("${m[0].slice(0, 50)}") but the segment ${unseen.length ? 'declares it signal-only / unclassified' : 'has no declared off-screen voice'} — ${CLARIFY}: declare the voice (clear / indistinct) in source/offscreen-audio.json, or describe only what the listener does and hears as signal`);
        }
      }
      // 4 plan text must not ask for added text (the compiler forbids subtitles / captions); text on a prop, screen or sign is not matched
      for (const t of authorTexts(seg)) if (ADDED_TEXT_ASK_RE.test(t.text)) bad.avc.push(`${t.where} ${t.field}: asks for subtitles / captions / overlaid text — describe the text as it sits on its prop, screen, sign or document instead`);
      // 5 two different unseen speakers may not share one voice descriptor in a segment (the viewer could not tell them apart): give one a trait
      const byRef = new Map();
      for (const u of units.filter((x) => x.heard)) { const r = heardVoiceRef({ ...unseenVoiceOf(u), channel: u.channel }); byRef.set(r, new Set([...(byRef.get(r) ?? []), u.who])); }
      for (const [r, who] of byRef) if (who.size > 1) bad.avc.push(`${sid}: ${[...who].join(' and ')} would both be written as "${r}" — ${CLARIFY}: give one of them an audio.trait`);
      // 6 a line that continues over several cuts is spoken once and carried across the cut, never restarted or repeated
      const blocks = (prompt.split('\n\n\n').find((x) => x.startsWith('TIMELINE\n\n')) ?? '').split('\n\n').filter((x) => /^\[[\d.]+-[\d.]+s\]/.test(x));
      for (const u of units.filter((x) => x.kind === 'line' && x.dest === DEST.OMNI && x.runCuts > 1)) {
        const owner = seg.cuts.findIndex((c) => ownsBeats(c) && c.beats?.[0] <= u.beat && u.beat <= c.beats?.[1]);
        for (let k = owner + 1; k < owner + u.runCuts; k += 1) if (!/^Dialogue continuation: /m.test(blocks[k] ?? '')) bad.avc.push(`${sid}#${k + 1}: the line of beat ${u.beat} continues over this cut but the cut carries no "Dialogue continuation" instruction`);
      }
    }

    /* prompt schema: canonical sections in order, boilerplate untouched, bindings = manifest, timeline = cuts */
    const secs = parseSections(prompt);
    const titles = secs.map((x) => x.title);
    if (titles.join('|') !== sectionsOf(input).join('|')) bad.schema.push(`${sid}: sections are [${titles.join(', ')}], expected [${sectionsOf(input).join(', ')}]`);
    else {
      const by = Object.fromEntries(secs.map((x) => [x.title, x.body]));
      const fixed = (title, want) => { if (by[title] !== want.join('\n')) bad.schema.push(`${sid}: ${title} differs from the canonical text`); };
      if (by['GENERATION GOAL'] !== GOAL_LINES(total).join('\n')) bad.schema.push(`${sid}: GENERATION GOAL differs from the canonical text for ${fmtSeconds(total)}s`);
      fixed('PERFORMANCE', performanceLines(input)); fixed('CAMERA', cameraLines(input)); if (!isLean(input)) fixed('VISUAL', VISUAL_LINES);
      if (!audioLinesFor(input, seg, units).every((l) => by.AUDIO.split('\n').includes(l))) bad.schema.push(`${sid}: AUDIO lost one of its canonical lines (${omniLines.length ? 'segment with dialogue' : 'segment with no generated dialogue'})`);
      const boundTags = by['REFERENCE BINDING'].split('\n').filter((l) => l.startsWith('@'));
      if (JSON.stringify(boundTags) !== JSON.stringify(man.map((m) => m.tag))) bad.schema.push(`${sid}: REFERENCE BINDING lists [${boundTags.join(', ')}], the manifest is [${man.map((m) => m.tag).join(', ')}]`);
      const compact = isCompact(input);
      const lean = isLean(input);
      const statedOf = (m) => cp.wardrobe.some((w) => w.who === (m.characterId ?? m.id));
      if (compact) {
        // promptMode compact: a run of plain characters shares one preservation sentence (protocol.bindingLines); every other reference keeps its own block
        if (by['REFERENCE BINDING'] !== bindingLines(man, statedOf, bindingModeOf(input)).join('\n')) bad.schema.push(`${sid}: REFERENCE BINDING differs from the canonical ${lean ? 'lean' : 'compact'} binding`);
        if (lean) {
          // promptMode lean: the constant "Stability: Stable" is not printed, "Opening state:" is printed unless it repeats the description word for word, the long wardrobe lock and the VISUAL block are gone
          if (/^Stability: Stable$/m.test(by.TIMELINE)) bad.schema.push(`${sid}: lean prompt still prints "Stability: Stable"`);
          if (clean(seg.startState) && /^Opening state: /m.test(by['SCENE STATE']) === openingIsDuplicate(seg.blocking, seg.startState)) bad.schema.push(`${sid}: lean "Opening state:" must be ${openingIsDuplicate(seg.blocking, seg.startState) ? 'left out (it repeats the scene description)' : 'kept (it differs from the scene description)'}`);
          if (by.CONSTRAINTS.split('\n').includes(WARDROBE_LOCK_RULE)) bad.schema.push(`${sid}: lean prompt still carries the long WARDROBE CONTINUITY LOCK`);
        }
        if (/^Closing state: /m.test(by['SCENE STATE'])) bad.schema.push(`${sid}: compact prompt still prints "Closing state:" (it is the held composition of the final hold)`);
        if (/^(?:Hard cut from the previous shot\.|Dialogue: none)$/m.test(by.TIMELINE)) bad.schema.push(`${sid}: compact prompt still prints "Hard cut from the previous shot." / "Dialogue: none"`);
        const heldText = directionOn(input) ? heldComposition(seg, seg.cuts[seg.cuts.length - 1]) : seg.endState; // direction.mjs: the author's endHold.state (or the endState clauses of the people in the last cut)
        const heldWant = clean(heldText) ? withOutfitTags(`Held composition: ${clean(heldText).replace(/[.;]+$/, '')}.`, man) : null; // the prompt names an attached outfit reference by its own tag
        if (heldWant && !by.TIMELINE.split('\n').includes(heldWant)) bad.schema.push(`${sid}: compact final hold must carry ${directionOn(input) ? 'the end hold state' : 'the closing state'} as its held composition`);
      } else for (const m of man) if (!by['REFERENCE BINDING'].includes(`${m.tag}\n${BINDING[m.kind][0]}`)) bad.schema.push(`${sid}: ${m.tag} is not bound as an authoritative ${m.kind} reference`);
      // wardrobe continuity: a segment with a CHAR reference carries the WARDROBE CONTINUITY LOCK; a character with a source-supported wardrobe state is bound to it
      const consLines = by.CONSTRAINTS.split('\n');
      const hasCharRef = man.some((m) => m.kind === 'character');
      if (!lean && hasCharRef !== consLines.includes(WARDROBE_LOCK_RULE)) bad.schema.push(`${sid}: the WARDROBE CONTINUITY LOCK is ${hasCharRef ? 'missing' : 'present without a character reference'}`);
      for (const w of cp.wardrobe) if (!consLines.includes(wardrobeStateRule(tagIn(w.who), w.state))) bad.schema.push(`${sid}: the source-supported wardrobe state of ${w.who} is missing from CONSTRAINTS`);
      for (const w of cp.wardrobe) if (outfitOf(ix.chars.get(w.who), seg.scene, seg.cuts.find((c) => c.characters?.includes(w.who))?.beats?.[0])) bad.schema.push(`${sid}: ${w.who} has an outfit reference in ${seg.scene} AND a source-supported wardrobe state that "replaces the outfit shown in the reference image" — a lasting outfit is a variant reference, a state is only for a moment; keep one`);
      if (consLines.filter((l) => l.startsWith('Source-supported wardrobe for ')).length !== cp.wardrobe.length) bad.schema.push(`${sid}: CONSTRAINTS carries a source-supported wardrobe line that no scene wardrobe state asks for`);
      // body continuity (bodystate.mjs): the state the source gives is printed in SCENE STATE, locked in CONSTRAINTS, and no plan text contradicts it
      if (bodyStatesOn(input)) {
        const body = bodyStatesOf(input, seg);
        for (const b of body) if (!by['SCENE STATE'].split('\n').includes(withOutfitTags(bodyStateLine(tagIn(b.who), b.states), man))) bad.schema.push(`${sid}: the body state of ${b.who} (${b.states.map((e) => e.id).join(', ')}) is missing from SCENE STATE`);
        if ((body.length > 0) !== consLines.includes(BODY_STATE_RULE) && hasCharRef) bad.schema.push(`${sid}: the BODY CONTINUITY LOCK is ${body.length ? 'missing' : 'present without a body state'}`);
        bad.schema.push(...bodyStateIssues(input, seg, sid));
      }
      if (doorRuleOn(input)) {
        if (hasDoorEvent(seg) !== consLines.includes(DOOR_RULE)) bad.schema.push(`${sid}: the DOORS rule is ${hasDoorEvent(seg) ? 'missing from' : 'in'} CONSTRAINTS ${hasDoorEvent(seg) ? 'of a segment with a door' : 'of a segment without a door'}`);
        for (const msg of doorBoundaryIssues(seg)) bad.comp.push(`${sid}: ${msg}`);
      }
      if (positionFacingOn(input)) {
        const want = positionLines(seg, tagIn).map((l) => withOutfitTags(l, man));
        if (!want.every((l) => by['SCENE STATE'].split('\n').includes(l))) bad.schema.push(`${sid}: the Positions line is missing from SCENE STATE`);
        if ((want.length > 0) !== by.CONSTRAINTS.split('\n').includes(POSITION_RULE)) bad.schema.push(`${sid}: the POSITION LOCK rule is ${want.length ? 'missing' : 'present without positions'}`);
        for (const msg of positionIssues(input, seg)) bad.comp.push(`${sid}: ${msg}`);
      }
      if (backgroundOn(input)) {
        const line = backgroundLine(backgroundOf(input, seg));
        if (line && !by['SCENE STATE'].split('\n').includes(line)) bad.schema.push(`${sid}: the Background line is missing from SCENE STATE`);
        if (Boolean(line) !== by.CONSTRAINTS.split('\n').includes(BACKGROUND_RULE)) bad.schema.push(`${sid}: the BACKGROUND rule is ${line ? 'missing' : 'present without background people'}`);
        for (const msg of backgroundIssues(input, seg)) bad.comp.push(`${sid}${msg}`);
      }
      if (!compact) for (const m of man.filter((x) => x.kind === 'character')) {
        const stated = cp.wardrobe.some((w) => w.who === (m.characterId ?? m.id));
        const want = stated ? BINDING_CHARACTER_WARDROBE_STATE : BINDING.character[1];
        if (!by['REFERENCE BINDING'].includes(`${m.tag}\n${BINDING.character[0]}\n${want}`)) bad.schema.push(`${sid}: ${m.tag} binding does not carry the ${stated ? 'source-supported wardrobe' : 'full outfit preservation'} wording`);
      }
      for (const rule of requiredConstraints(input)) if (!by.CONSTRAINTS.split('\n').includes(rule)) bad.schema.push(`${sid}: CONSTRAINTS lost "${rule}"`);
      const ranges = [...by.TIMELINE.matchAll(/^\[(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)s\]$/gm)].map((m) => [Number(m[1]), Number(m[2])]);
      if (ranges.length !== seg.cuts.length) bad.schema.push(`${sid}: TIMELINE has ${ranges.length} time ranges for ${seg.cuts.length} cuts`);
      else {
        let at2 = 0;
        ranges.forEach(([a, b2], k) => { if (Math.abs(a - at2) > 0.05 || !(b2 > a)) bad.schema.push(`${sid}: TIMELINE range ${k + 1} [${a}-${b2}s] does not follow the previous one`); at2 = b2; });
        if (Math.abs(at2 - content) > 0.05) bad.schema.push(`${sid}: TIMELINE ends at ${at2}s, the content is ${content}s`);
      }
      const tlLines = by.TIMELINE.split('\n');
      if (tlLines.filter((l) => l === '[final hold]').length !== 1 || !FINAL_HOLD_LINES.every((l) => tlLines.includes(l))) bad.schema.push(`${sid}: TIMELINE needs exactly one [final hold] block with its canonical lines`);
      else if (tlLines.indexOf('[final hold]') < tlLines.reduce((m, l, k) => (/^\[[\d.]+-[\d.]+s\]$/.test(l) ? k : m), -1)) bad.schema.push(`${sid}: the final hold must close the TIMELINE`);
    }

    /* author text */
    const texts = authorTexts(seg);
    for (const t of texts) {
      const label = `${t.where} ${t.field}`;
      for (const [re, what] of AUTHOR_FORBIDDEN) if (re.test(t.text)) bad.proto.push(`${label} contains ${what}`);
      if (t.field === 'music') bad.proto.push(`${label}: Omni prompts carry no background music — leave music empty`);
      for (const tag of t.text.match(TAG_RE) ?? []) if (!tagSet.has(tag)) bad.tags.push(`${label}: ${tag} is not attached to this segment`);
      const exempt = t.where.includes('#') ? claimedBeats(scene, seg.cuts[Number(t.where.split('#')[1]) - 1])?.map((b) => `${b.text} ${b.delivery ?? ''}`).join(' ') ?? '' : segBeatText;
      // omni-prompt/4: a VOICE direction may say the voice is flat / level ("low and flat", "flat and submissive"); the static-word ban is about a frozen performance
      if (!(v4 && t.field.startsWith('dialogue'))) for (const [re, word] of STATIC_WORDS) if (re.test(t.text) && !re.test(exempt)) bad.static.push(`${label}: "${word}" (not asked for by the script beats)`);
      // heightened micro-drama: staging that underplays a beat is refused in the performance chain (unless the script beats themselves say it)
      if (t.field.startsWith('performance.')) for (const [re, what] of UNDERPOWERED_PHRASES) if (re.test(t.text) && !re.test(exempt)) bad.perf.push(`${label}: ${what} underplays the beat — show the hostile intent or the impact (see references/performance.md)`);
      // nobody changes, adds or removes clothing unless the source scene itself says so (the wardrobe stays the reference outfit)
      const gc = t.text.match(GARMENT_CHANGE_RE);
      if (gc) {
        const noun = (gc[0].match(GARMENT_RE) ?? [])[0]?.toLowerCase();
        const srcText = [...(scene.beats ?? []).map((b) => b.text), ...(scene.wardrobe ?? []).map((w) => w.state)].join(' ').toLowerCase();
        const supported = noun ? new RegExp(`\\b${noun.replace(/s$/, '')}s?\\b`).test(srcText) : /unbutton/i.test(gc[0]) ? /unbutton/.test(srcText) : /undress/i.test(gc[0]) ? /undress/.test(srcText) : /\bchang\w*\s+(?:into|out of|clothes|outfit)/.test(srcText);
        if (!supported) bad.identity.push(`${label}: clothing change "${gc[0]}" is not in the source scene — the wardrobe stays the reference outfit`);
      }
    }

    /* the compiled prompt itself */
    for (const [re, what] of H3_MARKERS) if (re.test(body)) bad.proto.push(`${sid}: prompt contains H3 syntax (${what})`);
    // the prompt's own timing (GENERATION GOAL / TIMELINE ranges) is compiler text; timings in plan text are checked field by field above.
    // Identity checks run on the authored sections only (SCENE STATE + TIMELINE, dialogue removed): the other sections are compiler boilerplate.
    const authoredBody = nonDialogue(secs.filter((x) => AUTHORED_SECTIONS.includes(x.title)).map((x) => x.body).join('\n').replace(/^\[[\d.]+-[\d.]+s\]$/gm, ' '));

    /* names: real names live in dialogue only; identity is the tag */
    // ...except lettering the script puts on an object or a screen, reproduced as the covered action beats give it (exempt like dialogue; lettering.mjs)
    const plainAll = stripTags(nonDialogue(prompt));
    const lettering = letteringIn(plainAll, segmentLettering(input, seg));
    const stripLettering = (t) => lettering.reduce((acc, r) => acc.split(r).join(' '), t);
    const plain = stripLettering(plainAll);
    for (const c of input.characters ?? []) {
      for (const n of nameMatchingOn(input) ? namesInProse(c, plain) : [c.name, ...c.aliases].filter((x) => wordRe(x).test(plain))) bad.names.push(`${sid}: character name "${n}" appears outside dialogue — use ${c.id}`);
    }

    /* identity */
    // pin source/leak-scope.json: only the people this segment attaches can leak (another person's notes are ordinary words here), and the segment's own beats may say what they say
    const leakScope = Number(input.leakScope) >= 1;
    const leakCast = leakScope ? new Set(seg.cuts.flatMap((c) => c.characters ?? [])) : null;
    const leakOpts = leakScope ? { scriptText: seg.cuts.flatMap((c) => claimedBeats(ix.scenes.get(seg.scene), c) ?? []).map((b) => b.text).join('\n') } : {};
    for (const c of input.characters ?? []) {
      if (leakCast && !leakCast.has(c.id)) continue;
      const hits = profileLeaks(c.profile, stripLettering(innerLifeOn(input) ? withoutIntensity(authoredBody) : authoredBody), leakOpts); // pin source/inner-life.json: the printed intensity levels are not an age
      if (hits.length) bad.leak.push(`${sid}: profile data of ${c.id} reached the prompt — ${hits.slice(0, 4).join(', ')}`);
    }
    for (const [re, what] of IDENTITY_PATTERNS) {
      const m = authoredBody.match(re);
      if (m) bad.identity.push(`${sid}: ${what} descriptor "${m[0]}" — the reference image owns identity`);
    }
  });

  /* packing: consecutive beats of one scene share a segment while the content fits the ceiling and the pack stays continuous */
  segs.forEach((seg, si) => {
    if (!safe(seg)) return;
    const scene = ix.scenes.get(seg.scene);
    const owners = seg.cuts.filter(ownsBeats);
    const looks = lookChangeBeats(input, scene);
    for (const c of owners.slice(1)) {
      const b = scene.beats[(c.beats?.[0] ?? 0) - 1];
      if (isHardBoundary(b)) bad.pack.push(`${seg.id}: beat ${b.n} opens with a jump in time or place but is packed after earlier beats`);
      if (looks.has(c.beats?.[0])) bad.pack.push(`${seg.id}: beat ${c.beats[0]} starts a new look (${looksStartingAt(input, scene, c.beats[0]).map((l) => l.outfit.id).join(', ')}) but is packed after earlier beats — a person is attached with one reference per segment`);
    }
    // a person wears ONE look in a segment, and the segment that opens a new look says how it comes about on screen
    const refsOf = new Map();
    for (const c of seg.cuts) for (const id of c.characters ?? []) refsOf.set(id, new Set([...(refsOf.get(id) ?? []), referenceIdOf(ix.chars.get(id), seg.scene, c.beats?.[0])]));
    for (const [id, refs] of refsOf) if (refs.size > 1) bad.pack.push(`${seg.id}: ${id} wears ${[...refs].join(' and ')} in one segment`);
    const firstBeat = owners[0]?.beats?.[0];
    const opens = looksStartingAt(input, scene, firstBeat).filter((l) => seg.cuts.some((c) => c.characters?.includes(l.who)));
    if (opens.length && !clean(seg.appearanceChange)) bad.pack.push(`${seg.id}: opens the new look ${opens.map((l) => l.outfit.id).join(', ')} at beat ${firstBeat} — it needs appearanceChange (how the new look comes about on screen, in its first cut)`);
    if (!opens.length && clean(seg.appearanceChange)) bad.pack.push(`${seg.id}: appearanceChange is only for the segment that opens a new look`);
    const next = segs[si + 1];
    if (next && safe(next) && next.scene === seg.scene && Array.isArray(next.cuts[0]?.beats)) {
      const open = scene.beats[next.cuts[0].beats[0] - 1];
      const together = r1(contentSeconds(seg) + contentSeconds(next));
      const togetherRefs = referenceCount([...seg.cuts, ...next.cuts]);
      // pin source/frame-lock-packing.json (ctx.frameLock: seedId -> locked skeleton segment): once the frame is locked the authors cannot move a segment boundary, so two
      // segments the locked skeleton itself could not pack (its cuts need more references or more content than one segment holds) are never asked to pack. Without the pin: as before.
      const sk = ctx.frameLock ? [ctx.frameLock.get(seg.id), ctx.frameLock.get(next.id)] : null;
      const lockedApart = !!(sk?.[0] && sk?.[1]) && (referenceCount([...sk[0].cuts, ...sk[1].cuts]) > p.maxRefs || r1(contentSeconds(sk[0]) + contentSeconds(sk[1])) > p.maxContentSeconds + EPS);
      if (!lockedApart && together <= p.maxContentSeconds + EPS && !isHardBoundary(open) && !looks.has(next.cuts[0].beats[0]) && togetherRefs <= p.maxRefs) {
        bad.pack.push(`${seg.id} + ${next.id}: adjacent beats of ${seg.scene} would fit one segment (${together}s of content ≤ ${p.maxContentSeconds}s, ${togetherRefs} references ≤ ${p.maxRefs}) — pack them`);
      }
    }
  });

  /* beat coverage per scene, across segments */
  const order = new Map([...ix.scenes.keys()].map((id, i) => [id, i]));
  let last = -1;
  for (const seg of segs) {
    const o = order.get(seg?.scene);
    if (o === undefined) continue;
    if (o < last) bad.coverage.push(`${seg.id}: scenes go backwards`);
    last = Math.max(last, o);
  }
  for (const scene of input?.scenes ?? []) {
    const claims = [];
    for (const seg of segs.filter((s) => s?.scene === scene.id)) {
      (seg.cuts ?? []).forEach((cut, ci) => {
        if (!claimedBeats(scene, cut)) bad.coverage.push(`${seg.id}#${ci + 1}: beat range [${(cut?.beats ?? []).join(', ')}] invalid (scene has ${scene.beats.length})`);
        else if (!ownsBeats(cut)) {
          const prev = seg.cuts[ci - 1];
          if (!prev || prev.beats?.[0] !== cut.beats[0] || prev.beats?.[1] !== cut.beats[1]) bad.coverage.push(`${seg.id}#${ci + 1}: continues a beat run but its beats [${cut.beats.join(', ')}] are not the previous cut's [${(prev?.beats ?? []).join(', ')}]`);
        } else claims.push([cut.beats[0], cut.beats[1], `${seg.id}#${ci + 1}`]);
      });
    }
    let cursor = 1;
    for (const [from, to, id] of claims) {
      if (from !== cursor) bad.coverage.push(`${scene.id} beat ${cursor} ${from > cursor ? 'is claimed by nobody' : `is claimed twice (again by ${id})`}`);
      cursor = Math.max(cursor, to + 1);
    }
    if (cursor <= scene.beats.length) bad.coverage.push(`${scene.id} beats ${cursor}–${scene.beats.length} are claimed by nobody`);
  }

  /* action with its line (only a run pinned with input.speechFusion): an action beat that names the speaker of the line right after it is claimed by the SAME cut as that line,
     so the gesture is made while the words are spoken instead of playing silently before them */
  const apart = [];
  if (speechFusionOn(input)) {
    for (const scene of input?.scenes ?? []) {
      const owners = [];
      for (const seg of segs.filter((s) => s?.scene === scene.id)) (seg.cuts ?? []).forEach((cut, ci) => { if (ownsBeats(cut) && Array.isArray(cut.beats)) owners.push({ at: `${seg.id}#${ci + 1}`, from: cut.beats[0], to: cut.beats[1] }); });
      for (let k = 1; k < (scene.beats ?? []).length; k += 1) {
        if (!fusesWithLine(input, scene, k) || owners.some((o) => o.from <= k && k + 1 <= o.to)) continue;
        const cutOf = (n) => owners.find((o) => o.from <= n && n <= o.to)?.at ?? 'nobody';
        apart.push(`${scene.id} beat ${k} (the action that names ${scene.beats[k].speaker}) is claimed by ${cutOf(k)}, the line right after it (beat ${k + 1}) by ${cutOf(k + 1)}`);
      }
    }
  }

  for (const k of H3_PLAN_KEYS) {
    if (k in (plan ?? {})) bad.proto.push(`plan has "${k}" — an H3 field`);
    for (const seg of segs) if (k in (seg ?? {})) bad.proto.push(`${seg.id} has "${k}" — an H3 field`);
  }

  const SKIP_FILES = 'no --check-files directory given; file existence not checked (manifest still lists every path)';
  add('input-integrity', 'Input is well-formed: ids, scenes, beats numbered 1..n, speakers known', bad.input.length === 0, bad.input.join('; '));
  add('plan-structure', 'Plan has segments → cuts, each cut with beats [from, to], seconds, characters', structural, bad.structure.join('; '));
  add('beat-coverage', 'Every script beat is claimed exactly once, in order, without gaps (a beat may run over several consecutive cuts that continue it)', bad.coverage.length === 0, bad.coverage.join('; '));
  add('segment-packing', `Adjacent beats of one scene are packed into one segment while content ≤ ${p.maxContentSeconds}s; a pack never runs across a jump in time or place or a change of look and never needs more than ${p.maxRefs} reference images`, bad.pack.length === 0, bad.pack.join('; '));
  add('segment-cap', `Each segment has ≤ ${p.maxContentSeconds}s of content and generates ≤ ${p.maxSegmentSeconds}s in total (content + natural end hold)`, bad.cap.length === 0 && segs.length > 0, bad.cap.join('; '));
  add('segment-id', `Segment ids run ${epTag}-01, ${epTag}-02, … in order`, bad.id.length === 0, bad.id.join('; '));
  add('cut-length', cutMax === p.maxCutSeconds ? `Each cut is ${p.minCutSeconds}–${p.maxCutSeconds}s (its end hold excluded from the maximum); a longer beat runs over several cuts` : `Each cut is ${p.minCutSeconds}–${cutMax}s (its end hold excluded from the maximum; source/cut-length.json); a longer beat is one cut or is divided by the author`, bad.cutLen.length === 0, bad.cutLen.join('; '));
  add('dialogue-fit', 'Claimed dialogue fits inside the cut — or the run of cuts that carries its beat — minus any end hold', bad.fit.length === 0, bad.fit.join('; '));
  if (speechFusionOn(input)) add('action-with-line', 'speech fusion: an action beat that names the speaker of the line right after it, and that line, are claimed by the same cut (one run of cuts), so the gesture is made while the words are spoken, never played silently before them', apart.length === 0, apart.join('; '));
  add('dialogue-verbatim', 'The prompt speaks exactly the on-screen lines of speakers visible in the segment: verbatim, in order, none missing, repeated or extra', bad.verbatim.length === 0, bad.verbatim.join('; '));
  add('external-audio-routing', 'Internal voice, narration, voice-over and every speaker who is not visible in the segment are routed to the external audio overlay and their text never reaches the video prompt; every visible character has a mouth rule; a split line keeps one destination', bad.audio.length === 0, bad.audio.join('; '));
  add('prompt-schema', 'Canonical Omni sections in order; goal, bindings, timeline and constraints match the segment', bad.schema.length === 0, bad.schema.join('; '));
  add('dialogue-delivery', v4 ? 'omni-prompt/4: every spoken line carries a speech act and a situational voice direction (>= 2 audible parts of pace / force / pitch / stress / pause / attack); a quiet register states what it is doing; a multi-sentence line says where the voice turns; a multi-speaker segment is not one register and consecutive speakers differ audibly; a segment with on-screen speech carries vocal acoustics in AUDIO' : v3 ? 'omni-prompt/3: every spoken line carries a speech act (what the speaker does to the listener) and an audible voice direction (>= 2 of pace / volume / pitch / stress / pause / attack); a quiet register has a stated purpose; a multi-sentence line says where the voice turns; a multi-speaker segment is not one quiet register; a segment with on-screen speech carries vocal acoustics in AUDIO' : 'Every spoken line has a SPECIFIC delivery direction (pace / volume / pitch / breath / stress / pause / landing, never a mood word alone); a segment with on-screen speech carries vocal acoustics in AUDIO', bad.delivery.length === 0, bad.delivery.join('; '));
  add('reference-manifest', `Location, on-screen characters and props each have a reference; on-screen speakers are on screen (a speaker who is not visible needs no CHAR reference; a visible incidental role needs none either); ≤ ${p.maxRefs} reference images (distinct location + CHAR + PROP; a visible incidental role or an audible-only speaker has no reference and is not counted)`, bad.refs.length === 0, bad.refs.join('; '));
  add('reference-files', 'Declared reference files exist on disk (only with --check-files)', bad.files.length === 0, ctx.fileExists ? bad.files.join('; ') : SKIP_FILES);
  add('reference-tags', 'Plan text only uses tags attached to its own segment', bad.tags.length === 0, bad.tags.join('; '));
  add('no-names', 'Character names appear only inside dialogue; the prompt addresses people by reference tag', bad.names.length === 0, bad.names.join('; '));
  add('identity-profile-leak', 'No character profile data (appearance, outfit, biography, age) reaches the prompt', bad.leak.length === 0, bad.leak.join('; '));
  add('identity-descriptors', 'No age / face / hair / skin / eye / build descriptors in the prompt, and no clothing change the source scene does not state', bad.identity.length === 0, bad.identity.join('; '));
  add('performance', v3 ? 'omni-prompt/3: each on-screen character performs a chain (stimulus → reaction → shift → response) with a readable expression; the segment states its intent; body-strain tics (jaw, nostril, lip, held breath …) never stand in for emotion' : 'Each on-screen character performs a chain (stimulus → reaction → shift → response), never a bare emotion label', bad.perf.length === 0, bad.perf.join('; '));
  add('no-static-words', 'No flat / still / unchanged / frozen / motionless / does-not-blink unless the script asks', bad.static.length === 0, bad.static.join('; '));
  add('composition', 'Segment has blocking + start/end state; each cut has size, camera, lens, position, composition, eyeline, focus, stability', bad.comp.length === 0, bad.comp.join('; '));
  add('hold-discipline', 'Every segment closes with one short natural end hold (final cut) that describes a state and adds no action, dialogue, reaction or camera event', bad.hold.length === 0, bad.hold.join('; '));
  /* -- held image vs the next opening (only on a run pinned with input.direction, direction.mjs) -- */
  if (directionOn(input)) { const eh = segs.filter(safe).flatMap((seg) => endHoldIssues(seg)); add('end-hold-match', 'The held composition (endHold.state) shows only people of the final cut and agrees with endState, which the next segment opens on (same people, same facing)', eh.length === 0, eh.join('; ')); }
  add('no-padding', `No cut runs more than ${p.paddingSlackSeconds}s beyond what its beats need (plus its hold)`, bad.pad.length === 0, bad.pad.join('; '));
  if (v2) add('audio-consistency', 'omni-prompt/2: every unseen voice (phone / speakerphone / off-screen) is declared clear, indistinct or signal; AUDIO, TIMELINE and plan text do not contradict one another; no subtitles are requested while text on props stays allowed', bad.avc.length === 0, bad.avc.join('; '));
  /* -- depiction (content treatment 1, references/sensitive-scenes.md): the event stays, the over-specific depiction goes. Off for a run that is not pinned to it. -- */
  if (treatmentOf(input)) {
    const found = [];
    segs.forEach((seg) => {
      if (!safe(seg)) return;
      const kinds = treatmentKinds(input, seg);
      const prompt = ctx.prompts?.get?.(seg.id) ?? compiled.get(seg.id)?.prompt ?? compileSegment(input, seg).prompt;
      const texts = promptTexts(prompt);
      for (const i of graphicIssues(texts, kinds)) found.push(`${seg.id} ${i.where} ${i.field}: [${i.id}] "${i.hit}" — ${i.remedy}`);
      const visible = texts.filter((t) => t.field !== 'Dialogue').map((t) => t.text).join(' ');
      for (const k of lostEvents(kinds, visible)) found.push(`${seg.id}: the script calls for "${k}" (${kinds.get(k)}) but the segment text no longer shows it — a treatment lowers the depiction, never the event`);
    });
    add('depiction', 'Content treatment: no over-specific depiction added to a script event (weapon in contact with a body or framed as muzzle / trigger, bullet impact, flowing blood or an open wound, a framed blow or hand on a throat, bare skin, a garment moved, body-staging with a young character or in an intimate scene, a real person named as a face model), and the event the script calls for (a threat, a shot, an injury, a blow) is still shown', found.length === 0, found.join('; '));
  }
  add('protocol-clean', 'No H3 syntax, music, timings, shot numbers, foreign @ references, protocol symbols or quoted speech in plan text', bad.proto.length === 0, bad.proto.join('; '));
  /* -- music (only on a run pinned with input.musicGate, music.mjs): the clip hears no music; the picture of a band, a dance or a hand pressing play stays. Off for a run that is not pinned to it. -- */
  if (musicGateOn(input)) { const music = segs.filter(safe).flatMap((seg) => musicIssues(authorTexts(seg))); add('no-music-in-clip', 'Music gate: no plan text that reaches the prompt asks the clip for music (music, a melody, a song, singing, an instrument or a band in the sound text; music or singing in the picture text); the picture of a band playing, a couple dancing or a hand pressing play stays, and the sound is only what is not music', music.length === 0, music.length ? `${music.join('; ')}. HOW TO REWRITE: ${MUSIC_RULE}` : ''); }
  return gates;
}

export const gateFailures = (gates) => gates.filter((g) => !g.ok);
export const compiledFor = (plan, input, opts = {}) => (plan?.segments ?? []).map((seg) => compileSegment(input, seg, opts));
