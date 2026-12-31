// The runner. One flow, rerunnable, offline. What an AI writes is owed as a file with the brief it is written from:
//   reference spec (references/2) -> Scene Contract (scene-contract/2) -> [code: world fold, segments]
//   -> the scene's direction: rhythm.json and shots.json of every segment, one brief, one pass
//   -> [code: boards, prompt, lint, render spec, story and object checks, clips].
// Exit codes: 0 done · 10 files owed · 11 a file has to be fixed · 1 input or code error.
// Render blockers (a missing board, an open decision) never stop the export: the prompt is written and the render waits.
import { readFileSync } from 'node:fs';
import { join, join as join_, exists, readJSON, addEntry, readText, writeJSON, writeText, sha256, listDir } from './util.mjs';
import { ingest, readPerformanceMap } from './ingest.mjs';
import { POSTURES, timeContinuous, withEnvironment, checkStaging, validateContractV2, buildWorld, sliceSegment, expectedShotStates, worldDigestV11, contractBriefV11, contractIds, inheritedBriefV11 } from './contract.mjs';
import { segmentScene, planEpisodes } from './segment.mjs';
import { joinClip, planClips, clipId } from './clips.mjs';
import { validateRhythm } from './rhythm.mjs';
import { validateShotsV2 } from './shots.mjs';
import { compileV11, checkIR, traceMarkdownV11 } from './compile.mjs';
import { lint, lintContinuityContract, lintContinuityShots, lintHandoff } from './lint.mjs';
import { exportSegmentV11, writeFinalPromptsV11, selectRoute, exportClipV11, writeFinalClipPrompts } from './export.mjs';
import { loadRoutes } from './routes.mjs';
import { resolveSegment, validateOverrides, overridesFor, boardGate } from './resolver.mjs';
import { formBook, readForms, writeForms } from './forms.mjs';
import { referenceSources, findReference, writeReferencePrompts, validateReferenceSpecV2, referenceSpecBriefV11, specIds, filmInStyle, filmNature } from './references.mjs';
import { checkScript, intakeReport } from './intake.mjs';
import { applyErrata, premiseGaps, namesFromSpec, premiseReport } from './premise.mjs';
import { collectDecisions, premiseStatus, sceneGateBlockers, blockerClass, segmentGate, repairsIn, worstGate, decisionsMarkdown, classOf, NOT_READY, qcLevel, qcFile, repairStep, REPAIR_ROUNDS } from './gate.mjs';
import { sameSpot, loadLedger, lockedPlan, chainItems, loadConfirmations, applyConfirmations, chainContext, chainReviewMarkdown } from './chain.mjs';
import { buildReportV11 } from './report.mjs';
import { againstSketch, checkSketch, compassWords, COMPASS, declareSketch, sketchNow } from './sketch.mjs';
import { validateDirection, directionInputs, sceneBrief } from './director.mjs';
import { checkSegment, sceneChecks, qcMarkdown, validateClarity, hiddenLeaks, hiddenIntent } from './storycheck.mjs';
import { checkSpecObjectState, checkRhythmObjectState, checkPlanObjectState, scriptSounds, gateObjectState } from './objstate.mjs';


const V11_WARN = /^(W[1-9]|EVT-POS|OV2|WS[12]|SP8|SP11|SKT)$/;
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

const SPEC_OBJECT_STATE_BRIEF = ['', '## Object state', '- locations[].anchors[].desc is printed after "stands", "sits", ...: a place phrase that starts with a place word (at, by, in, on, behind, ...) and holds no posture word ("at the foot of the table by the door", never "standing at ...").', '- A light the script switches, a case that is opened, a lid that is closed: the prop has states (e.g. ["on", "off"], ["open", "closed"]) and default_state.', ''].join('\n');

export function runV11(filmDir, film, opts, { ROOT, checkInputs, markNotCurrent, staleIssue, staleSegment, pendingMarkdown }) {
  for (const [flag, list] of [['--accept', opts.accept], ['--accept-assets', opts.acceptAssets]]) if (list?.includes('all')) throw new Error(`${flag} all is refused: accept by segment name, after reading what changed`);
  if (opts.accept && !String(opts.reason || '').trim()) throw new Error('--accept needs --reason "why the direction still holds against its new inputs"');
  const platforms = readJSON(join(ROOT, 'config', 'platforms.json')).platforms;
  const routes = loadRoutes(ROOT);
  const route = selectRoute(film, routes);
  const pending = { owed: [], errors: [], notes: [], warnings: [], review: [] };
  const log = (m) => { if (!opts.quiet) console.log(m); };
  // Ingest + intake check (code).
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
    if (film.source.performance_map) script.intent_from = { file: film.source.performance_map, notes: readPerformanceMap(script, readText(join(filmDir, film.source.performance_map))) };
    if (errataDoc) { const r = applyErrata(script, errataDoc); if (r.errors.length) throw new Error(`script errata (${film.script_errata}): ${r.errors.join('; ')}`); script = r.script; }
    writeJSON(scriptPath, script); log(`ingest: ${script.stats.scenes} scenes, ${script.stats.beats} beats, ${script.stats.lines} lines${errataDoc ? `, ${script.errata.applied.length} errata` : ''}`);
  }
  pending.notes.push(...(script.intent_from?.notes || []));
  const check = checkScript(md);
  writeText(join(filmDir, 'work', 'INTAKE-REPORT.md'), intakeReport(check, film.source.script));
  if (check.fatal.length) throw new Error(`intake check failed (${check.fatal.join('; ')}): see ${join(filmDir, 'work', 'INTAKE-REPORT.md')}`);

  // Reference spec (references/2) is required: contracts, the fold and the Resolver read its ids, anchors and looks.
  if (!film.references?.spec) throw new Error('a film needs film.json references.spec (a references/2 spec)');
  const sources = referenceSources(film, filmDir);
  const specPath = join(filmDir, film.references.spec);
  let spec = null; let specReady = true;
  if (!exists(specPath)) {
    writeText(join(filmDir, 'briefs', 'references.md'), referenceSpecBriefV11({ film, script, specRel: film.references.spec, charMd: readText(join(filmDir, film.source.characters)) }) + SPEC_OBJECT_STATE_BRIEF);
    pending.owed.push({ file: film.references.spec, brief: 'briefs/references.md', step: 'Reference spec (LLM; schema "references/2")' });
    specReady = false;
  } else {
    spec = readJSON(specPath); film = filmInStyle(film, spec);
    const srcText = readText(join(filmDir, film.source.characters)) + '\n' + md;
    const speakers = [...new Set(script.scenes.flatMap((sc) => sc.beats.filter((b) => b.kind === 'line' && !b.channel).map((b) => b.speaker)))];
    const rv = validateReferenceSpecV2(spec, { sourceText: srcText, speakers, charMd: readText(join(filmDir, film.source.characters)) });
    pending.notes.push(...rv.warnings.map((w) => `[${w.rule}] ${w.msg}`));
    if (rv.errors.length) { pending.errors.push(...rv.errors); specReady = false; }
    { const sv = checkSpecObjectState(spec, POSTURES); if (sv.errors.length) { pending.errors.push(...sv.errors.map((e) => ({ ...e, where: `${film.references.spec} ${e.where}` }))); specReady = false; } }
  }
  const charMd = readText(join(filmDir, film.source.characters));
  const nameOfSpec = (w) => (spec?.characters || []).find((c) => c.id === w)?.name || w;
  // Script premise check (code, src/premise.mjs): a scripted change with no scripted start state is the Writer's gap.
  // It is listed for the Owner and in the scene's contract brief; the Director may not fill it with a move (CS10).
  const premise = specReady ? premiseGaps(script, namesFromSpec(spec)) : [];
  if (specReady) writeText(join(filmDir, 'work', 'SCRIPT-PREMISE.md'), premiseReport(premise, script.errata?.applied || []));
  // Each gap is a class C (or D: unknown subject) item for the Owner; it blocks render of its segments (gate below).
  // A location board is gated by its topology check (resolver boardGate): a FAIL record or, where the location asks
  // for one, no PASS record leaves the file unbound (spatial repair 2026-11-27). Hashes are cached per run.
  const shaCache = new Map();
  const fileSha = (p) => { if (!shaCache.has(p)) shaCache.set(p, sha256(readFileSync(p))); return shaCache.get(p); };
  // Forms of one body (src/forms.mjs): only a film whose references.json has evolves_from.
  const forms = specReady && (spec.characters || []).some((c) => c.evolves_from) ? formBook(spec, (id) => { const f = findReference(sources, id); return f ? fileSha(f.path) : null; }, readForms(filmDir)) : null;
  if (forms && !opts.scene) { if (forms.note()) writeForms(filmDir, forms.data); pending.notes.push(...forms.notes()); }
  const findImage = (id) => {
    const f = findReference(sources, id);
    if (!f || !spec) return f;
    const form = forms?.rejected(id); if (form) return { ...f, rejected: form };
    const g = boardGate(spec, id, () => fileSha(f.path));
    return g?.rejected ? { ...f, rejected: g.rejected } : g?.record ? { ...f, board_check: g.record } : f;
  };
  const declared = spec ? specIds(spec) : [];
  const assetExists = (id) => !!findImage(id) || declared.includes(id);
  // O-4 representation overrides (Owner decisions, film.json). An invalid list applies nothing.
  const ovErrors = validateOverrides(film.representation_overrides, spec);
  pending.errors.push(...ovErrors.map((e) => ({ ...e, where: `film.json ${e.where}` })));
  const overrides = ovErrors.length ? [] : film.representation_overrides || [];
  if (!(opts.scene || (film.scenes || []).length)) pending.notes.push(`no scene selected yet: run \`node src/cli.mjs overview ${film.dir}\`, then list the scenes in film.json "scenes"`);
  const resegPath = join(filmDir, 'resegment.json');
  const resegment = exists(resegPath) ? readJSON(resegPath) : {};

  // World fold over every valid contract in film order (people and objects; contract.mjs buildWorldV11).
  const contracts = new Map();
  if (specReady) for (const k of film.scenes || []) {
    const p = join(filmDir, 'contracts', `${k}.json`); const sc = script.scenes.find((s) => s.key === k);
    if (!sc || !exists(p)) continue;
    const c = readJSON(p);
    if (!validateContractV2(c, sc, { assetExists, spec, script }).errors.length) contracts.set(k, c);
  }
  // The director's staging of each segment (shots.json `staging`) goes into the same fold.
  const staging = new Map();
  for (const d of listDir(join(filmDir, 'segments')).sort()) {
    const sp = join(filmDir, 'segments', d, 'segment.json'); const pp = join(filmDir, 'segments', d, 'shots.json');
    if (!exists(sp) || !exists(pp)) continue;
    const s = readJSON(sp); let list; try { list = readJSON(pp).staging; } catch { continue; }
    if (Array.isArray(list) && list.length) staging.set(s.scene, [...(staging.get(s.scene) || []), ...list.filter((x) => x?.who).map((x) => ({ ...x, beat: s.beats[0], segment: d }))]);
  }
  // The name a thing has in the film, first contract first: for the scenes that only inherit it. Not part of the file.
  const filmLabels = new Map(); for (const c of contracts.values()) for (const p of c.props || []) if (p?.label && !filmLabels.has(p.id)) filmLabels.set(p.id, p.label);
  const world = specReady ? buildWorld({ film, script, contracts, spec, staging }) : null;
  for (const f of (world?.findings || []).filter((x) => /^(time|light)-/.test(x.kind))) pending.errors.push({ rule: 'ENV', where: `contracts/${f.scenes[0]}.json`, msg: f.msg });
  // Owner decisions and premise gaps (src/gate.mjs): a gap is closed only by an errata (it is gone from the script)
  // or by an open decision that names it in `premise` and that the Owner has chosen.
  const decisions = collectDecisions(contracts);
  const gapRows = premiseStatus(premise, decisions, { os: true });
  for (const g of gapRows.filter((x) => x.open)) pending.warnings.push({ rule: g.class === 'D' ? 'SP-EVIDENCE' : 'SP-PREMISE', where: `script ${g.scene} beat ${g.beat} (${g.id})`, msg: `"${g.text}" needs ${[].concat(g.who).join(' or ')} ${g.needs}, and the script never writes it: the Writer's gap${g.via ? ` (${g.via})` : ''}. ${g.decision ? `Open decision ${g.decision} (${g.decision_status}) waits for the Owner` : 'List it as an open decision with premise ["' + g.id + '"] in the scene contract'}; render of its segments is blocked (DECISIONS.md). Do not invent a move for it.` });
  // Every move the script does not write, for the Owner's review (the code checks its form, not its psychology).
  if (specReady) writeText(join(filmDir, 'work', 'DIRECTOR-MOVES.md'), directorMoves(contracts));
  const open = (world?.findings || []).filter((f) => ['open', 'conflict'].includes(f.level) && !['order-missing', 'event-id-collision', 'redeclared', 'from-mismatch', 'enter-while-present', 'exit-while-absent', 'time-open', 'time-conflict', 'light-conflict'].includes(f.kind));
  // A loose thing that ends one scene in one place and starts the next CONTINUOUS scene in another moved with no one
  // seen moving it (a phone on the hall table, then on the kitchen counter: the-perfect-couple EP08, 2026-12-21). It
  // was only kept in continuity/*.json; the carry belongs in a contract: a take before the cut or a put after it.
  // In another place, only for a thing people carry in this film (some scene puts it in a hand); always only when both
  // spots are named. A truck backed in at the doors is seen from the lobby and from the curb; a handle "left on the
  // pump" names no spot (the-million-dollar-junk EP12-S1, six-minutes-under EP13-S2: one thing seen from two places).
  const carried = new Set([...contracts.values()].flatMap((c) => (c.prop_states || []).filter((s) => (s.holder && !['ground', 'offscreen'].includes(s.holder)) || (s.to && !['ground', 'offscreen'].includes(s.to))).map((s) => s.prop)));
  for (const f of (world?.findings || []).filter((x) => x.kind === 'assumed-moved' && !(x.to?.holder === 'offscreen' && x.from?.loc !== contracts.get(x.scenes[1])?.location?.id) && !sameSpot(spec, x.from, { loc: contracts.get(x.scenes[1])?.location?.id, at: x.to?.at }) && (carried.has(x.prop) || x.from?.loc === contracts.get(x.scenes[1])?.location?.id) && (x.from?.holder !== 'ground' || x.from?.at) && (x.to?.holder !== 'ground' || x.to?.at))) pending.warnings.push({ rule: 'WS3', where: `contracts/${f.scenes[1]}.json`, msg: `${f.msg} Show who moves it: a take at the end of ${f.scenes[0]} or a put at the start of ${f.scenes[1]}, a bridge op with its transfer_quote, so the state before the cut already says where it goes.` });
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
  // RC6 repair ledger: rewrites per author file and their progress; written by code only.
  const repairPath = join(filmDir, 'work', 'repair-ledger.json');
  // repair-ledger/2 counts per scene; a /1 ledger (per file) is read once and its files are dropped (re-baselined).
  const oldLedger = exists(repairPath) ? readJSON(repairPath) : null;
  const repairLedger = oldLedger?.schema === 'repair-ledger/2' ? oldLedger : { schema: 'repair-ledger/2', rounds: REPAIR_ROUNDS, scenes: {} };
  let prevHands = new Map(); // HAND_OCCUPANCY repairs of the scene before, by person (same-cause grouping)
  pending.errors.push(...confirmations.errors);
  const allReview = [];
  // Results of the story and object checks of every compiled segment.
  const qcResults = []; const allQc = [];
  // One length per range of beats: a new entry takes the place of the old one. A length the director gave stays the director's.
  const setLength = (seg, scene, entry) => {
    const old = Object.keys(resegment).find((k) => { const e = resegment[k]; return e.scene === scene && ['extend', 'fit'].includes(e.kind) && e.beats?.[0] === seg.beats[0] && e.beats?.[1] === seg.beats[1]; });
    const k = old ?? `${seg.segment}@${entry.kind}`; const e = { scene, ...entry, kind: old && resegment[old].kind === 'fit' ? 'fit' : entry.kind, beats: seg.beats, at: new Date().toISOString() };
    Object.assign(resegment, addEntry(resegPath, k, e));
  };
  const planNow = () => planEpisodes({ film, script, contracts, scenes: film.scenes || [], resegment, keep: new Set(onDisk.keys()), maxImages: route.max_images, disk: (k) => diskByScene.get(k) || [], locked });
  let episodePlan = episodeMode ? planNow() : null;

  const scenes = opts.scene ? [opts.scene] : film.scenes || [];
  const sceneResults = []; const looksNeeded = [];
  let prevSlice = null; // the last slice of the previous scene in this run (B8 hand-off across scenes)
  let gateCarry = []; // Owner-gate items unsettled at the end of the previous scene (src/gate.mjs)
  // The seating sketch in force: a later scene of the same place goes on using it. A run of one scene takes the last one
  // declared before it from disk.
  let sketch = opts.scene ? sketchBefore(filmDir, film, opts.scene) : null;
  if (specReady) pending.warnings.push(...compassWords(spec, new Set([...contracts.values()].flatMap((c) => [c?.location?.id, ...(c?.places || []).map((p) => p.location)]))));
  for (const key of scenes) {
    const scene = script.scenes.find((s) => s.key === key);
    if (!scene) throw new Error(`scene ${key} not in script`);
    const carryIn = gateCarry; gateCarry = []; // a scene that stops early hands nothing on
    const cPath = join(filmDir, 'contracts', `${key}.json`);
    if (!exists(cPath)) {
      prevSlice = null;
      if (!specReady) { pending.notes.push(`${key}: Scene Contract waits for ${film.references.spec} (contracts use its IDs).`); continue; }
      writeText(join(filmDir, 'briefs', `contract-${key}.md`), contractBriefV11(scene, film, spec, inheritedBriefV11(world, key) + premiseBrief(premise, key) + filmNature(spec), { handbook: join(ROOT, 'knowledge', 'CONTRACT.md'), env: world.env.get(key) }));
      writeText(join(filmDir, 'briefs', 'contract-ids.md'), contractIds(spec));
      pending.owed.push({ file: `contracts/${key}.json`, brief: `briefs/contract-${key}.md`, step: 'Scene Contract (LLM, scene-contract/2)' });
      continue;
    }
    // A contract is checked against the spec's ids and anchors: with no valid spec, the scene waits (no crash).
    if (!specReady) { pending.notes.push(`${key}: Scene Contract is checked once ${film.references.spec} is written and valid.`); prevSlice = null; continue; }
    let contract = readJSON(cPath);
    const cv = validateContractV2(contract, scene, { assetExists, spec, script });
    if (cv.errors.length) { pending.errors.push(...cv.errors); prevSlice = null; continue; }
    pending.warnings.push(...cv.warnings.filter((w) => ['CS10', 'CS11', 'CS12', 'CS8b', 'CS11b', 'OS2', 'OS8', 'CS9w', 'C7w'].includes(w.rule))); // moves for a later beat (prose), passing actions as places (RC5), start states taken from an action (RC2) // a move placed for a later beat (prose check)
    const undeclared = [...(contract.characters || []).map((c) => c.id), contract.location?.id, ...(contract.props || []).map((x) => x.id)].filter(Boolean).filter((id) => !declared.includes(id));
    if (undeclared.length) pending.notes.push(`${key}: ${undeclared.join(', ')} not in ${film.references.spec}, so no board or reference prompt exists for it`);
    // Contract against the fold: B2, B3, B8 (inheritance), W4.
    const cl = lintContinuityContract({ world, key, contract });
    pending.warnings.push(...cl.warnings);
    if (cl.errors.length) { pending.errors.push(...cl.errors); prevSlice = null; continue; }
    contract = withEnvironment(contract, world.env.get(key));
    Object.defineProperty(contract, 'film_labels', { value: filmLabels, enumerable: false });

    // Segment (code, src/segment.mjs). The director may give a segment less time than its length, never more (RM5).
    let segs = segmentScene(scene, contract, film, resegment, episodePlan?.ranges.get(key) ?? null);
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
      const rv = validateRhythm(readJSON(rPath), seg, scene, film);
      if (rv.resegment && ledger.lockedSegs.has(seg.segment)) { pending.errors.push({ rule: 'LOCKED', where: `segments/${seg.segment}/rhythm.json`, msg: `RM5: the rhythm asks for ${rv.resegment.fit} s, but ${seg.segment} belongs to a rendered clip: its cut is not changed. Fix the rhythm map or ask the Owner to unlock the clip.` }); continue; }
      if (rv.resegment?.fit) {
        setLength(seg, key, { kind: 'fit', duration_s: rv.resegment.fit, reason: `the director's rhythm takes ${rv.total} s of ${seg.duration_s} s` });
        pending.notes.push(`${seg.segment}: rhythm takes ${rv.total} s of ${seg.duration_s} s; segment set to ${rv.resegment.fit} s, the length its rhythm.json gives.`);
        const k = segs.indexOf(seg); segs = segs.slice(); segs[k] = segmentScene(scene, contract, film, resegment, episodePlan?.ranges.get(key) ?? null)[k];
        writeJSON(segPath, segs[k]);
        continue;
      }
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
    // One director, one pass: the slice, the boards and the ops of every segment of the scene go into one brief.
    const locSpec = (spec.locations || []).find((l) => l.id === contract.location?.id) || null;
    const sliced = []; let broken = false;
    for (const seg of segs) {
      const slice = sliceSegment(world, key, contract, seg, spec);
      // B8: start(N+1) takes over end(N), segment to segment and scene to scene.
      const before = prevSlice && prevSlice.scene !== key ? contracts.get(prevSlice.scene) : null;
      const ho = lintHandoff(prevSlice, slice, { left: before && before.location?.id !== contract.location?.id ? { props: (before.props || []).map((p) => p.id) } : null }); prevSlice = slice; handoffs.push(...ho.errors);
      if (ho.errors.length) { pending.errors.push(...ho.errors); broken = true; continue; }
      const people = [...new Set([...Object.entries(slice.start?.people || {}).filter(([, p]) => p.presence === 'present').map(([w]) => w), ...(slice.events || []).filter((e) => e.attr === 'scene_presence' && e.to === 'present').map((e) => e.who)])];
      const pre = resolveSegment({ spec, slice, plan: { shots: (contract.places?.length ? contract.places.filter((p) => p.beats[0] <= seg.beats[1] && p.beats[1] >= seg.beats[0]) : [{}]).map((p) => ({ ...(p.id ? { place: p.id } : {}), cast: people.map((w) => ({ who: w, read: 'body' })) })) }, contract, route, routeId: route.id, findImage, overrides, world });
      const need = (n) => Object.entries(n || {}).map(([a, v]) => `${a}=${v}`).join(', ');
      sliced.push({ seg, slice,
        boards: pre.bindings.filter((b) => ['character', 'location'].includes(b.kind)).map((b) => `${b.kind === 'character' ? nameOfSpec(b.id) : 'place'} ${b.image ?? `NONE YET (${need(b.needed)})`}${(b.look?.phrase ?? b.state?.phrase) ? ` "${b.look?.phrase ?? b.state.phrase}"` : ''}`),
        transitions: (pre.transitions || []).map((t) => `- ${t.entity} changes here${t.events?.length ? ` (${t.events.join(', ')})` : ''}: the start board is kept, the action shows the change, the next segment has the new board.`) });
    }
    const continuousIn = timeContinuous(world.boundaries.get(key)?.kind);
    if (!broken) writeText(join(filmDir, 'briefs', `direct-${key}.md`), sceneBrief({ film, filmDir, key, scene, contract, segs: sliced, charMd, nameOf: nameOfSpec, locSpec, env: world.env.get(key), before: continuousIn && prevLast ? { segment: prevLast.seg.segment, plan: prevLast.plan } : null, chainText: ctx + filmNature(spec, { who: (contract.characters || []).map((c) => c.id), places: [contract.location?.id, ...(contract.places || []).map((p) => p.location)] }), sounds: (s) => scriptSounds(scene, s) }));
    const owe = (seg, files) => pending.owed.push({ file: files.map((f) => `segments/${seg.segment}/${f}.json`).join(' + '), brief: `briefs/direct-${key}.md`, step: `Direction of ${seg.segment}` });
    for (const { seg, slice } of sliced) {
      const isLocked = ledger.lockedSegs.has(seg.segment); const firstSeg = seg === segs[0];
      const dir = join(filmDir, 'segments', seg.segment);
      const rPath = join(dir, 'rhythm.json'); const sPath = join(dir, 'shots.json');
      if (!exists(rPath)) { owe(seg, ['rhythm', ...(exists(sPath) ? [] : ['shots'])]); continue; }
      const rhythm = readJSON(rPath);
      const rv = validateRhythm(rhythm, seg, scene, film);
      { const ro = checkRhythmObjectState(rhythm, { seg, contract, spec }); rv.errors.push(...ro.errors); rv.warnings.push(...ro.warnings); }
      rv.errors.push(...validateClarity(rhythm, { seg, contract }).errors);
      if (rv.errors.length) { pending.errors.push(...rv.errors); continue; }
      if (!exists(sPath)) { owe(seg, ['shots']); continue; }
      const plan = readJSON(sPath);
      // Every cheap check of the two files runs together, so one rewrite can settle all of it.
      const sv = validateShotsV2(plan, seg, rhythm, contract, slice.objects);
      { const po = checkPlanObjectState(plan, { seg, slice, expected: expectedShotStates(slice, plan, world.catalog), contract, rhythm, scene }); sv.errors.push(...po.errors); sv.warnings.push(...po.warnings); }
      { const dv = validateDirection(plan, { seg, contract, rhythm, scene }); sv.errors.push(...dv.errors); sv.warnings.push(...dv.warnings); }
      sv.errors.push(...checkStaging(plan.staging, { seg, slice, spec, locationId: contract.location?.id }), ...checkSketch(plan.sketch, { seg, slice, plan, contract, spec, have: sketch }));
      if (sv.errors.length) { pending.errors.push(...sv.errors); continue; }
      const sketchPlace = new Set((contract.places || []).map((p) => p.location)).size > 1 ? null : contract.location?.id;
      if (plan.sketch) sketch = declareSketch(plan.sketch, { seg, slice, scene: key, location: sketchPlace });
      const drawn = sketchPlace ? sketchNow(sketch, slice, sketchPlace) : null;
      sv.warnings.push(...againstSketch(plan, { sketch: drawn, slice, loc: (spec.locations || []).find((l) => l.id === sketchPlace) }), ...(plan.staging || []).filter((x) => COMPASS.test(x?.phrase || '')).map((x) => ({ rule: 'SKT', where: 'staging', msg: `${x.who}: "${x.phrase}" has a compass word; name the side by something seen in the room` })));
      const resolution = resolveSegment({ spec, slice, plan, contract, route, routeId: route.id, findImage, overrides, world, sketch: drawn });
      // STALE: the direction is tied to what it was decided from (director.mjs directionInputs), not to whole files.
      const inputs = directionInputs({ seg, scene, contract, slice, worldDigest: worldDigestV11(slice), charMd, nameOf: nameOfSpec });
      const stale = checkInputs(dir, 'rhythm', readText(rPath), inputs, opts, seg.segment, pending) || checkInputs(dir, 'shots', readText(sPath), inputs, opts, seg.segment, pending);
      if (stale && isLocked) pending.warnings.push({ rule: 'LOCKED-STALE', where: `segments/${seg.segment}`, msg: `inputs changed (${stale.join(', ')}), but ${seg.segment} belongs to rendered clip ${ledger.lockedSegs.get(seg.segment).clip}: nothing is rewritten and its export stays as rendered; the change is listed for the Owner` });
      else if (stale) { pending.errors.push(staleIssue(seg.segment, key, stale)); markNotCurrent(filmDir, film, seg.segment, 'direction', stale); continue; }
      const lc = lintContinuityShots({ world, key, contract, seg, slice, plan, rhythm, spec });
      const expected = lc.expected || expectedShotStates(slice, plan, world.catalog);
      const before = firstSeg ? (continuousIn ? prevLast : null) : plans.find((q) => q.seg === segs[segs.indexOf(seg) - 1]) || null;
      const { ir, text } = compileV11({ film, contract, seg, rhythm, plan, slice, expected, resolution, spec, overrides: overridesFor(overrides, seg.segment), seam: before ? { segment: before.seg.segment, plan: before.plan, ir: before.ir, unbroken: !firstSeg || world.boundaries.get(key)?.kind === 'continuous' } : null });
      writeJSON(join(dir, 'prompt.ir.json'), ir);
      writeText(join(dir, 'prompt.txt'), text);
      writeText(join(dir, 'prompt.trace.md'), traceMarkdownV11(ir));
      const b10 = checkIR(ir, { slice, expected, spec });
      const lr = lint({ film, seg, rhythm, plan, ir, text });
      const errors = [...lc.errors, ...b10, ...lr.errors, ...resolution.errors.filter((e) => e.rule === 'B4')];
      const warnings = [...rv.warnings, ...sv.warnings, ...lc.warnings, ...lr.warnings, ...resolution.warnings];
      const info = [...lc.info, ...resolution.info];
      writeJSON(join(dir, 'lint.json'), { schema: 'lint/2', errors, warnings, info, render_blockers: resolution.blockers, resolver_findings: resolution.errors.filter((e) => e.rule !== 'B4'), open_decision_dependencies: lc.open_decision_dependencies });
      pending.warnings.push(...warnings.filter((w) => V11_WARN.test(w.rule)).map((w) => ({ ...w, where: w.where.startsWith('segments/') || w.where.startsWith(seg.segment) ? w.where : `${seg.segment} ${w.where}` })));
      pending.review.push(...warnings.filter((w) => w.rule === 'GROUP-NAMED'));
      looksNeeded.push(...resolution.looks_needed.map((l) => ({ ...l, segment: seg.segment })));
      if (errors.length) { pending.errors.push(...errors.map((e) => ({ ...e, where: /^(segments\/|contracts\/)/.test(e.where) || e.where.startsWith(seg.segment) ? e.where : `${seg.segment} ${e.where}` }))); continue; }
      plans.push({ seg, rhythm, plan, ir, text, slice, expected, resolution, lint: { warnings, info, deps: lc.open_decision_dependencies } });
    }
    const worldFindings = (world.findings || []).filter((f) => (f.scenes || []).includes(key));
    if (plans.length === segs.length) writeJSON(join(filmDir, 'continuity', `${key}.json`), { scene: key, continuity: 'v1.1', boundary: world.boundaries.get(key), world: worldFindings, handoff: handoffs });
    // S2/S7: REVIEW items of this scene's first segment (the cut from the scene before), with their confirmations.
    const rawReview = chainItems({ world, key, contract, spec, script, prev: prevResult, first: segs[0]?.segment });
    const applied = applyConfirmations(rawReview, confirmations, script);
    pending.errors.push(...applied.errors.filter((e) => !/no such REVIEW item/.test(e.msg)));
    const review = applied.items; allReview.push(...review);
    // Object-state films (RC6, 2026-12-03): the scene-cut checks are NOTES in work/CHAIN-REVIEW.md, not REVIEW gates.
    const reviewBy = new Map(segs.map((s) => [s.segment, []]));
    const repairBy = new Map(segs.map((s) => [s.segment, []])); const heldBy = new Map(segs.map((s) => [s.segment, []]));
    const blocksByFile = new Map();
    // Every compiled segment against its own data and the segment before it (same scene, or the last segment of the scene
    // before): src/storycheck.mjs and the object gate. The cut into the film's later segments is never skipped.
    {
      const sItems = sceneChecks({ key, contract, spec, scene, segs, world });
      // The cut from the scene before needs its LAST segment compiled (not every segment of it).
      const prevLastPlan = prevResult?.plans.find((q) => q.seg === prevResult.segs[prevResult.segs.length - 1]) || null;
      for (const p of plans) {
        const idx = segs.indexOf(p.seg);
        const before = idx > 0 ? plans.find((q) => q.seg === segs[idx - 1]) : prevLastPlan;
        const prev = before ? { p: before, contract: idx > 0 ? contract : prevResult.contract, scene: idx > 0 ? scene : prevResult.scene } : null;
        const r = checkSegment(p, { contract, scene, spec, film, world, prev, sceneItems: sItems });
        {

          const firstOfFilm = idx === 0 && (film.scenes || []).indexOf(key) <= 0;
          const prevCut = before || firstOfFilm ? null : { status: 'NOT_CHECKED', why: `the segment before ${p.seg.segment} was not compiled in this run` };
          const g = gateObjectState(p, { contract, spec, scene, prevCut, sha: sha256 });


          // Each finding has one level (src/gate.mjs).

          const hidden = scene.intent?.length ? hiddenLeaks(p, { secrets: hiddenIntent(scene), contract, scene, nameOf: nameOfSpec }) : [];
          const qcItems = [...g.items, ...Object.values(r.codes).flatMap((c) => c.items), ...hidden];
          for (const it of qcItems) {
            it.level = qcLevel(it);
            if (it.level === 'HOLD') heldBy.get(p.seg.segment).push(it);
            else if (it.level === 'BLOCK') { const f = qcFile(it, key); if (!blocksByFile.has(f)) blocksByFile.set(f, []); blocksByFile.get(f).push(it); }
          }
          allQc.push(...qcItems.filter((it) => it.level !== 'NOTE'));
          r.objects = g.items;

        }
        pending.review.push(...r.codes.SHOT_OVERLOAD.items.filter((it) => /-acts$/.test(it.id)).map((it) => ({ rule: 'SHOT_OVERLOAD', where: `segments/${it.segments[0]}/shots.json`, msg: it.reason })));
        qcResults.push(r);
      }
      // The bounded repair loop (src/gate.mjs repairStep): every BLOCK of one author file goes back together, in one
      // message per finding; the budget is the scene's (contract + rhythm + shots of its segments), counted only when
      // every segment of the scene was checked in this run. A hand finding whose load is only objects carried in from
      // the scene before, where the same person's hands are already under repair, has the same cause: it goes with that
      // repair (named in its message), is not asked of this scene and does not spend this scene's budget.
      if (plans.length === segs.length) {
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
      } else {
        prevHands = new Map();
        // A scene still being written: the findings are said at once, and no repair round is counted yet.
        for (const [f, list] of blocksByFile) for (const it of list) { repairBy.get(it.segments[0])?.push(it); pending.errors.push({ rule: it.rule, where: f, msg: `${it.reason} [QC BLOCK, ${it.segments[0]}]` }); }
      }
    }
    const exported = [];
    plans.forEach((p, k) => {
      const next = segs[segs.indexOf(p.seg) + 1]?.segment ?? null;
      const gateBlockers = [...new Set([...(gateBy.get(p.seg.segment) || []).map((r) => r.id), ...(reviewBy.get(p.seg.segment) || []).map((x) => x.id), ...(repairBy.get(p.seg.segment) || []).map((x) => x.id), ...(heldBy.get(p.seg.segment) || []).map((x) => x.id)])];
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
  if (specReady) pending.notes.push(...writeReferencePrompts({ film, filmDir, sources, neededIds: needed, spec, looksNeeded, forms, sketches: sketchesOnDisk(filmDir, film) }));
  for (const l of looksNeeded) pending.notes.push(`${l.segment}: ${l.image ? `${l.image} has no image yet` : `no look/state of ${l.entity} shows ${Object.entries(l.needed || {}).map(([a, v]) => `${a}=${v}`).join(', ')}`} (${l.for}); render stays blocked (${l.image ? 'LOOK-STATE-NEEDED / REFERENCE_MISSING' : 'LOOK-STATE-NEEDED'}). Never put an older board in its place.`);
  // The image of a state no segment binds is work for the Owner that reaches no clip: said before it is made.
  if (specReady && !opts.scene && sceneResults.length === (film.scenes || []).length && sceneResults.every((r) => r.plans.length === r.segs.length)) {
    const bound = new Set(sceneResults.flatMap((r) => r.plans.flatMap((p) => p.resolution.images.map((i) => i.image_id))));
    for (const l of spec.locations || []) for (const s of (l.states || []).filter((x) => x.key !== 'base')) if (!bound.has(`${l.id}@${s.key}`)) pending.notes.push(`${l.id}@${s.key}: no segment of the film uses this image. Check its \`depicts\` against the prop states of the contracts; if nothing needs it, take the state out and do not make the image.`);
  }
  const allExported = sceneResults.flatMap((r) => r.exported);
  const clipsOn = !!film.clips;
  const clipRows = clipsOn && !opts.scene ? exportClips({ film, filmDir, platforms, route, sceneResults, pending, ledger }) : null;
  // S8: every clip of the ledger must be a clip of this run (ids are checked, not trusted).
  if (clipRows) for (const c of ledger.clips.values()) if (['locked', 'rerender_approved'].includes(c.status) && !clipRows.some((r) => r.clip === c.clip)) pending.errors.push({ rule: 'LEDGER', where: `${film.render_ledger} ${c.clip}`, msg: `rendered clip ${c.clip} (STT ${c.stt}) is not a clip of this run` });
  // S7: a confirmation for an item this run does not produce is an error (a wrong id, or the data changed).
  if (!opts.scene) { const ids = new Set([...allReview, ...allQc].map((x) => x.id)); for (const c of confirmations.list) if (!ids.has(c.item)) pending.errors.push({ rule: 'RV1', where: `review-confirmations.json ${c.item}`, msg: 'no such REVIEW item in this run (a wrong id, or the data changed)' }); }
  if (specReady) {
    if (!opts.scene) writeText(join(filmDir, 'work', 'STORY-QC.md'), qcMarkdown({ film, results: qcResults, levels: (it) => qcLevel(it) }));
    const lv = (l) => allQc.filter((x) => x.level === l).length;
    if (lv('BLOCK') || lv('HOLD')) pending.notes.unshift(`QC (work/STORY-QC.md): ${lv('BLOCK')} BLOCK finding(s) back to their files (PENDING errors, bounded repair), ${lv('HOLD')} code fault(s) holding their segments; NOTES do not block.`);
  }
  if (specReady && !opts.scene) writeText(join(filmDir, 'work', 'CHAIN-REVIEW.md'), chainReviewMarkdown({ film, world, script, spec, scenes: sceneResults }));
  if (allExported.length && !opts.scene) writeFinalPromptsV11(filmDir, film, allExported, clipsOn ? 'FINAL_SEGMENT_PROMPTS.txt' : 'FINAL_VIDEO_PROMPTS.txt');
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
      return { segment: s.segment, beats: s.beats, duration_s: s.duration_s, stage: ex.length ? 'exported' : p ? 'linted' : 'planning',
        render_blocked_by: [...blocked, ...(notCurrent ? ['NOT-CURRENT'] : [])], status: notCurrent ? 'NOT CURRENT (image changed under the same id)' : ex[0]?.spec.status ?? 'not exported',
        prompt_sha256: p ? sha256(p.text) : null, g3_ready: !!p, render_ready: ready && !NOT_READY.includes(gate), gate, gate_reasons: reasons, ...(ledger.lockedSegs.has(s.segment) ? { rendered: ledger.lockedSegs.get(s.segment).clip } : {}) };
    })),
    ...(clipRows ? { clips: clipRows } : {}),
  };
  // A clip takes the worst gate of its parts: a part that is fine on its own waits in a blocked clip (dependency).
  if (state.clips) for (const c of state.clips) {
    const parts = c.segments.map((id) => state.segments.find((x) => x.segment === id)?.gate || 'PASS');
    c.gate = worstGate(parts);
    c.gate_parts = Object.fromEntries(c.segments.map((id, i) => [id, parts[i]]));
    if (NOT_READY.includes(c.gate)) c.render_ready = false;
    if (ledger.clips.has(c.clip)) c.ledger = ledger.clips.get(c.clip).status;
  }
  if (clipRows) writeJSON(join_(filmDir, 'clips.json'), { ...readJSON(join_(filmDir, 'clips.json')), clips: state.clips });
  // One scene (--scene) is its author's own check while other scenes are being written: it prints what it found and
  // leaves the film's reports, clips and repair count to the full run.
  if (opts.scene) {
    const code = pending.errors.length ? 11 : pending.owed.length ? 10 : 0;
    for (const o of pending.owed) log(`owed: ${o.file} <- ${o.brief}`);
    for (const e of pending.errors) log(`[${e.rule}] ${e.where}: ${e.msg}`);
    for (const e of pending.warnings) log(`(warning) [${e.rule}] ${e.where}: ${String(e.msg).split('\n')[0]}`);
    log(`run ${opts.scene}: ${state.segments.length} segment(s); owed ${pending.owed.length}; errors ${pending.errors.length} -> exit ${code}`);
    return { code, pending, state };
  }
  writeJSON(join(filmDir, 'state.json'), state);
  if (specReady) writeJSON(repairPath, repairLedger);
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
  log(`run: ${state.segments.length} segment(s); exported ${state.segments.filter((s) => s.stage === 'exported').length}; render-ready ${state.segments.filter((s) => s.render_ready).length}; owed ${pending.owed.length}; errors ${pending.errors.length} -> exit ${code}`);
  return { code, pending, state };
}

function sketchBefore(filmDir, film, key) {
  const order = film.scenes || []; const sk = sketchesOnDisk(filmDir, film).filter((s) => s.seats && order.indexOf(s.scene) < order.indexOf(key)).pop();
  return sk ? { id: sk.id, scene: sk.scene, segment: sk.segment, location: sk.place, who: sk.who, seats: sk.seats } : null;
}

// The seating sketches of the film, from the compiled segments on disk (a run of one scene keeps the rows of the others).
function sketchesOnDisk(filmDir, film) {
  const out = new Map();
  for (const d of listDir(join(filmDir, 'segments')).sort()) {
    const p = join(filmDir, 'segments', d, 'prompt.ir.json'); const sk = exists(p) ? readJSON(p).sketch : null;
    if (sk && (film.scenes || []).includes(sk.scene) && !out.has(sk.id)) out.set(sk.id, sk);
  }
  return [...out.values()].sort((a, b) => film.scenes.indexOf(a.scene) - film.scenes.indexOf(b.scene));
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
