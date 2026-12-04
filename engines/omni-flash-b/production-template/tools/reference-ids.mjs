// Canonical reference ids in a prompt, found by code only (never read off by a model).

/**
 * CHAR-*, LOC-*, PROP-* ids in first-appearance order, deduplicated, without the leading @. KEYFRAME-* is not a reference id.
 * Every tag a prompt carries is an attached reference: a speaker who is not visible in the segment is routed to the external audio
 * overlay and is never named in the prompt.
 */
/**
 * The reference images attached to a segment, by their REAL ids, in attachment order (the order of its REFERENCE BINDING). The prompt names an outfit variant by the
 * character's tag (@CHAR-OLIVIA) but the image to attach is the variant (CHAR-OLIVIA-DRESS): this is what the "Reference IDs" column of all-video-prompts.xlsx lists.
 */
export const attachedReferenceIds = (manifest) => manifest.filter((m) => m.kind !== 'keyframe').map((m) => m.id);

export function parseReferenceIds(prompt) {
  const out = [];
  for (const m of String(prompt).matchAll(/(?<![A-Za-z0-9-])@?((?:CHAR|LOC|PROP)-[A-Z0-9][A-Z0-9-]*)/g)) {
    const id = m[1].replace(/-+$/, '');
    if (!out.includes(id)) out.push(id);
  }
  return out;
}
