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
// The Writer's Scene Intent (P3, 2026-12-15): "> SCENE INTENT: …" (what a moment means to the people in it) and "> HIDDEN FROM VIEWER: …"
// (what the audience must not know yet); a ">" line right under one continues it. Never a beat, a line or on-screen
// text: kept beside the beats as scene.intent [{after, kind, text}]. A scene without it has no such key.
const INTENT = /^>\s*\**\s*(SCENE INTENT|HIDDEN FROM VIEWER)\s*\**\s*:\s*\**\s*(.*)$/;
const NOT_INTENT = /^>\s*(?:🎣|📺|END\b)/u;

// Parts of a colon-less cue, or null when the rest of the line is not only (paren) "quote" parts.
// A direction after the last quoted part, with no words after it ("line." (but he hands over a card)),
// is `trailing`: the parser reads it as its own action beat right after the cue's lines (2026-12-10, r040 the-last-key).
const TRAILING = /^\s*\(([^)]*)\)\s*$/;
// An action written without brackets between two quoted parts ("part one." He lays down a page. "part two.")
// is its own action beat between the two lines, when it is a whole sentence: capital first, end mark last,
// no quote inside. A speech tag ("she says.") is not one, and text after the last part still stops the
// intake (2026-12-11, r041 the-house-i-built-for-her line 795).
const BETWEEN = /^\s*([A-Z][^"“”(]*[.!?])\s*(?=["“(])/;
// A whole sentence after the last quoted part ("line—" He can't finish it.) is the same action, written without brackets
// and placed last: same shape as BETWEEN (capital first, end mark last, no quote or bracket inside), so a speech tag
// or loose words ("No." and then he leaves) still stop the intake (2026-12-15, r045 the-million-dollar-junk line 821).
const TRAILING_SENTENCE = /^\s*([A-Z][^"“”()]*[.!?])\s*$/;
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
  const t = parts.length ? (rest.match(TRAILING) || rest.match(TRAILING_SENTENCE)) : null;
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

// Markdown emphasis inside a line ("We *lived* here?") is the Writer's typography, never a sign to be spoken: the same
// rule as for action beats (the-millionaire-next-door, 2026-12-24).
const spoken = (s) => norm(s.replace(/\*+/g, ''));

// What a live far voice comes out of when the cue names something other than a phone; the prompt calls it that.
export function deviceOf(paren) {
  const m = /^(?:(?:V\.?O|O\.?S)\b[\s.,;/-]*)?(?:ON|OVER|THROUGH|VIA)\s+(?:THE\s+|A\s+)?(?:(?:BUS|TWO-WAY)\s+)?(RADIO|LOUDSPEAKER|SPEAKER)S?(?![A-Z])/.exec(String(paren || '').trim().toUpperCase());
  return m ? (m[1] === 'RADIO' ? 'radio' : 'speaker') : null;
}
export function channelOf(paren) {
  const p = (paren || '').toUpperCase();
  // "(V.O., phone)" is a phone voice the people in the room may hear, and "(on video)" a recording that plays in the
  // scene; only a bare V.O. is for the audience alone (the-favorite-daughter-in-law, 2026-12-22).
  if (/\b(?:V\.?O|O\.?S)\b[\s.,;/-]*(?:(?:ON|OVER|THROUGH|VIA)\s+)?(?:THE\s+|A\s+)?(?:SPEAKER)?PHONE(?![A-Z])/.test(p)) return 'on_phone';
  if (/(?:^|[\s.,;/-])(?:ON|IN)\s+(?:THE\s+|A\s+)?(?:VIDEO|RECORDING|VOICEMAIL)(?![A-Z])/.test(p)) return 'on_video';
  // A live voice that comes out of a radio or a loudspeaker, or another person's phone: the room hears it, its speaker is
  // elsewhere (r111 "(over the speakers)", "(on Miss Odile's phone, held up)"; r113 "(V.O., on the radio)"; 2026-12-25).
  // "(on his phone)" stays a visible person busy with a phone.
  if (deviceOf(paren)) return 'on_phone';
  if (/^(?:ON|OVER)\s+(?:THE\s+OTHER|(?:[A-Z.]+\s+){0,2}[A-Z]+['’]S)\s+(?:SPEAKER)?PHONE(?![A-Z])/.test(p.trim())) return 'on_phone';
  if (/\bV\.?O\b/.test(p)) return 'voiceover';
  // "(over the flash, to Sarah)": the teller's voice over pictures of another time; nobody in them says it (2026-12-30).
  if (/^OVER (?:THE |A |THIS )?(?:FLASH(?:BACKS?|ES)?|MEMORY|MEMORIES|MONTAGE)(?![A-Z])/.test(p.trim())) return 'voiceover';
  if (/\bO\.?S\b/.test(p)) return 'offscreen';
  // "(off, to someone with him)": "off" alone before a comma or the end is the same cue as O.S.; "(off her look)" is not (r107, 2026-12-24).
  if (/^OFF\s*(?:[,;]|$)/.test(p.trim())) return 'offscreen';
  // "(on the TV)", "(on the laptop)", "(on the screen)", "(from the phones)": the speaker is in the picture a device plays, not in
  // the room; a live call is "(on the phone)" (r109 the-woman-paid-to-ruin-him, 2026-12-24).
  if (/^(?:(?:ON|FROM)\s+(?:THE\s+|A\s+|HER\s+|HIS\s+)?(?:(?:BIG|GIANT)\s+)?(?:TV|TELEVISION|LAPTOP|TABLET|SCREEN)|FROM\s+(?:THE\s+|A\s+|HER\s+|HIS\s+)?PHONES?)(?![A-Z])/.test(p.trim())) return 'on_video';
  // Heard through a phone only when the cue says so ("(PHONE)", "(on the phone)", "(over speakerphone)").
  // "(into phone)", "(to phone)", "(holding her phone high)" are a visible speaker talking to or with a phone.
  if (/^(ON |OVER |THROUGH |VIA )?(THE |A )?(SPEAKER)?PHONE(?![A-Z])/.test(p.trim())) return 'on_phone';
  // The same three channels in plain words (the-millionaire-next-door, 2026-12-24): a call heard over a car's speaker,
  // a recording of a voice, a person who calls from another floor or room.
  if (/^(?:ON|OVER|THROUGH|VIA)\s+(?:THE\s+|A\s+|HER\s+|HIS\s+)?(?:CAR(?:'S|’S)?\s+)(?:SPEAKERS?|BLUETOOTH)(?![A-Z])/.test(p.trim())) return 'on_phone';
  if (/^(?:PRE-?)?RECORDED(?![A-Z])/.test(p.trim())) return 'on_video';
  if (/^(?:(?:CALLING|SHOUTING|YELLING|HOLLERING|CALLS|SHOUTS)\s+)?(?:DOWN\s+|UP\s+)?FROM\s+(?:UPSTAIRS|DOWNSTAIRS|(?:THE\s+NEXT|ANOTHER)\s+ROOM)(?![A-Z])/.test(p.trim())) return 'offscreen';
  return null;
}

// A direction inside a spoken line ("I know who YOU are. (calling back) SAM!") is the writer's note to the actor, never a
// word they say: in the braces of a prompt it would be read aloud (the-father-she-rented EP04-S1, 2026-12-24). It joins
// the cue's parenthetical with the words it stands before; the line keeps only what is spoken.
const INLINE_DIR = /\s*\(([a-z][^()]*)\)\s*/g;
export function spokenPart(text) {
  const notes = [];
  const said = norm(String(text).replace(INLINE_DIR, (m, dir, at, all) => {
    const next = all.slice(at + m.length).replace(INLINE_DIR, ' ').trim().split(/\s+/).slice(0, 4).join(' ');
    notes.push(next ? `${norm(dir)}, before "${next}"` : norm(dir)); return ' ';
  }));
  return said ? { said, notes } : { said: text, notes: [] };
}

export function parseScreenplay(md) {
  const lines = md.replace(/^﻿/, '').split(/\r?\n/);
  const scenes = [];
  let episode = null; let scene = null; let note = null;
  const flush = () => { if (scene) scenes.push(scene); scene = null; };
  for (const raw of lines) {
    const line = raw.trim();
    let m; const open = note; note = null;
    if ((m = line.match(EPISODE))) { flush(); episode = { key: 'EP' + pad(m[1]), title: m[2].trim() }; continue; }
    if (!episode) continue;
    if ((m = line.match(SCENE))) {
      flush();
      scene = { key: `${episode.key}-S${m[1]}`, episode: episode.key, heading: null, listed: [], beats: [] };
      continue;
    }
    // A markdown heading is "#" + space; an action line may start with "#" ("#109: MR 2/6.", 2026-12-10, r040 the-last-key).
    if (scene && (m = line.match(INTENT))) { note = { after: scene.beats.length, kind: m[1] === 'SCENE INTENT' ? 'intent' : 'hidden', text: norm(m[2]) }; (scene.intent ||= []).push(note); continue; }
    if (open && line.startsWith('>') && !NOT_INTENT.test(line)) { open.text = norm(`${open.text} ${line.slice(1)}`); note = open; continue; }
    if (!scene || !line || line === '---' || line.startsWith('>') || /^#+(\s|$)/.test(line)) continue;
    if (!scene.heading && (m = line.match(HEADING))) { scene.heading = m[1].trim(); continue; }
    if ((m = line.match(CHARS))) { scene.listed = m[1].split(',').map((s) => s.trim()).filter(Boolean); continue; }
    const n = scene.beats.length + 1;
    if ((m = line.match(LINE)) && /^[A-Z0-9 .'\-&]+$/.test(m[1].trim())) {
      const label = m[1].trim();
      const beat = { n, kind: 'line', speakerLabel: label, speaker: speakerId(label), parenthetical: (m[2] || '').trim(), text: spoken(unquote(m[3])) };
      const ch = channelOf(beat.parenthetical);
      if (ch) beat.channel = ch;
      if (ch === 'on_phone' && deviceOf(beat.parenthetical)) beat.over = deviceOf(beat.parenthetical);
      scene.beats.push(beat);
      continue;
    }
    const bare = bareCueParts(line);
    if (bare) {
      let cueCh = null; let cueOver = null;
      for (const p of bare.parts) {
        if (p.action) { scene.beats.push({ n: scene.beats.length + 1, kind: 'action', text: norm(p.action) }); continue; }
        const beat = { n: scene.beats.length + 1, kind: 'line', speakerLabel: bare.label, speaker: speakerId(bare.label), parenthetical: p.parenthetical, text: spoken(p.text) };
        // A later part of the same cue ("(beat)", "(a sip)") keeps the cue's channel: a V.O. speaker
        // does not come into the room between two parts of one cue (2026-12-02, the-dropped-pen EP12-S2 b6).
        const ch = channelOf(p.parenthetical) || cueCh;
        if (ch) { beat.channel = ch; cueCh = ch; }
        const over = deviceOf(p.parenthetical) || cueOver;
        if (over && ch === 'on_phone') { beat.over = over; cueOver = over; }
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
  for (const b of scenes.flatMap((s) => s.beats.filter((x) => x.kind === 'line'))) {
    const { said, notes } = spokenPart(b.text);
    if (notes.length) { b.text = said; b.parenthetical = [b.parenthetical, ...notes].filter(Boolean).join('; '); }
  }
  // "ROCHELLE'S VOICE (V.O.)": a cue that names a voice, not a person, is a message or a tape somebody in the scene plays
  // and hears ("He presses the button."), not a narrator for the audience alone (the-bus-that-never-stopped EP11-S1, 2026-12-25).
  for (const b of scenes.flatMap((s) => s.beats)) if (b.channel === 'voiceover' && /['’]S VOICE$/i.test(b.speakerLabel)) b.channel = 'on_video';
  // One person, two cue spellings: a cue "FIRST LAST" whose first word is itself a cue of the same
  // script ("KAYLA PRICE (22, ...)" at her introduction, "KAYLA" later) names the same speaker.
  // The label stays as written; only the speaker id is the short one (2026-12-02, the-empty-chair).
  const labels = new Set(scenes.flatMap((s) => s.beats.filter((b) => b.kind === 'line').map((b) => b.speakerLabel)));
  for (const s of scenes) for (const b of s.beats) {
    if (b.kind !== 'line') continue;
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

// A script finished before 2026-12-15 has the Writer's meaning in a file of its own (Performance Map). Its words become
// the scene's intent, so the rest of the pipeline knows one form only: the script's. Nothing is judged or anchored here.
// A Map written for another script is refused; a block written for another version of its scene is left out and named.
export function readPerformanceMap(script, mapMd) {
  if (script.scenes.some((s) => s.intent?.length)) return ['the script has its own Scene Intent: the separate Performance Map is not used'];
  const text = String(mapMd || '').replace(/^\uFEFF/, ''); const notes = []; const found = new Set();
  const sha = /script[^\n]{0,40}?sha-?256\s*[:=]?\s*`?([0-9a-f]{64})/i.exec(text);
  if (sha && sha[1].toLowerCase() !== script.source.sha256) throw new Error(`the Performance Map was written for another script (sha256 ${sha[1].slice(0, 12)}..., this one is ${script.source.sha256.slice(0, 12)}...): ask the Writer for the Map of this script`);
  const bag = (s) => new Set(norm(s).toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean));
  let ep = null; let scene = null; let entry = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim(); let m;
    if ((m = /^#\s+EPISODE\s+(\d+)\b/i.exec(line))) { ep = `EP${pad(m[1])}`; scene = null; continue; }
    if (/^#{1,3}\s+(Sources|Appendix)\b/i.test(line)) { ep = null; scene = null; continue; }
    if (ep && (m = /^##\s+Sc\s*(\d+)\s*[—–-]+\s*(.*)$/i.exec(line))) {
      const key = `${ep}-S${m[1]}`; scene = script.scenes.find((s) => s.key === key) || null; entry = null;
      const head = bag(scene?.heading || ''); const other = [...bag(m[2])].filter((w) => !head.has(w));
      if (scene && other.length) { notes.push(`${key}: the Performance Map block was written for another version of this scene ("${m[2]}"): not used`); scene = null; }
      if (scene) { scene.intent = []; found.add(key); }
      continue;
    }
    if (!scene || !line || /^(---+|WHY:|PURPOSE:|BEATS:|EXIT:|Basis:)/i.test(line)) { if (/^(Basis|PURPOSE|WHY):/i.test(line)) entry = null; continue; }
    const add = (kind, s) => { entry = { after: 0, kind, text: norm(s) }; scene.intent.push(entry); };
    if ((m = /^(\d+)\.\s+(.+?)\s*(?:←|<-)\s*(.*)$/.exec(line))) { add('intent', `${m[2]}, at ${m[3]}:`); continue; }
    if ((m = /^(POWER|ENTRY):\s*(.*)$/i.exec(line))) { if (!/^none\b/i.test(m[2])) add('intent', `${m[1].toUpperCase() === 'POWER' ? 'Power' : 'Coming in'}: ${m[2]}`); continue; }
    if ((m = /^[-•]\s*(.+?):\s*(.*)$/.exec(line))) { add('intent', `${m[1]}, leaving the scene: ${m[2]}`); continue; }
    if (entry) entry.text = norm(`${entry.text} ${line.replace(/^Meaning:\s*/i, '').replace(/^Don['’]?t play:\s*/i, 'Not: ')}`);
  }
  for (const s of script.scenes) if (found.has(s.key)) s.intent = s.intent.flatMap((x) => { const h = /\s*HIDDEN FROM VIEWER:?\s*/i.exec(x.text); return h ? [{ ...x, text: x.text.slice(0, h.index) }, { ...x, kind: 'hidden', text: x.text.slice(h.index + h[0].length) }] : [x]; }).filter((x) => x.text);
  return notes;
}

// Full scene text, used for verbatim quote checks.
export const sceneText = (scene) => scene.beats.map((b) => b.text).join(' ');
