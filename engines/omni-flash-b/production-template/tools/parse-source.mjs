#!/usr/bin/env node
// Stage 1 — SCRIPT PARSE (the INPUT READER of the Omni pipeline).
// Reads the REAL production input (finished script + character data) and writes
// source/normalized-input.json. Pure parsing: never invents a character, line or beat, never guesses a speaker.
//   - characters.md  → canon characters (id, name, aliases, age, every labelled field kept verbatim)
//   - final script   → episodes → scenes → beats (action | line | voice), dialogue verbatim
//   - speaker cues that do not resolve to a character are REPORTED (and block their scene), never guessed.
//   - nothing is dropped silently: every non-blank line is either a beat, structure, or listed in readerReport.skipped
//     (preface, transitions, dividers, comments, end-notes sections). Anything the reader cannot place is an INPUT ERROR with file:line.
//
// Input files (in INPUT_DIR, default <root>/input; or --characters/--script, or env CHARACTERS_FILE/SCRIPT_FILE):
//   characters.md | characters.txt
//   final script.md | final-script.md | final_script.md | final script.txt | final-script.txt | script.md | script.txt   (exactly one)
//
// Text normalisation (structure only, nothing is reworded): UTF-8 BOM, CRLF/CR, NBSP and other Unicode spaces → space, zero-width characters removed,
// tabs → space (a leading tab = indentation), NFC, HTML comments removed. Dialogue keeps its own dashes and punctuation.
//
// characters.md layouts:
//   (legacy)  ## NAME — AGE   then a role line and "Label: text" lines (Id / Aliases / Visual / Drive / Arc / Voice / Public face / Real function / Function)
//   (C)       ### CHAR-ID — NAME   then "**Label:** text" paragraphs / "- bullet" items belonging to the label above, in any language
//             (e.g. **Theo kịch bản:** / **Đề xuất ngoại hình:** / **Trang phục:**). The writer's id is used; every label is kept in `fields.<camelCaseAscii>`.
//             Other sections of the file (usage notes, tables, systems, continuity locks) are not characters: they are listed in readerReport.ignoredSections.
//             A title in the name (Dr., Captain, Mr, Mrs …) gives the aliases "<Title> <Surname>" and the name without the title; derived first/last
//             name keys ignore the title. A heading without a CHAR- id (a system voice, a crowd) is NOT a character.
// script layouts:
//   episode   # EP01 — Title  ·  ## EPISODE 01 — TITLE (TARGET 2:15)  ·  # Episode 1: Title      (a trailing "(TARGET 2:15)" → meta.target)
//   scene     ## Scene N: INT. PLACE — TIME  ·  ## Scene N + next slugline  ·  **INT. PLACE — TIME** / INT. PLACE — TIME on its own line starts a scene
//             INT./EXT. · INT/EXT · I/E · lower case with a dot · "A / B" compound places (kept as ONE composite location, parts in scene.places) · MONTAGE — A / B — TIME
//             (scene.montage = true) · INTERCUT — PLACE (an action beat; the place is kept in beat.intercut)
//   speech    NAME: line · **NAME:** line · **NAME**: line · **NAME (note):** line · NAME (note): line · **NAME:** (note) line (the leading note → beat.deliveryNote,
//             inner parentheses untouched) · a Name in any case when it resolves to exactly one character · the line may continue on following indented
//             or unfinished lines · INTERNAL VOICE — NAME: · NAME (V.O.): · NARRATOR: · (O.S.)/(phone)/(speaker)/(radio)/(intercom)/(feed)/(TV) channels
//   not beats **CUT TO BLACK.** · **END BEAT.** · **CUT.** · **FADE OUT. END OF FILM.** · CUT TO: · --- · a heading that opens a non-script section
//             (## END NOTES …) until the next scene/episode heading — all listed in readerReport.skipped, none silent.
//   music     ♪ Music cue: … — not a beat; every cue of a scene is kept in scene.musicCues [{ text, afterBeat, line }] (scene.music = the last one, as before)

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(HERE, '..');
const ROOT = resolve(TRIAL, '..');
const INPUT_DIR = process.env.INPUT_DIR ? resolve(process.env.INPUT_DIR) : join(ROOT, 'input');
const INCIDENTAL_FILE = join(TRIAL, 'source', 'incidental-speakers.json');

const sha = (b) => createHash('sha256').update(b).digest('hex');
const slugUpper = (s) => String(s).toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const camel = (label) => label.toLowerCase().replace(/[^a-z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''));
/** a label in any language → camelCase ASCII key ("Đề xuất ngoại hình" → "deXuatNgoaiHinh") */
const foldLabel = (label) => camel(label.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D'));
/** "ELENA LAURENT" → "Elena Laurent" (a name written in capitals is stored in normal case; a mixed-case name is left as written) */
const caseName = (s) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s.'’-])(\p{L})/gu, (_, a, c) => a + c.toUpperCase()) : s);
const stripMd = (s) => s.replace(/\*\*/g, '').replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1$2').trim();
const clip = (s, n = 110) => (String(s).length > n ? `${String(s).slice(0, n - 1)}…` : String(s));

const DASH = '—–―‒−'; // em, en, horizontal bar, figure dash, minus
const HEAD_SEP = new RegExp(`\\s*(?:[${DASH}]|\\s-{1,2}\\s)\\s*`); // " — " / "—" / " - " / " -- "
const TIME_SEP = new RegExp(`\\s*[—―]\\s*|\\s+[${DASH}]\\s+|\\s+-{1,2}\\s+`); // spaced dash, or an em dash even without spaces; "10–6" stays whole
const TITLE_RE = /^(Mr|Mrs|Ms|Miss|Mx|Dr|Prof|Professor|Captain|Capt|Lieutenant|Lt|Sergeant|Sgt|Colonel|Col|Major|Maj|General|Gen|Officer|Detective|Det|Agent|Judge|Director|Sheriff|Chief|Sir|Madam|Lady|Lord)\.?\s+/i;
const stripTitle = (name) => name.replace(TITLE_RE, '').trim() || name;

/* ------------------------------ errors and report ------------------------------ */

export class InputError extends Error {
  constructor(problems) {
    super(`input errors (${problems.length}):\n${problems.map((p) => `  ${p.file}:${p.line}: ${p.message}${p.snippet ? `\n      > ${clip(p.snippet, 160)}` : ''}`).join('\n')}`);
    this.name = 'InputError';
    this.problems = problems;
  }
}
export const makeCtx = (file) => ({ file, problems: [], warnings: [], skipped: [], ignoredSections: [], notes: [] });
const problem = (ctx, line, message, snippet = '') => ctx.problems.push({ file: ctx.file, line, message, snippet });
const warn = (ctx, line, message, snippet = '') => ctx.warnings.push({ file: ctx.file, line, message, snippet });

/* ------------------------------ text normalisation ------------------------------ */

/** structure-only normalisation; line count is preserved so reported line numbers match the file on disk */
export function normalizeText(raw, stats = {}) {
  const bump = (k) => { stats[k] = (stats[k] ?? 0) + 1; };
  let s = String(raw);
  if (s.charCodeAt(0) === 0xfeff) { s = s.slice(1); bump('bom'); }
  s = s.replace(/\r\n?/g, () => { bump('crlf'); return '\n'; });
  s = s.replace(/[   -   　]/g, () => { bump('nbsp'); return ' '; });
  s = s.replace(/[​⁠﻿]/g, () => { bump('zeroWidth'); return ''; });
  s = s.replace(/^\t+/gm, (m) => '  '.repeat(m.length)).replace(/\t/g, () => { bump('tab'); return ' '; });
  return s.normalize('NFC');
}

/** HTML comments removed (line count kept); each one is listed as skipped */
function stripComments(text, ctx) {
  return text.replace(/<!--[\s\S]*?-->/g, (m, offset) => {
    const line = text.slice(0, offset).split('\n').length;
    ctx.skipped.push({ file: ctx.file, line, endLine: line + (m.match(/\n/g)?.length ?? 0), reason: 'comment', lines: 1 + (m.match(/\n/g)?.length ?? 0), text: clip(m.replace(/\s+/g, ' ')) });
    return m.replace(/[^\n]/g, '');
  });
}

/* ------------------------------ characters ------------------------------ */

const CHAR_HEAD = new RegExp(`^(CHAR-[A-Z0-9]+(?:-[A-Z0-9]+)*)\\s+(?:[${DASH}]+|-{1,2})\\s+(.+?)\\s*$`);
// plain English labels; the last six are BEHAVIOUR labels (how the character presses / answers a counter / falls / breaks): planner material that
// adaptInput keeps under `behavior` (protocol.BEHAVIOR_KEYS), never in the prompt
const PLAIN_LABELS = { Id: 'id', Aliases: 'aliases', Visual: 'visual', Drive: 'drive', Arc: 'arc', Voice: 'voice', 'Public face': 'publicFace', 'Real function': 'realFunction', Function: 'function', Pressure: 'pressure', Countered: 'countered', Falls: 'falls', Returns: 'returns', 'Breaks when': 'breaksWhen', Mask: 'mask' };
const PLAIN_LABEL_RE = new RegExp(`^(${Object.keys(PLAIN_LABELS).join('|')}):\\s*(.*)$`);
const ALIAS_KEYS = new Set(['aliases', 'alias', 'biDanh', 'tenGoiKhac', 'tenKhac']);
const SCRIPT_FACT_KEYS = ['theoKichBan', 'perScript', 'fromScript', 'scriptFacts', 'theoKichban'];
const VISUAL_KEYS = ['deXuatNgoaiHinh', 'ngoaiHinh', 'appearance', 'proposedAppearance', 'visual'];

export function parseCharacters(md, ctx = makeCtx('characters.md')) {
  const text = stripComments(normalizeText(md), ctx);
  const out = /^#{2,4}[ \t]+CHAR-[A-Z0-9]/m.test(text) ? parseCharactersC(text, ctx) : parseCharactersLegacy(text, ctx);
  if (ctx.problems.length) throw new InputError(ctx.problems);
  if (!out.length) throw new InputError([{ file: ctx.file, line: 1, message: 'no characters found (expected "## NAME — AGE" blocks or "### CHAR-ID — NAME" blocks)', snippet: '' }]);
  const ids = new Set();
  for (const c of out) {
    if (ids.has(c.id)) throw new InputError([{ file: ctx.file, line: c.srcLine ?? 1, message: `duplicate character id ${c.id}`, snippet: c.name }]);
    ids.add(c.id);
    delete c.srcLine;
  }
  return out;
}

function parseCharactersLegacy(md, ctx) {
  const out = [];
  const starts = [...md.matchAll(/^##\s+/gm)];
  starts.forEach((st, k) => {
    const body = md.slice(st.index + st[0].length, k + 1 < starts.length ? starts[k + 1].index : md.length);
    const line0 = md.slice(0, st.index).split('\n').length;
    const [head, ...rest] = body.split('\n');
    const m = head.match(/^(.+?)\s+[—–-]\s+(.+?)\s*$/);
    if (!m) { problem(ctx, line0, 'cannot read the character heading (expected "## NAME — AGE")', head); return; }
    const name = m[1].trim().split(/\s+/).map((w) => w[0] + w.slice(1).toLowerCase()).join(' ');
    const paras = rest.join('\n').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    const rec = { id: name === 'Vincent Rinaldi' ? 'CHAR-RINALDI' : `CHAR-${slugUpper(name.split(' ')[0])}`, name, aliases: name === 'Vincent Rinaldi' ? ['Rinaldi'] : [], age: /^\d+$/.test(m[2]) ? Number(m[2]) : null, ...(/^\d+$/.test(m[2]) ? {} : { ageText: m[2].trim() }), srcLine: line0 };
    for (const p of paras) {
      // a paragraph may carry several "Label: text" lines (e.g. Public face / Real function)
      for (const line of p.split('\n')) {
        const lm = line.match(PLAIN_LABEL_RE);
        if (lm && lm[1] === 'Aliases') rec.aliases = [...new Set([...rec.aliases, ...lm[2].split(',').map((x) => x.trim()).filter(Boolean)])];
        else if (lm) rec[PLAIN_LABELS[lm[1]]] = lm[2].trim();
        else if (!rec.role && !Object.keys(PLAIN_LABELS).some((kk) => line.startsWith(`${kk}:`))) rec.role = line.trim();
        else problem(ctx, line0, `unrecognised line under ${name}`, line);
      }
    }
    out.push(rec);
  });
  return out;
}

function parseCharactersC(md, ctx) {
  const lines = md.split('\n');
  const out = [];
  let cur = null;
  let curLevel = 0;
  let field = null;
  let ignored = null;
  const endIgnored = () => { if (ignored) { ctx.ignoredSections.push(ignored); ignored = null; } };
  const closeField = () => { field = null; };
  const BOLD1 = /^\*\*\s*([^*]{1,70}?)\s*:\s*\*\*\s*(.*)$/; // **Label:** text
  const BOLD2 = /^\*\*\s*([^*]{1,70}?)\s*\*\*\s*:\s*(.*)$/; // **Label**: text
  lines.forEach((raw, i) => {
    const no = i + 1;
    const t = raw.trim();
    const hm = t.match(/^(#{1,6})\s+(.*)$/);
    if (hm) {
      const level = hm[1].length;
      const cm = hm[2].match(CHAR_HEAD);
      if (cm && level >= 2 && level <= 4) {
        endIgnored();
        const id = cm[1];
        let nameRaw = cm[2].trim();
        const extra = [];
        const paren = nameRaw.match(/\s*\(([^()]+)\)\s*$/);
        if (paren) { extra.push(paren[1].trim()); nameRaw = nameRaw.slice(0, paren.index).trim(); }
        const name = caseName(nameRaw.replace(/\s+/g, ' '));
        cur = { id, name, aliases: extra, age: null, fields: {}, srcLine: no };
        curLevel = level;
        out.push(cur);
        closeField();
        return;
      }
      if (cur && level > curLevel) { // a sub-heading inside a character block belongs to its text
        if (!field) { field = { label: hm[2], key: foldLabel(hm[2]) || 'notes', lines: [] }; (cur.__fields ??= []).push(field); }
        field.lines.push(hm[2]);
        return;
      }
      // any other heading closes the current character block and opens an ignored section
      cur = null;
      closeField();
      endIgnored();
      ignored = { file: ctx.file, line: no, heading: clip(hm[2]), endLine: no, lines: 1 };
      return;
    }
    if (t === '' || /^---+$/.test(t)) { if (!cur && ignored) ignored.endLine = no; return; }
    if (!cur) {
      if (!ignored) ignored = { file: ctx.file, line: no, heading: '(text before the first character block)', endLine: no, lines: 0 };
      ignored.endLine = no;
      ignored.lines += 1;
      return;
    }
    let m = t.match(BOLD1) ?? t.match(BOLD2);
    let label = m?.[1];
    let rest = m?.[2];
    if (!m && (m = t.match(PLAIN_LABEL_RE))) { [, label, rest] = m; }
    if (label !== undefined) {
      const key = foldLabel(label.replace(/\*/g, ''));
      if (!key) { problem(ctx, no, 'empty label', t); return; }
      field = { label: label.replace(/\*/g, '').trim(), key, lines: [rest] };
      (cur.__fields ??= []).push(field);
      return;
    }
    if (!field) { (cur.notes ??= []).push(stripMd(t)); return; }
    field.lines.push(t.replace(/^\*\s+/, '- ')); // bullets stay bullets
  });
  endIgnored();
  for (const c of out) {
    for (const f of c.__fields ?? []) {
      const value = f.lines.map((l) => stripMd(l)).filter(Boolean).join('\n');
      if (c.fields[f.key] !== undefined) {
        warn(ctx, c.srcLine, `${c.id}: label "${f.label}" appears twice; both texts are kept`, f.label);
        c.fields[f.key] = `${c.fields[f.key]}\n${value}`;
      } else c.fields[f.key] = value;
    }
    delete c.__fields;
    const F = c.fields;
    if (F.id && F.id.trim() !== c.id) problem(ctx, c.srcLine, `${c.id}: the "Id:" field says ${F.id.trim()} but the heading says ${c.id}`, F.id);
    for (const k of ALIAS_KEYS) if (F[k]) c.aliases.push(...F[k].split(/[,;\n]/).map((x) => x.trim().replace(/^-\s*/, '')).filter(Boolean));
    // a title in the name (Dr., Captain …): the name without it and "<Title> <Surname>" are aliases (cues say "DR. MORGAN" or "ELI MORGAN")
    const tm = c.name.match(TITLE_RE);
    if (tm) {
      const baseName = stripTitle(c.name);
      const last = baseName.split(/\s+/).pop();
      c.aliases.push(baseName);
      if (last && last !== baseName) c.aliases.push(`${tm[0].trim()} ${last}`, `${tm[1]} ${last}`);
    }
    c.aliases = [...new Set(c.aliases.filter((a) => a && a.toLowerCase() !== c.name.toLowerCase()))];
    for (const k of VISUAL_KEYS) if (F[k] && !c.visual) c.visual = F[k];
    for (const k of Object.values(PLAIN_LABELS)) if (k !== 'id' && k !== 'aliases' && k !== 'visual' && F[k] && !c[k]) c[k] = F[k];
    const facts = SCRIPT_FACT_KEYS.map((k) => F[k]).find(Boolean);
    const age = (facts ?? '').match(/(\d{1,3})\s*(?:tuổi|years?[- ]old|y\.?o\.?|yrs?)\b/i) ?? (F.age ?? F.tuoi ?? '').match(/(\d{1,3})/);
    c.age = age ? Number(age[1]) : null;
    if (facts) c.role = facts.split(/(?<=[.!?])\s/)[0].trim();
    if (c.age === null) warn(ctx, c.srcLine, `${c.id}: no age found (looked for "28 tuổi" / "28 years old" in the script-facts label); add a "**Age:** 30" label if the reference sheet needs one`, c.name);
    if (!Object.keys(F).length) warn(ctx, c.srcLine, `${c.id}: the block has no "**Label:** text" fields`, c.name);
  }
  return out;
}

/** cue label ("ELENA", "RINALDI", "MARA BENNETT", "MARA'S VOICE") → { id, voiceover } or null. No guessing:
 *  it must equal a full name, an alias, a first name, or a surname that belongs to exactly one character (titles such as Dr./Captain are not names). */
export function makeSpeakerResolver(chars) {
  // a full name or an explicit Aliases: entry (exact) beats a derived first/last-name key, so "CLARA" can stay Clara Bennett while "CLARA GLOWUP" is her second reference.
  const exact = new Map();
  const derived = new Map();
  const add = (m, k, id) => m.set(k, [...new Set([...(m.get(k) ?? []), id])]);
  for (const c of chars) {
    const parts = stripTitle(c.name).toUpperCase().split(/\s+/);
    add(exact, c.name.toUpperCase(), c.id);
    add(derived, parts[0], c.id);
    add(derived, parts[parts.length - 1], c.id);
    for (const a of c.aliases ?? []) add(exact, a.toUpperCase(), c.id);
  }
  const split = (label) => {
    let l = label.trim().replace(/\s+/g, ' ').toUpperCase();
    let voiceover = false;
    const vo = l.match(/^(.+?)[’']S VOICE$/);
    if (vo) {
      l = vo[1];
      voiceover = true;
    }
    return { l, voiceover };
  };
  const candidates = (label) => { const { l } = split(label); return exact.get(l)?.length === 1 ? exact.get(l) : [...new Set([...(exact.get(l) ?? []), ...(derived.get(l) ?? [])])]; };
  const resolve1 = (label) => {
    const { l, voiceover } = split(label);
    const hit = exact.get(l)?.length === 1 ? exact.get(l) : derived.get(l);
    return hit && hit.length === 1 ? { id: hit[0], voiceover } : null;
  };
  resolve1.candidates = candidates;
  return resolve1;
}

/* -------------------------------- script -------------------------------- */

// internal voice / narration cues (a single-line block)
const INTERNAL_PREFIX = /^(?:INTERNAL VOICE|INNER VOICE|INTERNAL MONOLOGUE|INNER MONOLOGUE|THOUGHT)\s*(?:[—–-]|:)\s*(\p{Lu}[\p{Lu} .'’]*?)(?:\s*\(([^)]*)\))?\s*:\s+(\S.*)$/u;
const NARRATION_CUE = /^(?:EXTERNAL NARRATOR|EXTERNAL NARRATION|NARRATOR|NARRATION)(?:\s*\(([^)]*)\))?\s*(?::|\s[—–-])\s+(\S.*)$/;
const INTERNAL_PAREN = /^(?:V\.?\s?O\.?|VOICE[- ]?OVER|INTERNAL(?: VOICE)?|INNER VOICE|THOUGHT)$/i;
const NOT_CUES = new Set(['WIDE SHOT', 'CLOSE ON', 'CUT TO', 'INSERT', 'CLOSE-UP', 'EXTREME CLOSE ON', 'SUPER', 'TITLE', 'TEXT ON SCREEN', 'TITLE CARD', 'CHYRON', 'CAPTION', 'SFX', 'SOUND', 'MUSIC', 'NOTE', 'NOTES', 'FLASHBACK', 'ANGLE ON', 'POV', 'INTERCUT', 'MEANWHILE', 'LATER', 'MONTAGE']);
const CUE = /^(\p{Lu}[\p{Lu} .'’]*?)(?:\s*\(([^)]*)\))?:\s+(\S.*)$/u;
const CUE_EMPTY = /^(\p{Lu}[\p{Lu} .'’]*?)(?:\s*\(([^)]*)\))?:\s*$/u;
const CUE_LOOSE = /^(\p{L}[\p{L}\p{N} .'’&\/-]*?)(?:\s*\(([^)]*)\))?:\s*(.*)$/u; // bold labels: any case, digits allowed
const CUE_MIXED = /^(\p{L}[\p{L} .'’-]{0,38}?)(?:\s*\(([^)]*)\))?:\s+(\S.*)$/u;
// a cue parenthetical that puts the speaker on a phone / speakerphone / off-screen / a device (diegetic audible-only line; never voice-over)
const CUE_CHANNELS = [
  [/^(?:on\s+)?speaker(?:phone)?$/i, 'speakerphone'],
  [/^(?:on\s+(?:the\s+)?)?(?:intercom|feed|tv|television|livestream|broadcast|radio|walkie[- ]?talkie|monitor|video ?call|loudspeaker|p\.?a\.?)$/i, 'speakerphone'],
  [/^(?:on\s+(?:the\s+)?)?phone$/i, 'on_phone'],
  [/^off[- ]?screen$/i, 'off_screen'],
  [/^o\.?\s?[sc]\.?$/i, 'off_screen'],
];
const tokensOf = (p) => String(p ?? '').split(/\s*[,;]\s*/).map((x) => x.trim()).filter(Boolean);
const channelOfParenthetical = (...ps) => {
  for (const p of ps) for (const tk of tokensOf(p)) { const c = CUE_CHANNELS.find(([re]) => re.test(tk))?.[1]; if (c) return { channel: c }; }
  return {};
};
const isInternalParen = (...ps) => ps.some((p) => tokensOf(p).some((tk) => INTERNAL_PAREN.test(tk)));

const SLUG_UP = /^((?:INT|EXT)\.?\s*\/\s*(?:EXT|INT)\.?|(?:INT|EXT))(?:\.|(?=\s))\s*(.+)$/; // upper case: the dot is optional
const SLUG_ANY = /^((?:int|ext)\.?\s*\/\s*(?:ext|int)\.?|i\s*\/\s*e\.?|(?:int|ext)\.)\s*(.+)$/i; // any case: needs the dot (or the slash form)
const MONTAGE = new RegExp(`^MONTAGE\\s*(?::|[${DASH}]|-{1,2})\\s*(.+)$`, 'i');
const INTERCUT_B = new RegExp(`^\\*\\*INTERCUT\\s*(?:[${DASH}:]|-{1,2}|\\bWITH\\b)\\s*([^*:]+?)\\s*:?\\*\\*\\s*:?\\s*(.*)$`, 'i');
const INTERCUT_P = new RegExp(`^INTERCUT\\s*(?:[${DASH}:]|-{1,2}|\\bWITH\\b)\\s*([^:]+?)\\s*:\\s*(.*)$`);
const TRANS_ATOM = /^(?:(?:SMASH |MATCH |JUMP )?CUT(?: TO(?: BLACK| WHITE)?)?|FADE (?:OUT|IN|TO BLACK|TO WHITE)|DISSOLVE TO|END BEAT|END OF (?:FILM|EPISODE|ACT|SCENE)|THE END|END|TO BE CONTINUED|CONTINUED)[.:!]*$/i;
const TRANS_PREFIX = /^\*\*((?:SMASH |MATCH |JUMP )?CUT TO(?: BLACK| WHITE)?[.:]?|DISSOLVE TO[.:]?)\*\*:?\s*(\S.*)$/i;
const EP_HEAD = new RegExp(`^#{1,3}\\s+(EP\\d+|EPISODE\\s+\\d+)\\b\\s*(?:[${DASH}:.]|-{1,2})?\\s*(.*)$`, 'i');
const SLUG_LOOKS = /^\**\s*(?:(?:INT|EXT)\b[./]|I\/E\b|MONTAGE\s*[:—–―-])/; // upper case at the start of the line: meant as a slugline
const BOLD_CUE_SHAPE = /^\*\*[^*]+:\*\*|^\*\*[^*]+\*\*\s*(?:\([^)]*\))?\s*:/; // "**NAME:**" / "**NAME** (note):" — never a slugline

function isTransition(text, bold) {
  const s = text.replace(/^\*\*|\*\*$/g, '').replace(/\*\*/g, '').trim();
  if (!s) return false;
  const sentences = s.split(/(?<=[.:!])\s+/).map((x) => x.trim()).filter(Boolean);
  if (!sentences.every((x) => TRANS_ATOM.test(x))) return false;
  return bold || sentences.every((x) => x === x.toUpperCase());
}

/** "**INT. PLACE — TIME** *(note)*" / "INT./EXT. A / B — TIME" / "MONTAGE — A / B — TIME" → { intExt, locationName, time, places?, montage?, slugNote? } or null.
 *  intExt is INT, EXT or INT-EXT (INT./EXT., I/E, MONTAGE). A compound "A / B" stays ONE composite location name (its parts are in `places`). */
export function parseSlug(text) {
  let body = text.trim();
  let note = '';
  const nm = body.match(/\s*\*\(([^()]*)\)\*\s*$/); // an italic note after the slugline
  if (nm) { note = nm[1].trim(); body = body.slice(0, nm.index).trim(); }
  body = body.replace(/^\*+\s*/, '').replace(/\s*\*+$/, '').trim();
  let m = body.match(SLUG_UP) ?? body.match(SLUG_ANY);
  let intExt;
  let montage = false;
  let restRaw;
  if (m) {
    intExt = m[1].includes('/') ? 'INT-EXT' : m[1].toUpperCase().replace(/\./g, '');
    restRaw = m[2];
  } else if ((m = body.match(MONTAGE))) {
    intExt = 'INT-EXT';
    montage = true;
    restRaw = m[1];
  } else return null;
  restRaw = restRaw.replace(/\*+/g, '').trim();
  const parts = restRaw.split(TIME_SEP).map((s) => s.trim()).filter(Boolean);
  if (!parts.length) return null;
  const locationName = parts[0];
  const places = locationName.split(/\s+\/\s+/).map((s) => s.trim()).filter(Boolean);
  return { intExt, locationName, time: parts.slice(1).join(' — '), ...(places.length > 1 ? { places } : {}), ...(montage ? { montage: true } : {}), ...(note ? { slugNote: note } : {}) };
}

function parseEpisodeHeading(t) {
  const m = t.match(EP_HEAD);
  if (!m) return null;
  const key = m[1].toUpperCase().replace(/\s+/g, ' ');
  const id = /^EP\d+$/.test(key) ? m[1].toUpperCase() : `EP${String(Number(key.split(' ')[1])).padStart(2, '0')}`;
  let title = m[2].trim();
  const meta = {};
  const tm = title.match(/\s*[(\[]\s*(?:TARGET\s*[:=]?\s*)?(\d{1,3}:\d{2}(?::\d{2})?)\s*[)\]]\s*$/i);
  if (tm) { meta.target = tm[1]; title = title.slice(0, tm.index).trim(); }
  return { id, title, meta };
}

export function parseScript(md, resolveSpeaker, ctx = makeCtx('final script.md')) {
  const text = stripComments(normalizeText(md), ctx);
  const lines = text.split('\n');
  const status = new Array(lines.length).fill(null); // 'beat' | 'structure' | 'skipped'
  const episodes = [];
  const scenes = [];
  let ep = null;
  let scene = null;
  let section = 'scene';
  let block = []; // [{ no, t, raw }]
  let blockMeta = null;
  let pendingLabel = null;
  let skipMode = null;
  let lastSkip = null;
  let cueLikeSkipped = 0;

  const skip = (no, reason, t, mergeable = false) => {
    status[no - 1] = 'skipped';
    if (mergeable && lastSkip && lastSkip.reason === reason && lastSkip.__open) { lastSkip.endLine = no; lastSkip.lines += 1; return; }
    lastSkip = { file: ctx.file, line: no, endLine: no, reason, lines: 1, text: clip(t), __open: mergeable };
    ctx.skipped.push(lastSkip);
  };
  const consumed = () => { if (lastSkip) lastSkip.__open = false; lastSkip = null; };

  const speaker = (label) => {
    const r = resolveSpeaker(label);
    return r ? { speaker: r.id, voiceover: r.voiceover } : { speaker: null, speakerUnmapped: true };
  };
  const pushBeat = (no, beat) => {
    scene.beats.push({ n: scene.beats.length + 1, section, ...beat });
  };
  const startScene = (no, parts, label, heading) => {
    consumed();
    scene = { key: `${ep.id}-S${scenes.filter((s) => s.episode === ep.id).length + 1}`, episode: ep.id, label, heading, intExt: parts.intExt, locationName: parts.locationName, time: parts.time, ...(parts.places ? { places: parts.places } : {}), ...(parts.montage ? { montage: true } : {}), ...(parts.slugNote ? { slugNote: parts.slugNote } : {}), music: null, beats: [] };
    scenes.push(scene);
    section = 'scene';
    pendingLabel = null;
  };

  /* --- cue recognition (single line) --- */
  const plainCue = (line, bold) => {
    let m;
    if ((m = line.match(INTERNAL_PREFIX))) return { kind: 'internal', label: m[1].trim(), paren: m[2] ?? '', rest: m[3].trim() };
    if ((m = line.match(NARRATION_CUE))) return { kind: 'narration', label: '', paren: m[1] ?? '', rest: m[2].trim() };
    m = line.match(bold ? CUE_LOOSE : CUE);
    if (m && !NOT_CUES.has(m[1].trim().toUpperCase())) return { kind: 'cue', label: m[1].trim(), paren: m[2] ?? '', rest: (m[3] ?? '').trim() };
    if (!bold) {
      if ((m = line.match(CUE_EMPTY)) && !NOT_CUES.has(m[1].trim().toUpperCase()) && resolveSpeaker(m[1])) return { kind: 'cue', label: m[1].trim(), paren: m[2] ?? '', rest: '' };
      if ((m = line.match(CUE_MIXED)) && /\p{Ll}/u.test(m[1]) && !NOT_CUES.has(m[1].trim().toUpperCase())) {
        if (resolveSpeaker(m[1])) return { kind: 'cue', label: m[1].trim(), paren: m[2] ?? '', rest: m[3].trim() };
        if (m[1].trim().split(/\s+/).length <= 3) return { kind: 'maybe', label: m[1].trim() }; // looks like a cue, speaker unknown: reported, kept as action
      }
    }
    return null;
  };
  const cueOf = (t) => {
    if (t.startsWith('**')) {
      let m;
      let head;
      let rest;
      if ((m = t.match(/^\*\*\s*([^*]+?)\s*:\s*\*\*\s*(.*)$/))) { head = m[1]; rest = m[2]; }
      else if ((m = t.match(/^\*\*\s*([^*]+?)\s*\*\*\s*(\([^)]*\))?\s*:\s*(.*)$/))) { head = m[2] ? `${m[1]} ${m[2]}` : m[1]; rest = m[3]; }
      else if ((m = t.match(/^\*\*\s*([^*:]+?)\s*:\s+([^*]+?)\s*\*\*$/)) && m[1] === m[1].toUpperCase() && /\p{Lu}/u.test(m[1])) { head = m[1]; rest = m[2]; }
      else return null;
      const c = plainCue(`${head}: ${rest || '§'}`, true);
      if (!c || c.kind === 'maybe') return null;
      if (!rest) c.rest = ''; // "**NAME:**" alone: the speech is on the following line(s)
      return c;
    }
    return plainCue(t, false);
  };

  const finishCue = (b, c) => {
    const cont = b.slice(1).map((x) => x.t);
    const joined = [c.rest, ...cont].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    const notes = [];
    let body = joined;
    for (let m; (m = body.match(/^\(([^()]*)\)\s*(.*)$/));) { notes.push(m[1].trim()); body = m[2]; }
    body = stripMd(body);
    const first = b[0];
    if (!body) { problem(ctx, first.no, notes.length ? 'the cue has a note in parentheses but no spoken text' : 'the cue has no spoken text', first.t); return; }
    const deliveryNote = notes.length ? { deliveryNote: notes.join('; ') } : {};
    const channel = channelOfParenthetical(c.paren, ...notes);
    if (c.kind === 'internal') pushBeat(first.no, { kind: 'voice', voice: 'internal_voice', speakerLabel: c.label, text: body, ...speaker(c.label), voiceover: false, ...deliveryNote });
    else if (c.kind === 'narration') pushBeat(first.no, { kind: 'voice', voice: 'narration', speaker: null, text: body, ...deliveryNote });
    else if (isInternalParen(c.paren, ...notes)) pushBeat(first.no, { kind: 'voice', voice: 'internal_voice', speakerLabel: c.label, text: body, ...speaker(c.label), voiceover: false, ...deliveryNote });
    else pushBeat(first.no, { kind: 'line', speakerLabel: c.label, parenthetical: c.paren ?? '', text: body, ...speaker(c.label), ...channel, ...deliveryNote });
    for (const x of b) status[x.no - 1] = 'beat';
  };

  const flush = () => {
    if (!block.length) return;
    const b = block;
    const meta = blockMeta;
    block = [];
    blockMeta = null;
    consumed();
    const first = b[0];
    const c = meta?.cue ?? cueOf(first.t);
    if (!scene) {
      if (c && c.kind !== 'maybe') problem(ctx, first.no, 'a spoken line before any scene (no slugline or "## Scene" heading above it)', first.t);
      else for (const x of b) skip(x.no, 'before-first-scene', x.t, true);
      return;
    }
    if (c && c.kind !== 'maybe') { finishCue(b, c); return; }
    if (c?.kind === 'maybe') warn(ctx, first.no, `looks like a speaker cue but "${c.label}" is not a character: kept as action text`, first.t);
    const joined = b.map((x) => x.t).join(' ').replace(/\s+/g, ' ').trim();
    if (/^♪/.test(joined)) {
      scene.music = joined.replace(/^♪\s*/, '');
      // every cue is kept, in order, with its place: after source beat `afterBeat` (0 = before the first beat). It is never a beat (the cut skeleton is unchanged);
      // the cue sheet of voice-overlay.xlsx (tools/voice-overlay.mjs musicCueRows) hands it to the edit. scene.music keeps the last cue, as before.
      (scene.musicCues ??= []).push({ text: scene.music, afterBeat: scene.beats.length, line: first.no });
      for (const x of b) status[x.no - 1] = 'structure';
      return;
    }
    if (b.every((x) => /^[-*]\s+/.test(x.t))) {
      // bullet list belongs to the action beat that introduces it
      const prev = scene.beats[scene.beats.length - 1];
      if (!prev || prev.kind !== 'action') { problem(ctx, first.no, `${scene.key}: bullet list with no preceding action beat`, first.t); return; }
      prev.text = `${prev.text} ${b.map((x) => stripMd(x.t.replace(/^[-*]\s+/, ''))).join(' ')}`;
      for (const x of b) status[x.no - 1] = 'beat';
      return;
    }
    const bold = /^\*\*.*\*\*$/.test(joined);
    const body = stripMd(joined);
    pushBeat(first.no, { kind: 'action', text: meta?.intercut && !body ? `INTERCUT — ${meta.intercut}` : body, ...(bold ? { onScreenText: true } : {}), ...(meta?.intercut ? { intercut: meta.intercut } : {}) });
    for (const x of b) status[x.no - 1] = 'beat';
  };

  const hasEpisodes = lines.some((l) => EP_HEAD.test(l.trim()));
  if (!hasEpisodes) {
    const titleLine = lines.findIndex((l) => /^#\s+\S/.test(l.trim()));
    ep = { id: 'EP01', title: titleLine >= 0 ? lines[titleLine].trim().replace(/^#\s+/, '') : '', meta: {} };
    episodes.push(ep);
    warn(ctx, 1, 'no episode heading found: the whole script is read as EP01', '');
  }

  for (let i = 0; i < lines.length; i += 1) {
    const no = i + 1;
    const raw = lines[i];
    const t = raw.trim();
    if (t === '') { flush(); continue; }

    let m;
    const epHead = parseEpisodeHeading(t);
    if (epHead) {
      flush();
      consumed();
      if (episodes.some((e) => e.id === epHead.id)) problem(ctx, no, `episode ${epHead.id} appears twice`, t);
      ep = epHead;
      episodes.push(ep);
      scene = null;
      pendingLabel = null;
      skipMode = null;
      status[i] = 'structure';
      continue;
    }
    if (!ep) { skip(no, 'preface', t, true); continue; }

    if (skipMode) { // a non-script section ends at the next scene heading, slugline or episode heading
      if (!/^#{2,4}\s+Scene\s+\d+/i.test(t) && !(!BOLD_CUE_SHAPE.test(t) && parseSlug(t))) {
        skip(no, skipMode.reason, t, true);
        const c0 = cueOf(t);
        if (c0 && c0.kind !== 'maybe') cueLikeSkipped += 1;
        continue;
      }
      skipMode = null;
    }

    if (/^#{1,6}\s/.test(t)) {
      flush();
      if ((m = t.match(/^#{2,4}\s+Scene\s+(\d+)\s*(?:[:.—–―-]\s*(.*))?$/i))) {
        const label = `Scene ${m[1]}`;
        const rest = (m[2] ?? '').trim();
        const parts = rest ? parseSlug(rest) : null;
        if (parts) startScene(no, parts, label, rest);
        else {
          if (pendingLabel) problem(ctx, pendingLabel.no, `${pendingLabel.label} has no slugline (INT./EXT. …) before the next scene`, pendingLabel.t);
          pendingLabel = { label, no, t };
          if (rest) pendingLabel.note = rest;
          consumed();
        }
        status[i] = 'structure';
        continue;
      }
      if ((m = t.match(/^##\s+(Hook|Final Image)\s*$/))) {
        section = m[1] === 'Hook' ? 'hook' : 'final-image';
        status[i] = 'structure';
        consumed();
        continue;
      }
      // any other heading opens a section that is not script (END NOTES, PRODUCTION NOTES, …) until the next scene or episode heading
      const reason = /\bnotes?\b|\bappendix\b|\bcredits?\b|\bproduction\b/i.test(t) ? 'end-notes-section' : 'non-script-section';
      skipMode = { reason };
      skip(no, reason, t, true);
      continue;
    }
    if (!scene && (m = t.match(/^>\s*([^:]+):\s*(.*)$/))) {
      ep.meta[m[1].trim()] = m[2].trim();
      status[i] = 'structure';
      consumed();
      continue;
    }
    if (/^---+$/.test(t) || /^\*\*\*+$/.test(t) || /^___+$/.test(t)) { flush(); skip(no, 'divider', t); continue; }

    // a slugline starts a scene wherever it stands (bold or plain, with or without a "## Scene N" heading above it)
    const slugParts = BOLD_CUE_SHAPE.test(t) ? null : parseSlug(t);
    if (slugParts) {
      flush();
      startScene(no, slugParts, pendingLabel?.label ?? 'inline', t.replace(/\s*\*\(([^()]*)\)\*\s*$/, '').replace(/\*+/g, '').trim());
      status[i] = 'structure';
      continue;
    }
    if (SLUG_LOOKS.test(t) && !BOLD_CUE_SHAPE.test(t)) {
      flush();
      problem(ctx, no, 'looks like a slugline but cannot be read (expected "INT. PLACE — TIME")', t);
      status[i] = 'structure';
      continue;
    }

    const ic = t.match(INTERCUT_B) ?? t.match(INTERCUT_P);
    if (ic) {
      flush();
      block = [{ no, t: stripMd(ic[2] ?? ''), raw }];
      blockMeta = { intercut: ic[1].trim() };
      if (!ic[2]) block = [{ no, t: '', raw }];
      continue;
    }
    const tp = t.match(TRANS_PREFIX);
    if (tp) { // "**CUT TO:** The calendar counts down": the transition is not a beat, what follows it is
      flush();
      skip(no, 'transition', tp[1]);
      block = [{ no, t: tp[2], raw }];
      continue;
    }
    if (isTransition(t, t.startsWith('**')) || /^[A-Z ]+TO:$/.test(t)) {
      flush();
      skip(no, 'transition', t);
      continue;
    }

    if (!scene && !block.length) {
      // before the first scene of an episode: a spoken line is an error, other text is the episode's preamble
      const c0 = cueOf(t);
      if (c0 && c0.kind !== 'maybe' && (c0.kind !== 'cue' || resolveSpeaker(c0.label) || c0.label === c0.label.toUpperCase())) {
        problem(ctx, no, 'a spoken line before any scene (no slugline or "## Scene" heading above it)', t);
        continue;
      }
      skip(no, 'before-first-scene', t, true);
      continue;
    }

    // a new cue starts a new block; any other line continues the current block (a paragraph, or the speech it follows)
    const cue = cueOf(t);
    const isCueStart = cue && cue.kind !== 'maybe';
    if (isCueStart) {
      flush();
      block = [{ no, t, raw }];
      blockMeta = { cue };
      continue;
    }
    if (block.length && blockMeta?.cue) {
      // continuation of a speech: indented lines always; the text of a cue that has none yet; an unfinished sentence; otherwise ambiguous
      // (is it more of the speech, or the next action paragraph written without a blank line?) and never guessed
      const prev = block[block.length - 1].t;
      const indented = /^ {2,}\S/.test(raw);
      const noTextYet = block.length === 1 && !blockMeta.cue.rest;
      const unfinished = !/[.!?…”"’)\]*]\s*$/.test(prev) || /^[a-z“"‘(]/.test(t);
      if (!indented && !noTextYet && !unfinished) {
        problem(ctx, no, 'ambiguous line right after a spoken line (no blank line between): is it more of the speech or a new action? Put a blank line before an action, or join the lines of the speech', `${clip(prev, 60)}  ⏎  ${clip(t, 60)}`);
        continue;
      }
    }
    if (!block.length) { block = [{ no, t, raw }]; blockMeta = null; } else block.push({ no, t, raw });
    consumed();
  }
  flush();

  /* accounting: every non-blank line is a beat, structure or listed as skipped */
  lines.forEach((l, k) => { if (l.trim() !== '' && !status[k] && !ctx.problems.some((p) => p.line === k + 1)) problem(ctx, k + 1, 'internal: this line was not placed anywhere (reader bug)', l.trim()); });
  if (pendingLabel) problem(ctx, pendingLabel.no, `${pendingLabel.label} has no slugline (INT./EXT. …)`, pendingLabel.t);
  for (const e of episodes) if (!scenes.some((s) => s.episode === e.id)) warn(ctx, 1, `episode ${e.id} has no scene`, e.title);
  for (const s of scenes) if (!s.beats.length) warn(ctx, 1, `scene ${s.key} (${s.heading}) has no beat`, s.heading);
  if (cueLikeSkipped) warn(ctx, 1, `${cueLikeSkipped} line(s) that look like speaker cues sit inside a section the reader treats as non-script; check readerReport.skipped`, '');
  for (const s of ctx.skipped) delete s.__open;
  if (ctx.problems.length) throw new InputError(ctx.problems);
  return { episodes, scenes, lineAccount: { nonBlank: lines.filter((l) => l.trim() !== '').length, beats: status.filter((x) => x === 'beat').length, structure: status.filter((x) => x === 'structure').length, skipped: status.filter((x) => x === 'skipped').length } };
}

/* ------------------------- incidental (heard-only) speakers ------------------------- */

/**
 * source/incidental-speakers.json → mark the listed unmapped cue lines as incidental heard-only lines (no character entry needed).
 * Every entry must match an unmapped cue line of that scene and quote the source verbatim (evidence). `visibleRoles` are VISIBLE INCIDENTAL
 * CHARACTERS: generic roles the source puts in the picture; they need no characters.md entry and no CHAR reference, and their lines are
 * on-screen dialogue (see below). Returns { applied, visible } and mutates the scenes.
 */
export function applyIncidentalSpeakers(scenes, file = INCIDENTAL_FILE) {
  const out = { applied: [], visible: [] };
  if (!existsSync(file)) return out;
  const doc = JSON.parse(readFileSync(file, 'utf8'));
  const byKey = new Map(scenes.map((s) => [s.key, s]));
  const quoteOk = (scene, tag, ev) => {
    if (!ev?.length) throw new Error(`${tag}: no source evidence`);
    for (const e of ev) if (!scene.beats[e.beat - 1]?.text.includes(e.quote)) throw new Error(`${tag}: evidence beat ${e.beat} does not contain "${e.quote}"`);
  };
  for (const e of doc.lines ?? []) {
    const tag = `incidental-speakers: ${e.scene} beat ${e.beat}`;
    const scene = byKey.get(e.scene);
    const beat = scene?.beats[e.beat - 1];
    if (!beat || beat.kind !== 'line') throw new Error(`${tag} is not a spoken line of the source`);
    if (!beat.speakerUnmapped || beat.speakerLabel !== e.label) throw new Error(`${tag}: the cue is "${beat.speakerLabel}", expected the unmapped role "${e.label}"`);
    const channel = e.channel ?? 'off_screen';
    if (!['off_screen', 'on_phone', 'speakerphone'].includes(channel)) throw new Error(`${tag}: channel "${channel}" must be off_screen / on_phone / speakerphone`);
    quoteOk(scene, tag, e.evidence);
    beat.incidental = true;
    beat.speakerUnmapped = false;
    beat.channel = channel;
    out.applied.push({ scene: e.scene, beat: e.beat, label: e.label });
  }
  // VISIBLE INCIDENTAL CHARACTERS: roles the source puts in the picture, generic and without continuity need (no recurring identity, no facial
  // identity lock across scenes). They need no characters.md entry and no CHAR reference: they are described by function (`descriptor`, words
  // taken from the source quotes) and their lines are ON-SCREEN dialogue in the Omni prompt. A role that is a recurring identifiable person is
  // refused here (it needs a canonical character).
  const visibleKeys = new Set();
  for (const e of doc.visibleRoles ?? []) {
    const tag = `incidental-speakers: visible role ${e.label} in ${e.scene}`;
    const scene = byKey.get(e.scene);
    if (!scene) throw new Error(`${tag}: no such scene`);
    quoteOk(scene, tag, e.evidence);
    if (e.classification !== 'incidental') throw new Error(`${tag}: classification must be "incidental" (a recurring identifiable person needs a canonical characters.md entry, not this route)`);
    if (e.recurring !== false) throw new Error(`${tag}: "recurring" must be false — a role that recurs as one identifiable person across scenes is a canonical character`);
    if (!/^the [a-z]+(?: [a-z]+){0,2}$/.test(String(e.descriptor ?? ''))) throw new Error(`${tag}: descriptor must be a functional label such as "the security guard"`);
    const evidenceText = [...e.evidence.map((x) => x.quote), e.label].join(' ').toLowerCase();
    for (const w of e.descriptor.split(' ').slice(1)) if (!evidenceText.includes(w)) throw new Error(`${tag}: descriptor word "${w}" is not in the source evidence — the descriptor may only use the source's own words`);
    if (visibleKeys.has(`${e.scene}|${e.label}`)) throw new Error(`${tag}: listed twice`);
    visibleKeys.add(`${e.scene}|${e.label}`);
    const lines = scene.beats.filter((b) => b.kind === 'line' && b.speakerUnmapped && b.speakerLabel === e.label);
    if (!lines.length) throw new Error(`${tag}: no unmapped cue line of this role in the scene`);
    const role = `INC-${slugUpper(e.label)}`;
    for (const beat of lines) {
      beat.incidental = true;
      beat.visible = true;
      beat.role = role;
      beat.descriptor = e.descriptor;
      beat.speakerUnmapped = false;
      delete beat.channel; // a visible incidental is on screen, not on a phone / off-screen channel
    }
    out.visible.push({ scene: e.scene, label: e.label, role, descriptor: e.descriptor, classification: 'incidental', recurring: false, lineBeats: lines.map((b) => b.n), dialogueDestination: 'OMNI GENERATED ON-SCREEN SPEECH', referenceRequired: false, evidence: e.evidence });
  }
  return out;
}

/* --------------------------------- inputs --------------------------------- */

const CHARACTER_FILES = ['characters.md', 'characters.txt'];
const SCRIPT_FILES = ['final script.md', 'final-script.md', 'final_script.md', 'final script.txt', 'final-script.txt', 'final_script.txt', 'script.md', 'script.txt'];

/** the two input files: explicit paths win, then env CHARACTERS_FILE / SCRIPT_FILE, then the known names inside `dir` (exactly one of each) */
export function locateInputs({ dir = INPUT_DIR, characters = process.env.CHARACTERS_FILE, script = process.env.SCRIPT_FILE } = {}) {
  const pick = (explicit, names, what) => {
    if (explicit) {
      const p = resolve(explicit);
      if (!existsSync(p)) throw new InputError([{ file: p, line: 0, message: `${what} file does not exist`, snippet: '' }]);
      return p;
    }
    const have = existsSync(dir) ? readdirSync(dir) : [];
    const found = names.map((n) => have.find((h) => h.toLowerCase() === n)).filter(Boolean);
    if (found.length > 1) throw new InputError([{ file: dir, line: 0, message: `more than one ${what} file (${found.join(', ')}): remove the extra one or pass --${what === 'script' ? 'script' : 'characters'} <path>`, snippet: '' }]);
    if (!found.length) throw new InputError([{ file: dir, line: 0, message: `no ${what} file found (looked for ${names.join(', ')})`, snippet: '' }]);
    return join(dir, found[0]);
  };
  return { characters: pick(characters, CHARACTER_FILES, 'characters'), script: pick(script, SCRIPT_FILES, 'script') };
}

/* --------------------------------- main --------------------------------- */

export function run({ write = true, dir, characters: charFile, script: scriptFile } = {}) {
  const files = locateInputs({ dir: dir ?? INPUT_DIR, characters: charFile ?? process.env.CHARACTERS_FILE, script: scriptFile ?? process.env.SCRIPT_FILE });
  const inputs = Object.entries(files).map(([k, p]) => {
    const buf = readFileSync(p);
    return { role: k, path: p, bytes: buf.length, sha256: sha(buf), text: buf.toString('utf8') };
  });
  const norm = {};
  const cCtx = makeCtx(basename(files.characters));
  const sCtx = makeCtx(basename(files.script));
  const chars = parseCharacters(inputs.find((i) => i.role === 'characters').text, cCtx);
  const resolveSpeaker = makeSpeakerResolver(chars);
  const { episodes, scenes, lineAccount } = parseScript(inputs.find((i) => i.role === 'script').text, resolveSpeaker, sCtx);
  const incidental = applyIncidentalSpeakers(scenes);
  for (const i of inputs) normalizeText(i.text, (norm[i.role] = {}));

  const mapped = {};
  const unmapped = {};
  for (const s of scenes) {
    for (const b of s.beats) {
      if (b.kind === 'voice' && !b.speakerLabel) continue; // narration has no speaker to map
      if (b.kind !== 'line' && b.kind !== 'voice') continue;
      if (b.speaker) (mapped[b.speakerLabel] ??= new Set()).add(b.speaker);
      else if (!b.incidental) (unmapped[b.speakerLabel] ??= new Set()).add(s.key);
    }
    s.blockedBy = [...new Set(s.beats.filter((b) => b.speakerUnmapped).map((b) => b.speakerLabel))];
  }
  const doc = {
    schema: 'production-trial-source/1',
    inputFiles: inputs.map(({ role, path, bytes, sha256 }) => ({ role, path, bytes, sha256 })),
    characters: chars,
    episodes,
    scenes,
    speakerReport: {
      mapped: Object.fromEntries(Object.entries(mapped).map(([k, v]) => [k, [...v][0]])),
      unmapped: Object.fromEntries(Object.entries(unmapped).map(([k, v]) => [k, { scenes: [...v], error: `speaker "${k}" is not in characters.md — identity is not guessed`, ...(resolveSpeaker.candidates(k).length > 1 ? { ambiguousBetween: resolveSpeaker.candidates(k) } : {}) }])),
      incidentalHeardOnly: incidental.applied, // unmapped roles whose source gives only a voice: external audio, no character, no reference
      visibleIncidentalCharacters: incidental.visible, // unmapped roles the source puts in the picture, generic, no continuity need: on screen, spoken in the Omni prompt, no character entry, no CHAR reference
    },
    stats: {
      episodes: episodes.length,
      scenes: scenes.length,
      beats: scenes.reduce((n, s) => n + s.beats.length, 0),
      lines: scenes.reduce((n, s) => n + s.beats.filter((b) => b.kind === 'line').length, 0),
      incidentalLines: scenes.reduce((n, s) => n + s.beats.filter((b) => b.incidental && !b.visible).length, 0),
      visibleIncidentalLines: scenes.reduce((n, s) => n + s.beats.filter((b) => b.incidental && b.visible).length, 0),
      voiceBeats: scenes.reduce((n, s) => n + s.beats.filter((b) => b.kind === 'voice').length, 0),
      scenesBlockedByUnmappedSpeaker: scenes.filter((s) => s.blockedBy.length).length,
    },
    // what the reader did NOT turn into a beat or a character, and what it normalised; nothing is dropped without being listed here
    readerReport: {
      charactersLayout: chars.some((c) => c.fields) ? 'C (### CHAR-ID — NAME + **Label:** fields)' : 'legacy (## NAME — AGE)',
      normalised: norm,
      scriptLines: lineAccount,
      skipped: sCtx.skipped,
      ignoredSections: cCtx.ignoredSections,
      charactersSkipped: cCtx.skipped,
      warnings: [...cCtx.warnings, ...sCtx.warnings],
    },
  };
  if (write) {
    mkdirSync(join(TRIAL, 'source'), { recursive: true });
    writeFileSync(join(TRIAL, 'source', 'normalized-input.json'), JSON.stringify(doc, null, 2));
  }
  return doc;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const flag = (n) => { const k = argv.indexOf(n); return k >= 0 ? argv[k + 1] : undefined; };
  try {
    const d = run({ write: !argv.includes('--dry'), dir: flag('--input-dir'), characters: flag('--characters'), script: flag('--script') });
    console.log(JSON.stringify(d.stats));
    console.log('characters:', d.characters.map((c) => `${c.id}(${c.age})`).join(' '));
    console.log('mapped cues:', JSON.stringify(d.speakerReport.mapped));
    console.log('incidental heard-only:', JSON.stringify(d.speakerReport.incidentalHeardOnly));
    console.log('visible incidental:', JSON.stringify(d.speakerReport.visibleIncidentalCharacters.map((v) => `${v.scene} ${v.label} → ${v.descriptor}`)));
    console.log('UNMAPPED cues:', JSON.stringify(Object.fromEntries(Object.entries(d.speakerReport.unmapped).map(([k, v]) => [k, v.scenes]))));
    if (argv.includes('--report') || argv.includes('--dry')) {
      const r = d.readerReport;
      console.log(`reader: characters layout ${r.charactersLayout}; script lines ${JSON.stringify(r.scriptLines)}; normalised ${JSON.stringify(r.normalised)}`);
      const by = {};
      for (const s of r.skipped) by[s.reason] = (by[s.reason] ?? 0) + s.lines;
      console.log('skipped (by reason, lines):', JSON.stringify(by));
      console.log('ignored character-file sections:', r.ignoredSections.length);
      for (const w of r.warnings) console.log(`warning ${w.file}:${w.line}: ${w.message}${w.snippet ? ` — ${clip(w.snippet, 80)}` : ''}`);
    }
  } catch (e) {
    if (e instanceof InputError) { console.error(e.message); process.exitCode = 1; } else throw e;
  }
}
