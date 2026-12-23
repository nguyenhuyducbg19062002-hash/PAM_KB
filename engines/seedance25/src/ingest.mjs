// M1 ingest: screenplay markdown -> script.json (scenes, numbered beats, lines).
// Handles the layout used by the Owner's Writer files:
//   # Episode N: Title / ## Scene N / **HEADING** / **Characters:** ... /
//   **NAME** (parenthetical): "line"  / action paragraphs.
// Also (2026-11-25, film hero-name): **NAME** (paren) "line" without a colon, several quoted parts per
// cue, **EXT./INT. …** headings, and SUPER: lines (action beats that keep their on-screen text).
// A deliberately small parser; the regression test compares it with the old pipeline's
// normalized-input.json for every scene of the reference film.
import { norm, sha256 } from './util.mjs';

const EPISODE = /^#\s+Episode\s+(\d+)\s*[:.\-–—]?\s*(.*)$/i;
const SCENE = /^##\s+Scene\s+(\d+)\s*$/i;
// "INT./EXT." and "EXT./INT." (dot before the slash) are read as well as "INT/EXT".
export const HEADING = /^\*\*((?:INT|EXT|INT\.?\/EXT|EXT\.?\/INT|I\/E)\.?\s.*?)\*\*\s*$/;
const CHARS = /^\*\*Characters:\*\*\s*(.*)$/i;
const LINE = /^\*\*([^*]+?)\*\*\s*(?:\(([^)]*)\))?\s*:\s*(.+)$/;
// Second cue layout (no colon): **NAME** (paren) "line" — optionally several quoted parts, each after
// its own inline direction: **NAME** "part one." (beat) "part two." Every part becomes its own line
// beat with the same speaker, so the inline direction stays with the words it governs.
const BARE_CUE = /^\*\*([A-Z0-9 .'\-&]+?)\*\*\s*(\(.*|["“].*)$/;
const PART = /^\s*(?:\(([^)]*)\)\s*)?["“]([^"”]*)["”]/;
// On-screen text (screenplay SUPER): an action beat that also keeps the exact text to be shown.
const SUPER = /^SUPER:\s*(.+)$/;

// Parts of a colon-less cue, or null when the rest of the line is not only (paren) "quote" parts.
// A direction after the last quoted part, with no words after it ("line." (but he hands over a card)),
// is `trailing`: the parser reads it as its own action beat right after the cue's lines (2026-12-10, r040 the-last-key).
const TRAILING = /^\s*\(([^)]*)\)\s*$/;
// An action written without brackets between two quoted parts ("part one." He lays down a page. "part two.")
// is its own action beat between the two lines, when it is a whole sentence: capital first, end mark last,
// no quote inside. A speech tag ("she says.") is not one, and text after the last part still stops the
// intake (2026-12-11, r041 the-house-i-built-for-her line 795).
const BETWEEN = /^\s*([A-Z][^"“”(]*[.!?])\s*(?=["“(])/;
export function bareCueParts(line) {
  const m = line.match(BARE_CUE);
  if (!m || !/[A-Z]/.test(m[1])) return null;
  let rest = m[2]; const parts = [];
  for (;;) {
    const p = rest.match(PART);
    if (!p) {
      const a = parts.length ? rest.match(BETWEEN) : null;
      const next = a ? rest.slice(a[0].length).match(PART) : null;
      if (!next) break;
      parts.push({ action: a[1].trim() });
      rest = rest.slice(a[0].length);
      continue;
    }
    parts.push({ parenthetical: (p[1] || '').trim(), text: p[2] });
    rest = rest.slice(p[0].length);
  }
  const t = parts.length ? rest.match(TRAILING) : null;
  if (!parts.length || (rest.trim() && !(t && t[1].trim()))) return null;
  return t ? { label: m[1].trim(), parts, trailing: t[1].trim() } : { label: m[1].trim(), parts };
}
export const isCueLine = (line) => {
  const m = line.match(LINE);
  return !!(m && /^[A-Z0-9 .'\-&]+$/.test(m[1].trim())) || !!bareCueParts(line);
};

const pad = (n) => String(n).padStart(2, '0');
export const speakerId = (label) => 'CHAR-' + label.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');

function unquote(s) {
  const t = s.trim();
  const m = t.match(/^["“](.*)["”]$/s);
  return m ? m[1] : t;
}

export function channelOf(paren) {
  const p = (paren || '').toUpperCase();
  if (/\bV\.?O\b/.test(p)) return 'voiceover';
  if (/\bO\.?S\b/.test(p)) return 'offscreen';
  // Heard through a phone only when the cue says so ("(PHONE)", "(on the phone)", "(over speakerphone)").
  // "(into phone)", "(to phone)", "(holding her phone high)" are a visible speaker talking to or with a phone.
  if (/^(ON |OVER |THROUGH |VIA )?(THE |A )?(SPEAKER)?PHONE(?![A-Z])/.test(p.trim())) return 'on_phone';
  return null;
}

export function parseScreenplay(md) {
  const lines = md.replace(/^﻿/, '').split(/\r?\n/);
  const scenes = [];
  let episode = null; let scene = null;
  const flush = () => { if (scene) scenes.push(scene); scene = null; };
  for (const raw of lines) {
    const line = raw.trim();
    let m;
    if ((m = line.match(EPISODE))) { flush(); episode = { key: 'EP' + pad(m[1]), title: m[2].trim() }; continue; }
    if (!episode) continue;
    if ((m = line.match(SCENE))) {
      flush();
      scene = { key: `${episode.key}-S${m[1]}`, episode: episode.key, heading: null, listed: [], beats: [] };
      continue;
    }
    // A markdown heading is "#" + space; an action line may start with "#" ("#109: MR 2/6.", 2026-12-10, r040 the-last-key).
    if (!scene || !line || line === '---' || line.startsWith('>') || /^#+(\s|$)/.test(line)) continue;
    if (!scene.heading && (m = line.match(HEADING))) { scene.heading = m[1].trim(); continue; }
    if ((m = line.match(CHARS))) { scene.listed = m[1].split(',').map((s) => s.trim()).filter(Boolean); continue; }
    const n = scene.beats.length + 1;
    if ((m = line.match(LINE)) && /^[A-Z0-9 .'\-&]+$/.test(m[1].trim())) {
      const label = m[1].trim();
      const beat = { n, kind: 'line', speakerLabel: label, speaker: speakerId(label), parenthetical: (m[2] || '').trim(), text: norm(unquote(m[3])) };
      const ch = channelOf(beat.parenthetical);
      if (ch) beat.channel = ch;
      scene.beats.push(beat);
      continue;
    }
    const bare = bareCueParts(line);
    if (bare) {
      let cueCh = null;
      for (const p of bare.parts) {
        if (p.action) { scene.beats.push({ n: scene.beats.length + 1, kind: 'action', text: norm(p.action) }); continue; }
        const beat = { n: scene.beats.length + 1, kind: 'line', speakerLabel: bare.label, speaker: speakerId(bare.label), parenthetical: p.parenthetical, text: norm(p.text) };
        // A later part of the same cue ("(beat)", "(a sip)") keeps the cue's channel: a V.O. speaker
        // does not come into the room between two parts of one cue (2026-12-02, the-dropped-pen EP12-S2 b6).
        const ch = channelOf(beat.parenthetical) || cueCh;
        if (ch) { beat.channel = ch; cueCh = ch; }
        scene.beats.push(beat);
      }
      if (bare.trailing) scene.beats.push({ n: scene.beats.length + 1, kind: 'action', text: norm(bare.trailing) });
      continue;
    }
    const action = { n, kind: 'action', text: norm(line.replace(/\*+/g, '')) };
    if ((m = line.match(SUPER))) action.onscreen_text = norm(m[1]);
    scene.beats.push(action);
  }
  flush();
  // One person, two cue spellings: a cue "FIRST LAST" whose first word is itself a cue of the same
  // script ("KAYLA PRICE (22, ...)" at her introduction, "KAYLA" later) names the same speaker.
  // The label stays as written; only the speaker id is the short one (2026-12-02, the-empty-chair).
  const labels = new Set(scenes.flatMap((s) => s.beats.filter((b) => b.kind === 'line').map((b) => b.speakerLabel)));
  for (const s of scenes) for (const b of s.beats) {
    if (b.kind !== 'line') continue;
    // PAM 23/12/2026 (IDEA_21_12_01 EP05-S3 "CLAIRE & GRANT", EP14-S7 "CLAIRE & GRANT & MADISON"): a cue that joins
    // names with "&" or "AND" is one line said together. The first name is the speaker (as before); the others are
    // kept in `together`, so the prompt does not close their mouths. A cue without a joined name is unchanged.
    const names = b.speakerLabel.split(/\s*(?:&|\bAND\b)\s*/).map((x) => x.trim()).filter(Boolean);
    if (names.length > 1) {
      const idOf = (nm) => { const f = nm.split(/\s+/)[0]; return speakerId(f !== nm && labels.has(f) ? f : nm); };
      b.speaker = idOf(names[0]);
      const rest = [...new Set(names.slice(1).map(idOf))].filter((id) => id !== b.speaker);
      if (rest.length) b.together = rest;
      continue;
    }
    const first = b.speakerLabel.split(/\s+/)[0];
    if (first !== b.speakerLabel && labels.has(first)) b.speaker = speakerId(first);
  }
  return scenes;
}

export function ingest(md, sourceFile) {
  const scenes = parseScreenplay(md);
  const lineCount = scenes.reduce((a, s) => a + s.beats.filter((b) => b.kind === 'line').length, 0);
  return {
    schema: 'script/1',
    source: { file: sourceFile, sha256: sha256(md) },
    stats: { scenes: scenes.length, beats: scenes.reduce((a, s) => a + s.beats.length, 0), lines: lineCount },
    scenes,
  };
}

// Full scene text, used for verbatim quote checks.
export const sceneText = (scene) => scene.beats.map((b) => b.text).join(' ');
