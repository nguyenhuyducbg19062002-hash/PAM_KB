import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const all = JSON.parse(readFileSync('planning/all-segments.json', 'utf8'));
const input = JSON.parse(readFileSync('planning/omni-input.json', 'utf8'));
const sc = new Map(input.scenes.map((s) => [s.id, s]));
const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const { looksStartingAt, openingOf } = await import(pathToFileURL(join(SKILL, 'planner.mjs')).href);
const TOOLS = dirname(fileURLToPath(import.meta.url));
const { cameraSentences, decisionsForCuts, describeDecision, describeNote, loadEffectiveSceneNotes, notesForCuts } = await import(pathToFileURL(join(TOOLS, 'scene-notes.mjs')).href);
const sceneNotes = loadEffectiveSceneNotes(join(TOOLS, '..', 'source', 'scene-notes.json'), input.scenes);
const { describeStaging, loadSceneStaging, stagingForCuts } = await import(pathToFileURL(join(TOOLS, 'scene-staging.mjs')).href);
const staging = loadSceneStaging(join(TOOLS, '..', 'source', 'scene-staging.json'), input.scenes);
for (const e of staging.errors) console.log(`SCENE-STAGING ERROR (sheets are not shown until fixed): ${e}`);
for (const e of sceneNotes.errors) console.log(`SCENE-NOTES ERROR (notes are not shown until fixed): ${e}`);
for (const idx of process.argv.slice(2).map(Number)) {
  const s = all.segments.find((x) => x.allIndex === idx);
  const scene = sc.get(s.scene);
  console.log(`\n=== all#${idx} ${s.scene} ${scene.heading} | loc ${scene.location} | scene cast ${scene.characters.map((c) => c.replace('CHAR-', '')).join(',')} | props ${scene.props.map((c) => c.replace('PROP-', '')).join(',')}`);
  const opening = openingOf(input, s);
  if (opening) console.log(`  OPENING: opens ${opening === 'scene' ? 'a new scene' : 'after a jump in time or place'}, not where the segment before it ends. startState / blocking describe this place (${scene.location}); do NOT copy the previous endState.`);
  for (const l of looksStartingAt(input, scene, s.beatRange[0])) console.log(`  NEW LOOK: opens the look ${l.outfit.id} of ${l.who}; the plan needs appearanceChange.`);
  // an auto camera note is already printed under its beat below
  for (const n of notesForCuts(sceneNotes.notes, s.cuts, s.scene).filter((x) => !(x.origin === 'auto' && x.kind === 'camera-placement'))) console.log(`  ${describeNote(n)}`);
  for (const e of stagingForCuts(staging.entries, s.cuts, s.scene)) console.log(`  ${describeStaging(e)}`);
  for (const d of decisionsForCuts(sceneNotes.decisions, s.cuts, s.scene)) console.log(`  ${describeDecision(d)}`);
  for (const [ci, c] of s.cuts.entries()) {
    console.log(`  cut${ci + 1} beats ${c.beats} ${c.seconds}s chars[${c.characters.map((x) => x.replace('CHAR-', '')).join(',')}] props[${c.props.map((x) => x.replace('PROP-', '')).join(',')}]`);
    for (let n = c.beats[0]; n <= c.beats[1]; n++) {
      const b = scene.beats[n - 1];
      console.log(`     ${n}. ${b.kind === 'line' ? `${(b.speaker ?? b.label ?? 'INCIDENTAL').replace('CHAR-', '')}${b.voiceover ? '(VO)' : ''}${b.channel ? `(${b.channel})` : ''}: "${b.text}"` : b.kind === 'voice' ? `[${b.voice.toUpperCase()}${b.speaker ? ` ${b.speaker.replace('CHAR-', '')}` : ''} — export only, never in the prompt]: "${b.text}"` : b.text}`);
      if (b.kind === 'action') for (const t of cameraSentences(b.text)) console.log(`        ^ CAMERA LANGUAGE (not a body orientation, an action or an event): "${t}"`);
    }
  }
}
