// Exit carry-over: a person who walks out of the shot toward a door / exit is shown again ONLY by going on out the same way or by turning back on screen.
//
// Why (PAM 2026-12-11, the owner's film THE LAST KEY, EP03-S1-A -> EP03-S1-B, rendered on the same Seedance model PAM uses): clip A ends with Marcus walking
// toward the open bay door with his toolbox, his back to the room, and Brandon calling after him. Clip B opens on Marcus again — and the model drew him walking IN
// from the bay door toward the camera, as if he had come back without a reason. The script said "Marcus stops at the threshold. Turns." but nothing in clip B
// carried "he is on his way out, back to the room"; clip B's opening state even put him back at the workbench. The owner's rule: when A walks out, someone
// speaks, the clip ends and A is seen again, A must visibly TURN BACK (or keep walking out) so the join is logical.
//
// The rule, in plan data (pin source/exit-turn.json, input.exitTurn >= 1):
//   - a person is LEAVING after a cut whose travel sends them to a way out (`to` names a door, doorway, threshold, exit, gate, stairs, hall, corridor,
//     outside, the street / lot / yard / porch …) or whose action walks them out / away / toward such a way out;
//   - the next cut that shows a leaving person — later in the same segment, or in the next segment when it continues the scene (continuity.mjs lockOpeningOf
//     = null) — carries `exitCarry: [{ who: 'CHAR-X', at: 'the open bay door', then: 'turn' | 'leave' }]`:
//       then 'turn'  the person stops where the last shot left them, back to the room, and turns back to face the room on screen; they never walk in from there;
//       then 'leave' the person goes on out the same way; they do not turn back or come back in this shot.
//     Inside one segment a walk that simply goes on (the person listed again in `travel` toward a way out) needs nothing more: "Who moves" already continues it.
//     Across two segments it always needs exitCarry: each video is generated alone and the model starts the person facing the camera (EP03-S1-B).
//   - the compiler prints the matching line after the Action of that cut ("From the last shot: …"), from these data only.
// Without the pin nothing changes, byte for byte.

import { lockOpeningOf } from './continuity.mjs';

export const EXIT_TURN_LATEST = 1;
export const exitTurnOn = (input) => Number(input?.exitTurn) >= 1;

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const sentences = (t) => String(t ?? '').split(/(?<=[.;!?])\s+/).map((s) => s.trim()).filter(Boolean);

/** a way out of the place, in the words of a travel target */
export const EXIT_WORDS = /\b(?:doors?|doorway|threshold|exit|gates?|stairs|staircase|stairwell|hall|hallway|corridor|outside|out|street|lot|yard|porch|driveway|elevator|lobby|car park|parking)\b/i;
// walking out / away / toward a way out, said of a person in an action sentence. Verbs only in their verb forms: "his head toward the door" is a turn of
// the head and "the colour leaving his face" is no exit (THE SECOND FACE 37, 114: both were read as walking out)
const WAY_OUT = String.raw`(?:the |a |his |her |their )?(?:[a-z-]+ ){0,3}(?:doors?|doorway|threshold|exit|gates?|stairs|staircase|stairwell|hall|hallway|corridor|street|lot|yard|porch|elevator)\b`;
const LEAVING = new RegExp(String.raw`\b(?:walks|walking|heads|heading|strides|striding|goes|going|steps|stepping|hurries|hurrying|storms|storming|marches|marching|moves|moving|runs|running|rushes|rushing)\s+(?:(?:quickly|slowly|briskly|straight|calmly|unhurried)\s+)?(?:out|away|(?:on\s+)?(?:toward|towards|to|for|into|through|across|up|down)\s+${WAY_OUT})|\b(?:leaves|leaving|exits|exiting)\s+(?:the\s+)?(?:room|house|office|kitchen|bedroom|study|shop|garage|building|apartment|flat|party|bar|restaurant|frame)\b|\b(?:walks?|storms?|slips?|marche?s?|hurr(?:y|ies)|heads?|go|goes)\s+out\b|\b(?:walks|strides|storms|stalks|marches)\s+(?:quickly\s+)?off\b`, 'i');
// at the door without going through it: shutting, locking, answering, blocking, switching a light, stepping back (THE SECOND FACE 77, 98, 173, 294)
const AT_DOOR = /\b(?:shuts?|(?:shoves?|swings?|pulls?|pushe?s?|eases?|kicks?|draws?)\b[^.;]{0,20}\bshut|closes?|slams?|locks?|bolts?|switch(?:es)? on|answers?|peers?|listens?|blocks?|steps? back|backs? (?:away|off|up))\b|\b(?:seizes?|grabs?|grips?|reaches? for|turns?)\b[^.;]{0,25}\b(?:knob|handle)\b|\b(?:opens?|yanks?|pulls?|throws?)\b[^.;]{0,20}\bopen\b/i;

// a place by or inside the way out is a place in the room, not a way out (the-last-ferry EP01-S4: Noah comes in, travel to 'inside the back door')
const IN_ROOM = /\b(?:inside|indoors|in front of|beside|by|near|next to|away from|from|across from|opposite|back toward|back towards|a step|a pace|half a pace|a body length|the foot of|(?:the )?(?:middle|centre|center) of|behind|among|along|in the)\b/i;
// coming in is the opposite of walking out
const ENTERING = /\b(?:comes?|coming|walks?|walking|steps?|stepping|hurries|hurrying|bursts?|bursting|slips?|slipping|leads?|leading|follows?|following)\s+(?:back\s+)?(?:in|inside|into)\b|\b(?:enters|entering|arrives|arriving|comes? back)\b/i;

const isChar = (to) => /^@?CHAR-/i.test(clean(to));
const exitTarget = (to) => !isChar(to) && EXIT_WORDS.test(clean(to)) && !IN_ROOM.test(clean(to));
const TAGS = /@CHAR-[A-Z0-9-]+/g;
/** the people who do the verb found at `at` in sentence `s`: the first person of its clause, with the people joined to them by "and" (English action
 * lines open a clause with its subject: "@ZOLA pats @MARCUS on the chest, turns, and leaves the room" — Zola leaves; THE SECOND FACE 234) */
function subjectsAt(s, at) {
  const cuts = [...s.slice(0, at).matchAll(/;|,\s*(?:while|as|then)\b|\bwhile\b|\bthen\b/gi)];
  const from = cuts.length ? cuts[cuts.length - 1].index + cuts[cuts.length - 1][0].length : 0;
  const clause = s.slice(from, at);
  // a tag right before the verb (a few words, no comma) is its subject, whatever kind it is: "@PROP-SPARE-KEY slips out" — the key, not Grace (the-spare-key 007)
  const all = [...clause.matchAll(/@[A-Z]+-[A-Z0-9-]+/g)];
  const near = all.at(-1);
  if (near && !/,/.test(clause.slice(near.index + near[0].length)) && clause.slice(near.index + near[0].length).trim().split(/\s+/).filter(Boolean).length <= 3) {
    if (!near[0].startsWith('@CHAR-')) return [];
    const out = [near[0].slice(1)]; // "@A and @B walk out": both
    for (let j = all.length - 2; j >= 0 && all[j][0].startsWith('@CHAR-') && /^\s*(?:,|and|,\s*and)\s*$/.test(clause.slice(all[j].index + all[j][0].length, all[j + 1].index)); j -= 1) out.push(all[j][0].slice(1));
    return out;
  }
  const tags = [...clause.matchAll(TAGS)];
  if (!tags.length) return [];
  const out = [tags[0][0].slice(1)];
  for (let j = 1; j < tags.length && /^\s*(?:,|and|,\s*and)\s*$/.test(clause.slice(tags[j - 1].index + tags[j - 1][0].length, tags[j].index)); j += 1) out.push(tags[j][0].slice(1));
  return out;
}
/** whether an action sentence of this cut has `who` doing a verb of `re` */
// a plain verb form ("go out", "walk out") counts only right after the people it belongs to: "@ELENA and @EVELYN watch the group go out" — the group goes (THE SECOND FACE 302)
const BASE_FORM = /^(?:walk|storm|slip|march|hurry|head|go)\s/i;
const rightAfterTag = (s, at) => /@CHAR-[A-Z0-9-]+\s+(?:\w+ly\s+)?$/.test(s.slice(0, at));
const does = (cut, who, re) => sentences(cut?.action).some((s) => { const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`); for (const m of s.matchAll(g)) if ((!BASE_FORM.test(m[0]) || rightAfterTag(s, m.index)) && subjectsAt(s, m.index).includes(who)) return true; return false; });
// going out THROUGH the way out, not only to it: "yanks it open and steps out into the hallway" leaves, "storms to the door and seizes the knob" does not
const OUT_THROUGH = /\b(?:walks|steps|goes|storms|slips|hurries|marches|strides|runs)\s+(?:\w+\s+)?out\b|\bleaves\s+(?:the\s+)?(?:room|house|office|kitchen|bedroom|study|shop|garage|building)\b|\b(?:walks|steps|goes|slips|hurries)\s+(?:\w+\s+)?through\b|\bdisappears\b/i;
const atDoorOnly = (cut, who) => does(cut, who, AT_DOOR) && !does(cut, who, OUT_THROUGH);
const leavesInAction = (cut, who) => does(cut, who, LEAVING) && !does(cut, who, ENTERING) && !atDoorOnly(cut, who);
const staysAtDoor = atDoorOnly;
// coming in is read leniently (any sentence that names the person): "@MILES comes in first, @NOAH and @JUNE behind him" brings all three in
const entersInAction = (cut, who) => sentences(cut?.action).some((s) => new RegExp(`@${esc(who)}(?![A-Za-z0-9-])`).test(s) && ENTERING.test(s));
// the action itself shows the return on screen: turns back / round, looks back, stops and turns, comes back (THE SECOND FACE 173: Zola shuts the door, comes back to the bed)
const TURNING = /\b(?:turns?|turning|swings?|spins?|wheels?|whirls?|twists?|twisting)\s+(?:back|round|around)\b|\bturns? to (?:face|look)\b|\blooks? back\b|\bstops?\b[^.;]*\bturns?\b|\b(?:comes?|coming|walks?|walking|heads?|heading)\s+back\b/i;
const turnsInAction = (cut, who) => does(cut, who, TURNING);
const carryOf = (cut, who) => (Array.isArray(cut?.exitCarry) ? cut.exitCarry : []).find((e) => e?.who === who) ?? null;

/**
 * Who is on the way out after each cut. Returns, per cut, the people who are leaving at its END (Map who -> where), and per cut the leaving people it shows
 * that were leaving at the end of the cut before (the ones that need exitCarry).
 * @param seg     the plan segment
 * @param before  Map who -> where: people leaving at the end of the previous segment (only for a continuing segment; empty otherwise)
 */
export function exitFlow(seg, before = new Map()) {
  const leaving = new Map(before);
  const steps = [];
  const shownSinceJoin = new Set();
  (seg?.cuts ?? []).forEach((cut, i) => {
    const listed = new Set(cut?.characters ?? []);
    const travel = Array.isArray(cut?.travel) ? cut.travel : [];
    const needs = [];
    for (const who of listed) {
      if (!leaving.has(who)) continue;
      const crossJoin = before.has(who) && !shownSinceJoin.has(who);
      const goesOn = travel.some((t) => t?.who === who && exitTarget(t?.to)) && !entersInAction(cut, who);
      // inside one segment, an action that shows the turn or the return is the join itself; across two segments a walk that goes on still needs the line
      // inside one segment the walk may also simply end where it was going ("stops at the ajar bedroom door", THE SECOND FACE 115): the shot after it is written
      const halts = !crossJoin && does(cut, who, /\b(?:stops?|halts?|pauses?|comes? to a stop|stands?)\b[^.;]{0,20}\b(?:at|in|on)\b/i);
      const returns = (turnsInAction(cut, who) && !(crossJoin && goesOn)) || halts;
      if (!returns && (crossJoin || !goesOn)) needs.push({ who, at: leaving.get(who), crossJoin });
    }
    for (const who of listed) shownSinceJoin.add(who);
    for (const n of needs) leaving.delete(n.who); // reported once: the fix of this cut (exitCarry) decides what follows, not a chain of repeats
    // what this cut does to each person
    for (const who of listed) {
      const c = carryOf(cut, who);
      const t = travel.find((x) => x?.who === who);
      if (c && clean(c.then) === 'turn') leaving.delete(who);
      if (c && clean(c.then) === 'leave') leaving.set(who, clean(c.at) || leaving.get(who) || 'the way out');
      if (entersInAction(cut, who) || turnsInAction(cut, who)) leaving.delete(who);
      else if (t && exitTarget(t.to) && !staysAtDoor(cut, who)) leaving.set(who, clean(t.to));
      else if (t) leaving.delete(who);
      else if (!t && leavesInAction(cut, who)) leaving.set(who, leaving.get(who) ?? 'the way out');
    }
    steps.push({ cut: i, needs, leavingAfter: new Map(leaving) });
  });
  return { steps, leavingAtEnd: leaving };
}

/** gate exit-turn: "SEG#N: …" items for the whole plan (pinned runs only) */
export function exitTurnIssues(input, plan) {
  if (!exitTurnOn(input)) return [];
  const out = [];
  let carry = new Map();
  const missed = new Map(); // who -> segments in a row that carried them as leaving without showing them
  (plan?.segments ?? []).forEach((seg, k) => {
    const id = seg?.id ?? `#${k + 1}`;
    const before = k > 0 && lockOpeningOf(input, seg) === null ? carry : new Map();
    const { steps, leavingAtEnd } = exitFlow(seg, before);
    for (const st of steps) {
      const cut = seg.cuts[st.cut];
      const cid = `${id}#${st.cut + 1}`;
      for (const e of Array.isArray(cut?.exitCarry) ? cut.exitCarry : []) {
        if (!e?.who || !(cut?.characters ?? []).includes(e.who)) out.push(`${cid}: exitCarry names ${e?.who ?? '(nobody)'}, who is not in this cut's characters`);
        if (!['turn', 'leave'].includes(clean(e?.then))) out.push(`${cid}: exitCarry for ${e?.who}: then must be 'turn' or 'leave'`);
        if (!clean(e?.at)) out.push(`${cid}: exitCarry for ${e?.who}: at must say where the last shot left them, in words (the open bay door)`);
        for (const key of Object.keys(e ?? {})) if (!['who', 'at', 'then'].includes(key)) out.push(`${cid}: exitCarry: unknown field "${key}" (who, at, then)`);
      }
      for (const n of st.needs) {
        if (carryOf(cut, n.who)) continue;
        const where = n.at === 'the way out' ? 'a way out' : n.at;
        out.push(`${cid}: ${n.who} was walking out toward ${where} ${n.crossJoin ? 'at the end of the segment before' : 'in an earlier cut'}, and this cut shows ${n.who} again: add exitCarry: [{ who: '${n.who}', at: '${where}', then: 'turn' }] (${n.who} stops there and turns back to face the room on screen) or then: 'leave' (${n.who} goes on out the same way). Without it the model draws ${n.who} walking back in from ${where} with no reason (THE LAST KEY EP03-S1-B)`);
      }
    }
    // the owner's case is A walks out, B speaks (one clip), A is seen again: a leaving person waits through ONE segment that does not show them; after two
    // such segments they have gone, and a later appearance is an entrance, not a turn (THE SECOND FACE 134 -> 137: Evelyn went up the stairs, later opened the bedroom door)
    const shown = new Set((seg?.cuts ?? []).flatMap((c) => c?.characters ?? []));
    for (const w of [...missed.keys()]) if (!leavingAtEnd.has(w)) missed.delete(w);
    for (const w of leavingAtEnd.keys()) missed.set(w, before.has(w) && !shown.has(w) ? (missed.get(w) ?? 0) + 1 : 0);
    carry = new Map([...leavingAtEnd].filter(([w]) => missed.get(w) < 2));
  });
  return out;
}

/** the printed line of one exitCarry entry; tagOf maps a CHAR id to the name / tag used in the prompt */
export function exitCarryLine(e, tagOf = (w) => `@${w}`) {
  const who = tagOf(e.who);
  const at = clean(e.at).replace(/[.;]+$/, '');
  if (clean(e.then) === 'leave') return `From the last shot: ${who} is at ${at} with the back to the room, on the way out, and keeps going out the same way; ${who} does not turn back or come back in this shot.`;
  return `From the last shot: ${who} is at ${at} with the back to the room, on the way out; here ${who} stops and turns back to face the room, on screen, before anything else; ${who} never walks in from ${at}.`;
}

/** the "From the last shot" lines of every cut of a segment ('' for a cut without exitCarry) */
export function exitCarryLines(seg, tagOf) {
  return (seg?.cuts ?? []).map((cut) => (Array.isArray(cut?.exitCarry) ? cut.exitCarry : []).filter((e) => e?.who && ['turn', 'leave'].includes(clean(e?.then)) && clean(e?.at)).map((e) => exitCarryLine(e, tagOf)).join('\n'));
}
