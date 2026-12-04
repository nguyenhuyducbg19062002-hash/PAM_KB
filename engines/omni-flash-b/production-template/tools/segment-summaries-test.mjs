// Tests of tools/segment-summaries.mjs (no film needed): node tools/segment-summaries-test.mjs
import { checkSummary, speechUnits, LABELS } from './segment-summaries.mjs';

let pass = 0;
let fail = 0;
const ok = (c, msg) => { if (c) pass += 1; else { fail += 1; console.log(`  FAIL  ${msg}`); } };

const good = 'Harper ngồi ở bàn giữa quán, hỏi Miles: “Không còn làm ở đó nữa à?” Miles đáp lại bằng giọng cay đắng: “Graham bảo tôi sinh ra để rửa bát.”';
const two = [{ label: null }, { label: null }];

ok(checkSummary(good, two).length === 0, 'a Vietnamese summary that quotes both lines passes');
ok(checkSummary(good, [{ label: null }, { label: null }, { label: null }]).some((f) => /3 spoken line/.test(f)), 'a missing quote is refused');
ok(checkSummary('', two).length === 1, 'an empty summary is refused');
ok(checkSummary('Harper hỏi.', []).some((f) => /too short/.test(f)), 'too short is refused');
ok(checkSummary(`${good} ${'Họ nói chuyện. '.repeat(80)}`, two).some((f) => /too long/.test(f)), 'too long is refused');
ok(checkSummary('Harper sits at the middle table and asks Miles whether he works there anymore, and he says: “Not anymore?”', [{ label: null }]).some((f) => /Vietnamese/.test(f)), 'English prose is refused');
ok(checkSummary(`${good} @CHAR-HARPER-1 đứng dậy.`, two).some((f) => /prompt id/.test(f)), 'a prompt tag is refused');
ok(checkSummary(`${good} CHAR-MILES-2 đứng dậy.`, two).some((f) => /prompt id/.test(f)), 'a delivered id is refused');
ok(checkSummary(`${good}\nThêm một dòng.`, two).some((f) => /line breaks/.test(f)), 'a line break is refused');
const withLabel = [{ label: null }, { label: LABELS.internal_voice }];
ok(checkSummary(good, withLabel).some((f) => /thoại nội tâm/.test(f)), 'an internal-voice line without its label is refused');
ok(checkSummary(good.replace('“Graham bảo tôi sinh ra để rửa bát.”', '“Mình sinh ra để rửa bát.” (thoại nội tâm)'), withLabel).length === 0, 'the label after the quote passes');

// speechUnits: which beats count, and which are heard but not seen
const norm = {
  characters: [{ id: 'CHAR-TESS', name: 'Tess Morgan', aliases: ['Tess'] }],
  scenes: [{ id: 'S1', beats: [
    { n: 1, kind: 'action', text: 'A door opens.' },
    { n: 2, kind: 'line', speaker: 'CHAR-TESS', text: 'Hello.' },
    { n: 3, kind: 'voice', voice: 'internal_voice', speaker: 'CHAR-TESS', text: 'Do not cry.' },
    { n: 4, kind: 'line', speakerLabel: 'CAROL', text: 'Come home.' },
    { n: 5, kind: 'line', speaker: 'CHAR-TESS', text: 'Part two of a long line.', split: { source: 5, part: 2, of: 2 } },
  ] }],
};
const seg = { segmentId: 'E01-01', scene: 'S1', sourceBeats: [1, 4] };
const segPart = { segmentId: 'E01-02', scene: 'S1', sourceBeats: [5, 5] };
const rows = [
  { segmentId: 'E01-01', beat: 3, sourceBeat: 3, kind: 'voice', voice: 'internal_voice', cls: 'internal_voice', channel: null },
  { segmentId: 'E01-01', beat: 4, sourceBeat: 4, kind: 'line', voice: null, cls: 'incidental', channel: 'on_phone' },
];
const u = speechUnits(seg, norm, rows);
ok(u.length === 3 && u[0].label === null && u[0].speaker === 'Tess', 'a line spoken on screen has no label and the character name');
ok(u[1].label === 'thoại nội tâm' && u[2].label === 'qua điện thoại' && u[2].speaker === 'CAROL', 'an internal voice and a phone voice carry their labels');

ok(speechUnits(segPart, norm, rows).length === 1 && speechUnits(segPart, norm, rows)[0].text === 'Part two of a long line.', 'a segment that holds one part of a long line owns that part (beat numbers count the parts), with the short name of the character');

console.log(`segment-summaries: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
