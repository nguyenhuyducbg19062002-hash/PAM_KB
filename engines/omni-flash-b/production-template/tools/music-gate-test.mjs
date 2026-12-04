#!/usr/bin/env node
// Tests of the music gate and the music cue sheet (skill scripts/music.mjs, tools/voice-overlay.mjs musicCueRows, tools/parse-source.mjs scene.musicCues,
// tools/xlsx_io.py extraSheets). Deterministic, in memory (one temporary workbook when Python + openpyxl are there); nothing about the render is proved.
//
//   M1 the words: each case of the plan is read in its field (sound / picture), a band ring, a rubber band, a denial, a hum or a chime is not music
//   M2 the gate: off without the pin (gate list and count as before), on with input.musicGate (one more gate), the message tells how to rewrite
//   M3 the script: ♪ cues are all kept with their place and never become beats; action sentences with a music event, a dance or a performance are found
//   M4 the cue sheet: rows placed with the cut skeleton; the workbook keeps its first sheet and adds "Cue nhạc"
//
//   node tools/music-gate-test.mjs

import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const M = await imp('music.mjs');
const { adaptInput } = await imp('adapter.mjs');
const { authorTexts, gateFailures, gateReport } = await imp('gates.mjs');
const { seedPlan } = await imp('planner.mjs');
const { MUSIC_CUE_HEADERS, MUSIC_CUE_SHEET, musicCueCells, musicCueRows } = await import(pathToFileURL(join(TOOLS, 'voice-overlay.mjs')).href);
const { makeCtx, makeSpeakerResolver, parseCharacters, parseScript } = await import(pathToFileURL(join(TOOLS, 'parse-source.mjs')).href);

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };
const caught = (text, field) => M.musicHits(text, field).length > 0;

/* ---------------- M1 the words ---------------- */
// refused in a SOUND field (soundscape / sfx / voiceAcoustics / dialogueDelivery): the clip would have to make music
for (const [field, text] of [
  ['soundscape', 'A hush over a wide lawn, a soft melody from a small speaker, a hand rummaging in a woven basket'], // Wedding E01-73
  ['sfx', 'the first notes of a live melody beginning, the murmur of the guests dying away'], // KB E01-333
  ['sfx', 'muffled music behind the doors, rain on the awning'], // KB E01-01
  ['soundscape', 'The hum of the crowd and a string quartet far off'], // KB E01-10
  ['soundscape', 'The party music cut away, a hush falling over a large crowd'], // KB E01-03: a stop of the music is a cue of the edit, not a clip sound
  ['soundscape', 'music resuming, glasses clinking'],
  ['voiceAcoustics', 'his short answer lands dry and level beneath the melody'], // KB E01-334
  ['sfx', 'the band playing on the stage, guests cheering'],
  ['sfx', 'a jazz band strikes up'],
  ['sfx', 'a piano in the corner of the bar'],
  ['soundscape', 'a song on the radio, plates clattering'],
  ['sfx', 'she hums a tune under her breath'],
  ['sfx', 'the speaker plays and the room settles'],
  ['soundscape', 'dance music thumping through the wall'],
  ['sfx', 'the drums thumping from the stage'],
  ['soundscape', 'a lullaby drifting from the nursery'],
  ['dialogueDelivery', 'half sung, singing the words to the child'],
]) ok(caught(text, field), `M1 sound field ${field} refuses: "${text}"`);
// refused in PICTURE text: music itself or singing is asked for
for (const [field, text] of [
  ['action', '@CHAR-MAYA starts the music and steps back.'],
  ['action', 'A man\'s cry rings out from deep inside the hall, carrying over the music.'], // KB E01-02
  ['performance.shift', 'fake gravity gives way to genuine anticipation when the music starts'], // KB E01-333
  ['performance.stimulus', 'the music behind him and then the sight of her at the head of the aisle'], // KB E01-334
  ['action', '@CHAR-TESSA sings to the room, glass raised.'],
  ['action', 'the couple sway to the beat on the cleared floor'],
  ['endHold', 'the guests listening to a song from the speaker'],
]) ok(caught(text, field), `M1 picture field ${field} refuses: "${text}"`);
// NOT music: the picture of a band, a dance or a hand pressing play; rings, rubber bands, denials, pitched ambience (H6 stays out of the gate)
for (const [field, text] of [
  ['action', 'The band plays on the stage while the guests turn toward it.'],
  ['action', '@CHAR-MAYA presses play on the speaker and steps back.'],
  ['action', '@CHAR-MAYA switches on a small speaker.'], // Wedding E01-72
  ['action', '@CHAR-HANNAH and @CHAR-SAM dance on the cleared floor, laughing, under the paper lanterns.'], // Wedding E01-244
  ['action', 'they sway in an unhurried rhythm, about one step a second'], // the rhythm wording the rule recommends
  ['performance.reaction', 'her eyes stay hard on the band as she works it off her finger'], // Wedding E01-242: a ring
  ['sfx', 'a hush, a strap creaking and the faint click of a band turning'], // Wedding E01-241: a ring, in a sound field
  ['soundscape', 'A hushed hall gone quiet, a phone holder tapping on its strap, the soft click of a band turning on a finger'],
  ['composition', 'her hand on the table, the wedding band catching the light'],
  ['blocking', '@CHAR-HARPER holding her father\'s recipe cards bound in a rubber band'], // Dishwasher E01-150
  ['sfx', 'a rubber band snapping against cardboard'],
  ['composition', 'a band of light across the floor, a headband on the chair, the waistband of an apron'],
  ['composition', 'sheet music open on a music stand beside the piano'], // physical objects in picture text
  ['action', '@CHAR-TESSA lifts a tray of champagne flutes.'],
  ['action', '@CHAR-BLAIR keeps her phone raised to her face and sings out her order, her veil whipping across the frame.'], // Wedding E01-228: "sings out" = calls out
  ['voiceAcoustics', 'Two voices raised over a roaring wind, one tight and clipped, one bright and sing-song.'],
  ['dialogueDelivery', 'mocking sing-song, stress on ‘song’'], // a stressed word of the line is not the delivery
  ['voiceAcoustics', 'Voices carry in the large formal room with a natural reverb off the high walls, no music'], // ruined: a denial
  ['soundscape', 'The warm din of a crowded bar, glasses clinking, a jazz-less hum of a busy room'], // Heard Chef E01-154
  ['soundscape', 'natural ambience with NO music of any kind (no background music, score, song, singing or instruments)'], // a denied list
  ['soundscape', 'String lights humming, a folding chair creaking'],
  ['sfx', 'a message chime and a lamp humming'],
  ['soundscape', 'Heavy rain drumming on the awning, muffled cheers and a clink of glasses'],
  ['performance.response', 'her fingers drum once on the steel'],
  ['sfx', 'a radio crackling once, the tramp of many steps'],
  ['dialogueDelivery', 'one beat of hesitation before speaking'],
  ['soundscape', 'the clipped rhythm of footsteps further along the pavement'],
  ['sfx', 'phones dropping into a basket and a small speaker clicking on'], // Wedding E01-72: the button click is not music
  ['soundscape', 'birdsong and a light breeze at the lake shore'],
  ['performance.reaction', 'a broad grin, his eyes dance with excitement'],
  ['performance.shift', 'waiting turns into the offering of the final instrument'], // KB E01-290
  ['lighting', 'warm gold paper lanterns over the dance floor'],
  ['sfx', 'waves of laughter and the beep of a phone starting to record'], // selftest EP01-S1
  ['performance.stimulus', 'a dishwasher worth putting on the record'], // Heard Chef E01-54
]) ok(!caught(text, field), `M1 not music (${field}): "${text}"`);
ok(caught('she puts on a record and the needle drops', 'sfx'), 'M1 a record put on in the sound text is music');
// a denial of something else does not cover music; a short clause after a music denial does
ok(caught('no dialogue, a soft melody', 'soundscape'), 'M1 "no dialogue, a soft melody": the denial is about dialogue, the melody is still asked for');
ok(!caught('no music, song or singing', 'soundscape'), 'M1 "no music, song or singing": the whole list is denied');

/* ---------------- M2 the gate ---------------- */
const characters = [
  { id: 'CHAR-RIA', name: 'Ria Vale', aliases: ['Ria'], reference: 'refs/CHAR-RIA.png' },
  { id: 'CHAR-LEO', name: 'Leo Marsh', aliases: ['Leo'], reference: 'refs/CHAR-LEO.png' },
];
const LINE_A = 'You signed it. Who benefits from that signature?';
const LINE_B = 'I signed nothing.';
const build = () => adaptInput({
  script: { title: 'music fixture', scenes: [{ id: 'S-HEARING', location: 'LOC-ROOM', time: 'DAY', beats: [{ speaker: 'CHAR-LEO', line: LINE_A }, { speaker: 'CHAR-RIA', line: LINE_B }] }] },
  characters, locations: [{ id: 'LOC-ROOM', name: 'room', reference: 'refs/LOC-ROOM.png' }], props: [], promptBuilder: 'omni-prompt/4',
});
function author(plan) {
  const seg = plan.segments[0];
  seg.blocking = 'In @LOC-ROOM, @CHAR-LEO stands at the table facing @CHAR-RIA, who sits across from him';
  seg.startState = 'The room waits after the evidence on the wall screen';
  seg.endState = '@CHAR-RIA seated with her frown held on @CHAR-LEO';
  seg.soundscape = 'Faint air-conditioning hum';
  seg.music = '';
  seg.voiceAcoustics = 'A dry boardroom acoustic: raised voices stay clear and punchy at table distance.';
  seg.intent = '@CHAR-LEO is using the signature to humiliate her in front of the room';
  const C = [
    { dialogueIntent: { 1: 'taunts her about the signature, then presses her to name who benefits' }, dialogueDelivery: { 1: 'scornful and smug, fast and flowing, hard hit on ‘signed’; then louder and commanding on ‘Who’' },
      action: '@CHAR-LEO presses across the table with his eyes on @CHAR-RIA, a smug half-smile as he waits for the room to side with him.',
      performance: [{ who: 'CHAR-LEO', stimulus: 'her silence', reaction: 'his eyes narrow in a smug, contemptuous half-smile', shift: 'mock patience turns into a public taunt', response: 'he looks along the table to make the room share it' }, { who: 'CHAR-RIA', stimulus: 'the accusation', reaction: 'she looks up bewildered, brows drawn together, eyes on him', shift: 'shock turns into confusion', response: 'she grips the edge of the table' }] },
    { dialogueIntent: { 2: 'stammers a confused denial' }, dialogueDelivery: { 2: 'confused and defensive, one beat of hesitation before speaking, low and flat, pitch rising on ‘nothing’' },
      action: '@CHAR-RIA answers after a beat with a bewildered frown, eyes on @CHAR-LEO.',
      performance: [{ who: 'CHAR-RIA', stimulus: 'the accusation hanging in the room', reaction: 'she answers with a puzzled frown, eyes on him', shift: 'confusion turns into worry', response: 'she does not look away' }] },
  ];
  seg.cuts.forEach((cut, i) => {
    Object.assign(cut, { size: 'medium', camera: 'static', stability: 'stable', lens: '50mm', cameraPosition: 'across the table at eye level', composition: 'the two faces across the table', eyeline: 'each looks at the other', focus: 'faces sharp' });
    cut.characters = i === 0 ? ['CHAR-LEO', 'CHAR-RIA'] : ['CHAR-RIA'];
    Object.assign(cut, C[i]);
  });
  return plan;
}
const input = build();
const plan = author(seedPlan(input));
const pinned = { ...structuredClone(input), musicGate: 1 };
const gatesOf = (p, inp) => gateReport(p, inp, { constraints: [] });
const base = gatesOf(plan, input);
ok(!M.musicGateOn(input) && M.musicGateOn(pinned) && !M.musicGateOn({ musicGate: 0 }), 'M2 the pin: on only with musicGate >= 1');
ok(base.length === 25 && !base.some((g) => g.id === 'no-music-in-clip'), `M2 without the pin the gate list is as before (25 gates, no music gate): ${base.length}`);
ok(gateFailures(base).length === 0, `M2 the fixture passes every gate: ${gateFailures(base).map((g) => `${g.id}: ${g.detail}`).join(' | ')}`);
const withPin = gatesOf(plan, pinned);
ok(withPin.length === 26 && withPin.at(-1).id === 'no-music-in-clip' && withPin.at(-1).ok, 'M2 with the pin: one more gate, last in the list, passed by a plan without music');
ok(JSON.stringify(withPin.slice(0, 25).map((g) => [g.id, g.ok])) === JSON.stringify(base.map((g) => [g.id, g.ok])), 'M2 the pin changes no other gate');
const melody = structuredClone(plan);
melody.segments[0].soundscape = 'Faint air-conditioning hum, a soft melody from a small speaker';
melody.segments[0].cuts[1].sfx = 'the faint click of a band turning on her finger';
const g = gatesOf(melody, pinned).find((x) => x.id === 'no-music-in-clip');
ok(g && !g.ok && /E01-01 soundscape: "a soft melody from a small speaker" asks the clip for music/.test(g.detail), `M2 a melody in the soundscape is refused with its field and words: ${g?.detail.slice(0, 160)}`);
ok(g && !/#2 sfx/.test(g.detail), 'M2 the band on her finger in the same segment is not refused');
ok(g && /HOW TO REWRITE/.test(g.detail) && /a band becomes the crowd, glasses, footsteps/.test(g.detail) && /unhurried rhythm, about one step a second/.test(g.detail) && /Cue nhạc/.test(g.detail), 'M2 the message tells the author how to rewrite (v6 rule, rhythm in words that are not music, the cue sheet)');
ok(!gatesOf(melody, input).some((x) => x.id === 'no-music-in-clip') && gatesOf(melody, input).length === 25, 'M2 the same plan without the pin is gated as before (no music gate)');
const picked = structuredClone(plan);
picked.segments[0].cuts[0].action = '@CHAR-LEO presses play on the speaker, then presses across the table with his eyes on @CHAR-RIA, a smug half-smile as he waits for the room to side with him.';
ok(gatesOf(picked, pinned).find((x) => x.id === 'no-music-in-clip')?.ok, 'M2 a hand pressing play is a picture: passed');
ok(M.musicIssues(authorTexts({ id: 'X', music: 'a waltz', cuts: [] })).length === 0, 'M2 the music field is left to protocol-clean (no double report)');

/* ---------------- M3 the script ---------------- */
const ev = (s) => M.scriptMusicEvents(s);
ok(ev('A server takes the drone controller from a stunned operator. Maya starts the music. Kyle looks at Mason.').map((e) => `${e.kind}:${e.sentence}`).join('|') === 'music:Maya starts the music.', 'M3 Wedding: "Maya starts the music." is the one music sentence of the beat');
ok(ev('Music begins to play.')[0]?.kind === 'music' && ev('Champagne, music.')[0]?.kind === 'music' && ev('The sound of music and guests chatting drifts out from inside.')[0]?.kind === 'music', 'M3 KB / Wedding music events are found');
ok(ev('The jar\'s ribbons rise. Wrong. Like a song with the bridge cut out.').length === 0, 'M3 a simile ("like a song") is not a music event (Dishwasher)');
const dance = ev('Hannah and Sam dance on the cleared floor under paper lanterns.')[0];
ok(dance?.kind === 'dance' && !dance.beatSync, 'M3 a dance is a row, not tied to the beat when the script does not ask');
ok(ev('They dance on the beat, in step with the music.')[0]?.beatSync === true, 'M3 a dance the script ties to the beat is marked');
ok(ev('She crosses the dance floor.').length === 0 && ev('Then at the dancers.').length === 0 && ev('Her eyes dance.').length === 0, 'M3 a dance floor, a look at the dancers, dancing eyes are not dance events');
const perf = ev('The band plays a slow waltz at 90 BPM.')[0];
ok(perf?.kind === 'perform' && perf.tempo !== '', 'M3 a band playing is a performance row with the tempo the script gives');
ok(M.tempoOf('Music cue: a slow piano, one note held.') === 'slow piano' && M.tempoOf('Music cue: a single cold string note.') === '' && M.tempoOf('Music cue: a low pulse.') === '', 'M3 tempo words only (slow, fast, BPM), never colour or register');

const cast = parseCharacters('## ANA VALE — 30\nCook.\n\nId: CHAR-ANA\n\n## BEN STONE — 40\nChef.\n\nId: CHAR-BEN\n');
const resolver = makeSpeakerResolver(cast);
const SCRIPT = '# EP01 — Test\n\nINT. KITCHEN — NIGHT\n\n♪ Music cue: a low pulse.\n\nAna wipes the pass.\n\n**BEN:** Say heard.\n\n♪ Music cue: a slow piano, one note held.\n\n**ANA:** Heard.\n\nBen walks out.\n\n♪ Music cue: the pulse stops.\n';
const parsed = parseScript(SCRIPT, resolver, makeCtx('s.md'));
const sc = parsed.scenes[0];
ok(sc.beats.length === 4 && sc.beats.every((b) => !/♪|Music cue/.test(b.text)), 'M3 ♪ cues never become beats (4 beats)');
ok(JSON.stringify(sc.musicCues?.map((c) => [c.afterBeat, c.text])) === JSON.stringify([[0, 'Music cue: a low pulse.'], [2, 'Music cue: a slow piano, one note held.'], [4, 'Music cue: the pulse stops.']]), `M3 every cue is kept in order with its place: ${JSON.stringify(sc.musicCues)}`);
ok(sc.music === 'Music cue: the pulse stops.', 'M3 scene.music keeps the last cue, as before');
const plain = parseScript(SCRIPT.replace(/♪[^\n]*\n\n?/g, ''), resolver, makeCtx('s.md')).scenes[0];
ok(JSON.stringify(plain.beats.map((b) => [b.n, b.kind, b.text])) === JSON.stringify(sc.beats.map((b) => [b.n, b.kind, b.text])) && plain.musicCues === undefined, 'M3 the beats are the same with and without the cues (the skeleton does not change); a scene without a cue has no musicCues key');

/* ---------------- M4 the cue sheet ---------------- */
const cueInput = adaptInput({
  script: { title: 'cue fixture', scenes: [{ id: 'EP01-S1', location: 'LOC-ROOM', time: 'NIGHT', beats: [{ action: 'Ana wipes the pass.' }, { speaker: 'CHAR-BEN', line: 'Say heard.' }, { speaker: 'CHAR-ANA', line: 'Heard.' }, { action: 'Ben walks out. Maya starts the music.' }] }] },
  characters: [{ id: 'CHAR-ANA', name: 'Ana Vale', reference: 'a.png' }, { id: 'CHAR-BEN', name: 'Ben Stone', reference: 'b.png' }],
  locations: [{ id: 'LOC-ROOM', name: 'kitchen', reference: 'k.png' }], props: [], promptBuilder: 'omni-prompt/4',
});
const cuePlan = seedPlan(cueInput);
const src = { scenes: [{ key: 'EP01-S1', musicCues: sc.musicCues }] };
const rows = musicCueRows(cueInput, cuePlan, src);
const segOf = (n) => cuePlan.segments.find((s) => s.cuts.some((c) => c.beats[0] <= n && n <= c.beats[1]))?.id;
ok(rows.length === 4, `M4 three ♪ cues and one music sentence give four rows: ${rows.length}`);
ok(rows[0].segmentId === segOf(1) && /trước beat 1/.test(rows[0].place) && /khoảng 0\.0 s/.test(rows[0].time), `M4 a cue before the first beat sits at 0 s of the first segment: ${JSON.stringify(rows[0])}`);
ok(rows.some((r) => r.event === 'Maya starts the music.' && r.source === 'câu hành động có nhạc' && r.segmentId === segOf(4) && /^khoảng \d+\.\d–\d+\.\d s \(trong cut \d\)$/.test(r.time)), 'M4 the music sentence of beat 4 gets its segment and the span of its cut');
const last = rows.find((r) => r.event === 'Music cue: the pulse stops.');
ok(last && /cuối cảnh/.test(last.place) && /cuối nội dung/.test(last.time) && last.segmentId === segOf(4), 'M4 a cue after the last beat sits at the end of the content of the last segment');
ok(rows.find((r) => /slow piano/.test(r.event))?.tempo === 'slow piano', 'M4 the tempo the script gives is copied');
ok(musicCueCells(rows).every((r) => r.length === MUSIC_CUE_HEADERS.length) && MUSIC_CUE_HEADERS.some((h) => /phải đối chiếu clip thật/.test(h)) && MUSIC_CUE_HEADERS.includes('Phụ thuộc từng phách'), 'M4 one cell per header; the time column says it must be checked against the real clip');

// the workbook: the first sheet is untouched and a second sheet is added (only when Python + openpyxl are present)
const PY = process.env.PYTHON || 'python';
const probe = spawnSync(PY, ['-c', 'import openpyxl'], { encoding: 'utf8' });
if (probe.status === 0) {
  const dir = mkdtempSync(join(tmpdir(), 'music-cue-'));
  try {
    const first = { sheet: 'voice-overlay', headers: ['ID segment', 'Nội dung thoại tạo ngoài'], widths: [14, 120], textColumns: [1, 2], wrapColumns: [2], rows: [['E01-01', '[sad, softly] I had no family.']] };
    const run = (spec, out) => { writeFileSync(join(dir, 'spec.json'), JSON.stringify(spec)); return spawnSync(PY, [join(TOOLS, 'xlsx_io.py'), 'write', join(dir, 'spec.json'), join(dir, out)], { encoding: 'utf8' }).status; };
    const read = (f) => JSON.parse(spawnSync(PY, [join(TOOLS, 'xlsx_io.py'), 'read', join(dir, f)], { encoding: 'utf8', maxBuffer: 1 << 26 }).stdout);
    run(first, 'one.xlsx');
    run({ ...first, extraSheets: [{ sheet: MUSIC_CUE_SHEET, headers: MUSIC_CUE_HEADERS, widths: [14, 26, 70, 26, 34, 22, 40], textColumns: [1, 2, 3, 4, 5, 6, 7], wrapColumns: [3, 4, 5, 7], rows: musicCueCells(rows) }] }, 'two.xlsx');
    const one = read('one.xlsx');
    const two = read('two.xlsx');
    const view = (b) => JSON.stringify([b.title, b.rows, b.maxRow, b.maxCol, b.freeze, b.autoFilter, b.merged, b.widths]);
    ok(view(one) === view(two) && two.title === 'voice-overlay', 'M4 the first sheet reads back exactly the same with or without the cue sheet');
    ok(JSON.stringify(one.sheets) === '["voice-overlay"]' && one.extra.length === 0 && JSON.stringify(two.sheets) === JSON.stringify(['voice-overlay', MUSIC_CUE_SHEET]), 'M4 sheet names: one sheet before, the cue sheet second');
    ok(two.extra[0].rows.length === rows.length + 1 && two.extra[0].rows.slice(1).every((r, i) => r.every((c, k) => (c.v ?? '') === (musicCueCells(rows)[i][k] ?? ''))), 'M4 the cue sheet holds the rows cell for cell');
  } finally { rmSync(dir, { recursive: true, force: true }); }
} else console.log(`  (skipped the workbook checks: ${PY} with openpyxl is not available; set PYTHON)`);

console.log(failures.length ? `music gate: ${failures.length} of ${checks} FAILED\n  ${failures.join('\n  ')}` : `music gate: ${checks} passed`);
process.exit(failures.length ? 1 : 0);
