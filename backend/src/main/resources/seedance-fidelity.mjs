// ĐỘ PHỦ KỊCH BẢN cho nhánh Seedance (app PAM Studio, không thuộc engine; 13/12/2026). Cùng dạng kết quả với fidelity.mjs (nhánh Omni):
// mỗi segment của phim (segments/<SEG>/segment.json) kèm các beat kịch bản nó phủ (work/script.json) và prompt của clip chứa nó
// (export/image-en/clips/<A+B>/prompt.txt, hoặc export/image-en/<SEG>/prompt.txt). Chữ trên màn hình (SUPER: / TEXT: / chuỗi trong ngoặc
// sau từ chỉ chữ) phải có nguyên văn trong prompt của cùng cảnh. Chỉ đọc, không sửa gì của engine.
//
//   node seedance-fidelity.mjs <films/slug dir> <out.json>
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [FILM, OUT] = process.argv.slice(2);
const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));
const fold = (s) => String(s ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[‘’ʼ]/g, "'").replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const script = readJson(join(FILM, 'work', 'script.json'));
const sceneOf = new Map(script.scenes.map((s) => [s.key, s]));

// prompt theo segment: clip chứa segment (id clip = các segment nối bằng "+")
const exp = join(FILM, 'export', 'image-en');
const promptOf = new Map(); const clipOf = new Map();
const readPrompt = (d) => { const f = join(d, 'prompt.txt'); return existsSync(f) ? readFileSync(f, 'utf8').trim() : null; };
// Clip ghép nhiều segment (18/12/2026): prompt có từng khối "SCENE n — …" theo thứ tự segment. Người chấm chỉ xem khối của segment
// mình, không thì cảnh của segment kia trong cùng clip bị chấm nhầm thành "thêm sự việc" (phim test-test: 3 chỗ báo nhầm, app dừng).
function sceneParts(t, n) {
  // "SCENE 1 — …" mở clip; các cảnh sau mở bằng "HARD CUT at 8s to …: SCENE 2 — …"
  const marks = [...t.matchAll(/^(?:HARD CUT[^\n]*?: )?SCENE (\d+) [—-]/gm)];
  if (marks.length !== n) return null;
  return marks.map((m, i) => t.slice(m.index, i + 1 < n ? marks[i + 1].index : t.length).trim());
}
// clips.json là danh sách clip hiện hành (thư mục clips/ có thể còn prompt cũ của lần gộp trước)
const clipList = existsSync(join(FILM, 'clips.json')) ? (readJson(join(FILM, 'clips.json')).clips ?? []) : null;
if (clipList) for (const c of clipList) {
  const t = readPrompt(join(exp, 'clips', c.clip)) ?? (c.segments.length === 1 ? readPrompt(join(exp, c.clip)) : null);
  if (t == null) continue;
  const parts = c.segments.length > 1 ? sceneParts(t, c.segments.length) : null;
  c.segments.forEach((seg, i) => {
    promptOf.set(seg, parts ? `(Part ${i + 1} of packed clip ${c.clip}: only this segment's own scene; the clip's other scenes belong to the other segments.)\n${parts[i]}` : t);
    clipOf.set(seg, c.clip);
  });
}
else if (existsSync(join(exp, 'clips'))) for (const c of readdirSync(join(exp, 'clips'))) {
  const t = readPrompt(join(exp, 'clips', c));
  if (t == null) continue;
  for (const seg of c.split('+')) { promptOf.set(seg, t); clipOf.set(seg, c); }
}
if (existsSync(exp)) for (const d of readdirSync(exp)) {
  if (d === 'clips' || promptOf.has(d)) continue;
  const t = readPrompt(join(exp, d));
  if (t != null) { promptOf.set(d, t); clipOf.set(d, d); }
}

export function onScreen(beat) {
  const out = [];
  if (beat.onscreen_text) out.push(beat.onscreen_text);
  const text = String(beat.text ?? '');
  for (const m of text.matchAll(/\b(?:TEXT(?:\s+MESSAGE)?|ON[ -]SCREEN|SCREEN TEXT|CAPTION|HEADLINE|EMAIL|SUBJECT)\b[^:\n]{0,80}:\s*(.+)$/gim)) {
    const body = m[1].trim();
    const q = [...body.matchAll(/[“"]([^”"]{2,400})[”"]/g)].map((x) => x[1]);
    if (q.length) out.push(...q); else out.push(body.replace(/[.”"]+$/, ''));
  }
  for (const m of text.matchAll(/[“"]([^”"]{2,400})[”"]/g)) {
    const before = text.slice(Math.max(0, m.index - 80), m.index);
    if (/\b(text|message|messages|texts|post|posted|headline|notice|email|e-mail|screen|caption|title|titled|reads?|says|sign|banner|cover|label|slide|notification|comment|comments|typed|types|writes|written)\b/i.test(before)) out.push(m[1]);
  }
  const uniq = [];
  for (const t of out.map((x) => x.trim().replace(/^[“"]|[”"]$/g, '')).filter((x) => fold(x))) if (!uniq.some((u) => fold(u) === fold(t))) uniq.push(t);
  return uniq.filter((t) => !uniq.some((u) => u !== t && fold(u).includes(fold(t))));
}

const segDir = join(FILM, 'segments');
const segs = existsSync(segDir) ? readdirSync(segDir).filter((d) => existsSync(join(segDir, d, 'segment.json'))) : [];
const order = script.scenes.map((s) => s.key);
const rows = segs.map((d) => readJson(join(segDir, d, 'segment.json')))
  .sort((a, b) => order.indexOf(a.scene) - order.indexOf(b.scene) || a.beats[0] - b.beats[0]);
const segments = rows.map((sg, i) => {
  const sc = sceneOf.get(sg.scene);
  const [a, b] = sg.beats;
  const beats = (sc?.beats ?? []).filter((x) => x.n >= a && x.n <= b).map((x) => ({
    n: x.n, kind: x.kind, who: x.speakerLabel ?? '', text: x.text, direction: x.parenthetical ?? '', onscreen_text: x.onscreen_text ?? undefined,
  }));
  return { order: i + 1, id: sg.segment, clip: clipOf.get(sg.segment) ?? '', scene: sg.scene, heading: sc?.heading ?? '',
    planFile: `segments/${sg.segment}/shots.json`, beats, prompt: promptOf.get(sg.segment) ?? '' };
});

const textMissing = [];
let textTotal = 0;
for (const s of segments) for (const bt of s.beats) {
  if (bt.kind !== 'action') continue;
  for (const t of onScreen(bt)) {
    textTotal++;
    const want = fold(t);
    const found = segments.some((o) => o.scene === s.scene && fold(o.prompt).includes(want));
    if (!found && !textMissing.some((x) => x.scene === s.scene && fold(x.text) === want)) textMissing.push({ order: s.order, id: s.id, scene: s.scene, beat: bt.n, planFile: s.planFile, text: t });
  }
}
writeFileSync(OUT, JSON.stringify({ film: FILM, segments, textTotal, textMissing }));
console.log(JSON.stringify({ ok: true, segments: segments.length, textTotal, textMissing: textMissing.length }));
