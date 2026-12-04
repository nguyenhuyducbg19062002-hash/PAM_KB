// Frame progression test (tools/frame-progression.mjs, pin source/frame-progression.json). In memory, writes nothing.
//   FP-1 design.closest / design.details: form, required under the pin only, never on a scene without people
//   FP-2 the table of sizes beside intensity, and the warnings (closest played wider than asked, a detail never close); nothing refused
//   FP-3 the author sheet and the brief show it; the template pins it
// Run: node tools/frame-progression-test.mjs
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const FP = await import(pathToFileURL(join(TOOLS, 'frame-progression.mjs')).href);
const SS = await import(pathToFileURL(join(TOOLS, 'scene-staging.mjs')).href);
let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

const scene = { id: 'S1', location: 'LOC-R', characters: ['CHAR-A', 'CHAR-B'], beats: Array.from({ length: 15 }, () => ({ text: 'x' })) };
const empty = { id: 'S2', location: 'LOC-R', characters: [], beats: [{ text: 'a street' }] };
const design = { audience: 'a', reveal: 'r', space: 's', camera: 'c', light: 'l' };

// FP-1
ok(!SS.designErrors({ ...design, closest: { beat: 13, size: 'close', why: 'her question turns the accusation back on him' } }, scene).length, 'FP-1 a closest with a beat, a size and a why is valid');
const bad = SS.designErrors({ ...design, closest: { beat: 99, size: 'tight', why: 'peak', how: 'x' }, details: [{ beat: 0, what: '', why: 'x' }, 'keys'] }, scene);
ok(bad.some((m) => /closest "beat" must be a beat of the scene/.test(m)) && bad.some((m) => /closest "size" must be one of extreme-wide, wide, medium, close, extreme-close/.test(m)) && bad.some((m) => /closest "why" is required/.test(m)) && bad.some((m) => /closest has an unknown field "how"/.test(m)), `FP-1 a bad beat, size, why or field is refused (${bad.join(' | ')})`);
ok(bad.some((m) => /details\[1\] "beat" must be/.test(m)) && bad.some((m) => /details\[1\] "what" is required/.test(m)) && bad.some((m) => /details\[2\] must be \{ beat, what, why \}/.test(m)), 'FP-1 a detail needs a beat of the scene, a what and a why');
ok(!SS.designErrors({ ...design, closest: { beat: 2, size: 'wide', why: 'the scene keeps its distance because the crowd is the subject' } }, scene).length, 'FP-1 a scene that keeps its distance on purpose (closest wide, with its why) is valid: no quota');
const entries = [{ scene: 'S1', beat: 1, design: { ...design, turns: [], setups: [{ id: 'A' }], strategy: 's', end: 'e' } }, { scene: 'S2', beat: 1, design: { ...design, turns: [], setups: [{ id: 'A' }], strategy: 's', end: 'e' } }];
const on = SS.sceneDirectionMissing({ scenes: [scene, empty], sceneDirection: { on: 1 }, frameProgression: 1, spatialModel: 1 }, entries);
ok(on.length === 1 && on[0].scene === 'S1' && on[0].missing.includes('closest'), `FP-1 under the pin a scene with people owes closest; a scene with nobody owes nothing (${JSON.stringify(on)})`);
ok(!SS.sceneDirectionMissing({ scenes: [scene], sceneDirection: { on: 1 }, spatialModel: 1 }, entries).some((r) => r.missing.includes('closest')), 'FP-1 without the pin nothing new is asked (films without the file build as before)');

// FP-2
const cut = (beats, size, levels = [], extra = {}) => ({ beats, size, performance: levels.map((l, i) => ({ who: `CHAR-${i ? 'B' : 'A'}`, level: l })), ...extra });
const plan = { segments: [
  { id: 'E01-01', scene: 'S1', cuts: [cut([1, 1], 'wide', [4]), cut([2, 3], 'medium', [5, 6])] },
  { id: 'E01-02', scene: 'S1', cuts: [cut([11, 11], 'medium', [6]), cut([12, 13], 'medium', [8]), cut([14, 14], 'medium', [6, 8], { performance: [{ who: 'CHAR-B', level: 6 }, { who: 'CHAR-A', level: 9, partial: true }] })] },
] };
const d1 = { closest: { beat: 13, size: 'close', why: 'her question turns the accusation back on him' }, details: [{ beat: 7, what: 'the mug set down beside the keys', why: 'the care that holds her anger in' }] };
const fp = FP.frameProgression(plan, () => d1);
const s1 = fp.scenes[0];
ok(s1.warnings.some((w) => /comes closest at beat 13 \(close-up: her question turns the accusation back on him\), but the cuts that play it are E01-02#2 medium/.test(w)), `FP-2 the closest beat played at medium warns (${s1.warnings.join(' | ')})`);
ok(s1.warnings.some((w) => /to see the mug set down beside the keys close at beat 7 .* but the cuts that play it are none/.test(w)), 'FP-2 a detail no cut plays close warns');
ok(FP.progressionLine(s1.rows[1]) === 'E01-02: b11 medium 6 · b12-13 medium 8 · b14 medium 6', `FP-2 each cut reads beats, size, intensity; a person seen in part does not count (${FP.progressionLine(s1.rows[1])})`);
ok(s1.peak.level === 8 && s1.peak.cuts.join() === 'E01-02#2 medium', 'FP-2 the highest intensity of the scene and where it is played are reported');
const better = { segments: [{ id: 'E01-02', scene: 'S1', cuts: [cut([11, 11], 'medium', [6]), cut([12, 13], 'medium', [8], { split: true }), cut([12, 13], 'close', [8], { continues: true, split: true }), cut([7, 7], 'extreme-close')] }] };
ok(!FP.frameProgression(better, () => d1).scenes[0].warnings.length, 'FP-2 a split part played close at the closest beat, and an insert of the detail, silence the warnings');
ok(!FP.frameProgression(plan, () => ({ closest: { beat: 13, size: 'medium', why: 'kept at medium on purpose because the table between them is the subject' } })).scenes[0].warnings.length, 'FP-2 a design that keeps the closest beat at medium gets no warning');
ok(!FP.frameProgression(plan, () => null).scenes[0].warnings.length, 'FP-2 a scene with no design gets the table and no warning');
ok(/## S1/.test(FP.frameProgressionMarkdown(fp)) && /WARNING: S1: the design comes closest/.test(FP.frameProgressionMarkdown(fp)) && /E01-01: b1 wide 4 · b2-3 medium 6/.test(FP.frameProgressionMarkdown(fp)), 'FP-2 the report has the table and the warnings');

// FP-3
ok(SS.describeDesign({ ...design, ...d1 }).some((l) => l === '  closest: beat 13, close: her question turns the accusation back on him') && SS.describeDesign({ ...design, ...d1 }).some((l) => /detail at beat 7: the mug set down beside the keys/.test(l)), 'FP-3 the author sheet shows closest and the details');
ok(/How close the camera comes/.test(FP.FRAME_BRIEF) && /counts nothing and refuses nothing/.test(FP.FRAME_BRIEF), 'FP-3 the brief tells the authors, and says nothing is counted or refused');
const pin = join(TOOLS, '..', 'source', 'frame-progression.json');
if (existsSync(pin)) ok(Number(JSON.parse(readFileSync(pin, 'utf8')).frameProgression) === 1, 'FP-3 the pin says frameProgression 1');

console.log(failures.length ? `FRAME PROGRESSION TEST FAILED (${failures.length}/${checks})\n  ${failures.join('\n  ')}` : `FRAME PROGRESSION TEST PASSED — ${checks} assertions`);
process.exitCode = failures.length ? 1 : 0;
