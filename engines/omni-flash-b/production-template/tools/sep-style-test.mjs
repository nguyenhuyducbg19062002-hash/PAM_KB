#!/usr/bin/env node
// Prompt kiểu của sếp (THE LAST KEY) + segment 15 s = 14 s nội dung + 1 s giữ (PAM 11/12/2026):
//   S1 sepStyle: đủ nhãn theo thứ tự (Audio / Requested duration / [0- / Throughout), không còn tiêu đề PAM, giữ nguyên dòng thoại, mốc giờ, Camera position, Held composition
//   S2 khung giữ cuối có mốc giờ riêng [14-15s]; câu thoại đọc được bằng đúng regex của khóa thoại (dialogue-lock.mjs)
//   S3 luật riêng của segment (trang phục, cửa, miệng…) được giữ trong Throughout; câu cố định của PAM thì bỏ
//   S4 slimPrompt đo 5.000 ký tự trên bản đã đổi kiểu (opts.measure)
//   S5 ghim segment-length fillContent → fillContentSeconds 14; sai kiểu bị từ chối
//   node tools/sep-style-test.mjs

import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(TOOLS, '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts');
const imp = (f) => import(pathToFileURL(join(SKILL, f)).href);
const { sepStyle, sepStyleOn, SEP_LABELS } = await imp('sepstyle.mjs');
const { slimPrompt, flatLength } = await imp('declared.mjs');
const { segmentLengthIssues, segmentLengthParams } = await imp('protocol.mjs');

let checks = 0;
const failures = [];
const eq = (a, b, msg) => { checks += 1; if (JSON.stringify(a) !== JSON.stringify(b)) failures.push(`${msg}\n    got:      ${JSON.stringify(a)}\n    expected: ${JSON.stringify(b)}`); };
const ok = (c, msg) => { checks += 1; if (!c) failures.push(msg); };

const PAM = `GENERATION GOAL

Cinematic live-action micro-drama, 16:9; the supplied images are the authoritative look of each person, place and object, not starting frames.
Requested duration: 15 seconds.


REFERENCE BINDING
@CHAR-MARCUS = Marcus (man, 36 years old): deep brown skin, short black hair; wearing faded navy work shirt, dark jeans, brown work boots.
@CHAR-RACHEL = Rachel (woman, 33 years old): fair skin, long blonde hair; wearing camel coat, cream blouse, black heels.
@LOC-STERLING-FLOOR = Sterling Motor Works service floor.
@PROP-TOOLBOX = battered red toolbox.


SCENE STATE
In the service floor in the late morning, Marcus stands at the workbench, Rachel by the Mustang.
Dramatic intent: Rachel threatens to fire Marcus as he walks out.


TIMELINE

[0-6s]
Shot size: Medium shot
Camera position: at eye level just inside the bay door, looking at Marcus
Composition: Marcus with the toolbox, the lifts behind him
Action: Marcus walks toward the open bay door with the toolbox.
From the last shot: Marcus is at the open bay door with the back to the room, on the way out; here Marcus stops and turns back to face the room, on screen, before anything else; Marcus never walks in from the open bay door.

[6-14s]
Shot size: Close-up
Camera position: at face height, looking at Rachel
Composition: Rachel close in the centre
Action: Rachel raises her voice across the floor.
Performance:
- Rachel: her chin lifts, the smile thin
Dialogue:
- Rachel, voice bright and clipped, raised for the room: "Walk out that door and you're fired."

[final hold]
Held composition: Rachel's chin up, eyes on the door.
Hold this shot to the end: no new cut, action, speech or camera move.


PERFORMANCE

One readable expression per beat that agrees with the voice; speakers sound different; no comedy or mugging.


CAMERA
Every shot is a static locked-off camera unless its block names a camera movement.

Use only the cuts, actions and speech written here; each block is a hard cut.


AUDIO

Natural ambience only, no music or narration. Each written line is spoken once, by its speaker; the directions are never read aloud; nobody else speaks or mouths words.
Scene ambience: fluorescent hum over the bays, cold wind through the open door.


CONSTRAINTS

Keep each reference's face, hair, body and complete outfit exactly, no wardrobe change; do not swap or merge people or invent characters.
No subtitles or overlaid text; text physically on a prop or screen may appear.
DOORS: a door moves only when the hand written in the TIMELINE pushes or pulls it at its handle.`;

/* S1 */
const out = sepStyle(PAM);
const flat = out.replace(/\s+/g, ' ');
let at = 0;
for (const l of SEP_LABELS) { const k = flat.indexOf(l, at); ok(k >= 0, `S1 label ${l} missing or out of order`); if (k >= 0) at = k + l.length; }
ok(!/^(?:GENERATION GOAL|REFERENCE BINDING|SCENE STATE|TIMELINE|PERFORMANCE|CAMERA|AUDIO|VISUAL|CONSTRAINTS)$/m.test(out), 'S1 no PAM headings left');
ok(out.startsWith('@CHAR-MARCUS = Marcus'), 'S1 opens on the reference lines (Ark Studio reads the @ids)');
ok(/\(Person image: one person, one look, shown once; ignore its background; place image: location only, no people; object image: that object only; images are looks, not start frames\.\)/.test(out), `S1 what each image is for: ${out.split('\n').find((l) => l.startsWith('('))}`);
ok(/^\[0-6s\] Shot 1: Medium shot\.$/m.test(out) && /^\[6-14s\] Shot 2: Close-up\.$/m.test(out), 'S1 shots numbered with their size');
ok(/^Camera position: at eye level just inside the bay door/m.test(out), 'S1 Camera position keeps its label');
ok(/^From the last shot: Marcus is at the open bay door/m.test(out), 'S1 the exit-turn line stays in its shot');
ok(/Live-action drama, 16:9, 2 hard-cut shots, then a 1s held end frame\. Requested duration: 15 seconds\./.test(out), 'S1 what the clip is');
ok(/Dramatic intent: Rachel threatens/.test(out), 'S1 the scene state stays');

/* S2 */
ok(/^\[14-15s\] Held end frame\. Held composition: Rachel's chin up, eyes on the door\. Same camera and people to the end/m.test(out), 'S2 held end frame with its own time range');
const lock = [];
for (const block of flat.split(/\bDialogue:\s*/).slice(1)) { const body = block.split(/\s\[(?:\d|final hold)/)[0]; for (const m of body.matchAll(/(?:^|\s)- ([^"]{1,1500}?): "([^"]+)"/g)) lock.push(m[2]); }
eq(lock, ["Walk out that door and you're fired."], 'S2 the dialogue lock reads the line verbatim');

/* S3 */
ok(/Throughout: static camera unless a shot names a move;.* DOORS: a door moves only when the hand written in the TIMELINE pushes or pulls it at its handle\. Ambience: fluorescent hum over the bays, cold wind through the open door\. Real skin texture, natural real-time movement\.$/.test(flat), `S3 the segment's own rules and the ambience in Throughout: ${flat.slice(flat.indexOf('Throughout'))}`);
ok(!/Natural ambience only, no music or narration\.|Every shot is a static locked-off camera|Keep each reference's face, hair, body and complete outfit exactly, no wardrobe change/.test(out), 'S3 the fixed PAM sentences are replaced');
ok(flatLength(out) < flatLength(PAM), `S3 the owner's layout is shorter than the PAM one (${flatLength(out)} vs ${flatLength(PAM)})`);
ok(sepStyleOn({ promptStyle: 'sep' }) && !sepStyleOn({}), 'S3 the pin');

/* S4 */
{
  const long = PAM.replace('Action: Rachel raises her voice across the floor.', `Action: Rachel raises her voice across the floor, ${'her hand cutting the air once more, '.repeat(60)}and stops.`);
  const max = flatLength(sepStyle(long)) - 200;
  const plain = slimPrompt(long, { maxChars: max });
  const measured = slimPrompt(long, { maxChars: max, measure: sepStyle });
  ok(flatLength(sepStyle(measured)) <= flatLength(sepStyle(plain)), 'S4 the budget pass measures the delivered layout');
}

/* S5 */
{
  const pin = { segmentLength: 1, maxSegmentSeconds: 15, maxContentSeconds: 14, wholeSeconds: true, fillContent: true };
  eq(segmentLengthIssues(pin), [], 'S5 the template pin is valid');
  const p = segmentLengthParams({ segmentLength: pin });
  eq([p.fillContentSeconds, p.maxSegmentSeconds, p.maxContentSeconds], [14, 15, 14], 'S5 fillContent: 14s of content in a 15s clip');
  eq(segmentLengthParams({ segmentLength: { ...pin, fillContent: false } }).fillContentSeconds, undefined, 'S5 fillContent false: as before');
  ok(segmentLengthIssues({ ...pin, fillContent: 'yes' }).some((x) => /fillContent must be true or false/.test(x)), 'S5 a wrong value is refused');
}

if (failures.length) { console.log(`SEP STYLE TEST: ${failures.length} of ${checks} checks FAILED`); for (const f of failures) console.log(`  - ${f}`); process.exit(1); }
console.log(`SEP STYLE TEST: all ${checks} checks pass`);
