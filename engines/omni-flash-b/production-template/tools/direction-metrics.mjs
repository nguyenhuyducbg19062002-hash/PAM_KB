#!/usr/bin/env node
// Measures how a film was directed, from its data. Read only, no pin, writes nothing; a number here is a description, never a target (nothing in the engine reads it).
//
//   node tools/direction-metrics.mjs                                   the workspace this tool sits in
//   node tools/direction-metrics.mjs production-a production-b         one or more workspaces
//   node tools/direction-metrics.mjs production-a --scenes S1,S3       only these scenes
//   node tools/direction-metrics.mjs production-a --plans x.mjs y.mjs  these plan files (default export = segments) instead of video-full/plan.json
//   node tools/direction-metrics.mjs production-a --json
//
// Reads video-full/input.json + plan.json and, for the turns of a scene, source/scene-staging.json (design.turns).
//   positions      distinct camera positions per cut, inside each scene (F7 of docs/dao-dien-hinh-audit-thiet-ke-2026-11-07.md). Two wordings of one place count as two: each cut is a new picture.
//   speaker        of the cuts that carry a line (a person seen speaking), how many hold only the speaker (F8)
//   boundaries     segment boundaries inside a scene: how many fall between lines of two different speakers (F3), how many fall right before a turn of the scene (needs design.turns)
//   because        how many times the plan says "because" (F4: prose written to satisfy a form check)
//   cuts           count, mean length, share of three seconds or less, static share, shot sizes
//   set-ups        cuts that use a set-up of the scene, cuts that left them, cuts that state a purpose (only when a plan carries these fields)

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const countBecause = (v) => {
  if (typeof v === 'string') return (v.match(/\bbecause\b/gi) ?? []).length;
  if (Array.isArray(v)) return v.reduce((n, x) => n + countBecause(x), 0);
  if (v && typeof v === 'object') return Object.values(v).reduce((n, x) => n + countBecause(x), 0);
  return 0;
};
const positionOf = (c) => String(c.cameraPosition || (c.setup ? `set-up ${c.setup}` : '')).toLowerCase().trim();
const pct = (a, b) => (b ? Math.round((100 * a) / b) : null);

/**
 * @param input the film's input (scenes with beats)
 * @param segments the plan's segments, in film order
 * @param turnsByScene Map scene id -> Set of beat numbers that are turns of the scene (from design.turns); empty when the film has none
 */
export function directionMetrics(input, segments, turnsByScene = new Map()) {
  const beatsOf = new Map((input.scenes ?? []).map((s) => [s.id, s.beats]));
  const m = {
    segments: segments.length, cuts: 0, seconds: 0, shortCuts: 0, staticCuts: 0, sizes: {},
    lineCuts: 0, onlySpeaker: 0, oneOther: 0, twoOrMore: 0,
    adjacent: 0, positionChanges: 0, positionChangesWithSpeaker: 0, distinctPositions: 0,
    boundaries: 0, betweenSpeakers: 0, turnsKnown: 0, beforeTurn: 0,
    because: countBecause(segments),
    withSetup: 0, newSetup: 0, withPurpose: 0, withCutReason: 0,
  };
  const scenePositions = new Map();
  let prev = null;
  segments.forEach((seg, si) => {
    const beats = beatsOf.get(seg.scene) ?? [];
    const before = segments[si - 1];
    if (before && before.scene === seg.scene) {
      const lastBeat = Math.max(...before.cuts.map((c) => c.beats[1]));
      const firstBeat = Math.min(...seg.cuts.map((c) => c.beats[0]));
      const a = beats[lastBeat - 1];
      const b = beats[firstBeat - 1];
      m.boundaries += 1;
      if (a?.kind === 'line' && b?.kind === 'line' && a.speaker !== b.speaker && !(firstBeat <= lastBeat)) m.betweenSpeakers += 1;
      if (turnsByScene.get(seg.scene)?.has(firstBeat)) m.beforeTurn += 1;
    }
    for (const c of seg.cuts) {
      m.cuts += 1;
      m.seconds += c.seconds;
      if (c.seconds <= 3) m.shortCuts += 1;
      if (c.camera === 'static') m.staticCuts += 1;
      m.sizes[c.size] = (m.sizes[c.size] ?? 0) + 1;
      if (c.setup) m.withSetup += 1;
      if (c.setup === 'new') m.newSetup += 1;
      if (String(c.purpose ?? '').trim()) m.withPurpose += 1;
      if (String(c.cutReason ?? '').trim()) m.withCutReason += 1;
      const owner = c.continues ? null : beats.slice(c.beats[0] - 1, c.beats[1]).find((b) => b.kind === 'line' && b.speaker && !b.voiceover);
      if (owner) {
        m.lineCuts += 1;
        const on = c.characters ?? [];
        if (on.length === 1 && on[0] === owner.speaker) m.onlySpeaker += 1;
        else if (on.length === 1) m.oneOther += 1;
        else m.twoOrMore += 1;
      }
      const subject = owner?.speaker ?? null;
      const pos = positionOf(c);
      if (prev && prev.scene === seg.scene) {
        m.adjacent += 1;
        if (pos !== prev.pos) {
          m.positionChanges += 1;
          if (subject && prev.subject && subject !== prev.subject) m.positionChangesWithSpeaker += 1;
        }
      }
      prev = { pos, subject, scene: seg.scene };
      if (!scenePositions.has(seg.scene)) scenePositions.set(seg.scene, new Set());
      scenePositions.get(seg.scene).add(pos);
    }
  });
  m.distinctPositions = [...scenePositions.values()].reduce((n, s) => n + s.size, 0);
  m.distinctPerCut = m.cuts ? m.distinctPositions / m.cuts : null;
  m.meanCut = m.cuts ? m.seconds / m.cuts : null;
  m.turnsKnown = [...turnsByScene.values()].reduce((n, s) => n + s.size, 0);
  return m;
}

/** the turns of the scenes of a workspace: Map scene id -> Set of beat numbers. A film without design.turns gives an empty map. */
export function turnsFromStaging(file) {
  const out = new Map();
  if (!existsSync(file)) return out;
  let doc;
  try { doc = JSON.parse(readFileSync(file, 'utf8')); } catch { return out; }
  for (const e of doc.scenes ?? []) {
    const turns = e?.design?.turns;
    if (Array.isArray(turns) && turns.length) out.set(e.scene, new Set(turns.map((t) => t?.beat).filter(Number.isInteger)));
  }
  return out;
}

export function describeMetrics(name, m) {
  const f = (a, b) => (b ? `${pct(a, b)}%` : 'n/a');
  const sizes = Object.entries(m.sizes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k || '(none)'} ${v}`).join(', ');
  const lines = [
    `${name}: ${m.segments} segments, ${m.cuts} cuts`,
    `  positions  ${m.distinctPerCut == null ? 'n/a' : m.distinctPerCut.toFixed(2)} distinct per cut · changes between adjacent cuts ${f(m.positionChanges, m.adjacent)}, of them with a change of speaker ${f(m.positionChangesWithSpeaker, m.positionChanges)}`,
    `  speaker    ${m.lineCuts} cuts carry a line: only the speaker ${f(m.onlySpeaker, m.lineCuts)}, one other person ${f(m.oneOther, m.lineCuts)}, two or more ${f(m.twoOrMore, m.lineCuts)}`,
    `  boundaries ${m.boundaries} inside a scene: between two speakers ${f(m.betweenSpeakers, m.boundaries)} · right before a turn ${m.turnsKnown ? `${m.beforeTurn} (of ${m.turnsKnown} turns)` : 'n/a (no design.turns)'}`,
    `  because    ${m.because} in the plan`,
    `  cuts       mean ${m.meanCut == null ? 'n/a' : m.meanCut.toFixed(1)}s · 3s or less ${f(m.shortCuts, m.cuts)} · static ${f(m.staticCuts, m.cuts)} · ${sizes || 'no sizes'}`,
  ];
  if (m.withSetup || m.withPurpose || m.withCutReason) lines.push(`  set-ups    set-up named on ${f(m.withSetup, m.cuts)} of cuts (left the set-ups: ${m.newSetup}) · purpose ${f(m.withPurpose, m.cuts)} · cutReason ${f(m.withCutReason, m.cuts)}`);
  return lines;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const flagValues = (flag) => {
    const at = args.indexOf(flag);
    if (at < 0) return null;
    const out = [];
    for (let i = at + 1; i < args.length && !args[i].startsWith('--'); i += 1) out.push(args[i]);
    return out;
  };
  const scenesArg = flagValues('--scenes');
  const scenes = scenesArg ? new Set(scenesArg.flatMap((s) => s.split(','))) : null;
  const plans = flagValues('--plans');
  const consumed = new Set([...(scenesArg ?? []), ...(plans ?? [])]);
  const named = args.filter((a) => !a.startsWith('--') && !consumed.has(a));
  const dirs = named.length ? named : [resolve(dirname(fileURLToPath(import.meta.url)), '..')];
  const rows = [];
  for (const d of dirs) {
    const dir = resolve(d);
    const i = join(dir, 'video-full', 'input.json');
    const p = join(dir, 'video-full', 'plan.json');
    if (!existsSync(i) || (!plans && !existsSync(p))) { console.log(`${d}: skipped (no video-full/input.json + plan.json)`); continue; }
    const input = JSON.parse(readFileSync(i, 'utf8'));
    let segments = plans
      ? (await Promise.all(plans.map(async (f) => (await import(pathToFileURL(resolve(f)).href)).default))).flat()
      : JSON.parse(readFileSync(p, 'utf8')).segments;
    if (scenes) segments = segments.filter((s) => scenes.has(s.scene));
    const m = directionMetrics(input, segments, turnsFromStaging(join(dir, 'source', 'scene-staging.json')));
    rows.push({ film: d, ...m });
    if (!json) for (const l of describeMetrics(d, m)) console.log(l);
  }
  if (json) console.log(JSON.stringify(rows, null, 2));
}
