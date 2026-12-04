// External audio → voice-overlay.xlsx (two columns, nothing else).
//
// Omni handles a spoken line badly when the speaker is not in the picture, and it lip-syncs any text it is given. Every unit of speech / voice
// in the source therefore has exactly ONE destination, decided per segment by visibility (compiler.routeBeat):
//
//   OMNI GENERATED ON-SCREEN SPEECH   the speaker is visible in the segment → the line is written verbatim into the video prompt
//   EXTERNAL AUDIO OVERLAY            everything else → this workbook, generated outside Omni and laid over the video later:
//                                     internal voice · narration (only where the source has it) · voice-over / recorded / memory voice ·
//                                     off-screen / phone / speakerphone speakers who are not visible · incidental heard-only speakers
//
//   ID segment | Nội dung thoại tạo ngoài
//   E01-07     | Have I come back to life?
//
// One row per external unit, in canonical order (segment, then beat). A unit that was divided into phrase-bounded parts (because it needs more than
// 9s) yields one row per part, in order; the parts join (single spaces) to the source text exactly. Speaker / class / channel / order / source beat
// stay in internal data (video-full/voice-overlay.json), never in the workbook.

import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const { externalUnits, speechUnits } = await import(pathToFileURL(join(SKILL, 'compiler.mjs')).href);
const { holdOf, indexInput } = await import(pathToFileURL(join(SKILL, 'planner.mjs')).href);
const { BEAT_SYNC, scriptMusicEvents, tempoOf } = await import(pathToFileURL(join(SKILL, 'music.mjs')).href);
const { DEST, dialogueParts, stripDialogue } = await import(pathToFileURL(join(SKILL, 'protocol.mjs')).href);
const { textReachesPrompt } = await import(pathToFileURL(join(SKILL, 'gates.mjs')).href);

export const OVERLAY_XLSX = 'assets/voice-overlay.xlsx';
export const OVERLAY_HEADERS = ['ID segment', 'Nội dung thoại tạo ngoài'];
export const OVERLAY_SCHEMA = 'voice-overlay/1';
const keyOf = (u) => `${u.scene}#${u.beat}`;

/** Source beat index (1-based, counting a split beat once) of each input beat of a scene. */
const sourceIndex = (beats) => { let k = 0; return beats.map((b) => { if (!b.split || b.split.part === 1) k += 1; return k; }); };

/** Rows in canonical order: [{ order, segmentId, scene, beat, sourceBeat, kind, voice, speaker, speakerLabel, cls, channel, text, split }]. */
export function overlayRows(input, plan) {
  const ix = indexInput(input);
  let order = 0;
  return (plan?.segments ?? []).flatMap((seg) => {
    const src = sourceIndex(ix.scenes.get(seg.scene)?.beats ?? []);
    return externalUnits(input, seg).map((u) => ({
      order: (order += 1), segmentId: u.segmentId, scene: u.scene, beat: u.beat, sourceBeat: src[u.beat - 1], kind: u.kind, voice: u.voice, speaker: u.speaker, speakerLabel: u.speakerLabel,
      cls: u.cls, channel: u.channel, text: u.text, split: u.split,
    }));
  });
}

/** Every speech / voice unit the plan owns, each with its destination: [{ key, dest, … }]. */
export const routedUnits = (input, plan) => (plan?.segments ?? []).flatMap((seg) => speechUnits(input, seg));

/**
 * Deterministic checks (no model behaviour is judged). Returns failures.
 *   input    the omni-input (expanded beats)          plan     the plan whose segments own the beats
 *   rows     overlayRows(input, plan)                  sheet    the rows read back from the workbook: [[id, text], …] (optional)
 *   prompts  every video prompt of the batch (strings; compiled, or decoded from the final file)
 *   src      source/normalized-input.json (optional): the units must join back to the source text exactly
 * Enforced:
 *   coverage       every speech / voice unit of the source has exactly one destination: OMNI or EXTERNAL — none dropped, none in both, none elsewhere
 *   external       every external unit is exported exactly once, in canonical order, with its source text; zero occurrences in any video prompt
 *   on-screen      every OMNI unit appears exactly once in the video prompts (verbatim, in order) and never in the workbook
 */
export function verifyOverlay({ input, plan, rows, sheet = null, prompts = [], src = null }) {
  const fails = [];
  const ix = indexInput(input);
  const units = routedUnits(input, plan);
  const omni = units.filter((u) => u.dest === DEST.OMNI);
  const external = units.filter((u) => u.dest === DEST.EXTERNAL);

  /* coverage: every speech / voice beat of the planned scenes is one unit with one destination */
  const planned = new Set((plan?.segments ?? []).map((s) => s.scene));
  const inputSpeech = input.scenes.filter((sc) => planned.has(sc.id)).flatMap((sc) => sc.beats.filter((b) => b.kind === 'line' || b.kind === 'voice').map((b) => `${sc.id}#${b.n}`));
  const seenUnit = new Map();
  for (const u of units) seenUnit.set(keyOf(u), (seenUnit.get(keyOf(u)) ?? 0) + 1);
  for (const k of inputSpeech) { const n = seenUnit.get(k) ?? 0; if (n !== 1) fails.push(`${k}: ${n === 0 ? 'has no destination (dropped)' : `has ${n} destinations`} — every speech / voice unit goes to exactly one of ${DEST.OMNI} / ${DEST.EXTERNAL}`); }
  if (units.length !== inputSpeech.length) fails.push(`${units.length} routed units for ${inputSpeech.length} speech / voice beats`);

  /* external rows: each external unit exactly once, nothing else */
  const seen = new Map();
  for (const r of rows) {
    const key = keyOf(r);
    seen.set(key, (seen.get(key) ?? 0) + 1);
    const b = ix.scenes.get(r.scene)?.beats[r.beat - 1];
    if (!b || (b.kind !== 'line' && b.kind !== 'voice')) fails.push(`${r.segmentId}: row ${key} is not a spoken / voice beat of the source`);
    else if (b.text !== r.text) fails.push(`${r.segmentId}: row ${key} text differs from the source beat`);
    const u = units.find((x) => keyOf(x) === key);
    if (u && u.dest === DEST.OMNI) fails.push(`${r.segmentId}: row ${key} is on-screen dialogue of a visible speaker — it belongs to the Omni prompt, not to ${OVERLAY_XLSX}`);
    if (u && u.segmentId !== r.segmentId) fails.push(`${r.segmentId}: row ${key} belongs to segment ${u.segmentId}`);
  }
  for (const u of external) {
    const n = seen.get(keyOf(u)) ?? 0;
    if (n !== 1) fails.push(`${u.segmentId}: external ${u.cls} ${keyOf(u)} appears ${n}× in the voice overlay, expected exactly once`);
  }
  if (rows.length !== external.length) fails.push(`${rows.length} rows for ${external.length} external units`);

  /* order: segment order, then beat order */
  const segIndex = new Map((plan?.segments ?? []).map((s, i) => [s.id, i]));
  for (let i = 1; i < rows.length; i += 1) {
    const a = rows[i - 1]; const b = rows[i];
    if (segIndex.get(b.segmentId) < segIndex.get(a.segmentId) || (b.segmentId === a.segmentId && b.beat <= a.beat)) fails.push(`row ${i + 1} (${b.segmentId}) is out of canonical order`);
  }

  /* split units reassemble exactly; against the source when we have it */
  const bySource = new Map();
  for (const r of rows) {
    if (!r.split) continue;
    const key = `${r.scene}#${r.split.source}`;
    bySource.set(key, [...(bySource.get(key) ?? []), r]);
  }
  for (const [key, parts] of bySource) {
    if (parts.length !== parts[0].split.of || parts.some((p, i) => p.split.part !== i + 1)) fails.push(`${key}: split unit is not complete and in order (${parts.map((p) => p.split.part).join(',')} of ${parts[0].split.of})`);
    const sc = src?.scenes.find((s) => s.key === parts[0].scene);
    const original = sc?.beats[parts[0].split.source - 1]?.text;
    if (src && parts.map((p) => p.text).join(' ') !== original) fails.push(`${key}: the parts do not join back to the source text`);
  }
  if (src) {
    for (const r of rows.filter((x) => !x.split)) {
      const sc = src.scenes.find((s) => s.key === r.scene);
      const idx = sourceIndex(ix.scenes.get(r.scene).beats)[r.beat - 1] - 1;
      if (sc?.beats[idx]?.text !== r.text || sc?.beats[idx]?.kind !== r.kind) fails.push(`${r.segmentId}: ${r.scene}#${r.beat} differs from the source beat`);
    }
  }

  /* workbook read back == rows */
  if (sheet) {
    if (sheet.length !== rows.length) fails.push(`workbook has ${sheet.length} data rows, expected ${rows.length}`);
    sheet.forEach((r, i) => { if (r[0] !== rows[i]?.segmentId || r[1] !== rows[i]?.text) fails.push(`workbook row ${i + 2} differs from ${rows[i]?.segmentId}`); });
    // what is in the workbook, unit by unit: exactly the external units — never on-screen dialogue, never twice, never missing
    const tally = (list) => list.reduce((m, [id, t]) => m.set(`${id}\u0000${t}`, (m.get(`${id}\u0000${t}`) ?? 0) + 1), new Map());
    const want = tally(rows.map((r) => [r.segmentId, r.text]));
    const got = tally(sheet);
    for (const [k, n] of got) {
      const [id, t] = k.split('\u0000');
      if (!want.has(k)) fails.push(omni.some((u) => u.segmentId === id && u.text === t) ? `${id}: workbook holds on-screen dialogue "${t.slice(0, 40)}" of a visible speaker — it belongs to the Omni prompt, not to the voice overlay` : `${id}: workbook row "${t.slice(0, 40)}" is not an external unit`);
      else if (n !== want.get(k)) fails.push(`${id}: workbook has "${t.slice(0, 40)}" ${n}×, expected ${want.get(k)}×`);
    }
    for (const [k] of want) if (!got.has(k)) fails.push(`${k.split('\u0000')[0]}: external unit "${k.split('\u0000')[1].slice(0, 40)}" is missing from the workbook`);
  }

  /* video prompts: zero occurrences of any external text; the dialogue lines are exactly the OMNI units (once, verbatim, in order) */
  const stripped = prompts.map((p) => stripDialogue(p));
  for (const r of rows) {
    const hit = stripped.map((h) => textReachesPrompt(r.text, h)).find(Boolean);
    if (hit) fails.push(`${r.segmentId}: external text of ${r.scene}#${r.beat} appears in a video prompt (${hit})`);
  }
  if (prompts.length) {
    const spoken = prompts.flatMap((p) => p.split('\n').map(dialogueParts).filter(Boolean).map((d) => d.text));
    if (spoken.length !== omni.length || omni.some((u, i) => spoken[i] !== u.text)) fails.push(`the video prompts speak ${spoken.length} dialogue line(s), the visible speakers have ${omni.length} (verbatim, in order, once each)`);
  }
  return fails;
}

/** Counts by destination and external class, for the report. */
export function overlaySummary(input, plan) {
  const units = routedUnits(input, plan);
  const external = units.filter((u) => u.dest === DEST.EXTERNAL);
  const by = (cls) => external.filter((u) => u.cls === cls).length;
  return {
    speechUnits: units.length,
    omniOnScreen: units.filter((u) => u.dest === DEST.OMNI).length,
    externalRows: external.length,
    internalVoice: by('internal_voice'),
    narration: by('narration'),
    voiceOver: by('voice_over'),
    offScreen: by('off_screen'),
    onPhone: by('on_phone'),
    speakerphone: by('speakerphone'),
    incidental: by('incidental'),
  };
}

/* ------------------------------------ music cue sheet ("Cue nhạc", second sheet of voice-overlay.xlsx) ------------------------------------ */
// Pinned by source/music-cues.json { "musicCues": 1 } (export-xlsx reads it); absent = the workbook keeps its one sheet. The clip never generates music
// (scripts/music.mjs): the edit lays it on the shared timeline, and this sheet tells the editor where the script puts it. Nothing here is a beat and nothing
// changes the skeleton: the rows are read from the script (♪ cues kept by the reader in scene.musicCues, and the action sentences with a music event, a dance
// or a performance) and placed with the cut skeleton of the plan. The seconds are estimates of the skeleton, to be checked against the real clip.

export const MUSIC_CUES_PIN = 'source/music-cues.json';
export const MUSIC_CUE_SHEET = 'Cue nhạc';
export const MUSIC_CUE_HEADERS = ['ID segment', 'Cảnh / beat', 'Sự kiện (nguyên văn kịch bản)', 'Nguồn', 'Mốc dự kiến trong segment (giây, theo skeleton; phải đối chiếu clip thật)', 'Nhịp (nếu kịch bản cho)', 'Phụ thuộc từng phách'];
const SYNC_YES = 'CÓ: kịch bản đòi khớp phách, cần chọn nhạc trước khi render (chưa làm)';
const SYNC_NO_DANCE = 'không: kịch bản không đòi khớp phách (nhạc khớp ở mức câu nhạc)';
const SOURCE_LABEL = { cue: 'cue ♪ của kịch bản', music: 'câu hành động có nhạc', dance: 'hành động nhảy (hình giữ, nhạc thêm khi dựng)', perform: 'biểu diễn trên hình (hình giữ, nhạc thêm khi dựng)' };
const sec = (x) => (Math.round(x * 10) / 10).toFixed(1);

/** Where each input beat of the plan plays: `${scene}#${n}` → { segmentId, segIndex, cut, from, to } (content seconds inside the segment; a beat carried by a run of cuts spans the run). */
function beatTimes(plan) {
  const at = new Map();
  (plan?.segments ?? []).forEach((seg, si) => {
    let t = 0;
    (seg.cuts ?? []).forEach((c, ci) => {
      const [a, b] = c.beats ?? [];
      const end = t + (Number(c.seconds) || 0) - holdOf(c);
      for (let n = a; n <= b; n += 1) {
        const k = `${seg.scene}#${n}`;
        const prev = at.get(k);
        if (!prev) at.set(k, { segmentId: seg.id, segIndex: si, cut: ci + 1, from: t, to: end });
        else if (prev.segmentId === seg.id) prev.to = end;
      }
      t += Number(c.seconds) || 0;
    });
  });
  return at;
}

/**
 * Rows of the cue sheet, in segment order then time: [{ segmentId, place, event, source, time, tempo, sync, segIndex, at }].
 * input / plan = video-full/input.json + plan.json; src = source/normalized-input.json (its scenes carry musicCues; an older file without them gives no ♪ rows).
 */
export function musicCueRows(input, plan, src) {
  const ix = indexInput(input);
  const at = beatTimes(plan);
  const rows = [];
  const planned = new Set((plan?.segments ?? []).map((s) => s.scene));
  for (const sc of src?.scenes ?? []) {
    const scene = ix.scenes.get(sc.key);
    for (const cue of sc.musicCues ?? []) {
      const base = { event: cue.text, source: SOURCE_LABEL.cue, tempo: tempoOf(cue.text), sync: BEAT_SYNC.test(cue.text) ? SYNC_YES : 'không' };
      if (!scene || !planned.has(sc.key)) { rows.push({ ...base, segmentId: '', place: `${sc.key}, sau beat ${cue.afterBeat} (cảnh chưa có segment)`, time: '', segIndex: Infinity, at: 0 }); continue; }
      const src1 = sourceIndex(scene.beats);
      const next = src1.findIndex((k, i) => k === cue.afterBeat + 1 && (!scene.beats[i].split || scene.beats[i].split.part === 1));
      if (next >= 0) {
        const w = at.get(`${sc.key}#${next + 1}`);
        rows.push({ ...base, segmentId: w?.segmentId ?? '', place: cue.afterBeat ? `${sc.key}, giữa beat ${cue.afterBeat} và ${cue.afterBeat + 1}` : `${sc.key}, trước beat 1 (đầu cảnh)`, time: w ? `khoảng ${sec(w.from)} s (đầu cut ${w.cut})` : '', segIndex: w?.segIndex ?? Infinity, at: w?.from ?? 0 });
      } else {
        const w = at.get(`${sc.key}#${scene.beats.length}`);
        rows.push({ ...base, segmentId: w?.segmentId ?? '', place: `${sc.key}, sau beat ${cue.afterBeat} (cuối cảnh)`, time: w ? `khoảng ${sec(w.to)} s (cuối nội dung, trước khoảng giữ cuối)` : '', segIndex: w?.segIndex ?? Infinity, at: w?.to ?? 0 });
      }
    }
  }
  for (const scene of input?.scenes ?? []) {
    if (!planned.has(scene.id)) continue;
    const src1 = sourceIndex(scene.beats);
    scene.beats.forEach((b, i) => {
      if (b.kind !== 'action') return;
      for (const e of scriptMusicEvents(b.text)) {
        const w = at.get(`${scene.id}#${i + 1}`);
        rows.push({
          segmentId: w?.segmentId ?? '', place: `${scene.id}#${src1[i]}`, event: e.sentence, source: SOURCE_LABEL[e.kind], tempo: e.tempo,
          sync: e.beatSync ? SYNC_YES : e.kind === 'music' ? 'không' : SYNC_NO_DANCE,
          time: w ? `khoảng ${sec(w.from)}–${sec(w.to)} s (trong cut ${w.cut})` : '', segIndex: w?.segIndex ?? Infinity, at: w?.from ?? 0,
        });
      }
    });
  }
  return rows.map((r, k) => ({ ...r, k })).sort((a, b) => a.segIndex - b.segIndex || a.at - b.at || a.k - b.k).map(({ k, ...r }) => r);
}

/** The cells of the cue sheet, one array per row (the order of MUSIC_CUE_HEADERS). */
export const musicCueCells = (rows) => rows.map((r) => [r.segmentId, r.place, r.event, r.source, r.time, r.tempo, r.sync]);
