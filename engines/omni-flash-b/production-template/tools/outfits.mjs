// Outfit variants (generic; no cast or story knowledge here).
//
// One character = one BASE identity reference (`CHAR-<ID>`, the sheet drawn from the character design and its base outfit) + zero or more OUTFIT VARIANTS
// (`CHAR-<ID>-<CODE>`: the same person in another outfit, made FROM the base image). A scene wears the variant that lists it, else the base. The variants are
// declared next to the character's sheet spec (source/character-spec.mjs, `outfits`), because the spec is where the Production layer already keeps every
// character decision, and each carries the script evidence that makes it necessary:
//
//   outfits: [{ code: 'GALA', from: 'EP15-S1', to: 'EP16-S2',           // inclusive range in script order (or `scenes: [...]`)
//               fromBeat: 12,                                            // optional: the variant starts at beat 12 of its FIRST scene (a look that begins mid-scene); the beats before wear the previous look
//               appearance: 'a glowing mark on the left wrist',          // optional: a lasting change of the PERSON (a mark, a haircut, an injury, a makeover); with it, `wardrobe` + `colors` become optional
//               wardrobeCategory, wardrobe,                              // the NEW outfit only (never the face / hair / build: those live in the base image)
//               colors: [sw('GOWN', '#1B2A5C', 'midnight blue satin'), …], // garment swatches only (skin / hair / eyes / lips stay those of the base image)
//               changes: ['…'],                                          // optional: changes that belong directly to the outfit (shoes, jewellery)
//               evidence: [{ scene, quote }]  |  inferred: 'why the script implies it' }]
//
// A garment that appears for a moment (shoes taken off, a tie pulled off, a torn shirt) is NOT an outfit: it stays a per-segment `wardrobeChange` of the plan.

export const BODY_LABELS = new Set(['SKIN', 'HAIR', 'EYES', 'LIPS', 'EYEBROWS', 'BEARD']);

/** "dress: black crepe; shoes: black patent" — the short garment colour note of a swatch list (body-colour swatches are the colour lock of the face and are not repeated). */
export const garmentColors = (swatches = []) => swatches.filter((k) => !BODY_LABELS.has(String(k.label).toUpperCase())).map((k) => `${String(k.label).toLowerCase()}: ${k.descriptor}`).join('; ');

/** The scenes (script ids) an outfit covers, in script order. Throws on a range that is not in the script. */
export function outfitScenes(o, sceneKeys, who = 'outfit') {
  if (Array.isArray(o.scenes) && o.scenes.length) {
    for (const s of o.scenes) if (!sceneKeys.includes(s)) throw new Error(`${who}: scene "${s}" is not in the script`);
    return sceneKeys.filter((k) => o.scenes.includes(k));
  }
  const from = sceneKeys.indexOf(o.from);
  const to = sceneKeys.indexOf(o.to ?? o.from);
  if (from < 0) throw new Error(`${who}: from "${o.from}" is not a scene of the script`);
  if (to < 0) throw new Error(`${who}: to "${o.to}" is not a scene of the script`);
  if (to < from) throw new Error(`${who}: "${o.to}" comes before "${o.from}"`);
  return sceneKeys.slice(from, to + 1);
}

/** The outfit variants of a character spec as input data: [{ code, scenes, colors (text), reference? }] (reference paths are added by the caller). */
export function outfitsOfSpec(spec, sceneKeys, charId = 'character') {
  const seen = new Map();
  return (spec?.outfits ?? []).map((o) => {
    const who = `${charId} outfit ${o.code}`;
    if (!/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(String(o.code ?? ''))) throw new Error(`${who}: code must be upper-case letters / digits / hyphens (e.g. GALA, HOME)`);
    if (String(o.code) === 'BASE') throw new Error(`${who}: BASE is the plain character reference, not a variant`);
    const appearance = String(o.appearance ?? '').trim();
    if (!appearance ? !o.wardrobe || !o.colors?.length : (o.wardrobe || o.colors?.length) && !(o.wardrobe && o.colors?.length)) throw new Error(`${who}: needs \`wardrobe\` (the new outfit) and \`colors\` (garment swatches)${appearance ? ' together, or `appearance` alone' : ' (or `appearance`: a lasting change of the person)'}`);
    if (o.fromBeat != null && !(Number.isInteger(o.fromBeat) && o.fromBeat >= 2)) throw new Error(`${who}: fromBeat must be a beat number from 2 (the variant starts at that beat of its first scene; to start with the scene, leave it out)`);
    if (!o.evidence?.length && !o.inferred) throw new Error(`${who}: needs script \`evidence\` or an \`inferred\` reason`);
    const scenes = outfitScenes(o, sceneKeys, who);
    for (const s of scenes) {
      if (seen.has(s)) throw new Error(`${charId}: scene ${s} is covered by both ${seen.get(s)} and ${o.code}`);
      seen.set(s, o.code);
    }
    return { code: o.code, scenes, colors: garmentColors(o.colors ?? []), ...(appearance ? { appearance } : {}), ...(o.fromBeat != null ? { fromBeat: { [scenes[0]]: o.fromBeat } } : {}) };
  });
}

/** Garment words a script uses; only used to LIST candidates for the Owner/author to review (never to create an outfit by itself). */
export const GARMENT_RE = /\b(?:gown|dress|suit|tuxedo|blazer|coat|jacket|robe|nightgown|pajamas|shirt|blouse|sweater|hoodie|cardigan|uniform|apron|skirt|trousers|jeans|scrubs|bathrobe|towel|wedding dress|heels|barefoot|shoes? off|tie gone|tie loosened)\b/i;

/** Per character: the beats of the script that name them next to a garment word, with the scene — the raw material for deciding which outfits the script really needs. */
export function garmentMentions(src, nameRe) {
  const out = new Map();
  for (const c of src.characters) {
    const re = nameRe(c.name.split(' ')[0]);
    for (const sc of src.scenes) {
      for (const b of sc.beats) {
        if (b.kind === 'line') continue;
        const hit = b.text.split(/(?<=[.!?])\s+/).filter((t) => re.test(t) && GARMENT_RE.test(t));
        for (const t of hit) out.set(c.id, [...(out.get(c.id) ?? []), { scene: sc.key, text: t.length > 160 ? `${t.slice(0, 157)}…` : t }]);
      }
    }
  }
  return out;
}
