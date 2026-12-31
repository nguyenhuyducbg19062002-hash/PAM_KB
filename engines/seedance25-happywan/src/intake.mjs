// Intake for a new film (code, not Director): scaffold the film folder, check that the screenplay
// format is one the parser reads (so nothing is silently dropped or misread), and give a per-scene
// overview so the Owner/operator can pick 3-5 consecutive segments for a pilot.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { join, exists, readJSON, readText, writeJSON, mkdirp, sha256, words, speechSeconds } from './util.mjs';
import { parseScreenplay, isCueLine, HEADING } from './ingest.mjs';

const MD_NOISE = /^(#{1,6}\s|---+$|>|\*\*Characters:\*\*|\[.*\]\(.*\)$|<!--)/i;
// Dialogue written in a layout this parser does not read: "NAME: line", "**Name:** line", a bare
// ALL-CAPS name on its own line (classic screenplay), "NAME (paren)" without bold.
const OTHER_CUES = [
  [/^\p{Lu}[\p{Lu}\p{M}0-9 .'\-&]{1,30}\s*(\([^)]*\))?\s*:\s*\S/u, 'NAME: line (no bold)'],
  [/^\*\*[A-Z][A-Za-z0-9 .'\-&]*?:\*\*\s*\S/, '**NAME:** line (colon inside the bold)'],
  [/^\*\*[A-Z][a-z][A-Za-z .'\-&]*\*\*\s*(\([^)]*\))?\s*:/, '**Name**: line (mixed-case name)'],
  [/^\p{Lu}[\p{Lu}\p{M}0-9 .'\-&]{1,30}(\s*\([^)]*\))?$/u, 'bare ALL-CAPS name on its own line'],
];
const HEADING_LIKE = /^(\*\*)?(INT|EXT|INT\/EXT|EXT\/INT|I\/E)[.\s]/;
// A bold ALL-CAPS name at the start of a line is a dialogue cue; if the parser does not read it as one,
// its words would silently become an action beat.
const BOLD_NAME = /^\*\*\p{Lu}[\p{Lu}\p{M}0-9 .'\-&]*\*\*/u;
// Screenplay on-screen text: read as an action beat that keeps its exact text (beat.onscreen_text).
const SUPER_LINE = /^SUPER:\s*\S/;
// "ON SCREEN: …", "AUDIENCE CAPTION: …", "MATCH CUT FROM 2031: …", "INSERT: …": a screen direction, not a speaker
// (2026-12-08, r038 stolen-talents). Read as action, as before; it only stops being taken for misplaced dialogue.
// A label that is a speaker of the script (a bold cue elsewhere) is still flagged.
// The direction may name its surface in brackets before the colon: "ON SCREEN (Tyler's phone): …" (2026-12-10, r040 the-last-key).
// "BACK IN THE ATTIC: …" is a cut back to a place, like "BACK TO …" (2026-12-17).
const DIRECTION_WORD = /\b(SCREEN|CAPTION|CAPTIONS|CUT|INSERT|TITLE|CARD|CHYRON|TEXT|FADE|DISSOLVE|INTERCUT|FLASHBACK|MONTAGE|BACK (?:TO|IN)|SERIES OF SHOTS|SUPER)\b/;
// The bare end of a cut-away ("BACK TO SCENE.", "END FLASHBACK.") is the same direction with no colon, and "ON THE PHONE: …" names the
// screen the picture is on, like "ON SCREEN: …" (2026-12-22, r102 the-favorite-daughter-in-law).
const BARE_DIRECTION = /^(?:(?:CUT )?BACK TO (?:THE )?(?:SCENE|PRESENT)(?: DAY)?|END (?:OF )?(?:THE )?(?:FLASH|FLASHBACK|MONTAGE|INTERCUT))\.?$/;
const ON_DEVICE = /^ON (?:THE |HIS |HER )?(?:PHONE|TV|TELEVISION|LAPTOP|TABLET|COMPUTER|MONITOR)$/;
function screenDirection(line, speakers) {
  if (BARE_DIRECTION.test(line)) return !speakers.has(line.replace(/\.$/, ''));
  const m = line.match(/^([A-Z][A-Z0-9 .'\-&]{1,40}?)\s*(?:\([^)]*\))?\s*:\s*\S/);
  return !!m && (DIRECTION_WORD.test(m[1]) || ON_DEVICE.test(m[1].trim())) && !speakers.has(m[1].trim());
}

// The words of a sign the script has already shown ("A crooked paper sign: FOR DAD."), standing again on a line of their own, are a
// picture of that sign, not a speaker (2026-12-26, r116 someone-will-come-for-you-v2). Still flagged when the words are a speaker of the
// script, were not introduced after a colon earlier, or are followed by a quoted line or a bracketed direction, as a real cue is.
const bareWords = (t) => t.trim().replace(/\.$/, '');
function shownSign(lines, i, speakers) {
  const text = bareWords(lines[i]);
  if (!/^[A-Z][A-Z0-9 '\-&]*$/.test(text) || speakers.has(text)) return false;
  const next = lines.slice(i + 1).map((l) => l.trim()).find(Boolean) || '';
  if (/^["“(]/.test(next)) return false;
  return lines.slice(0, i).some((l) => { const at = l.indexOf(': '); return at > 0 && !l.trim().startsWith('**') && bareWords(l.slice(at + 2)) === text; });
}

export function checkScript(md) {
  const lines = md.replace(/^﻿/, '').split(/\r?\n/);
  const scenes = parseScreenplay(md);
  const outside = []; const suspicious = []; const headings = [];
  const speakers = new Set(scenes.flatMap((s) => s.beats.filter((b) => b.kind === 'line').map((b) => String(b.speakerLabel || '').toUpperCase())));
  let inEpisode = false; let inScene = false;
  lines.forEach((raw, i) => {
    const line = raw.trim(); const n = i + 1;
    if (/^#\s+Episode\s+\d+/i.test(line)) { inEpisode = true; inScene = false; return; }
    if (/^##\s+Scene\s+\d+\s*$/i.test(line)) { inScene = inEpisode; return; }
    if (!line || MD_NOISE.test(line)) return;
    if (!inScene) { outside.push({ n, text: line }); return; }
    if (HEADING_LIKE.test(line) && !HEADING.test(line)) headings.push({ n, text: line });
    if (SUPER_LINE.test(line)) return;
    if (BOLD_NAME.test(line) && !HEADING.test(line) && !isCueLine(line)) { suspicious.push({ n, text: line, what: 'bold NAME cue the parser does not read as dialogue' }); return; }
    if (screenDirection(line, speakers) || shownSign(lines, i, speakers)) return;
    for (const [re, what] of OTHER_CUES) if (re.test(line) && !/^\*\*[\p{Lu}\p{M}0-9 .'\-&]+\*\*/u.test(line)) { suspicious.push({ n, text: line, what }); break; }
  });
  const fatal = [];
  if (!scenes.length) fatal.push('no scene was read: the file does not use "# Episode N" + "## Scene N" headings');
  for (const s of scenes) if (!s.heading) fatal.push(`${s.key}: no **INT./EXT. …** heading`);
  if (suspicious.length) fatal.push(`${suspicious.length} line(s) inside scenes look like dialogue in another layout; they would be read as ACTION`);
  if (headings.length) fatal.push(`${headings.length} scene heading(s) not in **bold** form; they would be read as ACTION`);
  return { scenes, outside, suspicious, headings, fatal };
}

export function intakeReport(check, file) {
  const ex = (list) => list.slice(0, 12).map((x) => `- line ${x.n}: \`${x.text.slice(0, 110)}\`${x.what ? ` (${x.what})` : ''}`).join('\n') + (list.length > 12 ? `\n- … ${list.length - 12} more` : '');
  return `# Intake check: ${file}

Result: **${check.fatal.length ? 'STOP — the parser would misread this file' : 'OK — every scene line is read'}**. Scenes read: ${check.scenes.length}; beats: ${check.scenes.reduce((a, s) => a + s.beats.length, 0)}; lines of dialogue: ${check.scenes.reduce((a, s) => a + s.beats.filter((b) => b.kind === 'line').length, 0)}.

${check.fatal.length ? `## Problems (stop)\n${check.fatal.map((f) => `- ${f}`).join('\n')}\n\n` : ''}${check.suspicious.length ? `## Dialogue the parser would read as action\n${ex(check.suspicious)}\n\n` : ''}${check.headings.length ? `## Headings the parser would read as action\n${ex(check.headings)}\n\n` : ''}## Lines outside any scene (not read; usually a title page or notes — check nothing of the story is here)
${check.outside.length ? ex(check.outside) : '- none'}

Expected layout: \`# Episode N: Title\` · \`## Scene N\` · \`**INT. PLACE — TIME**\` · optional \`**Characters:** A, B\` · dialogue \`**NAME** (parenthetical): "line"\` or \`**NAME** (parenthetical) "line" (direction) "line"\` · \`SUPER: text\` (on-screen text, an action beat) · every other non-empty line is one action beat.
The Writer file is never edited. A different layout is handled by extending the parser (code + test) or, if the Owner agrees, by a presentation-only copy whose every change is listed.
`;
}

// Rough, pre-contract estimate: speech by words, 2 s per action beat (the contract sets real action times).
export function overview(script, film) {
  const cap = (film.segment?.max_s || 30) * (film.segment?.fill || 0.75);
  return script.scenes.map((s) => {
    const lines = s.beats.filter((b) => b.kind === 'line'); const actions = s.beats.length - lines.length;
    const speech = lines.reduce((a, b) => a + speechSeconds(words(b.text), film.speech_wps), 0);
    const content = Math.round((speech + 2 * actions) * 10) / 10;
    const speakers = [...new Set(lines.map((b) => b.speakerLabel))];
    const nonAscii = lines.map((b) => b.text).join(' ').replace(/[\x00-\x7F’‘“”—–…]/g, '').length;
    return { key: s.key, heading: s.heading, beats: s.beats.length, lines: lines.length, actions, speakers, content_s: content, est_segments: Math.max(1, Math.ceil(content / cap)), non_english: nonAscii > 3 };
  });
}
export function overviewMarkdown(rows, film) {
  let acc = 0;
  return `# Scene overview: ${film.title || film.slug}

Pre-contract estimate (speech = words / ${film.speech_wps}; 2 s per action beat). Real segments come from the segmenter after each Scene Contract. Pilot: pick consecutive scenes whose segments add up to 3–5, list them in film.json \`scenes\`.

| Scene | Heading | Beats | Lines | Actions | Speakers | ~Content s | ~Segments | Running ~segments |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
${rows.map((r) => { acc += r.est_segments; return `| ${r.key} | ${r.heading || '—'} | ${r.beats} | ${r.lines} | ${r.actions} | ${r.speakers.join(', ')} | ${r.content_s} | ${r.est_segments} | ${acc} |`; }).join('\n')}
${rows.some((r) => r.non_english) ? '\n**Dialogue that is not English was found** (Seedance speaks the line as written): translating or keeping the language is an Owner decision before any contract.\n' : ''}`;
}

// ---- where a script comes from (H3, Owner 2026-12-17) ------------------------------------------------------------------
// Any script comes in (Owner 2026-12-21: "kịch bản đéo nào mà chả được"; the Owner edits the Writer's script and runs it).
// The Writer's `gate.py assemble` writes handover.json beside the script: the sha256 of the script, of the characters and of
// every file its gates judged. init only records what it finds: a script that matches its record is "writer-v2" verified;
// anything else (edited after the handover, no record, an outside script) comes in as it is, with the differences named in
// film.json source.origin. Nothing here stops a film.
export function scriptSource({ script, scriptBytes, charBytes }) {
  const dir = dirname(resolve(script)); const recPath = join(dir, 'handover.json');
  if (!exists(recPath)) return { kind: 'unsealed', verified: false, warning: `no handover.json beside the script (${dir}): taken as it is` };
  let rec; try { rec = readJSON(recPath); } catch { rec = {}; }
  const diff = [];
  if (rec.schema !== 'writer-handover/1') diff.push('handover.json: not a record the Writer wrote');
  else {
    if (String(rec.run).toLowerCase() !== basename(dir).toLowerCase()) diff.push(`handover.json: it belongs to the run "${rec.run}", not to "${basename(dir)}"`);
    if (rec.script?.sha256 !== sha256(scriptBytes)) diff.push('script: edited after the handover');
    if (rec.characters?.sha256 !== sha256(charBytes)) diff.push('characters: edited after the handover');
  }
  if (!diff.length) return { kind: 'writer-v2', verified: true, run: rec.run, handed_over_at: rec.at, handover_sha256: sha256(readFileSync(recPath)) };
  return { kind: 'edited', verified: false, run: rec.run || null, handed_over_at: rec.at || null, differences: diff, warning: `taken as it is: ${diff.join('; ')}` };
}

// New film folder. Inputs are byte copies of the Writer files; references are photoreal, with no
// source folder outside the film (nothing from an earlier film is reused).
export function initFilm({ filmDir, script, characters, title, performanceMap = null }) {
  if (exists(join(filmDir, 'film.json'))) throw new Error(`${filmDir}/film.json already exists; intake never overwrites a film`);
  for (const f of [script, characters, ...(performanceMap ? [performanceMap] : [])]) if (!exists(f)) throw new Error(`input not found: ${f}`);
  if (performanceMap && parseScreenplay(readText(script)).some((s) => s.intent?.length)) throw new Error('this script carries its Scene Intent in the scenes ("> SCENE INTENT:"): start the film without --performance-map');
  // Read once: what is checked is what is copied.
  const scriptBytes = readFileSync(script); const charBytes = readFileSync(characters);
  const origin = scriptSource({ script, scriptBytes, charBytes });
  mkdirp(join(filmDir, 'input')); mkdirp(join(filmDir, 'references'));
  const scriptName = basename(script); const charName = basename(characters);
  writeFileSync(join(filmDir, 'input', scriptName), scriptBytes); writeFileSync(join(filmDir, 'input', charName), charBytes);
  // The Writer's Performance Map (optional third input, Owner 2026-12-08): copied like the others; a film without it has no key.
  const mapName = performanceMap ? basename(performanceMap) : null;
  if (mapName) { if ([scriptName, charName].includes(mapName)) throw new Error(`the Performance Map file name ${mapName} clashes with another input`); copyFileSync(performanceMap, join(filmDir, 'input', mapName)); }
  const slug = basename(resolve(filmDir));
  const film = {
    schema: 'film/1', slug, title: title || slug,
    source: { script: `input/${scriptName}`, characters: `input/${charName}`, ...(mapName ? { performance_map: `input/${mapName}` } : {}), copied_from: { script: resolve(script), characters: resolve(characters), ...(mapName ? { performance_map: resolve(performanceMap) } : {}) }, sha256_at_copy: { script: sha256(readText(script)), characters: sha256(readText(characters)), ...(mapName ? { performance_map: sha256(readText(performanceMap)) } : {}) }, copied_at: new Date().toISOString().slice(0, 10), origin },
    // The pace of a cut film (Owner 2026-12-28): speech near the rate rendered voices have (3.4-3.6 words/s), and nothing
    // added around a beat. A wait that carries feeling is given by the contract, on its beat (beat_timing[].reaction_s).
    language: 'en', speech_wps: 3.0, segment: { max_s: 30, min_s: 8, fill: 0.75, packing: { segment_open_s: 0, speaker_change_s: 0,
      turn_reaction_s: { information: 0, pressure: 0, state_change: 0, resistance: 0, power_reversal: 0, relationship: 0 } } },
    style_line: 'Grounded live-action drama', texture_line: 'Real skin texture, natural real-time movement.',
    audio: { music: 'none', subtitles: false },
    render: { model_tier: 'seedance-2.5', ratio: '16:9', resolution: '720p', generate_audio: true },
    export: { platforms: ['image-en', 'tupian-cn'] },
    references: { character_style: 'photoreal', sources: [{ dir: 'references', character_style: 'photoreal' }], spec: 'references/references.json' },
    scenes: [],
  };
  writeJSON(join(filmDir, 'film.json'), film);
  return film;
}
