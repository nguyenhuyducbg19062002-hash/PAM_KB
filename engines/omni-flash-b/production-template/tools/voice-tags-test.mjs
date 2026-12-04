// node tools/voice-tags-test.mjs — the form rules of the ElevenLabs v3/v4 emotion tags of voice-overlay.xlsx (tools/voice-tags.mjs). No engine, no files.
import { RECOMMENDED, checkTaggedLine, checkVoiceTags, hasTags, keyedRows, nameWords, stripTags } from './voice-tags.mjs';

let pass = 0; let fail = 0;
const ok = (cond, msg) => { if (cond) pass += 1; else { fail += 1; console.log(`FAIL  ${msg}`); } };
const names = nameWords([{ name: 'Elena Vance', aliases: ['Ms. Vance'] }, { name: 'Marcus Miller', aliases: [] }]);
const SRC = "You're my assistant, Elena. Nothing more.";
const c = (t, src = SRC) => checkTaggedLine(t, src, names);

/* strip / has */
ok(stripTags(`[cold, whispering] ${SRC}`) === SRC, 'stripTags returns the plain line');
ok(stripTags('[sad] I waited. [bitter] You never came.') === 'I waited. You never came.', 'stripTags removes a second group');
ok(hasTags('[sad] x') && !hasTags('plain'), 'hasTags');

/* valid forms */
ok(c(`[cold, whispering] ${SRC}`).fails.length === 0, 'emotion + delivery is valid');
ok(c(`[cold] ${SRC}`).fails.length === 0, 'one descriptor is valid');
ok(c(`[sad, softly, wistful] ${SRC}`).fails.length === 0, 'three descriptors are valid');
ok(c('[sad] You waited. [bitter] Nothing more.', 'You waited. Nothing more.').fails.length === 0, 'one shift at the start of a later sentence is valid');
ok(c(`[sighs, tired] ${SRC}`).fails.length === 0, 'a reaction tag is valid');
ok(c(`[low voice, serious] ${SRC}`).warns.length === 0, 'recommended vocabulary gives no warning');
ok(c(`[haunted, hollow] ${SRC}`).fails.length === 0 && c(`[haunted] ${SRC}`).warns.length === 1, 'a plain-language tag outside the vocabulary is allowed but warned');
ok(RECOMMENDED.has('whispers') && RECOMMENDED.has('let down'), 'vocabulary has the names the sources use');

/* invalid forms */
ok(c(SRC).fails.some((m) => /must start with a tag group/.test(m)), 'a line without tags is refused');
ok(c(`[cold, whispering] ${SRC} extra`).fails.some((m) => /words differ/.test(m)), 'changed words are refused');
ok(c(`[cold, whispering] You are my assistant, Elena. Nothing more.`).fails.some((m) => /words differ/.test(m)), 'reworded line is refused');
ok(c(`[cold] [whispering] ${SRC}`).fails.some((m) => /must (start|come)|followed|later sentence/.test(m)), 'two groups glued at the start are refused');
ok(c(`(cold) ${SRC}`).fails.length > 0, 'parentheses are not tags');
ok(c(`[Cold] ${SRC}`).fails.some((m) => /lower case/.test(m)), 'upper case tags are refused');
ok(c(`[cold, whispering, sad, angry] ${SRC}`).fails.some((m) => /1–3 descriptors/.test(m)), 'four descriptors are refused');
ok(c(`[very very very quiet voice] ${SRC}`).fails.some((m) => /1–3 words/.test(m)), 'a long descriptor is refused');
ok(c(`[whispers, shouting] ${SRC}`).fails.some((m) => /contradictory/.test(m)), 'contradictory directions in one group are refused');
ok(c(`[calm, furious] ${SRC}`).fails.some((m) => /contradictory/.test(m)), 'calm + furious is contradictory');
ok(c(`[walks away, sad] ${SRC}`).fails.some((m) => /stage direction/.test(m)), 'a stage direction is refused');
ok(c(`[footsteps] ${SRC}`).fails.some((m) => /stage direction|sound effect/.test(m)), 'a sound effect is refused');
ok(c(`[angry at marcus] ${SRC}`).fails.some((m) => /character name/.test(m)), 'a character name is refused');
ok(c(`[sad 2] ${SRC}`).fails.some((m) => /digits/.test(m)), 'digits are refused');
ok(c('[sad] You waited. [bitter] [cold] Nothing more.', 'You waited. Nothing more.').fails.length > 0, 'three groups are refused');
ok(c('[sad] You waited, [bitter] nothing more.', 'You waited, nothing more.').fails.some((m) => /later sentence/.test(m)), 'a shift in the middle of a sentence is refused');

/* rows + file */
const rows = [{ segmentId: 'E01-43', text: SRC }, { segmentId: 'E01-43', text: 'Second line.' }, { segmentId: 'E01-50', text: 'Third.' }];
const k = keyedRows(rows);
ok(k.map((r) => r.key).join() === 'E01-43#1,E01-43#2,E01-50#1', 'rows are keyed by segment and position inside it');
const doc = { lines: [{ segment: 'E01-43', n: 1, tagged: `[cold] ${SRC}` }, { segment: 'E01-43', n: 2, tagged: '[sad] Second line.' }, { segment: 'E01-50', n: 1, tagged: '[tender] Third.' }] };
const good = checkVoiceTags(rows, doc, names);
ok(!good.invalid.length && !good.missing.length && !good.stale.length && good.texts[2] === '[tender] Third.', 'a complete valid file passes');
const part = checkVoiceTags(rows, { lines: doc.lines.slice(0, 2) }, names);
ok(part.missing.join() === 'E01-50#1' && part.texts[2] === null, 'a missing row is reported');
const stale = checkVoiceTags(rows.slice(0, 2), doc, names);
ok(stale.stale.join() === 'E01-50#1', 'an entry for a row that no longer exists is reported');
const bad = checkVoiceTags(rows, { lines: [{ ...doc.lines[0], tagged: SRC }, ...doc.lines.slice(1)] }, names);
ok(bad.invalid.length > 0 && bad.texts[0] === null, 'an invalid entry is reported');

console.log(fail ? `VOICE TAGS TEST FAILED (${fail} failed, ${pass} passed)` : `voice tags: ${pass} assertions passed`);
process.exit(fail ? 1 : 0);
