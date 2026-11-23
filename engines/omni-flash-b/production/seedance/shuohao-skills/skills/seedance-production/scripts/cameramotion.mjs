// Camera motion and cut length (two pins, both on in the production template; a film without the file builds byte for byte as before).
//
// source/camera-motion.json { "cameraMotion": 1 }
//   Why (docs/audit-2026-11-05/, then the Bennett dinner of 2026-11-06): the audit removed the anchors that pushed every cut to "static" ("Fixed is the
//   default", "tight cuts for the speaker") and asked for no quota. The authors then wrote the same pictures: of 476 cuts 452 were "static locked-off", 22
//   push-ins, 2 tracking; segments of three cuts were three mediums. Removing a push does not create a choice. This makes the choice a written one:
//     1. a segment whose cuts are all fixed (camera static and stability stable) says why, in the `note` of a cut, in a sentence that has the word "because"
//        ("fixed because the lie is the scene and nothing moves toward it"). One cut segments under 4s owe nothing.
//     2. a segment of three or more cuts that are all the same shot size says why too ("same size because the table is the one space").
//     3. a cut whose camera is `static` does not describe the camera following, panning, pushing, pulling or drifting (the fields contradicted each other:
//        E01-230 of Wedding, "the lens follows the arch" with camera static).
//   4. a camera that moves says what the move does (`cameraMove`): what the frame holds when it starts and where it ends or what it reveals. "Camera movement: Push in"
//      alone gave a renderer nothing to do and the render showed no move (Bennett test, 2026-11-07); the compiler prints the sentence after the move.
//   No quota of moves and no count of angles: a scene that is fixed on purpose passes with its reason, and coming back to the same angle (the master, the reverse of a conversation) is
//   how a room stays readable, so nothing here counts or limits camera positions (a limit on repeated positions was added on 2026-11-07 and removed the same day: it forced angle changes
//   that no beat asked for). What does not pass is a fixed camera nobody chose or a move that says nothing.
//   On a film pinned with source/scene-direction.json (scenedirection.mjs) rules 1 and 2 and the reused-reason check are off: every cut states its purpose instead, and asking for the word
//   "because" had bred sentences written to pass. Rules 3 and 4 stay: the fields of a cut must not contradict each other, and a move must say what it does.
//
// source/cut-length.json { "cutLength": 1, "maxCutSeconds": 9 }
//   Why: a cut was never longer than 5s, so a beat of 6s or a speech of 7s was forced into a run of `continues` cuts the author did not ask for, and the
//   cut count of a segment was set by that ceiling rather than by what the scene needs. Pinned, the ceiling of a cut is the content ceiling of a segment
//   (9s by default, never above it): a long beat is ONE cut unless the author splits it (cut split, cutsplit.mjs, any number of parts of 1.2s or more).
//   The minimum, the 9s content and 10s generated ceilings of a segment, the 7 reference images and the 3 people per cut stay.

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const words = (s) => clean(s).split(' ').filter(Boolean);

export const cameraMotionOn = (input) => Number(input?.cameraMotion) >= 1;

/** the longest a cut may be (its end hold excluded): the params value, or the pinned one up to the content ceiling of a segment */
export function cutMaxOf(input, p) {
  const pinned = Number(input?.cutLength?.maxCutSeconds);
  if (!(Number(input?.cutLength?.cutLength ?? input?.cutLength?.on ?? 1) >= 1) || !(pinned > p.maxCutSeconds)) return p.maxCutSeconds;
  return Math.min(pinned, p.maxContentSeconds);
}

/** a sentence that says the choice was made: "fixed because …", "static because …", "same size because …" */
export const FIXED_REASON_RE = /\b(?:fixed|static|locked[- ]off|held|same (?:size|framing|shot size))\b[^.;]{0,80}\bbecause\b/i;
const CAMERA_FOLLOWS_RE = /\b(?:camera|lens)\b[^.;]{0,25}\b(?:follows?|following|pans?|panning|pushes|pushing|pulls|pulling|tracks?|tracking|drifts?|drifting|tilts?|tilting|moves?|moving|rises?|circles?)\b/i;

const isMoving = (cut) => cut?.camera !== 'static' || (cut?.stability && cut.stability !== 'stable');
const reasonIn = (seg) => [seg?.note, ...(seg?.cuts ?? []).map((c) => c?.note)].some((n) => FIXED_REASON_RE.test(clean(n)));

/** the reason sentences a segment's notes carry, lower case and spaces collapsed (empty when none) */
export const reasonsOf = (seg) => [seg?.note, ...(seg?.cuts ?? []).map((c) => c?.note)].flatMap((n) => clean(n).split(/(?<=[.!?])\s+/)).filter((x) => FIXED_REASON_RE.test(x)).map((x) => x.toLowerCase().replace(/[^a-z0-9 ]+/g, '').replace(/ +/g, ' ').trim());
export const REASON_REUSE_LIMIT = 2;

/**
 * A reason is the scene's own. The same sentence in a third segment is a stamp, not a reason: `seen` is a Map kept by the caller over the whole run
 * (sentence -> segment ids that used it). Returns the problems of this segment and records its sentences.
 */
export function reasonReuseIssues(seg, seen) {
  const out = [];
  for (const r of new Set(reasonsOf(seg))) {
    const ids = seen.get(r) ?? [];
    if (ids.length >= REASON_REUSE_LIMIT) out.push(`${seg.id}: the camera note "${r.slice(0, 80)}" is already the reason of ${ids.join(' and ')}. Write the reason of this segment, what in THIS scene makes the camera stay fixed or the size stay the same`);
    seen.set(r, [...ids, seg.id]);
  }
  return out;
}

/** problems of one segment; the message has no semicolon (the blockers report splits on it). reasons: false leaves out rules 1 and 2 (source/scene-direction.json) */
export function cameraMotionIssues(seg, { reasons: askReasons = true } = {}) {
  const out = [];
  const cuts = seg?.cuts ?? [];
  if (!cuts.length) return out;
  const sid = seg.id;
  const long = cuts.reduce((n, c) => n + (Number(c?.seconds) || 0), 0);
  const reason = reasonIn(seg);
  if (askReasons && (cuts.length >= 2 || long >= 4) && !cuts.some(isMoving) && !reason) {
    out.push(`${sid}: every cut has a fixed camera and no cut note says why. Decide it from the story, not from variety: move the camera only where the beat gives it something to follow (a person who crosses to someone, a distance that closes on a realisation, a reveal, a body that cannot keep still), or write in the note of one cut a sentence with "because" that says why it stays fixed ("fixed because the performance carries it and a move would be for its own sake")`);
  }
  if (askReasons && cuts.length >= 3 && new Set(cuts.map((c) => c?.size)).size === 1 && !reason) {
    out.push(`${sid}: all ${cuts.length} cuts are the same shot size (${cuts[0]?.size}) and no cut note says why. Change the size only where the beat changes (a wide for the room, a close for the thought, an insert for the thing that matters) or write in the note of one cut a sentence with "same size because"`);
  }
  cuts.forEach((c, i) => {
    if (c?.camera !== 'static') return;
    const hit = ['action', 'eyeline', 'composition', 'focus'].map((f) => ({ f, m: String(c?.[f] ?? '').match(CAMERA_FOLLOWS_RE) })).find((x) => x.m);
    if (hit) out.push(`${sid}#${i + 1}: camera is static but the ${hit.f} says "${hit.m[0]}". Pick one: set the camera to the move the text describes, or rewrite the text so the camera does not move`);
  });
  return out;
}

/* ---- the move says what it does ---- */
const MOVE_FROM_RE = /\b(?:from|starts?|opens?|begins?|set on)\b/i;
const MOVE_TO_RE = /\b(?:to|until|onto|ends?|finish(?:es|ing)?|settles?|stops?|arrives?|reveals?|lands?)\b/i;

/** the text a moving cut prints after its move (empty for a fixed camera or no text) */
export const cameraMoveText = (cut) => (cut?.camera && cut.camera !== 'static' ? clean(cut?.cameraMove) : '');

/** problems of one segment: a move that does not say what it holds at the start and where it ends */
export function cameraMoveIssues(seg) {
  const out = [];
  (seg?.cuts ?? []).forEach((c, i) => {
    if (!c?.camera || c.camera === 'static') return;
    const m = clean(c.cameraMove);
    if (words(m).length < 8 || !MOVE_FROM_RE.test(m) || !MOVE_TO_RE.test(m)) out.push(`${seg.id}#${i + 1}: camera is ${c.camera} but cameraMove does not say what the frame holds when the move starts and where it ends or what it reveals. Write one sentence of eight words or more, for example: starts on a medium of both at the table and closes to her eyes as the line lands`);
  });
  return out;
}
