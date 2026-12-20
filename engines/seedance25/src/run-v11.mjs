// Continuity V1.1 runner (P5). Called by src/cli.mjs run() only for a film with film.json "continuity": "v1.1"
// (and "world_state": true); every other film runs the old path in cli.mjs, which this module never touches.
// One flow, rerunnable, offline. LLM steps are files the operator writes from code-generated briefs:
//   Scene Contract (scene-contract/2) -> World fold / slice -> Segmenter (unchanged) -> Rhythm Map -> Shot Plan
//   (shot-plan/2) -> Reference Resolver -> Compiler V1.1 (prompt-ir/2) -> Linter (B1-B12, W1-W7 + kept L rules)
//   -> RenderSpec (renderspec/2) -> QC sheet with checkpoints.
// Exit codes as before: 0 done · 10 LLM files owed · 11 a file failed validation/lint (B codes) · 1 input/code error.
// Render blockers (B6 LOOK-STATE-NEEDED / REFERENCE_MISSING, B7 CAPACITY-<route>, open decisions, WS-) never stop
// the export: the prompt and IR are written (G3 can be checked on paper) and render stays blocked.
import { readFileSync } from 'node:fs';
import { join, join as join_, exists, readJSON, readText, writeJSON, writeText, sha256, listDir } from './util.mjs';
import { leadCoverage } from './camera.mjs';
import { ingest } from './ingest.mjs';
import { validateContractV2, buildWorld, sliceSegment, expectedShotStates, worldDigestV11, contractBriefV11, inheritedBriefV11, rhythmContractView } from './contract.mjs';
import { segmentScene, beatSeconds, planEpisodes } from './segment.mjs';
import { joinClip, planClips, clipId } from './clips.mjs';
import { validateRhythm, rhythmBrief, proposeSplit } from './rhythm.mjs';
import { route as routeCards } from './knowledge.mjs';
import { validateShotsV2, shotsBriefV11 } from './shots.mjs';
import { compileV11, checkIR, traceMarkdownV11 } from './compile.mjs';
import { lint, lintContinuityContract, lintContinuityShots, lintHandoff } from './lint.mjs';
import { exportSegmentV11, writeFinalPromptsV11, selectRoute, exportClipV11, writeFinalClipPrompts } from './export.mjs';
import { loadRoutes } from './routes.mjs';
import { resolveSegment, validateOverrides, overridesFor, boardGate } from './resolver.mjs';
import { referenceSources, findReference, IMAGE_EXT, referenceIds, writeReferencePrompts, validateReferenceSpecV2, referenceSpecBriefV11, specIds, contractGaps, cameraSetupsOf } from './references.mjs';
import { space3dOn, space3dBrief, validateSpace3d } from './space3d.mjs';
import { loadChecks, checkOf } from './camcheck.mjs';
import { checkScript, intakeReport } from './intake.mjs';
import { applyErrata, premiseGaps, namesFromSpec, premiseReport } from './premise.mjs';
import { collectDecisions, premiseStatus, sceneGateBlockers, blockerClass, segmentGate, repairsIn, worstGate, decisionsMarkdown, classOf, NOT_READY, qcLevel, qcFile, repairStep, REPAIR_ROUNDS } from './gate.mjs';
import { loadLedger, lockedPlan, chainItems, loadConfirmations, applyConfirmations, chainContext, chainReviewMarkdown } from './chain.mjs';
import { buildReportV11 } from './report.mjs';
import { perfOn, loadDnaPath, validateDna, dnaReport, performanceBrief, validateMap, withScene, validateScenePerf, scenePerfSection, validateActing, mapExit, dnaDigest, rhythmPerfSection, shotPerfSection, acts, validateClarity, claritySection, dnaGate, usedSigns } from './performance.mjs';
import { perfStage, stageBlockers, gatesMarkdown, continuityStateMarkdown } from './perfgates.mjs';
import { checkSegment, sceneChecks, qcMarkdown, repetitionSignal } from './perfcheck.mjs';
import { objectStateOn, checkSpecObjectState, handlingSummary, checkRhythmObjectState, checkPlanObjectState, rhythmBriefObjectState, shotsBriefObjectState, gateObjectState, objectStateQcMarkdown, promptV1On, leanPromptOn } from './objstate.mjs';
import { checkSegmentSem, checkBoundarySem } from './semcheck.mjs';
import { loadPerfMap, mapContractSection, mapSegmentSection, mapDnaSection, validateMapIntents, validateShotIntents, validateMapFamilies, intentsFor, checkMapSegment, checkMapScene, perfmapQcMarkdown, carriedExits } from './perfmap.mjs';
import { POSTURES } from './contract.mjs';
import { timeContinuous } from './contract.mjs';

const V11_WARN = /^(W[1-9]|EVT-POS|OV2|WS[12]|SP8|CAM9)$/;
const directorMoves = (contracts) => {
  const rows = [];
  for (const [k, c] of contracts) for (const e of c.state_events || []) {
    const o = e.cause?.origin; if (!['ai', 'director'].includes(o) || !['anchor', 'posture', 'scene_presence'].includes(e.attr)) continue;
    const x = e.cause;
    rows.push(`| ${k} | ${e.beat}${e.until_beat ? `-${e.until_beat}` : ''} | ${e.who} | ${e.attr} -> ${e.to} | ${o} | ${x.for_beat ?? e.beat} | ${(x.trigger?.quote || '').replace(/\|/g, '/')} | ${(x.motive || '').replace(/\|/g, '/')} | ${(x.why || '').replace(/\|/g, '/')} |`);
  }
  // Bridge ops (RC3, 2026-12-03): hand preparations the script does not write, played at the beat that needs them.
  for (const [k, c] of contracts) for (const h of Array.isArray(c.handling) ? c.handling : []) for (const op of Array.isArray(h?.ops) ? h.ops : []) {
    if (!['ai', 'director'].includes(op?.cause?.origin)) continue;
    rows.push(`| ${k} | ${h.beat} | ${op.who} | ${op.op} ${op.obj}${op.to ? ` -> ${op.to}` : ''} | ${op.cause.origin} | ${h.beat} | ${(op.cause.forced_by?.quote || '').replace(/\|/g, '/')} | bridge op | ${(op.note || op.cause.why || '').replace(/\|/g, '/')} |`);
  }
  return `# Director moves (code): every change of place, posture or presence and every hand preparation the script does not write\n\nThe pipeline decides these (Owner, 2026-12-03); CS10 / OS1 check the form (the evidence is in the move's own beat; nothing placed more than one beat ahead). Listed for the Owner's later review, not for approval.\n\n| Scene | Beat | Who | Move | Origin | For beat | Trigger | Motive | Why |\n|---|---|---|---|---|---|---|---|---|\n${rows.join('\n')}\n`;
};
const premiseBrief = (gaps, key) => { const g = gaps.filter((x) => x.scene === key); return g.length ? `\n## Script premise gaps (code; the Writer's, not yours)\n${g.map((x) => `- beat ${x.beat}: "${x.text}" needs ${x.who} ${x.needs}; the script never writes it.`).join('\n')}\nDo not invent a move to make it true (CS10). List an open decision for the Owner, or ask the Owner for an errata (film.json "script_errata").\n` : ''; };

const SPEC_OBJECT_STATE_BRIEF = ['', '## Object state (film.json "object_state": "v1")', '- locations[].anchors[].desc is printed after "stands", "sits", ...: a place phrase that starts with a place word (at, by, in, on, behind, ...) and holds no posture word ("at the foot of the table by the door", never "standing at ...").', '- A light the script switches, a case that is opened, a lid that is closed: the prop has states (e.g. ["on", "off"], ["open", "closed"]) and default_state.', ''].join('\n');

// Hero props on disk: props read in detail (props[].read "detail", or no read) in the shot plans of two or more segments.
export function heroPropsOnDisk(filmDir) {
  const seen = new Map(); const dir = join(filmDir, 'segments');
  for (const seg of exists(dir) ? listDir(dir) : []) {
    const f = join(dir, seg, 'shots.json'); if (!exists(f)) continue;
    let plan; try { plan = readJSON(f); } catch { continue; }
    for (const id of new Set((plan.shots || []).flatMap((s) => (s.props || []).filter((p) => (p.read || 'detail') === 'detail').map((p) => p.id)))) seen.set(id, (seen.get(id) || 0) + 1);
  }
  return new Set([...seen].filter(([, n]) => n >= 2).map(([id]) => id));
}

export function runV11(filmDir, film, opts, { ROOT, checkInputs, markNotCurrent, staleIssue, staleSegment, pendingMarkdown }) {
  for (const [flag, list] of [['--accept', opts.accept], ['--accept-assets', opts.acceptAssets]]) if (list?.includes('all')) throw new Error(`${flag} all is refused for a Continuity V1.1 film: accept by segment name, after reading what changed`);
  const platforms = readJSON(join(ROOT, 'config', 'platforms.json')).platforms;
  const routes = loadRoutes(ROOT);
  const route = selectRoute(film, routes);
  const cardsDir = join(ROOT, 'knowledge', 'cards');
  const pending = { owed: [], errors: [], notes: [], warnings: [] };
  const log = (m) => { if (!opts.quiet) console.log(m); };
  // C3 G1-G4 (film.json "object_state": "v1", Owner 2026-12-02): off by default; off = every output as before.
  const os = objectStateOn(film);

  // Ingest + intake check (code), as on the old path.
  const md = readText(join(filmDir, film.source.script));
  const scriptPath = join(filmDir, 'work', 'script.json');
  let script = exists(scriptPath) ? readJSON(scriptPath) : null;
  // Owner errata (film.json "script_errata", src/premise.mjs): corrections of the Writer's text approved by the Owner,
  // applied to the parsed script; input/ is never edited. A film without the key reads exactly as before.
  const errataPath = film.script_errata ? join(filmDir, film.script_errata) : null;
  const errataDoc = errataPath && exists(errataPath) ? readJSON(errataPath) : null;
  if (errataPath && !errataDoc) throw new Error(`film.json script_errata names ${film.script_errata}, which does not exist`);
  const errataSha = errataDoc ? sha256(JSON.stringify(errataDoc)) : null;
  if (!script || script.source.sha256 !== sha256(md) || (script.errata?.sha256 ?? null) !== errataSha) {
    script = ingest(md, film.source.script);
    if (errataDoc) { const r = applyErrata(script, errataDoc); if (r.errors.length) throw new Error(`script errata (${film.script_errata}): ${r.errors.join('; ')}`); script = r.script; }
    writeJSON(scriptPath, script); log(`ingest: ${script.stats.scenes} scenes, ${script.stats.beats} beats, ${script.stats.lines} lines${errataDoc ? `, ${script.errata.applied.length} errata` : ''}`);
  }
  const check = checkScript(md);
  writeText(join(filmDir, 'work', 'INTAKE-REPORT.md'), intakeReport(check, film.source.script));
  if (check.fatal.length) throw new Error(`intake check failed (${check.fatal.join('; ')}): see ${join(filmDir, 'work', 'INTAKE-REPORT.md')}`);

  // The Writer's Performance Map (film.json source.performance_map, Owner 2026-12-08, src/perfmap.mjs): meaning per scene,
  // read only by the passes that already write the scene. Needs Performance DNA + object_state; without the key nothing
  // here runs and every brief and prompt is as before.
  const pmapRel = film.source?.performance_map || null;
  let pmapMd = null;
  if (pmapRel) { if (!exists(join(filmDir, pmapRel))) throw new Error(`film.json source.performance_map names ${pmapRel}, which does not exist`); pmapMd = readText(join(filmDir, pmapRel)); }
  // Reference spec (references/2) is required: contracts, the fold and the Resolver read its ids, anchors and looks.
  if (!film.references?.spec) throw new Error('a Continuity V1.1 film needs film.json references.spec (a references/2 spec)');
  const sources = referenceSources(film, filmDir);
  const specPath = join(filmDir, film.references.spec);
  let spec = null; let specReady = true;
  if (!exists(specPath)) {
    writeText(join(filmDir, 'briefs', 'references.md'), referenceSpecBriefV11({ film, script, specRel: film.references.spec }) + (os ? SPEC_OBJECT_STATE_BRIEF : '') + (space3dOn(film) ? space3dBrief() : ''));
    pending.owed.push({ file: film.references.spec, brief: 'briefs/references.md', step: 'Reference spec (LLM; schema "references/2")' });
    specReady = false;
  } else {
    spec = readJSON(specPath);
    const srcText = readText(join(filmDir, film.source.characters)) + '\n' + md;
    const speakers = [...new Set(script.scenes.flatMap((sc) => sc.beats.filter((b) => b.kind === 'line' && !b.channel).map((b) => b.speaker)))];
    const rv = validateReferenceSpecV2(spec, { sourceText: srcText, speakers });
    pending.notes.push(...rv.warnings.map((w) => `[${w.rule}] ${w.msg}`));
    if (rv.errors.length) { pending.errors.push(...rv.errors); specReady = false; }
    // Space first (film.json "space3d": "v1", src/space3d.mjs): every location is one measured space.
    if (space3dOn(film)) { const s3 = validateSpace3d(spec); pending.notes.push(...s3.warnings.map((w) => `[${w.rule}] ${w.where}: ${w.msg}`)); if (s3.errors.length) { pending.errors.push(...s3.errors); specReady = false; } }
    if (os) { const sv = checkSpecObjectState(spec, POSTURES); if (sv.errors.length) { pending.errors.push(...sv.errors.map((e) => ({ ...e, where: `${film.references.spec} ${e.where}` }))); specReady = false; } }
  }
  // C3 Performance DNA (film.json "performance": "dna/1"): references/performance.json, written in the reference pass
  // from the Writer's characters file. Owed once per film; checked on every run (verbatim SOURCE quotes, visible signs).
  const perf = perfOn(film); let dna = null;
  if (perf && specReady) {
    const dPath = join(filmDir, loadDnaPath(film));
    const charSha = sha256(readFileSync(join(filmDir, film.source.characters)));
    if (!exists(dPath)) {
      writeText(join(filmDir, 'briefs', 'performance.md'), performanceBrief({ film, spec, charSha }) + (pmapMd ? mapDnaSection() : ''));
      pending.owed.push({ file: loadDnaPath(film), brief: 'briefs/performance.md', step: 'Performance DNA (LLM, same pass as the reference spec; schema performance-dna/1)' });
    } else {
      dna = readJSON(dPath);
      const dv = validateDna(dna, { sourceText: readText(join(filmDir, film.source.characters)) + '\n' + md + (pmapMd ? '\n' + pmapMd : ''), charactersSha: charSha, spec });
      pending.warnings.push(...dv.warnings);
      if (dv.errors.length) { pending.errors.push(...dv.errors); dna = null; }
      else for (const g of dnaGate(dna, { os }).filter((x) => x.blocks)) pending.notes.push(`Gate 1: ${g.who} (${g.tier}) ${!os && g.tier === 'principal' && !g.approved ? 'waits for the Owner\'s review of its Performance DNA' : `has undecided field(s) ${g.open.join(', ')}`} (work/PERFORMANCE-DNA.md); its segments are not render-ready.`);
      writeText(join(filmDir, 'work', 'PERFORMANCE-DNA.md'), dnaReport(readJSON(dPath), spec, { os }));
    }
  }
  // The leads (2026-12-20): the principal characters of the Performance DNA. The camera stays with them (CAM8 below) and
  // their camera views are the last dropped when a clip is over the route limit (resolver).
  const leads = new Set((dna?.characters || []).filter((c) => c.tier === 'principal').map((c) => c.id));
  // Hero props (film-set rules, 2026-12-20): a prop read in detail in two or more segments' shot plans on disk.
  const heroProps = heroPropsOnDisk(filmDir);
  // C3 gates (Owner 2026-12-01): film.json "performance_stage" dry_run (default) | pilot | full; never the whole film
  // straight after the flag goes on (src/perfgates.mjs).
  const stage = perf ? perfStage(film, pending) : null;
  let pm = null;
  if (pmapMd && specReady) {
    if (!(perf && os)) pending.warnings.push({ rule: 'PMAP-OFF', where: pmapRel, msg: 'a Writer Performance Map needs film.json "performance": "dna/1" and "object_state": "v1": it is not used' });
    else {
      pm = loadPerfMap({ md: pmapMd, scriptMd: md, script, spec, file: pmapRel });
      pending.errors.push(...pm.errors); pending.warnings.push(...pm.warnings); pending.notes.push(...pm.notes);
      if (!pm.on || pm.errors.length) pm = null;
    }
  }
  const nameOfSpec = (w) => (spec?.characters || []).find((c) => c.id === w)?.name || w;
  const pmRows = [];
  // Script premise check (code, src/premise.mjs): a scripted change with no scripted start state is the Writer's gap.
  // It is listed for the Owner and in the scene's contract brief; the Director may not fill it with a move (CS10).
  const premise = specReady ? premiseGaps(script, namesFromSpec(spec)) : [];
  if (specReady) writeText(join(filmDir, 'work', 'SCRIPT-PREMISE.md'), premiseReport(premise, script.errata?.applied || []));
  // Each gap is a class C (or D: unknown subject) item for the Owner; it blocks render of its segments (gate below).
  // A location board is gated by its topology check (resolver boardGate): a FAIL record or, where the location asks
  // for one, no PASS record leaves the file unbound (spatial repair 2026-11-27). Hashes are cached per run.
  const shaCache = new Map();
  const fileSha = (p) => { if (!shaCache.has(p)) shaCache.set(p, sha256(readFileSync(p))); return shaCache.get(p); };
  // Space first: the 3D model of a place (<LOC>.space) lives in board-work/, beside the other steps of its board chain.
  const workImage = (id) => { if (!/\.space$/.test(id)) return null; for (const ext of IMAGE_EXT) { const path = join(filmDir, 'board-work', `${id}.${ext}`); if (exists(path)) return { path, ext, character_style: null }; } return null; };
  const findImage = (id) => {
    const f = findReference(sources, id) ?? workImage(id);
    if (!f || !spec) return f;
    const g = boardGate(spec, id, () => fileSha(f.path));
    return g?.rejected ? { ...f, rejected: g.rejected } : g?.record ? { ...f, board_check: g.record } : f;
  };
  // Camera views that failed their eye check (src/camcheck.mjs, work/camera-checks/): the FAIL record of this very file.
  const camChecks = space3dOn(film) ? loadChecks(filmDir) : new Map();
  const camRejected = (id) => { if (!camChecks.size) return null; const f = findReference(sources, id); if (!f) return null; const r = checkOf(camChecks, id, fileSha(f.path)); return r?.verdict === 'FAIL' ? r : null; };
  const declared = spec ? specIds(spec) : [];
  const assetExists = (id) => !!findImage(id) || declared.includes(id);
  // O-4 representation overrides (Owner decisions, film.json). An invalid list applies nothing.
  const ovErrors = validateOverrides(film.representation_overrides, spec);
  pending.errors.push(...ovErrors.map((e) => ({ ...e, where: `film.json ${e.where}` })));
  const overrides = ovErrors.length ? [] : film.representation_overrides || [];
  if (!(opts.scene || (film.scenes || []).length)) pending.notes.push(`no scene selected yet: run \`node src/cli.mjs overview ${film.dir}\`, then list the scenes in film.json "scenes"`);
  const resegPath = join(filmDir, 'resegment.json');
  const resegment = exists(resegPath) ? readJSON(resegPath) : {};

  // World fold V1.1 over every valid contract in film order (people and objects; contract.mjs buildWorldV11).
  const contracts = new Map();
  if (specReady) for (const k of film.scenes || []) {
    const p = join(filmDir, 'contracts', `${k}.json`); const sc = script.scenes.find((s) => s.key === k);
    if (!sc || !exists(p)) continue;
    const c = readJSON(p);
    if (!validateContractV2(c, sc, { assetExists, spec, script, objectState: os }).errors.length) contracts.set(k, c);
  }
  const world = specReady ? buildWorld({ film, script, contracts, spec }) : null;
  // C3 G1: what the handling declarations say. A declaration is not a check (Owner): G2-G4 hold it against the shots.
  if (os && specReady) {
    const sums = [...contracts].map(([k, c]) => handlingSummary(c, script.scenes.find((s) => s.key === k)).counts);
    const t = sums.reduce((a, x) => Object.fromEntries(Object.keys(x).map((k) => [k, (a[k] || 0) + x[k]])), {});
    pending.notes.push(`object_state v1: ${contracts.size} valid contract(s); ${t.action_beats || 0} action beat(s): ${t.ops || 0} declared op(s), ${t.none || 0} declared "none", ${t.missing || 0} missing; ${t.unmodeled || 0} UNMODELED op(s), ${t.transfers || 0} transfer(s), ${t.simultaneous || 0} simultaneous. Declarations are not proof: each op is checked against the shots (G2) and the prompt (G3/G4).`);
  }
  // Owner decisions and premise gaps (src/gate.mjs): a gap is closed only by an errata (it is gone from the script)
  // or by an open decision that names it in `premise` and that the Owner has chosen.
  const decisions = collectDecisions(contracts);
  const gapRows = premiseStatus(premise, decisions, { os });
  for (const g of gapRows.filter((x) => x.open)) pending.warnings.push({ rule: g.class === 'D' ? 'SP-EVIDENCE' : 'SP-PREMISE', where: `script ${g.scene} beat ${g.beat} (${g.id})`, msg: `"${g.text}" needs ${[].concat(g.who).join(' or ')} ${g.needs}, and the script never writes it: the Writer's gap${g.via ? ` (${g.via})` : ''}. ${g.decision ? `Open decision ${g.decision} (${g.decision_status}) waits for the Owner` : 'List it as an open decision with premise ["' + g.id + '"] in the scene contract'}; render of its segments is blocked (DECISIONS.md). Do not invent a move for it.` });
  // Every move the script does not write, for the Owner's review (the code checks its form, not its psychology).
  if (specReady) writeText(join(filmDir, 'work', 'DIRECTOR-MOVES.md'), directorMoves(contracts));
  const open = (world?.findings || []).filter((f) => ['open', 'conflict'].includes(f.level) && !['order-missing', 'event-id-collision', 'redeclared', 'from-mismatch', 'enter-while-present', 'exit-while-absent'].includes(f.kind));
  if (open.length) pending.notes.push(`world state: ${open.length} undecided object state(s) for the Owner (see continuity/*.json and REPORT.md); the segments that depend on them are not render-ready.`);

  // Episode packing (film.json segment.algorithm "episode-packing", Owner unlock 2026-11-29): the cuts of every scene
  // of an episode are chosen together so that scene tails and heads share clips (src/segment.mjs planEpisodes). The
  // segments already on disk are kept where the same number of clips allows (fewest Director files to redo).
  const episodeMode = film.segment?.algorithm === 'episode-packing' && !!world;
  const onDisk = new Map(); const diskByScene = new Map();
  for (const d of listDir(join(filmDir, 'segments'))) {
    const p = join(filmDir, 'segments', d, 'segment.json'); if (!exists(p)) continue;
    const s = readJSON(p); onDisk.set(`${s.scene}:${s.beats[0]}-${s.beats[1]}`, d);
    const irp = join(filmDir, 'segments', d, 'prompt.ir.json');
    const ir = exists(irp) ? readJSON(irp) : null;
    if (!diskByScene.has(s.scene)) diskByScene.set(s.scene, []);
    if (ir) diskByScene.get(s.scene).push({ beats: s.beats, images: (ir.bindings || []).map((b) => b.image_id || b.entity || b.id), chars: ir.chars, predicted: s.packing?.load?.predicted_prompt_chars });
  }
  // A range moved to stale/ by a re-cut keeps its measured length and images for the planner (newest folder wins), so
  // it is not estimated again from the median ratio and chosen again: without this the plan swings between two cuts,
  // each looking better only while it is not measured (2026-12-02, the-dropped-pen EP06/EP19). It is never "kept".
  if (episodeMode) {
    const seen = new Set([...diskByScene].flatMap(([k, v]) => v.map((d) => `${k}:${d.beats[0]}-${d.beats[1]}`)));
    for (const d of listDir(join(filmDir, 'stale')).sort().reverse()) {
      const p = join(filmDir, 'stale', d, 'segment.json'); const irp = join(filmDir, 'stale', d, 'prompt.ir.json');
      if (!exists(p) || !exists(irp)) continue;
      const s = readJSON(p); const key = `${s.scene}:${s.beats[0]}-${s.beats[1]}`;
      if (seen.has(key) || !(film.scenes || []).includes(s.scene)) continue;
      seen.add(key); const ir = readJSON(irp);
      if (!diskByScene.has(s.scene)) diskByScene.set(s.scene, []);
      diskByScene.get(s.scene).push({ beats: s.beats, images: (ir.bindings || []).map((b) => b.image_id || b.entity || b.id), chars: ir.chars, predicted: s.packing?.load?.predicted_prompt_chars, stale: true });
    }
  }
  // S8: the render ledger. Rendered clips are immutable: the planner keeps their segments and joins, their exports are
  // frozen, and a change of the data that would print another prompt for them is reported, never written.
  const ledger = loadLedger(filmDir, film);
  pending.errors.push(...ledger.errors);
  const locked = ledger.lockedClips.size ? lockedPlan(ledger) : null;
  const confirmations = loadConfirmations(filmDir, film);
  // RC6 repair ledger (object_state films): rewrites per author file and their progress; written by code only.
  const repairPath = join(filmDir, 'work', 'repair-ledger.json');
  // repair-ledger/2 counts per scene; a /1 ledger (per file) is read once and its files are dropped (re-baselined).
  const oldLedger = os && exists(repairPath) ? readJSON(repairPath) : null;
  const repairLedger = oldLedger?.schema === 'repair-ledger/2' ? oldLedger : { schema: 'repair-ledger/2', rounds: REPAIR_ROUNDS, scenes: {} };
  let prevHands = new Map(); // HAND_OCCUPANCY repairs of the scene before, by person (same-cause grouping)
  pending.errors.push(...confirmations.errors);
  const allReview = [];
  // C3: QC results of every compiled segment, REVIEW items they raise (perf on), and each acting person's last exit
  // state from the Scene Performance Map ({family, level, state, segment}) for the next segment's carry-in.
  const qcResults = []; const allPerfReview = []; const lastExit = new Map();
  const osRows = []; const POSTURE_ING = new Set(POSTURES.filter((x) => /ing$/.test(x))); // C3 G4 (object_state)
  const planNow = () => planEpisodes({ film, script, contracts, scenes: film.scenes || [], resegment, keep: new Set(onDisk.keys()), maxImages: route.max_images, disk: (k) => diskByScene.get(k) || [], locked });
  let episodePlan = episodeMode ? planNow() : null;

  const scenes = opts.scene ? [opts.scene] : film.scenes || [];
  const sceneResults = []; const looksNeeded = [];
  let prevSlice = null; // the last slice of the previous scene in this run (B8 hand-off across scenes)
  let gateCarry = []; // Owner-gate items unsettled at the end of the previous scene (src/gate.mjs)
  for (const key of scenes) {
    const scene = script.scenes.find((s) => s.key === key);
    if (!scene) throw new Error(`scene ${key} not in script`);
    const carryIn = gateCarry; gateCarry = []; // a scene that stops early hands nothing on
    const cPath = join(filmDir, 'contracts', `${key}.json`);
    if (!exists(cPath)) {
      prevSlice = null;
      if (!specReady) { pending.notes.push(`${key}: Scene Contract waits for ${film.references.spec} (contracts use its IDs).`); continue; }
      writeText(join(filmDir, 'briefs', `contract-${key}.md`), contractBriefV11(scene, film, spec, inheritedBriefV11(world, key) + premiseBrief(premise, key)) + (perf && os ? scenePerfSection({ dna, spec }) : '') + (pm ? mapContractSection({ pm, script, key, scene, nameOf: nameOfSpec }) : ''));
      pending.owed.push({ file: `contracts/${key}.json`, brief: `briefs/contract-${key}.md`, step: 'Scene Contract (LLM, scene-contract/2)' });
      continue;
    }
    // A contract is checked against the spec's ids and anchors: with no valid spec, the scene waits (no crash).
    if (!specReady) { pending.notes.push(`${key}: Scene Contract is checked once ${film.references.spec} is written and valid.`); prevSlice = null; continue; }
    const contract = readJSON(cPath);
    const cv = validateContractV2(contract, scene, { assetExists, spec, script, objectState: os });
    if (perf && os) cv.errors.push(...validateScenePerf(contract, { dna, key }).errors);
    if (pm) cv.errors.push(...validateMapIntents(contract, { pm, scene, key }).errors);
    if (cv.errors.length) { pending.errors.push(...cv.errors); prevSlice = null; continue; }
    pending.warnings.push(...cv.warnings.filter((w) => ['CS10', 'CS11', 'CS12', ...(os ? ['CS8b', 'CS11b', 'OS2', 'OS8', 'CS9w'] : [])].includes(w.rule))); // moves for a later beat (prose), passing actions as places (RC5), start states taken from an action (RC2) // a move placed for a later beat (prose check)
    const gaps = contractGaps(contract, declared, key, film.references.spec);
    if (gaps.error) { pending.errors.push(gaps.error); prevSlice = null; continue; }
    const undeclared = gaps.props;
    if (undeclared.length) pending.notes.push(`${key}: ${undeclared.join(', ')} not in ${film.references.spec}, so no board or reference prompt exists for it`);
    // Contract against the fold: B2, B3, B8 (inheritance), W4, W6.
    const cl = lintContinuityContract({ world, key, contract });
    pending.warnings.push(...cl.warnings);
    if (cl.errors.length) { pending.errors.push(...cl.errors); prevSlice = null; continue; }
    const rView = rhythmContractView(contract, world, key);

    // Segment (code, src/segment.mjs unchanged), with RM5 feedback applied inside the same run.
    let segs; let guard = 0;
    for (;;) {
      segs = segmentScene(scene, contract, film, resegment, episodePlan?.ranges.get(key) ?? null);
      let recut = false;
      for (const seg of segs) {
        const dir = join(filmDir, 'segments', seg.segment);
        const segPath = join(dir, 'segment.json');
        const old = exists(segPath) ? readJSON(segPath) : null;
        if (old && (old.beats[0] !== seg.beats[0] || old.beats[1] !== seg.beats[1] || old.duration_s !== seg.duration_s)) {
          if (ledger.lockedSegs.has(seg.segment) || ledger.lockedSegs.has(old.segment)) throw new Error(`LOCKED: ${seg.segment} belongs to a rendered clip (render ledger) and its cut would change (${JSON.stringify(old.beats)} ${old.duration_s} s -> ${JSON.stringify(seg.beats)} ${seg.duration_s} s). Stop: the Owner decides.`);
          staleSegment(filmDir, seg.segment, 'segment boundaries changed');
        }
        writeJSON(segPath, seg);
        const rPath = join(dir, 'rhythm.json');
        if (!exists(rPath)) continue;
        const rv = validateRhythm(readJSON(rPath), seg, contract, scene, film);
        if (rv.resegment && ledger.lockedSegs.has(seg.segment)) { pending.errors.push({ rule: 'LOCKED', where: `segments/${seg.segment}/rhythm.json`, msg: `RM5: the rhythm needs ${rv.total} s, but ${seg.segment} belongs to a rendered clip: its cut is not changed. Fix the rhythm map or ask the Owner to unlock the clip.` }); continue; }
        if (rv.resegment && ['need-packing', 'episode-packing'].includes(film.segment?.algorithm) && rv.total <= (film.segment.max_s || 30)) {
          const want = Math.ceil(rv.total);
          resegment[`${seg.segment}@extend`] = { scene: key, kind: 'extend', beats: seg.beats, duration_s: want, reason: `RM5: rhythm needs ${rv.total} s in ${seg.duration_s} s`, at: new Date().toISOString() };
          writeJSON(resegPath, resegment);
          if (episodeMode) episodePlan = planNow(); // the longer segment may no longer share its clip
          const grown = segmentScene(scene, contract, film, resegment, episodePlan?.ranges.get(key) ?? null).find((s) => s.beats[0] === seg.beats[0] && s.beats[1] === seg.beats[1]);
          if (grown) writeJSON(segPath, grown);
          pending.notes.push(`${seg.segment}: rhythm needs ${rv.total} s > ${seg.duration_s} s; segment extended to ${want} s (need-packing). Set duration_s ${want} in its rhythm.json.`);
          recut = true; break;
        }
        if (rv.resegment) {
          const split = proposeSplit(seg, scene, beatSeconds(scene, contract, film.speech_wps));
          if (split) {
            resegment[`${seg.segment}@${split}`] = { scene: key, split_after_beat: split, reason: `RM5: rhythm needs ${rv.total} s in ${seg.duration_s} s`, at: new Date().toISOString() };
            writeJSON(resegPath, resegment);
            if (episodeMode) episodePlan = planNow();
            staleSegment(filmDir, seg.segment, `re-cut after beat ${split} (RM5)`);
            pending.notes.push(`${seg.segment}: rhythm needs ${rv.total} s > ${seg.duration_s} s; re-cut after beat ${split}. Old files moved to stale/.`);
            recut = true; break;
          }
        }
      }
      if (!recut || ++guard > 3) break;
    }
    for (const d of listDir(join(filmDir, 'segments'))) if (d.startsWith(key + '-') && !segs.some((s) => s.segment === d)) {
      staleSegment(filmDir, d, 'segment no longer produced');
      for (const pid of film.export?.platforms || []) { const ed = join(filmDir, 'export', pid, d); if (exists(ed) && !exists(join(ed, 'NOT-CURRENT.md'))) writeText(join(ed, 'NOT-CURRENT.md'), `# ${d}: this segment is no longer produced\n\nThe scene was cut again (its beats now belong to other segments). Do not render from this folder.\n`); }
    }

    // Owner gate: what this scene's staging waits for (src/gate.mjs); a CONTINUOUS scene inherits what is unsettled.
    const gateRun = sceneGateBlockers({ key, contract, segs, gaps: gapRows, decisions, lastBeat: scene.beats[scene.beats.length - 1].n, carried: carryIn, continuous: /CONTINUOUS/i.test(scene.heading || '') && contract.time_passes !== true });
    const gateBy = gateRun.bySeg; gateCarry = gateRun.carryOut;
    const plans = []; const handoffs = [];
    // S4: what the audience has just seen, for the scene's first segment (same moment or undecided boundary only).
    const prevResult = sceneResults.length && sceneResults[sceneResults.length - 1].key === (film.scenes || [])[(film.scenes || []).indexOf(key) - 1] ? sceneResults[sceneResults.length - 1] : null;
    // The plan of the previous scene's LAST segment, never the last one planned so far (a later segment may not be
    // planned yet: then no shot is named, and the digest changes once it is, so the first segment is reviewed again).
    const prevLast = prevResult ? prevResult.plans.find((q) => q.seg === prevResult.segs[prevResult.segs.length - 1]) || null : null;
    const ctx = chainContext({ world, key, script, spec, prevLast, prevPending: prevResult && !prevLast ? prevResult.segs[prevResult.segs.length - 1]?.segment : null });
    for (const seg of segs) {
      const firstSeg = segs.indexOf(seg) === 0; const ctxText = firstSeg ? ctx.text : ''; const ctxIn = firstSeg && ctx.digest ? { 'previous scene': ctx.digest } : {};
      if (perf && !dna) { pending.notes.push(`${seg.segment}: waits for the Performance DNA (references/performance.json).`); continue; }
      const isLocked = ledger.lockedSegs.has(seg.segment);
      const dir = join(filmDir, 'segments', seg.segment);
      const slice = sliceSegment(world, key, contract, seg, spec);
      // B8: start(N+1) takes over end(N), segment to segment and scene to scene (structure; no plan needed).
      const ho = lintHandoff(prevSlice, slice); prevSlice = slice;
      handoffs.push(...ho.errors);
      if (ho.errors.length) { pending.errors.push(...ho.errors); continue; }
      const rPath = join(dir, 'rhythm.json');
      // C3 (perf on): who acts here, and the exit state each brought from the segment just before (same moment or not).
      const presentHere = [...new Set([...Object.entries(slice.start?.people || {}).filter(([, q]) => q.presence === 'present').map(([w]) => w), ...(slice.events || []).filter((e) => e.attr === 'scene_presence' && e.to === 'present').map((e) => e.who)])];
      const prevSegId = firstSeg ? prevResult?.segs?.[prevResult.segs.length - 1]?.segment ?? null : segs[segs.indexOf(seg) - 1].segment;
      const continuousIn = !firstSeg || timeContinuous(slice.boundary?.kind);
      const prevExit = new Map(perf ? presentHere.filter((w) => lastExit.get(w)?.segment === prevSegId).map((w) => [w, { ...lastExit.get(w), continuous: continuousIn }]) : []);
      if (pm) { const present = [...new Set([...presentHere, ...(seg.lines || []).map((l) => l.speaker)])]; ctxIn['performance map'] = sha256(JSON.stringify([pm.scenes.get(key) || null, intentsFor(contract, seg), firstSeg ? carriedExits(pm, script, key, present) : []])).slice(0, 16); }
      if (perf) Object.assign(ctxIn, { 'performance dna': dnaDigest(dna, presentHere.filter((w) => acts(dna, w))), 'carried in': sha256(JSON.stringify([...prevExit].sort())).slice(0, 16) });
      const perfR = perf ? rhythmPerfSection({ dna, spec, present: presentHere, prevExit, seg, scene: os ? contract.performance : null }) : '';
      const writeRhythmBrief = () => writeText(join(filmDir, 'briefs', `rhythm-${seg.segment}.md`), rhythmBrief(seg, rhythmContractView(contract, world, key, slice), scene, film) + ctxText + perfR + (perf ? claritySection({ seg, contract }) : '') + (os ? rhythmBriefObjectState(slice) : '') + (pm ? mapSegmentSection({ pm, contract, seg, nameOf: nameOfSpec, kind: 'rhythm' }) : ''));
      if (!exists(rPath)) {
        writeRhythmBrief();
        pending.owed.push({ file: `segments/${seg.segment}/rhythm.json`, brief: `briefs/rhythm-${seg.segment}.md`, step: 'Rhythm Map (LLM)' });
        continue;
      }
      const rhythm = perf && os ? withScene(readJSON(rPath), contract) : readJSON(rPath);
      const rv = validateRhythm(rhythm, seg, contract, scene, film);
      // C3 G2: time for the declared ops; Story Clarity evidence names its display or prop (object_state films only).
      if (os) { const ro = checkRhythmObjectState(rhythm, { seg, contract, spec }); rv.errors.push(...ro.errors); rv.warnings.push(...ro.warnings); }
      if (perf) rv.errors.push(...validateMap(rhythm, { seg, scene, script, dna, present: presentHere, prevExit, sceneOrder: film.scenes || [], sceneMap: os ? contract.performance : null }).errors, ...validateClarity(rhythm, { seg, scene, contract }).errors);
      if (pm && perf) rv.errors.push(...validateMapFamilies(rhythm, { pm, contract, seg }).errors);
      if (rv.errors.length) { writeRhythmBrief(); pending.errors.push(...rv.errors); continue; }
      if (perf) for (const m of rhythm.performance || []) lastExit.set(m.who, { ...mapExit(m), segment: seg.segment });
      const contractSha = sha256(readText(cPath)); const segSha = sha256(JSON.stringify(seg));
      const scriptSha = sha256(JSON.stringify(scene.beats.filter((b) => b.n >= seg.beats[0] && b.n <= seg.beats[1])));
      const staleR = checkInputs(dir, 'rhythm', readText(rPath), { contract: contractSha, segment: segSha, script: scriptSha, ...ctxIn }, opts, seg.segment, pending);
      if (staleR && isLocked) pending.warnings.push({ rule: 'LOCKED-STALE', where: `segments/${seg.segment}/rhythm.json`, msg: `inputs changed (${staleR.join(', ')}), but ${seg.segment} belongs to rendered clip ${ledger.lockedSegs.get(seg.segment).clip}: nothing is rewritten and its export stays as rendered; the change is listed for the Owner` });
      else if (staleR) { writeRhythmBrief(); pending.errors.push(staleIssue(seg.segment, 'rhythm', staleR)); markNotCurrent(filmDir, film, seg.segment, 'rhythm', staleR); continue; }
      const { log: klog, text: cards } = routeCards(rhythm, seg, contract, cardsDir, space3dOn(film) ? { always: ['camera-placement'] } : {});
      writeJSON(join(dir, 'knowledge.log.json'), klog);
      const ov = overridesFor(overrides, seg.segment);
      const sPath = join(dir, 'shots.json');
      const earlierSegs = segs.slice(0, segs.indexOf(seg));
      const earlier = plans.filter((p) => earlierSegs.includes(p.seg));
      const waiting = earlierSegs.filter((s) => !earlier.some((p) => p.seg === s)).map((s) => s.segment);
      const briefPath = join(filmDir, 'briefs', `shots-${seg.segment}.md`);
      if (waiting.length && !exists(sPath)) {
        writeText(briefPath, `# Brief: Adaptive Shot & Cut Plan ${seg.segment} — not ready\n\nWrite ${waiting.join(', ')} shots.json first. This brief carries what earlier segments of the scene show, so it is written after them.\n`);
        pending.notes.push(`${seg.segment}: Shot Plan waits for ${waiting.join(', ')} (its brief carries what earlier segments show).`);
        continue;
      }
      // Boards for the brief: everyone present at the start or entering, as the Resolver would bind them.
      const people = [...new Set([...Object.entries(slice.start?.people || {}).filter(([, p]) => p.presence === 'present').map(([w]) => w), ...(slice.events || []).filter((e) => e.attr === 'scene_presence' && e.to === 'present').map((e) => e.who)])];
      const pre = resolveSegment({ spec, slice, plan: { shots: [{ cast: people.map((w) => ({ who: w, read: 'body' })) }] }, contract, route, routeId: route.id, findImage, overrides, world });
      const locSpec = (spec.locations || []).find((l) => l.id === contract.location?.id) || null;
      const preLoc = pre.bindings.find((b) => b.kind === 'location');
      writeText(briefPath, ctxText + shotsBriefV11(seg, rhythm, contract, scene, film, cards, klog, {
        earlier, waiting, slice, locSpec, view: rView, transitions: pre.transitions,
        boards: pre.bindings.filter((b) => b.kind === 'character').map((b) => ({ who: b.id, image: b.image, phrase: b.look?.phrase, needed: b.needed ? Object.entries(b.needed).map(([a, v]) => `${a}=${v}`).join(', ') : null })),
        location: preLoc ? { image: preLoc.image, phrase: preLoc.state?.phrase, needed: preLoc.needed ? Object.entries(preLoc.needed).map(([a, v]) => `${a}=${v}`).join(', ') : null } : null,
      }) + (perf ? shotPerfSection({ dna, spec, rhythm, present: presentHere, os, used: os ? usedSigns(earlier) : null }) : '') + (os ? shotsBriefObjectState(slice, contract, scene, seg, promptV1On(film)) : '') + (pm ? mapSegmentSection({ pm, contract, seg, nameOf: nameOfSpec, kind: 'shots' }) : ''));
      if (!exists(sPath)) { pending.owed.push({ file: `segments/${seg.segment}/shots.json`, brief: `briefs/shots-${seg.segment}.md`, step: 'Shot & Cut Plan (LLM, shot-plan/2)' }); continue; }
      const plan = readJSON(sPath);
      const sv = validateShotsV2(plan, seg, rhythm, contract, slice.objects, { objectState: os });
      // C3 G2: every declared op in exactly one shot; holder and carry as the ledger has them; places; distant figures.
      if (os) { const po = checkPlanObjectState(plan, { seg, slice, expected: expectedShotStates(slice, plan, world.catalog), contract, rhythm, scene }); sv.errors.push(...po.errors); sv.warnings.push(...po.warnings); }
      if (perf) sv.errors.push(...validateActing(plan, { seg, lines: seg.lines, dna, contract, rhythm, os }).errors);
      if (pm) sv.errors.push(...validateShotIntents(plan, { pm, contract, seg, rhythm, scene }).errors);
      if (sv.errors.length) { pending.errors.push(...sv.errors); continue; }
      // Prompt V1 (opt-in): the clip this one goes straight on from (same scene, or a continuous cut), for the seam.
      const v1 = promptV1On(film);
      const seamFrom = leanPromptOn(film) ? (firstSeg ? (continuousIn ? prevLast : null) : plans.find((q) => q.seg === segs[segs.indexOf(seg) - 1]) || null) : null;
      const seamCast = seamFrom ? ((seamFrom.plan.shots || []).slice(-1)[0]?.cast || []).filter((c) => ['face', 'body'].includes(c.read)).map((c) => c.who) : [];
      const resolution = resolveSegment({ spec, slice, plan, contract, route, routeId: route.id, findImage, overrides, world, weigh: os, textProps: os, v1: v1 ? { expected: expectedShotStates(slice, plan, world.catalog), seamCast } : null, space3d: space3dOn(film), camRejected, leads, heroProps });
      // STALE: the plan is tied to the state it was written against (slice + chosen board ids, never image bytes).
      const shotInputs = { contract: contractSha, segment: segSha, 'rhythm.json': sha256(readText(rPath)), 'knowledge cards': klog.loaded.join(','), 'world state': sha256(worldDigestV11(slice, resolution.boards)), ...ctxIn };
      for (const e of earlierSegs) { const f = join(filmDir, 'segments', e.segment, 'shots.json'); shotInputs[`${e.segment} shots.json`] = exists(f) ? sha256(readText(f)) : 'missing'; }
      const staleS = checkInputs(dir, 'shots', readText(sPath), shotInputs, opts, seg.segment, pending);
      if (staleS && isLocked) pending.warnings.push({ rule: 'LOCKED-STALE', where: `segments/${seg.segment}/shots.json`, msg: `inputs changed (${staleS.join(', ')}), but ${seg.segment} belongs to rendered clip ${ledger.lockedSegs.get(seg.segment).clip}: nothing is rewritten and its export stays as rendered; the change is listed for the Owner` });
      else if (staleS) { pending.errors.push(staleIssue(seg.segment, 'shots', staleS)); markNotCurrent(filmDir, film, seg.segment, 'shots', staleS); continue; }
      if ((plan.knowledge_cards || []).join() !== klog.loaded.join()) sv.warnings.push({ rule: 'SP6', where: `segments/${seg.segment}/shots.json knowledge_cards`, msg: `plan lists ${(plan.knowledge_cards || []).join(', ') || 'none'}; router loaded ${klog.loaded.join(', ')}` });
      // Linter V1.1 on the plan: B1, B5, B8, B9, B11 (block); W1, W2, W3, W5, W7, EVT-POS (warn); I5 (info).
      const lc = lintContinuityShots({ world, key, contract, seg, slice, plan, rhythm, spec, space3d: space3dOn(film) });
      const expected = lc.expected || expectedShotStates(slice, plan, world.catalog);
      const { ir, text } = compileV11({ film, contract, seg, rhythm, plan, slice, expected, resolution, spec, overrides: ov, perf: perf ? { dna, seatZones: film.c3?.seat_zones } : null, seam: seamFrom ? { segment: seamFrom.seg.segment, plan: seamFrom.plan, ir: seamFrom.ir } : null });
      writeJSON(join(dir, 'prompt.ir.json'), ir);
      writeText(join(dir, 'prompt.txt'), text);
      writeText(join(dir, 'prompt.trace.md'), traceMarkdownV11(ir));
      const b10 = checkIR(ir, { slice, expected, spec });
      // Kept L rules only (continuity: true drops L5, L6, L7 structure, L9: B1/B5/B8/B7 own them now).
      const lr = lint({ film, contract, seg, rhythm, plan, ir, text, world: null, continuity: true });
      const b4 = resolution.errors.filter((e) => e.rule === 'B4');
      const errors = [...lc.errors, ...b10, ...lr.errors, ...b4];
      const warnings = [...rv.warnings, ...sv.warnings, ...lc.warnings, ...lr.warnings, ...resolution.warnings];
      const info = [...lc.info, ...resolution.info];
      writeJSON(join(dir, 'lint.json'), { schema: 'lint/2', continuity: 'v1.1', errors, warnings, info, render_blockers: resolution.blockers, resolver_findings: resolution.errors.filter((e) => e.rule !== 'B4'), open_decision_dependencies: lc.open_decision_dependencies });
      pending.warnings.push(...warnings.filter((w) => V11_WARN.test(w.rule)).map((w) => ({ ...w, where: w.where.startsWith('segments/') || w.where.startsWith(seg.segment) ? w.where : `${seg.segment} ${w.where}` })));
      looksNeeded.push(...resolution.looks_needed.map((l) => ({ ...l, segment: seg.segment })));
      if (errors.length) { pending.errors.push(...errors.map((e) => ({ ...e, where: /^(segments\/|contracts\/)/.test(e.where) || e.where.startsWith(seg.segment) ? e.where : `${seg.segment} ${e.where}` }))); continue; }
      plans.push({ seg, rhythm, plan, ir, text, slice, expected, resolution, klog, lint: { warnings, info, deps: lc.open_decision_dependencies } });
    }
    // CAM8 (2026-12-20): in every scene a lead is seen in, the lead's face is read in at least one medium or close shot,
    // and the leads hold at least half of the scene's close shots (warning). Per scene, not per clip: a clip may keep a
    // lead at a distance on purpose.
    if (leads.size && plans.length && plans.length === segs.length) {
      const lc8 = leadCoverage(plans.flatMap((q) => q.plan.shots || []), leads, key, `shots.json of ${segs.map((s) => s.segment).join(', ')}`);
      pending.errors.push(...lc8.errors); pending.warnings.push(...lc8.warnings);
    }
    const worldFindings = (world.findings || []).filter((f) => (f.scenes || []).includes(key));
    if (plans.length === segs.length) writeJSON(join(filmDir, 'continuity', `${key}.json`), { scene: key, continuity: 'v1.1', boundary: world.boundaries.get(key), world: worldFindings, handoff: handoffs });
    // S2/S7: REVIEW items of this scene's first segment (the cut from the scene before), with their confirmations.
    const rawReview = chainItems({ world, key, contract, spec, script, prev: prevResult, first: segs[0]?.segment });
    const applied = applyConfirmations(rawReview, confirmations, script);
    pending.errors.push(...applied.errors.filter((e) => !/no such REVIEW item/.test(e.msg)));
    const review = applied.items; allReview.push(...review);
    // Object-state films (RC6, 2026-12-03): the scene-cut checks are NOTES in work/CHAIN-REVIEW.md, not REVIEW gates.
    const reviewBy = new Map(segs.map((s) => [s.segment, os ? [] : review.filter((x) => x.status !== 'confirmed' && x.segments.includes(s.segment))]));
    const repairBy = new Map(segs.map((s) => [s.segment, []])); const heldBy = new Map(segs.map((s) => [s.segment, []]));
    const blocksByFile = new Map();
    // C3 QC (src/perfcheck.mjs): every compiled segment against its own data and the segment before it (same scene, or
    // the last segment of the scene before). Report always; with Performance DNA on, each FAIL is a REVIEW item.
    {
      const sItems = sceneChecks({ key, contract, spec, scene, segs, world });
      var sceneMapItems = [];
      // The cut from the scene before needs its LAST segment compiled (not every segment of it).
      const prevLastPlan = prevResult?.plans.find((q) => q.seg === prevResult.segs[prevResult.segs.length - 1]) || null;
      for (const p of plans) {
        const idx = segs.indexOf(p.seg);
        const before = idx > 0 ? plans.find((q) => q.seg === segs[idx - 1]) : prevLastPlan;
        const prev = before ? { p: before, contract: idx > 0 ? contract : prevResult.contract, scene: idx > 0 ? scene : prevResult.scene } : null;
        const r = checkSegment(p, { contract, scene, spec, film, dna, world, prev, sceneItems: sItems });
        // C3 G4 (object_state): QC on the final prompt as a gate; the cut into the film's later segments is never skipped.
        if (os) {
          const ctxOf = (q, c, sc) => ({ id: q.seg.segment, scene: q.seg.scene, beats: q.seg.beats, plan: q.plan, ir: q.ir, text: q.text, slice: q.slice, expected: q.expected, contract: c, spec, rhythm: q.rhythm, heading: sc.heading, postures: POSTURE_ING });
          const firstOfFilm = idx === 0 && (film.scenes || []).indexOf(key) <= 0;
          const prevCut = before || firstOfFilm ? null : { status: 'NOT_CHECKED', why: `the segment before ${p.seg.segment} was not compiled in this run` };
          const g = gateObjectState(p, { contract, spec, scene, prevCut, sha: sha256, lean: leanPromptOn(film) });
          const sem = checkSegmentSem(ctxOf(p, contract, scene));
          const bnd = before ? checkBoundarySem(ctxOf(before, idx > 0 ? contract : prevResult.contract, idx > 0 ? scene : prevResult.scene), ctxOf(p, contract, scene), { continuous: idx > 0 || timeContinuous(p.slice?.boundary?.kind), move: idx === 0 && p.slice?.boundary?.kind === 'continuous_move' }) : [];
          // RC6 (2026-12-03): word checks (semcheck) are NOTES; each structured finding has one level (src/gate.mjs).
          const mapItems = pm ? [...checkMapSegment(p, { pm, contract, scene, nameOf: nameOfSpec }), ...(idx === segs.length - 1 && plans.length === segs.length ? checkMapScene({ pm, key, contract, plans, spec, nameOf: nameOfSpec }) : [])] : [];
          const qcItems = [...g.items, ...(perf ? Object.values(r.codes).flatMap((c) => c.items) : []), ...mapItems];
          sceneMapItems.push(...mapItems);
          for (const it of qcItems) {
            it.level = qcLevel(it);
            if (it.level === 'HOLD') heldBy.get(p.seg.segment).push(it);
            else if (it.level === 'BLOCK') { const f = qcFile(it, key); if (!blocksByFile.has(f)) blocksByFile.set(f, []); blocksByFile.get(f).push(it); }
          }
          allPerfReview.push(...qcItems.filter((it) => it.level !== 'NOTE'));
          osRows.push({ segment: p.seg.segment, items: g.items, words: [...sem.findings, ...bnd].filter((y) => ['REVIEW', 'FAIL'].includes(y.status)), coverage: sem.coverage, unverified: g.unverified });
        } else if (perf) {
          const fails = Object.values(r.codes).flatMap((c) => c.items);
          const ap = applyConfirmations(fails, confirmations, script);
          pending.errors.push(...ap.errors.filter((e) => !/no such REVIEW item/.test(e.msg)));
          allPerfReview.push(...ap.items);
          for (const it of ap.items) { for (const c of Object.values(r.codes)) for (const x of c.items) if (x.id === it.id) x.status = it.status; if (it.status !== 'confirmed') reviewBy.get(p.seg.segment)?.push(it); }
        }
        qcResults.push(r);
      }
      // The bounded repair loop (src/gate.mjs repairStep): every BLOCK of one author file goes back together, in one
      // message per finding; the budget is the scene's (contract + rhythm + shots of its segments), counted only when
      // every segment of the scene was checked in this run. A hand finding whose load is only objects carried in from
      // the scene before, where the same person's hands are already under repair, has the same cause: it goes with that
      // repair (named in its message), is not asked of this scene and does not spend this scene's budget.
      if (os && plans.length === segs.length) {
        const own = new Set((contract.props || []).map((x) => x.id));
        const handPrev = prevHands; prevHands = new Map();
        const all = [...blocksByFile.values()].flat(); const follows = new Set();
        for (const it of all) {
          if (it.rule !== 'HAND_OCCUPANCY' || !it.data?.who) continue;
          const held = it.data.held || []; const up = handPrev.get(it.data.who);
          if (held.length && held.every((x) => !own.has(x)) && up && held.some((x) => up.held.has(x))) {
            follows.add(it); up.err.msg += ` Same cause carried into ${it.segments[0]} (${it.reason.split(':')[0]}): one fix here clears it there.`;
          }
        }
        for (const it of all) if (it.rule === 'HAND_OCCUPANCY' && it.data?.who && !follows.has(it) && qcFile(it, key) === `contracts/${key}.json`) prevHands.set(it.data.who, { held: new Set(it.data.held || []), err: null });
        const shas = {}; for (const f of [`contracts/${key}.json`, ...segs.flatMap((q) => [`segments/${q.segment}/rhythm.json`, `segments/${q.segment}/shots.json`])]) if (exists(join(filmDir, f))) shas[f] = sha256(readText(join(filmDir, f)));
        const counted = all.filter((it) => !follows.has(it));
        const { rec, held } = repairStep(repairLedger.scenes[key], { shas, blocks: counted.map((it) => it.fingerprint), files: counted.map((it) => qcFile(it, key)) });
        if (rec) repairLedger.scenes[key] = rec; else delete repairLedger.scenes[key];
        if (held) prevHands = new Map(); // a HELD repair is not coming: nothing follows it
        for (const it of all) (held && !follows.has(it) ? heldBy : repairBy).get(it.segments[0])?.push(it);
        if (held) pending.notes.push(`${key}: ${counted.length} QC finding(s) still there after ${rec.rounds} repair round(s)${rec.progress ? '' : ' without progress'}: its segments are HELD (not render-ready; DECISIONS.md); the rest of the film continues.`);
        else for (const [f, list] of blocksByFile) for (const it of list.filter((x) => !follows.has(x))) {
          const err = { rule: it.rule, where: f, msg: `${it.reason} [QC BLOCK, ${it.segments[0]}; scene ${key} repair round ${(rec?.rounds ?? 0) + 1}/${REPAIR_ROUNDS}: fix every finding of this file in one rewrite]` };
          pending.errors.push(err); const h = it.rule === 'HAND_OCCUPANCY' && prevHands.get(it.data?.who); if (h && !h.err) h.err = err;
        }
        for (const v of prevHands.values()) if (!v.err) v.err = { msg: '' };
      } else if (os) {
        prevHands = new Map();
        for (const list of blocksByFile.values()) for (const it of list) repairBy.get(it.segments[0])?.push(it);
      }
    }
    // The Writer's Map, scene by scene: each intent with where it is played and what the shot prints (for review).
    if (pm) {
      const b = pm.scenes.get(key); const nm = pm.map.no_map[key]; const st = pm.stale.find((x) => x.key === key);
      const intents = (b?.beats || []).map((mb) => {
        const x = (contract.map_intents || []).find((y) => y.map === mb.n);
        const seg = x?.at ? segs.find((s) => x.at.beat >= s.beats[0] && x.at.beat <= s.beats[1]) : null;
        const pl = seg ? plans.find((q) => q.seg === seg) : null;
        const e = (pl?.plan?.map_intents || []).find((y) => y.map === mb.n);
        const para = e ? (pl.text.split(/\n(?=\[\d)/).find((t) => new RegExp(`^\\[[^\\]]+\\] Shot ${e.shot}\\b`).test(t)) || '') : '';
        return { map: mb.n, who: nameOfSpec(mb.who || x?.who) || mb.who_label, meaning: mb.meaning, dont_play: mb.dont_play, hidden: mb.hidden, where: !x ? 'NOT ANCHORED' : x.not_played ? `not played: ${x.not_played}` : `beat ${x.at.beat} "${x.at.quote}" -> ${seg?.segment || '?'}${e ? ` shot ${e.shot}` : pl ? ' (no shot entry)' : ' (plan not compiled)'}`, sign: e?.sign, reads_as: e?.reads_as, avoids: e?.avoids, printed: para.replace(/\s+/g, ' ').slice(0, 400) };
      });
      pmRows.push({ key, status: b ? `${b.beats.length} Map beat(s)${b.power ? `, POWER ${b.power.text}` : ''}` : st ? 'Map block not used (stale)' : nm ? `no map${nm.reason ? `: ${nm.reason}` : ''}` : 'no Map block', intents, items: sceneMapItems || [] });
    }
    const exported = [];
    plans.forEach((p, k) => {
      const next = segs[segs.indexOf(p.seg) + 1]?.segment ?? null;
      const gateBlockers = [...new Set([...(gateBy.get(p.seg.segment) || []).map((r) => r.id), ...(reviewBy.get(p.seg.segment) || []).map((x) => x.id), ...(repairBy.get(p.seg.segment) || []).map((x) => x.id), ...(heldBy.get(p.seg.segment) || []).map((x) => x.id), ...(perf ? stageBlockers({ stage, film, dna, seg: p.seg, slice: p.slice }) : [])])];
      for (const e of exportSegmentV11({ film, filmDir, platforms, routes, routeId: null, seg: p.seg, plan: p.plan, rhythm: p.rhythm, contract, slice: p.slice, expected: p.expected, resolution: p.resolution, spec, text: p.text, acceptAssets: !!opts.acceptAssets?.includes(p.seg.segment), nextSegment: next, gateBlockers, frozen: ledger.lockedSegs.has(p.seg.segment) })) {
        if (e.tokenErrors.length) pending.errors.push(...e.tokenErrors);
        if (e.notCurrent) pending.notes.push(`${p.seg.segment} (${e.platform}): image file(s) changed under the same id (${e.drift.map((d) => d.image_id).join(', ')}); the export there is NOT current and was not replaced. Check the image, then run with --accept-assets ${p.seg.segment}.`);
        else if (e.drift?.length) pending.notes.push(`${p.seg.segment} (${e.platform}): changed image(s) ${e.drift.map((d) => d.image_id).join(', ')} accepted by name (--accept-assets) and exported again.`);
        if (e.qcKept) pending.notes.push(`${p.seg.segment} (${e.platform}): QC-REVIEW.md was filled in, so it is kept; the sheet for the current prompt is QC-REVIEW.new.md.`);
        exported.push(e);
      }
    });
    sceneResults.push({ key, scene, contract, segs, plans, exported, warnings: cv.warnings, world: worldFindings, gateBy, review, reviewBy, repairBy, heldBy });
  }

  // Board prompts (references/2) for the looks and states the segments need; no image is made.
  const needed = new Set(sceneResults.flatMap((r) => [...r.contract.characters.map((c) => c.id), r.contract.location?.id, ...(r.contract.props || []).map((x) => x.id)].filter(Boolean)));
  // Space first (space3d v1): one camera view prompt per camera setup the shot plans use (references.mjs cameraSetupsOf).
  const cameraSetups = space3dOn(film) ? cameraSetupsOf(spec, sceneResults) : [];
  const raisedProps = new Set(sceneResults.flatMap((r) => r.plans.flatMap((p) => p.resolution.bindings.filter((b) => b.kind === 'prop' && b.class === 'reference_required').map((b) => b.id))));
  if (specReady) pending.notes.push(...writeReferencePrompts({ film, filmDir, sources, neededIds: needed, spec, looksNeeded, cameraSetups, raisedProps }));
  for (const l of looksNeeded) pending.notes.push(`${l.segment}: ${l.image ? `${l.image} has no image yet` : `no look/state of ${l.entity} shows ${Object.entries(l.needed || {}).map(([a, v]) => `${a}=${v}`).join(', ')}`} (${l.for}); render stays blocked (${l.image ? 'LOOK-STATE-NEEDED / REFERENCE_MISSING' : 'LOOK-STATE-NEEDED'}). Never put an older board in its place.`);
  const allExported = sceneResults.flatMap((r) => r.exported);
  const clipsOn = !!film.clips;
  const clipRows = clipsOn && !opts.scene ? exportClips({ film, filmDir, platforms, route, sceneResults, pending, ledger }) : null;
  // S8: every clip of the ledger must be a clip of this run (ids are checked, not trusted).
  if (clipRows) for (const c of ledger.clips.values()) if (['locked', 'rerender_approved'].includes(c.status) && !clipRows.some((r) => r.clip === c.clip)) pending.errors.push({ rule: 'LEDGER', where: `${film.render_ledger} ${c.clip}`, msg: `rendered clip ${c.clip} (STT ${c.stt}) is not a clip of this run` });
  // S7: a confirmation for an item this run does not produce is an error (a wrong id, or the data changed).
  { const ids = new Set([...allReview, ...allPerfReview].map((x) => x.id)); for (const c of confirmations.list) if (!ids.has(c.item)) pending.errors.push({ rule: 'RV1', where: `review-confirmations.json ${c.item}`, msg: 'no such REVIEW item in this run (a wrong id, or the data changed)' }); }
  if (specReady) {
    writeText(join(filmDir, 'work', 'PERFORMANCE-QC.md'), qcMarkdown({ film, results: qcResults, gated: perf, levels: os ? (it) => qcLevel(it) : null, signal: perf ? repetitionSignal(sceneResults.flatMap((r) => r.plans), (w) => (spec?.characters || []).find((c) => c.id === w)?.name || w) : [] }));
    writeJSON(join(filmDir, 'work', 'performance-qc.json'), { schema: 'performance-qc/1', gated: perf, results: qcResults });
    if (os) {
      writeText(join(filmDir, 'work', 'OBJECT-STATE-QC.md'), objectStateQcMarkdown(osRows));
      const lv = (l) => allPerfReview.filter((x) => x.level === l).length;
      if (lv('BLOCK') || lv('HOLD')) pending.notes.unshift(`QC (work/PERFORMANCE-QC.md, work/OBJECT-STATE-QC.md): ${lv('BLOCK')} BLOCK finding(s) back to their files (PENDING errors, bounded repair), ${lv('HOLD')} code fault(s) holding their segments; NOTES do not block.`);
    } else {
      const openPerf = allPerfReview.filter((x) => x.status !== 'confirmed').length;
      if (openPerf) pending.notes.unshift(`${openPerf} performance / story QC item(s) (work/PERFORMANCE-QC.md): their segments are not render-ready until the data is fixed or each item is confirmed in review-confirmations.json.`);
    }
  }
  if (pm) writeText(join(filmDir, 'work', 'PERFMAP-QC.md'), perfmapQcMarkdown({ film, pm, rows: pmRows }));
  if (specReady) writeText(join(filmDir, 'work', 'CHAIN-REVIEW.md'), chainReviewMarkdown({ film, world, script, spec, scenes: sceneResults }));
  if (perf && specReady) {
    writeText(join(filmDir, 'work', 'CONTINUITY-STATE.md'), continuityStateMarkdown({ film, script, spec, scenes: sceneResults }));
    writeText(join(filmDir, 'work', 'PERFORMANCE-GATES.md'), gatesMarkdown({ film, stage, dna, spec, scenes: sceneResults, qc: qcResults, pending }));
  }
  { const open = os ? 0 : allReview.filter((x) => x.status !== 'confirmed').length; if (open) pending.notes.unshift(`${open} REVIEW item(s) at scene cuts (work/CHAIN-REVIEW.md): their segments are not render-ready until each is confirmed in review-confirmations.json (reason, verbatim evidence, scope) or the data is fixed.`); }
  if (clipsOn && opts.scene) pending.notes.push('clips are planned and exported on a full run (no --scene): the clip folders were not changed.');
  if (allExported.length) writeFinalPromptsV11(filmDir, film, allExported, clipsOn ? 'FINAL_SEGMENT_PROMPTS.txt' : 'FINAL_VIDEO_PROMPTS.txt');
  const state = {
    schema: 'state/1', continuity: 'v1.1', film: film.slug, updated: new Date().toISOString(), route: route.id,
    segments: sceneResults.flatMap((r) => r.segs.map((s) => {
      const p = r.plans.find((x) => x.seg.segment === s.segment);
      const ex = r.exported.filter((e) => e.spec?.segment === s.segment);
      const notCurrent = ex.some((e) => e.notCurrent);
      const blocked = ex[0]?.spec.render_blocked_by ?? [];
      const ready = !!ex.length && !notCurrent && ex.every((e) => e.spec.status === 'EXECUTION_READY');
      // Gate (src/gate.mjs): computed from data on every run; never written by hand.
      const reasons = [...(r.gateBy?.get(s.segment) || []).map((x) => ({ id: x.id, class: x.class, scope: x.scope, kind: x.kind })), ...(r.reviewBy?.get(s.segment) || []).map((x) => ({ id: x.id, class: 'R', scope: 'review', kind: x.rule })), ...(r.repairBy?.get(s.segment) || []).map((x) => ({ id: x.id, class: 'A', scope: 'repair', kind: x.rule })), ...(r.heldBy?.get(s.segment) || []).map((x) => ({ id: x.id, class: 'H', scope: 'held', kind: x.rule }))];
      // The world's own blockers of these beats (S3: an undecided object stated again) count even when the segment is
      // STALE and was not exported this run: the gate never reads PASS from a missing export.
      const worldBlocks = (world?.scenes.get(r.key)?.conflicts || []).filter((x) => x.blocker && x.beat >= s.beats[0] && x.beat <= s.beats[1]).map((x) => x.blocker);
      for (const id of [...new Set([...blocked, ...worldBlocks])]) { const c = blockerClass(id, { key: r.key, contract: r.contract, decisions }); if (c && !reasons.some((x) => x.id === id)) reasons.push({ id, ...c, kind: /^WS-/.test(id) ? 'world-state' : 'decision' }); }
      const gate = segmentGate(reasons, repairsIn(r.contract, s).length > 0);
      // C3 gates: Gate 1 / stage blockers hold render readiness even when this run did not re-export the segment.
      const perfBl = perf && p ? stageBlockers({ stage, film, dna, seg: s, slice: p.slice }).filter((id) => !blocked.includes(id)) : [];
      return { segment: s.segment, beats: s.beats, duration_s: s.duration_s, stage: ex.length ? 'exported' : p ? 'linted' : 'planning',
        render_blocked_by: [...blocked, ...perfBl, ...(notCurrent ? ['NOT-CURRENT'] : [])], status: notCurrent ? 'NOT CURRENT (image changed under the same id)' : ex[0]?.spec.status ?? 'not exported',
        prompt_sha256: p ? sha256(p.text) : null, g3_ready: !!p, render_ready: ready && !perfBl.length && !NOT_READY.includes(gate), gate, gate_reasons: reasons, ...(ledger.lockedSegs.has(s.segment) ? { rendered: ledger.lockedSegs.get(s.segment).clip } : {}) };
    })),
    ...(clipRows ? { clips: clipRows } : {}),
  };
  // A clip takes the worst gate of its parts: a part that is fine on its own waits in a blocked clip (dependency).
  if (state.clips) for (const c of state.clips) {
    const parts = c.segments.map((id) => state.segments.find((x) => x.segment === id)?.gate || 'PASS');
    c.gate = worstGate(parts);
    c.gate_parts = Object.fromEntries(c.segments.map((id, i) => [id, parts[i]]));
    if (NOT_READY.includes(c.gate)) c.render_ready = false;
    if (perf && c.segments.some((id) => (state.segments.find((x) => x.segment === id)?.render_blocked_by || []).some((b) => /^PERF-/.test(b)))) c.render_ready = false;
    if (ledger.clips.has(c.clip)) c.ledger = ledger.clips.get(c.clip).status;
  }
  if (clipRows) writeJSON(join_(filmDir, 'clips.json'), { ...readJSON(join_(filmDir, 'clips.json')), clips: state.clips });
  writeJSON(join(filmDir, 'state.json'), state);
  if (os && specReady) writeJSON(repairPath, repairLedger);
  // The Owner's list (class C and D only): DECISIONS.md.
  if (specReady) {
    const worldOpenRows = open.filter((f) => f.level === 'open');
    writeText(join(filmDir, 'DECISIONS.md'), decisionsMarkdown({ film, gaps: gapRows, decisions, worldOpen: worldOpenRows, segState: state.segments, clipRows: state.clips || null, errata: script.errata?.applied || [] }));
    const waiting = gapRows.filter((g) => g.open).length + [...decisions.values()].filter((d) => d.status !== 'chosen' && !(d.premise || []).length).length;
    if (waiting) pending.notes.unshift(`${waiting} item(s) wait for the Owner (class C/D): DECISIONS.md. Only the segments they block, and later ones that inherit them, are held; every other segment continues.`);
    pending.classify = classOf;
  }
  writeText(join(filmDir, 'REPORT.md'), buildReportV11({ film, sceneResults, state, pending }));
  writeText(join(filmDir, 'PENDING.md'), pendingMarkdown(pending, film));
  const code = pending.errors.length ? 11 : pending.owed.length ? 10 : 0;
  if (clipRows) log(`clips: ${clipRows.length} clip(s) from ${state.segments.length} segment(s), ${clipRows.filter((c) => c.segments.length > 1).length} joined; render-ready ${clipRows.filter((c) => c.render_ready).length}`);
  log(`run (continuity v1.1): ${state.segments.length} segment(s); exported ${state.segments.filter((s) => s.stage === 'exported').length}; render-ready ${state.segments.filter((s) => s.render_ready).length}; owed ${pending.owed.length}; errors ${pending.errors.length} -> exit ${code}`);
  return { code, pending, state };
}

// Clips (film.json "clips"): group the run's compiled segments into render clips (src/clips.mjs planClips), join
// and export them to export/<platform>/clips/<CLIP>/, write clips.json and the clip list FINAL_VIDEO_PROMPTS.txt.
// A clip joins only segments of consecutive scenes, each part the last segment of its scene or the first of the next.
function exportClips({ film, filmDir, platforms, route, sceneResults, pending, ledger }) {
  const order = film.scenes || [];
  const entries = sceneResults.flatMap((r) => r.segs.map((s, k) => {
    const p = r.plans.find((x) => x.seg.segment === s.segment);
    const ex = r.exported.filter((e) => e.spec?.segment === s.segment);
    const exported = !!p && ex.length === film.export.platforms.length;
    return { segment: s.segment, scene: r.key, sceneIdx: order.indexOf(r.key), episode: r.scene.episode ?? r.key.split('-')[0], duration_s: s.duration_s, load: s.packing?.load,
      first: k === 0, last: k === r.segs.length - 1, exported, part: p ? { seg: s, ir: p.ir, resolution: p.resolution, contract: r.contract, scene: r.scene, exported: ex } : null };
  }));
  const join = (g) => joinClip({ film, parts: g.map((e) => e.part) });
  const lockedGroups = [...ledger.clips.values()].filter((c) => c.status === 'locked').map((c) => (c.segments || []).map((s) => s.segment));
  const { groups, notes } = planClips(film, entries, { maxImages: route.max_images, join, lockedGroups });
  pending.notes.push(...notes.map((n) => `clip ${n}`));
  const rows = []; const exportedClips = [];
  for (const g of groups) {
    const id = clipId(g.map((e) => e.segment));
    const eps = [...new Set(g.map((e) => e.episode))];
    const base = { clip: id, segments: g.map((e) => e.segment), episode: g[0].episode, ...(eps.length > 1 ? { episodes: eps } : {}), duration_s: g.reduce((t, e) => t + e.duration_s, 0) };
    if (!g.every((e) => e.exported)) { rows.push({ ...base, stage: 'planning', scene_cuts_s: [], render_blocked_by: [], status: 'not exported', render_ready: false }); continue; }
    const joined = join(g);
    const frozen = ledger.lockedClips.has(id);
    const ex = exportClipV11({ film, filmDir, platforms, route, clip: id, joined, parts: g.map((e) => ({ seg: e.part.seg, resolution: e.part.resolution, exported: e.part.exported })), frozen });
    for (const e of ex) {
      if (e.frozen && e.changed && e.platform === film.export.platforms[0]) lockedDiff(filmDir, `clip-${id}`, e.promptText, e.fresh, pending, `clip ${id} (rendered; ${e.platform}, the other platforms differ the same way)`);
      const lsha = ledger.clips.get(id)?.prompt_sha256?.[e.platform];
      if (e.frozen && lsha && e.promptText != null && sha256(e.promptText) !== lsha) pending.warnings.push({ rule: 'LEDGER-SHA', where: `export/${e.platform}/clips/${id}/prompt.txt`, msg: `the folder no longer holds the prompt the render ledger recorded for this rendered clip (sha ${lsha.slice(0, 12)}): restore it from the backup named in the ledger; the pipeline does not write it` });
      if (e.tokenErrors.length) pending.errors.push(...e.tokenErrors.map((t) => ({ ...t, where: `clip ${id} ${t.where}` })));
      if (e.qcKept) pending.notes.push(`clip ${id} (${e.platform}): QC-REVIEW.md was filled in, so it is kept; the sheet for the current prompt is QC-REVIEW.new.md.`);
    }
    exportedClips.push(...ex);
    const notCurrent = ex.some((e) => e.notCurrent);
    const blocked = ex.find((e) => e.spec)?.spec.render_blocked_by ?? [];
    rows.push({ ...base, stage: 'exported', scene_cuts_s: joined.cuts, images: joined.images.length, prompt_chars: joined.text.length,
      render_blocked_by: notCurrent ? [...blocked, 'NOT-CURRENT'] : blocked, status: notCurrent ? 'NOT CURRENT (a part changed)' : ex[0].spec.status,
      render_ready: !notCurrent && ex.every((e) => e.spec?.status === 'EXECUTION_READY') });
  }
  // A clip folder this run no longer produces is marked, never deleted (it may hold the Owner's QC sheet or renders).
  const ids = new Set(rows.map((r) => r.clip));
  for (const pid of film.export.platforms) for (const d of listDir(join_(filmDir, 'export', pid, 'clips'))) {
    if (ids.has(d) || exists(join_(filmDir, 'export', pid, 'clips', d, 'NOT-CURRENT.md'))) continue;
    writeText(join_(filmDir, 'export', pid, 'clips', d, 'NOT-CURRENT.md'), `# ${d}: this clip is no longer produced\n\nThe segment cuts or the clip plan changed. Do not render from this folder; see clips.json for the current clips.\n`);
  }
  writeJSON(join_(filmDir, 'clips.json'), { schema: 'clips/1', film: film.slug, rule: 'segments of consecutive scenes of one episode joined by hard cuts (src/clips.mjs)', clips: rows });
  if (exportedClips.length) writeFinalClipPrompts(filmDir, film, exportedClips, rows.map((r) => r.clip));
  return rows;
}

// S8: a rendered clip's export is never rewritten. When today's data would print another prompt for it, the difference
// is written beside the work files for the Owner (the folder keeps what was rendered).
function lockedDiff(filmDir, name, kept, fresh, pending, label) {
  const a = String(kept ?? '').split('\n'); const b = String(fresh ?? '').split('\n');
  const out = [`# ${label}: rendered, frozen. Today's data would print the lines marked +; the export keeps the lines marked -.`, ''];
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) { if (a[i] !== undefined) out.push(`- ${a[i]}`); if (b[i] !== undefined) out.push(`+ ${b[i]}`); }
  writeText(join(filmDir, 'work', 'locked-diffs', `${name}.txt`), out.join('\n') + '\n');
  pending.warnings.push({ rule: 'LOCKED-DIFF', where: `work/locked-diffs/${name}.txt`, msg: `${label}: today's data would print another prompt; the rendered export was not changed. Read the difference; only the Owner can unlock the clip.` });
}
