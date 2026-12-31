// Forms of one body (references.json characters[].evolves_from {id, changes, degree, with?}): a later form is an edit
// of the image of the form before it (image 1) and, when it takes elements of another body, of that body's image too
// (image 2: a man who turns into a creature is his own board first, the creature's second); never a text prompt of its own. The order is column "ID reference" of the reference workbook: Ark Studio
// makes a row only when every input image of it is made AND approved there. A row is never left out of the workbook: the
// app writes its own prompt from the name of an id the video workbook uses and this one does not have (2026-12-28).
//
// This file remembers from which image files a later form was made (references/form-sources.json, generated), so that a
// replaced predecessor marks every form after it. Characters without evolves_from never reach it.
import { join, exists, readJSON, writeText } from './util.mjs';

const FILE = join('references', 'form-sources.json');
const EMPTY = () => ({ schema: 'form-sources/1', made_from: {} });
const characterOf = (spec, id) => (spec?.characters || []).find((c) => c.id === String(id).split('@')[0]) || null;
// The images a form is made from, image 1 first. A look of an evolved form is made from its base board.
export function predecessorsOf(spec, id) {
  const c = characterOf(spec, id); const e = c?.evolves_from; if (!e?.id) return [];
  return String(id).includes('@') ? [c.id] : [e.id, ...(e.with?.id ? [e.with.id] : [])];
}
export const evolvedImages = (spec) => (spec?.characters || []).filter((c) => c.evolves_from?.id).flatMap((c) => [c.id, ...(c.looks || []).filter((l) => l.key !== 'base').map((l) => `${c.id}@${l.key}`)]);

// shaOf(id) -> sha256 of the image file on disk, or null.
export function formBook(spec, shaOf, data = EMPTY()) {
  const made = (id, sha) => (data.made_from[id] || []).find((m) => m.sha256 === sha) || null;
  // Why the file on disk no longer holds, or null (nothing on disk, nothing before it, or all as it was made).
  const outdated = (id) => {
    const own = shaOf(id); const m = own && made(id, own); if (!m) return null;
    for (const p of predecessorsOf(spec, id)) {
      const now = shaOf(p);
      if (now && m.from[p] !== now) return m.from[p] ? `it was made from another image of ${p} (${m.from[p].slice(0, 8)}, now ${now.slice(0, 8)})` : `it was made without the image of ${p}`;
      const before = outdated(p); if (before) return `${p} must be made again first: ${before}`;
    }
    return null;
  };
  return {
    data, outdated,
    // A file seen for the first time was made from the images that lie beside it now.
    note() {
      let changed = false;
      for (const id of evolvedImages(spec)) {
        const own = shaOf(id); const from = Object.fromEntries(predecessorsOf(spec, id).map((p) => [p, shaOf(p)]));
        if (!own || made(id, own) || Object.values(from).some((x) => !x)) continue;
        (data.made_from[id] ||= []).push({ sha256: own, from }); changed = true;
      }
      return changed;
    },
    // For the Resolver: a form that no longer comes from its predecessors is bound to no clip.
    rejected(id) { const why = outdated(id); return why ? { code: 'FORM-OUTDATED', sha256: shaOf(id), reason: `${why}; make it again from the present image${predecessorsOf(spec, id).length > 1 ? 's' : ''} of ${predecessorsOf(spec, id).join(' and ')}` } : null; },
    notes: () => evolvedImages(spec).map((id) => [id, outdated(id)]).filter(([, w]) => w).map(([id, w]) => `forms: ${id} must be made again: ${w}. Its file is bound to no clip until then.`),
  };
}
export const readForms = (filmDir) => { const p = join(filmDir, FILE); return exists(p) ? readJSON(p) : EMPTY(); };
export const writeForms = (filmDir, data) => writeText(join(filmDir, FILE), JSON.stringify(data, null, 2) + '\n');
