// M7 Seedance 2.5 compiler (code). Arranges data in the prompt-guide order; adds no direction.
// Output text is platform-neutral: image slots are written {{slot:N}} and resolved at export.
// Every printed line carries a trace back to the field (and rhythm beat) it came from.
import { joinNames, numberWord, sentenceEnd, cap, issue, norm, callName } from './util.mjs';
import { objectStateOn, promptV1On, cutOn, OPS, namesOfProp } from './objstate.mjs';
import { placeName } from './chain.mjs';
import { NON_NAMED, representationOf, catalogInitial, resolveCharacter, coveredAttrs } from './resolver.mjs';
import { WIDE_TYPES } from './shots.mjs';
import { cameraSentence, camPeople } from './camera.mjs';
import { animalsOf } from './references.mjs';
import { displaysIn } from './contract.mjs';
import { actingSentence, voiceWords } from './performance.mjs';
import { SEAT_ZONES, seatDefault } from './perfcheck.mjs';

export const SLOT = (n) => `{{slot:${n}}}`;
const AUDIO_NONE_HEAD = 'Audio: spoken dialogue and natural ambience only; no background music, score, BGM, melody or ambient pad. No subtitles or captions.';
const AUDIO_NONE_TAIL = 'Audio again: dialogue and ambience only, no music of any kind; no subtitles.';
const AUDIO_SUBS_ONLY = 'No subtitles or captions.';

// Which shot first shows each id (characters in frame, props visible).
function firstAppearance(shots) {
  const chars = []; const props = [];
  shots.forEach((s) => {
    for (const c of s.cast || []) if (c.read !== 'offscreen' && !chars.includes(c.who)) chars.push(c.who);
    for (const p of s.props || []) if (!props.includes(p.id)) props.push(p.id);
  });
  return { chars, props };
}

export function assignSlots(contract, shots, ws = null) {
  const { chars, props } = firstAppearance(shots);
  const out = [];
  for (const id of chars) out.push({ id, kind: 'character' });
  if (!ws?.ls) out.push({ id: contract.location.id, kind: 'location' });
  else out.push({ id: contract.location.id, kind: 'location', image: ws.ls.image, state: ws.ls.key });
  if (!ws) { for (const id of props) out.push({ id, kind: 'prop' }); return out.map((b, i) => ({ slot: i + 1, ...b })); }
  // World on: an object the location image already shows, only "present" in a shot and not changing,
  // needs no image of its own; an object the image leaves out (or that changes here) is bound anyway.
  const item = (id) => ws.sw.items.find((x) => x.id === id);
  const depicted = new Set(ws.ls?.depicted || []);
  const reads = new Map();
  for (const s of shots) for (const p of s.props || []) if (p.read !== 'present' || !reads.has(p.id)) reads.set(p.id, p.read || 'detail');
  const bound = props.filter((id) => !(reads.get(id) === 'present' && depicted.has(id) && !item(id)?.changing));
  const forced = [...(ws.ls?.missing || []), ...(ws.ls?.missing_changing || [])].filter((id) => id.startsWith('PROP-') && !bound.includes(id));
  for (const id of [...bound, ...forced]) out.push({ id, kind: 'prop', ...(forced.includes(id) ? { forced: true } : {}) });
  return out.map((b, i) => ({ slot: i + 1, ...b }));
}

// ---- Location image state (world on) ------------------------------------------------------------------
// references.json locations[].states: [{key, depicts: {PROP-ID: "absent" | "present" | {present?, at?, state?}},
// phrase?}]. "base" is the location's own image <ID>; any other key is the image <ID>@<key>. A state says
// what its image shows, absence included (an empty pedestal is a claim). Each claim is checked against
// the world in this segment: match; missing (the object is there, the image leaves it out: bind its
// own image); contradict (the image shows something false here, e.g. a fixed state while it changes);
// dependent (true or false depending on an undecided state); unknown (data lacks `at`/`state`).
// The image with no contradiction and the fewest gaps is chosen. If every image contradicts the world,
// the least-bad one is exported but render is blocked: an image of the needed state is missing.
const claimOf = (v) => (v === 'absent' ? { present: false } : v === 'present' ? { present: true } : { present: v.present !== false, ...(v.at ? { at: v.at } : {}), ...(v.state ? { state: v.state } : {}) });
function claimVerdict(c, st) {
  const inEnv = st.holder === 'ground';
  if (!c.present) {
    if (!inEnv) return 'match';
    if (c.at) return st.at == null ? 'unknown' : st.at === c.at ? 'missing' : 'match';
    return 'missing';
  }
  if (!inEnv) return 'contradict';
  if (c.at) { if (st.at == null) return 'unknown'; if (st.at !== c.at) return 'contradict'; }
  if (c.state) { if (st.state == null) return 'unknown'; if (st.state !== c.state) return 'contradict'; }
  return 'match';
}
const ORDER = ['contradict', 'dependent', 'missing', 'unknown', 'match'];
function itemVerdict(c, item) {
  const vs = [];
  for (const sp of item.spans) {
    if (sp.status === 'unresolved') {
      const pv = (sp.possibilities || []).map((p) => claimVerdict(c, p));
      vs.push(!pv.length || new Set(pv).size > 1 ? 'dependent' : pv[0]);
    } else { vs.push(claimVerdict(c, sp)); if (sp.end) vs.push(claimVerdict(c, sp.end)); }
  }
  return ORDER.find((k) => vs.includes(k)) || 'match';
}
export function chooseLocationState(locSpec, sw) {
  const states = locSpec?.states;
  if (!states?.length || !sw) return null;
  const evals = states.map((st, order) => {
    const v = {};
    for (const [id, raw] of Object.entries(st.depicts || {})) {
      const c = claimOf(raw); const item = sw.items.find((x) => x.id === id);
      let r = item ? itemVerdict(c, item) : (c.present ? 'contradict' : 'match');
      if (r === 'missing' && item?.changing) r = 'missing_changing';
      v[id] = { verdict: r, claim: c };
    }
    const n = (k) => Object.values(v).filter((x) => x.verdict === k).length;
    return { st, order, v, score: [n('contradict'), n('missing'), n('dependent'), n('unknown'), n('missing_changing'), order] };
  });
  evals.sort((a, b) => { for (let i = 0; i < a.score.length; i++) if (a.score[i] !== b.score[i]) return a.score[i] - b.score[i]; return 0; });
  const best = evals[0]; const ids = (k) => Object.entries(best.v).filter(([, x]) => x.verdict === k).map(([id]) => id);
  const blockers = [];
  for (const id of ids('dependent')) for (const sp of sw.items.find((x) => x.id === id)?.spans || []) if (sp.status === 'unresolved') blockers.push(sp.blocker || sp.od || `WS-${id}-undecided`);
  const contradict = ids('contradict');
  if (contradict.length) blockers.push(`LOCATION-STATE-NEEDED:${locSpec.id}(${contradict.join(',')})`);
  return {
    key: best.st.key, image: best.st.key === 'base' ? locSpec.id : `${locSpec.id}@${best.st.key}`, phrase: best.st.phrase || null,
    depicted: Object.entries(best.v).filter(([, x]) => x.verdict === 'match' && x.claim.present).map(([id]) => id),
    missing: ids('missing'), missing_changing: ids('missing_changing'), dependent: ids('dependent'), unknown: ids('unknown'), contradict,
    blockers: [...new Set(blockers)], considered: evals.map((e) => ({ key: e.st.key, contradict: e.score[0], missing: e.score[1], dependent: e.score[2], unknown: e.score[3] })),
  };
}

const isEnd = (s, i, n) => i === n - 1 || s.end_print === true;

export function compile({ film, contract, seg, rhythm, plan, world = null }) {
  const shots = plan.shots;
  const name = new Map(contract.characters.map((c) => [c.id, c.name]));
  // World on (film.json "world_state"): `world` = { sw: segmentWorld(...), loc: references.json location }.
  const ls = world ? chooseLocationState(world.loc, world.sw) : null;
  const ws = world ? { sw: world.sw, ls } : null;
  const slots = assignSlots(contract, shots, ws);
  const ir = { schema: 'prompt-ir/1', segment: seg.segment, bindings: slots, sections: [] };
  const add = (key, text, trace) => ir.sections.push({ key, text, trace });
  const itemOf = (id) => world?.sw.items.find((x) => x.id === id);
  const descOf = (id) => contract.props.find((x) => x.id === id)?.desc || itemOf(id)?.desc || id;

  // 1. Asset mapping.
  const charSlots = slots.filter((s) => s.kind === 'character');
  const parts = [];
  if (charSlots.length) {
    const list = joinNames(charSlots.map((s) => `${SLOT(s.slot)} is ${name.get(s.id)}`));
    parts.push(charSlots.length === 1
      ? `${list} (character: take face, hair, body and outfit from it; ignore the image background).`
      : `${list} (characters: take face, hair, body and outfit from each; ignore the image backgrounds).`);
  }
  for (const w of contract.wardrobe_notes || []) if (!w.reset && charSlots.some((s) => s.id === w.who)) parts.push(sentenceEnd(w.text));
  for (const w of world?.sw.wardrobe || []) if (charSlots.some((s) => s.id === w.who)) parts.push(sentenceEnd(w.text));
  const loc = slots.find((s) => s.kind === 'location');
  parts.push(`${SLOT(loc.slot)} is ${contract.location.desc}${ls?.phrase ? `; ${ls.phrase.replace(/[.\s]+$/, '')}` : ''} (location: architecture, materials and light only; take no people from it).`);
  for (const p of slots.filter((s) => s.kind === 'prop')) parts.push(`${SLOT(p.slot)} is ${descOf(p.id)} (prop).`);
  add('bindings', parts.join(' '), world
    ? ['contract.characters', 'contract.wardrobe_notes + inherited wardrobe', `contract.location.desc + location state "${ls?.key ?? 'none'}"`, 'contract.props + inherited objects', 'slot order = first appearance in shots; objects the location image leaves out are bound after them']
    : ['contract.characters', 'contract.wardrobe_notes', 'contract.location.desc', 'contract.props', 'slot order = first appearance in shots']);

  // 2. Audio policy (head).
  const noMusic = (film.audio?.music ?? 'none') === 'none' && (plan.audio?.music ?? 'none') === 'none';
  add('audio_head', noMusic ? AUDIO_NONE_HEAD : AUDIO_SUBS_ONLY, ['film.audio', 'shots.audio.music']);

  // 3. Summary.
  const n = shots.length;
  const allHard = shots.slice(0, -1).every((s) => (s.cut_out || 'hard') === 'hard');
  const count = n === 1 ? 'one continuous shot' : allHard ? `${numberWord(n)} shots joined by hard cuts` : `${numberWord(n)} shots`;
  add('summary', `${sentenceEnd(plan.intent)} ${film.style_line}, ${count}.`, ['shots.intent', 'film.style_line', 'shots.length / cut_out']);

  // 4. Staging, once.
  const [from] = seg.beats;
  const inSeg = contract.staging.positions.filter((p) => !p.from_beat || p.from_beat <= seg.beats[1]);
  const st = inSeg.map((p) => (p.from_beat && p.from_beat > from ? `Once in the scene, ${sentenceEnd(p.text)}` : sentenceEnd(p.text)));
  add('staging', `Staging for the whole clip: ${st.join(' ')}`, ['contract.staging.positions']);

  // 5. Timeline.
  shots.forEach((s, i) => {
    const lines = []; const tr = [];
    const prevCut = i > 0 ? shots[i - 1].cut_out || 'hard' : 'hard';
    const label = prevCut === 'hard' ? `Shot ${i + 1}` : `Shot ${i + 1} (${prevCut} cut)`;
    let head = `[${s.t[0]}-${s.t[1]}s] ${label}: ${s.framing}; ${s.camera}. ${sentenceEnd(cap(s.action))}`;
    if (s.performance) head += ` ${sentenceEnd(cap(s.performance))}`;
    if (s.sfx?.length) head += ` <${s.sfx.join(', ')}>`;
    lines.push(head); tr.push([`shots[${i}].framing/camera/action/performance/sfx`, ...(s.beats || []).map((b) => `rhythm:${b.id}(${b.how})`)]);
    for (const [j, d] of (s.dialogue || []).entries()) {
      const line = seg.lines.find((l) => l.beat === d.beat);
      const spk = line.speaker;
      const inFrame = (s.cast || []).some((c) => c.who === spk && c.read !== 'offscreen');
      const tag = line.channel === 'voiceover' || line.channel === 'on_phone' ? ' (V.O.)' : inFrame ? '' : ', off screen';
      const textOut = d.sentences.map((k) => line.sentences[k - 1]).join(' ');
      lines.push(`${name.get(spk) || spk}'s line${tag} (${d.emotion}): {${textOut}}`);
      tr.push([`script beat ${d.beat} sentences ${d.sentences.join(',')}`, `shots[${i}].dialogue[${j}].emotion`]);
    }
    if (isEnd(s, i, n)) { lines.push(`End: ${sentenceEnd(s.end_state)}`); tr.push([`shots[${i}].end_state`, i === n - 1 ? 'printed: last shot' : 'printed: end_print']); }
    add(`shot${i + 1}`, lines.join('\n'), tr);
  });

  // 6. Throughout.
  const speakers = [...new Set(seg.lines.filter((l) => !l.channel).map((l) => l.speaker))];
  const seen = new Set(shots.flatMap((s) => (s.cast || []).filter((c) => ['face', 'body'].includes(c.read)).map((c) => c.who)));
  const silent = [...seen].filter((id) => !speakers.includes(id));
  let who = '';
  if (speakers.length) {
    who = `only ${joinNames(speakers.map((s) => name.get(s)))} speak${speakers.length === 1 ? 's' : ''}`;
    if (silent.length) who += `, and ${joinNames(silent.map((s) => `${name.get(s)}'s`))} ${silent.length === 1 ? 'mouth stays' : 'mouths stay'} closed`;
  } else if (silent.length) who = `nobody speaks, and every mouth stays closed`;
  // World on: an object that stays in place but is not in the location image is said once here.
  const kept = (ls?.missing || []).map((id) => { const sp = itemOf(id)?.spans[0]; return sp?.where ? `${descOf(id)} stays where it is, ${sp.where.replace(/[.\s]+$/, '')}` : null; }).filter(Boolean);
  const thr = [contract.location.light, ...(contract.staging.fixed || []), ...kept, who].filter(Boolean).map((x) => x.replace(/\.$/, ''));
  let throughout = `Throughout: ${thr.join('; ')}.`;
  if (plan.audio?.ambience?.length) throughout += ` Ambience: <${plan.audio.ambience.join(', ')}>.`;
  if (film.texture_line) throughout += ` ${film.texture_line}`;
  add('throughout', throughout, ['contract.location.light', 'contract.staging.fixed', 'non-speakers from shots.cast vs lines', 'shots.audio.ambience', 'film.texture_line']);

  // 7. Audio policy (tail), only when music is excluded (prompt guide FAQ: say it at both ends).
  if (noMusic) add('audio_tail', AUDIO_NONE_TAIL, ['film.audio']);

  if (world) {
    // Render blockers from the world: undecided states the location image or a shot depends on, and
    // conflicts. Shown-but-undecided objects are dependencies too (the linter warns, WS1).
    const blockers = [...(ls?.blockers || []), ...(world.sw.conflicts || []).map((x) => x.blocker)];
    for (const s of shots) for (const p of s.props || []) {
      const it = itemOf(p.id);
      for (const sp of it?.spans || []) if (sp.status === 'unresolved' && sp.source === 'inherited') blockers.push(sp.blocker || sp.od || `WS-${p.id}-undecided`);
    }
    ir.world = {
      location_state: ls ? { key: ls.key, image: ls.image, depicted: ls.depicted, missing: ls.missing, missing_changing: ls.missing_changing, dependent: ls.dependent, unknown: ls.unknown, contradict: ls.contradict, considered: ls.considered } : null,
      fallback: ls?.missing || [], forced: slots.filter((b) => b.forced).map((b) => b.id), blockers: [...new Set(blockers)],
      inherited: world.sw.items.filter((x) => x.inherited).map((x) => ({ id: x.id, status: x.status })),
    };
  }
  const text = ir.sections.map((s) => s.text).join('\n\n') + '\n';
  ir.chars = text.length;
  ir.words = text.split(/\s+/).filter(Boolean).length;
  ir.fixed_chars = ir.sections.filter((s) => !s.key.startsWith('shot')).reduce((a, s) => a + s.text.length, 0);
  return { ir, text };
}

export function traceMarkdown(ir) {
  const out = [`# Trace ${ir.segment}`, '', `${ir.chars} characters, ${ir.words} words; fixed part ${ir.fixed_chars} characters.`, '',
    '| Slot | ID | Kind |', '| --- | --- | --- |', ...ir.bindings.map((b) => `| ${b.slot} | ${b.id} | ${b.kind} |`), ''];
  for (const s of ir.sections) {
    out.push(`## ${s.key}`, '');
    const lines = s.text.split('\n');
    if (Array.isArray(s.trace[0])) lines.forEach((l, i) => out.push('```text', l, '```', `← ${(s.trace[i] || []).join(' · ')}`, ''));
    else out.push('```text', s.text, '```', `← ${s.trace.join(' · ')}`, '');
  }
  return out.join('\n');
}

// ==== Continuity V1.1 compiler (P5) ========================================================================
// Only for films with film.json "continuity": "v1.1" (the runner calls it; compile() above stays the path of
// every other film). Inputs are code results, never prose: the World State slice and the expected state per
// shot (contract.mjs), the Reference Resolver's payload (resolver.mjs) and the Shot Plan (shot-plan/2).
//   bindings  one sentence per image file of the payload, worded by its layout (legacy-sheet keeps the old
//             wording, char-board-5/v1 = five views of one look, env-board-2/v1 = one place in two views);
//             a look phrase / hybrid clause; a text sentence for every image the Resolver turned into text.
//   Opening state:  the state at the segment START of the named people of cast ∪ visible_entities who are
//             present then: position (anchor + phrase), posture, facing, text-represented appearance the board
//             does not show, held objects the shots list. Never the whole ledger; never a covered attribute.
//   Now:      after the shot that completes events: only what those events changed, one sentence for all.
//   In frame: a wide / establishing / group shot names the people it shows (names only).
//   facing:   a short clause in a shot that has the person and the facing target; nowhere else.
//   view:     retired 2026-11-27 (spatial repair): no view tag is printed; environment_view stays in the IR.
// prompt-ir/2: every sentence has a kind and a trace; continuity sentences carry `asserts` (entity, attr,
// value, time), which B10 (checkIR) compares with each other and with the ledger. The IR holds no file path,
// hash or "missing" flag, so adding a board image later changes neither the IR nor the prompt (T-X4).
export const IR_KINDS = ['binding', 'binding_state', 'text_sub', 'audio', 'summary', 'opening', 'now', 'in_frame', 'facing', 'view', 'timing', 'action', 'display', 'dialogue', 'end', 'throughout', 'acting', 'posture', 'camera'];
export const CONTINUITY_KINDS = ['binding_state', 'text_sub', 'opening', 'now', 'in_frame', 'facing', 'view', 'posture'];
// C3 (film.json "performance": "dna/1"): a posture other than the zone's default is said in the first shot that shows
// the body, not only in the Opening state (a seat zone renders people seated by default: clips 18 -> 19).
const POSTURE_IS = { standing: 'is standing', sitting: 'is seated', kneeling: 'is kneeling', lying: 'is lying down' };
const TRACE_RE = /^(event|ledger|binding|resolver|decision|spec|seam):\S/;
const POSTURE_VERB = { standing: 'stands', sitting: 'sits', kneeling: 'kneels', down_on_hand: 'is down on one hand', lying: 'lies', held: 'is held', climbing: 'climbs' };
const LOCATIVE = /^(on|onto|at|by|beside|near|in|inside|against|under|behind|before|outside|atop|over|above|below|across|along|between|next to|in front of)\b/i;
const FACING = /^(toward|away_from):(.+)$/;
const noDot = (s) => String(s ?? '').trim().replace(/[\s.;,]+$/, '');
const idWords = (id) => String(id).replace(/^(CHAR|PROP|LOC)-/, '').toLowerCase().replace(/[-_]/g, ' ');
const hv = (v) => String(v).replace(/[-_]/g, ' ');
// Content words of a place phrase (no articles, place words or possessives): "the workbench beside the hope chest" ->
// workbench, hope, chest. Used to see that two place phrases name the same place (object_state films).
const PLACE_STOP = new Set(['the', 'a', 'an', 'his', 'her', 'their', 'its', 'and', 'of', 'on', 'onto', 'at', 'by', 'beside', 'near', 'in', 'inside', 'against', 'under', 'behind', 'before', 'outside', 'atop', 'over', 'above', 'below', 'across', 'along', 'between', 'next', 'to', 'front', 'just', 'right', 'left', 'side']);
const contentWords = (t) => norm(t).toLowerCase().replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter((w) => w && !PLACE_STOP.has(w));
// A place name as the object of "At": "At the workshop of Dorothy's", never "At The workshop".
const placeWords = (t) => noDot(t).replace(/^(A|An|The) /, (m) => m.toLowerCase());
const verbOf = (posture) => POSTURE_VERB[posture] || 'is';
export const LAYOUT_TAIL = {
  'char-board-5/v1': ['(character: one person in five views of one look; take face, hair, body and clothes from it; ignore the background).', '(characters: each image is one person in five views of one look; take face, hair, body and clothes from it; show each person once; ignore the backgrounds).'],
  animal: ['(animal: one real animal in five views; take its coat, markings, size and build from it; show it once; ignore the background).', '(animals: each image is one real animal in five views; take its coat, markings, size and build from it; show each once; ignore the backgrounds).'],
  legacy: ['(character: take face, hair, body and outfit from it; ignore the image background).', '(characters: take face, hair, body and outfit from each; ignore the image backgrounds).'],
};
// Display as data (2026-11-30): when a shot shows people inside a photo or on a screen, "show each person once" kept
// the model from drawing them there (it drew strangers); the clause then allows the picture.
const IN_PICTURES = 'show each person once in the room, and also inside a photo or on a screen where a shot says so;';
// RC2 (object_state films, 2026-12-03): the tail never places people; where each one is seen (in the room, through a
// glass door, only in a picture) is said once, next to their own binding, by presenceClause.
const IN_PICTURES_OS = 'show each person once, and also inside a photo or on a screen where a shot says so;';
// The run of character images a tail sentence covers: people by board layout, animals apart (their own words).
export const boardRun = (img) => (img.animal ? 'animal' : img.layout === 'char-board-5/v1' ? 'char-board-5/v1' : 'legacy');
export const layoutTail = (lay, count, inPictures = false, os = false) => {
  const t = LAYOUT_TAIL[lay][count === 1 ? 0 : 1];
  return inPictures && lay !== 'animal' ? t.replace('show each person once;', os ? IN_PICTURES_OS : IN_PICTURES) : t;
};

// A camera that does not move (the shot plan's word for almost every shot of a cut v1 film).
const STILL = /^(still|static|locked|locked off|fixed)$/i;
const wordIn = (w, text) => new RegExp(`\\b${String(w).replace(/[.*+?^${}()|[\]\\]/g, (m) => `\\${m}`)}\\b`).test(String(text || ''));

export function compileV11({ film, contract, seg, plan, slice, expected, resolution, spec, rhythm = null, overrides = [], perf = null, seam = null }) {
  const shots = plan.shots || [];
  const animals = animalsOf(spec);
  // Prompt V1 (Owner 2026-12-08, PROMPT_EXECUTION_PROPOSAL.md; opt-in film.json "prompt": "v1", object_state films):
  // the ledger stays inside the pipeline (no Now:/End: lines, no repeated audio tail, no closed-mouth lists); a clip
  // that continues the one before opens on that clip's last moment; the bound look is the one most shots show.
  const v1 = promptV1On(film);
  // Cut rhythm (film.json "cut": "v1", docs/CUT_TEST_ROOT_FIX.md): S2 the listener of a line heard off screen is silent,
  // S4 a held object stays with its holder while another person acts on it or them, S6 the lean prompt (shared with V1).
  const cut = cutOn(film);
  const lean = v1 || cut;
  // C3 G3 (film.json "object_state": "v1"): labels, carry, Opening by what the segment needs, End from the ledger,
  // light that changes inside the segment never stated for the whole segment. Off: every sentence as before.
  const os = objectStateOn(film);
  const labelOf = (id) => (os ? (contract.props || []).find((p) => p.id === id)?.label || null : null);
  const carryWords = (c) => (!os ? '' : { hand: ' in hand', both_hands: ' in both hands', lap: ' on the lap', eye: ' at the eye', pocket: ' in a pocket', bag: ' in a bag' }[c] || '');
  // A phrase whose content words all belong to the anchor's description says the same place again ("at the hope chest
  // in front of the workbench" + "at the workbench beside the hope chest"): it is not printed (RC7, 2026-12-03).
  const repeatsPlace = (anchor, phrase) => { if (!os || !phrase) return false; const a = (loc?.anchors || []).find((x) => x?.id === anchor); const core = (t) => norm(t).replace(/^(standing|sitting|seated|kneeling|lying)\s+/, ''); if (!a?.desc) return false; if (core(phrase).includes(core(a.desc))) return true; const cw = contentWords(phrase); const dw = new Set(contentWords(a.desc)); return cw.length > 0 && cw.every((x) => dw.has(x)); };
  const phraseOk = (anchor, phrase) => (repeatsPlace(anchor, phrase) ? null : phrase);
  const loc = (spec?.locations || []).find((l) => l.id === contract.location?.id) || null;
  const fullName = (id) => contract.characters?.find((c) => c.id === id)?.name || (spec?.characters || []).find((c) => c.id === id)?.name || idWords(id).replace(/\b\w/g, (m) => m.toUpperCase());
  // Lean prompt (cut v1, 2026-12-11): the binding line gives each person's full name once; after it a person is called
  // by the name the script calls them (callName), unless two people of the scene share it. "Marcus Reed" thirty times
  // in one prompt was length with nothing to execute (the-last-key, B18 hand prompt).
  let shortNames = false;
  const callOf = (id) => {
    const full = fullName(id);
    if (/^the\s/i.test(full)) return full;
    const c = callName(full, id);
    const all = [...(contract.characters || []), ...(spec?.characters || [])].filter((x) => x?.id && x.id !== id);
    return all.some((x) => callName(x.name, x.id) === c) ? full : c;
  };
  const nameOf = (id) => (shortNames ? callOf(id) : fullName(id));
  const personWords = new Set([...(contract.characters || []), ...(spec?.characters || [])].flatMap((c) => String(c.name || '').split(/\s+/)).filter((w) => /^[A-Z]/.test(w)));
  // PAM 21/12/2026 (tEST2 EP01-S3-D "the racing saddle lies at the on the wooden saddle rack"): a place written as words
  // that already start with a locative ("on the wooden saddle rack …"), not an anchor id, is said as it is.
  const bareAt = (id) => { const w = noDot(String(id ?? '')); return os && !(loc?.anchors || []).some((x) => x?.id === id) && /\s/.test(w) && LOCATIVE.test(w) ? w : null; };
  const anchorText = (id) => { const bare = bareAt(id); if (bare) return bare; const a = (loc?.anchors || []).find((x) => x?.id === id); const d = a?.desc ? noDot(a.desc) : `the ${idWords(id)}`; return LOCATIVE.test(d) ? d : `at ${d}`; };
  // An object that stands (a bottle, a glass; spec prop "rests": "stands") is never said to lie (G5 repair).
  // G5 repair: a worn object is said with how it is worn when its contract state says ("on a fine chain at her throat").
  const wornHow = (pid, holder) => { const e = (contract.prop_states || []).filter((s) => s.prop === pid && s.holder === holder && (s.carry === 'worn' || s.state === 'worn') && Array.isArray(s.beats) && s.beats[0] <= seg.beats[1] && s.beats[1] >= seg.beats[0]).pop(); const w = e?.where ? noDot(String(e.where).replace(/\s*\([^)]*\)/g, '')) : ''; return os && w ? ` ${w}` : ''; };
  const restOf = (id) => ((spec?.props || []).find((p) => p.id === id)?.rests === 'stands' ? 'stands' : 'lies');
  // A prop id that starts with its owner's name (PROP-SABRINA-CLUTCH) is said as theirs ("Sabrina's clutch"), never
  // "the sabrina clutch" (RC7, object_state films).
  const ownerWords = (id) => { if (!os) return null; const w = idWords(id).split(' '); const c = (contract.characters || []).find((x) => callName(x.name, x.id).toLowerCase() === w[0]); return c && w.length > 1 ? `${callName(c.name, c.id)}'s ${w.slice(1).join(' ')}` : null; };
  const nounOf = (id) => {
    if (String(id).startsWith('PROP-')) return labelOf(id) || ownerWords(id) || `the ${idWords(id)}`;
    const a = (loc?.anchors || []).find((x) => x?.id === id); const bare = bareAt(id); const d = bare ? bare.replace(LOCATIVE, '').trim() : a?.desc ? noDot(a.desc).replace(LOCATIVE, '').trim() : idWords(id);
    return /^the\b/i.test(d) ? d : `the ${d}`;
  };
  // An object at an anchor named after itself (the hope chest at anchor "the hope chest in front of the workbench") is
  // placed by the rest of the anchor's words: "lies in front of the workbench", never "lies at the hope chest" (RC7).
  const selfAt = (pid, at) => {
    if (!os || !at || String(at).startsWith('PROP-')) return null;
    const d = noDot((loc?.anchors || []).find((x) => x?.id === at)?.desc || '').replace(LOCATIVE, '').trim();
    const head = contentWords(nounOf(pid)).pop();
    const m = head ? new RegExp(`^(?:the\\s+)?(?:[\\w'-]+\\s+){0,3}?${head}\\b\\s*(.*)$`, 'i').exec(d) : null;
    if (!m) return null;
    const rest = m[1].trim();
    return !rest ? 'is in its place' : LOCATIVE.test(rest) ? `${restOf(pid)} ${rest}` : null;
  };
  const propAt = (pid, at) => selfAt(pid, at) || `${restOf(pid)} ${anchorText(at)}`;
  // PAM 23/12/2026: the single words an object is called by in this film (head noun of its prompt noun, of its label,
  // its aliases, the last word of its id) and whether a shot moves it (holder / carry after the shot, an op of the shot
  // that changes it or is unmodelled, or a moving verb in the same sentence as one of its words).
  const nounWords = (pid) => {
    const sp = (spec?.props || []).find((p) => p.id === pid);
    const ws = [contentWords(nounOf(pid)).pop(), ...(sp ? namesOfProp(sp) : []), idWords(pid).split(' ').pop()];
    return [...new Set(ws.filter((w) => w && !/\s/.test(w) && w.length > 2).map((w) => w.toLowerCase().replace(/[^a-z0-9'-]/g, '')))].filter(Boolean);
  };
  const MOVE_VERB = /\b(snatch(?:es|ed|ing)?|grab(?:s|bed|bing)?|takes?|took|taking|seiz(?:es|ed|ing)|wrest(?:s|ed|ing)?|yank(?:s|ed|ing)?|pulls?|pulled|tugs?|tugged|hands?(?= (?:it|them|him|her|the|over|back))|handed|handing|gives?|gave|giving|pass(?:es|ed|ing)?(?= (?:it|them|the|over|back))|drops?|dropped|dropping|puts?|putting|sets?(?= (?:it|them|the|down))|setting|slips?|slipped|tucks?|tucked|stows?|stowed|pockets?(?= (?:it|them|the))|pocketed|toss(?:es|ed)?|throws?|threw|places?|placed|lays?|laid|carr(?:y|ies|ied|ying)|brings?|brought|lifts?|lifted|picks?|picked|fetch(?:es|ed)?|steals?|stole|returns?|returned|swaps?|swapped)\b/i;
  const movedInWords = (s, pid) => {
    const ws = nounWords(pid); if (!ws.length) return false;
    const re = new RegExp(`\\b(${ws.map((w) => w.replace(/[-']/g, '.')).join('|')})\\b`, 'i');
    return String(s.action || '').split(/[.;!?]\s+/).some((t) => re.test(t) && MOVE_VERB.test(t));
  };
  const movedInShot = (s, x, pid, ops, h, carry) => {
    const a = x?.after?.props?.[pid];
    if (a && (a.holder !== h || (a.carry && a.carry !== carry))) return true;
    if (ops.some((o) => o.obj === pid && (o.op === 'other' || ['holder', 'carry', 'worn', 'unworn'].includes(OPS[o.op]?.change)))) return true;
    return movedInWords(s, pid);
  };
  // Facing is the BODY against a fixed thing (never the eyes, never the camera): spatial repair 2026-11-27.
  const facingText = (f) => { const m = FACING.exec(f || ''); return m ? (m[1] === 'away_from' ? `back to ${nounOf(m[2])}` : `body turned toward ${nounOf(m[2])}`) : null; };
  // A position phrase that names another person ("at Richard's left hand") holds only while that person stays where
  // they were when the phrase was set; once they move or leave, the phrase is not printed (spatial repair 2026-11-27).
  const sceneIdx = new Map((film.scenes || []).map((k, i) => [k, i]));
  const when = (t) => [t?.scene != null ? sceneIdx.get(t.scene) ?? -1 : -1, t?.land ?? t?.beat ?? -1];
  const laterThan = (a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
  const freshPhrase = (w, p, people) => {
    if (!p?.phrase) return null;
    const set = when(p.trace?.phrase);
    for (const [o, q] of Object.entries(people || {})) {
      if (o === w || NON_NAMED.test(o)) continue;
      const full = fullName(o); const alts = [...new Set([full, full.split(' ').pop()])].map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      if (!new RegExp(`\\b(?:${alts.join('|')})\\b`).test(p.phrase)) continue;
      if (q?.presence !== 'present' || laterThan(when(q.trace?.anchor), set)) return null;
    }
    return p.phrase;
  };
  const propDesc = (id) => noDot(contract.props?.find((p) => p.id === id)?.desc || (spec?.props || []).find((p) => p.id === id)?.subject || idWords(id));
  const isFixture = (id) => (spec?.props || []).find((p) => p.id === id)?.persistence === 'fixture';
  // An object with a person: its container (`at` another prop) or its state when not the default. A prop `at`
  // a fixture (a case, a bench, a table) is at it, not inside it: the state does not say which.
  const inProp = (at) => `${isFixture(at) ? 'at' : 'in'} ${nounOf(at)}`;
  const carried = (pid, st) => { const def = (spec?.props || []).find((x) => x.id === pid)?.default_state; return `${nounOf(pid)}${carryWords(st.carry)}${st.at && String(st.at).startsWith('PROP-') ? ` ${inProp(st.at)}` : ''}${st.state && st.state !== def ? `, ${hv(st.state)}` : ''}`; };
  const binding = (id) => resolution.bindings.find((b) => b.id === id);
  const lev = (p, k) => (p?.trace?.[k]?.event_id ? `event:${p.trace[k].event_id}` : null);
  const A = (who, attr, value, at) => ({ who, attr, value: value ?? null, at });
  const ir = {
    schema: 'prompt-ir/2', continuity: 'v1.1', segment: seg.segment,
    bindings: resolution.images.map((i) => {
      const b = binding(i.bindings[0]);
      return { slot: i.slot, id: i.image_id ?? `${i.entity}@?`, image_id: i.image_id, entity: i.entity, kind: i.kind, class: i.class, layout: i.layout ?? null, bindings: i.bindings,
        ...(b?.look ? { look: { key: b.look.key, phrase: b.look.phrase ?? null, occluded: b.look.occluded || [], hybrid: b.look.hybrid || [] } } : {}),
        ...(b?.state ? { state: { key: b.state.key, phrase: b.state.phrase ?? null, shows: b.state.shows || [] } } : {}) };
    }),
    resolution: {
      route: resolution.route?.id ?? null, count: resolution.count, max_images: resolution.max_images,
      covered: resolution.bindings.filter((b) => b.covered_by).map((b) => ({ id: b.id, by: b.covered_by })),
      converted_to_text: resolution.converted_to_text.map((c) => ({ id: c.id, image: c.image, reason: c.reason, sentence: c.sentence })),
      dropped: resolution.dropped.map((d) => ({ id: d.id, image: d.image, reason: d.reason })),
      transitions: resolution.transitions.map((t) => ({ entity: t.entity, start: t.start, target: t.target, events: t.events })),
      environment_views: shots.map((s, k) => (s.environment_view ? { shot: k + 1, view: s.environment_view } : null)).filter(Boolean),
    },
    sections: [],
  };
  const sec = (key) => { const s = { key, sentences: [] }; ir.sections.push(s); return s; };
  // Lean prompt: once the binding line has given the full names, every later sentence (the shot plan's own words too)
  // calls a person by their call name; spoken words inside {…} are never touched.
  let nameSwaps = null;
  const shorten = (text) => {
    if (!shortNames || typeof text !== 'string') return text;
    nameSwaps ||= [...new Map([...(contract.characters || []), ...(spec?.characters || [])].filter((c) => c?.id && c.name).map((c) => [fullName(c.id), callOf(c.id)])).entries()]
      .filter(([a, b]) => a !== b).sort((a, b) => b[0].length - a[0].length).map(([a, b]) => [new RegExp(`\\b${a.replace(/[.*+?^${}()|[\]\\]/g, (m) => `\\${m}`)}\\b`, 'g'), b]);
    return text.split(/(\{[^}]*\})/).map((part) => (part.startsWith('{') ? part : nameSwaps.reduce((x, [re, b]) => x.replace(re, b), part))).join('');
  };
  const put = (s, kind, text, trace, extra = {}) => { text = shorten(text); s.sentences.push({ kind, text, join: extra.join ?? (s.sentences.length ? ' ' : ''), trace, ...(extra.asserts?.length ? { asserts: extra.asserts } : {}) }); };
  // Display as data (2026-11-30): the displays of this segment, and whether a shot shows people inside one.
  const displays = new Map(displaysIn(contract, seg.beats).map((d) => [d.id, d]));
  // The first mention of each person in the picture gets their image token, as the binding line does for the room.
  const bindNames = (text, who) => who.reduce((t, w) => {
    const img = resolution.images.find((x) => x.kind === 'character' && (x.entity === w || x.bindings?.[0] === w));
    if (!img) return t;
    // A family name two people of the scene share ("the Mitchell living room") names neither of them (2026-12-02).
    const full = fullName(w); const last = full.split(' ').pop();
    const sharedLast = (contract.characters || []).filter((c) => String(c.name || '').split(' ').pop() === last).length > 1;
    const alts = [...new Set([full, full.split(' ')[0], ...(sharedLast ? [] : [last])])].map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const m = new RegExp(`\\b(?:${alts.join('|')})\\b`).exec(t);
    return m ? `${t.slice(0, m.index)}${SLOT(img.slot)} ${t.slice(m.index)}` : `${t} (${SLOT(img.slot)} is ${full})`;
  }, text);
  if (shots.some((s) => (s.display || []).some((d) => d.side === 'face' && displays.get(d.id)?.depicts?.length))) ir.in_pictures = true;
  // RC2 (object_state films, 2026-12-03): one source for where a bound person is seen in this segment, from the ledger
  // and the displays: in the room (nothing to add), through a glass door or a window from its far side (side
  // "beyond"), or only inside a photo or on a screen.
  const enterBeyond = (w) => (slice.events || []).find((e) => e.who === w && e.attr === 'scene_presence' && e.to === 'present' && e.initial_state?.side === 'beyond');
  function presenceClause(w) {
    const p = slice.start?.people?.[w];
    const eb = enterBeyond(w);
    const beyond = p?.presence === 'present' && p.side === 'beyond' ? p.anchor : eb?.initial_state?.anchor;
    if (beyond) return { text: `seen through ${nounOf(beyond)} from outside`, trace: [p?.side ? `ledger:${w}.side@start` : `event:${eb.event_id}`] };
    const inRoom = p?.presence === 'present' || shots.some((s) => (s.cast || []).some((c) => c.who === w && c.read !== 'offscreen')) || (slice.events || []).some((e) => e.who === w && e.attr === 'scene_presence' && e.to === 'present');
    const dsp = [...displays.values()].find((d) => (d.depicts || []).includes(w));
    if (!inRoom && dsp) return { text: `seen only inside ${noDot(dsp.surface || 'a picture')}, never in the room`, trace: [`contract.displays ${dsp.id} depicts`, `ledger:${w}.presence@start`] };
    return null;
  }
  const beyondWords = (w, st) => `${nameOf(w)} ${verbOf(st.posture)} ${st.phrase ? noDot(st.phrase) : `on the far side of ${nounOf(st.anchor)}`}${/\bseen through\b/i.test(st.phrase || '') ? '' : `, seen through ${nounOf(st.anchor)}`}`;
  // A fixed note true only at some beats ({text, beat, until_beat?}) is printed in the first shot that plays one of
  // those script beats (shot beats -> rhythm source_beats), never in "Throughout".
  const shownDisplays = new Set();
  const sourceOf = new Map((rhythm?.beats || []).map((b) => [b.id, b.source_beats || []]));
  const beatNotes = new Map();
  const plays = (s, a, b) => (s.beats || []).some((x) => (sourceOf.get(x.id) || []).some((n) => n >= a && n <= b));
  for (const [k, x] of (Array.isArray(contract.fixed) ? contract.fixed : []).entries()) {
    if (typeof x === 'string') continue;
    // RC4 (object_state films, 2026-12-03): `text` is the event of its beat and is printed once, in the shot that plays
    // that beat; a later segment of the span (until_beat) prints `state` (how it stays), which the contract must write
    // (CS8): the compiler never decides whether a text is an event or a lasting fact.
    if (os) {
      const at = shots.findIndex((s) => plays(s, x.beat, x.beat));
      const later = at < 0 && x.until_beat ? shots.findIndex((s) => plays(s, x.beat + 1, x.until_beat)) : -1;
      if (at >= 0) (beatNotes.get(at) || beatNotes.set(at, []).get(at)).push([k, x, x.text]);
      else if (later >= 0) (beatNotes.get(later) || beatNotes.set(later, []).get(later)).push([k, x, x.state]);
      continue;
    }
    const hit = shots.findIndex((s) => plays(s, x.beat, x.until_beat ?? x.beat));
    if (hit >= 0) (beatNotes.get(hit) || beatNotes.set(hit, []).get(hit)).push([k, x, x.text]);
  }
  // (os) A caption (display caption: true) is laid over the picture in the first shot that plays its beat.
  const captionsAt = new Map();
  if (os) for (const d of displays.values()) if (d.caption === true) { const at = shots.findIndex((s) => plays(s, d.beat, d.until_beat ?? d.beat)); if (at >= 0) (captionsAt.get(at) || captionsAt.set(at, []).get(at)).push(d); }

  // V1: the shots in which a bound person shows another look than their image (resolver look_by_shot), said once in
  // the binding line with that look's own phrase ("in shots 1-2: in a plain charcoal knit sweater …"). A look with no
  // phrase is a references.json gap (B11), never a value token.
  function lookRuns(b) {
    const by = b.look_by_shot; if (!Array.isArray(by)) return [];
    const ch = (spec?.characters || []).find((c) => c.id === b.id);
    const out = [];
    for (let k = 0; k < by.length; k++) {
      if (!by[k] || by[k] === b.look?.key) continue;
      let e = k; while (e + 1 < by.length && (by[e + 1] === by[k] || by[e + 1] === null)) e++;
      while (e > k && by[e] === null) e--;
      const phrase = ch?.looks?.find((l) => l.key === by[k])?.phrase;
      const span = e > k ? `shots ${k + 1}-${e + 1}` : `shot ${k + 1}`;
      if (phrase) out.push({ text: `in ${span}: ${noDot(phrase)}`, trace: [`resolver:look_by_shot ${b.id}`, `spec:look ${by[k]} phrase`] });
      else (ir.look_gaps ||= []).push({ who: b.id, look: by[k], attrs: [`look ${by[k]} in ${span}`] });
      k = e;
    }
    return out;
  }
  // V1: the seam. A clip that goes straight on from the clip before (same scene, or a scene that is continuous)
  // opens on that clip's last moment, in the words that clip ended on, and a sound still going is still heard.
  function seamSentence() {
    const pIr = seam?.ir; const pPlan = seam?.plan; if (!pIr || !pPlan) return null;
    const last = (pPlan.shots || []).length; const S = pIr.sections.find((x) => x.key === `shot${last}`); if (!S) return null;
    const words = S.sentences.filter((x) => (x.kind === 'acting' || (x.kind === 'action' && x.trace.some((t) => /^shots\[\d+\]\.action$/.test(t)))) && !/^Caption laid over/.test(x.text)).map((x) => x.text.replace(/@Image \d+ /g, '').trim()).filter(Boolean);
    if (!words.length) return null;
    const mine = new Set((plan.audio?.source || []).map((x) => x?.who).filter(Boolean));
    const still = (pPlan.audio?.source || []).filter((x) => x?.who && mine.has(x.who)).map((x) => noDot(x.sound));
    const body = words.map((t) => noDot(t)).join('; ');
    return { text: `This clip goes straight on from the previous clip, which ends on: ${body}${still.length ? `; still heard across the cut: ${joinNames(still)}` : ''}.`, trace: [`seam:${seam.segment} shot${last}`, ...(still.length ? [`seam:${seam.segment} audio.source`] : [])] };
  }

  // 1. Bindings, in slot order. Runs of characters with the same layout share one closing clause.
  const B = sec('bindings');
  const runs = [];
  for (const img of resolution.images.filter((i) => i.kind === 'character')) {
    const lay = boardRun(img);
    if (runs.length && runs[runs.length - 1].lay === lay) runs[runs.length - 1].imgs.push(img); else runs.push({ lay, imgs: [img] });
  }
  for (const run of runs) {
    run.imgs.forEach((img, j) => {
      const b = binding(img.bindings[0]);
      put(B, 'binding', `${SLOT(img.slot)} is ${nameOf(b.id)}${img.animal ? `, a ${img.animal}` : ''}`, [`binding:${img.image_id ?? `${b.id}@?`}`, `resolver:${b.class} (${b.class_trace})`, `spec:layout ${img.layout ?? 'none'}`], { join: j === 0 ? (B.sentences.length ? ' ' : '') : j === run.imgs.length - 1 ? ' and ' : ', ' });
      const p = slice.start?.people?.[b.id];
      // G5 repair (Owner 2026-12-02): a person bound only because a photo or screen shows them, and never in the
      // room in this segment, is said to be only in that picture, so the model never draws them in the room.
      if (os) { const pc = presenceClause(b.id); if (pc) put(B, 'binding_state', pc.text, pc.trace, { join: ', ' }); }
      if (b.look?.phrase) {
        const occ = new Set(b.look.occluded || []);
        // V1: a look bound because most shots show it holds from the first of those shots, not from the start.
        const lk = v1 && Array.isArray(b.look_by_shot) ? b.look_by_shot.indexOf(b.look.key) : -1;
        const asserts = Object.entries(b.look.depicts || {}).filter(([a]) => !a.startsWith('PROP-') && !occ.has(a)).map(([a, v]) => A(b.id, `appearance.${a}`, v, lk >= 0 ? `after:${lk + 1}` : 'start'));
        put(B, 'binding_state', noDot(b.look.phrase), [`binding:${img.image_id}`, `spec:look ${b.look.key} phrase`, ...asserts.map((x) => lev(p, x.attr)).filter(Boolean)], { join: ', ', asserts });
      }
      if (v1) for (const run of lookRuns(b)) put(B, 'binding_state', run.text, run.trace, { join: ', ' });
      for (const a of b.look?.hybrid || []) {
        const v = p?.appearance?.[a];
        put(B, 'binding_state', `${hv(a)}: ${hv(v)}`, [`binding:${img.image_id}`, `resolver:hybrid ${a}`, lev(p, `appearance.${a}`) || `ledger:${b.id}.appearance.${a}@start`], { join: ', ', asserts: [A(b.id, `appearance.${a}`, v, 'start')] });
      }
    });
    put(B, 'binding', layoutTail(run.lay, run.imgs.length, ir.in_pictures, os), [`spec:layout ${run.lay === 'legacy' ? 'legacy-sheet' : run.lay}`, ...(ir.in_pictures ? ['contract.displays depicts (shot display side face)'] : [])]);
  }
  for (const img of resolution.images.filter((i) => i.kind === 'location')) {
    const b = binding(img.bindings[0]);
    // A montage place's own location (resolver, G5 repair) is named from its spec, not from the contract's location.
    const own = b.id === contract.location?.id; const Lx = own ? loc : (spec?.locations || []).find((l) => l.id === b.id) || null;
    const board = img.layout === 'env-board-2/v1' && Lx?.views;
    // The views' `camera` text is written for the board image prompt; the video prompt names the two halves by
    // their short `label` (asset system §5), or only as upper and lower when the spec gives no label.
    const labels = board && Lx.views.primary?.label && Lx.views.secondary?.label ? ` (upper: ${noDot(Lx.views.primary.label)}; lower: ${noDot(Lx.views.secondary.label)})` : board ? ', upper and lower' : '';
    // object_state: a state with no phrase (the base board) still shows its objects in place; the binding says so to
    // the QC (asserts only, the text is unchanged), as the phrase sentence does for another state (Owner 2026-12-11:
    // the Opening leaves out what the board shows, and REQUIRED_NOT_STATED held the bungalow's buckets and calendar).
    const shownBy = os && !b.state?.phrase ? (b.state?.shows || []) : [];
    put(B, 'binding', `${SLOT(img.slot)} is ${noDot(own ? contract.location.desc : String(Lx?.place || Lx?.name || b.id).replace(/^(A|An|The) /, (m) => m.toLowerCase()))}${board ? `, one place in two views${labels}` : ''}`, [`binding:${img.image_id ?? `${b.id}@?`}`, own ? 'spec:contract.location.desc' : `spec:${b.id} place`, ...(board ? [`spec:${Lx.id} views`] : []), ...shownBy.map((id) => `ledger:${id}.holder@start`)], { asserts: shownBy.map((id) => A(id, 'holder', 'ground', 'start')) });
    if (b.state?.phrase) put(B, 'binding_state', noDot(b.state.phrase), [`binding:${img.image_id}`, `spec:state ${b.state.key} phrase`, ...(b.state.shows || []).map((id) => `ledger:${id}.holder@start`)], { join: '; ', asserts: (b.state.shows || []).map((id) => A(id, 'holder', 'ground', 'start')) });
    put(B, 'binding', board ? '(location only; take no people from it).' : '(location: architecture, materials and light only; take no people from it).', [`spec:layout ${img.layout ?? 'none'}`]);
  }
  for (const img of resolution.images.filter((i) => i.kind === 'prop')) put(B, 'binding', `${SLOT(img.slot)} is ${propDesc(img.bindings[0])} (prop).`, [`binding:${img.image_id}`, `resolver:${img.class}`, 'spec:contract.props desc']);
  // Space first (space3d v1): a camera view image is the empty place from one shot's camera.
  for (const img of resolution.images.filter((i) => i.kind === 'camera')) { const b = binding(img.bindings[0]); put(B, 'binding', `${SLOT(img.slot)} is the empty place seen from the camera of shot${b.cam_shots.length > 1 ? 's' : ''} ${b.cam_shots.join(', ')} (camera view: where everything stands and what is behind the people; take no people from it).`, [`binding:${img.image_id}`, `resolver:${img.class}`, 'space3d camera view']); }
  // Space first: the 3D cut-away model is the map of the whole place (where everything stands), never a picture to copy.
  for (const img of resolution.images.filter((i) => i.kind === 'space')) put(B, 'binding', `${SLOT(img.slot)} is the 3D cut-away model of this place seen from high above its south side, compass letters N, S, W, E around it (space map: where every wall, door, window and object stands and how far apart; take nothing of its high view, cut-away walls, white background or letters, and no people).`, [`binding:${img.image_id}`, `resolver:${img.class}`, 'space3d space model']);
  shortNames = cut;
  for (const c of resolution.converted_to_text) put(B, 'text_sub', c.sentence, [`resolver:converted_to_text ${c.id} (${c.reason})`, `binding:${c.image}`, ...(c.override ? [`decision:${c.override.decision}`] : [])]);

  // 2. Audio policy (head), 3. summary.
  const noMusic = (film.audio?.music ?? 'none') === 'none' && (plan.audio?.music ?? 'none') === 'none';
  // Sound heard in the scene that is not a line (shots audio.source, object_state films): named, never banned.
  const heard = os && Array.isArray(plan.audio?.source) ? plan.audio.source.filter((x) => x && String(x.sound || '').trim()) : [];
  const heardWords = joinNames(heard.map((x) => noDot(x.sound)));
  // A caption of this clip is the one lettering laid over the picture; subtitles stay the editor's.
  const subs = captionsAt.size ? 'No subtitles; the only lettering laid over the picture is the caption a shot names.' : 'No subtitles or captions.';
  const audioHead = heard.length ? `Audio: spoken dialogue, natural ambience and, heard in the scene, ${heardWords}; no background score, BGM or ambient pad. ${subs}` : captionsAt.size ? AUDIO_NONE_HEAD.replace('No subtitles or captions.', subs) : AUDIO_NONE_HEAD;
  put(sec('audio_head'), 'audio', noMusic ? audioHead : captionsAt.size ? subs : AUDIO_SUBS_ONLY, ['film.audio', 'shots.audio.music', ...(heard.length ? ['shots.audio.source'] : []), ...(captionsAt.size ? ['contract.displays caption'] : [])]);
  const n = shots.length;
  const allHard = shots.slice(0, -1).every((s) => (s.cut_out || 'hard') === 'hard');
  const count = n === 1 ? 'one continuous shot' : allHard ? `${numberWord(n)} shots joined by hard cuts` : `${numberWord(n)} shots`;
  put(sec('summary'), 'summary', `${sentenceEnd(plan.intent)} ${film.style_line}, ${count}.`, ['shots.intent', 'film.style_line', 'shots.length / cut_out']);

  // 4. Opening state.
  const listedProps = [...new Set(shots.flatMap((s) => (s.props || []).map((p) => p.id)))];
  // C3 G3: the Opening states what this segment needs (plan rev 2 §10.1): objects its shots list, objects its ops handle,
  // the prop of a display that is on, Story Clarity evidence; held objects a present person visibly holds.
  const needed = new Set(os ? [...listedProps, ...(slice.handling || []).map((o) => o.obj).filter(Boolean),
    ...(contract.displays || []).filter((d) => d.prop && d.beat <= seg.beats[1] && (d.until_beat ?? d.beat) >= seg.beats[0]).map((d) => d.prop),
    ...(rhythm?.clarity || []).map((c) => c.evidence?.ref).filter(Boolean).flatMap((r) => [r, (contract.displays || []).find((d) => d.id === r)?.prop]).filter((r) => r && String(r).startsWith('PROP-'))] : []);
  // V1: what a present person wears that their bound image does not show (the watch on her wrist) is stated.
  const wornExtra = new Set(v1 ? Object.entries(slice.start?.props || {}).filter(([pid, st]) => (st?.carry === 'worn' || st?.state === 'worn') && binding(st.holder)?.kind === 'character' && slice.start?.people?.[st.holder]?.presence === 'present' && binding(st.holder)?.look?.depicts?.[pid] !== 'worn').map(([pid]) => pid) : []);
  const shownProps = os ? [...new Set([...wornExtra, ...listedProps, ...needed, ...Object.entries(slice.start?.props || {}).filter(([, st]) => ['hand', 'both_hands', 'lap', 'eye'].includes(st?.carry)).map(([id]) => id)])] : listedProps;
  const groups = []; const gPlace = [];
  // Lean Opening (cut v1, 2026-12-11): groups at one anchor are said under it once ("At the workbench: Marcus stands …;
  // Brandon stands …; the key and the toolbox lie there."), not "at the long steel workbench on the north wall" five times.
  const gMeta = [];
  // G5 repair (Owner 2026-12-02): a montage in more than one location opens per place, in the order the shots reach
  // them; a person the place lists is there even though the scene's fold has one presence for all its places.
  const mPlaces = []; if (os && Array.isArray(contract.places)) for (const [k, s] of shots.entries()) { const pl = contract.places.find((x) => x.id === s.place); if (pl && !mPlaces.some((q) => q.pl.id === pl.id)) mPlaces.push({ pl, first: k + 1, last: k + 1 }); else if (pl) mPlaces.find((q) => q.pl.id === pl.id).last = k + 1; }
  const montage = new Set(mPlaces.map((q) => q.pl.location)).size > 1;
  const placeOfWho = (w) => mPlaces.find((q) => (q.pl.present || []).includes(w))?.pl.id ?? null;
  const placeOfAt = (at) => mPlaces.find((q) => ((spec?.locations || []).find((l) => l.id === q.pl.location)?.anchors || []).some((a) => a.id === at))?.pl.id ?? null;
  // Cut v1 (render 2026-12-10, the-last-key EP03-S1-B): a walk that plays over several beats (state event until_beat)
  // and began before this clip has not landed at its start, so the ledger still has the person at the old place.
  // Said as "stands at <old place>", the clip set them back there and the video walked them in again from the far
  // side. The Opening says the walk is under way: from where, toward where (data: the contract event, the anchors).
  const placeNoun = (id) => anchorText(id).replace(LOCATIVE, '').trim();
  function movingAtStart(w, p) {
    if (!cut || !p?.anchor) return null;
    const k = (contract.state_events || []).findIndex((e) => e?.who === w && e.attr === 'anchor' && Number.isInteger(e.until_beat) && e.beat < seg.beats[0] && e.until_beat >= seg.beats[0] && e.to && e.to !== p.anchor);
    if (k < 0) return null;
    const e = contract.state_events[k];
    const ev = (slice.events || []).find((x) => x.who === w && x.attr === 'anchor' && x.beat === e.beat);
    return { e, trace: ev ? `event:${ev.event_id} (beats ${e.beat}-${e.until_beat})` : `contract.state_events[${k}] (beats ${e.beat}-${e.until_beat})` };
  }
  for (const b of resolution.bindings.filter((x) => x.kind === 'character')) {
    const w = b.id; const p0 = slice.start?.people?.[w];
    const listedHere = montage && placeOfWho(w) && p0?.presence !== 'present';
    const p = listedHere ? { ...(p0 || {}), presence: 'present', anchor: null, posture: null } : p0;
    if (NON_NAMED.test(w) || p?.presence !== 'present') continue;
    const cl = []; // [kind, text, trace, asserts]
    const ph = phraseOk(p.anchor, freshPhrase(w, p, slice.start?.people));
    // S2: a person who comes here from another place in the same moment is said to, so the first shots read as what
    // follows that ending (EP03-S2-A: put out of the salon, not walking in).
    const came = slice.arrived_from?.[w]; const cameText = came ? `, just come here from ${placeName(spec, came.location)},` : '';
    const mv = movingAtStart(w, p);
    const meta = p.side !== 'beyond' && !mv && p.anchor && cut && !montage ? { anchor: p.anchor, text: `${nameOf(w)}${cameText} ${verbOf(p.posture)}${ph ? ` ${noDot(ph)}` : ' there'}` } : null;
    if (p.side === 'beyond') cl.push(['opening', beyondWords(w, p), [lev(p, 'anchor') || `ledger:${w}.side@start`], [A(w, 'presence', 'present', 'start'), A(w, 'anchor', p.anchor, 'start')]]);
    else if (mv) cl.push(['opening', `${nameOf(w)} is already walking from ${placeNoun(p.anchor)} toward ${placeNoun(mv.e.to)}, partway there`,
      [mv.trace, lev(p, 'anchor') || `ledger:${w}.anchor@start`], [A(w, 'presence', 'present', 'start'), A(w, 'anchor', p.anchor, 'start')]]);
    else if (p.anchor || p.posture) cl.push(['opening', `${nameOf(w)}${cameText} ${verbOf(p.posture)}${p.anchor ? ` ${anchorText(p.anchor)}` : ''}${ph ? `, ${noDot(ph)}` : ''}`,
      [lev(p, 'anchor') || lev(p, 'presence') || `ledger:${w}.anchor@start`, ...(p.posture ? [lev(p, 'posture') || `ledger:${w}.posture@start`] : [])],
      [A(w, 'presence', 'present', 'start'), ...(p.anchor ? [A(w, 'anchor', p.anchor, 'start')] : []), ...(p.posture ? [A(w, 'posture', p.posture, 'start')] : [])]]);
    if (facingText(p.facing)) cl.push(['facing', facingText(p.facing), [lev(p, 'facing') || `ledger:${w}.facing@start`], [A(w, 'facing', p.facing, 'start')]]);
    const hide = new Set([...(b.look?.occluded || []), ...coveredAttrs(spec, w, p.appearance)]);
    const init = catalogInitial((spec?.characters || []).find((c) => c.id === w));
    for (const [a, v] of Object.entries(p.appearance || {})) {
      if (hide.has(a) || v === init[a] || (b.look?.depicts || {})[a] === v || (b.look?.hybrid || []).includes(a)) continue;
      if (representationOf(w, a, p, overrides).repr !== 'text' && b.image) continue; // the bound board shows it (B4 checks the board)
      cl.push(['opening', `${hv(a)}: ${hv(v)}`, [lev(p, `appearance.${a}`) || `ledger:${w}.appearance.${a}@start`], [A(w, `appearance.${a}`, v, 'start')]]);
    }
    for (const pid of shownProps) {
      const st = slice.start?.props?.[pid];
      const isWorn = st?.state === 'worn' || st?.carry === 'worn';
      if (st?.holder !== w || (isWorn && !(os && (needed.has(pid) || wornExtra.has(pid))))) continue; // worn: the board shows it, unless this segment handles it
      if (os && !needed.has(pid) && !wornExtra.has(pid) && !['hand', 'both_hands', 'lap', 'eye'].includes(st.carry)) continue; // stowed and untouched here
      if (isWorn) { cl.push(['opening', `wearing ${nounOf(pid)}`, [st.trace?.event_id ? `event:${st.trace.event_id}` : `ledger:${pid}.holder@start`], [A(pid, 'holder', w, 'start'), ...(st.carry ? [A(pid, 'carry', st.carry, 'start')] : [])]]); continue; }
      // holder = this person means the object is theirs (in a pocket, a bag, on a wrist or in a hand): the state has
      // no "in hand", so the prompt says possession ("with"), its container and its own state, never "holding".
      const more = cut && !montage && cl.length && /^with /.test(cl[cl.length - 1][1]);
      cl.push(['opening', `${more ? '' : 'with '}${carried(pid, st)}`, [st.trace?.event_id ? `event:${st.trace.event_id}` : `ledger:${pid}.holder@start`], [A(pid, 'holder', w, 'start'), ...(st.at ? [A(pid, 'at', st.at, 'start')] : []), ...(os && st.carry ? [A(pid, 'carry', st.carry, 'start')] : [])], ...(more ? [' and '] : [])]);
    }
    if (!cl.length) continue;
    if (listedHere && !cl.length) continue;
    if (!cl[0][1].startsWith(nameOf(w))) cl.unshift(['opening', nameOf(w), [listedHere ? `spec:contract.places ${placeOfWho(w)} present` : lev(p, 'presence') || `ledger:${w}.presence@start`], listedHere ? [] : [A(w, 'presence', 'present', 'start')]]);
    groups.push(cl); gPlace.push(montage ? placeOfWho(w) : null); gMeta.push(meta && cl[0][1].startsWith(nameOf(w)) ? meta : null);
  }
  const locShows = new Set(binding(contract.location?.id)?.state?.shows || []);
  for (const pid of shownProps) {
    const st = slice.start?.props?.[pid]; const b = binding(pid);
    // An object the location board already shows in place (or that a board carries) is not said again.
    if (!st || st.holder !== 'ground' || b?.covered_by || locShows.has(pid)) continue;
    const def = (spec?.props || []).find((x) => x.id === pid)?.default_state;
    const odd = st.state && st.state !== def ? hv(st.state) : null;
    // A fixture with no `at` stands where the place has it (the location line and board say where): only a
    // state other than its default is said; it never "lies on the ground".
    if (!st.at && isFixture(pid)) {
      // C3 G3: a fixture whose state this segment changes (a lamp switched off) says its state at the start.
      const changes = os && st.state && (slice.events || []).some((e) => e.kind === 'prop' && e.who === pid && e.attr === 'state');
      if (changes && !odd) { groups.push([['opening', `${nounOf(pid)} is ${hv(st.state)}`, [st.trace?.event_id ? `event:${st.trace.event_id}` : `ledger:${pid}.state@start`], [A(pid, 'holder', 'ground', 'start'), A(pid, 'state', st.state, 'start')]]]); gPlace.push(montage ? placeOfAt(st.at) : null); gMeta.push(null); continue; }
      if (odd) { groups.push([['opening', `${nounOf(pid)} is ${odd}`, [st.trace?.event_id ? `event:${st.trace.event_id}` : `ledger:${pid}.state@start`], [A(pid, 'holder', 'ground', 'start'), A(pid, 'state', st.state, 'start')]]]); gPlace.push(montage ? placeOfAt(st.at) : null); gMeta.push(null); }
      continue;
    }
    const where = st.at ? (String(st.at).startsWith('PROP-') ? `is ${inProp(st.at)}` : propAt(pid, st.at)) : `${restOf(pid)} on the ground`;
    gPlace.push(montage ? placeOfAt(st.at) : null);
    gMeta.push(cut && !montage && st.at && !String(st.at).startsWith('PROP-') && !selfAt(pid, st.at) ? { anchor: st.at, prop: { noun: nounOf(pid), rest: restOf(pid), odd } } : null);
    groups.push([['opening', `${nounOf(pid)} ${where}${odd ? `, ${odd}` : ''}`, [st.trace?.event_id ? `event:${st.trace.event_id}` : `ledger:${pid}.holder@start`], [A(pid, 'holder', 'ground', 'start'), ...(st.at ? [A(pid, 'at', st.at, 'start')] : [])]]]);
  }
  // A clip that opens in another time (place "when") meets the present only later: the Opening state is the present's
  // and says from which shot, so the first picture is the memory its shot names, not the present positions.
  const whenOf = (s) => (os && Array.isArray(contract.places) ? contract.places.find((x) => x.id === s.place)?.when : null);
  const firstNow = shots.findIndex((s) => !whenOf(s));
  const openHead = firstNow > 0 ? `Opening state (in the present, from shot ${firstNow + 1}): ` : firstNow < 0 && shots.length ? 'In the present, outside this clip: ' : 'Opening state: ';
  const seamText = lean ? seamSentence() : null;
  if (seamText && !groups.length) put(sec('opening'), 'opening', seamText.text, seamText.trace);
  if (groups.length) {
    const O = sec('opening');
    if (seamText) put(O, 'opening', seamText.text, seamText.trace);
    if (montage) {
      // One sentence per place, in shot order: "At <place> (shots 1-2): …".
      const home = mPlaces.find((q) => q.pl.location === contract.location?.id)?.pl.id ?? null;
      const order = mPlaces.map((q) => [q, groups.map((cl, gi) => [cl, gi]).filter(([, gi]) => (gPlace[gi] ?? home) === q.pl.id)]).filter(([, gs]) => gs.length);
      order.forEach(([q, gs], qi) => gs.forEach(([cl], gi) => cl.forEach(([kind, text, trace, asserts], ci) => {
        const first = gi === 0 && ci === 0; const last = gi === gs.length - 1 && ci === cl.length - 1;
        const head = `${qi === 0 ? openHead : ''}At ${placeWords(q.pl.desc || q.pl.id)} (${q.first === q.last ? `shot ${q.first}` : `shots ${q.first}-${q.last}`}): `;
        O.sentences.push({ kind, text: `${first ? head + cap(text) : text}${last ? '.' : ''}`, join: first ? (qi === 0 ? '' : ' ') : ci === 0 ? '; ' : ', ', trace: first ? [...trace, `contract.places ${q.pl.id}`] : trace, ...(asserts.length ? { asserts } : {}) });
      })));
    } else if (cut) {
      const byAnchor = new Map(); gMeta.forEach((m, gi) => { if (m) (byAnchor.get(m.anchor) || byAnchor.set(m.anchor, []).get(m.anchor)).push(gi); });
      const done = new Set(); const out = []; let inRun = false;
      const endSentence = () => { if (out.length) out[out.length - 1].text += '.'; inRun = false; };
      groups.forEach((cl, gi) => {
        if (done.has(gi)) return;
        const block = gMeta[gi] && byAnchor.get(gMeta[gi].anchor).length >= 2 ? byAnchor.get(gMeta[gi].anchor) : null;
        if (!block) { cl.forEach(([kind, text, trace, asserts, j], ci) => out.push({ kind, text, join: ci === 0 ? (inRun ? '; ' : ' ') : j ?? ', ', trace, asserts })); inRun = true; return; }
        if (inRun) endSentence();
        block.forEach((g) => done.add(g));
        let first = true;
        const lead = (t) => { const r = first ? `${cap(anchorText(gMeta[gi].anchor))}: ${t}` : t; return r; };
        for (const g of block.filter((g) => !gMeta[g].prop)) groups[g].forEach(([kind, text, trace, asserts, j], ci) => { out.push({ kind, text: ci === 0 ? lead(gMeta[g].text) : text, join: ci === 0 ? (first ? ' ' : '; ') : j ?? ', ', trace, asserts }); first = false; });
        const props = block.filter((g) => gMeta[g].prop);
        for (const rest of [...new Set(props.filter((g) => !gMeta[g].prop.odd).map((g) => gMeta[g].prop.rest))]) {
          const gs = props.filter((g) => !gMeta[g].prop.odd && gMeta[g].prop.rest === rest);
          const verb = gs.length > 1 ? rest.replace(/s$/, '') : rest;
          out.push({ kind: 'opening', text: lead(`${joinNames(gs.map((g) => gMeta[g].prop.noun))} ${verb} there`), join: first ? ' ' : '; ', trace: gs.flatMap((g) => groups[g][0][2]), asserts: gs.flatMap((g) => groups[g][0][3]) }); first = false;
        }
        for (const g of props.filter((g) => gMeta[g].prop.odd)) { out.push({ kind: 'opening', text: lead(`${gMeta[g].prop.noun} ${gMeta[g].prop.rest} there, ${gMeta[g].prop.odd}`), join: first ? ' ' : '; ', trace: groups[g][0][2], asserts: groups[g][0][3] }); first = false; }
        endSentence();
      });
      if (inRun) endSentence();
      out.forEach((x, k) => O.sentences.push({ kind: x.kind, text: k === 0 ? `${openHead}${cap(x.text)}` : x.text, join: k === 0 ? (O.sentences.length ? ' ' : '') : x.join, trace: x.trace, ...(x.asserts?.length ? { asserts: x.asserts } : {}) }));
    } else groups.forEach((cl, gi) => cl.forEach(([kind, text, trace, asserts], ci) => {
      const first = gi === 0 && ci === 0; const last = gi === groups.length - 1 && ci === cl.length - 1;
      O.sentences.push({ kind, text: `${first ? `${openHead}${cap(text)}` : text}${last ? '.' : ''}`, join: first ? (O.sentences.length ? ' ' : '') : ci === 0 ? '; ' : ', ', trace, ...(asserts.length ? { asserts } : {}) });
    }));
    const moves = (slice.events || []).filter((e) => e.kind !== 'prop' && ['scene_presence', 'anchor', 'posture'].includes(e.attr));
    // Cut v1: a walk still under way at the start, or begun here and landing in a later clip, is a change of place
    // too (EP03-S1-A said "No one changes place" while Marcus walked to the bay door).
    const underWay = cut && (contract.state_events || []).some((e) => e && e.kind !== 'prop' && ['scene_presence', 'anchor', 'posture'].includes(e.attr) && Number.isInteger(e.until_beat) && e.beat <= seg.beats[1] && e.until_beat >= seg.beats[0]);
    if (!moves.length && !underWay) put(O, 'opening', 'No one changes place in this clip.', [`ledger:${seg.segment} events (no presence, anchor or posture event)`]);
  }

  // S4 (cut v1): an object in someone's hand that another person acts on in this shot (their handling op on it, or the
  // shot's main beat is theirs) and that does not change hands here: the holder is said, so the model does not hand it
  // over. Data only: the shot's props and handling, the ledger's holder and carry, the Rhythm Map beat's "who".
  const rWho = new Map((rhythm?.beats || []).map((b) => [b.id, b.who]));
  const opsById = new Map((contract.handling || []).flatMap((h) => (Array.isArray(h.ops) ? h.ops : [])).map((o) => [o.id, o]));
  function holdSentences(S, s, x, i) {
    const onFrame = (w) => (s.cast || []).some((c) => c.who === w && ['face', 'body'].includes(c.read));
    const mainWho = (s.beats || []).filter((b) => b.how === 'main').map((b) => rWho.get(b.id)).filter(Boolean);
    const ops = (s.handling || []).map((id) => opsById.get(id)).filter(Boolean);
    for (const q of s.props || []) {
      const st = x?.before?.props?.[q.id]; const h = st?.holder ?? q.holder; const carry = st?.carry ?? q.carry;
      if (!h || (q.to && q.to !== h) || !['hand', 'both_hands'].includes(carry) || !onFrame(h)) continue;
      // PAM 23/12/2026 (IDEA_21_12_01 EP04-S3-B "Claire snatches the Birkin back … The caramel handbag stays in Duke's
      // hand"; EP01-S4-B "Madison … slips it into her pocket … Madison's phone stays in Madison's hand"): the sentence
      // is only for an object that keeps its holder through the shot. A shot that moves it (the ledger after the shot,
      // an op of this shot that changes it or is unmodelled, or the shot's own words) must not be contradicted.
      if (movedInShot(s, x, q.id, ops, h, carry)) continue;
      const other = [...ops.filter((o) => o.who !== h && o.obj === q.id).map((o) => o.who), ...mainWho.filter((w) => w !== h)].find((w) => onFrame(w));
      if (!other) continue;
      const nm = /^the /i.test(nameOf(h)) ? nameOf(h) : callName(nameOf(h), h);
      const noun = nounOf(q.id); const head = noun.split(/ of /)[0].trim().split(/\s+/).pop() || '';
      const plural = /s$/i.test(head) && !/(ss|us|is)$/i.test(head);
      put(S, 'action', `${cap(noun)} ${plural ? 'stay' : 'stays'} in ${nm}'s ${carry === 'both_hands' ? 'hands' : 'hand'}.`, [`ledger:${q.id}.holder@shot ${i + 1}`, `shots[${i}].props`], { asserts: [A(q.id, 'holder', h, `shot:${i + 1}`)] });
    }
    // Render 2026-12-10 (the-last-key EP01-S1-D): a shot works on an object in its place ("unscrews the plate from the
    // wall") whose change the script gives only at a later beat, in a later clip ("The plate drops into Tyler's hand").
    // The verb alone has no end, and the model finished it: the plate came off here and again in the next clip. The
    // shot says how the object still is when it ends, from the contract's own state (its `where`, or its place).
    const said = new Set();
    for (const o of ops) {
      if (!o.obj || said.has(o.obj)) continue;
      const b = opBeat.get(o.id); if (!Number.isInteger(b)) continue;
      const states = (contract.prop_states || []).filter((p) => p?.prop === o.obj && Array.isArray(p.beats));
      const cur = states.find((p) => p.beats[0] <= b && p.beats[1] >= b);
      if (!cur || cur.holder !== 'ground' || cur.beats[1] < seg.beats[1] || !states.some((p) => p.beats[0] === cur.beats[1] + 1)) continue;
      // An entry with `to` changes holder inside its own beats (the-man-with-a-thousand-stolen-talents EP26-S3-C: the
      // violin goes from its case into S. Park's hands within beats 1-19): the object is not "still" in place here.
      if (cur.to && cur.to !== cur.holder) continue;
      // `where` is the place only: what follows a ";" there is the beat's action ("…; Ray pushes it back"), not a state.
      const place = cur.where ? noDot(String(cur.where).split(';')[0].replace(/\s*\([^)]*\)/g, '').trim()) : '';
      const where = place ? `is still ${place}` : cur.at ? `still ${propAt(o.obj, cur.at)}` : null;
      if (!where) continue;
      // PAM 23/12/2026 (IDEA_21_12_01 EP03-S2-A "Duke drops the shawl into the open suitcase … The old shawl still lies
      // on the rug beside the open suitcase when the shot ends"): "still" is for an object the shot works on in place.
      // An op that moves it (put, give, knock, take, wear, remove), the shot's own words moving it, or a place that
      // names the object itself ("the grey suitcase … beside the open suitcase") would contradict the shot.
      if (['holder', 'worn', 'unworn'].includes(OPS[o.op]?.change) || movedInWords(s, o.obj) || (place && nounWords(o.obj).some((w) => new RegExp(`\\b${w}\\b`, 'i').test(place)))) continue;
      said.add(o.obj);
      put(S, 'action', `${cap(nounOf(o.obj))} ${where} when the shot ends.`, [`contract.prop_states ${o.obj} beats ${cur.beats[0]}-${cur.beats[1]} (changes at beat ${cur.beats[1] + 1}, after this clip)`, `shots[${i}].handling ${o.id}`], { asserts: [A(o.obj, 'holder', 'ground', `shot:${i + 1}`)] });
    }
  }
  const opBeat = new Map((contract.handling || []).flatMap((h) => (Array.isArray(h.ops) ? h.ops.map((o) => [o.id, h.beat]) : [])));
  // 5. Timeline.
  const visibleIn = (s) => [...new Set([...(s.cast || []).filter((c) => c.read !== 'offscreen').map((c) => c.who), ...(s.visible_entities || []).filter((v) => v.read === 'present').map((v) => v.who)])].filter((w) => w && !NON_NAMED.test(w));
  const byId = new Map((slice.events || []).map((e) => [e.event_id, e]));
  const postured = new Set();
  const camSpots = new Map(); let stillShots = 0;
  shots.forEach((s, i) => {
    const S = sec(`shot${i + 1}`); const x = expected?.shots?.[i];
    const prevCut = i > 0 ? shots[i - 1].cut_out || 'hard' : 'hard';
    put(S, 'timing', `[${s.t[0]}-${s.t[1]}s] ${prevCut === 'hard' ? `Shot ${i + 1}` : `Shot ${i + 1} (${prevCut} cut)`}`, [`shots[${i}].t`, ...(i ? [`shots[${i - 1}].cut_out`] : [])]);
    // C3 G3 montage (contract.places): a shot in another place than the shot before says where it is and who is there.
    if (os && Array.isArray(contract.places) && s.place && (i === 0 || shots[i - 1].place !== s.place)) {
      const pl = contract.places.find((x) => x.id === s.place); const L = (spec?.locations || []).find((l) => l.id === pl?.location);
      const where = noDot(pl?.desc || L?.place || L?.name || pl?.location || s.place); const who = (pl?.present || []).map((w) => nameOf(w));
      // Another time (place "when"): the shot opens on its visible sign; the first shot back says it is now again.
      const prevPl = i > 0 ? contract.places.find((x) => x.id === shots[i - 1].place) : null;
      const lead = pl?.when ? `${cap(noDot(pl.when))}, ${noDot(pl.look)}: at` : prevPl?.when ? 'Back in the present, at' : 'At';
      if (pl) put(S, 'action', `${lead} ${placeWords(where)}${who.length ? `: ${joinNames(who)} ${who.length > 1 ? 'are' : 'is'} here` : ''}.`, [`contract.places ${pl.id}`, ...(pl.when ? [`contract.places ${pl.id} when/look`] : [])], { join: ': ' });
    }
    // No "(upper view)" / "(lower view)" tag: Seedance copied the layout of that half of the board instead of the
    // shot's framing (spatial repair 2026-11-27, RC-2). environment_view stays in the IR for the Resolver and QC.
    // C3 order (perf on): framing, then what happens (action, acting, line), the state handed on, and the camera last.
    // After a montage place sentence ("Shot 1: At X: A is here.") the framing is a new sentence, not a second colon.
    const fj = S.sentences.length > 1 ? ' ' : ': ';
    if (perf) put(S, 'action', sentenceEnd(noDot(s.framing)), [`shots[${i}].framing`], { join: fj });
    else put(S, 'action', `${s.framing}; ${s.camera}.`, [`shots[${i}].framing/camera`], { join: fj });
    // Camera as data (2026-11-27): where the camera stands and looks, written by code from shots[].cam and the
    // location's ground data; the Director's framing then gives only subject, size and what else is in frame.
    let camLine = null; let camParts = null;
    if (s.cam && x) {
      const { people, moving } = camPeople(x, byId);
      camLine = cameraSentence({ loc, shot: s, people, props: x.before.props, nameOf, moving, animals });
      if (cut && perf) camParts = cameraSentence({ loc, shot: s, people, props: x.before.props, nameOf, moving, parts: true, animals });
      if (camLine && !perf) put(S, 'action', camLine, [`shots[${i}].cam`, `spec:${loc.id} ground`]);
    }
    const names = visibleIn(s).filter((w) => !x || x.may_appear.includes(w));
    if (WIDE_TYPES.includes(s.shot_type) && names.length >= 2) {
      // Names the shot's own framing or action already gives are not listed again.
      const said = `${s.framing} ${s.action}`;
      const rest = names.filter((w) => !new RegExp(`\\b${nameOf(w).split(' ').pop().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(said));
      if (rest.length) put(S, 'in_frame', `${rest.length < names.length ? 'Also in frame' : 'In frame'}: ${joinNames(rest.map(nameOf))}.`, [`ledger:presence at shot ${i + 1}`, `shots[${i}].cast + visible_entities`], { asserts: rest.map((w) => A(w, 'presence', 'present', `shot:${i + 1}`)) });
    }
    // C3 close (Owner 2026-12-01), perf on: continuity first (who is where, in what posture, facing what, what a
    // display shows, the beat's standing notes), then the story action, the trigger and reaction (acting), the line
    // and voice, the state handed on, the camera last. Without perf the order is the C1/C2 order (byte-identical).
    const emitAction = () => {
      put(S, 'action', sentenceEnd(cap(s.action)), [`shots[${i}].action`, ...(s.beats || []).map((b) => `rhythm:${b.id}(${b.how})`)]);
      const acting = perf ? (s.acting || []) : [];
      // Acting (perf on): each person's trigger, first reaction, mask, leak and decision. The summary sentence is kept
      // only when no acting entry is given or it names someone no entry covers.
      const coveredBy = new Set(acting.map((a) => a.who));
      const others = (s.cast || []).filter((c) => !coveredBy.has(c.who) && ['face', 'body'].includes(c.read)).flatMap((c) => nameOf(c.who).split(' ').filter((p) => /^[A-Z][a-z]{2,}$/.test(p)));
      if (s.performance && (!acting.length || others.some((nm) => new RegExp(`\\b${nm}\\b`).test(s.performance)))) put(S, 'action', sentenceEnd(cap(s.performance)), [`shots[${i}].performance`]);
      const speakers = new Set((s.dialogue || []).map((d) => seg.lines.find((l) => l.beat === d.beat)?.speaker));
      acting.forEach((a, j) => { const t = actingSentence(a, nameOf, { said: `${s.framing} ${s.action}`, speaks: speakers.has(a.who), names: personWords, v1 }); if (t) put(S, 'acting', t, [`shots[${i}].acting[${j}]`, 'performance-dna']); });
    };
    const emitPosture = () => {
      // One sentence for everyone whose posture must be said in this shot ("Amelia Novak and Adrian Thorne are standing.").
      const postureNow = new Map();
      if (perf && x) for (const w of visibleIn(s)) {
        if (postured.has(w) || s.shot_type === 'close') continue;
        const c = (s.cast || []).find((y) => y.who === w);
        if (c && !['face', 'body'].includes(c.read)) continue;
        const st = x.before?.people?.[w]; if (!st?.posture) continue;
        postured.add(w);
        if ((x.playing || []).some((id) => byId.get(id)?.who === w && ['posture', 'anchor', 'scene_presence'].includes(byId.get(id)?.attr))) continue;
        const zone = st.zone ?? slice.anchor_zones?.[st.anchor] ?? null;
        const seatP = seatDefault(zone, st.anchor, perf.seatZones || SEAT_ZONES);
        const dflt = seatP === null ? null : seatP ? 'sitting' : 'standing';
        if (st.posture === dflt || !POSTURE_IS[st.posture]) continue;
        const first = callName(nameOf(w), w);
        if (new RegExp(`\\b${first}\\b[^.;]{0,40}\\b(stands?|standing|sits?|sitting|seated|kneels?|kneeling|lies|lying)\\b`, 'i').test(`${s.framing} ${s.action} ${s.performance || ''}`)) continue;
        if (!postureNow.has(st.posture)) postureNow.set(st.posture, []);
        postureNow.get(st.posture).push([w, st]);
      }
      for (const [pz, list] of postureNow) {
        const names = list.map(([w]) => nameOf(w));
        const verb = POSTURE_IS[pz].replace(/^is /, list.length > 1 ? 'are ' : 'is ');
        put(S, 'posture', `${joinNames(names)} ${verb}.`, list.map(([w, st]) => lev(st, 'posture') || `ledger:${w}.posture@shot ${i + 1}`), { asserts: list.map(([w]) => A(w, 'posture', pz, `shot:${i + 1}`)) });
      }
    };
    const emitNotes = () => {
      // (os) a note the shot's own action already says is not printed twice.
      const said = new Set(contentWords(s.action || ''));
      const dup = (t) => { const w = contentWords(t).filter((x) => x.length > 3); const n = w.filter((x) => said.has(x)).length; return n >= 3 && n / w.length >= 0.75; };
      for (const [k, x, t] of beatNotes.get(i) || []) if (!(os && dup(t))) put(S, 'action', sentenceEnd(cap(noDot(t))), [`contract.fixed[${k}]${t === x.text ? '' : '.state'} (beat ${x.beat}${x.until_beat ? `-${x.until_beat}` : ''})`]);
    };
    // An object can be turned to someone (a phone, a page: prop); words in the air or on a wall are seen by them (os).
    const toward = (d, sd) => (!sd.faces ? '' : os && !d.prop ? `, seen by ${nameOf(sd.faces)},` : `, turned to ${nameOf(sd.faces)},`);
    const emitDisplay = () => {
      // Display as data (2026-11-30): which side of a screen, page or photo the camera sees, and what it shows.
      // A shot whose own words already put the caption's words on screen does not get them twice (two captions).
      const capNorm = (t) => String(t || '').toLowerCase().replace(/["“”']/g, '').replace(/\s+/g, ' ').trim();
      for (const d of (captionsAt.get(i) || []).filter((x) => !capNorm(`${s.framing} ${s.action}`).includes(capNorm((String(x.shows).match(/["“]([^"”]+)["”]/) || [])[1] || noDot(x.shows))))) put(S, 'display', `Caption laid over the picture: ${noDot(d.shows)}.`, [`contract.displays ${d.id} caption (beat ${d.beat})`]);
      for (const [j, sd] of (s.display || []).entries()) {
        const d = displays.get(sd.id); if (!d || d.caption === true) continue;
        const trace = [`shots[${i}].display[${j}]`, `contract.displays ${d.id} (beat ${d.beat})`];
        if (sd.side === 'back') { put(S, 'display', sd.faces ? `${cap(noDot(d.surface))} is turned to ${nameOf(sd.faces)}; the camera sees only its plain back.` : `${cap(noDot(d.surface))} is turned away from the camera; the camera sees only its plain back.`, trace); continue; }
        // The content is printed once per clip; a later shot of the same display says only that it is still shown.
        if (shownDisplays.has(d.id)) { put(S, 'display', `${cap(noDot(d.surface))}${toward(d, sd)} still shows the same.`, trace); continue; }
        shownDisplays.add(d.id);
        const car = v1 && d.carrier ? resolution.images.find((q) => q.bindings.includes(d.carrier)) : null;
        put(S, 'display', `${cap(noDot(d.surface))}${car ? ` (${SLOT(car.slot)})` : ''}${toward(d, sd)} shows ${bindNames(noDot(d.shows), d.depicts || [])}.`, [...trace, ...(d.depicts || []).map((w) => `binding:${binding(w)?.image ?? w}`)]);
      }
    };
    const emitFacing = () => {
      // facing: the person and the target are both in this shot, and the shot does not say it itself.
      const prose = `${s.framing} ${s.action} ${s.performance || ''}`;
      for (const w of visibleIn(s)) {
        const p = x?.before?.people?.[w]; const m = FACING.exec(p?.facing || '');
        // The facing is the state BEFORE the shot: a shot in which this person turns, moves to another anchor,
        // enters or leaves (an event of theirs plays here) changes it, so printing it would contradict the action.
        if (!m || (x.playing || []).some((id) => byId.get(id)?.who === w && ['facing', 'anchor', 'scene_presence'].includes(byId.get(id)?.attr))) continue;
        const target = m[2]; const word = idWords(target).split(' ').pop();
        const at = x.before.props?.[target]?.at;
        const visibleAnchors = s.environment_view ? loc?.views?.[s.environment_view]?.visible_anchors || [] : [];
        const inShot = (s.props || []).some((q) => q.id === target) || new RegExp(`\\b${word}\\b`, 'i').test(`${s.framing} ${s.action}`) || visibleAnchors.includes(target) || (!!at && visibleAnchors.includes(at));
        const said = new RegExp(`\\b(behind|back to|facing|faces|before|in front of)\\b[^.;]{0,30}\\b${word}\\b|\\b${word}\\b[^.;]{0,30}\\b(behind|before|in front of)\\b`, 'i').test(prose);
        if (!inShot || said) continue;
        put(S, 'facing', m[1] === 'away_from' ? `${nameOf(w)}'s back is turned to ${nounOf(target)}.` : `${nameOf(w)}'s body is turned toward ${nounOf(target)}.`, [lev(p, 'facing') || `ledger:${w}.facing@shot ${i + 1}`], { asserts: [A(w, 'facing', p.facing, `shot:${i + 1}`)] });
      }
    };
    if (perf && os) { emitPosture(); emitFacing(); emitNotes(); emitAction(); emitDisplay(); } else if (perf) { emitPosture(); emitFacing(); emitDisplay(); emitNotes(); emitAction(); } else { emitAction(); emitPosture(); emitNotes(); emitDisplay(); emitFacing(); }
    if (s.sfx?.length) put(S, 'action', `<${s.sfx.join(', ')}>`, [`shots[${i}].sfx`]);
    if (cut) holdSentences(S, s, x, i);
    for (const [j, d] of (s.dialogue || []).entries()) {
      const line = seg.lines.find((l) => l.beat === d.beat);
      const spk = line.speaker;
      const inFrame = (s.cast || []).some((c) => c.who === spk && c.read !== 'offscreen');
      const tag = line.channel === 'voiceover' || line.channel === 'on_phone' ? ' (V.O.)' : inFrame ? '' : ', off screen';
      const vw = perf ? voiceWords(d.voice) : '';
      // PAM 23/12/2026: a line said together (ingest `together`) names every voice; the format "<names>'s line" stays
      // the one SpeechFit and the dialogue lock read.
      const voices = line.together?.length ? `${joinNames([spk, ...line.together].map((w) => nameOf(w)))}'s line, said together in one voice` : `${nameOf(spk)}'s line`;
      put(S, 'dialogue', `${voices}${tag} (${d.emotion}${vw ? `; ${vw}` : ''}): {${d.sentences.map((k) => line.sentences[k - 1]).join(' ')}}`, [`script beat ${d.beat} sentences ${d.sentences.join(',')}`, `shots[${i}].dialogue[${j}].emotion`, ...(vw ? [`shots[${i}].dialogue[${j}].voice`] : [])], { join: '\n' });
    }
    // S2: a line heard over someone else's face; that face listens and does not mouth the words.
    if (cut) {
      const spk = new Set((s.dialogue || []).map((d) => seg.lines.find((l) => l.beat === d.beat)?.speaker).filter(Boolean));
      const heard = [...spk].some((w) => !(s.cast || []).some((c) => c.who === w && c.read !== 'offscreen'));
      const co = new Set((s.dialogue || []).flatMap((d) => seg.lines.find((l) => l.beat === d.beat)?.together || []));
      const listeners = (s.cast || []).filter((c) => c.read === 'face' && !spk.has(c.who) && !co.has(c.who) && !NON_NAMED.test(c.who)).map((c) => c.who);
      if (heard && listeners.length) put(S, 'acting', `${joinNames(listeners.map((w) => callName(nameOf(w), w)))} ${listeners.length === 1 ? 'listens' : 'listen'} in silence, a natural reaction, no lip-sync.`, [`shots[${i}].cast`, `shots[${i}].dialogue`]);
    }
    if (!os && isEnd(s, i, n)) put(S, 'end', `End: ${sentenceEnd(s.end_state)}`, [`shots[${i}].end_state`, i === n - 1 ? 'printed: last shot' : 'printed: end_print'], { join: '\n' });
    if (x?.completes?.length && !lean) nowSentences(S, x, i);
    if (os && i === n - 1 && !lean) endFromLedger(S, i);
    if (perf && cut) {
      // Lean camera line (cut v1, 2026-12-11): the spot is said in full the first time the clip uses it and as "same
      // spot as shot N" after; "looking at X" is left out when X is the shot's own subject (its framing names them),
      // keeping only up or down; "still", the default of almost every shot, is said once in the summary. Where the
      // camera stands is never dropped: the hand prompt that dropped it put people in the wrong places (S6).
      const move = STILL.test(noDot(s.camera || '')) ? '' : noDot(s.camera || '');
      if (!move) stillShots++;
      let spot = '';
      if (camParts) {
        const k = camSpots.get(camParts.where);
        if (k) spot = `same spot as shot ${k}`; else { camSpots.set(camParts.where, i + 1); spot = camParts.where; }
        if (camParts.lens) spot = `${spot}, ${camParts.lens}`;
        const view = resolution.images.find((q) => q.kind === 'camera' && binding(q.bindings[0])?.cam_shots?.includes(i + 1));
        if (view) spot = `${spot}, the view of ${SLOT(view.slot)}`;
        const own = camParts.toward.every((tw) => String(tw).startsWith('CHAR-') && wordIn(callOf(tw), s.framing));
        const look = own ? (camParts.dir === 'at' ? '' : `looking ${camParts.dir.replace(/ at$/, '')}`) : `looking ${camParts.dir} ${camParts.target}`;
        spot = [spot, look].filter(Boolean).join(', ');
      }
      const body = [move, spot, ...(camParts?.sides?.length ? [camParts.sides.join(', ')] : [])].filter(Boolean).join('; ');
      if (body) put(S, 'camera', `Camera: ${body}.`, [`shots[${i}].camera`, ...(camParts ? [`shots[${i}].cam`, `spec:${loc.id} ground`] : [])], { join: '\n' });
    } else if (perf) put(S, 'camera', camLine && /^Camera /.test(camLine) ? `Camera: ${noDot(s.camera)}; ${camLine.replace(/^Camera /, '')}` : `Camera: ${noDot(s.camera)}.${camLine ? ` ${camLine}` : ''}`, [`shots[${i}].camera`, ...(camLine ? [`shots[${i}].cam`, `spec:${loc.id} ground`] : [])], { join: '\n' });
  });

  if (cut && perf && stillShots) { const sm = ir.sections.find((x) => x.key === 'summary')?.sentences[0]; if (sm) { sm.text += ' The camera is still unless a shot says it moves.'; sm.trace.push('shots[].camera (still)'); } }

  // C3 G3: End = what changed in this segment for the objects it needs (plan rev 2 §10.1), from the ledger, with asserts.
  function endFromLedger(S, i) {
    const at = `after:${i + 1}`; const cl = [];
    for (const pid of shownProps) {
      const a = slice.start?.props?.[pid]; const z = slice.end?.props?.[pid]; if (!z || z.holder === null) continue;
      const same = a && a.holder === z.holder && (a.at ?? null) === (z.at ?? null) && (a.state ?? null) === (z.state ?? null) && (a.carry ?? null) === (z.carry ?? null);
      if (same) continue;
      // Already said in this same last shot (its Now: line asserts this end state): not said twice.
      const nowA = S.sentences.filter((s) => s.kind === 'now').flatMap((s) => s.asserts || []).filter((x) => x.who === pid && x.at === at);
      const has = (attr, v) => v == null || nowA.some((x) => x.attr === attr && x.value === v);
      if (nowA.length && has('holder', z.holder) && has('at', z.at) && has('state', z.state) && has('carry', z.carry)) continue;
      const words = z.holder === 'ground' ? (!z.at && isFixture(pid) ? `${nounOf(pid)} is ${hv(z.state || 'in its place')}` : `${nounOf(pid)} ${z.at ? (String(z.at).startsWith('PROP-') ? `is ${inProp(z.at)}` : propAt(pid, z.at)) : `${restOf(pid)} on the ground`}`)
        : z.holder === 'offscreen' ? `${nounOf(pid)} is gone` : (z.state === 'worn' || z.carry === 'worn') ? `${nameOf(z.holder)} wears ${nounOf(pid)}${wornHow(pid, z.holder)}` : `${nameOf(z.holder)} has ${nounOf(pid)}${carryWords(z.carry)}`;
      cl.push([words, [`ledger:${pid}@end`], [A(pid, 'holder', z.holder, at), ...(z.at ? [A(pid, 'at', z.at, at)] : []), ...(z.state ? [A(pid, 'state', z.state, at)] : []), ...(z.carry ? [A(pid, 'carry', z.carry, at)] : [])]]);
    }
    const note = shots[i]?.end_note ? noDot(shots[i].end_note) : '';
    if (!cl.length && !note) return;
    cl.forEach(([text, trace, asserts], k) => S.sentences.push({ kind: 'end', text: `${k === 0 ? `End: ${cap(text)}` : text}${k === cl.length - 1 && !note ? '.' : ''}`, join: k === 0 ? '\n' : '; ', trace, asserts }));
    if (note) S.sentences.push({ kind: 'end', text: `${cl.length ? '' : 'End: '}${cl.length ? note : cap(note)}.`, join: cl.length ? '; ' : '\n', trace: [`shots[${i}].end_note`] });
  }

  function nowSentences(S, x, i) {
    const evs = x.completes.map((id) => byId.get(id)).filter(Boolean);
    const order = [...new Set(evs.map((e) => e.who))];
    const out = [];
    // Several people or objects ending in one place: the place is named once, then "there" (F6).
    let lastPlace = null; let placed = 0;
    const placeOf = (anchor, phrase) => { placed++; const t = anchor === lastPlace && !phrase ? 'there' : anchorText(anchor); lastPlace = phrase ? null : anchor; return t; };
    for (const w of order) {
      const placedBefore = placed;
      const mine = evs.filter((e) => e.who === w);
      const trace = mine.map((e) => `event:${e.event_id}`); const at = `after:${i + 1}`;
      if (mine[0].kind === 'prop') {
        const st = x.after.props?.[w]; if (!st || st.holder === null) continue;
        // C3 G3: an object its holder comes in with is said in that arrival ("has come in ... with X"), not twice.
        if (os && ['hand', 'both_hands', 'lap', 'eye'].includes(st.carry) && evs.some((e) => e.who === st.holder && e.attr === 'scene_presence' && x.after.people?.[st.holder]?.presence === 'present')) continue;
        const end = slice.end?.props?.[w];
        const stays = !!end && end.holder === st.holder && (end.at ?? null) === (st.at ?? null) && (resolution.transitions || []).some((t) => t.kind === 'location' && (t.events || []).some((id) => trace.includes(`event:${id}`)));
        const stateEv = mine.some((e) => e.attr === 'state') && st.state;
        const fixed = st.holder === 'ground' && !st.at && isFixture(w);
        // A fixture in its own place: only its state changes (F3). A worn object is worn, not held (F4).
        // (positive words only: no "no longer", the prompt keeps negatives for audio and subtitles, L8)
        const what = fixed ? (stateEv ? `${nounOf(w)} is now ${hv(st.state)}` : `${nounOf(w)} is in its place`)
          : st.holder === 'ground' ? `${nounOf(w)} ${st.at ? (String(st.at).startsWith('PROP-') ? `is ${inProp(st.at)}` : (selfAt(w, st.at) || `${restOf(w)} ${placeOf(st.at)}`)) : `${restOf(w)} on the ground`}`
          : st.holder === 'offscreen' ? `${nounOf(w)} is gone` : (st.state === 'worn' || st.carry === 'worn') ? `${nameOf(st.holder)} wears ${nounOf(w)}${wornHow(w, st.holder)}` : `${nameOf(st.holder)} has ${nounOf(w)}${carryWords(st.carry)}${st.at && String(st.at).startsWith('PROP-') ? ` ${inProp(st.at)}` : ''}`;
        const lightNow = os && stateEv ? (contract.location?.light_by_state || []).find((l) => l?.when?.[w] === st.state)?.text : null;
        const stateBit = stateEv && !fixed && st.state !== 'worn' ? `, ${hv(st.state)}` : '';
        out.push([[`${what}${stateBit}${lightNow ? `: ${noDot(lightNow)}` : ''}${stays ? ', and stays so to the end' : ''}`, trace, [A(w, 'holder', st.holder, at), ...(st.at ? [A(w, 'at', st.at, at)] : []), ...(stateEv ? [A(w, 'state', st.state, at)] : []), ...(os && st.carry ? [A(w, 'carry', st.carry, at)] : [])]]]);
        if (placed === placedBefore) lastPlace = null;
        continue;
      }
      const after = x.after.people?.[w]; if (!after) continue;
      const attrs = new Set(mine.map((e) => e.attr)); const cl = [];
      if (attrs.has('scene_presence')) {
        if (after.presence === 'present' && after.side === 'beyond') cl.push([beyondWords(w, after), trace, [A(w, 'presence', 'present', at), A(w, 'anchor', after.anchor, at)]]);
        else if (after.presence === 'present') {
          const aph = phraseOk(after.anchor, after.phrase);
          cl.push([`${nameOf(w)} has come in and ${verbOf(after.posture)}${after.anchor ? ` ${placeOf(after.anchor, aph)}` : ''}${aph ? `, ${noDot(aph)}` : ''}`, trace, [A(w, 'presence', 'present', at), ...(after.anchor ? [A(w, 'anchor', after.anchor, at)] : []), ...(after.posture ? [A(w, 'posture', after.posture, at)] : [])]]);
          if (facingText(after.facing)) cl.push([facingText(after.facing), trace, [A(w, 'facing', after.facing, at)], 'facing']);
          // C3 G3: a person who comes in holding something visibly comes in with it.
          if (os) for (const [pid, st] of Object.entries(x.after.props || {})) if (st?.holder === w && ['hand', 'both_hands', 'lap', 'eye'].includes(st.carry)) cl.push([`with ${carried(pid, st)}`, trace, [A(pid, 'holder', w, at), A(pid, 'carry', st.carry, at)]]);
        } else cl.push([`${nameOf(w)} has left`, trace, [A(w, 'presence', 'absent', at)]]);
      } else if (attrs.has('anchor') || attrs.has('posture')) {
        const mph = phraseOk(after.anchor, after.phrase);
        cl.push([`${nameOf(w)} ${verbOf(after.posture)}${attrs.has('anchor') && after.anchor ? ` ${placeOf(after.anchor, mph)}${mph ? `, ${noDot(mph)}` : ''}` : ''}`, trace, [...(attrs.has('anchor') ? [A(w, 'anchor', after.anchor, at)] : []), ...(attrs.has('posture') && after.posture ? [A(w, 'posture', after.posture, at)] : [])]]);
      }
      if (attrs.has('facing') && !attrs.has('scene_presence') && facingText(after.facing)) cl.push([cl.length ? facingText(after.facing) : `${nameOf(w)}, ${facingText(after.facing)}`, trace, [A(w, 'facing', after.facing, at)], 'facing']);
      const hide = coveredAttrs(spec, w, after.appearance);
      const app = [...attrs].filter((a) => !['scene_presence', 'anchor', 'posture', 'facing'].includes(a) && !hide.has(a));
      if (app.length) {
        const stays = app.every((a) => (slice.end?.people?.[w]?.appearance?.[a] ?? null) === (after.appearance?.[a] ?? null));
        const tail = stays ? ', and stays so to the end' : '';
        const asserts = app.map((a) => A(w, `appearance.${a}`, after.appearance?.[a], at));
        const r = resolveCharacter(spec, w, after, x.after.props, overrides);
        // (os) A change back to the base look in a clip that binds another look: the base image is not attached, so
        // the words come from the base look's own phrase. Without one the prompt could print only the value token
        // ("outfit is now swan"): the gap goes back to references.json (B11), never a token in a rendered prompt.
        const basePhrase = os && r.key === 'base' && binding(w)?.look?.key !== 'base' ? (spec?.characters || []).find((c) => c.id === w)?.looks?.find((l) => l.key === 'base')?.phrase : null;
        const phrase = r.key === 'base' ? basePhrase : r.phrase;
        const phraseOk = r.key && phrase && app.every((a) => (r.depicts || {})[a] === after.appearance?.[a]);
        if (phraseOk) cl.push([`${cl.length ? 'now ' : `${nameOf(w)} is now `}${noDot(phrase)}${tail}`, trace, asserts]);
        else if (os && r.key === 'base' && binding(w)?.look?.key === 'base') cl.push([`${cl.length ? 'now ' : `${nameOf(w)} is now `}dressed as in ${nameOf(w)}'s reference image${tail}`, trace, asserts]);
        else {
          if (os) (ir.look_gaps ||= []).push({ who: w, look: r.key, attrs: app.map((a) => `${a}=${after.appearance?.[a]}`) });
          cl.push([`${app.map((a, k) => `${k === 0 ? `${nameOf(w)}'s` : 'and'} ${hv(a)} is now ${hv(after.appearance?.[a])}`).join(', ')}${tail}`, trace, asserts]);
        }
      }
      if (cl.length) out.push(cl);
      if (placed === placedBefore) lastPlace = null; // a clause with no place in between: name the next place again
    }
    out.forEach((cl, gi) => cl.forEach(([text, trace, asserts, kind], ci) => {
      const first = gi === 0 && ci === 0; const last = gi === out.length - 1 && ci === cl.length - 1;
      S.sentences.push({ kind: kind || 'now', text: `${first ? `Now: ${cap(text)}` : text}${last ? '.' : ''}`, join: first ? '\n' : ci === 0 ? '; ' : ', ', trace, ...(asserts?.length ? { asserts } : {}) });
    }));
  }

  // 6. Throughout: light, stateless scenery (contract.fixed), who speaks; 7. audio tail.
  // PAM 23/12/2026 (IDEA_21_12_01 EP14-S7 "only Claire speaks" for a line Claire, Grant and Madison say together):
  // the voices of a line said together are speakers too, not closed mouths.
  const speakers = [...new Set(seg.lines.filter((l) => !l.channel).flatMap((l) => [l.speaker, ...(l.together || [])]))];
  const seen = new Set(shots.flatMap((s) => (s.cast || []).filter((c) => ['face', 'body'].includes(c.read)).map((c) => c.who)));
  const voiced = heard.filter((x) => x.who && seen.has(x.who) && !speakers.includes(x.who));
  const silent = [...seen].filter((id) => !speakers.includes(id) && !voiced.some((x) => x.who === id));
  const voicedWords = voiced.map((x) => `${nameOf(x.who)}'s mouth moves only for ${noDot(x.sound)}`).join('; ');
  let who = '';
  if (lean) who = speakers.length ? `only ${joinNames(speakers.map((s) => nameOf(s)))} speak${speakers.length === 1 ? 's' : ''}` : '';
  else if (speakers.length) {
    who = `only ${joinNames(speakers.map((s) => nameOf(s)))} speak${speakers.length === 1 ? 's' : ''}`;
    if (voiced.length) who += `; ${voicedWords}`;
    if (silent.length) who += `${voiced.length ? ';' : ','} and ${joinNames(silent.map((s) => `${nameOf(s)}'s`))} ${silent.length === 1 ? 'mouth stays' : 'mouths stay'} closed`;
  } else if (voiced.length) who = `nobody speaks; ${voicedWords}${silent.length ? '; every other mouth stays closed' : ''}`;
  else if (silent.length) who = 'nobody speaks, and every mouth stays closed';
  // PAM 21/12/2026 (tEST2 EP01-S2-C): "only Clara speaks" in a clip with the announcer's V.O. lines read as a contradiction;
  // the model filled the end with announcer gibberish. A voice heard over a speaker or a phone is named, with its limit.
  const voOnly = os ? [...new Set(seg.lines.filter((l) => l.channel && !speakers.includes(l.speaker)).map((l) => l.speaker))] : [];
  if (voOnly.length) {
    const vw = `${joinNames(voOnly.map((s) => nameOf(s)))}'s voice is heard only for the lines written for ${voOnly.length === 1 ? 'it' : 'them'}, word for word, once each`;
    who = who ? (who.startsWith('nobody speaks') ? `${vw}; ${who.replace(/^nobody speaks[,;]?\s*/, '')}` : `${who}, on screen; ${vw}`) : vw;
  }
  // A screen, page or photo of this segment shows only what a shot prints (the location board may show other content).
  const dspRest = displays.size ? 'screens, pages and photos show only what a shot says they show' : '';
  // C3 G3: a light that depends on a source whose state changes inside this segment is never stated for the whole segment.
  const steadyLight = os ? (contract.location?.light_by_state || []).filter((l) => Object.entries(l?.when || {}).every(([pid, v]) => slice.start?.props?.[pid]?.state === v && slice.end?.props?.[pid]?.state === v && !(slice.events || []).some((e) => e.kind === 'prop' && e.who === pid))).map((l) => l.text) : [];
  // G5 repair (Owner 2026-12-02): a montage in more than one location states light and ambience per place, never one
  // place's light and sound for the whole clip.
  const usedPlaces = os && Array.isArray(contract.places) ? contract.places.filter((pl) => shots.some((s) => s.place === pl.id)) : [];
  // Another time is another place for light and scenery even on the same location id: the scene's light and its fixed
  // scenery hold only for now.
  const otherTime = usedPlaces.some((pl) => pl.when);
  const perPlace = new Set(usedPlaces.map((pl) => pl.location)).size > 1 || otherTime;
  const placeLabel = (pl) => { const L = (spec?.locations || []).find((l) => l.id === pl.location); return placeWords(pl.desc || (otherTime && !pl.when ? `the ${String(L?.name || L?.place || '').replace(/^(a|an|the) /i, '')}` : '') || pl.id); };
  // A place in another time states only its own light: never the present location's (a memory is not lit by today's sun).
  const placeLight = perPlace ? `Light: ${usedPlaces.map((pl) => [pl, noDot(pl.light || (pl.when ? '' : (spec?.locations || []).find((l) => l.id === pl.location)?.light || ''))]).filter(([pl, l]) => l || !pl.when).map(([pl, l]) => `at ${placeLabel(pl)}, ${l}`).join('; ')}` : null;
  const fixedNow = (Array.isArray(contract.fixed) ? contract.fixed.filter((x) => typeof x === 'string') : []).map((x) => noDot(x));
  const nowPlaces = usedPlaces.filter((pl) => !pl.when);
  const fixedLine = otherTime && fixedNow.length ? (nowPlaces.length ? `in the present only (${nowPlaces.map((pl) => placeLabel(pl)).join(', ')}): ${fixedNow.map((x) => x.charAt(0).toLowerCase() + x.slice(1)).join('; ')}` : null) : null;
  // PAM 23/12/2026 (IDEA_19_12_01 EP02-S1-C): a night scene in a room whose location image had a daylit window showed day
  // in the window and night through the open door. A night scene (no other time in the clip) says what every window and
  // door shows outside.
  const nightOut = !otherTime && /\b(night|nighttime|midnight|after dark)\b/i.test(contract.location.light || '') && !/\b(daylight|sunlight|sunlit|morning|afternoon)\b/i.test(contract.location.light || '')
    ? 'outside every window and open door it is the same dark night, never daylight' : null;
  const thr = [placeLight || contract.location.light, nightOut, ...steadyLight, ...(otherTime ? (fixedLine ? [fixedLine] : []) : fixedNow), dspRest, who].filter(Boolean).map((v) => v.replace(/\.$/, ''));
  let throughout = `Throughout: ${thr.join('; ')}.`;
  if (perPlace && usedPlaces.every((pl) => pl.ambience?.length)) throughout += ` Ambience: ${usedPlaces.map((pl) => `at ${placeLabel(pl)} <${pl.ambience.join(', ')}>`).join('; ')}.`;
  else if (plan.audio?.ambience?.length) throughout += ` Ambience: <${plan.audio.ambience.join(', ')}>.`;
  if (film.texture_line) throughout += ` ${film.texture_line}`;
  put(sec('throughout'), 'throughout', throughout, ['contract.location.light', 'contract.fixed', ...(dspRest ? ['contract.displays'] : []), 'non-speakers from shots.cast vs lines', 'shots.audio.ambience', 'film.texture_line']);
  if (noMusic && !lean) put(sec('audio_tail'), 'audio', heard.length ? `Audio again: dialogue, ambience and ${heardWords} only, no score; no subtitles.` : AUDIO_NONE_TAIL, ['film.audio', ...(heard.length ? ['shots.audio.source'] : [])]);

  for (const s of ir.sections) { for (const x of s.sentences) x.trace = [...new Set(x.trace)]; s.text = s.sentences.map((x, k) => (k ? x.join : '') + x.text).join(''); }
  const text = ir.sections.map((s) => s.text).join('\n\n') + '\n';
  ir.chars = text.length;
  ir.words = text.split(/\s+/).filter(Boolean).length;
  ir.fixed_chars = ir.sections.filter((s) => !s.key.startsWith('shot')).reduce((a, s) => a + s.text.length, 0);
  ir.continuity_chars = ir.sections.flatMap((s) => s.sentences).filter((x) => CONTINUITY_KINDS.includes(x.kind)).reduce((a, x) => a + x.text.length, 0);
  // V1 (Đ7, a measure, not a rule): how much each shot asks per second, and the room left after the last line.
  if (v1) {
    const wps = film.speech_wps || 2.6;
    ir.load = shots.map((s, k) => { const sec = ir.sections.find((x) => x.key === `shot${k + 1}`); const w = (sec?.sentences || []).filter((x) => ['action', 'acting', 'display', 'posture', 'facing'].includes(x.kind)).reduce((a, x) => a + x.text.split(/\s+/).length, 0); const d = Math.max(0.5, s.t[1] - s.t[0]); return { shot: k + 1, s: d, words: w, words_per_s: Math.round((w / d) * 10) / 10 }; });
    const li = shots.map((s, k) => ((s.dialogue || []).length ? k : -1)).filter((k) => k >= 0).pop();
    if (li != null) { const s = shots[li]; const w = (s.dialogue || []).reduce((a, d) => a + d.sentences.map((q) => seg.lines.find((l) => l.beat === d.beat)?.sentences[q - 1] || '').join(' ').split(/\s+/).length, 0); const end = shots[n - 1].t[1]; ir.after_last_line_s = Math.round((end - (s.t[0] + w / wps)) * 10) / 10; }
  }
  return { ir, text };
}

// B10 (reconciliation §3.1): a code check of the compiler's own IR. It finds (1) a sentence with no kind or an
// unknown kind, (2) a continuity sentence with no trace to an event, the ledger, a binding, the Resolver, a
// decision or the spec, (3) two state sentences that say different things about one person or object at one
// time, (4) a state sentence that disagrees with the ledger at its time, (5) a covered attribute printed as
// visible outside the board's own phrase. Without `slice` / `expected` / `spec` only (1)–(3) run.
export function checkIR(ir, { slice = null, expected = null, spec = null } = {}) {
  const E = [];
  const where = (s, k) => `segments/${ir.segment}/prompt.ir.json ${s.key}[${k}]`;
  for (const g of ir.look_gaps || []) E.push(issue('B11', `references/references.json characters ${g.who} looks[${g.look}].phrase`, `${ir.segment} shows ${g.who} change to look "${g.look}" (${g.attrs.join(', ')}) while the clip binds another look of ${g.who}: that image is not attached, so the prompt needs the look in words. Give looks[${g.look}].phrase (what the look shows: garments, colours, hair), as for any other look.`));
  const seen = new Map();
  const snapsAt = (at) => {
    if (!slice?.start) return null;
    if (at === 'start') return [slice.start];
    const [kind, n] = String(at).split(':'); const sh = expected?.shots?.[Number(n) - 1];
    if (!sh) return null;
    return kind === 'after' ? [sh.after] : [sh.before, sh.after];
  };
  const valueIn = (snap, a) => {
    if (String(a.who).startsWith('PROP-')) { const p = snap.props?.[a.who]; return p ? (a.attr === 'holder' ? p.holder : a.attr === 'at' ? p.at ?? null : a.attr === 'carry' ? p.carry ?? null : p.state ?? null) : undefined; }
    const p = snap.people?.[a.who]; if (!p) return undefined;
    if (a.attr === 'presence') return p.presence;
    if (a.attr.startsWith('appearance.')) return p.appearance?.[a.attr.slice(11)] ?? null;
    return p[a.attr] ?? null;
  };
  for (const s of ir.sections || []) (s.sentences || []).forEach((x, k) => {
    const said = String(x.text).slice(0, 70);
    if (!IR_KINDS.includes(x.kind)) E.push(issue('B10', where(s, k), `sentence "${said}" has ${x.kind ? `unknown kind "${x.kind}"` : 'no kind'}`));
    if (CONTINUITY_KINDS.includes(x.kind) && !(Array.isArray(x.trace) && x.trace.some((t) => TRACE_RE.test(String(t))))) E.push(issue('B10', where(s, k), `${x.kind} sentence "${said}" has no trace to an event, the ledger, a binding, the Resolver, a decision or the spec`));
    for (const a of x.asserts || []) {
      const key = `${a.who}|${a.attr}|${a.at}`; const prev = seen.get(key);
      if (prev && prev.value !== a.value) E.push(issue('B10', where(s, k), `two states for ${a.who} ${a.attr} at ${a.at}: "${prev.value}" (${prev.where}) and "${a.value}"`));
      else if (!prev) seen.set(key, { value: a.value, where: where(s, k) });
      const snaps = snapsAt(a.at);
      if (!snaps) continue;
      const vals = snaps.map((q) => valueIn(q, a)).filter((v) => v !== undefined);
      if (vals.length && !vals.includes(a.value)) E.push(issue('B10', where(s, k), `"${said}" says ${a.who} ${a.attr} = ${a.value} at ${a.at}; the ledger has ${[...new Set(vals)].join(' / ')}`));
      if (spec && x.kind !== 'binding_state' && a.attr.startsWith('appearance.') && coveredAttrs(spec, a.who, snaps[snaps.length - 1].people?.[a.who]?.appearance).has(a.attr.slice(11))) E.push(issue('B10', where(s, k), `${a.who} ${a.attr.slice(11)} is covered at ${a.at} (occludes) but is printed as visible`));
    }
  });
  return E;
}

export function traceMarkdownV11(ir) {
  const out = [`# Trace ${ir.segment} (prompt-ir/2, Continuity V1.1)`, '', `${ir.chars} characters, ${ir.words} words; fixed part ${ir.fixed_chars}; continuity sentences ${ir.continuity_chars} (${ir.chars ? ((ir.continuity_chars / ir.chars) * 100).toFixed(1) : 0} %).`, '',
    '| Slot | Image | Entity | Kind | Class | Layout | Bindings |', '| --- | --- | --- | --- | --- | --- | --- |',
    ...ir.bindings.map((b) => `| ${b.slot} | ${b.image_id ?? '(board needed)'} | ${b.entity} | ${b.kind} | ${b.class} | ${b.layout ?? ''} | ${b.bindings.join(', ')} |`), ''];
  if (ir.resolution.converted_to_text.length) out.push(`Converted to text: ${ir.resolution.converted_to_text.map((c) => `${c.id} (${c.reason})`).join('; ')}.`);
  if (ir.resolution.dropped.length) out.push(`Dropped: ${ir.resolution.dropped.map((d) => `${d.id} (${d.reason})`).join('; ')}.`);
  if (ir.resolution.covered.length) out.push(`Carried by a board (no slot): ${ir.resolution.covered.map((c) => `${c.id} in ${c.by}`).join('; ')}.`);
  out.push('');
  for (const s of ir.sections) {
    out.push(`## ${s.key}`, '');
    for (const x of s.sentences) out.push(`- \`${x.kind}\` ${x.text.replace(/\n/g, ' ')}`, `  ← ${(x.trace || []).join(' · ')}${x.asserts ? ` · asserts ${x.asserts.map((a) => `${a.who}.${a.attr}=${a.value}@${a.at}`).join(', ')}` : ''}`);
    out.push('');
  }
  return out.join('\n');
}
