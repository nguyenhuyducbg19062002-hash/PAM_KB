// Clips: the render unit of a film with film.json "clips" (Owner unlock 2026-11-29, CLIP_PACKING_PROPOSAL.md).
// A clip is 1..max_segments compiled segments of consecutive scenes of one episode, joined by hard cuts. The
// segments keep their own files (contract, rhythm, shots, IR, export); a clip only joins their compiled text:
// shot paragraphs are copied unchanged, times and shot numbers of later parts are shifted, the image list is merged
// and renumbered, and each location is bound to its own scene. The join text is the one rendered and passed in
// _experiments/joined-clips-test-2026-11-29 (REVIEW.md: 3/3 clips, 5/5 criteria).
import { numberWord } from './util.mjs';
import { audioHeadText, layoutOf, layoutTail, SLOT } from './compile.mjs';
import { clipConfig } from './segment.mjs';

const LOADS = ['speech_s', 'turns', 'action_beats', 'lines'];
// "[0-2s] Shot 1:" or "[13-16s] Shot 5 (dialogue cut):": the time span and the number are rewritten, the rest is kept.
const SHOT_HEAD = /^\[(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)s\] Shot (\d+)\b/;
const SLOT_RE = /\{\{slot:(\d+)\}\}/g;
const r1 = (x) => Math.round(x * 10) / 10;

// Clip id: the segment ids joined by "+" (the Owner's own naming of the test renders); one segment = its id.
export const clipId = (segIds) => segIds.join('+');

const imageKey = (i) => i.image_id || `${i.entity}@?`;
const TOD = /\b(DAY|NIGHT|MORNING|EVENING|DAWN|DUSK|AFTERNOON|SUNSET|SUNRISE)\b/;
// A short name of the scene's place: the contract's location name, and the time of day of the script heading.
export function sceneLabel(contract, scene) {
  const name = contract?.location?.name || String(scene?.heading || scene?.key || '').replace(/^(INT|EXT|INT\/EXT)\.\s*/i, '');
  const tod = String(scene?.heading || '').toUpperCase().match(TOD)?.[1];
  return `${name}${tod ? `, ${tod.toLowerCase()}` : ''}`;
}

// Units of a compiled bindings section: one per image (its "{{slot:N} is …" sentence and the state sentences after
// it), the closing tails dropped (written again for the clip), and text substitutions kept.
function bindingUnits(section) {
  const units = []; const subs = []; let cur = null;
  for (const x of section?.sentences || []) {
    const m = /^\{\{slot:(\d+)\}\}/.exec(x.text);
    if (m) { cur = { slot: +m[1], parts: [x.text] }; units.push(cur); continue; }
    if (x.kind === 'binding_state' && cur) { cur.parts.push(x.join + x.text); continue; }
    if (x.kind === 'text_sub') subs.push(x.text);
    cur = null; // a tail ends the unit
  }
  return { units, subs };
}

// Join compiled parts into one clip text (platform-neutral, {{slot:N}} placeholders like the compiler's text).
// parts: [{ seg, ir, resolution, contract, scene }] in film order. Returns the text, the merged images (slot order)
// and the cut times. One part: its own text and images, unchanged.
export function joinClip({ film, parts }) {
  if (parts.length === 1) {
    const p = parts[0];
    return { text: p.ir.sections.map((s) => s.text).join('\n\n') + '\n', images: p.resolution.images.map((i) => ({ ...i })), cuts: [], duration_s: p.seg.duration_s, shots: p.ir.sections.filter((s) => /^shot\d+$/.test(s.key)).length };
  }
  const sec = (p, key) => p.ir.sections.find((s) => s.key === key);
  const sameScene = new Set(parts.map((p) => p.seg.scene)).size < parts.length;
  if (sameScene) throw new Error(`clip ${clipId(parts.map((p) => p.seg.segment))}: two segments of one scene are not joined (clips.join_same_scene is not supported)`);
  // 1. Merged image list: every character board first (part order), then per part its location and props.
  const merged = []; const byKey = new Map();
  const add = (img, k) => { const key = imageKey(img); if (!byKey.has(key)) { byKey.set(key, { ...img, slot: merged.length + 1, part: k }); merged.push(byKey.get(key)); } return byKey.get(key); };
  parts.forEach((p, k) => p.resolution.images.filter((i) => i.kind === 'character').forEach((i) => add(i, k)));
  parts.forEach((p, k) => { p.resolution.images.filter((i) => i.kind === 'location').forEach((i) => add(i, k)); p.resolution.images.filter((i) => i.kind !== 'character' && i.kind !== 'location').forEach((i) => add(i, k)); });
  const slotMaps = parts.map((p) => new Map(p.resolution.images.map((i) => [i.slot, byKey.get(imageKey(i)).slot])));
  const remap = (text, k) => text.replace(SLOT_RE, (_, n) => SLOT(slotMaps[k].get(+n) ?? +n));
  // The scenes of the clip that use an image ("scene 2", "scenes 1 and 2", "scenes 1, 2 and 4"): with three or four
  // scenes one look or place can serve more than one of them (HJ-Happywan clips, Owner 2026-12-11).
  const scenesOf = (img) => parts.map((p, k) => (p.resolution.images.some((i) => imageKey(i) === imageKey(img)) ? k : -1)).filter((k) => k >= 0);
  const label = (ks) => (ks.length === 1 ? `scene ${ks[0] + 1}` : `scenes ${ks.slice(0, -1).map((k) => k + 1).join(', ')} and ${ks[ks.length - 1] + 1}`);
  // 2. Bindings paragraph.
  const units = parts.map((p) => bindingUnits(sec(p, 'bindings')));
  // A scene's own shot numbers in its text ("in shots 1-2: …" of a look, "(shots 3-4)" of an Opening place, "from shot
  // 3") become the clip's shot numbers.
  const before = parts.map((p, k) => parts.slice(0, k).reduce((a, q) => a + q.ir.sections.filter((x) => /^shot\d+$/.test(x.key)).length, 0));
  const span = (w, a, b, off) => `${w} ${+a + off}${b ? `-${+b + off}` : ''}`;
  const shift = (t, k) => (!before[k] ? t : t
    .replace(/\bin (shots?) (\d+)(?:-(\d+))?:/g, (m, w, a, b) => `in ${span(w, a, b, before[k])}:`)
    .replace(/\((shots?) (\d+)(?:-(\d+))?\)/g, (m, w, a, b) => `(${span(w, a, b, before[k])})`)
    .replace(/\bfrom shot (\d+)\b/g, (m, a) => `from shot ${+a + before[k]}`));
  units.forEach((x, k) => { for (const u of x.units) u.parts = u.parts.map((t) => shift(t, k)); });
  const unitOf = (img) => { const k = img.part; const old = [...slotMaps[k]].find(([, nw]) => nw === img.slot)?.[0]; return { k, u: units[k].units.find((u) => u.slot === old) }; };
  const entityImages = new Map(); for (const i of merged.filter((x) => x.kind === 'character')) entityImages.set(i.entity, (entityImages.get(i.entity) || 0) + 1);
  const out = [];
  const chars = merged.filter((i) => i.kind === 'character');
  const runs = [];
  for (const img of chars) { const lay = layoutOf(img); if (runs.length && runs[runs.length - 1].lay === lay) runs[runs.length - 1].imgs.push(img); else runs.push({ lay, imgs: [img] }); }
  for (const run of runs) {
    let t = '';
    run.imgs.forEach((img, j) => {
      const { k, u } = unitOf(img);
      let head = remap(u.parts[0], k);
      if (entityImages.get(img.entity) > 1) head += ` in ${label(scenesOf(img))}`; // one person, another look in another scene
      // "seen through the window" is said for the scenes it holds in: in the next scene the same person is in the room.
      const ks = scenesOf(img);
      const said = ks.map((s) => { const old = parts[s].resolution.images.find((i) => imageKey(i) === imageKey(img))?.slot; return units[s].units.find((y) => y.slot === old)?.parts.slice(1) || []; });
      const tail = [...new Set(said.flat())].map((x) => { const on = ks.filter((_, n) => said[n].includes(x)); return on.length === ks.length ? x : x.replace(/^(\W*)/, `$1in ${label(on)} `); }).join('');
      t += (j === 0 ? '' : j === run.imgs.length - 1 ? ' and ' : ', ') + head + tail;
    });
    out.push(`${t} ${layoutTail(run.lay, run.imgs.length, parts.some((p) => p.ir.in_pictures))}`);
  }
  const locs = merged.filter((i) => i.kind === 'location');
  for (const img of merged.filter((i) => i.kind !== 'character')) {
    const { k, u } = unitOf(img);
    const body = remap(u.parts[0], k) + u.parts.slice(1).join('');
    if (img.kind === 'sketch') { out.push(body.replace('of this scene', `of ${label(scenesOf(img))} only`)); continue; }
    if (img.kind !== 'location') { out.push(body); continue; }
    const ks = scenesOf(img); const shared = ks.length === parts.length;
    const board = img.layout === 'env-board-2/v1';
    const tail = shared ? (board ? '(location only; take no people from it).' : '(location: architecture, materials and light only; take no people from it).')
      : board ? `(location of ${label(ks)} only; take no people from it).` : `(location of ${label(ks)} only: architecture, materials and light; take no people from it).`;
    out.push(`${body} ${tail}`);
  }
  const subs = [...new Set(units.flatMap((x) => x.subs))];
  const bindings = [...out, ...subs].join(' ');
  // 3. Head: what happens in each scene, one count of shots.
  const intent = (p) => { const t = sec(p, 'summary')?.text || ''; const at = t.lastIndexOf(` ${film.style_line}, `); return (at >= 0 ? t.slice(0, at) : t).trim(); };
  const labels = parts.map((p) => sceneLabel(p.contract, p.scene));
  const starts = []; let t0 = 0; for (const p of parts) { starts.push(t0); t0 += p.seg.duration_s; }
  const total = t0;
  const shotsOf = (p) => p.ir.sections.filter((s) => /^shot\d+$/.test(s.key));
  const nShots = parts.reduce((a, p) => a + shotsOf(p).length, 0);
  const hard = parts.every((p) => /joined by hard cuts|one continuous shot/.test(sec(p, 'summary')?.text || ''));
  const count = hard ? `${numberWord(nShots)} shots joined by hard cuts` : `${numberWord(nShots)} shots`;
  const nWord = numberWord(parts.length); const NWord = nWord[0].toUpperCase() + nWord.slice(1);
  const head = `${NWord} scenes in one clip, joined by ${parts.length === 2 ? 'one hard cut' : `${numberWord(parts.length - 1)} hard cuts`} at ${starts.slice(1).map((s) => `${s}s`).join(' and ')}. ${parts.map((p, k) => `Scene ${k + 1} (${labels[k]}): ${intent(p)}`).join(' ')} ${film.style_line}, ${count}.`;
  // 4. One block per scene.
  const blocks = [];
  let shotNo = 0;
  parts.forEach((p, k) => {
    const loc = p.resolution.images.find((i) => i.kind === 'location');
    const locRef = loc ? `, location ${SLOT(slotMaps[k].get(loc.slot))}` : '';
    const span = `(${starts[k]}-${starts[k] + p.seg.duration_s}s)`;
    if (k === 0) blocks.push(`SCENE 1 — ${labels[0]} ${span}${locRef}.`);
    else {
      const before = loc ? parts[k - 1].resolution.images.filter((i) => i.kind === 'location' && i.entity === loc.entity) : [];
      blocks.push(before.length && !before.some((i) => imageKey(i) === imageKey(loc))
        // the same place in another board (night, dawn): never "a different place"
        ? `HARD CUT at ${starts[k]}s to another time at the same place: SCENE ${k + 1} — ${labels[k]} ${span}${locRef}. Nothing of scene ${k}'s action continues after the cut: the same place, its light and state as that image shows them, only the people named below.`
        : before.length
        ? `HARD CUT at ${starts[k]}s to the next scene in the same place: SCENE ${k + 1} — ${labels[k]} ${span}${locRef}. Nothing of scene ${k}'s action continues after the cut: only the people named below.`
        : `HARD CUT at ${starts[k]}s to a different place: SCENE ${k + 1} — ${labels[k]} ${span}${locRef}. Nothing of scene ${k} continues after the cut: new place, new light, only the people named below.`);
    }
    const opening = sec(p, 'opening');
    // Inside a joined clip only the first scene opens on the clip before (the seam sentence).
    const openText = opening && k > 0 && opening.sentences?.some((x) => (x.trace || []).some((t) => /^seam:/.test(t))) ? opening.sentences.filter((x) => !(x.trace || []).some((t) => /^seam:/.test(t))).map((x, j) => (j ? x.join : '') + x.text).join('') : opening?.text;
    if (openText) blocks.push(remap(shift(openText.replace('No one changes place in this clip.', 'No one changes place in this scene.'), k), k));
    // Acting v2 (U11): each scene's attitude paths in its own block; register and carry-over sentence once, in the head.
    const arc = (sec(p, 'performance')?.sentences || []).find((x) => x.kind === 'arc');
    if (arc) blocks.push(remap(`Performance in scene ${k + 1}: ${arc.text.replace(/^Performance:\s*/, '')}`, k));
    for (const s of shotsOf(p)) {
      shotNo++;
      const m = SHOT_HEAD.exec(s.text);
      if (!m) throw new Error(`${p.seg.segment} ${s.key}: shot paragraph does not start with "[a-bs] Shot n"`);
      blocks.push(remap(shift(s.text.replace(SHOT_HEAD, `[${r1(+m[1] + starts[k])}-${r1(+m[2] + starts[k])}s] Shot ${shotNo}`), k), k));
    }
    let thr = sec(p, 'throughout')?.text || '';
    if (film.texture_line) thr = thr.replace(` ${film.texture_line}`, '').replace(film.texture_line, '');
    if (thr) blocks.push(remap(thr.replace(/^Throughout:\s*/, `Throughout scene ${k + 1}: `).trim(), k));
  });
  const tail = [film.texture_line, sec(parts[0], 'audio_tail')?.text].filter(Boolean);
  const perfHead = (() => { const ps = parts.map((p) => sec(p, 'performance')).find(Boolean); if (!ps) return ''; const t = ps.sentences.filter((x) => x.kind === 'performance').map((x) => x.text).join(' '); return /^Performance:/.test(t) ? t : t ? `Performance: ${t}` : ''; })();
  // The audio policy covers every scene of the clip, not only the first.
  const audio = parts.map((p) => p.ir.audio || {}); const any = (f) => audio.some((a) => a[f]);
  const audioHead = sec(parts[0], 'audio_head') ? audioHeadText({ music: any('music'), vo: any('vo'), phone: any('phone'), video: any('video'), tape: any('tape'), over: [...new Set(audio.flatMap((a) => a.over || []))], heard: [...new Set(audio.flatMap((a) => a.heard || []))], captions: any('captions') }) : '';
  const text = [bindings, audioHead, head, perfHead, ...blocks, ...tail].filter(Boolean).join('\n\n') + '\n';
  return { text, images: merged.map(({ part, ...i }) => i), cuts: starts.slice(1), duration_s: total, shots: nShots };
}

// Group compiled segments into clips (per episode, consecutive segments only, fewest clips, then fullest clips).
// entries: every segment of the run in film order: { segment, scene, sceneIdx, episode, duration_s, load, first, last,
// exported }; join(group) returns joinClip output for those entries (called only for candidate groups of 2+).
// A group of 2+ needs: all parts exported, distinct scenes, sum of durations <= max_s, summed loads <= limits, the
// joined prompt <= max_prompt_chars, merged images <= max_images (and the route). A segment that cannot join
// stays a clip of its own.
// lockedGroups (S8): [[segment ids]] of rendered clips; they are kept exactly (no join test: they were rendered so).
export function planClips(film, entries, { maxImages = null, join, lockedGroups = [] }) {
  const lockedOf = new Map(lockedGroups.flatMap((g) => g.map((s) => [s, g])));
  const cc = clipConfig(film);
  const maxImg = Math.min(cc.max_images, maxImages ?? Infinity);
  const groups = []; const notes = [];
  // clips.cross_episode (Owner 2026-12-11): one run over the whole film, so a clip may cross an episode boundary.
  const eps = cc.cross_episode ? [null] : [...new Set(entries.map((e) => e.episode))];
  for (const ep of eps) {
    const es = entries.filter((e) => ep === null || e.episode === ep); const n = es.length;
    const best = Array(n + 1).fill(null); best[0] = { score: [0, 0], prev: -1 };
    const cache = new Map();
    for (let j = 1; j <= n; j++) for (let i = j - 1; i >= Math.max(0, j - cc.max_segments); i--) {
      if (!best[i]) continue;
      const g = es.slice(i, j);
      const dur = g.reduce((t, e) => t + e.duration_s, 0);
      const lg = g.map((e) => lockedOf.get(e.segment)).find(Boolean);
      if (lg && !(lg.length === g.length && lg.every((s, q) => s === g[q].segment))) continue;
      if (g.length > 1 && !lg) {
        if (!g.every((e) => e.exported) || new Set(g.map((e) => e.scene)).size < g.length || dur > cc.max_s) continue;
        // only the last segment of a scene and the first of the very next scene meet at a scene cut
        if (!g.every((e, k) => k === 0 || (e.first && g[k - 1].last && e.sceneIdx === g[k - 1].sceneIdx + 1))) continue;
        if (LOADS.some((k) => cc.limits[k] != null && g.reduce((t, e) => t + (e.load?.[k] ?? 0), 0) > cc.limits[k])) continue;
        const key = g.map((e) => e.segment).join('+');
        if (!cache.has(key)) cache.set(key, join(g));
        const jn = cache.get(key);
        if (cc.max_prompt_chars != null && jn.text.length > cc.max_prompt_chars) { notes.push(`${key}: not joined, the joined prompt has ${jn.text.length} chars > ${cc.max_prompt_chars}`); continue; }
        if (jn.images.length > maxImg) { notes.push(`${key}: not joined, ${jn.images.length} images > ${maxImg}`); continue; }
      }
      const s0 = best[i].score;
      const score = [s0[0] + 1, s0[1] + (cc.max_s - Math.min(dur, cc.max_s)) ** 2];
      const better = !best[j] || score[0] < best[j].score[0] || (score[0] === best[j].score[0] && score[1] < best[j].score[1]);
      if (better) best[j] = { score, prev: i };
    }
    if (!best[n]) throw new Error(`LOCKED: the clips of ${ep} cannot keep every rendered clip of the render ledger as it is (its segments are no longer next to each other). Stop: the Owner decides.`);
    const picked = []; for (let j = n; j > 0; j = best[j].prev) picked.unshift(es.slice(best[j].prev, j));
    groups.push(...picked);
  }
  // Notes only for groups the plan did not end up joining another way.
  const joined = new Set(groups.filter((g) => g.length > 1).flatMap((g) => g.map((e) => e.segment)));
  return { groups, notes: [...new Set(notes)].filter((x) => !x.split(':')[0].split('+').every((s) => joined.has(s))), config: cc };
}
