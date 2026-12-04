#!/usr/bin/env node
// Wardrobe-continuity + dialogue-delivery audit of the REAL batch (reads video-full/input.json + video-full/plan.json written by build-full-video-prompts.mjs and
// recompiles every prompt with the production compiler; nothing is generated, no model is called).
//
//   node tools/audit-wardrobe-voice.mjs            print the report, write video-full/wardrobe-voice-audit.json, exit 1 on any hard failure
//
// WARDROBE (every visible canonical CHAR of every segment)
//   reference present · WARDROBE CONTINUITY LOCK active · binding wording · source-supported state bound exactly as the source states it ·
//   no invented / changed clothing in plan text (garment words must be supported by the scene's source text or its wardrobe state; extras such as guests,
//   staff or security may wear what the source implies) · every change of wardrobe state between a character's consecutive appearances is a
//   source-supported state entry (source/wardrobe-states.json, quote-verified) and nothing else.
// VOICE (every ON-SCREEN spoken unit)
//   specific / generic-only / missing delivery · stress marks are real words of the line · multi-speaker segments have distinct per-speaker delivery ·
//   a line that crosses visual cuts has ONE dialogue line and a continuation instruction (no restart) · vocal acoustics exactly where somebody speaks ·
//   boilerplate diagnostic (repeated phrases across deliveries; informational) · action/voice coordination warnings (informational, review by eye).

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(TOOLS, '..');
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

const { compileSegment, cutDialogue, onScreenSpeakers, speechUnits, visibleCharacters, wardrobeStates } = await imp('compiler.mjs');
const { authorTexts } = await imp('gates.mjs');
const { BINDING, BINDING_CHARACTER_WARDROBE_STATE, GARMENT_CHANGE_RE, bindingLines, bindingModeOf, isCompact, isLean, requiredConstraints, GARMENT_RE, WARDROBE_LOCK_RULE, audibleFacets, deliveryQuality, isV3, isV4, parseSections, stressMarks, wardrobeStateRule, tagIn } = await imp('protocol.mjs');
const { ownsBeats } = await imp('planner.mjs');
const all = readJson(join(TRIAL, 'planning', 'all-segments.json'));
const input = readJson(join(TRIAL, 'video-full', 'input.json'));
const plan = readJson(join(TRIAL, 'video-full', 'plan.json'));
const scenes = new Map(input.scenes.map((s) => [s.id, s]));
const canonical = [...all.segments].sort((a, b) => a.allIndex - b.allIndex);
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const failures = [];
const warnings = [];
const fail = (m) => failures.push(m);

/* ------------------------------ compile everything once ------------------------------ */
const compiled = plan.segments.map((seg) => compileSegment(input, seg, { constraints: [] }));
const bySeg = new Map(plan.segments.map((s, i) => [s.id, { seg: s, cp: compiled[i], canon: canonical[i] }]));

/* ------------------------------ WARDROBE ------------------------------ */

// garment TYPES (not parts like sleeve / cuff / collar / button): what a person could be seen wearing
const PARTS = /\b(?:sleeves?|cuffs?|collars?|lapels?|buttons?|pockets?|hems?)\b/gi;
const EXTRAS = /\b(?:shooter|guard|captive|guests?|staff|security|officers?|men|women|board members?|donors?|investors?|photographers?|reporters?|crowd|attendants?|waiters?|servers?|auditors?|attorneys?|bodyguards?|drivers?|valets?|paramedics?|nurses?|doctors?|agents?|detectives?|people|figures?|team)\b/i;
const NEUTRAL_HIT = /\b(?:hood)\b(?=\s+(?:of|over|off))|\bties?\b(?=\s+(?:cut|him|her|them|to|between|that|were|the family|of))|\bwatch\b|\bboots\b(?=\s+(?:arriv|stopped|blur|pass|run|thud|hammer|on the))|\b(?:on|at)\s+(?:the|her|his|their)\s+heels\b|\b(?:plants?|planted|skid\w*|digs?)\s+(?:her|his|their)\s+heels\b|\bheels\b(?=\s+(?:skid|measured|search|scrap|click|plant|dig))|\bshoes\b(?=\s+(?:scrap|scuff|squeak))/i;

const wardrobe = { checkedAppearances: 0, byChar: {}, garmentMentions: 0, supported: 0, extras: 0, neutral: 0, unsupported: [], changeEvents: [], transitions: [], contexts: { car: 0, bedroom: 0, locationChange: 0, timeChange: 0, sameSpanBoundary: 0 }, bedroomOrCarProblems: [] };
const lastState = new Map(); // CHAR -> { state, seg, scene }
const sceneText = (sid) => (scenes.get(sid)?.beats ?? []).map((b) => b.text).join(' ').toLowerCase();
let prevSeg = null;
for (const [i, cp] of compiled.entries()) {
  const seg = plan.segments[i];
  const canon = canonical[i];
  const scene = scenes.get(seg.scene);
  const prompt = cp.prompt;
  const secs = Object.fromEntries(parseSections(prompt).map((x) => [x.title, x.body]));
  const chars = cp.manifest.filter((m) => m.kind === 'character');
  const states = wardrobeStates(input, seg);
  const cons = (secs.CONSTRAINTS ?? '').split('\n');
  const isCar = /CAR/.test(scene.location);
  const isBedroom = /BEDROOM/.test(scene.location);
  if (chars.length) {
    // promptMode lean carries no long lock: its fixed CONSTRAINTS lines (face, hair, body and complete outfit exactly, no wardrobe change) take its place, and the long one must not come back
    if (isLean(input) ? cons.includes(WARDROBE_LOCK_RULE) || !requiredConstraints(input).every((l) => cons.includes(l)) : !cons.includes(WARDROBE_LOCK_RULE)) fail(`${seg.id}: WARDROBE CONTINUITY LOCK ${isLean(input) ? '(lean: the two fixed constraint lines) missing or the long lock present' : 'missing'}`);
    if (isCar) wardrobe.contexts.car += 1;
    if (isBedroom) wardrobe.contexts.bedroom += 1;
  }
  for (const m of chars) {
    wardrobe.checkedAppearances += 1;
    const st = states.find((w) => w.who === m.id);
    const row = (wardrobe.byChar[m.id] ??= { appearances: 0, withReferenceOutfit: 0, withSourceState: 0 });
    row.appearances += 1;
    if (st) row.withSourceState += 1; else row.withReferenceOutfit += 1;
    if (!m.file) fail(`${seg.id}: ${m.id} has no reference declared`);
    if (isCompact(input) ? (secs['REFERENCE BINDING'] ?? '') !== bindingLines(cp.manifest, (x) => states.some((w) => w.who === (x.characterId ?? x.id)), bindingModeOf(input)).join('\n') : !(secs['REFERENCE BINDING'] ?? '').includes(`${m.tag}\n${BINDING.character[0]}\n${st ? BINDING_CHARACTER_WARDROBE_STATE : BINDING.character[1]}`)) fail(`${seg.id}: ${m.id} binding wording is wrong`);
    if (st && !cons.includes(wardrobeStateRule(tagIn(m.id), st.state))) fail(`${seg.id}: ${m.id} wardrobe state line missing`);
    // continuity: the state may only change through a source-supported state entry
    const now = st ? st.id : 'REFERENCE-OUTFIT';
    const before = lastState.get(m.id);
    if (before && before.state !== now) {
      wardrobe.transitions.push({ char: m.id, from: before.state, to: now, at: seg.id, scene: seg.scene, previous: before.seg });
      const entering = st?.id;
      const leavingSupported = before.state !== 'REFERENCE-OUTFIT';
      if (!entering && !leavingSupported) fail(`${seg.id}: ${m.id} changes wardrobe without a source-supported state`);
    }
    lastState.set(m.id, { state: now, seg: seg.id, scene: seg.scene });
  }
  // location / time transitions between consecutive segments while the same character stays in view
  if (prevSeg && prevSeg.scene !== seg.scene) {
    const a = scenes.get(prevSeg.scene);
    const shared = visibleCharacters(prevSeg).filter((c) => visibleCharacters(seg).includes(c));
    if (shared.length) {
      if (a.location !== scene.location) wardrobe.contexts.locationChange += 1;
      if (a.time !== scene.time) wardrobe.contexts.timeChange += 1;
      wardrobe.contexts.sameSpanBoundary += 1;
      for (const c of shared) {
        const ws = wardrobeStates(input, prevSeg).find((w) => w.who === c)?.id ?? 'REFERENCE-OUTFIT';
        const wn = wardrobeStates(input, seg).find((w) => w.who === c)?.id ?? 'REFERENCE-OUTFIT';
        if (ws !== wn && !wardrobeStates(input, seg).find((w) => w.who === c) && ws === 'REFERENCE-OUTFIT') fail(`${seg.id}: ${c} outfit differs across the scene boundary without a stated wardrobe`);
      }
    }
  }
  prevSeg = seg;

  // plan text: garment mentions must be supported by the scene's source text or wardrobe state (extras excepted); changes only if the source says so
  const src = `${sceneText(seg.scene)} ${(scene.wardrobe ?? []).map((w) => w.state.toLowerCase()).join(' ')}`;
  for (const t of authorTexts(seg)) {
    const text = clean(t.text);
    for (const mm of text.matchAll(GARMENT_RE)) {
      const word = mm[0].toLowerCase();
      wardrobe.garmentMentions += 1;
      const around = text.slice(Math.max(0, mm.index - 45), mm.index + word.length + 30);
      const key = word.replace(/(?:es|s)$/, '');
      const suitWorn = /\b(?:suit|tuxedo)\b/.test(src) || /\btie\b/.test(src);
      if (src.includes(key) || (suitWorn && /^(?:jacket|shirt|tie|trouser|lapel|cuff)/.test(key)) || (word === 'dress' && /evening|gown/.test(src))) { wardrobe.supported += 1; continue; }
      if (NEUTRAL_HIT.test(around.slice(Math.max(0, mm.index - 0)) ) || NEUTRAL_HIT.test(around)) { wardrobe.neutral += 1; continue; }
      if (EXTRAS.test(around)) { wardrobe.extras += 1; continue; }
      wardrobe.unsupported.push({ at: t.where, field: t.field, word, context: around });
    }
    const gc = text.match(GARMENT_CHANGE_RE);
    if (gc) {
      const noun = (gc[0].match(GARMENT_RE) ?? [])[0]?.toLowerCase();
      const ok = noun ? new RegExp(`\\b${noun.replace(/s$/, '')}s?\\b`).test(src) : /unbutton|undress/i.test(gc[0]) ? new RegExp(gc[0].match(/unbutton|undress/i)[0], 'i').test(src) : /\bchang\w*\s+(?:into|out of|clothes|outfit)/.test(src);
      if (!ok) wardrobe.changeEvents.push({ at: t.where, field: t.field, event: gc[0] });
    }
    // car scenes never add outerwear, bedroom scenes never add sleepwear
    if ((isCar && /\b(?:coat|jacket|scarf|gloves?)\b/i.test(text) && !/\b(?:coat|jacket|scarf|gloves?)\b/i.test(src)) || (isBedroom && /\b(?:pajamas?|nightgown|nightdress|robe|sleepwear)\b/i.test(text) && !/\b(?:pajamas?|nightgown|nightdress|robe|sleepwear)\b/i.test(src))) wardrobe.bedroomOrCarProblems.push({ at: t.where, text: text.slice(0, 100) });
  }
}
// a source-supported wardrobe state must stay inside its own span (the pipeline only loads it for the scenes of the span)
const stateSpan = new Map(JSON.parse(readFileSync(join(TRIAL, 'source', 'wardrobe-states.json'), 'utf8')).states.map((e) => [e.id, e.span]));
const sceneOrder = input.scenes.map((x) => x.id);
for (const w of wardrobe.transitions) { const sp = stateSpan.get(w.to); if (sp && (sceneOrder.indexOf(w.scene) < sceneOrder.indexOf(sp.from) || sceneOrder.indexOf(w.scene) > sceneOrder.indexOf(sp.to))) fail(`${w.at}: wardrobe state ${w.to} appears outside its span ${sp.from}..${sp.to}`); }
for (const u of wardrobe.unsupported) fail(`unsupported clothing mention "${u.word}" at ${u.at} ${u.field}: …${u.context}…`);
for (const e of wardrobe.changeEvents) fail(`clothing change "${e.event}" at ${e.at} ${e.field} is not stated by the source`);
for (const p of wardrobe.bedroomOrCarProblems) fail(`car/bedroom clothing at ${p.at}: ${p.text}`);

/* ------------------------------ VOICE ------------------------------ */

const words = (s) => clean(s).split(' ').filter(Boolean);
const tok = (s) => clean(s).toLowerCase().replace(/’/g, "'").match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) ?? [];
const voice = { onScreenUnits: 0, specific: 0, generic: [], missing: [], facetsHistogram: {}, facetCount: {}, withStress: 0, badStress: [], wordsAvg: 0, wordsMax: 0, multiSpeakerSegments: 0, multiSpeakerIdentical: [], crossCut: { segments: 0, lines: 0, problems: [] }, acoustics: { withDialogue: 0, present: 0, withoutDialogueButPresent: [] }, duplicates: 0, phrases: [], leadPhrases: [], coordination: [] };
const deliveries = [];
for (const [i, cp] of compiled.entries()) {
  const seg = plan.segments[i];
  const scene = scenes.get(seg.scene);
  const units = speechUnits(input, seg);
  const omni = units.filter((u) => u.kind === 'line' && u.dest === 'OMNI GENERATED ON-SCREEN SPEECH');
  const secs = Object.fromEntries(parseSections(cp.prompt).map((x) => [x.title, x.body]));
  const audio = (secs.AUDIO ?? '').split('\n');
  const hasAc = audio.some((l) => l.startsWith('Vocal acoustics: '));
  if (omni.length) { voice.acoustics.withDialogue += 1; if (hasAc) voice.acoustics.present += 1; else fail(`${seg.id}: speaks on screen but AUDIO has no vocal acoustics`); } else if (hasAc) voice.acoustics.withoutDialogueButPresent.push(seg.id);
  const spoken = seg.cuts.flatMap((cut, ci) => cutDialogue(input, seg, cut, scene).map((d) => ({ ...d, cut: ci })));
  const distinct = new Set(spoken.map((d) => d.who));
  if (distinct.size > 1) {
    voice.multiSpeakerSegments += 1;
    const per = new Map();
    for (const d of spoken) per.set(d.who, (per.get(d.who) ?? new Set()).add(d.delivery));
    const vals = [...per.values()].map((s) => [...s].join(' | '));
    if (new Set(vals).size !== vals.length) voice.multiSpeakerIdentical.push(seg.id);
    if (!audio.some((l) => l.startsWith('Speakers take turns'))) fail(`${seg.id}: multi-speaker segment lacks the turn-taking AUDIO line`);
  }
  for (const d of spoken) {
    voice.onScreenUnits += 1;
    const q = isV3(input) ? { state: audibleFacets(d.delivery, isV4(input)).length >= 2 ? 'specific' : 'generic', facets: audibleFacets(d.delivery, isV4(input)) } : deliveryQuality(d.delivery);
    deliveries.push({ id: seg.id, beat: d.beat, who: d.who, text: d.text, delivery: d.delivery, cut: d.cut + 1 });
    const n = words(d.delivery).length;
    voice.wordsAvg += n; voice.wordsMax = Math.max(voice.wordsMax, n);
    if (q.state === 'specific') voice.specific += 1; else if (q.state === 'generic') voice.generic.push(`${seg.id}#${d.beat}: ${d.delivery}`); else voice.missing.push(`${seg.id}#${d.beat}`);
    for (const f of q.facets) voice.facetCount[f] = (voice.facetCount[f] ?? 0) + 1;
    voice.facetsHistogram[q.facets.length] = (voice.facetsHistogram[q.facets.length] ?? 0) + 1;
    const marks = stressMarks(d.delivery);
    if (marks.length) voice.withStress += 1;
    const lw = tok(d.text);
    for (const mk of marks) { const mw = tok(mk); if (!mw.length || !lw.some((_, k) => mw.every((w, j) => lw[k + j] === w))) voice.badStress.push(`${seg.id}#${d.beat}: ${mk}`); }
    // action + voice coordination (informational): the performing cut's physical state vs the delivery
    const cut = seg.cuts[d.cut];
    const perf = (cut.performance ?? []).filter((p) => p.who === d.who).map((p) => `${p.stimulus} ${p.reaction} ${p.shift} ${p.response}`).join(' ').toLowerCase();
    const del = d.delivery.toLowerCase();
    if (/\b(?:sprint|lunge|runs|running|hauls|panting|breathless|gasp|heaves|out of breath|chest heaves|heaving)\b/.test(`${perf} ${clean(cut.action).toLowerCase()}`) && !/\b(?:breath|gasp|pant|winded|ragged)\w*/.test(del)) voice.coordination.push(`${seg.id}#${d.beat}: physical effort in the cut but no breath in the delivery`);
    if (/\b(?:tears|sobbing|weeping|holding back tears|trembl\w*)\b/.test(perf) && /\b(?:brisk|casual|breezy|bright|cheerful|light)\b/.test(del)) voice.coordination.push(`${seg.id}#${d.beat}: tearful/trembling performance vs a light delivery`);
  }
  // cross-cut dialogue: one dialogue line per spoken unit, a continuation instruction in every following cut of the run, no restart
  const tl = (secs.TIMELINE ?? '').split('\n');
  seg.cuts.forEach((cut, ci) => {
    const owner = (() => { let k = ci; while (k > 0 && !ownsBeats(seg.cuts[k])) k -= 1; return seg.cuts[k]; })();
    if (!ownsBeats(cut) && cutDialogue(input, seg, owner, scene).length > 0) {
      voice.crossCut.lines += 0;
      const hasCont = (secs.TIMELINE ?? '').includes('Dialogue continuation:');
      if (!hasCont) voice.crossCut.problems.push(`${seg.id}#${ci + 1}: continuation cut without the continuation instruction`);
    }
  });
  if (seg.cuts.some((c) => !ownsBeats(c))) {
    voice.crossCut.segments += 1;
    const runs = seg.cuts.filter((c) => !ownsBeats(c)).length;
    voice.crossCut.lines += runs;
    if (!tl.some((l) => l.startsWith('Dialogue span:') && l.includes('pitch, volume and breath do not reset at a cut'))) {
      if (seg.cuts.some((c, k) => !ownsBeats(c) && cutDialogue(input, seg, (() => { let j = k; while (j > 0 && !ownsBeats(seg.cuts[j])) j -= 1; return seg.cuts[j]; })(), scene).length > 0)) voice.crossCut.problems.push(`${seg.id}: dialogue run over several cuts without the unbroken-delivery instruction`);
    }
    for (const l of tl) if (l.startsWith('Dialogue continuation:') && !l.includes('no reset of pace, pitch, volume or breath')) voice.crossCut.problems.push(`${seg.id}: continuation lacks the no-reset wording`);
  }
}
voice.wordsAvg = Math.round((voice.wordsAvg / Math.max(1, voice.onScreenUnits)) * 10) / 10;
// boilerplate diagnostic: n-grams shared by many deliveries
const gramCount = new Map();
const leadCount = new Map();
deliveries.forEach((d) => {
  const w = tok(d.delivery);
  const seen = new Set();
  for (let k = 0; k + 4 <= w.length; k += 1) { const g = w.slice(k, k + 4).join(' '); if (!seen.has(g)) { seen.add(g); gramCount.set(g, (gramCount.get(g) ?? 0) + 1); } }
  const lead = w.slice(0, 3).join(' ');
  leadCount.set(lead, (leadCount.get(lead) ?? 0) + 1);
});
voice.phrases = [...gramCount].filter(([, n]) => n >= 6).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([g, n]) => ({ phrase: g, deliveries: n }));
voice.leadPhrases = [...leadCount].filter(([, n]) => n >= 6).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([g, n]) => ({ lead: g, deliveries: n }));
const seenDel = new Map();
deliveries.forEach((d) => seenDel.set(d.delivery, (seenDel.get(d.delivery) ?? 0) + 1));
voice.duplicates = [...seenDel.values()].filter((n) => n > 1).reduce((n, c) => n + c, 0);
for (const g of voice.generic) fail(`generic-only delivery ${g}`);
for (const m of voice.missing) fail(`missing delivery ${m}`);
for (const b of voice.badStress) fail(`stress mark not in the line ${b}`);
for (const id of voice.acoustics.withoutDialogueButPresent) fail(`${id}: vocal acoustics on a segment without on-screen dialogue`);
for (const p of voice.crossCut.problems) fail(p);
// (a hard-coded "454 expected" warning, the count of another script, was removed: the count of this film is in the report below; the comparison with the script is done by the input-integrity and speech-routing gates)
const sampleOnly = voice.coordination.length ? voice.coordination : [];

/* ------------------------------ report ------------------------------ */

const report = {
  schema: 'wardrobe-voice-audit/1',
  segments: compiled.length,
  wardrobe: {
    visibleCanonicalAppearancesChecked: wardrobe.checkedAppearances,
    perCharacter: wardrobe.byChar,
    referencePresentAndLockActive: failures.filter((f) => /LOCK missing|no reference declared/.test(f)).length === 0,
    garmentMentionsInPlanText: wardrobe.garmentMentions, sourceSupported: wardrobe.supported, extrasOrNeutral: wardrobe.extras + wardrobe.neutral,
    unsupportedWardrobeConflicts: wardrobe.unsupported.length + wardrobe.changeEvents.length + wardrobe.bedroomOrCarProblems.length,
    sourceSupportedWardrobeStates: (input.scenes.flatMap((s) => (s.wardrobe ?? []).map((w) => `${w.id}@${s.id}`))),
    wardrobeStateTransitions: wardrobe.transitions,
    boundaryChecks: wardrobe.contexts,
  },
  voice: {
    onScreenSpokenUnits: voice.onScreenUnits, specificDelivery: voice.specific, genericOnly: voice.generic.length, missing: voice.missing.length,
    avgWords: voice.wordsAvg, maxWords: voice.wordsMax, withStressMarks: voice.withStress, facetUse: voice.facetCount, facetsPerDelivery: voice.facetsHistogram,
    multiSpeakerSegments: voice.multiSpeakerSegments, multiSpeakerSegmentsWithIdenticalDelivery: voice.multiSpeakerIdentical,
    crossCutSegments: voice.crossCut.segments, crossCutContinuationCuts: voice.crossCut.lines, crossCutProblems: voice.crossCut.problems.length,
    segmentsWithOnScreenDialogue: voice.acoustics.withDialogue, vocalAcousticsPresent: voice.acoustics.present,
    boilerplateDiagnostic: { exactDuplicateDeliveries: voice.duplicates, repeatedFourWordPhrases: voice.phrases, repeatedOpenings: voice.leadPhrases },
    coordinationWarnings: sampleOnly,
  },
  warnings,
  failures,
};
writeFileSync(join(TRIAL, 'video-full', 'wardrobe-voice-audit.json'), `${JSON.stringify(report, null, 2)}\n`);

const w = report.wardrobe;
const v = report.voice;
console.log('WARDROBE');
console.log(`  visible canonical appearances checked: ${w.visibleCanonicalAppearancesChecked} (${Object.entries(w.perCharacter).map(([c, r]) => `${c.replace('CHAR-', '')} ${r.appearances}`).join(' · ')})`);
console.log(`  reference present + WARDROBE CONTINUITY LOCK active in every segment with a CHAR reference: ${w.referencePresentAndLockActive}`);
console.log(`  garment words in plan text: ${w.garmentMentionsInPlanText} (source-supported ${w.sourceSupported}, extras/neutral ${w.extrasOrNeutral}) · unsupported wardrobe conflicts: ${w.unsupportedWardrobeConflicts}`);
console.log(`  source-supported wardrobe states: ${new Set(w.sourceSupportedWardrobeStates.map((x) => x.split('@')[0])).size} states over ${w.sourceSupportedWardrobeStates.length} scene-character spans; state transitions: ${w.wardrobeStateTransitions.map((t) => `${t.char.replace('CHAR-', '')} ${t.from}→${t.to} at ${t.at}`).join('; ') || 'none'}`);
console.log(`  checks: car-scene appearances ${w.boundaryChecks.car} · bedroom-scene appearances ${w.boundaryChecks.bedroom} · scene boundaries with a shared visible character ${w.boundaryChecks.sameSpanBoundary} (location changes ${w.boundaryChecks.locationChange}, time changes ${w.boundaryChecks.timeChange})`);
console.log('VOICE');
console.log(`  on-screen spoken units ${v.onScreenSpokenUnits}: specific ${v.specificDelivery} · generic-only ${v.genericOnly} · missing ${v.missing} · avg ${v.avgWords} words (max ${v.maxWords}) · with stress marks ${v.withStressMarks}`);
console.log(`  multi-speaker segments ${v.multiSpeakerSegments} (identical delivery between speakers: ${v.multiSpeakerSegmentsWithIdenticalDelivery.length}) · cross-cut segments ${v.crossCutSegments} (${v.crossCutContinuationCuts} continuation cuts, problems ${v.crossCutProblems})`);
console.log(`  segments with on-screen dialogue ${v.segmentsWithOnScreenDialogue}: vocal acoustics present ${v.vocalAcousticsPresent}`);
console.log(`  boilerplate diagnostic: exact duplicate deliveries ${v.boilerplateDiagnostic.exactDuplicateDeliveries}; repeated 4-word phrases (>=6 deliveries): ${v.boilerplateDiagnostic.repeatedFourWordPhrases.map((p) => `"${p.phrase}" x${p.deliveries}`).join(', ') || 'none'}; repeated openings: ${v.boilerplateDiagnostic.repeatedOpenings.map((p) => `"${p.lead}" x${p.deliveries}`).join(', ') || 'none'}`);
if (v.coordinationWarnings.length) console.log(`  action/voice coordination warnings (review by eye): ${v.coordinationWarnings.length}\n    ${v.coordinationWarnings.slice(0, 12).join('\n    ')}`);
for (const wn of warnings) console.log(`  warning: ${wn}`);
console.log(failures.length ? `WARDROBE/VOICE AUDIT FAILED — ${failures.length} failure(s)\n  ${failures.slice(0, 40).join('\n  ')}` : 'WARDROBE/VOICE AUDIT PASSED — unsupported wardrobe conflicts 0 · generic-only delivery 0 · missing delivery 0');
process.exitCode = failures.length ? 1 : 0;
