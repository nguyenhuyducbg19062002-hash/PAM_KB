#!/usr/bin/env node
// Round-trip audit of assets/all-video-prompts.txt (ONE segment = ONE prompt = ONE physical line) against the canonical source (production gate: runs inside build-full-video-prompts).
// Independent of the builder's own state: it re-derives every expected prompt from planning/all-segments.json +
// the plan + the input (compiler) and asserts, for every canonical segment N:
//   1 physical lines == canonical segments, all non-empty  6 line order == canonical order (scene + beats + location)
//   2 line N == flattenPrompt(recompiled prompt N), no LF / CR / backslash-n inside   7 REFERENCE BINDING (tags, order) == manifest == attachment-map.txt
//   3 no prompt is empty                              8 line N is canonical segment N (and nothing else)
// The internal multiline prompt (compiler, video-full/NNN/prompt.txt) is the reference for the structure checks 4/5/+external; the exported line is
// checked to be exactly its flattening, to carry the nine section labels inline in order, every spoken line verbatim and in order, and the same reference ids.
//   4 canonical Omni sections, in order, intact       9 Omni limits: content <= 9s, generated <= 10s, goal states the real duration
//   5 spoken dialogue lines == the lines of speakers VISIBLE in the segment, verbatim, in order, once
//   + external audio (internal voice, narration, voice-over, speakers who are not visible, incidental voices): zero occurrences in any prompt,
//     mouth constraints present, voice-overlay rows exact, every speech unit in exactly one destination (see voice-overlay.mjs)
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { FLAT_SCHEME, decodeFlatLines, flattenPrompt, isSinglePhysicalLine } from './prompt-flat-format.mjs';
import { parseReferenceIds } from './reference-ids.mjs';
import { overlayRows, verifyOverlay } from './voice-overlay.mjs';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(TOOLS, '..');
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const FINAL = process.argv[2] ? resolve(process.argv[2]) : join(TRIAL, 'assets', 'all-video-prompts.txt');
const OUT = join(TRIAL, 'video-full');
const imp = (dir, f) => import(pathToFileURL(join(dir, f)).href);
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const { audioLinesFor, compileSegment, finalPrompt, cutDialogue, deliveryText, externalUnits, onScreenSpeakers, segmentPresence, silentCharacters, speechUnits, wardrobeStates, withOutfitTags } = await imp(SKILL, 'compiler.mjs');
// a visible incidental role (no CHAR reference) counts as visible in the segment alongside the CHAR characters
const { BINDING, BINDING_CHARACTER_WARDROBE_STATE, DEST, bindingLines, bindingModeOf, isCompact, isLean, sectionsOf, OFFSCREEN_CUE_RULE, WARDROBE_LOCK_RULE, audibleFacets, deliveryQuality, isV3, isV4, parseSections, dialogueParts, tagIn, SECTIONS, requiredConstraints, silentRule, paramsOf, stripDialogue, wardrobeStateRule } = await imp(SKILL, 'protocol.mjs');
const { textReachesPrompt } = await imp(SKILL, 'gates.mjs');
const { contentSeconds } = await imp(SKILL, 'planner.mjs');
const { SEP_LABELS, sepStyleOn } = await imp(SKILL, 'sepstyle.mjs'); // pin source/prompt-style.json: the delivered line carries the owner's labels, not the PAM section titles

const visibleCharacters0 = (seg) => [...new Set((seg.cuts ?? []).flatMap((c) => [...(c.characters ?? []), ...(c.incidentals ?? [])]))];
const failures = [];
let checks = 0;
const assert = (ok, msg) => { checks += 1; if (!ok) failures.push(msg); };

const all = readJson(join(TRIAL, 'planning', 'all-segments.json'));
const canonical = [...all.segments].sort((a, b) => a.allIndex - b.allIndex);
const N = canonical.length;
const input = readJson(join(OUT, 'input.json'));
const P = paramsOf({}, input); // the film's pin source/segment-length.json moves the two segment ceilings
const plan = readJson(join(OUT, 'plan.json'));
const scenes = new Map(input.scenes.map((s) => [s.id, s]));
const width = Math.max(2, String(N).length);
const nn = (n) => String(n).padStart(width, '0');

// user-facing TXT = ONE prompt per physical line (flattened), see tools/prompt-flat-format.mjs
const rawBuf = readFileSync(FINAL);
const raw = rawBuf.toString('utf8');
let lines = [];
try { lines = decodeFlatLines(raw); } catch (e) { failures.push(`flat file: ${e.message}`); }
// 1 — exactly N physical lines, all non-empty; a Python-style splitlines() agrees with split('\n')
assert(lines.length === N, `physical line count ${lines.length} != canonical segment count ${N}`);
assert(lines.filter((l) => l.trim()).length === N, 'non-empty line count != canonical segment count');
assert(isSinglePhysicalLine(raw.split(String.fromCharCode(10)).join('')) && raw.split(String.fromCharCode(10)).length - 1 === N, 'a line splitter other than LF would see a different number of lines');
// byte level: NOT ONE literal backslash + n (0x5C 0x6E), no CR, and the only LF bytes are the N line terminators
assert(!rawBuf.includes(Buffer.from([0x5c, 0x6e])), 'file contains literal backslash+n (0x5C 0x6E) sequences');
assert(!rawBuf.includes(0x0d), 'file contains CR bytes');
assert([...rawBuf].filter((b) => b === 0x0a).length === N, 'LF byte count != line count: a prompt contains a real newline');

const decoded = [];
for (let i = 0; i < N; i += 1) {
  const seg = canonical[i];
  const tag = `line ${i + 1} (${seg.seedId})`;
  const line = lines[i] ?? '';
  // 3
  assert(line.trim().length > 0, `${tag}: empty line`);
  assert(isSinglePhysicalLine(line), `${tag}: contains a raw line-break character`);
  assert(!line.includes('\\n') && !line.includes('\\r'), `${tag}: contains a literal backslash escape`);
  assert(!/^\s|\s$/.test(line) && !/\s{2,}/.test(line), `${tag}: leading/trailing/repeated whitespace on the line`);
  // 2 — the INTERNAL multiline prompt is what the compiler produces for canonical segment i (and what is stored in prompt.txt); the exported line is exactly its flattening
  const planSeg = plan.segments[i];
  const cutsOf = (planSeg.cuts ?? []).some((c) => c.split) ? planSeg.cuts : seg.cuts; // cut-split pilot (source/cut-split.json): a divided locked cut prints one time range per part; without a split this is the skeleton's own cuts, unchanged
  assert(planSeg.id === seg.seedId, `${tag}: plan.json segment ${i + 1} is ${planSeg.id}`);
  const fresh = compileSegment(input, planSeg, { constraints: [] });
  const prompt = fresh.prompt;
  const delivered = finalPrompt(fresh); // declared references pinned: the delivered text is the canonical prompt with its references declared once and called by name
  decoded.push(prompt);
  assert(line === flattenPrompt(delivered), `${tag}: exported line is not the flattened recompiled prompt`);
  const stored = join(OUT, nn(i + 1), 'prompt.txt');
  assert(existsSync(stored) && readFileSync(stored, 'utf8') === `${delivered}\n`, `${tag}: recompiled prompt differs from ${nn(i + 1)}/prompt.txt`);
  assert(prompt.includes('\n'), `${tag}: the internal prompt must stay structured multiline`);
  // the exported line carries the nine section labels inline, in order, and nothing was dropped (flattening only turns whitespace into one space)
  let at = 0;
  for (const title of sepStyleOn(input) ? SEP_LABELS : sectionsOf(input)) {
    const k = line.indexOf(title, at);
    assert(k >= 0, `${tag}: section label ${title} missing or out of order in the line`);
    if (k >= 0) at = k + title.length;
  }
  assert(line.replace(/ /g, '') === delivered.replace(/\s/g, ''), `${tag}: flattening changed something other than whitespace`);
  // reference ids of the exported line == the segment's attachment manifest
  assert(JSON.stringify(parseReferenceIds(line)) === JSON.stringify(fresh.manifest.filter((m) => m.kind !== 'keyframe').map((m) => m.tag.slice(1))) /* the tag form names the character; the outfit reference ID appears in the attachment map and the exported binding */, `${tag}: reference ids in the line differ from the manifest`);
  // spoken text survives flattening verbatim, in order, nothing extra (plan text carries no quote character)
  const spokenTexts = cutsOf.flatMap((cut) => cutDialogue(input, planSeg, cut, scenes.get(seg.scene))).map((b) => b.text);
  let pos = 0;
  spokenTexts.forEach((t) => { const k = line.indexOf(`: "${t}"`, pos); assert(k >= 0, `${tag}: spoken line "${t.slice(0, 30)}" missing or reordered in the exported line`); pos = k + t.length; });
  assert((line.match(/"/g) ?? []).length === spokenTexts.length * 2 + [...spokenTexts].reduce((n, t) => n + (t.match(/"/g) ?? []).length, 0), `${tag}: unexpected quote characters in the line`);
  // 4 — structure intact end to end
  const secs = parseSections(prompt);
  assert(secs.map((x) => x.title).join('|') === sectionsOf(input).join('|'), `${tag}: sections are [${secs.map((x) => x.title).join(', ')}], expected the canonical order`);
  const by = Object.fromEntries(secs.map((x) => [x.title, x.body]));
  const tlLines = (by.TIMELINE ?? '').split('\n');
  const ranges = tlLines.filter((l) => /^\[[\d.]+-[\d.]+s\]$/.test(l));
  assert(ranges.length === cutsOf.length, `${tag}: TIMELINE has ${ranges.length} time ranges for ${cutsOf.length} cuts`);
  assert(tlLines.filter((l) => l === '[final hold]').length === 1, `${tag}: TIMELINE needs exactly one [final hold]`);
  for (const rule of requiredConstraints(input)) assert((by.CONSTRAINTS ?? '').split('\n').includes(rule), `${tag}: CONSTRAINTS lost "${rule}"`);
  assert(prompt.trimEnd().endsWith('.'), `${tag}: prompt does not end on its last constraint`);
  // 9 — Omni limits
  const total = cutsOf.reduce((n, c) => n + c.seconds, 0);
  const content = contentSeconds({ cuts: cutsOf });
  assert(content <= P.maxContentSeconds + 1e-9, `${tag}: ${content}s of content exceeds ${P.maxContentSeconds}s`);
  assert(total <= P.maxSegmentSeconds + 1e-9, `${tag}: ${total}s generated exceeds ${P.maxSegmentSeconds}s`);
  assert(fresh.durationSeconds === total && (by['GENERATION GOAL'] ?? '').includes(`Requested duration: ${Math.round(total * 10) / 10} seconds.`), `${tag}: the goal does not state the ${total}s duration`);
  // 5 — spoken dialogue: the prompt speaks exactly the lines of speakers visible in the segment (routed to OMNI), in order; a continuation cut speaks nothing
  const scene = scenes.get(seg.scene);
  const spoken = cutsOf.flatMap((cut) => cutDialogue(input, planSeg, cut, scene));
  const dlg = prompt.split('\n').map((l) => dialogueParts(l)).filter(Boolean);
  assert(dlg.length === spoken.length, `${tag}: ${dlg.length} dialogue lines in the prompt, the visible speakers have ${spoken.length}`);
  spoken.forEach((b, k) => {
    assert(dlg[k]?.text === b.text, `${tag}: dialogue beat ${b.beat} is missing, altered or out of order`);
    const want = withOutfitTags(`- ${b.ref}`, fresh.manifest); // an attached outfit reference is called by its own id
    assert(dlg[k]?.prefix === want || dlg[k]?.prefix.startsWith(`${want}, `), `${tag}: dialogue beat ${b.beat} is not spoken by ${b.ref}`);
    assert(b.heard === true || visibleCharacters0(planSeg).includes(b.who), `${tag}: ${b.who} speaks on screen but is not visible in the segment`); // omni-prompt/2: a declared-clear unseen voice speaks without being visible
  });
  // 6 / 8 — position N holds canonical segment N: location, scene beats, cut count
  assert(fresh.source.sceneId === seg.scene && JSON.stringify(fresh.source.beats) === JSON.stringify(seg.beatRange), `${tag}: source scene/beats differ from canonical`);
  const boundTags = (by['REFERENCE BINDING'] ?? '').split('\n').filter((l) => l.startsWith('@'));
  assert(input.declaredReferences ? boundTags.includes(`@${scene.location}`) : boundTags[0] === `@${scene.location}`, `${tag}: first binding is not the canonical location ${scene.location}`);
  const srcJson = readJson(join(OUT, nn(i + 1), 'source.json'));
  assert(srcJson.segmentId === seg.seedId && srcJson.canonicalIndex === seg.allIndex && srcJson.position === i + 1, `${tag}: source.json does not map to canonical ${seg.seedId}`);
  // 7 — reference mapping unchanged by serialization
  const fromPrompt = boundTags.map((t, k) => `${k + 1}. ${t.slice(1)}`);
  const fromMap = readFileSync(join(OUT, nn(i + 1), 'attachment-map.txt'), 'utf8').trim().split('\n').map((l) => l.match(/^(\d+)\. (\S+) ->/)).map((m) => `${m[1]}. ${m[2]}`);
  const fromManifest = fresh.manifest.map((m) => `${m.attachment}. ${m.tag.slice(1)}`);
  const fromManifestIds = fresh.manifest.map((m) => `${m.attachment}. ${m.id}`); // an outfit variant is uploaded under its own reference ID
  assert(JSON.stringify(fromPrompt) === JSON.stringify(fromManifest), `${tag}: REFERENCE BINDING differs from the manifest`);
  assert(JSON.stringify(fromMap) === JSON.stringify(fromManifestIds), `${tag}: attachment-map.txt differs from REFERENCE BINDING`);
  // 10 — visibility controls attachment: exactly the visible characters have a CHAR reference; a speaker who is not visible has none and is not named
  const { visibleCharacters, externalSpeakers } = segmentPresence(input, planSeg);
  const attachedChars = fresh.manifest.filter((m) => m.kind === 'character').map((m) => m.characterId ?? m.id);
  assert(JSON.stringify(input.declaredReferences ? [...attachedChars].sort() : attachedChars) === JSON.stringify(input.declaredReferences ? [...visibleCharacters].sort() : visibleCharacters), `${tag}: attached CHAR references ${attachedChars.join(',')} differ from the visible characters ${visibleCharacters.join(',')}`);
  const mapIds = fromMap.map((x) => x.replace(/^\d+\. /, ''));
  for (const id of visibleCharacters) assert(mapIds.includes(fresh.manifest.find((m) => m.kind === 'character' && (m.characterId ?? m.id) === id)?.id) && boundTags.includes(fresh.manifest.find((m) => m.kind === 'character' && (m.characterId ?? m.id) === id)?.tag), `${tag}: visible character ${id} has no CHAR reference binding`);
  for (const a of externalSpeakers) {
    if (!a.id) continue;
    assert(!mapIds.includes(a.id) && !boundTags.includes(tagIn(a.id)) && !visibleCharacters.includes(a.id), `${tag}: ${a.id} is not visible in the segment (external audio) and must have no CHAR reference`);
    assert(!prompt.includes(tagIn(a.id)), `${tag}: ${a.id} is not visible in the segment (external audio) and must not be named in the prompt`);
  }
  // 11 — external audio: no text of any external unit in the prompt; every visible character has its mouth rule; AUDIO matches the segment
  const speechFree = stripDialogue(prompt);
  for (const u of externalUnits(input, planSeg)) {
    assert(!textReachesPrompt(u.text, speechFree), `${tag}: external ${u.cls} ${u.scene}#${u.beat} reached the video prompt`);
    assert(!textReachesPrompt(u.text, line), `${tag}: external ${u.cls} ${u.scene}#${u.beat} reached the exported line`);
  }
  for (const sc of silentCharacters(input, planSeg)) assert((by.CONSTRAINTS ?? '').split('\n').includes(withOutfitTags(silentRule(sc.ref, { speaksElsewhere: sc.speaksElsewhere }), fresh.manifest)), `${tag}: ${sc.id} lacks its mouth constraint`);
  // a visible incidental role has no reference: nothing attached, nothing bound, no tag in the prompt (its dialogue is on screen, never an overlay row)
  for (const id of segmentPresence(input, planSeg).visibleIncidentals) assert(!mapIds.includes(id) && !boundTags.includes(`@${id}`) && !prompt.includes(`@${id}`), `${tag}: visible incidental role ${id} must have no CHAR reference, binding or tag`);
  const multi = onScreenSpeakers(speechUnits(input, planSeg)).length > 1;
  assert(audioLinesFor(input, planSeg).every((l) => (by.AUDIO ?? '').split('\n').includes(l)),`${tag}: AUDIO does not match a segment with${spoken.length ? '' : 'out'} on-screen dialogue`);
  assert(multi === (by.AUDIO ?? '').split('\n').some((l) => l.startsWith('Speakers take turns')), `${tag}: the multi-speaker AUDIO line does not match the number of on-screen speakers`);
  assert(spoken.length > 0 ? (by.AUDIO ?? '').split('\n').some((l) => l.startsWith('Vocal acoustics: ')) : !(by.AUDIO ?? '').includes('Vocal acoustics'), `${tag}: Vocal acoustics must be present exactly when a character speaks on screen`);
  // 12 - dialogue delivery: every spoken line carries a SPECIFIC delivery direction (never a mood word alone)
  if (!isV3(input)) dlg.forEach((d, k) => assert(d.prefix.includes(', ') && deliveryQuality(d.prefix.slice(d.prefix.indexOf(', ') + 2)).state === 'specific', `${tag}: dialogue line ${k + 1} has no specific delivery`));
  else {
    // omni-prompt/3 round trip: the speech act and the audible voice written at the source reach the Final Video Prompt on the dialogue line, word for word
    const spokenPlan = planSeg.cuts.flatMap((cut) => cutDialogue(input, planSeg, cut, scene)); // the plan's cuts carry dialogueIntent / dialogueDelivery
    dlg.forEach((d, k) => {
      const want = withOutfitTags(`- ${spokenPlan[k].ref}, ${deliveryText(spokenPlan[k])}`, fresh.manifest);
      assert(d.prefix === want, `${tag}: dialogue line ${k + 1} does not carry its speech act + voice direction exactly as authored (got "${d.prefix.slice(0, 90)}" / want "${want.slice(0, 90)}")`);
      const vi = d.prefix.indexOf('; voice ');
      assert(vi > 0 && audibleFacets(d.prefix.slice(vi + 8), isV4(input)).length >= 2, `${tag}: dialogue line ${k + 1} has no audible voice direction after its speech act`);
    });
    // the segment intent and every authored face / turn reach the prompt
    assert(!planSeg.intent || (by['SCENE STATE'] ?? '').includes(withOutfitTags(`Dramatic intent: ${planSeg.intent.replace(/\s+/g, ' ').trim().replace(/[.!?…]$/, '')}`, fresh.manifest)), `${tag}: the segment intent is missing from SCENE STATE`);
    const tlText = (by.TIMELINE ?? '').replace(/\s+/g, ' ');
    for (const c of planSeg.cuts) for (const e of c.performance ?? []) for (const kf of ['reaction', 'shift', 'response']) {
      const t = String(e[kf] ?? '').replace(/\s+/g, ' ').trim().replace(/[.;]+$/, '');
      if (t) assert(tlText.includes(withOutfitTags(t, fresh.manifest)), `${tag}: ${e.who} ${kf} "${t.slice(0, 40)}…" did not reach the TIMELINE`);
    }
  }
  // 13 - wardrobe continuity: lock whenever a CHAR reference is attached; a character with a source-supported state is bound to it, everyone else to the full-outfit wording
  const cons = (by.CONSTRAINTS ?? '').split('\n');
  const hasChar = fresh.manifest.some((m) => m.kind === 'character');
  // promptMode lean has no long WARDROBE CONTINUITY LOCK: its two fixed CONSTRAINTS lines (requiredConstraints, checked above) say that every reference's outfit is kept exactly
  if (isLean(input)) assert(!cons.includes(WARDROBE_LOCK_RULE), `${tag}: a lean prompt must not carry the long WARDROBE CONTINUITY LOCK`);
  else assert(hasChar === cons.includes(WARDROBE_LOCK_RULE), `${tag}: the WARDROBE CONTINUITY LOCK must be present exactly when a character reference is attached`);
  if (isLean(input)) {
    assert(!tlLines.includes('Stability: Stable') && !/^Stability: Stable$/m.test(prompt), `${tag}: a lean prompt must not print the constant "Stability: Stable"`);
    assert(!by.VISUAL, `${tag}: a lean prompt has no VISUAL section`);
  }
  const states = wardrobeStates(input, planSeg);
  for (const w of states) assert(cons.includes(wardrobeStateRule(tagIn(w.who), w.state)), `${tag}: wardrobe state of ${w.who} missing from CONSTRAINTS`);
  assert(cons.filter((l) => l.startsWith('Source-supported wardrobe for ')).length === states.length, `${tag}: unexpected source-supported wardrobe lines`);
  // promptMode compact: the REFERENCE BINDING is exactly the grouped canonical text (protocol.bindingLines); full: every character carries its own block
  if (isCompact(input)) assert((by['REFERENCE BINDING'] ?? '') === bindingLines(fresh.manifest, (m) => states.some((w) => w.who === (m.characterId ?? m.id)), bindingModeOf(input)).join('\n'), `${tag}: REFERENCE BINDING differs from the canonical ${isLean(input) ? 'lean' : 'compact'} binding`);
  else for (const m of fresh.manifest.filter((x) => x.kind === 'character')) assert((by['REFERENCE BINDING'] ?? '').includes(`${m.tag}\n${BINDING.character[0]}\n${states.some((w) => w.who === (m.characterId ?? m.id)) ? BINDING_CHARACTER_WARDROBE_STATE : BINDING.character[1]}`), `${tag}: binding of ${m.id} lost its outfit wording`);
  assert((by.CONSTRAINTS ?? '').split('\n').includes(OFFSCREEN_CUE_RULE) === speechUnits(input, planSeg).some((u) => u.kind === 'line' && (u.dest === DEST.EXTERNAL || u.heard === true)), `${tag}: the off-screen voice cue constraint does not match the segment's external voices`);
}
// 6 — order is strictly canonical: scenes never go backwards, beats continue
for (let i = 1; i < N; i += 1) {
  const a = canonical[i - 1]; const b = canonical[i];
  assert(b.allIndex === a.allIndex + 1 && (b.scene === a.scene ? b.beatRange[0] === a.beatRange[1] + 1 : b.beatRange[0] === 1), `canonical order broken between ${a.seedId} and ${b.seedId}`);
}
assert(new Set(decoded).size === decoded.length && new Set(lines).size === lines.length, 'duplicate prompt lines');

// external audio: every speech unit in exactly one destination, exact voice-overlay rows, zero occurrences of external text in any prompt
const srcPath = join(TRIAL, 'source', 'normalized-input.json');
const overlayFails = verifyOverlay({ input, plan, rows: overlayRows(input, plan), prompts: decoded, src: existsSync(srcPath) ? readJson(srcPath) : null });
checks += 1;
failures.push(...overlayFails.map((f) => `voice overlay: ${f}`));

if (failures.length) {
  console.log(`ROUND-TRIP AUDIT FAILED — ${failures.length} of ${checks} assertions\n  ${failures.slice(0, 40).join('\n  ')}`);
  process.exit(1);
}
console.log(`ROUND-TRIP AUDIT PASSED — ${checks} assertions over ${N} physical lines, one prompt per line, scheme ${FLAT_SCHEME} (${FINAL})`);
