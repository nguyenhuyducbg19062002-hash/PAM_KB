#!/usr/bin/env node
// Scenes whose time differs from the one lighting state of their location image (file-level only; it says nothing about a render).
//
//   node tools/loc-light-report.mjs            print the table (Markdown) for this workspace
//   node tools/loc-light-report.mjs --json     the same as JSON
//
// Why (2026-11-05): a location image carries ONE lighting state (spec-locations `light`, printed as "Lighting state:" into the LOC prompt), but the
// same image is attached to every scene of that place, by night and by day; nothing listed the scenes where the two differ, and a `light` sentence
// that names two times ("soft morning light, warm lamplight at night") asks one image for two states. This report lists both, so the lead can write
// the scene's own light in its design block and the Owner can decide (with a render) whether a second location image is needed.
// Classification is by keywords: a time it cannot resolve (a date, "THURSDAY") is listed as unknown, never guessed.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(TOOLS, '..');
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

/** the time state of a scene heading's time: day | dusk | night | dawn | continuous | unknown */
export function timeState(time) {
  const t = String(time ?? '').toUpperCase();
  const clock = t.match(/\b(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\b/);
  if (clock) {
    let h = Number(clock[1]) % 12;
    if (clock[3] === 'PM') h += 12;
    return h < 5 ? 'night' : h < 7 ? 'dawn' : h < 17 ? 'day' : h < 19 ? 'dusk' : 'night';
  }
  if (/\b(?:MIDNIGHT|NIGHT|LATE NIGHT)\b/.test(t)) return 'night';
  if (/\b(?:DAWN|PRE-DAWN|SUNRISE|FIRST LIGHT)\b/.test(t)) return 'dawn';
  if (/\b(?:DUSK|SUNSET|EVENING|TWILIGHT)\b/.test(t)) return 'dusk';
  if (/\b(?:DAY|MORNING|AFTERNOON|NOON|MIDDAY|LUNCH)\b/.test(t)) return 'day';
  if (/\b(?:CONTINUOUS|LATER|SAME|MOMENTS LATER|SAME TIME)\b/.test(t)) return 'continuous';
  return 'unknown';
}

/** the time states a location's light sentence names (empty = artificial light only, no time of day) */
export function lightStates(light) {
  const l = String(light ?? '').toLowerCase();
  const out = new Set();
  if (/\b(?:daylight|sunlight|sunshine|morning|afternoon|midday|noon|bright day|day light|overcast sky|sun\b|sunny)/.test(l)) out.add('day');
  if (/\b(?:dusk|sunset|evening|golden hour|twilight)\b/.test(l)) out.add('dusk');
  if (/\b(?:night|after dark|moonlight|moonlit|streetlamp|street lamp|darkness|dark sky)\b/.test(l)) out.add('night');
  if (/\b(?:dawn|pre-dawn|first light|sunrise|early daylight|early morning)\b/.test(l)) out.add('dawn');
  return out;
}

export async function locLightReport(trial = TRIAL) {
  const inputFile = join(trial, 'planning', 'omni-input.json');
  if (!existsSync(inputFile)) throw new Error('planning/omni-input.json is missing: run the pipeline up to PLANS first');
  const input = readJson(inputFile);
  const spec = await import(pathToFileURL(join(trial, 'tools', 'spec-locations.mjs')).href);
  const aliasFile = join(trial, 'source', 'reference-id-aliases.json');
  const aliases = existsSync(aliasFile) ? readJson(aliasFile).aliases ?? {} : {};
  const locs = new Map((spec.LOCATIONS ?? []).map((l) => [l.id, l]));
  const rows = [];
  let prev = null;
  for (const s of input.scenes ?? []) {
    let st = timeState(s.time);
    const resolvedFrom = st === 'continuous' ? prev : null;
    if (st === 'continuous') st = prev?.state ?? 'unknown';
    const l = locs.get(s.location);
    const ls = lightStates(l?.light);
    const kind = !l ? 'no-spec'
      : st === 'unknown' ? 'unknown-time'
        : ls.size === 0 ? 'neutral-light'
          : ls.size > 1 ? (ls.has(st) ? 'multi-state-light' : 'mismatch')
            : ls.has(st) ? 'match' : 'mismatch';
    rows.push({ scene: s.id, heading: s.heading, time: s.time, state: st, resolvedFrom: resolvedFrom?.scene ?? null, location: s.location, image: aliases[s.location] ?? s.location, light: l?.light ?? null, lightStates: [...ls], kind });
    prev = { scene: s.id, state: st };
  }
  const count = (k) => rows.filter((r) => r.kind === k).length;
  return { rows, counts: { scenes: rows.length, mismatch: count('mismatch'), multiStateLight: count('multi-state-light'), unknownTime: count('unknown-time'), neutralLight: count('neutral-light'), match: count('match') } };
}

export function renderMarkdown(r, title = '') {
  const t = (rows) => ['| Cảnh | Giờ cảnh (→ trạng thái) | Ảnh LOC | Ánh sáng ảnh LOC (spec `light`) |', '| --- | --- | --- | --- |', ...rows.map((x) => `| ${x.scene} | ${x.time ?? ''} → ${x.state}${x.resolvedFrom ? ` (theo ${x.resolvedFrom})` : ''} | ${x.image} | ${String(x.light ?? '').replace(/\|/g, '/')} |`)];
  const pick = (k) => r.rows.filter((x) => x.kind === k);
  return [
    `# Cảnh lệch ánh sáng ảnh LOC${title ? ` — ${title}` : ''}`, '',
    'Chỉ đối chiếu chữ: giờ trong tiêu đề cảnh với câu `light` của spec địa điểm (in vào prompt ảnh LOC). Không nói gì về việc ảnh/clip có bị lấn ánh sáng hay không: phải render mới biết.', '',
    `Tổng ${r.counts.scenes} cảnh · lệch rõ ${r.counts.mismatch} · ảnh LOC ghi nhiều thời điểm ${r.counts.multiStateLight} · giờ không xác định ${r.counts.unknownTime} · ánh sáng nhân tạo không nói giờ ${r.counts.neutralLight} · khớp ${r.counts.match}`, '',
    `## Lệch rõ (${pick('mismatch').length})`, '', ...(pick('mismatch').length ? t(pick('mismatch')) : ['Không có.']), '',
    `## Ảnh LOC ghi nhiều thời điểm trong một câu (${pick('multi-state-light').length}): một ảnh chỉ vẽ được một trạng thái`, '', ...(pick('multi-state-light').length ? t(pick('multi-state-light')) : ['Không có.']), '',
    `## Giờ không xác định (${pick('unknown-time').length}): không đếm, cần người đọc kịch bản`, '', ...(pick('unknown-time').length ? t(pick('unknown-time')) : ['Không có.']), '',
  ].join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = await locLightReport();
  if (process.argv.includes('--json')) console.log(JSON.stringify(r, null, 2));
  else console.log(renderMarkdown(r));
}
