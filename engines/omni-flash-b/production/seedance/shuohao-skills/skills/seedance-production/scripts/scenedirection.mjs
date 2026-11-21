// Scene direction (pin source/scene-direction.json { "sceneDirection": 1 }; a film without the file builds byte for byte as before).
//
// Why (docs/dao-dien-hinh-audit-thiet-ke-2026-11-07.md): the lead's intent for a scene (`design`) was sentences nothing read; a cut had no field for what it is there to do or why it ends; every
// cut wrote its own camera position (0.64 to 0.73 distinct positions per cut on the delivered films), so one place came out as two pictures and two texts could disagree; and the gates that
// tried to make the camera a choice checked for the word "because", which bred sentences written to pass.
//
// What it does:
//   - the design block of a scene carries data: `turns` (the beats where the scene changes) and `setups` (the few camera positions of the scene, each written once) (tools/scene-staging.mjs).
//   - each cut names its set-up (`setup: 'A'`) and gets its `cameraPosition` from it, word for word, so a position has one source. Leaving the set-ups is a named choice (`setup: 'new'` + the cut's own `cameraPosition`).
//   - each cut says what it does for the viewer (`purpose`), may name the turn it serves (`turn`), and, when another cut of the segment follows it, why it ends there (`cutReason`).
//   - every turn of the scene is served by at least one cut.
//   - the two gates that asked for "fixed because" / "same size because" and the detector of repeated reasons are off: they are replaced by `purpose`.
//
// These fields are never printed into a prompt (only the position is, through `cameraPosition`). Code checks form only: it reads no meaning, it counts no angles, sizes or moves, and a scene
// may use one set-up for every cut or leave them for every cut. The messages carry no semicolon (the blockers report splits on it).

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const wordCount = (s) => clean(s).split(' ').filter(Boolean).length;

export const sceneDirectionOn = (input) => Number(input?.sceneDirection?.on) >= 1;
export const NEW_SETUP = 'new';
export const PURPOSE_MIN_WORDS = 3;

const directionOf = (input, scene) => input?.sceneDirection?.scenes?.[scene] ?? null;
const setupOf = (input, scene, id) => directionOf(input, scene)?.setups?.find((s) => s.id === id) ?? null;

/** the plan with every cut that names a set-up and writes no position of its own taking the set-up's position. No pin: the same plan object. */
export function resolveSetups(input, plan) {
  if (!sceneDirectionOn(input)) return plan;
  return {
    ...plan,
    segments: (plan?.segments ?? []).map((seg) => ({
      ...seg,
      cuts: (seg.cuts ?? []).map((c) => {
        const s = setupOf(input, seg.scene, c?.setup);
        return s && !clean(c.cameraPosition) ? { ...c, cameraPosition: s.position } : c;
      }),
    })),
  };
}

/** problems of the direction fields of one segment */
export function cutDirectionIssues(seg, input) {
  const out = [];
  const sid = seg?.id;
  const cuts = seg?.cuts ?? [];
  const dir = directionOf(input, seg?.scene);
  if (!dir?.setups?.length) out.push(`${sid}: scene ${seg?.scene} has no set-ups (design.setups in source/scene-staging.json, written by the lead at STAGING)`);
  const turnBeats = new Set((dir?.turns ?? []).map((t) => t.beat));
  cuts.forEach((c, i) => {
    const cid = `${sid}#${i + 1}`;
    const known = (dir?.setups ?? []).map((s) => s.id);
    if (!clean(c?.setup)) out.push(`${cid}: no setup. Name the set-up of the scene this cut is shot from (${known.join(', ') || 'none written yet'}) or write setup: new with its own cameraPosition`);
    else if (c.setup !== NEW_SETUP && !known.includes(c.setup)) out.push(`${cid}: setup ${c.setup} is not a set-up of scene ${seg.scene} (${known.join(', ') || 'none written yet'}, or new)`);
    else if (c.setup !== NEW_SETUP) {
      const position = setupOf(input, seg.scene, c.setup)?.position;
      if (clean(c.cameraPosition) !== clean(position)) out.push(`${cid}: setup ${c.setup} and cameraPosition say two things. A cut on a set-up writes no cameraPosition (the set-up gives it word for word). A cut that needs another position writes setup: new`);
    }
    if (wordCount(c?.purpose) < PURPOSE_MIN_WORDS) out.push(`${cid}: no purpose. One line: what this cut does for the viewer (what they learn, whose cost they see, what is set up for the next cut). It is not printed`);
    if (c?.turn != null && !turnBeats.has(c.turn)) out.push(`${cid}: turn ${c.turn} is not a turn of scene ${seg.scene} (design.turns: ${[...turnBeats].join(', ') || 'none'})`);
    if (i < cuts.length - 1 && wordCount(c?.cutReason) < 2) out.push(`${cid}: no cutReason. Say why the picture changes here: the line ended, a reaction, a reveal, an action that carries over, a look that carries over. It is not printed`);
  });
  return out;
}

/** every turn of a scene is served by a cut (`turn`). Only a scene whose cuts all name a set-up is checked: until then its plan is not written. */
export function sceneTurnIssues(segs, input) {
  const out = [];
  const byScene = new Map();
  for (const s of segs ?? []) { if (!byScene.has(s?.scene)) byScene.set(s?.scene, []); byScene.get(s?.scene).push(s); }
  for (const [scene, list] of byScene) {
    const cuts = list.flatMap((s) => s?.cuts ?? []);
    if (!cuts.length || !cuts.every((c) => clean(c?.setup))) continue;
    const served = new Set(cuts.map((c) => c.turn).filter((t) => t != null));
    for (const t of directionOf(input, scene)?.turns ?? []) {
      if (!served.has(t.beat)) out.push(`${list[0].id}: scene ${scene} turns at beat ${t.beat} (${clean(t.what).slice(0, 80)}) and no cut says turn: ${t.beat}. Mark the cut that lets the viewer see the change`);
    }
  }
  return out;
}
