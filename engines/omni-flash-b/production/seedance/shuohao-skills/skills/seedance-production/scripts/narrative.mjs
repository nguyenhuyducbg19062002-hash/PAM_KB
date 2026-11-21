// Narrative prompt style (pin source/prompt-style.json { "promptStyle": "narrative" }; protocol.narrativeOn): gate of the DELIVERED text.
//
// The canonical (timeline) prompt is what the other gates read; the narrative prompt is what is delivered, written from the same plan by compiler.narrativeSection. This gate reads the narrative
// prompt of a compiled segment and says what must hold:
//   1. it is not a shot plan: no time blocks ([0-2s]), no TIMELINE section, no shot sizes / lenses / camera positions / composition / camera movement / stability labels, no "hard cut",
//      no "across the shots";
//   2. what is fixed is still there, word for word: the opening state, every written action in the written order, every look, every line of dialogue (speaker, text, order) with the second it starts at,
//      and the held composition with the second the hold starts at (and ends at);
//   3. nothing else about the fixed parts differs from the canonical prompt: the sections other than the sequence and the camera are the same text (inner states aside).

import { cutDialogue, deliveryText, withOutfitTags } from './compiler.mjs';
import { beatTimingOn } from './beattiming.mjs';
import { narrativeSectionsOf } from './protocol.mjs';

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const endSentence = (s) => (/[.!?…]$/.test(s) ? s : `${s}.`);
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const sections = (text) => { const out = {}; let title = null; for (const block of String(text).split('\n\n\n')) { const m = block.match(/^([A-Z][A-Z ]+)\n\n([\s\S]*)$/); if (m) { title = m[1]; out[title] = m[2]; } } return out; };

export const NARRATIVE_FORBIDDEN = [
  [/\[\d+(?:\.\d+)?-\d+(?:\.\d+)?s\]/, 'a time block like [0-2s]'],
  [/^TIMELINE$/m, 'a TIMELINE section'],
  [/\bacross the shots?\b/i, '"across the shots"'],
  [/\b(?:Shot size|Lens|Camera position|Camera movement|Stability|Composition|Camera|Focus|Lighting)\s*:/, 'a shot field label (Shot size, Lens, Camera position, Camera movement, Stability, Composition, Focus, Lighting)'],
  [/\bhard cut\b/i, '"hard cut"'],
  [/\beach (?:timeline )?block\b/i, '"each block"'],
  [/\[final hold\]/, 'the [final hold] block label of the timeline'],
];

/** problems of the narrative prompt of one compiled segment (messages start with the segment id) */
export function narrativeIssues(cp, seg, input, scene) {
  const sid = seg?.id;
  const out = [];
  const text = cp?.narrative;
  if (!text) return [`${sid}: the narrative style is pinned but no narrative prompt was compiled`];
  for (const [re, what] of NARRATIVE_FORBIDDEN) if (re.test(text)) out.push(`${sid}: the narrative prompt carries ${what}`);
  const by = sections(text);
  const want = narrativeSectionsOf(input);
  if (Object.keys(by).join('|') !== want.join('|')) out.push(`${sid}: narrative sections are [${Object.keys(by).join(', ')}], expected [${want.join(', ')}]`);
  const seq = by.SEQUENCE ?? '';
  const man = cp.manifest ?? [];
  const tagged = (s) => withOutfitTags(s, man);
  const cuts = seg.cuts ?? [];

  // the opening state and every section the narrative shares with the canonical prompt are the same text
  const canon = sections(cp.prompt);
  const opening = (canon['SCENE STATE'] ?? '').split('\n').find((l) => l.startsWith('Opening state: '));
  if (opening && !(by['SCENE STATE'] ?? '').split('\n').includes(opening)) out.push(`${sid}: the narrative scene state lost the opening state line`);
  for (const title of ['GENERATION GOAL', 'REFERENCE BINDING', 'PERFORMANCE', 'AUDIO', 'CONSTRAINTS', 'VISUAL']) if ((canon[title] ?? '') !== (by[title] ?? '')) out.push(`${sid}: the narrative ${title} section differs from the canonical one`);

  // every written action, in order
  let at = Math.max(0, seq.indexOf('Action: '));
  cuts.forEach((c, i) => {
    const a = clean(c?.action);
    if (!a) return;
    const k = seq.indexOf(tagged(endSentence(a)), at);
    if (k < 0) out.push(`${sid}#${i + 1}: the action of this cut is missing or out of order in the narrative`);
    else at = k + 1;
  });
  // every look, in order
  at = Math.max(0, seq.indexOf('Looks: '));
  cuts.forEach((c, i) => {
    const e = clean(c?.eyeline).replace(/[.;]+$/, '');
    if (!e) return;
    const k = seq.indexOf(tagged(e), at);
    if (k < 0) out.push(`${sid}#${i + 1}: the eyeline of this cut is missing or out of order in the narrative`);
    else at = k + 1;
  });

  // dialogue: speaker, text, order, second
  const timed = beatTimingOn(input, seg?.scene);
  const expected = [];
  let t = 0;
  for (const c of cuts) {
    for (const d of cutDialogue(input, seg, c, scene)) expected.push({ ref: tagged(d.ref), text: d.text, abs: timed ? Math.round((t + (d.at ?? 0)) * 10) / 10 : Math.round(t * 10) / 10, beat: d.beat });
    t += (Number(c?.seconds) || 0) - (c?.endHold == null ? 0 : Number(c.endHold?.seconds) || 0);
  }
  expected.sort((a, b) => a.abs - b.abs || a.beat - b.beat);
  const got = [...seq.matchAll(/^- (.+?) \[from (\d+(?:\.\d+)?)s(?:, [^\]]*)?\].*?: "([^"]*)"$/gm)].map((m) => ({ ref: m[1], abs: Number(m[2]), text: m[3] }));
  if (got.length !== expected.length) out.push(`${sid}: ${got.length} dialogue line(s) in the narrative, ${expected.length} written`);
  expected.forEach((e, i) => {
    const g = got[i];
    if (!g) return;
    if (g.text !== e.text) out.push(`${sid}: dialogue ${i + 1} differs from the script ("${g.text.slice(0, 30)}" vs "${e.text.slice(0, 30)}")`);
    if (g.ref !== e.ref) out.push(`${sid}: dialogue ${i + 1} is spoken by ${g.ref}, the plan says ${e.ref}`);
    if (Math.abs(g.abs - e.abs) > 0.05) out.push(`${sid}: dialogue ${i + 1} starts at ${g.abs}s, the plan says ${e.abs}s`);
  });

  // the hold: its composition (same words as the canonical one) and the seconds it starts and ends at
  const canonHeld = (canon.TIMELINE ?? '').split('\n').find((l) => l.startsWith('Held composition: '));
  if (canonHeld && !seq.split('\n').includes(canonHeld)) out.push(`${sid}: the narrative lost the held composition`);
  const last = cuts[cuts.length - 1];
  if (last?.endHold != null) {
    const content = Math.round(cuts.reduce((n, c) => n + (Number(c?.seconds) || 0) - (c?.endHold == null ? 0 : Number(c.endHold?.seconds) || 0), 0) * 10) / 10;
    const total = Math.round(cuts.reduce((n, c) => n + (Number(c?.seconds) || 0), 0) * 10) / 10;
    const m = seq.match(/^Final hold: from second (\w+) to second (\w+) /m);
    const sec = (w) => (WORDS.includes(w) ? WORDS.indexOf(w) : Number(w));
    if (!m) out.push(`${sid}: the narrative does not say when the final hold starts`);
    else if (sec(m[1]) !== content || sec(m[2]) !== total) out.push(`${sid}: the narrative says the hold runs from second ${m[1]} to second ${m[2]}, the plan has content to ${content}s and a clip of ${total}s`);
  } else out.push(`${sid}: the narrative has no final hold`);
  return out;
}
