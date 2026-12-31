// The director (P1 and P4, Owner 2026-12-15): one creative pass per scene decides rhythm, cuts, frames, staging, acting
// and voices. The brief hands over the sources as they are: the scene as
// written with the Writer's Scene Intent, the Writer's character profiles, and the state the code holds. The plan holds
// the direction in plain language: `performance` for the segment and per shot, `delivery` per line; the compiler prints
// these word for word.
// What is checked here is technical only: the fields exist and the direction does not change a prop
// the contract keeps. Nothing here judges the acting.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { issue, norm, callName, sha256 } from './util.mjs';
import { propChange } from './storycheck.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const DIRECTOR = 'director/1';

// ---- the Writer's sources, word for word ------------------------------------------------------------------------------
const tok = (s) => norm(s).toLowerCase().replace(/[^\p{L}\p{N}' ]+/gu, ' ').split(/\s+/).filter(Boolean);
// The section of characters.md (## heading, or a bullet / paragraph that opens with a bold name) that belongs to a person
// of the spec: every word of their name is in the name part (before the dash), or else their call name is; null when none
// or more than one fits.
export function characterSection(md, name, id) {
  const text = String(md || '').replace(/^\uFEFF/, '');
  const secs = text.split(/^(?=##\s)/m).filter((x) => /^##\s/.test(x));
  const minor = text.split(/\r?\n/).filter((x) => /^(?:[-*]\s+)?\*\*[^*]+\*\*/.test(x));
  const head = (x) => new Set(tok((/^(?:[-*]\s+)?\*\*([^*]+)\*\*/.exec(x)?.[1] ?? x.split(/\r?\n/)[0]).split(/\s[—–-]\s/)[0]).map((w) => w.replace(/'s$/, '')));
  const want = tok(name); const call = tok(callName(name, id))[0];
  for (const fits of [(h) => want.length && want.every((w) => h.has(w)), (h) => call && h.has(call)]) {
    for (const list of [secs, minor]) { const hit = list.filter((x) => fits(head(x))); if (hit.length === 1) return hit[0].replace(/\s*(?:\r?\n---\s*)?$/, '').trim(); }
  }
  return null;
}
// Where that section is in the file, for the brief (the director reads the file once, not a copy per scene).
function profileLines(md, name, id) {
  const text = characterSection(md, name, id); if (!text) return null;
  const at = String(md).replace(/^\uFEFF/, '').indexOf(text); if (at < 0) return null;
  const from = String(md).slice(0, at).split('\n').length;
  return [from, from + text.split('\n').length - 1];
}

// ---- the Writer's Scene Intent (scene.intent, src/ingest.mjs), each at its place in the scene -------------------------
const intentLine = (x) => `[${x.kind === 'hidden' ? 'HIDDEN FROM VIEWER' : 'SCENE INTENT'}: ${x.text}]`;
const intentAfter = (scene, n) => (scene.intent || []).filter((x) => x.after === n).map((x) => `      ${intentLine(x)}`);
const beatLine = (b) => `${b.n}. ${b.kind === 'line' ? `${b.speakerLabel}${b.parenthetical ? ` (${b.parenthetical})` : ''}: "${b.text}"` : b.text}`;

function beforeText(before) {
  if (!before?.plan) return '';
  const s = (before.plan.shots || []).slice(-1)[0] || {};
  const said = (s.dialogue || []).map((d) => d.delivery).filter(Boolean);
  const bits = [before.plan.performance && `the segment: ${norm(before.plan.performance)}`, (s.performance || s.action) && `its last shot: ${norm(`${s.framing || ''} ${s.action || ''} ${s.performance || ''}`)}`, said.length && `its last line: ${said.map(norm).join('; ')}`].filter(Boolean);
  return bits.length ? `\n## How ${before.segment} was directed, right before this scene\n${bits.map((x) => `- ${x}`).join('\n')}\n` : '';
}

// What a segment's direction was decided from: the content, not the file it came in. A change elsewhere in the scene,
// another segment's plan, a board image or the wording of the brief does not make a plan STALE.
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);
const digest = (x) => sha256(JSON.stringify(canon(x))).slice(0, 16);
export function directionInputs({ seg, scene, contract, slice, worldDigest, charMd, nameOf }) {
  const [a, b] = seg.beats; const here = (x) => (x.beat ?? a) <= b && (x.until_beat ?? x.beat ?? b) >= a;
  const people = [...new Set(seg.lines.map((l) => l.speaker).concat(Object.entries(slice.start?.people || {}).filter(([, p]) => p.presence === 'present').map(([w]) => w), (slice.events || []).filter((e) => e.kind !== 'prop').map((e) => e.who)))].sort();
  return {
    script: digest([scene.beats.filter((x) => x.n >= a && x.n <= b), scene.intent || []]),
    segment: digest({ beats: seg.beats, duration: seg.duration_s, turns: seg.turns }),
    'world state': digest(worldDigest),
    place: digest([contract.location, (contract.fixed || []).filter((x) => typeof x === 'string' || here(x)), contract.places || []]),
    'displays and ops': digest([(contract.displays || []).filter(here), (slice.handling || []).map((o) => [o.id, o.op, o.who, o.obj, o.to, o.with])]),
    decisions: digest((contract.open_decisions || []).map((d) => [d.id, d.status, d.chosen ?? null])),
    'character profiles': digest(people.map((w) => characterSection(charMd, nameOf(w), w) || '')),
  };
}

// ---- the one brief of a scene's director (P4, 2026-12-15) --------------------------------------------------------------
// Rhythm and shots are decided in one pass, for the whole scene, after the knowledge is read. What is the same for every
// scene is in knowledge/DIRECTOR.md and is read once; this brief holds the scene.
export const HANDBOOK = join(ROOT, 'knowledge', 'DIRECTOR.md');
// Notes for some kinds of scene, opened only for such a scene. The handbook is read once per session, so the brief of
// every scene names them; the kinds are the file's own headings.
export const SCENE_NOTES = join(ROOT, 'knowledge', 'SCENES.md');
const sceneKinds = () => [...readFileSync(SCENE_NOTES, 'utf8').matchAll(/^## (.+?)\s*$/gm)].map((m) => m[1][0].toLowerCase() + m[1].slice(1));
const stateWords = (p) => [p.anchor ? `at ${p.anchor}${p.phrase ? ` (${p.phrase})` : ''}` : null, p.posture, p.facing ? `facing ${p.facing}` : null, ...Object.entries(p.appearance || {}).map(([a, v]) => `${a}=${v}`)].filter(Boolean).join(', ') || 'present';
const propWords = (x) => `${x.holder === 'ground' ? `on the ground${x.at ? ` at ${x.at}` : ''}` : x.holder === 'offscreen' ? 'offscreen' : x.holder === null ? `UNDECIDED (${x.od || x.blocker || 'open'})` : `with ${x.holder}`}${x.carry ? `, ${x.carry}` : ''}${x.state ? ` (${x.state})` : ''}`;
const toWords = (e) => (e.kind === 'prop' ? propWords(e.to) : e.attr === 'scene_presence' ? (e.to === 'present' ? `ENTERS${e.initial_state ? ` to ${stateWords(e.initial_state)}` : ''}` : 'EXITS') : `${e.attr} -> ${e.to}${e.phrase ? ` (${e.phrase})` : ''}`);

export function sceneBrief({ film, filmDir, key, scene, contract, segs, charMd, nameOf, locSpec, env, before = null, chainText = '', sounds = () => [] }) {
  const charPath = join(filmDir, film.source.characters); const multi = segs.length > 1;
  const people = [...new Set([...scene.beats.filter((b) => b.kind === 'line').map((b) => b.speaker), ...segs.flatMap((s) => [...Object.entries(s.slice.start?.people || {}).filter(([, p]) => p.presence === 'present').map(([w]) => w), ...(s.slice.events || []).filter((e) => e.kind !== 'prop').map((e) => e.who)])])];
  const who = people.map((w) => { const l = profileLines(charMd, nameOf(w), w); return `${nameOf(w)} (${w}${l ? `; profile lines ${l[0]}-${l[1]}` : '; no profile of their own'})`; });
  const first = new Map(); for (const s of segs) first.set(s.seg.beats[0], s.seg.segment);
  const text = [...intentAfter(scene, 0), ...scene.beats.flatMap((b) => [...(first.has(b.n) ? [`-- ${first.get(b.n)}`] : []), `  ${beatLine(b)}`, ...intentAfter(scene, b.n)])].join('\n');
  const cams = Object.entries(locSpec?.ground?.cameras || {}).map(([id, c]) => `${id} (${c.words})`);
  const views = ['primary', 'secondary'].filter((v) => locSpec?.views?.[v]).map((v) => `${v}: ${locSpec.views[v].label || locSpec.views[v].camera}; shows ${(locSpec.views[v].visible_anchors || []).join(', ')}`);
  const fixed = (Array.isArray(contract.fixed) ? contract.fixed : []).map((x) => (typeof x === 'string' ? x : `beat ${x.beat}${x.until_beat ? `-${x.until_beat}` : ''}: ${x.text}`));
  const dsp = (contract.displays || []).map((d) => `- ${d.id} (beat ${d.beat}${d.until_beat ? `-${d.until_beat}` : ''}): ${d.caption === true ? 'caption laid over the picture; the code prints it in the shot that plays its beat, which needs the time to read it: ' : `${d.surface} shows `}${d.shows}${d.depicts?.length ? ` [people in it: ${d.depicts.map(nameOf).join(', ')}]` : ''}`);
  const ods = (contract.open_decisions || []).filter((d) => d.status === 'open').map((d) => `- ${d.id}: ${d.what}\n${d.options.map((o) => `    ${o.key}. ${o.text}`).join('\n')}`);
  const cause = (e) => { const m = /^state_events\[(\d+)\]$/.exec(e.source || ''); const c = m ? contract.state_events?.[+m[1]]?.cause : null; return c && ['ai', 'director'].includes(c.origin) ? ` [${c.origin}: ${c.why}${c.trigger?.quote ? `; trigger "${c.trigger.quote}"` : ''}]` : ''; };
  // The state is told whole once; a later segment says only what is different at its own start.
  let told = null;
  const startText = (slice) => {
    const now = new Map([...Object.entries(slice.start?.people || {}).filter(([, p]) => p.presence === 'present').map(([w, p]) => [nameOf(w), stateWords(p)]), ...Object.entries(slice.start?.props || {}).map(([id, x]) => [id, propWords(x)])]);
    const before = told; told = now;
    const rows = [...now].filter(([k, v]) => before?.get(k) !== v).map(([k, v]) => `- ${k}: ${v}`);
    if (!before) return `At its start:\n${rows.join('\n') || '- nobody is here'}`;
    for (const k of before.keys()) if (!now.has(k)) rows.push(`- ${k}: no longer here`);
    return rows.length ? `At its start, changed since the start of the segment before:\n${rows.join('\n')}` : 'At its start: as at the start of the segment before.';
  };
  const segText = ({ seg, slice, boards, transitions }) => {
    const ops = slice.handling || []; const snd = sounds(seg);
    // Reach: told where it is decided, not checked afterwards. A hand-over between two places needs a step first.
    const placeAt = (w, n) => { const ev = (slice.events || []).filter((e) => e.who === w && e.beat <= n && (e.attr === 'anchor' || e.initial_state)).pop(); return ev ? ev.initial_state?.anchor ?? ev.to : slice.start?.people?.[w]?.anchor; };
    const apart = (o) => { const t = o.to || o.from; if (!['give', 'knock'].includes(o.op) || !String(t || '').startsWith('CHAR-')) return ''; const [a, b] = [placeAt(o.who, o.beat), placeAt(t, o.beat)]; return a && b && a !== b ? ` [${nameOf(o.who)} is at ${a}, ${nameOf(t)} at ${b}: bring them within reach first]` : ''; };
    return `## ${seg.segment}: ${seg.limit_s ?? seg.duration_s} s at most, beats ${seg.beats[0]}-${seg.beats[1]} (speech about ${seg.estimate.speech_s} s, scripted action about ${seg.estimate.action_s} s)
${seg.lines.length ? `Lines (by beat and sentence number; never retyped):\n${seg.lines.map((l) => `- beat ${l.beat} ${l.speaker}, ${l.words} words, about ${l.est_s} s: ${l.sentences.map((s, i) => `${i + 1} "${s}"`).join(' ')}`).join('\n')}\n` : ''}${seg.turns.length ? `Turns (one \`clarity\` entry each):\n${seg.turns.map((t) => `- beat ${t.beat} (${t.type}): ${t.what}`).join('\n')}\n` : ''}${startText(slice)}
Events to play: ${(slice.events || []).map((e) => `\n- ${e.event_id}: beat ${e.beat}${e.until_beat ? `-${e.until_beat}` : ''} ${e.kind === 'prop' ? e.who : nameOf(e.who)} ${toWords(e)}${cause(e)}`).join('') || 'none.'}
Handling ops: ${ops.map((o) => o.op === 'other' ? `${o.id} ${o.who ? nameOf(o.who) : 'others'}: ${o.note}` : `${o.id} ${nameOf(o.who)} ${o.op} ${o.obj}${o.to ? ` -> ${o.to}` : ''}${o.with ? ` (with ${o.with})` : ''}${apart(o)}`).join('; ') || 'none'}.
${snd.length ? `Sounds the script names: ${snd.map((s) => `beat ${s.n} (${s.words.join(', ')})`).join('; ')}.\n` : ''}${boards.length ? `Boards: ${boards.join('; ')}.\n` : ''}${transitions.length ? `${transitions.join('\n')}\n` : ''}`;
  };
  return `# Direction of ${key} (${segs.map((s) => s.seg.segment).join(', ')})

Write, for ${multi ? 'each segment in order' : 'the segment'}: ${segs.map((s) => `\`segments/${s.seg.segment}/rhythm.json\` and \`shots.json\``).join('; ')}. Speech rate ${film.speech_wps} words per second.

Read first, once per session (the same for every scene of this film: do not open them again for the next one):
- \`${HANDBOOK}\`: your work, the two files and their fields
- the whole film as written: \`${join(filmDir, film.source.script)}\`
- the characters: \`${charPath}\`
Only if this scene has one of these, and only that part, before you decide its shots: \`${SCENE_NOTES}\` (${sceneKinds().join('; ')}).
${before ? beforeText(before) : ''}${chainText}
## The scene as written (${scene.heading}${env?.tod ? `; it is ${env.tod}` : ''}; "--" marks where each segment starts)
${text}

Who plays it: ${who.join('; ') || 'nobody'}.

## The place
${contract.location.desc}. Light: ${contract.location.light}
${locSpec?.anchors?.length ? `Anchors: ${locSpec.anchors.map((a) => `${a.id}${a.desc ? ` (${a.desc})` : ''}`).join(', ')}.\n` : ''}${cams.length ? `Camera places: ${cams.join('; ')}.\n` : locSpec?.ground ? 'Camera places: none of its own; use anchors and people.\n' : 'No ground plan: leave `cam` out and say the camera place in `framing`.\n'}${views.length ? `Views of its board (\`environment_view\`): ${views.join('. ')}.\n` : ''}${Array.isArray(contract.places) ? `Several places, one per shot (\`place\`): ${contract.places.map((p) => `${p.id} (beats ${p.beats.join('-')}${p.desc ? `, ${p.desc}` : ''})`).join('; ')}.\n` : ''}${fixed.length ? `Facts of the scene the code prints: ${fixed.join(' / ')}\n` : ''}${dsp.length ? `\n## Screens, pages, photos and captions\n${dsp.join('\n')}\n` : ''}${ods.length ? `\n## Open decisions (the Owner's; list in \`assumptions\` what your shots rely on)\n${ods.join('\n')}\n` : ''}
${segs.map(segText).join('\n')}`;
}

// ---- technical checks (no judgement of the acting) ----------------------------------------------------------------------
export function validateDirection(plan, { seg, contract = null, rhythm = null, scene = null }) {
  const E = []; const W = [];
  const at = (w) => `segments/${seg.segment}/shots.json${w ? ' ' + w : ''}`;
  if (typeof plan?.performance !== 'string') E.push(issue('DIR1', at('performance'), 'performance: the acting of the clip as a whole, in plain words ("" when the shots say it all)'));
  const srcOf = new Map((rhythm?.beats || []).map((b) => [b.id, b.source_beats || []]));
  const page = norm((scene?.beats || []).map((b) => b.text).join(' ')).toLowerCase();
  const plain = (txt, w) => {
    if (/[{}]|@Image\b/i.test(txt)) E.push(issue('DIR4', w, 'no { } (they mark spoken words) and no image tokens in the direction'));
    if (/\bshots? \d/i.test(txt)) E.push(issue('DIR4', w, 'no shot numbers in the direction: a joined clip numbers its shots again'));
    for (const m of norm(txt).matchAll(/"([^"]+)"/g)) { const q = m[1].replace(/[.,;!?]+$/, '').toLowerCase(); if (q && !page.includes(q)) W.push(issue('DIR5', w, `"${m[1]}" is quoted but is not in the script of this scene: the model may speak it`)); }
  };
  plain(plan?.performance || '', at('performance'));
  (plan?.shots || []).forEach((s, i) => {
    const w = (f) => at(`shots[${i}].${f}`);
    if (String(s.performance || '').trim()) {
      plain(s.performance, w('performance'));
      const bs = new Set((s.beats || []).flatMap((b) => srcOf.get(b.id) || []));
      const changedHere = (pid) => (contract?.handling || []).some((h) => bs.has(h.beat) && [].concat(h.ops).some((o) => o && o.obj === pid && ['tear', 'fold', 'other'].includes(o.op)));
      for (const cl of norm(s.performance).split(/[.;,]/)) { const p = propChange(cl, contract?.props || []); if (p && !changedHere(p.id)) E.push(issue('SA7', w('performance'), `"${cl.trim()}" changes ${p.id}: a change to an object is a handling op of the contract at its beat, not acting`)); }
    }
    for (const [j, d] of (s.dialogue || []).entries()) {
      if (typeof d.delivery !== 'string' || !d.delivery.trim()) E.push(issue('DIR1', w(`dialogue[${j}].delivery`), 'delivery: how this line is said, in plain words'));
      else plain(d.delivery, w(`dialogue[${j}].delivery`));
    }
  });
  return { errors: E, warnings: W };
}
