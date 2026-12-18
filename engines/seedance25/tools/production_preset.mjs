#!/usr/bin/env node
// Operator tool (not a pipeline step): set a NEW film (made by `init`, checked by `overview`) to the production
// setup: every scene of the script, episode-packing segmenter with clips (render units packed toward 30 s across
// scene cuts, Owner 2026-11-29), world state, Continuity V1.1, render route 888api-30img, and the production
// architecture: Performance DNA ("performance": "dna/1", stage stays dry_run) and object state ("object_state": "v1":
// bridge ops, QC levels, bounded repair, pipeline decisions; ROOT_CAUSE_DEPLOY_REPORT.md). Every new film runs it; the
// old path (no object_state) is kept only for the locked and control films and rollback (README "Pipeline authority").
// Changes only these film.json fields; refuses once any contract exists, so a locked film is never touched.
//
// --route <id> (config/routes.json; default 888api-30img, Owner 2026-12-13): the render route. The film's clip image limit is the
// route's max_images. A route whose longest render (max_render_s) is not 30 s also sets the segment length
// (segment.max_s) and scales the two cut v1 limits that were set for 30 s to the same density per second: speech
// (24 s in 30 s) and the prompt budget (6 500 characters, of which the prompt model's fixed base does not grow with
// length). A route's optional "packing" (max_segments, cross_episode, prompt_chars; prompt_chars null = no prompt
// cap) is copied too. Default route 888api-30img (Owner 2026-12-13): a 888API model with 30 images, no prompt cap,
// up to 4 scenes per clip, clips across episodes. --route 888api-manual-ui gives the setup of zip v3 (10 images,
// 2 scenes, prompt 6 500).
// PAM Studio (2026-12-13): routes 888api-30img and happywan-45s only; --max-s N (10..route max_render_s) makes the film's
// clips shorter than the route's longest render (segment and clip length N s; speech and prompt limits scaled the same way).
//
//   node tools/production_preset.mjs films/<slug> [--route <id>]
import { dirname, join, resolve } from 'node:path';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { exists, readJSON, writeJSON } from '../src/util.mjs';
import { CUT_PACKING } from '../src/segment.mjs';

const args = process.argv.slice(2);
const ri = args.indexOf('--route');
const ROUTE = ri >= 0 ? args[ri + 1] : '888api-30img';
const mi = args.indexOf('--max-s');
const MAX_S = mi >= 0 ? Number(args[mi + 1]) : null;
const filmDir = args.find((a, i) => !a.startsWith('--') && (ri < 0 || i !== ri + 1) && (mi < 0 || i !== mi + 1));
if (!filmDir || !ROUTE) { console.error('usage: node tools/production_preset.mjs films/<slug> [--route <id>]'); process.exit(1); }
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
// The clip prompt budget is the segmenter's (cut v1: CUT_PACKING in src/segment.mjs), not written here (2026-12-11).
const route = routes[ROUTE];
const pk = route.packing || {};
film.clips = { max_segments: pk.max_segments ?? 2, max_images: route.max_images, ...(pk.cross_episode ? { cross_episode: true } : {}), ...(film.clips || {}) };
const BASE_S = 30; // the render length CUT_PACKING's limits were set for
if (MAX_S !== null && !(Number.isInteger(MAX_S) && MAX_S >= 10 && MAX_S <= (route.max_render_s || BASE_S))) { console.error(`--max-s must be a whole number from 10 to ${route.max_render_s || BASE_S}`); process.exit(1); }
const maxS = MAX_S ?? route.max_render_s;
if (maxS && maxS !== BASE_S) {
  const k = maxS / BASE_S; const L = CUT_PACKING.limits; const base = CUT_PACKING.prompt_model.base;
  film.segment.max_s = maxS;
  film.segment.packing = { ...(film.segment.packing || {}), limits: { speech_s: Math.round(L.speech_s * k), prompt_chars: Math.round((base + (L.prompt_chars - base) * k) / 100) * 100, ...(film.segment.packing?.limits || {}) } };
}
// A route's own prompt budget (route.packing.prompt_chars, an Owner decision; null = no cap) wins over the scaled one.
if (pk.prompt_chars !== undefined) film.segment.packing = { ...(film.segment.packing || {}), limits: { ...(film.segment.packing?.limits || {}), prompt_chars: pk.prompt_chars } };
film.render = { ...film.render, route: ROUTE, ...(MAX_S !== null ? { max_s: maxS } : {}) };
film.world_state = true;
film.continuity = 'v1.1';
// The production architecture the header and README promise (2026-12-08: until now the message said so but the two
// fields were never written, so a new film ran on the old path).
film.performance = 'dna/1';
film.object_state = 'v1';
// Cut rhythm (Owner 2026-12-09, docs/CUT_TEST_ROOT_FIX.md): a new film is planned and compiled for the denser cut.
film.cut = 'v1';
// Space first (PAM Studio 2026-12-18, both Seedance routes): every location is one measured space with a 3D overview
// made before its camera views (src/space3d.mjs).
film.space3d = 'v1';
// Script first (PAM Studio 2026-12-18): each shot brief carries its segment's script beats word for word (src/shots.mjs).
film.script_first = 'v1';
writeJSON(filmPath, film);
console.log(`${filmPath}: ${scenes.length} scenes, episode-packing + clips (${film.segment.max_s ?? 30} s, ${film.clips.max_images} images, ${film.clips.max_segments} scenes${film.clips.cross_episode ? ' across episodes' : ''}${film.segment.packing?.limits ? `${film.segment.packing.limits.speech_s != null ? `, speech ${film.segment.packing.limits.speech_s} s` : ''}, prompt ${film.segment.packing.limits.prompt_chars ?? 'no cap'}${film.segment.packing.limits.prompt_chars == null ? '' : ' chars'}` : ''}), world_state, continuity v1.1, performance dna/1, object_state v1, cut v1, space3d, script_first, route ${ROUTE}`);
