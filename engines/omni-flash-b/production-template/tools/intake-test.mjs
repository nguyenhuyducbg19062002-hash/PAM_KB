#!/usr/bin/env node
// Intake test (tools/intake.mjs): the user drops two files with any names; the content decides which is the script and which the characters. Writes nothing
// outside a temporary folder.   node tools/intake-test.mjs

import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const { classifyPair, decodeText, detectLanguage, scanInbox, scoreText, slugOf, titleOf } = await import(pathToFileURL(join(TOOLS, 'intake.mjs')).href);

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

const CHARS_C = '# CHARACTERS\n\n## 2. Hồ sơ nhân vật\n\n### CHAR-ANA — ANA VALE\n\n**Theo kịch bản:** Nữ, **28 tuổi**.\n\n**Đề xuất ngoại hình:** Cao.\n\n### CHAR-BOB — BOB KING\n\n**Theo kịch bản:** Nam, **30 tuổi**.\n';
const CHARS_L = '# Characters\n\n## ANA VALE — 28\nLead.\n\nId: CHAR-ANA\nVisual: tall\nVoice: low\n\n## BOB KING — teenager\nFriend.\n\nVisual: short\n';
const SCRIPT_A = '# THE LATE TRAIN\n\n## EPISODE 01 — THE PLATFORM (TARGET 2:15)\n**EXT. STATION PLATFORM — NIGHT**\n\nAna waits.\n\n**ANA:** Where is he?\n\n**BOB:** Late.\n\n**CUT TO BLACK.**\n';
const SCRIPT_B = '# MY FILM\n\n# EP01 — Pilot\n\n## Scene 1: INT. KITCHEN — DAY\n\nANA: Morning.\n\nBOB: Hi.\n\n## Scene 2: EXT. YARD — DAY\n\nANA: Bye.\n';
const f = (name, text) => ({ name, text });

{
  for (const [label, c, s] of [['C + bold script', CHARS_C, SCRIPT_A], ['legacy + scene-heading script', CHARS_L, SCRIPT_B]]) {
    for (const [cn, sn] of [['characters.md', 'final script.md'], ['zzz.txt', 'aaa.txt'], ['Danh sách nhân vật.md', 'Kịch bản tập 1.txt'], ['a.md', 'b.md'], ['b.md', 'a.md']]) {
      const r = classifyPair(f(cn, c), f(sn, s));
      ok(r.characters?.name === cn && r.script?.name === sn, `${label}: files "${cn}" / "${sn}" are told apart by content (${r.ambiguous ? `ambiguous: ${r.reasons.join(' | ')}` : 'ok'})`);
      const swapped = classifyPair(f(sn, s), f(cn, c));
      ok(swapped.characters?.name === cn && swapped.script?.name === sn, `${label}: the order in which the files are given does not matter`);
    }
  }
  const misleading = classifyPair(f('final script.md', CHARS_C), f('characters.md', SCRIPT_A));
  ok(misleading.characters?.name === 'final script.md' && misleading.script?.name === 'characters.md', 'a misleading file name does not beat the content');
}
{
  const two = classifyPair(f('one.md', SCRIPT_A), f('two.md', SCRIPT_B));
  ok(two.ambiguous && two.reasons.length >= 2, 'two scripts: ambiguous, never guessed');
  const twoC = classifyPair(f('one.md', CHARS_C), f('two.md', CHARS_L));
  ok(twoC.ambiguous, 'two character lists: ambiguous');
  const junk = classifyPair(f('x.md', 'hello world\n'), f('y.md', 'another note\n'));
  ok(junk.ambiguous, 'two files with no recognisable structure: ambiguous');
  const noScript = classifyPair(f('c.md', CHARS_C), f('notes.md', 'just some notes about the project\nnothing else\n'));
  ok(noScript.ambiguous, 'a character list plus a file that is not a script: ambiguous (asks, does not run)');
}
{
  ok(detectLanguage(SCRIPT_A).language === 'en' && detectLanguage('She said “hello” — and left. It’s fine.').language === 'en', 'English text with curly quotes and dashes is English');
  ok(detectLanguage('Ethan nói: “Tôi sẽ giữ cổng.” Maya đáp: “Đừng quay lại.”').language === 'vi', 'Vietnamese text is detected');
  ok(detectLanguage('Он сказал: «Я останусь у ворот».').language === 'other', 'other non-Latin text is detected');
  ok(detectLanguage(CHARS_C).language === 'vi' && detectLanguage(SCRIPT_B).language === 'en', 'the characters file may be Vietnamese while the script is English (they are judged separately)');
}
{
  const viText = 'Ethan nói: “Tôi sẽ giữ cổng.”\n';
  const le = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(viText, 'utf16le')]);
  const be = Buffer.from(le); be.subarray(2).swap16(); const beBuf = Buffer.concat([Buffer.from([0xfe, 0xff]), be.subarray(2)]);
  ok(decodeText(le).text === viText && decodeText(le).encoding === 'utf-16le', 'a UTF-16 (Notepad "Unicode") file is decoded');
  ok(decodeText(beBuf).text === viText, 'a UTF-16 big-endian file is decoded');
  ok(decodeText(Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(viText)])).text.replace(/^﻿/, '') === viText && !decodeText(Buffer.from(viText)).suspect, 'UTF-8 with or without BOM is read, not suspect');
  ok(decodeText(Buffer.from('Ethan n\xf3i: T\xf4i sẽ gi\xf1\xe3 cổng. '.repeat(40), 'latin1')).suspect, 'bytes that are not valid UTF-8 (an old code page) are flagged');
}
{
  ok(titleOf(SCRIPT_A, 'x.md') === 'THE LATE TRAIN' && titleOf(SCRIPT_B, 'x.md') === 'MY FILM', 'title = first "# Title" that is not an episode heading');
  ok(titleOf('INT. X — DAY\nAna waits.\n', 'Kịch bản tập 1.txt') === 'Kịch bản tập 1', 'no title at all → the file name');
  ok(titleOf('## EPISODE 01 — KICH BAN TEST (TARGET 2:15)\nINT. X — DAY\n', 'x.md') === 'KICH BAN TEST', 'no series title → the title of the first episode heading, without the duration');
  ok(slugOf('THE GIRL THEY CALLED UGLY') === 'the-girl-they-called-ugly', 'slug of an English title');
  ok(slugOf('Mười hai ngày trước đại dịch xác sống') === 'muoi-hai-ngay-truoc-dai-dich-xac-song', 'slug of a Vietnamese title (diacritics folded, đ → d)');
  ok(slugOf('A very long title that goes on and on and on forever and ever').length <= 40 && !slugOf('A very long title that goes on and on and on forever and ever').endsWith('-'), 'slug is at most 40 characters, cut at a word');
  ok(slugOf('???') === 'script', 'a title with no usable character → "script"');
}
{
  const dir = mkdtempSync(join(tmpdir(), 'intake-'));
  try {
    writeFileSync(join(dir, 'Kịch bản.txt'), SCRIPT_A);
    writeFileSync(join(dir, 'nhân vật.md'), CHARS_C);
    writeFileSync(join(dir, 'README.txt'), 'put two files here');
    writeFileSync(join(dir, 'old.docx'), 'x');
    writeFileSync(join(dir, '.gitkeep'), '');
    mkdirSync(join(dir, 'processed'));
    const s = scanInbox(dir);
    ok(s.files.length === 2 && s.unsupported.join() === 'old.docx' && s.ignored.includes('README.txt'), 'scanInbox: the two text files, Word flagged as unsupported, README and folders ignored');
    const r = classifyPair(...s.files.map((p) => ({ name: p.split(/[\\/]/).pop(), text: (p.endsWith('.txt') ? SCRIPT_A : CHARS_C) })));
    ok(r.characters && r.script, 'Vietnamese file names classify by content');
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
{
  const s = scoreText('x.md', SCRIPT_A);
  ok(s.script > s.characters && scoreText('y.md', CHARS_L).characters > scoreText('y.md', CHARS_L).script, 'scores point the right way');
}

if (failures.length) { console.log(`INTAKE TEST FAILED (${failures.length} of ${checks})\n  ${failures.join('\n  ')}`); process.exit(1); }
console.log(`INTAKE TEST PASSED — ${checks} assertions`);
