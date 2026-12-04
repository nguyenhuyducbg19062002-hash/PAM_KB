// omni-prompt/5 — the identity ANCHOR of a character, built from tools/spec-characters.mjs (never from the script profile).
//
// A spec entry may carry:
//   anchor   optional string. The author's own short anchor ("long straight dark-brown hair, black long-sleeved silk gown"): hair + outfit, no body, no age, no marks.
//   marks    optional array of lasting features that must be seen in the video and in every reference image:
//              { kind: 'burn scar', area: 'cheek', side: 'right', description: 'a smooth glossy pink band …', quote: '<verbatim source sentence>' }
//            `side` is the person's OWN side (left | right | none); `frameSide` is derived (their left is the frame's right when they face the camera) and may be given explicitly.
//            `marks: 'none'` on an OUTFIT variant says that this look has no marks (a flashback before the injury). The base entry's marks apply to every variant that says nothing.
// Without `anchor` the anchor is built from design.hairGrooming + design.wardrobe (an outfit variant: its `wardrobe`, and its `hairGrooming` when it has one), shortened
// to the first useful clauses. Nothing is invented: the words are the spec's own.

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const wordCount = (s) => clean(s).split(' ').filter(Boolean).length;
const TRAIL_STOP = new Set(['a', 'an', 'the', 'and', 'or', 'with', 'in', 'on', 'of', 'to', 'by', 'past', 'over', 'at', 'for', 'from', 'that', 'which', 'set', 'worn', 'falling', 'tied', 'is', 'are', 'her', 'his', 'their']);
const SKIP_CLAUSE = /^(?:no|not|without|very light|polished|full|flawless|plain face|natural look|only|nothing|bare)\b/i;

/** The first clauses of a prose description, up to `max` words, cut at a clause boundary (or at the word limit with dangling connectors removed). */
export function shorten(text, max) {
  const t = clean(text).replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ');
  const clauses = t.split(/\s*[;,]\s*|\s+(?:that|which|usually|where)\s+/i).map(clean).filter(Boolean);
  const picked = [];
  let n = 0;
  for (const c of clauses) {
    if (SKIP_CLAUSE.test(c)) continue;
    const w = wordCount(c);
    if (n + w <= max) { picked.push(c); n += w; continue; }
    if (!picked.length) {
      // a single long clause: cut it at the last joining word that still fits ("… gown with a closed V neckline and long sleeves" → "… gown with a closed V neckline")
      const w = c.split(' ');
      let cut = max;
      for (let i = Math.min(max, w.length - 1); i >= 3; i -= 1) if (/^(?:with|and|in|on|over|of|to|set|worn|tied|falling|kept|combed)$/i.test(w[i])) { cut = i; break; }
      picked.push(w.slice(0, cut).join(' '));
    }
    break;
  }
  let out = picked.join(', ').replace(/^(?:a|an|the)\s+/i, '');
  const words = out.split(' ');
  while (words.length > 1 && TRAIL_STOP.has(words[words.length - 1].toLowerCase())) words.pop();
  return words.join(' ').replace(/[,;:.\s]+$/, '');
}

/** { gender, minor, anchor?, hair, outfit, marks } of one spec entry (the base look). */
export function lookOfSpec(spec) {
  const d = spec?.design ?? {};
  const minor = spec?.minor === true;
  return {
    gender: clean(spec?.gender) || null,
    ...(minor ? { minor: true } : {}),
    ...(clean(spec?.anchor) ? { anchor: clean(spec.anchor) } : {}),
    hair: minor ? '' : shorten(d.hairGrooming, 8),
    outfit: shorten(d.wardrobe, 13),
    ...(Array.isArray(spec?.marks) && spec.marks.length ? { marks: normalizeMarks(spec.marks) } : {}),
  };
}
/** The look of one outfit variant of a spec entry. */
export function lookOfOutfit(spec, outfit) {
  const base = lookOfSpec(spec);
  const hair = clean(outfit?.hairGrooming) ? shorten(outfit.hairGrooming, 8) : null;
  return {
    ...(clean(outfit?.anchor) ? { anchor: clean(outfit.anchor) } : {}),
    ...(hair != null && !base.minor ? { hair } : {}),
    outfit: shorten(outfit?.wardrobe, 13),
    ...(outfit?.marks === 'none' ? { marks: 'none' } : Array.isArray(outfit?.marks) ? { marks: normalizeMarks(outfit.marks) } : {}),
  };
}
const opposite = (side) => (side === 'left' ? 'right' : side === 'right' ? 'left' : null);
export function normalizeMarks(marks) {
  return (marks ?? []).map((m) => {
    const side = ['left', 'right'].includes(m?.side) ? m.side : null;
    return { kind: clean(m?.kind), area: clean(m?.area), ...(side ? { side, frameSide: m.frameSide ?? opposite(side) } : {}), ...(clean(m?.description) ? { description: clean(m.description) } : {}), ...(clean(m?.quote) ? { quote: clean(m.quote) } : {}) };
  });
}
/** Problems of a spec's marks (check-specs.mjs): [] when valid. */
export function markProblems(id, spec) {
  const bad = [];
  const check = (where, marks) => {
    if (marks === 'none' || marks == null) return;
    if (!Array.isArray(marks)) { bad.push(`${where}: marks must be an array or "none"`); return; }
    marks.forEach((m, i) => {
      const w = `${where} marks[${i}]`;
      if (!clean(m?.kind)) bad.push(`${w}: kind is empty (e.g. "burn scar")`);
      if (!clean(m?.area)) bad.push(`${w}: area is empty (e.g. "cheek")`);
      if (m?.side != null && !['left', 'right', 'none'].includes(m.side)) bad.push(`${w}: side must be left, right or none (the person's own side)`);
      if (m?.frameSide != null && !['left', 'right'].includes(m.frameSide)) bad.push(`${w}: frameSide must be left or right`);
      if (m?.side && m?.frameSide && m.side !== 'none' && m.frameSide === m.side) bad.push(`${w}: frameSide ${m.frameSide} equals side ${m.side}; a person who faces the camera shows their left on the frame's right`);
      if (!clean(m?.quote)) bad.push(`${w}: quote is empty — a mark must be backed by a sentence of the source (characters.md or the script), never invented`);
    });
  };
  check(id, spec?.marks);
  // the design text of the spec must not say the other side (the image prompt prints both: design.face "on the LEFT half" and marks side "right" would contradict)
  for (const m of Array.isArray(spec?.marks) ? spec.marks : []) {
    if (m?.side !== 'left' && m?.side !== 'right') continue;
    const kindWord = clean(m.kind).split(' ').pop();
    if (!kindWord) continue;
    for (const [k, v] of Object.entries(spec?.design ?? {})) {
      const hit = String(v).match(new RegExp(`\\b(left|right)\\b[^.;]{0,60}\\b${kindWord}\\b|\\b${kindWord}\\b[^.;]{0,60}\\b(left|right)\\b`, 'i'));
      const said = hit && (hit[1] ?? hit[2]).toLowerCase();
      if (said && said !== m.side) bad.push(`${id}: design.${k} puts the ${kindWord} on the ${said.toUpperCase()}, marks says ${m.side} — make the design text agree (the image prompt prints both)`);
    }
  }
  for (const o of spec?.outfits ?? []) check(`${id}-${o.code}`, o.marks);
  return bad;
}
