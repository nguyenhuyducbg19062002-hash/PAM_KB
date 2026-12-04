// Intake: which of the two files the user dropped is the script and which is the character list, what language the script is in, and a folder name for the film.
// The user does not have to name the files in any particular way: the CONTENT decides (file names only break ties). Nothing is guessed when the answer is not clear:
// the caller gets `ambiguous` with the reasons and asks the user.
//
//   import { scanInbox, classifyPair, detectLanguage, slugOf, titleOf } from './intake.mjs'
//
// Pure functions (reading the files is the only I/O). Test: node tools/intake-test.mjs

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, parse as parsePath } from 'node:path';
import { normalizeText, parseSlug } from './parse-source.mjs';

export const TEXT_EXT = new Set(['.md', '.markdown', '.txt']);
const UNSUPPORTED_EXT = new Set(['.docx', '.doc', '.pdf', '.rtf', '.odt', '.pages', '.xlsx', '.csv']);
export const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/** Files in `dir` that can be an input: text files, not README / notes, not folders. `unsupported` lists Word / PDF files (not read directly). */
export function scanInbox(dir) {
  const out = { files: [], unsupported: [], ignored: [] };
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory() || name.startsWith('.')) continue;
    const ext = extname(name).toLowerCase();
    if (/^(readme|huong[-_ ]?dan|notes?)\b/i.test(name)) { out.ignored.push(name); continue; }
    if (TEXT_EXT.has(ext)) out.files.push(p);
    else if (UNSUPPORTED_EXT.has(ext)) out.unsupported.push(name);
    else out.ignored.push(name);
  }
  return out;
}

const VI_RE = /[ăâđêôơưàáạảãằắặẳẵầấậẩẫèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/gi;

/** 'en' (plain ASCII-ish text), 'vi' (Vietnamese diacritics) or 'other' (any other non-Latin / heavily accented text). Curly quotes and dashes are not letters. */
export function detectLanguage(text) {
  const letters = text.match(/\p{L}/gu) ?? [];
  if (!letters.length) return { language: 'en', ratio: 0 };
  const vi = (text.match(VI_RE) ?? []).length / letters.length;
  const nonAscii = letters.filter((c) => c.charCodeAt(0) > 127).length / letters.length;
  if (vi > 0.015) return { language: 'vi', ratio: Math.round(vi * 1000) / 1000 };
  if (nonAscii > 0.04) return { language: 'other', ratio: Math.round(nonAscii * 1000) / 1000 };
  return { language: 'en', ratio: Math.round(nonAscii * 1000) / 1000 };
}

const NAME_HINT_CHARS = /char|nhan[ _-]?vat|nhân[ _-]?vật|cast|profile|ho[ _-]?so|hồ[ _-]?sơ|danh[ _-]?sach|danh[ _-]?sách/i;
const NAME_HINT_SCRIPT = /script|screenplay|kich[ _-]?ban|kịch[ _-]?bản|episode|final[ _-]?script|\btap\b|\btập\b/i;
const CUE_LINE = /^(?:\*\*)?\p{Lu}[\p{Lu} .'’]{1,30}(?:\s*\([^)]*\))?:(?:\*\*)?\s+\S/u;

/** How much a text looks like a character list and how much like a script. */
export function scoreText(name, rawText) {
  const text = normalizeText(rawText);
  let characters = 0;
  let script = 0;
  const why = { characters: [], script: [] };
  const add = (kind, n, label, count) => { if (count) { (kind === 'characters' ? (characters += n * count) : (script += n * count)); why[kind].push(`${count} × ${label}`); } };
  const lines = text.split('\n').map((l) => l.trim());
  const count = (re) => lines.filter((l) => re.test(l)).length;
  add('characters', 4, '"### CHAR-ID — NAME" headings', count(/^#{2,4}\s+CHAR-[A-Z0-9]/));
  add('characters', 4, '"## NAME — AGE" headings', count(/^##\s+(?!Scene\b|EP|END\b|PRODUCTION\b)\p{Lu}[\p{Lu} .'’-]*\s[—–-]\s+\S/u));
  add('characters', 3, '"Id:/Aliases:/Visual:/Voice:…" labels', count(/^(Id|Aliases|Visual|Drive|Arc|Voice|Public face|Real function|Function|Pressure|Countered|Falls|Returns|Breaks when|Mask):/));
  add('characters', 1, 'bold labels with lower-case words', count(/^\*\*[^*]*\p{Ll}[^*]*:\*\*/u));
  add('script', 3, 'sluglines (INT./EXT./MONTAGE)', lines.filter((l) => !/^\*\*[^*]+:\*\*/.test(l) && parseSlug(l)).length);
  add('script', 4, 'episode headings', count(/^#{1,3}\s+(EP\d+|EPISODE\s+\d+)\b/i));
  add('script', 3, '"## Scene N" headings', count(/^#{2,4}\s+Scene\s+\d+/i));
  add('script', 1, 'speaker cues (NAME: line)', count(CUE_LINE));
  add('script', 1, 'transitions (CUT TO / END BEAT …)', count(/^\*{0,2}(?:SMASH |MATCH )?(?:CUT(?: TO(?: BLACK)?)?|END BEAT|FADE OUT)[.:]/i));
  if (NAME_HINT_CHARS.test(name)) { characters += 6; why.characters.push('file name'); }
  if (NAME_HINT_SCRIPT.test(name)) { script += 6; why.script.push('file name'); }
  return { characters, script, why };
}

/** Which of two files is the script and which the character list. { characters, script, confident } or { ambiguous, reasons }. Never guesses. */
export function classifyPair(a, b) {
  const sa = scoreText(a.name, a.text);
  const sb = scoreText(b.name, b.text);
  const lean = (s) => s.characters - s.script;
  const gap = lean(sa) - lean(sb);
  const describe = (f, s) => `${f.name}: looks like a character list ${s.characters} / like a script ${s.script} (${[...s.why.characters.map((x) => `characters: ${x}`), ...s.why.script.map((x) => `script: ${x}`)].join('; ') || 'no recognisable structure'})`;
  const reasons = [describe(a, sa), describe(b, sb)];
  if (Math.abs(gap) < 8) return { ambiguous: true, reasons: [...reasons, 'the two files do not differ clearly enough'] };
  const [chars, scr, sc, ss] = gap > 0 ? [a, b, sa, sb] : [b, a, sb, sa];
  if (sc.characters <= 0) return { ambiguous: true, reasons: [...reasons, `${chars.name} shows no character-list structure`] };
  if (ss.script <= 0) return { ambiguous: true, reasons: [...reasons, `${scr.name} shows no script structure (no slugline, episode/scene heading or speaker cue)`] };
  return { characters: chars, script: scr, reasons };
}

/** The film's title: the first "# Title" line that is not an episode heading; else the title of the first episode heading ("# EP01 — KICH BAN TEST"); else the file name. */
export function titleOf(scriptText, fileName) {
  const lines = normalizeText(scriptText).split('\n');
  for (const l of lines) {
    const m = l.trim().match(/^#\s+(.+)$/);
    if (m && !/^(EP\d+|EPISODE\s+\d+)\b/i.test(m[1]) && !/^characters?\b/i.test(m[1])) return m[1].replace(/\*+/g, '').trim();
  }
  for (const l of lines) {
    const m = l.trim().match(/^#{1,3}\s+(?:EP\d+|EPISODE\s+\d+)\s*[—–―:.-]+\s*(.+?)\s*(?:[(\[]\s*(?:TARGET\s*)?\d{1,3}:\d{2}\s*[)\]])?\s*$/i);
    if (m && m[1]) return m[1].replace(/\*+/g, '').trim();
  }
  return parsePath(fileName).name.trim();
}

/** A folder-safe name: ASCII, lower case, hyphens, at most 40 characters (cut at a word). */
export function slugOf(title) {
  const s = String(title).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (s.length <= 40) return s || 'script';
  const cut = s.slice(0, 40);
  return cut.slice(0, Math.max(cut.lastIndexOf('-'), 12)).replace(/-+$/, '') || cut;
}

/** Text of a file as a user's editor may have saved it: UTF-8 (with or without BOM) or UTF-16 with a BOM (Windows Notepad "Unicode"). `suspect` is set when the bytes are not valid UTF-8 (an old code page). */
export function decodeText(buf) {
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) return { text: buf.subarray(2).toString('utf16le'), encoding: 'utf-16le', suspect: false };
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) { const sw = Buffer.from(buf.subarray(2)); sw.swap16(); return { text: sw.toString('utf16le'), encoding: 'utf-16be', suspect: false }; }
  const text = buf.toString('utf8');
  const bad = (text.match(/�/g) ?? []).length;
  return { text, encoding: 'utf-8', suspect: bad > 0 && bad / Math.max(text.length, 1) > 0.0005 };
}

export const readFileFacts = (p) => {
  const buf = readFileSync(p);
  const d = decodeText(buf);
  return { path: p, name: parsePath(p).base, bytes: buf.length, sha256: sha256(buf), text: d.text, encoding: d.encoding, suspect: d.suspect };
};
