// Asset prompt builders — CHARACTER: photorealistic live-action, full-color character reference images (one real human identity per image);
// LOCATION and PROP: realistic full-color reference sheets with NO palette / swatch / color-lock board (color lives in the images themselves).
// Pure functions, no I/O, no network, no image backend. Output is plain text the user pastes into an EXTERNAL image tool.
//
// Honesty rules baked in:
//   * `canon`   = words that really exist in input/characters.md or input/final script.md (verbatim, verified by the CLI).
//   * `derived` = a design decision made here because the source is silent (hair/eye colour, wardrobe, …). Every derived
//                 item carries derivedColor/derived flags in the manifest and is listed in the report for human review.
//   * No scars, tattoos, glasses or makeup effects are added, and no jewelry or accessories beyond those named in a character's design brief.

import { FINISH } from './assets-spec.mjs';
import { CONTENT_USE, NO_PEOPLE_USE, STYLE_LOCATION_USE, ZONE_USE, useLines } from './location-use.mjs';
import { locationSpaceLines, locationSpacePanels } from './space.mjs';

/* ----------------------------- shared style ----------------------------- */

export const STYLE_CHARACTER =
  'Professional photorealistic live-action character reference. A photograph-quality, full-color reference image of one believable human being of the age stated below, shot as clean casting-style reference photography: a realistic human face with clearly readable facial identity, natural skin texture with pores and fine lines, realistic eyes, nose, lips and jaw, natural individual hair strands and a believable hairline, true-to-life body proportions and build, accurate fabric and material realism, in neutral soft even studio lighting on a plain light-grey seamless background. It is a reference for keeping one identity consistent across video generation: one person, one face, one outfit, natural color throughout, no stylization.';
export const STYLE_LOCATION =
  'Professional realistic full-color environment reference sheet. Photorealistic, full-color rendering of a real physical space with natural, clearly readable color in every material, surface, furnishing, fixture and light source; accurate architecture, visible material texture and natural, physically plausible lighting; presented as clean realistic reference images in a refined editorial visual-development layout, suitable as a visual reference for video generation.';
export const STYLE_PROP =
  'Professional realistic full-color prop reference sheet. Photorealistic, full-color rendering of a real physical object with accurate shape, natural true-to-material color, clear surface texture and material detail, and any story-relevant marking or printed detail stated below shown legibly and consistently; clean, even studio lighting with soft natural shadows, in a refined editorial design-sheet presentation.';

// CHARACTER: the opposite failures are what gets avoided — any drawn / rendered / stylized look, and any generic beautified model face.
export const AVOID_COMMON =
  'pencil sketch, graphite drawing, line art, illustration, painting, 3D render, CGI, video-game character look, doll-like or plastic skin, airbrushed beauty-retouch smoothing, glamour-photoshoot lighting, fashion-editorial posing, heavy cinematic color grade, grayscale, black-and-white, desaturated color, cartoon, anime, comic style, watermark, signature, any text, labels, color swatches or palette strips, a collage of different people, two different people, extra people, the same person drawn with different faces';
// LOCATION / PROP: realistic full-color — the opposite style failures are what gets avoided.
export const AVOID_REALISTIC =
  'pencil sketch, graphite drawing, line art, monochrome, grayscale, black-and-white, hand-drawn or illustrated look, concept-sketch style, character-sheet illustration look, cartoon, anime, comic style, painterly or stylized rendering, desaturated or washed-out color, heavy cinematic color grade, camera noise, watermark, signature, extra text beyond the requested labels';

/* ------------------------------ characters ------------------------------ */

import { CHARACTER_SPEC } from './spec-characters.mjs';
export { CHARACTER_SPEC };

// `derived` = the design decisions listed in the manifest for human review, generated from `design`.
const DESIGN_LABELS = [['role', 'role'], ['status', 'social status'], ['temperament', 'temperament'], ['ageMarks', 'age'], ['build', 'build'], ['bearing', 'bearing'], ['face', 'face'], ['hairGrooming', 'hair and grooming'], ['wardrobe', 'wardrobe'], ['silhouette', 'silhouette']];
for (const s of Object.values(CHARACTER_SPEC)) s.derived = DESIGN_LABELS.map(([k, label]) => `${label}: ${s.design[k]}`);

/** What the single character image contains: one person, shown full-body and as a close-up of the same face. */
export const CHARACTER_VIEWS = ['full-body front', 'head-and-shoulders portrait'];

export const DIFFERENTIATION_RULES =
  'DIFFERENTIATION RULES: this person is one member of an ensemble cast and must be told apart from every other character at a glance, even as a small thumbnail and even as a pure silhouette. Build the figure from the brief above, not from a generic template. Wardrobe follows who this person is — role, social position, habits, temperament, age and dramatic function — not a default office look: do not fall back to a dark suit, white shirt and tie unless the WARDROBE line says so, and even then give the garments this person\'s own cut, fit, fabric weight and wear. Do not idealize: this is not a fashion-catalog model, with no stock handsome or beautiful face, no uniformly symmetric features and no over-polished styling unless the brief calls for it; age, tiredness, severity or plain practicality must show wherever the brief lists them. Show personality through stance, gesture and expression.';

const AGE_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17 };

/** The first age in `ageYears` as a number ('four', 'sixteen to seventeen', '11', 'almost six'); null when it says none. */
export function ageNumber(ageYears) {
  const text = String(ageYears ?? '').toLowerCase();
  const m = text.match(/\d+|[a-z]+/g) ?? [];
  for (const w of m) {
    if (/^\d+$/.test(w)) return Number(w);
    if (AGE_WORDS[w]) return AGE_WORDS[w];
  }
  return null;
}

/** The SUBJECT of a minor's image follows the age: a child is not "a high-school student". 13 and over, or an age that gives no number, keep the teenage wording. */
export function minorSubject(spec) {
  const n = ageNumber(spec.ageYears);
  if (n === null || n >= 13) return `one teenage ${spec.gender}, a high-school student about ${spec.ageYears} years old (a fictional minor character shown in ordinary, age-appropriate school and everyday clothing)`;
  const g = String(spec.gender ?? '');
  const kid = /girl|woman|female/i.test(g) ? 'girl' : /boy|man|male/i.test(g) ? 'boy' : 'child';
  const stage = n <= 2 ? `one small ${kid}, a toddler` : n <= 5 ? `one little ${kid}, a preschool-age child` : `one ${kid}, a school-age child`;
  return `${stage} about ${spec.ageYears} ${n === 1 ? 'year' : 'years'} old (a fictional child character shown in ordinary, age-appropriate everyday clothing)`;
}

/** A canon quote as the image prompt prints it. The quote stays verbatim in the spec (the checker compares it with the source), but a writer's own wardrobe code at the head of it
 *  ("CHAR-CLAIRE-1 navy knee-length dress") is not a reference id of this film and says nothing to the image model. */
export const canonText = (quote) => String(quote).replace(/(?<![A-Za-z0-9-])(?:CHAR|LOC|PROP)-[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?\s*/g, '').replace(/\.$/, '');

/** An animal character (spec `species`: 'dog', 'cat' …; IDEA_18_12_02 THE DOG WHO KNEW THE TRUTH, 2026-12-19): the spec only allowed man / woman / girl / boy, so a
 *  golden retriever was "one adult man, age 5" in its reference and "Scout (man, 5 years old)" in every prompt. */
export const isAnimalSpec = (spec) => Boolean(String(spec?.species ?? '').trim());
export function subjectText(c, spec) {
  if (isAnimalSpec(spec)) {
    const s = String(spec.species).trim().toLowerCase();
    const age = c?.age ?? c?.ageText;
    return `one ${[spec.gender, s].filter(Boolean).join(' ')}, a real animal and not a person${age ? `, about ${age} years old` : ''}. Show a real ${s} with true ${s} anatomy and fur, on its own legs, with no human face, hands, posture or clothing beyond the items the wardrobe names; wherever the brief or layout below says person, face, hair, skin, outfit or shoes, read the ${s}, its head, its coat and the items it wears`;
  }
  return spec.minor ? minorSubject(spec) : `one adult ${spec.gender}, age ${c.age ?? c.ageText}`;
}

export function characterPrompt(c, spec, opts = {}) {
  if (opts?.layout === LAYOUT_FIVE_PANEL) return characterPromptFive(c, spec); // omni-prompt/5 film pinned to source/reference-layout.json
  if (opts?.sheets === 2) return characterPromptV2(c, spec); // source/reference-sheets.json (tools/reference-sheets.mjs)
  const natural = spec.colors.map((k) => `${k.label} — ${k.descriptor}`);
  const d = spec.design;
  const lines = [
    STYLE_CHARACTER,
    '',
    'BASE CHARACTER REFERENCE: this image creates the master identity of this character (face, hair, build, apparent age, base outfit). Any later outfit of the same person is made from this image and changes the clothes only.',
    `SUBJECT: ${subjectText(c, spec)}. A believable individual; one single identity, one face, one hairstyle, one outfit.`,
    `FROM THE CHARACTER SOURCE (must be preserved): ${spec.canon.map((x) => canonText(x.quote)).join('; ')}.`,
    'CHARACTER DESIGN BRIEF (design decisions where the source is silent — show exactly this and nothing more, and make every item visibly readable in the image):',
    `- ROLE SIGNAL: ${d.role}.`,
    `- SOCIAL STATUS SIGNAL: ${d.status}.`,
    `- TEMPERAMENT: ${d.temperament}.`,
    `- AGE (${spec.minor ? spec.ageYears : c.age ?? c.ageText}): ${d.ageMarks}.`,
    `- BUILD AND PROPORTIONS: ${d.build}.`,
    `- POSTURE AND BEARING: ${d.bearing}.`,
    `- FACE: ${d.face}.`,
    `- HAIR AND GROOMING: ${d.hairGrooming}.`,
    `- WARDROBE (${d.wardrobeCategory}): ${d.wardrobe}.`,
    `- SILHOUETTE: ${d.silhouette}.`,
    `NATURAL COLORING (true-to-life, full color, shown on the person and the clothing): ${natural.join('; ')}.`,
    DIFFERENTIATION_RULES,
    'Add no scars, tattoos, glasses or makeup effects, and no jewelry or accessories beyond those named in the brief; nothing else is specified.',
    '',
    'REFERENCE LAYOUT — ONE image, landscape 3:2, plain neutral light-grey seamless background, soft even studio light, with no text, labels, borders, swatches or props other than the clothing named in the brief. It shows exactly ONE person — the same single individual twice over, never two people, never a group:',
    'A. FULL-BODY (left, about 55% of the width): the person standing relaxed in the posture and bearing described, facing the camera, whole figure head to feet visible with margin, true body proportions, the outfit and shoes fully visible with accurate fabric and material detail.',
    'B. HEAD-AND-SHOULDERS PORTRAIT (right, about 45% of the width): the same person, same face, same hair and same outfit, larger and closer, face turned to the camera with a neutral natural expression: exact facial structure and proportions, eye shape and spacing, eyelids and lashes, eyebrows, nose, lips, jaw, real skin texture, hairline and individual hair strands.',
    'Both halves show the identical face, hairstyle, apparent age and clothing, as one continuous photograph of one person.',
    '',
    `AVOID: ${AVOID_COMMON}, a generic fashion-catalog model look, identical faces or builds from one character to the next, a default dark suit with white shirt and tie unless specified, over-polished glamour styling, perfectly symmetric idealized faces.`,
  ];
  return lines.join('\n');
}

/**
 * OUTFIT VARIANT REFERENCE PROMPT — the second and later reference of the same character. The identity (face, hair, build, age, distinguishing features) is NOT described again:
 * it is the supplied BASE image's. This text only requires that image as the authoritative source, forbids any other change, and states the new outfit and its colours.
 * `c.id` is the BASE reference ID; the user attaches `assets/references/<c.id>.png` to the image tool together with this prompt.
 */
export const OUTFIT_VARIANT_RULES = [
  'Use the supplied original character reference as the authoritative identity source.',
  'Preserve the exact same character, including facial structure, eyes, nose, lips, jawline, hairstyle, hairline, apparent age, body proportions and all distinguishing features.',
  'Change ONLY the specified outfit and its directly associated accessories.',
  'Do not redesign, reinterpret, beautify, age, rejuvenate or replace the character.',
  "Keep the character reference image's existing presentation, viewpoints, framing, background and photographic style consistent wherever possible.",
  'The new output must depict the same character wearing the new specified outfit, not a newly generated similar-looking person.',
];

/** The rules of a variant whose change is a lasting change of the PERSON (`appearance`: a mark, a haircut, an injury, a makeover): everything else stays the base image's. */
export const APPEARANCE_VARIANT_RULES = OUTFIT_VARIANT_RULES.map((r, i) => (i === 1 ? r.replace(/\.$/, ', except the lasting change stated below.') : i === 2 ? 'Change ONLY what is specified below: the lasting change of the person and, if one is stated, the outfit.' : i === 5 ? 'The new output must depict the same character with the stated change, not a newly generated similar-looking person.' : r));

export function outfitVariantPrompt(c, spec, outfit, opts = {}) {
  if (opts?.layout === LAYOUT_FIVE_PANEL) return outfitVariantPromptFive(c, spec, outfit);
  if (opts?.sheets === 2) return outfitVariantPromptV2(c, spec, outfit);
  const natural = (outfit.colors ?? []).map((k) => `${k.label} — ${k.descriptor}`);
  const appearance = String(outfit.appearance ?? '').trim();
  const lines = appearance ? [
    `APPEARANCE VARIANT REFERENCE — the same person as the supplied reference image ${c.id}, with the lasting change "${outfit.code}". The supplied image is the input of this generation.`,
    ...APPEARANCE_VARIANT_RULES,
    '',
    `LASTING CHANGE OF THE PERSON: ${appearance}.`,
    ...(outfit.wardrobe ? [`NEW OUTFIT (${outfit.wardrobeCategory ?? outfit.code}): ${outfit.wardrobe}.`] : []),
    ...(outfit.changes?.length ? [`CHANGES THAT BELONG DIRECTLY TO THIS VARIANT: ${outfit.changes.join('; ')}.`] : []),
    ...(natural.length ? [`NATURAL COLORING OF THE OUTFIT (true-to-life, full color, shown on the clothing only): ${natural.join('; ')}.`] : []),
    'Everything that is not named above stays exactly as in the supplied reference.',
    '',
    `AVOID: a different face, apparent age or body, a new or look-alike person, any change that is not listed above, a changed layout, background or lighting, ${AVOID_COMMON}.`,
  ] : [
    `OUTFIT VARIANT REFERENCE — the same person as the supplied reference image ${c.id}, in the outfit "${outfit.code}". The supplied image is the input of this generation.`,
    ...OUTFIT_VARIANT_RULES,
    '',
    `NEW OUTFIT (${outfit.wardrobeCategory ?? outfit.code}): ${outfit.wardrobe}.`,
    ...(outfit.changes?.length ? [`CHANGES THAT BELONG DIRECTLY TO THIS OUTFIT: ${outfit.changes.join('; ')}.`] : []),
    `NATURAL COLORING OF THE OUTFIT (true-to-life, full color, shown on the clothing only): ${natural.join('; ')}.`,
    'Skin tone, hair color and eye color stay exactly as in the supplied reference.',
    '',
    `AVOID: a different face, hairstyle, apparent age or body, a new or look-alike person, the previous outfit, garments or accessories that are not listed above, a changed layout, background or lighting, ${AVOID_COMMON}.`,
  ];
  return lines.join('\n');
}

/* ------------------------- reference sheets v2 (source/reference-sheets.json, tools/reference-sheets.mjs) ------------------------- */
// ONE 16:9 sheet per character: A full body (the design source), B face close-up of the same person, C 2-4 detail insets that only magnify A.
// The realism is asked for in the words of what a real person looks like (skin, hair, fabric weight, wear), never by a beauty or catalogue word.

export const STYLE_CHARACTER_V2 =
  'Photorealistic character reference sheet of one real person, photographed like an unretouched costume-fitting and casting photograph for a film: a real human face with pores, fine lines, uneven pigmentation and the small asymmetries every face has; hair with flyaways, baby hairs and a natural, slightly irregular parting; clothes with real weight and drape, creases where the body bends, visible seams and fabric texture; shoes, bag and jewelry with the materials and the wear of their real use. Natural color and neutral white balance, soft natural light from one side with a gentle shadow falloff that shows the form. It is a reference for keeping one identity consistent across video generation: one person, one face, one outfit.';
export const REALISM_RULES_CHARACTER =
  'REALISM: do not beautify. A wealthy, well-groomed person shows care (pressed fabric, polished leather, a precise cut, groomed hair), never plastic skin or a retouched face; a person with little money is clean and real, not dirty or ragged unless the brief says so. Age, tiredness and habit show wherever the brief lists them.';
export const CHARACTER_VIEWS_V2 = ['A full-body', 'B face close-up', 'C detail insets'];
const LAYOUT_V2_HEAD = 'REFERENCE LAYOUT — ONE image, landscape 16:9, plain white or very light neutral-grey seamless background, no text, labels, borders, swatches or props other than what the person wears and carries. It shows exactly ONE person, the same single individual in every panel, never two people:';
const LAYOUT_V2_A = 'A. FULL-BODY (left, about 40% of the width, full height): the person standing naturally in the posture and bearing described above (not a model pose), head to shoes visible with margin, true body proportions, the complete outfit, shoes and accessories as worn. This panel is the design: every other panel only shows it closer.';
const LAYOUT_V2_B = 'B. FACE CLOSE-UP (upper right): the exact same person as panel A, head and shoulders, face turned to the camera with a natural, unposed expression: exact facial structure, eyes, eyebrows, nose, lips, jaw, real skin texture, hairline and loose strands.';
const layoutV2C = (details) => `C. DETAIL INSETS (lower right, ${details.length} small panels side by side): ${details.map((x, i) => `(${i + 1}) ${String(x).trim().replace(/\.$/, '')}`).join('; ')}. Each inset is a close-up of something panel A already shows on this person: the same garment, color, material, collar, buttons, hardware, jewelry and shoes, nothing added, swapped or restyled.`;
const LAYOUT_V2_TAIL = 'All panels show one person at one moment: identical face, hair, apparent age, outfit and accessories; panel A is the source and the others only magnify it.';
const AVOID_V2 = 'a generic fashion-catalog model look, an advertising or beauty shot, a model pose, over-polished glamour styling, perfectly symmetric idealized faces, flawless pressed-flat clothing with no creases, brand-new unworn shoes and bags unless the brief says so, detail insets that show a different collar, color, material, earring, watch, buckle or shoe from panel A';

export function characterPromptV2(c, spec) {
  const natural = spec.colors.map((k) => `${k.label} — ${k.descriptor}`);
  const d = spec.design;
  return [
    STYLE_CHARACTER_V2,
    '',
    'BASE CHARACTER REFERENCE: this image creates the master identity of this character (face, hair, build, apparent age, base outfit). Any later outfit of the same person is made from this image and changes the clothes only.',
    `SUBJECT: ${subjectText(c, spec)}. A believable individual; one single identity, one face, one hairstyle, one outfit.`,
    `FROM THE CHARACTER SOURCE (must be preserved): ${spec.canon.map((x) => canonText(x.quote)).join('; ')}.`,
    'WHO THIS PERSON IS (design decisions where the source is silent; every visible choice follows from them, show exactly this and nothing more):',
    `- ROLE SIGNAL: ${d.role}.`,
    `- SOCIAL STATUS SIGNAL: ${d.status}.`,
    `- TEMPERAMENT: ${d.temperament}.`,
    `- AGE (${spec.minor ? spec.ageYears : c.age ?? c.ageText}): ${d.ageMarks}.`,
    `- BUILD AND PROPORTIONS: ${d.build}.`,
    `- POSTURE AND BEARING: ${d.bearing}.`,
    `- FACE: ${d.face}.`,
    `- HAIR AND GROOMING: ${d.hairGrooming}.`,
    `- WARDROBE (${d.wardrobeCategory}): ${d.wardrobe}.`,
    `- CONDITION OF CLOTHES, SHOES AND ACCESSORIES: ${d.wear}.`,
    `- SILHOUETTE: ${d.silhouette}.`,
    `NATURAL COLORING (true-to-life, full color, shown on the person and the clothing): ${natural.join('; ')}.`,
    REALISM_RULES_CHARACTER,
    DIFFERENTIATION_RULES,
    'Add no scars, tattoos, glasses or makeup effects, and no jewelry or accessories beyond those named in the brief; nothing else is specified.',
    '',
    LAYOUT_V2_HEAD, LAYOUT_V2_A, LAYOUT_V2_B, layoutV2C(spec.details ?? []), LAYOUT_V2_TAIL,
    '',
    `AVOID: ${AVOID_COMMON}, ${AVOID_V2}.`,
  ].join('\n');
}

export function outfitVariantPromptV2(c, spec, outfit) {
  const natural = (outfit.colors ?? []).map((k) => `${k.label} — ${k.descriptor}`);
  const appearance = String(outfit.appearance ?? '').trim();
  const details = Array.isArray(outfit.details) && outfit.details.length ? outfit.details : null;
  const rules = appearance ? APPEARANCE_VARIANT_RULES : OUTFIT_VARIANT_RULES;
  return [
    `${appearance ? 'APPEARANCE VARIANT' : 'OUTFIT VARIANT'} REFERENCE — the same person as the supplied reference image ${c.id}, ${appearance ? `with the lasting change "${outfit.code}"` : `in the outfit "${outfit.code}"`}. The supplied image is the input of this generation.`,
    ...rules,
    'Keep the same sheet layout: A full-body, B face close-up of the same person, C detail insets.',
    '',
    ...(appearance ? [`LASTING CHANGE OF THE PERSON: ${appearance}.`] : []),
    ...(outfit.wardrobe ? [`NEW OUTFIT (${outfit.wardrobeCategory ?? outfit.code}): ${outfit.wardrobe}.`] : []),
    ...(outfit.wear ? [`CONDITION OF THE NEW CLOTHES, SHOES AND ACCESSORIES: ${outfit.wear}.`] : []),
    ...(outfit.changes?.length ? [`CHANGES THAT BELONG DIRECTLY TO THIS ${appearance ? 'VARIANT' : 'OUTFIT'}: ${outfit.changes.join('; ')}.`] : []),
    ...(natural.length ? [`NATURAL COLORING OF THE OUTFIT (true-to-life, full color, shown on the clothing only): ${natural.join('; ')}.`] : []),
    `DETAIL INSETS (re-shot for this look): ${details ? details.map((x, i) => `(${i + 1}) ${String(x).trim().replace(/\.$/, '')}`).join('; ') : 'close-ups of the key garments, shoes and accessories of this look'}; each shows exactly what panel A shows on the person, nothing added or restyled.`,
    appearance ? 'Everything that is not named above stays exactly as in the supplied reference.' : 'Skin tone, hair color and eye color stay exactly as in the supplied reference.',
    '',
    `AVOID: a different face, hairstyle, apparent age or body, a new or look-alike person, ${appearance ? 'any change that is not listed above' : 'the previous outfit, garments or accessories that are not listed above'}, a changed layout, background or lighting, ${AVOID_COMMON}, ${AVOID_V2}.`,
  ].join('\n');
}

/* ------------------------- five-panel layout (omni-prompt/5) ------------------------- */
// Pinned per film by source/reference-layout.json { "schema": "reference-layout/1", "layout": "five-panel" } (read by pipeline.mjs; a film without the file gets the 2-panel sheets above, byte for byte).
// ONE 16:9 sheet per character: A full-body front (left half) · B face close-up front · C side profile (90 degrees) · D back view · E detail of the marks (2 x 2 grid on the right).
// The marks of a person are data of the spec (tools/look.mjs: spec.marks[] = { kind, area, side, frameSide, description, quote }); the prompt states each mark with its side in the person's OWN terms AND in the
// terms of the image (a person who faces the camera shows their left on the image's right), puts it in panel E, turns panel C toward it, and tells the image tool to correct a mark that comes out on the other side.
export const LAYOUT_FIVE_PANEL = 'five-panel';
export const CHARACTER_VIEWS_FIVE = ['A full-body front', 'B face close-up front', 'C side profile', 'D back view', 'E detail'];
const FIVE_HEAD = 'REFERENCE LAYOUT — ONE image, landscape 16:9, plain light-grey seamless background, soft even studio light, no text, labels, borders or props other than the clothing and objects named. It shows exactly ONE person, the same single individual in all five panels, never two people, never a group. The left half is panel A; the right half is a 2 x 2 grid of panels B, C, D, E, separated by thin neutral light-grey divider lines:';
const FIVE_A = 'A. FULL-BODY FRONT (left half of the image, full height): the person standing relaxed, facing the camera, whole figure head to feet visible with margin, true body proportions, the outfit and shoes fully visible with accurate fabric and material detail.';
const FIVE_B = 'B. FACE CLOSE-UP, FRONT (top-left of the grid): the same person, head and shoulders, face turned straight to the camera with a neutral natural expression: exact facial structure, eye shape and spacing, eyebrows, nose, lips, jaw, real skin texture, hairline and individual hair strands.';
const FIVE_C = (edge) => `C. SIDE PROFILE (top-right of the grid): the same person from the waist up, turned 90 degrees and facing the ${edge === 'left' ? 'LEFT' : 'RIGHT'} edge of the image, showing the profile of the face, the ear, the hair and the side of the outfit.`;
const FIVE_D = 'D. BACK VIEW (bottom-left of the grid): the same person from the waist up, seen from behind, showing the back of the head, the hair and the back of the outfit.';
const FIVE_TAIL = 'All five panels show the identical face, hair, apparent age, body and outfit, as one continuous photograph of one person; only the viewpoint changes between panels.';
const FIVE_NO_EXTRAS = 'Add nothing that is not in the brief: no scars, tattoos, glasses or makeup effects, and no jewelry or accessories beyond those named in the brief and in the DISTINGUISHING MARKS below; only the marks listed there.';
const SCAR_LOOK = 'a wide, smooth, glossy, pale-pink band of healed scar tissue about two centimetres wide, readable even in the full-body panel and in the small side profile; never a thin line, never freckles, never a rash, never speckled or cracked skin';
const isScar = (m) => /scar|burn/i.test(`${m?.kind ?? ''}`);
const pron = (gender) => (/^(?:woman|female|girl)/i.test(gender ?? '') ? { poss: 'her', subj: 'she' } : /^(?:man|male|boy)/i.test(gender ?? '') ? { poss: 'his', subj: 'he' } : { poss: 'their', subj: 'they' });
const sideEdge = (m) => (m.side === 'left' ? 'left' : 'right');
const oppSide = (side) => (side === 'left' ? 'right' : 'left');
const frameOf = (m) => m.frameSide ?? oppSide(m.side);

/** Marks of a spec (or of an outfit variant: 'none' = a look without them). */
export const marksOf = (spec, outfit = null) => (outfit && outfit.marks === 'none' ? [] : Array.isArray(outfit?.marks) ? outfit.marks : Array.isArray(spec?.marks) ? spec.marks : []);

/** The DISTINGUISHING MARKS paragraph: what the mark is, which side, where it must show, what it must not become. */
export function marksParagraph(spec, marks) {
  if (!marks.length) return 'DISTINGUISHING MARKS: none. No scar, tattoo or other lasting mark is part of this person.';
  const { poss, subj } = pron(spec.gender);
  const items = marks.map((m, i) => {
    const sided = m.side === 'left' || m.side === 'right';
    const what = `${m.kind} on ${poss} ${sided ? `${m.side.toUpperCase()} ` : ''}${m.area}${m.description ? `: ${m.description}` : isScar(m) ? `: ${SCAR_LOOK}` : ''}`;
    const rule = sided ? ` SIDE RULE: it is ${poss} ${m.side}; when ${subj} faces the camera (panels A and B) ${poss} ${m.side} is on the ${frameOf(m).toUpperCase()} side of the image, so the mark appears on the ${frameOf(m)} side of the image. If any supplied image shows it on the other side, correct it: the result must follow this rule.` : '';
    return `(${i + 1}) ${what}.${rule}`;
  });
  return `DISTINGUISHING MARKS (identity-critical, must be clearly readable in panels A, B, C and E): ${items.join(' ')}`;
}
/** Panel C turns toward the first lateral mark so that its side is the one the camera sees (a person who faces the LEFT edge shows their LEFT side). */
const profileEdge = (marks) => sideEdge(marks.find((m) => m.side === 'left' || m.side === 'right') ?? { side: 'left' });
/** Panel E: the marks in close-up, or the hands and the outfit's key detail when the person has none. */
export function panelE(spec, marks, detail) {
  const { poss } = pron(spec.gender);
  if (marks.length) {
    const m = marks[0];
    const where = `${m.side === 'left' || m.side === 'right' ? `${poss} ${m.side.toUpperCase()} ` : `${poss} `}${m.area}`;
    return `E. DETAIL — THE ${String(m.kind).toUpperCase()} (bottom-right of the grid): a close-up of ${where} with the ${m.kind} fully uncovered (hair tucked back or clothing moved aside if either hides it) and clearly readable, matching the same mark in the other panels exactly, on the same side.${marks.length > 1 ? ` The other marks listed above are shown in the same close-up or beside it.` : ''}`;
  }
  return `E. DETAIL (bottom-right of the grid): ${detail || `a close-up of ${poss} hands and wrists hanging relaxed with the cuffs and the waist of the outfit, and any accessory named in the brief, clearly readable`}.`;
}

export function characterPromptFive(c, spec) {
  const natural = spec.colors.map((k) => `${k.label} — ${k.descriptor}`);
  const d = spec.design;
  const marks = marksOf(spec);
  return [
    STYLE_CHARACTER,
    '',
    'BASE CHARACTER REFERENCE (five-panel sheet): this image creates the master identity of this character (face, hair, build, apparent age, base outfit, distinguishing marks). Any later outfit of the same person is made from this image and changes the clothes only. If an earlier reference image of this person is attached, it is the authoritative identity source: keep exactly the same face, hair, build and age, and only re-shoot the person in the five-panel layout below.',
    `SUBJECT: ${subjectText(c, spec)}. A believable individual; one single identity, one face, one hairstyle, one outfit.`,
    `FROM THE CHARACTER SOURCE (must be preserved): ${spec.canon.map((x) => canonText(x.quote)).join('; ')}.`,
    'CHARACTER DESIGN BRIEF (design decisions where the source is silent — show exactly this and nothing more, and make every item visibly readable in the image):',
    `- ROLE SIGNAL: ${d.role}.`,
    `- SOCIAL STATUS SIGNAL: ${d.status}.`,
    `- TEMPERAMENT: ${d.temperament}.`,
    `- AGE (${spec.minor ? spec.ageYears : c.age ?? c.ageText}): ${d.ageMarks}.`,
    `- BUILD AND PROPORTIONS: ${d.build}.`,
    `- POSTURE AND BEARING: ${d.bearing}.`,
    `- FACE: ${d.face}.`,
    `- HAIR AND GROOMING: ${d.hairGrooming}.`,
    `- WARDROBE (${d.wardrobeCategory}): ${d.wardrobe}.`,
    `- SILHOUETTE: ${d.silhouette}.`,
    `NATURAL COLORING (true-to-life, full color, shown on the person and the clothing): ${natural.join('; ')}.`,
    marksParagraph(spec, marks),
    DIFFERENTIATION_RULES,
    FIVE_NO_EXTRAS,
    '',
    FIVE_HEAD, FIVE_A, FIVE_B, FIVE_C(profileEdge(marks)), FIVE_D, panelE(spec, marks, spec.detail), FIVE_TAIL,
    '',
    `AVOID: ${AVOID_COMMON}, a generic fashion-catalog model look, over-polished glamour styling, perfectly symmetric idealized faces, a distinguishing mark on the wrong side, a missing or faded distinguishing mark, a mark that looks like a rash or freckles, any panel missing from the layout.`,
  ].join('\n');
}

export const VARIANT_RULES_FIVE = [
  'Use the supplied five-panel base reference as the authoritative identity source.',
  'Preserve the exact same character, including facial structure, eyes, nose, lips, jawline, apparent age, body proportions and every distinguishing mark in its place, on the same side.',
  'Keep the same five-panel layout (A full-body front, B face close-up front, C side profile, D back view, E detail), the same viewpoints, framing, background and photographic style.',
  'Change ONLY what is specified below, in all five panels; in the back view show the back of the new outfit.',
  'Do not redesign, reinterpret, beautify, age, rejuvenate or replace the character.',
  'The result must depict the same person, not a newly generated similar-looking person.',
];

export function outfitVariantPromptFive(c, spec, outfit) {
  const natural = (outfit.colors ?? []).map((k) => `${k.label} — ${k.descriptor}`);
  const appearance = String(outfit.appearance ?? '').trim();
  const marks = marksOf(spec, outfit);
  const none = outfit.marks === 'none';
  return [
    `${appearance ? 'APPEARANCE VARIANT' : 'OUTFIT VARIANT'} REFERENCE (five-panel sheet) — the same person as the supplied reference image ${c.id}, ${appearance ? `with the lasting change "${outfit.code}"` : `in the outfit "${outfit.code}"`}. The supplied image is the input of this generation.`,
    ...VARIANT_RULES_FIVE,
    '',
    ...(appearance ? [`LASTING CHANGE OF THE PERSON: ${appearance}.`] : []),
    `NEW OUTFIT (${outfit.wardrobeCategory ?? outfit.code}): ${outfit.wardrobe}.`,
    ...(outfit.changes?.length ? [`CHANGES THAT BELONG DIRECTLY TO THIS LOOK: ${outfit.changes.join('; ')}.`] : []),
    ...(none ? [`NO MARKS IN THIS LOOK: ${spec.marks?.length ? `the ${spec.marks.map((m) => m.kind).join(' and ')} of the base image does not exist in this look` : 'the person has none'}; both sides of the face and body are completely smooth in every panel, including the side profile.`, `PANEL E (replaces the base detail panel): ${outfit.detail ?? 'a close-up of the objects and clothing details that belong to this look'}.`]
      : [marks.length ? `${marksParagraph(spec, marks)}${outfit.hairNote ? ` ${outfit.hairNote}` : ' Panels B, C and E keep the mark fully readable whatever the hair or clothing does in panels A and D.'}` : '', 'PANEL E stays the same detail as in the base image, re-shot with the same marks.'].filter(Boolean)),
    `NATURAL COLORING OF THE OUTFIT (true-to-life, full color, shown on the clothing only): ${natural.join('; ')}.`,
    appearance ? 'Everything that is not named above stays exactly as in the supplied reference.' : 'Skin tone, hair color, eye color and every distinguishing mark stay exactly as in the supplied reference.',
    '',
    `AVOID: a different face, apparent age or body, a new or look-alike person, any change that is not listed above, a changed layout, background or lighting, a distinguishing mark that moves to the other side, fades or disappears (unless this look has none), a missing panel, ${AVOID_COMMON}.`,
  ].join('\n');
}

/* ------------------------------- locations ------------------------------ */

/* ---- ONE canonical environment, ONE prompt, ONE image: a 2x2 multi-view sheet ---- */
// layout: where fixed things are, in the vocabulary of the ESTABLISHING viewpoint (standing at the near/entrance end,
// eye level, looking toward the far end). The four panels of the one sheet repeat the same layout so they agree.
// The source is silent on most layouts, so `layout` is a design decision and is flagged layoutDerived in the manifest.
// Locations without an entry here still get the 2x2 sheet; their four panels use the generic viewpoint definitions.
import { LOCATION_LAYOUT } from './spec-locations.mjs';
export { LOCATION_LAYOUT };

/** The four panels of the single sheet, in grid order. */
export const LOCATION_PANELS = [
  { key: 'establishing', pos: 'top-left', label: 'ESTABLISHING' },
  { key: 'reverse', pos: 'top-right', label: 'REVERSE' },
  { key: 'side_90', pos: 'bottom-left', label: 'SIDE 90' },
  { key: 'interaction_zone', pos: 'bottom-right', label: 'INTERACTION ZONE' },
];
export const LOCATION_SHEET_TYPE = 'multi_view_2x2';

function panelBlocks(lay, use = false) {
  const b = panelBlocksBase(lay);
  if (!use) return b;
  const old = /Keep (?:that|the) zone clear and unobstructed so people can later be placed there./;
  return { ...b, interaction_zone: b.interaction_zone.replace(old, ZONE_USE) };
}
function panelBlocksBase(lay) {
  if (!lay) {
    return {
      establishing: 'TOP-LEFT PANEL — ESTABLISHING VIEW: an eye-level, neutral, slightly wide view from the most natural entry vantage point, showing the layout of the whole place.',
      reverse: 'TOP-RIGHT PANEL — REVERSE VIEW: the viewpoint turned 180 degrees from the establishing view, standing at the far end and looking straight back toward where the establishing viewpoint stood; left and right are swapped relative to the establishing view.',
      side_90: 'BOTTOM-LEFT PANEL — 90-DEGREE SIDE VIEW: the viewpoint turned 90 degrees from the establishing axis, at mid-depth and eye level, looking straight across the space at one of its side boundaries.',
      interaction_zone: 'BOTTOM-RIGHT PANEL — KEY INTERACTION-ZONE VIEW: a closer, eye-level, slightly angled (about 45 degrees) medium-wide view of the most important open area of the space; keep that zone clear and unobstructed so people can later be placed there.',
    };
  }
  return {
    establishing: `TOP-LEFT PANEL — ESTABLISHING VIEW: the viewpoint stands at ${lay.near}, at eye level, looking straight down the long axis toward ${lay.far}, which is centered and fully visible. The LEFT of the panel shows ${lay.left}; the RIGHT of the panel shows ${lay.right}. Neutral, slightly wide.`,
    reverse: `TOP-RIGHT PANEL — REVERSE VIEW (180 degrees from the establishing view): the viewpoint stands at the far end in front of ${lay.far}, at eye level, looking straight back toward ${lay.near}, which is centered and fully visible. Because the viewpoint is turned around, what was on the left in the establishing view (${lay.left}) is now on the RIGHT of the panel, and what was on the right (${lay.right}) is now on the LEFT of the panel.`,
    side_90: `BOTTOM-LEFT PANEL — 90-DEGREE SIDE VIEW (90 degrees from the establishing axis): the viewpoint stands against the left side of the space at mid-depth, at eye level, looking straight across at the right side (${lay.right}), which fills the background. The near end (${lay.near}) is at the RIGHT edge of the panel and the far end (${lay.far}) at the LEFT edge, partly visible.`,
    interaction_zone: `BOTTOM-RIGHT PANEL — KEY INTERACTION-ZONE VIEW: a closer, eye-level, slightly angled (about 45 degrees) medium-wide view of ${lay.zone}. The zone fills most of the panel; the fixed elements next to it keep exactly the positions defined above and stay recognizable at the panel edges. Keep the zone clear and unobstructed so people can later be placed there.`,
  };
}

/**
 * One prompt per location: a single image that contains the 2x2 sheet.
 * `use` (source/location-use.json, tools/location-use.mjs): the place in use, with its stable dressing and state of use, instead of "an empty space"; absent = the prompt as before.
 */
export const STYLE_LOCATION_V2 =
  'Photorealistic location reference sheet of a real place in use, photographed on location by a film location scout with a normal lens at eye level: true-to-life color and white balance, real materials with their texture and age (wood grain, worn edges, scuffs at thresholds and handles, marks on glass, the slight unevenness of real walls and floors), depth from foreground to background, light that comes from visible sources with natural falloff and shadow. Not an advertisement, not an architectural or real-estate photograph, not a 3D render.';
export const FINISH_V2 = {
  A: 'Weathered and lived-in: chipped paint, water stains, patina on metal, worn wood, dust in the corners; still a place people use, not a ruin.',
  B: 'Kept in good order by the people who use it: clean where it gets cleaned, with the real marks of daily use at handles, edges, thresholds, seats and floors; nothing factory-new, no showroom gloss.',
};
export const RULES_LOCATION_V2 = 'ONE SPACE, FOUR CAMERAS: the architecture and every door, window and object keep the one place given in the plan in all four panels; only the camera position and direction change. Never mirror or flip a panel to make another view. Never move, add or remove an object to improve a composition. A panel shows only what its camera can see from where it stands: no panel has to show everything. No characters and no story action; not a storyboard frame.';
export const AVOID_LOCATION_V2 = 'people, human figures, silhouettes, faces, a showroom or catalogue look, real-estate or hotel advertising photography, HDR, over-saturated or glowing light with no source, plastic or CGI surfaces, perfectly clean untouched surfaces, a mechanically symmetric arrangement, objects lined up in even rows, a mirrored or flipped panel, panels that show different rooms or a different arrangement, objects that move between panels, warped perspective, a floor plan, callouts, color swatches, a color palette strip, a material or color legend, any footer or sidebar';

// KB Test 2026-12-02: the street-front sheet painted OAK STREET DINER on the sign board; every video shot of the sign then drew that name (or a blend of it) instead of
// the script's words. A location sheet carries no readable words: a sign's words come from its own prop reference and the shot's text.
export const NO_WORDS_LOCATION = 'NO READABLE WORDS: every sign board, shop sign, menu board, poster, label and window in the place is blank or its lettering is too far and soft to read; no name, word or number can be read anywhere (a story sign gets its words from its own prop reference).';
// Script Studio 2026-12-03 (KB test2, producer: "warm tone, many objects so the place is not empty"; a crowded street: no people or moving cars in the LOC image,
// they would be copied into every shot as the same faces and a car parked in the middle of the road; the video adds them per shot from source/background-cast.json)
export const WARM_LOCATION = 'COLOUR AND LIGHT: warm and lived-in by default: within the lighting state above, warm light (late-afternoon sun, warm tungsten bulbs and lamps indoors), warm wood, fabric, brick and painted surfaces, soft warm shadows; a natural photograph, never an orange filter or a heavy color grade. Only a place the brief itself calls cold (a hospital ward, a morgue, a police station, a night in the rain, an ice-blue office) keeps its cool light.';
export const DRESSED_LOCATION = 'FULLY DRESSED, NEVER BARE: walls, shelves, surfaces, corners and the edges of the floor carry the objects of the place\'s use and of the people who use it, in layers (wall, surface, floor, ceiling and lights, fabric, personal things); a large bare floor, a bare wall or an empty corner is wrong. Keep free only a walking path and the spots where people will stand. Outdoors: the fixed things of the place (cars parked along the curb, shopfronts, stalls, bins, bicycles, street lights, planters), but no moving traffic and no passers-by: the video adds them shot by shot.';

/** v2 location sheet: realism lines; with the spatial model the space plan and the four cameras come from `space` (tools/space.mjs) */
function locationPromptV2(l, { use, spatial }) {
  const lay = LOCATION_LAYOUT[l.id] ?? null;
  const spaced = spatial && l.space;
  const anchors = (l.anchors ?? []).filter((a) => a[2] === 'script').map((a) => a[0]);
  const blocks = spaced ? null : panelBlocks(lay, use);
  const lines = [
    STYLE_LOCATION_V2,
    '',
    `${spaced ? 'THE PLACE' : 'CANONICAL ENVIRONMENT (identical architecture, furniture, materials, doors, windows and lighting fixtures in all four panels)'}: ${l.core}`,
    ...(spaced ? locationSpaceLines(l) : [
      ...(lay ? [`FIXED SPATIAL LAYOUT, defined from the establishing viewpoint (standing at the near end looking toward the far end): near end = ${lay.near}; far end = ${lay.far}; left = ${lay.left}; right = ${lay.right}; middle = ${lay.center}.`] : []),
      ...(anchors.length ? [`Landmarks that must be present wherever they fall in a panel: ${anchors.join('; ')}.`] : []),
      `Lighting state: ${l.light ?? 'natural light'}; the same light sources and light direction in all four panels, with natural falloff and real shadows.`,
    ]),
    ...(use ? useLines(l) : []),
    FINISH_V2[l.finish],
    use ? NO_PEOPLE_USE : 'Absolutely no people anywhere. Nothing is invented that is not part of the described space. Do not depict temporary story events (fire, smoke, rain, damage, crowds).',
    NO_WORDS_LOCATION,
    WARM_LOCATION,
    DRESSED_LOCATION,
    '',
    'SHEET LAYOUT — ONE single image, landscape 16:9, a 2x2 grid of four equal panels separated by thin neutral light-grey divider lines, each with one small printed caption in clean small capitals, exactly: ESTABLISHING, REVERSE, SIDE 90, INTERACTION ZONE. The four panels are four photographs of the one space described above, taken from four camera positions; one image with four panels, not four separate images.',
    ...(spaced ? locationSpacePanels(l) : [blocks.establishing, blocks.reverse, blocks.side_90, blocks.interaction_zone]),
    RULES_LOCATION_V2,
    `The four panels fill the entire canvas edge to edge; the sheet has no header, footer or side strip, and no text other than the four captions. ${use ? CONTENT_USE : 'Space, architecture, furniture, visible materials and light are the whole content of the image.'}`,
    '',
    `AVOID: ${AVOID_REALISTIC}, ${AVOID_LOCATION_V2}.`,
  ];
  return { text: lines.join('\n'), layoutDerived: Boolean(lay) || Boolean(spaced), spaceDerived: Boolean(spaced) };
}

export function locationPrompt(l, { use = false, sheets = 1, spatial = false } = {}) {
  if (sheets === 2 || (spatial && l.space)) return locationPromptV2(l, { use, spatial });
  const lay = LOCATION_LAYOUT[l.id] ?? null;
  const anchors = (l.anchors ?? []).filter((a) => a[2] === 'script').map((a) => a[0]);
  const blocks = panelBlocks(lay, use);
  const lines = [
    use ? STYLE_LOCATION_USE : STYLE_LOCATION,
    '',
    `CANONICAL ENVIRONMENT (identical architecture, furniture, materials, doors, windows and lighting fixtures in all four panels): ${l.core}`,
    ...(lay ? [`FIXED SPATIAL LAYOUT, defined from the establishing viewpoint (standing at the near end looking toward the far end): near end = ${lay.near}; far end = ${lay.far}; left = ${lay.left}; right = ${lay.right}; middle = ${lay.center}.`] : []),
    ...(anchors.length ? [`Landmarks that must be present wherever they fall in a panel: ${anchors.join('; ')}.`] : []),
    ...(use ? useLines(l) : []),
    `Lighting state: ${l.light ?? 'natural light'}; the same light fixtures and light direction logic in all four panels.`,
    FINISH[l.finish],
    use ? NO_PEOPLE_USE : 'Absolutely no people anywhere; an empty space. Nothing is invented that is not part of the described space. Do not depict temporary story events (fire, smoke, rain, damage, crowds).',
    NO_WORDS_LOCATION,
    WARM_LOCATION,
    DRESSED_LOCATION,
    '',
    'SHEET LAYOUT — ONE single image, landscape 16:9, containing ONE multi-view sheet arranged as a 2x2 grid of four equal panels separated by thin neutral light-grey divider lines. All four panels show the exact same environment from four different viewpoints. This is one image with four panels, not four separate images. Give each panel one small printed caption in clean small capitals, exactly: ESTABLISHING, REVERSE, SIDE 90, INTERACTION ZONE.',
    blocks.establishing,
    blocks.reverse,
    blocks.side_90,
    blocks.interaction_zone,
    'CONSISTENCY ACROSS PANELS: identical architecture, furniture, layout, materials, doors, windows, fixed fixtures, lighting fixtures and spatial relationships in all four panels; only the camera viewpoint changes. Each panel is a neutral, realistic full-color environment reference image, not a storyboard frame; no characters and no story action in any panel.',
    `The four panels fill the entire canvas edge to edge; the sheet has no header, footer or side strip, and no text other than the four captions. ${use ? CONTENT_USE : 'Space, architecture, furniture, visible materials and light are the whole content of the image.'}`,
    '',
    `AVOID: ${AVOID_REALISTIC}, people, human figures, silhouettes, faces, warped perspective, melted geometry, a floor plan, callouts, color swatches, a color palette strip, a material or color legend, a spec-board or accent-color panel, any footer or sidebar, four separate unrelated images, panels that show different rooms or different furniture, layout that changes between panels.`,
  ];
  return { text: lines.join('\n'), layoutDerived: Boolean(lay) };
}

/* --------------------------------- props -------------------------------- */

import { PROP_SHEET, PROP_FINISH_OF } from './spec-props.mjs';
export { PROP_FINISH_OF };

export function propPrompt(p) {
  const s = PROP_SHEET[p.id];
  if (!s) throw new Error(`no prop sheet spec for ${p.id}`);
  const lines = [
    STYLE_PROP,
    '',
    `SUBJECT: ${s.core}`,
    'Absolutely no hands, no fingers, no people, and no scene background; the object stands alone on a plain neutral light studio background.',
    PROP_FINISH_OF[p.id] === 'A' ? 'Aged, genuinely used materials: worn edges, creases, scuffs and patina.' : 'Well-kept, clean materials with only the light wear this object really takes.',
    `TRUE COLORS (shown only on the object itself, in the full-color views): ${s.tones.join('; ')}.`,
    '',
    'SHEET LAYOUT — landscape 3:2, clean margins, thin neutral light-grey divider lines between areas:',
    `A. MAIN VIEW (large, left): ${s.views[0]}.`,
    `B. ORTHOGRAPHIC / DETAIL VIEWS (middle, small views): ${s.views.slice(1).join('; ')}.`,
    `C. SCALE NOTE: one printed line reading exactly "${p.scale.toUpperCase()}"; no hands or people are shown for scale.`,
    'The sheet holds only the object views and the one printed scale line, filling the canvas.',
    '',
    `AVOID: ${AVOID_REALISTIC}, hands, fingers, people, human figures, cinematic scene background, color swatches, a color palette strip, a material or color legend, a spec-board or color-lock panel, a side or footer color column.`,
  ];
  return { text: lines.join('\n') };
}
