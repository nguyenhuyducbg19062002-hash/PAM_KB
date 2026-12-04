#!/usr/bin/env node
// HEIGHTENED MICRO-DRAMA PERFORMANCE audit of the REAL batch (reads video-full/plan.json + video-full/input.json written by build-full-video-prompts.mjs, or --plan FILE;
// nothing is generated, no model is called). It checks concrete things in the creative plan's PERFORMANCE chains — no scores, no tiers.
//
//   node tools/audit-performance.mjs                          report on video-full/plan.json, exit 1 if any reviewed segment is unresolved
//   node tools/audit-performance.mjs --before FILE            also evaluate FILE (a plan.json from BEFORE the pass) → underpowered-before / corrected counts
//   node tools/audit-performance.mjs --scenes EP01,EP03-S2    only segments of those scenes / episodes (author mode)
//   node tools/audit-performance.mjs --parts                  read the creative plan straight from planning/full-plan/*.mjs (author mode; no build needed)
//   node tools/audit-performance.mjs --list                   one line per failing segment (author mode)
//
// Review labels: planning/performance-review/*.json — [{ id, antagonists[], victims[], kinds[], patterns{}, payoff:{ losers[], winners[] }? }] per segment, written from the
// SOURCE story by reading each scene (who hurts whom, who takes the hit, where the power flips). The audit does not guess them.
//
// ANTAGONIST-HEAVY  (a labelled antagonist in the segment): per antagonist — hostile intent visible · no underpowered phrase · when a victim shares the segment: the antagonist
//                   registers the victim's reaction and follows through (presses / holds dominance / withdraws with satisfaction) · no softness contradicting a hostile line
// REACTION-HEAVY    (a labelled victim): per victim — a visible impact marker · at least two body channels (face/eyes · breath/voice · hands/grip · posture/body · jaw/mouth) ·
//                   no underpowered phrase · no relaxed body · the last cut with that victim closes on a shift + response (the emotional residue)
// PAYOFF / REVERSAL (payoff.losers / payoff.winners): per loser — loss-of-control performance · per winner — power-gain performance

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const TRIAL = process.env.TRIAL_ROOT ? resolve(process.env.TRIAL_ROOT) : resolve(TOOLS, '..');
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const { UNDERPOWERED_PHRASES } = await import(pathToFileURL(join(SKILL, 'protocol.mjs')).href);
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const planPath = resolve(opt('--plan') ?? join(TRIAL, 'video-full', 'plan.json'));
const beforePath = opt('--before') ? resolve(opt('--before')) : null;
const sceneFilter = opt('--scenes') ? opt('--scenes').split(',').map((s) => s.trim()).filter(Boolean) : null;
const listMode = args.includes('--list');
const partsMode = args.includes('--parts');
const jsonOut = opt('--json');

/* ------------------------------ lexicons (regexes over the performance chain text) ------------------------------ */

const L = {
  // visible hostile intent / dominance / aggravating behaviour
  hostile: /contempt|sneer|smirk|smug|scorn|disdain|derisi|mock|taunt|relish|savou?r|gloat|triumph|revel|enjoy|satisf|condescend|patroni[sz]|dismiss|belittl|entitle|intimidat|menac|loom|invad|crowd(?:s|ing)? (?:her|him|them|in)|press(?:es|ing)? (?:in|closer|down|on|her|him)|lean(?:s|ing)? (?:in|over|closer|toward|into|down|hard)|step(?:s|ping)? (?:in|closer|forward|into)|chin (?:lifts?|raisw+|tilts?|up)|cold (?:stare|smile|look|eyes)|glare|stare[sd]? (?:down|at her|at him)|jab|point(?:s|ing)? (?:at|a|the|to)|slam|snatch|seiz|grab|grip|clamp|cruel|cutting|icy|venom|spite|petty|scoff|wav(?:es|ing) (?:off|away|it)|brush(?:es|ing)? (?:off|aside)|talks? over|cuts? (?:her|him|them) off|interrupt|possessive|out of (?:her|his|their) reach|looks? down (?:at|on)|towers?|corner|pins?|shove|lord|false (?:sympathy|concern|warmth)|hisses|barks|aggressi|menace|threat|bully|rebuke|reproach|accus|blame|lecture|ultimatum|demand|insist|order[s]?/i,
  // the antagonist reads the victim's reaction
  registers: /watch(?:es|ing)? (?:her|him|them|for|the|how|as)|register|read(?:s|ing)? (?:her|his|their|the)|notice|savou?r|enjoy|take[s]? in|taking in|gauge|study|studies|studying|catch(?:es)? (?:her|his|the|it)|check(?:s|ing)? (?:her|his|their|for)|wait(?:s|ing)? (?:for|to see)|eyes? (?:flick|dart|snap|track|slide|lock|rest|sweep|go to)|sees? (?:it|her|his|the|that)|sizes? up|measure|(?:her|his|their) (?:reaction|flinch|shock|face|distress)|let[s]? (?:it|that|the (?:silence|words?|line|insult)|her|him|them) (?:land|sink|hang|settle|build|work)|observ|search(?:es)? (?:her|his|their) face|looks? (?:at|to) (?:her|him|them) (?:to|for|as)|glances? (?:at|to) (?:her|him) (?:to|for|as)/i,
  // press harder / hold dominance / withdraw with satisfaction
  followThrough: /press|lean|push|hold|tighten|prolong|linger|stretch|twist|turn(?:s)? (?:away|his back|her back)|withdraw|satisf|pull(?:s)? back|steps? (?:back|away|closer|in|forward)|savou?r|doubl|harden|cut(?:s)? (?:in|off|across)|snatch|grab|seiz|shove|jab|point|clamp|brush|wav(?:e|es) (?:off|away)|dismiss|slam|smile (?:grows|spreads|widens|settles|stays|curls|holds|sharpens|returns)|lets? the (?:silence|words?|pause)|settles? back|straighten|walks? (?:off|away)|looks? away|sip|retreat|squar|keeps? (?:the|it|them|her|him)/i,
  // the victim's body takes the hit
  impact: /breath|gasp|recoil|flinch|jolt|stagger|shoulders?|jaw|clamp|eyes? (?:widen|go|harden|burn|sting|shine|fill|glass|snap|narrow|lock|drop|well)|tears?|well(?:s|ing)? up|face (?:drains?|pales?|loses?|falls?|goes|crumples?|tightens?|hardens?|twists?|flushes?)|colou?r (?:drains|leaves|fades)|pale|hands? (?:freeze|shake|trembl|tighten|clench|go|curl|clutch|close|grip|fist)|grip|knuckles?|swallow|throat|lips? (?:part|press|tremble|pull|thin|quiver)|chest|heartbeat|pulse|step(?:s)? back|backs? (?:away|off|into)|sink|slump|collapse|rigid|trembl|shudder|nostrils|pupils|stiffen|stomach|shak(?:es|ing)|brows? (?:pull|knit|snap|crease|furrow|draw)|voice (?:breaks|cracks|catches|drops|thins|shakes|tightens)/i,
  // loss of control for a losing antagonist
  loss: /disbelief|realiz|stunn|goes (?:pale|white|slack|grey|gray|silent)|face (?:drains?|falls?|pales?|slackens?|crumples?|goes)|jaw (?:drops?|slackens?|loosens?|hangs?|works)|smile (?:dies|drops?|falls?|fades?|vanishw*|collapsw*|freezes?|slips?|cracks?|breaks?)|composure (?:cracks?|breaks?|slips?|shatters?|fracturw*|crumblw*)|panic|scrambl|stammer|stumbl|falter|backs? (?:away|off|toward|into|up)|retreat|recoil|flinch|eyes? (?:dart|flick|search|go wide|widen|scan|jump|bulge|snap)|sweat|desperat|grasp|clutch|pleads?|voice (?:cracks?|breaks?|rises?|shakes?|thins?|climbs?|pitch)|hands? (?:shake|tremble|fumble|flail)|slump|sag|deflat|unravel|shrink|loses? (?:control|colou?r|his|her|the)|crumbl|rattl|blanch|cornered|breath (?:catches|hitches|quickens|shortens)|mouth (?:opens|works|falls)|unsteady/i,
  // power gain for the winner
  gain: /straighten|stands? (?:taller|tall|up|firm|straight)|shoulders? (?:open|settle|square|set|back|drop|ease|roll|level)|chin (?:lifts?|raisw+|up|tilts?)|gaze (?:steadies|holds|levels|locks|hardens|settles|sharpens|stays)|steadies|steady|unhurried|measured|breath (?:evens|steadies|settles|slows|deepens)|steps? (?:forward|closer|toward|in)|takes? (?:control|the (?:pen|floor|room|lead|papers|phone))|control (?:returns|settles|shifts)|calm authority|voice (?:steadies|firm|level|strengthens|low|deepens|firms)|holds? (?:his|her|their) (?:gaze|stare|ground)|unflinching|squar|command|releases|smile (?:forms|spreads|curves|returns|sharpens|grows)|unshaken|unblinking|poised|composed|certain|rises|rose/i,
  // a body that contradicts a hostile / hurt beat
  soft: /gentl|kind(?:ly)?|warm(?:th|ly)?|apolog|sheepish|timid|tender|sweet|soothing|friendly|reassur|affection/i,
  mask: /false|fake|feign|rehears|mask|brittle|pretend|perform|forced|hollow|for (?:the )?(?:cameras?|crowd|room|audience|show)|veneer|counterfeit|mock|patroni[sz]|condescend|syrup|saccharine|cruel|contempt|smug/i,
  relaxed: /relaxed|at ease|unbothered|casual|lounging|comfortabl|carefree/i,
};
const CHANNELS = {
  face: /\beyes?\b|gaze|\bface\b|brow|\blips?\b|colou?r|pale|tears?|blink|stare|pupils|expression|flush/i,
  breath: /breath|gasp|inhal|exhal|swallow|throat|voice|sob|whimper|chest|sigh/i,
  hands: /hands?|fingers?|knuckles?|grip|fist|wrist|pen\b|shak|trembl|palm|clutch/i,
  posture: /shoulders?|spine|posture|body|recoil|steps? back|backs? (?:away|off)|sink|slump|stiffen|rigid|lean|knees|legs|stagger|sway|distance|chin|chair|sag|collaps|folds?|curl|draws? (?:in|back)|pull(?:s)? (?:away|back)/i,
  jaw: /jaw|teeth|mouth|clench|nostril|cheek/i,
};

/* ------------------------------ data ------------------------------ */

const input = readJson(join(TRIAL, 'video-full', 'input.json'));
const all = readJson(join(TRIAL, 'planning', 'all-segments.json'));
const sceneBy = new Map(input.scenes.map((s) => [s.id, s]));
const canon = new Map(all.segments.map((s) => [s.seedId, s]));
const reviewDir = join(TRIAL, 'planning', 'performance-review');
const labels = new Map();
const labelErrors = [];
if (existsSync(reviewDir)) {
  for (const f of readdirSync(reviewDir).filter((x) => x.endsWith('.json')).sort()) {
    const doc = readJson(join(reviewDir, f));
    for (const e of doc.segments ?? doc) {
      if (labels.has(e.id)) labelErrors.push(`${e.id}: labelled twice (${f})`);
      if (!canon.has(e.id)) labelErrors.push(`${e.id}: not a canonical segment (${f})`);
      labels.set(e.id, { ...e, file: f });
    }
  }
}

const inScope = (seg) => !sceneFilter || sceneFilter.some((f) => seg.scene === f || seg.scene.startsWith(`${f}-`));

/** Everything a character performs in a segment: the chain text of its entries, per cut. */
function perfOf(seg, who) {
  const rows = [];
  seg.cuts.forEach((cut, ci) => {
    for (const p of cut.performance ?? []) if (p?.who === who) rows.push({ cut: ci, p, text: ['stimulus', 'reaction', 'shift', 'response'].map((k) => clean(p[k])).join('. ') });
  });
  return rows;
}
const joined = (rows) => rows.map((r) => r.text).join(' . ');
const sourceText = (seg) => { const c = canon.get(seg.id); const sc = sceneBy.get(seg.scene); if (!c || !sc) return ''; const [a, b] = c.beatRange; return sc.beats.slice(a - 1, b).map((x) => x.text).join(' '); };

const underpowered = (text, exempt) => UNDERPOWERED_PHRASES.filter(([re]) => re.test(text) && !re.test(exempt)).map(([, what]) => what);

function speakerDelivery(seg, who) {
  const sc = sceneBy.get(seg.scene);
  const out = [];
  for (const cut of seg.cuts) for (const [n, text] of Object.entries(cut.dialogueDelivery ?? {})) if (sc?.beats[Number(n) - 1]?.speaker === who) out.push(String(text));
  return out.join(' . ');
}

/** → [{ id, kind, who, problems[] }] for every labelled thing in the segment */
function evaluate(planDoc) {
  const out = [];
  for (const seg of planDoc.segments) {
    const lab = labels.get(seg.id);
    if (!lab || !inScope(seg)) continue;
    const exempt = sourceText(seg);
    const antagonists = lab.antagonists ?? [];
    const victims = lab.victims ?? [];
    for (const who of antagonists) {
      const rows = perfOf(seg, who);
      const t = joined(rows);
      const problems = [];
      if (!rows.length) problems.push('no performance entry for the antagonist in this segment');
      else {
        if (!L.hostile.test(t)) problems.push('hostile intent is not visible (no contempt / dominance / aggravating behaviour in the chain)');
        for (const w of underpowered(t, exempt)) problems.push(`underpowered: ${w}`);
        const victimOnScreen = seg.cuts.some((c) => (c.characters ?? []).includes(who) && victims.some((v) => (c.characters ?? []).includes(v)));
        if (victimOnScreen) {
          if (!L.registers.test(t)) problems.push('the antagonist never registers the victim\'s reaction');
          if (!L.followThrough.test(rows[rows.length - 1].text)) problems.push('no follow-through (press harder / hold dominance / withdraw with satisfaction) in the antagonist\'s last entry');
        }
        if (L.soft.test(t) && !L.mask.test(t)) problems.push('soft body language with no mask / contempt reading');
        const d = speakerDelivery(seg, who);
        if (d && L.soft.test(d) && !L.mask.test(d) && !L.mask.test(t)) problems.push('delivery is soft where the line is hostile (voice contradicts body)');
      }
      out.push({ id: seg.id, kind: 'antagonist', who, problems });
    }
    for (const who of victims) {
      const rows = perfOf(seg, who);
      const t = joined(rows);
      const problems = [];
      if (!rows.length) problems.push('no performance entry for the victim in this segment');
      else {
        if (!L.impact.test(t)) problems.push('no visible impact marker (breath / eyes / hands / posture / colour)');
        const ch = Object.entries(CHANNELS).filter(([, re]) => re.test(t)).map(([k]) => k);
        if (ch.length < 2) problems.push(`only ${ch.length} body channel(s) carry the hit (${ch.join('/') || 'none'}) — need at least two`);
        for (const w of underpowered(t, exempt)) problems.push(`underpowered: ${w}`);
        if (L.relaxed.test(t) && !L.mask.test(t)) problems.push('relaxed body language on a victim beat');
        const last = rows[rows.length - 1].p;
        if (!clean(last.shift) || !clean(last.response)) problems.push('the last cut with this character does not close on a shift + response (no emotional residue)');
      }
      out.push({ id: seg.id, kind: 'victim', who, problems });
    }
    for (const who of lab.payoff?.losers ?? []) {
      const rows = perfOf(seg, who);
      const t = joined(rows);
      const problems = [];
      if (!rows.length) problems.push('no performance entry for the losing antagonist');
      else {
        if (!L.loss.test(t)) problems.push('no loss-of-control performance (realization / disbelief / panic / failed recovery)');
        for (const w of underpowered(t, exempt)) problems.push(`underpowered: ${w}`);
      }
      out.push({ id: seg.id, kind: 'loser', who, problems });
    }
    for (const who of lab.payoff?.winners ?? []) {
      const rows = perfOf(seg, who);
      const t = joined(rows);
      const problems = [];
      if (!rows.length) problems.push('no performance entry for the character gaining power');
      else {
        if (!L.gain.test(t)) problems.push('no power-gain performance (posture opens / gaze steadies / control returns)');
        for (const w of underpowered(t, exempt)) problems.push(`underpowered: ${w}`);
      }
      out.push({ id: seg.id, kind: 'winner', who, problems });
    }
  }
  return out;
}

/* ------------------------------ report ------------------------------ */

const loadParts = async (dir) => {
  const segments = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.mjs')).sort()) for (const p of (await import(`${pathToFileURL(join(dir, f)).href}?t=${Date.now()}`)).default) segments.push({ ...p, id: p.seedId });
  return { segments };
};
const plan = partsMode ? await loadParts(join(TRIAL, 'planning', 'full-plan')) : readJson(planPath);
const now = evaluate(plan);
const before = beforePath ? evaluate(readJson(beforePath)) : null;
const badSegs = (items) => new Set(items.filter((i) => i.problems.length).map((i) => i.id));
const segsWhere = (pred) => new Set([...labels.entries()].filter(([id, l]) => pred(l) && (!sceneFilter || sceneFilter.some((f) => canon.get(id)?.scene === f || canon.get(id)?.scene.startsWith(`${f}-`)))).map(([id]) => id));
const CATS = [
  ['ANTAGONIST-HEAVY SEGMENTS', (l) => (l.antagonists ?? []).length > 0, (i) => i.kind === 'antagonist'],
  ['REACTION-HEAVY SEGMENTS', (l) => (l.victims ?? []).length > 0, (i) => i.kind === 'victim'],
];
const report = { plan: planPath, labelErrors, categories: {}, failures: [] };
const lines = [];
for (const [name, inCat, kindOf] of CATS) {
  const ids = segsWhere(inCat);
  const nowBad = badSegs(now.filter(kindOf));
  const bBad = before ? badSegs(before.filter(kindOf)) : null;
  const row = { identified: ids.size, reviewed: ids.size, underpoweredBefore: bBad ? bBad.size : null, corrected: bBad ? [...bBad].filter((id) => !nowBad.has(id)).length : null, unresolved: nowBad.size };
  report.categories[name] = row;
  lines.push(`${name}\n  identified ${row.identified} · reviewed ${row.reviewed} · underpowered before correction ${row.underpoweredBefore ?? 'n/a (no --before)'} · corrected ${row.corrected ?? 'n/a'} · unresolved ${row.unresolved}`);
}
{
  const ids = segsWhere((l) => (l.payoff?.losers ?? []).length > 0 || (l.payoff?.winners ?? []).length > 0);
  const lose = now.filter((i) => i.kind === 'loser');
  const win = now.filter((i) => i.kind === 'winner');
  const loseSegs = new Set(lose.map((i) => i.id));
  const winSegs = new Set(win.map((i) => i.id));
  const loseOk = new Set([...loseSegs].filter((id) => lose.filter((i) => i.id === id).every((i) => !i.problems.length)));
  const winOk = new Set([...winSegs].filter((id) => win.filter((i) => i.id === id).every((i) => !i.problems.length)));
  const unresolved = badSegs([...lose, ...win]);
  const bb = before ? badSegs(before.filter((i) => i.kind === 'loser' || i.kind === 'winner')) : null;
  const row = {
    identified: ids.size, antagonistPowerLossPresent: `${loseOk.size}/${loseSegs.size}`, protagonistPowerGainPresent: `${winOk.size}/${winSegs.size}`, unresolved: unresolved.size,
    underpoweredBefore: bb ? bb.size : null, corrected: bb ? [...bb].filter((id) => !unresolved.has(id)).length : null,
  };
  report.categories['PAYOFF / REVERSAL SEGMENTS'] = row;
  lines.push(`PAYOFF / REVERSAL SEGMENTS\n  identified ${row.identified} · antagonist power-loss performance present ${row.antagonistPowerLossPresent} · protagonist power-gain performance present ${row.protagonistPowerGainPresent} · underpowered before correction ${row.underpoweredBefore ?? 'n/a'} · corrected ${row.corrected ?? 'n/a'} · unresolved ${row.unresolved}`);
}
report.failures = now.filter((i) => i.problems.length).map((i) => ({ id: i.id, kind: i.kind, who: i.who, problems: i.problems }));

if (listMode || sceneFilter) for (const f of report.failures) console.log(`${f.id} ${f.kind} ${f.who.replace('CHAR-', '')}\n    - ${f.problems.join('\n    - ')}`);
console.log(`\nperformance audit — plan ${partsMode ? "planning/full-plan/*.mjs" : planPath}\n  labelled segments ${labels.size}${labelErrors.length ? ` · LABEL ERRORS: ${labelErrors.join('; ')}` : ''}`);
console.log(lines.join('\n'));
console.log(`\n  unresolved checks: ${report.failures.length}`);
if (jsonOut) writeFileSync(resolve(jsonOut), `${JSON.stringify(report, null, 2)}\n`);
else if (!sceneFilter && !beforePath) writeFileSync(join(TRIAL, 'video-full', 'performance-audit.json'), `${JSON.stringify(report, null, 2)}\n`);
process.exit(report.failures.length || labelErrors.length ? 1 : 0);
