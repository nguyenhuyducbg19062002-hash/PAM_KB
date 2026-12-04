// Author helper: print canonical segments (by allIndex range) with the exact input the gates use.
//   node tools/_show-full.mjs 11 27            segments 11..27
//   node tools/_show-full.mjs 40               one segment
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const TRIAL = resolve(TOOLS, '..');
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const { looksStartingAt, openingOf } = await import(pathToFileURL(join(SKILL, 'planner.mjs')).href);
const { cueKindOf, paramsOf } = await import(pathToFileURL(join(SKILL, 'protocol.mjs')).href);
const { buildInput } = await import(pathToFileURL(join(TOOLS, 'build-input.mjs')).href);
const { cameraSentences, decisionsForCuts, describeDecision, describeNote, loadEffectiveSceneNotes, notesForCuts } = await import(pathToFileURL(join(TOOLS, 'scene-notes.mjs')).href);
const manifest = JSON.parse(readFileSync(join(TRIAL, 'assets', 'asset-manifest.json'), 'utf8'));
const references = Object.fromEntries(manifest.assets.map((a) => [a.id, a.expectedReferenceFile]));
const { input } = await buildInput({ references });
const all = JSON.parse(readFileSync(join(TRIAL, 'planning', 'all-segments.json'), 'utf8'));
const sceneNotes = loadEffectiveSceneNotes(join(TRIAL, 'source', 'scene-notes.json'), input.scenes);
const { describeDesign, describeStaging, designOf, loadSceneStaging, stagingForCuts } = await import(pathToFileURL(join(TOOLS, 'scene-staging.mjs')).href);
const { spatialSpaces } = await import(pathToFileURL(join(TOOLS, 'build-input.mjs')).href);
const { arrangementOf, cameraShot, describeSpace, dirOf, itemsAt, peopleAt } = await import(pathToFileURL(join(TOOLS, 'space.mjs')).href);
const spaces = spatialSpaces(); // source/spatial-model.json: the space of the place is data (tools/space.mjs)
const staging = loadSceneStaging(join(TRIAL, 'source', 'scene-staging.json'), input.scenes, { props: (input.props ?? []).map((p) => p.id), spaces });
// the location's fixed space (tools/spec-locations.mjs: LOCATION_LAYOUT, anchors, the one lighting state of its reference image) and the scene's design block reach the authors here; neither is printed into a prompt
const locSpec = await (async () => { try { const m = await import(pathToFileURL(join(TOOLS, 'spec-locations.mjs')).href); return { list: m.LOCATIONS ?? [], layout: m.LOCATION_LAYOUT ?? {} }; } catch { return { list: [], layout: {} }; } })();
const LAYERS = ['structure', 'decor', 'use'];
function describeLocation(id, scene) {
  const l = locSpec.list.find((x) => x.id === id);
  const lay = locSpec.layout[id];
  if (!l && !lay) return [];
  if (spaces && l?.space) return describeSpace(l, { setups: designOf(staging.entries, scene.id)?.setups ?? [], people: (b) => peopleAt(l.space, staging.entries, scene.id, b).people, castOrder: scene.characters }).map((x) => `      ${x}`).concat(l.light ? [`        reference image lighting state: ${l.light}${scene?.time ? ` · this scene: ${scene.time}` : ''} (when they differ, the scene's light wins: say it in the design block and in every cut's lighting)`] : []);
  const out = [`      LOCATION ${id} (fixed space of the reference image; use the same words for places, distances and what is behind people):`];
  if (lay) out.push(`        layout: near ${lay.near} · far ${lay.far} · left ${lay.left} · right ${lay.right} · centre ${lay.center} · interaction zone ${lay.zone} (left/right as seen from the near side looking far)`);
  const anchors = (l?.anchors ?? []).map((a) => `${a[0]}: ${a[1]}${a[2] === 'inferred' ? ' (inferred)' : ''}`);
  if (anchors.length) out.push(`        landmarks: ${anchors.join(' · ')}`);
  for (const k of LAYERS) if (l?.[k]) out.push(`        ${k === 'structure' ? 'structure (never changes)' : k === 'decor' ? 'stable dressing (same in every angle)' : 'state of use (who uses it, what was going on)'}: ${typeof l[k] === 'object' ? ['by', 'for', 'before', 'traces'].filter((x) => l[k][x]).map((x) => `${x} ${l[k][x]}`).join(' · ') : l[k]}`);
  if (l?.light) out.push(`        reference image lighting state: ${l.light}${scene?.time ? ` · this scene: ${scene.time}` : ''} (when they differ, the scene's light wins: say it in the design block and in every cut's lighting)`);
  return out;
}
for (const e of staging.errors) console.log(`SCENE-STAGING ERROR (sheets are not shown until fixed): ${e}`);
for (const e of sceneNotes.errors) console.log(`SCENE-NOTES ERROR (notes are not shown until fixed): ${e}`);
{ const { briefWarning } = await import(pathToFileURL(join(TOOLS, 'pipeline.mjs')).href); const w = briefWarning(); if (w) console.log(w); }
const sc = new Map(input.scenes.map((s) => [s.id, s]));
const from = Number(process.argv[2]);
const to = Number(process.argv[3] ?? from);
let lastScene = null;
for (const s of all.segments) {
  if (s.allIndex < from || s.allIndex > to) continue;
  const scene = sc.get(s.scene);
  if (s.scene !== lastScene) {
    console.log(`\n##### ${s.scene} · ${scene.heading} · ${scene.time} · location ${scene.location}`);
    console.log(`      scene cast: ${scene.characters.join(' ')}`);
    console.log(`      scene props: ${scene.props.join(' ') || '(none)'}`);
    for (const l of describeLocation(scene.location, scene)) console.log(l);
    for (const l of describeDesign(designOf(staging.entries, s.scene))) console.log(`      ${l}`);
    lastScene = s.scene;
  }
  console.log(`\n=== ${s.seedId} (allIndex ${s.allIndex}) beats ${s.beatRange[0]}-${s.beatRange[1]} · ${s.seconds}s`);
  if (input.innerLife) console.log(`      INNER LIFE: for every person who acts here write inner (feeling, want, hides, level, to) and a level on each of their performance entries. ${openingOf(input, s) ? 'This segment opens its own scene or jump: write the opening feeling and level yourself.' : 'This segment continues the one before: its opening feeling and level are the previous segment\'s inner.to (the lock copies them), so write the cut levels from there.'}`);
  const opening = openingOf(input, s);
  const sp = spaces?.[scene.location];
  if (sp) {
    const { people, moving } = peopleAt(sp, staging.entries, s.scene, s.beatRange[0], s.beatRange[1]);
    const where = Object.entries(people).map(([w, x]) => `@${w} at (${x.p.map((v) => v.toFixed(1)).join(', ')})${x.facingRef ? ` facing ${Array.isArray(x.facingRef) ? `[${x.facingRef}]` : x.facingRef}${x.facing ? ` (${dirOf(x.facing)})` : ''}` : ''}${moving.has(w) ? ' (walks during this segment)' : ''}`);
    const setups = designOf(staging.entries, s.scene)?.setups ?? [];
    console.log(`      PLACES when this segment starts (staging sheet + moves; metres, x east from the west wall, y north from the south wall): ${where.join('; ') || 'nobody placed'}`);
    const things = itemsAt(sp, staging.entries, s.scene, s.beatRange[0], people);
    if (things.length) console.log(`      SCENE OBJECTS when this segment starts (staging items; a medium or wide cut that sees one gets it named after its composition, a close shot does not): ${things.map((x) => (x.holder ? `${x.what} held by @${x.holder}` : `${x.what} ${x.on}`)).join('; ')}`);
    for (const su of setups) { const r = cameraShot(sp, su, people); console.log(r.error ? `        set-up ${su.id}: cannot be placed now (${r.error})` : `        from set-up ${su.id}: ${arrangementOf(r.frame, scene.characters)} · background ${r.background}`); }
  }
  if (opening) console.log(`      OPENING: this segment opens ${opening === 'scene' ? 'a new scene' : 'after a jump in time or place'}, not where the segment before it ends. startState / blocking describe the place it opens in (${scene.location}); do NOT copy the previous segment's endState.`);
  for (const l of looksStartingAt(input, scene, s.beatRange[0])) console.log(`      NEW LOOK: this segment opens the look ${l.outfit.id} of ${l.who} (earlier segments wear the previous look). The plan needs appearanceChange: how the new look comes about on screen, in the first cut.`);
  // an auto camera note is already printed under its beat below
  for (const n of notesForCuts(sceneNotes.notes, s.cuts, s.scene).filter((x) => !(x.origin === 'auto' && x.kind === 'camera-placement'))) console.log(`      ${describeNote(n)}`);
  for (const e of stagingForCuts(staging.entries, s.cuts, s.scene)) console.log(`      ${describeStaging(e)}`);
  for (const d of decisionsForCuts(sceneNotes.decisions, s.cuts, s.scene)) console.log(`      ${describeDecision(d)}`);
  for (const [ci, c] of s.cuts.entries()) {
    const cutCeil = Number(input.cutLength?.maxCutSeconds) > 5 ? Math.min(Number(input.cutLength.maxCutSeconds), paramsOf({}, input).maxContentSeconds) : 5;
    const flag = c.seconds - (c.endHold ? Number(c.endHold.seconds) || 0 : 0) > cutCeil ? `  <-- LOCKED SKELETON CUT > ${cutCeil}s (cut-length gate will fail; do not change it)` : '';
    console.log(`  cut ${ci + 1}: beats [${c.beats}] seconds ${c.seconds}${flag}`);
    console.log(`        skeleton suggests characters [${c.characters.join(' ')}] incidentals [${(c.incidentals ?? []).join(' ')}] props [${c.props.join(' ')}]  (a suggestion from name-matching only; you decide who/what is on screen)`);
    for (let n = c.beats[0]; n <= c.beats[1]; n += 1) {
      const b = scene.beats[n - 1];
      const what = b.kind === 'line'
        ? (b.incidental && b.visible
          ? `LINE ${b.speakerLabel} [VISIBLE INCIDENTAL ${b.role}: ${b.descriptor}; no CHAR reference] → OMNI on-screen speech (list ${b.role} in cut.incidentals): ${b.text}`
          : b.incidental
          ? `LINE ${b.speakerLabel} [incidental voice, never visible] → EXTERNAL AUDIO (voice-overlay.xlsx; never in the prompt, never on screen): ${b.text}`
          : `LINE ${b.speaker}${b.split ? ` [part ${b.split.part}/${b.split.of} of one longer speech]` : ''}${b.channel || b.voiceover ? ` (${b.voiceover ? 'voice-over' : b.channel})` : ''}: ${b.text}
              route: ${b.voiceover ? 'EXTERNAL (voice-over)' : b.channel ? `OMNI if ${b.speaker} is listed on screen anywhere in this segment, else EXTERNAL (voice-overlay.xlsx; then do not list or show them — write only what the on-screen characters see and do)` : `OMNI (${b.speaker} must be listed on screen in the cut)`}`)
        : b.kind === 'voice' ? `${b.voice.toUpperCase()}${b.speaker ? ` ${b.speaker}` : ''}${b.split ? ` [part ${b.split.part}/${b.split.of}]` : ''} → EXTERNAL AUDIO (voice-overlay.xlsx; NEVER in the prompt — show the character's reaction, no speech): ${b.text}`
        : `ACTION: ${b.text}`;
      console.log(`        beat ${n} ${what}`);
      const cue = cueKindOf(b);
      if (cue === 'sound') console.log(`              ^ SOUND CUE, not an event: it is the sound of the action just before it or just after it (beats ${n - 1} and ${n + 1}); write it as sfx of that action. It adds no movement, impact or object of its own.`);
      else if (cue) console.log(`              ^ ${cue.toUpperCase()} CUE, not an event: it frames what follows (beat ${n + 1}); no character does anything in it.`);
      else if (b.kind === 'action') for (const t of cameraSentences(b.text)) console.log(`              ^ CAMERA LANGUAGE (not a body orientation, an action or an event): "${t}"`);
    }
  }
}
