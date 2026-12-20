// M9 RenderSpec + M10 manual-export provider (code). No network, no render.
// IDs stay stable in data; only here are they turned into slots and platform tokens.
import { rmSync, readFileSync } from 'node:fs';
import { join, exists, copyFile, writeJSON, writeText, readText, readJSON, listDir, sha256, issue } from './util.mjs';
import { findReference, offStyle, characterStyle, referenceSources } from './references.mjs';
import { renderDuration } from './routes.mjs';

// L3: export manages only the files it generates. A QC sheet carries the hash of its generated body;
// a sheet whose body no longer matches was filled in by a person and is kept (the fresh sheet goes to
// QC-REVIEW.new.md). In refs/ only generated "NN_<ID>.<ext>" files are replaced; anything else stays.
const QC_MARK = /^<!-- qc-sheet sha256:([0-9a-f]{64}) -->\n/;
const GENERATED_REF = /^\d{2}_[A-Z0-9][A-Z0-9-]*(@[a-z0-9-]+)?\.(png|jpe?g|webp)$/;
function writeQc(dir, body) {
  const path = join(dir, 'QC-REVIEW.md'); const fresh = `<!-- qc-sheet sha256:${sha256(body)} -->\n${body}`;
  const newPath = join(dir, 'QC-REVIEW.new.md');
  if (exists(path)) {
    const old = readText(path); const m = old.match(QC_MARK);
    const untouched = m ? sha256(old.slice(m[0].length)) === m[1] : old === body;
    if (!untouched) { writeText(newPath, fresh); return { kept: true }; }
  }
  writeText(path, fresh);
  if (exists(newPath)) rmSync(newPath);
  return { kept: false };
}

export function tokenFor(platform, n) { return platform.token.replace('{n}', String(n)); }

export function resolveTokens(text, platform) {
  return text.replace(/\{\{slot:(\d+)\}\}/g, (_, n) => tokenFor(platform, +n));
}

// L1 again on the platform text: built from the platform's own token pattern.
export function lintTokens(text, bindings, platform) {
  const esc = platform.token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('\\{n\\}', '(\\d+)');
  const used = [...text.matchAll(new RegExp(esc, 'g'))].map((m) => +m[1]);
  const E = [];
  if (/\{\{slot:/.test(text)) E.push(issue('L1', platform.id, 'unresolved slot placeholder'));
  for (const b of bindings) if (!used.includes(b.slot)) E.push(issue('L1', platform.id, `slot ${b.slot} (${b.id}) never referenced as ${tokenFor(platform, b.slot)}`));
  for (const u of used) if (!bindings.some((b) => b.slot === u)) E.push(issue('L1', platform.id, `${tokenFor(platform, u)} has no image`));
  return E;
}

export function blockersFor(seg, contract, plan, ir = null) {
  const [from, to] = seg.beats;
  const ids = new Set();
  for (const s of contract.prop_states || []) if (s.holder === null && s.beats[0] <= to && s.beats[1] >= from - 1 && s.open_decision) ids.add(s.open_decision);
  for (const a of plan.assumptions || []) ids.add(a.decision);
  const open = [...ids].filter((id) => (contract.open_decisions || []).find((d) => d.id === id)?.status === 'open');
  if (!ir?.world) return open;
  // World on: an open decision of an earlier scene (carried in) still counts; WS-/LOCATION-STATE- blockers
  // are undecided or impossible states the pipeline found and never resolves itself.
  return [...new Set([...open, ...ir.world.blockers])];
}

export function renderSpec({ film, seg, plan, ir, contract, platform, refs, promptText }) {
  const blocked = blockersFor(seg, contract, plan, ir);
  const missing = refs.filter((r) => r.missing).map((r) => r.image_id || r.asset_id);
  const offStyleIds = refs.filter((r) => r.off_style).map((r) => r.asset_id);
  const fallback = ir?.world?.fallback || [];
  return {
    schema: 'renderspec/1', segment: seg.segment, platform: platform.id, reference_token: platform.token,
    model_tier: film.render.model_tier, mode: 'reference', duration_s: seg.duration_s, ratio: film.render.ratio,
    resolution: film.render.resolution, generate_audio: film.render.generate_audio, seed: -1, draft: false,
    references: refs, prompt_file: 'prompt.txt', prompt_sha256: sha256(promptText), prompt_chars: promptText.length,
    planned_shots: plan.shots.length, planned_cut_times_s: plan.shots.slice(0, -1).map((s) => s.t[1]),
    render_blocked_by: blocked, reference_missing: missing, assumptions: plan.assumptions || [],
    ...(characterStyle(film) ? { character_style: characterStyle(film), reference_off_style: offStyleIds } : {}),
    ...(ir?.world ? { world: ir.world } : {}),
    status: blocked.length ? `EXPORTED — render blocked by ${blocked.join(', ')} (Owner decision)` : missing.length ? 'EXPORTED — REFERENCE_MISSING' : offStyleIds.length ? `EXPORTED — REFERENCE_STYLE (${offStyleIds.join(', ')} not ${characterStyle(film)})` : fallback.length ? `EXPORTED — LOCATION_STATE_FALLBACK (${fallback.join(', ')} not in the location image; bound as props)` : 'EXECUTION_READY',
    chain: { first_frame_from: null, return_last_frame: true },
  };
}

export function qcSheet({ seg, plan, rhythm, contract, spec }) {
  const name = new Map(contract.characters.map((c) => [c.id, c.name]));
  const reacts = Object.entries(rhythm.required_reactions || {}).flatMap(([who, ids]) => ids.map((id) => {
    const shots = plan.shots.map((s, i) => ((s.beats || []).some((b) => b.id === id) ? i + 1 : null)).filter(Boolean);
    return `${name.get(who)} ${id} (shot ${shots.join(', ')})`;
  }));
  const main = (rhythm.beats || []).filter((b) => ['resistance', 'power_reversal', 'payoff', 'cliffhanger'].includes(b.kind)).map((b) => `${b.id} ${b.kind}`);
  const rows = (items) => items.map(([id, what, pass, fail, na]) => `| ${id} | ${what} | ${pass} | ${fail} |${na === undefined ? '' : ` ${na} |`} |  |`).join('\n');
  return `# QC review ${seg.segment} (${spec.platform})

Render file: \`renders/${seg.segment}.mp4\` (put there by the Owner). Watch at normal speed first; judge acting, reactions, emotion and rhythm **only from the video**.
Every item reads the same way: **PASS = good**. Use N/A only where its condition is absent, with one sentence why. Every FAIL: second(s) + one sentence.

The linter only confirmed that every beat and reaction is *in the plan* and framed to be readable on paper. It does not know whether the video conveys them: that is what this sheet decides.

Planned: ${spec.duration_s} s, ${spec.planned_shots} shots, cuts at ${spec.planned_cut_times_s.join(', ')} s.
Required reactions: ${reacts.join('; ') || 'none'}. Main beat(s): ${main.join(', ') || 'none'}.
Open decisions: ${spec.render_blocked_by.length ? spec.render_blocked_by.join(', ') + ' — fill B6 against the option the Owner chose' : 'none'}.

| Shot | Time | Purpose |
| --- | --- | --- |
${plan.shots.map((s, i) => `| ${i + 1} | ${s.t[0]}-${s.t[1]} s | ${s.purpose} |`).join('\n')}

## Tier A — technical signals (pointers, never verdicts)
Not implemented in the golden path. When a render exists: ffprobe duration/audio/resolution (T1–T2 may FAIL from this alone); ffmpeg scene-change points vs planned cuts → list "suspected cut points" to watch; frame grab at each shot middle. Scene-change detection does not decide whether a shot is right.

| Signal | Value | Where to look |
| --- | --- | --- |
| duration / audio / resolution |  |  |
| suspected cut points (s) |  |  |

## Tier B0 — base checks

| # | Item | PASS when | FAIL when | Result | Note |
| --- | --- | --- | --- | --- | --- |
${rows([
    ['T1', 'File', `duration ${spec.duration_s} ± 0.5 s, audio present`, 'wrong length or no audio'],
    ['T2', 'Format', `${spec.resolution}, ${spec.ratio}`, 'other'],
    ['B1', 'Right people', 'each character matches its slot image in every shot; no strangers, no doubles', 'face/outfit swap, stranger, duplicate'],
    ['B2', 'Right words', 'every {line} said whole, by the right person, in order; non-speakers keep mouths closed', 'missing/extra/wrong line, wrong speaker, listener mouthing'],
    ['B3', 'No text', 'no subtitles or stray text', 'any'],
    ['B4', 'Sound policy', 'no background music', 'music or pad audible'],
    ['B5', 'Staging', 'positions, heights, door state match the contract', 'someone moves without a plan'],
    ['B6', 'Props', 'props in the right hands/places for the chosen option of every open decision', 'prop vanishes or changes hands unseen'],
  ])}

## Tier B — rhythm and storytelling

| # | Item | PASS when | FAIL when | N/A when | Result | Note |
| --- | --- | --- | --- | --- | --- | --- |
${rows([
    ['R1', 'Early hook', 'the hook reads within ~2 s', 'first 2 s are set-up', 'a continuation segment with no intended hook (say why)'],
    ['R2', 'Required reactions', 'every reaction listed above is seen and understood at normal speed', 'any is missing, tiny, blurred or cut away', 'no required reactions'],
    ['R3', 'Size at the peak', 'the strongest moment is framed close enough to read', 'it lands in a wide or on a back', '—'],
    ['R4', 'No repetition', 'each shot adds information, a view or a reaction', 'a shot repeats the previous one', 'single-shot segment'],
    ['R5', 'No shot too long', 'no shot leaves the viewer waiting', 'a shot drags (give number)', '—'],
    ['R6', 'No shot too short', 'every action and line completes in its shot', 'an action/line is cut short or rushed', '—'],
    ['R7', 'Rhythm to the main beat', 'tempo builds or holds into the main beat as mapped', 'the main beat lands flat or is cut across', 'no main beat'],
    ['R8', 'Cuts have reasons', 'every cut changes the point of view for a beat', 'a cut adds nothing (give time)', 'single-shot segment'],
    ['R9', 'Timeline fits', 'all lines and actions fit the duration; nothing crammed or padded', 'crammed, clipped or padded', '—'],
    ['R10', 'Within model capacity', 'visible shots ≈ planned, in order, no freezing or merging (Tier A only says where to look)', 'merged, frozen, reordered or missing shots', '—'],
  ])}

Is it flat? Why (one sentence):

**Decision:** Go on = all B0 PASS (or N/A with reason) and no R item FAIL. Fix = a FAIL that points to one layer (design §13.3). Try more = a FAIL that points nowhere or looks random (migration §5.2 conditional tests only).
`;
}

export function exportSegment({ film, filmDir, platforms, seg, plan, rhythm, contract, ir, text }) {
  const out = [];
  for (const pid of film.export.platforms) {
    const platform = { id: pid, ...platforms[pid] };
    if (!platforms[pid]) throw new Error(`platform "${pid}" is not in config/platforms.json`);
    const dir = join(filmDir, 'export', pid, seg.segment);
    if (exists(join(dir, 'NOT-CURRENT.md'))) rmSync(join(dir, 'NOT-CURRENT.md'));
    const sources = referenceSources(film, filmDir);
    // A location bound in a world state uses that state's image (<ID>@<state>); the ID stays the same.
    const found = ir.bindings.map((b) => findReference(sources, b.image || b.id));
    const names = ir.bindings.map((b, i) => `${String(b.slot).padStart(2, '0')}_${b.image || b.id}.${found[i]?.ext || 'jpg'}`);
    const wanted = new Set(names);
    for (const f of listDir(join(dir, 'refs'))) if (GENERATED_REF.test(f) && !wanted.has(f)) rmSync(join(dir, 'refs', f));
    const promptText = resolveTokens(text, platform);
    const refs = ir.bindings.map((b, i) => {
      const ref = found[i]; const file = `refs/${names[i]}`;
      if (ref) copyFile(ref.path, join(dir, file));
      return { slot: b.slot, token: tokenFor(platform, b.slot), kind: 'image', asset_id: b.id, role: b.kind, ...(b.image ? { image_id: b.image, state: b.state } : {}), file: ref ? file : null, missing: !ref || undefined,
        ...(ref?.character_style ? { style: ref.character_style } : {}), ...(offStyle(film, ref) ? { off_style: true } : {}) };
    });
    const spec = renderSpec({ film, seg, plan, ir, contract, platform, refs, promptText });
    const tokenErrors = lintTokens(promptText, ir.bindings, platform);
    writeText(join(dir, 'prompt.txt'), promptText);
    writeJSON(join(dir, 'renderspec.json'), spec);
    const qc = writeQc(dir, qcSheet({ seg, plan, rhythm, contract, spec }));
    out.push({ platform: pid, dir, spec, tokenErrors, promptText, qcKept: qc.kept });
  }
  return out;
}

export function writeFinalPrompts(filmDir, film, exported) {
  for (const pid of film.export.platforms) {
    const blocks = exported.filter((e) => e.platform === pid).map((e) => {
      const refs = e.spec.references.map((r) => `${r.token} = ${r.file ?? 'MISSING ' + (r.image_id || r.asset_id)}`).join(' | ');
      return `=== ${e.spec.segment} | ${e.spec.duration_s} s | ${e.spec.status} ===\nUPLOAD ORDER: ${refs}\n\n${e.promptText}`;
    });
    writeText(join(filmDir, 'export', pid, 'FINAL_VIDEO_PROMPTS.txt'), blocks.join('\n\n') + '\n');
  }
}

// ---- Continuity V1.1 export (P4) ---------------------------------------------------------------------------
// Only for films with "continuity": "v1.1"; the functions above stay the path of every other film.
// The payload is the Resolver's distinct image files (src/resolver.mjs), numbered in order; a board still to be
// made keeps its slot (no file, render blocked by B6). Every image file is recorded with its sha256 at export
// (CTRL-ASSET-1): a file whose bytes change under the same id makes the existing export NOT current until the
// new image is accepted by name; the Shot Plan does not become STALE (its digest has board ids, not bytes).

// Render blockers of one V1.1 segment: open decisions (prop chains, plan assumptions, an owner-origin event
// whose decision is still open), conflicts and undecided inherited objects the shots show, and the
// Resolver's B6/B7 codes.
export function blockersForV11({ seg, contract, plan, slice, resolution, gateBlockers = [] }) {
  const out = [...blockersFor(seg, contract, plan, null)];
  // Owner gate (src/gate.mjs): premise gaps and scoped decisions that this segment's staging depends on.
  out.push(...gateBlockers);
  const [from, to] = seg.beats;
  // A rejected decision is still unanswered: it blocks like an open one.
  const openOd = (id) => ['open', 'rejected'].includes((contract.open_decisions || []).find((d) => d.id === id)?.status);
  for (const e of contract.state_events || []) if (Number.isInteger(e?.beat) && e.beat >= from && e.beat <= to && e.cause?.decision && openOd(e.cause.decision)) out.push(e.cause.decision);
  for (const c of slice?.conflicts || []) if (c.blocker) out.push(c.blocker);
  const shown = new Set((plan.shots || []).flatMap((s) => (s.props || []).map((p) => p.id)));
  for (const it of slice?.objects?.items || []) if (shown.has(it.id)) for (const sp of it.spans) if (sp.status === 'unresolved' && sp.source === 'inherited') out.push(sp.blocker || sp.od || `WS-${it.id}-undecided`);
  out.push(...(resolution?.blockers || []));
  return [...new Set(out)];
}

const fileHash = (path) => (path && exists(path) ? sha256(readFileSync(path)) : null);
// The images of an earlier V1.1 export whose file changed under the same id (CTRL-ASSET-1). A file that
// was missing then and exists now is not a change (adding a board only lifts its blocker).
export function assetDrift(prevSpec, images) {
  if (prevSpec?.schema !== 'renderspec/2') return [];
  const out = [];
  for (const p of prevSpec.images || []) {
    if (!p.image_id || !p.sha256) continue;
    const cur = images.find((i) => i.image_id === p.image_id);
    if (!cur) continue;
    if (cur.sha256 !== p.sha256) out.push({ image_id: p.image_id, was: p.sha256, now: cur.sha256 ?? 'missing' });
  }
  return out;
}

// A V1.1 film names its route (Owner decision, P5): film.json render.route, or an explicit argument. There is
// no default, and never "the first route of config/routes.json".
export function selectRoute(film, routes, routeId = null) {
  const id = routeId || film.render?.route;
  if (!id) throw new Error('film.json render.route is required for a Continuity V1.1 film (one id of config/routes.json); there is no default route');
  if (!routes?.[id]) throw new Error(`route "${id}" is not in config/routes.json`);
  return { id, ...routes[id], selected_by: routeId ? 'argument' : 'film.json render.route' };
}

export function renderSpecV11({ film, seg, plan, contract, platform, route, resolution, slice, images, promptText, assetAccepted = [], gateBlockers = [] }) {
  const blocked = blockersForV11({ seg, contract, plan, slice, resolution, gateBlockers });
  const offStyleIds = images.filter((i) => i.off_style).map((i) => i.image_id);
  const missing = images.filter((i) => i.missing).map((i) => i.image_id || `${i.entity} (board needed)`);
  const pad = route.duration_pad_s;
  const status = blocked.length ? `EXPORTED — render blocked by ${blocked.join(', ')}` : offStyleIds.length ? `EXPORTED — REFERENCE_STYLE (${offStyleIds.join(', ')} not ${characterStyle(film)})` : 'EXECUTION_READY';
  const promptSha = sha256(promptText);
  return {
    schema: 'renderspec/2', continuity: 'v1.1', segment: seg.segment, platform: platform.id, reference_token: platform.token,
    model_tier: film.render.model_tier, mode: 'reference', duration_s: seg.duration_s, ratio: film.render.ratio,
    resolution: film.render.resolution, generate_audio: film.render.generate_audio, seed: -1, draft: false,
    route: { id: route.id, selected_by: route.selected_by, max_images: route.max_images, duration_pad_s: pad, ...(route.max_render_s ? { max_render_s: route.max_render_s } : {}), prompt_prefix: route.prompt_prefix, verified: route.verified, render_duration_s: renderDuration(route, seg.duration_s) },
    images: images.map((i) => ({ slot: i.slot, token: tokenFor(platform, i.slot), image_id: i.image_id, entity: i.entity, kind: i.kind, class: i.class, layout: i.layout, bindings: i.bindings,
      file: i.file, sha256: i.sha256, ...(i.missing ? { missing: true } : {}), ...(i.character_style ? { style: i.character_style } : {}), ...(i.off_style ? { off_style: true } : {}) })),
    route_eval: { route: route.id, max_images: route.max_images, count: resolution.count, blocked: blocked.some((b) => b.startsWith('CAPACITY-')),
      kept: resolution.kept, converted_to_text: resolution.converted_to_text, dropped: resolution.dropped },
    bindings: resolution.bindings.map((b) => ({ id: b.id, kind: b.kind, image: b.image, class: b.class, class_trace: b.class_trace, status: b.status, ...(b.slot ? { slot: b.slot } : {}),
      ...(b.look ? { look: { key: b.look.key, layout: b.look.layout, phrase: b.look.phrase, occluded: b.look.occluded, hybrid: b.look.hybrid } } : {}),
      ...(b.state ? { state: { key: b.state.key, layout: b.state.layout, shows: b.state.shows } } : {}),
      ...(b.covered_by ? { covered_by: b.covered_by } : {}), ...(b.needed ? { needed: b.needed } : {}), ...(b.override ? { override: b.override } : {}) })),
    transitions: resolution.transitions, looks_needed: resolution.looks_needed,
    prompt_file: 'prompt.txt', prompt_sha256: promptSha, prompt_chars: promptText.length,
    planned_shots: plan.shots.length, planned_cut_times_s: plan.shots.slice(0, -1).map((s) => s.t[1]),
    render_blocked_by: blocked, reference_missing: missing, assumptions: plan.assumptions || [],
    ...(characterStyle(film) ? { character_style: characterStyle(film), reference_off_style: offStyleIds } : {}),
    ...(assetAccepted.length ? { asset_accepted: assetAccepted } : {}),
    info: resolution.info, warnings: resolution.warnings,
    // FCR-18: what was exported, as the Owner will upload it; the Owner writes only where the upload differed.
    render_log: { as_exported: true, route: route.id, render_duration_s: renderDuration(route, seg.duration_s), prompt_prefix: route.prompt_prefix, prompt_sha256: promptSha,
      upload_order: images.map((i) => ({ token: tokenFor(platform, i.slot), file: i.file, image_id: i.image_id, sha256: i.sha256 })) },
    status, chain: { first_frame_from: null, return_last_frame: true },
  };
}

// ---- QC checkpoints (state model §10): start, after each event, end, cut. -----------------------------------
const valueLine = (k, v) => `${k.replace(/_/g, ' ')} ${v}`;
function hiddenAttrs(spec, who, appearance) {
  const ch = (spec?.characters || []).find((c) => c.id === who);
  const out = new Set();
  for (const lk of ch?.looks || []) if (lk.occludes && appearance?.[lk.occludes.by] === 'worn') for (const a of lk.occludes.attrs || []) out.add(a);
  return out;
}
const initialOfChar = (spec, who) => Object.fromEntries(Object.entries((spec?.characters || []).find((c) => c.id === who)?.tracked || {}).filter(([, d]) => d && typeof d.initial === 'string').map(([a, d]) => [a, d.initial]));
const propLine = (id, s) => `${id} ${s.holder === 'ground' ? `on the ground${s.at ? ' at ' + s.at : ''}` : s.holder === 'offscreen' ? 'out of the scene' : s.holder === null ? 'undecided' : `with ${s.holder}`}${s.state ? ` (${s.state})` : ''}`;

export function qcCheckpoints({ slice, plan, expected, resolution, spec, contract, nextSegment = null }) {
  const name = (id) => contract?.characters?.find((c) => c.id === id)?.name || id;
  const inFrame = resolution.bindings.filter((b) => b.kind === 'character').map((b) => b.id);
  const shownProps = new Set((plan.shots || []).flatMap((s) => (s.props || []).map((p) => p.id)));
  const board = (who) => resolution.bindings.find((b) => b.id === who);
  const rows = [];
  // 1. start
  const startItems = [];
  for (const who of inFrame) {
    const p = slice.start.people?.[who];
    if (!p || p.presence !== 'present') continue;
    const hide = hiddenAttrs(spec, who, p.appearance); const init = initialOfChar(spec, who);
    const parts = [p.anchor && `at ${p.anchor}${p.phrase ? ` (${p.phrase})` : ''}`, p.posture, p.facing && p.facing.replace(':', ' '),
      ...Object.entries(p.appearance || {}).filter(([a, v]) => v !== init[a] && !hide.has(a)).map(([a, v]) => valueLine(a, v))].filter(Boolean);
    const b = board(who);
    if (b?.image) parts.push(`board ${b.image}${b.status !== 'kept' ? ` (${b.status})` : ''}`);
    if (parts.length) startItems.push(`${name(who)}: ${parts.join(', ')}`);
  }
  for (const id of shownProps) { const s = slice.start.props?.[id]; if (s) startItems.push(propLine(id, s)); }
  rows.push({ when: 'start', time: `${plan.shots[0]?.t[0] ?? 0} s`, expect: startItems });
  // 2. after each shot that completes events
  const changed = new Map();
  for (const sh of expected?.shots || []) {
    if (!sh.completes.length) continue;
    const items = [];
    for (const id of sh.completes) {
      const e = slice.events.find((x) => x.event_id === id);
      if (!e) continue;
      if (e.kind === 'prop') { const s = sh.after.props?.[e.who]; if (s) items.push(propLine(e.who, s)); changed.set(e.who, { prop: true }); continue; }
      const hide = hiddenAttrs(spec, e.who, sh.after.people?.[e.who]?.appearance);
      if (hide.has(e.attr)) continue;
      const v = e.attr === 'scene_presence' ? (e.to === 'present' ? 'enters' : 'leaves') : e.attr === 'anchor' ? `at ${e.to}` : e.attr === 'facing' ? String(e.to).replace(':', ' ') : e.attr === 'posture' ? e.to : valueLine(e.attr, e.to);
      items.push(`${name(e.who)} ${v}`);
      (changed.get(e.who) || changed.set(e.who, new Set()).get(e.who)).add?.(e.attr);
    }
    if (items.length) rows.push({ when: `after shot ${sh.shot}`, time: `${plan.shots[sh.shot - 1].t[1]} s`, expect: items, events: sh.completes });
  }
  // 3. end: every value changed in the segment, held to the last frame
  const endItems = [];
  for (const [who, attrs] of changed) {
    if (attrs.prop) { const s = slice.end.props?.[who]; if (s) endItems.push(propLine(who, s)); continue; }
    const p = slice.end.people?.[who]; if (!p) continue;
    const hide = hiddenAttrs(spec, who, p.appearance);
    const parts = [...attrs].filter((a) => !hide.has(a)).map((a) => (a === 'scene_presence' ? (p.presence === 'present' ? 'in the scene' : 'gone') : a === 'anchor' ? `at ${p.anchor}` : a === 'facing' ? String(p.facing ?? 'no fixed facing').replace(':', ' ') : a === 'posture' ? p.posture : valueLine(a, p.appearance[a])));
    if (parts.length) endItems.push(`${name(who)}: ${parts.join(', ')} (held to the end)`);
  }
  rows.push({ when: 'end', time: `${plan.shots[plan.shots.length - 1]?.t[1] ?? 0} s`, expect: endItems.length ? endItems : ['no change in this segment: the start state holds'] });
  // 4. cut to the next segment
  const cut = resolution.transitions.map((t) => `next segment uses ${t.target ?? `a new ${t.kind === 'location' ? 'state' : 'look'} board (needed)`} for ${t.kind === 'character' ? name(t.entity) : t.entity}; no ${t.start} state after the cut`);
  rows.push({ when: 'cut', time: nextSegment ? `first frame of ${nextSegment}` : 'first frame of the next segment', expect: [...(endItems.length ? ['the end state above, unchanged'] : ['the start state above, unchanged']), ...cut] });
  return rows;
}

export function qcSheetV11({ seg, plan, rhythm, contract, spec, renderspec, checkpoints }) {
  const head = qcSheet({ seg, plan, rhythm, contract, spec: renderspec });
  const rows = checkpoints.map((c, i) => `| C${i + 1} | ${c.when} | ${c.time} | ${c.expect.join('; ').replace(/\|/g, '/')} |  |  |`).join('\n');
  const log = renderspec.render_log;
  return `${head}
## Continuity checkpoints (V1.1)
Write one of: **PASS** · **FAIL <attribute> <time>** · **KNOWN_DEVIATION** (seen, accepted, does not change canon). Watch each checkpoint in the same viewing; no other record is needed.
Attributes a worn garment covers are not listed and not judged.

| # | Checkpoint | Time | Expected | Result | Note |
| --- | --- | --- | --- | --- | --- |
${rows}

## Render log (as exported)
Route ${log.route}; render ${log.render_duration_s} s (duration ${renderspec.duration_s} s + ${log.render_duration_s - renderspec.duration_s} s tail); prompt prefix ${log.prompt_prefix}; prompt sha256 ${log.prompt_sha256.slice(0, 12)}.
${log.upload_order.map((u) => `- ${u.token} = ${u.file ?? `MISSING ${u.image_id ?? '(board needed)'}`}${u.sha256 ? ` (sha256 ${u.sha256.slice(0, 12)})` : ''}`).join('\n')}

Uploaded differently? Write what was uploaded here:
`;
}

// frozen (S8): the segment belongs to a rendered clip of the render ledger. Its export folder is never written: the
// entry returns what is there, and `changed`/`fresh` say whether today's data would have printed another prompt.
export function exportSegmentV11({ film, filmDir, platforms, routes, routeId = null, seg, plan, rhythm, contract, slice, expected, resolution, spec, text, acceptAssets = false, nextSegment = null, gateBlockers = [], frozen = false }) {
  const route = selectRoute(film, routes, routeId);
  if (resolution.route?.id && resolution.route.id !== route.id) throw new Error(`the Resolver ran for route ${resolution.route.id}, the export is for ${route.id}`);
  const out = [];
  for (const pid of film.export.platforms) {
    const platform = { id: pid, ...platforms[pid] };
    if (!platforms[pid]) throw new Error(`platform "${pid}" is not in config/platforms.json`);
    const dir = join(filmDir, 'export', pid, seg.segment);
    if (frozen && exists(join(dir, 'renderspec.json')) && exists(join(dir, 'prompt.txt'))) {
      const kept = readText(join(dir, 'prompt.txt')); const fresh = resolveTokens(text, platform);
      out.push({ platform: pid, dir, spec: readJSON(join(dir, 'renderspec.json')), tokenErrors: [], promptText: kept, qcKept: false, frozen: true, changed: fresh !== kept, fresh });
      continue;
    }
    const names = resolution.images.map((i) => (i.image_id ? `${String(i.slot).padStart(2, '0')}_${i.image_id}.${i.ext || 'jpg'}` : null));
    const images = resolution.images.map((i, k) => ({ ...i, file: i.path ? `refs/${names[k]}` : null, sha256: fileHash(i.path), off_style: !!(i.character_style && characterStyle(film) && i.character_style !== characterStyle(film)) || undefined }));
    // CTRL-ASSET-1: compare with the export already here before replacing it.
    const specPath = join(dir, 'renderspec.json');
    const drift = exists(specPath) ? assetDrift(readJSON(specPath), images) : [];
    if (drift.length && !acceptAssets) {
      writeText(join(dir, 'NOT-CURRENT.md'), `# ${seg.segment}: this export is NOT current

Image file(s) changed under the same id since this export:
${drift.map((d) => `- ${d.image_id}: sha256 ${d.was.slice(0, 12)} at export, now ${String(d.now).slice(0, 12)}`).join('\n')}

The prompt, refs/ and renderspec.json here were exported with the old image: do not render from them. Check the new image against its board acceptance (one look, one person or animal, no text; for a location both views and the anchors), then accept it by segment name; the next export replaces this one. The Shot Plan is not STALE: no state and no board id changed.
`);
      out.push({ platform: pid, dir, notCurrent: true, drift, spec: readJSON(specPath), tokenErrors: [], promptText: null, qcKept: false });
      continue;
    }
    if (exists(join(dir, 'NOT-CURRENT.md'))) rmSync(join(dir, 'NOT-CURRENT.md'));
    const wanted = new Set(names.filter(Boolean));
    for (const f of listDir(join(dir, 'refs'))) if (GENERATED_REF.test(f) && !wanted.has(f)) rmSync(join(dir, 'refs', f));
    images.forEach((i) => { if (i.path) copyFile(i.path, join(dir, i.file)); });
    const promptText = resolveTokens(text, platform);
    const renderspec = renderSpecV11({ film, seg, plan, contract, platform, route, resolution, slice, images, promptText, assetAccepted: drift.map((d) => ({ ...d, accepted: 'by name, on re-export' })), gateBlockers });
    const tokenErrors = lintTokens(promptText, images.map((i) => ({ slot: i.slot, id: i.image_id || i.entity })), platform);
    writeText(join(dir, 'prompt.txt'), promptText);
    writeJSON(specPath, renderspec);
    const checkpoints = qcCheckpoints({ slice, plan, expected, resolution, spec, contract, nextSegment });
    const qc = writeQc(dir, qcSheetV11({ seg, plan, rhythm, contract, spec, renderspec, checkpoints }));
    out.push({ platform: pid, dir, spec: renderspec, tokenErrors, promptText, qcKept: qc.kept, checkpoints, drift });
  }
  return out;
}

// FINAL_VIDEO_PROMPTS.txt of a V1.1 film: upload order from renderspec/2 images (a board still to be made is
// named MISSING in its slot). An export that is not current says so in its header.
// Film-wide number of a segment (1 = first segment of the first scene in film.json "scenes"): the same STT as the
// video workbook (tools/export_video_xlsx.py), also when a run exports only one scene.
export function segmentOrdinals(filmDir, film) {
  const segs = listDir(join(filmDir, 'segments'));
  const order = (film.scenes || []).flatMap((k) => segs.filter((s) => s.startsWith(`${k}-`) && /^[A-Z]$/.test(s.slice(k.length + 1))).sort());
  return new Map(order.map((s, k) => [s, k + 1]));
}

export function writeFinalPromptsV11(filmDir, film, exported, fileName = 'FINAL_VIDEO_PROMPTS.txt') {
  const ordinal = segmentOrdinals(filmDir, film);
  for (const pid of film.export.platforms) {
    const blocks = exported.filter((e) => e.platform === pid).map((e) => {
      const refs = (e.spec.images || []).map((i) => `${i.token} = ${i.file ?? `MISSING ${i.image_id ?? `${i.entity} (board needed)`}`}`).join(' | ');
      // Route prompt_prefix "numbered" (Owner practice): "N. " before the prompt, N = the segment's film-wide number.
      // prompt.txt itself stays the compiler's text (its sha256 is in the RenderSpec).
      const n = ordinal.get(e.spec.segment);
      const prefix = e.spec.route?.prompt_prefix === 'numbered' && n ? `${n}. ` : '';
      return `=== ${n ? `${n}. ` : ''}${e.spec.segment} | ${e.spec.duration_s} s (+${e.spec.route.render_duration_s - e.spec.duration_s} s tail, render ${e.spec.route.render_duration_s} s) | ${e.notCurrent ? 'NOT CURRENT — image changed under the same id, see NOT-CURRENT.md' : e.spec.status} ===
UPLOAD ORDER: ${refs}

${e.promptText != null ? prefix + e.promptText : '(not exported again: the export in this folder is not current)\n'}`;
    });
    writeText(join(filmDir, 'export', pid, fileName), blocks.join('\n\n') + '\n');
  }
}

// ---- Clips (film.json "clips", Owner unlock 2026-11-29; src/clips.mjs) ------------------------------------------
// One folder per clip: export/<platform>/clips/<CLIP>/ with prompt.txt, renderspec.json, refs/ and QC-REVIEW.md.
// The segment exports stay where they are (their QC sheets and the Owner's files are never touched). A clip is NOT
// current when one of its parts is not current; it is render-blocked by everything that blocks a part.
// joined: the output of joinClip; parts: [{ seg, resolution, exported }] (exported = exportSegmentV11 entries).
export function exportClipV11({ film, filmDir, platforms, route, clip, joined, parts, frozen = false }) {
  const out = [];
  for (const pid of film.export.platforms) {
    const platform = { id: pid, ...platforms[pid] };
    if (!platforms[pid]) throw new Error(`platform "${pid}" is not in config/platforms.json`);
    const dir = join(filmDir, 'export', pid, 'clips', clip);
    if (frozen && exists(join(dir, 'renderspec.json')) && exists(join(dir, 'prompt.txt'))) {
      const kept = readText(join(dir, 'prompt.txt')); const fresh = joined ? resolveTokens(joined.text, platform) : kept;
      out.push({ platform: pid, dir, clip, spec: readJSON(join(dir, 'renderspec.json')), promptText: kept, tokenErrors: [], frozen: true, changed: fresh !== kept, fresh });
      continue;
    }
    const exp = parts.map((p) => p.exported.find((e) => e.platform === pid));
    if (exp.some((e) => !e || e.notCurrent)) {
      const bad = parts.filter((p, k) => !exp[k] || exp[k].notCurrent).map((p) => p.seg.segment);
      writeText(join(dir, 'NOT-CURRENT.md'), `# ${clip}: this clip export is NOT current\n\nPart(s) ${bad.join(', ')} are not current (see NOT-CURRENT.md in their segment folders). Do not render from this folder; accept the changed image by segment name and run again.\n`);
      out.push({ platform: pid, dir, clip, notCurrent: true, spec: exists(join(dir, 'renderspec.json')) ? readJSON(join(dir, 'renderspec.json')) : null, promptText: null, tokenErrors: [] });
      continue;
    }
    if (exists(join(dir, 'NOT-CURRENT.md'))) rmSync(join(dir, 'NOT-CURRENT.md'));
    const names = joined.images.map((i) => (i.image_id ? `${String(i.slot).padStart(2, '0')}_${i.image_id}.${i.ext || 'jpg'}` : null));
    const images = joined.images.map((i, k) => ({ ...i, file: i.path ? `refs/${names[k]}` : null, sha256: fileHash(i.path), off_style: !!(i.character_style && characterStyle(film) && i.character_style !== characterStyle(film)) || undefined }));
    const wanted = new Set(names.filter(Boolean));
    for (const f of listDir(join(dir, 'refs'))) if (GENERATED_REF.test(f) && !wanted.has(f)) rmSync(join(dir, 'refs', f));
    images.forEach((i) => { if (i.path) copyFile(i.path, join(dir, i.file)); });
    const promptText = resolveTokens(joined.text, platform);
    const tokenErrors = lintTokens(promptText, images.map((i) => ({ slot: i.slot, id: i.image_id || i.entity })), platform);
    const blocked = [...new Set(exp.flatMap((e) => e.spec.render_blocked_by || []))];
    const missing = images.filter((i) => i.missing).map((i) => i.image_id || `${i.entity} (board needed)`);
    const offStyleIds = images.filter((i) => i.off_style).map((i) => i.image_id);
    const pad = route.duration_pad_s;
    const status = blocked.length ? `EXPORTED — render blocked by ${blocked.join(', ')}` : offStyleIds.length ? `EXPORTED — REFERENCE_STYLE (${offStyleIds.join(', ')} not ${characterStyle(film)})` : 'EXECUTION_READY';
    const promptSha = sha256(promptText);
    const starts = [0, ...joined.cuts];
    const cutTimes = parts.flatMap((p, k) => [...(exp[k].spec.planned_cut_times_s || []).map((t) => t + starts[k]), ...(k < parts.length - 1 ? [starts[k + 1]] : [])]);
    const spec = {
      schema: 'renderspec/2', continuity: 'v1.1', clip, segments: parts.map((p) => p.seg.segment), platform: platform.id, reference_token: platform.token,
      model_tier: film.render.model_tier, mode: 'reference', duration_s: joined.duration_s, ratio: film.render.ratio,
      resolution: film.render.resolution, generate_audio: film.render.generate_audio, seed: -1, draft: false,
      route: { id: route.id, selected_by: route.selected_by, max_images: route.max_images, duration_pad_s: pad, ...(route.max_render_s ? { max_render_s: route.max_render_s } : {}), prompt_prefix: route.prompt_prefix, verified: route.verified, render_duration_s: renderDuration(route, joined.duration_s) },
      parts: parts.map((p, k) => ({ segment: p.seg.segment, scene: p.seg.scene, from_s: starts[k], to_s: starts[k] + p.seg.duration_s, renderspec: `../../${p.seg.segment}/renderspec.json` })),
      scene_cuts_s: joined.cuts,
      images: images.map((i) => ({ slot: i.slot, token: tokenFor(platform, i.slot), image_id: i.image_id, entity: i.entity, kind: i.kind, class: i.class, layout: i.layout, bindings: i.bindings,
        file: i.file, sha256: i.sha256, ...(i.missing ? { missing: true } : {}), ...(i.character_style ? { style: i.character_style } : {}), ...(i.off_style ? { off_style: true } : {}) })),
      prompt_file: 'prompt.txt', prompt_sha256: promptSha, prompt_chars: promptText.length,
      planned_shots: joined.shots, planned_cut_times_s: cutTimes,
      render_blocked_by: blocked, reference_missing: missing,
      ...(characterStyle(film) ? { character_style: characterStyle(film), reference_off_style: offStyleIds } : {}),
      render_log: { as_exported: true, route: route.id, render_duration_s: renderDuration(route, joined.duration_s), prompt_prefix: route.prompt_prefix, prompt_sha256: promptSha,
        upload_order: images.map((i) => ({ token: tokenFor(platform, i.slot), file: i.file, image_id: i.image_id, sha256: i.sha256 })) },
      status, chain: { first_frame_from: null, return_last_frame: true },
    };
    writeText(join(dir, 'prompt.txt'), promptText);
    writeJSON(join(dir, 'renderspec.json'), spec);
    const qc = writeQc(dir, clipQcSheet({ clip, spec, parts, platform }));
    out.push({ platform: pid, dir, clip, spec, tokenErrors, promptText, qcKept: qc.kept });
  }
  return out;
}

function clipQcSheet({ clip, spec, parts, platform }) {
  const keyOf = (x) => x.image_id || x.entity;
  const locOf = (k) => spec.images.find((i) => i.kind === 'location' && parts[k].resolution.images.some((x) => x.kind === 'location' && keyOf(x) === keyOf(i)));
  const rows = [];
  if (parts.length > 1) {
    spec.scene_cuts_s.forEach((t, k) => {
      const loc = locOf(k + 1);
      rows.push(`| J1.${k + 1} | Cut to scene ${k + 2} | one hard cut at ${t} s (±1 s), no morph or dissolve | no cut, a dissolve or morph, or the cut more than 1 s off |  |  |`);
      rows.push(`| J2.${k + 1} | Place after the cut | matches ${loc ? `${loc.token} (${keyOf(loc)})` : `the location of scene ${k + 2}`}; nothing of scene ${k + 1} (objects, light) | the old place, or its objects or light, carried over |  |  |`);
    });
    rows.push('| J3 | People | faces and clothes match their boards on both sides of every cut; nobody from an earlier scene after a cut unless the prompt names them | a face or outfit changes, or an extra person |  |  |');
    rows.push(`| J4 | Shots | ${spec.planned_shots} shots in order (cuts at ${spec.planned_cut_times_s.join(', ')} s) | a shot missing or merged |  |  |`);
    rows.push('| J5 | Dialogue | every line in its own scene, by its speaker | a line in the wrong scene or by the wrong person |  |  |');
  }
  const checks = parts.length > 1 ? `## Clip checks (the joined-clip test criteria)
Write **PASS** or **FAIL** with the time.

| # | Check | Pass | Fail | Result | Note |
| --- | --- | --- | --- | --- | --- |
${rows.join('\n')}

` : '';
  return `# QC review ${clip} (${platform.id})

Render file: \`renders/${clip}.mp4\` (put there by the Owner). Render ${spec.route.render_duration_s} s (${spec.duration_s} s + ${spec.route.render_duration_s - spec.duration_s} s tail). Status: ${spec.status}.

${checks}## Parts
Each part keeps its own QC sheet; its times count from the start of the part, so add the offset below.

${spec.parts.map((p) => `- ${p.segment}: ${p.from_s}-${p.to_s} s of this clip (add ${p.from_s} s) — \`../../${p.segment}/QC-REVIEW.md\``).join('\n')}

## Upload order
${spec.render_log.upload_order.map((u) => `- ${u.token} = ${u.file ?? `MISSING ${u.image_id ?? '(board needed)'}`}`).join('\n')}
`;
}

// FINAL_VIDEO_PROMPTS.txt of a clip film: one block per clip, numbered "N. " by the clip's film-wide number.
export function writeFinalClipPrompts(filmDir, film, clipsExported, order) {
  const ordinal = new Map(order.map((c, k) => [c, k + 1]));
  for (const pid of film.export.platforms) {
    const blocks = clipsExported.filter((e) => e.platform === pid).sort((a, b) => ordinal.get(a.clip) - ordinal.get(b.clip)).map((e) => {
      const n = ordinal.get(e.clip);
      if (e.notCurrent || !e.spec) return `=== ${n}. ${e.clip} | NOT CURRENT — a part's image changed under the same id, see NOT-CURRENT.md ===\n(not exported again)\n`;
      const refs = (e.spec.images || []).map((i) => `${i.token} = ${i.file ?? `MISSING ${i.image_id ?? `${i.entity} (board needed)`}`}`).join(' | ');
      const prefix = e.spec.route?.prompt_prefix === 'numbered' ? `${n}. ` : '';
      return `=== ${n}. ${e.clip} | ${e.spec.duration_s} s (+${e.spec.route.render_duration_s - e.spec.duration_s} s tail, render ${e.spec.route.render_duration_s} s) | ${e.spec.status} ===\nUPLOAD ORDER: ${refs}\n\n${prefix}${e.promptText}`;
    });
    writeText(join(filmDir, 'export', pid, 'FINAL_VIDEO_PROMPTS.txt'), blocks.join('\n\n') + '\n');
  }
}
