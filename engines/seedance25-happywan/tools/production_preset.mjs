#!/usr/bin/env node
// Operator tool (not a pipeline step): set a NEW film (made by `init`, checked by `overview`) to the production
// setup: every scene of the script, episode-packing segmenter with clips (render units packed toward 30 s across
// scene cuts, Owner 2026-11-29), the render route, and "pipeline": "director/1" (the one
// architecture src/cli.mjs runs).
// Changes only these film.json fields; refuses once any contract exists, so a locked film is never touched.
//
// --route <id> (config/routes.json; default 888api-30img, Owner 2026-12-13): the render route. The film's clip image limit is the
// route's max_images. A route whose longest render (max_render_s) is not 30 s also sets the segment length
// (segment.max_s) and scales the two packing limits that were set for 30 s to the same density per second: speech
// (24 s in 30 s) and the prompt budget (6 500 characters, of which the prompt model's fixed base does not grow with
// length). A route's optional "packing" (max_segments, cross_episode, prompt_chars; prompt_chars null = no prompt
// cap) is copied too. Default route 888api-30img (Owner 2026-12-13): a 888API model with 30 images, no prompt cap,
// up to 4 scenes per clip, clips across episodes. --route 888api-manual-ui gives the setup of zip v3 (10 images,
// 2 scenes, prompt 6 500).
//
// PAM Studio (2026-12-24, v6): --max-s N (10..route max_render_s) makes the film's clips shorter than the route's longest
// render (segment and clip length N s; speech and prompt limits scaled the same way). Only this option is PAM's.
//
//   node tools/production_preset.mjs films/<slug> [--route <id>] [--max-s N]     (an old command's --dna <value> is accepted and not used)
import { dirname, join, resolve } from 'node:path';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { exists, readJSON, writeJSON } from '../src/util.mjs';
import { PACKING_DEFAULTS } from '../src/segment.mjs';

const args = process.argv.slice(2);
const ri = args.indexOf('--route');
const ROUTE = ri >= 0 ? args[ri + 1] : '888api-30img';
const mi = args.indexOf('--max-s');
const MAX_S = mi >= 0 ? Number(args[mi + 1]) : null;
const filmDir = args.find((a, i) => !a.startsWith('--') && !['--route', '--dna', '--max-s'].includes(args[i - 1]));
if (!filmDir || !ROUTE) { console.error('usage: node tools/production_preset.mjs films/<slug> [--route <id>]'); process.exit(1); }
if (args.includes('--dna')) console.log('--dna is not used any more: the direction reads the script, the characters and the scene, not a genre DNA');
const filmPath = join(filmDir, 'film.json'); const scriptPath = join(filmDir, 'work', 'script.json');
if (!exists(filmPath)) { console.error(`${filmPath} not found: run init first`); process.exit(1); }
if (!exists(scriptPath)) { console.error(`${scriptPath} not found: run overview first`); process.exit(1); }
const contracts = join(filmDir, 'contracts');
if (exists(contracts) && readdirSync(contracts).some((f) => f.endsWith('.json'))) { console.error('contracts already exist: the preset is only for a new film'); process.exit(1); }
const routes = readJSON(join(resolve(dirname(fileURLToPath(import.meta.url)), '..'),'config', 'routes.json')).routes;
if (!routes[ROUTE]) { console.error(`route ${ROUTE} not in config/routes.json`); process.exit(1); }

const film = readJSON(filmPath);
const scenes = readJSON(scriptPath).scenes.map((s) => s.key);
if (!scenes.length) { console.error('the script has no scene'); process.exit(1); }
film.scenes = scenes;
film.segment = { ...film.segment, algorithm: 'episode-packing' };
// The clip prompt budget is the segmenter's (PACKING_DEFAULTS in src/segment.mjs), not written here (2026-12-11).
const route = routes[ROUTE];
const pk = route.packing || {};
film.clips = { max_segments: pk.max_segments ?? 2, max_images: route.max_images, ...(pk.cross_episode ? { cross_episode: true } : {}), ...(film.clips || {}) };
const BASE_S = 30; // the render length PACKING_DEFAULTS's limits were set for
if (MAX_S !== null && !(Number.isInteger(MAX_S) && MAX_S >= 10 && MAX_S <= (route.max_render_s || BASE_S))) { console.error(`--max-s must be a whole number from 10 to ${route.max_render_s || BASE_S}`); process.exit(1); }
const maxS = MAX_S ?? route.max_render_s;
if (maxS && maxS !== BASE_S) {
  const k = maxS / BASE_S; const L = PACKING_DEFAULTS.limits; const base = PACKING_DEFAULTS.prompt_model.base;
  film.segment.max_s = maxS;
  film.segment.packing = { ...(film.segment.packing || {}), limits: { speech_s: Math.round(L.speech_s * k), prompt_chars: Math.round((base + (L.prompt_chars - base) * k) / 100) * 100, ...(film.segment.packing?.limits || {}) } };
}
// A route's own prompt budget (route.packing.prompt_chars, an Owner decision; null = no cap) wins over the scaled one.
if (pk.prompt_chars !== undefined) film.segment.packing = { ...(film.segment.packing || {}), limits: { ...(film.segment.packing?.limits || {}), prompt_chars: pk.prompt_chars } };
film.render = { ...film.render, route: ROUTE, ...(MAX_S !== null ? { max_s: maxS } : {}) };
film.pipeline = 'director/1';
writeJSON(filmPath, film);
console.log(`${filmPath}: ${scenes.length} scenes, episode-packing + clips (${film.segment.max_s ?? 30} s, ${film.clips.max_images} images, ${film.clips.max_segments} scenes${film.clips.cross_episode ? ' across episodes' : ''}${film.segment.packing?.limits ? `${film.segment.packing.limits.speech_s != null ? `, speech ${film.segment.packing.limits.speech_s} s` : ''}, prompt ${film.segment.packing.limits.prompt_chars ?? 'no cap'}${film.segment.packing.limits.prompt_chars == null ? '' : ' chars'}` : ''}), pipeline director/1, route ${ROUTE}`);
