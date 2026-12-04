#!/usr/bin/env node
// Input reader test (tools/parse-source.mjs): small in-memory samples of the presentation variants a human writer produces. Writes nothing.
//   node tools/input-reader-test.mjs
// It proves the READING rules only (structure, normalisation, nothing dropped silently, no speaker guessed, errors with file:line);
// it says nothing about the creative plan or the render.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const R = await import(pathToFileURL(join(TOOLS, 'parse-source.mjs')).href);
const { InputError, locateInputs, makeCtx, makeSpeakerResolver, normalizeText, parseCharacters, parseScript, parseSlug } = R;

let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };
const throwsInput = (fn) => { try { fn(); return null; } catch (e) { return e instanceof InputError ? e : (() => { throw e; })(); } };

/* ------------------------------ characters ------------------------------ */

const CH_C = `# CHARACTERS — TEST
## Hồ sơ nhân vật

## 1. Cách sử dụng
Một đoạn hướng dẫn không phải nhân vật.

| Nhóm | Nhân vật |
|---|---|
| A | Ana |

## 2. Hồ sơ nhân vật

### CHAR-ANA — ANA VALE

**Theo kịch bản:** Nữ, **28 tuổi**, y tá. Cứu hộ.

**Đề xuất ngoại hình:** Cao khoảng 1,70 m; tóc nâu.

**Trang phục:**
- **A-1 — Đời thường:** áo thun xám.
- **A-2 — Sinh tồn:** áo khoác rêu.

**Diễn xuất:** Kiềm chế.

### CHAR-ADA — ADA KNOX

**Theo kịch bản:** Nữ, **48 tuổi**, thợ xăm.

### CHAR-MORGAN — DR. ELI MORGAN

**Theo kịch bản:** Nam, **39 tuổi**, bác sĩ.

### CHAR-SHAW — CAPTAIN RUTH SHAW
**Per script:** Female, 45 years old, commander.
Aliases: Ruth, Captain

## 3. Hệ thống — không tính vào nhân vật có tên

### WARDEN — GIAO DIỆN HỆ THỐNG

**Theo kịch bản:** Chỉ có giọng.
`;
{
  const ctx = makeCtx('characters.md');
  const chars = parseCharacters(CH_C, ctx);
  ok(chars.map((c) => c.id).join() === 'CHAR-ANA,CHAR-ADA,CHAR-MORGAN,CHAR-SHAW', 'C layout: the four CHAR- headings are the characters, the writer ids are used');
  ok(chars[0].name === 'Ana Vale' && chars[0].age === 28, 'C layout: name in normal case, age read from "28 tuổi"');
  ok(chars[0].fields.deXuatNgoaiHinh.startsWith('Cao khoảng') && chars[0].visual.startsWith('Cao khoảng'), 'C layout: a Vietnamese label is kept verbatim in fields.<camelAscii> and the appearance label feeds `visual`');
  ok(/^- A-1 — Đời thường: áo thun xám\.\n- A-2 — Sinh tồn: áo khoác rêu\.$/.test(chars[0].fields.trangPhuc), 'C layout: bullets under a label belong to that label, in order');
  ok(chars[3].age === 45 && chars[3].aliases.includes('Ruth'), 'C layout: English "45 years old" and an Aliases: line are read');
  ok(ctx.ignoredSections.some((s) => /WARDEN/.test(s.heading)) && ctx.ignoredSections.some((s) => /Cách sử dụng/.test(s.heading)), 'C layout: usage notes and the heading without a CHAR- id are listed in ignoredSections, not silently dropped');
  const res = makeSpeakerResolver(chars);
  ok(res('ADA')?.id === 'CHAR-ADA' && res('ADA KNOX')?.id === 'CHAR-ADA' && res('Ada')?.id === 'CHAR-ADA', 'Ada Knox is a person: ADA / ADA KNOX / Ada all resolve to CHAR-ADA (never a title)');
  ok(res('DR. MORGAN')?.id === 'CHAR-MORGAN' && res('MORGAN')?.id === 'CHAR-MORGAN' && res('ELI')?.id === 'CHAR-MORGAN' && res('DR MORGAN')?.id === 'CHAR-MORGAN', 'a title in the name gives DR. MORGAN / DR MORGAN / ELI / MORGAN');
  ok(res('CAPTAIN SHAW')?.id === 'CHAR-SHAW' && res('SHAW')?.id === 'CHAR-SHAW' && res('RUTH')?.id === 'CHAR-SHAW', 'CAPTAIN SHAW / SHAW / RUTH resolve');
  ok(res('WARDEN') === null, 'a heading without a CHAR- id is not a character: its cue stays unmapped');
  ok(res("ANA'S VOICE")?.voiceover === true, "ANA'S VOICE → voice-over of CHAR-ANA");
}
{
  const dup = throwsInput(() => parseCharacters('### CHAR-A — A ONE\n\n**X:** y\n\n### CHAR-A — A TWO\n\n**X:** y\n'));
  ok(dup && /duplicate character id CHAR-A/.test(dup.message) && dup.problems[0].line === 5, 'a duplicate id is an input error with its line');
  const bad = throwsInput(() => parseCharacters('## NO DASH HERE\nsomething\n', makeCtx('c.md')));
  ok(bad && /c\.md:1: cannot read the character heading/.test(bad.message) && /NO DASH HERE/.test(bad.message), 'legacy heading error carries file, line and the heading');
  const none = throwsInput(() => parseCharacters('Just prose.\n'));
  ok(none && /no characters found/.test(none.message), 'no characters → error');
  const legacy = parseCharacters('## ELENA LAURENT — 31\nChair.\n\nId: CHAR-ELENA\nAliases: Ms. Laurent, E.\nVisual: tall\nPressure: condescension\nCountered: reframes\nFalls: loses face\nReturns: with proof\nBreaks when: her people are hurt\nMask: calm\n');
  ok(legacy[0].id === 'CHAR-ELENA' && legacy[0].age === 31 && legacy[0].role === 'Chair.' && legacy[0].aliases.join() === 'Ms. Laurent,E.', 'legacy layout is unchanged (id, age, role, aliases)');
  ok(legacy[0].pressure === 'condescension' && legacy[0].breaksWhen === 'her people are hurt' && legacy[0].mask === 'calm' && legacy[0].falls === 'loses face', 'legacy behaviour labels (Pressure / Countered / Falls / Returns / Breaks when / Mask) are read');
  const sameFirst = makeSpeakerResolver(parseCharacters('## ANA VALE — 20\nx\n\nId: CHAR-ANA-VALE\n\n## ANA RUIZ — 30\ny\n\nId: CHAR-ANA-RUIZ\n'));
  ok(sameFirst('ANA') === null && sameFirst.candidates('ANA').length === 2 && sameFirst('ANA RUIZ')?.id === 'CHAR-ANA-RUIZ' && sameFirst('RUIZ')?.id === 'CHAR-ANA-RUIZ', 'two characters with the same first name: the bare cue is NOT guessed (the candidates are listed); the full name and the surname resolve');
}

/* -------------------------------- script -------------------------------- */

const cast = parseCharacters(CH_C);
const resolver = makeSpeakerResolver(cast);
const read = (md, file = 'script.md') => parseScript(md, resolver, makeCtx(file));
const beatsOf = (r, k = 0) => r.scenes[k].beats;

const S1 = `# TWELVE DAYS TEST
### subtitle
**Language:** English | **Setting:** nowhere

---

## EPISODE 01 — THE SECOND DEATH (TARGET 2:15)
**EXT. ABANDONED HOSPITAL ACCESS ROAD — NIGHT — FIRST TIMELINE**

Red lights blink. ANA holds the gate.

**ANA:** Take Maya. I'll hold the gate.

**ANA (O.S.):** Can you hear me?

**ANA:** (quietly) Hello (really) now.

**ANA (RADIO):** (low, to Ada) Copy that.

**ADA** (PHONE): Ada here.

**ADA KNOX:** Wait for me
I mean it.
**MORGAN:** Fine.

**DR. MORGAN (V.O.):** Twelve days ago.

Ana: lower case works because Ana is a character.
ana: so does this.

**CUT TO BLACK.**

**INT. ADA KNOX'S TATTOO STUDIO — DAY**
Ada opens the door.
**CUT TO:** The calendar counts down: **SIX DAYS.**

**END BEAT.**

---

## EPISODE 02 — THE MARKS (2:15)
INT./EXT. FORTRESS ENTRANCE — NIGHT
Ana runs.

**INTERCUT — SAFE PERIMETER:** Survivors arrive.

**MONTAGE — HARDWARE STORE / CLINIC — DAYS 10–6**

Ana buys things.

## END NOTES FOR PRODUCTION

- **Story is complete:** yes.
- more.
`;
{
  const r = read(S1);
  ok(r.episodes.length === 2 && r.episodes[0].id === 'EP01' && r.episodes[0].title === 'THE SECOND DEATH' && r.episodes[0].meta.target === '2:15', 'episode heading with name and duration: id EP01, title without the duration, meta.target 2:15');
  ok(r.episodes[1].id === 'EP02' && r.episodes[1].title === 'THE MARKS' && r.episodes[1].meta.target === '2:15', 'episode heading "(2:15)" without TARGET');
  ok(r.scenes.length === 4 && r.scenes.map((s) => s.key).join() === 'EP01-S1,EP01-S2,EP02-S1,EP02-S2', 'each slugline starts a scene (bold or plain, no "## Scene" heading needed)');
  const b = beatsOf(r);
  const lines = b.filter((x) => x.kind === 'line' || x.kind === 'voice');
  ok(lines[0].speaker === 'CHAR-ANA' && lines[0].text === "Take Maya. I'll hold the gate." && !lines[0].deliveryNote, '**NAME:** line');
  ok(lines[1].channel === 'off_screen' && lines[1].parenthetical === 'O.S.', '**NAME (O.S.):** → off_screen channel');
  ok(lines[2].text === 'Hello (really) now.' && lines[2].deliveryNote === 'quietly', '**NAME:** (note) text → the leading note is split off, the inner parentheses stay in the line');
  ok(lines[3].text === 'Copy that.' && lines[3].deliveryNote === 'low, to Ada' && lines[3].channel === 'speakerphone', 'a device parenthetical (RADIO) is a channel; a second leading note is kept');
  ok(lines[4].speaker === 'CHAR-ADA' && lines[4].channel === 'on_phone', '**NAME** (PHONE): line');
  ok(lines[5].speaker === 'CHAR-ADA' && lines[5].text === 'Wait for me I mean it.', 'a speech continued on the next unfinished line is one line');
  ok(lines[6].speaker === 'CHAR-MORGAN' && lines[6].text === 'Fine.', 'a new bold cue right after a speech (no blank line) starts a new line');
  ok(lines[7].kind === 'voice' && lines[7].voice === 'internal_voice' && lines[7].speaker === 'CHAR-MORGAN', 'DR. MORGAN (V.O.) → internal voice of CHAR-MORGAN');
  ok(lines[8].speaker === 'CHAR-ANA' && lines[9].speaker === 'CHAR-ANA' && lines[8].text === 'lower case works because Ana is a character.', 'mixed / lower case plain cue accepted because the label resolves to exactly one character');
  ok(b[0].kind === 'action' && b[0].text.startsWith('Red lights blink'), 'action paragraph stays an action');
  const s2 = beatsOf(r, 1);
  ok(s2.map((x) => x.kind).join() === 'action,action' && s2[1].text === 'The calendar counts down: SIX DAYS.', '"**CUT TO:** text": the transition is not a beat, the text after it is');
  ok(s2[0].text === 'Ada opens the door.', 'action line directly under a slugline is an action');
  ok(r.scenes[2].intExt === 'INT-EXT' && r.scenes[2].locationName === 'FORTRESS ENTRANCE', 'INT./EXT. → INT-EXT');
  const ic = beatsOf(r, 2)[1];
  ok(ic.kind === 'action' && ic.intercut === 'SAFE PERIMETER' && ic.text === 'Survivors arrive.', 'INTERCUT keeps its place name in beat.intercut and the text as an action');
  ok(r.scenes[3].montage === true && r.scenes[3].places.length === 2 && r.scenes[3].time === 'DAYS 10–6', 'MONTAGE: composite place, parts kept, "10–6" is not split');
  ok(r.lineAccount.nonBlank === r.lineAccount.beats + r.lineAccount.structure + r.lineAccount.skipped, 'every non-blank line is a beat, structure or listed as skipped (none lost)');
}
{
  const ctx = makeCtx('s.md');
  parseScript(S1, resolver, ctx);
  const by = {};
  for (const s of ctx.skipped) by[s.reason] = (by[s.reason] ?? 0) + s.lines;
  ok(by.transition >= 3 && by.preface >= 3 && by['end-notes-section'] === 3 && by.divider === 1, `skipped are listed by reason (transition ${by.transition}, preface ${by.preface}, end-notes ${by['end-notes-section']}, divider ${by.divider})`);
  ok(ctx.skipped.find((s) => s.reason === 'end-notes-section').line > 0, 'skipped entries carry their line');
}

/* ----------------------------- normalisation ----------------------------- */
{
  const messy = ['﻿# EP01 — Title (TARGET 2:15)', '', '## Scene 1: INT. KITCHEN — DAY', '', 'ANA: It’s\ta test​.', '', '## Scene 2: EXT. YARD – NIGHT', '', 'ANA: dash', '', '## Scene 3: INT. HALL ― DAY', '', '## Scene 4: INT. ROOM − DAY', '', '## Scene 5: INT. BAR - DAY', '', '## Scene 6: INT. CAR -- DAY', ''].join('\r\n');
  const stats = {};
  const n = normalizeText(messy, stats);
  ok(stats.bom === 1 && stats.crlf > 5 && stats.nbsp >= 4 && stats.zeroWidth === 1 && stats.tab === 1, `normalisation counted: ${JSON.stringify(stats)}`);
  ok(!n.includes('\r') && !n.includes(' ') && !n.includes('﻿'), 'CRLF, BOM and NBSP are gone');
  const r = parseScript(messy, resolver, makeCtx('m.md'));
  ok(r.scenes.length === 6, 'six scenes read from CRLF / NBSP / tab text');
  ok(r.scenes[0].locationName === 'KITCHEN' && r.scenes[0].time === 'DAY', 'NBSP in a slugline is a space');
  ok(r.scenes.slice(1).every((s) => s.locationName && s.time), 'en dash, horizontal bar, minus sign, spaced hyphen, double hyphen all separate place and time');
  const l = r.scenes[0].beats[0];
  ok(l.speaker === 'CHAR-ANA' && l.text === 'It’s a test.', 'NBSP and a tab become a space, a zero-width character disappears inside a line');
}

/* --------------------------- slugline variants ---------------------------- */
{
  const cases = [
    ['INT. KITCHEN — DAY', 'INT', 'KITCHEN', 'DAY'],
    ['**EXT. HOSPITAL ROAD — NIGHT — FIRST TIMELINE**', 'EXT', 'HOSPITAL ROAD', 'NIGHT — FIRST TIMELINE'],
    ['int. kitchen - day', 'INT', 'kitchen', 'day'],
    ['INT./EXT. CAR — DAY', 'INT-EXT', 'CAR', 'DAY'],
    ['EXT./INT. HOUSE — DAY', 'INT-EXT', 'HOUSE', 'DAY'],
    ['I/E. CAR — DAY', 'INT-EXT', 'CAR', 'DAY'],
    ['INT/EXT TRUCK — DAY', 'INT-EXT', 'TRUCK', 'DAY'],
    ['INT KITCHEN — DAY', 'INT', 'KITCHEN', 'DAY'],
    ['**INT. ANNA’S APARTMENT / FORTRESS CLEAN ROOM — DAWN**', 'INT', 'ANNA’S APARTMENT / FORTRESS CLEAN ROOM', 'DAWN'],
    ['**INT. ABANDONED SALON / EXT. SAFE PERIMETER — NEXT DAY**', 'INT', 'ABANDONED SALON / EXT. SAFE PERIMETER', 'NEXT DAY'],
    ['MONTAGE — STORE / CLINIC — DAYS 10–6', 'INT-EXT', 'STORE / CLINIC', 'DAYS 10–6'],
    ['**INT. LOBBY — DAY** *(later)*', 'INT', 'LOBBY', 'DAY'],
    ['INT. KITCHEN—DAY', 'INT', 'KITCHEN', 'DAY'],
  ];
  for (const [text, ie, loc, time] of cases) {
    const p = parseSlug(text);
    ok(p && p.intExt === ie && p.locationName === loc && p.time === time, `slugline "${text}" → ${p ? `${p.intExt} | ${p.locationName} | ${p.time}` : 'null'}`);
  }
  ok(parseSlug('Interesting things happen.') === null && parseSlug('The EXTERIOR is dark.') === null && parseSlug('INTERCUT — SAFE PERIMETER:') === null, 'prose that starts like a slugline is not one');
  ok(parseSlug('**INT. LOBBY — DAY** *(later)*').slugNote === 'later', 'an italic note after the slugline is kept in slugNote');
}

/* ------------------------------ errors and limits ------------------------- */
{
  const e1 = throwsInput(() => read('# EP01 — T\n\nANA: hello before any scene\n\nINT. X — DAY\n\nBob: hi\n', 'f.md'));
  ok(e1 && e1.problems[0].line === 3 && /before any scene/.test(e1.problems[0].message) && e1.problems[0].file === 'f.md', 'a spoken line before any scene is an error with file and line');
  const e2 = throwsInput(() => read('# EP01 — T\n\nINT. X — DAY\n\n**ANA:** (quietly)\n', 'g.md'));
  ok(e2 && /note in parentheses but no spoken text/.test(e2.problems[0].message) && e2.problems[0].line === 5, 'a cue that has only a note is an error');
  const e3 = throwsInput(() => read('# EP01 — T\n\nINT. X — DAY\n\n**ANA:** I said it.\nShe turns away.\n', 'h.md'));
  ok(e3 && /ambiguous line right after a spoken line/.test(e3.problems[0].message) && e3.problems[0].line === 6, 'a finished sentence followed by an unmarked line: ambiguous → error, never guessed');
  const ok1 = read('# EP01 — T\n\nINT. X — DAY\n\n**ANA:** I said it\nand I meant it.\n');
  ok(beatsOf(ok1)[0].text === 'I said it and I meant it.', 'an unfinished sentence continues on the next line');
  const ok2 = read('# EP01 — T\n\nINT. X — DAY\n\n**ANA:** I said it.\n  She turns away.\n');
  ok(beatsOf(ok2)[0].text === 'I said it. She turns away.', 'an indented line continues the speech');
  const ok3 = read('# EP01 — T\n\nINT. X — DAY\n\n**ANA:**\nHello there.\n');
  ok(beatsOf(ok3)[0].text === 'Hello there.', '"**NAME:**" alone: the speech is on the next line');
  const e4 = throwsInput(() => read('# EP01 — A\n\nINT. X — DAY\n\nText.\n\n# EP01 — B\n\nINT. Y — DAY\n\nText.\n'));
  ok(e4 && /episode EP01 appears twice/.test(e4.message), 'duplicate episode id → error');
  const e5 = throwsInput(() => read('# EP01 — T\n\nINT. X — DAY\n\nINT.\n\nText.\n'));
  ok(e5 && /looks like a slugline but cannot be read/.test(e5.message), 'an unreadable slugline-looking line → error, not an action');
  const e6 = throwsInput(() => read('# EP01 — T\n\nINT. X — DAY\n\n- a bullet with nothing before it\n'));
  ok(e6 && /bullet list with no preceding action/.test(e6.message), 'bullet without an action before it → error with line');
  const unknown = read('# EP01 — T\n\nINT. X — DAY\n\n**BOB:** I am nobody you know.\n\n**Ana:** I am.\n');
  const ub = beatsOf(unknown);
  ok(ub[0].speakerUnmapped === true && ub[0].speaker === null && ub[1].speaker === 'CHAR-ANA', 'an unknown speaker is reported as unmapped (blocks the scene later), never guessed; a known one still maps');
  const mixed = read('# EP01 — T\n\nINT. X — DAY\n\nNote: this is only an action.\n\nLater that night: they leave.\n');
  ok(beatsOf(mixed).every((x) => x.kind === 'action') && mixed.lineAccount.skipped === 0, 'a plain mixed-case "Word: text" with an unknown word stays an action (nothing is invented as a speaker)');
  const noEp = parseScript('# My Film\n\nINT. X — DAY\n\n**ANA:** Hi.\n', resolver, (() => { const c = makeCtx('n.md'); globalThis.__c = c; return c; })());
  ok(noEp.episodes.length === 1 && noEp.episodes[0].id === 'EP01' && globalThis.__c.warnings.some((w) => /no episode heading/.test(w.message)), 'a script with no episode heading is read as EP01, with a warning');
  const legacy = read('# EP10 — Title\n> Key Words: A · B\n\n## Scene 2: INT. PLACE — NIGHT\n\nANA: Plain cue.\n\nACTION text here.\n\n## Hook\n\nANA: In the hook.\n');
  ok(legacy.episodes[0].id === 'EP10' && legacy.episodes[0].meta['Key Words'] === 'A · B' && legacy.scenes[0].label === 'Scene 2' && legacy.scenes[0].key === 'EP10-S1', 'legacy "# EP10 — Title / > meta / ## Scene N: slug" is read as before');
  ok(legacy.scenes[0].beats[2].section === 'hook', 'legacy ## Hook section is kept');
  const comment = read('# EP01 — T\n\nINT. X — DAY\n\n<!-- a note for the editor -->\nAna walks. <!-- inline -->\n');
  ok(beatsOf(comment)[0].text === 'Ana walks.', 'HTML comments are removed from the text');
  const wherePending = read('# EP01 — T\n\n## Scene 3\n\n**INT. HALL — DAY**\n\nAna waits.\n');
  ok(wherePending.scenes[0].label === 'Scene 3' && wherePending.scenes[0].locationName === 'HALL', '"## Scene N" with the slugline on the next line');
}

/* ---------------------------- more episode / channel forms ---------------------------- */
{
  const r = read(['# Episode 3: The Third One [2:15]', '', 'INT. X — DAY', '', '**ANA (walkie-talkie):** a', '', '**ANA (TV):** b', '', '**ANA (on speaker):** c', '', '**ANA (monitor):** d', '', '**ANA (off screen):** e', '', '| a | b |', ''].join('\n'));
  ok(r.episodes[0].id === 'EP03' && r.episodes[0].title === 'The Third One' && r.episodes[0].meta.target === '2:15', '"# Episode 3: Title [2:15]" → EP03, title, target');
  ok(beatsOf(r).slice(0, 5).map((b) => b.channel).join() === 'speakerphone,speakerphone,speakerphone,speakerphone,off_screen', 'device and off-screen parentheticals map to channels');
  ok(beatsOf(r)[5].kind === 'action' && beatsOf(r)[5].text === '| a | b |', 'a markdown table row inside a scene is kept as action text (not dropped)');
}

/* ----------------------------- locating the files -------------------------- */
{
  const dir = mkdtempSync(join(tmpdir(), 'reader-'));
  try {
    writeFileSync(join(dir, 'characters.md'), '## A B — 1\nx\n');
    writeFileSync(join(dir, 'final-script.txt'), '# EP01 — T\n');
    const f = locateInputs({ dir });
    ok(/characters\.md$/.test(f.characters) && /final-script\.txt$/.test(f.script), 'the script may be named final-script.txt');
    writeFileSync(join(dir, 'final script.md'), '# EP01 — T\n');
    const amb = throwsInput(() => locateInputs({ dir }));
    ok(amb && /more than one script file/.test(amb.message), 'two script files → error, not a silent pick');
    const explicit = locateInputs({ dir, script: join(dir, 'final script.md') });
    ok(/final script\.md$/.test(explicit.script), 'an explicit --script path wins');
    const empty = mkdtempSync(join(tmpdir(), 'reader-empty-'));
    const none = throwsInput(() => locateInputs({ dir: empty }));
    ok(none && /no characters file found/.test(none.message), 'missing input → a clear error (no stack trace)');
    rmSync(empty, { recursive: true, force: true });
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

if (failures.length) { console.log(`INPUT READER TEST FAILED (${failures.length} of ${checks})\n  ${failures.join('\n  ')}`); process.exit(1); }
console.log(`INPUT READER TEST PASSED — ${checks} assertions`);
