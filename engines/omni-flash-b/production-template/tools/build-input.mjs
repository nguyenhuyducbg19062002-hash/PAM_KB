#!/usr/bin/env node
// Stage 3 — SCRIPT BEATS + SEGMENT / CUT PLANNING (mechanical skeleton).
// source/normalized-input.json + extracted locations/props  →  the Omni adapter + seed.
//   planning/beats.json         every scene of the script with its beats and eligibility
//   planning/omni-input.json    adapter output (omni-input/1) for every eligible scene
//   planning/all-segments.json  planner.seedPlan() skeleton over every eligible scene (no creative fields)
//
// Omni Flash segmentation: consecutive source beats of one scene are PACKED into one video segment while the natural content is ≤ 9s, plus a
// ~1s natural end hold (≤ 10s generated). 9s is a ceiling, not a target; unrelated beats are never stuffed together (a pack never crosses a
// scene, a jump in time or place, or the hard 7-reference-image limit — see planner.seedPlan).
// A spoken line or an internal-voice / narration beat that needs more than 9s is divided into phrase-bounded parts BEFORE it reaches the
// adapter (see splitter.mjs): each part is a beat of its own, joins back to the source text exactly, and is covered once.
// verifyExpansion() re-checks that against the source; auditSegmentation() re-checks that every source beat is covered exactly once, in order,
// by the final segments, and reports the packing numbers.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CHARACTER_SPEC } from './spec-characters.mjs';
import { LOCATIONS as LOCATION_SPEC } from './spec-locations.mjs';
import { outfitsOfSpec } from './outfits.mjs';
import { sceneNotesSummary, writeSceneNotesReport } from './scene-notes.mjs';
import { loadSceneStaging, sceneDirectionInput, stagingSummary, writePositionLockReport } from './scene-staging.mjs';
import { DRESSING, OUTDOOR, spatialModelOn } from './space.mjs';

/** spatial model (tools/space.mjs, pin source/spatial-model.json): the space of every location that has one, or null when the pin is off */
export function spatialSpaces(trial = TRIAL) {
  if (!spatialModelOn(trial)) return null;
  // each space carries (under a symbol: never serialised) the words of its location image that show objects, so a scene object drawn there too is caught
  return Object.fromEntries(LOCATION_SPEC.filter((l) => l.space).map((l) => [l.id, Object.assign({ ...l.space }, { [DRESSING]: [l.decor, l.use?.traces].filter(Boolean), [OUTDOOR]: String(l.intExt ?? '').toUpperCase().startsWith('EXT') })]));
}

const TOOLS = dirname(fileURLToPath(import.meta.url));
const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(TOOLS, '..');
export const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

/** source/dialogue-channels.json → Map("sceneKey#beat" → channel). Every entry must be backed by a verbatim quote of the source beats that put the speaker on a phone / speakerphone / off-screen. */
/**
 * Time-of-day pin version 2 (THE SECOND FACE, 2026-12-09): a scene whose heading time names no hour (CONTINUOUS, MOMENTS LATER, TEN MINUTES EARLIER)
 * carries the hour of the scene before it in story order, as scene.hour; a jump of days / weeks / years ("ONE YEAR LATER") does not inherit.
 */
const HOUR_WORD = /NIGHT|MIDNIGHT|DAWN|SUNRISE|DAYBREAK|DUSK|SUNSET|TWILIGHT|EVENING|MORNING|AFTERNOON|NOON|\bDAY\b|DAYTIME/i;
export function inheritSceneHours(scenes) {
  let prev = '';
  for (const s of scenes ?? []) {
    const t = String(s?.time ?? '').trim();
    if (HOUR_WORD.test(t)) prev = t;
    else if (prev && /CONTINUOUS|LATER|EARLIER|SAME|^$/i.test(t) && !/\b(?:DAYS?|WEEKS?|MONTHS?|YEARS?)\b/i.test(t)) s.hour = prev;
    else prev = '';
  }
  return scenes;
}

export function loadDialogueChannels(scenes, file = join(TRIAL, 'source', 'dialogue-channels.json')) {
  const channels = new Map();
  if (!existsSync(file)) return channels;
  const bySceneKey = new Map(scenes.map((s) => [s.key, s]));
  for (const e of readJson(file).lines) {
    const tag = `dialogue-channels: ${e.scene} beat ${e.beat}`;
    const scene = bySceneKey.get(e.scene);
    const beat = scene?.beats[e.beat - 1];
    if (!beat || beat.kind !== 'line') throw new Error(`${tag} is not a spoken line of the source`);
    if (beat.speaker !== e.speaker) throw new Error(`${tag}: speaker is ${beat.speaker}, not ${e.speaker}`);
    if (!['off_screen', 'on_phone', 'speakerphone'].includes(e.channel)) throw new Error(`${tag}: channel "${e.channel}" must be off_screen / on_phone / speakerphone`);
    if (beat.voiceover) throw new Error(`${tag}: a voice-over line is not a diegetic audible-only line`);
    if (!e.evidence?.length) throw new Error(`${tag}: no source evidence`);
    for (const ev of e.evidence) if (!scene.beats[ev.beat - 1]?.text.includes(ev.quote)) throw new Error(`${tag}: evidence beat ${ev.beat} does not contain "${ev.quote}"`);
    if (beat.channel && beat.channel !== e.channel) throw new Error(`${tag}: the script cue says ${beat.channel}, the curated file says ${e.channel}`);
    channels.set(`${e.scene}#${e.beat}`, e.channel);
  }
  return channels;
}

/**
 * source/wardrobe-states.json → scene.wardrobe = [{ id, who, state }] for the scenes of each state's span in which the character appears.
 * A reference image carries ONE outfit; the WARDROBE CONTINUITY LOCK keeps it for the whole story. Only a wardrobe state the SOURCE itself states
 * may replace it, and every entry must be backed by a verbatim quote of the source (like dialogue-channels.json). Without an entry: no change.
 * Returns [{ id, who, scenes (those carrying the state), from, to }] for the report.
 */
/**
 * source/prompt-builder.json may also pin the skeleton rules of a NEW film: `"skeleton": { "cueSeconds": 0 }` makes a bare sound / shot call / transition marker
 * ("THUD!", "WIDE SHOT", "BACK TO PRESENT.") take no time of its own (planner.seedPlan, protocol.cueKindOf). Absent = the skeleton every earlier film was built with,
 * byte for byte. Changing it after the plan is written changes the cut skeleton and the segment ids: decide it before the authors start.
 */
export function loadSkeletonParams(file = join(TRIAL, 'source', 'prompt-builder.json')) {
  if (!existsSync(file)) return {};
  const sk = JSON.parse(readFileSync(file, 'utf8')).skeleton ?? {};
  if ('cueSeconds' in sk && !(Number.isFinite(sk.cueSeconds) && sk.cueSeconds >= 0 && sk.cueSeconds <= 2.5)) throw new Error('prompt-builder: skeleton.cueSeconds must be a number from 0 to 2.5');
  return 'cueSeconds' in sk ? { cueSeconds: sk.cueSeconds } : {};
}

export function loadWardrobeStates(input, scenes, file = join(TRIAL, 'source', 'wardrobe-states.json')) {
  const applied = [];
  if (!existsSync(file)) return applied;
  const order = input.scenes.map((s) => s.id);
  const bySceneKey = new Map(scenes.map((s) => [s.key, s]));
  const chars = new Set(input.characters.map((c) => c.id));
  for (const e of readJson(file).states) {
    const tag = `wardrobe-states: ${e.id}`;
    if (!chars.has(e.character)) throw new Error(`${tag}: unknown character ${e.character}`);
    const a = order.indexOf(e.span?.from);
    const b = order.indexOf(e.span?.to);
    if (a < 0 || b < a) throw new Error(`${tag}: span ${e.span?.from} … ${e.span?.to} is not a range of planned scenes`);
    if (!String(e.state ?? '').trim()) throw new Error(`${tag}: no state`);
    if (!e.evidence?.length) throw new Error(`${tag}: no source evidence`);
    for (const ev of e.evidence) {
      const text = (bySceneKey.get(ev.scene)?.beats ?? []).map((x) => x.text).join(' ').toLowerCase();
      if (!text.includes(String(ev.quote).toLowerCase())) throw new Error(`${tag}: scene ${ev.scene} does not contain "${ev.quote}"`);
    }
    const carried = [];
    for (const sc of input.scenes.slice(a, b + 1)) {
      if (!sc.characters.includes(e.character)) continue;
      sc.wardrobe = [...(sc.wardrobe ?? []), { id: e.id, who: e.character, state: e.state }];
      carried.push(sc.id);
    }
    applied.push({ id: e.id, who: e.character, state: e.state, from: e.span.from, to: e.span.to, scenes: carried });
  }
  return applied;
}

/**
 * source/body-states.json → input.bodyStates (skill bodystate.mjs): wounds, stains, bandages and marks the SOURCE gives a character, each with
 * the exact span it covers and how visible it is. A span starts at the beat whose text contains `from.quote` (beat 1 without a quote) and ends at
 * the beat whose text contains `to.quote` (the last beat without one), so a bandage put on in the middle of a scene starts at that beat.
 * Every entry is backed by verbatim evidence: a scene of the script ({ scene, quote }) or a file of the film's source folder ({ file, quote },
 * e.g. the writer's costume lines kept in source/evidence/). Without the file the input carries no body states and compiles as before.
 */
export function loadBodyStates(input, file = join(TRIAL, 'source', 'body-states.json')) {
  if (!existsSync(file)) return null;
  const scenes = new Map(input.scenes.map((s) => [s.id, s]));
  const chars = new Set(input.characters.map((c) => c.id));
  const beatOf = (tag, end, at, last) => {
    const sc = scenes.get(at?.scene);
    if (!sc) throw new Error(`${tag}: ${end} scene ${at?.scene} is not a planned scene`);
    if (!at.quote) return { scene: sc.id, beat: last ? sc.beats.length : 1 };
    const k = sc.beats.findIndex((b) => String(b.text ?? '').toLowerCase().includes(String(at.quote).toLowerCase()));
    if (k < 0) throw new Error(`${tag}: no beat of ${sc.id} contains "${at.quote}"`);
    return { scene: sc.id, beat: last ? sc.beats.length - [...sc.beats].reverse().findIndex((b) => String(b.text ?? '').toLowerCase().includes(String(at.quote).toLowerCase())) : k + 1 };
  };
  const out = [];
  for (const e of readJson(file).states) {
    const tag = `body-states: ${e.id}`;
    if (!chars.has(e.who)) throw new Error(`${tag}: unknown character ${e.who}`);
    if (!e.evidence?.length) throw new Error(`${tag}: no source evidence`);
    for (const ev of e.evidence) {
      const text = ev.file
        ? readFileSync(join(TRIAL, ev.file), 'utf8')
        : (scenes.get(ev.scene)?.beats ?? []).map((x) => x.text).join(' ');
      if (!text.toLowerCase().includes(String(ev.quote).toLowerCase())) throw new Error(`${tag}: ${ev.file ?? `scene ${ev.scene}`} does not contain "${ev.quote}"`);
    }
    out.push({ id: e.id, who: e.who, from: beatOf(tag, 'from', e.from, false), to: beatOf(tag, 'to', e.to ?? { scene: e.from.scene }, true), visibility: e.visibility, side: e.side ?? null, state: e.state, words: e.words });
  }
  return out;
}

/**
 * source/background-cast.json → input.backgroundCast (skill background.mjs): extras the SOURCE puts in a place, per scene, with the beats they are
 * there (`from.quote` / `to.quote` pick the first / last beat; none = the whole scene). Every entry is backed by verbatim evidence like the body
 * states ({ scene, quote } or { file, quote }). Without the file the input carries no background cast and compiles as before.
 */
export function loadBackgroundCast(input, file = join(TRIAL, 'source', 'background-cast.json')) {
  if (!existsSync(file)) return null;
  const scenes = new Map(input.scenes.map((s) => [s.id, s]));
  const find = (sc, quote, last) => {
    const hits = sc.beats.map((b, k) => (String(b.text ?? '').toLowerCase().includes(String(quote).toLowerCase()) ? k + 1 : 0)).filter(Boolean);
    return hits.length ? (last ? hits[hits.length - 1] : hits[0]) : 0;
  };
  const out = [];
  for (const g of readJson(file).groups) {
    const tag = `background-cast: ${g.id}`;
    const sc = scenes.get(g.scene);
    if (!sc) throw new Error(`${tag}: ${g.scene} is not a planned scene`);
    const from = g.from?.quote ? find(sc, g.from.quote, false) : 1;
    const to = g.to?.quote ? find(sc, g.to.quote, true) : sc.beats.length;
    if (!from) throw new Error(`${tag}: no beat of ${sc.id} contains "${g.from.quote}"`);
    if (!to) throw new Error(`${tag}: no beat of ${sc.id} contains "${g.to.quote}"`);
    if (!g.evidence?.length) throw new Error(`${tag}: no source evidence`);
    for (const ev of g.evidence) {
      const text = ev.file ? readFileSync(join(TRIAL, ev.file), 'utf8') : (scenes.get(ev.scene)?.beats ?? []).map((x) => x.text).join(' ');
      if (!text.toLowerCase().includes(String(ev.quote).toLowerCase())) throw new Error(`${tag}: ${ev.file ?? `scene ${ev.scene}`} does not contain "${ev.quote}"`);
    }
    out.push({ id: g.id, scene: sc.id, from, to, label: g.label, count: g.count ?? null, where: g.where, words: g.words });
  }
  return out;
}

/**
 * source/flash-beats.json { "flashBeats": 1, "beats": [{ "scene", "quote", "why" }] } → beat.flash = true: the lead says this beat is no jump in time or place, whatever its first words
 * ("A flash of memory of that afternoon three years ago: …"), so the segment may run across it. A beat is found by a verbatim quote and must be one the planner reads as a jump.
 * Part of the cut skeleton: decided before the authors start. Returns { declared, jumps } for planning/JUMP-BEATS-REPORT.md, or null without the file.
 */
export function loadFlashBeats(input, HARD_BOUNDARY, file = join(TRIAL, 'source', 'flash-beats.json')) {
  if (!existsSync(file)) return null;
  const pin = readJson(file);
  if (Number(pin.flashBeats) < 1) return null;
  const readsAsJump = (b) => b.kind === 'action' && HARD_BOUNDARY.test(String(b.text ?? '').slice(0, 80));
  const scenes = new Map(input.scenes.map((s) => [s.id, s]));
  for (const e of pin.beats ?? []) {
    const tag = `flash-beats: ${e.scene} "${e.quote}"`;
    const scene = scenes.get(e.scene);
    if (!scene) throw new Error(`${tag}: not a planned scene`);
    if (!String(e.quote ?? '').trim()) throw new Error(`${tag}: no quote`);
    const hits = scene.beats.filter((b) => String(b.text ?? '').includes(e.quote));
    if (hits.length !== 1) throw new Error(`${tag}: the quote must match one beat of the scene, it matches ${hits.length}`);
    if (!readsAsJump(hits[0])) throw new Error(`${tag}: beat ${hits[0].n} is not read as a jump, so it needs no entry`);
    hits[0].flash = true;
  }
  const jumps = input.scenes.flatMap((s) => s.beats.filter((b) => b.n > 1 && readsAsJump(b)).map((b) => ({ scene: s.id, beat: b.n, flash: !!b.flash, text: b.text })));
  return { jumps, declared: jumps.filter((j) => j.flash).length };
}

/**
 * The expanded input scenes must account for every source beat exactly once: unsplit beats equal their source beat, and the parts of
 * a split beat join (single spaces) to the source text with the same kind / speaker. Returns a list of failures (empty = exact).
 */
export function verifyExpansion(src, input) {
  const fails = [];
  const srcScenes = new Map(src.scenes.map((s) => [s.key, s]));
  for (const sc of input.scenes) {
    const source = srcScenes.get(sc.id)?.beats;
    if (!source) { fails.push(`${sc.id}: scene is not in the source`); continue; }
    let k = 0;
    let i = 0;
    while (i < sc.beats.length) {
      const b = sc.beats[i];
      const sb = source[k];
      if (!sb) { fails.push(`${sc.id}: input beat ${b.n} has no source beat`); break; }
      const sameKind = b.kind === sb.kind;
      const sameSpeaker = (b.speaker ?? null) === (sb.speaker ?? null) && (b.speakerLabel ?? null) === (sb.incidental ? sb.speakerLabel : null);
      if (!b.split) {
        if (!sameKind || !sameSpeaker || b.text !== sb.text) fails.push(`${sc.id}: input beat ${b.n} differs from source beat ${k + 1}`);
        i += 1;
        k += 1;
        continue;
      }
      const parts = [];
      let j = i;
      while (j < sc.beats.length && sc.beats[j].split?.source === b.split.source) { parts.push(sc.beats[j]); j += 1; }
      if (b.split.source !== k + 1) fails.push(`${sc.id}: split group claims source beat ${b.split.source}, expected ${k + 1}`);
      if (parts.length !== b.split.of) fails.push(`${sc.id}: source beat ${k + 1} has ${parts.length} parts, ${b.split.of} declared`);
      if (!sameKind || !parts.every((x) => x.kind === sb.kind && (x.speaker ?? null) === (sb.speaker ?? null) && (x.speakerLabel ?? null) === (sb.incidental ? sb.speakerLabel : null))) fails.push(`${sc.id}: parts of source beat ${k + 1} change kind or speaker`);
      if (parts.map((x) => x.text).join(' ') !== sb.text) fails.push(`${sc.id}: parts of source beat ${k + 1} do not join back to the source text`);
      i = j;
      k += 1;
    }
    if (k !== source.length) fails.push(`${sc.id}: the source has ${source.length} beats, ${k} are accounted for`);
  }
  return fails;
}

export async function buildInput({ references = {} } = {}) {
  const { adaptInput } = await imp('adapter.mjs');
  const { expandBeats } = await imp('splitter.mjs');
  // segment length (skill protocol.segmentLengthParams): source/segment-length.json { "segmentLength": 1, "maxSegmentSeconds": 15, "maxContentSeconds": 14, "wholeSeconds": true } — the two ceilings of a segment; absent = 9s + hold <= 10s as before. It moves every boundary and the division of long lines (below), so decide it before the plans are written
  const { segmentLengthIssues, segmentLengthParams } = await imp('protocol.mjs');
  const segLenFile = join(TRIAL, 'source', 'segment-length.json');
  const segLenPin = existsSync(segLenFile) ? readJson(segLenFile) : null;
  const segmentLength = segLenPin && Number(segLenPin.segmentLength) >= 1 ? { segmentLength: 1, maxSegmentSeconds: segLenPin.maxSegmentSeconds, maxContentSeconds: segLenPin.maxContentSeconds, wholeSeconds: segLenPin.wholeSeconds === true, ...(segLenPin.renderSeconds != null ? { renderSeconds: segLenPin.renderSeconds } : {}) } : null; // renderSeconds (Script Studio 2026-12-03): the clip lengths the generator makes; dropped here before, so the hold was never lengthened (KB Tes 3)
  if (segmentLength && segmentLengthIssues(segmentLength).length) throw new Error(`source/segment-length.json: ${segmentLengthIssues(segmentLength).join('; ')}`);
  const src = readJson(join(TRIAL, 'source', 'normalized-input.json'));
  const locAuto = readJson(join(TRIAL, 'source', 'locations.auto.json'));
  const props = readJson(join(TRIAL, 'source', 'props.curated.json')).props;
  // location locationId was assigned by extract-locations; recompute so this stage is standalone
  const { extractLocations } = await import(pathToFileURL(join(TOOLS, 'extract-locations.mjs')).href);
  extractLocations(src); // sets scene.locationId

  // outfit variants (spec-characters.mjs `outfits`): the same person in another outfit, one reference per outfit; a scene that no variant lists wears the base reference
  const sceneKeys = src.scenes.map((s) => s.key);
  const eligibleKeys = new Set(src.scenes.filter((s) => !s.blockedBy.length).map((s) => s.key));
  const { loadOffscreenAudio, loadPromptBuilder } = await imp('offscreen-audio.mjs');
  const promptBuilder = loadPromptBuilder(join(TRIAL, 'source', 'prompt-builder.json'));
  // declared references (skill declared.mjs), pinned like the others: source/reference-declaration.json { "declaredReferences": 1 }. The delivered prompt declares every reference once (ID = name, with the gender and age of a character) and calls it by name.
  const declFile = join(TRIAL, 'source', 'reference-declaration.json');
  const declaredReferences = existsSync(declFile) ? readJson(declFile).declaredReferences : undefined;
  const declaredGender = (specOf) => ({ gender: String(specOf?.gender ?? '').trim(), ...(specOf?.minor === true ? { minor: true, ageYears: String(specOf.ageYears ?? '').trim() } : {}) });
  // identity lines (Script Studio 2026-12-04, film IDEA_03_12_01): source/identity-lines.json { "identityLines": 1 }. The declaration of a character also says, in the spec's own
  // words, the skin, the hair and the outfit of the attached reference (skill declared.mjs), and two people of the same gender are told apart in one line. Grace and her
  // coworker wore the same navy uniform and the prompt said only "woman, 49" / "woman, 45": the model swapped their faces in most of episode 1. Absent = as before.
  const idFile = join(TRIAL, 'source', 'identity-lines.json');
  const identityLines = existsSync(idFile) && Number(readJson(idFile).identityLines) >= 1;
  const skinOf = (specOf) => String((specOf?.colors ?? []).find((x) => /^SKIN$/i.test(String(x?.label ?? '')))?.descriptor ?? '').trim();
  // the first sentence of the spec's words, cut at a joint (", with", ", and", ",") within `max` words, never down to a lone adjective ("long")
  const firstPart = (text, max) => {
    const t = String(text ?? '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim().split(/\s*[;.]\s+|;\s*/)[0].replace(/[.;\s]+$/, '').replace(/^(?:a|an|the)\s+/i, '');
    const w = t.split(' ').filter(Boolean);
    if (w.length <= max) return w.join(' ');
    let cut = max;
    for (let i = max; i >= 4; i -= 1) if (/,$/.test(w[i - 1]) || /^(?:with|and|over|under)$/i.test(w[i] ?? '')) { cut = i; break; }
    return w.slice(0, cut).join(' ').replace(/[,\s]+$/, '');
  };
  // the footwear clause of a wardrobe, read from the WHOLE text (firstPart stops at 24 words and the shoes are usually last): PAM 2026-12-08, the-spare-key 009
  // (a hospital gown drawn with another woman's sneakers); "" when the text names none
  const FOOT_RE = /\b(?:barefoot|bare[- ]foot(?:ed)?|bare feet|shoes?|sneakers?|trainers?|boots?|pumps|heels|sandals?|slippers?|loafers?|flats|clogs|socks?|flip[- ]flops?|mules|oxfords|brogues|moccasins|espadrilles)\b/i;
  const footOf = (text) => String(text ?? '').replace(/\([^)]*\)/g, ' ').split(/\s*[,;.]\s*/).map((s) => s.trim().replace(/^(?:and|with|in)\s+/i, '')).find((s) => FOOT_RE.test(s)) ?? '';
  const identityOf = (specOf) => {
    const d = specOf?.design ?? {};
    const hair = specOf?.minor === true ? '' : firstPart(d.hairGrooming, 20);
    const outfit = firstPart(d.wardrobe, 24);
    const footwear = footOf(d.wardrobe);
    return { ...(skinOf(specOf) ? { skin: skinOf(specOf) } : {}), ...(hair ? { hair } : {}), ...(outfit ? { outfit } : {}), ...(footwear ? { footwear } : {}) };
  };
  const characters = src.characters.map((c) => {
    const { id, name, aliases, ...rest } = c;
    const specOf = CHARACTER_SPEC[id];
    const outfitLook = (code) => { const o = (specOf?.outfits ?? []).find((x) => x.code === code); if (!identityLines || !o) return {}; const outfit = firstPart(o.wardrobe, 24); const footwear = footOf(o.wardrobe); const hair = specOf?.minor === true ? '' : firstPart(o.hairGrooming, 20); return { look: { ...(outfit ? { outfit } : {}), ...(footwear ? { footwear } : {}), ...(hair ? { hair } : {}) } }; };
    const outfits = outfitsOfSpec(CHARACTER_SPEC[id], sceneKeys, id).map((o) => ({ code: o.code, scenes: o.scenes.filter((k) => eligibleKeys.has(k)), ...(o.fromBeat ? { fromBeat: Object.fromEntries(Object.entries(o.fromBeat).filter(([k]) => eligibleKeys.has(k))) } : {}), ...(references[`${id}-${o.code}`] ? { reference: references[`${id}-${o.code}`] } : {}), ...outfitLook(o.code) })).filter((o) => o.scenes.length);
    return { id, name, aliases, ...(references[id] ? { reference: references[id] } : {}), ...rest, ...(declaredReferences && specOf?.gender ? { look: { ...declaredGender(specOf), ...(identityLines ? identityOf(specOf) : {}) } } : {}), ...(outfits.length ? { outfits } : {}) };
  });
  const locations = locAuto.locations.map((l) => ({ id: l.id, name: l.name, aliases: l.aliases, ...(references[l.id] ? { reference: references[l.id] } : {}), ...(declaredReferences ? { declare: { phrase: String(LOCATION_SPEC.find((x) => x.id === l.id)?.name ?? l.name) } } : {}) }));
  const propList = props.map((p) => ({ id: p.id, name: p.name, aliases: p.aliases, ...(references[p.id] ? { reference: references[p.id] } : {}) }));

  const eligible = src.scenes.filter((s) => !s.blockedBy.length);
  const channels = loadDialogueChannels(src.scenes);
  // A source "X'S VOICE" cue is a voice heard from off-screen: a line on the off_screen channel. Whether it is spoken by Omni or laid over later
  // is decided per segment by visibility (compiler.routeBeat): a speaker who is not visible in the segment goes to voice-overlay.xlsx.
  // An incidental HEARD-ONLY line (a role with no character entry, see source/incidental-speakers.json) has no speaker and is always external.
  // A VISIBLE incidental character (same file, visibleRoles) is on screen without a character entry / CHAR reference: its line is on-screen speech.
  const channelOf = (s, b) => { const c = channels.get(`${s.key}#${b.n}`) ?? b.channel ?? (b.voiceover ? 'off_screen' : null); return c ? { channel: c } : {}; };
  // omni-prompt/2 (NEW scripts only, opt-in): source/prompt-builder.json pins the builder; source/offscreen-audio.json says how each unseen voice is heard.
  // Without source/prompt-builder.json nothing below changes: the input carries no promptBuilder and compiles as omni-prompt/1.
  // scripted voices (pin source/scripted-voices.json; PAM 2026-12-08, the-recipe-box 004): a cast line written out in words is heard clearly, never "indistinct"
  const scriptedFile = join(TRIAL, 'source', 'scripted-voices.json');
  const scriptedClear = existsSync(scriptedFile) && Number(readJson(scriptedFile).scriptedVoicesClear) >= 1;
  const audioDecl = promptBuilder ? loadOffscreenAudio(src.scenes, (s, b) => channelOf(s, b).channel ?? null, join(TRIAL, 'source', 'offscreen-audio.json'), { scriptedClear }) : new Map();
  const audioOf = (s, b) => (audioDecl.has(`${s.key}#${b.n}`) ? { audio: audioDecl.get(`${s.key}#${b.n}`) } : {});
  const toBeat = (s, b) => {
    if (b.kind === 'line' && b.incidental && b.visible) return { incidental: true, visible: true, speakerLabel: b.speakerLabel, descriptor: b.descriptor, line: b.text, delivery: '', voiceover: false };
    if (b.kind === 'line' && b.incidental) return { incidental: true, speakerLabel: b.speakerLabel, line: b.text, delivery: '', voiceover: false, ...channelOf(s, b), ...audioOf(s, b) };
    if (b.kind === 'line') return { speaker: b.speaker, line: b.text, delivery: '', voiceover: false, ...channelOf(s, b), ...audioOf(s, b) };
    if (b.kind === 'voice') return { voice: b.voice, speaker: b.speaker ?? null, line: b.text };
    return { action: b.text };
  };
  const splits = [];
  const script = {
    title: src.episodes?.[0]?.title || 'Untitled film', // metadata only (video-full/input.json); the title is never written into a prompt
    scenes: eligible.map((s) => {
      const { beats, splits: sp } = expandBeats(s.beats.map((b) => toBeat(s, b)), segmentLengthParams({ segmentLength }));
      for (const x of sp) splits.push({ scene: s.key, ...x });
      return { id: s.key, location: s.locationId, heading: `${s.intExt}. ${s.locationName} — ${s.time}`, time: s.time, beats };
    }),
  };
  // content treatment (references/sensitive-scenes.md), opt-in like the builder: source/content-treatment.json { "contentTreatment": 1 } pins it; without the file the input carries no pin and compiles as before
  const treatFile = join(TRIAL, 'source', 'content-treatment.json');
  const contentTreatment = existsSync(treatFile) ? readJson(treatFile).contentTreatment : undefined;
  // position lock (skill continuity.mjs), opt-in like the builder: source/position-lock.json { "positionLock": 1 } pins it; without the file the input carries no pin and compiles as before
  const lockFile = join(TRIAL, 'source', 'position-lock.json');
  const positionLock = existsSync(lockFile) ? readJson(lockFile).positionLock : undefined;
  // speech fusion (skill planner.fusesWithLine), pinned like the position lock: source/speech-fusion.json { "speechFusion": 1 }; without the file the input carries no pin and is seeded and gated as before.
  // The pin is part of the cut skeleton: decide it before the authors start, and never change it on a film whose plans are written (they were authored against the other skeleton).
  const fusionFile = join(TRIAL, 'source', 'speech-fusion.json');
  const speechFusion = existsSync(fusionFile) ? readJson(fusionFile).speechFusion : undefined;
  // prompt mode (skill protocol.mjs promptMode): source/prompt-mode.json { "promptMode": "compact" } pins the shorter prompt (omni-prompt/4 only: the same rules, what the prompt already says elsewhere is not said twice);
  // without the file the input carries no pin and every prompt is the full one, byte for byte as before. Decided before the first export of a film and never changed after it (the exported prompts would change).
  const modeFile = join(TRIAL, 'source', 'prompt-mode.json');
  const promptMode = existsSync(modeFile) ? readJson(modeFile).promptMode : undefined;
  // frame cast (skill gates.frameCastIssues), pinned like the position lock: source/frame-cast.json { "frameCast": 1 }. It changes no prompt text and no skeleton, only what the gates accept:
  // everyone who has a reference and is in a cut's frame (a shoulder, a back of a head, a profile, a blur, a hand) is listed in that cut and named by tag in it. Without the file the input carries no pin.
  const castFile = join(TRIAL, 'source', 'frame-cast.json');
  const frameCast = existsSync(castFile) ? readJson(castFile).frameCast : undefined;
  // name matching (skill namematch.mjs): source/name-matching.json { "nameMatching": 1 }; part of the cut skeleton (who a beat names decides who is in a cut), so decided before the authors start. Without the file: as before.
  const { lowerCaseMentions } = await imp('namematch.mjs');
  const nameMatchingFile = join(TRIAL, 'source', 'name-matching.json');
  const nameMatching = existsSync(nameMatchingFile) ? readJson(nameMatchingFile).nameMatching : undefined;
  // mention cast (skill namematch.presenceText): source/mention-cast.json { "mentionCast": 1 }. A person named only inside dialogue or only as the owner of a relative ("Elena's mother's necklace")
  // is not put in the scene cast. Part of the cut skeleton, like name matching. Without the file: as before. Every person it leaves out is listed in planning/MENTION-CAST-REPORT.md.
  const mentionCastFile = join(TRIAL, 'source', 'mention-cast.json');
  const mentionCast = existsSync(mentionCastFile) ? readJson(mentionCastFile).mentionCast : undefined;
  const adaptArgs = { script, characters, locations, props: propList, title: script.title, episode: 1, promptBuilder, contentTreatment, positionLock, speechFusion, frameCast, declaredReferences, promptMode, nameMatching };
  const input = adaptInput({ ...adaptArgs, mentionCast });
  if (Number(mentionCast) >= 1) {
    const before = new Map(adaptInput(adaptArgs).scenes.map((s) => [s.id, s.characters]));
    const rows = input.scenes.flatMap((s) => (before.get(s.id) ?? []).filter((id) => !s.characters.includes(id)).map((id) => `- ${s.id}: ${id} is only talked about (named in dialogue or as the owner of a relative), so not in the scene cast`));
    mkdirSync(join(TRIAL, 'planning'), { recursive: true });
    writeFileSync(join(TRIAL, 'planning', 'MENTION-CAST-REPORT.md'), ['# People left out of a scene cast (source/mention-cast.json)', '', rows.length ? 'If one of them IS in the room, name them in an action beat of that scene and run again.' : 'None.', '', ...rows, ''].join('\n'));
    if (rows.length) console.log(`MENTION CAST: ${rows.length} person/scene pair(s) only talked about; see planning/MENTION-CAST-REPORT.md`);
  }
  if (Number(nameMatching) >= 1) {
    const rows = lowerCaseMentions(input);
    mkdirSync(join(TRIAL, 'planning'), { recursive: true });
    writeFileSync(join(TRIAL, 'planning', 'NAME-MATCHING-REPORT.md'), [
      '# Lower-case words that did not put a person in a scene (source/name-matching.json)', '',
      rows.length ? 'A one-word alias counts only as a name is written, so each word below left that person out of the scene cast. Most are plain words ("on the stage"). If one did mean that person ("the hall\'s security staff"), add the phrase to their Aliases in characters.md and run again.' : 'None.', '',
      ...rows.map((r) => `- ${r.scene} beat ${r.beat}: "${r.word}" (${r.who}): ${r.text.slice(0, 160)}`), '',
    ].join('\n'));
    if (rows.length) console.log(`NAME MATCHING: ${rows.length} lower-case word(s) did not cast a person; review planning/NAME-MATCHING-REPORT.md`);
  }
  // flash beats (skill protocol.isHardBoundary): a beat the lead lists is no jump; part of the cut skeleton. Every beat read as a jump is listed for the lead (planning/JUMP-BEATS-REPORT.md)
  const flash = loadFlashBeats(input, (await imp('protocol.mjs')).HARD_BOUNDARY);
  if (flash) {
    mkdirSync(join(TRIAL, 'planning'), { recursive: true });
    writeFileSync(join(TRIAL, 'planning', 'JUMP-BEATS-REPORT.md'), [
      '# Beats read as a jump in time or place (source/flash-beats.json)', '',
      flash.jumps.length ? 'Each beat below starts a new segment, and that segment opens on its own place, because its first 80 characters have a word of time ("years ago", "flashback", "that night"). If a beat is no jump (a flash of memory inside the moment, a photograph from years ago), add it to source/flash-beats.json with a verbatim quote BEFORE the plans are written: the list changes the cut skeleton.' : 'None.', '',
      ...flash.jumps.map((j) => `- ${j.scene} beat ${j.beat}${j.flash ? ' (listed: no jump)' : ''}: ${j.text.slice(0, 160)}`), '',
    ].join('\n'));
    const open = flash.jumps.length - flash.declared;
    if (open) console.log(`JUMP BEATS: ${open} beat(s) inside a scene read as a jump; review planning/JUMP-BEATS-REPORT.md`);
  }
  // lettering intro (skill lettering.mjs): source/lettering-intro.json { "letteringIntro": 1 } — a beat of nothing but lettering is read with the "reads:" that ends the beat before it; absent = each beat on its own, as before
  const liFile = join(TRIAL, 'source', 'lettering-intro.json');
  if (existsSync(liFile) && Number(readJson(liFile).letteringIntro) >= 1) input.letteringIntro = 1;
  // leak scope (skill gates.profileLeaks): source/leak-scope.json { "leakScope": 1 } — the leak gate reads the profiles of the people the segment attaches and lets a word pair stand when the segment's own beats say it; absent = as before
  const lsFile = join(TRIAL, 'source', 'leak-scope.json');
  if (existsSync(lsFile) && Number(readJson(lsFile).leakScope) >= 1) input.leakScope = 1;
  const wardrobe = loadWardrobeStates(input, src.scenes);
  const bodyStates = loadBodyStates(input); // source/body-states.json; absent = no key, the input is byte for byte as before
  if (bodyStates) input.bodyStates = bodyStates;
  const backgroundCast = loadBackgroundCast(input); // source/background-cast.json; absent = no key
  if (backgroundCast) input.backgroundCast = backgroundCast;
  // doors (skill doors.mjs): source/door-rule.json { "doorRule": 1 } — every door is moved by a hand at its handle, open before passing, closed after; absent = gated as before
  const doorFile = join(TRIAL, 'source', 'door-rule.json');
  if (existsSync(doorFile) && Number(readJson(doorFile).doorRule) >= 1) input.doorRule = 1;
  // view geometry (skill viewgeometry.mjs): source/view-geometry.json { "viewGeometry": 1 } — the background behind a face is the side the person does not look at, and a reverse angle swaps the sides of the frame; absent = gated as before
  const viewFile = join(TRIAL, 'source', 'view-geometry.json');
  // with the spatial model (source/spatial-model.json) the background and the sides of the frame are computed from the space (tools/space.mjs, gate spatial-model): the prose reader of view geometry would be a second, independent geometry, so it is not switched on
  if (existsSync(viewFile) && Number(readJson(viewFile).viewGeometry) >= 1 && !spatialSpaces()) input.viewGeometry = 1;
  // direction (skill direction.mjs): source/direction.json { "direction": 1 } — one opening description per prompt, the author's endHold.state as the held image (gate end-hold-match),
  // a push in is not "slow" by default, the lean CAMERA line asks for each shot's own size; scene-staging `design` blocks reach the authors. Absent = as before, byte for byte.
  const directionFile = join(TRIAL, 'source', 'direction.json');
  if (existsSync(directionFile) && Number(readJson(directionFile).direction) >= 1) input.direction = 1;
  // music gate (skill music.mjs): source/music-gate.json { "musicGate": 1 } — no plan text asks the clip for music; the picture of a band or a dance stays; absent = gated as before
  const musicFile = join(TRIAL, 'source', 'music-gate.json');
  if (existsSync(musicFile) && Number(readJson(musicFile).musicGate) >= 1) input.musicGate = 1;
  // cut split (skill cutsplit.mjs): source/cut-split.json { "cutSplit": 1, "scenes": "all" | [...], "minSplitSeconds": 1.2 } — the scenes it allows may divide a locked cut (same beats, same seconds); the template pins "all"; absent = skeleton locked as before
  // over-the-shoulder identity (skill planner.otsIdentityOn): source/ots-identity.json { "otsIdentity": 1 }; prop persistence (planner.propPersistenceOf): source/prop-persistence.json { "propPersistence": 1, "props": [{ "id": "PROP-X", "scenes": ["EP01-S1"], "fromBeat"?, "toBeat"? }] }. Absent = no key, the input is byte for byte as before
  if (identityLines && declaredReferences) input.identityLines = 1;
  // staging checks (skill stagingchecks.mjs): source/staging-checks.json { "stagingChecks": 1 } — gates readable screens, a walk too short for its cut, two cuts from one set-up; absent = gated as before
  const scFile = join(TRIAL, 'source', 'staging-checks.json');
  if (existsSync(scFile) && Number(readJson(scFile).stagingChecks) >= 1) input.stagingChecks = 1;
  // declared travel (skill stagingchecks.mjs whoMovesOn): source/who-moves.json { "whoMoves": 1 } — every cut whose action walks or runs someone says who, to whom, and whether they arrive (cut field travel); the prompt prints exactly that; absent = as before
  const wmFile = join(TRIAL, 'source', 'who-moves.json');
  if (existsSync(wmFile) && Number(readJson(wmFile).whoMoves) >= 1) input.whoMoves = 1;
  // 180-degree rule and shorter prompts (app patch 2026-12-04, tools/space.mjs sceneAxisIssues, skill declared.mjs axisLine): source/axis-rule.json { "axisRule": 1 }; absent = as before
  const axFile = join(TRIAL, 'source', 'axis-rule.json');
  if (existsSync(axFile) && Number(readJson(axFile).axisRule) >= 1) input.axisRule = 1;
  // prompt budget (copied from Script-Studio-2, PAM 2026-12-08; skill declared.mjs slimPrompt, build-full-video-prompts gate prompt-budget):
  // source/prompt-budget.json { "promptBudget": 1, "maxChars": 5000 }; maxChars 0 = slim pass only, no gate; absent = as before
  const pbFile = join(TRIAL, 'source', 'prompt-budget.json');
  if (existsSync(pbFile)) {
    const pb = readJson(pbFile);
    // maxCharacters / maxFacesPerCut (PAM 2026-12-08, skill castlimit.mjs): people attached per segment, faces per medium or closer cut; 0 or absent = no limit
    if (Number(pb.promptBudget) >= 1) input.promptBudget = { maxChars: Math.max(0, Number(pb.maxChars) || 0), maxCharacters: Math.max(0, Number(pb.maxCharacters) || 0), maxFacesPerCut: Math.max(0, Number(pb.maxFacesPerCut) || 0) };
  }
  // heard-only voices (PAM 2026-12-08, skill castlimit.mjs heardOnlyFailures): source/heard-only.json { "heardOnly": 1 }; absent = as before
  const hoFile = join(TRIAL, 'source', 'heard-only.json');
  if (existsSync(hoFile) && Number(readJson(hoFile).heardOnly) >= 1) input.heardOnly = 1;
  // exit carry-over (PAM 2026-12-11, skill exitturn.mjs, THE LAST KEY EP03-S1-B): source/exit-turn.json { "exitTurn": 1 }; absent = as before
  const etFile = join(TRIAL, 'source', 'exit-turn.json');
  if (existsSync(etFile) && Number(readJson(etFile).exitTurn) >= 1) input.exitTurn = 1;
  // time of day on every medium or wider cut of a night / dawn / dusk scene (PAM 2026-12-08, skill compiler.mjs timeOfDayPhrase): source/time-of-day.json { "timeOfDay": 1 }
  const todFile = join(TRIAL, 'source', 'time-of-day.json');
  if (existsSync(todFile) && Number(readJson(todFile).timeOfDay) >= 1) input.timeOfDay = Number(readJson(todFile).timeOfDay) >= 2 ? 2 : 1;
  if (input.timeOfDay === 2) inheritSceneHours(input.scenes);
  const otsFile = join(TRIAL, 'source', 'ots-identity.json');
  if (existsSync(otsFile) && Number(readJson(otsFile).otsIdentity) >= 1) input.otsIdentity = 1;
  const ppFile = join(TRIAL, 'source', 'prop-persistence.json');
  if (existsSync(ppFile)) { const pp = readJson(ppFile); if (Number(pp.propPersistence) >= 1 && Array.isArray(pp.props) && pp.props.length) input.propPersistence = { props: pp.props }; }
  // scene presence (skill planner.scenePresenceOf): source/scene-presence.json { "scenePresence": 1, "groups": [{ "who": ["CHAR-A", "CHAR-B"], "scenes": ["EP01-S1"], "fromBeat"?, "toBeat"? }] }; no groups = no key, the input is byte for byte as before
  const spFile = join(TRIAL, 'source', 'scene-presence.json');
  if (existsSync(spFile)) { const sp = readJson(spFile); if (Number(sp.scenePresence) >= 1 && Array.isArray(sp.groups) && sp.groups.length) input.scenePresence = { groups: sp.groups }; }
  // cast continuity (skill planner.castContinuityOn): source/cast-continuity.json { "castContinuity": 1 } — a wide / medium cut that lists some of the people in the room lists the rest or says they are out of the frame; no list to fill in; absent = gated as before
  const ccFile = join(TRIAL, 'source', 'cast-continuity.json');
  if (existsSync(ccFile) && Number(readJson(ccFile).castContinuity) >= 1) input.castContinuity = 1;
  // camera motion (skill cameramotion.mjs): source/camera-motion.json { "cameraMotion": 1 } — an all-fixed segment, or three cuts of one size, says why in a cut note; the template pins it; absent = gated as before
  const cmFile = join(TRIAL, 'source', 'camera-motion.json');
  if (existsSync(cmFile) && Number(readJson(cmFile).cameraMotion) >= 1) input.cameraMotion = 1;
  // cut length (skill cameramotion.cutMaxOf): source/cut-length.json { "cutLength": 1, "maxCutSeconds": 9 } — a cut may be as long as the content ceiling of a segment; the template pins 9; absent = 5 s as before. Decide before the plan is written: it changes the cut skeleton
  if (segmentLength) input.segmentLength = segmentLength;
  const clFile = join(TRIAL, 'source', 'cut-length.json');
  if (existsSync(clFile) && Number(readJson(clFile).cutLength) >= 1 && Number(readJson(clFile).maxCutSeconds) > 5) input.cutLength = readJson(clFile);
  // inner life (skill inner.mjs, innerlock.mjs): source/inner-life.json { "innerLife": 1 } — every acting person has an inner state per segment that the performance levels follow and the next segment opens from; the template pins it; absent = as before
  const ilFile = join(TRIAL, 'source', 'inner-life.json');
  if (existsSync(ilFile) && Number(readJson(ilFile).innerLife) >= 1) input.innerLife = 1;
  // scene direction (skill scenedirection.mjs): source/scene-direction.json { "sceneDirection": 1 } — the design block of a scene (scene-staging.json) carries its turns and camera set-ups; every cut names its set-up and says what it does; absent = as before
  const sdFile = join(TRIAL, 'source', 'scene-direction.json');
  // spatial model (tools/space.mjs): source/spatial-model.json { "spatialModel": 1 } — the space of each location is data; staging positions, set-up positions and the checks of a cut come from it; absent = no key, as before
  const spaces = spatialSpaces();
  if (spaces) input.spatialModel = 1;
  // frame progression (tools/frame-progression.mjs): source/frame-progression.json { "frameProgression": 1 } — every scene with people says where the camera comes closest; the build prints sizes beside intensity and warns; absent = no key, as before
  const fpFile = join(TRIAL, 'source', 'frame-progression.json');
  if (existsSync(fpFile) && Number(readJson(fpFile).frameProgression) >= 1) input.frameProgression = 1;
  if (existsSync(sdFile) && Number(readJson(sdFile).sceneDirection) >= 1) input.sceneDirection = sceneDirectionInput(loadSceneStaging(join(TRIAL, 'source', 'scene-staging.json'), input.scenes, { props: (input.props ?? []).map((p) => p.id), spaces }).entries, spaces ? { spaces, scenes: input.scenes } : {});
  const splitFile = join(TRIAL, 'source', 'cut-split.json');
  if (existsSync(splitFile) && Number(readJson(splitFile).cutSplit) >= 1) input.cutSplit = readJson(splitFile);
  // position and facing lock (skill positions.mjs): source/position-facing.json { "positionFacing": 1 } — every segment's plan gives positions { start, end } (who, at, facing); absent = as before
  const facingFile = join(TRIAL, 'source', 'position-facing.json');
  if (existsSync(facingFile) && Number(readJson(facingFile).positionFacing) >= 1) {
    input.positionFacing = 1;
    if (readJson(facingFile).names) input.positionNames = readJson(facingFile).names; // role nouns for a person who is not on screen (never a tag, never a name)
  }
  return { src, input, eligible, splits, wardrobe };
}

/**
 * Independent audit of the final segmentation against the source. Re-derives, from the segments alone, that
 *   - every source beat / text unit is covered exactly once, in the original order (no gap, no duplicate, no cross-scene segment),
 *   - a long beat that was split is covered part by part, in order, and its parts join back to the source text (verifyExpansion),
 *   - content ≤ 9s and generated ≤ 10s (or the ceilings of source/segment-length.json) with the reserved end hold on every segment.
 * Returns { report, failures }. `report` holds the packing numbers (source beats, parts, segments, multi-beat segments, duration distribution).
 */
export async function auditSegmentation(src, input, all) {
  const { paramsOf, endHoldFor } = await imp('protocol.mjs');
  const P = paramsOf({}, input);
  const failures = [...verifyExpansion(src, input)];
  const eps = 1e-9;
  const segments = [...all.segments].sort((a, b) => a.allIndex - b.allIndex);
  const sceneOrder = input.scenes.map((s) => s.id);
  let lastScene = -1;
  const perScene = new Map(input.scenes.map((s) => [s.id, []]));
  const multi = [];
  const longer = P.maxContentSeconds > 9; // pin source/segment-length.json: two more bands
  const dist = longer ? { '<5': 0, '5-7': 0, '>7-9': 0, '>9-12': 0, '>12': 0 } : { '<5': 0, '5-7': 0, '>7-9': 0 };
  let maxContent = 0;
  let maxTotal = 0;
  let ownedUnits = 0;
  let totalCuts = 0;
  const contents = [];
  const refsPerSegment = []; // location + distinct CHAR + distinct PROP of a segment (visible incidental roles attach nothing)
  const refHistogram = {};
  segments.forEach((seg, i) => {
    if (seg.allIndex !== i + 1) failures.push(`segment order: allIndex ${seg.allIndex} at position ${i + 1}`);
    const si = sceneOrder.indexOf(seg.scene);
    if (si < 0) failures.push(`${seg.seedId}: scene ${seg.scene} is not in the input`);
    if (si < lastScene) failures.push(`${seg.seedId}: scenes go backwards`);
    lastScene = Math.max(lastScene, si);
    const scene = input.scenes[si];
    const owners = seg.cuts.filter((c) => !c.continues);
    seg.cuts.forEach((c, k) => {
      if (c.continues && (k === 0 || seg.cuts[k - 1].beats.join() !== c.beats.join())) failures.push(`${seg.seedId}#${k + 1}: a continuation cut must repeat the previous cut's beats`);
    });
    const own = owners.flatMap((c) => Array.from({ length: c.beats[1] - c.beats[0] + 1 }, (_, k) => c.beats[0] + k));
    perScene.get(seg.scene)?.push(...own);
    ownedUnits += own.length;
    totalCuts += seg.cuts.length;
    const refs = 1 + new Set(seg.cuts.flatMap((c) => c.characters ?? [])).size + new Set(seg.cuts.flatMap((c) => c.props ?? [])).size;
    refsPerSegment.push(refs);
    refHistogram[refs] = (refHistogram[refs] ?? 0) + 1;
    // source beats of this segment: an input beat maps to its source beat (parts of one split beat share one)
    let k = 0;
    const sourceOf = scene.beats.map((b) => { if (!b.split || b.split.part === 1) k += 1; return k; });
    if (new Set(own.map((n) => sourceOf[n - 1])).size > 1) multi.push(seg.seedId);
    const hold = seg.cuts.reduce((n, c) => n + (c.endHold?.seconds ?? 0), 0);
    const content = Math.round((seg.cuts.reduce((n, c) => n + c.seconds, 0) - hold) * 10) / 10;
    const total = Math.round(seg.cuts.reduce((n, c) => n + c.seconds, 0) * 10) / 10;
    if (content > P.maxContentSeconds + eps) failures.push(`${seg.seedId}: ${content}s of content exceeds ${P.maxContentSeconds}s`);
    if (total > P.maxSegmentSeconds + eps) failures.push(`${seg.seedId}: ${total}s generated exceeds ${P.maxSegmentSeconds}s`);
    const wantHold = endHoldFor(content, P); // the reserved 1s, or longer under segment-length.json renderSeconds (protocol.endHoldFor)
    if (Math.abs(hold - wantHold) > eps) failures.push(`${seg.seedId}: end hold is ${hold}s, expected ${wantHold}s`);
    contents.push(content);
    dist[content < 5 ? '<5' : content <= 7 ? '5-7' : !longer || content <= 9 ? '>7-9' : content <= 12 ? '>9-12' : '>12'] += 1;
    maxContent = Math.max(maxContent, content);
    maxTotal = Math.max(maxTotal, total);
  });
  for (const s of input.scenes) {
    const got = perScene.get(s.id) ?? [];
    const want = s.beats.map((b) => b.n);
    if (JSON.stringify(got) !== JSON.stringify(want)) failures.push(`${s.id}: the segments cover beats [${got.join(',')}] but the scene has [${want.join(',')}] — every beat must be covered exactly once, in order`);
  }
  const sourceBeats = input.scenes.reduce((n, s) => n + s.beats.filter((b) => !b.split || b.split.part === 1).length, 0);
  const parts = input.scenes.reduce((n, s) => n + s.beats.filter((b) => b.split).length, 0);
  const sourceUnitsAll = src.scenes.reduce((n, s) => n + s.beats.length, 0);
  const splitSourceBeats = new Set(input.scenes.flatMap((s) => s.beats.filter((b) => b.split).map((b) => `${s.id}#${b.split.source}`))).size;
  const inputBeatsAfterSplit = input.scenes.reduce((n, s) => n + s.beats.length, 0);
  const multiCount = multi.length;
  // accounting identity: original source units → units after the necessary split → units assigned to final segments (each exactly once)
  if (sourceBeats - splitSourceBeats + parts !== inputBeatsAfterSplit) failures.push(`accounting: ${sourceBeats} source units - ${splitSourceBeats} split + ${parts} parts != ${inputBeatsAfterSplit} units after split`);
  if (ownedUnits !== inputBeatsAfterSplit) failures.push(`accounting: ${ownedUnits} units assigned to segments != ${inputBeatsAfterSplit} units after split`);
  const sortedContents = [...contents].sort((x, y) => x - y);
  const report = {
    scenesPlanned: input.scenes.length,
    scenesInSource: src.scenes.length,
    sourceBeats, // original source units of the planned scenes (a beat = one action / one spoken line / one voice beat)
    sourceBeatsAllScenes: sourceUnitsAll,
    unplannedSourceUnits: sourceUnitsAll - sourceBeats, // units of scenes that are blocked (0 = every source unit is planned)
    splitSourceBeats, // source units that had to be divided at phrase boundaries (> 9s alone)
    splitParts: parts, // units those source units became
    inputBeatsAfterSplit, // = sourceBeats - splitSourceBeats + splitParts
    unitsAssignedToSegments: ownedUnits, // = inputBeatsAfterSplit (every unit owned by exactly one cut of exactly one segment)
    cutsTotal: totalCuts, // cuts include continuation cuts of a long beat (they own nothing)
    segments: segments.length,
    multiBeatSegments: multiCount,
    singleBeatSegments: segments.length - multiCount,
    contentDistribution: dist,
    contentSeconds: { min: sortedContents[0], median: sortedContents[Math.floor(sortedContents.length / 2)], mean: Math.round((contents.reduce((n, x) => n + x, 0) / contents.length) * 100) / 100 },
    maxContentSeconds: maxContent,
    maxTotalSeconds: maxTotal,
    ...(longer ? { contentCeilingSeconds: P.maxContentSeconds, totalCeilingSeconds: P.maxSegmentSeconds } : {}),
    // reference IMAGES per segment (hard Omni Flash limit P.maxRefs = 7): location + distinct CHAR + distinct PROP; a visible incidental character attaches nothing
    referencesPerSegment: { limit: P.maxRefs, max: Math.max(...refsPerSegment), histogram: refHistogram, segmentsAtLimit: refsPerSegment.filter((n) => n === P.maxRefs).length, segmentsOverLimit: refsPerSegment.filter((n) => n > P.maxRefs).length },
  };
  if (report.referencesPerSegment.segmentsOverLimit) failures.push(`${report.referencesPerSegment.segmentsOverLimit} segment(s) need more than ${P.maxRefs} reference images (hard Omni Flash limit)`);
  return { report, failures };
}

/** Write planning/beats.json, omni-input.json and all-segments.json from source/*; returns a one-line summary (or throws when the expansion does not match the source). */
export async function writePlanning() {
  const { seedPlan, contentSeconds } = await imp('planner.mjs');
  const { src, input, splits } = await buildInput();
  const bad = verifyExpansion(src, input);
  if (bad.length) throw new Error(`the expanded beats do not match the source:\n  ${bad.join('\n  ')}`);
  const eligibleKeys = new Set(input.scenes.map((s) => s.id));
  const beats = {
    schema: 'production-trial-beats/1',
    note: 'Every scene of the real script. status "blocked" = a speaker cue is not in characters.md, so the adapter (which never invents characters) refuses it.',
    scenes: src.scenes.map((s) => ({
      key: s.key, episode: s.episode, heading: s.heading, locationId: s.locationId, music: s.music,
      status: eligibleKeys.has(s.key) ? 'planned' : 'blocked', blockedBy: s.blockedBy,
      beats: s.beats,
    })),
  };
  mkdirSync(join(TRIAL, 'planning'), { recursive: true });
  writeFileSync(join(TRIAL, 'planning', 'beats.json'), JSON.stringify(beats, null, 2));
  writeFileSync(join(TRIAL, 'planning', 'omni-input.json'), JSON.stringify(input, null, 2));
  const plan = seedPlan(input, loadSkeletonParams());
  const ceil = (await imp('protocol.mjs')).paramsOf({}, input);
  const sceneKey = new Map(input.scenes.map((s) => [s.id, s]));
  const all = {
    schema: 'omni-plan/1',
    note: `Mechanical skeleton from planner.seedPlan(): beat ownership + cut seconds + segment PACKING (consecutive beats of one scene share a segment while natural content <= ${ceil.maxContentSeconds}s; never across scenes, a jump in time or place, or the 7-reference-image limit; plus the reserved ~1s natural end hold => <= ${ceil.maxSegmentSeconds}s generated). ${ceil.maxContentSeconds}s is a ceiling, not a target. A beat longer than one cut runs over consecutive cuts (continues: true, same beats). A spoken / voice beat that needs more than ${ceil.maxContentSeconds}s was divided into phrase-bounded parts before this step (see splits). Creative fields live in planning/full-plan/*.mjs.`,
    title: plan.title,
    splits,
    segments: plan.segments.map((s, i) => ({
      allIndex: i + 1, seedId: s.id, scene: s.scene,
      cuts: s.cuts.map((c) => ({ beats: c.beats, seconds: c.seconds, ...(c.continues ? { continues: true } : {}), ...(c.endHold ? { endHold: c.endHold } : {}), characters: c.characters, incidentals: c.incidentals ?? [], props: c.props })),
      beatRange: [Math.min(...s.cuts.map((c) => c.beats[0])), Math.max(...s.cuts.map((c) => c.beats[1]))],
      seconds: s.cuts.reduce((n, c) => n + c.seconds, 0),
      contentSeconds: contentSeconds(s),
      heading: sceneKey.get(s.scene).heading,
    })),
  };
  const audit = await auditSegmentation(src, input, all);
  if (audit.failures.length) throw new Error(`the segmentation does not cover the source exactly:\n  ${audit.failures.join('\n  ')}`);
  all.packing = audit.report;
  writeFileSync(join(TRIAL, 'planning', 'all-segments.json'), JSON.stringify(all, null, 2));
  // the lead's step before the work is divided: what code prepared from the script, and what is a decision (planning/SCENE-NOTES-REPORT.md)
  const notesLines = sceneNotesSummary(writeSceneNotesReport(input, TRIAL, writeFileSync, (d) => mkdirSync(d, { recursive: true })));
  // and where each character stands at the opening of each scene (source/scene-staging.json): the scenes still without a sheet are listed for the lead (planning/POSITION-LOCK-REPORT.md)
  const staging = loadSceneStaging(join(TRIAL, 'source', 'scene-staging.json'), input.scenes, { props: (input.props ?? []).map((p) => p.id), spaces: spatialSpaces() });
  const stagingLines = stagingSummary(writePositionLockReport(input, TRIAL, { lock: null, entries: staging.entries, checks: [], errors: staging.errors }, writeFileSync, (d) => mkdirSync(d, { recursive: true })));
  const r = audit.report;
  return {
    all, input, audit: audit.report,
    summary: [
      `scenes planned ${r.scenesPlanned}/${r.scenesInSource}; accounting: ${r.sourceBeats} source units (of ${r.sourceBeatsAllScenes}) − ${r.splitSourceBeats} divided + ${r.splitParts} phrase-bounded parts = ${r.inputBeatsAfterSplit} units after split = ${r.unitsAssignedToSegments} units assigned to ${r.segments} segments`,
      `packing: ${r.multiBeatSegments} segment(s) hold >1 source beat, ${r.singleBeatSegments} hold one · content <5s ${r.contentDistribution['<5']} · 5–7s ${r.contentDistribution['5-7']} · >7–9s ${r.contentDistribution['>7-9']}${r.contentDistribution['>9-12'] == null ? '' : ` · >9–12s ${r.contentDistribution['>9-12']} · >12s ${r.contentDistribution['>12']}`}`,
      `max content ${r.maxContentSeconds}s (ceiling ${r.contentCeilingSeconds ?? 9}) · max generated ${r.maxTotalSeconds}s (ceiling ${r.totalCeilingSeconds ?? 10}) · every source beat covered exactly once, in order`,
      `reference images per segment (hard limit ${r.referencesPerSegment.limit}): max ${r.referencesPerSegment.max} · exactly ${r.referencesPerSegment.limit}: ${r.referencesPerSegment.segmentsAtLimit} segment(s) · over the limit: ${r.referencesPerSegment.segmentsOverLimit}`,
      ...notesLines,
      ...stagingLines,
    ].join('\n'),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--audit')) {
    // re-audit the planning already on disk against the source, without rewriting anything
    const all = readJson(join(TRIAL, 'planning', 'all-segments.json'));
    buildInput().then(async ({ src, input }) => {
      const a = await auditSegmentation(src, input, all);
      console.log(JSON.stringify(a.report, null, 2));
      console.log(a.failures.length ? `SEGMENTATION AUDIT FAILED\n  ${a.failures.join('\n  ')}` : 'SEGMENTATION AUDIT PASSED — every source beat covered exactly once, in order');
      process.exitCode = a.failures.length ? 1 : 0;
    }).catch((e) => { console.error(`✗ ${e.message}`); process.exitCode = 1; });
  } else writePlanning().then((r) => console.log(r.summary)).catch((e) => { console.error(`✗ ${e.message}`); process.exitCode = 1; });
}
