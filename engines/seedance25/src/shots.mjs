// The shot plan (shots.json, "shot-plan/2"): shape and references only. What contradicts the script or the state is in
// lint.mjs and objstate.mjs; what the direction must have is in director.mjs.
import { issue } from './util.mjs';
import { displaysIn } from './contract.mjs';
import { cameraShape } from './camera.mjs';

export const HOW = ['main', 'background', 'camera_beat', 'continued', 'offscreen_sound'];
export const READ = ['face', 'body', 'back', 'blurred', 'offscreen'];
const CUTS = ['hard', 'match', 'dialogue', 'end'];
const TEXT_FIELDS = ['framing', 'camera', 'action'];

export const PROP_READ = ['detail', 'present'];
// (shot-plan/2): what a shot adds beyond shot-plan/1.
export const SHOT_TYPES = ['wide', 'establishing', 'group', 'medium', 'close'];
export const WIDE_TYPES = ['wide', 'establishing', 'group'];
export const VISIBLE_READ = ['present', 'offscreen'];
export const OFFSCREEN_WHY = ['behind_camera', 'frame_edge', 'occluded'];
export const EVENT_PHASES = ['begins', 'completes'];
export const ENV_VIEWS = ['primary', 'secondary'];
export const DISPLAY_SIDES = ['face', 'back'];
export function validateShotsV2(p, seg, rhythm, contract, sw = null) {
  const E = []; const W = [];
  const at = (w) => `segments/${seg.segment}/shots.json${w ? ' ' + w : ''}`;
  if (p.schema !== 'shot-plan/2') E.push(issue('SP0', at('schema'), 'schema must be "shot-plan/2"'));
  if (p.segment !== seg.segment) E.push(issue('SP0', at('segment'), `segment must be "${seg.segment}"`));
  if (!String(p.intent || '').trim()) E.push(issue('SP0', at('intent'), 'intent: one sentence (it is printed first)'));
  const rIds = new Set((rhythm.beats || []).map((b) => b.id));
  const chars = new Set((contract.characters || []).map((c) => c.id));
  // World on: objects inherited from earlier scenes may be shown too.
  const props = new Set([...(contract.props || []).map((x) => x.id), ...(sw?.items || []).map((x) => x.id)]);
  const ods = new Map((contract.open_decisions || []).map((d) => [d.id, d]));
  const shots = p.shots || [];
  if (!shots.length) E.push(issue('SP0', at('shots'), 'no shots'));
  // Displays of this segment (contract.displays within the segment's beats): the ids a shot may frame.
  const ctxDisplays = new Map(displaysIn(contract, seg.beats).map((d) => [d.id, d]));
  // A plan that places its camera with cam places it in every shot: a shot left without one reached the prompt with no
  // camera at all (the-perfect-couple EP11-S2-B shot 4, 2026-12-21).
  const camPlan = shots.some((s) => s?.cam && typeof s.cam === 'object');
  shots.forEach((s, i) => {
    const w = (f) => at(`shots[${i}]${f ? '.' + f : ''}`);
    // The camera places belong to the scene's own ground plan: a shot in another place (a memory, an intercut) has none.
    const elsewhere = (Array.isArray(contract.places) ? contract.places : []).some((pl) => pl.id === s?.place && pl.location !== contract.location?.id);
    if (camPlan && !s?.cam && !elsewhere) W.push(issue('SP11', w('cam'), 'cam: the other shots of this plan say where the camera stands; this one says nothing ({from | over, toward, height}, or {insert: display id} for a screen, page or photo alone in frame)'));
    // A screen insert stands to the surface it frames, and nobody is in its frame (a person in it needs a camera place).
    if (s?.cam && typeof s.cam === 'object' && 'insert' in s.cam) {
      if (!(s.display || []).some((d) => d?.id === s.cam.insert)) E.push(issue('SP11', w('cam.insert'), `cam.insert "${s.cam.insert}" is not a display this shot frames (its display[].id)`));
      const seen = (s.cast || []).filter((c) => !['offscreen', 'blurred'].includes(c?.read));
      if (seen.length) E.push(issue('SP11', w('cam.insert'), `an insert frames the surface alone, but ${seen.map((c) => c.who).join(', ')} ${seen.length > 1 ? 'are' : 'is'} read in it: give the camera a place ({from | over, toward, height})`));
    }
    if (!Array.isArray(s.t) || s.t.length !== 2) E.push(issue('SP1', w('t'), 't must be [start, end]'));
    for (const f of TEXT_FIELDS) if (typeof s[f] !== 'string' || !s[f].trim()) E.push(issue('SP1', w(f), `${f} is required`));
    if (typeof s.performance !== 'string') E.push(issue('SP1', w('performance'), 'performance is required (may be "" for an insert of an object)'));
    if ('end_state' in s) E.push(issue('SP1', w('end_state'), 'End is printed from the ledger; write light or mood words in end_note (no object or person state)'));
    if ('end_note' in s && (typeof s.end_note !== 'string' || !s.end_note.trim())) E.push(issue('SP1', w('end_note'), 'end_note: a non-empty sentence, or leave it out'));
    checkShotV2(s, w, chars, E, W, ctxDisplays);
    for (const b of s.beats || []) {
      if (!rIds.has(b.id)) E.push(issue('SP2', w('beats'), `unknown rhythm beat ${b.id}`));
      if (!HOW.includes(b.how)) E.push(issue('SP2', w('beats'), `how "${b.how}" not in ${HOW.join('|')}`));
    }
    for (const d of s.dialogue || []) {
      const line = seg.lines.find((l) => l.beat === d.beat);
      if (!line) { E.push(issue('SP3', w('dialogue'), `beat ${d.beat} is not a line of this segment`)); continue; }
      for (const k of d.sentences || []) if (!(k >= 1 && k <= line.sentences.length)) E.push(issue('SP3', w('dialogue'), `beat ${d.beat} has no sentence ${k}`));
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
  for (const [id, dsp] of ctxDisplays) if (dsp.caption !== true && dsp.beat >= seg.beats[0] && dsp.beat <= seg.beats[1] && !shots.some((s) => (s.display || []).some((d) => d.id === id && d.side === 'face'))) W.push(issue('SP12', at('shots'), `display ${id} is not seen: no shot sets it to side "face"`));
  return { errors: E, warnings: W };
}

// Shape of the shot-plan/2 fields. Whether an event ref fits the segment (B9) and who a wide shot must
// show (B11, second half) need the fold and are checked by the linter, not here.
function checkShotV2(s, w, chars, E, W, ctxDisplays = new Map()) {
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
    const reads = [...VISIBLE_READ, 'distant'];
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
  if ('display' in s) checkShotDisplay(s, w, chars, E, W, ctxDisplays);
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
function checkShotDisplay(s, w, chars, E, W, ctxDisplays) {
  if (!Array.isArray(s.display)) { E.push(issue('SP12', w('display'), 'display: a list of {id, side: face|back, faces?}')); return; }
  for (const d of s.display) {
    const dFields = ['id', 'side', 'faces', 'focus'];
    for (const k of Object.keys(d || {})) if (!dFields.includes(k)) E.push(issue('SP12', w('display'), `"${k}" is not a field (${dFields.join(', ')})`));
    if ('focus' in (d || {}) && !['sharp', 'soft'].includes(d.focus)) E.push(issue('SP12', w('display'), 'focus: sharp | soft'));
    if (!ctxDisplays.has(d?.id)) E.push(issue('SP12', w('display'), `${d?.id} is not a display of this segment (${[...ctxDisplays.keys()].join(', ') || 'none'})`));
    else if (ctxDisplays.get(d.id).caption === true) E.push(issue('SP12', w('display'), `${d.id} is a caption laid over the picture: the code prints it in the shot that plays its beat; it is not framed`));
    if (!DISPLAY_SIDES.includes(d?.side)) E.push(issue('SP12', w('display'), `side must be ${DISPLAY_SIDES.join(' | ')}`));
    if ('faces' in (d || {}) && !chars.has(d.faces)) E.push(issue('SP12', w('display'), `faces: a character of this scene (${d.faces})`));
    const toward = [].concat(s.cam?.toward ?? []);
    const read = (s.cast || []).find((c) => c.who === d?.faces)?.read;
    if (d?.side === 'face' && d.faces && toward.includes(d.faces) && read === 'face' && s.cam?.over !== d.faces) W.push(issue('SP12', w('display'), `the camera looks at ${d.faces}'s face while ${d.id} is turned to ${d.faces}, so it sees the back: frame it over ${d.faces}'s shoulder or as an insert, or set side "back"`));
  }
}
