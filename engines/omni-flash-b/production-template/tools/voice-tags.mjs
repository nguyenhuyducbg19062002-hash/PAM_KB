// Emotion / delivery tags for voice-overlay.xlsx (ElevenLabs Eleven v3 and v4 "audio tags").
//
// voice-overlay.xlsx is read by a person who pastes each line into ElevenLabs to make the voice that is laid over the video. Eleven v3 / v4 act on
// bracketed audio tags in the text, so every line of the workbook starts with the tags that say HOW it is spoken. The words never change.
//
//   source/voice-tags.json   written by the model (stage VOICETAGS of run-pipeline), one entry per voice-overlay row:
//   { "schema": "voice-tags/1", "lines": [ { "segment": "E01-43", "n": 1, "tagged": "[cold, whispering] You're my assistant, Elena. Nothing more." }, … ] }
//   segment + n identify the row (n = 1-based position of the row inside its segment, because one segment may hold several rows).
//
//   node tools/voice-tags.mjs worklist   write planning/VOICE-TAGS-WORKLIST.md (every row with its context + the rules) — exit 0
//   node tools/voice-tags.mjs check      exit 0 all rows tagged and valid (or no rows) · 4 file missing / rows missing or stale · 1 invalid tags
//
// The rules (sources: elevenlabs.io/docs/best-practices/prompting — Eleven v3 and v4, elevenlabs.io/blog/elevenlabs-audio-tags-list,
// elevenlabs.io/blog/emotional-text-to-speech-with-eleven-v4). Code can check the form, not the performance; the checks are in `checkVoiceTags`.

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const VOICE_TAGS_FILE = 'source/voice-tags.json';
export const VOICE_TAGS_SCHEMA = 'voice-tags/1';

export const RULES = [
  'FORM. Every line starts with one tag group in square brackets, then a single space, then the line: `[sad, softly] I had no family.` Square brackets only (parentheses and curly braces are read aloud). English, lower case, no digits.',
  'CONTENT OF A GROUP. 1–3 descriptors separated by commas, each 1–3 words: the EMOTION first (what the speaker feels: cold, anxious, tender, furious, wistful, resigned…), then HOW it is delivered (whispers, softly, shouting, rushed, slowly, low voice, trembling voice, barely audible, pause…) and, only if the script has it, a reaction ([sighs], [gasps], [crying], [laughs]). A descriptor is a voice direction, not a scene description.',
  'ONE FEELING PER CLAUSE. A tag colours the text after it and carries to the end of the line. Put at most ONE more group in a line, at the start of a later sentence, only where the feeling really turns ("[sad] I waited for you. [bitter] You never came."). Never put contrasting directions on the same words (whispers + shouts, calm + furious, slowly + rushed, playful + crying).',
  'VOICE ONLY. No stage directions or actions (walks, looks, smiles), no music or sound effects (footsteps, door, thunder, applause), no character names, no words copied from the line, no explanations of the plot.',
  'THE WORDS NEVER CHANGE. Removing the tags must give back the source line exactly (punctuation and capitals stay: ellipses, dashes and capitals carry pace and weight in v3/v4). Do not add words, cut words or re-punctuate.',
  'HOW TO CHOOSE. Start from the script\'s own note for the line (the parenthetical: "nghẹn ngào" → choked, sad; "lạnh lùng" → cold), then the speaker\'s state in the scene and what was just said or done. A remembered line replayed in someone\'s head keeps the original speaker\'s tone; a voice-over narration by the heroine/hero is reflective, intimate, so softly/wistful/tender/resigned unless the script says otherwise. A phone voice is tagged like any voice (no "on the phone" tag).',
  'DO NOT OVERUSE. At most 3 descriptors in a group and at most 2 groups in a line: more tags make the output less consistent. Neighbouring lines of one speaker may repeat a tag when the feeling continues.',
  'USE (the producer): pick an ElevenLabs voice that can do the delivery (a whisper tag works best on a voice that whispers; playful tags fail on a serious voice), use Eleven v4 (v3 also works), paste one row at a time, audition several takes, and if a tag misses swap it for a neighbour ([let down] for [despair], [worried] for [sad]).',
];

/** Descriptors the sources name (emotions, delivery, pacing, reactions) plus a few close relatives. Anything else is allowed (ElevenLabs accepts plain-language tags) but warned. */
export const RECOMMENDED = new Set([
  // emotions
  'excited', 'playful', 'amazed', 'powerful', 'proud', 'optimistic', 'startled', 'mad', 'angry', 'furious', 'aggressive', 'bitter', 'critical', 'repelled', 'annoyed',
  'anxious', 'stressed', 'scared', 'terrified', 'threatened', 'vulnerable', 'confused', 'worried', 'nervous', 'hesitant', 'alarmed', 'jittery', 'tired', 'bored', 'distant',
  'despair', 'let down', 'peaceful', 'calm', 'content', 'curious', 'thoughtful', 'trusting', 'sad', 'hopeful', 'smug', 'sarcastic', 'disbelief', 'triumphant', 'mischievous',
  'frustrated', 'sympathetic', 'reassuring', 'questioning', 'serious', 'grave', 'tender', 'warm', 'wistful', 'grateful', 'regretful', 'resigned', 'cold', 'contemptuous',
  'dismissive', 'stern', 'commanding', 'threatening', 'urgent', 'tense', 'firm', 'solemn', 'reflective', 'confident', 'mocking', 'matter-of-fact', 'heartbroken', 'longing',
  'affectionate', 'relieved', 'determined', 'defiant', 'pleading', 'apologetic', 'sincere', 'gentle', 'nostalgic', 'fearful', 'cautious', 'disgusted', 'impatient',
  // delivery, volume, pace
  'whispers', 'whispering', 'softly', 'quietly', 'hushed', 'barely audible', 'shouts', 'shouting', 'booming', 'low voice', 'low', 'gravelly', 'low, threatening',
  'slowly', 'rushed', 'pause', 'drawn out', 'snappy', 'speedy', 'trembling voice', 'breaking voice', 'choked', 'voice cracking', 'clipped', 'steady', 'breathless', 'sharp',
  // reactions
  'sighs', 'exhales', 'gasps', 'laughs', 'crying', 'sobbing', 'clears throat', 'frustrated sigh', 'happy gasp',
]);

const CONFLICTS = [
  [['whispers', 'whispering', 'hushed', 'quietly', 'softly', 'barely audible', 'low voice'], ['shouts', 'shouting', 'booming', 'yelling', 'loudly', 'screaming']],
  [['calm', 'peaceful', 'content', 'relaxed', 'steady'], ['angry', 'furious', 'mad', 'aggressive', 'shouting', 'terrified', 'panicked']],
  [['slowly', 'drawn out'], ['rushed', 'speedy', 'snappy', 'breathless']],
  [['playful', 'cheerful', 'excited', 'laughs', 'happy gasp', 'optimistic'], ['sad', 'crying', 'sobbing', 'despair', 'heartbroken', 'grave', 'solemn']],
];
const STAGE_WORDS = /\b(?:music|footsteps?|door|gate|walks?|walking|runs?|running|stands?|standing|sits?|sitting|pacing|turns?|turning|looks?|looking|smiles?|smiling|nods?|nodding|applause|clapping|gunshot|explosion|thunder|rain|car|phone|rings?|ringing)\b/i;

const GROUP_RE = /\[([^\]]*)\]/g;

/** the line without any tag group, single-spaced */
export const stripTags = (s) => String(s ?? '').replace(GROUP_RE, ' ').replace(/\s+/g, ' ').trim();
export const hasTags = (s) => /\[[^\]]*\]/.test(String(s ?? ''));

/** rows (from video-full/voice-overlay.json) → [{ key: 'E01-43#1', segmentId, n, ...row }] */
export function keyedRows(rows) {
  const count = new Map();
  return (rows ?? []).map((r) => { const n = (count.get(r.segmentId) ?? 0) + 1; count.set(r.segmentId, n); return { ...r, n, key: `${r.segmentId}#${n}` }; });
}

export function loadVoiceTags(file) {
  if (!existsSync(file)) return { doc: null, errors: [] };
  try {
    const doc = JSON.parse(readFileSync(file, 'utf8'));
    if (doc.schema !== VOICE_TAGS_SCHEMA || !Array.isArray(doc.lines)) return { doc: null, errors: [`voice-tags.json: expected { "schema": "${VOICE_TAGS_SCHEMA}", "lines": [ … ] }`] };
    return { doc, errors: [] };
  } catch (e) { return { doc: null, errors: [`voice-tags.json is not valid JSON: ${e.message}`] }; }
}

/** words of the character names (and aliases) of the film: a tag must not contain any */
export function nameWords(characters) {
  const out = new Set();
  for (const c of characters ?? []) for (const s of [c.name, ...(c.aliases ?? [])]) for (const w of String(s ?? '').toLowerCase().split(/[^a-z]+/)) if (w.length >= 3) out.add(w);
  for (const generic of ['the', 'and', 'mrs', 'miss', 'madam', 'don', 'sir']) out.delete(generic);
  return out;
}

/** form of ONE tagged line against its source text → { fails, warns } */
export function checkTaggedLine(tagged, sourceText, names = new Set()) {
  const fails = []; const warns = [];
  const t = String(tagged ?? '');
  if (stripTags(t) !== String(sourceText).trim()) fails.push(`the words differ from the source line once the tags are removed (source: "${String(sourceText).slice(0, 60)}")`);
  if (!/^\[[^\]]+\] \S/.test(t)) fails.push('must start with a tag group followed by one space and the line: "[emotion, delivery] line"');
  const groups = [...t.matchAll(GROUP_RE)];
  if (groups.length < 1) return { fails: [...fails, 'no tag group'], warns };
  if (groups.length > 2) fails.push(`${groups.length} tag groups; at most 2 per line (one at the start, one where the feeling turns)`);
  groups.forEach((g, i) => {
    const body = g[1].trim();
    if (i > 0) {
      const before = t.slice(0, g.index).trim();
      if (!/[.!?…—]$/.test(before)) fails.push(`the second group "[${body}]" must come at the start of a later sentence (after . ! ? … or a dash)`);
      if (!/^\[[^\]]+\] \S/.test(t.slice(g.index))) fails.push(`the second group "[${body}]" must be followed by one space and text`);
    }
    if (!body) { fails.push('empty tag group'); return; }
    if (/[A-Z]/.test(body)) fails.push(`"[${body}]": tags are lower case`);
    if (/\d/.test(body)) fails.push(`"[${body}]": no digits in a tag`);
    if (/[^A-Za-z ,'-]/.test(body)) fails.push(`"[${body}]": only letters, spaces, hyphens and commas`);
    const ds = body.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
    if (ds.length < 1 || ds.length > 3) fails.push(`"[${body}]": 1–3 descriptors per group, found ${ds.length}`);
    for (const d of ds) {
      const words = d.split(/\s+/).filter(Boolean);
      if (words.length > 3) fails.push(`"${d}": a descriptor is 1–3 words`);
      if (STAGE_WORDS.test(d)) fails.push(`"${d}": looks like a stage direction or sound effect; tags describe the voice only`);
      for (const w of words) if (names.has(w.replace(/[^a-z]/g, ''))) fails.push(`"${d}": contains a character name ("${w}")`);
      if (!RECOMMENDED.has(d)) warns.push(`"${d}" is not in the recommended vocabulary (allowed: ElevenLabs accepts plain-language tags; check it sounds right)`);
    }
    for (const [a, b] of CONFLICTS) if (ds.some((d) => a.includes(d)) && ds.some((d) => b.includes(d))) fails.push(`"[${body}]": contradictory directions in one group`);
  });
  return { fails, warns };
}

/**
 * rows: video-full/voice-overlay.json rows · doc: voice-tags.json · returns
 *   { missing: [key…], stale: [key…], invalid: [msg…], warns: [msg…], texts: [tagged text per row, or null where missing] }
 */
export function checkVoiceTags(rows, doc, names = new Set()) {
  const krows = keyedRows(rows);
  const byKey = new Map((doc?.lines ?? []).map((l) => [`${l.segment}#${l.n}`, l]));
  const out = { missing: [], stale: [], invalid: [], warns: [], texts: [] };
  const known = new Set(krows.map((r) => r.key));
  for (const k of byKey.keys()) if (!known.has(k)) out.stale.push(k);
  for (const r of krows) {
    const e = byKey.get(r.key);
    if (!e) { out.missing.push(r.key); out.texts.push(null); continue; }
    const c = checkTaggedLine(e.tagged, r.text, names);
    for (const f of c.fails) out.invalid.push(`${r.key}: ${f}`);
    for (const w of c.warns) out.warns.push(`${r.key}: ${w}`);
    out.texts.push(c.fails.length ? null : String(e.tagged).trim());
  }
  return out;
}

/* ------------------------------- worklist / check CLI ------------------------------- */

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };

export function loadContext(trial) {
  const overlay = join(trial, 'video-full', 'voice-overlay.json');
  const rows = existsSync(overlay) ? readJson(overlay).rows : null;
  const normPath = join(trial, 'source', 'normalized-input.json');
  const norm = existsSync(normPath) ? readJson(normPath) : null;
  return { rows, norm };
}

export function buildWorklist(trial) {
  const { rows, norm } = loadContext(trial);
  const krows = keyedRows(rows ?? []);
  const { doc } = loadVoiceTags(join(trial, VOICE_TAGS_FILE));
  const have = new Map((doc?.lines ?? []).map((l) => [`${l.segment}#${l.n}`, l.tagged]));
  const L = ['# Voice tags worklist (voice-overlay.xlsx)', '', `${krows.length} lines of external audio need tags (${krows.filter((r) => have.has(r.key)).length} already have an entry in source/voice-tags.json).`, '',
    'Write `source/voice-tags.json` = `{ "schema": "voice-tags/1", "lines": [ { "segment": "E01-43", "n": 1, "tagged": "[cold, whispering] You\'re my assistant, Elena. Nothing more." }, … ] }` with ONE entry per line below (segment + n as printed). Then run `node run-pipeline.mjs <phim>` again; `node tools/voice-tags.mjs check` validates the file alone.', '', '## Rules (ElevenLabs Eleven v3 / v4)', ''];
  RULES.forEach((r, i) => L.push(`${i + 1}. ${r}`));
  L.push('', '## Vocabulary the sources name (anything else is allowed but warned)', '', [...RECOMMENDED].join(', '), '', '## Lines', '');
  for (const r of krows) {
    const sc = norm?.scenes?.find((s) => s.key === r.scene);
    const b = sc?.beats?.[(r.sourceBeat ?? r.beat) - 1];
    const prev = sc?.beats?.slice(Math.max(0, (r.sourceBeat ?? r.beat) - 3), (r.sourceBeat ?? r.beat) - 1) ?? [];
    const next = sc?.beats?.[(r.sourceBeat ?? r.beat)];
    const who = r.speakerLabel ?? r.speaker ?? '?';
    L.push(`### ${r.key} — ${who} · ${r.cls}${r.channel ? ` (${r.channel})` : ''} · ${r.scene}${sc ? ` ${sc.heading}` : ''}`);
    L.push(`- line: ${r.text}`);
    if (b?.parenthetical) L.push(`- script's note for the line: (${b.parenthetical})`);
    if (prev.length) L.push(`- before: ${prev.map((x) => clip(x.kind === 'action' ? x.text : `${x.speakerLabel ?? x.speaker ?? ''}: ${x.text}`, 160)).join(' | ')}`);
    if (next) L.push(`- after: ${clip(next.kind === 'action' ? next.text : `${next.speakerLabel ?? next.speaker ?? ''}: ${next.text}`, 160)}`);
    if (have.has(r.key)) L.push(`- current: ${have.get(r.key)}`);
    L.push('');
  }
  return L.join('\n');
}

export function runCheck(trial) {
  const { rows, norm } = loadContext(trial);
  if (!rows) return { code: 1, lines: ['video-full/voice-overlay.json does not exist: build first'] };
  if (!rows.length) return { code: 0, lines: ['no external audio rows: nothing to tag'] };
  const { doc, errors } = loadVoiceTags(join(trial, VOICE_TAGS_FILE));
  if (errors.length) return { code: 1, lines: errors };
  if (!doc) return { code: 4, lines: [`${VOICE_TAGS_FILE} does not exist (${rows.length} rows need tags)`] };
  const r = checkVoiceTags(rows, doc, nameWords(norm?.characters));
  const lines = [];
  if (r.invalid.length) lines.push(`${r.invalid.length} invalid tag problem(s):`, ...r.invalid.slice(0, 40).map((x) => `  - ${x}`));
  if (r.missing.length) lines.push(`${r.missing.length} row(s) without an entry: ${r.missing.slice(0, 20).join(', ')}${r.missing.length > 20 ? ' …' : ''}`);
  if (r.stale.length) lines.push(`${r.stale.length} entr${r.stale.length === 1 ? 'y' : 'ies'} for rows that no longer exist: ${r.stale.slice(0, 20).join(', ')}`);
  if (r.warns.length) lines.push(`${r.warns.length} warning(s) (outside the recommended vocabulary; not an error):`, ...r.warns.slice(0, 12).map((x) => `  - ${x}`));
  const code = r.invalid.length ? 1 : (r.missing.length || r.stale.length) ? 4 : 0;
  if (!code) lines.unshift(`voice tags OK: ${rows.length} rows`);
  return { code, lines };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const TRIAL = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const cmd = process.argv[2];
  if (cmd === 'worklist') {
    mkdirSync(join(TRIAL, 'planning'), { recursive: true });
    writeFileSync(join(TRIAL, 'planning', 'VOICE-TAGS-WORKLIST.md'), buildWorklist(TRIAL) + '\n', 'utf8');
    console.log('written planning/VOICE-TAGS-WORKLIST.md');
  } else if (cmd === 'check') {
    const r = runCheck(TRIAL);
    console.log(r.lines.join('\n'));
    process.exit(r.code);
  } else { console.log('usage: node tools/voice-tags.mjs worklist | check'); process.exit(2); }
}
