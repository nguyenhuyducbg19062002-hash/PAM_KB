// Scene staging: where every character stands at the opening of a scene (and after a jump in time or place), recorded ONCE, before the work is divided.
//
//   source/scene-staging.json   OPTIONAL, written by the lead BEFORE the work is divided (a film without the file works exactly as before).
//   { "schema": "scene-staging/1", "scenes": [ { "scene": "EP01-S3", "beat": 1, "origin": "script", "quote": "...", "positions": [ { "who": "<character id of the scene>", "place": "...", "facing": "...", "holding": "..." } ] } ] }
//
// The staging sheet is the anchor of the position lock (skill continuity.mjs): the segment that opens the scene starts from it, and every
// following segment opens on the closing image of the one before it, so nobody moves between shots unless a beat moves them.
//   origin "script"  the script states these positions itself; `quote` must be verbatim text of a beat of the scene
//   origin "ai"      the script is silent; the lead CHOSE a plausible arrangement and said why (`why`). It is a working assumption, never a fact of the
//                    script: the run's report lists every one for the Owner, and the Owner may change it (one place in this file, then run again).
//   design           OPTIONAL (required for every scene on a run pinned with source/direction.json): the scene's directing block, on the sheet of beat 1,
//                    sentences, no checklist: { audience, reveal, space, camera, light, setting?, tempo? } (references/performance.md, "Scene design").
//                    Always the lead's choice (listed for the Owner like an "ai" sheet). Code checks the form and that every @tag in it is real; it reads no meaning,
//                    never prints the block into a prompt, and the positions above stay what the plans execute.
//   design (scene direction, pin source/scene-direction.json): the same block, with the scene's direction as data the plans use:
//                    turns [ { beat, change: information | emotion | power | relationship, what } ]  where the scene changes (may be empty when nothing changes)
//                    axis      the line between the two main subjects and the side the camera stays on (required when the sheet places two or more people)
//                    setups [ { id, shows, position, behind } ]  the few camera set-ups of the scene: id (A, B ...), what it shows, where the camera stands (these words are printed for every cut that uses it), what is really behind the subject
//                    strategy  what the scene leans on (wide, faces, details) and why
//                    end       the image the scene ends on
//                    With these the free sentence `camera` is not required: the set-ups and the strategy replace it. Code checks the form (a turn is a beat of the scene, a set-up has a position, every @tag is real) and reads no meaning.
// Code does not read the positions; it validates the form (scene, characters of the scene, verbatim quote), prints the sheet on every segment of the
// scene, lists the scenes that have none, and checks that the segment that opens at a sheet names every staged character it attaches.

import { existsSync, readFileSync } from 'node:fs';
import { peopleAt, resolveSetupsOfScene, stagingSpaceProblems } from './space.mjs';
import { frameDesignErrors } from './frame-progression.mjs';

// Spatial model (pin source/spatial-model.json, tools/space.mjs): a caller passes { spaces: { <LOC-ID>: space } }. Then a position carries data (at, side, facing),
// a sheet may carry moves (walks) and items (scene objects), a set-up is { id, shows, at, side?, looks, height, framing? } whose position and background are
// generated from the space, and there is no axis sentence (it is computed). Without spaces every rule below is exactly as before.
const SPATIAL_KEYS = new Set(['moves', 'items', 'doors']); // doors: [{ id, state: open | closed | ajar, beat? }] (space.mjs)
const SPATIAL_POS_KEYS = new Set(['at', 'side', 'dist']);
const SPATIAL_SETUP_KEYS = new Set(['at', 'side', 'dist', 'looks', 'height', 'framing', 'over', 'shoulder', 'toward', 'beat']); // a camera placed by at / side / looks, or an over-the-shoulder camera over / shoulder / toward (space.mjs)

const KEYS = new Set(['scene', 'beat', 'origin', 'quote', 'why', 'positions', 'design']);
export const DESIGN_REQUIRED = ['audience', 'reveal', 'space', 'camera', 'light'];
export const DESIGN_KEYS = new Set([...DESIGN_REQUIRED, 'setting', 'tempo', 'emotion', 'axis', 'strategy', 'end']); // emotion: the scene's emotional arc (who carries what in, where it peaks, what it costs), read by the inner-life authors (inner.mjs)
const DESIGN_DATA_KEYS = new Set(['turns', 'setups', 'closest', 'details']); // scene direction: data, not sentences; closest / details: frame progression (frame-progression.mjs)
const DESIGN_MAX = 700;
export const TURN_CHANGES = ['information', 'emotion', 'power', 'relationship'];
export const DIRECTION_TEXT_KEYS = ['axis', 'strategy', 'end'];
const SETUP_KEYS = new Set(['id', 'shows', 'position', 'behind']);
const SETUP_ID_RE = /^[A-Z][A-Z0-9]{0,3}$/;
const POS_KEYS = new Set(['who', 'place', 'facing', 'holding']);
const plain = (s) => String(s ?? '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const filled = (s) => typeof s === 'string' && s.trim().length > 0;
const tagOf = (id) => `@${id}`;

/** @returns {{ entries: object[], errors: string[] }} a missing file is no sheets and no error. `props` = the prop ids of the input (for @PROP tags in a design block). */
export function loadSceneStaging(file, scenes, { props = null, spaces = null } = {}) {
  if (!existsSync(file)) return { entries: [], errors: [] };
  let doc;
  try { doc = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { return { entries: [], errors: [`scene-staging.json is not valid JSON: ${e.message}`] }; }
  const errors = [];
  const byId = new Map((scenes ?? []).map((s) => [s.id, s]));
  const list = Array.isArray(doc.scenes) ? doc.scenes : [];
  if (!Array.isArray(doc.scenes)) errors.push('scene-staging.json has no "scenes" array');
  const seen = new Set();
  list.forEach((e, i) => {
    const tag = `sheet ${i + 1} (${e?.scene ?? '?'} beat ${e?.beat ?? 1})`;
    const bad = (m) => errors.push(`${tag}: ${m}`);
    for (const k of Object.keys(e ?? {})) if (!KEYS.has(k) && !(spaces && SPATIAL_KEYS.has(k))) bad(`unknown field "${k}"`);
    const scene = byId.get(e?.scene);
    if (!scene) return bad(`scene "${e?.scene}" is not a scene of the input`);
    const beat = e.beat == null ? 1 : e.beat;
    if (!Number.isInteger(beat) || beat < 1 || beat > scene.beats.length) return bad(`"beat" must be a whole number inside 1..${scene.beats.length}`);
    if (seen.has(`${e.scene}#${beat}`)) bad('two sheets for the same scene and beat');
    seen.add(`${e.scene}#${beat}`);
    if (e.origin !== 'script' && e.origin !== 'ai') bad('"origin" must be "script" (the script states the positions) or "ai" (the script is silent and the lead chose)');
    if (e.origin === 'script' && !(filled(e.quote) && scene.beats.some((b) => plain(b.text).includes(plain(e.quote))))) bad('origin "script" needs a "quote" that is verbatim text of a beat of the scene');
    if (e.origin === 'ai' && !filled(e.why)) bad('origin "ai" needs "why": what the script leaves open and why this arrangement fits it');
    const pos = Array.isArray(e.positions) ? e.positions : [];
    if (!pos.length && !(e.design && !(scene.characters ?? []).length)) bad('"positions" needs at least one character'); // a scene with nobody in it carries only its design block
    const cast = new Set(scene.characters ?? []);
    const who = new Set();
    for (const p of pos) {
      for (const k of Object.keys(p ?? {})) if (!POS_KEYS.has(k) && !(spaces && SPATIAL_POS_KEYS.has(k))) bad(`unknown position field "${k}"`);
      if (!cast.has(p?.who)) bad(`"${p?.who}" is not a character of scene ${e.scene}`);
      else if (who.has(p.who)) bad(`"${p.who}" appears twice`);
      who.add(p?.who);
      if (!filled(p?.place) && !spaces) bad(`${p?.who}: "place" (where this character stands or sits, relative to a place or a person) is required`);
      for (const k of ['facing', 'holding']) if (p?.[k] != null && !filled(p[k])) bad(`${p?.who}: "${k}" must be text or left out`);
    }
    if (e.design != null) for (const m of designErrors(e.design, scene, beat, props, Boolean(spaces))) bad(m);
    if (spaces) for (const m of stagingSpaceProblems({ ...e, beat }, scene, spaces[scene.location] ?? null, list.filter((x) => x?.scene === e.scene).map((x) => ({ ...x, beat: x.beat == null ? 1 : x.beat })))) bad(m);
  });
  return { entries: errors.length ? [] : list.map((e) => ({ ...e, beat: e.beat == null ? 1 : e.beat })), errors };
}

/** form of a design block: known keys, the five required ones filled, sentences of bounded length, every @tag a character / the location of the scene or a prop of the input */
export function designErrors(d, scene, beat = 1, props = null, spatial = false) {
  const out = [];
  if (typeof d !== 'object' || Array.isArray(d)) return ['"design" must be an object { audience, reveal, space, camera, light, setting?, tempo?, emotion? }'];
  if (beat !== 1) out.push('"design" belongs on the sheet of beat 1 (one block per scene)');
  for (const k of Object.keys(d)) if (!DESIGN_KEYS.has(k) && !DESIGN_DATA_KEYS.has(k)) out.push(`design: unknown field "${k}" (fields: ${[...DESIGN_KEYS, ...DESIGN_DATA_KEYS].join(', ')})`);
  for (const k of DESIGN_REQUIRED) if (!filled(d[k]) && !(k === 'camera' && d.setups != null)) out.push(`design: "${k}" is required (a sentence or two)`);
  const checkTags = (k, v) => {
    for (const t of String(v ?? '').match(/@[A-Z][A-Z0-9-]*[A-Z0-9]/g) ?? []) {
      const id = t.slice(1);
      const ok = id.startsWith('CHAR-') ? (scene.characters ?? []).includes(id) : id.startsWith('LOC-') ? id === scene.location : id.startsWith('PROP-') ? (props ? props.includes(id) : true) : false;
      if (!ok) out.push(`design: "${k}" names ${t}, which is not ${id.startsWith('CHAR-') ? 'a character of the scene' : id.startsWith('LOC-') ? 'the location of the scene' : id.startsWith('PROP-') ? 'a prop of the film' : 'a reference tag'}`);
    }
  };
  const checkText = (k, v) => {
    if (v.length > DESIGN_MAX) out.push(`design: "${k}" is ${v.length} characters (at most ${DESIGN_MAX}: a short block the authors read, not a shot list)`);
    checkTags(k, v);
  };
  if (d.turns != null) {
    if (!Array.isArray(d.turns)) out.push('design: "turns" must be a list of { beat, change, what } (empty when nothing changes in the scene)');
    else {
      const seenBeat = new Set();
      d.turns.forEach((t, i) => {
        const at = `turns[${i + 1}]`;
        if (typeof t !== 'object' || t === null || Array.isArray(t)) { out.push(`design: ${at} must be { beat, change, what }`); return; }
        for (const k of Object.keys(t)) if (!['beat', 'change', 'what'].includes(k)) out.push(`design: ${at} has an unknown field "${k}"`);
        if (!Number.isInteger(t.beat) || t.beat < 1 || t.beat > (scene.beats ?? []).length) out.push(`design: ${at} "beat" must be a beat of the scene, inside 1..${(scene.beats ?? []).length}`);
        else if (seenBeat.has(t.beat)) out.push(`design: two turns at beat ${t.beat}`);
        seenBeat.add(t.beat);
        if (!TURN_CHANGES.includes(t.change)) out.push(`design: ${at} "change" must be one of ${TURN_CHANGES.join(', ')}`);
        if (!filled(t.what)) out.push(`design: ${at} "what" is required (what changes at this beat)`);
        else checkText(`${at}.what`, t.what);
      });
    }
  }
  if (d.setups != null) {
    if (!Array.isArray(d.setups) || !d.setups.length) out.push('design: "setups" must be a list of at least one { id, shows, position, behind }');
    else {
      const ids = new Set();
      d.setups.forEach((s, i) => {
        const at = `setups[${i + 1}]`;
        if (typeof s !== 'object' || s === null || Array.isArray(s)) { out.push(`design: ${at} must be { id, shows, position, behind }`); return; }
        for (const k of Object.keys(s)) if (!SETUP_KEYS.has(k) && !(spatial && SPATIAL_SETUP_KEYS.has(k))) out.push(`design: ${at} has an unknown field "${k}"`);
        if (typeof s.id !== 'string' || !SETUP_ID_RE.test(s.id)) out.push(`design: ${at} "id" must be a short capital name (A, B, C1)`);
        else if (ids.has(s.id)) out.push(`design: two set-ups are called ${s.id}`);
        ids.add(s.id);
        for (const k of spatial ? ['shows'] : ['shows', 'position', 'behind']) { // spatial model: position and behind are generated (space.mjs)
          if (!filled(s[k])) out.push(`design: ${at} "${k}" is required`);
          else checkText(`${at}.${k}`, s[k]);
        }
      });
    }
  }
  out.push(...frameDesignErrors(d, scene)); // closest / details: how close the camera comes (checked when written; required under source/frame-progression.json)
  for (const [k, v] of Object.entries(d)) {
    if (v == null || DESIGN_DATA_KEYS.has(k)) continue;
    if (typeof v !== 'string') { out.push(`design: "${k}" must be text`); continue; }
    checkText(k, v);
  }
  return out;
}

/** the design block of a scene (from its beat-1 sheet), or null */
export const designOf = (entries, sceneId) => (entries ?? []).find((e) => e.scene === sceneId && e.beat === 1 && e.design)?.design ?? null;

/** printable lines of a design block for an author */
export function describeDesign(d) {
  if (!d) return [];
  const label = { audience: 'audience', reveal: 'reveal', space: 'space', camera: 'camera', light: 'light', setting: 'setting', tempo: 'tempo', emotion: 'emotion', axis: 'axis', strategy: 'strategy', end: 'end' };
  const out = [`SCENE DESIGN (the lead choice, for the Owner; carry it out through the cut fields, never print it; ${Array.isArray(d.setups) ? 'each cut names a set-up below or setup: new, with its purpose' : 'a cut that goes against it says why in its note'}):`, ...[...DESIGN_KEYS].filter((k) => filled(d[k])).map((k) => `  ${label[k]}: ${d[k].trim()}`)];
  if (d.closest) out.push(`  closest: beat ${d.closest.beat}, ${d.closest.size}: ${String(d.closest.why ?? '').trim()}`);
  if (Array.isArray(d.details)) for (const x of d.details) out.push(`  detail at beat ${x.beat}: ${String(x.what ?? '').trim()} (${String(x.why ?? '').trim()})`);
  if (Array.isArray(d.turns)) out.push(...(d.turns.length ? d.turns.map((t) => `  turn at beat ${t.beat} (${t.change}): ${String(t.what ?? '').trim()}`) : ['  turns: none, nothing changes in this scene']));
  if (Array.isArray(d.setups)) for (const s of d.setups) out.push(s.position == null && (s.at != null || s.over != null) ? `  set-up ${s.id}: shows ${String(s.shows ?? '').trim()} | ${s.over != null ? `over ${s.over}'s ${s.shoulder} shoulder toward ${s.toward}` : `camera at ${JSON.stringify(s.at).replace(/"/g, '')}${s.side ? ` (${s.side} of it${s.dist != null ? `, ${s.dist} m` : ''})` : ''}, looks ${s.looks}`}, ${s.height ?? ''} (position and background computed from the space: see SPACE above)` : `  set-up ${s.id}: shows ${String(s.shows ?? '').trim()} | camera ${String(s.position ?? '').trim()} | behind the subject ${String(s.behind ?? '').trim()}`);
  return out;
}

/** scene direction: the scenes whose design block lacks what the pin asks for, with what is missing (only meaningful on a run pinned with source/scene-direction.json) */
export function sceneDirectionMissing(input, entries) {
  const rows = [];
  for (const s of input.scenes ?? []) {
    const d = designOf(entries, s.id);
    const missing = [];
    if (!Array.isArray(d?.turns)) missing.push('turns');
    if (!(Array.isArray(d?.setups) && d.setups.length)) missing.push('setups');
    if (!filled(d?.strategy)) missing.push('strategy');
    if (!filled(d?.end)) missing.push('end');
    // the people the sheet places, not the cast of the scene: a person the scene only mentions (a name on a phone) makes no axis
    const placed = (entries ?? []).find((e) => e.scene === s.id && e.beat === 1)?.positions ?? [];
    if (placed.length >= 2 && !filled(d?.axis) && !input?.spatialModel) missing.push('axis'); // spatial model: the axis is computed from the space
    if (input?.frameProgression && (s.characters ?? []).length && !d?.closest) missing.push('closest'); // source/frame-progression.json: where the camera comes closest
    if (missing.length) rows.push({ scene: s.id, missing });
  }
  return rows;
}

/** what the engine reads of the scene direction (input.sceneDirection): the turns and the set-ups of every scene that has them */
export function sceneDirectionInput(entries, { spaces = null, scenes: sceneList = null } = {}) {
  const scenes = {};
  const locOf = new Map((sceneList ?? []).map((s) => [s.id, s.location]));
  for (const e of entries ?? []) {
    if (e.beat !== 1 || !e.design) continue;
    const { turns } = e.design;
    let { setups } = e.design;
    const sp = spaces?.[locOf.get(e.scene)];
    if (sp && Array.isArray(setups)) setups = resolveSetupsOfScene(sp, setups, (b) => peopleAt(sp, entries, e.scene, b).people).setups; // spatial model: position and behind generated from the space
    if (Array.isArray(setups) || Array.isArray(turns)) scenes[e.scene] = { turns: Array.isArray(turns) ? turns.map((t) => ({ beat: t.beat, change: t.change, what: t.what })) : [], setups: Array.isArray(setups) ? setups.map((s) => ({ id: s.id, shows: s.shows, position: s.position, behind: s.behind })) : [] };
  }
  return { on: 1, scenes };
}

/** scenes with no design block (only meaningful on a run pinned with source/direction.json) */
export const designMissing = (input, entries) => (input.scenes ?? []).filter((s) => !designOf(entries, s.id)).map((s) => s.id);

/** the sheets of the scenes a segment's cuts are in */
export function stagingForCuts(entries, cuts, defaultScene) {
  const scenes = new Set((cuts ?? []).map((c) => c.scene ?? defaultScene));
  return (entries ?? []).filter((e) => scenes.has(e.scene));
}

/** one printable line for an author */
export function describeStaging(e) {
  const w = (v) => (Array.isArray(v) ? `[${v.join(', ')}]` : v);
  const who = e.positions.map((p) => `${tagOf(p.who)} ${p.place ?? ''}${p.at != null ? ` [at ${w(p.at)}${p.side ? ` ${p.side} of it${p.dist != null ? ` ${p.dist} m` : ''}` : ''}]` : ''}${p.facing ? `, facing ${w(p.facing)}` : ''}${p.holding ? `, holding ${p.holding}` : ''}`.replace(/ {2,}/g, ' ')).join('; ');
  const moves = (e.moves ?? []).map((m) => `beat ${m.beat}: ${tagOf(m.who)} walks to ${w(m.to)}${m.side ? ` (${m.side} of it${m.dist != null ? ` ${m.dist} m` : ''})` : ''}${m.via ? ` via ${w(m.via)}` : ''}${m.facing ? `, then faces ${w(m.facing)}` : ''}`);
  const items = (e.items ?? []).map((x) => `${x.id ?? x.what}${x.propId ? ` [@${x.propId}]` : ''} at ${x.at}${(x.moves ?? []).map((m) => `, beat ${m.beat}: to ${m.to}`).join('')}`);
  const doors = (e.doors ?? []).map((d) => `${d.id} ${d.state}${d.beat != null ? ` during beat ${d.beat}` : ''}`);
  const origin = e.origin === 'script' ? 'the script states it' : `AI-CHOSEN, the script is silent (${e.why})`;
  return `STAGING [${e.origin}] ${e.beat === 1 ? 'opening of the scene' : `from beat ${e.beat}`}: ${who}${moves.length ? ` | moves: ${moves.join('; ')}` : ''}${items.length ? ` | scene objects: ${items.join('; ')}` : ''}${doors.length ? ` | doors: ${doors.join('; ')}` : ''} | ${origin} | the segment that opens here starts from exactly this; every later segment opens on the closing image of the one before it`;
}

/** scenes with two or more characters and no sheet, the sheets the lead chose, the sheets the script states */
export function stagingCoverage(input, entries) {
  const has = new Set((entries ?? []).map((e) => e.scene));
  const missing = (input.scenes ?? []).filter((s) => (s.characters ?? []).length >= 2 && !has.has(s.id)).map((s) => s.id);
  return { missing, ai: (entries ?? []).filter((e) => e.origin === 'ai'), script: (entries ?? []).filter((e) => e.origin === 'script') };
}

/**
 * For each segment whose first cut starts at a sheet: the staged characters it attaches but its opening state does not name.
 * @param fns { openingOf, castTags } from the skill (passed in so this module stays free of the skill's path)
 */
export function stagingChecks(input, plan, entries, fns) {
  const rows = [];
  for (const seg of plan?.segments ?? []) {
    const first = (seg.cuts ?? []).find((c) => c?.continues !== true && Array.isArray(c.beats));
    if (!first) continue;
    const e = (entries ?? []).find((x) => x.scene === seg.scene && x.beat === first.beats[0]);
    if (!e) continue;
    const cast = fns.castTags(input, seg);
    const opening = String(seg.startState ?? '');
    const missing = e.positions.map((p) => tagOf(p.who)).filter((t) => cast.has(t) && !opening.includes(t));
    rows.push({ id: seg.id, scene: e.scene, beat: e.beat, origin: e.origin, missing });
  }
  return rows;
}

/**
 * planning/POSITION-LOCK-REPORT.md + .json: what the lock did, which scenes have no staging sheet, which sheets the lead chose for the Owner.
 * Deterministic (no timestamp). writeFile (path, text) and mkdir (dir) are passed in.
 */
export function writePositionLockReport(input, trialRoot, { lock, entries, checks, errors = [] }, writeFile, mkdir) {
  const cov = stagingCoverage(input, entries);
  const stale = (checks ?? []).filter((c) => c.missing.length);
  const direction = Number(input?.direction) >= 1; // source/direction.json: every scene owes a design block
  const noDesign = direction ? designMissing(input, entries) : [];
  const sceneDirection = input?.sceneDirection ? sceneDirectionMissing(input, entries) : null; // source/scene-direction.json: every scene owes turns, set-ups, strategy, end (and an axis with two or more people)
  const designs = (entries ?? []).filter((e) => e.design);
  const report = {
    schema: 'position-lock-run/1', lock: lock?.on ? lock.counts : { on: false },
    staging: { sheets: (entries ?? []).length, script: cov.script.length, ai: cov.ai.length, scenesWithoutSheet: cov.missing.length, openingsMissingStagedCharacters: stale.length, fileErrors: errors },
    replaced: (lock?.rows ?? []).filter((r) => r.changed).map((r) => ({ id: r.id, from: r.carriedFrom, authorOpening: r.authorOpening })),
    missing: cov.missing, openingChecks: stale,
    ...(direction ? { designMissing: noDesign, designs: designs.length } : {}),
    ...(sceneDirection ? { sceneDirectionMissing: sceneDirection } : {}),
  };
  const md = [
    '# Position lock report', '',
    lock?.on
      ? `Lock ON · ${lock.counts.carried} of ${lock.counts.segments} segments open on the previous closing image (${lock.counts.partial ?? 0} by clause, ${lock.counts.replaced} author opening(s) replaced) · ${lock.counts.keptOwnOpening} open a scene, jump or look of their own · ${lock.counts.keptForSafety} kept the author's opening (cast differs)`
      : Number(input?.positionLock) >= 1
        ? 'Lock ON for this run: what it did is written when the plans are built (the full build rewrites this report).'
        : 'Lock OFF for this run (source/position-lock.json pins it, or the input predates it).',
    `Staging sheets ${(entries ?? []).length} (script ${cov.script.length}, AI-chosen ${cov.ai.length}) · scenes with 2+ characters and no sheet ${cov.missing.length}${errors.length ? ` · FILE ERRORS ${errors.length}` : ''}`, '',
    ...(errors.length ? ['## scene-staging.json is not valid (its sheets are not used until fixed)', '', ...errors.map((e) => `- ${e}`), ''] : []),
    '## Lead, before the work is divided', '',
    'Record in `source/scene-staging.json` where each character stands at the opening of every scene listed under "Scenes without a sheet" (and after a jump in time or place when the place changes).',
    'Where the script states it, copy it (`origin: "script"`, with the quote). Where the script is silent, CHOOSE one plausible arrangement and say why (`origin: "ai"`): the plans, shot after shot, then keep it; do not leave it to each author to guess.', '',
    `## Scenes without a sheet (${cov.missing.length})`, '', ...(cov.missing.length ? cov.missing.map((s) => `- ${s}`) : ['None.']), '',
    `## Sheets chosen by the AI where the script is silent (${cov.ai.length}) — for the Owner`, '',
    ...(cov.ai.length ? cov.ai.map((e) => `- ${e.scene} beat ${e.beat}: ${e.positions.map((p) => `@${p.who} ${p.place}${p.facing ? `, facing ${p.facing}` : ''}`).join('; ')} (${e.why})`) : ['None.']), '',
    ...(direction ? [
      `## Scenes without a design block (${noDesign.length})`, '',
      'source/direction.json is pinned: every scene carries ONE `design` block on its beat-1 sheet (references/performance.md, "Scene design"). It is the lead choice, listed here for the Owner; the plans carry it out.', '',
      ...(noDesign.length ? noDesign.map((x) => `- ${x}`) : ['None.']), '',
      `## Design blocks (${designs.length}) — for the Owner`, '',
      ...(designs.length ? designs.flatMap((e) => [`- ${e.scene}:`, ...[...DESIGN_KEYS].filter((k) => filled(e.design[k])).map((k) => `  - ${k}: ${e.design[k].trim()}`), ...(Array.isArray(e.design.turns) ? e.design.turns.map((t) => `  - turn at beat ${t.beat} (${t.change}): ${String(t.what ?? '').trim()}`) : []), ...(Array.isArray(e.design.setups) ? e.design.setups.map((s) => (s.position == null && s.at != null ? `  - set-up ${s.id}: shows ${String(s.shows ?? '').trim()}; camera at ${s.at}${s.side ? ` (${s.side} of it)` : ''}, looks ${s.looks}, ${s.height ?? ''} (position computed from the space)` : `  - set-up ${s.id}: shows ${String(s.shows ?? '').trim()}; camera ${String(s.position ?? '').trim()}; behind the subject ${String(s.behind ?? '').trim()}`)) : [])]) : ['None.']), '',
    ] : []),
    ...(sceneDirection ? [
      `## Scenes whose direction is incomplete (${sceneDirection.length})`, '',
      'source/scene-direction.json is pinned: the design block of every scene also carries `turns`, `setups`, `strategy`, `end` and, with two or more characters, `axis`.', '',
      ...(sceneDirection.length ? sceneDirection.map((r) => `- ${r.scene}: ${r.missing.join(', ')}`) : ['None.']), '',
    ] : []),
    `## Openings that miss a staged character (${stale.length})`, '',
    ...(stale.length ? stale.map((c) => `- ${c.id} (${c.scene} beat ${c.beat}): the opening state does not name ${c.missing.join(', ')}, who stand in the sheet and are attached in this segment`) : ['None.']), '',
    `## Author openings replaced by the previous closing image (${report.replaced.length})`, '',
    'The BLOCKING of each was written against the author\'s opening: read it once and make the two agree.', '',
    ...(report.replaced.length ? report.replaced.map((r) => `- ${r.id} (closing of ${r.from}): author's opening was "${r.authorOpening}"`) : ['None.']), '',
  ].join('\n');
  mkdir(`${trialRoot}/planning`);
  writeFile(`${trialRoot}/planning/position-lock-report.json`, `${JSON.stringify(report, null, 2)}\n`);
  writeFile(`${trialRoot}/planning/POSITION-LOCK-REPORT.md`, md);
  return report;
}

/** the lines a run prints about the staging sheets (empty when there is nothing to say) */
export function stagingSummary(report) {
  if (!report) return [];
  const s = report.staging;
  const out = [`STAGING: ${s.sheets} sheet(s) (${s.script} from the script, ${s.ai} AI-chosen where the script is silent), ${s.scenesWithoutSheet} scene(s) with 2+ characters and no sheet - planning/POSITION-LOCK-REPORT.md`];
  for (const e of s.fileErrors ?? []) out.push(`  scene-staging.json: ${e}`);
  if (s.openingsMissingStagedCharacters) out.push(`  ${s.openingsMissingStagedCharacters} opening state(s) do not name a staged character they attach`);
  return out;
}
