// Script premise check and Owner errata (Owner, 2026-11-30; ROOT_CAUSE_REPORT.md, PIPELINE_FIX_REPORT.md).
//
// 1. Premise check (code, script only): a change the script writes must start from a state the script has
//    written. "Amelia stands." needs Amelia seated, kneeling or lying earlier in the scene (or in the scene it
//    continues from); "X sits forward" / "X leans back in the chair" need X seated. A gap is the Writer's: the
//    Director may not invent a move to fill it (contract CS10). It must be closed by an Owner errata (below) or an
//    open decision. The check reads named subjects only ("Amelia stands."); a pronoun subject ("She stands.") is
//    not resolved, so the check can miss a gap but does not invent one.
//
// 2. Errata (film.json "script_errata": "<file>", schema script-errata/1): an Owner-approved correction of one
//    beat, applied when the script is read. The Writer file in input/ is never edited (CLAUDE.md); each entry
//    keeps the Writer's words (`from`), the corrected words (`to`), who decided, and whether the Writer has
//    confirmed it. `from` must be verbatim in that beat, or the run stops: an errata never applies silently to
//    another text.
import { norm, sha256 } from './util.mjs';

// "stands" is a rise only when it ends the clause or takes "up"/"and": "Josef stands alone in the rain" is a place.
const RISE = String.raw`(?:stands(?: up\b|(?=\s*[.,;!]|\s+and\b))|rises|gets up|gets to (?:his|her|their) feet|pulls (?:himself|herself|themselves) up|climbs to (?:his|her|their) feet)`;
const SEATED_ONLY = String.raw`(?:sits forward|sits back|leans back in (?:the|his|her|their) (?:chair|seat))`;
// What puts a person down (or shows them down). Same sentence as the name. Someone who slides out from under a car is
// lying; "X is at the table" and then gets up is seated (the-man-at-my-fathers-funeral EP05-S1, EP10-S1, 2026-12-24).
export const DOWN = /\b(sits|sit|sat|seated|sitting|sinks?|kneels?|kneeling|knelt|on (?:his|her|their) knees|lies|lying|lay|asleep|sleeps|slides? down [^.;]{0,30}?to the (?:floor|ground)|gets? down (?:beside|on|onto|to|next to)|crouch(?:es|ing)?|squats?|slides? in|collapses?|drops? (?:onto|into|to)|lowers? (?:himself|herself|themselves) (?:onto|into|to)|perched|in (?:a|the|his|her) (?:chair|seat|booth)|on (?:the|a) (?:bed|sofa|couch|floor|bench|stool|steps)|in (?:the|a) (?:back seat|front row)|(?:slides?|rolls?|crawls?|wriggles?|scoots?) (?:out |back )*from (?:under|beneath)|is (?:already |still )?at (?:the|a|his|her|their) (?:\w+ )?(?:table|desk))\b/i;
// A meal shared at a table seats the people of the scene without naming them ("Supper, five women at one table.",
// 2026-12-24, the-millionaire-next-door EP04-S1): `women` / `men` seats only them.
const MEAL_AT_TABLE = /\b(?:supper|dinner|breakfast|lunch|brunch|a meal)\b[^.!?]*?\b(women|men|people|family|friends|guests|sisters|brothers|everyone|all)\b[^.!?]*?\b(?:at|around)\s+(?:the|a|an|one|her|his|their)\s+(?:[\w-]+\s+){0,3}table\b/i;
// "Victoria gets up. ... Victoria stands and looks." (the-daughter-on-the-payroll EP09-S3, 2026-12-24): of a person the
// script has already put on their feet, "stands and looks" says how they stay, not a second rise.
const STAYS_UP = /\bstands\s+and\s+(?:looks?|watch(?:es)?|stares?|gazes?|waits?|listens?)\b/i;
const alreadyUp = (posture, s) => posture === 'up' && STAYS_UP.test(s);
// A whole company told to be seated ("The captains are already seated", "Everyone sits", "The board is in session") seats
// whoever the scene has not placed yet: the script wrote it, without a name.
const ALL_DOWN = /^(?:the (?:\w+ ){0,2}?\w+|everyone|everybody|all of them|they all)\s+(?:(?:is|are)\s+(?:already\s+|all\s+|still\s+)?(?:seated|sitting|in session)|(?:all\s+)?sits?(?: down)?)\b/i;
const UP = new RegExp(String.raw`\b${RISE}\b`, 'i');
const chainedDown = (s, subj, others) => {
  const m = new RegExp(String.raw`\b${subj}\b(?!['’]s)([^.;]*?)(?:,|\band)\s+(?:then\s+)?(?:sits|kneels|lies|crouches|squats|sinks|collapses)\b`, 'i').exec(s);
  return !!m && !others.some((o) => new RegExp(String.raw`\b${o}\b`).test(m[1]));
};
const sentences = (t) => String(t || '').split(/(?<=[.!?])\s+/);

// Stable id of a premise gap: the Owner's decision list, contract open decisions (`premise`) and render
// blockers name it. Same scene, beat and person -> same id on every run.
export const premiseGapId = (g) => `SP-${g.scene}-B${g.beat}-${[].concat(g.who).map((w) => String(w).replace(/^CHAR-/, '')).join('+')}`;

const gapOf = (sc, b, who, s, rise, since, extra = {}) => ({ scene: sc.key, beat: b.n, who, text: s.trim(), needs: rise ? 'seated, kneeling or lying before it' : 'seated before it', kind: rise ? 'rise-without-down' : 'seated-action-without-seat', since, class: 'C', ...extra });

// names: [{id, names:[full, first], gender?: 'f' | 'm'}]
// Each gap: {scene, beat, who, text, needs, kind, since (the beat from which the person's posture is unknown or
// contradicted), class: 'C' (the Owner chooses how) | 'D' (the subject itself is not known: evidence first)}.
// Pronoun subjects (RC0, Owner 2026-11-30): "She stands." is read as the woman (or man) named in the last sentence
// that named one. One candidate: checked like a name. Several (that sentence named two women): a gap only when none
// of them is down, and then the subject is unknown (class D), never guessed. No candidate: nothing is said.
export function premiseGaps(script, names) {
  const gaps = [];
  const scenes = script.scenes || [];
  const gender = new Map(names.map((n) => [n.id, n.gender || null]));
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // posture[who] = 'down' | 'up' | undefined (unknown), carried across a CONTINUOUS heading only
  let carry = {}; let carrySince = {};
  for (const sc of scenes) {
    const continuous = /CONTINUOUS/i.test(sc.heading || '');
    const posture = continuous ? { ...carry } : {};
    const since = continuous ? { ...carrySince } : {};
    const first = sc.beats?.[0]?.n ?? 1;
    const set = (id, v, beat) => { posture[id] = v; since[id] = beat; };
    const recent = { f: [], m: [] }; // ids of each gender named in the last sentence that named one
    for (const b of sc.beats || []) {
      const texts = b.kind === 'line' ? [b.parenthetical ? `${b.speakerLabel ? '' : ''}${b.parenthetical}` : ''] : sentences(b.text);
      // The subject of the last sentence of this action beat that began with one person's name: a following
      // sentence with no subject ("Maya goes to the chest. Kneels. Unties the ribbon.") continues it
      // (2026-12-02, the-empty-chair EP16-S4 beat 3).
      let beatSubj = null;
      for (const s of texts) {
        if (b.kind !== 'line' && beatSubj) {
          const t = s.trim();
          const leadName = names.some((n) => n.names.filter(Boolean).some((x) => new RegExp(String.raw`^${esc(x)}\b`).test(t)));
          if (!leadName && !/^(?:then\s+|finally\s+|slowly\s+)?(?:she|he|they|it|the|a|an|his|her|their)\b/i.test(t) && /^[A-Z][a-z]+s\b/.test(t)) {
            if (new RegExp(String.raw`^(?:slowly\s+|finally\s+)?${RISE}`, 'i').test(t)) { if (posture[beatSubj] !== 'down') gaps.push(gapOf(sc, b, beatSubj, s, true, since[beatSubj] ?? first, { via: 'subject of the sentence before' })); set(beatSubj, 'up', b.n); continue; }
            if (new RegExp(`^${DOWN.source}`, 'i').test(t)) { set(beatSubj, 'down', b.n); continue; }
          }
        }
        const meal = b.kind !== 'line' ? MEAL_AT_TABLE.exec(s) : null;
        if (meal) {
          const g = { women: 'f', sisters: 'f', men: 'm', brothers: 'm' }[meal[1].toLowerCase()];
          for (const n of names) if (posture[n.id] === undefined && (!g || gender.get(n.id) === g)) set(n.id, 'down', b.n);
        }
        // "they follow her, and they sit down in front": a company sits; nobody in it is named, so everyone whose posture the
        // scene has not said yet may be one of them (the-dinner-they-never-ate EP12-S1, 2026-12-25).
        if (b.kind !== 'line' && /\bthey(?:['’]ve| have)?(?:\s+(?:all|both))?\s+(?:sit|sat)\b/i.test(s)) for (const n of names) if (posture[n.id] === undefined) set(n.id, 'down', b.n);
        if (b.kind !== 'line' && ALL_DOWN.test(s.trim()) && !names.some((n) => n.names.filter(Boolean).some((x) => new RegExp(String.raw`^(?:the\s+)?${esc(x)}\b`, 'i').test(s.trim())))) for (const n of names) if (posture[n.id] === undefined) set(n.id, 'down', b.n);
        const namedHere = [];
        for (const n of names) {
          const alts = n.names.filter(Boolean).map(esc);
          if (!alts.length) continue;
          // A line's parenthetical is about its speaker: "(she rises)", "(sitting)".
          const isSpeaker = b.kind === 'line' && b.speaker === n.id;
          const named = new RegExp(String.raw`\b(?:${alts.join('|')})\b`).test(s);
          if (named || isSpeaker) namedHere.push(n.id);
          if (!named && !isSpeaker) continue;
          const subj = isSpeaker ? String.raw`(?:she|he|they)` : `(?:${alts.join('|')})`;
          const rise = new RegExp(String.raw`\b${subj}\s+(?:slowly\s+|finally\s+)?${RISE}\b`, 'i').test(s);
          const seatedOnly = new RegExp(String.raw`\b${subj}\s+${SEATED_ONLY}\b`, 'i').test(s);
          if ((rise || seatedOnly) && posture[n.id] !== 'down' && !alreadyUp(posture[n.id], s)) gaps.push(gapOf(sc, b, n.id, s, rise, since[n.id] ?? first));
          if (rise) set(n.id, 'up', b.n);
          // The person must be the subject: "Celeste sits in Adrian's chair" does not seat Adrian.
          else if (new RegExp(`${subj}(?!['’]s)[^.;]{0,60}?${DOWN.source}`, 'i').test(s)) set(n.id, 'down', b.n);
          // A later verb of the same subject, however long the sentence ("Maya comes in, crosses the hall and sits down"):
          // it follows "and" or a comma, and no other person is named in between.
          else if (chainedDown(s, subj, names.filter((o) => o.id !== n.id).flatMap((o) => o.names.filter(Boolean).map(esc)))) set(n.id, 'down', b.n);
          else if (new RegExp(`${subj}(?!['’]s)[^.;]{0,60}?${UP.source}`, 'i').test(s)) set(n.id, 'up', b.n);
        }
        // A sentence-initial pronoun in an action beat ("She stands.", "Then he sits back.").
        const pm = b.kind !== 'line' ? /^(?:then\s+|finally\s+|slowly\s+)?(she|he)\b/i.exec(s.trim()) : null;
        if (pm) {
          const g = pm[1].toLowerCase() === 'she' ? 'f' : 'm';
          // A person named in the same sentence is not its pronoun subject ("She stands, staring at Amelia").
          const cands = recent[g].filter((id) => !namedHere.includes(id));
          const rest = s.trim().slice(pm[0].length);
          const rise = new RegExp(String.raw`^\s+(?:slowly\s+|finally\s+)?${RISE}\b`, 'i').test(rest);
          const seatedOnly = new RegExp(String.raw`^\s+${SEATED_ONLY}\b`, 'i').test(rest);
          if (cands.length === 1) {
            const id = cands[0];
            if ((rise || seatedOnly) && posture[id] !== 'down' && !alreadyUp(posture[id], s)) gaps.push(gapOf(sc, b, id, s, rise, since[id] ?? first, { via: `pronoun "${pm[1]}" = ${id}, the only ${g === 'f' ? 'woman' : 'man'} named just before` }));
            if (rise) set(id, 'up', b.n);
            else if (new RegExp(`^[^.;]{0,60}?${DOWN.source}`, 'i').test(rest)) set(id, 'down', b.n);
            else if (new RegExp(`^[^.;]{0,60}?${UP.source}`, 'i').test(rest)) set(id, 'up', b.n);
          } else if (cands.length > 1 && (rise || seatedOnly)) {
            const downOnes = cands.filter((id) => posture[id] === 'down');
            if (!downOnes.length) gaps.push({ ...gapOf(sc, b, cands, s, rise, Math.min(...cands.map((id) => since[id] ?? first))), kind: 'subject-unresolved', class: 'D', needs: `a known subject (${cands.join(' or ')}) ${rise ? 'seated, kneeling or lying' : 'seated'} before it`, via: `pronoun "${pm[1]}" could be ${cands.join(' or ')}` });
            else if (downOnes.length === 1 && rise) set(downOnes[0], 'up', b.n);
          }
        }
        for (const g of ['f', 'm']) { const ids = namedHere.filter((id) => gender.get(id) === g); if (ids.length) recent[g] = ids; }
        if (b.kind !== 'line') {
          const lead = names.filter((n) => n.names.filter(Boolean).some((x) => new RegExp(String.raw`^${esc(x)}\b(?!['’]s)`).test(s.trim())));
          beatSubj = lead.length === 1 && namedHere.length === 1 ? lead[0].id : null;
        }
      }
    }
    carry = posture; carrySince = since;
  }
  return gaps.map((g) => ({ ...g, id: premiseGapId(g) }));
}

// Gender from the spec's subject ("one adult woman, age 29"; required by RF4): only to read "she" / "he".
const genderOf = (subject) => (/\b(woman|girl|lady)\b/i.test(subject || '') ? 'f' : /\b(man|boy)\b/i.test(subject || '') ? 'm' : null);
// One person at another age or in another form is a second id whose name carries a qualifier in brackets
// ("Brittany (younger)"): the bare first name in the script is the unqualified person's, never the variant's.
export function namesFromSpec(spec) {
  const out = (spec?.characters || []).map((c) => { const full = c.name || ''; const parts = full.replace(/^(Det\.|Dr\.|Mr\.|Mrs\.|Ms\.|[Tt]he|[Aa]n?)\s+/, '').split(/\s+/); return { id: c.id, names: [full, parts[0]].filter((x, i, a) => x && a.indexOf(x) === i && x.length > 2), gender: genderOf(c.subject), variant: /\(.+\)/.test(full) }; });
  for (const n of out) if (n.variant) n.names = n.names.filter((x) => x.includes('(') || !out.some((m) => m !== n && !m.variant && m.names.includes(x)));
  return out.map(({ variant, ...n }) => n);
}

export function validateErrata(doc) {
  const E = [];
  if (!doc || doc.schema !== 'script-errata/1' || !Array.isArray(doc.entries)) return ['script errata: schema "script-errata/1" with entries[]'];
  const ids = new Set(); const seen = new Map();
  doc.entries.forEach((e, i) => {
    const w = `entries[${i}]`;
    for (const k of ['id', 'source', 'scene', 'beat', 'from', 'to', 'reason', 'affects', 'decided_by', 'decision', 'writer_status']) if (e?.[k] === undefined || e[k] === '') E.push(`${w}: ${k} is required`);
    if (e?.source && (typeof e.source.file !== 'string' || !/^[0-9a-f]{64}$/.test(e.source.sha256 || ''))) E.push(`${w}: source {file, sha256} names the Writer file it corrects`);
    if (e?.affects && !(Array.isArray(e.affects.scenes) && e.affects.scenes.length && Array.isArray(e.affects.clips))) E.push(`${w}: affects {scenes, segments?, clips, rendered?}: what the correction changes`);
    if (ids.has(e?.id)) E.push(`${w}: id ${e.id} is used twice`); ids.add(e?.id);
    // One correction of one text: the same words of the same beat corrected twice would apply twice (or never).
    const key = `${e?.scene}|${e?.beat}|${e?.from}`; if (seen.has(key)) E.push(`${w}: ${e.scene} beat ${e.beat} "${e.from}" is corrected by ${seen.get(key)} already`); else seen.set(key, e?.id);
    if (e?.decided_by !== 'owner') E.push(`${w}: decided_by must be "owner" (only the Owner corrects the Writer's text)`);
    if (!['pending', 'confirmed', 'rejected'].includes(e?.writer_status)) E.push(`${w}: writer_status pending | confirmed | rejected`);
  });
  return E;
}

// Returns {script, applied, errors}. The script object is copied; beats get `errata` [{id, from}] on the beats they change.
export function applyErrata(script, doc) {
  const errors = validateErrata(doc);
  if (errors.length) return { script, applied: [], errors };
  const out = JSON.parse(JSON.stringify(script)); const applied = [];
  for (const e of doc.entries) {
    if (e.writer_status === 'rejected') continue;
    const sc = out.scenes.find((s) => s.key === e.scene); const b = sc?.beats.find((x) => x.n === e.beat);
    if (!b) { errors.push(`${e.id}: ${e.scene} beat ${e.beat} does not exist`); continue; }
    if (e.source.sha256 !== script.source?.sha256) { errors.push(`${e.id}: written for ${e.source.file} sha256 ${e.source.sha256.slice(0, 12)}…, but the Writer file now is ${String(script.source?.sha256).slice(0, 12)}…: re-review the entry with the Owner`); continue; }
    if (!norm(b.text).includes(norm(e.from))) { errors.push(`${e.id}: "${e.from}" is not in ${e.scene} beat ${e.beat} ("${b.text}")`); continue; }
    b.text = b.text.replace(e.from, e.to);
    b.errata = [...(b.errata || []), { id: e.id, from: e.from }];
    applied.push({ id: e.id, scene: e.scene, beat: e.beat, from: e.from, to: e.to, writer_status: e.writer_status });
  }
  out.errata = { applied, sha256: sha256(JSON.stringify(doc)) };
  return { script: out, applied, errors };
}

export function premiseReport(gaps, applied) {
  const L = ['# Script premise check (code)', '', 'A change the script writes must start from a state the script has written. Each gap is the Writer\'s: close it with an Owner errata (film.json "script_errata") or an open decision; the Director never invents a move to fill it (CS10).', ''];
  L.push(`## Open gaps (${gaps.length})`);
  for (const g of gaps) L.push(`- ${g.scene} beat ${g.beat} ${g.who}: "${g.text}" needs ${g.needs}`);
  if (!gaps.length) L.push('- none');
  L.push('', `## Errata applied (${applied.length})`);
  for (const a of applied) L.push(`- ${a.id} ${a.scene} beat ${a.beat}: "${a.from}" -> "${a.to}" (Writer: ${a.writer_status})`);
  if (!applied.length) L.push('- none');
  return L.join('\n') + '\n';
}
