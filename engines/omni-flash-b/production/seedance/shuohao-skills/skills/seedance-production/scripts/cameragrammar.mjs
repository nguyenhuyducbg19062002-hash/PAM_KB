// Camera grammar (pin source/camera-grammar.json { "cameraGrammar": 1, rules, roles, types }; a film without the file builds byte for byte as before).
//
// Why (2026-11-25, app owner): the camera is the owner's table, not the author's taste. The author of a plan only names the situation of each cut
// (`shotType`, one id of the table); code fills the shot size, camera and stability the author leaves out with the first value of that row, and refuses
// any value outside the row. Set-ups of a scene are named by role (A master, B/C over-the-shoulder, D/E single close, I insert; a digit may follow: D1, D2),
// and a cut may only use a set-up whose role its row allows ("new" when the row lists it).
//
// Blocking (a gate):  shotType missing or unknown · size / camera / stability outside the row · set-up role outside the row (when the scene has a set-up of
//                     an allowed role) · a moving camera on a cut shorter than rules.moveMinSeconds · more than rules.maxMovesPerSegment moving cuts in a segment.
// Warnings only:      a power row whose set-up height does not read low / high · two cuts in a row on the same set-up and size (rules.sameFramingAdjacent = "warn")
//                     unless the row allows a repeat (repeatOk) · a scene whose set-ups have no role name.
// Messages carry no semicolon (the blockers report splits on it). Nothing here is printed into a prompt.

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

export const cameraGrammarOn = (input) => Number(input?.cameraGrammar?.cameraGrammar ?? input?.cameraGrammar?.on) >= 1 && Array.isArray(input?.cameraGrammar?.types);
export const ROLE_LETTERS = ['A', 'B', 'C', 'D', 'E', 'I'];
const rulesOf = (g) => ({ moveMinSeconds: 3, maxMovesPerSegment: 1, sameFramingAdjacent: 'warn', ...(g?.rules ?? {}) });
const typeOf = (g, id) => (g?.types ?? []).find((t) => t.id === id) ?? null;
export const roleOf = (setupId) => (setupId === 'new' ? 'new' : String(setupId ?? '').charAt(0));
const isMoving = (c) => Boolean(c?.camera) && c.camera !== 'static';
const setupsOf = (input, scene) => input?.sceneDirection?.scenes?.[scene]?.setups ?? [];
const LOW_RE = /\b(?:low|below|knee|waist|looking up|upward)\b/i;
const HIGH_RE = /\b(?:high|raised|above|overhead|looking down|downward)\b/i;

/** the plan with every cut's missing size / camera / stability taken from its row (the first value; a moving first value is skipped for static when the row has it). No pin: the same plan. */
export function applyCameraGrammar(input, plan) {
  if (!cameraGrammarOn(input)) return plan;
  const g = input.cameraGrammar;
  const pick = (list, fallback) => (Array.isArray(list) && list.length ? (list.includes(fallback) ? fallback : list[0]) : undefined);
  return {
    ...plan,
    segments: (plan?.segments ?? []).map((seg) => ({
      ...seg,
      cuts: (seg.cuts ?? []).map((c) => {
        const t = typeOf(g, c?.shotType);
        if (!t) return c;
        const out = { ...c };
        if (!clean(out.size)) out.size = t.sizes?.[0];
        if (!clean(out.camera)) out.camera = pick(t.cameras, 'static');
        if (!clean(out.stability)) out.stability = t.stability?.[0];
        return out;
      }),
    })),
  };
}

/** blocking problems of one segment */
export function cameraGrammarIssues(seg, input) {
  if (!cameraGrammarOn(input)) return [];
  const g = input.cameraGrammar;
  const r = rulesOf(g);
  const ids = (g.types ?? []).map((t) => t.id);
  const out = [];
  const sid = seg?.id;
  const cuts = seg?.cuts ?? [];
  const setups = setupsOf(input, seg?.scene);
  cuts.forEach((c, i) => {
    const cid = `${sid}#${i + 1}`;
    const t = typeOf(g, c?.shotType);
    if (!clean(c?.shotType)) { out.push(`${cid}: no shotType. Name the situation of this cut with one id of source/camera-grammar.json (${ids.join(', ')}) and the table gives its size, camera and set-up`); return; }
    if (!t) { out.push(`${cid}: shotType ${c.shotType} is not in source/camera-grammar.json (${ids.join(', ')})`); return; }
    if (Array.isArray(t.sizes) && c.size && !t.sizes.includes(c.size)) out.push(`${cid}: shotType ${t.id} allows size ${t.sizes.join(' or ')}, not ${c.size}. Leave size out (the table fills it) or pick one of these`);
    if (Array.isArray(t.cameras) && c.camera && !t.cameras.includes(c.camera)) out.push(`${cid}: shotType ${t.id} allows camera ${t.cameras.join(' or ')}, not ${c.camera}. Leave camera out (the table fills it) or pick one of these`);
    if (Array.isArray(t.stability) && c.stability && !t.stability.includes(c.stability)) out.push(`${cid}: shotType ${t.id} allows stability ${t.stability.join(' or ')}, not ${c.stability}`);
    if (Array.isArray(t.roles) && clean(c?.setup)) {
      const role = roleOf(c.setup);
      const sceneHasRole = setups.some((s) => t.roles.includes(roleOf(s.id)));
      if (!t.roles.includes(role) && (sceneHasRole || role === 'new')) out.push(`${cid}: shotType ${t.id} is shot from a set-up of role ${t.roles.join(' or ')} (A master, B/C over-the-shoulder, D/E single close, I insert), not ${c.setup}${sceneHasRole ? `. This scene has ${setups.filter((s) => t.roles.includes(roleOf(s.id))).map((s) => s.id).join(', ')}` : ''}`);
    }
    if (isMoving(c) && Number(c?.seconds) < r.moveMinSeconds) out.push(`${cid}: camera ${c.camera} on a ${c.seconds}s cut. A move needs ${r.moveMinSeconds}s or more to be seen: make it static (or a row without a move)`);
  });
  const moving = cuts.map((c, i) => ({ c, i })).filter(({ c }) => isMoving(c));
  if (moving.length > r.maxMovesPerSegment) out.push(`${sid}: ${moving.length} cuts move the camera (${moving.map(({ i }) => `#${i + 1}`).join(', ')}). At most ${r.maxMovesPerSegment} per segment: keep the move where the beat lands and make the others static`);
  return out;
}

/** warnings of a whole plan (never a gate) */
export function cameraGrammarWarnings(plan, input) {
  if (!cameraGrammarOn(input)) return [];
  const g = input.cameraGrammar;
  const r = rulesOf(g);
  const out = [];
  const warnedScenes = new Set();
  for (const seg of plan?.segments ?? []) {
    const setups = setupsOf(input, seg.scene);
    if (setups.length && !warnedScenes.has(seg.scene) && !setups.some((s) => ROLE_LETTERS.includes(roleOf(s.id)))) { warnedScenes.add(seg.scene); out.push(`${seg.scene}: no set-up is named by role (A, B, C, D, E, I), so no role is checked in this scene`); }
    (seg.cuts ?? []).forEach((c, i) => {
      const cid = `${seg.id}#${i + 1}`;
      const t = typeOf(g, c?.shotType);
      if (!t) return;
      if (t.height) {
        const pos = c.setup === 'new' ? clean(c.cameraPosition) || clean(c.view?.height) : clean(setups.find((s) => s.id === c.setup)?.position);
        const want = t.height === 'low' ? LOW_RE : HIGH_RE;
        if (pos && !want.test(pos)) out.push(`${cid}: ${t.id} wants a ${t.height} camera but set-up ${c.setup} reads "${pos.slice(0, 60)}"`);
      }
      const prev = (seg.cuts ?? [])[i - 1];
      if (r.sameFramingAdjacent === 'warn' && prev && !t.repeatOk && prev.setup && prev.setup !== 'new' && prev.setup === c.setup && prev.size === c.size && c.continues !== true && !c.split) out.push(`${cid}: same set-up ${c.setup} and size ${c.size} as the cut before it`);
    });
  }
  return out;
}

/** shotType counts of a plan, for the report */
export function cameraGrammarCounts(plan) {
  const n = {};
  for (const seg of plan?.segments ?? []) for (const c of seg.cuts ?? []) { const k = c?.shotType || '(none)'; n[k] = (n[k] ?? 0) + 1; }
  return n;
}

/** planning/CAMERA-GRAMMAR-REPORT.md */
export function cameraGrammarMarkdown(plan, input, warnings) {
  const g = input.cameraGrammar;
  const n = cameraGrammarCounts(plan);
  const total = Object.values(n).reduce((a, b) => a + b, 0) || 1;
  const rows = [...(g.types ?? []).map((t) => [t.id, t.vi ?? '', n[t.id] ?? 0]), ...Object.keys(n).filter((k) => !typeOf(g, k)).map((k) => [k, '(không có trong bảng)', n[k]])];
  return [
    '# Camera grammar report', '',
    `Bảng: source/camera-grammar.json · ${total} cut · ${warnings.length} cảnh báo`, '',
    '| shotType | Tình huống | Số cut | % |', '| --- | --- | ---: | ---: |',
    ...rows.map(([id, vi, k]) => `| ${id} | ${vi} | ${k} | ${Math.round((k / total) * 100)}% |`), '',
    `## Cảnh báo (${warnings.length})`, '', ...(warnings.length ? warnings.map((w) => `- ${w}`) : ['Không có.']), '',
  ].join('\n');
}

/** the table as markdown for the author brief and the STAGING stop */
export function cameraGrammarTable(g) {
  const roles = Object.entries(g?.roles ?? {}).map(([k, v]) => `${k} = ${v}`).join(' · ');
  return [
    '| shotType | when | size | camera | stability | set-up roles |', '| --- | --- | --- | --- | --- | --- |',
    ...(g?.types ?? []).map((t) => `| \`${t.id}\` | ${t.when ?? t.vi ?? ''}${t.height ? ` (camera ${t.height})` : ''} | ${(t.sizes ?? []).join(' / ')} | ${(t.cameras ?? []).join(' / ')} | ${(t.stability ?? []).join(' / ')} | ${(t.roles ?? []).join(' ')} |`),
    '', `Roles: ${roles}`,
  ].join('\n');
}

/** the section of the author brief (pipeline.mjs brief) on a film pinned with source/camera-grammar.json */
export function cameraGrammarBrief(g) {
  const r = rulesOf(g);
  return [
    '## Camera grammar (source/camera-grammar.json: the owner\'s table, it overrides every other advice on size, camera and angle)', '',
    'The camera is not your choice on this film. You decide WHAT each cut is (its situation); the table decides how it is shot.',
    '',
    '- Every cut writes `shotType: \'<ID>\'`, one id of the table below. Leave `size`, `camera` and `stability` out: code fills them from the row (a fixed camera when the row allows it). Write one of them only to take ANOTHER value of the same row (e.g. `camera: \'push-in\'` on TALK_PRESSURE), and a moving camera still writes `cameraMove`.',
    `- A move only on a cut of ${r.moveMinSeconds}s or more, at most ${r.maxMovesPerSegment} moving cut per segment. Put it where the beat lands.`,
    '- `setup` is a set-up of the scene whose role the row lists (the letter of its id: A master, B/C over-the-shoulder, D/E single close, I insert, `new` only where the row lists it). The lead named the set-ups by role at STAGING.',
    '- `lens` stays yours, matched to the size (wide 24–35mm, medium 35–50mm, close and extreme-close 50–85mm). `purpose`, `turn`, `cutReason`, composition, light and the acting stay yours.',
    '- Choosing the situation, first match wins: a hit, shove or struggle → CONFRONT_PHYSICAL · first cut of a scene or a new place → ESTABLISH · someone walks in or out → ENTER_EXIT · walking while talking → WALK_TALK · an object, evidence, a hand → REVEAL_OBJECT · a phone or a screen read → SCREEN · a secret or a shock comes out → REVEAL_INFO · the person decides or changes attitude (a turn of the design) → TURN_DECISION · a silent listener after a line lands → REACTION · the one holding power speaks → POWER_DOMINANT · the one losing power, humiliated → POWER_VICTIM · one side presses → TALK_PRESSURE · tenderness, comfort, a whisper → INTIMATE · someone alone, left behind → ISOLATION · the last cut of the scene, the held feeling → END_HOLD · otherwise → TALK_NEUTRAL.',
    '- Two cuts in a row on the same set-up and size are reported (a warning): change the set-up or the situation unless it is a REACTION.',
    '',
    cameraGrammarTable(g),
    '',
  ].join('\n');
}
