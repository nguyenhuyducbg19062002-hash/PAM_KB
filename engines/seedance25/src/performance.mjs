// C3 (Owner, 2026-12-01): Performance DNA, Scene Performance Map and per-shot acting / voice direction.
// Data only, written by the LLM inside passes it already makes (reference spec pass for the DNA, Rhythm Map for the
// map, Shot Plan for acting and voice): no new LLM call per scene or segment. This module validates the data, cuts
// the slice of a character that a brief needs, and gives the compiler its short acting / voice wording.
//
// Visual DNA stays in references/references.json (design, looks, colours, boards). Performance DNA is
// references/performance.json (schema performance-dna/1), one entry per character id of the spec.
// Opt-in: film.json "performance": "dna/1". Without it nothing here runs in the pipeline (perfcheck still reports).
import { norm, issue, sha256, callName } from './util.mjs';

// performance-dna/2 (C3 close, Owner 2026-12-01) is the schema for new films: two more fields (reaction when insulted,
// reaction in pain) and five basis kinds. performance-dna/1 (the-thiefs-daughter test data) still validates as written.
export const DNA_SCHEMA = 'performance-dna/2';
export const DNA_SCHEMAS = ['performance-dna/1', 'performance-dna/2'];
const FIELDS_V1 = ['core', 'public_mask', 'private_self', 'baseline', 'regulation', 'objective', 'fear', 'status', 'relationships', 'gestures', 'micro', 'voice', 'ladder', 'breaking_point', 'forbidden'];
export const DNA_FIELDS = [...FIELDS_V1.slice(0, 7), 'on_insult', 'on_pain', ...FIELDS_V1.slice(7)];
export const TIERS = ['principal', 'supporting', 'background'];
const tierFields = (tier, v2) => (tier === 'background' ? ['baseline', 'voice', 'forbidden'] : v2 ? DNA_FIELDS : FIELDS_V1);
const LADDER_MIN = { principal: 3, supporting: 2, background: 0 };
// VERIFIED = the Writer's words (verbatim quote; SOURCE is its performance-dna/1 name), INFERRED = a safe reading with
// its why, UNKNOWN = no data (no value), NOT_REQUIRED = the story does not need it (no value), NEEDS_USER_DECISION =
// could change canon: the Owner decides.
export const BASIS = ['VERIFIED', 'INFERRED', 'UNKNOWN', 'NOT_REQUIRED', 'NEEDS_USER_DECISION'];
const BASIS_V1 = ['SOURCE', 'VERIFIED', 'INFERRED', 'NEEDS_USER_DECISION'];
const QUOTED = ['SOURCE', 'VERIFIED'];
const NO_VALUE = ['UNKNOWN', 'NOT_REQUIRED'];
// Fields an actor cannot play without: never left UNKNOWN / NOT_REQUIRED for a principal or supporting role.
const PLAYABLE = ['core', 'baseline', 'voice'];
// A supporting role's private life, fear and motive are never invented to fill the schema (Owner 2026-12-01).
const NO_INVENTION = ['private_self', 'fear', 'objective'];
export const VOICE_KEYS = ['pitch', 'pace', 'volume', 'phrasing', 'emphasis'];
export const POWER = ['above', 'level', 'below'];
export const CONTEXT = ['public', 'private'];
export const MASKS = ['none', 'partial', 'hides'];
export const LEAK_CHANNELS = ['eyes', 'brow', 'mouth', 'jaw', 'breath', 'throat', 'hands', 'shoulders', 'posture', 'head', 'voice', 'feet'];
export const V_PACE = ['slow', 'measured', 'quick'];
export const V_VOLUME = ['whisper', 'low', 'normal', 'raised', 'shout'];
export const V_CONTROL = ['steady', 'held', 'cracking', 'released'];
export const V_BREATH = ['steady', 'uneven', 'held', 'catching'];
export const V_ENDING = ['level', 'softens', 'breaks', 'colder', 'rises', 'trails'];
export const V_SAYS = ['means', 'hides'];

// ---- vocabulary (general English, not film-specific) -------------------------------------------------------------
// A visible or audible channel: what a camera or a microphone can take. A direction with none of these is a label.
export const CHANNEL_RE = /\b(eyes?|eyelids?|gaze|glances?|grin(?:s|ning)?|eyebrows?|looks?|stares?|blinks?|brows?|forehead|jaw|mouth|lips?|teeth|chin|nostrils?|cheeks?|face|smile[sd]?|smiling|frown(?:s|ing)?|laugh(?:s|ing)?|tears?|breath(?:es|ing)?|breathe[sd]?|exhales?|inhales?|sighs?|swallows?|throat|voice|words?|pauses?|silen(?:t|ce)|whisper(?:s|ed)?|hands?|fingers?|fists?|knuckles?|thumbs?|palms?|grip(?:s|ping)?|wrists?|arms?|elbows?|shoulders?|neck|head|nods?|shakes?|tilts?|posture|spine|back|chest|weight|feet|foot|steps?|stance|stands?|still(?:ness)?|leans?|turns?|sits?|rises?|flinch(?:es)?|freezes?|stiffens?|straightens?|slumps?|shrugs?|touch(?:es)?|holds?|grips?|presses?|taps?|rubs?|folds?|clench(?:es)?|tightens?|loosens?|trembles?|shak(?:y|ing)|sets?|puts?|takes?|picks?|lifts?|lowers?|reaches?|walks?|crosses|opens?|closes?|tears?|drops?|pulls?|pushes?|catches|throws?|signs?|writes?|types?|points?|smirks?|laughs?|kneels?|lies|lying|sitting|standing|seated|quiet(?:ly)?|loud(?:ly)?|slow(?:ly)?|fast|clipped|flat|level|crisp|soft(?:ly)?|low)\b/i;
export const ABSTRACT_RE = /\b(angry|anger|angered|furious|fury|rage|enraged|livid|shocked|shock|stunned|sad|sadness|heartbroken|heartbreak|devastated|scared|afraid|frightened|terrified|fearful|happy|happiness|joyful|joyous|upset|emotional|nervous|anxious|anxiety|hurt|betrayed|horrified|overwhelmed|relieved|guilty|ashamed|jealous|confused|surprised|excited|hopeful|disappointed|bitter|resentful|humiliated|desperate|grieving|sorrowful|annoyed|irritated|frustrated|defeated|hopeless|uneasy|distraught|miserable|delighted|thrilled|elated|panicked|panicky)\b/i;
// Default reactions a model reaches for; allowed only when the person's own DNA lists them at that level.
export const CLICHE_RE = /\b(eyes (?:go |grow )?wide(?:n|ns|ning)?|wide-eyed|eyes widen|jaw (?:drops|falls|hangs)|mouth (?:falls|drops|hangs) open|gasps?|gasping|bursts? into tears|breaks? down (?:in tears|sobbing)|sobs?|sobbing|tears stream|screams?|screaming|shouts?|shouting|yells?|yelling|throws? (?:his|her|their) (?:hands|arms) (?:up|in the air)|clutch(?:es)? (?:his|her|their) chest|hand flies to (?:his|her|their) mouth|slams? (?:his|her|their) fist)\b/i;
const STOP = new Set('the a an and or but of to in on at by for with from into onto over under as is are was were be been his her their its this that these those then than so it he she they him them who what when where which while one not no just very only'.split(' '));
export const visible = (t) => CHANNEL_RE.test(String(t || ''));
export const labelOnly = (t) => ABSTRACT_RE.test(String(t || '')) && !CHANNEL_RE.test(String(t || ''));
const txt = (v) => (Array.isArray(v) ? v.map(txt).join(' ') : v && typeof v === 'object' ? Object.values(v).map(txt).join(' ') : String(v ?? ''));

// ---- Performance DNA ---------------------------------------------------------------------------------------------
export function loadDnaPath(film) { return film.performance_dna || 'references/performance.json'; }
export const perfOn = (film) => film?.performance === 'dna/1';

// sourceText: characters.md + script (the only places a SOURCE quote may come from); spec: references (ids).
export function validateDna(dna, { sourceText = '', charactersSha = null, spec = null } = {}) {
  const E = []; const W = [];
  const at = (w) => `references/performance.json${w ? ' ' + w : ''}`;
  if (!DNA_SCHEMAS.includes(dna?.schema)) E.push(issue('PD0', at('schema'), `schema must be "${DNA_SCHEMA}" (or "${DNA_SCHEMAS[0]}" for older files)`));
  const v2 = dna?.schema === DNA_SCHEMA; const kinds = v2 ? [...BASIS, 'SOURCE'] : BASIS_V1;
  if (charactersSha && dna?.source?.sha256 !== charactersSha) E.push(issue('PD8', at('source.sha256'), 'written from another characters file (sha256 differs): re-read the Writer file and review every entry'));
  const ids = new Set((spec?.characters || []).map((c) => c.id));
  const seen = new Set();
  const src = norm(sourceText).toLowerCase();
  for (const [i, c] of (dna?.characters || []).entries()) {
    const w = (f) => at(`characters[${i}]${f ? '.' + f : ''}`);
    if (!c?.id || (spec && !ids.has(c.id))) E.push(issue('PD0', w('id'), `${c?.id} is not a character id of references.json`));
    if (seen.has(c?.id)) E.push(issue('PD0', w('id'), `${c.id} twice`)); seen.add(c?.id);
    if (!TIERS.includes(c?.tier)) { E.push(issue('PD1', w('tier'), `tier must be ${TIERS.join('|')}`)); continue; }
    const need = tierFields(c.tier, v2);
    for (const f of need) {
      const v = c[f];
      const empty = v === undefined || v === null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
      const b = c.basis?.[f];
      if (!b || !kinds.includes(b.kind)) { E.push(issue('PD2', w(`basis.${f}`), `basis.${f}: {kind: ${(v2 ? BASIS : BASIS_V1).join('|')}, ...}`)); if (empty) E.push(issue('PD1', w(f), `${f} is required for a ${c.tier} character`)); continue; }
      if (NO_VALUE.includes(b.kind)) {
        if (!empty) E.push(issue('PD2', w(f), `${f} is ${b.kind}: it has no value (write the value with VERIFIED or INFERRED instead)`));
        if (PLAYABLE.includes(f)) E.push(issue('PD9', w(`basis.${f}`), `${f} cannot be ${b.kind} for a ${c.tier} role: an actor cannot play without it (VERIFIED or INFERRED)`));
        continue;
      }
      if (empty) E.push(issue('PD1', w(f), `${f} is required for a ${c.tier} character (write it, or mark it ${v2 ? 'UNKNOWN, NOT_REQUIRED or ' : ''}NEEDS_USER_DECISION in basis)`));
      if (v2 && c.tier === 'supporting' && NO_INVENTION.includes(f) && b.kind === 'INFERRED') E.push(issue('PD10', w(`basis.${f}`), `${f} of a supporting role is never inferred to fill the schema: VERIFIED from the Writer, or UNKNOWN / NOT_REQUIRED / NEEDS_USER_DECISION`));
      if (QUOTED.includes(b.kind)) {
        const qs = [].concat(b.quote || []);
        if (!qs.length) E.push(issue('PD2', w(`basis.${f}`), `a ${b.kind} field quotes the Writer (quote)`));
        for (const q of qs) if (!src.includes(norm(q).toLowerCase())) E.push(issue('PD2', w(`basis.${f}`), `quote is not verbatim in characters.md or the script: "${String(q).slice(0, 60)}"`));
      }
      if (b.kind === 'INFERRED' && !String(b.why || '').trim()) E.push(issue('PD2', w(`basis.${f}`), 'an INFERRED field says what it is inferred from (why)'));
      if (b.kind === 'NEEDS_USER_DECISION' && !String(b.question || '').trim()) E.push(issue('PD2', w(`basis.${f}`), 'a NEEDS_USER_DECISION field asks one question (question)'));
    }
    // Shapes.
    const animal = !!(spec?.characters || []).find((x) => x.id === c.id)?.species; // an animal lead has no anger/fear ladder of words
    if (v2 && c.tier === 'principal' && !animal && c.ladder && !NO_VALUE.includes(c.basis?.ladder?.kind) && !Object.keys(c.ladder).some((k) => /anger|rage|fear|panic/i.test(k))) E.push(issue('PD3', w('ladder'), 'a principal has an escalation ladder for anger or fear (a family named anger or fear)'));
    if (need.includes('status') && c.status && !POWER.every((k) => String(c.status[k] || '').trim())) E.push(issue('PD1', w('status'), `status: {${POWER.join(', ')}}: behaviour when above, level, below`));
    if (need.includes('voice') && c.voice && !VOICE_KEYS.every((k) => String(c.voice[k] || '').trim())) E.push(issue('PD1', w('voice'), `voice: {${VOICE_KEYS.join(', ')}}`));
    for (const [j, r] of (c.relationships || []).entries()) {
      if (!r?.with || (spec && !ids.has(r.with))) E.push(issue('PD6', w(`relationships[${j}].with`), `${r?.with}: a character id`));
      if (!String(r?.behaviour || '').trim()) E.push(issue('PD6', w(`relationships[${j}]`), 'behaviour: how this person acts with that one'));
    }
    for (const k of ['gestures', 'micro']) for (const [j, g] of (c[k] || []).entries()) if (!visible(g)) E.push(issue('PD4', w(`${k}[${j}]`), `"${g}" names no visible or audible channel (eyes, mouth, breath, hands, posture, voice ...)`));
    if (c.ladder !== undefined) {
      if (typeof c.ladder !== 'object' || Array.isArray(c.ladder)) E.push(issue('PD3', w('ladder'), 'ladder: {family: [{level, signs, voice}]}'));
      else {
        const fams = Object.entries(c.ladder);
        if (need.includes('ladder') && !fams.some(([, L]) => Array.isArray(L) && L.length >= LADDER_MIN[c.tier])) E.push(issue('PD3', w('ladder'), `at least one family with ${LADDER_MIN[c.tier]} levels`));
        for (const [fam, L] of fams) (Array.isArray(L) ? L : []).forEach((x, j) => {
          if (x?.level !== j + 1) E.push(issue('PD3', w(`ladder.${fam}[${j}]`), `levels run 1, 2, 3 ... (found ${x?.level})`));
          if (!visible(x?.signs)) E.push(issue('PD3', w(`ladder.${fam}[${j}].signs`), 'signs: what a camera sees at this level (eyes, jaw, breath, hands, posture ...)'));
          if (labelOnly(x?.signs)) E.push(issue('PD7', w(`ladder.${fam}[${j}].signs`), 'an emotion name is not a sign'));
          if (!String(x?.voice || '').trim()) E.push(issue('PD3', w(`ladder.${fam}[${j}].voice`), 'voice at this level'));
        });
      }
    }
    for (const [j, f] of (c.forbidden || []).entries()) {
      if (!String(f?.text || '').trim() || !Array.isArray(f?.match) || !f.match.length || f.match.some((m) => typeof m !== 'string' || !m.trim())) E.push(issue('PD5', w(`forbidden[${j}]`), 'forbidden: {text, match: [words or phrases the QC looks for]}'));
    }
    if (labelOnly(c.baseline)) E.push(issue('PD7', w('baseline'), 'baseline: the body and face at rest, not an emotion name'));
  }
  if (spec) for (const s of spec.characters || []) if (!seen.has(s.id)) W.push(issue('PD1', at('characters'), `${s.id} has no Performance DNA (its acting is left to the model)`));
  // Gate 1: the Owner's review of each entry (owner_review). Only the Owner's own words approve; an edit voids it.
  for (const [j, r] of (dna?.owner_review || []).entries()) {
    const c = dnaOf(dna, r?.who); const rw = (f) => at(`owner_review[${j}]${f ? '.' + f : ''}`);
    if (!c) { E.push(issue('PD11', rw('who'), `${r?.who}: a character of this file`)); continue; }
    if (!['approved', 'changes_requested'].includes(r.status)) E.push(issue('PD11', rw('status'), 'status: approved|changes_requested'));
    if (!String(r.owner_quote || '').trim()) E.push(issue('PD11', rw('owner_quote'), "the Owner's own words (a recommendation is not an approval)"));
    if (!String(r.date || '').trim()) E.push(issue('PD11', rw('date'), "date of the Owner's answer"));
    if (r.digest !== dnaEntryDigest(c)) W.push(issue('PD12', rw('digest'), `${r.who} changed after the Owner's review (digest ${r.digest} -> ${dnaEntryDigest(c)}): the review no longer counts; ask again`));
  }
  return { errors: E, warnings: W };
}

export const dnaOf = (dna, who) => (dna?.characters || []).find((c) => c.id === who) || null;
// A field the Owner must still decide is never handed to a writer as if it were settled.
const field = (c, f) => (c?.basis?.[f]?.kind === 'NEEDS_USER_DECISION' ? `UNDECIDED (Owner): ${c.basis[f].question}` : NO_VALUE.includes(c?.basis?.[f]?.kind) ? null : c?.[f]);
// Gate 1 (Owner, C3 close): a principal is ready when the Owner approved this exact entry (digest) and no field of it
// waits for a decision; any other character only waits for its own NEEDS_USER_DECISION fields.
export const dnaEntryDigest = (c) => sha256(JSON.stringify(c)).slice(0, 16);
// I (2026-12-03, object_state films): Gate 1 waits for the Owner only on NEEDS_USER_DECISION fields (what could change
// who a person is); a principal's entry is otherwise the pipeline's, listed in work/PERFORMANCE-DNA.md for review.
export function dnaGate(dna, { os = false } = {}) {
  return (dna?.characters || []).map((c) => {
    const open = Object.entries(c.basis || {}).filter(([, b]) => b?.kind === 'NEEDS_USER_DECISION').map(([f]) => f);
    const rev = (dna.owner_review || []).find((r) => r.who === c.id);
    const approved = rev?.status === 'approved' && !!String(rev.owner_quote || '').trim() && rev.digest === dnaEntryDigest(c);
    const blocks = c.tier === 'principal' && !os ? !approved || open.length > 0 : open.length > 0;
    return { who: c.id, tier: c.tier, open, approved, review: rev?.status || null, stale: !!rev && rev.digest !== dnaEntryDigest(c), blocks };
  });
}
export const acts = (dna, who) => { const c = dnaOf(dna, who); return !!c && c.tier !== 'background'; };

// Every field and question the Owner must still settle, and every inference, for work/PERFORMANCE-DNA.md.
export function dnaReport(dna, spec, { os = false } = {}) {
  const name = (id) => (spec?.characters || []).find((c) => c.id === id)?.name || id;
  const L = ['# PERFORMANCE DNA (code report)', '', 'Visual DNA = references/references.json; Performance DNA = references/performance.json. VERIFIED (SOURCE in performance-dna/1) = the Writer\'s words (checked verbatim), INFERRED = a safe reading the operator made (with why), UNKNOWN = no data, NOT_REQUIRED = the story does not need it, NEEDS_USER_DECISION = could change canon: the Owner decides. A brief never hands an undecided field to a writer as settled.', ''];
  const rows = []; const asks = [];
  const gate = new Map(dnaGate(dna, { os }).map((g) => [g.who, g]));
  for (const c of dna?.characters || []) {
    const k = { VERIFIED: 0, INFERRED: 0, UNKNOWN: 0, NOT_REQUIRED: 0, NEEDS_USER_DECISION: 0 };
    for (const f of Object.keys(c.basis || {})) { const kind = c.basis[f]?.kind === 'SOURCE' ? 'VERIFIED' : c.basis[f]?.kind; k[kind] = (k[kind] || 0) + 1; }
    const g = gate.get(c.id);
    const g1 = c.tier !== 'principal' ? (g.open.length ? 'waits: open decisions' : 'not required') : g.approved && !g.open.length ? 'APPROVED' : g.stale ? 'review void (entry changed)' : g.review === 'changes_requested' ? 'changes requested' : 'WAITS FOR OWNER';
    rows.push(`| ${name(c.id)} (${c.id}) | ${c.tier} | ${k.VERIFIED} | ${k.INFERRED} | ${k.UNKNOWN} | ${k.NOT_REQUIRED} | ${k.NEEDS_USER_DECISION} | ${g1} | ${dnaEntryDigest(c)} |`);
    for (const [f, b] of Object.entries(c.basis || {})) if (b.kind === 'NEEDS_USER_DECISION') asks.push(`- **${name(c.id)} · ${f}**: ${b.question}${c[f] ? ` (provisional, not used: ${txt(c[f]).slice(0, 120)})` : ''}`);
  }
  L.push('| Character | Tier | VERIFIED | INFERRED | UNKNOWN | NOT_REQUIRED | NEEDS_USER_DECISION | Gate 1 | digest |', '|---|---|---|---|---|---|---|---|---|', ...rows, '',
    'Gate 1: each principal needs an Owner review of this exact entry in owner_review [{who, status: approved, owner_quote (the Owner\'s words), date, digest (column above)}], and no NEEDS_USER_DECISION field. Until then the segments where that person appears are not render-ready (PERF-DNA-<id>).', '',
    '## Owner decisions', '', ...(asks.length ? asks : ['- none']), '');
  const inf = (dna?.characters || []).flatMap((c) => Object.entries(c.basis || {}).filter(([, b]) => b.kind === 'INFERRED').map(([f, b]) => `- ${name(c.id)} · ${f}: ${b.why}`));
  L.push('## Inferred (safe readings, for review)', '', ...(inf.length ? inf : ['- none']), '');
  const unk = (dna?.characters || []).flatMap((c) => Object.entries(c.basis || {}).filter(([, b]) => NO_VALUE.includes(b.kind)).map(([f, b]) => `- ${name(c.id)} · ${f}: ${b.kind}${b.why ? ` (${b.why})` : ''}`));
  L.push('## Unknown / not required (left empty on purpose)', '', ...(unk.length ? unk : ['- none']), '');
  return L.join('\n');
}

// ---- brief slices ------------------------------------------------------------------------------------------------
// Only what the writer of THIS file needs about THIS person here: never the whole profile in a prompt.
const nameOf = (spec, id) => (spec?.characters || []).find((c) => c.id === id)?.name || id;
function ladderRows(c, fam, level = null) {
  const L = c.ladder?.[fam] || [];
  const rows = level == null ? L : L.filter((x) => Math.abs(x.level - level) <= 1);
  return rows.map((x) => `${x.level}: ${x.signs}; voice ${x.voice}`).join(' | ');
}
export function dnaSlice(dna, who, { spec = null, others = [], full = false, levels = null } = {}) {
  const c = dnaOf(dna, who); if (!c) return null;
  const rel = (c.relationships || []).filter((r) => !others.length || others.includes(r.with)).map((r) => `with ${nameOf(spec, r.with)}: ${r.behaviour}`);
  const fams = Object.keys(c.ladder || {});
  const L = [`- ${nameOf(spec, who)} (${who}, ${c.tier})`];
  const ln = (pairs) => { const t = pairs.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('; '); if (t) L.push(`  ${t}`); };
  if (full) { ln([['core', field(c, 'core')]]); ln([['public mask', field(c, 'public_mask')], ['private self', field(c, 'private_self')]]); ln([['objective', field(c, 'objective')], ['fear', field(c, 'fear')]]); }
  ln([['baseline', field(c, 'baseline')]]); ln([['regulation', field(c, 'regulation')]]);
  ln([['when insulted', field(c, 'on_insult')], ['in pain', field(c, 'on_pain')]]);
  if (c.status) L.push(`  status: above ${c.status.above}; level ${c.status.level}; below ${c.status.below}`);
  if (rel.length) L.push(`  ${rel.join('; ')}`);
  if (c.gestures?.length) L.push(`  gestures: ${c.gestures.join('; ')}`);
  if (c.micro?.length) L.push(`  micro-expressions: ${c.micro.join('; ')}`);
  if (c.voice) L.push(`  voice: ${VOICE_KEYS.map((k) => `${k} ${c.voice[k]}`).join('; ')}`);
  for (const f of fams) { const r = ladderRows(c, f, levels?.[f] ?? null); if (r) L.push(`  ladder ${f}: ${r}`); }
  if (field(c, 'breaking_point')) L.push(`  breaking point: ${field(c, 'breaking_point')}`);
  if (c.forbidden?.length) L.push(`  never: ${c.forbidden.map((f) => f.text).join('; ')}`);
  return L.join('\n');
}

// ---- Scene Performance Map (rhythm.json "performance") -----------------------------------------------------------
// One entry per acting character present: carry_in, relationship, power, context, objective, subtext, concealed, the
// shifts with their triggers, and the exit state handed to the next segment. Levels are steps of the person's own
// ladder (0 = baseline).
export function mapExit(entry) {
  const s = entry?.shifts?.length ? entry.shifts[entry.shifts.length - 1] : null;
  return s ? { family: s.family, level: s.to_level, state: s.to_state } : { family: entry?.carry_in?.family, level: entry?.carry_in?.level, state: entry?.carry_in?.state };
}
// prevExit: Map who -> {family, level, state, segment, continuous: bool} of the previous segment (same scene) or the
// last segment of the previous scene; continuous = the same moment (no time gap).
// H (2026-12-03, object-state films): who each person is in this scene (relationship, power, context, objective, subtext,
// concealed, leak) is written once, in the Scene Contract `performance`; a Rhythm Map keeps only what moves in its
// segment (carry_in, shifts, exit) and repeats a scene field only when it changes there. withScene() joins the two, so
// every reader sees one map per segment.
export const SCENE_FIELDS = ['relationship', 'power', 'context', 'objective', 'subtext', 'concealed', 'leak'];
export function withScene(rhythm, contract) {
  const sc = contract?.performance;
  if (!Array.isArray(sc) || !Array.isArray(rhythm?.performance)) return rhythm;
  return { ...rhythm, performance: rhythm.performance.map((m) => { const c = sc.find((x) => x.who === m.who); if (!c) return m; const o = { ...m }; for (const f of SCENE_FIELDS) if (o[f] === undefined && c[f] !== undefined) o[f] = c[f]; return o; }) };
}
function sceneFieldIssues(m, w, E) {
  if (!POWER.includes(m.power)) E.push(issue('PM2', w('power'), `power: ${POWER.join('|')}`));
  if (!CONTEXT.includes(m.context)) E.push(issue('PM2', w('context'), `context: ${CONTEXT.join('|')}`));
  for (const f of ['objective', 'subtext', 'concealed']) if (!String(m[f] || '').trim()) E.push(issue('PM2', w(f), `${f} is required ("none" is a value)`));
  if (!visible(m.leak)) E.push(issue('PM2', w('leak'), 'leak: how the feeling shows through what this person hides, in visible or audible signs (eyes, breath, hands, voice ...)'));
  if (!Array.isArray(m.relationship)) E.push(issue('PM2', w('relationship'), 'relationship: [{with, state}] for the people this person deals with here'));
}
// The contract's scene part: one entry per acting character of the scene.
export function validateScenePerf(contract, { dna, key }) {
  const E = []; const sc = contract?.performance;
  if (sc === undefined) return { errors: E };
  const at = (f) => `contracts/${key}.json performance${f ? ' ' + f : ''}`;
  if (!Array.isArray(sc)) { E.push(issue('PM1', at(''), 'performance: [{who, relationship, power, context, objective, subtext, concealed, leak}]')); return { errors: E }; }
  const cast = new Set((contract.characters || []).map((c) => c.id));
  sc.forEach((m, i) => {
    const w = (f) => at(`[${i}]${f ? '.' + f : ''}`);
    if (!cast.has(m?.who) || !acts(dna, m?.who)) { E.push(issue('PM1', w('who'), `${m?.who} is not an acting character of this contract`)); return; }
    for (const f of Object.keys(m)) if (f !== 'who' && !SCENE_FIELDS.includes(f)) E.push(issue('PM2', w(f), `"${f}" belongs in the segment's Rhythm Map (scene fields: ${SCENE_FIELDS.join(', ')})`));
    sceneFieldIssues(m, w, E);
  });
  return { errors: E };
}
export function validateMap(rhythm, { seg, scene, script, dna, present = [], prevExit = new Map(), sceneOrder = [], sceneMap = null }) {
  const E = [];
  const at = (w) => `segments/${seg.segment}/rhythm.json performance${w ? ' ' + w : ''}`;
  const map = rhythm?.performance;
  const actors = present.filter((w) => acts(dna, w));
  if (!actors.length) return { errors: E };
  if (!Array.isArray(map)) { E.push(issue('PM1', at(''), `the Scene Performance Map is required: one entry per acting character present (${actors.join(', ')})`)); return { errors: E }; }
  const [from, to] = seg.beats;
  const beatText = (sc, n) => { const b = sc?.beats?.find((x) => x.n === n); return b ? norm([b.parenthetical, b.text].filter(Boolean).join(' ')) : ''; };
  const upTo = (n) => norm((scene?.beats || []).filter((b) => b.n <= n).map((b) => [b.parenthetical, b.text].filter(Boolean).join(' ')).join(' '));
  for (const w of actors) if (!map.some((m) => m.who === w)) E.push(issue('PM1', at(''), `${w} is present and acts: give an entry`));
  map.forEach((m, i) => {
    const w = (f) => at(`[${i}]${f ? '.' + f : ''}`);
    const c = dnaOf(dna, m.who);
    if (!actors.includes(m.who)) { E.push(issue('PM1', w('who'), `${m.who} is not an acting character present in ${seg.segment}`)); return; }
    // A scene field the contract gives was checked there; one the segment changes is checked here.
    if (!(Array.isArray(sceneMap) && sceneMap.some((x) => x.who === m.who))) sceneFieldIssues(m, w, E);
    const fams = new Set([...Object.keys(c?.ladder || {}), 'calm']);
    const lv = (fam, n, f) => { const max = (c?.ladder?.[fam] || []).length; if (!fams.has(fam)) E.push(issue('PM2', w(f), `family "${fam}" is not in ${m.who}'s ladder (${[...fams].join(', ')})`)); else if (!(Number.isInteger(n) && n >= 0 && n <= max)) E.push(issue('PM2', w(f), `level ${n} outside 0-${max} of ${fam}`)); };
    const ci = m.carry_in || {};
    if (!String(ci.state || '').trim()) E.push(issue('PM2', w('carry_in.state'), 'carry_in.state: how this person comes in (a visible state)'));
    lv(ci.family, ci.level, 'carry_in');
    const pe = prevExit.get(m.who);
    if (pe && pe.continuous && (pe.family !== ci.family || pe.level !== ci.level)) E.push(issue('PM5', w('carry_in'), `EMOTIONAL_JUMP: ${m.who} leaves ${pe.segment} at ${pe.family} ${pe.level} ("${pe.state}") and enters here at ${ci.family} ${ci.level}, in the same moment: carry the state in, then change it with a trigger`));
    if (pe && !pe.continuous && (pe.family !== ci.family || pe.level !== ci.level) && !String(ci.from || '').trim()) E.push(issue('PM5', w('carry_in.from'), `${m.who} left ${pe.segment} at ${pe.family} ${pe.level}; time passes, so a different start state needs carry_in.from (what changed in between, from the script)`));
    let cur = { family: ci.family, level: ci.level };
    (m.shifts || []).forEach((s, j) => {
      const sw = (f) => w(`shifts[${j}]${f ? '.' + f : ''}`);
      if (!(s.beat >= from && s.beat <= to)) E.push(issue('PM3', sw('beat'), `beat ${s.beat} is outside ${from}-${to}`));
      const t = s.trigger || {};
      if (t.memory) {
        const sc = script?.scenes?.find((x) => x.key === t.memory.scene);
        const k = sceneOrder.indexOf(t.memory.scene); const here = sceneOrder.indexOf(scene?.key);
        if (!sc || !(k >= 0 && k < here) || !norm(sc.beats.map((b) => [b.parenthetical, b.text].filter(Boolean).join(' ')).join(' ')).includes(norm(t.memory.quote))) E.push(issue('PM3', sw('trigger.memory'), `MISSING_TRIGGER: a memory quotes an EARLIER scene verbatim ({scene, quote})`));
      } else if (!t.quote || !Number.isInteger(t.beat) || t.beat > s.beat || !beatText(scene, t.beat).includes(norm(t.quote)) || !upTo(s.beat).includes(norm(t.quote))) E.push(issue('PM3', sw('trigger'), `MISSING_TRIGGER: {beat, quote}: the verbatim words of this scene, at or before beat ${s.beat}, that cause the change (or {memory: {scene, quote}})`));
      lv(s.family, s.to_level, `shifts[${j}].to_level`);
      if (!String(s.to_state || '').trim()) E.push(issue('PM2', sw('to_state'), 'to_state: the visible state after the change'));
      const fromLevel = s.family === cur.family ? cur.level : 0;
      if (s.from_level !== undefined && s.from_level !== fromLevel) E.push(issue('PM4', sw('from_level'), `from_level ${s.from_level}, but the person is at ${cur.family} ${cur.level} here`));
      if (Math.abs((s.to_level ?? 0) - fromLevel) > 2 && !(s.breaking && c?.breaking_point)) E.push(issue('PM4', sw('to_level'), `EMOTIONAL_JUMP: ${s.family} ${fromLevel} -> ${s.to_level} in one step; climb through the ladder with triggers, or set breaking: true where the trigger meets ${m.who}'s breaking point`));
      cur = { family: s.family, level: s.to_level };
    });
    const ex = m.exit || {};
    const me = mapExit(m);
    if (ex.family !== me.family || ex.level !== me.level) E.push(issue('PM6', w('exit'), `exit must be the state after the last shift (${me.family} ${me.level})`));
    if (!String(ex.state || '').trim()) E.push(issue('PM6', w('exit.state'), 'exit.state: the visible state handed to the next segment'));
  });
  return { errors: E };
}

// ---- Story Clarity Map (rhythm.json "clarity", C3 close, Owner 2026-12-01) ------------------------------------------
// One entry per turn of the segment (segment.json turns = its important events): what the audience must SEE, in
// order, for cause -> effect to read: prep (how they know the cause) -> action -> result -> reaction. Steps need not be
// separate shots, but each is seen and none plays at the same moment as the one before. Every step has a source: the
// script's words, a fixed note or display of the contract, an Owner-chosen decision; "director" only for a prep framing
// or a reaction (an action or result the script does not write is an Owner decision, never a director choice).
export const CLARITY_ROLES = ['prep', 'action', 'result', 'reaction'];
export const EVIDENCE_SIZES = ['close', 'insert', 'display', 'medium', 'wide'];
export function validateClarity(rhythm, { seg, scene, contract }) {
  const E = [];
  const at = (w) => `segments/${seg.segment}/rhythm.json clarity${w ? ' ' + w : ''}`;
  const turns = [...new Set((seg.turns || []).map((x) => x.beat))];
  if (!turns.length) return { errors: E };
  const cl = rhythm?.clarity;
  if (!Array.isArray(cl)) { E.push(issue('CL1', at(''), `the Story Clarity Map is required: one entry per turn of ${seg.segment} (beats ${turns.join(', ')})`)); return { errors: E }; }
  for (const b of turns) if (!cl.some((e) => e.turn === b)) E.push(issue('CL1', at(''), `turn at beat ${b} has no entry`));
  const beatText = (n) => { const b = scene?.beats?.find((x) => x.n === n); return b ? norm([b.parenthetical, b.text].filter(Boolean).join(' ')).toLowerCase() : ''; };
  const fixedTexts = (Array.isArray(contract?.fixed) ? contract.fixed : []).map((x) => norm(typeof x === 'string' ? x : x?.text || '').toLowerCase());
  cl.forEach((e, i) => {
    const w = (f) => at(`[${i}]${f ? '.' + f : ''}`);
    if (!turns.includes(e.turn)) E.push(issue('CL1', w('turn'), `${e.turn} is not a turn beat of ${seg.segment} (${turns.join(', ')})`));
    if (!String(e.event || '').trim()) E.push(issue('CL2', w('event'), 'event: the event in a few words'));
    const steps = Array.isArray(e.steps) ? e.steps : [];
    const roles = steps.map((s) => s?.role);
    for (const r of ['action', 'result']) if (!roles.includes(r)) E.push(issue('CL2', w('steps'), `a ${r} step is required`));
    if (!roles.includes('reaction') && !String(e.no_reaction || '').trim()) E.push(issue('CL2', w('steps'), 'a reaction step (who confirms what it means), or no_reaction: why'));
    const idx = roles.map((r) => CLARITY_ROLES.indexOf(r));
    if (idx.some((x) => x < 0) || idx.some((x, j) => j && x < idx[j - 1])) E.push(issue('CL3', w('steps'), `roles in time order: ${CLARITY_ROLES.join(' -> ')} (a role may repeat: a bid, then the final call)`));
    steps.forEach((s, j) => {
      const sw = (f) => w(`steps[${j}]${f ? '.' + f : ''}`);
      const n = String(s?.see || '').trim().split(/\s+/).filter(Boolean).length;
      if (!n || n > 6) E.push(issue('CL2', sw('see'), 'see: 1-6 words a frame must show (distinct words: the QC finds them in the prompt)'));
      if (s?.beat !== undefined && !(Number.isInteger(s.beat) && s.beat <= seg.beats[1])) E.push(issue('CL2', sw('beat'), `beat ${s.beat}: a beat of this scene up to ${seg.beats[1]}`));
      if (s?.role === 'reaction' && !(contract?.characters || []).some((c) => c.id === s.who)) E.push(issue('CL2', sw('who'), `who reacts: a character of the contract (${s?.who})`));
      const src = s?.source || {};
      if (src.quote) { const upTo = (scene?.beats || []).filter((b) => b.n <= (s.beat ?? seg.beats[1])).map((b) => beatText(b.n)).join(' '); if (!upTo.includes(norm(src.quote).toLowerCase())) E.push(issue('CL4', sw('source.quote'), `not verbatim in the script at or before beat ${s.beat ?? seg.beats[1]}: "${String(src.quote).slice(0, 60)}"`)); }
      else if (src.fixed) { if (!fixedTexts.includes(norm(src.fixed).toLowerCase())) E.push(issue('CL4', sw('source.fixed'), 'the text of a fixed note of the contract, verbatim')); }
      else if (src.display) { if (!(contract?.displays || []).some((d) => d.id === src.display)) E.push(issue('CL4', sw('source.display'), `${src.display}: a display id of the contract`)); }
      else if (src.decision) { const d = (contract?.open_decisions || []).find((x) => x.id === src.decision); if (!d || d.status !== 'chosen') E.push(issue('CL4', sw('source.decision'), `${src.decision}: an open decision of the contract the Owner has chosen`)); }
      else if (src.director === true) { if (!['prep', 'reaction'].includes(s?.role)) E.push(issue('CL4', sw('source'), `a ${s?.role} the script does not write is an Owner decision (source.decision), never a director choice`)); }
      else E.push(issue('CL4', sw('source'), 'source: {quote} | {fixed} | {display} | {decision} | {director: true} (prep or reaction only)'));
    });
    if (e.evidence !== undefined && (!String(e.evidence?.see || '').trim() || !EVIDENCE_SIZES.includes(e.evidence?.size))) E.push(issue('CL2', w('evidence'), `evidence: {see, size ${EVIDENCE_SIZES.join('|')}} (the proof the audience must read, and the frame that can read it)`));
  });
  return { errors: E };
}
export function claritySection({ seg, contract }) {
  const turns = seg.turns || [];
  if (!turns.length) return '';
  return `
## Story Clarity Map (C3; written in this file as \`clarity\`)
The important events of this segment (its turns):
${turns.map((x) => `- beat ${x.beat} (${x.type}): ${x.what}`).join('\n')}
For each, write \`clarity\`: [{turn (its beat), event (a few words), steps: [{role prep|action|result|reaction, see (1-6 distinct words a frame must show: "door swings open", "letter in her hand"), beat, who? (reaction: the person), source {quote (verbatim script words)} | {fixed (a fixed note's text)} | {display (id)} | {decision (an Owner-chosen decision id)} | {director: true} (prep or reaction only)}], no_reaction? (why), evidence? {see, size close|insert|display|medium|wide}}].
- Order: prep (how the audience knows the cause) -> action -> result -> reaction; a role may repeat (two actions in a row). Steps may share a shot, never the same moment: the cause is seen before its effect.
- If the script skips a link the audience needs (who bid, what was sold, how it got there), do not invent it: it is an open decision for the Owner (class C) in the contract; until chosen, the step is left out and the QC reports it.
- evidence: the object, face or display the event turns on, in a frame large enough to read it.
`;
}

// ---- Shot acting and voice (shots.json) ---------------------------------------------------------------------------
// acting [{who, perceives, instinct, mask, leak:[{channel, sign}], then, end, hold_s?}] per acting person in frame;
// dialogue[].voice {pace, volume, control, breath, ending, stress:[], pause_before?, says, subtext?}.
// A2/A4 (os films, 2026-12-03): acting is required only where the Performance Map changes that person at this shot's
// beats (elsewhere it is optional: the action and the line carry the shot); an acting sign never changes a contract prop.
const PROP_VERBS = /\b(crush|crumple|scrunch|tear|rip|shred|drop|throw|toss|break|snap|smash|spill|fling)(e?s|ed|ing)?\b/i;
const NOT_HANDS = /\b(eyes?|gaze|look|voice|shoulders?|head|chin|face|smile|jaw|breath|lids?|brows?|mouth|lips?)\s+(\w+\s+)?$/i;
function propChange(text, props) {
  const t = String(text || ''); const m = PROP_VERBS.exec(t); if (!m) return null;
  if (NOT_HANDS.test(t.slice(0, m.index))) return null;
  const after = t.slice(m.index + m[0].length).toLowerCase();
  if (/^\s+(to|toward|towards|away|back|low|lower|down to|into silence)\b/.test(after)) return null;
  const near = [...t.slice(0, m.index).toLowerCase().split(/\s+/).slice(-4), ...after.split(/\s+/).slice(0, 5)].join(' ');
  return props.find((p) => [p.label, ...(p.aliases || [])].filter(Boolean).some((w) => { const k = String(w).toLowerCase().replace(/^(the|a|an) /, ''); return k && near.includes(k); })) || null;
}
export function validateActing(plan, { seg, lines = [], dna, contract, rhythm = null, os = false }) {
  const E = [];
  const srcOf = new Map((rhythm?.beats || []).map((b) => [b.id, b.source_beats || []]));
  const shiftAt = (who, s) => { const bs = new Set((s.beats || []).filter((b) => b.how !== 'reaction_only').flatMap((b) => srcOf.get(b.id) || [])); return (rhythm?.performance || []).some((m) => m.who === who && (m.shifts || []).some((x) => bs.has(x.beat))); };
  const at = (w) => `segments/${seg.segment}/shots.json${w ? ' ' + w : ''}`;
  // A change the contract itself makes to that prop at this shot's beats (tear, fold, other) is the action, already known.
  const changedHere = (pid, s) => { const bs = new Set((s.beats || []).flatMap((b) => srcOf.get(b.id) || [])); return (contract?.handling || []).some((h) => bs.has(h.beat) && [].concat(h.ops).some((o) => o && o.obj === pid && ['tear', 'fold', 'other'].includes(o.op))); };
  const need = new Map(); // os: who -> {first shot in frame at a shift beat, has an acting entry in one of them}
  (plan?.shots || []).forEach((s, i) => {
    const w = (f) => at(`shots[${i}]${f ? '.' + f : ''}`);
    const inFrame = (s.cast || []).filter((c) => ['face', 'body'].includes(c.read) && acts(dna, c.who)).map((c) => c.who);
    const ac = s.acting;
    if (ac !== undefined && !Array.isArray(ac)) { E.push(issue('SA2', w('acting'), 'acting: a list')); return; }
    const by = new Map();
    for (const [j, a] of (ac || []).entries()) {
      const aw = (f) => w(`acting[${j}]${f ? '.' + f : ''}`);
      if (!(s.cast || []).some((c) => c.who === a?.who)) E.push(issue('SA2', aw('who'), `${a?.who} is not in this shot's cast`));
      if (by.has(a?.who)) E.push(issue('SA5', aw('who'), `SHOT_OVERLOAD: one acting entry per person per shot (one main change); split the shot`)); by.set(a?.who, a);
      for (const f of ['perceives', 'instinct', 'end']) if (!String(a?.[f] || '').trim()) E.push(issue('SA2', aw(f), `${f} is required`));
      if (!MASKS.includes(a?.mask)) E.push(issue('SA2', aw('mask'), `mask: ${MASKS.join('|')}`));
      if (!Array.isArray(a?.leak) || (a?.mask !== 'none' && !a.leak.length)) E.push(issue('SA2', aw('leak'), 'leak: [{channel, sign}] (how the feeling shows through)'));
      for (const [k, l] of (a?.leak || []).entries()) {
        if (!LEAK_CHANNELS.includes(l?.channel)) E.push(issue('SA2', aw(`leak[${k}].channel`), `channel: ${LEAK_CHANNELS.join('|')}`));
        if (!String(l?.sign || '').trim() || labelOnly(l?.sign)) E.push(issue('SA3', aw(`leak[${k}].sign`), 'GENERIC_PERFORMANCE: a sign is what the camera sees, not the emotion\'s name'));
      }
      if (labelOnly(a?.instinct) || !visible(a?.instinct)) E.push(issue('SA3', aw('instinct'), 'GENERIC_PERFORMANCE: the first reaction in visible behaviour (eyes, breath, hands, posture ...)'));
      if (a?.hold_s !== undefined && !(a.hold_s >= 0.5 && a.hold_s <= 1.5)) E.push(issue('SA2', aw('hold_s'), 'hold_s: 0.5-1.5 s, only where the audience must read the reaction'));
      // Prompt budget: acting is a few precise signs, never a paragraph.
      const nw = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).length;
      if (nw(a?.instinct) > 14 || nw(a?.perceives) > 12 || nw(a?.then) > 12 || (a?.leak || []).length > 2 || (a?.leak || []).some((l) => nw(l?.sign) > 12)) E.push(issue('SA6', aw(''), 'too long for the prompt: instinct <= 14 words, perceives and then <= 12, at most 2 leaks of <= 12 words (never several micro-expressions at once)'));
    }
    if (os) {
      for (const who of inFrame) if (shiftAt(who, s)) { const r = need.get(who) || { first: i, has: false }; r.has ||= by.has(who); need.set(who, r); }
      for (const [j, a] of (ac || []).entries()) for (const f of ['instinct', 'then', ...(a?.leak || []).map((_, k) => k)]) {
        const txt = typeof f === 'number' ? a.leak[f]?.sign : a?.[f]; const p = propChange(txt, contract?.props || []);
        if (p && !changedHere(p.id, s)) E.push(issue('SA7', w(`acting[${j}].${typeof f === 'number' ? `leak[${f}].sign` : f}`), `"${norm(txt)}" changes ${p.id}: a change to a prop is a handling op in the contract at its beat, not an acting sign; keep the sign on the body (hands tighten on it, knuckles whiten)`));
      }
    } else if (String(s.performance || '').trim()) for (const who of inFrame) if (!by.has(who)) E.push(issue('SA1', w('acting'), `${who} acts in this shot (performance is not empty): give an acting entry from the Performance Map and DNA`));
    for (const [j, d] of (s.dialogue || []).entries()) {
      const spk = lines.find((l) => l.beat === d.beat)?.speaker;
      if (!acts(dna, spk)) continue;
      const v = d.voice; const vw = (f) => w(`dialogue[${j}].voice${f ? '.' + f : ''}`);
      if (!v || typeof v !== 'object') { E.push(issue('SA4', vw(''), `voice direction for ${spk}: {pace, volume, control, breath, ending, stress, says}`)); continue; }
      const sent = norm((d.sentences || []).map((k) => lines.find((l) => l.beat === d.beat)?.sentences?.[k - 1] || '').join(' ')).toLowerCase();
      if (!V_PACE.includes(v.pace)) E.push(issue('SA4', vw('pace'), `pace: ${V_PACE.join('|')}`));
      if (!V_VOLUME.includes(v.volume)) E.push(issue('SA4', vw('volume'), `volume: ${V_VOLUME.join('|')}`));
      if (!V_CONTROL.includes(v.control)) E.push(issue('SA4', vw('control'), `control: ${V_CONTROL.join('|')}`));
      if (!V_BREATH.includes(v.breath)) E.push(issue('SA4', vw('breath'), `breath: ${V_BREATH.join('|')}`));
      if (!V_ENDING.includes(v.ending)) E.push(issue('SA4', vw('ending'), `ending: ${V_ENDING.join('|')}`));
      if (!V_SAYS.includes(v.says)) E.push(issue('SA4', vw('says'), `says: ${V_SAYS.join('|')} (says what they think, or hides something)`));
      for (const x of [].concat(v.stress || [], v.pause_before ? [v.pause_before] : [])) if (!sent.includes(norm(x).toLowerCase())) E.push(issue('SA4', vw('stress'), `"${x}" is not a word of the sentence(s) spoken here`));
      if (v.says === 'hides' && !String(v.subtext || '').trim()) E.push(issue('SA4', vw('subtext'), 'says "hides": subtext = what is hidden (a few words)'));
      if (voiceWords(v).split(/\s+/).filter(Boolean).length > 14 || [].concat(v.stress || []).length > 2) E.push(issue('SA6', vw(''), 'voice direction too long for the line: at most 2 stressed words, about 14 words printed'));
    }
  });
  for (const [who, r] of need) if (!r.has) E.push(issue('SA1', at(`shots[${r.first}].acting`), `${who} changes in this segment (Performance Map shift) and no shot that plays that beat with them in frame gives an acting entry: give one, in the shot where the change reads best`));
  return { errors: E };
}

// ---- compiler wording --------------------------------------------------------------------------------------------
// A possessive first word ("Raymond's hand") or a person's name ("Angela: Paid in full") keeps its capital.
const lc = (s, names = null) => { const t = String(s || ''); const w0 = (/^[A-Za-z][\w-]*/.exec(t) || [''])[0]; return /^[A-Z][\w-]*['’]s\b/.test(t) || (names && names.has(w0)) ? t : t.replace(/^[A-Z](?![A-Z])/, (m) => m.toLowerCase()); };
const trimDot = (s) => norm(s).replace(/[.;,\s]+$/, '');
// Short on purpose (prompt budget): the cue only when it is a few words ("On the word vault"); a sign the shot's own
// action already says is not repeated; "then" only when the person has no line here (the line is the decision).
const cw = (t) => norm(t).toLowerCase().replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter((w) => w.length > 3);
const repeats = (sign, said) => { const w = cw(sign); const s = new Set(cw(said)); return w.length > 0 && w.filter((x) => s.has(x)).length / w.length >= 0.6; };
// RC1 (2026-12-03): only the actor's own words are printed. `mask` and `hold_s` are data for the QC and the shot's
// timing: no fixed words ("face held", "hold 1 s") come from an enum, and an entry with nothing visible to add to the
// shot's action prints nothing (no filler "still").
export function actingSentence(a, nameOf, { said = '', speaks = false, names = null, v1 = false } = {}) {
  const nm = callName(nameOf(a.who), a.who);
  let leak = (a.leak || []).map((l) => trimDot(l.sign)).filter((x) => x && !repeats(x, said));
  // Prompt V1: one sentence per person, each sign said once (a leak that repeats the instinct or an earlier leak is
  // not printed); a trigger written as a clause ("the song is over") reads "As …", a noun phrase "On …".
  if (v1) leak = leak.filter((x, k) => !repeats(x, a.instinct || '') && !leak.slice(0, k).some((y) => repeats(x, y)));
  const clause = v1 && /\b(is|are|was|were|has|have|had|does|do|did)\b/i.test(String(a.perceives || ''));
  const cue = String(a.perceives || '').trim().split(/\s+/).length <= 6 ? `${clause ? 'As' : 'On'} ${trimDot(lc(a.perceives, names))}, ` : '';
  const inst = repeats(a.instinct, said) ? '' : trimDot(lc(a.instinct, names));
  const first = inst || leak.shift();
  if (!first) return '';
  let t = `${cue}${nm}: ${first}`;
  if (leak.length) t += `, ${leak.join(', ')}`;
  if (!speaks && String(a.then || '').trim() && a.then.split(/\s+/).length <= 8 && !repeats(a.then, said)) t += `; then ${trimDot(lc(a.then, names))}`;
  return `${cap1(t)}.`;
}
const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const DEFAULT_V = { pace: 'measured', volume: 'normal', control: 'steady', breath: 'steady', ending: 'level' };
export function voiceWords(v) {
  if (!v || typeof v !== 'object') return '';
  const out = [];
  for (const k of ['pace', 'volume', 'control', 'breath']) if (v[k] && v[k] !== DEFAULT_V[k]) out.push(k === 'control' ? `voice ${v[k]}` : k === 'breath' ? `breath ${v[k]}` : v[k]);
  if (v.pause_before) out.push(`pause before "${v.pause_before}"`);
  for (const s of [].concat(v.stress || [])) out.push(`stress "${s}"`);
  if (v.ending && v.ending !== 'level') out.push(`ends ${v.ending}`);
  // The subtext itself is never printed: words in a voice note can be spoken or shown. The manner carries it.
  if (v.says === 'hides' && v.subtext && v.subtext.split(/s+/).length <= 5) out.push('guarded');
  return out.join(', ');
}

// The DNA slice digest a Rhythm Map or Shot Plan was written against (STALE input when the flag is on).
export function dnaDigest(dna, whos) { return sha256(JSON.stringify(whos.slice().sort().map((w) => dnaOf(dna, w)))).slice(0, 16); }

// ---- brief sections ----------------------------------------------------------------------------------------------
export function rhythmPerfSection({ dna, spec, present, prevExit, seg, scene = null }) {
  const actors = present.filter((w) => acts(dna, w));
  if (!actors.length) return '';
  const carry = actors.map((w) => { const p = prevExit.get(w); return p ? `- ${nameOf(spec, w)}: leaves ${p.segment} at ${p.family} ${p.level} ("${p.state}")${p.continuous ? ', same moment: carry it in' : ', time passes: carry_in.from says what changed'}` : `- ${nameOf(spec, w)}: no earlier exit recorded (first appearance or first map): start from the baseline unless the script says otherwise`; });
  return `
## Scene Performance Map (C3; written in this file as \`performance\`)
Each character acts from who they are (Performance DNA below) and from what has just happened; never a generic reaction, never a feeling with no cause.
Performance DNA (references/performance.json):
${actors.map((w) => dnaSlice(dna, w, { spec, others: present, full: true })).join('\n')}
Carried in:
${carry.join('\n')}
${Array.isArray(scene) && scene.length ? `In this scene (Scene Contract \`performance\`, written once; do not repeat it):
${scene.filter((m) => actors.includes(m.who)).map((m) => `- ${nameOf(spec, m.who)}: power ${m.power}, ${m.context}; objective: ${m.objective}; subtext: ${m.subtext}; conceals: ${m.concealed}; leak: ${m.leak}`).join('\n')}
Write \`performance\` with only what moves in this segment: [{who, carry_in, shifts, exit}] (shapes below); add a scene field only if it changes in this segment.
` : ''}Write \`performance\`: [{who, carry_in {state (visible), family (a ladder family, or "calm"), level (0 = baseline), from? (what changed in between when time passed)}, relationship [{with, state}], power above|level|below, context public|private, objective, subtext, concealed, leak (how the hidden feeling shows: eyes, breath, hands, voice ...), shifts [{beat, trigger {beat, quote} (verbatim words of this scene at or before that beat) | {memory: {scene, quote}} (an earlier scene), family, from_level, to_level, to_state (visible), breaking?}], exit {state, family, level}}] for ${actors.map((w) => nameOf(spec, w)).join(', ')}.
- A change needs a trigger. A step of more than 2 levels at once is an EMOTIONAL_JUMP unless the trigger meets the person's breaking point (breaking: true).
- Two people hit by the same thing do not react the same way: read each one's regulation, status and relationship.
- exit = the state after the last shift: the next segment starts from it.
`;
}

export function scenePerfSection({ dna, spec }) {
  const actors = (spec?.characters || []).map((c) => c.id).filter((w) => acts(dna, w));
  if (!actors.length) return '';
  return `
## Scene performance (C3, written once per scene as \`performance\`)
For each acting character in this scene (${actors.map((w) => nameOf(spec, w)).join(', ')}, when present): {who, relationship [{with, state}], power above|level|below, context public|private, objective, subtext, concealed, leak (how the hidden feeling shows: eyes, breath, hands, voice ...)}. From the script and the person's Performance DNA (references/performance.json); "none" is a value. Each segment's Rhythm Map then writes only what moves there (carry_in, shifts, exit).
`;
}
export function shotPerfSection({ dna, spec, rhythm, present, os = false, used = null }) {
  const actors = present.filter((w) => acts(dna, w));
  if (!actors.length) return '';
  const map = new Map((rhythm?.performance || []).map((m) => [m.who, m]));
  const rows = actors.map((w) => {
    const m = map.get(w);
    const levels = {}; for (const s of [m?.carry_in, ...(m?.shifts || [])].filter(Boolean)) levels[s.family] = Math.max(levels[s.family] ?? 0, s.level ?? s.to_level ?? 0);
    const mapLine = m ? `  here: power ${m.power}, ${m.context}; objective: ${m.objective}; subtext: ${m.subtext}; conceals: ${m.concealed}; in: ${m.carry_in?.state} (${m.carry_in?.family} ${m.carry_in?.level}); ${(m.shifts || []).map((s) => `beat ${s.beat} on "${s.trigger?.quote || s.trigger?.memory?.quote}" -> ${s.family} ${s.to_level} (${s.to_state})`).join('; ') || 'no shift'}; out: ${m.exit?.state}` : '  (no map entry)';
    return `${dnaSlice(dna, w, { spec, others: present, levels })}\n${mapLine}`;
  });
  return `
## Acting and voice (C3: from the Scene Performance Map and each person's DNA; the compiler prints them next to the action and the line)
${rows.join('\n')}
${os ? `Give \`acting\` for a listed person in a shot where the map changes them (a shift at the shot's beats); elsewhere only where a sign shows what the action and the line do not. The DNA is reference for who they are, not a list to use up: no signature sign in every segment. Shape` : 'Each shot where a listed person acts (performance not empty) gives'} \`acting\`: [{who, perceives (what they just saw, heard or realised: the trigger, shown or heard in this shot or before), instinct (the first visible reaction), mask none|partial|hides, leak [{channel ${LEAK_CHANNELS.join('|')}, sign (visible)}], then (what they decide to do), end (state at the cut), hold_s? (0.5-1.5, only when the audience must read it before the cut)}]. Keep \`performance\` as one short summary (or "").
Each line of a listed person gives \`voice\`: {pace ${V_PACE.join('|')}, volume ${V_VOLUME.join('|')}, control ${V_CONTROL.join('|')}, breath ${V_BREATH.join('|')}, ending ${V_ENDING.join('|')}, stress [words of the sentence], pause_before? (a word of it), says means|hides, subtext? (what is hidden)}; the face in \`acting\` and the voice must tell the same story.
- One main change per person per shot; do not ask for a complex move, an object, a long line and several levels at once in a few seconds.
- Use the person's own gestures, micro-expressions and ladder signs; never their "never" list. Eyes widening, a gasp, crying at once, flinging arms or shouting are not default reactions.
- Signs only: no feeling named alone ("angry", "shocked", "heartbroken"). Short: a few precise signs, never a repeat of the shot's action sentence or of the line.
- Where the evidence is on a face, a hand or an object, the frame must show it (size, and the camera on it).
${os ? `- An acting sign never changes a prop (no tearing, dropping or crushing it there): that is a handling op in the contract.\n${usedLines(used, spec)}` : ''}`;
}
// Signs a person already used earlier in this scene, so a repeat is a choice, not a habit.
const usedLines = (used, spec) => (used && used.size ? `Signs already used earlier in this scene (choose another unless the repeat means something):\n${[...used].map(([w, l]) => `- ${nameOf(spec, w)}: ${[...l].slice(-8).join('; ')}`).join('\n')}\n` : '');
export function usedSigns(earlier) {
  const m = new Map();
  for (const p of earlier || []) for (const s of p.plan?.shots || []) for (const a of s.acting || []) {
    const l = m.get(a.who) || new Set(); for (const x of [a.instinct, ...(a.leak || []).map((y) => y.sign)]) if (String(x || '').trim()) l.add(trimDot(x)); m.set(a.who, l);
  }
  return m;
}

// ---- the Performance DNA brief (owed once per film, in the reference-spec pass) -----------------------------------
export function performanceBrief({ film, spec, charSha }) {
  const ids = (spec?.characters || []).map((c) => `- ${c.id} ${c.name || ''}`).join('\n');
  return `# Brief: Performance DNA (${DNA_SCHEMA})

Write \`${loadDnaPath(film)}\` in the same pass as the reference spec: references.json is the Visual DNA (face, body, clothes, looks); this file is how each person reacts, acts and speaks. First read in full \`${film.source.characters}\` and \`${film.source.script}\`.
Then run the pipeline again: \`node src/cli.mjs run ${film.dir}\`.

## Characters (references.json ids)
${ids}

## Shape
{schema "${DNA_SCHEMA}", film, source {characters: "${film.source.characters}", sha256: "${charSha}"}, characters: [{id, tier principal|supporting|background, ${DNA_FIELDS.join(', ')}, basis}]}
- principal / supporting: every field. background (an unnamed function: a guard, a clerk): baseline, voice, forbidden.
- core, public_mask, private_self, baseline (body and face at rest, visible), regulation (how much is held in or let out), objective, fear: one or two sentences.
- on_insult (how they react when insulted or humiliated), on_pain (how they react in grief or pain): visible behaviour, one sentence each.
- status {above, level, below}: how the person behaves when on top, equal, beneath.
- relationships [{with: CHAR-id, behaviour}]: how this person acts with that one (the Writer's "With X").
- gestures [..], micro [..]: visible habits and small signs (each names a body part, the breath or the voice).
- voice {pitch (relative), pace, volume, phrasing (breaks, sentence length), emphasis (what words they lean on)}.
- ladder {family: [{level 1.., signs (visible), voice}]}: how anger, fear, grief ... rise step by step (principal: a family named anger or fear with >= 3 levels; supporting >= 2).
- breaking_point: when they can no longer hold it. forbidden [{text, match: [words the QC looks for]}]: faces, gestures and tones that are not this person.
- basis {field: {kind VERIFIED, quote (verbatim from the characters file or the script)} | {kind INFERRED, why} | {kind UNKNOWN, why?} | {kind NOT_REQUIRED, why?} | {kind NEEDS_USER_DECISION, question}} for every field. UNKNOWN and NOT_REQUIRED fields have no value.
Never invent canon: what the Writer does not give and could change who the person is (motive, a secret, a relation) is NEEDS_USER_DECISION; a safe reading of what is there is INFERRED. A supporting role's private self, fear and objective are VERIFIED or UNKNOWN / NOT_REQUIRED, never inferred to fill the schema. core, baseline and voice are always written (VERIFIED or INFERRED). Two people must not share the same signs.
- Gate 1: the Owner reviews every principal (and every NEEDS_USER_DECISION) before production prompts: work/PERFORMANCE-DNA.md lists each entry's digest; the Owner's answer goes into owner_review [{who, status approved|changes_requested, owner_quote, date, digest}] only with the Owner's own words.
`;
}
