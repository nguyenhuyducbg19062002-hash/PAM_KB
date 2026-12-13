// G0 semantic QC, REPORT ONLY (Owner, 2026-12-01: "CHỈ PHÊ DUYỆT G0 CÓ ĐIỀU KIỆN"; C3_SCHEMA_FIX_PLAN.md §5 G0).
// It reads what a run already left on disk (film.json, script.json, spec, contracts, segments/*/{segment,shots,rhythm,
// prompt.ir.json,prompt.txt}, state.json), rebuilds the world ledger in memory with the pipeline's own fold, and checks
// the FINAL prompt text and IR against that ledger. It never writes into a film, never compiles, never changes a gate;
// `cli.mjs run` does not call it. Nothing here knows a film: every name, noun and place comes from the film's data.
//
// Statuses: FAIL = the data shows a contradiction; REVIEW = a reader must look (secondary word checks, or a gap the
// schema cannot settle yet); NOT_CHECKED = the check could not run (says why); NOT_APPLICABLE = the film or segment has
// no Continuity V1.1 IR. Word checks (names, object nouns, hand words) are a SECONDARY layer and only ever say REVIEW
// without exception: they read words, not data.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { join, exists, readJSON, readText, sha256, listDir, writeJSON, writeText } from './util.mjs';
import { validateContractV2, buildWorld, sliceSegment, expectedShotStates } from './contract.mjs';
import { checkIR } from './compile.mjs';
import { referenceSources, findReference, specIds } from './references.mjs';
import { objectStateOn } from './objstate.mjs';

// Mirrors compile.mjs LOCATIVE (line 255); tests/semantic.mjs fails if the two ever differ.
export const LOCATIVE = /^(on|onto|at|by|beside|near|in|inside|against|under|behind|before|outside|atop|over|above|below|across|along|between|next to|in front of)\b/i;
// Closed, film-independent vocabulary for the secondary "held in a hand" reading of free text.
const HAND = new Set(['hand', 'hands', 'fingers', 'fingertips', 'palm', 'palms', 'fist', 'grip']);
const POSS = new Set(['his', 'her', 'their', 'its', 'my', 'your']);
const HOLD = new Set(['holds', 'holding', 'held', 'clutches', 'clutching', 'grips', 'gripping', 'carries', 'carrying']);
const TIME = new Set(['beat', 'moment', 'second', 'seconds', 'while', 'breath', 'pause']);
const STOP = new Set(['in', 'on', 'at', 'to', 'and', 'then', 'with', 'by', 'under', 'over', 'as', 'while', 'of', 'from', 'into', 'onto', 'toward', 'towards', 'off', 'up', 'high', 'out', 'close', 'there', 'too', 'here']);
const ADV = new Set(['still', 'now', 'already', 'tight', 'tightly', 'firmly', 'loosely', 'safely', 'once', 'again', 'over', 'out', 'up', 'down', 'back']);
const BODY = new Set(['head', 'face', 'hair', 'breath', 'arm', 'arms', 'knee', 'knees', 'chin', 'jaw', 'mouth', 'eye', 'eyes', 'side', 'back', 'shoulder', 'shoulders', 'lip', 'lips', 'brow', 'thumb', 'wrist', 'wrists', 'finger', 'gaze', 'voice', 'glance', 'body', 'weight', 'hand', 'chest']);
const PRON = new Set(['it', 'them', 'him', 'one', 'this', 'that', 'nothing', 'something', 'everything', 'both', 'each', 'other', 'all']);
const FREE_KINDS =['action', 'acting', 'end', 'display', 'throughout', 'summary', 'camera'];
const SHOT_TEXT_KINDS = ['action', 'acting', 'end', 'display', 'camera', 'posture', 'now', 'in_frame', 'facing'];

const words = (s) => String(s || '').toLowerCase().match(/[a-z0-9]+(?:'[a-z]+)?/g) || [];
const idWords = (id) => String(id).replace(/^[A-Z]+-/, '').toLowerCase().split('-').filter(Boolean);
const nounOf = (pid) => idWords(pid).slice(-1)[0];
const noSpeech = (s) => String(s || '').replace(/\{[^}]*\}/g, ' ').replace(/"[^"]*"/g, ' ');
const clauses = (s) => noSpeech(s).split(/[.;\n]+/).map((x) => x.trim()).filter(Boolean);
const ord = (at) => { if (at === 'start') return 0; const [k, n] = String(at).split(':'); const i = Number(n) || 0; return k === 'before' ? 3 * i - 2 : k === 'shot' ? 3 * i - 1 : 3 * i; };
const overlaps = (a, b, c, d) => a <= d && c <= b;
// An object noun counts only as a noun phrase ("the phone", "her phone", "Ann's phone", "the old phone"), never as a
// verb ("to watch"): a determiner or possessive within the three words before it.
const DET = new Set(['the', 'a', 'an', 'his', 'her', 'their', 'its', 'this', 'that']);
const nounAt = (w, i) => w[i - 1] !== 'to' && w.slice(Math.max(0, i - 3), i).some((y) => DET.has(y) || /'s$/.test(y));
const usesNoun = (w, n) => w.some((y, i) => (y === n || y === `${n}'s`) && nounAt(w, i));
// "<noun> … in <his|her|…> (up to two words) <hand word>" within six words after the noun.
const inAHand = (w, i) => { const a = w.slice(i + 1, i + 7); const j = a.indexOf('in'); return j >= 0 && POSS.has(a[j + 1]) && a.slice(j + 2, j + 5).some((y) => HAND.has(y)); };
const holdsInClause = (cl, n) => { const w = words(cl); return w.some((y, i) => (y === n || y === `${n}'s`) && nounAt(w, i) && (inAHand(w, i) || w.slice(Math.max(0, i - 4), i).some((z) => HOLD.has(z)))); };

// ---- one segment ---------------------------------------------------------------------------------------------------
// ctx: { id, scene, beats, plan, ir, text, slice, expected, contract, spec, rhythm, heading, postures }
export function sentencesOf(ir, keyRe) { return (ir?.sections || []).filter((s) => keyRe.test(s.key)).flatMap((s) => (s.sentences || []).map((x) => ({ ...x, section: s.key }))); }
export function shotSentences(ir, k, kinds = SHOT_TEXT_KINDS) { return sentencesOf(ir, new RegExp(`^shot${k + 1}$`)).filter((x) => kinds.includes(x.kind)); }

export function checkSegmentSem(ctx) {
  const F = []; const add = (code, status, msg, evidence = [], extra = {}) => F.push({ code, status, segment: ctx.id, msg, evidence, ...extra });
  const shots = ctx.plan?.shots || [];
  const nShots = shots.length;
  const props = Object.keys({ ...(ctx.slice?.start?.props || {}), ...(ctx.slice?.end?.props || {}) });
  const twins = (pid) => props.filter((o) => o !== pid && nounOf(o) === nounOf(pid));
  const specChars = ctx.spec?.characters || [];
  const nameOf = (w) => specChars.find((c) => c.id === w)?.name || idWords(w).join(' ');

  // S-ANCHOR: a place the prompt prints must read as a place ("at the door"), never a posture ("standing at ...").
  const loc = (ctx.spec?.locations || []).find((l) => l.id === ctx.contract?.location?.id);
  const badAnchor = new Map();
  for (const a of loc?.anchors || []) {
    if (!a?.desc) continue;
    const w = words(a.desc); const part = w.find((x) => ctx.postures.has(x));
    if (!LOCATIVE.test(a.desc.trim()) || part) badAnchor.set(a.id, { desc: a.desc, why: !LOCATIVE.test(a.desc.trim()) ? 'does not start with a place word' : `holds the posture word "${part}"` });
  }
  const usedBad = new Map();
  for (const s of ctx.ir?.sections || []) for (const x of s.sentences || []) for (const a of x.asserts || []) if (a.attr === 'anchor' && badAnchor.has(a.value)) usedBad.set(a.value, [...(usedBad.get(a.value) || []), `${s.key}: ${String(x.text).slice(0, 140)}`]);
  for (const [id, ev] of usedBad) add('ANCHOR_DESC', 'FAIL', `anchor ${id} desc "${badAnchor.get(id).desc}" ${badAnchor.get(id).why}; the compiler prints it as a place`, ev.slice(0, 3), { anchor: id });

  // S-REPEAT: a run of 6+ words said twice inside one clause of the final prompt (data joined twice).
  for (const cl of String(ctx.text || '').replace(/\{[^}]*\}/g, ' ').split(/[.;\n]+/)) {
    const w = words(cl); if (w.length < 12) continue;
    const seen = new Map(); let hit = null;
    for (let i = 0; i + 6 <= w.length && !hit; i++) { const g = w.slice(i, i + 6).join(' '); if (seen.has(g) && i - seen.get(g) >= 6) hit = g; else if (!seen.has(g)) seen.set(g, i); }
    // Owner (G1 point 4): a repetition is redundancy (REVIEW); a broken composition is a FAIL (COMPOSITION_BROKEN below).
    if (hit) add('REPEATED_PHRASE', 'REVIEW', `"${hit} …" is said twice in one clause (redundant)`, [cl.trim().slice(0, 220)]);
  }
  // S-COMPOSITION: a place word followed straight by a posture word ("stands at standing at …") is a broken sentence.
  {
    const parts = [...(ctx.postures || [])].filter((x) => /ing$/.test(x));
    const re = parts.length ? new RegExp(`\\b(on|onto|at|by|beside|near|in|inside|against|under|behind|before|outside|atop|over|above|below|across|along|between)\\s+(${parts.join('|')})\\b`, 'i') : null;
    for (const cl of String(ctx.text || '').replace(/\{[^}]*\}/g, ' ').split(/[.;\n]+/)) { const m = re && re.exec(cl); if (m) add('COMPOSITION_BROKEN', 'FAIL', `"${m[0]}": a place word runs into a posture word (a broken sentence)`, [cl.trim().slice(0, 220)]); }
  }

  // S-NAME (secondary): a person of the spec who is the SUBJECT of a clause in a shot (the clause opens with the name:
  // "Name walks…", "…, Name heads away", "Name:" in acting) must be someone that shot shows (cast not offscreen, or
  // visible_entities). A name inside a clause ("looks at Name", "a photo of Name", "Name's phone") is a mention, not a
  // presence. A person a display of these beats depicts is its content, not a person in the room.
  const names = specChars.filter((c) => c.name).map((c) => ({ id: c.id, forms: [...new Set([c.name, c.name.split(/\s+/)[0]].filter((f) => f.length >= 3 && !/['’]/.test(f)))] }));
  const given = new Map(); for (const n of names) for (const f of n.forms) given.set(f, (given.get(f) || 0) + 1);
  const sceneChars = new Set((ctx.contract?.characters || []).map((c) => c.id));
  const depicted = new Set((ctx.contract?.displays || []).filter((d) => overlaps(d.beat, d.until_beat ?? d.beat, ctx.beats[0], ctx.beats[1])).flatMap((d) => d.depicts || []));
  const seenName = new Set();
  for (let k = 0; k < nShots; k++) {
    const s = shots[k];
    const shown = new Set([...(s.cast || []).filter((c) => c.read !== 'offscreen').map((c) => c.who), ...(s.visible_entities || []).filter((v) => v.read !== 'offscreen').map((v) => v.who)]);
    for (const x of shotSentences(ctx.ir, k, ['action', 'acting', 'end', 'display', 'posture'])) {
      const heads = noSpeech(x.text).split(/[,;.]/).map((c) => c.trim()).filter(Boolean);
      for (const n of names) {
        if (shown.has(n.id) || depicted.has(n.id) || seenName.has(`${k}|${n.id}`)) continue;
        const esc = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const poss = new RegExp(`^(?:${n.forms.map(esc).join('|')})['’]s\\b`);
        // A head that is only the name (an item of a list: "…: Ann, Ben, Cal") or that says the person is off screen
        // (the compiler's own words for a voice) is not a presence claim.
        const f = n.forms.filter((v) => given.get(v) === 1).find((v) => heads.some((h) => !poss.test(h) && new RegExp(`^${esc(v)}\\b(?!['’]s)`).test(h) && !n.forms.includes(h.replace(/[:.]$/, '')) && !/\boff[- ]?screen\b/i.test(h)));
        if (!f) continue;
        seenName.add(`${k}|${n.id}`);
        const inScene = sceneChars.has(n.id);
        add('NAMED_WITHOUT_REFERENCE', 'REVIEW', inScene ? `shot ${k + 1}: ${nameOf(n.id)} ("${f}") acts in the words, but the shot does not show them (cast offscreen or not listed)` : `shot ${k + 1}: ${nameOf(n.id)} ("${f}") acts in the words but is not a character of ${ctx.scene}: no binding, no reference image, no recorded decision (a distant figure needs one: plan G1 "seen: distant")`, [`shot ${k + 1} ${x.kind}: ${x.text.slice(0, 200)}`], { who: n.id, shot: k + 1, in_scene: inScene });
      }
    }
  }

  // S-DISPLAY: a display still on from before this segment ([beat, until_beat] overlaps it) that no shot places.
  for (const d of ctx.contract?.displays || []) {
    const a = d.beat; const b = d.until_beat ?? d.beat;
    if (d.caption === true || !overlaps(a, b, ctx.beats[0], ctx.beats[1]) || a >= ctx.beats[0]) continue;
    if (!shots.some((s) => (s.display || []).some((x) => x.id === d.id))) add('DISPLAY_CARRIED_UNPLACED', 'REVIEW', `display ${d.id} (${d.surface}) is on from beat ${a} to ${b}, into this segment (beats ${ctx.beats[0]}-${ctx.beats[1]}), and no shot here places it (face or back)`, [`display ${d.id} beats ${a}-${b}: "${String(d.quote || '').slice(0, 140)}"`], { display: d.id });
  }

  // S-EVIDENCE: Story Clarity evidence that is a display must be seen face-on in this segment.
  if (!Array.isArray(ctx.rhythm?.clarity)) add('EVIDENCE_VISIBLE', 'NOT_APPLICABLE', 'no Story Clarity Map in this segment (rhythm.json "clarity")');
  else for (const e of ctx.rhythm.clarity) {
    const see = words(e.evidence?.see).filter((w) => w.length >= 3); if (!see.length) continue;
    const ds = (ctx.contract?.displays || []).filter((d) => overlaps(d.beat, d.until_beat ?? d.beat, ctx.beats[0], ctx.beats[1]) && see.some((w) => words(`${d.id} ${d.surface}`).includes(w)));
    if (!ds.length) { add('EVIDENCE_VISIBLE', 'NOT_CHECKED', `turn ${e.turn}: evidence "${e.evidence.see}" names no display of these beats (G2 adds evidence.ref)`); continue; }
    for (const d of ds) {
      const sides = shots.flatMap((s, k) => (s.display || []).filter((x) => x.id === d.id).map((x) => ({ k, side: x.side })));
      if (!sides.length) add('EVIDENCE_VISIBLE', 'REVIEW', `turn ${e.turn}: evidence "${e.evidence.see}" is display ${d.id}, which no shot of this segment places`, [`display ${d.id}: ${d.surface}`]);
      else if (!sides.some((x) => x.side === 'face')) add('EVIDENCE_VISIBLE', 'FAIL', `turn ${e.turn}: the evidence "${e.evidence.see}" (display ${d.id}) is shown only from its ${[...new Set(sides.map((x) => x.side))].join('/')} side (shot ${sides.map((x) => x.k + 1).join(', ')}): the audience never sees what causes the reaction`, sides.map((x) => `shot ${x.k + 1}: ${shots[x.k].framing}`));
    }
    add('EVIDENCE_FOCUS', 'NOT_CHECKED', `turn ${e.turn}: focus (sharp / soft) is not data yet (G2 display[].focus)`);
  }

  // S-HELD: an object a present person holds at the start, that this segment uses or names, must be in the Opening.
  const openAsserts = sentencesOf(ctx.ir, /^(opening|bindings)$/).flatMap((x) => x.asserts || []);
  const allShotText = shots.map((_, k) => shotSentences(ctx.ir, k, ['action', 'acting', 'end', 'display']).map((x) => noSpeech(x.text)).join(' ')).join(' ');
  const textWords = words(allShotText);
  for (const [pid, st] of Object.entries(ctx.slice?.start?.props || {})) {
    const p = ctx.slice?.start?.people?.[st.holder];
    if (!p || p.presence !== 'present' || st.state === 'worn') continue;
    if (openAsserts.some((a) => a.who === pid && a.attr === 'holder')) continue;
    const listed = shots.some((s) => (s.props || []).some((x) => x.id === pid));
    // With several objects of one noun, a mention owned by another of them ("Bo's phone") is not this object.
    const tw = twins(pid);
    const otherOwner = new Set(tw.flatMap((o) => idWords(o).slice(0, -1)));
    const n0 = nounOf(pid);
    const named = textWords.some((y, i) => (y === n0 || y === `${n0}'s`) && nounAt(textWords, i) && !textWords.slice(Math.max(0, i - 3), i).some((z) => otherOwner.has(z.replace(/'s$/, ''))));
    if (!listed && !named) continue;
    add('HELD_NOT_STATED', 'REVIEW', `${nameOf(st.holder)} holds ${pid} at the start of this segment and ${listed ? 'a shot lists it' : `the shots' words name a "${nounOf(pid)}"`}, but the Opening does not say who has it${tw.length ? `; ${tw.length + 1} objects share that noun (${[pid, ...tw].join(', ')}), so the text does not say whose` : ''}. Hand or pocket is not data yet (G1 carry).`, [`ledger start: ${pid} holder ${st.holder}`], { prop: pid });
  }

  // S-HOLD-TEXT (secondary): the words put an object in a hand while the ledger has it on the ground at that shot.
  for (let k = 0; k < nShots; k++) {
    const x = ctx.expected?.shots?.[k]; if (!x) continue;
    for (const sent of shotSentences(ctx.ir, k, ['action', 'acting', 'end', 'display'])) for (const cl of clauses(sent.text)) {
      const w = words(cl);
      for (const pid of props) {
        const b = x.before?.props?.[pid]; const a = x.after?.props?.[pid];
        if (!b || !a || b.holder !== 'ground' || a.holder !== 'ground') continue;
        const n = nounOf(pid); const tw = twins(pid);
        for (let i = 0; i < w.length; i++) {
          if ((w[i] !== n && w[i] !== `${n}'s`) || !nounAt(w, i)) continue;
          if (tw.length && !idWords(pid).slice(0, -1).some((o) => w.slice(Math.max(0, i - 3), i).some((y) => y.startsWith(o)))) continue;
          const inHand = inAHand(w, i); const held = w.slice(Math.max(0, i - 4), i).some((y) => HOLD.has(y));
          if (inHand || held) { add('FREE_TEXT_VS_LEDGER', 'REVIEW', `shot ${k + 1} (${sent.kind}) puts the ${n} in a hand ("${cl.slice(0, 120)}"); the ledger has ${pid} on the ground before and after this shot`, [`shot ${k + 1}: ${cl.slice(0, 200)}`, `ledger: ${pid} ground${b.at ? ` at ${b.at}` : ''}`], { prop: pid, shot: k + 1 }); break; }
        }
      }
    }
  }

  // S-UNREGISTERED (secondary): the words put a thing in a hand ("<thing> in her hands", "holds <a thing>", "picks up
  // <the thing>") that no registered object is: the ledger cannot carry it across a cut (plan G1 `handling`). Body
  // parts, pronouns and words of registered objects are not reported.
  const known = new Set([...props, ...(ctx.contract?.props || []).map((x) => x.id)].flatMap((id) => idWords(id)));
  const nameTokens = new Set(specChars.flatMap((c) => words(c.name)));
  const seenThing = new Set();
  for (let k = 0; k < nShots; k++) for (const sent of shotSentences(ctx.ir, k, ['action', 'acting', 'end', 'display'])) for (const cl of clauses(sent.text)) {
    const w = words(cl); const found = [];
    w.forEach((y, j) => {
      // "<thing> in her (gloved) hands" / "<thing> in hand": the word before "in" (adverbs skipped), never a verb form.
      if (y === 'in' && ((POSS.has(w[j + 1]) && w.slice(j + 2, j + 5).some((z) => HAND.has(z))) || HAND.has(w[j + 1]))) {
        let c = j - 1; while (c >= 0 && ADV.has(w[c])) c--;
        if (c >= 0 && !/(ing|ed)$/.test(w[c]) && !(/[^s]s$/.test(w[c]) && !DET.has(w[c - 1]) && !POSS.has(w[c - 1]))) found.push(w[c]);
      }
      // "holds/carries <det> <thing>", "picks up <det> <thing>", "takes <det> <thing> from …": a noun phrase of at most
      // three words opened by a determiner; acting time words ("holds a beat") are not things.
      const pick = y === 'picks' && w[j + 1] === 'up'; const take = y === 'takes' && w.slice(j + 1, j + 6).includes('from');
      if (HOLD.has(y) || pick || take) {
        let a = j + 1; if (w[a] === 'up' || w[a] === 'out') a++;
        if (!(DET.has(w[a]) || POSS.has(w[a]))) return;
        const ph = [w[a]]; for (let q = a + 1; q < Math.min(w.length, a + 4) && !STOP.has(w[q]) && !DET.has(w[q]); q++) ph.push(w[q]);
        const c = ph[ph.length - 1]; if (c && !TIME.has(c)) found.push(c);
      }
    });
    for (const c of found) {
      const base = c.replace(/'s$/, '');
      if (!base || known.has(base) || known.has(base.replace(/s$/, '')) || BODY.has(base) || DET.has(base) || POSS.has(base) || PRON.has(base) || HAND.has(base) || nameTokens.has(base) || /ly$/.test(base) || seenThing.has(base)) continue;
      seenThing.add(base);
      add('UNREGISTERED_HELD', 'REVIEW', `shot ${k + 1} (${sent.kind}) has a "${base}" in someone's hands, and no registered object of the ledger or contract is a ${base}: its state cannot be carried or checked across cuts`, [`shot ${k + 1}: ${cl.slice(0, 200)}`], { thing: base, shot: k + 1 });
    }
  }

  // S-MONTAGE: a montage heading with one location: the contract cannot say where each shot is.
  if (/\b(MONTAGE|VARIOUS LOCATIONS)\b/i.test(ctx.heading || '') && ctx.contract?.location && !Array.isArray(ctx.contract?.places)) {
    add('MONTAGE_ONE_PLACE', 'REVIEW', `the heading is a montage ("${ctx.heading}") but the contract has one location (${ctx.contract.location.id}): one Opening state serves every place (G1 places[])`, [`heading: ${ctx.heading}`]);
    shots.forEach((s, k) => { if ((s.display || []).some((d) => d.side === 'face') && !(s.cast || []).some((c) => c.read !== 'offscreen')) add('MONTAGE_ONE_PLACE', 'REVIEW', `shot ${k + 1} shows a display face with nobody readable: whose screen, and where, is not said`, [`shot ${k + 1}: ${s.framing}`]); });
  }

  // Coverage: how much of the prompt is free text that no ledger check reads (Owner, point 4: never claim it is).
  const all = (ctx.ir?.sections || []).flatMap((s) => s.sentences || []);
  const withA = all.filter((x) => (x.asserts || []).length);
  const free = all.filter((x) => FREE_KINDS.includes(x.kind));
  const coverage = { sentences: all.length, with_asserts: withA.length, free_text: free.length, free_chars: free.reduce((t, x) => t + String(x.text).length, 0), chars: all.reduce((t, x) => t + String(x.text).length, 0) };
  return { findings: F, coverage };
}

// ---- the cut between two compiled segments (Owner point 1: snapshots first, then the text) ------------------------------
export function checkBoundarySem(q, p, { continuous, move = false }) {
  const F = []; const add = (code, status, msg, evidence = [], extra = {}) => F.push({ code, status, segment: p.id, cut: `${q.id}>${p.id}`, msg, evidence, ...extra });
  const A = q.slice?.end; const Z = p.slice?.start;
  if (!A || !Z) { add('BOUNDARY_SNAPSHOT', 'NOT_CHECKED', 'a ledger snapshot is missing at this cut'); return F; }
  // A continuous_move cut (same moment, another place; README S1): positions reset, so only what people carry is
  // compared (an object's holder and state), never presence, place or posture (2026-12-02: 37 false alarms in the-dropped-pen).
  if (continuous && move) {
    for (const pid of new Set([...Object.keys(A.props || {}), ...Object.keys(Z.props || {})])) {
      const a = A.props?.[pid]; const z = Z.props?.[pid]; if (!a || !z || !(String(a.holder || '').startsWith('CHAR-') || String(z.holder || '').startsWith('CHAR-'))) continue;
      for (const k of ['holder', 'state']) if ((a[k] ?? null) !== (z[k] ?? null)) add('BOUNDARY_SNAPSHOT', 'FAIL', `${pid} ${k}: ${a[k]} at the end of ${q.id}, ${z[k]} at the start of ${p.id}, in the same moment (carried across a change of place)`);
    }
    if (!F.length) add('BOUNDARY_SNAPSHOT', 'PASS', `same moment, another place: what people carry is unchanged from ${q.id} to ${p.id}; positions reset`);
  // (1) the two structured snapshots at the same moment, every entity both sides know (not only what a prompt prints).
  } else if (continuous) {
    for (const w of new Set([...Object.keys(A.people || {}), ...Object.keys(Z.people || {})])) {
      const a = A.people?.[w]; const z = Z.people?.[w]; if (!a || !z) continue;
      for (const k of ['presence', 'anchor', 'posture']) if ((a[k] ?? null) !== (z[k] ?? null)) add('BOUNDARY_SNAPSHOT', 'FAIL', `${w} ${k}: ${a[k]} at the end of ${q.id}, ${z[k]} at the start of ${p.id}, in the same moment`);
    }
    for (const pid of new Set([...Object.keys(A.props || {}), ...Object.keys(Z.props || {})])) {
      const a = A.props?.[pid]; const z = Z.props?.[pid]; if (!a || !z) continue;
      for (const k of ['holder', 'at', 'state']) if ((a[k] ?? null) !== (z[k] ?? null)) add('BOUNDARY_SNAPSHOT', 'FAIL', `${pid} ${k}: ${a[k]} at the end of ${q.id}, ${z[k]} at the start of ${p.id}, in the same moment`);
    }
    if (!F.length) add('BOUNDARY_SNAPSHOT', 'PASS', `ledger end of ${q.id} = ledger start of ${p.id} (people: presence, place, posture; objects: holder, place, state)`);
  } else add('BOUNDARY_SNAPSHOT', 'NOT_APPLICABLE', `scene cut that is not the same moment: state may change across it`);
  // (2) the text against the snapshot: what prompt N last asserted about an object, unchanged in the snapshot and with
  // its holder present after the cut, must be asserted again by the Opening of N+1 (else it silently disappears).
  if (continuous) {
    const last = new Map();
    for (const s of q.ir?.sections || []) for (const x of s.sentences || []) for (const a of x.asserts || []) if (String(a.who).startsWith('PROP-') && a.attr === 'holder') { const o = ord(a.at); if (!last.has(a.who) || last.get(a.who).o <= o) last.set(a.who, { o, v: a.value, text: x.text }); }
    const open = (p.ir?.sections || []).filter((s) => ['opening', 'bindings'].includes(s.key)).flatMap((s) => s.sentences || []).flatMap((x) => x.asserts || []);
    // Only what N+1 needs: a person its shots show (the compiler's Opening covers cast ∪ visible_entities by design),
    // an object such a person holds, or an object on the ground that N+1's shots list or name.
    const shownNext = new Set((p.plan?.shots || []).flatMap((s) => [...(s.cast || []).filter((c) => c.read !== 'offscreen').map((c) => c.who), ...(s.visible_entities || []).filter((v) => v.read !== 'offscreen').map((v) => v.who)]));
    const nextWords = words((p.ir?.sections || []).filter((s) => /^shot\d+$/.test(s.key)).flatMap((s) => s.sentences || []).filter((x) => ['action', 'acting', 'end', 'display'].includes(x.kind)).map((x) => noSpeech(x.text)).join(' '));
    const listedNext = new Set((p.plan?.shots || []).flatMap((s) => (s.props || []).map((x) => x.id)));
    for (const [pid, l] of last) {
      const z = Z.props?.[pid]; if (!z || z.holder !== l.v || z.state === 'worn') continue;
      const needed = z.holder === 'ground' ? listedNext.has(pid) || usesNoun(nextWords, nounOf(pid)) : shownNext.has(z.holder);
      if (!needed) continue;
      if (!open.some((a) => a.who === pid && a.attr === 'holder')) add('BOUNDARY_TEXT_DROPPED', 'REVIEW', `${q.id} last says ${pid} is with ${l.v} ("${String(l.text).slice(0, 100)}"); the ledger keeps it so across the cut, but the Opening of ${p.id} does not say it: in the prompt it disappears`, [`${q.id}: ${String(l.text).slice(0, 160)}`]);
    }
    const people = Object.entries(Z.people || {}).filter(([, z]) => z.presence === 'present').map(([w]) => w);
    for (const w of people) if (shownNext.has(w) && (p.ir?.bindings || []).some((b) => b.kind === 'character' && (b.bindings || []).includes(w)) && !open.some((a) => a.who === w && a.attr === 'presence')) add('BOUNDARY_TEXT_DROPPED', 'REVIEW', `${w} is present at the start of ${p.id} but its Opening does not place them`);
  }
  // (3) free text at the cut (secondary): End and last shot of N name an object in a hand that the snapshot has on the ground.
  const endTxt = (q.ir?.sections || []).filter((s) => s.key === `shot${(q.plan?.shots || []).length}`).flatMap((s) => s.sentences || []).filter((x) => ['end', 'action', 'acting'].includes(x.kind)).map((x) => x.text).join(' ');
  const firstTxt = (p.ir?.sections || []).filter((s) => s.key === 'shot1').flatMap((s) => s.sentences || []).filter((x) => ['action', 'acting'].includes(x.kind)).map((x) => x.text).join(' ');
  for (const [pid, z] of Object.entries(Z.props || {})) {
    if (z.holder !== 'ground') continue;
    const n = nounOf(pid);
    const inHand = (t) => clauses(t).find((c) => holdsInClause(c, n));
    const e = inHand(endTxt); const f = inHand(firstTxt);
    if (e || f) add('BOUNDARY_FREE_TEXT', 'REVIEW', `at the cut the ledger has ${pid} on the ground, but ${[e && `the end of ${q.id} says "${e.slice(0, 90)}"`, f && `shot 1 of ${p.id} says "${f.slice(0, 90)}"`].filter(Boolean).join(' and ')}`, [], { prop: pid });
  }
  return F;
}

// ---- film loader (read only) ------------------------------------------------------------------------------------------
export function loadFilm(filmDir) {
  const film = readJSON(join(filmDir, 'film.json'));
  const out = { film, filmDir, applicable: film.continuity === 'v1.1' && film.world_state === true, segs: [], notes: [] };
  if (!out.applicable) { out.why = 'NOT_APPLICABLE: no "continuity": "v1.1" world-state film'; return out; }
  const sp = join(filmDir, 'work', 'script.json'); const statePath = join(filmDir, 'state.json');
  if (!exists(sp) || !exists(statePath) || !film.references?.spec || !exists(join(filmDir, film.references.spec))) { out.applicable = false; out.why = 'NOT_CHECKED: script.json, state.json or the reference spec is missing (run the pipeline first)'; return out; }
  const script = readJSON(sp); const state = readJSON(statePath); const spec = readJSON(join(filmDir, film.references.spec));
  if (script.source?.sha256 && film.source?.script && exists(join(filmDir, film.source.script)) && script.source.sha256 !== sha256(readText(join(filmDir, film.source.script)))) out.notes.push('work/script.json is older than the Writer file: the ledger below may differ from the next run');
  const sources = referenceSources(film, filmDir); const declared = specIds(spec);
  const assetExists = (id) => declared.includes(id) || !!findReference(sources, id);
  const contracts = new Map();
  for (const k of film.scenes || []) {
    const p = join(filmDir, 'contracts', `${k}.json`); const sc = script.scenes.find((s) => s.key === k);
    if (!sc || !exists(p)) continue;
    const c = readJSON(p);
    // Same validation as the run: with film.json "object_state" the contract's object-state fields are valid data.
    if (!validateContractV2(c, sc, { assetExists, spec, script, objectState: objectStateOn(film) }).errors.length) contracts.set(k, c);
  }
  const world = buildWorld({ film, script, contracts, spec });
  // Posture words are read from the data (every posture the contracts use), never from a list here.
  const postures = new Set();
  const walk = (o) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === 'posture' && typeof v === 'string' && /ing$/.test(v)) postures.add(v.toLowerCase()); else walk(v); } };
  for (const c of contracts.values()) walk(c);
  for (const row of state.segments || []) {
    const dir = join(filmDir, 'segments', row.segment);
    const base = { id: row.segment, beats: row.beats, stage: row.stage };
    const files = ['segment.json', 'shots.json', 'prompt.ir.json', 'prompt.txt'].map((f) => join(dir, f));
    if (!['exported', 'linted'].includes(row.stage) || !files.every(exists)) { out.segs.push({ ...base, current: false, why: `not compiled in the last run (stage ${row.stage})` }); continue; }
    const text = readText(files[3]);
    if (row.prompt_sha256 && row.prompt_sha256 !== sha256(text)) { out.segs.push({ ...base, current: false, why: 'prompt.txt on disk is not the prompt of the last run (sha256 differs from state.json)' }); continue; }
    const seg = readJSON(files[0]); const plan = readJSON(files[1]); const ir = readJSON(files[2]);
    if (ir.schema !== 'prompt-ir/2') { out.segs.push({ ...base, current: false, why: 'NOT_APPLICABLE: no prompt-ir/2' }); continue; }
    const contract = contracts.get(seg.scene);
    if (!contract) { out.segs.push({ ...base, current: false, why: `contract ${seg.scene} missing or invalid` }); continue; }
    const slice = sliceSegment(world, seg.scene, contract, seg, spec);
    const expected = expectedShotStates(slice, plan, world.catalog);
    const rPath = join(dir, 'rhythm.json');
    const recompute = checkIR(ir, { slice, expected, spec });
    out.segs.push({ ...base, current: true, scene: seg.scene, seg, plan, ir, text, slice, expected, contract, spec, rhythm: exists(rPath) ? readJSON(rPath) : null,
      heading: script.scenes.find((s) => s.key === seg.scene)?.heading || '', postures, ledgerMismatch: recompute.map((e) => e.msg), kind: world.boundaries.get(seg.scene)?.kind ?? null });
  }
  return out;
}

export function semcheckFilm(filmDir, { only = null } = {}) {
  const L = loadFilm(filmDir);
  const report = { schema: 'semcheck/0', mode: 'report-only', film: L.film.slug || filmDir, applicable: L.applicable, why: L.why || null, notes: L.notes, segments: [], cuts: [] };
  if (!L.applicable) return report;
  const want = (id) => !only || only.includes(id);
  L.segs.forEach((p, i) => {
    if (!want(p.id) && !(only && L.segs[i + 1] && only.includes(L.segs[i + 1].id))) return;
    if (want(p.id)) {
      if (!p.current) report.segments.push({ segment: p.id, status: 'NOT_CHECKED', why: p.why, findings: [] });
      else if (p.ledgerMismatch.length) report.segments.push({ segment: p.id, status: 'NOT_CHECKED', why: `the ledger rebuilt here differs from the run's IR (${p.ledgerMismatch[0]})`, findings: [] });
      else { const r = checkSegmentSem(p); report.segments.push({ segment: p.id, status: 'CHECKED', coverage: r.coverage, findings: r.findings }); }
    }
    const n = L.segs[i + 1];
    if (!n || !want(n.id)) return;
    const cut = `${p.id}>${n.id}`;
    if (!n.current) return;
    if (!p.current) { report.cuts.push({ cut, status: 'NOT_CHECKED', why: `${p.id}: ${p.why}`, findings: [] }); return; }
    const same = p.scene === n.scene;
    const continuous = same || ['segment', 'continuous'].includes(n.kind);
    report.cuts.push({ cut, kind: same ? 'segment' : n.kind, status: 'CHECKED', findings: checkBoundarySem(p, n, { continuous }) });
  });
  return report;
}

export function semMarkdown(r) {
  const L = [`# SEMANTIC QC (G0, report only) — ${r.film}`, '', `Mode: ${r.mode}. Nothing here changes a prompt, a gate or a file of the film. Statuses: FAIL (data contradiction), REVIEW (a reader must look; word checks are secondary), NOT_CHECKED (why given), NOT_APPLICABLE.`, ''];
  if (!r.applicable) return [...L, `**${r.why}**`, ''].join('\n');
  for (const n of r.notes) L.push(`- note: ${n}`);
  const all = [...r.segments.flatMap((s) => s.findings), ...r.cuts.flatMap((c) => c.findings)];
  const count = (st) => all.filter((f) => f.status === st).length;
  L.push(`Findings: FAIL ${count('FAIL')}, REVIEW ${count('REVIEW')}, NOT_CHECKED ${count('NOT_CHECKED')}, NOT_APPLICABLE ${count('NOT_APPLICABLE')}. Segments not checked: ${r.segments.filter((s) => s.status === 'NOT_CHECKED').length}; cuts not checked: ${r.cuts.filter((c) => c.status === 'NOT_CHECKED').length}.`, '');
  for (const s of r.segments) {
    L.push(`## ${s.segment} — ${s.status}${s.why ? ` (${s.why})` : ''}`);
    if (s.coverage) L.push(`Coverage: ${s.coverage.with_asserts}/${s.coverage.sentences} sentences carry ledger asserts; ${s.coverage.free_text} free-text sentences (${s.coverage.free_chars} of ${s.coverage.chars} chars) are not reconciled with the ledger except by the word checks below.`);
    for (const f of s.findings) L.push(`- **${f.status}** ${f.code}: ${f.msg}${f.evidence?.length ? `\n  - ${f.evidence.join('\n  - ')}` : ''}`);
    L.push('');
  }
  L.push('## Cuts', '');
  for (const c of r.cuts) {
    L.push(`### ${c.cut} — ${c.status}${c.kind ? ` (${c.kind})` : ''}${c.why ? ` (${c.why})` : ''}`);
    for (const f of c.findings) L.push(`- **${f.status}** ${f.code}: ${f.msg}${f.evidence?.length ? `\n  - ${f.evidence.join('\n  - ')}` : ''}`);
    L.push('');
  }
  return L.join('\n');
}

// node src/semcheck.mjs <filmDir> [--segments A,B] [--out <dir outside the film>]
function main(argv) {
  const filmDir = argv[0]; if (!filmDir) { console.error('usage: node src/semcheck.mjs <filmDir> [--segments A,B] [--out <dir>]'); return 2; }
  const i = argv.indexOf('--segments'); const only = i >= 0 ? argv[i + 1].split(',') : null;
  const o = argv.indexOf('--out'); const out = o >= 0 ? resolve(argv[o + 1]) : null;
  if (out && resolve(out).startsWith(resolve(filmDir))) { console.error('--out must be outside the film: semcheck never writes into a film'); return 2; }
  const r = semcheckFilm(filmDir, { only });
  const md = semMarkdown(r);
  if (out) { writeJSON(join(out, 'semcheck.json'), r); writeText(join(out, 'SEMANTIC-QC.md'), md); }
  else console.log(md);
  return 0;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
