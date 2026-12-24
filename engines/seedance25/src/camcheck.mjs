// Space first (space3d v1, PAM Studio 2026-12-18): the eye check of camera view images.
// docs/PHAN-TICH-ANH-GOC-QUAY-2026-12-18.md (THE FLOWER SHOP test): about half of the camera views came back wrong —
// the camera pulled back to the primary / secondary view, mirrored, or with a window the room does not have — and
// every one was bound to its clips. Like a board's topology check (resolver boardGate), each camera view file now
// gets a PASS / FAIL record by eye, keyed by its sha256; a FAIL file is never bound to a clip (the clip keeps its
// location board and the 3D model), and the app sends it back to Studio Tool to be made again.
//
//   node src/cli.mjs camcheck films/<slug>     writes work/CAMERA-CHECK.md + work/camera-check-todo.json, prints JSON
//
// Records: work/camera-checks/*.json, each an array of {id, sha256, verdict: "PASS" | "FAIL", reason}. Several files
// so parallel checkers never write the same file; the last record of an (id, sha256) wins.
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const DIR = (filmDir) => join(filmDir, 'work', 'camera-checks');
const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'webp'];
export const MAX_FAILS = 3; // a view that failed this many different files is not sent back again: it stays unbound

export function loadChecks(filmDir) {
  const out = new Map(); const dir = DIR(filmDir);
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    let list; try { list = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { continue; }
    for (const r of Array.isArray(list) ? list : list?.records || []) {
      if (!r?.id || !r?.sha256 || !['PASS', 'FAIL'].includes(r.verdict)) continue;
      out.set(`${r.id.toLowerCase()}|${r.sha256}`, { id: r.id, sha256: r.sha256, verdict: r.verdict, reason: String(r.reason || '') });
    }
  }
  return out;
}
export const checkOf = (checks, id, sha) => checks.get(`${String(id).toLowerCase()}|${sha}`) || null;
export const failCount = (checks, id) => [...checks.values()].filter((r) => r.id.toLowerCase() === String(id).toLowerCase() && r.verdict === 'FAIL').length;

const sha256 = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
function fileOf(dir, id) {
  if (!existsSync(dir)) return null;
  const want = id.toLowerCase();
  const f = readdirSync(dir).find((x) => { const m = x.match(/^(.+)\.([a-z]+)$/i); return m && IMAGE_EXT.includes(m[2].toLowerCase()) && m[1].toLowerCase() === want; });
  return f ? join(dir, f) : null;
}
// The facts a checker compares the picture with, taken from the camera view's own prompt (envCameraPrompt).
// The two board views (PAM 2026-12-20, LAST ORBIT: the secondary came back as the primary mirrored and every camera
// view took its look from it) use "Camera: …" / "In this panel, from left to right: …" words.
function facts(prompt) {
  const cam = (prompt.match(/CAMERA: (.*?)(?: Put yourself| ONE photograph)/) || prompt.match(/Camera: (.*?)(?: SPACE SOURCE:| DESIGN SOURCE:| ONE photograph| In this panel| THE PLACE:)/) || [])[1] || '';
  const inFrame = (prompt.match(/(IN FRAME, from left to right: .*?\.(?= Everything else| No | The light|$)|In this panel, from left to right: .*?\.(?= Not in this panel| THE PLACE| Keep| No |$)|No landmark of the place is in this frame[^.]*\.)/) || [])[1] || '';
  const out = (prompt.match(/(Not in this panel: .*?\.)(?= THE PLACE| Keep| No |$)/) || [])[1] || '';
  return { camera: cam.trim(), inFrame: [inFrame.trim(), out.trim()].filter(Boolean).join(' ') };
}
const BOARD_VIEW = /\.(primary|secondary)$/i;
// The app syncs the board steps (.space, .primary, .secondary, .plan) to board-work/, every other image to references/.
const imageOf = (filmDir, id) => fileOf(join(filmDir, BOARD_VIEW.test(id) ? 'board-work' : 'references'), id);

/** The camera views that have a file and no record for that file, with what to compare them with. */
export function cameraCheckTodo(filmDir) {
  const bp = join(filmDir, 'reference-prompts', 'BOARD-PROMPTS.json');
  if (!existsSync(bp)) return { items: [], checked: 0, missing: 0 };
  const rows = (JSON.parse(readFileSync(bp, 'utf8')).rows || []).filter((r) => r.kind === 'camera view'
    || (BOARD_VIEW.test(r.reference_id || '') && ['environment master', 'environment second view'].includes(r.kind)));
  const checks = loadChecks(filmDir); const items = []; let checked = 0; let missing = 0;
  for (const r of rows) {
    const img = imageOf(filmDir, r.reference_id);
    if (!img) { missing++; continue; }
    const sha = sha256(img);
    if (checkOf(checks, r.reference_id, sha)) { checked++; continue; }
    const plan = (r.inputs || []).find((i) => /\.plan$/.test(i.id))
      || (existsSync(join(filmDir, 'board-work', `${r.reference_id}.plan.png`)) ? { id: `${r.reference_id}.plan` } : null);
    const space = (r.inputs || []).find((i) => /\.space$/.test(i.id));
    items.push({ id: r.reference_id, sha256: sha, image: img.slice(filmDir.length + 1).replace(/\\/g, '/'),
      plan: plan ? `board-work/${plan.id}.png` : null, space: space ? `board-work/${space.id}.png` : null,
      fails_before: failCount(checks, r.reference_id), ...facts(r.prompt || '') });
  }
  return { items, checked, missing };
}

export function cameraCheckBrief(items) {
  return `# Camera view check (space3d)

For each item: open the IMAGE, the PLAN and the 3D MODEL with the Read tool (paths are relative to this film folder) and
decide whether the image is that camera's view of that room. Items named <LOC>.primary / <LOC>.secondary are the two
board views every camera view takes its look from: check them as strictly (a mirrored board view flips every view made
from it). The plan is a top view: north at the top (N), grey dots
are the fixed objects, the red dot is the camera, the red wedge is what its lens sees. The 3D model shows the room
from high above its south side with N, S, W, E printed around it.

FAIL only for one of these (say which, in a few words, in "reason"):
- WRONG DIRECTION: the picture looks along another wall than the wedge (e.g. it repeats the straight-on north view
  while the camera looks north-west).
- MIRRORED: an object of the IN FRAME / "In this panel" list is on the other side (left / right) of where the list puts
  it, or an object the "Not in this panel" list keeps out of frame fills the picture (e.g. the window in front of a
  camera that stands at that window and looks away from it).
- WRONG ROOM: a door, window or large fixed object that the room does not have there, or the IN FRAME list's main
  objects are missing.
- NOT A PHOTO: people, text, a grid or a diagram instead of a photograph of the empty room.
Everything else PASSES: framing a little wider or tighter than the lens, the image shape (square or 16:9; the image
tool sets it), light, small props, style.

Write ONE JSON file work/camera-checks/<your batch name>.json: an array of {"id", "sha256", "verdict": "PASS"|"FAIL",
"reason"} with one entry for every item of your batch (copy id and sha256 exactly). Write nothing else.

${items.map((x, k) => `## ${k + 1}. ${x.id}
- sha256: ${x.sha256}
- IMAGE: ${x.image}
- PLAN: ${x.plan ?? '(none)'}
- 3D MODEL: ${x.space ?? '(none)'}
- CAMERA: ${x.camera}
- ${x.inFrame}`).join('\n\n')}
`;
}

export function writeCameraCheck(filmDir) {
  const t = cameraCheckTodo(filmDir);
  mkdirSync(join(filmDir, 'work'), { recursive: true });
  mkdirSync(DIR(filmDir), { recursive: true });
  writeFileSync(join(filmDir, 'work', 'camera-check-todo.json'), JSON.stringify(t.items, null, 1));
  writeFileSync(join(filmDir, 'work', 'CAMERA-CHECK.md'), cameraCheckBrief(t.items));
  // FAIL records whose file is still in references/: the app sends them back to Studio Tool (until MAX_FAILS)
  const checks = loadChecks(filmDir); const redo = [];
  for (const r of checks.values()) {
    if (r.verdict !== 'FAIL') continue;
    const img = imageOf(filmDir, r.id);
    if (img && sha256(img) === r.sha256 && failCount(checks, r.id) < MAX_FAILS) redo.push({ id: r.id, reason: r.reason });
  }
  return { todo: t.items.length, checked: t.checked, missing: t.missing, redo, brief: 'work/CAMERA-CHECK.md' };
}
