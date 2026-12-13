// The Writer's Performance Map (Owner approval 2026-12-08, PERFORMANCE_MAP_INTEGRATION_AUDIT.md P1-P8).
// The Writer decides what a scene MEANS to each person (Meaning, Don't play, POWER, ENTRY, EXIT, HIDDEN FROM VIEWER);
// the pipeline decides how it SHOWS (acting, voice, framing). So the Map is read only by the passes that already write
// the scene: the contract brief gets the scene's block and anchors each Map beat to the script beat where it is played
// (`map_intents`), the rhythm and shot briefs get only the intents of their segment, and the shot plan says in which
// shot and by which printed sign each intent reads (`map_intents`). Nothing of the Map is printed into a prompt.
// No new LLM call, no new step. A film without film.json source.performance_map runs exactly as before.
import { norm, issue, sha256, callName } from './util.mjs';

export const PMAP_SCHEMA = 'perfmap/1';
const STOP = new Set('the a an and or but of to in on at by for with from into onto over under as is are was were be been being his her their its this that these those then than so it he she they him them who what when where which while one not no just very only has have had does did do will would can could should may might must there here about after before again all also any because both each few more most other some such own same too out up down off once now still yet ever never even back away first last next well much many own your you our we us me my i its it\'s doesn\'t don\'t isn\'t can\'t won\'t didn\'t wasn\'t'.split(' '));
const low = (s) => norm(s).toLowerCase();
const tokens = (s) => low(s).replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
const content = (s) => tokens(s).map((w) => w.replace(/'s$/, '')).filter((w) => w.length >= 4 && !STOP.has(w));
const stem = (w) => w.replace(/(ingly|edly|ing|ed|es|s|ly)$/, '').slice(0, 6);
const pad = (n) => String(n).padStart(2, '0');

// ---- parser -------------------------------------------------------------------------------------------------------
// Reads both layouts the Writer has shipped: v1 (PURPOSE, Basis lines, POWER on every block, "Sources" appendix) and
// v2.0-dev (no Basis, POWER only when it changes). Basis lines and appendices are dropped: they are the Writer's check.
export function parsePerfMap(md) {
  const text = String(md || '').replace(/^﻿/, '');
  const out = { schema: PMAP_SCHEMA, script_sha256: null, scenes: {}, no_map: {}, errors: [], warnings: [] };
  const sha = text.match(/script[^\n]{0,40}?sha-?256\s*[:=]?\s*`?([0-9a-f]{64})/i);
  if (sha) out.script_sha256 = sha[1].toLowerCase();
  let ep = null; let cur = null; let beat = null; let field = null; let stop = false;
  const push = (k, v) => { if (!beat) return; beat[k] = beat[k] ? `${beat[k]} ${v}` : v; field = k; };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, '');
    let m;
    if ((m = line.match(/^#\s+EPISODE\s+(\d+)\b/i))) { ep = `EP${pad(m[1])}`; cur = null; beat = null; field = null; stop = false; continue; }
    if (!ep) continue;
    if (/^#{1,3}\s+(Sources|Appendix)\b/i.test(line)) { stop = true; cur = null; beat = null; continue; }
    if (stop) continue;
    if ((m = line.match(/^No map:\s*(.*)$/i))) {
      if (!/^none\b/i.test(m[1].trim())) for (const part of m[1].split(/;\s*/)) { const k = part.match(/Sc\s*(\d+)\s*(?:[—–-]+\s*(.*))?$/i); if (k) out.no_map[`${ep}-S${k[1]}`] = { reason: (k[2] || '').trim(), covered_by: (k[2] || '').match(/covered by\s+Sc\s*(\d+)/i) ? `${ep}-S${(k[2] || '').match(/covered by\s+Sc\s*(\d+)/i)[1]}` : null }; }
      continue;
    }
    if ((m = line.match(/^##\s+Sc\s*(\d+)\s*[—–-]+\s*(.*)$/i))) {
      const key = `${ep}-S${m[1]}`;
      if (out.scenes[key]) out.errors.push(issue('PMAP-DUP', key, 'two Map blocks for one scene'));
      cur = { key, slug: m[2].trim(), why: [], power: null, entry: null, purpose: null, beats: [], exit: [] };
      out.scenes[key] = cur; beat = null; field = null; continue;
    }
    if (!cur) continue;
    const t = line.trim();
    if (!t || /^---+$/.test(t)) { field = null; continue; }
    if ((m = t.match(/^WHY:\s*(.*)$/i))) { cur.why = (m[1].match(/\d/g) || []).map(Number); continue; }
    if ((m = t.match(/^POWER:\s*(.*)$/i))) { cur.power = parsePower(m[1]); continue; }
    if ((m = t.match(/^ENTRY:\s*(.*)$/i))) { cur.entry = m[1].trim(); field = 'entry'; beat = null; continue; }
    if ((m = t.match(/^PURPOSE:\s*(.*)$/i))) { cur.purpose = m[1].trim(); continue; }
    if (/^BEATS:\s*$/i.test(t)) { field = null; continue; }
    if (/^EXIT:\s*$/i.test(t)) { field = 'exit'; beat = null; continue; }
    if ((m = t.match(/^(\d+)\.\s+(.+?)\s*(?:←|<-)\s*(.*)$/))) { beat = { n: Number(m[1]), who_label: m[2].trim(), trigger: m[3].trim(), meaning: '', dont_play: null, hidden: null }; cur.beats.push(beat); field = null; continue; }
    if ((m = t.match(/^Meaning:\s*(.*)$/i))) { push('meaning', m[1].trim()); continue; }
    if ((m = t.match(/^Don['’]?t play:\s*(.*)$/i))) { push('dont_play', m[1].trim()); continue; }
    if (/^Basis:/i.test(t)) { field = 'basis'; continue; }
    if (field === 'exit' && (m = t.match(/^[-•]\s*(.+?):\s*(.*)$/))) { cur.exit.push({ who_labels: m[1].split(/\s*(?:↔|<->)\s*/).map((x) => x.trim()), text: m[2].trim() }); continue; }
    if (field === 'entry') { cur.entry += ` ${t}`; continue; }
    if (field && beat && field !== 'basis') { beat[field] = `${beat[field] || ''} ${t}`.trim(); continue; }
  }
  // HIDDEN FROM VIEWER: the truth the person knows and the audience is not shown (inside Meaning, to the end of it).
  for (const sc of Object.values(out.scenes)) for (const b of sc.beats) {
    const h = b.meaning.match(/HIDDEN FROM VIEWER:?\s*(.*)$/i);
    if (h) { b.hidden = h[1].trim(); b.meaning = b.meaning.slice(0, h.index).trim(); }
    if (!b.meaning) out.warnings.push(issue('PMAP-FIELD', `${sc.key} beat ${b.n}`, 'Map beat has no Meaning'));
  }
  for (const k of Object.keys(out.no_map)) if (out.scenes[k]) out.errors.push(issue('PMAP-DUP', k, 'scene has a Map block and a "No map" entry'));
  return out;
}
// "Adrian → Nicole (who decides the shears)", "Raymond (demand, threat) → Angela (...)", "none at stake".
function parsePower(s) {
  const t = String(s || '').trim();
  if (!t || /^none\b/i.test(t)) return null;
  const parts = t.split(/\s*(?:→|->)\s*/);
  if (parts.length < 2) return { text: t, from_label: null, to_label: null };
  const strip = (x) => x.replace(/\([^)]*\)/g, '').trim();
  const about = (t.match(/\(([^)]*)\)\s*$/) || [])[1] || null;
  return { text: t, from_label: strip(parts[0]), to_label: strip(parts.slice(1).join(' ')), about };
}

// ---- names: a Map label -> one CHAR id, or null (a group, an unknown) -------------------------------------------
export function resolver(spec, script) {
  const people = (spec?.characters || []).map((c) => ({ id: c.id, words: new Set([...tokens(c.name), ...tokens(String(c.id).replace(/^CHAR-/, '').replace(/-/g, ' '))]) }));
  const labels = new Map();
  for (const sc of script?.scenes || []) for (const b of sc.beats || []) if (b.kind === 'line' && b.speaker) for (const w of tokens(b.speakerLabel)) { if (!labels.has(w)) labels.set(w, new Set()); labels.get(w).add(b.speaker); }
  return (label) => {
    const ws = tokens(String(label || '').replace(/\([^)]*\)/g, '')).filter((w) => !STOP.has(w));
    if (!ws.length || ws.length > 3) return null;
    const hit = people.filter((p) => ws.every((w) => p.words.has(w) || p.words.has(w.replace(/'s$/, ''))));
    if (hit.length === 1) return hit[0].id;
    const sp = labels.get(ws[0]);
    return sp && sp.size === 1 ? [...sp][0] : null;
  };
}

// ---- version control and scene check -----------------------------------------------------------------------------
// A Map is used only for the script it was written against: with a script sha256 in its header that differs from the
// film's script, it is not used at all (run stops, the Owner/Writer decide). Without one, each block's slug (the
// scene's heading line) must still read as that heading: every word of the slug in the heading (a date the script adds
// is fine); a block whose slug says something the heading does not (MIDNIGHT vs NIGHT, CONTINUOUS vs LATER) was written
// for another version of the scene and is not used (PMAP-STALE, listed for the Owner).
export function loadPerfMap({ md, scriptMd, script, spec, file }) {
  const map = parsePerfMap(md);
  const res = { on: true, file, sha256: sha256(md), map, scenes: new Map(), stale: [], errors: [...map.errors], warnings: [...map.warnings], notes: [] };
  const scriptSha = sha256(scriptMd);
  if (map.script_sha256 && map.script_sha256 !== scriptSha) {
    res.on = false;
    res.errors.push(issue('PMAP-SHA', file, `the Performance Map was written for script sha256 ${map.script_sha256.slice(0, 12)}…, but the film's script is ${scriptSha.slice(0, 12)}…: the Map is NOT used. Ask the Writer for the Map of this script (or remove film.json source.performance_map); the Owner decides.`));
    return res;
  }
  if (!map.script_sha256) res.notes.push(`${file}: no script sha256 in the Map header; versions are checked scene by scene from the headings only (Writer request: print "Script SHA256: <hex>" at the top).`);
  const who = resolver(spec, script); res.who = who;
  const keys = new Set((script?.scenes || []).map((s) => s.key));
  for (const [k, b] of Object.entries(map.scenes)) {
    if (!keys.has(k)) { res.errors.push(issue('PMAP-SCENE', `${file} ${k}`, `${k} is not a scene of the script`)); continue; }
    const sc = script.scenes.find((s) => s.key === k);
    const head = new Set(tokens(sc.heading || ''));
    const extra = tokens(b.slug).filter((w) => !head.has(w));
    if (extra.length) { res.stale.push({ key: k, slug: b.slug, heading: sc.heading, words: extra }); res.warnings.push(issue('PMAP-STALE', `${file} ${k}`, `Map slug "${b.slug}" is not the script's heading "${sc.heading}" (${extra.join(', ')}): written for another version of the scene, so this block is NOT used; the scene is played from the page. Ask the Writer to update it.`)); continue; }
    const beats = b.beats.map((x) => ({ ...x, who: who(x.who_label) }));
    for (const x of beats) if (!x.who) res.warnings.push(issue('PMAP-WHO', `${file} ${k} beat ${x.n}`, `"${x.who_label}" is not one character of the reference spec: name the person in its map_intents entry`));
    const power = b.power ? { ...b.power, from: who(b.power.from_label), to: who(b.power.to_label) } : null;
    const exit = b.exit.map((e) => ({ ...e, who: e.who_labels.map(who) }));
    res.scenes.set(k, { ...b, beats, power, exit });
  }
  for (const k of keys) if (!res.scenes.has(k) && !map.no_map[k] && !res.stale.some((x) => x.key === k)) res.notes.push(`${k}: neither a Map block nor a "No map" entry: played from the page.`);
  return res;
}

// The latest EXIT line of an earlier scene (script order) for each person of this scene: what they still carry.
export function carriedExits(pm, script, key, present) {
  const order = (script?.scenes || []).map((s) => s.key); const here = order.indexOf(key);
  const out = [];
  for (const w of present) {
    for (let i = here - 1; i >= 0; i--) {
      const b = pm.scenes.get(order[i]); const hit = b?.exit.filter((e) => e.who.includes(w));
      if (hit?.length) { for (const e of hit) if (!out.some((o) => o.text === e.text)) out.push({ from: order[i], ...e }); break; }
    }
  }
  return out;
}

// ---- briefs ---------------------------------------------------------------------------------------------------------
const RULES = `- The Writer decides what this MEANS; you decide how it SHOWS. Turn each Meaning into what a camera and a microphone can take (eyes, face, hands, body, breath, voice, timing of a reaction, framing), in the person's own DNA; never copy the Writer's words into a direction or a line.
- "Don't play" names a likely misreading: choose signs that cannot be read that way. It never forbids the one sign that shows the person deciding or realising.
- HIDDEN FROM VIEWER: the person knows it and plays from it (subtext, a mask, what they avoid), but no line, display, caption, insert or direction may show or say it to the audience.
- EXIT/ENTRY are what a person knows, wants or holds against someone; objects and places come only from the contract and the ledger, never from the Map.
- The Map does not change a person's Performance DNA: a feeling of one scene is played here, not made a trait.`;

export function mapContractSection({ pm, script, key, scene, nameOf }) {
  const b = pm.scenes.get(key); const nm = pm.map.no_map[key]; const st = pm.stale.find((x) => x.key === key);
  const present = [...new Set([...(scene.listed || []).map((l) => pm.who(l)).filter(Boolean), ...scene.beats.filter((x) => x.kind === 'line' && x.speaker).map((x) => x.speaker)])];
  const carried = carriedExits(pm, script, key, present);
  const carry = carried.length ? `Carried from earlier scenes (the Writer's EXIT; a later scene keeps it unless the page changes it):\n${carried.map((e) => `- ${e.who_labels.join(' ↔ ')} (after ${e.from}): ${e.text}`).join('\n')}\n` : '';
  if (!b) {
    const why = st ? `the Map's block for this scene was written for another version of it ("${st.slug}"), so it is not used: play the page` : nm ? `the Writer needs no map here${nm.reason ? ` (${nm.reason})` : ''}${nm.covered_by && pm.scenes.get(nm.covered_by) ? `; the meaning of this dramatic unit is written in ${nm.covered_by} and is played there` : ''}: play the page` : 'no Map block: play the page';
    return `\n## Writer's Performance Map (${key})\n${why}.\n${carry}${carry ? RULES.split('\n').slice(3, 4).join('\n') + '\n' : ''}`;
  }
  const beats = b.beats.map((x) => `${x.n}. ${x.who ? nameOf(x.who) : x.who_label} ← ${x.trigger}\n   Meaning: ${x.meaning}${x.hidden ? `\n   HIDDEN FROM VIEWER (the person knows; never shown or said): ${x.hidden}` : ''}${x.dont_play ? `\n   Don't play: ${x.dont_play}` : ''}`).join('\n');
  return `
## Writer's Performance Map (${key}; meaning, not expression)
Why this scene has a map: ${b.why.join(', ') || '-'}${b.purpose ? `. Purpose: ${b.purpose}` : ''}
${b.power ? `POWER: ${b.power.text} (the control in this relation moves: "power" in this contract is where each person stands as the scene opens; the move plays as a shift of the person who takes or loses control, at the beat where it happens)\n` : ''}${b.entry ? `ENTRY: ${b.entry}\n` : ''}${carry}Beats:
${beats}
${b.exit.length ? `EXIT (to carry on):\n${b.exit.map((e) => `- ${e.who_labels.join(' ↔ ')}: ${e.text}`).join('\n')}\n` : ''}
Write \`map_intents\` in this contract: one entry per Map beat above, [{map (its number), who (CHAR id), at {beat, quote}}]: the script beat where that person PLAYS this meaning (their reaction, their line, their move; the trigger may come earlier) and verbatim words of that beat. A person heard only (V.O., phone) plays it on their line. If a beat cannot be played in this scene, write {map, who, not_played: why} instead (it is listed for review). Each Map beat once; the code routes each intent to the segment that holds its beat.
${RULES}
`;
}

export function intentsFor(contract, seg) {
  return (contract?.map_intents || []).filter((x) => x.at && x.at.beat >= seg.beats[0] && x.at.beat <= seg.beats[1]);
}

export function mapSegmentSection({ pm, contract, seg, nameOf, kind }) {
  const b = pm.scenes.get(seg.scene); if (!b) return '';
  const here = intentsFor(contract, seg);
  const rows = here.map((x) => { const mb = b.beats.find((y) => y.n === x.map) || {}; return `- Map ${x.map}, ${nameOf(x.who)}, at beat ${x.at.beat} ("${x.at.quote}"): ${mb.meaning || ''}${mb.hidden ? ` [HIDDEN FROM VIEWER: ${mb.hidden}]` : ''}${mb.dont_play ? ` Don't play: ${mb.dont_play}` : ''}`; });
  const power = b.power ? `POWER in this scene: ${b.power.text}.\n` : '';
  if (!rows.length && !power) return '';
  const ask = kind === 'shots'
    ? `Write \`map_intents\` in this shots.json, one entry per intent above: {map, who, shot (1-based, the shot that plays it: at its beat, or the reaction shot right after), sign (the visible or audible sign of that shot that carries it, in the words your shot or acting or voice prints), reads_as (what the audience understands from it, one sentence)${rows.some((r) => r.includes("Don't play")) ? ', avoids (why it cannot read as the Don\'t play)' : ''}}. Each intent in exactly one shot of this segment. The person must be in that shot (cast) or speak in it.`
    : 'Play each intent at its beat in this segment: a shift there when the person changes, a carry when they hold it. From that beat on, the family a person is played in is the reading the audience gets: never a family the Don\'t play names (play the Meaning in another family of their ladder, or calm, with signs that read as it). Where control moves in this segment (POWER), the person who takes or loses it has a shift at that beat.';
  return `\n## Writer's Performance Map in ${seg.segment} (meaning, not expression)\n${power}${rows.join('\n')}${rows.length ? '\n' : ''}${ask}\n${RULES}\n`;
}

export function mapDnaSection() {
  return `
## Writer's Performance Map
The film has a Writer's Performance Map (input/). It says what scenes mean to people. Its words may be quoted as VERIFIED basis for who a person is when they describe the person, not one scene. A feeling of one scene is never written into core, baseline, gestures or forbidden; a ladder may name a feeling family the person reaches in the film (fear, grief ...), because the Map shows they can, not because one scene has it.
`;
}

// ---- checks -----------------------------------------------------------------------------------------------------------
// The contract's anchors: every beat of a used block once, at a beat whose words are quoted verbatim.
export function validateMapIntents(contract, { pm, scene, key }) {
  const E = []; const b = pm.scenes.get(key); const list = contract?.map_intents;
  const at = (i, f) => `contracts/${key}.json map_intents${i === null ? '' : `[${i}]`}${f ? '.' + f : ''}`;
  if (!b) { if (Array.isArray(list) && list.length) E.push(issue('PMAP-INTENT', at(null), `${key} has no Map block in use: remove map_intents`)); return { errors: E }; }
  if (!Array.isArray(list)) { E.push(issue('PMAP-INTENT', at(null), `map_intents: one entry per Writer Map beat (${b.beats.map((x) => x.n).join(', ')}): {map, who, at {beat, quote}} or {map, who, not_played}`)); return { errors: E }; }
  const cast = new Set((contract.characters || []).map((c) => c.id));
  const speakers = new Set(scene.beats.filter((x) => x.kind === 'line').map((x) => x.speaker));
  const seen = new Map();
  list.forEach((x, i) => {
    const mb = b.beats.find((y) => y.n === x?.map);
    if (!mb) { E.push(issue('PMAP-INTENT', at(i, 'map'), `Map beat ${x?.map} does not exist in ${key} (${b.beats.map((y) => y.n).join(', ')})`)); return; }
    if (seen.has(x.map)) E.push(issue('PMAP-INTENT', at(i, 'map'), `Map beat ${x.map} is anchored twice (also [${seen.get(x.map)}]): one beat plays it`));
    seen.set(x.map, i);
    if (!cast.has(x.who) && !speakers.has(x.who)) E.push(issue('PMAP-INTENT', at(i, 'who'), `${x.who} is not a character of this contract or a speaker of the scene`));
    if (mb.who && x.who !== mb.who) E.push(issue('PMAP-INTENT', at(i, 'who'), `Map beat ${x.map} is ${mb.who_label} (${mb.who})`));
    if (x.not_played !== undefined) { if (!String(x.not_played || '').trim() || x.at) E.push(issue('PMAP-INTENT', at(i, 'not_played'), 'not_played: why this meaning cannot be played in this scene (and no at)')); return; }
    const sb = scene.beats.find((y) => y.n === x.at?.beat);
    const words = sb ? low([sb.speakerLabel, sb.parenthetical, sb.text].filter(Boolean).join(' ')) : '';
    if (!sb || !String(x.at?.quote || '').trim() || !words.includes(low(x.at.quote))) E.push(issue('PMAP-INTENT', at(i, 'at'), `at {beat, quote}: a beat of ${key} and verbatim words of it (the beat where ${x.who} plays this meaning)`));
  });
  for (const mb of b.beats) if (!seen.has(mb.n)) E.push(issue('PMAP-INTENT', at(null), `Writer Map beat ${mb.n} (${mb.who_label} ← ${mb.trigger}) has no entry: anchor it, or say why it is not played`));
  return { errors: E };
}

// The shot plan's answer: which shot plays each intent of this segment, by which printed sign; nothing twice, nothing
// at another time, nobody playing who is not there.
export function validateShotIntents(plan, { pm, contract, seg, rhythm, scene }) {
  const E = []; const b = pm.scenes.get(seg.scene); const here = b ? intentsFor(contract, seg) : [];
  const list = plan?.map_intents;
  const at = (i, f) => `segments/${seg.segment}/shots.json map_intents${i === null ? '' : `[${i}]`}${f ? '.' + f : ''}`;
  if (!here.length) { if (Array.isArray(list) && list.length) E.push(issue('PMAP-SHOT', at(null), `no Writer Map intent is anchored in ${seg.segment} (beats ${seg.beats.join('-')}): remove map_intents (an intent is played in the segment of its beat)`)); return { errors: E }; }
  if (!Array.isArray(list)) { E.push(issue('PMAP-SHOT', at(null), `map_intents: one entry per Writer Map intent of this segment (${here.map((x) => `Map ${x.map} ${x.who} at beat ${x.at.beat}`).join('; ')})`)); return { errors: E }; }
  const shots = plan.shots || [];
  const rIdx = new Map((rhythm?.beats || []).map((r) => [r.id, r]));
  const covers = (s, n) => (s.beats || []).some((x) => (rIdx.get(x.id)?.source_beats || []).includes(n));
  const speakerOf = (n) => scene.beats.find((y) => y.n === n)?.speaker;
  const seen = new Set();
  list.forEach((x, i) => {
    const it = here.find((y) => y.map === x?.map);
    if (!it) { const other = (contract.map_intents || []).find((y) => y.map === x?.map); E.push(issue('PMAP-SHOT', at(i, 'map'), other?.at ? `Map ${x?.map} is anchored at beat ${other.at.beat}, outside ${seg.segment} (${seg.beats.join('-')}): it is played in that segment, not here` : `Map ${x?.map} is not an intent of ${seg.segment}`)); return; }
    if (seen.has(x.map)) E.push(issue('PMAP-SHOT', at(i, 'map'), `Map ${x.map} is played twice: one shot carries it`));
    seen.add(x.map);
    const k = Number(x.shot) - 1; const s = shots[k];
    if (!s) { E.push(issue('PMAP-SHOT', at(i, 'shot'), `shot ${x.shot} does not exist`)); return; }
    const cov = shots.map((y, j) => (covers(y, it.at.beat) ? j : -1)).filter((j) => j >= 0);
    if (cov.length && !(cov.includes(k) || k === Math.max(...cov) + 1)) E.push(issue('PMAP-SHOT', at(i, 'shot'), `Map ${x.map} is anchored at beat ${it.at.beat} (shot${cov.length > 1 ? 's' : ''} ${cov.map((j) => j + 1).join(', ')}): play it there or in the reaction shot right after, not in shot ${x.shot}`));
    const inCast = (s.cast || []).some((c) => c.who === it.who);
    const speaks = (s.dialogue || []).some((d) => speakerOf(d.beat) === it.who);
    if (!inCast && !speaks) E.push(issue('PMAP-SHOT', at(i, 'shot'), `${it.who} is not in shot ${x.shot} and does not speak in it: the intent is played by someone who is there`));
    if (!String(x.sign || '').trim()) E.push(issue('PMAP-SHOT', at(i, 'sign'), 'sign: the visible or audible sign of that shot that carries the meaning (as the shot prints it)'));
    if (!String(x.reads_as || '').trim()) E.push(issue('PMAP-SHOT', at(i, 'reads_as'), 'reads_as: what the audience understands from it'));
    const mb = b.beats.find((y) => y.n === x.map);
    if (mb?.dont_play && !String(x.avoids || '').trim()) E.push(issue('PMAP-SHOT', at(i, 'avoids'), `avoids: why the sign cannot read as the Don't play ("${mb.dont_play}")`));
  });
  for (const it of here) if (!seen.has(it.map)) E.push(issue('PMAP-SHOT', at(null), `Map ${it.map} (${it.who}, beat ${it.at.beat}) has no shot`));
  return { errors: E };
}

// The performance against "Don't play" (rhythm.json, before any prompt): from the beat where a person plays a Map
// meaning to their next Map beat, the feeling family the performance gives them is the reading the audience gets
// (its ladder signs). A family the Don't play names is the misreading the Writer ruled out. Families are the DNA's own
// closed list; the words below only say which Don't play words name which family.
const FAMILY_WORDS = { anger: /\b(anger|angry|rage|furious|fury|irritat\w*|hostil\w*)\b/i, fear: /\b(fear\w*|fright\w*|alarm\w*|panic\w*|terror|scared|afraid)\b/i, grief: /\b(grief|griev\w*|tears?|cry\w*|sob\w*|sad\w*|sorrow\w*)\b/i, joy: /\b(joy\w*|triumph\w*|glee|gloat\w*|elat\w*)\b/i, shame: /\b(shame\w*|ashamed|humiliat\w*)\b/i };
const familyNamed = (fam, dont) => new RegExp(`\\b${String(fam).replace(/[^a-z]/gi, '')}`, 'i').test(dont) || Object.entries(FAMILY_WORDS).some(([k, re]) => new RegExp(`^${k}`, 'i').test(fam) && re.test(dont));
export function validateMapFamilies(rhythm, { pm, contract, seg }) {
  const E = []; const b = pm.scenes.get(seg.scene); if (!b) return { errors: E };
  const intents = (contract?.map_intents || []).filter((x) => x.at && x.who);
  for (const m of rhythm?.performance || []) {
    const mine = intents.filter((x) => x.who === m.who).sort((a, c) => a.at.beat - c.at.beat);
    mine.forEach((x, i) => {
      const mb = b.beats.find((y) => y.n === x.map); const dont = String(mb?.dont_play || '').split(/[—–;]| - /)[0];
      if (!dont.trim()) return;
      const lo = Math.max(x.at.beat, seg.beats[0]); const hi = Math.min((mine[i + 1]?.at.beat ?? Infinity) - 1, seg.beats[1]);
      if (lo > hi) return;
      const sh = m.shifts || []; const before = sh.filter((s) => s.beat <= lo).pop();
      const states = [before ? { family: before.family, state: before.to_state, f: `shifts[${sh.indexOf(before)}]` } : { family: m.carry_in?.family, state: m.carry_in?.state, f: 'carry_in' },
        ...sh.filter((s) => s.beat > lo && s.beat <= hi).map((s) => ({ family: s.family, state: s.to_state, f: `shifts[${sh.indexOf(s)}]` }))];
      for (const st of states) if (st.family && st.family !== 'calm' && familyNamed(st.family, dont)) E.push(issue('PMAP-PLAY', `segments/${seg.segment}/rhythm.json performance ${m.who} ${st.f}`, `Map ${x.map} (${m.who}, played from beat ${x.at.beat}): Don't play "${mb.dont_play}", and the performance plays ${st.family} here ("${st.state}"), the reading the Writer ruled out. Play the Meaning ("${mb.meaning}") in a family the Don't play does not name, or calm, with visible signs that read as that meaning.`));
    });
  }
  return { errors: E };
}

// The compiled text of one shot ("[a-bs] Shot k ..." up to the next shot).
export function shotParagraphs(text) {
  const out = []; let cur = null;
  for (const line of String(text || '').split(/\r?\n/)) {
    const m = line.match(/^\[\d+(?:\.\d+)?-\d+(?:\.\d+)?s\] Shot (\d+)\b/);
    if (m) { cur = { k: Number(m[1]), text: line }; out.push(cur); continue; }
    if (cur) { if (/^(Audio|Throughout|End|Opening state)\b/.test(line.trim())) { cur = null; continue; } cur.text += `\n${line}`; }
  }
  return out;
}
const sentencesOf = (t) => String(t || '').split(/(?<=[.!?}])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
// Feeling words a Don't play names; the check is a SUPPORT layer only (a NOTE), never proof that the acting is right.
const FEEL = /\b(panic\w*|fright\w*|fear\w*|scared|afraid|tears?|cry\w*|sob\w*|shock\w*|stunned|anger|angry|rage|furious|alarm\w*|triumph\w*|gloat\w*|smug\w*|smirk\w*|surpris\w*|confus\w*|daze\w*|hesitat\w*|wonder|joy\w*|relie\w*|suspic\w*|defensive|grie\w*|heartbr\w*|cold\w*|warm\w*|outrage\w*|collapse\w*|embrac\w*|affection\w*|nervous\w*|plead\w*|beg\w*|shout\w*|yell\w*|scream\w*|sympath\w*|broken|wounded|hurt|bitter\w*|resent\w*|pity|pitying|threat\w*|menac\w*|flirt\w*|seduct\w*)\b/gi;

// QC of one compiled segment against its intents (object_state films; items in the perfcheck shape).
export function checkMapSegment(p, { pm, contract, scene, nameOf }) {
  const items = []; const seg = p.seg; const b = pm.scenes.get(seg.scene);
  if (!b) return items;
  const add = (rule, tag, reason, evidence, level) => items.push({ id: `${rule}-${seg.segment}-${tag}`, rule, scene: seg.scene, segments: [seg.segment], reason, evidence, level, fingerprint: sha256(`${rule}|${seg.segment}|${tag}|${reason}`).slice(0, 16) });
  const paras = shotParagraphs(p.text);
  const list = p.plan?.map_intents || [];
  for (const x of list) {
    const mb = b.beats.find((y) => y.n === x.map); if (!mb) continue;
    const para = paras.find((q) => q.k === Number(x.shot))?.text || '';
    // Grounding: the sign the plan names must be printed in that shot (most of its content words).
    const want = [...new Set(content(x.sign).map(stem))]; const have = new Set(content(para).map(stem));
    const got = want.filter((w) => have.has(w));
    if (!want.length || got.length / want.length < 0.6) add('MAP_SIGN_NOT_PRINTED', `M${x.map}`, `Map ${x.map} (${nameOf(x.who)}): the sign "${x.sign}" is not what shot ${x.shot} prints (${got.length}/${want.length} of its words): the audience cannot read the intent from it. Make shot ${x.shot} print the sign, or name the sign it prints.`, [`shot ${x.shot}: ${para.slice(0, 300)}`], 'BLOCK');
    // Don't play (support layer): feeling words of the Don't play in the person's sentences of that shot.
    if (mb.dont_play) {
      const bad = [...new Set((mb.dont_play.split(/[—–;]| - /)[0].match(FEEL) || []).map((w) => w.toLowerCase()))];
      const call = callName(nameOf(x.who), x.who).toLowerCase();
      const mine = sentencesOf(para).filter((s) => new RegExp(`\\b${call}\\b`, 'i').test(s));
      const hit = bad.filter((w) => mine.some((s) => new RegExp(`\\b${w.slice(0, Math.max(4, w.length - 4))}`, 'i').test(s)));
      if (hit.length) add('MAP_DONT_PLAY', `M${x.map}`, `Map ${x.map} (${nameOf(x.who)}): Don't play "${mb.dont_play}", and shot ${x.shot} directs ${hit.join(', ')}. Words only: read the shot against the Meaning.`, mine.filter((s) => hit.some((w) => new RegExp(`\\b${w.slice(0, Math.max(4, w.length - 4))}`, 'i').test(s))).slice(0, 3), 'NOTE');
    }
  }
  // HIDDEN FROM VIEWER: the hidden truth's own words (not on the page of this scene, not a name) in one sentence.
  const page = new Set(content(scene.beats.map((y) => [y.speakerLabel, y.parenthetical, y.text].join(' ')).join(' ')).map(stem));
  const names = new Set((contract.characters || []).flatMap((c) => content(nameOf(c.id)).map(stem)));
  for (const mb of b.beats.filter((y) => y.hidden)) {
    const secret = [...new Set(content(mb.hidden).map(stem))].filter((w) => !page.has(w) && !names.has(w));
    if (secret.length < 2) continue;
    const need = Math.min(3, secret.length);
    for (const s of sentencesOf(p.text)) {
      const found = secret.filter((w) => content(s).map(stem).includes(w));
      if (found.length >= 2) { add('MAP_HIDDEN_LEAK', `M${mb.n}-${sha256(s).slice(0, 6)}`, `Map ${mb.n}: HIDDEN FROM VIEWER "${mb.hidden}" — this prompt sentence carries its words (${found.join(', ')}): the audience could be shown what they must not know yet. Keep it in the person's subtext, not in the prompt.`, [s.slice(0, 300)], found.length >= need ? 'BLOCK' : 'NOTE'); }
    }
  }
  return items;
}

// Scene-level checks once every segment of the scene is compiled: POWER, intents not played, EXIT naming objects.
export function checkMapScene({ pm, key, contract, plans, spec, nameOf }) {
  const items = []; const b = pm.scenes.get(key); if (!b || !plans.length) return items;
  const last = plans[plans.length - 1].seg.segment;
  const add = (rule, tag, reason, evidence, level = 'NOTE') => items.push({ id: `${rule}-${key}-${tag}`, rule, scene: key, segments: [last], reason, evidence, level, fingerprint: sha256(`${rule}|${key}|${tag}|${reason}`).slice(0, 16) });
  if (b.power?.from && b.power?.to && b.power.from !== b.power.to) {
    const pw = (w, pick) => { const xs = plans.map((q) => (q.rhythm?.performance || []).find((m) => m.who === w)?.power).filter(Boolean); return pick === 'first' ? xs[0] : xs[xs.length - 1]; };
    const toEnd = pw(b.power.to, 'last'); const fromStart = pw(b.power.from, 'first'); const fromEnd = pw(b.power.from, 'last');
    // Power is one scene-level value (contract, object_state films): the move is played as a shift of a person in the relation.
    const shifted = plans.some((q) => (q.rhythm?.performance || []).some((m) => [b.power.from, b.power.to].includes(m.who) && (m.shifts || []).length));
    const moved = shifted || (toEnd && toEnd !== 'below' && (fromStart !== fromEnd || pw(b.power.to, 'first') !== toEnd));
    if (!moved) add('MAP_POWER', 'power', `POWER "${b.power.text}": control never moves from ${nameOf(b.power.from)} to ${nameOf(b.power.to)} — neither has a shift in this scene and the power fields do not change (start ${nameOf(b.power.from)} ${fromStart || '-'}, end ${nameOf(b.power.to)} ${toEnd || '-'}).`, plans.map((q) => `${q.seg.segment}: ${(q.rhythm?.performance || []).filter((m) => [b.power.from, b.power.to].includes(m.who)).map((m) => `${m.who} ${m.power}`).join(', ')}`));
  }
  for (const x of (contract.map_intents || []).filter((y) => y.not_played)) add('MAP_NOT_PLAYED', `M${x.map}`, `Map ${x.map} (${nameOf(x.who)}) is not played in ${key}: ${x.not_played}`, []);
  const objWords = new Set((contract.props || []).flatMap((pr) => content(String(pr.id).replace(/^PROP-/, '').replace(/-/g, ' '))).map(stem));
  for (const [i, e] of b.exit.entries()) { const o = content(e.text).map(stem).filter((w) => objWords.has(w)); if (o.length) add('MAP_EXIT_OBJECT', `X${i + 1}`, `EXIT "${e.who_labels.join(' ↔ ')}: ${e.text}" names objects (${[...new Set(o)].join(', ')}): objects follow the contract and the ledger; this line is read for what the person knows.`, []); }
  return items;
}

export function perfmapQcMarkdown({ film, pm, rows }) {
  const L = [`# WRITER'S PERFORMANCE MAP — ${film.title || film.slug}`, '', `Map: ${pm.file} (sha256 ${pm.sha256.slice(0, 12)}…)${pm.map.script_sha256 ? `, written for script ${pm.map.script_sha256.slice(0, 12)}…` : ', no script sha256 in its header'}. The Writer decides meaning; the pipeline decides expression. BLOCK goes back to the shot plan (bounded repair); NOTE is for review: word matches support a reading, they never prove one.`, ''];
  if (pm.stale.length) { L.push('## Blocks not used (written for another version of the scene)', ''); for (const s of pm.stale) L.push(`- ${s.key}: Map "${s.slug}" / script "${s.heading}"`); L.push(''); }
  for (const r of rows) {
    L.push(`## ${r.key}${r.status ? ` — ${r.status}` : ''}`);
    for (const x of r.intents) L.push(`- Map ${x.map} ${x.who}: ${x.meaning}${x.dont_play ? ` | Don't play: ${x.dont_play}` : ''}${x.hidden ? ` | HIDDEN: ${x.hidden}` : ''}`, `  - ${x.where}`, ...(x.reads_as ? [`  - sign: ${x.sign} → reads as: ${x.reads_as}${x.avoids ? ` (avoids: ${x.avoids})` : ''}`] : []), ...(x.printed ? [`  - printed: ${x.printed}`] : []));
    for (const it of r.items) L.push(`- **${it.level}** ${it.id}: ${it.reason}`, ...it.evidence.map((e) => `  - ${e}`));
    L.push('');
  }
  return L.join('\n');
}
