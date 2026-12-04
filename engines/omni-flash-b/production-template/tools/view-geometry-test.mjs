// Tests of the view-geometry checks (skill scripts/viewgeometry.mjs): node tools/view-geometry-test.mjs
// The cases are the plan of E01-07 of "The Dishwasher with the Million-Dollar Taste" (the render that showed the problem) and the cuts that must stay silent.
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const V = await import(pathToFileURL(join(SKILL, 'viewgeometry.mjs')).href);

let pass = 0;
let fail = 0;
const ok = (c, msg) => { if (c) pass += 1; else { fail += 1; console.log(`  FAIL  ${msg}`); } };

const seg = (cuts, extra = {}) => ({
  blocking: 'In @LOC-VOSS at the pass, @CHAR-GRAHAM arrives on the dining-room side of the pass and faces the pass window, @CHAR-MILES stands on the kitchen side of the pass facing him, @CHAR-DANE stands one step to the right of @CHAR-MILES on the kitchen side, and the tray of oysters sits on the pass between them',
  startState: '@CHAR-DANE at the pass on the kitchen side facing @CHAR-MILES; @CHAR-MILES one step to the left of @CHAR-DANE at the pass facing @CHAR-DANE',
  endState: '@CHAR-GRAHAM on the dining-room side of the pass; @CHAR-MILES on the kitchen side of the pass facing @CHAR-GRAHAM; @CHAR-DANE one step to the right of @CHAR-MILES on the kitchen side',
  cuts,
  ...extra,
});
const cut1 = {
  size: 'medium',
  cameraPosition: 'on the dining-room side of the pass, looking through the pass window into the kitchen',
  composition: '@CHAR-GRAHAM in the left foreground arriving at the pass window, @CHAR-MILES in the centre of the frame through the window on the kitchen side, @CHAR-DANE on the right of the frame beside @CHAR-MILES, the tray of oysters on the shelf of the pass between them',
  eyeline: '@CHAR-GRAHAM looks at @CHAR-MILES; @CHAR-MILES looks at @CHAR-GRAHAM; @CHAR-DANE looks at @CHAR-MILES',
  focus: 'on @CHAR-GRAHAM in the foreground, racking to the two men beyond the window',
};
const cut2Bad = {
  size: 'close',
  cameraPosition: 'on the kitchen side of the pass at face height, facing @CHAR-MILES with @CHAR-DANE out of the frame to the right and @CHAR-GRAHAM out of the frame beyond the pass window',
  composition: "@CHAR-MILES's face centred, the edge of the pass soft in the lower foreground, the glowing dining room and a long table blurred beyond the window behind him",
  eyeline: '@CHAR-MILES looks at @CHAR-GRAHAM off frame and then toward the long table beyond the window',
  focus: 'on @CHAR-MILES, the dining room soft behind him',
};
// the same close-up written from the dining-room side: the kitchen behind him, Dane on the left of the frame
const cut2Good = {
  size: 'close',
  cameraPosition: 'on the dining-room side of the pass at face height, looking through the pass window at @CHAR-MILES with @CHAR-DANE out of the frame to the left',
  composition: "@CHAR-MILES's face centred, the edge of the pass soft in the lower foreground, the steel shelves and hanging pots of the kitchen line blurred behind him",
  eyeline: '@CHAR-MILES looks at @CHAR-GRAHAM off frame',
  focus: 'on @CHAR-MILES, the kitchen line soft behind him',
};

// helpers
ok(V.sideOf('on the dining-room side of the pass, looking through')?.zone === 'dining room', 'sideOf reads "on the dining-room side of the pass"');
ok(V.sideOf('on the kitchen side of the pass at face height')?.divider === 'pass', 'sideOf reads the divider');
ok(V.sideOf('in the corner of the room') === null, 'no side words, no side');
const people = V.zonesOfPeople([seg([]).blocking]);
ok(people.get('@CHAR-GRAHAM') === 'dining room' && people.get('@CHAR-MILES') === 'kitchen' && people.get('@CHAR-DANE') === 'kitchen', 'zonesOfPeople: Graham dining room, Miles and Dane kitchen (the subject of each clause)');
ok(V.zonesOfPeople(['@CHAR-A on the left side of the table', '@CHAR-A on the right side of the table']).size === 0, 'a person given two sides is left out');
ok(V.faceSubject(cut2Bad) === '@CHAR-MILES' && V.faceSubject(cut1) === null, 'faceSubject: one named face, or none');
ok(V.frameSides(cut1).get('@CHAR-DANE') === 'right' && V.frameSides(cut2Bad).get('@CHAR-DANE') === 'right', 'frameSides: Dane right in cut 1 and "out of the frame to the right" in cut 2');
ok(V.frameSides(cut2Bad).get('@CHAR-MILES') === undefined, 'frameSides: a side belongs to the tag it follows, not to the tag before it');
ok(V.frameSides(cut2Good).get('@CHAR-DANE') === 'left', 'frameSides: out of the frame to the left');
ok(V.gazeTargets(cut2Bad.eyeline).get('@CHAR-MILES')?.[0] === '@CHAR-GRAHAM', 'gazeTargets: Miles looks at Graham');

// the problem of E01-07
const bad = V.viewGeometryIssues(seg([cut1, cut2Bad]));
ok(bad.length === 2 && bad.every((i) => i.cut === 2), 'E01-07 as written: two problems, both in cut 2');
ok(bad.some((i) => /dining room is put behind @CHAR-MILES's face/.test(i.msg)), 'the dining room behind the face of a man who looks into the dining room');
ok(bad.some((i) => /camera crossed the pass/.test(i.msg) && /@CHAR-DANE/.test(i.msg)), 'a reverse angle that keeps Dane on the right of the frame');

// the same cut written correctly
ok(V.viewGeometryIssues(seg([cut1, cut2Good])).length === 0, 'the close-up from the dining-room side, kitchen behind him, Dane on the left: silent');
// silent where a fact is missing or the reading is open
ok(V.viewGeometryIssues(seg([cut1, { ...cut2Bad, eyeline: '@CHAR-MILES looks down at the tray' }])).filter((i) => /behind/.test(i.msg)).length === 0, 'no eyeline target across the divider: no "behind" problem');
ok(V.viewGeometryIssues(seg([cut1, { ...cut2Bad, size: 'medium', composition: '@CHAR-MILES over the shoulder, the dining room behind him' }])).filter((i) => /behind/.test(i.msg)).length === 0, 'a medium shot without a named face: silent');
ok(V.viewGeometryIssues(seg([cut1, { ...cut2Bad, cameraPosition: 'on the dining-room side of the pass, looking into the kitchen', composition: cut2Bad.composition }])).filter((i) => /crossed/.test(i.msg)).length === 0, 'the camera did not cross the pass: no reverse problem');
ok(V.viewGeometryIssues({ cuts: [cut2Bad] }).length === 0, 'a segment without side words in blocking / startState / endState: silent');
// a man in the kitchen who looks at a cook in the kitchen may have the dining room behind him
ok(V.viewGeometryIssues(seg([{ ...cut2Bad, eyeline: '@CHAR-MILES looks at @CHAR-DANE' }])).length === 0, 'looking at someone on his own side: the dining room behind him is possible');
ok(V.viewGeometryOn({ viewGeometry: 1 }) && !V.viewGeometryOn({}) && !V.viewGeometryOn({ viewGeometry: 0 }), 'the pin: on only with viewGeometry >= 1');

console.log(`view-geometry: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
