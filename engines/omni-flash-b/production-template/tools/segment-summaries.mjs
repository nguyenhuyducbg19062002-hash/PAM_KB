// Vietnamese summary of every segment, for the column "Tóm tắt segment (tiếng Việt)" of all-video-prompts.xlsx (it sits between "Reference IDs" and "Chú thích ID nhân vật").
//
// The column is for the PERSON who runs the render: it says in a few Vietnamese sentences what happens in the segment and what is said, so a prompt can be found, judged and
// re-ordered without reading 7,000 characters of English. Nothing in a video prompt changes. The summary is written by the model (stage SUMMARIES of run-pipeline); the code checks the form.
//
//   source/segment-summaries-vi.json     { "schema": "segment-summaries-vi/1", "summaries": { "E01-01": "…", "E01-02": "…" } }
//   source/segment-summaries-vi/*.json   optional fragments of the same shape (one file per scene when several agents write in parallel); merged with the main file, the main file wins
//
//   node tools/segment-summaries.mjs worklist   write planning/SEGMENT-SUMMARIES-WORKLIST.md (every segment with the script beats it covers + the rules) — exit 0
//   node tools/segment-summaries.mjs check      exit 0 every segment has a valid summary · 4 file missing / segments missing or stale · 1 invalid summaries
//
// What the check can know: a summary exists for every segment, is Vietnamese prose of a sensible length, carries no prompt ids (@CHAR-…), puts every spoken line (spoken on screen,
// internal voice, narration, voice-over, a voice on the phone or off screen) in “…” quotes, and marks each line that is heard but not seen with its Vietnamese label.
// It cannot know whether the translation is faithful: that stays the model's job and the user's review.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SUMMARIES_FILE = 'source/segment-summaries-vi.json';
export const SUMMARIES_DIR = 'source/segment-summaries-vi';
export const SUMMARIES_SCHEMA = 'segment-summaries-vi/1';
export const SUMMARY_HEADER = 'Tóm tắt segment (tiếng Việt)';
export const MIN_CHARS = 40;
export const MAX_CHARS = 900;

/** label a quoted line must carry when it is HEARD in the segment but its speaker is not shown speaking it */
export const LABELS = {
  internal_voice: 'thoại nội tâm',
  narration: 'lời dẫn',
  voice_over: 'lời dẫn',
  off_screen: 'ngoài hình',
  on_phone: 'qua điện thoại',
  speakerphone: 'qua loa ngoài',
};

export const RULES = [
  'WHAT IT IS. A summary for the person who renders the video, in Vietnamese: who is where, what they do and what happens, in the order of the segment, 1–4 sentences (40–900 characters), one paragraph, no line breaks. It describes the segment\'s story content; it is not a translation of the English prompt and uses no camera, lens or prompt jargon.',
  'FAITHFUL. Only what the script beats of the segment (printed under each heading) say. Do not add events, motives or feelings the beats do not show, and do not describe anything the segment does not cover (the segment before and after have their own summaries).',
  'NAMES. Use the characters\' names as the script writes them (Miles, Harper). The ids of the prompt (@CHAR-…, CHAR-X-1, LOC-3) never appear in a summary.',
  'EVERY SPOKEN LINE IS IN IT. Put each line of the segment (spoken on screen, internal voice, narration, voice-over, a voice on the phone or off screen) in curly quotes “…” translated into natural Vietnamese, after the speaker\'s name ("Harper nói: “…”"). Short lines may be quoted whole; a long line keeps its meaning but may be shortened. The number of “…” quotes is at least the number of lines listed under the heading.',
  'LINES HEARD BUT NOT SEEN CARRY A LABEL. A line the worklist marks with a label is followed in the summary by that label in brackets, exactly: (thoại nội tâm) for an internal voice, (lời dẫn) for narration or voice-over, (ngoài hình) for a voice from outside the frame, (qua điện thoại) for a phone voice, (qua loa ngoài) for a speakerphone. Example: Tess nghĩ: “Mình không muốn gây rắc rối.” (thoại nội tâm).',
  'TEXT ON SCREENS OR SIGNS. Mention it only when a beat puts it on a prop (a message, a sign) and then in the same “…” quotes without a label.',
  'USE (the producer). The column sits next to the prompt and the Reference IDs in all-video-prompts.xlsx: read it to find the segment, check that the right images are attached and see what the voice-overlay lines belong to.',
];

const VI_LETTER = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const QUOTE_RE = /“[^”]+”|"[^"]+"/g;
const ID_RE = /@|(?<![A-Za-z0-9-])(?:CHAR|LOC|PROP|INC)-[A-Z0-9]/;

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };

/** the segments of the build in canonical order: [{ position, segmentId, scene, heading, sourceBeats, durationSeconds }]; [] before the first build */
export function listSegments(trial) {
  const base = join(trial, 'video-full');
  if (!existsSync(base)) return [];
  const out = [];
  for (const d of readdirSync(base).filter((x) => /^\d+$/.test(x))) {
    const f = join(base, d, 'source.json');
    if (!existsSync(f)) continue;
    const s = readJson(f);
    out.push({ position: s.position ?? Number(d), segmentId: s.segmentId, scene: s.scene, heading: s.heading, sourceBeats: s.sourceBeats, durationSeconds: s.durationSeconds });
  }
  return out.sort((a, b) => a.position - b.position);
}

/** main file + fragments → { summaries: { id: text }, errors: [msg] } (missing files are not an error: summaries is {} then) */
export function loadSummaries(trial) {
  const summaries = {};
  const errors = [];
  const files = [];
  const dir = join(trial, SUMMARIES_DIR);
  if (existsSync(dir)) for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) files.push(join(dir, f));
  if (existsSync(join(trial, SUMMARIES_FILE))) files.push(join(trial, SUMMARIES_FILE)); // last, so the main file wins
  for (const f of files) {
    try {
      const j = readJson(f);
      if (j.schema !== SUMMARIES_SCHEMA || !j.summaries || typeof j.summaries !== 'object' || Array.isArray(j.summaries)) { errors.push(`${f.slice(trial.length + 1).replace(/\\/g, '/')}: expected { "schema": "${SUMMARIES_SCHEMA}", "summaries": { "E01-01": "…" } }`); continue; }
      Object.assign(summaries, j.summaries);
    } catch (e) { errors.push(`${f.slice(trial.length + 1).replace(/\\/g, '/')} is not valid JSON: ${e.message}`); }
  }
  return { summaries, errors, found: files.length > 0 };
}

/**
 * the speech units of one segment, in beat order: [{ beat, speaker, text, label|null, via }] — label is null for a line spoken on screen.
 * `input` is video-full/input.json, the beats the build really used: a long line is cut into parts there (beat.split) and every segment's beat range counts
 * those parts, so the text of a beat is the part of the line that segment speaks (normalized-input.json still has the whole line under the old numbering).
 */
export function speechUnits(seg, input, overlayRows) {
  const scene = input?.scenes?.find((s) => s.id === seg.scene);
  if (!scene) return [];
  const ext = new Map((overlayRows ?? []).filter((r) => r.segmentId === seg.segmentId).map((r) => [r.beat, r]));
  const nameOf = (b) => {
    const c = input.characters?.find((x) => x.id === b.speaker);
    return b.speakerLabel || c?.aliases?.[0] || c?.name || b.speaker || null;
  };
  const out = [];
  for (let n = seg.sourceBeats[0]; n <= seg.sourceBeats[1]; n += 1) {
    const b = scene.beats.find((x) => x.n === n);
    if (!b || (b.kind !== 'line' && b.kind !== 'voice')) continue;
    const e = ext.get(n);
    const key = e ? (e.kind === 'voice' ? (e.voice ?? 'narration') : (e.channel ?? e.cls)) : null;
    const label = e ? (LABELS[key] ?? LABELS[e.cls] ?? 'ngoài hình') : null;
    out.push({ beat: n, speaker: nameOf(b), text: b.text, label, via: e ? (key ?? '?') : 'on screen' });
  }
  return out;
}

/** form of ONE summary against the units of its segment → [problem…] */
export function checkSummary(text, units) {
  const fails = [];
  const t = String(text ?? '');
  if (!t.trim()) return ['empty summary'];
  if (/[\r\n]/.test(t)) fails.push('one paragraph only: no line breaks');
  if (t.trim().length < MIN_CHARS) fails.push(`too short (${t.trim().length} characters; at least ${MIN_CHARS})`);
  if (t.length > MAX_CHARS) fails.push(`too long (${t.length} characters; at most ${MAX_CHARS})`);
  if (!VI_LETTER.test(t)) fails.push('does not look like Vietnamese (no Vietnamese letters)');
  if (ID_RE.test(t)) fails.push('contains a prompt id or a "@" tag (names only, never @CHAR-… / CHAR-X-1 / LOC-n)');
  const quotes = t.match(QUOTE_RE) ?? [];
  if (units.length && quotes.length < units.length) fails.push(`${units.length} spoken line(s) in the segment but only ${quotes.length} quoted “…” in the summary`);
  for (const lab of new Set(units.map((u) => u.label).filter(Boolean))) if (!t.includes(`(${lab})`)) fails.push(`a line heard but not seen needs the label "(${lab})" after its quote`);
  return fails;
}

/** every segment against the file(s) → { missing, stale, invalid, texts: { id: text } } */
export function checkAll(trial) {
  const segs = listSegments(trial);
  const inputPath = join(trial, 'video-full', 'input.json');
  const norm = existsSync(inputPath) ? readJson(inputPath) : null;
  const overlayPath = join(trial, 'video-full', 'voice-overlay.json');
  const rows = existsSync(overlayPath) ? readJson(overlayPath).rows : [];
  const { summaries, errors, found } = loadSummaries(trial);
  const r = { segments: segs.length, missing: [], stale: [], invalid: [...errors], texts: {}, found };
  const known = new Set(segs.map((s) => s.segmentId));
  for (const k of Object.keys(summaries)) if (!known.has(k)) r.stale.push(k);
  for (const s of segs) {
    const t = summaries[s.segmentId];
    if (typeof t !== 'string' || !t.trim()) { r.missing.push(s.segmentId); continue; }
    const fails = checkSummary(t, speechUnits(s, norm, rows));
    for (const f of fails) r.invalid.push(`${s.segmentId}: ${f}`);
    if (!fails.length) r.texts[s.segmentId] = t.trim();
  }
  return r;
}

export function buildWorklist(trial) {
  const segs = listSegments(trial);
  const norm = readJson(join(trial, 'video-full', 'input.json'));
  const overlayPath = join(trial, 'video-full', 'voice-overlay.json');
  const rows = existsSync(overlayPath) ? readJson(overlayPath).rows : [];
  const { summaries } = loadSummaries(trial);
  const L = ['# Segment summaries worklist (column "Tóm tắt segment (tiếng Việt)" of all-video-prompts.xlsx)', '',
    `${segs.length} segments need a Vietnamese summary (${segs.filter((s) => summaries[s.segmentId]).length} already have one).`, '',
    'Write `source/segment-summaries-vi.json` = `{ "schema": "segment-summaries-vi/1", "summaries": { "E01-01": "…", … } }` with ONE entry per segment below (the id in the heading). When several agents write at once, each writes its own fragment `source/segment-summaries-vi/<scene>.json` in the same shape. Then check with `node tools/segment-summaries.mjs check`.', '',
    '## Rules', ''];
  RULES.forEach((r, i) => L.push(`${i + 1}. ${r}`));
  L.push('', '## Segments', '');
  for (const s of segs) {
    const scene = norm.scenes.find((x) => x.id === s.scene);
    const units = speechUnits(s, norm, rows);
    L.push(`### ${s.segmentId} — STT ${s.position} · ${s.scene} ${s.heading ?? ''} · ${s.durationSeconds}s · beats ${s.sourceBeats[0]}-${s.sourceBeats[1]}`);
    L.push(`- needs at least ${units.length} quoted line(s)${units.some((u) => u.label) ? `; labels: ${[...new Set(units.filter((u) => u.label).map((u) => `(${u.label})`))].join(' ')}` : ''}`);
    for (let n = s.sourceBeats[0]; n <= s.sourceBeats[1]; n += 1) {
      const b = scene?.beats?.find((x) => x.n === n);
      if (!b) continue;
      const u = units.find((x) => x.beat === n);
      if (u) L.push(`- beat ${n} · SPEECH${u.label ? ` heard, not seen: ${u.via} → label (${u.label})` : ' on screen'} · ${u.speaker ?? '?'}: ${clip(u.text, 500)}`);
      else L.push(`- beat ${n} · ${clip(b.text, 500)}`);
    }
    if (summaries[s.segmentId]) L.push(`- current: ${summaries[s.segmentId]}`);
    L.push('');
  }
  return L.join('\n');
}

export function runCheck(trial) {
  if (!listSegments(trial).length) return { code: 1, lines: ['video-full/ has no segments: build first'] };
  const r = checkAll(trial);
  const lines = [];
  if (!r.found) return { code: 4, lines: [`${SUMMARIES_FILE} does not exist (${r.segments} segments need a Vietnamese summary)`] };
  if (r.invalid.length) lines.push(`${r.invalid.length} invalid summary problem(s):`, ...r.invalid.slice(0, 40).map((x) => `  - ${x}`), ...(r.invalid.length > 40 ? [`  … and ${r.invalid.length - 40} more`] : []));
  if (r.missing.length) lines.push(`${r.missing.length} segment(s) without a summary: ${r.missing.slice(0, 20).join(', ')}${r.missing.length > 20 ? ' …' : ''}`);
  if (r.stale.length) lines.push(`${r.stale.length} entr${r.stale.length === 1 ? 'y' : 'ies'} for segments that no longer exist: ${r.stale.slice(0, 20).join(', ')}`);
  const code = r.invalid.length ? 1 : (r.missing.length || r.stale.length) ? 4 : 0;
  if (!code) lines.unshift(`segment summaries OK: ${r.segments} segments`);
  return { code, lines };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const cmd = process.argv[2];
  if (cmd === 'worklist') {
    mkdirSync(join(TRIAL, 'planning'), { recursive: true });
    writeFileSync(join(TRIAL, 'planning', 'SEGMENT-SUMMARIES-WORKLIST.md'), `${buildWorklist(TRIAL)}\n`, 'utf8');
    console.log('written planning/SEGMENT-SUMMARIES-WORKLIST.md');
  } else if (cmd === 'check') {
    const r = runCheck(TRIAL);
    console.log(r.lines.join('\n'));
    process.exit(r.code);
  } else { console.log('usage: node tools/segment-summaries.mjs worklist | check'); process.exit(2); }
}
