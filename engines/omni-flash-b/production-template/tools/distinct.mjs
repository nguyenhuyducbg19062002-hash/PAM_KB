#!/usr/bin/env node
// Characters who can be told apart (SPECS stage, pinned by source/distinct-design.json; read-only).
// Why: renders of KB Hà Tập 3 — Dominic, Vincent and Marcus (all dark suits, dark hair, similar height) were drawn with each other's face
// or suit whenever two of their references were attached together, and the prompt is not allowed to describe hair or clothes, so the
// reference image is the only thing that tells them apart. The design step must make them different on purpose:
//   two characters of the same sex who share a scene differ on at least 2 of 3 axes, readable on a small full-body picture:
//     hair  (colour class or style class),  palette (dominant colour class of the outfit worn in that scene),  build (≥ 6 cm height,
//     body class or facial hair);
//   and each of them has one far-read marker (a thing seen at full-body size: a white shirt and black tie, gloves, a beard, a red tie…).
// Spec fields (spec-characters.mjs): design.distinct = { person?, hairColor, hairStyle, heightCm, build, facialHair, palette, marker } and
// outfits[].palette (the outfit's dominant colour class; the base palette otherwise). `person` groups age versions of one person (never compared).
//   node tools/distinct.mjs            report every same-sex pair that shares a scene (axes, pass / fail)

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const HAIR_COLOR = { black: 'dark', 'dark-brown': 'dark', brown: 'brown', auburn: 'red', red: 'red', blond: 'blond', grey: 'grey', silver: 'grey', white: 'grey' };
export const HAIR_STYLE = ['swept-back', 'short-crop', 'buzz', 'side-part', 'long-loose', 'long-waves', 'bun', 'low-ponytail', 'bob', 'curly', 'balding', 'covered'];
export const BUILD = ['slim', 'athletic', 'broad', 'heavy', 'petite', 'full', 'child'];
export const FACIAL_HAIR = ['clean-shaven', 'stubble', 'short-beard', 'full-beard', 'moustache', 'none'];
export const PALETTE = { orange: 'orange', rust: 'orange', terracotta: 'orange', black: 'dark', charcoal: 'dark', navy: 'dark', grey: 'grey', brown: 'brown', cream: 'light', ivory: 'light', white: 'light', beige: 'light', blue: 'blue', red: 'red', burgundy: 'red', pink: 'pink', gold: 'gold', green: 'green', purple: 'purple' };

const sexOf = (sp) => (['man', 'boy'].includes(sp?.gender) ? 'm' : 'f');

/** The palette of a character in a scene: the outfit that lists the scene, else the base. */
const paletteIn = (sp, scene) => (sp.outfits ?? []).find((o) => (o.scenes ?? []).includes(scene))?.palette ?? sp.design?.distinct?.palette;

/** Characters present in each scene: named (name or alias) in a beat or speaking. */
export function sceneCast(src) {
  const pats = src.characters.map((c) => ({ id: c.id, re: new RegExp(`\\b(${[c.name, ...(c.aliases ?? [])].filter(Boolean).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'i') }));
  return new Map(src.scenes.map((s) => [s.key, new Set(pats.filter((p) => s.beats.some((b) => p.re.test(String(b.text ?? '')) || b.speaker === p.id)).map((p) => p.id))]));
}

/** Pair verdicts: [{ a, b, scene, axes: { hair, palette, build }, n, pass }] for same-sex pairs that share a scene (one row per pair, worst scene). */
export function distinctPairs(spec, src) {
  const cast = sceneCast(src);
  const rows = new Map();
  for (const [scene, ids] of cast) {
    const list = [...ids].filter((id) => spec[id]);
    for (let i = 0; i < list.length; i += 1) for (let j = i + 1; j < list.length; j += 1) {
      const [a, b] = [list[i], list[j]];
      const A = spec[a].design?.distinct ?? {};
      const B = spec[b].design?.distinct ?? {};
      if (sexOf(spec[a]) !== sexOf(spec[b])) continue;
      if (A.person && A.person === B.person) continue;
      if (A.build === 'child' || B.build === 'child') continue;
      const hair = HAIR_COLOR[A.hairColor] !== HAIR_COLOR[B.hairColor] || A.hairStyle !== B.hairStyle;
      const pa = PALETTE[paletteIn(spec[a], scene)];
      const pb = PALETTE[paletteIn(spec[b], scene)];
      const palette = Boolean(pa && pb && pa !== pb);
      const build = Math.abs((A.heightCm ?? 0) - (B.heightCm ?? 0)) >= 6 || A.build !== B.build || A.facialHair !== B.facialHair;
      const n = [hair, palette, build].filter(Boolean).length;
      const key = `${a}|${b}`;
      // owner order 2026-10-22: the CLOTHES must differ in colour too — hair and build alone do not pass
      const passes = palette && n >= 2;
      if (!rows.has(key) || (rows.get(key).pass && !passes) || (rows.get(key).pass === passes && rows.get(key).n > n)) rows.set(key, { a, b, scene, axes: { hair, palette, build }, n, pass: passes });
    }
  }
  return [...rows.values()];
}

/** Problems for check-specs: missing / invalid fields, pairs that differ on fewer than 2 axes. */
export function distinctProblems(spec, src) {
  const out = [];
  const cast = sceneCast(src);
  const shares = new Set();
  for (const ids of cast.values()) for (const a of ids) for (const b of ids) if (a !== b && spec[a] && spec[b] && sexOf(spec[a]) === sexOf(spec[b])) shares.add(a);
  for (const id of shares) {
    const d = spec[id].design?.distinct;
    if (!d) { out.push(`${id}: design.distinct missing (hairColor, hairStyle, heightCm, build, facialHair, palette, marker) — shares a scene with a character of the same sex`); continue; }
    if (!(d.hairColor in HAIR_COLOR)) out.push(`${id}: distinct.hairColor must be one of ${Object.keys(HAIR_COLOR).join('/')}`);
    if (!HAIR_STYLE.includes(d.hairStyle)) out.push(`${id}: distinct.hairStyle must be one of ${HAIR_STYLE.join('/')}`);
    if (!BUILD.includes(d.build)) out.push(`${id}: distinct.build must be one of ${BUILD.join('/')}`);
    if (!FACIAL_HAIR.includes(d.facialHair)) out.push(`${id}: distinct.facialHair must be one of ${FACIAL_HAIR.join('/')}`);
    if (!Number.isFinite(d.heightCm)) out.push(`${id}: distinct.heightCm must be a number`);
    if (!(d.palette in PALETTE)) out.push(`${id}: distinct.palette must be one of ${Object.keys(PALETTE).join('/')}`);
    if (!String(d.marker ?? '').trim()) out.push(`${id}: distinct.marker missing — one thing seen at full-body size that this character alone has`);
    for (const o of spec[id].outfits ?? []) if (o.palette != null && !(o.palette in PALETTE)) out.push(`${id}-${o.code}: palette must be one of ${Object.keys(PALETTE).join('/')}`);
  }
  if (out.length) return out;
  for (const r of distinctPairs(spec, src)) if (!r.pass) out.push(`${r.a} and ${r.b} share ${r.scene} and differ on ${r.n} of 3 axes (${Object.entries(r.axes).map(([k, v]) => `${k} ${v ? 'differs' : 'SAME'}`).join(', ')}) — the colour of the clothes must differ AND one of hair or build; change the design`);
  return out;
}

export const distinctOn = (trial) => existsSync(join(trial, 'source', 'distinct-design.json')) && Number(JSON.parse(readFileSync(join(trial, 'source', 'distinct-design.json'), 'utf8')).distinctDesign) >= 1;

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const TRIAL = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const { CHARACTER_SPEC } = await import(pathToFileURL(join(TRIAL, 'tools', 'spec-characters.mjs')).href);
  const src = JSON.parse(readFileSync(join(TRIAL, 'source', 'normalized-input.json'), 'utf8'));
  const probs = distinctProblems(CHARACTER_SPEC, src);
  for (const r of distinctPairs(CHARACTER_SPEC, src).sort((x, y) => x.n - y.n)) console.log(`${r.pass ? 'ok  ' : 'FAIL'} ${r.a.replace('CHAR-', '')} / ${r.b.replace('CHAR-', '')} (${r.scene}): hair ${r.axes.hair ? '≠' : '='} · palette ${r.axes.palette ? '≠' : '='} · build ${r.axes.build ? '≠' : '='}`);
  for (const p of probs) console.log(`PROBLEM ${p}`);
  console.log(probs.length ? `\n${probs.length} problem(s)` : '\nDISTINCT DESIGN OK');
  process.exit(probs.length ? 1 : 0);
}
