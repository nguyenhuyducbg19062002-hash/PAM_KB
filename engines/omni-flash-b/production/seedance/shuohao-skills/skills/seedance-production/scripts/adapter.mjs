// Input adapter: finished screenplay + character/location/prop data + reference assets
// → one normalised omni-input.json. No outline, no novel schema, no model calls.
//
// The adapter only converts. It never invents a character, prop, location, beat or line:
// an unknown speaker or an unmatched slugline is an error, not a guess.

import { BEHAVIOR_KEYS, CHANNELS, DEFAULT_CHANNEL, DESCRIPTOR_RE, ID_PATTERN, KINDS, OUTFIT_CODE, PROFILE_SKIP_KEYS, PROMPT_BUILDERS, PROMPT_BUILDER_LEGACY, PROMPT_BUILDER_V4, PROMPT_MODES, VOICE_KINDS, segmentLengthIssues, VOICE_MODES, VOICE_TRAIT_RE, VOICE_TYPES, incidentalId, isAudibleChannel } from './protocol.mjs';

import { firstWordOf, mentionsPerson, presenceText } from './namematch.mjs';

export const INPUT_SCHEMA = 'omni-input/1';

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const slugUpper = (s) => String(s).toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const wordRe = (s) => new RegExp(`(?<![\\p{L}\\p{N}])${esc(s)}(?![\\p{L}\\p{N}])`, 'iu');

/* ---------------- entities ---------------- */

/**
 * @param kind 'character' | 'location' | 'prop'
 * @param list array of { id?, name, aliases?, reference?, ...anything else }
 * @param refs optional map id|name → reference path/id
 *
 * Everything on the record except the mapping keys is kept under `profile`. For characters that is
 * the data the identity-leak gate guards against; the compiler never reads it.
 */
export function normalizeEntities(kind, list, refs = {}, { nameMatching = false } = {}) {
  const out = [];
  const seen = new Set();
  for (const raw of list ?? []) {
    if (!raw || typeof raw !== 'object' || !String(raw.name ?? '').trim()) throw new Error(`${kind}: every entry needs a name`);
    const name = String(raw.name).trim();
    const id = String(raw.id ?? `${KINDS[kind].prefix}-${slugUpper(name)}`);
    if (!ID_PATTERN(kind).test(id)) throw new Error(`${kind} "${name}": id "${id}" must look like ${KINDS[kind].prefix}-SOMETHING (upper case, digits, hyphens)`);
    if (seen.has(id)) throw new Error(`duplicate id ${id}`);
    seen.add(id);
    const aliases = new Set((raw.aliases ?? []).map(String));
    if (kind === 'character' && /\s/.test(name)) { const first = nameMatching ? firstWordOf(name) : name.split(/\s+/)[0]; if (first) aliases.add(first); } // "Dana Reyes" also answers to "Dana"; pin source/name-matching.json: "Dr. Dana Reyes" too, not "Dr."
    const reference = raw.reference ?? raw.ref ?? refs[id] ?? refs[name] ?? null;
    const profile = {};
    const behavior = {};
    for (const [k, v] of Object.entries(raw)) {
      if (PROFILE_SKIP_KEYS.has(k)) continue;
      if (kind === 'character' && BEHAVIOR_KEYS.has(k)) behavior[k] = v; // how the character presses / answers / falls: planner material, never identity, never compiled
      else profile[k] = v;
    }
    const outfits = kind !== 'character' ? [] : (raw.outfits ?? []).map((o) => {
      const code = String(o?.code ?? '').trim().toUpperCase();
      if (!OUTFIT_CODE.test(code)) throw new Error(`character ${id}: outfit code "${o?.code}" must be letters / digits / hyphens (e.g. GALA)`);
      const oid = `${id}-${code}`;
      const oref = o.reference ?? refs[oid] ?? null;
      // `fromBeat: { <scene>: n }` — the variant starts at beat n of that scene (a look that begins in the middle of a scene)
      const fromBeat = o.fromBeat && typeof o.fromBeat === 'object' ? Object.fromEntries(Object.entries(o.fromBeat).map(([k, v]) => [String(k), v])) : null;
      return { id: oid, code, scenes: [...new Set((o.scenes ?? []).map(String))], ...(fromBeat ? { fromBeat } : {}), reference: oref ? String(oref) : null, ...(o.look && typeof o.look === 'object' ? { look: o.look } : {}) };
    });
    out.push({ id, name, aliases: [...aliases], reference: reference ? String(reference) : null, profile, ...(Object.keys(behavior).length ? { behavior } : {}), ...(kind === 'character' && raw.look && typeof raw.look === 'object' ? { look: raw.look } : {}), ...(outfits.length ? { outfits } : {}) });
  }
  return out;
}

const namesOf = (e) => [e.name, ...e.aliases];
const mentions = (text, e) => (e.proseNames ? mentionsPerson(e, text) : namesOf(e).some((n) => wordRe(n).test(text)));

/** Resolve a speaker cue ("DANA", "Dana Reyes") to a character id. */
function speakerId(cue, chars) {
  const c = String(cue).trim();
  const hit = chars.find((e) => namesOf(e).some((n) => n.toLowerCase() === c.toLowerCase()));
  if (!hit) throw new Error(`speaker "${cue}" is not in the character data — the adapter does not invent characters`);
  return hit.id;
}

/* ---------------- screenplay text (Fountain-lite) ---------------- */
/*
 *   Title: The Audit                      optional header lines
 *   INT. CORNER OFFICE - NIGHT            slugline → new scene
 *   Action paragraph.                     one paragraph = one action beat
 *   DANA                                  cue (upper case) …
 *   (quiet fury)                          … optional parenthetical → delivery
 *   Dialogue, may wrap lines.             one dialogue block = one line beat (joined with single spaces)
 *   DANA (V.O.)                           (V.O.) / (O.S.) → voice-over, off-screen speaker
 *   DANA (ON PHONE)                       (ON PHONE) / (SPEAKERPHONE) / (OFF-SCREEN) → diegetic audible-only line (`channel`): heard, not seen
 */

const SLUG = /^(?:INT\.?\/EXT\.?|EXT\.?\/INT\.?|I\/E\.?|INT\.?|EXT\.?)\s+/i;
const CUE = /^[A-Z][A-Z0-9 .'’\-]*(?:\s*\((?:V\.O\.|O\.S\.|O\.C\.|CONT'?D|ON PHONE|PHONE|SPEAKERPHONE|ON SPEAKERPHONE|OFF-SCREEN)\))*$/;
// cue extension → dialogue channel
const CUE_CHANNEL = [[/^(?:ON )?SPEAKERPHONE$/, 'speakerphone'], [/^(?:ON )?PHONE$/, 'on_phone'], [/^OFF-SCREEN$/, 'off_screen']];
const channelFromExt = (ext) => CUE_CHANNEL.find(([re]) => ext.some((x) => re.test(x.trim())))?.[1];
/** A beat's `channel` field, validated. Absent/'on_screen' → no field (keeps existing inputs byte-identical). */
export function channelField(raw, where = 'beat') {
  if (raw == null || raw === '' || raw === DEFAULT_CHANNEL) return {};
  if (!(raw in CHANNELS)) throw new Error(`${where}: channel "${raw}" is not one of ${Object.keys(CHANNELS).join('/')}`);
  return { channel: raw };
}

/** Problems of a beat's `audio` declaration (omni-prompt/2: how an unseen phone / off-screen voice is heard). [] when valid. */
export function audioProblems(a) {
  const bad = [];
  if (!VOICE_MODES.includes(a?.mode)) bad.push(`audio.mode "${a?.mode}" must be one of ${VOICE_MODES.join('/')}`);
  if (a?.mode === 'clear' || a?.mode === 'indistinct') {
    if (!VOICE_KINDS.includes(a?.voice)) bad.push(`audio.voice "${a?.voice}" must be one of ${VOICE_KINDS.join('/')} (taken from the story, never defaulted)`);
    if (!String(a?.basis ?? '').trim()) bad.push('audio.basis is empty: say where the story states who is speaking');
  }
  if (a?.trait != null && !VOICE_TRAIT_RE.test(a.trait)) bad.push(`audio.trait "${a.trait}" must be one or two lower-case words`);
  return bad;
}
/** A beat's `audio` field, validated. Absent → no field (keeps existing inputs byte-identical). */
export function audioField(raw, where = 'beat') {
  if (raw == null) return {};
  const bad = audioProblems(raw);
  if (bad.length) throw new Error(`${where}: ${bad.join('; ')}`);
  return { audio: { mode: raw.mode, ...(raw.voice ? { voice: raw.voice } : {}), ...(raw.trait ? { trait: raw.trait } : {}), ...(raw.basis ? { basis: String(raw.basis) } : {}) } };
}

export function parseScreenplay(text, chars, locs, props) {
  const lines = String(text).replace(/\r\n?/g, '\n').split('\n');
  let title = null;
  while (lines.length && /^\s*(?:title|author|draft)\s*:/i.test(lines[0])) {
    const m = lines.shift().match(/^\s*title\s*:\s*(.*)$/i);
    if (m) title = m[1].trim();
  }
  const blocks = lines.join('\n').split(/\n\s*\n/).map((b) => b.split('\n').map((l) => l.trim()).filter(Boolean)).filter((b) => b.length);

  const scenes = [];
  let scene = null;
  const push = (beat) => scene.beats.push({ n: scene.beats.length + 1, ...beat });

  for (const block of blocks) {
    const head = block[0];
    if (SLUG.test(head)) {
      const heading = head.replace(/^\./, '').trim();
      const time = (heading.split(/\s+-\s+/).slice(1).pop() ?? '').trim();
      const hay = heading.toLowerCase();
      const found = locs
        .flatMap((l) => namesOf(l).map((n) => ({ l, n })))
        .filter(({ n }) => hay.includes(n.toLowerCase()))
        .sort((a, b) => b.n.length - a.n.length)[0];
      if (!found) throw new Error(`slugline "${heading}" matches no location in the location data — the adapter does not invent locations`);
      scene = { id: `SC-${scenes.length + 1}`, index: scenes.length + 1, heading, location: found.l.id, time, characters: [], props: [], beats: [] };
      scenes.push(scene);
      if (block.length > 1) push({ kind: 'action', text: block.slice(1).join(' ') });
      continue;
    }
    if (/^[A-Z ]+TO:$/.test(head) || /^(?:FADE (?:IN|OUT)|THE END)\.?:?$/.test(head)) continue; // transitions carry no beat
    if (!scene) throw new Error(`content before the first slugline: "${head.slice(0, 40)}"`);

    if (block.length >= 2 && CUE.test(head)) {
      const ext = [...head.matchAll(/\(([^)]+)\)/g)].map((m) => m[1]);
      const cue = head.replace(/\s*\([^)]*\)/g, '').trim();
      const speaker = speakerId(cue, chars);
      const delivery = [];
      const spoken = [];
      for (const l of block.slice(1)) {
        if (/^\(.*\)$/.test(l)) delivery.push(l.slice(1, -1).trim());
        else spoken.push(l);
      }
      const dText = spoken.join(' ').replace(/\s+/g, ' ').trim();
      if (!dText) throw new Error(`cue ${head} has no dialogue`);
      push({
        kind: 'line',
        speaker,
        text: dText,
        delivery: delivery.join(', '),
        voiceover: ext.some((x) => /V\.O\.|O\.S\.|O\.C\./.test(x)),
        ...channelField(channelFromExt(ext)),
      });
      continue;
    }
    push({ kind: 'action', text: block.join(' ').replace(/\s+/g, ' ').trim() });
  }
  if (!scenes.length) throw new Error('no scenes found — a screenplay needs at least one slugline (INT./EXT. …)');
  return { title, scenes: scenes.map((s) => finishScene(s, chars, props)) };
}

/** Scene cast and prop list are derived from what the beats actually say, in order of first appearance. */
function finishScene(scene, chars, props) {
  const chIds = [];
  const prIds = [];
  const incidentals = [];
  const note = (arr, id) => arr.includes(id) || arr.push(id);
  for (const b of scene.beats) {
    // a visible incidental role (no character entry, no CHAR reference) is listed by function, in order of first appearance
    if (b.kind === 'line' && b.incidental && b.visible && !incidentals.some((r) => r.id === b.role)) incidentals.push({ id: b.role, label: b.speakerLabel, descriptor: b.descriptor });
    if (b.speaker && (b.kind === 'line' || b.kind === 'voice')) note(chIds, b.speaker); // an incidental speaker has no character entry
    if (b.kind === 'voice') continue; // internal voice / narration text does not decide who or what is in the scene
    // pin source/mention-cast.json (namematch.presenceText): a person named only inside dialogue or only as the owner of a relative ("Elena's mother's necklace") is talked about, not in the room
    const castText = chars.some((c) => c.mentionCast) ? (b.kind === 'line' ? '' : presenceText(b.text)) : b.text;
    for (const c of chars) if (mentions(castText, c)) note(chIds, c.id);
    for (const p of props) if (mentions(b.text, p)) note(prIds, p.id);
  }
  return { ...scene, characters: chIds, props: prIds, incidentals };
}

/* ---------------- structured script (JSON) ---------------- */
/*
 * { title?, scenes: [ { id?, location: <id|name>, time?, heading?, characters?, props?,
 *     beats|flow: [ {action} | {speaker, line, delivery?, voiceover?, channel?} | {voice: 'internal_voice'|'narration', speaker?, line} | {kind, text, ...} ] } ] }
 * A `voice` beat (internal voice / narration) is planned, timed and covered like any beat, but its text never reaches a video prompt.
 * Any spoken / voice beat may carry `split: { source, part, of }` when it is one phrase-bounded part of a longer source beat.
 * An incidental speaker (a role that is only heard and has no character entry, e.g. a reporter shouting in a crowd) is
 * { incidental: true, speakerLabel, line, channel? }: never visible, no reference, always routed to the external audio overlay.
 * A VISIBLE incidental character (the source shows a short generic role: a security guard, an auditor; no recurring identity, no CHAR reference) is
 * { incidental: true, visible: true, speakerLabel, descriptor: 'the security guard', line, delivery? }: its line is on-screen dialogue in the Omni
 * prompt (never in the overlay) and the plan lists the role in `cut.incidentals`.
 * `flow` with {action} / {speaker, line, delivery} is the same beat shape novel-script uses, so an
 * upstream script.json scene drops in without conversion.
 */

function normalizeStructured(script, chars, locs, props) {
  const scenes = (script.scenes ?? []).map((s, i) => {
    const loc = locs.find((l) => l.id === s.location || namesOf(l).some((n) => n.toLowerCase() === String(s.location ?? '').toLowerCase()));
    if (!loc) throw new Error(`scene ${i + 1}: location "${s.location}" is not in the location data`);
    const beats = (s.beats ?? s.flow ?? []).map((b, j) => {
      const withIds = chars.map((c) => ({ ...c, aliases: [...c.aliases, c.id] }));
      const splitField = b.split ? { split: { source: b.split.source, part: b.split.part, of: b.split.of } } : {};
      if (b.kind === 'voice' || typeof b.voice === 'string') {
        const voice = b.voice ?? b.voiceType;
        if (!(voice in VOICE_TYPES)) throw new Error(`scene ${i + 1} beat ${j + 1}: voice "${voice}" is not one of ${Object.keys(VOICE_TYPES).join('/')}`);
        return { n: j + 1, kind: 'voice', voice, speaker: b.speaker ? speakerId(b.speaker, withIds) : null, text: String(b.line ?? b.text), ...splitField };
      }
      const isLine = b.kind === 'line' || typeof b.line === 'string' || (b.speaker && b.text);
      if (isLine && b.incidental === true && b.visible === true) {
        if (!String(b.speakerLabel ?? '').trim()) throw new Error(`scene ${i + 1} beat ${j + 1}: a visible incidental character needs a speakerLabel`);
        if (!DESCRIPTOR_RE.test(String(b.descriptor ?? ''))) throw new Error(`scene ${i + 1} beat ${j + 1}: a visible incidental character needs a functional descriptor such as "the security guard" (got "${b.descriptor}")`);
        if (b.channel != null && b.channel !== DEFAULT_CHANNEL) throw new Error(`scene ${i + 1} beat ${j + 1}: a visible incidental character is on screen, not on a phone / off-screen channel`);
        return { n: j + 1, kind: 'line', speaker: null, speakerLabel: String(b.speakerLabel), incidental: true, visible: true, role: incidentalId(b.speakerLabel), descriptor: String(b.descriptor), text: String(b.line ?? b.text), delivery: String(b.delivery ?? ''), voiceover: false, ...splitField };
      }
      if (isLine && (b.incidental === true || (!b.speaker && b.speakerLabel))) {
        return { n: j + 1, kind: 'line', speaker: null, speakerLabel: String(b.speakerLabel ?? ''), incidental: true, text: String(b.line ?? b.text), delivery: String(b.delivery ?? ''), voiceover: false, ...channelField(b.channel ?? 'off_screen', `scene ${i + 1} beat ${j + 1}`), ...audioField(b.audio, `scene ${i + 1} beat ${j + 1}`), ...splitField };
      }
      if (isLine) {
        return { n: j + 1, kind: 'line', speaker: speakerId(b.speaker, withIds), text: String(b.line ?? b.text), delivery: String(b.delivery ?? ''), voiceover: Boolean(b.voiceover), ...channelField(b.channel, `scene ${i + 1} beat ${j + 1}`), ...audioField(b.audio, `scene ${i + 1} beat ${j + 1}`), ...splitField };
      }
      const text = b.action ?? b.text;
      if (typeof text !== 'string' || !text.trim()) throw new Error(`scene ${i + 1} beat ${j + 1}: neither an action nor a line`);
      return { n: j + 1, kind: 'action', text, ...(Number.isFinite(b.seconds) ? { seconds: b.seconds } : {}) };
    });
    return finishScene({ id: s.id ?? `SC-${i + 1}`, index: i + 1, heading: s.heading ?? loc.name, location: loc.id, time: s.time ?? '', characters: [], props: [], beats }, chars, props);
  });
  if (!scenes.length) throw new Error('script has no scenes');
  return { title: script.title ?? null, scenes };
}

/* ---------------- the adapter ---------------- */

/**
 * @param src { script: string(screenplay text) | object(structured), characters, locations, props?,
 *              references?: {id|name: path}, title?, episode?, promptBuilder? }
 * `promptBuilder` is an explicit opt-in for a NEW script (omni-prompt/2). Omitted → the field is not written and the input stays legacy (omni-prompt/1).
 */
export function adaptInput(src) {
  if (src.promptBuilder != null && !PROMPT_BUILDERS.includes(src.promptBuilder)) throw new Error(`promptBuilder "${src.promptBuilder}" must be one of ${PROMPT_BUILDERS.join('/')}`);
  if (src.positionLock != null && ![0, 1].includes(Number(src.positionLock))) throw new Error(`positionLock "${src.positionLock}" must be 0 or 1`);
  if (src.speechFusion != null && ![0, 1].includes(Number(src.speechFusion))) throw new Error(`speechFusion "${src.speechFusion}" must be 0 or 1`);
  if (src.frameCast != null && ![0, 1].includes(Number(src.frameCast))) throw new Error(`frameCast "${src.frameCast}" must be 0 or 1`);
  if (src.nameMatching != null && ![0, 1].includes(Number(src.nameMatching))) throw new Error(`nameMatching "${src.nameMatching}" must be 0 or 1`);
  if (src.mentionCast != null && ![0, 1].includes(Number(src.mentionCast))) throw new Error(`mentionCast "${src.mentionCast}" must be 0 or 1`);
  if (src.declaredReferences != null && ![0, 1].includes(Number(src.declaredReferences))) throw new Error(`declaredReferences "${src.declaredReferences}" must be 0 or 1`);
  if (src.promptMode != null && !PROMPT_MODES.includes(src.promptMode)) throw new Error(`promptMode "${src.promptMode}" must be one of ${PROMPT_MODES.join('/')}`);
  if ((src.promptMode === 'compact' || src.promptMode === 'lean') && src.promptBuilder !== PROMPT_BUILDER_V4) throw new Error(`promptMode ${src.promptMode} needs promptBuilder ${PROMPT_BUILDER_V4} (got ${src.promptBuilder ?? 'none'})`);
  const refs = src.references ?? {};
  const nameMatching = Number(src.nameMatching) >= 1; // pin (namematch.mjs): a common word of a person's name ("Stage" of Stage Staff) is not that person when the prose writes it in lower case
  const characters = normalizeEntities('character', src.characters, refs, { nameMatching });
  const locations = normalizeEntities('location', src.locations, refs);
  const props = normalizeEntities('prop', src.props ?? [], refs);
  if (!characters.length) throw new Error('no characters supplied');
  if (!locations.length) throw new Error('no locations supplied');
  const mentionCast = Number(src.mentionCast) >= 1; // pin (namematch.presenceText): dialogue and kin possessives do not put a person in the scene cast
  const castChars = nameMatching || mentionCast ? characters.map((c) => ({ ...c, ...(nameMatching ? { proseNames: true } : {}), ...(mentionCast ? { mentionCast: true } : {}) })) : characters; // only for working out who a beat names; input.characters stays clean
  const parsed = typeof src.script === 'string' ? parseScreenplay(src.script, castChars, locations, props) : normalizeStructured(src.script ?? {}, castChars, locations, props);
  return {
    schema: INPUT_SCHEMA,
    title: src.title ?? parsed.title ?? 'Untitled',
    episode: Number.isInteger(src.episode) ? src.episode : 1,
    ...(src.promptBuilder && src.promptBuilder !== PROMPT_BUILDER_LEGACY ? { promptBuilder: src.promptBuilder } : {}),
    ...(Number(src.contentTreatment) >= 1 ? { contentTreatment: 1 } : {}), // opt-in, like promptBuilder: an input written without it compiles exactly as before
    ...(Number(src.positionLock) >= 1 ? { positionLock: 1 } : {}), // opt-in (continuity.mjs): an input written without it compiles exactly as before
    ...(Number(src.speechFusion) >= 1 ? { speechFusion: 1 } : {}), // pin (planner.fusesWithLine): an action that names the speaker is planned together with the line right after it. An input written without it keeps the skeleton it was built with
    ...(Number(src.declaredReferences) >= 1 ? { declaredReferences: 1 } : {}), // pin (declared.mjs): the delivered prompt declares every reference once (ID = name) and calls it by name; an input written without it is delivered as before
    ...(mentionCast ? { mentionCast: 1 } : {}), // pin (namematch.presenceText); an input written without it casts its scenes as before
    ...(nameMatching ? { nameMatching: 1 } : {}), // pin (namematch.mjs); an input written without it is matched and gated as before
    ...(Number(src.frameCast) >= 1 ? { frameCast: 1 } : {}), // pin (gates.frameCastIssues): everyone who is in a cut's frame is listed and named in that cut. An input written without it is gated as before
    ...(src.promptMode === 'compact' || src.promptMode === 'lean' ? { promptMode: src.promptMode } : {}), // pin (protocol.isCompact / isLean, omni-prompt/4 only): compact omits what the prompt already says elsewhere, lean also shortens the fixed rule blocks. An input written without it compiles exactly as before ('full')
    characters,
    locations,
    props,
    scenes: parsed.scenes,
  };
}

/** Structural check of an already-built input (used by the input-integrity gate). */
export function checkInput(input) {
  const bad = [];
  if (input?.schema !== INPUT_SCHEMA) bad.push(`schema must be ${INPUT_SCHEMA}`);
  if (input?.contentTreatment != null && ![0, 1].includes(input.contentTreatment)) bad.push(`contentTreatment must be 0 or 1 (got ${input.contentTreatment})`);
  if (input?.positionLock != null && ![0, 1].includes(input.positionLock)) bad.push(`positionLock must be 0 or 1 (got ${input.positionLock})`);
  if (input?.speechFusion != null && ![0, 1].includes(input.speechFusion)) bad.push(`speechFusion must be 0 or 1 (got ${input.speechFusion})`);
  if (input?.frameCast != null && ![0, 1].includes(input.frameCast)) bad.push(`frameCast must be 0 or 1 (got ${input.frameCast})`);
  if (input?.nameMatching != null && ![0, 1].includes(input.nameMatching)) bad.push(`nameMatching must be 0 or 1 (got ${input.nameMatching})`);
  if (input?.mentionCast != null && ![0, 1].includes(input.mentionCast)) bad.push(`mentionCast must be 0 or 1 (got ${input.mentionCast})`);
  if (input?.declaredReferences != null && ![0, 1].includes(input.declaredReferences)) bad.push(`declaredReferences must be 0 or 1 (got ${input.declaredReferences})`);
  if (input?.promptMode != null && input.promptMode !== 'compact' && input.promptMode !== 'lean') bad.push(`promptMode must be absent (full), "compact" or "lean" (got ${input.promptMode})`);
  if ((input?.promptMode === 'compact' || input?.promptMode === 'lean') && input?.promptBuilder !== PROMPT_BUILDER_V4) bad.push(`promptMode ${input.promptMode} needs promptBuilder ${PROMPT_BUILDER_V4} (got ${input?.promptBuilder ?? 'none'})`);
  if (input?.promptBuilder != null && !PROMPT_BUILDERS.includes(input.promptBuilder)) bad.push(`promptBuilder "${input.promptBuilder}" must be one of ${PROMPT_BUILDERS.join('/')}`);
  if (input?.segmentLength != null) {
    for (const m of segmentLengthIssues(input.segmentLength)) bad.push(`segmentLength: ${m}`);
    if (input.promptBuilder !== PROMPT_BUILDER_V4) bad.push(`segmentLength needs promptBuilder ${PROMPT_BUILDER_V4} (got ${input.promptBuilder ?? 'none'})`);
  }
  const lookBad = (where, look) => {
    if (look == null) return;
    if (typeof look !== 'object') { bad.push(`${where}: look must be an object`); return; }
    if (look.marks != null && look.marks !== 'none' && !Array.isArray(look.marks)) bad.push(`${where}: look.marks must be an array or "none"`);
    for (const [i, m] of (Array.isArray(look.marks) ? look.marks : []).entries()) if (!String(m?.kind ?? '').trim() || !String(m?.area ?? '').trim()) bad.push(`${where}: look.marks[${i}] needs a kind and an area`);
    for (const f of ['anchor', 'hair', 'outfit']) if (look[f] != null && typeof look[f] !== 'string') bad.push(`${where}: look.${f} must be text`);
  };
  for (const c of input?.characters ?? []) { lookBad(c.id, c.look); for (const o of c.outfits ?? []) lookBad(o.id, o.look); }
  const ids = new Set();
  for (const kind of ['character', 'location', 'prop']) {
    for (const e of input?.[`${kind}s`] ?? []) {
      if (!ID_PATTERN(kind).test(e?.id ?? '')) bad.push(`${kind} id "${e?.id}" malformed`);
      if (ids.has(e?.id)) bad.push(`duplicate id ${e?.id}`);
      ids.add(e?.id);
    }
  }
  const sceneIds = new Set((input?.scenes ?? []).map((s) => s.id));
  for (const c of input?.characters ?? []) {
    const taken = new Map();
    for (const o of c.outfits ?? []) {
      if (o.id !== `${c.id}-${o.code}`) bad.push(`${c.id}: outfit id "${o.id}" must be ${c.id}-<CODE>`);
      if (!OUTFIT_CODE.test(String(o.code ?? ''))) bad.push(`${o.id}: malformed outfit code`);
      if (!o.scenes?.length) bad.push(`${o.id}: an outfit variant needs the scenes that use it (a scene not listed wears the base outfit)`);
      for (const sc of o.scenes ?? []) {
        if (!sceneIds.has(sc)) bad.push(`${o.id}: scene "${sc}" is not in the script`);
        if (taken.has(sc)) bad.push(`${c.id}: scene ${sc} is assigned to both ${taken.get(sc)} and ${o.id}`);
        taken.set(sc, o.id);
      }
      for (const [sc, n] of Object.entries(o.fromBeat ?? {})) {
        const scene = (input?.scenes ?? []).find((x) => x.id === sc);
        if (!o.scenes?.includes(sc)) bad.push(`${o.id}: fromBeat names scene "${sc}", which the variant does not cover`);
        else if (!Number.isInteger(n) || n < 2 || n > (scene?.beats?.length ?? 0)) bad.push(`${o.id}: fromBeat ${n} in ${sc} must be a beat from 2 to ${scene?.beats?.length} (beat 1 is the whole scene: list the scene without fromBeat)`);
        else if (o.scenes[0] !== sc) bad.push(`${o.id}: fromBeat may only start the variant inside its FIRST scene (${o.scenes[0]}), not in ${sc}`);
      }
      if (ids.has(o.id)) bad.push(`outfit id ${o.id} collides with another reference id`);
      ids.add(o.id);
    }
  }
  if (!Array.isArray(input?.scenes) || !input.scenes.length) bad.push('no scenes');
  const locIds = new Set((input?.locations ?? []).map((l) => l.id));
  const chIds = new Set((input?.characters ?? []).map((c) => c.id));
  const prIds = new Set((input?.props ?? []).map((p) => p.id));
  for (const s of input?.scenes ?? []) {
    if (!locIds.has(s.location)) bad.push(`${s.id}: unknown location ${s.location}`);
    if (!s.beats?.length) bad.push(`${s.id}: no beats`);
    s.beats?.forEach((b, i) => {
      if (b.n !== i + 1) bad.push(`${s.id}: beat numbers must run 1..n (got ${b.n} at position ${i + 1})`);
      if (!String(b.text ?? '').trim()) bad.push(`${s.id}#${b.n}: empty beat`);
      if (b.kind === 'line' && b.incidental && b.visible) {
        // a visible incidental character: no character id, no reference, no channel; described by function; its line is on-screen dialogue
        if (b.speaker != null || !String(b.speakerLabel ?? '').trim()) bad.push(`${s.id}#${b.n}: a visible incidental character has a speakerLabel and no character id`);
        if (!DESCRIPTOR_RE.test(String(b.descriptor ?? ''))) bad.push(`${s.id}#${b.n}: a visible incidental character needs a functional descriptor such as "the security guard"`);
        if (b.role !== incidentalId(b.speakerLabel ?? '')) bad.push(`${s.id}#${b.n}: a visible incidental character's role id must be ${incidentalId(b.speakerLabel ?? '')}`);
        if (b.channel != null || b.voiceover) bad.push(`${s.id}#${b.n}: a visible incidental character is on screen (no channel, not a voice-over)`);
        if (!(s.incidentals ?? []).some((r) => r.id === b.role)) bad.push(`${s.id}#${b.n}: scene does not list the incidental role ${b.role}`);
      } else if (b.kind === 'line' && b.incidental) {
        if (b.speaker != null || !String(b.speakerLabel ?? '').trim()) bad.push(`${s.id}#${b.n}: an incidental speaker has a speakerLabel and no character id`);
        if (!isAudibleChannel(b.channel)) bad.push(`${s.id}#${b.n}: an incidental speaker is heard only (channel off_screen / on_phone / speakerphone), got ${b.channel ?? 'on_screen'}`);
        if (b.voiceover) bad.push(`${s.id}#${b.n}: an incidental speaker line is not a voice-over`);
      } else if (b.kind === 'line' && !chIds.has(b.speaker)) bad.push(`${s.id}#${b.n}: unknown speaker ${b.speaker}`);
      if (b.kind === 'voice') {
        if (!(b.voice in VOICE_TYPES)) bad.push(`${s.id}#${b.n}: voice "${b.voice}" is not one of ${Object.keys(VOICE_TYPES).join('/')}`);
        if (b.voice === 'internal_voice' && !chIds.has(b.speaker)) bad.push(`${s.id}#${b.n}: internal voice needs a known speaker (got ${b.speaker})`);
        if (b.speaker != null && !chIds.has(b.speaker)) bad.push(`${s.id}#${b.n}: unknown voice speaker ${b.speaker}`);
        if (b.channel != null || b.voiceover) bad.push(`${s.id}#${b.n}: a voice beat has no channel and is not a voice-over line`);
      }
      if (b.kind !== 'line' && b.kind !== 'voice' && b.kind !== 'action') bad.push(`${s.id}#${b.n}: unknown beat kind "${b.kind}"`);
      if (b.channel != null && !(b.channel in CHANNELS)) bad.push(`${s.id}#${b.n}: channel "${b.channel}" is not one of ${Object.keys(CHANNELS).join('/')}`);
      if (b.channel != null && b.kind !== 'line') bad.push(`${s.id}#${b.n}: only a spoken line has a channel`);
      if (isAudibleChannel(b.channel) && b.voiceover) bad.push(`${s.id}#${b.n}: a line is either voice-over or diegetic audible-only (${b.channel}), not both`);
      if (b.audio != null) {
        // how an unseen phone / off-screen voice is heard (omni-prompt/2): only on a diegetic audible-only spoken line
        if (b.kind !== 'line' || !isAudibleChannel(b.channel) || b.voiceover || (b.incidental && b.visible)) bad.push(`${s.id}#${b.n}: audio applies only to a phone / speakerphone / off-screen spoken line`);
        for (const m of audioProblems(b.audio)) bad.push(`${s.id}#${b.n}: ${m}`);
      }
    });
    // split parts: consecutive, numbered 1..of, one kind / speaker / channel, one source beat
    for (let i = 0; i < s.beats.length; i += 1) {
      const b = s.beats[i];
      if (!b.split) continue;
      const { source, part, of } = b.split;
      if (b.kind !== 'line' && b.kind !== 'voice') bad.push(`${s.id}#${b.n}: only a spoken or voice beat can be a split part`);
      if (!(Number.isInteger(source) && Number.isInteger(part) && Number.isInteger(of) && of >= 2 && part >= 1 && part <= of)) { bad.push(`${s.id}#${b.n}: malformed split ${JSON.stringify(b.split)}`); continue; }
      const prev = s.beats[i - 1];
      if (part === 1) { if (prev?.split?.source === source && prev.split.part !== prev.split.of) bad.push(`${s.id}#${b.n}: split of source beat ${source} restarts before the previous run finished`); }
      else if (!(prev?.split && prev.split.source === source && prev.split.part === part - 1 && prev.split.of === of && prev.kind === b.kind && prev.speaker === b.speaker && (prev.role ?? null) === (b.role ?? null) && (prev.channel ?? null) === (b.channel ?? null) && prev.voice === b.voice)) bad.push(`${s.id}#${b.n}: split part ${part}/${of} of source beat ${source} does not continue the beat before it`);
      const next = s.beats[i + 1];
      if (part < of && !(next?.split && next.split.source === source && next.split.part === part + 1)) bad.push(`${s.id}#${b.n}: split part ${part}/${of} of source beat ${source} is not followed by part ${part + 1}`);
    }
    // source-supported wardrobe states (source/wardrobe-states.json): only for a character of the scene's cast, one state per character, plain wording
    const stated = new Set();
    for (const w of s.wardrobe ?? []) {
      if (!chIds.has(w?.who)) bad.push(`${s.id}: wardrobe state for unknown character ${w?.who}`);
      else if (!(s.characters ?? []).includes(w.who)) bad.push(`${s.id}: wardrobe state for ${w.who}, who is not in the scene cast`);
      if (stated.has(w?.who)) bad.push(`${s.id}: two wardrobe states for ${w?.who}`);
      stated.add(w?.who);
      if (!String(w?.state ?? '').trim() || /["“”{}<>@]/.test(String(w.state))) bad.push(`${s.id}: wardrobe state of ${w?.who} must be plain wording (no quotes, braces or @ tags)`);
    }
    for (const c of s.characters ?? []) if (!chIds.has(c)) bad.push(`${s.id}: unknown character ${c}`);
    for (const p of s.props ?? []) if (!prIds.has(p)) bad.push(`${s.id}: unknown prop ${p}`);
  }
  return bad;
}
