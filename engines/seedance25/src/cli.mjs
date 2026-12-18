#!/usr/bin/env node
// Runner: one flow, rerunnable. LLM steps are files the operator (Claude Code or a person) writes
// from code-generated briefs; every other step is code. No network, no render, no paid calls.
//   node src/cli.mjs run films/<slug> [--scene EP08-S2]
// Exit: 0 done · 10 LLM files owed (see PENDING.md) · 11 an LLM file failed validation/lint · 1 input/code error
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { join, exists, readJSON, readText, writeJSON, writeText, sha256, moveFile, listDir } from './util.mjs';
import { ingest } from './ingest.mjs';
import { validateContract, contractBrief, worldEnabled, buildWorld, segmentWorld, worldDigest, EMPTY_WORLD_DIGEST, inheritedBrief, continuityEnabled, continuityFlagError, CONTINUITY_VERSION } from './contract.mjs';
import { segmentScene, beatSeconds } from './segment.mjs';
import { validateRhythm, rhythmBrief, proposeSplit } from './rhythm.mjs';
import { route } from './knowledge.mjs';
import { validateShots, shotsBrief } from './shots.mjs';
import { compile, traceMarkdown, chooseLocationState } from './compile.mjs';
import { lint, continuity } from './lint.mjs';
import { exportSegment, writeFinalPrompts } from './export.mjs';
import { buildReport } from './report.mjs';
import { referenceSources, findReference, referenceIds, writeReferencePrompts, validateReferenceSpec, referenceSpecBrief, specIds } from './references.mjs';
import { checkScript, intakeReport, overview, overviewMarkdown, initFilm } from './intake.mjs';
import { runV11 } from './run-v11.mjs';
import { writeCameraCheck } from './camcheck.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function run(filmDirArg, opts = {}) {
  const filmDir = resolve(filmDirArg);
  const film = { dir: filmDirArg, ...readJSON(join(filmDir, 'film.json')) };
  // Continuity V1.1 flag: a film without "continuity" runs the old path below, unchanged. A film with
  // "continuity": "v1.1" (and "world_state": true) runs the V1.1 path (src/run-v11.mjs), never the old rules.
  const flagError = continuityFlagError(film);
  if (flagError) throw new Error(flagError);
  if (continuityEnabled(film)) return runV11(filmDir, film, opts, { ROOT, checkInputs, markNotCurrent, staleIssue, staleSegment, pendingMarkdown });
  const platforms = readJSON(join(ROOT, 'config', 'platforms.json')).platforms;
  const cardsDir = join(ROOT, 'knowledge', 'cards');
  const pending = { owed: [], errors: [], notes: [] };
  const log = (m) => { if (!opts.quiet) console.log(m); };

  // Ingest (code).
  const srcPath = join(filmDir, film.source.script);
  const md = readText(srcPath);
  const scriptPath = join(filmDir, 'work', 'script.json');
  let script = exists(scriptPath) ? readJSON(scriptPath) : null;
  if (!script || script.source.sha256 !== sha256(md)) { script = ingest(md, film.source.script); writeJSON(scriptPath, script); log(`ingest: ${script.stats.scenes} scenes, ${script.stats.beats} beats, ${script.stats.lines} lines`); }
  // Intake check (code): stop before any LLM work if the parser would drop or misread script lines.
  const check = checkScript(md);
  writeText(join(filmDir, 'work', 'INTAKE-REPORT.md'), intakeReport(check, film.source.script));
  if (check.fatal.length) throw new Error(`intake check failed (${check.fatal.join('; ')}): see ${join(filmDir, 'work', 'INTAKE-REPORT.md')}`);
  const sources = referenceSources(film, filmDir);
  const assetExists = (id) => !!findReference(sources, id);
  // Reference spec (LLM, new films): people, places and props get their look and their IDs here, before
  // any Scene Contract, so every contract uses IDs that have a photoreal reference prompt.
  let spec = null; let specReady = true;
  if (film.references?.spec) {
    const specPath = join(filmDir, film.references.spec);
    if (!exists(specPath)) {
      writeText(join(filmDir, 'briefs', 'references.md'), referenceSpecBrief({ film, script, specRel: film.references.spec }));
      pending.owed.push({ file: film.references.spec, brief: 'briefs/references.md', step: 'Reference spec (LLM)' });
      specReady = false;
    } else {
      spec = readJSON(specPath);
      const srcText = readText(join(filmDir, film.source.characters)) + '\n' + md;
      const speakers = [...new Set(script.scenes.flatMap((sc) => sc.beats.filter((b) => b.kind === 'line' && !b.channel).map((b) => b.speaker)))];
      const rv = validateReferenceSpec(spec, { sourceText: srcText, speakers });
      pending.notes.push(...rv.warnings.map((w) => `[${w.rule}] ${w.msg}`));
      if (rv.errors.length) { pending.errors.push(...rv.errors); specReady = false; }
    }
  }
  const declared = spec ? specIds(spec) : [];
  const assetIds = [...new Set([...referenceIds(sources), ...declared])].sort();
  if (!(opts.scene || (film.scenes || []).length)) pending.notes.push(`no scene selected yet: run \`node src/cli.mjs overview ${film.dir}\`, then list the pilot scenes in film.json "scenes"`);
  const resegPath = join(filmDir, 'resegment.json');
  const resegment = exists(resegPath) ? readJSON(resegPath) : {};

  const scenes = opts.scene ? [opts.scene] : film.scenes;
  const sceneResults = [];
  // World state (opt-in, film.json "world_state": true): fold every valid contract in film order first,
  // so each scene knows what it inherits. Contracts that fail validation count as missing here.
  const worldOn = worldEnabled(film);
  let world = null;
  if (worldOn) {
    const contracts = new Map();
    for (const k of film.scenes || []) {
      const p = join(filmDir, 'contracts', `${k}.json`); const sc = script.scenes.find((s) => s.key === k);
      if (!sc || !exists(p)) continue;
      const c = readJSON(p);
      if (!validateContract(c, sc, { assetExists }).errors.length) contracts.set(k, c);
    }
    world = buildWorld({ film, script, contracts, spec });
    const open = world.findings.filter((f) => ['open', 'conflict'].includes(f.level));
    if (open.length) pending.notes.push(`world state: ${open.length} undecided object state(s) for the Owner (see continuity/*.json "world" and REPORT.md); the segments that depend on them are not render-ready.`);
  }
  const locSpecOf = (id) => (spec?.locations || []).find((l) => l.id === id) || null;
  for (const key of scenes) {
    const scene = script.scenes.find((s) => s.key === key);
    if (!scene) throw new Error(`scene ${key} not in script`);
    const cPath = join(filmDir, 'contracts', `${key}.json`);
    if (!exists(cPath)) {
      if (!specReady) { pending.notes.push(`${key}: Scene Contract waits for ${film.references.spec} (contracts use its IDs).`); continue; }
      writeText(join(filmDir, 'briefs', `contract-${key}.md`), contractBrief(scene, film, assetIds, worldOn ? inheritedBrief(world, key, spec) : ''));
      pending.owed.push({ file: `contracts/${key}.json`, brief: `briefs/contract-${key}.md`, step: 'Scene Contract (LLM)' });
      continue;
    }
    const contract = readJSON(cPath);
    const cv = validateContract(contract, scene, { assetExists });
    if (cv.errors.length) { pending.errors.push(...cv.errors); continue; }
    if (spec) {
      const ids = [...(contract.characters || []).map((c) => c.id), contract.location?.id, ...(contract.props || []).map((x) => x.id)].filter(Boolean);
      const undeclared = ids.filter((id) => !declared.includes(id));
      if (undeclared.length) pending.notes.push(`${key}: ${undeclared.join(', ')} not in ${film.references.spec}, so no reference prompt exists for it`);
    }

    // Segment (code), with RM5 feedback applied inside the same run.
    let segs; let guard = 0; const plans = []; const segWarnings = [...cv.warnings];
    for (;;) {
      segs = segmentScene(scene, contract, film, resegment);
      let recut = false;
      for (const seg of segs) {
        const dir = join(filmDir, 'segments', seg.segment);
        const segPath = join(dir, 'segment.json');
        const old = exists(segPath) ? readJSON(segPath) : null;
        if (old && (old.beats[0] !== seg.beats[0] || old.beats[1] !== seg.beats[1] || old.duration_s !== seg.duration_s)) staleSegment(filmDir, seg.segment, 'segment boundaries changed');
        writeJSON(segPath, seg);
        const rPath = join(dir, 'rhythm.json');
        if (!exists(rPath)) continue;
        const rv = validateRhythm(readJSON(rPath), seg, contract, scene, film);
        // Need-packing: a Rhythm Map that needs more than the duration but still fits max_s extends the
        // segment instead of cutting it. The map stays in place; RM0 then asks for its new duration_s.
        if (rv.resegment && film.segment?.algorithm === 'need-packing' && rv.total <= (film.segment.max_s || 30)) {
          const want = Math.ceil(rv.total);
          resegment[`${seg.segment}@extend`] = { scene: key, kind: 'extend', beats: seg.beats, duration_s: want, reason: `RM5: rhythm needs ${rv.total} s in ${seg.duration_s} s`, at: new Date().toISOString() };
          writeJSON(resegPath, resegment);
          const grown = segmentScene(scene, contract, film, resegment).find((s) => s.beats[0] === seg.beats[0] && s.beats[1] === seg.beats[1]);
          if (grown) writeJSON(segPath, grown);
          pending.notes.push(`${seg.segment}: rhythm needs ${rv.total} s > ${seg.duration_s} s; segment extended to ${want} s (need-packing). Set duration_s ${want} in its rhythm.json.`);
          recut = true; break;
        }
        if (rv.resegment) {
          const split = proposeSplit(seg, scene, beatSeconds(scene, contract, film.speech_wps));
          if (split) {
            resegment[`${seg.segment}@${split}`] = { scene: key, split_after_beat: split, reason: `RM5: rhythm needs ${rv.total} s in ${seg.duration_s} s`, at: new Date().toISOString() };
            writeJSON(resegPath, resegment);
            staleSegment(filmDir, seg.segment, `re-cut after beat ${split} (RM5)`);
            pending.notes.push(`${seg.segment}: rhythm needs ${rv.total} s > ${seg.duration_s} s; re-cut after beat ${split}. Old files moved to stale/.`);
            recut = true; break;
          }
        }
      }
      if (!recut || ++guard > 3) break;
    }
    // Old segment folders that no longer exist after a re-cut.
    for (const d of listDir(join(filmDir, 'segments'))) if (d.startsWith(key + '-') && !segs.some((s) => s.segment === d)) staleSegment(filmDir, d, 'segment no longer produced');

    for (const seg of segs) {
      const dir = join(filmDir, 'segments', seg.segment);
      const rPath = join(dir, 'rhythm.json');
      if (!exists(rPath)) {
        writeText(join(filmDir, 'briefs', `rhythm-${seg.segment}.md`), rhythmBrief(seg, contract, scene, film));
        pending.owed.push({ file: `segments/${seg.segment}/rhythm.json`, brief: `briefs/rhythm-${seg.segment}.md`, step: 'Rhythm Map (LLM)' });
        continue;
      }
      const rhythm = readJSON(rPath);
      const rv = validateRhythm(rhythm, seg, contract, scene, film);
      if (rv.errors.length) { pending.errors.push(...rv.errors); continue; }
      const contractSha = sha256(readText(cPath)); const segSha = sha256(JSON.stringify(seg));
      const scriptSha = sha256(JSON.stringify(scene.beats.filter((b) => b.n >= seg.beats[0] && b.n <= seg.beats[1])));
      const staleR = checkInputs(dir, 'rhythm', readText(rPath), { contract: contractSha, segment: segSha, script: scriptSha }, opts, seg.segment, pending);
      if (staleR) { pending.errors.push(staleIssue(seg.segment, 'rhythm', staleR)); markNotCurrent(filmDir, film, seg.segment, 'rhythm', staleR); continue; }
      const { log: klog, text: cards } = route(rhythm, seg, contract, cardsDir);
      const sw = worldOn ? segmentWorld(world, key, contract, seg, spec) : null;
      const wctx = worldOn ? { sw, loc: locSpecOf(contract.location.id) } : null;
      const wls = worldOn ? chooseLocationState(wctx.loc, sw) : null;
      writeJSON(join(dir, 'knowledge.log.json'), klog);
      const sPath = join(dir, 'shots.json');
      // D2: the brief carries what earlier segments of this scene planned to show (time order only),
      // so a segment's Shot Plan is owed only once every earlier segment of the scene has a valid plan.
      const earlierSegs = segs.slice(0, segs.indexOf(seg));
      const earlier = plans.filter((p) => earlierSegs.includes(p.seg));
      const waiting = earlierSegs.filter((s) => !earlier.some((p) => p.seg === s)).map((s) => s.segment);
      const briefPath = join(filmDir, 'briefs', `shots-${seg.segment}.md`);
      if (waiting.length && !exists(sPath)) {
        writeText(briefPath, `# Brief: Adaptive Shot & Cut Plan ${seg.segment} — not ready\n\nWrite ${waiting.join(', ')} shots.json first. This brief carries what earlier segments of the scene show, so it is written after them.\n`);
        pending.notes.push(`${seg.segment}: Shot Plan waits for ${waiting.join(', ')} (its brief carries what earlier segments show).`);
        continue;
      }
      writeText(briefPath, shotsBrief(seg, rhythm, contract, scene, film, cards, klog, { earlier, waiting, ...(worldOn ? { world: { sw, ls: wls } } : {}) }));
      if (!exists(sPath)) { pending.owed.push({ file: `segments/${seg.segment}/shots.json`, brief: `briefs/shots-${seg.segment}.md`, step: 'Shot & Cut Plan (LLM)' }); continue; }
      const plan = readJSON(sPath);
      const sv = validateShots(plan, seg, rhythm, contract, sw);
      if (sv.errors.length) { pending.errors.push(...sv.errors); continue; }
      const shotInputs = { contract: contractSha, segment: segSha, 'rhythm.json': sha256(readText(rPath)), 'knowledge cards': klog.loaded.join(',') };
      for (const e of earlierSegs) { const f = join(filmDir, 'segments', e.segment, 'shots.json'); shotInputs[`${e.segment} shots.json`] = exists(f) ? sha256(readText(f)) : 'missing'; }
      // World on: what the plan must know beyond its contract (inherited and undecided objects). A plan
      // recorded before this input existed stays valid only if there is nothing to know (empty digest).
      if (worldOn) shotInputs['world state'] = sha256(worldDigest(sw, wls?.depicted || []));
      const staleS = checkInputs(dir, 'shots', readText(sPath), shotInputs, opts, seg.segment, pending, worldOn ? { 'world state': sha256(EMPTY_WORLD_DIGEST) } : {});
      if (staleS) { pending.errors.push(staleIssue(seg.segment, 'shots', staleS)); markNotCurrent(filmDir, film, seg.segment, 'shots', staleS); continue; }
      if ((plan.knowledge_cards || []).join() !== klog.loaded.join()) sv.warnings.push({ rule: 'SP6', where: `segments/${seg.segment}/shots.json knowledge_cards`, msg: `plan lists ${(plan.knowledge_cards || []).join(', ') || 'none'}; router loaded ${klog.loaded.join(', ')}` });
      const { ir, text } = compile({ film, contract, seg, rhythm, plan, world: wctx });
      writeJSON(join(dir, 'prompt.ir.json'), ir);
      writeText(join(dir, 'prompt.txt'), text);
      writeText(join(dir, 'prompt.trace.md'), traceMarkdown(ir));
      const lr = lint({ film, contract, seg, rhythm, plan, ir, text, world: sw });
      const warnings = [...rv.warnings, ...sv.warnings, ...lr.warnings];
      writeJSON(join(dir, 'lint.json'), { errors: lr.errors, warnings, open_decision_dependencies: lr.open_decision_dependencies, shot_positions: lr.shot_positions });
      if (lr.errors.length) { pending.errors.push(...lr.errors.map((e) => ({ ...e, where: `${seg.segment} ${e.where}` }))); continue; }
      plans.push({ seg, rhythm, plan, ir, text, lint: { warnings, deps: lr.open_decision_dependencies }, klog });
    }
    const allDone = plans.length === segs.length;
    const cont = allDone ? continuity(plans, contract) : [];
    const worldFindings = worldOn ? world.findings.filter((f) => (f.scenes || []).includes(key)) : null;
    if (allDone) writeJSON(join(filmDir, 'continuity', `${key}.json`), { scene: key, findings: cont, ...(worldOn ? { world: worldFindings } : {}) });
    const hardCont = cont.filter((f) => f.level === 'error');
    if (hardCont.length) pending.errors.push(...hardCont.map((f) => ({ rule: 'CONT', where: f.boundary, msg: f.msg })));
    const exported = [];
    for (const p of plans) {
      for (const e of exportSegment({ film, filmDir, platforms, seg: p.seg, plan: p.plan, rhythm: p.rhythm, contract, ir: p.ir, text: p.text })) {
        if (e.tokenErrors.length) pending.errors.push(...e.tokenErrors);
        if (e.spec.reference_off_style?.length && e.platform === film.export.platforms[0]) pending.notes.push(`${p.seg.segment}: ${e.spec.reference_off_style.join(', ')} bound to a ${e.spec.references.find((r) => r.off_style)?.style} image; the film's character style is ${e.spec.character_style} (see reference-prompts/README.md).`);
        if (e.qcKept) pending.notes.push(`${p.seg.segment} (${e.platform}): QC-REVIEW.md was filled in, so it is kept; the sheet for the current prompt is QC-REVIEW.new.md.`);
        exported.push(e);
      }
    }
    sceneResults.push({ key, scene, contract, segs, plans, continuity: cont, exported, warnings: segWarnings, ...(worldOn ? { world: worldFindings } : {}) });
  }

  // Character Reference prompts in the film's character style (photoreal by default), and which images exist.
  const needed = new Set(sceneResults.flatMap((r) => [...r.contract.characters.map((c) => c.id), r.contract.location?.id, ...(r.contract.props || []).map((x) => x.id)].filter(Boolean)));
  pending.notes.push(...writeReferencePrompts({ film, filmDir, sources, neededIds: needed, spec: specReady ? spec : null }));
  const allExported = sceneResults.flatMap((r) => r.exported);
  if (allExported.length) writeFinalPrompts(filmDir, film, allExported);
  const state = {
    schema: 'state/1', film: film.slug, updated: new Date().toISOString(),
    segments: sceneResults.flatMap((r) => r.segs.map((s) => {
      const p = r.plans.find((x) => x.seg.segment === s.segment);
      const ex = r.exported.filter((e) => e.spec.segment === s.segment);
      return { segment: s.segment, beats: s.beats, duration_s: s.duration_s, stage: ex.length ? 'exported' : p ? 'linted' : 'planning',
        render_blocked_by: ex[0]?.spec.render_blocked_by ?? [], status: ex[0]?.spec.status ?? 'not exported', prompt_sha256: ex[0] ? sha256(p.text) : null };
    })),
  };
  writeJSON(join(filmDir, 'state.json'), state);
  writeText(join(filmDir, 'REPORT.md'), buildReport({ film, sceneResults, state, pending }));
  writeText(join(filmDir, 'PENDING.md'), pendingMarkdown(pending, film));
  const code = pending.errors.length ? 11 : pending.owed.length ? 10 : 0;
  log(`run: ${state.segments.length} segment(s); exported ${state.segments.filter((s) => s.stage === 'exported').length}; owed ${pending.owed.length}; errors ${pending.errors.length} -> exit ${code}`);
  return { code, pending, state };
}

// L4: each LLM file is tied to the inputs it was written from (inputs.lock.json in its segment folder).
// A rewritten file is recorded against the current inputs; an unchanged file whose inputs changed is
// stale and is not compiled or exported until it is rewritten or, after review, accepted (--accept).
// v2: what a field says, not how it is laid out: keys in sorted order, whitespace inside strings collapsed.
const FIELDS_V = 2;
const canon = (v) => (typeof v === 'string' ? v.replace(/s+/g, ' ').trim() : Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);
function fieldDigests(text, v = FIELDS_V) {
  // Top-level fields; a list of objects (shots, beats, performance) by item and field: "shots[3].action".
  let j; try { j = JSON.parse(text); } catch { return null; }
  if (!j || typeof j !== 'object' || Array.isArray(j)) return null;
  const out = {}; const d = (x) => sha256(JSON.stringify(v >= 2 ? canon(x) : x)).slice(0, 12);
  for (const [k, v] of Object.entries(j)) {
    if (Array.isArray(v) && v.length && v.every((x) => x && typeof x === 'object' && !Array.isArray(x))) v.forEach((x, i) => { for (const [f, y] of Object.entries(x)) out[`${k}[${i}].${f}`] = d(y); });
    else out[k] = d(v);
  }
  return out;
}
export function checkInputs(dir, kind, fileText, inputs, opts, segId, pending, optional = {}) {
  const p = join(dir, 'inputs.lock.json'); const lock = exists(p) ? readJSON(p) : {};
  const file = sha256(fileText); const rec = lock[kind];
  // An input added after a file was recorded (`optional`, with its "nothing to know" value) changes
  // nothing for that file only while it still has that value; any real content makes the file STALE.
  const changed = rec ? Object.keys({ ...rec.inputs, ...inputs }).filter((k) => rec.inputs[k] !== inputs[k] && !(!(k in rec.inputs) && k in optional && inputs[k] === optional[k])) : [];
  const accept = opts.accept && (opts.accept.includes(segId) || opts.accept.includes('all'));
  if (!rec || rec.file !== file || (accept && changed.length)) {
    // Every STALE clearance is kept in the lock (history) with what the file really changed (top-level fields), so a
    // rewrite that changes nothing of substance is visible next to an --accept, never silent.
    const fields = fieldDigests(fileText);
    const history = [...(rec?.history || [])];
    if (rec && changed.length) {
      const now = rec.fields ? fieldDigests(fileText, rec.fields_v || 1) : null;
      const moved = rec.fields && now ? [...new Set([...Object.keys(rec.fields), ...Object.keys(now)])].filter((k) => rec.fields[k] !== now[k]) : null;
      const how = rec.file === file ? 'accept' : 'rewrite';
      // A rewrite that changes no field (layout, key order, spacing) is no evidence the file was brought up to date
      // with its new inputs: it stays STALE until a field changes or the segment is accepted by name after review.
      if (how === 'rewrite' && moved && !moved.length) {
        pending.notes.push(`${segId}: ${kind}.json was rewritten against changed inputs (${changed.join(', ')}) but no field changed (layout only): still STALE.`);
        return changed;
      }
      history.push({ at: new Date().toISOString(), how, inputs_changed: changed, fields_changed: how === 'accept' ? [] : moved });
      if (how === 'rewrite') pending.notes.push(`${segId}: ${kind}.json rewritten against changed inputs (${changed.join(', ')}); fields changed: ${moved ? moved.join(', ') || 'none (layout only)' : 'not recorded before'}.`);
    }
    lock[kind] = { file, inputs, recorded: new Date().toISOString(), ...(fields ? { fields, fields_v: FIELDS_V } : {}), ...(history.length ? { history } : {}) };
    writeJSON(p, lock);
    if (rec && rec.file === file) pending.notes.push(`${segId}: ${kind}.json accepted against changed inputs (${changed.join(', ')}) with --accept.`);
    return null;
  }
  return changed.length ? changed : null;
}
// A STALE segment is not exported again, so an earlier export of it would still look render-ready.
// A marker beside it says it is not current; exportSegment removes the marker when it exports again.
function markNotCurrent(filmDir, film, segId, kind, changed) {
  for (const pid of film.export?.platforms || []) {
    const dir = join(filmDir, 'export', pid, segId);
    if (exists(dir)) writeText(join(dir, 'NOT-CURRENT.md'), `# ${segId}: this export is NOT current

Its ${kind}.json is STALE (changed: ${changed.join(', ')}), so the run did not compile or export it. The prompt, refs/ and renderspec.json here are from an earlier run: do not render from them. Rewrite or, after review, accept the plan; the next export removes this file.
`);
  }
}
function staleIssue(segId, kind, changed) {
  return { rule: 'STALE', where: `segments/${segId}/${kind}.json`, msg: `written from older inputs (changed: ${changed.join(', ')}). Rewrite it from briefs/${kind}-${segId}.md, or, if it still holds after review, run again with --accept ${segId}` };
}

// Overview (code): ingest + intake check + per-scene estimate, for choosing the pilot scenes. Exit 1 if
// the intake check fails, so no scene is chosen on a misread script.
export function writeOverview(dirArg) {
  const filmDir = resolve(dirArg);
  const film = { dir: dirArg, ...readJSON(join(filmDir, 'film.json')) };
  const md = readText(join(filmDir, film.source.script));
  const check = checkScript(md);
  writeText(join(filmDir, 'work', 'INTAKE-REPORT.md'), intakeReport(check, film.source.script));
  if (check.fatal.length) { console.error(`intake check failed: ${check.fatal.join('; ')} (see work/INTAKE-REPORT.md)`); return 1; }
  const script = ingest(md, film.source.script); writeJSON(join(filmDir, 'work', 'script.json'), script);
  writeText(join(filmDir, 'OVERVIEW.md'), overviewMarkdown(overview(script, film), film));
  console.log(`overview: ${script.stats.scenes} scenes, ${script.stats.lines} lines -> ${join(dirArg, 'OVERVIEW.md')}`);
  return 0;
}

function staleSegment(filmDir, id, why) {
  const dir = join(filmDir, 'segments', id);
  if (!listDir(dir).length) return; // an emptied folder from an earlier re-cut: nothing to move
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  for (const f of listDir(dir)) moveFile(join(dir, f), join(filmDir, 'stale', `${id}-${stamp}`, f));
  writeText(join(filmDir, 'stale', `${id}-${stamp}`, 'WHY.txt'), why + '\n');
}

function pendingMarkdown(p, film) {
  const out = ['# PENDING', ''];
  if (!p.owed.length && !p.errors.length) out.push('Nothing owed. All segments of the selected scenes are exported.', '');
  if (p.notes.length) out.push('## Notes', ...p.notes.map((n) => `- ${n}`), '');
  if (p.owed.length) out.push('## LLM files owed (exit 10)', 'Write each file from its brief, then run again.', '', ...p.owed.map((o) => `- ${o.step}: \`${o.file}\` ← \`${o.brief}\``), '');
  // Continuity V1.1 films tag each finding with its class (src/gate.mjs): A fix it yourself, B repair with evidence,
  // C / D for the Owner (DECISIONS.md). Other films print as before.
  const tag = (e) => (p.classify ? ` (class ${e.class || p.classify(e.rule)})` : '');
  if (p.errors.length) out.push('## Fix these (exit 11) — edit the named file, then run again', '', ...p.errors.map((e) => `- [${e.rule}] ${e.where}: ${e.msg}${tag(e)}`), '');
  if (p.warnings?.length) out.push('## Warnings (do not block; read them and fix the named file if they are right)', '', ...p.warnings.map((e) => `- [${e.rule}] ${e.where}: ${String(e.msg).split('\n')[0]}${tag(e)}`), '');
  out.push(`Run: \`node src/cli.mjs run ${film.dir}\``);
  return out.join('\n') + '\n';
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, dir, ...rest] = process.argv.slice(2);
  const sceneIdx = rest.indexOf('--scene'); const acceptIdx = rest.indexOf('--accept'); const assetsIdx = rest.indexOf('--accept-assets');
  const arg = (k) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : undefined; };
  if (cmd === 'init' && dir) {
    try { const f = initFilm({ filmDir: resolve(dir), script: arg('--script'), characters: arg('--characters'), title: arg('--title'), performanceMap: arg('--performance-map') || null }); console.log(`init: ${dir} (${f.slug}); next: node src/cli.mjs overview ${dir}`); process.exit(0); } catch (e) { console.error(e.message); process.exit(1); }
  }
  // Space first: the eye check of camera views (src/camcheck.mjs); the app hands work/CAMERA-CHECK.md to Claude.
  if (cmd === 'camcheck' && dir) {
    try { console.log(JSON.stringify(writeCameraCheck(resolve(dir)))); process.exit(0); } catch (e) { console.error(e.message); process.exit(1); }
  }
  if (cmd === 'overview' && dir) {
    try { process.exit(writeOverview(dir)); } catch (e) { console.error(e.message); process.exit(1); }
  }
  if (cmd !== 'run' || !dir) { console.error('usage: node src/cli.mjs init films/<slug> --script <file> --characters <file> [--performance-map <file>] [--title <t>]\n       node src/cli.mjs overview films/<slug>\n       node src/cli.mjs run films/<slug> [--scene <KEY>] [--accept <SEG,...|all>] [--accept-assets <SEG,...>]\n       (Continuity V1.1 films: --accept and --accept-assets take segment names only, never all)'); process.exit(1); }
  try {
    const { code } = run(dir, { scene: sceneIdx >= 0 ? rest[sceneIdx + 1] : undefined, accept: acceptIdx >= 0 ? rest[acceptIdx + 1].split(',') : undefined, ...(assetsIdx >= 0 ? { acceptAssets: rest[assetsIdx + 1].split(',') } : {}) });
    process.exit(code);
  } catch (e) { console.error(e.stack || e.message); process.exit(1); }
}
