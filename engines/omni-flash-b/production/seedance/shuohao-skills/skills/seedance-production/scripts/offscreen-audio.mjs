// Source declarations for omni-prompt/2 (read by the story's build-input; the compiler only ever sees the result on the input).
//
//   source/prompt-builder.json   { "schema": "prompt-builder/1", "promptBuilder": "omni-prompt/2" }
//       The explicit opt-in of a NEW script. Absent → the job stays legacy (omni-prompt/1) and compiles exactly as before.
//   source/offscreen-audio.json  how every unseen phone / speakerphone / off-screen voice is heard in the VIDEO (see protocol VOICE_MODES):
//       { "schema": "offscreen-audio/1",
//         "speakers": { "CHAR-ETHAN": { "voice": "male", "basis": "characters.md: he/him" } },          optional per-speaker voice, reused by lines
//         "lines": [ { "scene": "EP01-S1", "beat": 4, "mode": "clear" | "indistinct" | "signal",
//                      "voice": "male" | "female" | "unspecified", "trait": "older", "basis": "where the story says who speaks",
//                      "evidence": [ { "beat": 3, "quote": "verbatim words of a source beat" } ] } ] }
//   Nothing is inferred or defaulted: a diegetic unseen voice without an entry is reported by the gates as NEEDS CLARIFICATION.

import { existsSync, readFileSync } from 'node:fs';
import { audioProblems } from './adapter.mjs';
import { PROMPT_BUILDERS, PROMPT_BUILDER_LEGACY, isAudibleChannel } from './protocol.mjs';

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

/** source/prompt-builder.json → the opted-in builder version, or undefined (legacy). */
export function loadPromptBuilder(file) {
  if (!existsSync(file)) return undefined;
  const v = readJson(file).promptBuilder;
  if (!PROMPT_BUILDERS.includes(v)) throw new Error(`prompt-builder: "${v}" must be one of ${PROMPT_BUILDERS.join('/')}`);
  return v === PROMPT_BUILDER_LEGACY ? undefined : v;
}

/**
 * source/offscreen-audio.json → Map("sceneKey#beat" → audio). Every entry must point at a spoken line of the source that is a diegetic unseen voice
 * (`channelOf(scene, beat)` is a phone / speakerphone / off-screen channel); a quote in `evidence` must be verbatim source text.
 * @param scenes    source scenes ({ key, beats: [{ kind, speaker, text, voiceover, ... }] })
 * @param channelOf (scene, beat) → the beat's channel as the pipeline will route it (script cue, dialogue-channels.json …) or null
 */
// scriptedClear (pin source/scripted-voices.json; PAM test the-recipe-box 004, 2026-12-08): a line the script writes out in words, said by a character of the
// cast, is heard in the video with its words (mode clear). Declared "indistinct", the video model was asked for an audible phone voice with no words and
// invented its own ("Rosa, please. You need to come home right now…" for "Girls. Come home. Both of you. Now.") — dialogue the script never had.
export function loadOffscreenAudio(scenes, channelOf, file, { scriptedClear = false } = {}) {
  const out = new Map();
  if (!existsSync(file)) return out;
  const doc = readJson(file);
  const bySceneKey = new Map(scenes.map((s) => [s.key, s]));
  for (const e of doc.lines ?? []) {
    const tag = `offscreen-audio: ${e.scene} beat ${e.beat}`;
    const scene = bySceneKey.get(e.scene);
    const beat = scene?.beats[e.beat - 1];
    if (!beat || beat.kind !== 'line') throw new Error(`${tag} is not a spoken line of the source`);
    // a source "X'S VOICE" cue (beat.voiceover) reaches the adapter as a diegetic off_screen line: `channelOf` already says so
    if (!isAudibleChannel(channelOf(scene, beat) ?? 'on_screen')) throw new Error(`${tag}: only a phone / speakerphone / off-screen spoken line can carry an audio declaration`);
    for (const ev of e.evidence ?? []) if (!scene.beats[ev.beat - 1]?.text.includes(ev.quote)) throw new Error(`${tag}: evidence beat ${ev.beat} does not contain "${ev.quote}"`);
    const fromSpeaker = beat.speaker ? doc.speakers?.[beat.speaker] : null;
    const audio = { mode: e.mode, ...(e.voice ?? fromSpeaker?.voice ? { voice: e.voice ?? fromSpeaker.voice } : {}), ...(e.trait ? { trait: e.trait } : {}), ...(e.basis ?? fromSpeaker?.basis ? { basis: e.basis ?? fromSpeaker.basis } : {}) };
    const bad = audioProblems(audio);
    if (scriptedClear && audio.mode !== 'clear' && beat.speaker && /\p{L}/u.test(String(beat.text ?? '')))
      bad.push(`the script writes this line out in words ("${String(beat.text).slice(0, 40)}…") and ${beat.speaker} says it: it must be heard with its words, mode "clear" (an "indistinct" voice is drawn by the video model with words it invents; "indistinct" is only for a voice the script gives no words)`);
    if (bad.length) throw new Error(`${tag}: ${bad.join('; ')}`);
    if (out.has(`${e.scene}#${e.beat}`)) throw new Error(`${tag}: declared twice`);
    out.set(`${e.scene}#${e.beat}`, audio);
  }
  return out;
}
