#!/usr/bin/env node
// Build the FULL Omni Flash video-prompt batch: every canonical segment in planning/all-segments.json, in canonical order.
//
//   planning/all-segments.json            canonical segment sequence (planner.seedPlan skeleton, packed ≤ 9s content) — every segment, by allIndex
//   planning/full-plan/*.mjs              creative plan for every segment (default export: array of segment plans, keyed by seedId)
//   → video-full/NNN/…                    prompt.txt per segment that passes the gates (+ attachment-map.txt, source.json)
//   → video-full/batch-manifest.json · validation.json · blockers-report.md · voice-overlay.json
//   → assets/all-video-prompts.txt        ONLY when every canonical segment compiled and passed every gate (ONE segment = ONE prompt = ONE physical line: the multiline internal prompt flattened, newline -> space; tools/prompt-flat-format.mjs)
//   → assets/all-video-prompts.xlsx       packaging of the same prompts (STT segment | prompt | Reference IDs)
//   → assets/voice-overlay.xlsx           external audio (ID segment | Nội dung thoại tạo ngoài) — written on every run
//
// Nothing here relaxes a rule: the cut skeleton (beats / seconds / continuation / end hold) is locked and compared with the
// plan, no gate is waived or edited. A segment that fails a gate is reported with its exact gate and gets NO
// prompt.txt (the draft is kept as prompt.DRAFT-GATE-FAILED.txt for inspection and is never exported).
// A source beat too long for one visual cut runs over consecutive cuts (continues: true, same beats): one covered beat, N cuts.
// Every segment closes with the reserved natural end hold; its duration is natural content (<= 9s) + that hold (<= 10s in total).
// Speech routing: a line spoken by a speaker who is visible in the segment is written verbatim into the prompt; internal voice, narration,
// voice-over and every speaker who is not visible in the segment are exported to voice-overlay.xlsx and never enter a prompt. Each speech unit
// has exactly one destination.
//
//   node tools/build-full-video-prompts.mjs                 full build (+ final TXT only when N/N pass)
//   node tools/build-full-video-prompts.mjs --check FILE…   author mode: gate only the segments in the given plan part
//                                                           file(s); every other segment is a blank skeleton placeholder

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { FLAT_SCHEME, encodeFlatLines } from './prompt-flat-format.mjs';
import { overlayRows, overlaySummary, verifyOverlay } from './voice-overlay.mjs';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(TOOLS, '..');
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const OUT = join(TRIAL, 'video-full');
const FINAL = join(TRIAL, 'assets', 'all-video-prompts.txt');
const PARTS_DIR = join(TRIAL, 'planning', 'full-plan');
const imp = (dir, f) => import(pathToFileURL(join(dir, f)).href);
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const writeJson = (p, o) => writeFileSync(p, `${JSON.stringify(o, null, 2)}\n`);
const nn = (n, w = 2) => String(n).padStart(w, '0');

const { auditSegmentation, buildInput, spatialSpaces, verifyExpansion } = await imp(TOOLS, 'build-input.mjs');
const { cutCraftNotes, cutHandsText, cutItemsText, cutPeopleText, cutShot, itemsAt, peopleAt, sceneAxisIssues, segmentSpaceIssues } = await imp(TOOLS, 'space.mjs'); // the spatial model: one geometry for the printed position and the checks of a cut
const { imageKind } = await imp(TOOLS, 'pipeline.mjs');
const { cameraSeatWarnings, gateReport, gateFailures, viewGeometryWarnings } = await imp(SKILL, 'gates.mjs');
const { compilePlan, cutDialogue, finalPrompt } = await imp(SKILL, 'compiler.mjs');
const { castLimitFailures, heardOnlyFailures, heardOnlyPeople } = await imp(SKILL, 'castlimit.mjs');
const { exitTurnIssues } = await imp(SKILL, 'exitturn.mjs');
const { beatSeconds, contentSeconds } = await imp(SKILL, 'planner.mjs');
const { paramsOf } = await imp(SKILL, 'protocol.mjs');
const { lockContinuity, castTags, positionLockSummary } = await imp(SKILL, 'continuity.mjs');
const { lockInner, innerLockSummary } = await imp(SKILL, 'innerlock.mjs');
const { positionFacingOn, resolvePositions } = await imp(SKILL, 'positions.mjs');
const { openingOf } = await imp(SKILL, 'planner.mjs');
const { cutSplitOf, matchSkeleton } = await imp(SKILL, 'cutsplit.mjs');
const { openingConflicts } = await imp(SKILL, 'direction.mjs');
const { resolveSetups } = await imp(SKILL, 'scenedirection.mjs');
const { designOf, loadSceneStaging, stagingChecks, stagingSummary, writePositionLockReport } = await imp(TOOLS, 'scene-staging.mjs');
const { frameProgression, frameProgressionMarkdown, progressionLine } = await imp(TOOLS, 'frame-progression.mjs');

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log([
    'Build the FULL Omni Flash video-prompt batch (run inside production-<film>/).',
    '  node tools/build-full-video-prompts.mjs                 full build: video-full/NNN/…, validation, and assets/all-video-prompts.txt|xlsx only when every segment passes every gate',
    '  node tools/build-full-video-prompts.mjs --check FILE…   author mode: gate only the segments in the given planning/full-plan/ part file(s)',
    '  node tools/build-full-video-prompts.mjs --help          this text (nothing is built or written)',
  ].join('\n'));
  process.exit(0);
}
const checkMode = args[0] === '--check';
const checkFiles = checkMode ? args.slice(1).map((f) => resolve(f)) : [];

/* ------------------------------ 1. canonical segments ------------------------------ */

const allDoc = readJson(join(TRIAL, 'planning', 'all-segments.json'));
const sceneOrder = readJson(join(TRIAL, 'planning', 'beats.json')).scenes.map((s) => s.key);
const manifestDoc = readJson(join(TRIAL, 'assets', 'asset-manifest.json'));
const references = Object.fromEntries(manifestDoc.assets.map((a) => [a.id, a.expectedReferenceFile]));
const { input, src } = await buildInput({ references });
const { loadEffectiveSceneNotes } = await imp(TOOLS, 'scene-notes.mjs');
const sceneNotes = loadEffectiveSceneNotes(join(TRIAL, 'source', 'scene-notes.json'), input.scenes);
if (sceneNotes.notes.length || sceneNotes.decisions.length) console.log(`scene notes: ${sceneNotes.lead.length} from the lead, ${sceneNotes.auto.length} prepared from the script, ${sceneNotes.decisions.length} open decision(s) — printed on the segments they touch by _show-full / _show-seg; planning/SCENE-NOTES-REPORT.md`);

const canonical = [...allDoc.segments].sort((a, b) => a.allIndex - b.allIndex);
const N = canonical.length;
const width = Math.max(2, String(N).length);
const blockers = [...verifyExpansion(src, input), ...(await auditSegmentation(src, input, allDoc)).failures, ...sceneNotes.errors.map((e) => `scene-notes: ${e}`)];
canonical.forEach((s, i) => {
  if (s.allIndex !== i + 1) blockers.push(`canonical index gap at position ${i + 1}: allIndex ${s.allIndex}`);
  if (s.seedId !== `E${nn(input.episode ?? 1)}-${nn(i + 1)}`) blockers.push(`position ${i + 1} has seedId ${s.seedId}`);
  if (allDoc.segments[i]?.allIndex !== s.allIndex) blockers.push(`all-segments.json is not stored in canonical order at ${i + 1}`);
});
const sceneOf = new Map(input.scenes.map((s) => [s.id, s]));
const sceneIds = [...new Set(canonical.map((s) => s.scene))];
for (const id of sceneIds) {
  const sc = sceneOf.get(id);
  if (!sc) { blockers.push(`scene ${id} missing from the input`); continue; }
  const claimed = canonical.filter((s) => s.scene === id).flatMap((s) => { const [a, b] = s.beatRange; return Array.from({ length: b - a + 1 }, (_, k) => a + k); });
  if (JSON.stringify(claimed) !== JSON.stringify(sc.beats.map((b) => b.n))) blockers.push(`scene ${id}: canonical segments do not cover beats 1..${sc.beats.length} contiguously`);
}
if (JSON.stringify(input.scenes.map((s) => s.id)) !== JSON.stringify(sceneIds)) blockers.push('input scene order differs from canonical scene order');
if (blockers.length) { console.log(`BLOCKERS:\n  ${blockers.join('\n  ')}`); process.exit(2); }

/* ------------------------------ 2. creative plans (authored) + placeholders ------------------------------ */

const authored = new Map();
const sourceOf = new Map();
const addPlan = (p, src) => {
  if (authored.has(p.seedId)) blockers.push(`${p.seedId}: plan entry defined twice (${sourceOf.get(p.seedId)} and ${src})`);
  authored.set(p.seedId, p);
  sourceOf.set(p.seedId, src);
};
const partFiles = existsSync(PARTS_DIR) ? readdirSync(PARTS_DIR).filter((f) => f.endsWith('.mjs')).sort().map((f) => join(PARTS_DIR, f)) : [];
const targetIds = new Set();
for (const f of partFiles) {
  const mod = await import(`${pathToFileURL(f).href}?t=${Date.now()}`);
  for (const p of mod.default) {
    addPlan(p, `planning/full-plan/${f.split(/[\\/]/).pop()}`);
    if (checkFiles.includes(f)) targetIds.add(p.seedId);
  }
}
for (const f of checkFiles) if (!partFiles.includes(f)) blockers.push(`--check file is not inside planning/full-plan/: ${f}`);
if (checkMode && !targetIds.size) blockers.push('--check: the given plan part(s) define no segments');

const placeholder = (s) => ({
  seedId: s.seedId, scene: s.scene, blocking: '', startState: '', endState: '', soundscape: '', music: '', voiceAcoustics: '',
  cuts: s.cuts.map((c) => ({
    beats: c.beats, seconds: c.seconds, ...(c.continues ? { continues: true } : {}), ...(c.endHold ? { endHold: c.endHold } : {}), size: '', camera: '', stability: '', lens: '', cameraPosition: '', composition: '',
    characters: c.characters, incidentals: c.incidentals ?? [], props: c.props, action: '', performance: [], dialogueDelivery: {}, eyeline: '', focus: '',
  })),
});
const noPlan = new Set();
const splitLog = []; // cut split: the segments whose plan divides a locked cut
const lockErrors = new Map(); // seedId -> [string]
const planFor = (s) => {
  const p = authored.get(s.seedId);
  if (!p) { noPlan.add(s.seedId); return placeholder(s); }
  const errs = [];
  if (p.scene !== s.scene) errs.push(`plan scene ${p.scene} != ${s.scene}`);
  const split = cutSplitOf(input); // source/cut-split.json (skill cutsplit.mjs): the allowed scenes may divide a locked cut, same beats and seconds
  if (split?.scenes.has(s.scene) && p.cuts.some((c) => c.split)) {
    const m = matchSkeleton(p.cuts, s.cuts, { allowSplit: true, min: split.min });
    if (!m.ok) errs.push(`planned cuts differ from the locked cut skeleton (cut split): ${m.errors.join('; ')}`);
    else splitLog.push(`${s.seedId}: ${m.splits.map((x) => `skeleton cut ${x.skeletonCut} → ${x.parts} parts`).join(', ')}`);
  } else if (p.cuts.some((c) => c.split)) errs.push('split: true needs source/cut-split.json (the production template pins it); this film has none, or the scene is not listed');
  else if (p.cuts.length !== s.cuts.length || p.cuts.some((c, k) => c.beats[0] !== s.cuts[k].beats[0] || c.beats[1] !== s.cuts[k].beats[1] || c.seconds !== s.cuts[k].seconds || Boolean(c.continues) !== Boolean(s.cuts[k].continues) || JSON.stringify(c.endHold?.seconds ?? null) !== JSON.stringify(s.cuts[k].endHold?.seconds ?? null))) errs.push('planned cuts differ from the locked cut skeleton (beats / seconds / continuation / end hold)');
  if (errs.length) lockErrors.set(s.seedId, errs);
  return p;
};
for (const id of authored.keys()) if (!canonical.some((s) => s.seedId === id)) blockers.push(`${id}: plan entry for a segment that is not canonical`);
const planSegs = canonical.map((s) => planFor(s));
if (blockers.length) { console.log(`BLOCKERS:\n  ${blockers.join('\n  ')}`); process.exit(2); }

const planAuthored = {
  schema: 'omni-plan/1',
  title: input.title,
  params: {},
  segments: planSegs.map((p) => ({ id: p.seedId, scene: p.scene, blocking: p.blocking, startState: p.startState, endState: p.endState, soundscape: p.soundscape, music: p.music, voiceAcoustics: p.voiceAcoustics ?? '', ...(p.intent != null ? { intent: p.intent } : {}), ...(p.appearanceChange ? { appearanceChange: p.appearanceChange } : {}), ...Object.fromEntries(['positions', 'inner'].filter((k) => p[k] != null).map((k) => [k, p[k]])), cuts: p.cuts })), // intent: omni-prompt/3 segment intent
};

// spatial model (tools/space.mjs, pin source/spatial-model.json): a cut with its own camera (setup: 'new' + view { at, side?, looks, height, framing? }) gets its
// cameraPosition from the space, the same way a set-up does; then every cut is checked against the space (who is behind the lens, which side of the frame each
// person really falls on). The failures belong to the segment (like the locked skeleton); a camera that crosses the line between two people is only a warning.
const spaces = spatialSpaces();
const framePeopleOn = (() => { const f = join(TRIAL, 'source', 'frame-people.json'); try { return existsSync(f) && Number(readJson(f).framePeople) >= 1; } catch { return false; } })();
const spatialFails = new Map();
const spatialWarns = [];
// 180-degree rule (pin source/axis-rule.json; app patch 2026-12-04): the side of the line between two people who look at each other is kept across the
// cuts and segments of a scene (tools/space.mjs sceneAxisIssues); the sides go into the CAMERA sentence of the prompt. No pin: the same prompts as before.
const axisRuleOn = Number(input.axisRule) >= 1; // build-input.mjs reads the pin
const axisState = new Map();
if (spaces) {
  const st = loadSceneStaging(join(TRIAL, 'source', 'scene-staging.json'), input.scenes, { props: (input.props ?? []).map((p) => p.id), spaces });
  const ids = input.characters.map((c) => c.id);
  const setupsByScene = Object.fromEntries(Object.entries(input.sceneDirection?.scenes ?? {}).map(([k, v]) => [k, (st.entries.find((e) => e.scene === k && e.beat === 1)?.design?.setups ?? v.setups)]));
  for (const seg of planAuthored.segments) {
    const sc = sceneOf.get(seg.scene);
    const sp = spaces[sc?.location];
    const fails = [];
    if (!sp) { if (seg.cuts.some((c) => c.view)) fails.push(`${seg.id}: a cut has a view, but ${sc?.location} has no space plan`); }
    else {
      seg.cuts = seg.cuts.map((c, i) => {
        if (!c.view) return c;
        if (String(c.cameraPosition ?? '').trim()) { fails.push(`${seg.id}#${i + 1}: view and cameraPosition both place the camera: keep view (the position is generated from it)`); return c; }
        if (c.setup !== 'new') { fails.push(`${seg.id}#${i + 1}: view belongs to a cut with setup: 'new' (a cut on a set-up takes the set-up's camera)`); return c; }
        const b0 = c.beats?.[0] ?? 1;
        const r = cutShot(sp, c.view, peopleAt(sp, st.entries, seg.scene, b0).people, peopleAt(sp, st.entries, seg.scene, (c.beats?.[1] ?? b0) + 1).people, { lens: c.lens });
        if (r.error) { fails.push(`${seg.id}#${i + 1}: view ${r.error}`); return c; }
        return { ...c, cameraPosition: r.text };
      });
      const res = segmentSpaceIssues(seg, { sp, entries: st.entries, scene: sc, ids, setupsByScene });
      fails.push(...res.fails.filter((f) => !/view /.test(f) || !fails.some((x) => x === f)));
      spatialWarns.push(...res.warns);
      if (axisRuleOn) {
        if (!axisState.has(seg.scene)) axisState.set(seg.scene, new Map());
        const ax = sceneAxisIssues(seg, { sp, entries: st.entries, scene: sc, ids, setupsByScene }, axisState.get(seg.scene));
        fails.push(...ax.fails);
        if (ax.sides.length) seg.axisSides = ax.sides;
      }
      // scene objects (staging items): every medium or wide camera names the ones it sees, after the author's composition (the check above read the author's words alone)
      seg.cuts = seg.cuts.map((c) => {
        const spec = c.view ?? (c.setup && c.setup !== 'new' ? (setupsByScene[seg.scene] ?? []).find((x) => x.id === c.setup) ?? null : null);
        if (!spec && !framePeopleOn) return c;
        const b0 = c.beats?.[0] ?? 1;
        const b1 = (c.beats?.[1] ?? b0) + 1;
        const P0 = peopleAt(sp, st.entries, seg.scene, b0).people;
        const P1 = peopleAt(sp, st.entries, seg.scene, b1).people;
        const I0 = itemsAt(sp, st.entries, seg.scene, b0, P0);
        const I1 = itemsAt(sp, st.entries, seg.scene, b1, P1);
        const t = spec ? cutItemsText(sp, spec, c, { P0, P1, I0, I1, ids }) : '';
        // frame people (pin source/frame-people.json): where every listed person stands in THIS picture, from the same geometry (app patch 2026-12-02)
        const fp = framePeopleOn && spec ? cutPeopleText(sp, spec, c, { P0, P1, ids, cid: `${seg.id}#${seg.cuts.indexOf(c) + 1}`, absent: [...new Set(seg.cuts.flatMap((x) => x.characters ?? []))], opening: seg.startState ?? '', tight: axisRuleOn }) : { text: '', warns: [] };
        spatialWarns.push(...fp.warns);
        // hands (same pin): who holds what when the shot starts and ends, a hand-over named, close shots too (video 012: the small brush stayed in the wrong hand)
        const hands = framePeopleOn ? cutHandsText(c, { I0, I1, ids }) : '';
        const add = [fp.text, hands, t].filter(Boolean).join('; ');
        return add ? { ...c, composition: `${String(c.composition ?? '').trim().replace(/[;.,]\s*$/, '')}; ${add}` } : c;
      });
    }
    if (fails.length) spatialFails.set(seg.id, [...new Set(fails)]);
  }
}
// craft notes (pin source/frame-people.json; app patch 2026-12-02, video 012 of the-name-on-the-boat): a person seen only in part keeps their own clothes (the
// painting hand was drawn in the daughter's gray sleeve), lettering on an object is printed exactly and on one line every time, and a covering action ends opaque
if (framePeopleOn) {
  const sceneOfSeg = new Map(planAuthored.segments.map((s) => [s.id, s.scene]));
  for (const seg of planAuthored.segments) {
    seg.cuts = seg.cuts.map((c, i) => {
      const r = cutCraftNotes(c, { characters: input.characters, scene: sceneOfSeg.get(seg.id), cid: `${seg.id}#${i + 1}`, absent: [...new Set(seg.cuts.flatMap((x) => x.characters ?? []))], tight: axisRuleOn });
      spatialWarns.push(...r.warns);
      return r.cut;
    });
  }
}

// position lock (skill continuity.mjs): a segment that continues the one before it opens on that segment's closing image; the staging sheets
// (source/scene-staging.json) anchor the segment that opens a scene. A run without the pin (source/position-lock.json) gets its plan back unchanged.
// scene direction (skill scenedirection.mjs, pinned by source/scene-direction.json): a cut on a set-up of the scene takes its cameraPosition from it, so a position has one source. No pin: the same plan.
const lock = lockContinuity(input, resolveSetups(input, planAuthored));
// position and facing lock (skill positions.mjs, pinned by source/position-facing.json): a continuing segment starts where the one before it ended; end defaults to start
// inner life lock (skill innerlock.mjs, pinned by source/inner-life.json): a continuing segment opens with the inner state the segment before it ended on
const innerLock = lockInner(input, lock.plan);
for (const line of innerLockSummary(innerLock.report)) console.log(line);
const posLock = resolvePositions(input, innerLock.plan);
const plan = posLock.plan;
if (positionFacingOn(input)) console.log(`POSITIONS: ${plan.segments.filter((s) => s.positions?.start?.length).length}/${plan.segments.length} segment(s) placed; ${posLock.report.length} author start(s) replaced by the previous segment's end`);
const staging = loadSceneStaging(join(TRIAL, 'source', 'scene-staging.json'), input.scenes, { props: (input.props ?? []).map((p) => p.id), spaces });
if (staging.errors.length) { console.log(['BLOCKERS:', ...staging.errors.map((e) => `scene-staging: ${e}`)].join('\n  ')); process.exit(2); }
const lockRun = writePositionLockReport(input, TRIAL, { lock: lock.report, entries: staging.entries, checks: stagingChecks(input, plan, staging.entries, { openingOf, castTags }), errors: staging.errors }, writeFileSync, (d) => mkdirSync(d, { recursive: true }));
for (const line of [...positionLockSummary(lock.report), ...stagingSummary(lockRun)]) console.log(line);
// staging advice (skill stagingchecks.mjs, pin source/staging-checks.json): the kinds that are not gates (a face given to a back, a relative named in a shot of
// one person, a short cut crowded with actions) are listed for the authors and the editor in planning/STAGING-ADVICE.md. Never a gate. No pin: nothing is written.
if (input.stagingChecks) {
  const { stagingIssues, ADVICE } = await imp(SKILL, 'stagingchecks.mjs');
  const advice = plan.segments.flatMap((s) => stagingIssues(s, ADVICE));
  const kinds = ADVICE.map((k) => [k, advice.filter((m) => ({ 'ots-face': /seen only from behind/, 'kin-off-frame': /names someone who is not in it/, 'crowded-cut': /actions: the model drops/ }[k]).test(m)).length]);
  writeFileSync(join(TRIAL, 'planning', 'STAGING-ADVICE.md'), `# Staging advice (not gates)\n\n${kinds.map(([k, n]) => `- ${k}: ${n}`).join('\n')}\n\n${advice.map((m) => `- ${m}`).join('\n')}\n`);
  console.log(`STAGING ADVICE: ${advice.length} (${kinds.map(([k, n]) => `${k} ${n}`).join(' · ')}) - planning/STAGING-ADVICE.md`);
}
// frame progression (tools/frame-progression.mjs, pin source/frame-progression.json): each cut's size beside the intensity of the people in it, and warnings
// where the design's closest beat or a detail is played wider than asked. Never a gate. No pin: nothing is computed or written.
const frames = input.frameProgression ? frameProgression(plan, (id) => designOf(staging.entries, id)) : null;
if (frames) {
  writeFileSync(join(TRIAL, 'planning', 'FRAME-PROGRESSION-REPORT.md'), frameProgressionMarkdown(frames));
  writeFileSync(join(TRIAL, 'planning', 'frame-progression.json'), `${JSON.stringify(frames, null, 2)}\n`);
  const n = frames.scenes.reduce((k, s) => k + s.warnings.length, 0);
  console.log(`FRAME PROGRESSION: ${frames.scenes.length} scene(s), ${n} warning(s) - planning/FRAME-PROGRESSION-REPORT.md`);
}

/* ------------------------------ 3. validate (existing gates) + compile (existing compiler) ------------------------------ */

const fileExists = (f) => {
  const p = join(TRIAL, f);
  if (!existsSync(p)) return false;
  try { return imageKind(readFileSync(p)) !== null; } catch { return false; }
};
// pin source/frame-lock-packing.json { "frameLockPacking": 1 }: segment-packing never asks to pack two segments the locked skeleton (planning/all-segments.json) could not pack itself. Without the file: as before.
const frameLock = existsSync(join(TRIAL, 'source', 'frame-lock-packing.json')) && Number(readJson(join(TRIAL, 'source', 'frame-lock-packing.json')).frameLockPacking) >= 1 ? new Map(canonical.map((s) => [s.seedId, s])) : null;
const gates = gateReport(plan, input, { constraints: [], ...(frameLock ? { frameLock } : {}) });
const gatesFiles = gateReport(plan, input, { constraints: [], fileExists, ...(frameLock ? { frameLock } : {}) });
const contentFails = gateFailures(gates);
const compiled = compilePlan(input, plan, { constraints: [], fileExists });

// A gate's detail is its items joined by '; ' — attribute each item to the segment id it names (exact id, not a prefix).
const idRe = (id) => new RegExp(`${id}(?!\\d)`);
const anySeg = /E\d\d-\d{2,}/;
const globalFails = [];
const perSeg = new Map(canonical.map((s) => [s.seedId, []]));
for (const g of contentFails) {
  for (const item of g.detail.split('; ').filter(Boolean)) {
    const hit = canonical.filter((s) => idRe(s.seedId).test(item));
    if (!hit.length && !anySeg.test(item)) globalFails.push({ gate: g.id, detail: item });
    for (const s of hit) perSeg.get(s.seedId).push({ gate: g.id, detail: item });
  }
}
const heardOnly = input.heardOnly ? heardOnlyPeople(input) : [];
// exit carry-over (pin source/exit-turn.json, skill exitturn.mjs; THE LAST KEY EP03-S1-B: Marcus walked out, the next clip drew him walking back in)
const exitTurn = new Map();
for (const d of input.exitTurn ? exitTurnIssues(input, plan) : []) { const sid = d.split(/[#:]/)[0]; exitTurn.set(sid, [...(exitTurn.get(sid) ?? []), d]); }
const verdict = compiled.map((c) => {
  const failedGates = [...perSeg.get(c.segmentId)];
  if (noPlan.has(c.segmentId)) failedGates.unshift({ gate: 'no-creative-plan', detail: `${c.segmentId}: no creative plan entry` });
  for (const e of lockErrors.get(c.segmentId) ?? []) failedGates.unshift({ gate: 'locked-skeleton', detail: `${c.segmentId}: ${e}` });
  for (const e of spatialFails.get(c.segmentId) ?? []) failedGates.push({ gate: 'spatial-model', detail: e }); // tools/space.mjs (pin source/spatial-model.json)
  // prompt budget (pin source/prompt-budget.json; copied from Script-Studio-2, PAM 2026-12-08): Seedance refuses a prompt over 5,000 characters and drops the
  // details of a long one (who sits where, who is out of the frame). The delivered line (spaces for line breaks) after every shortening must fit.
  const B = input.promptBudget;
  if (B && B.maxChars > 0) {
    const chars = String(finalPrompt(c) ?? '').replace(/\s+/g, ' ').trim().length;
    if (chars > B.maxChars) failedGates.push({ gate: 'prompt-budget', detail: `${c.segmentId}: the prompt is ${chars} characters after every shortening, the limit is ${B.maxChars} (the video generator refuses a longer prompt): write shorter camera positions, compositions, actions and reactions, fewer cuts, or fewer people` });
  }
  // cast limit (pin source/prompt-budget.json maxCharacters / maxFacesPerCut; PAM 2026-12-08, the-last-ferry run 2: 5 of 6 broken clips mixed the people of a
  // 3-4 person segment; skill castlimit.mjs, copied from Script-Studio-2). A segment always keeps its on-screen speakers.
  const ps = (B && (B.maxCharacters > 0 || B.maxFacesPerCut > 0)) || input.heardOnly ? plan.segments.find((s) => s.id === c.segmentId) : null;
  const sc = ps ? (input.scenes ?? []).find((s) => s.id === ps.scene) : null;
  if (ps && B && (B.maxCharacters > 0 || B.maxFacesPerCut > 0)) {
    const speakersOf = (cut) => [...new Set(cutDialogue(input, ps, cut, sc).filter((d) => !d.heard).map((d) => d.who))];
    for (const d of castLimitFailures(B, ps, c, speakersOf)) failedGates.push({ gate: 'prompt-budget', detail: d });
  }
  // heard-only voices (pin source/heard-only.json; the-last-ferry 004: FERRY WORKER (O.S.) was framed and his face went onto Noah)
  if (ps && input.heardOnly) for (const d of heardOnlyFailures(input, ps, sc, heardOnly)) failedGates.push({ gate: 'heard-only', detail: d });
  for (const d of exitTurn.get(c.segmentId) ?? []) failedGates.push({ gate: 'exit-turn', detail: d });
  return { segmentId: c.segmentId, pass: failedGates.length === 0, failedGates };
});

// dialogue density (app patch 2026-12-04): on-screen speech above 35 words per 15 seconds is spoken too fast for natural lip-sync. Not a gate: the seconds
// of a segment come from the locked skeleton, which a plan cannot change; the line is listed for the editor.
{
  const dense = compiled.map((c) => {
    const words = (String(finalPrompt(c) ?? '').match(/^- [^\n]*"([^"\n]+)"/gm) ?? []).reduce((n, l) => n + (l.match(/"([^"\n]+)"/)?.[1].split(/\s+/).filter(Boolean).length ?? 0), 0);
    const cap = Math.floor((35 * Number(c.durationSeconds || 15)) / 15);
    return { id: c.segmentId, words, cap };
  }).filter((x) => x.words > x.cap);
  console.log(`DIALOGUE DENSITY: ${dense.length} segment(s) above 35 words per 15 s${dense.length ? `: ${dense.map((x) => `${x.id} ${x.words}/${x.cap}`).join(', ')}` : ''}`);
}

// SHOW_PROMPT=34 or SHOW_PROMPT=34-40 (any mode): print the compiled prompt of those segments, even when gates refuse them
if (process.env.SHOW_PROMPT) {
  const [a, b = a] = process.env.SHOW_PROMPT.split('-').map(Number);
  for (const c of compiled) {
    const k = canonical.findIndex((s) => s.seedId === c.segmentId) + 1;
    if (k >= a && k <= b) console.log(`===== ${k} ${c.segmentId}\n${finalPrompt(c)}\n`);
  }
}

/* ------------------------------ author mode: report the targeted segments only ------------------------------ */

if (checkMode) {
  const mine = verdict.filter((v) => targetIds.has(v.segmentId));
  for (const v of mine) {
    const s = canonical.find((x) => x.seedId === v.segmentId);
    console.log(`${v.segmentId} (${s.scene} b${s.beatRange[0]}-${s.beatRange[1]}, ${s.seconds}s) — ${v.pass ? 'PASS' : 'FAIL'}`);
    for (const g of v.failedGates) console.log(`    ✗ ${g.gate}: ${g.detail}`);
  }
  const bad = mine.filter((v) => !v.pass);
  for (const w of cameraSeatWarnings({ segments: plan.segments.filter((x) => targetIds.has(x.id)) })) console.log(`WARNING (not a gate): ${w}`);
  if (!spaces) for (const w of viewGeometryWarnings({ segments: plan.segments.filter((x) => targetIds.has(x.id)) })) console.log(`WARNING (not a gate): ${w}`); // spatial model: one geometry (space.mjs) replaces the prose reader of view geometry
  for (const w of spatialWarns.filter((x) => targetIds.has(x.split('#')[0]))) console.log(`WARNING (not a gate): ${w}`);
  if (Number(input.direction) >= 1) for (const x of plan.segments.filter((y) => targetIds.has(y.id))) for (const c of openingConflicts(x)) console.log(`WARNING (not a gate): ${x.id}: blocking turns ${c.who} toward ${c.blocking}, the opening state toward ${c.opening}; the prompt prints the opening state only: make blocking and action agree with it`);
  for (const l of splitLog) console.log(`CUT SPLIT (source/cut-split.json): ${l}`);
  if (frames) {
    const mineScenes = new Set(plan.segments.filter((x) => targetIds.has(x.id)).map((x) => x.scene));
    for (const s of frames.scenes.filter((x) => mineScenes.has(x.scene))) {
      console.log(`FRAME PROGRESSION ${s.scene} (size and intensity per cut; ${s.closest ? `closest in the design: beat ${s.closest.beat}, ${s.closest.size}` : 'no closest in the design'}):`);
      for (const r of s.rows.filter((x) => targetIds.has(x.seg))) console.log(`  ${progressionLine(r)}`);
      for (const w of s.warnings) console.log(`WARNING (not a gate): ${w}`);
    }
  }
  console.log(`\n${mine.length - bad.length}/${mine.length} segments in the part pass`);
  process.exit(bad.length ? 1 : 0);
}

/* ------------------------------ 4. write the output tree ------------------------------ */

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const mapLine = (m) => `${m.attachment}. ${m.id} -> ${m.exists ? m.file : `MISSING_REFERENCE: ${m.file}`}`;

const items = compiled.map((c, i) => {
  const s = canonical[i];
  const dir = join(OUT, nn(i + 1, width));
  mkdirSync(dir, { recursive: true });
  const v = verdict[i];
  const refsMissing = c.manifest.filter((m) => !m.exists).map((m) => m.id);
  if (v.pass) writeFileSync(join(dir, 'prompt.txt'), `${finalPrompt(c)}\n`);
  else {
    writeFileSync(join(dir, 'prompt.DRAFT-GATE-FAILED.txt'), `${finalPrompt(c)}\n`);
    writeFileSync(join(dir, 'GATE-FAILED.txt'), `${c.segmentId} FAILED the production gates; no prompt.txt was produced. The draft is kept only for inspection and is not exported.\n\n${v.failedGates.map((g) => `${g.gate}: ${g.detail}`).join('\n')}\n`);
  }
  writeFileSync(join(dir, 'attachment-map.txt'), `${c.manifest.map(mapLine).join('\n')}\n`);
  writeJson(join(dir, 'source.json'), {
    schema: 'video-full-source/1',
    position: i + 1,
    segmentId: c.segmentId,
    canonicalIndex: s.allIndex,
    scene: s.scene,
    heading: sceneOf.get(s.scene).heading,
    sourceBeats: s.beatRange,
    durationSeconds: c.durationSeconds,
    contentSeconds: c.contentSeconds,
    externalAudio: c.external.map((v) => ({ beat: v.beat, kind: v.kind, class: v.cls, split: v.split })),
    cuts: s.cuts.map((cut, k) => ({ cut: k + 1, sourceBeats: cut.beats, seconds: cut.seconds, ...(cut.continues ? { continuesBeatRun: true } : {}), ...(cut.endHold ? { endHoldSeconds: cut.endHold.seconds } : {}) })),
    location: sceneOf.get(s.scene).location,
    time: sceneOf.get(s.scene).time,
    attachments: c.manifest.map((m) => ({ n: m.attachment, tag: m.tag, kind: m.kind, id: m.id, file: m.file, exists: Boolean(m.exists) })),
    startState: c.startState,
    endState: c.endState,
    validation: { result: v.pass ? 'PASS' : 'FAIL', failedGates: v.failedGates },
  });
  return { order: i + 1, segmentId: c.segmentId, scene: s.scene, seconds: c.durationSeconds, pass: v.pass, failedGates: v.failedGates, refsMissing, prompt: finalPrompt(c), attachments: c.manifest.map((m) => m.id) };
});

// duration audit: generated duration = natural content (ceiling 9s) + the reserved end hold (<= 10s in total); neither limit is a target
const P = paramsOf({}, input);
const longer = P.maxContentSeconds > 9; // pin source/segment-length.json: more bands in the duration report
const durationOf = (i) => {
  const s = canonical[i];
  const sc = sceneOf.get(s.scene);
  const hold = s.cuts.reduce((n, c) => n + (c.endHold?.seconds ?? 0), 0);
  const content = Math.round((s.cuts.reduce((n, c) => n + c.seconds, 0) - hold) * 10) / 10;
  const need = s.cuts.filter((c) => !c.continues).reduce((n, c) => n + sc.beats.slice(c.beats[0] - 1, c.beats[1]).reduce((m, b) => m + beatSeconds(b, P), 0), 0);
  const runs = [];
  for (const c of s.cuts) if (c.continues) runs[runs.length - 1].cuts += 1; else runs.push({ beats: c.beats, cuts: 1 });
  return { segmentId: s.seedId, duration: Math.round((content + hold) * 10) / 10, content, hold, naturalNeed: Math.round(need * 10) / 10, slack: Math.round((content - need) * 10) / 10, multiCutRuns: runs.filter((r) => r.cuts > 1) };
};
const durations = canonical.map((_, i) => durationOf(i));
const bucket = (d) => (d.content <= 4 ? '<=4' : d.content <= 6 ? '4-6' : d.content <= 8 ? '6-8' : d.content <= 9 + 1e-9 ? '8-9' : !longer ? '>9' : d.content <= 12 ? '9-12' : d.content <= P.maxContentSeconds + 1e-9 ? `12-${P.maxContentSeconds}` : `>${P.maxContentSeconds}`);
const distribution = durations.reduce((m, d) => ((m[bucket(d)] = (m[bucket(d)] ?? 0) + 1), m), longer ? { '<=4': 0, '4-6': 0, '6-8': 0, '8-9': 0, '9-12': 0, [`12-${P.maxContentSeconds}`]: 0, [`>${P.maxContentSeconds}`]: 0 } : { '<=4': 0, '4-6': 0, '6-8': 0, '8-9': 0, '>9': 0 });
const durationReport = {
  rule: `content <= ${P.maxContentSeconds}s (a ceiling, never a target) + a reserved natural end hold of about 1s => <= ${P.maxSegmentSeconds}s generated. slack = content − what the beats naturally need (cut rounding / 2s minimum cut only).`,
  contentCeilingSeconds: P.maxContentSeconds,
  totalCeilingSeconds: P.maxSegmentSeconds,
  distribution,
  maxContentSeconds: Math.max(...durations.map((d) => d.content)),
  maxDurationSeconds: Math.max(...durations.map((d) => d.duration)),
  overContent: durations.filter((d) => d.content > P.maxContentSeconds + 1e-9).map((d) => d.segmentId),
  overTotal: durations.filter((d) => d.duration > P.maxSegmentSeconds + 1e-9).map((d) => d.segmentId),
  maxSlackSeconds: Math.max(...durations.map((d) => d.slack)),
  atContentCeiling: durations.filter((d) => d.content >= P.maxContentSeconds - 1e-9).map((d) => d.segmentId),
  multiCutRuns: durations.flatMap((d) => d.multiCutRuns.map((r) => ({ segmentId: d.segmentId, beats: r.beats, cuts: r.cuts }))),
  perSegment: durations,
};
for (const id of durationReport.overContent) globalFails.push({ gate: 'omni-duration', detail: `${id}: content above ${P.maxContentSeconds}s` });
for (const id of durationReport.overTotal) globalFails.push({ gate: 'omni-duration', detail: `${id}: generated duration above ${P.maxSegmentSeconds}s` });

// external audio: exact rows, every speech unit in exactly one destination, never in a prompt (the same check the final audit repeats on the exported file)
const vRows = overlayRows(input, plan);
const voiceFails = verifyOverlay({ input, plan, rows: vRows, prompts: compiled.map((c) => c.prompt), src });
for (const f of voiceFails) globalFails.push({ gate: 'voice-overlay', detail: f });
const routing = overlaySummary(input, plan);

const built = items.filter((it) => it.pass);
const complete = built.length === N && globalFails.length === 0;
writeJson(join(OUT, 'input.json'), input);
writeJson(join(OUT, 'voice-overlay.json'), { schema: 'voice-overlay/1', note: 'External audio units in canonical order: internal voice, narration, voice-over, and speakers who are not visible in the segment (speaker / class / channel / source beat are internal data; the workbook has two columns only). Their text never enters a video prompt.', routing, rows: vRows });
writeJson(join(OUT, 'plan.json'), plan);
writeJson(join(OUT, 'validation.json'), {
  gates: gatesFiles.map(({ id, ok, detail }) => ({ id, ok, detail })),
  contentGates: gates.map(({ id, ok, detail }) => ({ id, ok, detail })),
  globalFailures: globalFails,
  perSegment: verdict,
});
writeJson(join(OUT, 'batch-manifest.json'), {
  schema: 'video-full-batch/1',
  generatedAt: new Date().toISOString(),
  note: `Full Omni Flash batch: consecutive beats packed into segments of content <= ${P.maxContentSeconds}s + a natural end hold (<= ${P.maxSegmentSeconds}s generated), a long source beat runs over consecutive cuts, a spoken or voice beat longer than ${P.maxContentSeconds}s was divided at phrase boundaries, external audio (internal voice, narration, speakers who are not visible) is exported to voice-overlay.xlsx and never enters a prompt, no gate waived, skeleton locked. Prompts only; no image or video was generated and no API was called.`,
  selection: 'every canonical segment of planning/all-segments.json by allIndex, contiguous, no sampling',
  canonicalCount: N,
  compiledCount: compiled.length,
  passCount: built.length,
  failCount: N - built.length,
  complete,
  durationReport,
  packing: allDoc.packing ?? null,
  voiceOverlay: { rows: vRows.length, file: 'assets/voice-overlay.xlsx', routing, failures: voiceFails },
  finalFile: complete ? 'assets/all-video-prompts.txt' : null,
  referenceRoot: 'assets/references/',
  segments: items.map((it, i) => ({
    order: it.order, segmentId: it.segmentId, canonicalIndex: canonical[i].allIndex, scene: it.scene, durationSeconds: it.seconds,
    validation: it.pass ? 'PASS' : 'FAIL', failedGates: it.failedGates, attachments: it.attachments, missingReferences: it.refsMissing, folder: `video-full/${nn(it.order, width)}`,
  })),
});

const md = [];
md.push(`# Full video-prompt batch — blockers report`, '', `Canonical segments: **${N}** · compiled: **${compiled.length}** · validator PASS: **${built.length}** · FAIL: **${N - built.length}**`, '');
const byGate = new Map();
for (const it of items) for (const g of it.failedGates) { if (!byGate.has(g.gate)) byGate.set(g.gate, []); byGate.get(g.gate).push(`${g.detail}`); }
if (!byGate.size && !globalFails.length) md.push('No failures.', '');
for (const [gate, list] of byGate) { md.push(`## \`${gate}\` — ${list.length} item(s)`, ''); for (const d of list) md.push(`- ${d}`); md.push(''); }
if (globalFails.length) { md.push('## failures that name no segment', ''); for (const g of globalFails) md.push(`- \`${g.gate}\`: ${g.detail}`); md.push(''); }
writeFileSync(join(OUT, 'blockers-report.md'), `${md.join('\n')}\n`);

/* ------------------------------ 5. cross-check with the real CLI (same validator, same compiler) ------------------------------ */

const cli = join(SKILL, 'seedance.mjs');
const run = (a) => spawnSync(process.execPath, [cli, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
const cliVal = run(['validate', join(OUT, 'plan.json'), '--input', join(OUT, 'input.json')]);
const tmp = mkdtempSync(join(tmpdir(), 'video-full-cli-'));
const cliCmp = run(['compile', join(OUT, 'plan.json'), '--input', join(OUT, 'input.json'), '--out', tmp]);
const cliWrote = items.filter((it) => existsSync(join(tmp, it.segmentId, 'prompt.txt')));
const cliSame = cliWrote.every((it) => readFileSync(join(tmp, it.segmentId, 'prompt.txt'), 'utf8') === `${it.prompt}\n`);
rmSync(tmp, { recursive: true, force: true });

/* ------------------------------ 6. final TXT — only when N/N ------------------------------ */

let finalNote = 'NOT WRITTEN (blockers remain)';
for (const f of [FINAL, FINAL.replace(/.txt$/, '.xlsx')]) if (existsSync(f)) rmSync(f); // never leave a stale handoff from an earlier run
for (const stale of [join(TRIAL, 'assets', 'internal-voice.xlsx'), join(OUT, 'internal-voice.json')]) if (existsSync(stale)) rmSync(stale); // superseded by voice-overlay.*

// voice-overlay.xlsx is derived from the source, the locked skeleton and who is visible in each segment, so it is written on every run
const xv = spawnSync(process.execPath, [join(TOOLS, 'export-xlsx.mjs'), 'voice-overlay'], { encoding: 'utf8', maxBuffer: 1 << 26 });
console.log(xv.stdout.trim());
if (xv.status !== 0) process.exitCode = 1;
if (complete) {
  writeFileSync(FINAL, encodeFlatLines(items.map((it) => it.prompt)));
  finalNote = `written: assets/all-video-prompts.txt (${items.length} physical lines, one prompt per line, scheme ${FLAT_SCHEME})`;
  const audit = spawnSync(process.execPath, [join(TOOLS, 'verify-all-video-prompts.mjs')], { encoding: 'utf8', maxBuffer: 1 << 26 });
  console.log(audit.stdout.trim());
  if (audit.status !== 0) { finalNote += ' — BUT THE ROUND-TRIP AUDIT FAILED'; process.exitCode = 1; }
  else {
    // deterministic packaging of the same canonical prompts into the lookup workbook (no new content)
    const xl = spawnSync(process.execPath, [join(TOOLS, 'export-xlsx.mjs'), 'video'], { encoding: 'utf8', maxBuffer: 1 << 26 });
    console.log(xl.stdout.trim());
    if (xl.status !== 0) { finalNote += ' — BUT THE XLSX PACKAGING FAILED'; process.exitCode = 1; }
  }
}

/* ------------------------------ report ------------------------------ */

console.log(`gates: ${gates.length - contentFails.length}/${gates.length} content gates pass overall; reference-files gate (physical images): ${gatesFiles.find((g) => g.id === 'reference-files').ok ? 'ok' : 'REFERENCE IMAGES NOT PRESENT YET (informational; not part of the content gates)'}`);
console.log(`CLI validate exit ${cliVal.status}; CLI compile exit ${cliCmp.status} (wrote ${cliWrote.length}/${N}); CLI prompts identical to build where written: ${cliSame}`);
for (const it of items.filter((x) => !x.pass)) console.log(`${nn(it.order, width)}. ${it.segmentId} FAIL [${[...new Set(it.failedGates.map((g) => g.gate))].join(', ')}]`);
for (const g of globalFails) console.log(`GLOBAL ✗ ${g.gate}: ${g.detail}`);
console.log(`durations: content ${Object.entries(distribution).map(([k, v]) => `${k}s ${v}`).join(' · ')} · max content ${durationReport.maxContentSeconds}s (ceiling ${P.maxContentSeconds}) · max generated ${durationReport.maxDurationSeconds}s (ceiling ${P.maxSegmentSeconds}) · multi-cut runs ${durationReport.multiCutRuns.length}`);
console.log(`speech routing: ${routing.speechUnits} unit(s) = ${routing.omniOnScreen} OMNI on-screen + ${routing.externalRows} EXTERNAL (internal voice ${routing.internalVoice} · narration ${routing.narration} · voice-over ${routing.voiceOver} · off-screen ${routing.offScreen} · phone ${routing.onPhone} · speakerphone ${routing.speakerphone} · incidental ${routing.incidental}) -> assets/voice-overlay.xlsx${voiceFails.length ? ` — ${voiceFails.length} FAILURE(S): ${voiceFails.slice(0, 3).join('; ')}` : ''}`);
console.log(`prompt builder: ${input.promptBuilder ?? 'omni-prompt/1 (legacy; no source/prompt-builder.json opt-in)'}`);
console.log(`canonical ${N} · compiled ${compiled.length} · PASS ${built.length} · FAIL ${N - built.length}`);
console.log(`final file: ${finalNote}`);
const done = complete && process.exitCode !== 1;
console.log(done ? `FULL VIDEO PROMPT EXPORT COMPLETE — ${N}/${N} SEGMENTS` : `FULL VIDEO PROMPT EXPORT BLOCKED — ${built.length}/${N} SEGMENTS COMPLETE`);
process.exitCode = done ? 0 : 1;
