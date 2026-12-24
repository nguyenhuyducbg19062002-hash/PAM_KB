// M6 Adaptive Shot & Cut Plan: structural validator + brief. The plan itself is LLM-written.
// Contradiction rules live in lint.mjs; this module only checks shape and references.
import { issue, words, sentences, norm, FILM_SET } from './util.mjs';
import { presentAt, displaysIn } from './contract.mjs';
import { cameraShape, CAM_HEIGHTS } from './camera.mjs';
import { cutOn } from './objstate.mjs';

export const HOW = ['main', 'background', 'camera_beat', 'continued', 'offscreen_sound'];
export const READ = ['face', 'body', 'back', 'blurred', 'offscreen'];
const CUTS = ['hard', 'match', 'dialogue', 'end'];
const TEXT_FIELDS = ['purpose', 'framing', 'camera', 'action'];
// SP-NARR (PAM 21/12/2026, tEST2 EP01-S3-C): the script's "For the first time he looks old." went into a shot's action
// and Seedance spoke it as Victor's line ("…he looks his age, vulnerable and lost"). The printed fields of an
// object_state plan hold only what the camera sees; quoted words (a sign, a screen) are not checked.
const NARR_FIELDS = ['framing', 'action', 'performance', 'end_note'];
const NARR = [
  /\bfor the (?:first|last) time\b/i,
  /\b(?:looks?|seems?|appears?)\s+(?:so\s+|suddenly\s+|very\s+)?(?:old|older|young|younger|(?:his|her|their) age|vulnerable|lost|small|defeated|broken)(?![\w-])/i,
  /\b(?:remembers?|recalls?|reali[sz]es?|wonders?|understands?|thinks?\s+(?:of|about|that|back))\b/i,
  /\bwe\s+(?:see|hear|feel|realise|realize|understand)\b/i,
];
export function narratorWords(text) {
  const t = String(text || '').replace(/"[^"]*"|“[^”]*”|\{[^}]*\}/g, ' ');
  for (const re of NARR) { const m = re.exec(t); if (m) return m[0]; }
  return null;
}

export const PROP_READ = ['detail', 'present'];
// Continuity V1.1 (shot-plan/2): what a shot adds beyond shot-plan/1.
export const SHOT_TYPES = ['wide', 'establishing', 'group', 'medium', 'close'];
export const WIDE_TYPES = ['wide', 'establishing', 'group'];
export const VISIBLE_READ = ['present', 'offscreen'];
export const OFFSCREEN_WHY = ['behind_camera', 'frame_edge', 'occluded'];
export const EVENT_PHASES = ['begins', 'completes'];
export const ENV_VIEWS = ['primary', 'secondary'];
export const DISPLAY_SIDES = ['face', 'back'];
export function validateShots(p, seg, rhythm, contract, sw = null) { return checkShots(p, seg, rhythm, contract, sw, false); }
// opts.objectState (C3 G2, film.json "object_state": "v1"): End comes from the ledger (end_state is refused, end_note is
// free), display.focus is data, and a distant figure is read "distant". Without it the checks are as before.
export function validateShotsV2(p, seg, rhythm, contract, sw = null, opts = {}) { return checkShots(p, seg, rhythm, contract, sw, true, opts); }

function checkShots(p, seg, rhythm, contract, sw, v2, { objectState = false } = {}) {
  const E = []; const W = [];
  const at = (w) => `segments/${seg.segment}/shots.json${w ? ' ' + w : ''}`;
  const schema = v2 ? 'shot-plan/2' : 'shot-plan/1';
  if (p.schema !== schema) E.push(issue('SP0', at('schema'), `schema must be "${schema}"`));
  if (p.segment !== seg.segment) E.push(issue('SP0', at('segment'), `segment must be "${seg.segment}"`));
  if (!p.intent || words(p.intent) > 45) E.push(issue('SP0', at('intent'), 'intent: one sentence, <= 45 words'));
  const n = sentences(p.shot_count_reasoning || '').length;
  if (n < 2 || n > 5) E.push(issue('SP0', at('shot_count_reasoning'), 'shot_count_reasoning: 2-4 sentences on which beats were merged or split and why'));
  const rIds = new Set((rhythm.beats || []).map((b) => b.id));
  const chars = new Set((contract.characters || []).map((c) => c.id));
  // World on: objects inherited from earlier scenes may be shown too.
  const props = new Set([...(contract.props || []).map((x) => x.id), ...(sw?.items || []).map((x) => x.id)]);
  const ods = new Map((contract.open_decisions || []).map((d) => [d.id, d]));
  const shots = p.shots || [];
  if (!shots.length) E.push(issue('SP0', at('shots'), 'no shots'));
  // Displays of this segment (contract.displays within the segment's beats): the ids a shot may frame.
  const ctxDisplays = new Map(displaysIn(contract, seg.beats).map((d) => [d.id, d]));
  shots.forEach((s, i) => {
    const w = (f) => at(`shots[${i}]${f ? '.' + f : ''}`);
    if (!Array.isArray(s.t) || s.t.length !== 2) E.push(issue('SP1', w('t'), 't must be [start, end]'));
    for (const f of TEXT_FIELDS) if (typeof s[f] !== 'string' || !s[f].trim()) E.push(issue('SP1', w(f), `${f} is required`));
    if (objectState) for (const f of NARR_FIELDS) { const hit = narratorWords(s[f]); if (hit) E.push(issue('SP-NARR', w(f), `"${hit}" is a narrator's sentence (what someone thinks, remembers or seems to the storyteller), not something the camera sees; the video model reads such words aloud as a line. Write the visible sign that plays it instead (eyes drop, shoulders sag, a long look, lips press together) and keep the script's meaning`)); }
    if (typeof s.performance !== 'string') E.push(issue('SP1', w('performance'), 'performance is required (may be "" for an insert of an object)'));
    if (!objectState && (typeof s.end_state !== 'string' || !s.end_state.trim())) E.push(issue('SP1', w('end_state'), 'end_state is required data for every shot'));
    if (objectState && 'end_state' in s) E.push(issue('SP1', w('end_state'), 'object_state: End is printed from the ledger; write light or mood words in end_note (no object or person state)'));
    if (objectState && 'end_note' in s && (typeof s.end_note !== 'string' || !s.end_note.trim())) E.push(issue('SP1', w('end_note'), 'end_note: a non-empty sentence, or leave it out'));
    if (!v2 && !('blocking' in s)) E.push(issue('SP1', w('blocking'), 'blocking: null unless it differs from staging'));
    if (v2) checkShotV2(s, w, chars, E, W, ctxDisplays, objectState);
    for (const b of s.beats || []) {
      if (!rIds.has(b.id)) E.push(issue('SP2', w('beats'), `unknown rhythm beat ${b.id}`));
      if (!HOW.includes(b.how)) E.push(issue('SP2', w('beats'), `how "${b.how}" not in ${HOW.join('|')}`));
    }
    for (const d of s.dialogue || []) {
      const line = seg.lines.find((l) => l.beat === d.beat);
      if (!line) { E.push(issue('SP3', w('dialogue'), `beat ${d.beat} is not a line of this segment`)); continue; }
      for (const k of d.sentences || []) if (!(k >= 1 && k <= line.sentences.length)) E.push(issue('SP3', w('dialogue'), `beat ${d.beat} has no sentence ${k}`));
      if (!d.emotion) E.push(issue('SP3', w('dialogue'), 'each dialogue entry needs a short emotion/voice phrase'));
    }
    // A scene with no people (an empty yard, an insert of a place) has an empty cast (2026-12-02, the-empty-chair EP16-S1).
    if (!Array.isArray(s.cast) || (!s.cast.length && chars.size)) E.push(issue('SP4', w('cast'), 'cast: who is in frame and how readable'));
    for (const c of s.cast || []) {
      if (!chars.has(c.who)) E.push(issue('SP4', w('cast'), `unknown character ${c.who}`));
      if (!READ.includes(c.read)) E.push(issue('SP4', w('cast'), `read "${c.read}" not in ${READ.join('|')}`));
    }
    for (const x of s.props || []) {
      if (!props.has(x.id)) E.push(issue('SP4', w('props'), `unknown prop ${x.id}`));
      for (const h of [x.holder, x.to].filter(Boolean)) if (!chars.has(h) && !['ground', 'offscreen'].includes(h)) E.push(issue('SP4', w('props'), `holder "${h}" invalid`));
      if ('read' in x && !PROP_READ.includes(x.read)) E.push(issue('SP4', w('props'), `read "${x.read}" not in ${PROP_READ.join('|')}`));
    }
    if (s.cut_out && !CUTS.includes(s.cut_out)) E.push(issue('SP1', w('cut_out'), `cut_out must be ${CUTS.join('|')}`));
  });
  for (const a of p.assumptions || []) {
    const d = ods.get(a.decision);
    if (!d) { E.push(issue('SP5', at('assumptions'), `unknown decision ${a.decision}`)); continue; }
    const keys = new Set(d.options.map((o) => o.key));
    for (const k of a.compatible || []) if (!keys.has(k)) E.push(issue('SP5', at('assumptions'), `${a.decision} has no option "${k}"`));
    if (!a.why) E.push(issue('SP5', at('assumptions'), 'assumption needs why'));
  }
  if (!p.audio || !Array.isArray(p.audio.ambience)) E.push(issue('SP0', at('audio'), 'audio {ambience: [...], music}'));
  // Warned once, in the segment that holds the display's first beat.
  if (v2) for (const [id, dsp] of ctxDisplays) if (dsp.caption !== true && dsp.beat >= seg.beats[0] && dsp.beat <= seg.beats[1] && !shots.some((s) => (s.display || []).some((d) => d.id === id && d.side === 'face'))) W.push(issue('SP12', at('shots'), `display ${id} is not seen: no shot sets it to side "face"`));
  return { errors: E, warnings: W };
}

// Shape of the shot-plan/2 fields. Whether an event ref fits the segment (B9) and who a wide shot must
// show (B11, second half) need the fold and are checked by the linter, not here.
function checkShotV2(s, w, chars, E, W, ctxDisplays = new Map(), objectState = false) {
  if ('blocking' in s && s.blocking !== null) E.push(issue('SP1', w('blocking'), 'blocking is retired in shot-plan/2: positions come from state events'));
  if (!SHOT_TYPES.includes(s.shot_type)) E.push(issue('SP7', w('shot_type'), `shot_type must be ${SHOT_TYPES.join(' | ')}`));
  const ve = s.visible_entities;
  if (WIDE_TYPES.includes(s.shot_type) && !Array.isArray(ve)) E.push(issue('B11', w('visible_entities'), `a ${s.shot_type} shot lists who else is visible (visible_entities, [] if nobody); cast members count as visible already`));
  if (ve !== undefined && !Array.isArray(ve)) E.push(issue('SP8', w('visible_entities'), 'visible_entities must be a list of {who, read, why?}'));
  const castIds = new Set((s.cast || []).map((c) => c.who));
  const seenVe = new Set();
  for (const v of Array.isArray(ve) ? ve : []) {
    for (const k of Object.keys(v || {})) if (!['who', 'read', 'why'].includes(k)) E.push(issue('SP8', w('visible_entities'), `"${k}" is not a field (who, read, why)`));
    if (!chars.has(v?.who)) E.push(issue('SP8', w('visible_entities'), `unknown character ${v?.who}`));
    const reads = objectState ? [...VISIBLE_READ, 'distant'] : VISIBLE_READ;
    if (!reads.includes(v?.read)) E.push(issue('SP8', w('visible_entities'), `read "${v?.read}" not in ${reads.join('|')}`));
    if (v?.read === 'offscreen' && !OFFSCREEN_WHY.includes(v.why)) E.push(issue('SP8', w('visible_entities'), `${v.who} offscreen needs why: ${OFFSCREEN_WHY.join(' | ')}`));
    if (v?.read === 'present' && 'why' in v) E.push(issue('SP8', w('visible_entities'), `why is only for read "offscreen" (${v.who})`));
    if (seenVe.has(v?.who)) E.push(issue('SP8', w('visible_entities'), `${v?.who} is listed twice`));
    seenVe.add(v?.who);
    if (castIds.has(v?.who)) W.push(issue('SP8', w('visible_entities'), `${v?.who} is in cast, which already counts as visible`));
  }
  const refs = s.state_event_refs;
  if (refs !== undefined && !Array.isArray(refs)) E.push(issue('SP9', w('state_event_refs'), 'state_event_refs must be a list of {event_id, phase}'));
  for (const r of Array.isArray(refs) ? refs : []) {
    for (const k of Object.keys(r || {})) if (!['event_id', 'phase'].includes(k)) E.push(issue('SP9', w('state_event_refs'), `"${k}" is not a field (event_id, phase)`));
    if (typeof r?.event_id !== 'string' || !/^EVT-/.test(r.event_id)) E.push(issue('SP9', w('state_event_refs'), 'event_id: an id from the brief\'s event list (EVT-…)'));
    if (!EVENT_PHASES.includes(r?.phase)) E.push(issue('SP9', w('state_event_refs'), `phase must be ${EVENT_PHASES.join(' | ')}`));
  }
  if ('cam' in s) cameraShape(s.cam, w('cam'), E, issue);
  if ('display' in s) checkShotDisplay(s, w, chars, E, W, ctxDisplays, objectState);
  if ('environment_view' in s && !ENV_VIEWS.includes(s.environment_view)) E.push(issue('SP10', w('environment_view'), `environment_view must be ${ENV_VIEWS.join(' | ')}`));
  if ('transient_state' in s) {
    const ts = s.transient_state; const list = Array.isArray(ts) ? ts : [ts];
    if (!list.length || list.some((x) => typeof x !== 'string' || !x.trim())) E.push(issue('SP10', w('transient_state'), 'transient_state: a sentence or a list of sentences true only inside this shot'));
  }
  if ('proposed_event' in s) {
    const list = Array.isArray(s.proposed_event) ? s.proposed_event : [s.proposed_event];
    for (const pe of list) {
      if (!pe || typeof pe !== 'object' || !chars.has(pe.who) || typeof pe.attr !== 'string' || typeof pe.to !== 'string' || !pe.why) E.push(issue('SP10', w('proposed_event'), 'proposed_event {who, attr, to, why}: a lasting change the Director proposes to the Owner; it is not state and not printed'));
      else if ('status' in pe && pe.status !== 'open') E.push(issue('SP10', w('proposed_event'), 'a proposed event stays "open": only the Owner decides it, in the Scene Contract'));
    }
  }
}

// Display as data (Owner unlock 2026-11-30): a shot that frames a screen, page or photo of the segment's displays says
// which side the camera sees. "face" prints what it shows (and binds the people in it); "back" prints that it is
// turned to `faces` and the camera sees only its back. A camera that looks at the face of the person the surface is
// turned to sees its back (SP12 warns: put the camera over that person's shoulder, frame an insert, or set "back").
function checkShotDisplay(s, w, chars, E, W, ctxDisplays, objectState = false) {
  if (!Array.isArray(s.display)) { E.push(issue('SP12', w('display'), 'display: a list of {id, side: face|back, faces?}')); return; }
  for (const d of s.display) {
    const dFields = objectState ? ['id', 'side', 'faces', 'focus'] : ['id', 'side', 'faces'];
    for (const k of Object.keys(d || {})) if (!dFields.includes(k)) E.push(issue('SP12', w('display'), `"${k}" is not a field (${dFields.join(', ')})`));
    if (objectState && 'focus' in (d || {}) && !['sharp', 'soft'].includes(d.focus)) E.push(issue('SP12', w('display'), 'focus: sharp | soft'));
    if (!ctxDisplays.has(d?.id)) E.push(issue('SP12', w('display'), `${d?.id} is not a display of this segment (${[...ctxDisplays.keys()].join(', ') || 'none'})`));
    else if (ctxDisplays.get(d.id).caption === true) E.push(issue('SP12', w('display'), `${d.id} is a caption laid over the picture: the code prints it in the shot that plays its beat; it is not framed`));
    if (!DISPLAY_SIDES.includes(d?.side)) E.push(issue('SP12', w('display'), `side must be ${DISPLAY_SIDES.join(' | ')}`));
    if ('faces' in (d || {}) && !chars.has(d.faces)) E.push(issue('SP12', w('display'), `faces: a character of this scene (${d.faces})`));
    const toward = [].concat(s.cam?.toward ?? []);
    const read = (s.cast || []).find((c) => c.who === d?.faces)?.read;
    if (d?.side === 'face' && d.faces && toward.includes(d.faces) && read === 'face' && s.cam?.over !== d.faces) W.push(issue('SP12', w('display'), `the camera looks at ${d.faces}'s face while ${d.id} is turned to ${d.faces}, so it sees the back: frame it over ${d.faces}'s shoulder or as an insert, or set side "back"`));
  }
}

// D2: what earlier segments of the same scene planned to show, in time order only (never a later
// segment). Three sources are kept apart: the contract (true whether shown or not), earlier Shot
// Plans (planned, not confirmed), and render evidence (none is recorded by this pipeline).
const nameOf = (contract, id) => (contract.characters || []).find((c) => c.id === id)?.name || id;
export function earlierContext(seg, contract, scene, earlier = [], waiting = []) {
  const [from, to] = seg.beats;
  const out = ['## Earlier in this scene (the clips are cut together into one film)'];
  if (!earlier.length && !waiting.length) {
    out.push('This is the first segment of the scene: nothing has been shown yet. Give the audience the space when the story first needs it, not necessarily in the first shot.');
    return out.join('\n');
  }
  if (waiting.length) out.push(`Not planned yet: ${waiting.join(', ')}. This brief is incomplete until they are.`);
  const ids = earlier.map((e) => e.seg.segment);
  if (earlier.length) {
    out.push(`This segment follows ${ids.join(' and ')} in the edit; the audience arrives from them. Do not re-introduce the place or the people by default. Re-establish space when this segment needs it: someone enters or moves, a relation changes, a position not yet shown matters, or the space itself carries the feeling (power, distance, isolation). Keep positions, eyelines, props and the action continuous with where the previous segment ends.`);
    out.push('', '1. Script and Scene Contract (true whether shown or not): the Staging and Props sections below.', '', '2. Planned in earlier Shot Plans (what the edit intends the audience has seen; planned, not confirmed on video):');
    const shown = new Map();
    for (const e of earlier) e.plan.shots.forEach((s, i) => {
      const cast = (s.cast || []).map((c) => `${nameOf(contract, c.who)} ${c.read}`).join(', ');
      const cam = s.camera && !/^(still|static)\b/i.test(s.camera.trim()) ? `; camera: ${s.camera}` : '';
      out.push(`- ${e.seg.segment} shot ${i + 1} (${s.t[0]}-${s.t[1]} s): ${s.framing}${cam} [${cast}]`);
      for (const c of s.cast || []) {
        if (!shown.has(c.who)) shown.set(c.who, new Map());
        const m = shown.get(c.who); m.set(c.read, (m.get(c.read) || 0) + 1);
      }
    });
    out.push(`- People shown so far: ${[...shown].map(([w, m]) => `${nameOf(contract, w)} (${[...m].map(([r, n]) => `${r} x${n}`).join(', ')})`).join('; ') || 'none'}.`);
    const prev = earlier[earlier.length - 1];
    const last = prev.plan.shots[prev.plan.shots.length - 1];
    const lastBeat = (prev.rhythm.beats || [])[(prev.rhythm.beats || []).length - 1];
    const lastProps = new Map();
    for (const s of prev.plan.shots) for (const p of s.props || []) lastProps.set(p.id, p.to || p.holder);
    out.push(`- ${prev.seg.segment} ends (shot ${prev.plan.shots.length}, ${last.t[0]}-${last.t[1]} s): ${String(last.action).replace(/[.\s]*$/, '.')} End state: ${String(last.end_state).replace(/[.\s]*$/, '')}.${lastProps.size ? ` Props last seen: ${[...lastProps].map(([p, h]) => `${p} with ${h === 'ground' || h === 'offscreen' ? h : nameOf(contract, h)}`).join('; ')}.` : ''}`);
    if (lastBeat) out.push(`- Its last rhythm beat (${lastBeat.kind}): ${lastBeat.function}`);
    out.push('', `3. Seen in a render: nothing recorded. The pipeline holds no QC verdict for ${ids.join(', ')}; do not assume a planned frame reached the video.`);
  }
  // New in this segment, from the contract (code-derived, no future segment read).
  const shownIds = new Set(earlier.flatMap((e) => e.plan.shots.flatMap((s) => (s.cast || []).map((c) => c.who))));
  const fresh = [];
  for (const p of contract.staging?.positions || []) if (p.from_beat && p.from_beat >= from && p.from_beat <= to) fresh.push(`${nameOf(contract, p.who)} enters at beat ${p.from_beat}`);
  for (const w of presentAt(contract, to)) if (earlier.length && !shownIds.has(w) && !fresh.some((f) => f.startsWith(nameOf(contract, w)))) fresh.push(`${nameOf(contract, w)} has not been shown yet in this scene`);
  const segText = norm((scene?.beats || []).filter((b) => b.n >= from && b.n <= to).map((b) => b.text).join(' '));
  for (const m of contract.staging?.moves || []) if (m.quote && segText.includes(norm(m.quote))) fresh.push(`scripted move: "${m.quote}"`);
  for (const s of contract.prop_states || []) if (s.to && s.beats[0] >= from && s.beats[0] <= to) fresh.push(`${s.prop} passes ${s.holder === null ? '(undecided)' : nameOf(contract, s.holder)} -> ${s.to === 'ground' ? 'ground' : nameOf(contract, s.to)} at beat ${s.beats[0]}`);
  out.push('', `New in this segment (may need the space shown again when it happens): ${fresh.length ? fresh.join('; ') : 'nothing; positions and relations are unchanged'}.`);
  return out.join('\n');
}

const READABILITY = `## Readability (choose each frame by what the audience must take from it at normal speed)
- Reads differ: that someone is there; where they stand and their posture or action; a small change in the eyes or mouth; how two people relate in space; a small object or hand action. Each needs its own size. A frame holding two full figures reads presence, distance, height, posture and movement; a small change of the face needs the face large enough to read, which such a frame rarely gives. A strong feeling can still read wide through posture, distance or a movement.
- For each frame check: what carries the purpose is big and sharp enough, wholly inside the frame (no head, hands or object cut by the edge), and not hidden by foreground, background, glass, another body, or the camera's height and angle.
- If one still frame cannot hold every read its window needs, order them in time with a camera beat, change the frame at a sentence boundary, or give one read to another shot. This is judgement, not a rule: no size, angle, move or cut is required by itself.`;

// World on: what exists in the space during this segment, what the location image already shows, and
// what is undecided. Existence is not framing: the Director still decides what each shot sees.
function worldSection(ctx) {
  const { sw, ls } = ctx.world;
  const place = (sp) => (sp.holder === 'ground' ? `on the ground${sp.at ? ` at ${sp.at}` : ''}` : sp.holder === null ? 'undecided' : `with ${sp.holder}`) + (sp.state ? ` (${sp.state})` : '');
  // An undecided span names what it may be, never its last known place as if it were still true.
  const fmt = (sp) => (sp.status === 'unresolved' ? `UNDECIDED, one of: ${(sp.possibilities || []).map(place).join(' | ') || 'unknown'}` : place(sp) + (sp.where ? ` — ${sp.where}` : ''));
  const lines = sw.items.map((it) => {
    const tag = ls?.dependent.includes(it.id) ? 'the location image DEPENDS on it' : ls?.depicted.includes(it.id) && !it.changing ? 'IN THE LOCATION IMAGE' : ls && [...ls.missing, ...ls.missing_changing].includes(it.id) ? 'NOT in the location image (its own image is bound)' : '';
    const spans = it.spans.map((sp) => `beats ${sp.beats[0]}-${sp.beats[1]} ${fmt(sp)}${sp.status !== 'unresolved' && sp.end && (sp.end.holder !== sp.holder || sp.end.state !== sp.state || sp.end.at !== sp.at) ? ` -> ${place(sp.end)}` : ''} [${sp.status}${sp.source === 'inherited' ? ` from ${sp.from_scene}` : ''}${sp.blocker || sp.od ? `, ${sp.blocker || sp.od}` : ''}]`).join('; ');
    return `- ${it.id} (${it.persistence}${it.changing ? ', CHANGES in this segment' : ''})${tag ? ` ${tag}` : ''}: ${spans}`;
  });
  return `## World at this segment (code; true whether shown or not)
Location image: ${ls ? `state "${ls.key}"${ls.phrase ? ` (${ls.phrase})` : ''}` : 'the location\'s own image'}.${ls?.blockers.length ? ` Render of this segment waits for: ${ls.blockers.join(', ')} (every available image shows something undecided or false here).` : ''}
${lines.join('\n') || '- nothing tracked'}
${sw.wardrobe.length ? `Wardrobe carried from earlier scenes: ${sw.wardrobe.map((w) => `${w.who}: ${w.text}`).join('; ')}\n` : ''}- An object that exists is not required in frame: frame what the beat needs. When a shot's frame includes an object's place, list it in props with read "present" (seen, not featured) or "detail" (it must be read). An object IN THE LOCATION IMAGE listed as "present" costs no image slot.
- "assumed" = a loose object left there in continuous time; the script does not confirm it: do not feature it.
- "unresolved" = undecided (open decision or a change no scene shows): a shot that shows it is not render-ready until the Owner decides; do not resolve it by framing.`;
}

export function shotsBrief(seg, rhythm, contract, scene, film, cards, cardsLog, ctx = {}) {
  const [from, to] = seg.beats;
  const lines = seg.lines.map((l) => `- beat ${l.beat} ${l.speaker}:\n` + l.sentences.map((s, i) => `    sentence ${i + 1}: "${s}"`).join('\n')).join('\n');
  const rb = (rhythm.beats || []).map((b) => `- ${b.id} ${b.kind} (${b.origin || 'script'}) ${b.who || ''} ${b.tempo} ~${b.est_s}s: ${b.function}${b.lines?.length ? ` [lines ${b.lines.map((l) => `${l.beat}:${l.sentences.join(',')}`).join(' ')}]` : ''}${b.may_share_shot_with ? ` (may share a shot with ${b.may_share_shot_with})` : ''}`).join('\n');
  const props = (contract.prop_states || []).filter((s) => s.beats[1] >= from && s.beats[0] <= to)
    .map((s) => `- ${s.prop} beats ${s.beats[0]}-${s.beats[1]}: ${s.holder === null ? `UNRESOLVED (${s.open_decision}) — any shot that shows it here must be listed in assumptions` : `${s.holder}${s.to ? ` -> ${s.to}` : ''}`}${ctx.world && s.where ? ` — ${s.where}` : ''}`).join('\n');
  const ods = (contract.open_decisions || []).filter((d) => d.status === 'open').map((d) => `- ${d.id}: ${d.what}\n` + d.options.map((o) => `    ${o.key}. ${o.text} (adds event: ${o.adds_event})`).join('\n')).join('\n');
  return `# Brief: Adaptive Shot & Cut Plan ${seg.segment}

Write \`segments/${seg.segment}/shots.json\`. Duration ${seg.duration_s} s, whole seconds, continuous from 0.
There is no target number of shots. Derive the count from the Rhythm Map: where a new point of view is needed, cut; where camera or blocking can carry a beat, keep the shot. Explain in shot_count_reasoning (2-4 sentences); for a window that must deliver several things, say why a still frame, a camera beat, a cut or another shot carries them.

## Rhythm Map (${rhythm.scene_type})
${rb}
Required reactions: ${JSON.stringify(rhythm.required_reactions)}

## Lines (quote by beat + sentence number; never retype them)
${lines || '- none'}

## Staging (said once in the prompt by the compiler; do not restate positions in shots)
Location: ${contract.location.desc}.
${contract.staging.positions.map((p) => `- ${p.who}: ${p.text}${p.level ? ` [level: ${p.level}]` : ''}${p.side_in_two_shots ? ` [two-shot side: ${p.side_in_two_shots}]` : ''}${p.from_beat ? ` (from beat ${p.from_beat})` : ''}`).join('\n')}
Fixed: ${(contract.staging.fixed || []).join(' ')}
When a shot must keep a relation the staging gives (higher/lower, distance, who sees whom), check that the frame can hold the physical thing that creates it and both people's places in it; if it cannot, let another shot carry that relation.

## Props
${props || '- none'}

${earlierContext(seg, contract, scene, ctx.earlier, ctx.waiting)}
${ctx.world ? `\n${worldSection(ctx)}\n` : ''}
${READABILITY}

## Open decisions (never choose; declare what your shots assume)
${ods || '- none'}

## Knowledge (${cardsLog.loaded.join(', ')})
${cards}

## Shot fields
{t:[a,b], beats:[{id, how: ${HOW.join('|')}}], purpose, framing (starts with the subject the frame is built on, then a size chosen so what must be read is visible, then the angle; name every person or object you place, never "her"/"it"; if the frame changes inside the shot, framing is the opening frame), camera (one behaviour: still, or one camera beat written as from -> to (subject and size) and when it arrives: on a quoted word of the line or on an action), action (sentence), performance (visible behaviour sentence, "" for an object insert), dialogue:[{beat, sentences:[...], emotion}] (split a line into entries by sentence when the voice or face changes between them), sfx:[], blocking:null, cast:[{who, read: ${READ.join('|')}}] (read = what this framing lets the audience read of that person; "face" only when the face is large and clear enough here for the change asked of it), props:[{id, holder, to?${ctx.world ? ', read?: detail|present (default detail)' : ''}}], end_state (data, always), end_print (true only when the next shot relies on a continuity fact this shot leaves: a prop moved, someone entered/left), cut_out: hard|match|dialogue|end}.
Plan-level: schema "shot-plan/1", segment, intent (one sentence; claim no more than the script shows), scene_type, shot_count_reasoning, knowledge_cards, assumptions:[{decision, compatible:[keys], shots:[numbers], why}], audio {ambience:[...], music:"none"}.
Write names (${(contract.characters || []).map((c) => c.name).join(', ')}), never image tokens. Each field <= ~25 words. Positive, visible behaviour; negatives only for sound or subtitles.
`;
}

// Cut rhythm (film.json "cut": "v1", docs/CUT_TEST_ROOT_FIX.md S1, S2, S5). What the renders of 2026-12-09 showed, as
// information for the plan, never a count to reach: the checks hold only speech per shot (L4) and one change per shot.
export const CUT_SECTION = `There is no target number of shots, and a Rhythm Map beat is not a shot. Cut where the audience needs to see something else:
- A beat may be carried by several shots: its main shot, then the listener's face while the line goes on (\`continued\`), the speaker heard over someone else (\`offscreen_sound\`), an insert of the object that matters, or another size on the same person. A shot added this way only changes the point of view; it carries no new action or change of state.
- A line may run over a cut at a sentence boundary: the next sentences are a dialogue entry of the next shot. When the speaker is not in that frame, leave them out of its cast or read them "offscreen"; the compiler prints the line as heard off screen and the listener as silent.
- One change of state per shot: a posture change, a move to another place, one handling op, a hand-over. Getting up, walking over and taking hold are three shots, each long enough to be seen (at least 2 s).
- An action that the next beat reacts to (a blow, a grab, a fall, a hand-over) is seen whole in its own shot, with both people in frame and no third person's action in it; its reaction follows in this segment when there is time. If it falls in the last 2-3 s, give it the room and let the next segment open on its aftermath (write that aftermath in the last shot's action or performance).
- Say each thing once. \`framing\` is who is seen, the size and what else is in frame; \`action\` is what happens in the shot. Neither repeats the other, and neither repeats what the code prints (where people stand at the start, the camera place, who holds what). A reaction or insert shot needs its framing and one acting sign, nothing more. Call people by the name the script calls them.
- Observed on rendered clips (information, not a rule): one 30 s generation carried 14-18 shots cleanly when the extra cuts only changed the point of view; shots held 5-8 s on one talking face read as slow. Hold a shot longer when the acting needs the time, and say why.
Explain in shot_count_reasoning (2-4 sentences) where you cut a beat into several shots and where you held.
`;

// ==== Continuity V1.1, P5: Shot Plan brief (shot-plan/2) =================================================
// The state at the segment start, the events this segment must play (ids the plan references), the boards the
// Resolver chooses, and the anchors and views of the place. The compiler prints Opening state / Now / In frame
// from code; the plan never restates positions or looks, it frames and plays them.
// ctx: { earlier, waiting, slice, boards: [{who, image, look, phrase}], location: {id, image, state}, transitions,
//        locSpec, view (contract with a rhythm staging view, for earlierContext) }
const stateWords = (p) => [p.anchor ? `at ${p.anchor}${p.zone ? ` [zone ${p.zone}]` : ''}${p.phrase ? ` (${p.phrase})` : ''}` : null, p.posture, p.facing ? `facing ${p.facing}` : null,
  ...Object.entries(p.appearance || {}).map(([a, v]) => `${a}=${v}`)].filter(Boolean).join(', ');
const toWords = (e) => (typeof e.to === 'object' && e.to ? `${e.to.holder}${e.to.at ? ` at ${e.to.at}` : ''}${e.to.state ? ` (${e.to.state})` : ''}` : e.attr === 'scene_presence' ? `${e.to === 'present' ? 'ENTERS' : 'EXITS'}${e.initial_state?.anchor ? ` to ${e.initial_state.anchor}` : ''}` : `${e.attr} -> ${e.to}`);
// Script first (PAM Studio 2026-12-18): the plan is written from the script's own words, not only from the Rhythm Map's
// summary, so the exported prompt plays every scripted action the first time and the after-export fidelity check has
// nothing to send back. Off for older films (flag film.script_first).
export const scriptFirstOn = (film) => film?.script_first === 'v1';
export function scriptBeatsSection(seg, scene) {
  const [from, to] = seg.beats;
  const rows = (scene?.beats || []).filter((b) => b.n >= from && b.n <= to).map((b) => (b.kind === 'action'
    ? `- beat ${b.n} ACTION: ${b.text}`
    : `- beat ${b.n} LINE ${b.speakerLabel}${b.parenthetical ? ` (${b.parenthetical})` : ''}: see Lines`));
  return `
## Script beats ${from}-${to} (the user's script, word for word: source of truth; PAM checks the exported prompt against it)
${rows.join('\n') || '- none'}
- Every ACTION above is played in the \`action\` of the shot whose beats claim it, in script order: who does what, to whom, with what (entrances, exits, hand-overs, touches, props handled). An event the script shows happening is played happening, never reduced to an opening state, a look or a later result.
- Words the script puts on a phone, screen, paper or sign are written word for word inside double quotes.
- \`performance\` and dialogue \`emotion\` follow the parenthetical of that line: add detail, never contradict it; keep the face readable when the parenthetical is about the face or eyes.
- Do not add a visible event the script does not have (staging, posture and camera are yours).
- A narrator's sentence in an ACTION (what someone thinks, remembers, realises, or how they seem: "For the first time he looks old", "She remembers his words") is played as the visible sign that shows it (eyes drop, shoulders sag, a long look); never copy its words: the video model speaks them aloud.
`;
}

export function shotsBriefV11(seg, rhythm, contract, scene, film, cards, cardsLog, ctx = {}) {
  const { slice, locSpec } = ctx;
  // A move the script does not write ([ai]/[director]) carries its reason and its trigger, so the plan stages it as
  // the reaction to that trigger, not as a move on its own (EP18-S1-A, 2026-11-30).
  const causeWords = (e) => { const m = /^state_events\[(\d+)\]$/.exec(e.source || ''); const c = m ? contract.state_events?.[+m[1]]?.cause : null; if (!c || !['ai', 'director'].includes(c.origin)) return ''; return `; why: ${c.why}${c.trigger?.quote ? `; trigger at beat ${e.beat}: "${c.trigger.quote}"` : ''}`; };
  const nm = (id) => (contract.characters || []).find((c) => c.id === id)?.name || id;
  const lines = seg.lines.map((l) => `- beat ${l.beat} ${l.speaker}:\n` + l.sentences.map((s, i) => `    sentence ${i + 1}: "${s}"`).join('\n')).join('\n');
  const rb = (rhythm.beats || []).map((b) => `- ${b.id} ${b.kind} (${b.origin || 'script'}) ${b.who || ''} ${b.tempo} ~${b.est_s}s: ${b.function}${b.lines?.length ? ` [lines ${b.lines.map((l) => `${l.beat}:${l.sentences.join(',')}`).join(' ')}]` : ''}${b.may_share_shot_with ? ` (may share a shot with ${b.may_share_shot_with})` : ''}`).join('\n');
  const present = Object.entries(slice?.start?.people || {}).filter(([, p]) => p.presence === 'present').map(([w, p]) => `- ${nm(w)} (${w}): ${stateWords(p) || 'present'}`);
  const objects = Object.entries(slice?.start?.props || {}).map(([id, x]) => `- ${id}: ${x.holder === 'ground' ? `on the ground${x.at ? ` at ${x.at}` : ''}` : x.holder === null ? `UNDECIDED (${x.od || x.blocker || 'open'})` : `with ${x.holder}`}${x.state ? ` (${x.state})` : ''}`);
  const events = (slice?.events || []).map((e) => `- ${e.event_id}: beat ${e.beat}${e.until_beat ? `-${e.until_beat}` : ''}${e.order ? ` order ${e.order}` : ''} — ${e.kind === 'prop' ? e.who : nm(e.who)} ${toWords(e)}${e.origin ? ` [${e.origin}]` : ''}${causeWords(e)}`);
  const anchors = (locSpec?.anchors || []).map((a) => `${a.id} [${a.zone}]`).join(', ');
  // Camera as data (2026-11-27): a location with ground data takes \`cam\` on every shot.
  const cams = locSpec?.ground ? Object.entries(locSpec.ground.cameras || {}).map(([id, c]) => `${id} (${c.words})`).join('; ') : '';
  const camBlock = locSpec?.ground ? `
## Camera (data; the code writes the camera sentence and checks it)
${FILM_SET}

Give every shot \`cam\`: {from: a camera place, an anchor or a CHAR-id (that person's eye line) | over: a CHAR-id (just behind that person), toward: a CHAR-id, a list of CHAR-ids, an anchor or a camera place, height: ${CAM_HEIGHTS.join('|')}, level?: an anchor level (the camera stands at that height)}.
Camera places: ${cams || 'none (use anchors)'}.
An animal in \`cast\` adds \`looks_at\` (a CHAR-id or an anchor: where it looks; an animal keeps no eyeline of its own). A medium or close shot that reads an animal's face puts the camera at its eye level; with a standing person's face in the same shot, bring the person down (sitting, kneeling), read the person by body with the animal near the camera, or use height chest. At most 2 readable faces in a close shot, 3 in a medium shot.
With \`cam\`, \`framing\` is only the subject, the size and what else is in frame: no camera place, no angle words, no frame left/right between people at different places (the code says them; two people on one anchor keep their side in \`framing\`, e.g. "Grace at frame right"). The code refuses a camera that cannot see a cast member or sees the back of a face read (CAM1-CAM3); fix the camera, never move a person.
${film?.space3d === 'v1' ? `Space first: add \`lens\` to every cam (mm, full-frame): wide 18-28, full or medium 32-40, medium close-up 50, close-up 65-85, extreme close-up 85-100; the camera-placement card says how to place cameras. The code warns when a camera crosses the line between two people (CAM4) and when two cuts in a row on one subject turn the camera by less than 30° (CAM5).
` : ''}` : '';
  const views = ['primary', 'secondary'].map((v) => (locSpec?.views?.[v] ? `- ${v} (${v === 'primary' ? 'upper' : 'lower'} half of the board): ${locSpec.views[v].camera}; shows ${(locSpec.views[v].visible_anchors || []).join(', ')}` : null)).filter(Boolean);
  const boards = (ctx.boards || []).map((b) => `- ${nm(b.who)}: ${b.image ?? `NO BOARD (${b.needed})`}${b.phrase ? ` — "${b.phrase}"` : ''}`);
  const trans = (ctx.transitions || []).map((t) => `- ${t.entity}: this segment keeps ${t.start ?? 'the start board'}; the change${t.events?.length ? ` (${t.events.join(', ')})` : ''} is played by the action and printed by code as Now:; the next segment uses ${t.target ?? 'a new board'}`);
  const ods = (contract.open_decisions || []).filter((d) => d.status === 'open').map((d) => `- ${d.id}: ${d.what}\n` + d.options.map((o) => `    ${o.key}. ${o.text} (adds event: ${o.adds_event})`).join('\n')).join('\n');
  const dsp = displaysIn(contract, seg.beats).map((d) => `- ${d.id} (beat ${d.beat}${d.until_beat ? `-${d.until_beat}` : ''}): ${d.caption === true ? `caption laid over the picture (printed by the code in the shot that plays beat ${d.beat}; never in shot display or in a shot's words; give that beat time to read it):` : `${d.surface} shows `}${d.shows}${d.depicts?.length ? ` [people in it: ${d.depicts.map(nm).join(', ')}]` : ''}`);
  return `# Brief: Adaptive Shot & Cut Plan ${seg.segment} (shot-plan/2, Continuity V1.1)

Write \`segments/${seg.segment}/shots.json\`. Duration ${seg.duration_s} s, whole seconds, continuous from 0.
${cutOn(film) ? CUT_SECTION : 'There is no target number of shots. Derive the count from the Rhythm Map; explain in shot_count_reasoning (2-4 sentences).\n'}
## Rhythm Map (${rhythm.scene_type})
${rb}
Required reactions: ${JSON.stringify(rhythm.required_reactions)}

## Lines (quote by beat + sentence number; never retype them)
${lines || '- none'}
${scriptFirstOn(film) ? scriptBeatsSection(seg, scene) : ''}
## State at the segment start (code, from the World State; the compiler prints it as "Opening state:")
Location: ${contract.location.desc}.
${present.join('\n') || '- nobody present'}
Objects:
${objects.join('\n') || '- none'}

## Events this segment plays (code ids; the compiler prints "Now:" after the shot that completes each)
${events.join('\n') || '- none: nobody changes place, posture or look here'}
An [ai] or [director] event is not in the script's words: play its trigger first, then the move as the person's reaction to it, written in \`action\` or \`performance\` (\`purpose\` is not printed); never a bare move.
For each event put {event_id, phase: "completes"} on the one shot where it is done; if it plays over several shots, also {event_id, phase: "begins"} on the shot where it starts. Events of one person complete in their contract order.

## Boards (Reference Resolver)
${boards.join('\n') || '- none'}
${ctx.location ? `- Location: ${ctx.location.image ?? `NO STATE BOARD (${ctx.location.needed})`}${ctx.location.phrase ? ` — "${ctx.location.phrase}"` : ''}` : ''}
${trans.join('\n')}

## Place: anchors [zone] and the two views of the location board
Anchors: ${anchors || 'none'}
${views.join('\n')}
A shot that shows the place from one of these views sets \`environment_view\` (the prompt then names that half of the board).
${camBlock}
## Screens, pages and photos (contract displays; the code prints them)
${dsp.join('\n') || '- none'}
Every shot that frames one of these surfaces sets \`display\`: [{id, side: face|back, faces?: the CHAR-id it is turned to}]. "face": the camera sees what it shows; the code prints it in that shot only, with the people in it bound to their boards. Frame it so that is possible: an insert, over the shoulder of the person it is turned to, or a wall screen behind the speaker. "back": the camera faces the person reading or filming, so it sees only the back; the code says so. Never describe what a surface shows in framing, action or performance. A display no shot sets to "face" is not seen by the audience.

${earlierContext(seg, ctx.view || contract, scene, ctx.earlier, ctx.waiting)}

${READABILITY}

## Open decisions (never choose; declare what your shots assume)
${ods || '- none'}

## Knowledge (${cardsLog.loaded.join(', ')})
${cards}

## Shot fields (shot-plan/2)
{t:[a,b], beats:[{id, how: ${HOW.join('|')}}], purpose, framing (starts with the subject the frame is built on, then size, then angle; name every person or object you place), camera, action, performance, dialogue:[{beat, sentences:[...], emotion}], sfx:[], cast:[{who, read: ${READ.join('|')}}], shot_type: ${SHOT_TYPES.join('|')} (every shot), visible_entities:[{who, read: present|offscreen, why?: ${OFFSCREEN_WHY.join('|')}}] (every wide/establishing/group shot: each other person present in the zones it shows, [] if none), state_event_refs:[{event_id, phase: begins|completes}] (only on shots that play an event), props:[{id, holder, to?, read?: detail|present}], display?: [{id, side: face|back, faces?}] (see Screens), environment_view?: primary|secondary, cam? (see Camera), transient_state? (true only inside this shot), proposed_event? {who, attr, to, why} (a lasting change you propose to the Owner; not state, not printed), end_state, end_print?, cut_out: hard|match|dialogue|end}.
Plan-level: schema "shot-plan/2", segment, intent, scene_type, shot_count_reasoning, knowledge_cards, assumptions, audio {ambience:[...], music:"none"}. No \`blocking\`.
Positions, postures, facing and looks come from the events above and are printed by code: do not restate them, and never write a place, posture or look the state does not have (the linter warns, W1-W3, W7). A person changes place or look only through an event of the contract. Facing is the body against a fixed thing, never a rule about who looks at whom.
Write names (${(contract.characters || []).map((c) => c.name).join(', ')}), never image tokens. Each field <= ~25 words. Positive, visible behaviour; negatives only for sound or subtitles.
`;
}
