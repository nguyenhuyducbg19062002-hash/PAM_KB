// assets/WARDROBE-PLAN.md — who wears what where, for review. Generic; reads only the asset manifest and the normalized script.
//   * every character that has outfit variants: BASE + each variant with its scenes, its evidence and the image it is made from
//   * the garment mentions of the script (character named next to a garment word) with a note where a variant already covers the scene — a REVIEW list: it never creates an outfit by itself

import { writeFileSync } from 'node:fs';
import { garmentMentions } from './outfits.mjs';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const nameRe = (n) => new RegExp(`(?<![\\p{L}\\p{N}])${esc(n)}(?![\\p{L}\\p{N}])`, 'iu');

export function wardrobePlanText(manifest, src) {
  const mentions = garmentMentions(src, nameRe);
  const chars = manifest.assets.filter((a) => a.kind === 'character' && !a.variantOf);
  const variantsOf = (id) => manifest.assets.filter((v) => v.variantOf === id);
  const withVariants = chars.filter((c) => variantsOf(c.id).length);
  const out = [
    '# Wardrobe plan',
    '',
    'One character = one BASE identity image (`CHAR-<ID>`) + outfit variants (`CHAR-<ID>-<CODE>`, made from the base image). A scene wears the variant that lists it, otherwise the base. A person is attached with ONE outfit per segment, and a change of outfit between two scenes opens a new segment. Declared in `source/character-spec.mjs` (`outfits`). A garment that lasts only a moment (shoes off, a tie pulled off) is a per-segment `wardrobeChange` of the plan, not an outfit.',
    '',
    `${chars.length} characters · ${withVariants.length} with outfit variants · ${manifest.assets.filter((a) => a.variantOf).length} variant references`,
    '',
  ];
  for (const c of withVariants) {
    out.push(`## ${c.id} — ${c.name}`, '', `- BASE \`${c.id}\`: ${c.source.designBrief.wardrobe} (every scene not listed below)`);
    for (const v of variantsOf(c.id)) {
      const why = v.source.basis === 'script' ? `script: ${v.source.evidence.map((e) => `${e.scene} "${e.quote}"`).join('; ')}` : `inferred: ${v.source.inferred}`;
      out.push(`- \`${v.id}\`: ${v.source.wardrobe} — scenes ${v.usedByScenes.join(', ')} — ${why} — made from \`${v.identitySource}\``);
    }
    out.push('');
  }
  const covered = (id, scene) => variantsOf(id).some((v) => v.usedByScenes.includes(scene));
  out.push('## Garment mentions in the script (candidates to review)', '', 'Each line names a character next to a garment word. An outfit is needed only when the garment lasts and differs from the base; a moment (shoes off, a coat over an arm) is not one.', '');
  for (const [id, list] of mentions) {
    out.push(`### ${id}`);
    for (const m of list) out.push(`- ${m.scene}${covered(id, m.scene) ? ' (covered by a variant)' : ''}: ${m.text}`);
    out.push('');
  }
  return `${out.join('\n')}\n`;
}

export function writeWardrobePlan(file, manifest, src) {
  writeFileSync(file, wardrobePlanText(manifest, src));
}
