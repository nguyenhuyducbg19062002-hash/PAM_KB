#!/usr/bin/env node
// Spatial model + reference sheets v2 test (tools/space.mjs, tools/reference-sheets.mjs, asset-sheets.mjs v2, scene-staging.mjs under the pin). In memory, writes nothing.
//   A  LOC: an interior with many objects (a living room) and a public space (a hospital ward, local axes): the space plan (with its size in metres)
//      validates, the four panels are computed from it (reverse = a camera at the other end, never a mirror), the layout and landmarks are derived from it
//   B  CHAR: an everyday person and a wealthy, groomed person: one 16:9 sheet (full body, face close-up, 2-4 insets of what the full body shows)
//   C  data through the chain: A sits on the sofa, B stands opposite across the table, A gets up and walks round the table to the door while the camera
//      changes angle: staging → set-ups (position and background generated) → the engine's resolveSetups → the checks of every cut
//   D  no step may redesign the space, and words cannot contradict the geometry
//   E  camera and people together (second pass of the model, BAO-CAO-2.md):
//      E1 two people side by side, A left of B (order even when both are near the centre)   E2 the camera from in front and from behind the pair
//      E3 over A's left shoulder toward B                                                   E4 over B's right shoulder toward A
//      E5 people walk, swap places and turn                                                  E6 a camera that moves round the two of them
//      E7 a fast dialogue cut across several angles                                          E8 a square room and a long narrow corridor
//      E9 a person partly hidden in a valid composition
//   F  doors: open / shut as data (space default, staging by beat), named by every camera that sees them (side of the frame, how far back, state)
//
//   node tools/space-test.mjs

import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const S = await import(pathToFileURL(join(TOOLS, 'space.mjs')).href);
const R = await import(pathToFileURL(join(TOOLS, 'reference-sheets.mjs')).href);
const A = await import(pathToFileURL(join(TOOLS, 'asset-sheets.mjs')).href);
const ST = await import(pathToFileURL(join(TOOLS, 'scene-staging.mjs')).href);
const { resolveSetups } = await import(pathToFileURL(join(SKILL, 'scenedirection.mjs')).href);
const { otsIdentityIssues } = await import(pathToFileURL(join(SKILL, 'gates.mjs')).href);

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };
const clone = (o) => JSON.parse(JSON.stringify(o));

/* ------------------------------------------------------------------ A: locations ------------------------------------------------------------------ */

const LIVING = {
  id: 'LOC-FLAT-LIVING-ROOM', name: 'the flat living room', intExt: 'INT', finish: 'B', inferred: [],
  facts: [{ scene: 'EP01-S1', quote: 'x' }],
  core: 'The living room of a family flat in an older apartment block: oak floorboards worn pale along the walkways, a deep fabric sofa softened by years of use, a low oak coffee table ringed by mugs, bookshelves crowded with paperbacks and photo frames, a television, a reading lamp and an old armchair.',
  light: 'late afternoon',
  space: {
    orientation: 'compass',
    size: { width: 5, depth: 5 },
    shape: 'a nearly square room with a low ceiling',
    sides: { north: 'bookshelves around the television', east: 'tall windows over the garden', south: 'the hall door and a coat stand', west: 'a plain wall of framed family photos' },
    openings: [
      { id: 'HALL-DOOR', kind: 'door', what: 'the door to the hall', side: 'south', along: 'middle', leadsTo: 'the hall' },
      { id: 'WINDOWS', kind: 'window', what: 'the tall garden windows', side: 'east' },
    ],
    objects: [
      { id: 'SOFA', what: 'the deep grey sofa', at: 'W', against: 'west', faces: 'east', size: [0.9, 2.2], height: 0.8, fixed: true, blocks: true, basis: 'script' },
      { id: 'COFFEE-TABLE', what: 'the low oak coffee table', at: 'C', size: [0.6, 1.2], height: 0.45, fixed: false, blocks: true, basis: 'script' },
      { id: 'TV', what: 'the television on the bookshelves', at: 'N', against: 'north', size: [1.6, 0.4], fixed: true, blocks: true },
      { id: 'ARMCHAIR', what: 'the old armchair', at: 'NE', faces: 'south-west', fixed: false, blocks: true },
      { id: 'LAMP', what: 'the reading lamp', at: 'SW', size: [0.4, 0.4], height: 1.6, fixed: true, blocks: true },
    ],
    zones: [
      { id: 'SOFA-AREA', what: 'the floor between the sofa and the table', at: 'W', use: 'sit and talk' },
      { id: 'TABLE-FLOOR', what: 'the open floor beyond the coffee table', at: 'E', use: 'stand facing the sofa' },
    ],
    lights: [
      { kind: 'key', source: 'the tall garden windows', from: 'east', quality: 'low warm afternoon sun, long shadows of the table legs across the floor' },
      { kind: 'practical', source: 'the reading lamp', from: 'LAMP', quality: 'a small warm pool by the sofa' },
    ],
    views: { establishing: { at: 'HALL-DOOR', looks: 'north' }, zone: 'SOFA-AREA' },
  },
};
const WARD = {
  id: 'LOC-HOSPITAL-WARD', name: 'the hospital ward', intExt: 'INT', finish: 'B', inferred: [], facts: [{ scene: 'EP01-S2', quote: 'y' }],
  core: 'A four-bed general ward of a busy public hospital: washable vinyl floor scuffed by trolley wheels, curtain rails with pale blue curtains, bedside lockers with water jugs and get-well cards, a wall-mounted hand-gel dispenser and oxygen points above each bed.',
  light: 'day shift',
  space: {
    orientation: 'local', north: "toward the nurses' station",
    size: { width: 7, depth: 9 },
    shape: 'a rectangular ward, two beds on each long side',
    sides: { north: "the glass partition onto the nurses' station", east: 'two beds under curtain rails', south: 'a row of windows over the car park', west: 'two beds under curtain rails' },
    openings: [
      { id: 'WARD-DOOR', kind: 'door', what: 'the swing door to the corridor', side: 'north', along: 'west', leadsTo: 'the corridor' },
      { id: 'WINDOWS', kind: 'window', what: 'the row of ward windows', side: 'south' },
    ],
    objects: [
      { id: 'BED-1', what: 'the first bed', at: 'NW', against: 'west', faces: 'east', size: [2.1, 1.0], fixed: true, blocks: true },
      { id: 'BED-2', what: 'the second bed', at: 'SW', against: 'west', faces: 'east', size: [2.1, 1.0], fixed: true, blocks: true },
      { id: 'BED-3', what: 'the third bed', at: 'NE', against: 'east', faces: 'west', size: [2.1, 1.0], fixed: true, blocks: true },
      { id: 'BED-4', what: 'the fourth bed, by the window', at: 'SE', against: 'east', faces: 'west', size: [2.1, 1.0], fixed: true, blocks: true },
      { id: 'OBS-TROLLEY', what: 'the observation trolley', at: 'C', size: [0.5, 0.5], height: 1.4, fixed: false, blocks: true },
    ],
    zones: [{ id: 'AISLE', what: 'the aisle between the beds', at: 'C', use: 'staff walk and stop at beds' }],
    lights: [{ kind: 'key', source: 'the ward windows', from: 'south', quality: 'flat grey daylight, brighter by the window beds' }, { kind: 'fill', source: 'the ceiling panels', from: 'above', quality: 'cool even hospital light' }],
    views: { establishing: { at: 'WARD-DOOR', looks: 'south' }, zone: 'AISLE' },
  },
};

ok(S.spaceProblems(LIVING).length === 0, `A-1 the living room plan validates (${S.spaceProblems(LIVING).join(' | ')})`);
ok(S.spaceProblems(WARD).length === 0, `A-1 the hospital ward plan (local axes) validates (${S.spaceProblems(WARD).join(' | ')})`);
const noSize = clone(LIVING); delete noSize.space.size;
ok(S.spaceProblems(noSize).some((m) => /size is required/.test(m)), 'A-1 a space without its size in metres is refused');
const sizeInShape = clone(LIVING); sizeInShape.space.shape = 'a square room about five metres by five';
ok(S.spaceProblems(sizeInShape).some((m) => /shape gives a size/.test(m)), 'A-1 a size written in the shape (a second source) is refused');
const livingPrompt = A.locationPrompt(LIVING, { sheets: 2, spatial: true }).text;
const wardPrompt = A.locationPrompt(WARD, { sheets: 2, spatial: true }).text;
ok(/SPACE PLAN \(one single fixed space/.test(livingPrompt) && /about 5 metres from west to east and 5 metres from south to north/.test(livingPrompt) && /BOUNDARIES: north side: bookshelves around the television; east side: tall windows over the garden/.test(livingPrompt), 'A-2 the LOC prompt states the space (shape, size from the data, the four boundaries) before any camera');
ok(/the deep grey sofa \(against the west wall, in the west side, facing east\)/.test(livingPrompt) && /the low oak coffee table \(in the middle, movable\)/.test(livingPrompt), 'A-2 every object has its one place, its facing, and whether it is movable');
ok(/LIGHT: key light from the tall garden windows, coming from the east/.test(livingPrompt) && /falling off with distance/.test(livingPrompt), 'A-2 light has a source, a direction and a falloff');
const panel = (text, label) => text.split('\n').find((l) => l.includes(`— ${label}:`)) ?? '';
const est = panel(livingPrompt, 'ESTABLISHING');
const rev = panel(livingPrompt, 'REVERSE');
const side = panel(livingPrompt, 'SIDE 90');
ok(/stands at the south end, at eye level, looking north/.test(est) && /the deep grey sofa \(left/.test(est) && /the old armchair \(right/.test(est), `A-3 establishing: from the hall door looking north, the sofa (west) is on the left, the armchair (north-east) on the right (${est})`);
ok(/stands at the north end, at eye level, looking south/.test(rev) && /the deep grey sofa \(right/.test(rev) && /the door to the hall \(centre/.test(rev) && !/the television/.test(rev), `A-3 reverse: a camera at the far end looking back; the sofa moves to the right, the door is ahead, the television is behind the camera (${rev})`);
ok(/never a mirrored copy/.test(rev) && /Never mirror or flip a panel/.test(livingPrompt) && /Never move, add or remove an object/.test(livingPrompt) && /no panel has to show everything/.test(livingPrompt), 'A-3 the rules of the four views: no mirror, no moved object, a panel need not show everything');
ok(/looking west/.test(side) && /the deep grey sofa \(centre/.test(side) && !/garden windows \(/.test(side), `A-3 side 90: from the window side looking across at the sofa; the windows are behind the camera (${side})`);
const wEst = panel(wardPrompt, 'ESTABLISHING');
ok(/north means toward the nurses' station/.test(wardPrompt) && /stands at the north-west corner, at eye level, looking south/.test(wEst) && /the first bed \(right/.test(wEst) && /looking north/.test(panel(wardPrompt, 'REVERSE')) && /the second bed \(left/.test(panel(wardPrompt, 'REVERSE')), `A-4 a public space with local axes: north is defined and the panels follow it (${wEst})`);
ok(/not an architectural or real-estate photograph/.test(livingPrompt) && /no showroom gloss/.test(livingPrompt) && /HDR/.test(livingPrompt) && !/refined editorial/.test(livingPrompt), 'A-5 realism: no editorial / showroom / advertising look, no HDR, the marks of daily use');
const lay = S.layoutFromSpace(LIVING.space);
ok(lay.near === 'the wall with the door to the hall and a coat stand' && lay.far === 'bookshelves around the television' && lay.left === 'a plain wall of framed family photos' && lay.right === 'tall windows over the garden', `A-6 LOCATION_LAYOUT is derived from the space (${JSON.stringify(lay)})`);
ok(S.landmarksOf(LIVING.space).some(([id, , b]) => id === 'SOFA' && b === 'script'), 'A-6 the landmarks are the openings and objects of the space, with their basis');

/* ------------------------------------------------------------------ B: characters ------------------------------------------------------------------ */

const design = (o) => ({ role: 'r', status: 's', temperament: 't', ageMarks: 'a', build: 'b', bearing: 'shoulders a little forward from years of bending over a stall', face: 'f', wardrobeCategory: 'c', silhouette: 'si', ...o });
const MAI = {
  gender: 'woman', canon: [{ src: 'characters', quote: 'a street vendor of fifty' }],
  design: design({ hairGrooming: 'grey-streaked black hair pinned up with a plastic clip', wardrobe: 'a faded floral blouse, loose black cotton trousers, rubber sandals and a canvas money pouch at the waist', wear: 'clean, mended, sun-faded: the blouse washed thin at the collar, the sandals worn flat at the heel, the pouch strap darkened by hands' }),
  details: ['the canvas money pouch at her waist', 'the worn rubber sandals', 'the plastic hair clip in her grey-streaked hair'],
  colors: [{ label: 'SKIN', hex: '#8D5B3C', descriptor: 'sun-browned skin' }],
};
const VICTOR = {
  gender: 'man', canon: [{ src: 'characters', quote: 'the chairman of the group' }],
  design: design({ hairGrooming: 'silver hair cut short and combed back', wardrobe: 'a charcoal three-piece suit of fine wool, a pale blue shirt, a dark tie, a gold signet ring and black oxford shoes', wear: 'impeccably kept but lived in: the suit pressed with the soft creases of a day of sitting, the oxfords polished with fine creases across the toe' }),
  details: ['the gold signet ring', 'the black oxford shoes', 'the fine wool of the charcoal waistcoat and tie'],
  colors: [{ label: 'SUIT', hex: '#36454F', descriptor: 'charcoal' }],
};
const c = (age) => ({ id: 'CHAR-X', age });
ok(R.characterSheetProblems('CHAR-MAI', MAI).length === 0 && R.characterSheetProblems('CHAR-VICTOR', VICTOR).length === 0, `B-1 an everyday and a wealthy character validate (${[...R.characterSheetProblems('CHAR-MAI', MAI), ...R.characterSheetProblems('CHAR-VICTOR', VICTOR)].join(' | ')})`);
const mai = A.characterPrompt(c(50), MAI, { sheets: 2 });
const vic = A.characterPrompt(c(64), VICTOR, { sheets: 2 });
ok(/landscape 16:9/.test(mai) && /A\. FULL-BODY/.test(mai) && /B\. FACE CLOSE-UP \(upper right\): the exact same person as panel A/.test(mai) && /C\. DETAIL INSETS \(lower right, 3 small panels side by side\): \(1\) the canvas money pouch at her waist; \(2\) the worn rubber sandals; \(3\) the plastic hair clip/.test(mai), 'B-2 one 16:9 sheet: full body, face close-up of the same person, the detail insets in order');
ok(/This panel is the design: every other panel only shows it closer/.test(vic) && /nothing added, swapped or restyled/.test(vic) && /detail insets that show a different collar, color, material, earring, watch, buckle or shoe from panel A/.test(vic), 'B-3 the full body is the design source; the insets cannot change a collar, color, earring, watch, buckle or shoe');
ok(/CONDITION OF CLOTHES, SHOES AND ACCESSORIES: clean, mended, sun-faded/.test(mai) && /CONDITION OF CLOTHES, SHOES AND ACCESSORIES: impeccably kept but lived in/.test(vic), 'B-4 the condition of what each person wears is in the prompt');
ok(/pores, fine lines, uneven pigmentation/.test(vic) && /flyaways, baby hairs/.test(vic) && /real weight and drape, creases where the body bends/.test(vic) && /a person with little money is clean and real, not dirty or ragged/.test(mai) && /never plastic skin or a retouched face/.test(vic), 'B-5 realism in words (skin, hair, fabric), neither the poor made ragged nor the rich made a model');
ok(!/casting-style reference photography|soft even studio lighting|landscape 3:2/.test(vic), 'B-5 the v2 sheet drops the clean, even, 3:2 casting-style wording');
const bad = (o) => R.characterSheetProblems('CHAR-B', { ...MAI, ...o, design: { ...MAI.design, ...(o.design ?? {}) } });
ok(bad({ design: { wear: '' } }).some((m) => /design\.wear missing/.test(m)), 'B-6 a missing condition of wear is refused');
ok(bad({ details: ['the canvas money pouch at her waist'] }).some((m) => /2 to 4/.test(m)) && bad({ details: ['a', 'b', 'c', 'd', 'e'] }).some((m) => /2 to 4/.test(m)), 'B-6 fewer than 2 or more than 4 insets are refused');
ok(bad({ details: ['the canvas money pouch at her waist', 'a diamond tennis bracelet'] }).some((m) => /names nothing of the wardrobe/.test(m)), 'B-6 an inset of something the person does not wear is refused');
ok(bad({ design: { wardrobe: 'a faded floral blouse soaked through with rain, loose black cotton trousers, rubber sandals and a canvas money pouch' } }).some((m) => /passing state/.test(m)), 'B-7 a passing state (soaked) written as a fixed trait is refused');
const variant = A.outfitVariantPrompt({ id: 'CHAR-VICTOR' }, VICTOR, { code: 'GALA', wardrobe: 'a black dinner jacket, a white dress shirt, a black bow tie and patent shoes', colors: [], details: ['the black bow tie', 'the patent shoes'] }, { sheets: 2 });
ok(/Keep the same sheet layout: A full-body, B face close-up of the same person, C detail insets/.test(variant) && /DETAIL INSETS \(re-shot for this look\): \(1\) the black bow tie; \(2\) the patent shoes/.test(variant), 'B-8 an outfit variant keeps the sheet layout and re-shoots the insets for the new look');
ok(!/DETAIL INSETS/.test(A.characterPrompt(c(50), MAI)) && /landscape 3:2/.test(A.characterPrompt(c(50), MAI)), 'B-9 without the pin the character prompt is the earlier one');

/* ------------------------------------------------------------------ C: data through the chain ------------------------------------------------------------------ */

// the sofa of this scene stands free in the room (a camera can stand behind someone sitting on it)
const sp = { ...clone(LIVING.space), objects: LIVING.space.objects.map((o) => (o.id === 'SOFA' ? { ...o, at: [1.3, 2.5], against: undefined } : o)) };
const scene = { id: 'EP01-S1', location: LIVING.id, characters: ['CHAR-ANNA', 'CHAR-BEN'], beats: Array.from({ length: 12 }, (_, i) => ({ text: `beat ${i + 1}` })) };
const sheet = {
  scene: 'EP01-S1', beat: 1, origin: 'ai', why: 'the script says she sits and he stands opposite her',
  positions: [
    { who: 'CHAR-ANNA', place: 'on the deep grey sofa', at: 'SOFA', facing: 'CHAR-BEN' },
    { who: 'CHAR-BEN', place: 'across the coffee table from her', at: 'COFFEE-TABLE', side: 'east', facing: 'CHAR-ANNA' },
  ],
  moves: [{ beat: 6, who: 'CHAR-ANNA', to: 'HALL-DOOR', side: 'north', via: 'S', facing: 'south' }],
  items: [{ what: 'a glass of water', at: 'COFFEE-TABLE' }],
  design: {
    audience: 'a', reveal: 'r', space: 's', light: 'l', strategy: 'st', end: 'e', turns: [{ beat: 6, change: 'relationship', what: 'she leaves' }],
    setups: [
      { id: 'A', shows: 'the room and the two of them', at: 'HALL-DOOR', side: 'north', looks: 'north', height: 'at eye level' },
      { id: 'B', shows: 'him over her shoulder', over: 'CHAR-ANNA', shoulder: 'left', toward: 'CHAR-BEN', height: 'at seated eye level' },
      { id: 'C', shows: 'her, from his side of the table', over: 'CHAR-BEN', shoulder: 'right', toward: 'CHAR-ANNA', height: 'at standing eye level' },
    ],
  },
};
ok(S.stagingSpaceProblems(sheet, scene, sp).length === 0, `C-1 the staging sheet is valid in the space (${S.stagingSpaceProblems(sheet, scene, sp).join(' | ')})`);
const p1 = S.peopleAt(sp, [sheet], 'EP01-S1', 1).people;
ok(p1['CHAR-ANNA'].p[0] < 1.5 && p1['CHAR-BEN'].p[0] > 3 && Math.abs(p1['CHAR-ANNA'].p[1] - 2.5) < 0.01 && S.dirOf(p1['CHAR-ANNA'].facing) === 'east', 'C-2 at the opening she sits on the sofa (west, in metres), he stands east of the table, she faces him');
const p7 = S.peopleAt(sp, [sheet], 'EP01-S1', 7);
ok(p7.people['CHAR-ANNA'].p[1] < 1.5 && Math.abs(p7.people['CHAR-ANNA'].p[0] - 2.5) < 0.01 && p7.people['CHAR-ANNA'].facingRef === 'south', 'C-3 after her walk (beat 6) she stands inside the hall door facing out');
ok(S.peopleAt(sp, [sheet], 'EP01-S1', 5, 6).moving.has('CHAR-ANNA'), 'C-3 a cut that covers beat 6 knows she is walking during it');
const direct = { ...sheet, moves: [{ beat: 6, who: 'CHAR-ANNA', to: 'TABLE-FLOOR', side: 'south', facing: 'east' }] };
ok(S.stagingSpaceProblems(direct, scene, sp).some((m) => /straight through COFFEE-TABLE/.test(m)), `C-4 a walk straight through the coffee table is refused (${S.stagingSpaceProblems(direct, scene, sp).join(' | ')})`);
ok(!S.stagingSpaceProblems({ ...direct, moves: [{ ...direct.moves[0], via: 'S' }] }, scene, sp).some((m) => /straight through/.test(m)), 'C-4 the same walk round the table (via the south of the room) is accepted');
const sd = ST.sceneDirectionInput([sheet], { spaces: { [LIVING.id]: sp }, scenes: [scene] });
const setA = sd.scenes['EP01-S1'].setups.find((s) => s.id === 'A');
const setB = sd.scenes['EP01-S1'].setups.find((s) => s.id === 'B');
const setC = sd.scenes['EP01-S1'].setups.find((s) => s.id === 'C');
ok(/^at eye level, by the door to the hall, looking toward bookshelves around the television/.test(setA.position) && setA.behind === 'bookshelves around the television', `C-5 set-up A gets its printed position and background from the space ("${setA.position}")`);
ok(/^at seated eye level, over-the-shoulder shot over @CHAR-ANNA's left shoulder toward @CHAR-BEN; @CHAR-ANNA in the right foreground, tall windows over the garden in the background$/.test(setB.position) && /^at standing eye level, over-the-shoulder shot over @CHAR-BEN's right shoulder toward @CHAR-ANNA; @CHAR-BEN in the left foreground, a plain wall of framed family photos in the background$/.test(setC.position), `C-5 the reverse pair: over her shoulder toward him the background is the garden windows, over his toward her it is the photo wall ("${setB.position}" / "${setC.position}")`);
ok(!/looking at @CHAR-ANNA/.test(setB.position) && !/looking at @CHAR-BEN/.test(setC.position), 'C-5 an over-the-shoulder set-up never says it looks at the person whose shoulder it is');
const plan = { segments: [{ id: 'E01-01', scene: 'EP01-S1', cuts: [{ setup: 'A' }, { setup: 'B' }, { setup: 'C', cameraPosition: '' }] }] };
const resolved = resolveSetups({ sceneDirection: sd }, plan).segments[0].cuts;
ok(resolved[0].cameraPosition === setA.position && resolved[1].cameraPosition === setB.position && resolved[2].cameraPosition === setC.position, 'C-6 the engine (resolveSetups) prints each set-up\'s generated position into the cut, word for word');
const ctx = (entries = [sheet]) => ({ sp, entries, scene, ids: scene.characters, setupsByScene: { 'EP01-S1': entries[0].design.setups } });
const seg = (cuts) => ({ id: 'E01-01', scene: 'EP01-S1', cuts });
const good = seg([
  { beats: [1, 1], setup: 'A', size: 'wide', lens: '24mm', characters: ['CHAR-ANNA', 'CHAR-BEN'], composition: '@CHAR-ANNA on the left of the frame on the sofa, @CHAR-BEN on the right of the frame across the table', performance: [] },
  { beats: [2, 2], setup: 'B', size: 'medium', lens: '35mm', characters: ['CHAR-ANNA', 'CHAR-BEN'], composition: '@CHAR-BEN facing the lens, the back of @CHAR-ANNA in the foreground', performance: [{ who: 'CHAR-ANNA', partial: true }, { who: 'CHAR-BEN' }] },
  { beats: [3, 3], setup: 'C', size: 'medium', lens: '35mm', characters: ['CHAR-ANNA', 'CHAR-BEN'], composition: '@CHAR-ANNA facing the lens, the back of @CHAR-BEN in the foreground', performance: [{ who: 'CHAR-BEN', partial: true }, { who: 'CHAR-ANNA' }] },
  { beats: [7, 7], setup: 'new', size: 'wide', view: { at: 'TABLE-FLOOR', looks: 'south-west', height: 'at eye level' }, characters: ['CHAR-ANNA', 'CHAR-BEN'], composition: '@CHAR-ANNA at the door in the centre of the frame', performance: [{ who: 'CHAR-BEN', partial: true }] },
]);
const res = S.segmentSpaceIssues(good, ctx());
ok(res.fails.length === 0, `C-7 a scene shot from the doorway, both over-the-shoulder angles and a new angle after her walk passes (${res.fails.join(' | ')})`);
const camA = S.cameraShot(sp, sheet.design.setups[0], p1, { lens: '24mm' });
ok(camA.frame.subjects['CHAR-ANNA'].side === 'left' && camA.frame.subjects['CHAR-BEN'].side === 'right' && camA.frame.order.join() === 'CHAR-ANNA,CHAR-BEN', 'C-8 from the doorway she is on the left of the frame, he is on the right (computed, not written)');
const camNew = S.cameraShot(sp, { at: 'TABLE-FLOOR', looks: 'south-west', height: 'h' }, p7.people);
ok(['centre', 'left', 'right'].includes(camNew.frame.subjects['CHAR-ANNA'].side) && /the wall with the door to the hall and a coat stand/.test(camNew.text), `C-8 after the walk, the new angle knows where she is and what is behind her (${camNew.text})`);

/* ------------------------------------------------------------------ D: no step redesigns the space ------------------------------------------------------------------ */

ok(S.stagingSpaceProblems({ ...sheet, items: [{ id: 'SOFA', at: 'E' }] }, scene, sp).some((m) => /SOFA \(the deep grey sofa\) is fixed in the location design: a scene cannot move it/.test(m)), 'D-1 a scene that moves the sofa to the east wall is refused');
ok(!S.stagingSpaceProblems({ ...sheet, items: [{ id: 'COFFEE-TABLE', at: 'S' }] }, scene, sp).length, 'D-1 a scene may move a movable object (the coffee table) in its own staging, not in the location');
ok(S.spaceProblems(LIVING, { layout: { near: 'n', far: 'f', left: 'l', right: 'r', center: 'c', zone: 'z' } }).some((m) => /LOCATION_LAYOUT is written by hand/.test(m)), 'D-2 a hand-written LOCATION_LAYOUT next to a space (two sources) is refused');
ok(S.spaceProblems({ ...LIVING, anchors: [['Sofa', 'the sofa', 'script']] }).some((m) => /anchors are written by hand/.test(m)), 'D-2 hand-written anchors next to a space are refused');
ok(S.spaceProblems({ ...LIVING, core: `${LIVING.core} The sofa stands on the left wall.` }).some((m) => /core places things left \/ right/.test(m)), 'D-2 a core that places things left / right is refused');
const sp2 = clone(LIVING); sp2.space.sides.east = 'tall windows on the east wall';
ok(S.spaceProblems(sp2).some((m) => /sides\.east says "east"/.test(m)), 'D-3 a printed phrase with a compass word is refused');
const sp3 = clone(LIVING); sp3.space.objects[0].at = 'E';
ok(S.spaceProblems(sp3).some((m) => /against the west wall, so at must be one of NW, W, SW/.test(m)), 'D-3 an object against the west wall placed in the east cell is refused');
ok(S.spaceProblems({ ...LIVING, decor: `${LIVING.decor ?? ''} Coat rack on the left wall.` }).some((m) => /decor places things left \/ right/.test(m)), 'D-3b decor with camera-relative left/right is refused');
const withPos = clone(sheet); withPos.design.setups[0].position = 'by the door looking at the sofa';
ok(S.stagingSpaceProblems(withPos, scene, sp).some((m) => /position is generated from the space/.test(m)), 'D-4 a set-up that writes its own position is refused');
ok(S.stagingSpaceProblems({ ...sheet, design: { ...sheet.design, axis: 'the camera stays on the window side' } }, scene, sp).some((m) => /design\.axis is computed/.test(m)), 'D-4 an axis sentence is refused (it is computed)');
ok(S.stagingSpaceProblems({ ...sheet, positions: [{ ...sheet.positions[0], place: 'on the sofa at the left' }, sheet.positions[1]] }, scene, sp).some((m) => /place says "left"/.test(m)), 'D-4 a staging place with left / right is refused');
const proseOts = clone(sheet); proseOts.design.setups[1] = { id: 'B', shows: 's', at: 'CHAR-ANNA', side: 'west', looks: 'east', height: 'h', framing: "over-the-shoulder shot over @CHAR-ANNA's left shoulder" };
ok(S.stagingSpaceProblems(proseOts, scene, sp).some((m) => /an over-the-shoulder camera is data \{ over, shoulder: left \| right, toward \}/.test(m)), 'D-4 an over-the-shoulder shot written in framing prose (geometry in words) is refused: it is the over / shoulder / toward form');
const wrong = seg([{ ...good.cuts[0], composition: '@CHAR-ANNA on the right of the frame on the sofa, @CHAR-BEN at the left' }]);
const rw = S.segmentSpaceIssues(wrong, ctx());
ok(rw.fails.some((m) => /put @CHAR-ANNA on the right of the frame, but from this camera \(by the door to the hall\) they stand on the left/.test(m)) && rw.fails.some((m) => /@CHAR-BEN on the left/.test(m)), `D-5 words that swap the two people across the frame are refused (${rw.fails.join(' | ')})`);
const behindLens = seg([{ beats: [3, 3], setup: 'new', view: { at: 'COFFEE-TABLE', side: 'west', looks: 'east', height: 'h' }, size: 'medium', characters: ['CHAR-ANNA', 'CHAR-BEN'], composition: '@CHAR-BEN facing the lens', performance: [{ who: 'CHAR-ANNA' }, { who: 'CHAR-BEN' }] }]);
ok(S.segmentSpaceIssues(behindLens, ctx()).fails.some((m) => /@CHAR-ANNA is listed in the frame, but from this camera/.test(m)), 'D-5 a person listed in the frame who stands behind the lens (not marked partial) is refused');
ok(S.segmentSpaceIssues(seg([{ beats: [2, 2], setup: 'new', size: 'medium', cameraPosition: 'somewhere', characters: [], performance: [] }]), ctx()).fails.some((m) => /needs view/.test(m)) && !S.segmentSpaceIssues(seg([{ beats: [2, 2], setup: 'new', size: 'close', cameraPosition: 'close on her hands', characters: [], performance: [] }]), ctx()).fails.length, 'D-6 a new medium angle must be placed in the space; a close shot may keep its prose position');
const moved = { ...sheet, design: { ...sheet.design, setups: [...sheet.design.setups, { id: 'D', shows: 'her from the window', at: 'WINDOWS', side: 'west', looks: 'CHAR-ANNA', height: 'h' }] } };
ok(S.segmentSpaceIssues(seg([{ beats: [7, 7], setup: 'D', size: 'medium', characters: ['CHAR-ANNA'], composition: '', performance: [] }]), ctx([moved])).fails.some((m) => /set-up D prints .* \(someone it depends on has moved\)/.test(m)), 'D-7 a set-up whose printed words are no longer true after a walk is refused: use a new angle');
ok(!S.segmentSpaceIssues(seg([{ beats: [2, 2], setup: 'D', size: 'medium', characters: ['CHAR-ANNA'], composition: '', performance: [] }]), ctx([moved])).fails.length, 'D-7 the same set-up before the walk prints the truth and passes');
ok(!/SPACE PLAN/.test(A.locationPrompt(LIVING).text) && /refined editorial/.test(A.locationPrompt(LIVING).text), 'D-8 without the pins the LOC prompt is the earlier one');
ok(ST.designErrors({ audience: 'a', reveal: 'r', space: 's', camera: 'c', light: 'l', setups: [{ id: 'A', shows: 's', at: 'X', looks: 'north', height: 'h' }] }, scene).some((m) => /unknown field "at"/.test(m) || /"position" is required/.test(m)), 'D-8 without the pin a set-up keeps its prose position and background (the spatial fields are unknown)');

/* ------------------------------------------------------------------ E: camera and people together ------------------------------------------------------------------ */

const ROOM = { ...clone(LIVING.space), objects: LIVING.space.objects.filter((o) => o.id !== 'COFFEE-TABLE') };
const CORRIDOR = {
  orientation: 'compass', size: { width: 4, depth: 30 }, shape: 'a long narrow school corridor',
  sides: { north: 'the far stairwell door', east: 'navy lockers and classroom doors', south: 'the glass entrance doors', west: 'tall windows over the yard' },
  openings: [{ id: 'ENTRANCE', kind: 'double door', what: 'the glass entrance doors', side: 'south' }, { id: 'STAIRS', kind: 'door', what: 'the stairwell door', side: 'north' }],
  objects: [{ id: 'BENCH', what: 'a long wooden bench', at: 'W', against: 'west', size: [0.5, 2.5], fixed: true, blocks: true }],
  zones: [{ id: 'MID', what: 'the middle of the corridor', at: 'C', use: 'walk' }], lights: [{ kind: 'key', source: 'the tall windows', from: 'west', quality: 'q' }], views: { establishing: { at: 'ENTRANCE', looks: 'north' } },
};
ok(S.spaceProblems({ id: 'LOC-CORRIDOR', space: CORRIDOR, core: 'a corridor' }).length === 0, `E-0 the corridor plan validates (${S.spaceProblems({ id: 'LOC-CORRIDOR', space: CORRIDOR, core: 'a corridor' }).join(' | ')})`);
const pair = [{ who: 'CHAR-ANNA', at: 'C', facing: 'south' }, { who: 'CHAR-BEN', at: 'CHAR-ANNA', side: 'east', dist: 0.6, facing: 'south' }];
const P = (space) => S.placePeople(space, pair);
const sc2 = { id: 'S2', location: 'L', characters: ['CHAR-ANNA', 'CHAR-BEN'], beats: Array.from({ length: 8 }, () => ({ text: 'b' })) };
const cut = (o) => ({ beats: [1, 1], setup: 'new', size: 'medium', characters: ['CHAR-ANNA', 'CHAR-BEN'], performance: [], ...o });
const issues = (space, entries, cuts, scn = sc2) => S.segmentSpaceIssues({ id: 'E01-09', scene: scn.id, cuts }, { sp: space, entries, scene: scn, ids: scn.characters, setupsByScene: { [scn.id]: entries[0]?.design?.setups ?? [] } });
const pairSheet = { scene: 'S2', beat: 1, origin: 'ai', why: 'w', positions: pair };

// camera words come from what is really there: a landmark within 1.5 m, else the wall at its back when it is close, else the middle
ok(/^h, near navy lockers and classroom doors, looking toward/.test(S.cameraShot(CORRIDOR, { at: [3.6, 22], looks: 'west', height: 'h' }, {}).text), 'E-0 a camera close to a wall with nothing near it is said to be near that wall');
ok(/^h, in the middle of the space, looking toward/.test(S.cameraShot(CORRIDOR, { at: [2.6, 22], looks: 'north', height: 'h' }, {}).text) && /^h, by a long wooden bench/.test(S.cameraShot(CORRIDOR, { at: [1.2, 15], looks: 'east', height: 'h' }, {}).text), 'E-0 a camera far from any landmark is in the middle; one beside the bench is by the bench (the first model named the nearest object however far it was)');

// E1 side by side, A left of B (from the front: they face south, the camera at the south end looks north)
const front = S.cameraShot(ROOM, { at: 'S', looks: 'north', height: 'h' }, P(ROOM), { lens: '35mm' });
ok(front.frame.order.join() === 'CHAR-ANNA,CHAR-BEN', 'E1 two people 0.6 m apart: the order across the picture is computed (she is left of him from the front)');
ok(S.sameSpots(P(ROOM)).length === 0 && S.stagingSpaceProblems({ ...pairSheet, positions: [pair[0], { ...pair[1], dist: 0.1 }] }, sc2, ROOM).some((m) => /stand on one spot \(0\.1 m apart\)/.test(m)), 'E1 two people 0.1 m apart are one spot: refused; 0.6 m (side by side) is valid');
ok(S.stagingSpaceProblems({ ...pairSheet, positions: [pair[0], { who: 'CHAR-BEN', at: 'C', facing: 'north' }] }, sc2, ROOM).some((m) => /stand on one spot \(0 m apart\)/.test(m)), 'E1 two people given the same cell and no side are one spot: refused (the first model let them overlap)');
const corridorFar = S.cameraShot(CORRIDOR, { at: 'S', looks: 'north', height: 'h' }, P(CORRIDOR), { lens: '35mm' });
ok(corridorFar.frame.subjects['CHAR-ANNA'].side === 'centre' && corridorFar.frame.subjects['CHAR-BEN'].side === 'centre' && corridorFar.frame.order.join() === 'CHAR-ANNA,CHAR-BEN', 'E1 ten metres away down a corridor both are in the centre of the frame, and the order is still known');
const swapped = issues(CORRIDOR, [pairSheet], [cut({ view: { at: 'S', looks: 'north', height: 'h' }, lens: '35mm', composition: '@CHAR-BEN at the left, @CHAR-ANNA at the right' })]);
ok(swapped.fails.some((m) => /put @CHAR-BEN at the left and @CHAR-ANNA at the right, but .* @CHAR-ANNA is the further left/.test(m)), `E1 words that swap two people near the centre are refused by their order (${swapped.fails.join(' | ')})`);
ok(!issues(CORRIDOR, [pairSheet], [cut({ view: { at: 'S', looks: 'north', height: 'h' }, lens: '35mm', composition: '@CHAR-ANNA at the left, @CHAR-BEN at the right' })]).fails.length, 'E1 the true order near the centre passes');

// E2 the camera from in front of the pair and from behind it
const behind = S.cameraShot(ROOM, { at: 'N', looks: 'south', height: 'h' }, P(ROOM), { lens: '35mm' });
ok(front.frame.subjects['CHAR-ANNA'].relation === 'faces the camera' && behind.frame.subjects['CHAR-ANNA'].relation === 'back to the camera' && behind.frame.order.join() === 'CHAR-BEN,CHAR-ANNA', 'E2 from behind, the pair have their backs to the lens and their order flips (he is left of her)');
ok(/looking toward bookshelves around the television/.test(front.text) && /looking toward the wall with the door to the hall and a coat stand/.test(behind.text), `E2 the background follows the camera: the bookshelves from the front, the hall door from behind (${front.text} / ${behind.text})`);
const e2 = issues(ROOM, [pairSheet], [cut({ view: { at: 'S', looks: 'north', height: 'h' }, lens: '35mm', composition: '@CHAR-ANNA at the left facing the lens, @CHAR-BEN at the right' }), cut({ beats: [2, 2], view: { at: 'N', looks: 'south', height: 'h' }, lens: '35mm', composition: '@CHAR-BEN at the left, @CHAR-ANNA at the right with her back to the lens' })]);
ok(!e2.fails.length && e2.warns.some((m) => /swap sides of the frame/.test(m)), `E2 cutting from the front to behind is valid, with a warning that the line was crossed (${e2.fails.join(' | ')})`);
ok(!issues(ROOM, [pairSheet], [cut({ view: { at: 'S', looks: 'north', height: 'h' }, lens: '35mm' }), cut({ beats: [2, 2], view: { at: 'N', looks: 'south', height: 'h' }, lens: '35mm', note: 'we cross the line on purpose: the camera goes behind them' })]).warns.length, 'E2 a crossing said in the note is valid, without a warning');
const facingWrong = issues(ROOM, [pairSheet], [cut({ view: { at: 'N', looks: 'south', height: 'h' }, lens: '35mm', composition: '@CHAR-ANNA facing the lens, @CHAR-BEN beside her' })]);
ok(facingWrong.fails.some((m) => /@CHAR-ANNA facing the lens, but their staged facing makes it back to the camera/.test(m)), 'E2 static words that say facing the lens when staged with her back to it are refused');
const facingTurn = issues(ROOM, [pairSheet], [cut({ view: { at: 'N', looks: 'south', height: 'h' }, lens: '35mm', composition: '@CHAR-ANNA turns to face the lens, @CHAR-BEN beside her' })]);
ok(!facingTurn.fails.length, 'E2 words that explicitly turn her to face the lens pass');

// E3 / E4 over the shoulder, in a dialogue: she on the sofa side, he across the room
const talk = [{ who: 'CHAR-ANNA', at: 'SOFA-AREA', facing: 'CHAR-BEN' }, { who: 'CHAR-BEN', at: 'TABLE-FLOOR', facing: 'CHAR-ANNA' }];
const talkSheet = { scene: 'S2', beat: 1, origin: 'ai', why: 'w', positions: talk, design: { audience: 'a', reveal: 'r', space: 's', light: 'l', strategy: 's', end: 'e', turns: [], setups: [
  { id: 'OA', shows: 'him over her shoulder', over: 'CHAR-ANNA', shoulder: 'left', toward: 'CHAR-BEN', height: 'at eye level' },
  { id: 'OB', shows: 'her over his shoulder', over: 'CHAR-BEN', shoulder: 'right', toward: 'CHAR-ANNA', height: 'at eye level' },
  { id: 'W', shows: 'both', at: 'HALL-DOOR', side: 'north', looks: 'north', height: 'at eye level' },
] } };
ok(!S.stagingSpaceProblems(talkSheet, sc2, ROOM).length, `E3 the dialogue sheet with two over-the-shoulder set-ups is valid (${S.stagingSpaceProblems(talkSheet, sc2, ROOM).join(' | ')})`);
const TP = S.placePeople(ROOM, talk);
const oa = S.cameraShot(ROOM, talkSheet.design.setups[0], TP, { lens: '35mm' });
const ob = S.cameraShot(ROOM, talkSheet.design.setups[1], TP, { lens: '35mm' });
const lyA = S.layersOf(oa.frame, ['CHAR-BEN']);
ok(oa.frame.subjects['CHAR-ANNA'].side === 'right' && oa.frame.subjects['CHAR-ANNA'].relation === 'back to the camera' && lyA['CHAR-ANNA'] === 'foreground' && oa.frame.subjects['CHAR-BEN'].relation === 'faces the camera' && ['centre', 'left'].includes(oa.frame.subjects['CHAR-BEN'].side), 'E3 over her LEFT shoulder: the camera stands behind her to her left, she is the back of a head in the RIGHT foreground, he faces the lens');
ok(/over-the-shoulder shot over @CHAR-ANNA's left shoulder toward @CHAR-BEN; @CHAR-ANNA in the right foreground/.test(oa.text) && !/looking at @CHAR-ANNA/.test(oa.text), `E3 the printed words say whose shoulder, toward whom, and on which side she is, never "looking at" her (${oa.text})`);
const otsCut = { cameraPosition: oa.text, characters: ['CHAR-ANNA', 'CHAR-BEN'], performance: [{ who: 'CHAR-ANNA', partial: true }, { who: 'CHAR-BEN' }] };
ok(otsIdentityIssues(otsCut, [{ id: 'CHAR-ANNA', tags: ['@CHAR-ANNA'] }, { id: 'CHAR-BEN', tags: ['@CHAR-BEN'] }]).length === 0, 'E3 the generated words satisfy the engine\'s over-the-shoulder identity gate (whose shoulder, in words the model can act on)');
ok(ob.frame.subjects['CHAR-BEN'].side === 'left' && S.layersOf(ob.frame, ['CHAR-ANNA'])['CHAR-BEN'] === 'foreground' && /over @CHAR-BEN's right shoulder toward @CHAR-ANNA; @CHAR-BEN in the left foreground, a plain wall of framed family photos in the background/.test(ob.text), `E4 over his RIGHT shoulder toward her: he is in the LEFT foreground, the photo wall behind her (${ob.text})`);
ok(oa.frame.subjects['CHAR-BEN'].hiddenBy.every((h) => h.amount < 0.6) && ob.frame.subjects['CHAR-ANNA'].hiddenBy.every((h) => h.amount < 0.6), 'E3/E4 the subject of an over-the-shoulder shot stays clear of the shoulder');
const wrongShoulderWords = issues(ROOM, [talkSheet], [cut({ setup: 'OA', lens: '35mm', composition: '@CHAR-ANNA in the left foreground, @CHAR-BEN at the right', performance: [{ who: 'CHAR-ANNA', partial: true }] })]);
ok(wrongShoulderWords.fails.some((m) => /@CHAR-ANNA on the left of the frame, but .* right/.test(m) || /put @CHAR-ANNA on the left/.test(m)), `E3 a composition that puts her shoulder on the wrong side of an over-her-left-shoulder shot is refused (${wrongShoulderWords.fails.join(' | ')})`);
const viewOts = { over: 'CHAR-ANNA', shoulder: 'left', toward: 'CHAR-BEN', height: 'h' };
const genText = S.cutShot(ROOM, viewOts, TP, TP, { lens: '35mm' }).text;
ok(issues(ROOM, [talkSheet], [cut({ view: viewOts, cameraPosition: genText, lens: '35mm', composition: '@CHAR-ANNA\'s shoulder at the left edge', performance: [{ who: 'CHAR-ANNA', partial: true }] })]).fails.some((m) => /put @CHAR-ANNA on the left/.test(m)), 'E3 the author\'s words are checked against the geometry even after the generated camera position (which says the opposite) is in the cut: the two never cancel out');
const proseClose = issues(ROOM, [talkSheet], [cut({ size: 'close', cameraPosition: "over-the-shoulder shot over @CHAR-ANNA's left shoulder", composition: '@CHAR-ANNA at the left', performance: [{ who: 'CHAR-ANNA', partial: true }] })]);
ok(proseClose.fails.some((m) => /over-the-shoulder shot written in words/.test(m)), 'E3 an over-the-shoulder shot written as prose is refused, a close shot too (the sample had three, two of them with the shoulder on the wrong side)');
const onSofa ={ ...talkSheet, positions: [{ who: 'CHAR-ANNA', at: 'SOFA', facing: 'CHAR-BEN' }, talk[1]] };
ok(issues(ROOM, [onSofa], [cut({ setup: 'OA', lens: '35mm', performance: [{ who: 'CHAR-ANNA', partial: true }] })]).warns.some((m) => /would stand 0\.\d m beyond a wall/.test(m)), 'E3 over the shoulder of someone sitting on a sofa against the wall: the camera would stand inside the wall: warned (it is kept at the wall), not silently moved');
const turnedAway ={ ...talkSheet, positions: [{ ...talk[0], facing: 'west' }, talk[1]] };
ok(issues(ROOM, [turnedAway], [cut({ setup: 'OA', lens: '35mm', performance: [{ who: 'CHAR-ANNA', partial: true }] })]).warns.some((m) => /they face away from what it looks at/.test(m)), 'E3 over the shoulder of a person turned away from the other: a warning (the picture would show her face)');

// E5 people walk, swap places and turn
const walkSheet = { ...talkSheet, moves: [{ beat: 4, who: 'CHAR-ANNA', to: 'TABLE-FLOOR', side: 'north', dist: 1.0, via: 'N', facing: 'CHAR-BEN' }, { beat: 5, who: 'CHAR-BEN', to: 'SOFA-AREA', via: 'S', facing: 'CHAR-ANNA' }] };
ok(!S.stagingSpaceProblems(walkSheet, sc2, ROOM).length, `E5 two walks that swap their places round the room are valid (${S.stagingSpaceProblems(walkSheet, sc2, ROOM).join(' | ')})`);
const after = S.peopleAt(ROOM, [walkSheet], 'S2', 6).people;
ok(after['CHAR-ANNA'].p[0] > 3 && after['CHAR-BEN'].p[0] < 2 && S.dirOf(after['CHAR-ANNA'].facing).includes('west') && S.dirOf(after['CHAR-BEN'].facing).includes('east'), 'E5 after the walks they have swapped sides of the room, and their facing follows (she now faces west, toward him)');
ok(S.stagingSpaceProblems({ ...walkSheet, moves: [{ beat: 4, who: 'CHAR-ANNA', to: 'CHAR-BEN', facing: 'CHAR-BEN' }] }, sc2, ROOM).some((m) => /after the walk @CHAR-(?:ANNA|BEN) and @CHAR-(?:ANNA|BEN) stand on one spot/.test(m)), 'E5 a walk that ends on the other person is refused');
const wide = { view: { at: 'HALL-DOOR', side: 'north', looks: 'north', height: 'h' }, lens: '24mm', size: 'wide' };
ok(!issues(ROOM, [walkSheet], [cut({ ...wide, beats: [4, 5], composition: '@CHAR-ANNA at the left, @CHAR-BEN at the right' })]).fails.length, 'E5 a cut across the walks: words true at its start are valid');
ok(!issues(ROOM, [walkSheet], [cut({ ...wide, beats: [4, 5], composition: '@CHAR-BEN at the left, @CHAR-ANNA at the right' })]).fails.length, 'E5 the same cut: words true at its end are valid too');
ok(issues(ROOM, [walkSheet], [cut({ ...wide, beats: [6, 6], composition: '@CHAR-ANNA at the left, @CHAR-BEN at the right' })]).fails.some((m) => /put @CHAR-ANNA on the left/.test(m)), 'E5 after the swap, the old arrangement is refused');
ok(issues(ROOM, [walkSheet], [cut({ setup: 'OA', beats: [6, 6], lens: '35mm', performance: [{ who: 'CHAR-ANNA', partial: true }] })]).fails.some((m) => /set-up OA prints .*someone it depends on has moved/.test(m)), 'E5 the over-her-shoulder set-up written for the opening is no longer true after the swap (the background changed): refused, use a new view');
ok(!issues(ROOM, [walkSheet], [cut({ beats: [6, 6], view: { over: 'CHAR-ANNA', shoulder: 'left', toward: 'CHAR-BEN', height: 'at eye level' }, lens: '35mm', performance: [{ who: 'CHAR-ANNA', partial: true }] })]).fails.length, 'E5 the same shot as a new view after the swap is computed from where they now are');

// E6 a camera that moves round the two of them (an arc from the south end to the north end)
const arc = { view: { at: 'S', looks: 'C', height: 'at eye level', to: { at: 'N', looks: 'C' } }, lens: '35mm', camera: 'arc' };
const arcShot = S.cutShot(ROOM, arc.view, P(ROOM), P(ROOM), { lens: '35mm' });
ok(arcShot.start.frame.order.join() === 'CHAR-ANNA,CHAR-BEN' && arcShot.end.frame.order.join() === 'CHAR-BEN,CHAR-ANNA' && /; the camera moves to a spot by the television on the bookshelves, ending looking toward the wall with the door to the hall and a coat stand$/.test(arcShot.text) && !/looking toward ,/.test(arcShot.text), `E6 the moving camera knows both ends: the order flips as it goes round them, and the printed position says where it ends (${arcShot.text})`);
ok(!issues(ROOM, [pairSheet], [cut({ ...arc, composition: '@CHAR-ANNA at the left, @CHAR-BEN at the right' })]).fails.length && !issues(ROOM, [pairSheet], [cut({ ...arc, composition: '@CHAR-BEN at the left, @CHAR-ANNA at the right' })]).fails.length, 'E6 words true at either end of the move are valid');
ok(issues(ROOM, [pairSheet], [cut({ view: { at: 'S', looks: 'C', height: 'h', to: { at: 'SE', looks: 'C' } }, lens: '35mm', composition: '@CHAR-BEN at the left, @CHAR-ANNA at the right' })]).fails.length > 0, 'E6 words true at neither end of a short move are refused');
ok(S.stagingSpaceProblems({ ...talkSheet, design: { ...talkSheet.design, setups: [{ id: 'M', shows: 's', at: 'S', looks: 'C', height: 'h', to: { at: 'N', looks: 'C' } }] } }, sc2, ROOM).some((m) => /to \(a moving camera\) belongs to the view of one cut/.test(m)), 'E6 a set-up cannot move (it is one place the scene returns to); a cut\'s view can');

// E7 fast dialogue across several angles: consistent screen direction, then a deliberate cross
const fast = [
  cut({ setup: 'W', beats: [1, 1], lens: '28mm', size: 'wide', composition: '@CHAR-ANNA at the left, @CHAR-BEN at the right' }),
  cut({ setup: 'OA', beats: [2, 2], lens: '35mm', composition: '@CHAR-ANNA in the right foreground', performance: [{ who: 'CHAR-ANNA', partial: true }] }),
  cut({ setup: 'OB', beats: [3, 3], lens: '35mm', composition: '@CHAR-BEN in the left foreground', performance: [{ who: 'CHAR-BEN', partial: true }] }),
  cut({ setup: 'OA', beats: [4, 4], lens: '50mm', performance: [{ who: 'CHAR-ANNA', partial: true }] }),
  cut({ setup: 'OB', beats: [5, 5], lens: '50mm', performance: [{ who: 'CHAR-BEN', partial: true }] }),
  cut({ beats: [6, 6], size: 'close', characters: ['CHAR-ANNA'], cameraPosition: 'close on her eyes' }),
];
const f7 = issues(ROOM, [talkSheet], fast);
ok(!f7.fails.length && !f7.warns.some((m) => /swap sides/.test(m)), `E7 six fast cuts (wide, over her shoulder, over his, again tighter, a close-up) keep one screen direction: no refusal, no crossing warning (${[...f7.fails, ...f7.warns].join(' | ')})`);
const crossCut = issues(ROOM, [talkSheet], [fast[1], cut({ beats: [3, 3], view: { over: 'CHAR-BEN', shoulder: 'left', toward: 'CHAR-ANNA', height: 'h' }, lens: '35mm', performance: [{ who: 'CHAR-BEN', partial: true }] })]);
ok(!crossCut.fails.length && crossCut.warns.some((m) => /swap sides of the frame/.test(m)), 'E7 an over-his-LEFT-shoulder reverse crosses the line: valid, warned');

// E8 a square room and a long narrow corridor: metres mean metres
const sqB = P(ROOM)['CHAR-BEN'].p; const sqA = P(ROOM)['CHAR-ANNA'].p;
const coB = P(CORRIDOR)['CHAR-BEN'].p; const coA = P(CORRIDOR)['CHAR-ANNA'].p;
ok(Math.abs(Math.hypot(sqB[0] - sqA[0], sqB[1] - sqA[1]) - 0.6) < 1e-9 && Math.abs(Math.hypot(coB[0] - coA[0], coB[1] - coA[1]) - 0.6) < 1e-9, 'E8 "0.6 m east of her" is 0.6 m in the square room and in the corridor (the first model stretched it with the room)');
const corSheet = { scene: 'S3', beat: 1, origin: 'ai', why: 'w', positions: [{ who: 'CHAR-ANNA', at: 'SE', facing: 'north' }] };
const sc3 = { id: 'S3', location: 'C', characters: ['CHAR-ANNA'], beats: [{}, {}, {}] };
ok(!S.stagingSpaceProblems({ ...corSheet, moves: [{ beat: 2, who: 'CHAR-ANNA', to: 'NE', facing: 'north' }] }, sc3, CORRIDOR).length, 'E8 walking up the locker side of a 4 m corridor passes the bench on the window side');
ok(S.stagingSpaceProblems({ ...corSheet, positions: [{ who: 'CHAR-ANNA', at: [0.6, 8], facing: 'north' }], moves: [{ beat: 2, who: 'CHAR-ANNA', to: [0.6, 22], facing: 'north' }] }, sc3, CORRIDOR).some((m) => /straight through BENCH/.test(m)), 'E8 walking up the window side runs into the bench (2.5 m long, 0.5 m deep: a footprint in metres, not a share of the room)');
const corridorWide = S.cameraShot(CORRIDOR, { at: 'ENTRANCE', side: 'north', looks: 'north', height: 'h' }, {});
ok(/tall windows over the yard on the left of the frame and navy lockers and classroom doors on the right/.test(corridorWide.text) && !/on the left/.test(S.cameraShot(ROOM, { at: 'S', looks: 'north', height: 'h' }, {}, {}).text.replace(/^[^;]*/, '') || 'x;x'), `E8 down the corridor both long walls frame the picture; the walls named at the edges are the walls the edges really meet (${corridorWide.text})`);

// E9 a person partly hidden in a valid composition
const queue = [{ who: 'CHAR-ANNA', at: [2.5, 2.0], facing: 'south' }, { who: 'CHAR-BEN', at: [2.7, 3.2], facing: 'south' }];
const qSheet = { scene: 'S2', beat: 1, origin: 'ai', why: 'w', positions: queue };
const q = issues(ROOM, [qSheet], [cut({ view: { at: 'S', looks: 'north', height: 'h' }, lens: '50mm', composition: '@CHAR-ANNA in the foreground, @CHAR-BEN in the background, half behind her' })]);
const qShot = S.cameraShot(ROOM, { at: 'S', looks: 'north', height: 'h' }, S.placePeople(ROOM, queue), { lens: '50mm' });
ok(!q.fails.length && qShot.frame.subjects['CHAR-BEN'].hiddenBy.some((h) => h.by === '@CHAR-ANNA' && h.amount > 0.3), `E9 one person half behind another is a valid composition: computed, never refused (${q.fails.join(' | ')})`);
const hidden = issues(ROOM, [{ ...qSheet, positions: [queue[0], { ...queue[1], at: [2.5, 3.2] }] }], [cut({ view: { at: 'S', looks: 'north', height: 'h' }, lens: '50mm' })]);
ok(!hidden.fails.length && hidden.warns.some((m) => /@CHAR-BEN is about 100% behind @CHAR-ANNA/.test(m)), `E9 a listed person fully behind another is a warning only (heights are unknown) (${hidden.warns.join(' | ')})`);
const layersWrong = issues(ROOM, [qSheet], [cut({ view: { at: 'S', looks: 'north', height: 'h' }, lens: '50mm', composition: '@CHAR-BEN in the foreground, @CHAR-ANNA in the background' })]);
ok(layersWrong.fails.some((m) => /put @CHAR-BEN in the foreground and @CHAR-ANNA in the background, but .* @CHAR-BEN is the farther/.test(m)), 'E9 words that put the farther person in the foreground of the nearer one are refused');
const lampRoom = S.placePeople(ROOM, [{ who: 'CHAR-ANNA', at: [1.0, 2.2], facing: 'south' }]);
const lampShot = S.cameraShot(ROOM, { at: [0.6, 0.3], looks: 'CHAR-ANNA', height: 'h' }, lampRoom);
ok(lampShot.frame.subjects['CHAR-ANNA'].hiddenBy.some((h) => /reading lamp/.test(h.by)), 'E9 a tall object with a known height (the 1.6 m reading lamp) can hide a person; the 0.45 m table cannot');

/* ------------------------------------------------------------------ F: doors ------------------------------------------------------------------ */
// After a render of the-last-key: the prompt never said the hall door was open nor where it was in the frame, and the model drew a shut door beside the woman who
// had to walk out through it. A door's state is data; every camera names the ways through it sees (side of the frame, how far back, open or shut).

const DOORED = clone(ROOM);
DOORED.openings = DOORED.openings.map((o) => (o.id === 'HALL-DOOR' ? { ...o, state: 'open' } : o));
ok(!S.spaceProblems({ id: 'LOC-D', space: DOORED, core: 'a room' }).length, `F1 a door may carry state open (${S.spaceProblems({ id: 'LOC-D', space: DOORED, core: 'a room' }).join(' | ')})`);
const badState = clone(ROOM); badState.openings[0].state = 'wide';
const archState = clone(CORRIDOR); archState.openings.push({ id: 'ARCH', kind: 'archway', what: 'the archway to the gym', side: 'east', state: 'open' });
ok(S.spaceProblems({ id: 'LOC-D', space: badState, core: 'a room' }).some((m) => /state must be open, closed, ajar/.test(m)) && S.spaceProblems({ id: 'LOC-C', space: archState, core: 'c' }).some((m) => /a archway has no state/.test(m)), 'F1 a state that is not open / closed / ajar, or a state on an archway, is refused');

const lookSouth = { at: [2.5, 4.4], looks: 'south', height: 'h' };
ok(/; the door to the hall, standing open, in the middle of the frame in the background$/.test(S.cameraShot(DOORED, lookSouth, {}).text), `F2 a camera that sees the open door says where it is and that it stands open (${S.cameraShot(DOORED, lookSouth, {}).text})`);
ok(/; the door to the hall, in the middle of the frame in the background$/.test(S.cameraShot(ROOM, lookSouth, {}).text), 'F2 a door with no state given is placed in the frame without a state');
ok(!/; the door to the hall,/.test(S.cameraShot(DOORED, { at: [2.5, 0.8], looks: 'north', height: 'h' }, {}).text), 'F2 a door behind the camera is not named in the picture (the camera may still stand by it)');

const FLAT = {
  orientation: 'compass', size: { width: 5.5, depth: 4.5 }, shape: 'a living room',
  sides: { north: 'tall windows', east: 'a plain wall with the door to the hall', south: 'a low sideboard of photographs', west: 'bookshelves' },
  openings: [{ id: 'HALL-DOOR', kind: 'door', what: 'the door to the hall', side: 'east', along: 'south', state: 'open' }],
  objects: [{ id: 'ARMCHAIR', what: 'the old armchair', at: [4.5, 3.3], size: [0.85, 0.85], fixed: false, blocks: true }],
  zones: [{ id: 'MID', what: 'the middle', at: 'C', use: 'stand' }], lights: [{ kind: 'key', source: 'a lamp', from: 'north', quality: 'q' }], views: { establishing: { at: 'S', looks: 'north' } },
};
const sideCam = { at: [5.0, 3.6], looks: [4.25, 1.55], height: 'at eye level' };
ok(/; the door to the hall, standing open, at the left edge of the frame in the middle ground$/.test(S.cameraShot(FLAT, sideCam, {}).text), `F3 the-last-key two-shot: the open door in the wall running away on the left, at the edge, 2.5 m deep of the 3.8 m to the far wall (middle ground) (${S.cameraShot(FLAT, sideCam, {}).text})`);
ok(!/the door to the hall,/.test(S.cameraShot(FLAT, sideCam, {}, { lens: '50mm' }).text), 'F3 a 50 mm from the same place does not see the door: it is not named');
const atDoor = S.placePeople(FLAT, [{ who: 'CHAR-ANNA', at: 'HALL-DOOR', side: 'west', dist: 0.5, facing: 'east' }, { who: 'CHAR-BEN', at: [3.5, 2.3], facing: 'CHAR-ANNA' }]);
ok(/; the door to the hall, standing open, at the left edge of the frame beside @CHAR-ANNA$/.test(S.cameraShot(FLAT, sideCam, atDoor).text), `F3 a person standing at the door places it: beside her, not a distance in metres (${S.cameraShot(FLAT, sideCam, atDoor).text})`);
const gCam = { at: 'HALL-DOOR', side: 'north', dist: 1.3, looks: 'CHAR-ANNA', height: 'h' };
ok(/the door to the hall, standing open, (?:on the left|at the left edge) of the frame beside @CHAR-ANNA/.test(S.cameraShot(FLAT, gCam, atDoor, { lens: '50mm' }).text), 'F3 her profile at the door: the door beside her (the first version said "close to the camera" because it was 1.35 m away)');
const walkOut = S.cutShot(FLAT, { at: [1.0, 0.9], looks: 'north-east', height: 'h', to: { at: [3.2, 0.75], looks: 'HALL-DOOR' } }, {}, {});
ok(/ending on the door to the hall, standing open$/.test(walkOut.text), `F6 a camera that moves to end on a door says it stands open (${walkOut.text})`);

const doorSheet = { scene: 'S2', beat: 1, origin: 'ai', why: 'w', positions: pair, doors: [{ id: 'HALL-DOOR', state: 'closed' }, { id: 'HALL-DOOR', state: 'open', beat: 3 }], design: { setups: [{ id: 'DS', shows: 's', ...lookSouth }] } };
ok(!S.stagingSpaceProblems(doorSheet, sc2, DOORED).length, `F4 a staging sheet may shut a door and open it during a beat (${S.stagingSpaceProblems(doorSheet, sc2, DOORED).join(' | ')})`);
ok(S.doorsOf(DOORED, S.peopleAt(DOORED, [doorSheet], 'S2', 3).people)['HALL-DOOR'] === 'closed' && S.doorsOf(DOORED, S.peopleAt(DOORED, [doorSheet], 'S2', 4).people)['HALL-DOOR'] === 'open', 'F4 shut until beat 3 ends, open from beat 4 (the same rule as a walk)');
ok(Object.keys(S.peopleAt(DOORED, [doorSheet], 'S2', 4).people).sort().join() === 'CHAR-ANNA,CHAR-BEN', 'F4 the door state travels with the people of a moment but is never a person');
ok(/shut, in the middle of the frame/.test(S.cameraShot(DOORED, lookSouth, S.peopleAt(DOORED, [doorSheet], 'S2', 2).people).text), 'F4 the printed words follow the staging: shut before it is opened');
const late = issues(DOORED, [doorSheet], [cut({ setup: 'DS', beats: [5, 5], characters: [] })]);
ok(late.fails.some((m) => /set-up DS prints .*shut.* but at the start of this cut it would be .*standing open/.test(m)), `F4 a set-up whose words say shut cannot be used once the door is open: the words would be false (${late.fails.join(' | ')})`);
const badDoors = { ...doorSheet, doors: [{ id: 'NOPE', state: 'open' }, { id: 'HALL-DOOR', state: 'wide' }, { id: 'HALL-DOOR', state: 'open', beat: 99 }, { id: 'HALL-DOOR', state: 'open', who: 'x' }] };
const bd = S.stagingSpaceProblems(badDoors, sc2, DOORED);
ok(bd.some((m) => /doors\[1\]: id NOPE is not an opening/.test(m)) && bd.some((m) => /doors\[2\]: state must be/.test(m)) && bd.some((m) => /doors\[3\]: beat must be/.test(m)) && bd.some((m) => /doors\[4\]: unknown field "who"/.test(m)), `F4 an unknown door, a wrong state, a beat outside the scene and an unknown field are refused (${bd.join(' | ')})`);
const archSheet = { scene: 'S3', beat: 1, origin: 'ai', why: 'w', positions: [{ who: 'CHAR-ANNA', at: 'C', facing: 'north' }], doors: [{ id: 'ARCH', state: 'open' }] };
const archSpace = clone(CORRIDOR); archSpace.openings.push({ id: 'ARCH', kind: 'archway', what: 'the archway to the gym', side: 'east' });
ok(S.stagingSpaceProblems(archSheet, sc3, archSpace).some((m) => /ARCH is a archway: only door/.test(m)), 'F4 an archway cannot be opened or shut');
ok(ST.describeStaging({ ...doorSheet, positions: pair.map((p) => ({ ...p, place: '' })) }).includes('| doors: HALL-DOOR closed; HALL-DOOR open during beat 3'), 'F4 the author sheet shows the door changes');

const locLines = S.locationSpaceLines({ ...LIVING, space: { ...clone(LIVING.space), openings: LIVING.space.openings.map((o) => (o.id === 'HALL-DOOR' ? { ...o, state: 'open' } : o)) } }).join('\n');
ok(/the door to the hall \(door, in the south side, leading to the hall, standing open\)/.test(locLines), 'F5 the location image is told the door stands open');
ok(!/standing open|shut/.test(S.locationSpaceLines(LIVING).join('\n')), 'F5 a location with no door state prints none (as before)');

const aimedAt = S.cameraShot(DOORED, { at: [2.5, 4.4], looks: 'HALL-DOOR', height: 'h' }, {}).text;
ok(/looking toward the door to the hall, standing open/.test(aimedAt) && !/; the door to the hall,/.test(aimedAt), `F2 a camera aimed at the door names it once, with its state (${aimedAt})`);
const move = S.cutShot(DOORED, { ...lookSouth, to: { at: [2.5, 4.4], looks: 'west' } }, {}, {});
ok(/; the door to the hall, standing open, in the middle of the frame in the background; the camera turns where it stands/.test(move.text), `F6 a moving camera names the door it starts on, then the move (${move.text})`);
const fixedEdges = S.cameraShot(CORRIDOR, { at: 'ENTRANCE', side: 'north', looks: 'north', height: 'h' }, {});
ok(fixedEdges.text === `${fixedEdges.textNoEdges}; tall windows over the yard on the left of the frame and navy lockers and classroom doors on the right` && /the stairwell door, in the middle of the frame in the background$/.test(fixedEdges.textNoEdges), `F6 the walls at the edges come last, after the doors; a moving camera drops only those walls (${fixedEdges.text})`);

// G: scene objects (render of the-last-key, 2026-11-08: the keys he picked up stayed drawn on the table as well, from the location image; the mug she set down
// vanished, because no cut after the opening named it)
const TABLED = clone(FLAT);
TABLED.objects.push({ id: 'COFFEE-TABLE', what: 'the low wooden coffee table', at: 'C', size: [0.6, 1.1], height: 0.45, fixed: false, blocks: true });
const sc9 = { id: 'S9', location: 'LOC-F', characters: ['CHAR-ANNA', 'CHAR-BEN'], beats: Array.from({ length: 12 }, () => ({ text: 'x' })) };
const thingsSheet = {
  scene: 'S9', beat: 1, origin: 'ai', why: 'w',
  positions: [{ who: 'CHAR-ANNA', at: [1.5, 2.25], facing: 'east' }, { who: 'CHAR-BEN', at: [4.0, 2.25], facing: 'west' }],
  items: [
    { what: 'a mug of tea', at: 'CHAR-ANNA', moves: [{ beat: 3, to: 'COFFEE-TABLE' }] },
    { what: 'a ring of house keys', at: 'COFFEE-TABLE', moves: [{ beat: 5, to: 'CHAR-BEN' }] },
  ],
};
const thingsAt = (b) => { const P = S.peopleAt(TABLED, [thingsSheet], 'S9', b).people; return S.itemsAt(TABLED, [thingsSheet], 'S9', b, P); };
const fmt = (xs) => xs.map((x) => (x.holder ? `${x.what}@${x.holder}` : `${x.what} ${x.on}`)).join(' | ');
ok(fmt(thingsAt(3)) === 'a mug of tea@CHAR-ANNA | a ring of house keys on the low wooden coffee table', `G1 when beat 3 starts the mug is still in her hands, the keys on the table (${fmt(thingsAt(3))})`);
ok(fmt(thingsAt(4)) === 'a mug of tea on the low wooden coffee table | a ring of house keys on the low wooden coffee table', `G1 from beat 4 the mug is on the table (${fmt(thingsAt(4))})`);
ok(fmt(thingsAt(6)) === 'a mug of tea on the low wooden coffee table | a ring of house keys@CHAR-BEN', `G1 from beat 6 the keys are in his hand and the mug stays on the table (${fmt(thingsAt(6))})`);
ok(!S.stagingSpaceProblems(thingsSheet, sc9, TABLED).length, `G1 a sheet with scene objects that are taken and put down is valid (${S.stagingSpaceProblems(thingsSheet, sc9, TABLED).join(' | ')})`);

const gCut = (o) => ({ size: 'wide', lens: '24mm', characters: ['CHAR-ANNA', 'CHAR-BEN'], ...o });
const itemsText = (c, b0, b1 = b0) => {
  const P0 = S.peopleAt(TABLED, [thingsSheet], 'S9', b0).people;
  const P1 = S.peopleAt(TABLED, [thingsSheet], 'S9', b1 + 1).people;
  return S.cutItemsText(TABLED, { at: [2.75, 0.4], looks: 'north', height: 'h' }, c, { P0, P1, I0: S.itemsAt(TABLED, [thingsSheet], 'S9', b0, P0), I1: S.itemsAt(TABLED, [thingsSheet], 'S9', b1 + 1, P1), ids: ['CHAR-ANNA', 'CHAR-BEN'] });
};
const late6 = itemsText(gCut({}), 6);
ok(/a mug of tea on the low wooden coffee table, in the middle of the frame/.test(late6) && /a ring of house keys, held by @CHAR-BEN/.test(late6), `G2 a wide cut names the mug on the table in the middle of the frame and the keys in his hand (${late6})`);
ok(!/held by @CHAR-BEN/.test(itemsText(gCut({ characters: ['CHAR-ANNA'] }), 6)), 'G2 an object in the hands of someone the cut does not list is not named (they are not in the picture)');
ok(itemsText(gCut({ size: 'close' }), 6) === '' && itemsText(gCut({ size: 'extreme-close' }), 6) === '', 'G2 a close shot gets no sentence: its words are the author\'s');
ok(itemsText(gCut({}), 6).indexOf('mug') < itemsText(gCut({}), 6).indexOf('keys'), 'G2 the objects are named left to right across the picture');
const taken = itemsText(gCut({}), 5, 5);
ok(/a ring of house keys, on the low wooden coffee table, in the middle of the frame when the shot starts and held by @CHAR-BEN when it ends/.test(taken), `G3 an object taken during the cut is named where it starts and where it ends (${taken})`);
const atAnna = (c, b0) => {
  const P0 = S.peopleAt(TABLED, [thingsSheet], 'S9', b0).people;
  const P1 = S.peopleAt(TABLED, [thingsSheet], 'S9', b0 + 1).people;
  return S.cutItemsText(TABLED, { at: [1.5, 0.4], looks: 'north', height: 'h' }, c, { P0, P1, I0: S.itemsAt(TABLED, [thingsSheet], 'S9', b0, P0), I1: S.itemsAt(TABLED, [thingsSheet], 'S9', b0 + 1, P1), ids: ['CHAR-ANNA', 'CHAR-BEN'] });
};
const putDown = atAnna({ size: 'medium', lens: '50mm', characters: ['CHAR-ANNA'] }, 3);
ok(putDown === 'a mug of tea, held by @CHAR-ANNA when the shot starts', `G3 an object put down out of this picture is named as held only when the shot starts, never as held all along (${putDown})`);
ok(atAnna({ size: 'medium', lens: '50mm', characters: ['CHAR-ANNA'] }, 2) === 'a mug of tea, held by @CHAR-ANNA', 'G3 an object that does not move in the cut is named without a time');
ok(atAnna({ size: 'medium', lens: '50mm', characters: ['CHAR-ANNA'], performance: [{ who: 'CHAR-ANNA', partial: true }] }, 2) === '', 'G3 what a person seen only in part holds is not named (a shoulder shows no hands)');
const noThings = { ...thingsSheet, items: [] };
ok(S.cutItemsText(TABLED, { at: [2.75, 0.4], looks: 'north', height: 'h' }, gCut({}), { P0: {}, P1: {}, I0: [], I1: [], ids: [] }) === '' && !S.itemsAt(TABLED, [noThings], 'S9', 6, {}).length, 'G3 a scene with no scene objects adds nothing (films without items keep their prompts)');

const DRESSED = Object.assign(clone(TABLED), { [S.DRESSING]: ['a coat thrown over the armchair, a ring of house keys on the coffee table'] });
const dressedProbs = S.stagingSpaceProblems(thingsSheet, sc9, DRESSED);
ok(dressedProbs.some((m) => /items\[2\]: a ring of house keys is a scene object .* shows it too \("a ring of house keys on the coffee table"\)/.test(m)) && !dressedProbs.some((m) => /items\[1\]/.test(m)), `G4 a scene object that the location image also shows is refused (it would be drawn twice); the mug, not in the image, passes (${dressedProbs.join(' | ')})`);
const coatOnly = Object.assign(clone(TABLED), { [S.DRESSING]: ['a glass vase of dried flowers on the sideboard'] });
ok(!S.stagingSpaceProblems({ ...thingsSheet, items: [{ what: 'a glass of water', at: 'COFFEE-TABLE' }] }, sc9, coatOnly).length, 'G4 one shared word (glass) is not the same object');
const badThings = { ...thingsSheet, items: [{ what: 'a mug of tea', at: 'CHAR-ANNA', moves: [{ beat: 99, to: 'NOPE' }, { beat: 2, to: 'CHAR-BEN', how: 'x' }] }, { id: 'COFFEE-TABLE', at: 'S', moves: [{ beat: 2, to: 'C' }] }, { what: 'the keys on the left', at: 'C', colour: 'red' }] };
const bt = S.stagingSpaceProblems(badThings, sc9, TABLED);
ok(bt.some((m) => /items\[1\]\.moves\[1\]: beat must be/.test(m)) && bt.some((m) => /items\[1\]\.moves\[1\]: to must be/.test(m)) && bt.some((m) => /items\[1\]\.moves\[2\]: unknown field "how"/.test(m)) && bt.some((m) => /items\[2\]\.moves\[1\]: an object of the space is moved by its at/.test(m)) && bt.some((m) => /items\[3\]: unknown field "colour"/.test(m)) && bt.some((m) => /items\[3\]\.what says "left"/.test(m)), `G4 a bad beat or target, unknown fields, moves on an object of the space and left / right in what are refused (${bt.join(' | ')})`);
ok(ST.describeStaging({ ...thingsSheet, positions: thingsSheet.positions.map((p) => ({ ...p, place: '' })) }).includes('| scene objects: a mug of tea at CHAR-ANNA, beat 3: to COFFEE-TABLE; a ring of house keys at COFFEE-TABLE, beat 5: to CHAR-BEN'), 'G5 the author sheet shows where each scene object goes');

// H  frame people (pin source/frame-people.json, app patch 2026-12-02): every listed person gets a side of the frame from the same geometry
const H_CAM = { at: [2.75, 0.4], looks: 'north', height: 'h' };
const peopleText = (c, b0, spec = H_CAM) => {
  const P0 = S.peopleAt(TABLED, [thingsSheet], 'S9', b0).people;
  const P1 = S.peopleAt(TABLED, [thingsSheet], 'S9', b0 + 1).people;
  return S.cutPeopleText(TABLED, spec, c, { P0, P1, ids: ['CHAR-ANNA', 'CHAR-BEN'], cid: 'X#1' });
};
const h1 = peopleText(gCut({}), 6);
const P6 = S.peopleAt(TABLED, [thingsSheet], 'S9', 6).people;
const fr = S.frameOf(TABLED, S.cameraOf(TABLED, H_CAM, P6), P6, { lens: '24mm' });
const sideA = fr.subjects['CHAR-ANNA']?.side;
ok(h1.text.startsWith('positions in this shot: ') && h1.text.includes(`@CHAR-ANNA ${sideA === 'centre' ? 'in the centre of the frame' : `on the ${sideA} of the frame`}`) && /@CHAR-BEN /.test(h1.text), `H1 a wide cut prints every listed person with the side frameOf gives (${h1.text})`);
ok(fr.order.length < 2 || h1.text.indexOf(`@${fr.order[0]}`) < h1.text.indexOf(`@${fr.order[fr.order.length - 1]}`), 'H1 the people are named left to right across the picture');
ok(peopleText(gCut({ size: 'close', characters: ['CHAR-ANNA'] }), 6).text === '', 'H2 a close shot of one person gets no sentence');
ok(!/CHAR-BEN/.test(peopleText(gCut({ characters: ['CHAR-ANNA'] }), 6).text), 'H2 a person the cut does not list is never placed in the picture');
ok(/@CHAR-ANNA (?:on the|in the centre)/.test(peopleText(gCut({ performance: [{ who: '@CHAR-ANNA', partial: true }] }), 6).text), 'H2 a person seen only in part (a back, a shoulder) is placed too: they are in the picture');
ok(!/@CHAR-ANNA[^;]*(?:facing the camera|back to the camera)/.test(peopleText(gCut({ composition: '@CHAR-ANNA facing the lens' }), 6).text), 'H3 a facing the author\'s words state is not repeated or contradicted');
// H3b KB Tes 3 (024, 025): words that TURN a person ("turning from it to face the camera") get no fixed facing next to them
const hPlain = peopleText(gCut({}), 6);
const hTurn = peopleText(gCut({ composition: '@CHAR-ANNA at the table, turning from it to face the camera' }), 6);
ok(!/@CHAR-ANNA[^;]*(?:facing the camera|back to the camera|in profile)/.test(hTurn.text), `H3b a person the words turn gets no fixed facing (${hTurn.text})`);
ok(S.turnsOf({ action: '@CHAR-ANNA turns to @CHAR-BEN.' }).has('@CHAR-ANNA') && !S.turnsOf({ action: '@CHAR-ANNA looks at @CHAR-BEN, who turns away.' }).has('@CHAR-ANNA') && !S.turnsOf({ composition: "@CHAR-ANNA's head turned slightly" }).size, 'H3b turnsOf: the person who turns, not the one named before, not a possessive');
ok(/@CHAR-BEN/.test(hTurn.text) === /@CHAR-BEN/.test(hPlain.text), 'H3b the other people are placed as before');
const hRev = peopleText(gCut({}), 6, { at: [2.75, 5.6], looks: 'south', height: 'h' });
ok(typeof hRev.text === 'string' && Array.isArray(hRev.warns), `H4 the reverse camera works and returns its warnings (${hRev.text})`);

// I  one door, one name (app patch 2026-12-02, video 003 of the-name-on-the-boat): a wall named after the door in it prints as "the wall with <the door>"
const KITCHEN = { size: { width: 5, depth: 4.5 }, sides: { north: 'the sink under a window', east: 'the refrigerator wall', south: 'the front door with a small window beside it', west: 'the doorway to the mudroom and its row of wooden pegs' },
  openings: [{ id: 'FRONT-DOOR', kind: 'door', what: 'the front door to the porch', side: 'south', along: 'east', state: 'closed' }, { id: 'MUDROOM', kind: 'opening', what: 'the doorway to the mudroom', side: 'west' }],
  objects: [{ id: 'TABLE', what: 'the old wooden kitchen table', at: 'C', size: [1.6, 0.9], height: 0.75, fixed: false, blocks: true }], zones: [{ id: 'Z', what: 'the floor', at: 'C', use: 'eat' }], views: { establishing: { at: 'N', looks: 'south' } } };
const toDoor = S.cameraShot(KITCHEN, { at: 'N', looks: 'FRONT-DOOR', height: 'h' }, {});
ok(!/small window beside it/.test(toDoor.text) && (toDoor.text.match(/front door/g) ?? []).length === 1, `I1 looking at the front door names one front door, never a second one from the wall's name (${toDoor.text})`);
ok(S.backgroundOf(KITCHEN, [2.5, 2], [-1, 0]).text === 'the wall with the doorway to the mudroom and its row of wooden pegs', `I1 the rest of the wall is kept (${S.backgroundOf(KITCHEN, [2.5, 2], [-1, 0]).text})`);
const plates = { scene: 'K1', beat: 1, positions: [], items: [{ what: 'a plate of eggs', at: [3.05, 2.35] }, { what: 'a dropped spoon', at: [0.6, 0.6] }] };
const onTable = S.itemsAt(KITCHEN, [plates], 'K1', 1, {});
ok(onTable[0].on === 'on the old wooden kitchen table' && onTable[1].on === 'on the floor', `I2 an object placed by a point inside the table's footprint is on the table, one outside it on the floor (${onTable.map((x) => x.on).join(' | ')})`);

// I3  video 003: a daughter walks from the mudroom doorway to the shut front door behind her seated mother; the cut must say where from, where to and that the
//     door stays shut, and the cut that does not show her must say she is not in it
const kitchenSheet = { scene: 'K2', beat: 1, positions: [{ who: 'CHAR-CLAIRE', at: 'TABLE', side: 'south', facing: 'north' }, { who: 'CHAR-EMMA', at: 'MUDROOM', side: 'east', dist: 0.5, facing: 'FRONT-DOOR' }],
  moves: [{ beat: 2, who: 'CHAR-EMMA', to: 'FRONT-DOOR', side: 'north', dist: 0.45, facing: 'FRONT-DOOR' }] };
const kP = (b) => S.peopleAt(KITCHEN, [kitchenSheet], 'K2', b).people;
const atClaire = { at: 'CHAR-CLAIRE', side: 'north', dist: 1.8, looks: 'CHAR-CLAIRE', height: 'h' };
const walk = S.cutPeopleText(KITCHEN, atClaire, { size: 'medium', lens: '18mm', characters: ['CHAR-CLAIRE', 'CHAR-EMMA'] }, { P0: kP(2), P1: kP(3), ids: ['CHAR-CLAIRE', 'CHAR-EMMA'], cid: 'K#2' });
ok(/@CHAR-EMMA (?:comes into the frame from the (?:left|right) edge of the frame from the doorway to the mudroom|walks from the doorway to the mudroom)[^;]* to the front door to the porch[^;]*does not open the front door to the porch: it stays shut/.test(walk.text), `I3 the walk says where from, where to, and that the shut door stays shut (${walk.text})`);
const alone = S.cutPeopleText(KITCHEN, { at: 'N', looks: 'FRONT-DOOR', height: 'h' }, { size: 'wide', lens: '28mm', characters: ['CHAR-CLAIRE'] }, { P0: kP(1), P1: kP(1), ids: ['CHAR-CLAIRE', 'CHAR-EMMA'], absent: ['CHAR-CLAIRE', 'CHAR-EMMA'] });
ok(/@CHAR-EMMA is not in the shot, off frame/.test(alone.text) && !/@CHAR-CLAIRE is not in the shot/.test(alone.text), `I3 a person of the segment the cut does not show is plainly out of it (${alone.text})`);
const close1 = S.cutPeopleText(KITCHEN, atClaire, { size: 'close', characters: ['CHAR-CLAIRE'] }, { P0: kP(4), P1: kP(4), ids: ['CHAR-CLAIRE', 'CHAR-EMMA'], absent: ['CHAR-EMMA'] });
ok(close1.text === '@CHAR-EMMA is not in the shot, off frame', `I3 a close shot of one person still says who is not in it (${close1.text})`);

// J  video 012 of the-name-on-the-boat (app patch 2026-12-02): hands, the sleeve of a hand, lettering on one line, a covering that ends opaque, the ground outdoors
const brushSheet = { scene: 'F1', beat: 1, positions: [], items: [{ what: 'the wide brush', at: 'CHAR-PAIGE' }, { what: 'the open can of white paint', at: 'CHAR-EMMA' }, { what: 'the small brush', at: 'CHAR-EMMA', moves: [{ beat: 2, to: 'CHAR-PAIGE' }] }] };
const bP = { 'CHAR-PAIGE': { p: [1, 1] }, 'CHAR-EMMA': { p: [2, 1] } };
const bI = (b) => S.itemsAt(KITCHEN, [brushSheet], 'F1', b, bP);
const pass = S.cutHandsText({ size: 'close', characters: ['CHAR-PAIGE', 'CHAR-EMMA'] }, { I0: bI(2), I1: bI(3), ids: ['CHAR-PAIGE', 'CHAR-EMMA'] });
ok(/the small brush passes from @CHAR-EMMA's hand into @CHAR-PAIGE's hand/.test(pass) && /@CHAR-PAIGE starts with the wide brush in one hand, the other hand free and ends with the wide brush in one hand and the small brush in the other/.test(pass) && /@CHAR-EMMA starts with [^;]* and ends with the open can of white paint in one hand, the other hand free/.test(pass), `J1 a hand-over says who holds what at the start and at the end, close shots too (${pass})`);
ok(S.cutHandsText({ size: 'wide', characters: ['CHAR-PAIGE'] }, { I0: bI(3), I1: bI(3), ids: ['CHAR-PAIGE', 'CHAR-EMMA'] }) === '', 'J1 a wide cut where nothing changes hands gets no hands sentence');
const offGiver = S.cutHandsText({ size: 'close', characters: ['CHAR-PAIGE'] }, { I0: bI(2), I1: bI(3), ids: ['CHAR-PAIGE', 'CHAR-EMMA'] });
ok(/passes from a hand off frame into @CHAR-PAIGE's hand/.test(offGiver) && !/@CHAR-EMMA/.test(offGiver), `J1 a giver the cut does not list is never named (gate performance) (${offGiver})`);
const chars = [{ id: 'CHAR-PAIGE', profile: { visual: 'Her signature outfit is a cream wool coat over tailored neutrals.' } }, { id: 'CHAR-EMMA', profile: { visual: 'a gray tailored blazer' } }];
const insert = S.cutCraftNotes({ size: 'close', seconds: 3, characters: ['CHAR-PAIGE'], composition: 'the bow filling the frame, the navy letters MARGARET ANN along it, the wide brush in the hand of @CHAR-PAIGE', action: '@CHAR-PAIGE drags one long white stroke across MARGARET ANN. The whole name disappears under the wet white.', performance: [{ who: 'CHAR-PAIGE', partial: true }] }, { characters: chars, scene: 'EP02-S1', cid: 'X#5', absent: ['CHAR-PAIGE', 'CHAR-EMMA'] });
ok(/only part of @CHAR-PAIGE is in the shot: @CHAR-PAIGE's own hand and sleeve, exactly as @CHAR-PAIGE's reference shows them/.test(insert.cut.composition) && !/cream|wool|coat/.test(insert.cut.composition), `J2 a hand insert names whose sleeve it is, the garment noun only (colour and cloth are the reference's) (${insert.cut.composition})`);
ok(/@CHAR-EMMA is not in the shot, off frame/.test(insert.cut.composition) && !/@CHAR-PAIGE is not in the shot/.test(insert.cut.composition), 'J2 the people of the segment the insert does not show are out of it');
ok(/the lettering MARGARET ANN is written exactly so, in one single line/.test(insert.cut.composition) && !/"/.test(insert.cut.composition), 'J3 lettering on an object is printed exactly, on one line, without quotes (quoted text reads as speech)');
ok(/solid and opaque[^.]*; when it ends nothing of what was underneath shows through\.$/.test(insert.cut.action) && insert.warns.some((w) => /covers a whole thing in 3 s/.test(w)), `J4 a covering ends opaque, and a whole name covered in 3 s is warned (${insert.warns.join(' | ')})`);
const plain = { size: 'medium', characters: ['CHAR-EMMA'], composition: '@CHAR-EMMA looks down at the can', action: 'She does not look up.' };
ok(S.cutCraftNotes(plain, { characters: chars, absent: ['CHAR-EMMA'] }).cut === plain, 'J5 a cut with nothing to add is returned unchanged');
const OUT = Object.assign(clone(KITCHEN), { [S.OUTDOOR]: true });
ok(S.itemsAt(OUT, [{ scene: 'O1', beat: 1, positions: [], items: [{ what: 'a can of red paint', at: [0.6, 0.6] }] }], 'O1', 1, {})[0].on === 'on the ground', 'J6 an object lying outdoors is on the ground, not on the floor');

// K  KB Test 2026-12-02 (the-name-on-the-sign, 36 renders): partial people only in close shots, a sign named without its words is warned
const wideP = S.cutCraftNotes({ size: 'wide', seconds: 3, characters: ['CHAR-PAIGE', 'CHAR-EMMA'], composition: '@CHAR-PAIGE far off at the counter, a plate in her hand', action: '@CHAR-EMMA sets the plate down.', performance: [{ who: 'CHAR-PAIGE', partial: true }, { who: 'CHAR-EMMA', partial: true }] }, { characters: chars, absent: [] });
ok(!/only part of/.test(wideP.cut.composition ?? ''), `K1 a wide cut never says only part of a person is in the shot, even with a hand in the text (${wideP.cut.composition})`);
const signNoWords = S.cutCraftNotes({ size: 'wide', seconds: 4, characters: ['CHAR-PAIGE'], composition: 'the long sign above the door, freshly lettered in crooked red', action: '@CHAR-PAIGE looks up at the new name.' }, { characters: chars, cid: 'K#2' });
ok(signNoWords.warns.some((w) => /sign's lettering without its words/.test(w)), 'K2 a sign shown with its lettering but without the words is warned');
const signWords = S.cutCraftNotes({ size: 'wide', seconds: 4, characters: ['CHAR-PAIGE'], composition: 'the long sign above the door reads RUTH’S KITCHEN in crooked red', action: '@CHAR-PAIGE looks up.' }, { characters: chars, cid: 'K#3' });
ok(!signWords.warns.length, 'K2 a sign whose words are spelled is not warned');

// K3  KB Tes 3 (2026-12-03): a pick-up from a surface is not "starts with both hands empty"; a held thing loses the place in its name
const traySheet = { scene: 'F1', beat: 1, positions: [], items: [{ what: 'a cardboard tray of two cups on his car roof', at: [2, 2], moves: [{ beat: 2, to: 'CHAR-PAIGE' }] }] };
const tI = (b) => S.itemsAt(KITCHEN, [traySheet], 'F1', b, bP);
const pick = S.cutHandsText({ size: 'close', characters: ['CHAR-PAIGE'] }, { I0: tI(2), I1: tI(3), ids: ['CHAR-PAIGE', 'CHAR-EMMA'] });
ok(/@CHAR-PAIGE picks up a cardboard tray of two cups during the shot/.test(pick) && !/both hands empty|on his car roof/.test(pick), `K3 a pick-up is said as a pick-up, without the old place (${pick})`);
const drop = S.cutHandsText({ size: 'close', characters: ['CHAR-PAIGE'] }, { I0: tI(3), I1: tI(2), ids: ['CHAR-PAIGE', 'CHAR-EMMA'] });
ok(/@CHAR-PAIGE puts down a cardboard tray of two cups during the shot/.test(drop) && !/both hands empty/.test(drop), `K3 a put-down is said as a put-down (${drop})`);
ok(S.heldName('a cardboard tray of two cups on his car roof') === 'a cardboard tray of two cups' && S.heldName('a photo in a silver frame') === 'a photo in a silver frame' && S.heldName('the open can of white paint') === 'the open can of white paint', 'K3 heldName drops only a place, never a description');

// AX  the 180-degree rule across a scene (app patch 2026-12-04, IDEA_03_12_01: 70 of 328 segments filmed a pair from both sides of the line)
const axCtx = { sp: ROOM, entries: [talkSheet], scene: sc2, ids: sc2.characters, setupsByScene: { S2: talkSheet.design.setups } };
const axCut = (setup, o = {}) => ({ beats: [1, 1], setup, size: 'medium', characters: ['CHAR-ANNA', 'CHAR-BEN'], performance: [], eyeline: '@CHAR-ANNA looks at @CHAR-BEN; @CHAR-BEN looks at @CHAR-ANNA', ...o });
const OBL = { id: 'OBL', shows: 'her over his left shoulder', over: 'CHAR-BEN', shoulder: 'left', toward: 'CHAR-ANNA', height: 'at eye level' };
const axCtx2 = { ...axCtx, setupsByScene: { S2: [...talkSheet.design.setups, OBL] } };
const ax1 = S.sceneAxisIssues({ id: 'E01-30', cuts: [axCut('OA'), axCut('OB')] }, axCtx, new Map());
ok(!ax1.fails.length && ax1.sides.length === 1, `AX1 over her left shoulder, then over his right shoulder: one side of the line, no failure (${ax1.fails.join(' | ')})`);
const ax2 = S.sceneAxisIssues({ id: 'E01-31', cuts: [axCut('OA'), axCut('OBL')] }, axCtx2, new Map());
ok(ax2.fails.some((m) => /E01-31#2: the camera crosses the line between @CHAR-ANNA and @CHAR-BEN \(180-degree rule\)/.test(m)), `AX2 over her left shoulder, then over his LEFT shoulder: the camera crossed the line, refused (${ax2.fails.join(' | ')})`);
const axState = new Map();
S.sceneAxisIssues({ id: 'E01-32', cuts: [axCut('OA')] }, axCtx2, axState);
ok(S.sceneAxisIssues({ id: 'E01-33', cuts: [axCut('OBL')] }, axCtx2, axState).fails.length === 1, 'AX3 the side is kept across segments of one scene: the next segment that crosses is refused');
ok(!S.sceneAxisIssues({ id: 'E01-34', cuts: [axCut('OA'), axCut('OBL', { size: 'wide' })] }, axCtx2, new Map()).fails.length, 'AX4 a wide shot may set a new side (it shows the room again)');
ok(S.eyelinePairs({ eyeline: '@CHAR-ANNA looks frame-right, away from @CHAR-BEN; @CHAR-BEN looks past @CHAR-ANNA at the door' }, sc2.characters).length === 0 && S.eyelinePairs({ eyeline: '@CHAR-ANNA looks up at @CHAR-BEN\'s face' }, sc2.characters).length === 1, 'AX5 only a look AT someone joins a pair ("away from", "past" do not)');
ok(S.sceneAxisIssues({ id: 'E01-35', cuts: [axCut('OA', { eyeline: '@CHAR-ANNA looks at the door' }), axCut('OBL', { eyeline: '@CHAR-ANNA looks at the door' })] }, axCtx2, new Map()).fails.length === 0, 'AX6 people who do not look at each other make no line');

// AX7 established 180-degree line holds on subsequent cuts of the same scene even when eyeline is omitted
const axState2 = new Map();
S.sceneAxisIssues({ id: 'E01-36', cuts: [axCut('OA')] }, axCtx2, axState2);
ok(S.sceneAxisIssues({ id: 'E01-37', cuts: [axCut('OBL', { eyeline: 'looks down at the floor' })] }, axCtx2, axState2).fails.length === 1, 'AX7 crossing the established 180-degree line fails even when eyeline omits the pair');

// SO  screen order across a segment boundary (PAM test the-spare-key 010 → 011, 2026-12-08: Daniel left of Grace at the end of 010, right of her at the start of 011)
// two people who do not look at each other (no 180-degree pair), seen from the south and then from the north: their order across the frame flips
// cameras pulled back against the south / north walls, a 24mm lens: from the south Anna is left of Ben, from the north she is right of him
const SOUTH = [2.5, 0.2];
const NORTH = [2.5, 4.8];
const soCut = (at, looks, o = {}) => ({ beats: [1, 1], setup: 'new', view: { at, looks, height: 'at eye level' }, size: 'medium', lens: '24mm', characters: ['CHAR-ANNA', 'CHAR-BEN'], performance: [], eyeline: 'they look down at the floor', ...o });
const soRun = (second, firstOfNext = true) => {
  const st = new Map();
  S.sceneAxisIssues({ id: 'E01-50', cuts: [soCut(SOUTH, 'north')] }, axCtx, st);
  return firstOfNext ? S.sceneAxisIssues({ id: 'E01-51', cuts: [second] }, axCtx, st).fails : S.sceneAxisIssues({ id: 'E01-50', cuts: [soCut(SOUTH, 'north'), second] }, axCtx, new Map()).fails;
};
const so1 = soRun(soCut(NORTH, 'south'));
ok(so1.some((m) => /E01-51#1: @CHAR-ANNA and @CHAR-BEN swap sides of the frame from E01-50#1, the last shot of the segment before/.test(m)), `SO1 two still people swapping sides at the first cut of the next segment are refused (${so1.join(' | ')})`);
ok(!soRun(soCut(NORTH, 'south', { size: 'wide' })).length, 'SO2 a wide shot at the start of the next segment shows the room again: valid');
ok(!soRun(soCut(NORTH, 'south', { note: 'we cross the line on purpose: the camera goes behind them' })).length, 'SO3 a crossing said in the note is valid');
ok(!soRun(soCut(NORTH, 'south'), false).some((m) => /swap sides of the frame from/.test(m)), 'SO4 inside one segment the swap stays a warning of segmentSpaceIssues, not this refusal');
ok(!soRun(soCut(SOUTH, 'north')).length, 'SO5 the same side at the next segment is valid');
// SO6 the-spare-key 010: two people both "on the left of the frame" were told apart only by distance, the model drew them in the other left-to-right order
{
  const sheetSide = { scene: 'S2', beat: 1, origin: 'ai', why: 'w', positions: [{ who: 'CHAR-ANNA', at: [2.9, 1.8], facing: 'north' }, { who: 'CHAR-BEN', at: [2.4, 3.8], facing: 'south' }], design: { setups: [] } };
  const PS = S.peopleAt(ROOM, [sheetSide], 'S2', 1).people;
  const t = S.cutPeopleText(ROOM, { at: [3.6, 0.2], looks: 'north', height: 'h' }, { size: 'wide', lens: '24mm', characters: ['CHAR-ANNA', 'CHAR-BEN'], performance: [] }, { P0: PS, P1: PS, ids: ['CHAR-ANNA', 'CHAR-BEN'] }).text;
  ok(/@CHAR-ANNA on the left of the frame[^;]*nearest the camera; @CHAR-BEN on the left of the frame[^;]*further back, smaller in the frame, to the right of @CHAR-ANNA$/.test(t), `SO6 two people on one side are also told apart left to right (${t})`);
  // SO7 the-recipe-box 008, 009: the author's composition gave Lena a side, the sentence then said "Lena seated" with no side next to "Rosa seated, on the left"
  // and the model sat them on both sides of the bed: with two or more people everyone's side is said
  const t2 = S.cutPeopleText(ROOM, { at: [3.6, 0.2], looks: 'north', height: 'h' }, { size: 'wide', lens: '24mm', characters: ['CHAR-ANNA', 'CHAR-BEN'], performance: [], composition: '@CHAR-ANNA on the left of the frame by the window' }, { P0: PS, P1: PS, ids: ['CHAR-ANNA', 'CHAR-BEN'] }).text;
  ok(/@CHAR-ANNA [^;]*on the left of the frame/.test(t2) && /to the right of @CHAR-ANNA/.test(t2), `SO7 a side the author gave is still said when two people share the shot (${t2})`);
}

// G2b / G6 / G7: item frame placement & prop visibility checks
const PROP_ROOM = clone(TABLED);
const propSheet = {
  scene: 'S9', beat: 1, origin: 'ai', why: 'w',
  positions: [{ who: 'CHAR-ANNA', at: [1.5, 2.25], facing: 'east' }, { who: 'CHAR-BEN', at: [4.0, 2.25], facing: 'west' }],
  items: [
    { what: 'a silver teacup', propId: 'PROP-CUP', at: [3.6, 3.0] },
    { what: 'a red folder', propId: 'PROP-FOLDER', at: [1.2, 0.2] },
  ],
};
const propCtx = { sp: PROP_ROOM, entries: [propSheet], scene: sc9, ids: ['CHAR-ANNA', 'CHAR-BEN'], setupsByScene: {} };
const pCupSide = S.cutItemsText(PROP_ROOM, { at: [2.75, 0.4], looks: 'north', height: 'h' }, { size: 'medium', lens: '35mm', characters: ['CHAR-ANNA', 'CHAR-BEN'], composition: 'a silver teacup sits waiting' }, { P0: S.peopleAt(PROP_ROOM, [propSheet], 'S9', 1).people, P1: S.peopleAt(PROP_ROOM, [propSheet], 'S9', 2).people, I0: S.itemsAt(PROP_ROOM, [propSheet], 'S9', 1, {}), I1: S.itemsAt(PROP_ROOM, [propSheet], 'S9', 2, {}), ids: ['CHAR-ANNA', 'CHAR-BEN'] });
ok(/on the right of the frame/.test(pCupSide), `G2b item named without a frame side still gets its computed frame side (${pCupSide})`);
const wrongPropSide = S.segmentSpaceIssues({ id: 'E01-40', scene: 'S9', cuts: [{ beats: [1, 1], setup: 'new', view: { at: [2.75, 0.4], looks: 'north', height: 'h' }, size: 'medium', lens: '35mm', characters: ['CHAR-ANNA', 'CHAR-BEN'], props: ['PROP-CUP'], composition: '@PROP-CUP on the left of the frame', performance: [] }] }, propCtx);
ok(wrongPropSide.fails.some((m) => /put @PROP-CUP on the left of the frame, but .* sits on the right/.test(m)), `G6 item placed on wrong frame side is refused (${wrongPropSide.fails.join(' | ')})`);
const behindProp = S.segmentSpaceIssues({ id: 'E01-41', scene: 'S9', cuts: [{ beats: [1, 1], setup: 'new', view: { at: [2.75, 1.0], looks: 'north', height: 'h' }, size: 'medium', lens: '35mm', characters: ['CHAR-ANNA', 'CHAR-BEN'], props: ['PROP-FOLDER'], composition: '@CHAR-ANNA looking north', performance: [] }] }, propCtx);
ok(behindProp.fails.some((m) => /@PROP-FOLDER is listed in props, but .* outside or behind the frame/.test(m)), `G7 prop listed in cut.props while behind/outside camera is refused (${behindProp.fails.join(' | ')})`);

console.log(failures.length ? `SPACE TEST FAILED (${failures.length}/${checks})\n  ${failures.join('\n  ')}` : `SPACE TEST OK (${checks} checks)`);
process.exitCode = failures.length ? 1 : 0;
