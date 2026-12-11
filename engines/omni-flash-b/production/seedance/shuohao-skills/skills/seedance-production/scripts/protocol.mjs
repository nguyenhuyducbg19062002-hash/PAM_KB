// Omni Flash protocol definitions: parameters, vocabularies, the canonical prompt sections / boilerplate and the pattern
// lists the validation gates use. (File and folder names keep their Seedance-era spelling on purpose; the content is Omni.)

import { DEFAULT_PARAMS } from './upstream.mjs';

/* ---------------- prompt builder version ---------------- */
// The prompt text a job produces is pinned to the builder version stored IN its omni-input.json (`promptBuilder`).
//   omni-prompt/1  LEGACY. The field is absent. Every job built before the v2 patch (Elena/Adrian, Idea002) is v1 and must keep compiling byte for byte.
//   omni-prompt/2  Opt-in, written only by adaptInput({ promptBuilder }) for a NEW script (tools: source/prompt-builder.json). It changes exactly:
//                  the global PERFORMANCE block · AUDIO wording for off-screen / phone voices (see VOICE_MODES) · the on-screen-text constraint ·
//                  one extra gate (audio-consistency). Camera, lens, shots, cuts, dialogue, scene state and reference binding are not touched.
//   omni-prompt/3  Opt-in, a strict superset of v2 (every v2 rule stays). It changes only how ACTING is designed, worded and checked, per the performance
//                  direction contract (references/performance-direction.md): the segment intent line in SCENE STATE · the speech act + audible voice on every
//                  Dialogue line · the global PERFORMANCE / AUDIO / CAMERA wording · the `performance` and `dialogue-delivery` gates (same 25 gates).
//                  References, mapping, timeline seconds, dialogue, final hold and wardrobe lock are not touched.
//   omni-prompt/4  Opt-in, a strict superset of v3: revision 2 of the same contract (voice direction written as attitude / rhythm / pitch / force / stress,
//                  volume and pace chosen from purpose + audience + moment instead of any default, a quiet register needs a stated function, consecutive
//                  speakers must differ audibly). It changes only: the global PERFORMANCE and the AUDIO voice lines (conditional wording, no default
//                  fast / loud / hitting-back) · the `dialogue-delivery` gate (reason for a quiet register, contrast of consecutive speakers).
//                  A job pinned to v3 compiles and is gated exactly as before; v4 is for runs started after 2026-10-10.
// Rollback: remove `promptBuilder` from the input (or build it without the opt-in); v1 code paths were left unchanged.
export const PROMPT_BUILDER_LEGACY = 'omni-prompt/1';
export const PROMPT_BUILDER_V2 = 'omni-prompt/2';
export const PROMPT_BUILDER_V3 = 'omni-prompt/3';
export const PROMPT_BUILDER_V4 = 'omni-prompt/4';
export const PROMPT_BUILDERS = [PROMPT_BUILDER_LEGACY, PROMPT_BUILDER_V2, PROMPT_BUILDER_V3, PROMPT_BUILDER_V4];
export const builderOf = (input) => input?.promptBuilder ?? PROMPT_BUILDER_LEGACY;
/** v2 features (unseen-voice modes, audio-consistency gate, subtitle split) are on for v2, v3 AND v4: each is a strict superset of the one before. */
export const isV2 = (input) => [PROMPT_BUILDER_V2, PROMPT_BUILDER_V3, PROMPT_BUILDER_V4].includes(builderOf(input));
/** v3 = v2 + the performance direction contract (references/performance-direction.md): segment intent, speech act + audible voice per line, readable faces, no strain lists. v4 keeps all of it. */
export const isV3 = (input) => [PROMPT_BUILDER_V3, PROMPT_BUILDER_V4].includes(builderOf(input));
/** v4 = v3 + revision 2 of the contract: situational voice direction (five audible parts), no default register, reasoned quiet, audible contrast between speakers. */
export const isV4 = (input) => builderOf(input) === PROMPT_BUILDER_V4;

/* ---------------- prompt mode ---------------- */
// The SIZE of the prompt a job produces is pinned to `input.promptMode` (source/prompt-mode.json, written by adaptInput).
//   full     (the field is absent)  every prompt ever exported: it compiles byte for byte as it always did.
//   compact  Opt-in, omni-prompt/4 only, for a NEW script. Level 1: it removes what the prompt already says elsewhere and rewords no rule:
//            REFERENCE BINDING says the "preserve face / outfit" sentence once for a run of consecutive character references (each tag keeps its line, the attachment order is unchanged) ·
//            the closing state is printed once, as the held composition of the final hold, not again in SCENE STATE · the line "Hard cut from the previous shot." and every "Dialogue: none"
//            are not printed (the time ranges and AUDIO already say it) · PERFORMANCE no longer repeats the voice-direction sentence that AUDIO carries, nor the "anchored to the TIMELINE"
//            sentence that CAMERA now carries once, in a single limit line.
//   lean     Opt-in, omni-prompt/4 only, level 2 = compact + the steps below. It changes no scene content (no action, position, direction, expression, dialogue, reference tag or time range is
//            touched), only repetition and the size of the fixed rule blocks: REFERENCE BINDING says "preserve face / hair / body / outfit" and "preserve architecture" in one short sentence ·
//            "Opening state:" is not printed when it repeats the scene description word for word · the constant "Stability: Stable" line of every cut is not printed ·
//            PERFORMANCE / CAMERA / AUDIO / CONSTRAINTS keep their titles but carry one short paragraph each (LEAN_*), the WARDROBE CONTINUITY LOCK and the VISUAL section are not printed ·
//            every rule that depends on the segment stays: unseen-voice cues, "Speakers take turns", the mouth / incidental / off-screen / source-supported wardrobe / prop lines.
// Rollback: remove `promptMode` from the input (or build it without the opt-in).
export const PROMPT_MODES = ['full', 'compact', 'lean'];
export const promptModeOf = (input) => input?.promptMode ?? 'full';
/** lean is defined for omni-prompt/4 only (checkInput refuses the combination). */
export const isLean = (input) => promptModeOf(input) === 'lean' && builderOf(input) === PROMPT_BUILDER_V4;
/** compact is defined for omni-prompt/4 only; on any other builder the job compiles as full (checkInput refuses the combination). lean = compact + more, so it takes every compact branch too. */
export const isCompact = (input) => (promptModeOf(input) === 'compact' || promptModeOf(input) === 'lean') && builderOf(input) === PROMPT_BUILDER_V4;
/** What bindingLines takes as its mode: false (full), true (compact) or 'lean'. */
export const bindingModeOf = (input) => (isLean(input) ? 'lean' : isCompact(input));

/* ---------------- parameters ---------------- */

export const OMNI_PARAMS = {
  ...DEFAULT_PARAMS, // minCutSeconds 2, maxCutSeconds 5, maxOnScreen 3, tolerance
  maxSegmentSeconds: 10, // Omni Flash generates about 10s per video: natural content + the natural end hold
  maxContentSeconds: 9, // content ceiling (a ceiling, never a target). Content = everything except the end hold
  wordsPerSecond: 2.6, // English dialogue pace used to estimate how long a line takes
  dialoguePad: 0.3, // breath/pause added to every line
  actionSeconds: 2.5, // default length of an action beat when the script gives none
  paddingSlackSeconds: 1.5, // a cut may run this much longer than its claimed beats need
  maxHoldSeconds: 1.5, // end-hold ceiling
  maxHoldRatio: 0.4, // end-hold may be at most this share of the cut
  endHoldSeconds: 1, // natural editorial hold the planner reserves after each segment's last action/dialogue
  maxRefs: 7, // HARD Omni Flash limit, confirmed by a real-model test: at most 7 reference IMAGES per video (distinct location + CHAR + PROP references actually attached; a visible incidental character or an audible-only speaker has no reference and does not count). Not a duration: 9s content / 10s total are unchanged. The planner never packs beats into a segment that needs more, and no reference is dropped to fit
};

/** An action beat that opens with a jump in time or place inside a scene: a segment may end before it, never run across it. */
export const HARD_BOUNDARY =
  /\b(?:(?:minutes?|hours?|days?|weeks?|months?|years?) (?:later|earlier|ago)|the next (?:day|morning|evening|week)|that (?:night|morning|evening)|flashback|meanwhile|cut to)\b/i;
export const isHardBoundary = (beat) => beat?.kind === 'action' && !beat.flash && HARD_BOUNDARY.test(String(beat.text ?? '').slice(0, 80)); // beat.flash: source/flash-beats.json says this beat is no jump (a flash inside the moment); no list = as before

/**
 * An action beat that is a cue, not an event, because the Writer wrote only a capitalised marker in it: a shot call alone ("WIDE SHOT", "CLOSE-UP SOPHIE"), a
 * transition marker ("BACK TO PRESENT.") or a bare sound of one or two words ("THUD!", "TICK."). It names no person and no movement of its own.
 *   'sound'       belongs to the action that makes the sound, which may stand before it ("... tips over. THUD!") or after it ("CRASH! She hurls the tray.")
 *   'shot' / 'transition'   frames what follows
 * Any beat with a lower-case letter is an event and is never a cue. Only read when the plan opts in with `params.cueSeconds` (see planner.beatSeconds).
 * @returns {'sound'|'shot'|'transition'|null}
 */
const CUE_SHOT = /^(?:EXTREME |ECU |XCU )?(?:(?:WIDE|MEDIUM|CLOSE|TWO|OVERHEAD|AERIAL|ESTABLISHING|LOW|HIGH)[- ](?:SHOT|UP|ANGLE)|INSERT|POV|OTS|OVER[- ]THE[- ]SHOULDER)\b/;
const CUE_TRANSITION = /^(?:BACK TO|CUT TO|SMASH CUT|FLASH ?BACK|FLASH ?FORWARD|DISSOLVE|FADE|TIME CUT|MATCH CUT)\b/;
export function cueKindOf(beat) {
  if (beat?.kind !== 'action') return null;
  const t = String(beat.text ?? '').trim();
  const words = t.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? [];
  if (!words.length || words.length > 6 || /\p{Ll}/u.test(t)) return null;
  if (CUE_SHOT.test(t)) return 'shot';
  if (CUE_TRANSITION.test(t)) return 'transition';
  return words.length <= 2 && /[!.…]$/.test(t) ? 'sound' : null;
}

/*
 * Segment length (pin: source/segment-length.json { "segmentLength": 1, "maxSegmentSeconds": 15, "maxContentSeconds": 14, "wholeSeconds": true }; a film without the file is seeded,
 * gated and delivered byte for byte as before). Omni 1.2 Flash generates 3 to 15 whole seconds. Only the two segment ceilings move: 7 reference images, the 1s end hold, the ceiling of one cut (source/cut-length.json),
 * the 2s minimum of a locked cut and the 3 people per cut stay. wholeSeconds: a segment that would last x.5s is seeded half a second longer, on a cut whose seconds end in .5, because the model takes whole seconds only.
 * Part of the skeleton (it moves every segment boundary and the division of long lines): decide it before the plans are written.
 */
export const SEGMENT_LENGTH_CEILING = 15;
export function segmentLengthIssues(pin) {
  const bad = [];
  const { maxSegmentSeconds: total, maxContentSeconds: content, wholeSeconds } = pin ?? {};
  if (!Number.isInteger(total) || total <= OMNI_PARAMS.maxSegmentSeconds || total > SEGMENT_LENGTH_CEILING) bad.push(`maxSegmentSeconds must be a whole number above ${OMNI_PARAMS.maxSegmentSeconds} and at most ${SEGMENT_LENGTH_CEILING} (got ${total})`);
  if (!Number.isInteger(content) || content < OMNI_PARAMS.maxContentSeconds || content + OMNI_PARAMS.endHoldSeconds > total) bad.push(`maxContentSeconds must be a whole number from ${OMNI_PARAMS.maxContentSeconds} that leaves room for the ${OMNI_PARAMS.endHoldSeconds}s end hold (got ${content} of ${total})`);
  if (wholeSeconds != null && typeof wholeSeconds !== 'boolean') bad.push(`wholeSeconds must be true or false (got ${wholeSeconds})`);
  if (pin?.fillContent != null && typeof pin.fillContent !== 'boolean') bad.push(`fillContent must be true or false (got ${pin.fillContent})`);
  const rs = pin?.renderSeconds;
  if (rs != null && (!Array.isArray(rs) || !rs.length || rs.some((x, k) => !Number.isInteger(x) || x < 1 || x > SEGMENT_LENGTH_CEILING || (k > 0 && x <= rs[k - 1]))))
    bad.push(`renderSeconds must be whole seconds from 1 to ${SEGMENT_LENGTH_CEILING} in rising order (got ${JSON.stringify(rs)})`);
  return bad;
}
/*
 * renderSeconds (optional in the pin, Script Studio 2026-12-03, KB test2): the clip lengths the video generator really makes (Vidora omi-1.2: 4, 6, 8, 10, 15).
 * An 11s segment came back 15s long and the model invented 4s of new shots after the timeline (a second reporter, a handshake nobody wrote).
 * With the list the planner lengthens the natural end hold so the segment lasts exactly one of those lengths (never above maxSegmentSeconds);
 * content, cuts and packing do not move. The hold ceilings follow (a longer hold is the held composition, not new content). Without the list: as before.
 */
const RENDER_HOLD_SECONDS = 6;
const RENDER_HOLD_RATIO = 0.9;
/** the end hold a segment with this much content gets: the reserved hold, or more so that content + hold is one of the render lengths */
export function endHoldFor(content, p) {
  const base = p?.endHoldSeconds ?? OMNI_PARAMS.endHoldSeconds;
  const list = Array.isArray(p?.renderSeconds) ? p.renderSeconds : null;
  if (!list) return base;
  const need = Math.round((content + base) * 10) / 10;
  const to = list.find((s) => s >= need - 1e-9 && s <= (p.maxSegmentSeconds ?? SEGMENT_LENGTH_CEILING) + 1e-9);
  return to == null ? base : Math.round((to - content) * 10) / 10;
}
/** the segment ceilings a pinned film uses, on top of OMNI_PARAMS; {} without the pin */
export const segmentLengthParams = (input) => {
  const pin = input?.segmentLength;
  if (!pin) return {};
  const base = { maxSegmentSeconds: pin.maxSegmentSeconds, maxContentSeconds: pin.maxContentSeconds, wholeSeconds: pin.wholeSeconds === true };
  // fillContent (PAM 2026-12-11, the owner's clips: the whole clip is the scene, one held second at the end): every segment's cuts are stretched to the content
  // ceiling and the end hold is the 1s reserved hold; the hold ceilings of renderSeconds cover the rare segment whose cuts cannot grow (every cut at maxCutSeconds)
  if (pin.fillContent === true) return { ...base, fillContentSeconds: pin.maxContentSeconds, maxHoldSeconds: RENDER_HOLD_SECONDS, maxHoldRatio: RENDER_HOLD_RATIO };
  return Array.isArray(pin.renderSeconds) ? { ...base, renderSeconds: [...pin.renderSeconds], maxHoldSeconds: RENDER_HOLD_SECONDS, maxHoldRatio: RENDER_HOLD_RATIO } : base;
};

/** defaults < the film's pin (input) < the plan's own params */
export const paramsOf = (doc, input) => ({ ...OMNI_PARAMS, ...segmentLengthParams(input), ...(doc?.params ?? {}) });

/* ---------------- reference tags ---------------- */

export const KINDS = {
  character: { prefix: 'CHAR', label: 'character reference' },
  location: { prefix: 'LOC', label: 'location reference' },
  prop: { prefix: 'PROP', label: 'prop reference' },
  keyframe: { prefix: 'KEYFRAME', label: 'composition keyframe (optional; composition only, not identity)' },
};

export const ID_PATTERN = (kind) => new RegExp(`^${KINDS[kind].prefix}-[A-Z0-9][A-Z0-9-]*$`);
export const TAG_RE = /@(?:CHAR|LOC|PROP|KEYFRAME)-[A-Z0-9][A-Z0-9-]*/g;
export const tagIn = (id) => `@${id}`;
export const stripTags = (s) => String(s ?? '').replace(TAG_RE, ' ');

/* ---------------- speech routing: Omni on-screen speech vs external audio overlay ---------------- */
// Omni handles a spoken line badly when the speaker is not in the picture, and it lip-syncs any text it is given. Every unit of
// speech / voice in the source therefore has exactly ONE destination:
//   OMNI      the speaker is visible in the segment and may lip-sync → the line is written verbatim into the video prompt
//   EXTERNAL  everything else → exported to voice-overlay.xlsx and generated outside Omni; its text NEVER enters a video prompt
// External = internal voice · narration · voice-over / recorded / memory voice · off-screen / phone / speakerphone speaker who is not
// visible in the segment · an incidental speaker who is only heard and has no character entry.
// The decision rests on visibility inside the segment (see compiler.routeBeat), not on the channel name alone.
export const DEST = { OMNI: 'OMNI GENERATED ON-SCREEN SPEECH', EXTERNAL: 'EXTERNAL AUDIO OVERLAY' };

// Source channel of a spoken line: on_screen (default) or a diegetic channel the source itself declares (phone / speakerphone / off-screen).
export const CHANNELS = {
  on_screen: null,
  off_screen: { label: 'off-screen' },
  on_phone: { label: 'on phone' },
  speakerphone: { label: 'on speakerphone' },
};
export const DEFAULT_CHANNEL = 'on_screen';
export const channelOf = (beat) => (beat?.channel && beat.channel in CHANNELS ? beat.channel : DEFAULT_CHANNEL);
/** True for a diegetic channel other than on_screen. */
export const isAudibleChannel = (channel) => channel in CHANNELS && channel !== DEFAULT_CHANNEL;

// Internal voice and narration are a beat kind of their own: always external.
export const VOICE_TYPES = {
  internal_voice: { label: 'internal voice' },
  narration: { label: 'narration' },
};
export const isVoiceBeat = (b) => b?.kind === 'voice';
export const isSpokenBeat = (b) => b?.kind === 'line';
/**
 * A spoken line whose speaker has no character entry and is only HEARD (a reporter shouting from a crowd): never visible, always external.
 * A visible incidental line is NOT this: see isVisibleIncidentalBeat.
 */
export const isIncidentalBeat = (b) => b?.kind === 'line' && !isVisibleIncidentalBeat(b) && (b.incidental === true || !b.speaker);
/**
 * VISIBLE INCIDENTAL CHARACTER: the source puts a short, generic role in the picture (a security guard, an auditor, a reporter holding a phone),
 * the role has no continuity need (no recurring identity, no facial identity lock across scenes) and therefore NO characters.md entry and NO CHAR
 * reference. It is described by function in the prompt (`descriptor`, e.g. "the security guard": only words the source itself uses) and its spoken
 * lines are ON-SCREEN DIALOGUE in the Omni prompt, never in voice-overlay.xlsx. A recurring identifiable person is NOT an incidental: that needs a
 * canonical character.
 */
export const isVisibleIncidentalBeat = (b) => b?.kind === 'line' && b.incidental === true && b.visible === true;
export const INCIDENTAL_PREFIX = 'INC-';
export const incidentalId = (label) => `${INCIDENTAL_PREFIX}${String(label).toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '')}`;
export const isIncidentalId = (id) => String(id ?? '').startsWith(INCIDENTAL_PREFIX);
/** A descriptor is a functional label written with the source's own words: "the security guard". */
export const DESCRIPTOR_RE = /^the [a-z]+(?: [a-z]+){0,2}$/;
/** Who speaks a line: a character id, or the id of a visible incidental role. */
export const whoOf = (b) => b?.speaker ?? b?.role ?? null;
/** Why a unit is external, for the internal metadata: internal_voice · narration · incidental · voice_over · off_screen · on_phone · speakerphone. */
export const EXTERNAL_CLASSES = ['internal_voice', 'narration', 'incidental', 'voice_over', 'off_screen', 'on_phone', 'speakerphone'];

const capitalFirst = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
/** Constraint for a visible character who has no spoken dialogue in the segment, or only some (`speaksElsewhere`). Breathing, swallowing and involuntary facial movement stay allowed. */
export const silentRule = (tag, { speaksElsewhere = false } = {}) =>
  speaksElsewhere
    ? `Outside the explicitly written dialogue, ${tag} does not add speech or silent mouthing.`
    : `${capitalFirst(tag)} does not speak. Do not lip-sync or silently mouth words. Breathing, swallowing and involuntary facial movement are allowed.`;
/** Only when the segment shows visible incidental roles (no reference image): described by function, nothing added. */
export const incidentalRule = (descriptors) =>
  `${capitalFirst(descriptors.join(' and '))} ${descriptors.length > 1 ? 'are visible incidental roles' : 'is a visible incidental role'} without a reference image: show only what the script states and add no other person.`;
/** Only when the segment has an off-screen / phone / incidental voice routed to the overlay. It names no speaker and carries no wording of the speech. */
export const OFFSCREEN_CUE_RULE = 'Do not show, depict or invent a person on screen for an off-screen voice cue.';

/* ---------------- camera vocabulary (English) ---------------- */

export const CAMERA = {
  static: 'static locked-off shot',
  'push-in': 'slow push in',
  'pull-out': 'slow pull out',
  'pan-left': 'pan left',
  'pan-right': 'pan right',
  'tilt-up': 'tilt up',
  'tilt-down': 'tilt down',
  'truck-left': 'truck left',
  'truck-right': 'truck right',
  tracking: 'tracking shot following the subject',
  arc: 'arc around the subject',
};

/**
 * The phrase a cut's `camera` value prints as. Direction pin (source/direction.json, direction.mjs): a push in / pull out is not "slow" by default; how fast it moves
 * belongs to the cut (its action or camera position says it when it matters). Without the pin: CAMERA as before.
 */
export const CAMERA_DIRECTION = { ...CAMERA, 'push-in': 'push in', 'pull-out': 'pull out' };
export const cameraPhrase = (input, key) => (Number(input?.direction) >= 1 ? CAMERA_DIRECTION : CAMERA)[key] ?? '';

export const STABILITY = { stable: 'stable', 'slight-shake': 'slight handheld shake', handheld: 'handheld' };

/* ---------------- canonical Omni prompt ---------------- */
// Section order is fixed. Header, blank line, body; sections are separated by two blank lines.

export const SECTIONS = ['GENERATION GOAL', 'REFERENCE BINDING', 'SCENE STATE', 'TIMELINE', 'PERFORMANCE', 'CAMERA', 'AUDIO', 'VISUAL', 'CONSTRAINTS'];
/** The sections a job's prompt carries, in order: lean drops VISUAL (GENERATION GOAL already says "Cinematic live-action video"); every other mode has all nine. */
export const sectionsOf = (input) => (isLean(input) ? SECTIONS.filter((t) => t !== 'VISUAL') : SECTIONS);
export const SECTION_GAP = '\n\n\n';
/** Sections whose text is plan/script driven; every other section is compiler boilerplate. */
export const AUTHORED_SECTIONS = ['SCENE STATE', 'TIMELINE'];

export const GOAL_LINES = (seconds) => [
  'Cinematic live-action video.',
  '16:9.',
  'Fast-paced Western micro-drama.',
  `Requested duration: ${fmtSeconds(seconds)} seconds.`,
  'Use the supplied images as authoritative visual references, not as literal starting frames.',
];

/** Seconds as the prompt writes them: 9, 9.5 — never 9.00000001. */
export const fmtSeconds = (n) => String(Math.round(Number(n) * 10) / 10);

export const BINDING = {
  character: ['Authoritative identity reference.', 'Preserve face, facial proportions, apparent age, hair, body proportions and the complete current outfit: garment type, color, fabric, layers, fit, neckline, sleeve length, jewelry, accessories and visible shoes. Each person keeps the clothes and head covering of their own reference in every shot, also seen from behind or far away; nobody wears those of another person.'],
  location: ['Authoritative environment reference.', 'Preserve architecture, materials, spatial layout and recognizable location identity.'],
  prop: ['Authoritative object reference.', 'Preserve shape, scale, material, color and markings.'],
  keyframe: ['Composition reference only.', 'Use for framing and layout; identity comes from the character references.'],
};

export const FINAL_HOLD_LINES = [
  'Hold final composition naturally.',
  'This is not a new shot: the last shot simply continues with the same camera, framing, set and people; nobody enters or leaves.',
  // KB test2 03/12: the generator only makes 4/6/8/10/15 s clips, so an 11 s segment comes back 15 s long and the model invented
  // new shots after the timeline (a second Rosa, Brad's new handshake); the hold now owns every second left in the clip
  'The held composition lasts to the very end of the video, however long the video runs past the timeline above: no extra shot is added after it.',
  'Characters remain physically alive with subtle breathing.',
  'No new action.',
  'No new dialogue.',
  'No new story beat.',
  'No new camera movement.',
];

// HEIGHTENED MICRO-DRAMA PERFORMANCE (canonical; replaces the old naturalistic/restrained wording after the 12-prompt A/B test).
// The IMAGE stays photorealistic; the ACTING is heightened. ANTAGONIST PRESSURE PERFORMANCE lives in the lines about hostile intent and calm antagonists.
export const PERFORMANCE_LINES = [
  'Heightened live-action micro-drama performance with bold, immediately readable emotion.',
  'Do not underplay major emotional beats.',
  'Amplify eyes, facial tension, jaw, mouth tension, breath, posture, gesture, physical distance, hesitation and reaction timing according to the scene.',
  'Antagonistic behavior should feel actively aggravating, not merely cool or aloof: when a character humiliates, manipulates, belittles, controls or betrays someone, make the hostile intention unmistakable through contempt, entitlement, smug satisfaction, intimidation and visible enjoyment of the victim\'s discomfort when the scene supports it.',
  'A calm antagonist reads as dominance, cruelty, contempt or control, never as soft, neutral or emotionally flat.',
  'Victims should visibly absorb emotional damage; the body takes the impact before composure returns.',
  'Power reversals should produce a clear physical and vocal change.',
  'Voice and body express the same emotional state.',
  'Keep the acting believable in live action, but favor heightened micro-drama intensity over subtle prestige-drama restraint.',
  'Avoid comedy, parody, cartoon mugging and random screaming.',
];

// PERFORMANCE A — TESTED CANDIDATE (omni-prompt/2). One reusable paragraph; it replaces PERFORMANCE_LINES in v2 jobs only. Per-character
// performance written in TIMELINE is not touched by it. The word PERFORMANCE that opens the tested text is this section's own header.
export const PERFORMANCE_LINES_V2 = [
  'Heightened, natural live-action micro-drama acting with clear, character-specific emotions. Use eyes, jaw, breath, posture, gesture, distance, hesitation and reaction timing to express the exact dramatic beat. Show power differences through purposeful blocking, eye contact, deliberate pauses and contrasting reactions. Where a character behaves insincerely or controls an exchange, communicate it through measured delivery and intentional gestures appropriate to this scene. Let an emotional setback register physically before a character regains composure. Keep every action anchored to the TIMELINE; do not introduce new physical actions, speeches, confrontations or story beats. Maintain strong, readable Western micro-drama performance without comedy, parody or excessive mugging.',
];
// omni-prompt/3 — the PERFORMANCE DIRECTION CONTRACT as the global block (references/performance-direction.md). It replaces PERFORMANCE A in v3 jobs. The v2 text
// asked for "measured delivery" for insincere or controlling characters and listed jaw among the acting channels; render tests showed that this produced low, soft,
// slow delivery and tension tics. The per-line intent, voice and face live in TIMELINE (plan `dialogueIntent` / `dialogueDelivery` / `performance`); this block states the contract.
export const PERFORMANCE_LINES_V3 = [
  'Play every confrontation as what it is: an openly antagonistic micro-drama exchange, not a polite meeting. Strong emotion is aimed at the other person, never played as an inward whisper.',
  'Audible contrast between speakers and clear changes of delivery between turns are essential: contempt has a sneering edge, accusations have hard emphasis, rebuttals are forceful, a command cuts the other person off. Follow the specific voice direction written for each line, including raised or shouted delivery where it says so.',
  'A quiet, slow or calm delivery is used only where the purpose of the line needs it, and then it is the stated choice, never the default.',
  'Faces visibly agree with the voice: readable frowns, narrowed eyes, offended looks, smugness or disbelief at the right beat, held on the person they are aimed at.',
  'Keep the acting responsive and physically believable. Do not replace emotion with repetitive facial twitching, a clenched jaw, constant lip trembling, held breath or a sequence of unrelated gestures.',
  'Fast connected phrases and short decisive pauses, no slow ceremonial gaps. The emotional intensity may change across a cut; continuous speech keeps its timing and speaker.',
  'Keep every action anchored to the TIMELINE; do not introduce new physical actions, speeches, confrontations or story beats. No comedy, parody or cartoon mugging.',
];
// omni-prompt/4 — revision 2 of the contract as the global block. v3 said "rebuttals are forceful", "fast connected phrases and short decisive pauses" and played
// every segment as an antagonistic exchange: in a render that makes every line the same loud / fast / hitting-back setting. v4 states the contract conditionally
// (play what the scene is, follow each line's own direction) and names no default register; attitude / rhythm / pitch / force / stress live in the per-line direction.
export const PERFORMANCE_LINES_V4 = [
  'Play each exchange as what it is (a confrontation, a plea, a cover-up, a confidence), with the emotion aimed at the other person and readable. Where the scene is an open confrontation, play it openly, never as a polite meeting.',
  'Each spoken line follows the voice direction written for it: attitude, rhythm, pitch, force and marked stress. Speakers sound different from one another and from turn to turn, and the same person changes with the listener and the moment. Volume runs from low to a full shout as each line requires; no single register is the default of a scene.',
  'A quiet, slow or calm delivery is used only where its direction gives a reason for it, and a loud or shouted delivery only where its direction asks for it.',
  'Every strong emotion shows on the face as one natural, readable expression that comes from what is said, done, learned or realised in the scene (contempt, smugness, offence, fear, shock, disbelief, bewilderment), made by the eyes, brow, mouth and gaze together and directed at the person, object or event it answers when there is one, and the face agrees with the voice.',
  'An expression holds for as long as the situation holds. It changes only when something in the scene changes it: someone attacks or answers back, a position is lost or exposed, new information arrives, or the character realises something.',
  'Pauses are only those a line direction names, and they are short. Continuous speech keeps its timing and speaker; the emotional intensity may change across a cut.',
  'Keep every action anchored to the TIMELINE; do not introduce new physical actions, speeches, confrontations or story beats. No comedy, parody or cartoon mugging.',
];
const cutText = (line, text) => { if (!line.includes(text)) throw new Error(`compact PERFORMANCE: text not found: ${text.slice(0, 40)}`); return line.replace(text, ''); };
/** omni-prompt/4, compact: the same block without the two sentences that AUDIO (the voice direction) and CAMERA (stay inside the TIMELINE) already carry. */
export const PERFORMANCE_LINES_V4_COMPACT = PERFORMANCE_LINES_V4.map((l) => {
  if (l.startsWith('Each spoken line follows the voice direction written for it: ')) return cutText(l, 'Each spoken line follows the voice direction written for it: attitude, rhythm, pitch, force and marked stress. ');
  if (l.startsWith('Keep every action anchored to the TIMELINE;')) return cutText(l, 'Keep every action anchored to the TIMELINE; do not introduce new physical actions, speeches, confrontations or story beats. ');
  return l;
});
/**
 * omni-prompt/4, lean: the four fixed rule blocks (PERFORMANCE · CAMERA · AUDIO · CONSTRAINTS) as one short paragraph each. This is the wording the owner render-tested (KB-Rutgon-lean-prompt-draft/mid_footer.txt).
 * Where the old text said it, the new one still says it: the face agrees with the voice and holds until the scene changes it · volume follows each line's direction · no comedy · only the written cuts, actions
 * and speech, each block a hard cut · no music / narration / internal voice · each line spoken once, by its speaker only, the directions never read aloud · nobody without a line speaks, lip-syncs or mouths ·
 * every reference's face, hair, body and complete outfit exactly, no wardrobe change · no swapped / merged / invented people · no subtitles or overlaid text, text on a prop or screen allowed.
 */
export const PERFORMANCE_LINES_LEAN = [
  'Play each line as what it is, aimed at the person it answers; the face agrees with the voice (one readable expression, held until something in the scene changes it). Volume follows each line\'s direction. Speakers sound different from one another, and the same person changes with the listener and the moment. No comedy or mugging.',
];
export const CAMERA_LINES_LEAN = ['Grounded cinematic framing, faces large enough to read. Use only the cuts, actions and speech written here; each block is a hard cut; add nothing else.'];
/**
 * Direction pin, lean: "faces large enough to read" asked every shot to be close (the audit counted 62–97% static, mostly close cuts). The size is the cut's own
 * (Shot size / Lens / Composition); a face that carries the beat still reads. The limit sentence is the same words.
 */
export const CAMERA_LINES_LEAN_DIRECTION = ['Grounded cinematic framing at the size each shot states; a face that carries the moment stays readable. Use only the cuts, actions and speech written here; each block is a hard cut; add nothing else.'];
export const AUDIO_LINES_LEAN = [
  'Natural diegetic ambience, no music, narration or internal voice. Each line is spoken once, by its speaker only; the directions are never read aloud. Anyone without a line does not speak, lip-sync or mouth words (breathing allowed).',
];
/** Only with on-screen dialogue. The first lean text kept "volume follows each line's direction" and dropped the rest of the voice contract, so renders came out flat: this is the full v4 sentence (V4_SPOKEN_LINES[0] without "in TIMELINE", which the lean prompt does not name) that makes attitude, rhythm, pitch, force and marked stress binding again. */
export const AUDIO_VOICE_LEAN = 'Each spoken line follows the voice direction written for it: its attitude, rhythm, pitch, force and marked stress, with audible contrast between speakers and between turns.';
/** Only with two or more on-screen speakers. Not in the render-tested draft (it had no turn-taking rule); kept because the full AUDIO block carried it. Starts with "Speakers take turns" like the full line, so the audits that look for it keep working. */
export const AUDIO_TURNS_LEAN = 'Speakers take turns in the written order and never talk over one another.';
export const CONSTRAINT_LINES_LEAN = [
  'Keep each reference\'s face, hair, body and complete outfit exactly, no wardrobe change; do not swap or merge people or invent characters.',
  'No subtitles or overlaid text; text physically on a prop or screen may appear.',
];
/** The canonical PERFORMANCE body of a job. */
export const performanceLines = (input) => (isV4(input) ? (isLean(input) ? PERFORMANCE_LINES_LEAN : isCompact(input) ? PERFORMANCE_LINES_V4_COMPACT : PERFORMANCE_LINES_V4) : isV3(input) ? PERFORMANCE_LINES_V3 : isV2(input) ? PERFORMANCE_LINES_V2 : PERFORMANCE_LINES);

export const CAMERA_LINES = [
  'Grounded cinematic framing.',
  'Natural lens perspective.',
  'Controlled camera behavior.',
  'Use only the cuts explicitly defined in TIMELINE.',
  'Do not invent additional cuts or camera moves.',
];
// omni-prompt/3: "Controlled camera behavior." is replaced by the line that keeps faces readable (a camera that is too wide cannot carry the acting).
export const CAMERA_LINES_V3 = CAMERA_LINES.map((l) => (l === 'Controlled camera behavior.' ? 'Keep faces large enough for their expressions to read.' : l));
/** compact: the two "use only the cuts" lines and the "stay inside the TIMELINE" sentence of PERFORMANCE become one limit line (it also says that every timeline block is a hard cut). */
export const CAMERA_LINES_COMPACT = [
  ...CAMERA_LINES_V3.slice(0, 3),
  'Use only the cuts, actions and speech defined in TIMELINE; each timeline block is a hard cut; add no cuts, camera moves, physical actions, speeches, confrontations or story beats.',
];
export const cameraLines = (input) => (isLean(input) ? (Number(input?.direction) >= 1 ? CAMERA_LINES_LEAN_DIRECTION : CAMERA_LINES_LEAN) : isCompact(input) ? CAMERA_LINES_COMPACT : isV3(input) ? CAMERA_LINES_V3 : CAMERA_LINES);

/** lean: the two REFERENCE BINDING sentences that are the same in every prompt, each as one short line. Prop, keyframe and source-supported-wardrobe blocks keep their full wording. */
export const BINDING_LEAN = {
  character: 'Authoritative identity reference; preserve face, hair, body proportions and the complete current outfit (garments, colours, fabric, layers, fit, accessories, shoes) exactly; each person keeps the clothes and head covering of their own reference in every shot, also seen from behind or far away, and nobody wears those of another person.',
  location: 'Authoritative environment reference; preserve architecture, materials, layout.',
};

/**
 * The REFERENCE BINDING lines of a segment (blank lines separate the blocks). `stated(m)` says whether a character has a source-supported wardrobe state.
 * full     one block per reference: tag · authoritative line · preservation sentence.
 * compact  a run of two or more consecutive characters with the plain preservation sentence shares it: their tags, one per line in the attachment order, then
 *          "Authoritative identity references." and one "For each of these characters: preserve ..." line. Everything else keeps its own block.
 * 'lean'   the same grouping, with BINDING_LEAN: a run (or a single plain character) is its tags and ONE identity line; a location is its tag and ONE environment line.
 */
export function bindingLines(manifest, stated = () => false, compact = false) {
  const lean = compact === 'lean';
  const blocks = [];
  let run = [];
  const flush = () => {
    if (!run.length) return;
    if (lean) blocks.push([...run.map((m) => m.tag), BINDING_LEAN.character]);
    else if (run.length === 1) blocks.push([run[0].tag, BINDING.character[0], BINDING.character[1]]);
    else blocks.push([...run.map((m) => m.tag), 'Authoritative identity references.', `For each of these characters: ${BINDING.character[1].replace(/^Preserve/, 'preserve')}`]);
    run = [];
  };
  for (const m of manifest) {
    const own = m.kind === 'character' && stated(m);
    if (compact && m.kind === 'character' && !own) { run.push(m); continue; }
    flush();
    if (lean && m.kind === 'location') blocks.push([m.tag, BINDING_LEAN.location]);
    else blocks.push([m.tag, BINDING[m.kind][0], own ? BINDING_CHARACTER_WARDROBE_STATE : BINDING[m.kind][1]]);
  }
  flush();
  return blocks.flatMap((b, i) => (i ? ['', ...b] : b));
}

/**
 * Canonical AUDIO lines. A segment with no on-screen spoken dialogue generates none; one with dialogue speaks only its written lines,
 * keeps natural breath / phrase rhythm / stress (never a neutral text-to-speech cadence) and, with two or more speakers, keeps their turns apart.
 */
export const audioLines = (hasDialogue, { multi = false } = {}) => [
  'Natural diegetic ambience appropriate to the scene.',
  'No background music.',
  'No narration.',
  'No internal voice.',
  ...(hasDialogue
    ? [
      'No extra dialogue beyond explicitly specified spoken dialogue.',
      'Spoken lines keep natural breath, phrase rhythm and emotional stress, never a neutral text-to-speech cadence.',
      ...(multi ? ['Speakers take turns in the written order, each with their own delivery, and do not talk over one another.'] : []),
    ]
    : ['No generated dialogue.']),
];

/* ---------------- off-screen / phone voice (omni-prompt/2) ---------------- */
// v1 wrote "No generated dialogue." for every segment without an on-screen speaker while plan text could say "a voice spills out of the phone":
// two instructions the model cannot reconcile. v2 classifies every diegetic voice that is heard but not seen BEFORE the prompt is written, from a
// declaration the story source owns (source/offscreen-audio.json → beat.audio). Nothing is inferred; an unclassified voice is NEEDS CLARIFICATION.
//   clear       specified dialogue that must be heard: the line stays VERBATIM in TIMELINE (speaker = an unseen voice, never a face), the phone / off-screen
//               treatment is described in AUDIO, the line is NOT exported to voice-overlay.xlsx
//   indistinct  a real human voice must be audible but its words need not be: AUDIO says so, the words stay out of the prompt (voice-overlay.xlsx)
//   signal      only signal sounds (ring, connection tone, crackle, call-end click), no human voice at all (voice-overlay.xlsx keeps the words)
export const VOICE_MODES = ['clear', 'indistinct', 'signal'];
export const VOICE_KINDS = ['male', 'female', 'unspecified']; // who is speaking comes from the story (scene / characters), never a default
export const VOICE_TRAIT_RE = /^[a-z]+(?: [a-z]+)?$/;
/** The class of a unit that is an unseen diegetic voice: every external line except voice-over / internal voice / narration. */
export const OFFSCREEN_VOICE_CLASSES = ['off_screen', 'on_phone', 'speakerphone', 'incidental'];
const article = (s) => (/^[aeiou]/i.test(s) ? 'an' : 'a');
const voiceNoun = (v) => `${v.trait ? `${v.trait} ` : ''}${v.voice === 'male' || v.voice === 'female' ? `${v.voice} ` : ''}voice`;
const isPhone = (channel) => channel === 'on_phone' || channel === 'speakerphone';
const voiceWhere = (channel) => (channel === 'on_phone' ? 'through the phone speaker' : channel === 'speakerphone' ? 'through the speakerphone' : 'from off-screen');
/** How an unseen speaker is written in a dialogue line of TIMELINE: `The male voice through the phone speaker` (a voice, never a person on screen). */
export const heardVoiceRef = (v) => capitalFirst(`the ${voiceNoun(v)} ${voiceWhere(v.channel)}`);
const compressed = 'speaking naturally with the slightly compressed sound of a phone call';
/** mode indistinct: a voice is clearly audible, its exact words are not. `standalone` adds the closing "no additional intelligible dialogue". */
export const indistinctVoiceCue = (v, { standalone = true } = {}) => {
  const noun = voiceNoun(v);
  const pron = v.voice === 'male' ? 'His' : v.voice === 'female' ? 'Her' : 'The';
  const how = isPhone(v.channel) ? compressed : 'speaking naturally, heard from outside the frame';
  return `${capitalFirst(article(noun))} ${noun} is clearly audible ${voiceWhere(v.channel)}, ${how}. ${pron} exact words are indistinct.${standalone ? ' No additional intelligible dialogue.' : ''}`;
};
/** mode clear: the specified line is intelligible; how it sounds (through a phone, from off-screen) is stated, the speaker is never shown. */
export const clearVoiceLine = (v) =>
  isPhone(v.channel)
    ? `${heardVoiceRef(v)} has the slightly compressed sound of a phone call, and every word is clearly intelligible.`
    : `${heardVoiceRef(v)} is heard from outside the frame, and every word is clearly intelligible.`;
/** mode signal: no human voice, only signal sounds. */
export const SIGNAL_ONLY_LINE = 'No human voice comes from the phone or the off-screen source, only the signal sounds written in the scene.';
export const VOICE_CONTINUITY_LINE = 'The voice continues unbroken across the cuts, without restarting or repeating.';
export const CLARIFY = 'NEEDS CLARIFICATION';

// omni-prompt/3: the AUDIO lines that carry the voice contract (replace the generic "natural breath … never a neutral text-to-speech cadence" line).
export const V3_SPOKEN_LINES = [
  'Each spoken line follows the voice direction written for it in TIMELINE: marked stress, audible contrast between speakers and turns, fast connected phrases, short decisive pauses.',
  'Say each exact line once. Do not speak the delivery instructions.',
];
// omni-prompt/4: the same job without the fast / short-pause default (rhythm is whatever each line's direction says).
export const V4_SPOKEN_LINES = [
  'Each spoken line follows the voice direction written for it in TIMELINE: its attitude, rhythm, pitch, force and marked stress, with audible contrast between speakers and between turns.',
  'Say each exact line once. Do not speak the delivery instructions.',
];

/**
 * Canonical AUDIO lines of an omni-prompt/2 segment. `voices` = distinct unseen voices [{ mode, voice, trait, channel }] in order, `signal` = a signal-only
 * unit exists, `acrossCuts` = an indistinct voice runs over more than one cut. No line contradicts another: "No generated dialogue." appears only when the
 * segment has no dialogue, no voice and no signal cue at all.
 */
export function audioLinesV2({ hasDialogue, multi = false, voices = [], signal = false, acrossCuts = false, v3 = false, v4 = false } = {}) {
  const indistinct = voices.filter((v) => v.mode === 'indistinct');
  const clear = voices.filter((v) => v.mode === 'clear');
  return [
    'Natural diegetic ambience appropriate to the scene.',
    'No background music.',
    'No narration.',
    'No internal voice.',
    ...(hasDialogue
      ? [
        `No additional spoken dialogue beyond the explicitly specified dialogue${indistinct.length ? ' and the indistinct voice described below' : ''}.`,
        ...(v4 ? V4_SPOKEN_LINES : v3 ? V3_SPOKEN_LINES : ['Spoken lines keep natural breath, phrase rhythm and emotional stress, never a neutral text-to-speech cadence.']),
        ...(multi ? ['Speakers take turns in the written order, each with their own delivery, and do not talk over one another.'] : []),
      ]
      : []),
    ...indistinct.map((v, k) => indistinctVoiceCue(v, { standalone: !hasDialogue && k === indistinct.length - 1 })),
    ...(indistinct.length && acrossCuts ? [VOICE_CONTINUITY_LINE] : []),
    ...clear.map(clearVoiceLine),
    ...(signal ? [SIGNAL_ONLY_LINE] : []),
    ...(!hasDialogue && !indistinct.length && !signal ? ['No generated dialogue.'] : []),
  ];
}

/**
 * Canonical AUDIO lines of a lean segment: the one fixed paragraph, the turn-taking line when two or more people speak on screen, then exactly the voice lines audioLinesV2 writes for the segment's
 * unseen voices (same helpers, same order: indistinct cues · voice continuity · clear voices · signal-only). No "No generated dialogue." line: the fixed paragraph already says that nobody without a line speaks.
 */
export function audioLinesLean({ hasDialogue, multi = false, voices = [], signal = false, acrossCuts = false } = {}) {
  const indistinct = voices.filter((v) => v.mode === 'indistinct');
  const clear = voices.filter((v) => v.mode === 'clear');
  return [
    ...AUDIO_LINES_LEAN,
    ...(hasDialogue ? [AUDIO_VOICE_LEAN] : []),
    ...(hasDialogue && multi ? [AUDIO_TURNS_LEAN] : []),
    ...indistinct.map((v, k) => indistinctVoiceCue(v, { standalone: !hasDialogue && k === indistinct.length - 1 })),
    ...(indistinct.length && acrossCuts ? [VOICE_CONTINUITY_LINE] : []),
    ...clear.map(clearVoiceLine),
    ...(signal ? [SIGNAL_ONLY_LINE] : []),
  ];
}

/* ---------------- wardrobe continuity ---------------- */
// A character reference carries ONE outfit. That outfit is authoritative for the whole continuity span of the character, so Omni must
// not re-dress anyone because the place, the hour, the weather, the mood or the action changes. The only exception is a wardrobe state the
// SOURCE itself states (source/wardrobe-states.json, every entry quote-verified): it is named in the prompt and is just as locked.
export const WARDROBE_LOCK_RULE =
  'WARDROBE CONTINUITY LOCK: Treat each supplied character reference as authoritative for the character\'s current wardrobe. Preserve garment type, color, fabric appearance, layers, fit, neckline, sleeve length, visible jewelry and accessories exactly unless the source explicitly requires a wardrobe change. Do not change, restyle, add or remove clothing because of location, time of day, weather, mood or action.';

/** A source-supported wardrobe state: replaces the outfit of that character's reference for the scenes it covers, and is locked just like it. */
export const wardrobeStateRule = (tag, state) =>
  `Source-supported wardrobe for ${tag} in this video: ${state}. This replaces the outfit shown in the reference image; keep this exact wardrobe unchanged from the first frame to the last, and keep face, hair and body from the reference.`;
/** The second REFERENCE BINDING line of a character who has a source-supported wardrobe state (face and body from the reference, outfit from the stated state). */
export const BINDING_CHARACTER_WARDROBE_STATE = 'Preserve face, facial proportions, apparent age, hair and body proportions; the wardrobe is the source-supported state stated in CONSTRAINTS. Each person keeps the clothes and head covering of their own reference in every shot, also seen from behind or far away; nobody wears those of another person.';

/** Garment words (types and worn accessories) the wardrobe audit looks for in plan text. */
export const GARMENT_RE =
  /\b(?:coats?|jackets?|blazers?|gowns?|robes?|pajamas?|pyjamas?|nightgowns?|nightdress(?:es)?|sleepwear|sweaters?|cardigans?|shawls?|scarf|scarves|tuxedos?|suits?|shirts?|blouses?|skirts?|hoodies?|trousers|cloaks?|veils?|uniforms?|scrubs|heels|shoes|boots|earrings?|necklaces?|bracelets?|cufflinks?|neckties?|ties?|gloves?|hats?|hoods?|evening dress|dress(?:es)?)\b/gi;
/** Explicit events that change what someone wears. Allowed only when the source scene itself says so. */
export const GARMENT_CHANGE_RE =
  /\b(?:changes?|changed|changing)\s+(?:into|out of|clothes|outfits?)\b|\b(?:puts?|pulls?|slips?|shrugs?|throws?|drapes?|wraps?)\s+(?:on|over|around)\s+(?:her|his|their|a|an|the)\s+(?:[a-z-]+\s+)?(?:coat|jacket|blazer|robe|sweater|cardigan|shawl|scarf|gloves?|hat|hood|sleepwear|pajamas|tie)\b|\b(?:takes?|taking|slips?|shrugs?|peels?|pulls?|slides?|strips?|sheds?)\s+(?:off|out of)\s+(?:her|his|their|the)\s+(?:[a-z-]+\s+)?(?:coat|jacket|blazer|shoes|heels|sweater|scarf|gloves?|tie|robe)\b|\bunbutton\w*|\bundress\w*|\bloosens?\s+(?:his|her|the)\s+(?:[a-z-]+\s+)?tie\b|\b(?:drags?|pulls?|tugs?)\s+(?:his|her|the)?\s*(?:[a-z-]+\s+)?(?:tie|it)\s+loose\b|\btie\s+(?:hanging|hangs|loose)\b|\brolls?\s+up\s+(?:her|his|their)\s+sleeves\b|\bremoves?\s+(?:her|his|their|the)\s+(?:[a-z-]+\s+)?(?:coat|jacket|blazer|shoes|heels|sweater|scarf|gloves?|tie|robe)\b/i;

/* ---------------- dialogue delivery: what makes a delivery SPECIFIC ---------------- */
// Omni reads a line like a neutral TTS when it is only given a mood word ("cold", "angry", "quiet"). A delivery direction is SPECIFIC when it
// names how the line is performed with at least three different vocal facets, at least one of them a physical one (pace / volume / pitch / breath).
// Mood adjectives alone never count. Stress words are marked outside the quoted dialogue with single curly quotes (‘Not’) and must be words of the line.
export const DELIVERY_FACETS = {
  pace: /\b(?:slow(?:ly|er)?|quick(?:ly|er)?|fast(?:er)?|rapid(?:ly)?|measured|unhurried|hurried|clipped|rushed|deliberate(?:ly)?|tempo|rhythm|cadence|halting|staccato|word by word|crisp(?:ly)?|drawn[- ]out|unbroken|in one breath|brisk(?:ly)?|pace|tumbling|even tempo|steady tempo)\b/i,
  volume: /\b(?:soft(?:ly|er)?|low(?:er|ered)?|quiet(?:ly|er)?|hush(?:ed)?|whisper\w*|murmur\w*|loud(?:er|ly)?|raised|volume|project\w*|audible|full voice|under (?:his|her|their) breath|voice drops?|dropped voice|barely above)\b/i,
  pitch: /\b(?:pitch|ris(?:es|ing)|rise|fall(?:s|ing)?|drops?|dropping|climbs?|sinks?|lifts?|cracks?|cracking|trembl\w*|waver\w*|breaks?|breaking|upward|downward|inflection|higher|tremor|unsteady|shaky|rasp\w*|hoarse|strain\w*)\b/i,
  breath: /\b(?:breath\w*|exhal\w*|inhal\w*|sigh\w*|gasp\w*|catch(?:es)?|swallow\w*)\b/i,
  stress: /\b(?:stress(?:es|ed)?|emphasi[sz]\w*|weight(?:s|ed)?|leans? (?:hard )?on|lands? (?:hard )?on|bites?|hits? the word|hardest on|presses? on)\b/i,
  pause: /\b(?:beat|pauses?|hesitat\w*|hangs?|silence|before (?:answering|replying|speaking|the|she|he|they|it)|after a|cuts? (?:her|him|them|in|across)|cutting|interrupt\w*|immediately|without (?:a )?(?:pause|break|hesitation)|no pause|gap|delay\w*)\b/i,
  landing: /\b(?:final word|last word|last words|final words|lands?|landing|trails?|trailing|fades?|closing word|ends on|falls away|drops away|last syllable|last phrase|final phrase)\b/i,
};
export const DELIVERY_PHYSICAL = ['pace', 'volume', 'pitch', 'breath'];
export const DELIVERY_MAX_WORDS = 60;
/** Facets named by a delivery text. */
export const deliveryFacets = (text) => Object.entries(DELIVERY_FACETS).filter(([, re]) => re.test(String(text ?? ''))).map(([k]) => k);
/** → { state: 'missing' | 'generic' | 'specific', facets } */
export function deliveryQuality(text) {
  const t = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!t) return { state: 'missing', facets: [] };
  const facets = deliveryFacets(t);
  return { state: facets.length >= 3 && facets.some((f) => DELIVERY_PHYSICAL.includes(f)) ? 'specific' : 'generic', facets };
}
/** Stress marks inside a delivery: words of the line between single curly quotes. */
export const stressMarks = (text) => [...String(text ?? '').matchAll(/‘([^‘’]+)’/g)].map((m) => m[1]);

/* ---------------- omni-prompt/3: performance direction contract (references/performance-direction.md) ---------------- */
// Vocabulary the v3 gates use. They judge WORDING (a speech act is named, the voice is audible, a quiet register has a reason, a face is readable, no tic list),
// never the story. Every list is deliberately generic English; nothing here knows a script, a character or a place.

/** A speech act: what the speaker uses the words to do to the listener (a verb phrase aimed at a person). */
export const ACT_RE =
  /\b(?:mock\w*|taunt\w*|accus\w*|press\w*|pressur\w*|forc\w*|demand\w*|challeng\w*|provok\w*|rebut\w*|refus\w*|reject\w*|defy\w*|defian\w*|deny\w*|denies|command\w*|order\w*|cut\w* (?:her|him|them|off|in)|silenc\w*|shut\w* (?:down|her|him)|dismiss\w*|deflect\w*|brush\w*|recruit\w*|appeal\w*|plead\w*|protest\w*|complain\w*|claim\w*|exploit\w*|humiliat\w*|belittl\w*|threaten\w*|warn\w*|bait\w*|trap\w*|probe\w*|interrogat\w*|rule[sd]?|rules on|decree\w*|punish\w*|blame\w*|shift\w* (?:the )?blame|expos\w*|call\w* out|scold\w*|rebuk\w*|insinuat\w*|implicat\w*|undermin\w*|condescend\w*|patroni[sz]\w*|gloat\w*|sneer\w*|perform\w* (?:concern|hurt|mercy|care)|feign\w*|pretend\w*|treats?|turns? (?:it|her|his|the)|seconds?|moves? (?:the room|on)|fir(?:e|es|ed|ing) back|snaps?|lashes?)\b/i;
/** omni-prompt/4: the acts of a reply that is not an attack (the contract no longer treats every answer as hitting back): a stammered excuse, a bluff, a question asked in confusion, a boast, an agreement, a plea. */
const ACT_V4_EXTRA = /\b(?:stammer\w*|stutter\w*|stall\w*|bluff\w*|boast\w*|brag\w*|excus\w*|justif\w*|evad\w*|cover\w*|conceal\w*|lie[sd]?|lying|ask(?:s|ed|ing)?|question\w*|wonder\w*|confess\w*|admit\w*|apolog\w*|explain\w*|daydream\w*|imagin\w*|fantas\w*|reassur\w*|comfort\w*|beg(?:s|ged|ging)?|agree\w*|submit\w*|obey\w*|defer\w*|concede\w*|give[sn]? in|invit\w*|offer\w*|propos\w*|suggest\w*|tell(?:s|ing)?|inform\w*|greet\w*|thank\w*|report\w*|announce\w*)\b/;
export const ACT_RE_V4 = new RegExp(`${ACT_RE.source}|${ACT_V4_EXTRA.source}`, 'i');
/** Registers that are legitimate only when the speech act needs them (quiet, slow, calm, even, controlled). */
export const MUTED_RE = /\b(?:low(?:er|ered)?|soft(?:ly|er)?|quiet(?:ly|er)?|slow(?:ly|er)?|measured|controlled|even(?:ly)?|calm(?:ly)?|hush(?:ed)?|whisper\w*|murmur\w*|barely audible|under (?:her|his|their) breath|unhurried|restrained|steady and)\b/i;
/** An act that genuinely lives in a quiet / slow / calm voice: the register is then a stated choice. */
export const QUIET_ACT_RE = /\b(?:threat\w*|menac\w*|warn\w*|insinuat\w*|false|fake\w*|feign\w*|pretend\w*|perform\w*|confid\w*|plead\w*|grie\w*|mourn\w*|savou?r\w*|verdict|veil\w*|sting\w*|coax\w*|conspir\w*|patroni[sz]\w*|condescend\w*|ruling|rules|decree\w*|reasonable|sweet\w*|sympath\w*|pity\w*|concern\w*|mercy|apolog\w*|hurt|wound\w*)\b/i;
/** Loud / sharp delivery. */
export const LOUD_RE = /\b(?:loud(?:er|ly)?|raised|shout\w*|near-shout|yell\w*|full voice|project\w*|punch\w*|bark\w*|snap\w*|sharp\w*|hard\b|biting|cutting|forceful\w*|emphatic\w*|brisk\w*|abrupt\w*|taunting|indignant|urgent|cocky|shrill\w*)\b/i;
/** The audible dimensions of v3 (breath alone is not a voice direction). */
export const AUDIBLE_FACETS = {
  pace: DELIVERY_FACETS.pace,
  volume: DELIVERY_FACETS.volume,
  pitch: /\b(?:pitch|ris(?:es|ing)|rise|fall(?:s|ing)?|drops?|dropping|climbs?|sinks?|lifts?|cracks?|cracking|upward|downward|inflection|higher|lower pitch|upward challenge|sharp upward)\b/i,
  stress: /\b(?:stress(?:es|ed)?|emphasi[sz]\w*|punch\w*|lean\w* (?:hard )?on|lands? (?:hard )?on|hits? the word|hard (?:punch|attack) on|pointed)\b|‘[^‘’]+’/i,
  pause: DELIVERY_FACETS.pause,
  attack: /\b(?:attack|clipped|crisp|sharp|snappy|biting|punched|cutting|hard\b|abrupt\w*|brisk\w*)\b/i,
};
/** omni-prompt/4 adds the plain level / flow words a voice director uses ("moderate, level", "fast and flowing", "rhythm loosening") to the same dimensions. */
const AUDIBLE_FACETS_V4 = {
  volume: /\b(?:moderate|conversational|normal volume|medium volume|firm|full-voice|no push)\b/i,
  pace: /\b(?:flowing|connected|loosen\w*|stretch\w*|no gaps?|one beat|fast and|slow and)\b/i,
  pitch: /\b(?:climb\w*|level|flat|jump\w*|swell\w*)\b/i,
};
export const audibleFacets = (text, v4 = false) => Object.entries(AUDIBLE_FACETS).filter(([k, re]) => re.test(String(text ?? '')) || (v4 && AUDIBLE_FACETS_V4[k]?.test(String(text ?? '')))).map(([k]) => k);
/** A line of two or more sentences must say where its voice turns. */
export const TURN_RE = /\b(?:then|turning|turns?|opening|ending|first (?:half|sentence|phrase|part)|second (?:half|sentence|phrase|part)|shifts?|shifting|changing|louder|sharper|harder|softer|rising to|rises to|drops? to|builds?|escalat\w*|before|after)\b/i;
/**
 * omni-prompt/4: a quiet / slow / calm register needs a stated FUNCTION (what the quiet is doing), not a keyword from a short list. Either the act is one that lives
 * in that register (QUIET_ACT_RE) or the direction itself says why: a state of the speaker (confused, defensive, submissive, hesitant), a purpose clause
 * (so that / because / to make her lean in / must not be overheard) or a named effect (as a threat, as a sting, on purpose).
 */
export const QUIET_FUNCTION_RE =
  /\b(?:confus\w*|bewilder\w*|naive|naiv\w*|defens\w*|hesitan\w*|hesitat\w*|stammer\w*|stutter\w*|flustered|uncertain|unsure|timid|shy|submissive|deferential|subservient|meek|dazed|dreamy|wistful|tender|embarrass\w*|ashamed|shaken|exhaust\w*|resign\w*|so (?:that|as)|because|to (?:make|force|let|keep|draw|stop|signal|show|avoid|hide|protect|stay)|making (?:her|him|them|the)|forcing|letting|lean(?:s|ing)? in|overheard|not be heard|in private|secret\w*|the (?:quiet|calm|softness|hush|restraint)|as a (?:threat|warning|trap|verdict|sting|weapon)|on purpose|deliberate\w*)\b/i;
/**
 * omni-prompt/4: the audible signature of a delivery (force class, rhythm class, pitch direction, attack). Two consecutive turns by DIFFERENT speakers may not share
 * a non-neutral signature (contract §2: speakers differ audibly). Classification is by wording only; it never judges the story.
 */
export function registerSig(text) {
  const t = String(text ?? '').replace(/‘[^‘’]*’/g, ' ').toLowerCase();
  const vol = /\b(?:full voice|shout\w*|scream\w*|yell\w*|bellow\w*)\b/.test(t) ? 2 : /\b(?:loud\w*|raised|project\w*|forceful\w*|firm|booming|carrying)\b/.test(t) ? 1 : /\b(?:barely audible|whisper\w*)\b/.test(t) ? -2 : /\b(?:low|soft\w*|quiet\w*|hush\w*|murmur\w*|small)\b/.test(t) ? -1 : 0;
  const pace = /\b(?:rushed|racing|erratic)\b/.test(t) ? 2 : /\b(?:fast|quick\w*|brisk\w*|rapid\w*|flowing|no gaps?|no pause)\b/.test(t) ? 1 : /\b(?:slow\w*|unhurried|measured|halting|drawn[- ]out|loosen\w*)\b/.test(t) ? -1 : 0;
  const pitch = /\b(?:ris(?:es|ing|e)|climb\w*|lift\w*|upward|jumps? up|higher)\b/.test(t) ? 'up' : /\b(?:fall\w*|drops?|dropping|sink\w*|downward|flat|level)\b/.test(t) ? 'down' : '';
  const attack = /\b(?:hard|sharp|clipped|biting|punch\w*|abrupt|cutting|crisp|snappy)\b/.test(t) ? 'hard' : /\b(?:soft|gentle|light)\b/.test(t) ? 'soft' : '';
  return { vol, pace, pitch, attack, key: `${vol}|${pace}|${pitch}|${attack}` };
}
/** Body-strain vocabulary: tics that stand in for emotion. One script-grounded detail per segment at most; never repeated across cuts. */
export const STRAIN_TERMS = {
  jaw: /\b(?:jaw|jawline)\b[^.;]{0,30}\b(?:clench\w*|clamp\w*|lock\w*|tighten\w*|tight|set|work\w*|twitch\w*|flex\w*|muscle\w*|jump\w*|grind\w*)\b|\b(?:clench\w*|clamp\w*|lock\w*|tighten\w*|grind\w*|set\w*)\s+(?:her|his|their|the)\s+jaw\b|\bjaw\s+(?:clench\w*|clamp\w*|lock\w*|tight\w*)/i,
  nostril: /\bnostrils?\b/i,
  lip: /\blips?\b[^.;]{0,24}\b(?:trembl\w*|quiver\w*|shak\w*|press\w*|tight\w*|purs\w*|compress\w*)\b|\b(?:trembl\w*|quiver\w*|press\w*|compress\w*)\w*\s+(?:her|his|their)?\s*lips?\b/i,
  breath: /\b(?:breath|breathing)\b[^.;]{0,16}\b(?:catches|caught|stops|stopped|held|hitches|hitching)\b|\b(?:holds?|held|catches|catching|stops?)\s+(?:her|his|their|a|the)?\s*breath\b|\bsharp (?:intake|inhale)\b/i,
  white: /\b(?:fingertips?|knuckles?|fingers?)\b[^.;]{0,24}\bwhite\b|\bwhite[- ]knuckl\w*/i,
  muscle: /\bmuscles?\b[^.;]{0,20}\b(?:jump\w*|tick\w*|twitch\w*|flex\w*|work\w*)\b|\btwitch\w*\b/i,
  swallow: /\bswallow\w*\b/i,
  tremor: /\b(?:trembl\w*|tremor\w*|quiver\w*|shak(?:es|ing|en)? (?:once|slightly|faintly))\b/i,
};
/**
 * omni-prompt/4 face addendum (references/performance-direction.md, "Faces"): the tics v3 already counts plus the ones v3's list let through (teeth, effortful breathing,
 * bulging eyes). Same rule as v3: one script-grounded detail per segment at most, never repeated across cuts. Frowns, narrowed eyes and glares are NOT tics: they are
 * expressions, valid whenever the scene causes them, and the gate never counts them.
 */
export const STRAIN_TERMS_V4 = {
  ...STRAIN_TERMS,
  teeth: /\bteeth\b[^.;]{0,24}\b(?:grit\w*|grind\w*|clench\w*|bar(?:e|es|ed|ing)|set|bit\w*)\b|\b(?:grit\w*|grind\w*|clench\w*|bar(?:e|es|ed|ing))\s+(?:her|his|their|the)\s+teeth\b|\bgrit(?:s|ted|ting)? (?:her|his|their)? ?teeth\b|\bteeth grinding\b|\b(?:snarl\w*|bared teeth)\b/i,
  breathing: /\b(?:ragged|heavy|laboured|labored|rapid|shallow|harsh|rough)\s+breath(?:s|ing)?\b|\bbreath(?:s|ing)?\s+(?:quicken\w*|race\w*|speed\w*|turns? ragged|comes? (?:fast|hard))\b|\b(?:pant\w*|hyperventilat\w*)\b/i,
  eyes: /\b(?:bulging|protruding) eyes?\b|\beyes? (?:bulg\w*|protrud\w*|pop\w*)\b|\bpopp\w+ (?:out|eyes)\b/i,
};
/** Wording that raises or lowers the strength of an expression ("the frown deepens", "the stare hardens", "eyes narrow further", "the smile fades"). Valid only when the entry names what happened. Holding the same expression is not matched. */
export const ESCALATION_RE = /\b(?:deepen\w*|harden\w*|sharpen\w*|intensif\w*|worsen\w*|(?:grows?|growing|turns?|turning) (?:harder|darker|colder|fiercer)|(?:narrow\w*|glar\w*|frown\w*|scowl\w*|stare[sd]?|glower\w*) (?:further|even|harder|more|deeper)|(?:even|ever) (?:harder|deeper|more)|more and more|eases|easing|relaxes|relaxing|fades|fading|softens|softening|slackens|slackening)\b/i;
/** An explicit change of expression inside one entry ("then …", "gives way to …"); three or more in one cut is a chain of unmotivated faces. */
export const FACE_TRANSITION_RE = /\b(?:then|turns? (?:in)?to|turning (?:in)?to|gives? way to|giving way to|shifts? (?:in)?to|melts? into|collapses? into|crumbles? into|curdles? into|breaks? into|slips? into)\b/gi;
/** Eyes cannot be wide and narrowed in one breath; the pair is only allowed across an explicit change. */
export const EYE_CLASH = [/\b(?:wide[- ]eyed|eyes? (?:\w+ )?wide|wide,? [a-z]+ eyes|widen\w*)\b/i, /\b(?:narrow\w*|squint\w*)\b/i];

/** A reaction that names something the audience can read on the face (an expression), not only a muscle. */
export const FACE_RE = /\b(?:frown\w*|scowl\w*|glar\w*|stare[sd]?|staring|glanc\w*|brows?|eyebrows?|eyes?|gaze|look(?:s|ed|ing)?|smirk\w*|smil\w*|half-smile|sneer\w*|curl\w*|lip curl|grimac\w*|expression|disbelie\w*|disgust\w*|contempt\w*|smug\w*|offend\w*|offence|irritat\w*|annoy\w*|indignan\w*|incredulous|wide-eyed|narrow\w*|wince\w*|flinch\w*|stung|satisf\w*|triumph\w*|innocen\w*|pleading|tears|glisten\w*|brim\w*|turns? (?:her|his|to|toward)|face)\b/i;
/** Readable-expression words of v4: v3's list plus bewilderment (a confused listener has a face too). */
export const FACE_RE_V4 = new RegExp(`${FACE_RE.source}|\\b(?:bewilder\\w*|confus\\w*|puzzl\\w*|blank\\w*|dazed|startled|hesitant)\\b`, 'i');

export const VISUAL_LINES = [
  'Modern Western live-action cinematic photorealism.',
  'Naturalistic lighting.',
  'Grounded cinematic color.',
  'Authentic skin, hair, fabric and environmental materials.',
  'No illustration.',
  'No animation.',
  'No CGI or game-render appearance.',
];

/** Fixed CONSTRAINTS block: three groups, in order. Dynamic rules (silent mouth, heard-only speakers, prop identity) are appended by the compiler. */
export const CONSTRAINT_GROUPS = [
  ['Character references are authoritative identity sources.', 'Maintain specified identities and clothing.', 'Maintain supplied location identity.'],
  [
    'Do not merge or swap characters.',
    'Do not redesign faces.',
    'Do not beautify or age-shift characters.',
    'Do not change hairstyle or clothing.',
    'Do not invent additional characters.',
    'Do not invent additional dialogue.',
    'Do not add subtitles, captions or on-screen text.',
    'Do not create new story beats during the final hold.',
  ],
];
export const PROP_IDENTITY_RULE = 'Maintain supplied prop identity.';

// omni-prompt/2: the blanket "no on-screen text" rule also forbade text that is part of the story (a phone screen, a sign, a document). v2 separates
// ADDED text (subtitles, captions, overlays: still forbidden) from text physically on an object in the scene (kept as the scene describes it).
export const SUBTITLE_RULE_LEGACY = 'Do not add subtitles, captions or on-screen text.';
export const SUBTITLE_RULES_V2 = ['Do not add subtitles, captions or overlaid text.', 'Text that is physically part of a prop, phone screen, sign or document in the scene may appear as the scene requires.'];
export const CONSTRAINT_GROUPS_V2 = [CONSTRAINT_GROUPS[0], CONSTRAINT_GROUPS[1].flatMap((l) => (l === SUBTITLE_RULE_LEGACY ? SUBTITLE_RULES_V2 : [l]))];
export const constraintGroups = (input) => (isV2(input) ? CONSTRAINT_GROUPS_V2 : CONSTRAINT_GROUPS);

/** A shot's lines may not carry what the compiler adds. */
export const REQUIRED_CONSTRAINTS = CONSTRAINT_GROUPS.flat();
export const requiredConstraints = (input) => (isLean(input) ? CONSTRAINT_LINES_LEAN : constraintGroups(input).flat());

/** Split a compiled prompt into [{ title, body }] in the order it was written. */
export function parseSections(prompt) {
  const text = String(prompt ?? '');
  const re = new RegExp(`(?:^|\\n\\n\\n)(${SECTIONS.join('|')})\\n\\n`, 'g');
  const hits = [...text.matchAll(re)];
  return hits.map((m, i) => ({ title: m[1], body: text.slice(m.index + m[0].length, i + 1 < hits.length ? hits[i + 1].index : text.length) }));
}

/**
 * A compiled dialogue line: `- @CHAR-X[, delivery]: "text"` for a character, `- The security guard[, delivery]: "text"` for a visible incidental role
 * (only on-screen speech is ever written). Returns the prefix and the verbatim text, or null.
 */
export function dialogueParts(line) {
  const l = String(line ?? '');
  if (!(l.startsWith('- @CHAR-') || /^- The [a-z]/.test(l)) || !l.endsWith('"')) return null;
  const k = l.indexOf(': "');
  return k < 0 ? null : { prefix: l.slice(0, k), text: l.slice(k + 3, -1) };
}

/** The prompt with every spoken word removed (dialogue lines keep their speaker prefix only). */
export const stripDialogue = (prompt) =>
  String(prompt ?? '')
    .split('\n')
    .map((l) => { const d = dialogueParts(l); return d ? `${d.prefix}:` : l; })
    .join('\n');

/* ---------------- pattern lists for the gates ---------------- */

// H3 protocol syntax must never reach an Omni prompt or plan.
export const H3_MARKERS = [
  [/<\s*Picture\s*\d/i, '<Picture k>'],
  [/\[\s*Shot\s*\d/i, '[Shot k]'],
  [/<\/?d>/i, '<d> dialogue block'],
  [/integrated_multimodal_description|overall_soundscape|non_diegetic_music/i, 'H3 field name'],
  [/aligns? with the\s+[\d.]+-second mark/i, 'H3 alignment line'],
  [/at\s+\d{1,2}:\d{2}\.\d{3}/i, 'H3 cut timestamp'],
  [/\bI2VA\b/i, 'H3 I2VA'],
];
export const H3_PLAN_KEYS = ['h3Prompt', 'h3', 'promptLang'];

// Text the author writes must not carry anything the compiler adds.
export const AUTHOR_FORBIDDEN = [
  [/\b\d+(?:\.\d+)?\s*(?:-|–|to)?\s*(?:\d+(?:\.\d+)?\s*)?(?:s|sec|secs|seconds?)\b|\b\d{1,2}:\d{2}\b/i, 'a timing (the TIMELINE ranges come from the cut seconds, not from plan text)'],
  [/\b(?:shot|cut|segment)\s*#?\d/i, 'a shot/cut number (the compiler numbers and times the cuts)'],
  [/@(?!(?:CHAR|LOC|PROP|KEYFRAME)-)/, 'an @ reference that is not a manifest tag (@CHAR-…, @LOC-…, @PROP-…)'],
  [/[{}<>]/, 'a protocol symbol { } < > (dialogue comes from the script; the compiler writes it)'],
  [/["“”]/, 'quoted speech (dialogue comes verbatim from the script, never from plan text)'],
];

// Words that make a performance read as dead. Allowed only when the claimed script beats say them.
export const STATIC_WORDS = [
  [/\bflat\b(?!\s+(?:on|against|across|to|onto|between)\b)(?<!\b(?:palm|palms|hand|hands)\s+flat)/i, 'flat'],
  [/\bstill\b/i, 'still'],
  [/\bunchanged\b/i, 'unchanged'],
  [/\bfrozen\b/i, 'frozen'],
  [/\bmotionless\b/i, 'motionless'],
  [/\b(?:does\s+not|doesn['’]t|do\s+not|don['’]t|without)\s+blink(?:ing)?\b/i, 'does not blink'],
];

// Staging that underplays a beat. Refused in the performance chain unless the script beats themselves use the phrase
// (an antagonist's calm must read as dominance / cruelty / contempt / control, a victim's hit must be visible).
export const UNDERPOWERED_PHRASES = [
  [/\b(?:small|thin|slight|faint|tiny|polite|soft)\s+smiles?\b/i, 'a small/thin smile as the whole beat'],
  [/\b(?:slight|small|brief|quick|passing)\s+(?:glance|look|nod)\b/i, 'a slight glance'],
  [/\bslight(?:ly)?\s+(?:brow|frown|furrow|raise|lift)\w*/i, 'a slight brow movement'],
  [/\bquiet(?:ly)?\s+(?:says?|speaks?|watch\w*|observes?|concern|reacts?)\b/i, '"quietly says/watches"'],
  [/\bcalm(?:ly)?\s+(?:watch\w*|observes?|looks?|regards?)\b/i, '"calmly watches"'],
  [/\balmost\s+(?:gentle|bored|kind|tender|soft|polite|amused)\b/i, '"almost gentle/bored"'],
  [/\bbarely\s+(?:react\w*|moves?|registers?|flinch\w*|blinks?)\b/i, '"barely reacts"'],
  [/\b(?:mild|slight|faint)\s+(?:unease|concern|surprise|discomfort|annoyance)\b/i, 'mild unease / concern'],
];

// omni-prompt/2 audio-consistency: plan text that implies a human voice coming out of a phone / speaker / line / off-screen source. Judged only against
// the declared voice units of the segment (see gates `audio-consistency`), never as a word ban.
// It needs the voice to come OUT OF / FROM / THROUGH / ON the device ("a voice spills out of the phone", "the voice on the line"); ambience such as
// "a roar of voices and a distant ringing phone" and a visible speaker holding a phone are not matched.
export const VOICE_IMPLIED_RE =
  /\bvoices?\b[^.;]{0,40}\b(?:out of|from|through|over|on|in|via)\s+(?:the\s+|a\s+|his\s+|her\s+|their\s+)?(?:[a-z-]+\s+){0,2}(?:phone|speaker|speakerphone|line|receiver|handset|call|intercom|radio)\b|\b(?:phone|speaker|speakerphone|receiver|handset|intercom|radio)(?:'s)?\s+(?:[a-z-]+\s+)?voices?\b|\bcaller(?:'s)?\s+voice\b|\bvoice of the caller\b|\b(?:speaks?|speaking|talks?|talking)\b[^.;]{0,30}\b(?:from|through|over)\s+(?:the\s+)?(?:phone|speaker|speakerphone|receiver|handset|intercom|radio)\b/i;
// Plan text that asks for ADDED text (the compiler forbids it): subtitles, captions, overlays. Text on a prop / screen / sign is not matched, and neither
// is a frame position such as "the phone in the lower third".
export const ADDED_TEXT_ASK_RE = /\b(?:subtitles?|captions?|lower[- ]thirds? (?:graphics?|text|titles?|captions?|banners?)|title cards?|text overlays?|overlaid text|burned[- ]in text)\b/i;

// A stage that only names an emotion instead of showing it.
export const EMOTION_WORDS =
  'angry|sad|upset|happy|shocked|surprised|nervous|scared|afraid|furious|devastated|anxious|worried|annoyed|hurt|confused|stunned|terrified|heartbroken|jealous|guilty|nervous|distressed|enraged';
export const BARE_EMOTION = new RegExp(
  `\\b(?:looks?|feels?|seems?|appears?|is|are|becomes?|gets?)\\s+(?:very\\s+|so\\s+|really\\s+|extremely\\s+|visibly\\s+)?(?:${EMOTION_WORDS})\\b|^\\s*(?:${EMOTION_WORDS})\\s*\\.?\\s*$`,
  'i',
);

// Generic identity descriptors. The reference image owns all of these; none may appear in the authored parts of a video prompt.
const COLOR = 'blonde?|brunette|redhead|auburn|ginger|grey|gray|silver|black|brown|dark|red|white|platinum|chestnut|raven|salt-and-pepper|blue|green|hazel|amber';
export const IDENTITY_PATTERNS = [
  [/\b\d{1,3}[- ]year[- ]old\b/i, 'age'],
  [/\b(?:in|into)\s+(?:her|his|their)\s+(?:early\s+|mid-?\s*|late\s+)?(?:teens|twenties|thirties|forties|fifties|sixties|seventies)\b/i, 'age'],
  [/\b(?:young|middle-aged|elderly|teenage|teenaged|youthful)\b/i, 'apparent age'],
  [new RegExp(`\\b(?:${COLOR})[- ](?:[\\w-]+[- ]){0,2}(?:hair|haired)\\b`, 'i'), 'hair colour'],
  [/\b(?:long|short|shoulder-length|cropped|curly|wavy|straight|bald|shaved)[- ](?:\w+[- ])?hair\b/i, 'hair style/length'],
  [new RegExp(`\\b(?:${COLOR})[- ](?:[\\w-]+[- ])?(?:eyes|eyed)\\b`, 'i'), 'eye colour'],
  [/\b(?:pale|fair|olive|tan|tanned|ebony|freckled|ruddy|sallow|light|dark|brown)[- ]?(?:skinned|skin|complexion)\b|\bcomplexion\b/i, 'skin'],
  [/\b(?:tall|short)\s+(?:man|woman|figure|person|girl|boy|lady|gentleman)\b|\b(?:petite|slender|stocky|burly|lanky|heavyset|statuesque|broad-shouldered)\b/i, 'height/build'],
  [/\b(?:high|prominent|sharp)\s+cheekbones\b|\b(?:strong|square|angular|chiseled|chiselled)\s+(?:jaw|jawline|features|face)\b|\b(?:round|oval)\s+face\b/i, 'facial structure'],
];

/** Rarely ambiguous identity words: if the profile has them and the prompt repeats them, it is a leak. */
export const IDENTITY_LEXICON = new Set(
  'auburn blonde blond brunette redhead hazel olive freckled petite slender stocky lanky curly wavy bespectacled bearded mustached goatee tattooed scarred'.split(' '),
);

/** Profile keys that are mapping data, not description. Everything else on a character is "description". */
export const PROFILE_SKIP_KEYS = new Set(['id', 'name', 'aliases', 'reference', 'ref', 'path', 'file', 'tag', 'outfits', 'look']); // `look`: the gender (and, for a minor, the age words) of the spec, carried for the declared references (declared.mjs); reference data, never identity text

/**
 * Outfit variants of one character (a first-class field of a character, never profile): `outfits` = [{ id: 'CHAR-<ID>-<CODE>', code, scenes: [scene ids], reference }].
 * A scene not listed in any variant wears the base outfit (the plain CHAR-<ID> reference). The reference ID of a character in a scene is that of its outfit;
 * the plan, the cast and every tag in plan text keep naming the character (CHAR-<ID>). A segment lives in ONE scene, so it always wears ONE outfit per person.
 */
export const OUTFIT_CODE = /^[A-Z0-9][A-Z0-9]*(?:-[A-Z0-9]+)*$/;
/**
 * Character fields that describe BEHAVIOUR (how a person presses, answers a counter, falls, breaks, returns). omni-prompt/3 keeps them on the character as `behavior`,
 * outside `profile`: the planner reads them to design intent / voice / face (references/performance-direction.md); the compiler never reads them and the
 * identity-leak gate does not scan them (they are not identity). A job whose characters carry none is byte-identical to before.
 */
export const BEHAVIOR_KEYS = new Set(['pressure', 'countered', 'falls', 'returns', 'breaksWhen', 'mask']);

/** Hold text may describe a held state, never an event. */
export const HOLD_EVENT =
  /\b(?:then|suddenly|begins?|starts?|turns?|walks?|says?|speaks?|enters?|exits?|pans?|pushes?|pulls?|cuts?\s+to|zooms?|reaches?|opens?|closes?|slams?|grabs?|whispers?|replies|answers?|looks?\s+(?:up|away|down))\b/i;
