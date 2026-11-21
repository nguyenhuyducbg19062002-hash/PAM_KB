// Inner life (pin source/inner-life.json { "innerLife": 1 }; the production template pins it; a film without the file builds byte for byte as before).
//
// Why (Bennett dinner, 2026-11-06; the user rendered the film and only segment 171, the one outburst of the script, felt acted): the plan wrote the OUTSIDE of
// the acting (what just happened, what the face does in two seconds, "A gives way to B": 392 of 678 chains, 33 with a strong emotion) and never the INSIDE: what
// the person feels and why now, what they want from the other, what they hide, how strongly, what they carried in from the scene before. A video model with
// only muscle instructions plays every clip from zero. A quiet scene is not quiet by default, it is quiet because somebody is holding something back, and a
// loud one is loud because of what came before.
//
// The two stages are one loop, in both directions (code does not read feelings, it keeps the loop closed):
//   inner life  ->  performance   each on-screen person has, per segment, an entry `inner`: { who, feeling, want, hides, level 0-10, turn?, to: { feeling, level } }.
//                                 The performance entries of their cuts carry a `level` (0-10) and walk from the opening level to the closing one: the first cut
//                                 starts within 1 of `level`, the last ends within 1 of `to.level`. The prompt gets one "Inner state" sentence per person.
//   performance ->  inner life    what the segment ENDS on (`to`) is what the next segment OPENS with: when it continues the one before it (does not open a scene,
//                                 a jump in time or place, a new look) the lock (innerlock.mjs) copies `to` into the next entry's feeling and level, so a clip starts
//                                 with what the clip before it built, and an author cannot restart a person from zero.
// A change of three or more levels inside a segment names its `turn`: what in THIS segment's beats does it (it must use a word of the beats). A person who keeps
// the same level over four or more segments of a scene says why in a note with "because". Restraint is allowed: it is a level and a `hides`, never a default.
// Nothing here reads a mood word. The checks are shape, range, chain and continuity.

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const words = (s) => clean(s).split(' ').filter(Boolean);

export const innerLifeOn = (input) => Number(input?.innerLife) >= 1;

const isLevel = (n) => Number.isInteger(n) && n >= 0 && n <= 10;
const people = (seg) => [...new Set((seg?.cuts ?? []).flatMap((c) => (c?.performance ?? []).filter((e) => e?.partial !== true && String(e?.who ?? '').startsWith('CHAR-')).map((e) => e.who)))];
/** the levels a person's performance entries carry in this segment, cut by cut */
const cutLevels = (seg, who) => (seg?.cuts ?? []).flatMap((c) => (c?.performance ?? []).filter((e) => e?.who === who && e?.partial !== true).map((e) => e.level));

/** the 5+ letter words of a text, lower case */
const bigWords = (s) => new Set((String(s ?? '').toLowerCase().match(/[a-z]{5,}/g) ?? []));

/** problems of one segment; no message has a semicolon (the blockers report splits on it) */
export function innerIssues(seg, beatText = '') {
  const out = [];
  const who = people(seg);
  if (!who.length) return out;
  const sid = seg.id;
  const entries = Array.isArray(seg?.inner) ? seg.inner : [];
  for (const w of who) {
    const e = entries.find((x) => x?.who === w);
    if (!e) { out.push(`${sid}: ${w} acts in this segment but has no entry in inner. Write who they are inside in this segment: feeling (what they feel and why now), want (to ...), hides, level 0 to 10, and to (how they end: feeling and level)`); continue; }
    const f = (name, v, min) => { if (words(v).length < min) out.push(`${sid}: inner of ${w} needs ${name} of at least ${min} words (a bare label such as "angry" tells the actor nothing: say at what or at whom and why now)`); };
    f('feeling', e.feeling, 4);
    if (!/^to\s+\S+/i.test(clean(e.want)) || words(e.want).length < 3) out.push(`${sid}: inner of ${w}: want is what they are trying to get from the other person in this exchange and starts with "to" ("to make him stop using their mother")`);
    f('hides', e.hides, 1);
    if (!isLevel(e.level)) out.push(`${sid}: inner of ${w}: level is a whole number from 0 to 10`);
    f('to.feeling', e.to?.feeling, 4);
    if (!isLevel(e.to?.level)) out.push(`${sid}: inner of ${w}: to.level is a whole number from 0 to 10`);
    if (isLevel(e.level) && isLevel(e.to?.level)) {
      const lv = cutLevels(seg, w);
      if (lv.some((n) => !isLevel(n))) out.push(`${sid}: every performance entry of ${w} carries level, a whole number from 0 to 10 (the intensity that cut shows)`);
      else if (lv.length) {
        const first = lv[0];
        const last = lv[lv.length - 1];
        if (lv.length === 1) {
          if (first < Math.min(e.level, e.to.level) - 1 || first > Math.max(e.level, e.to.level) + 1) out.push(`${sid}: ${w} has one cut at level ${first}, outside the segment's ${e.level} to ${e.to.level}`);
        } else {
          if (Math.abs(first - e.level) > 1) out.push(`${sid}: the first cut of ${w} is at level ${first} but inner opens at ${e.level}. The performance starts where the inner state starts`);
          if (Math.abs(last - e.to.level) > 1) out.push(`${sid}: the last cut of ${w} is at level ${last} but inner ends at ${e.to.level}. The performance ends where the inner state ends, because the next segment opens from it`);
        }
      }
      if (Math.abs(e.to.level - e.level) >= 3) {
        const turn = clean(e.turn);
        if (words(turn).length < 3) out.push(`${sid}: ${w} moves from level ${e.level} to ${e.to.level}. Say in turn what in this segment does it (an event or a line of these beats)`);
        else {
          const have = bigWords(beatText);
          if (![...bigWords(turn)].some((x) => have.has(x))) out.push(`${sid}: the turn of ${w} uses no word of this segment's beats. Name the event or the line that moves them`);
        }
      }
    }
  }
  return out;
}

const STEADY_REASON_RE = /\b(?:steady|constant|unchanged|same level|holds? the same)\b[^.;]{0,80}\bbecause\b/i;

/** a person who keeps one level over four or more segments of a scene: flat by default, unless a note says why */
export function innerSceneIssues(segs) {
  const out = [];
  const byScene = new Map();
  for (const s of segs ?? []) { if (!byScene.has(s?.scene)) byScene.set(s?.scene, []); byScene.get(s?.scene).push(s); }
  for (const [scene, list] of byScene) {
    const levels = new Map();
    for (const s of list) for (const e of s?.inner ?? []) {
      if (!isLevel(e?.level) || !isLevel(e?.to?.level)) continue;
      if (!levels.has(e.who)) levels.set(e.who, { n: 0, v: [] });
      const r = levels.get(e.who); r.n += 1; r.v.push(e.level, e.to.level);
    }
    const notes = list.flatMap((s) => [s?.note, ...(s?.cuts ?? []).map((c) => c?.note), ...(s?.inner ?? []).map((e) => e?.note)]).map(clean);
    for (const [who, r] of levels) {
      if (r.n >= 4 && Math.max(...r.v) - Math.min(...r.v) < 2 && !notes.some((n) => STEADY_REASON_RE.test(n))) {
        out.push(`${list[0].id}: ${who} stays at levels ${Math.min(...r.v)} to ${Math.max(...r.v)} over ${r.n} segments of scene ${scene}. A person who never changes in that long is either held back on purpose or not acted. Move the levels where the beats move them or write in a note a sentence with "steady because ..." that says why they hold`);
      }
    }
  }
  return out;
}

/** The numbers innerLines prints ("Intensity 5, 4 out of 10 across the shots"): compiler text, so never a character's age to the identity-leak gate. The feeling, want and hides words around them stay checked. */
const INTENSITY_RE = /\bIntensity \d+(?:, \d+)* out of 10(?: across the shots)?/g;
export const withoutIntensity = (text) => String(text).replace(INTENSITY_RE, ' ');

/** the "Inner state" sentences of a segment for the prompt, one per person: tagOf turns CHAR-X into the tag the prompt uses */
export function innerLines(seg, tagOf, { narrative = false } = {}) {
  const out = [];
  for (const e of seg?.inner ?? []) {
    if (!clean(e?.feeling) || !isLevel(e?.level) || !isLevel(e?.to?.level)) continue;
    const t = tagOf(e.who);
    if (!t) continue;
    const lv = cutLevels(seg, e.who).filter(isLevel);
    // narrative style (protocol.narrativeOn): there are no shots to count across, so the course of the intensity is said as a course: where it starts, where it ends, and the peak when it is higher than both
    const course = () => {
      const first = lv[0];
      const last = lv[lv.length - 1];
      const peak = Math.max(...lv);
      return first === last && peak === first ? `${first} out of 10 throughout` : `${first} out of 10 at the start and ${last} at the end${peak > Math.max(first, last) ? `, peaking at ${peak}` : ''}`;
    };
    const seq = narrative && lv.length > 1 ? course() : lv.length > 1 ? `${lv.join(', ')} out of 10 across the shots` : `${lv.length ? lv[0] : e.level} out of 10`;
    const end = clean(e.to?.feeling).replace(/[.;]+$/, '');
    out.push(`Inner state of ${t}: carries ${clean(e.feeling).replace(/[.;]+$/, '')}, wants ${clean(e.want).replace(/^to\s+/i, 'to ').replace(/[.;]+$/, '')}, hides ${clean(e.hides).replace(/[.;]+$/, '')}. Intensity ${seq}, ending ${end}.`);
  }
  return out;
}
