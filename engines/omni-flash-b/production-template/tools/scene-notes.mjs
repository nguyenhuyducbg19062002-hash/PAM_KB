// Scene notes: what the lead read in the source that every author of a segment must see, whoever writes it and whichever range they were given.
//
//   source/scene-notes.json   OPTIONAL, written by the lead BEFORE the work is divided (a film without the file works exactly as before).
//   { "schema": "scene-notes/1", "notes": [ { "scene": "EP01-S3", "kind": "camera-placement", "beats": [4, 5], "quote": "...", "text": "..." }, ... ] }
//
// Six kinds. Code cannot decide any of them from the text, so there is NO content gate: the file is validated for form and for quotes
// (a quote must be verbatim source text, so a note cannot drift from the script) and then printed on every segment it touches by the author tools.
//   geometry          who or what is on which side, which way something moves, falls or opens, who acts on whom                        text            beats optional
//   hazard            a danger that stays active over the beats named; it does not stop because the shot changes                      text, beats
//   state             a state that must hold across segments (an injury, an object in a hand, a door open or shut)                    text            beats optional
//   contradiction     two beats of the source disagree; `decision` says what the plan shows, so nobody invents a joining movement    text, decision, quotes[{beat, quote}] (2+), beats
//   conversion        the script the pipeline reads dropped or changed something the original has (Vietnamese -> English)             text, quote (the English beat), original (the original text), beats
//   camera-placement  a source sentence that says where the camera is, not how a body is turned                                      text, quote, beats
//
// Production cannot recover an action that is absent from the script it is given, in any language: a conversion note records a difference somebody
// found by reading both versions; it is not found by this tool. Compare the original and the converted script before the pipeline starts.

import { existsSync, readFileSync } from 'node:fs';

export const NOTE_KINDS = ['geometry', 'hazard', 'state', 'contradiction', 'conversion', 'camera-placement'];
const NEEDS_BEATS = new Set(['hazard', 'contradiction', 'conversion', 'camera-placement']);
const KEYS = new Set(['scene', 'kind', 'beats', 'text', 'quote', 'quotes', 'decision', 'original']);

const plain = (s) => String(s ?? '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const filled = (s) => typeof s === 'string' && s.trim().length > 0;

/**
 * Read and validate source/scene-notes.json against the scenes of the input ({ id, beats: [{ text }] }).
 * @returns {{ notes: object[], errors: string[] }}  a missing file is no notes and no error
 */
export function loadSceneNotes(file, scenes) {
  if (!existsSync(file)) return { notes: [], errors: [] };
  const errors = [];
  let doc;
  try { doc = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { return { notes: [], errors: [`scene-notes.json is not valid JSON: ${e.message}`] }; }
  const byId = new Map((scenes ?? []).map((s) => [s.id, s]));
  const notes = Array.isArray(doc.notes) ? doc.notes : [];
  if (!Array.isArray(doc.notes)) errors.push('scene-notes.json has no "notes" array');
  notes.forEach((n, i) => {
    const tag = `note ${i + 1} (${n?.scene ?? '?'} ${n?.kind ?? '?'})`;
    const bad = (m) => errors.push(`${tag}: ${m}`);
    for (const k of Object.keys(n ?? {})) if (!KEYS.has(k)) bad(`unknown field "${k}"`);
    const scene = byId.get(n?.scene);
    if (!scene) return bad(`scene "${n?.scene}" is not a scene of the input`);
    if (!NOTE_KINDS.includes(n.kind)) return bad(`kind must be one of ${NOTE_KINDS.join(' / ')}`);
    if (!filled(n.text)) bad('"text" is required');
    let from = 1;
    let to = scene.beats.length;
    if (n.beats == null) {
      if (NEEDS_BEATS.has(n.kind)) bad('"beats": [from, to] is required for this kind');
    } else if (!Array.isArray(n.beats) || n.beats.length !== 2 || !n.beats.every(Number.isInteger) || n.beats[0] < 1 || n.beats[1] > scene.beats.length || n.beats[0] > n.beats[1]) {
      return bad(`"beats" must be [from, to] inside beats 1..${scene.beats.length}`);
    } else [from, to] = n.beats;
    const inRange = (b, q) => Number.isInteger(b) && b >= from && b <= to && plain(scene.beats[b - 1]?.text).includes(plain(q));
    const quoted = (q) => filled(q) && Array.from({ length: to - from + 1 }, (_, k) => from + k).some((b) => inRange(b, q));
    if (n.kind === 'camera-placement' || n.kind === 'conversion') if (!quoted(n.quote)) bad('"quote" must be verbatim text of a beat in the range');
    if (n.kind === 'conversion' && !filled(n.original)) bad('"original" (the original-language text that was dropped or changed) is required');
    if (n.kind === 'contradiction') {
      if (!filled(n.decision)) bad('"decision" (what the plan shows) is required');
      const qs = Array.isArray(n.quotes) ? n.quotes : [];
      if (qs.length < 2 || new Set(qs.map((q) => q?.beat)).size < 2) bad('"quotes" needs at least two entries on two different beats');
      for (const q of qs) if (!inRange(q?.beat, q?.quote)) bad(`quote on beat ${q?.beat} is not verbatim text of that beat (inside the range)`);
    }
  });
  return { notes: errors.length ? [] : notes, errors };
}

/** The notes that touch a segment: same scene, and (when the note names beats) overlapping the beats one of its cuts claims. */
export function notesForCuts(notes, cuts, defaultScene) {
  return (notes ?? []).filter((n) => (cuts ?? []).some((c) => (c.scene ?? defaultScene) === n.scene && (!n.beats || (n.beats[0] <= c.beats[1] && n.beats[1] >= c.beats[0]))));
}

/** One printable line for an author. */
export function describeNote(n) {
  const where = n.beats ? ` beats ${n.beats[0] === n.beats[1] ? n.beats[0] : `${n.beats[0]}-${n.beats[1]}`}` : ' (whole scene)';
  const extra = n.kind === 'contradiction'
    ? ` | the source says: ${n.quotes.map((q) => `beat ${q.beat} "${q.quote}"`).join(' vs ')} | DECISION: ${n.decision} (write the decision in the cut's note; add no movement that joins the two)`
    : n.kind === 'conversion' ? ` | original: "${n.original}" | script: "${n.quote}"`
    : n.kind === 'camera-placement' ? ` | "${n.quote}" says where the camera is; it is not a body turned away, an action or an event`
    : '';
  // a lead's settled decision on any other kind of note (a geometry note that says which way the gate falls) must reach the authors too
  const settled = n.kind !== 'contradiction' && filled(n.decision) ? ` | DECISION: ${n.decision} (the plan shows exactly this; the lead settled it)` : '';
  return `NOTE [${n.kind}]${where}: ${n.text}${extra}${settled}`;
}

/**
 * Sentences of an action beat that are camera language (the Writer's "The camera shows only ...", "POV", "zooms"; a shot call in capitals is the Writer's own and is left alone). Advisory: shown to authors, never a gate.
 * A camera sentence says where the camera is and what it shows; it does not say how a body is turned or what moves.
 */
export const CAMERA_LANGUAGE = /\bcamera\b|\bPOV\b|\bzooms?\b/i;
export function cameraSentences(text) {
  return String(text ?? '').split(/(?<=[.!?])(?<!\b(?:Mr|Mrs|Ms|Dr|St|Jr|Sr)\.)\s+/).filter((s) => CAMERA_LANGUAGE.test(s));
}

/* ---------------------------------------------------------------------------------------------------------------------------------------
 * Notes the lead does not have to type: what a careful reader copies out of the script, found from the script's own words.
 *
 * `detectSceneNotes(scenes)` is deterministic and generic (English lexicons only, nothing about any film). It never decides what the script does not say:
 *   - AUTO NOTES (printed on the segments they touch, marked [auto]; computed on every run, never written into scene-notes.json):
 *       camera-placement  a Writer sentence about the camera (the same sentences the author tools already flag)
 *       hazard            a physical danger named in two or more action beats close together: active from the first to the last of them
 *       geometry          the positions and sides the script states itself, quoted, for the whole scene (so the author of beats 14-18 sees what beat 8 fixed)
 *   - OPEN DECISIONS (never guessed): places where the script is silent or disagrees about something that fixes an action, a position or a result
 *       contradiction     a hold is lost (taken / yanked / torn out of a hand) and a later beat says someone keeps holding on
 *       direction         a structure gives way (collapses, buckles, gives way ...) and the beat says neither which way nor onto whom
 *     A decision stays open until a lead note over the same beats carries a `decision` (any kind; a contradiction note must). Until then the author tools print it
 *     on the segments it touches and the run's report lists it for the Owner; the plans keep to the beat and add nothing that settles it.
 * The lead still reads the scenes (positions the script leaves open are the lead's to record), but starts from a prepared list, not from nothing.
 * ------------------------------------------------------------------------------------------------------------------------------------- */

/** physical danger in an action beat (strong words only: a bump, a crash or a slap is not a hazard) */
export const PERIL = /\b(?:zombies?|infected|undead|monsters?|gunmen|gunman|assailants?|attackers?)\b|\b(?:attacks?|attacked|attacking|lunges?|lunged|lunging|chas(?:e|es|ed|ing)|pursu(?:e|es|ed|ing)|ambush\w*|gunshots?|gunfire|shoots?|shooting|stabs?|stabbed|knife|gun|rifle|pistol|explod\w*|explosions?|collaps\w+|buckl\w+|burning|flames|hostages?|trapped)\b/i;
/** a position, side or relation to a place that the script states */
export const POSITION = /\b(?:wrong side|other side|far side|near side|this side|inside the|outside the|from behind|behind (?:him|her|them|it|me|us|you)|opposite (?:way|direction|directions|side)|head-on|face to face|across from|in front of|locking \w+ (?:in|out|on))\b/i;
const LOSS_OF_HOLD = /\b(?:yanks?|snatch\w*|rips?|tears?|wrenches?|wrests?|pries|pulls?|grabs?|takes?)\b[^.!?]{0,40}\b(?:out of|from|away from)\b[^.!?]{0,24}\b(?:hand|hands|grip|fingers|arms?)\b/i;
const KEEPS_HOLD = /\b(?:keeps? holding(?: on)?|still (?:holds|holding|clutch\w*)|holds? on\b|hangs? on\b|clings?\b|refuses to let go|won't let go|keeps? (?:her|his|their) grip)/i;
// a structure (not a person or a creature) giving way: the subject is a thing that stands between or over people
const STRUCTURAL = /\b(?:gate|fence|wall|door|barricade|barrier|roof|ceiling|floor|bridge|building|tower|hatch|shutter|window|railing|shelf|column|structure|ladder|tree|pole|stairs?|platform|scaffold\w*|shelter|ground)\b[^.!?,;]{0,30}\b(?:collapses?|buckles?|topples?|caves? in|crumbles?|gives? way|breaks? (?:open|down))\b/i;
const CAMERA_SENTENCE = /\bthe camera (?:shows|pulls|glides|moves|follows|switches|rises|stays|tilts|pans|zooms|cuts|holds|pushes|sweeps|drifts|slowly|lingers|retreats|rushes)\b|\bPOV\b/i;
const ENTITY = /\b(?:zombies?|infected|undead|monsters?|gunmen|gunman|assailants?|attackers?)\b/i;
const DIRECTION = /\b(?:inward|inwards|outward|outwards|toward|towards|onto|into|away from|forward|backward|backwards|on top of|over (?:him|her|them|it)|against)\b/i;

const clip = (s, n = 150) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const sentencesOfText = (t) => String(t ?? '').split(/(?<=[.!?])(?<!\b(?:Mr|Mrs|Ms|Dr|St|Jr|Sr)\.)\s+/).map((s) => s.trim()).filter(Boolean);
const actions = (scene) => (scene.beats ?? []).map((b, i) => ({ n: i + 1, text: String(b.text ?? b.action ?? ''), action: (b.kind ?? (b.action != null ? 'action' : '')) === 'action' })).filter((b) => b.action && b.text);
const hitSentence = (text, re) => sentencesOfText(text).find((s) => re.test(s)) ?? text;
/** the stretches of a scene in which a danger is on screen: [{ span: [from, to], hits }] (two or more peril beats, no gap of more than 8 beats between neighbours) */
export function hazardSpans(scene) {
  const hits = actions(scene).filter((b) => PERIL.test(b.text));
  const groups = [];
  for (const h of hits) {
    const g = groups[groups.length - 1];
    // a named threat (zombies, infected, gunmen ...) keeps hammering until the script ends it: it bridges a longer gap than a single act of violence does
    const gap = g ? h.n - g[g.length - 1].n : Infinity;
    if (g && gap <= (ENTITY.test(h.text) && g.some((x) => ENTITY.test(x.text)) ? 20 : 8)) g.push(h); else groups.push([h]);
  }
  return groups.filter((g) => g.length >= 2).map((g) => ({ span: [g[0].n, g[g.length - 1].n], hits: g }));
}

/** @returns {{ auto: object[], candidates: object[] }} */
export function detectSceneNotes(scenes) {
  const auto = [];
  const candidates = [];
  for (const scene of scenes ?? []) {
    const acts = actions(scene);
    for (const b of acts) {
      for (const s of cameraSentences(b.text).filter((x) => CAMERA_SENTENCE.test(x))) auto.push({ origin: 'auto', scene: scene.id, kind: 'camera-placement', beats: [b.n, b.n], quote: s, text: 'The Writer says where the camera is in this beat.' });
    }
    for (const { span, hits } of hazardSpans(scene)) {
      const shown = [hits[0], hits[hits.length - 1]].filter((h, i, a) => a.indexOf(h) === i).map((h) => `beat ${h.n} "${clip(hitSentence(h.text, PERIL), 90)}"`);
      auto.push({ origin: 'auto', scene: scene.id, kind: 'hazard', beats: span, text: `A physical danger is on screen in ${hits.length} beats (${shown.join('; ')}). It is active from beat ${span[0]} to beat ${span[1]} and does not stop because the shot changes; a line spoken in this stretch is spoken under it.` });
    }
    const pos = acts.flatMap((b) => sentencesOfText(b.text).filter((s) => POSITION.test(s)).map((s) => ({ n: b.n, s })));
    if (pos.length >= 2) auto.push({ origin: 'auto', scene: scene.id, kind: 'geometry', text: `The script itself fixes these positions; keep them, and where it is silent do not invent a side: ${pos.slice(0, 5).map((p) => `beat ${p.n} "${clip(p.s)}"`).join('; ')}.` });
    for (const loss of acts.filter((b) => LOSS_OF_HOLD.test(b.text))) {
      const later = acts.find((b) => b.n > loss.n && b.n - loss.n <= 6 && KEEPS_HOLD.test(b.text));
      if (later) candidates.push({ scene: scene.id, kind: 'contradiction', beats: [loss.n, later.n], quotes: [{ beat: loss.n, quote: hitSentence(loss.text, LOSS_OF_HOLD) }, { beat: later.n, quote: hitSentence(later.text, KEEPS_HOLD) }] });
    }
    if ((scene.characters ?? []).length >= 2) {
      for (const b of acts) {
        // only the clause that holds the structural verb counts ("Ethan pulls her toward him, but the gate buckles": the direction belongs to the pull)
        const clause = sentencesOfText(b.text).flatMap((x) => x.split(/,|;|\bbut\b|\band\b|\bas\b/)).find((c) => STRUCTURAL.test(c));
        if (clause && !DIRECTION.test(clause)) candidates.push({ scene: scene.id, kind: 'direction', beats: [b.n, b.n], quotes: [{ beat: b.n, quote: hitSentence(b.text, STRUCTURAL) }] });
      }
    }
  }
  return { auto, candidates };
}

const overlaps = (a, b) => a.scene === b.scene && (!a.beats || !b.beats || (a.beats[0] <= b.beats[1] && a.beats[1] >= b.beats[0]));

/**
 * The notes the author tools show: the lead's file plus the auto notes the lead has not already covered (same kind over the same beats), and the decisions still open.
 * @returns {{ notes: object[], lead: object[], auto: object[], decisions: object[], errors: string[] }}
 */
export function loadEffectiveSceneNotes(file, scenes) {
  const { notes: lead, errors } = loadSceneNotes(file, scenes);
  const { auto, candidates } = detectSceneNotes(scenes);
  const kept = auto.filter((a) => !lead.some((l) => l.kind === a.kind && overlaps(l, a)));
  const decisions = candidates.filter((c) => !lead.some((l) => filled(l.decision) && overlaps(l, c)));
  return { notes: [...lead, ...kept], lead, auto: kept, decisions, errors };
}

/** the open decisions that touch a segment (same scene, overlapping the beats one of its cuts claims) */
export function decisionsForCuts(decisions, cuts, defaultScene) {
  return (decisions ?? []).filter((d) => (cuts ?? []).some((c) => (c.scene ?? defaultScene) === d.scene && d.beats[0] <= c.beats[1] && d.beats[1] >= c.beats[0]));
}

/** one printable line for an author */
export function describeDecision(d) {
  const where = d.beats[0] === d.beats[1] ? `beat ${d.beats[0]}` : `beats ${d.beats[0]}-${d.beats[1]}`;
  const tail = "No decision is recorded: keep to the beat of your own cut, add no movement or direction the script does not give, say in the cut's `note` what you did; the lead reports it.";
  if (d.kind === 'direction') return `DECISION NEEDED (${where}): "${d.quotes[0].quote}" - the script says neither which way it goes nor onto whom. ${tail}`;
  return `DECISION NEEDED (${where}): the script says "${d.quotes[0].quote}" (beat ${d.quotes[0].beat}) and later "${d.quotes[1].quote}" (beat ${d.quotes[1].beat}); what is held in between is not stated. ${tail}`;
}

/** the JSON a lead writes to settle a decision (shown in the report so nobody has to look up the shape) */
const resolveSnippet = (d) => (d.kind === 'direction'
  ? { scene: d.scene, kind: 'geometry', beats: d.beats, text: '<who/what is where, which way it goes, onto whom>', decision: '<what the plan shows>' }
  : { scene: d.scene, kind: 'contradiction', beats: d.beats, text: '<what the two beats disagree about>', quotes: d.quotes, decision: '<what the plan shows>' });

/**
 * planning/scene-notes-report.json + SCENE-NOTES-REPORT.md: what was prepared, what is still a decision, and which scenes the lead reads before the work is divided.
 * Written by the skeleton step of a run (build-input), so a normal run always produces it. Deterministic (no timestamp).
 * @param writeFile (path, text) and mkdir (dir) are passed in so this module stays free of side effects
 */
export function writeSceneNotesReport(input, trialRoot, writeFile, mkdir) {
  const file = `${trialRoot}/source/scene-notes.json`;
  const eff = loadEffectiveSceneNotes(file, input.scenes);
  const sceneIds = [...new Set([...eff.notes.map((n) => n.scene), ...eff.decisions.map((d) => d.scene)])];
  const rows = sceneIds.map((id) => ({ scene: id, lead: eff.lead.filter((n) => n.scene === id).map((n) => n.kind), auto: eff.auto.filter((n) => n.scene === id).map((n) => n.kind), openDecisions: eff.decisions.filter((d) => d.scene === id).length }));
  const report = { schema: 'scene-notes-report/1', leadNotes: eff.lead.length, autoNotes: eff.auto.length, openDecisions: eff.decisions.length, fileErrors: eff.errors, scenes: rows, decisions: eff.decisions.map((d) => ({ ...d, question: describeDecision(d), toResolve: resolveSnippet(d) })) };
  const md = [
    '# Scene notes report', '',
    `Lead notes ${eff.lead.length} (source/scene-notes.json) · auto notes ${eff.auto.length} · open decisions ${eff.decisions.length}${eff.errors.length ? ` · FILE ERRORS ${eff.errors.length}` : ''}`, '',
    ...(eff.errors.length ? ['## scene-notes.json is not valid (its notes are not used until fixed)', '', ...eff.errors.map((e) => `- ${e}`), ''] : []),
    '## Before the work is divided (lead)', '',
    "Read each scene listed below once. The auto notes are what code found in the script's own words. Add to `source/scene-notes.json` what the script leaves open and the authors share:",
    'who stands where relative to what (a `geometry` note, whole scene: leave `beats` out), which way something falls or opens, what is still in a hand, what a danger does until it ends.',
    'Do not settle a decision below yourself when it changes an action, a position or a result: it goes to the Owner; the plans meanwhile keep to the beat and say so in the cut `note`.', '',
    ...(rows.length ? ['| scene | lead notes | auto notes | open decisions |', '|---|---|---|---|', ...rows.map((r) => `| ${r.scene} | ${r.lead.join(', ') || '-'} | ${r.auto.join(', ') || '-'} | ${r.openDecisions || '-'} |`)] : ['(no scene has an auto note or an open decision)']), '',
    `## Open decisions (${eff.decisions.length})`, '',
    ...(eff.decisions.length ? eff.decisions.flatMap((d, i) => [`### ${i + 1}. ${d.scene} beats ${d.beats.join('-')} (${d.kind})`, '', describeDecision(d), '', 'To settle it, add to `source/scene-notes.json` (notes array):', '', '```json', JSON.stringify(resolveSnippet(d), null, 2), '```', '']) : ['None.', '']),
    '## Auto notes', '',
    ...(eff.auto.length ? eff.auto.map((n) => `- ${n.scene} [${n.kind}]${n.beats ? ` beats ${n.beats.join('-')}` : ''}: ${n.text}${n.quote ? ` "${n.quote}"` : ''}`) : ['None.']), '',
  ].join('\n');
  mkdir(`${trialRoot}/planning`);
  writeFile(`${trialRoot}/planning/scene-notes-report.json`, `${JSON.stringify(report, null, 2)}\n`);
  writeFile(`${trialRoot}/planning/SCENE-NOTES-REPORT.md`, md);
  return report;
}

/** the lines a run prints about the report (empty when there is nothing to say) */
export function sceneNotesSummary(report) {
  if (!report) return [];
  const out = [`SCENE NOTES: ${report.leadNotes} from the lead, ${report.autoNotes} prepared from the script, ${report.openDecisions} open decision(s) - planning/SCENE-NOTES-REPORT.md`];
  for (const e of report.fileErrors ?? []) out.push(`  scene-notes.json: ${e}`);
  for (const d of report.decisions ?? []) out.push(`  DECISION NEEDED ${d.scene} beats ${d.beats.join('-')} (${d.kind}): ${d.quotes.map((q) => `"${clip(q.quote, 80)}"`).join(' / ')}`);
  return out;
}

/**
 * The danger stretches of a scene become DATA of the input (`scene.hazards = [[from, to], ...]`, beat numbers of the scene): the lead's hazard notes plus the ones found in the script.
 * The authors read the same stretches in their notes; the performance derivation (a listener's face, a line's act) reads them here, so a plea shouted over a collapsing gate
 * is not derived as a demand. A film without a hazard has no `hazards` field and compiles exactly as before.
 */
export function attachHazards(input, file) {
  const { notes } = loadEffectiveSceneNotes(file, input.scenes);
  for (const scene of input.scenes) {
    const spans = notes.filter((n) => n.scene === scene.id && n.kind === 'hazard' && n.beats).map((n) => [n.beats[0], n.beats[1]]);
    if (spans.length) scene.hazards = spans;
  }
  return input;
}
