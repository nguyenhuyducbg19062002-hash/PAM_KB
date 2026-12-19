// CHARACTER_SPEC: one entry per character id of input/characters.md (ids are CHAR-<FIRSTNAME> unless characters.md gives `Id:`).
// EMPTY TEMPLATE. Write this file for the new story; `node tools/check-specs.mjs characters` checks it, `pipeline.mjs prepare-assets` refuses a missing entry.
// A worked example (4 characters, a minor, marks) is in examples/selftest/tools/spec-characters.mjs.
//
// Entry shape:
//   'CHAR-NAME': {
//     canon:  [{ src: 'characters', quote: '<words copied VERBATIM from characters.md (or src: a scene key, e.g. 'EP01-S3', for the script)>' }],   // at least one; the CLI re-verifies each quote
//     design: { role, status, temperament, ageMarks, build, bearing, face, hairGrooming, wardrobeCategory, wardrobe, silhouette },        // ALL eleven filled: the decisions the source is silent about
//     gender: 'man' | 'woman' | 'girl' | 'boy',
//     species: 'dog',                                       // ONLY for an animal (a dog, a cat, a horse): then gender is 'male' | 'female', never minor; the prompts say "male dog", the
//                                                           // reference shows the real animal, and it is not counted in the people limits. Write the design fields for the animal (coat, collar).
//     colors: [{ label: 'SKIN', hex: '#6B4529', descriptor: 'dark brown skin', derivedColor: true }, ...],                                // label + #RRGGBB + descriptor
//     minor: true, ageYears: 'sixteen to seventeen',        // ONLY for a fictional minor (ageYears: words or digits): the reference prompt follows the age (toddler, preschool child, school-age child, from 13 a teenager), always ordinary and non-sexualised
//     outfits: [{ code: 'BLAZER', from: 'EP01-S21', to: 'EP01-S22',  // or scenes: [...]; becomes the extra reference CHAR-<ID>-<CODE>, made FROM the base image
//                 wardrobeCategory, wardrobe, colors, evidence: [{ scene, quote }] }],                                                    // optional, per-scene outfit variants
//   }
// A character cannot have both an `outfits` variant and a source/wardrobe-states.json state in the same scene (a gate refuses it).
//
// Reference sheets v2 (pin source/reference-sheets.json; tools/reference-sheets.mjs): one 16:9 sheet, A full body (the design source), B face close-up, C 2-4 detail insets.
//   design.wear: 'the condition of the clothes, shoes and accessories: how new, how cared for, where they wear' (follows status and habits; poor is not ragged, rich is not a model)
//   details:     ['the grey wool of the cardigan, pilled at the cuffs', 'the scuffed white canvas sneakers', ...]   2 to 4, each naming something the wardrobe / hair / face text names
//   outfits[].details / outfits[].wear: the same for an outfit variant (optional; its insets are re-shot for the new look)
// Fixed traits only: a passing state (soaked, bleeding, tear-streaked …) belongs to source/wardrobe-states.json or the scene, never to `design`.

export const CHARACTER_SPEC = {
};
