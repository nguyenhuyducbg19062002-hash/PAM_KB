// ĐỘ PHỦ KỊCH BẢN (app PAM Studio, không thuộc engine; 13/12/2026): gom cho từng segment đã dựng các beat kịch bản nó phủ + prompt của nó,
// và khóa CHỮ TRÊN MÀN HÌNH bằng máy (tin nhắn, email, tiêu đề, biển, bìa hồ sơ… mà kịch bản ghi nguyên văn phải có nguyên văn trong prompt).
// Chẩn đoán IDEA_01_09_12 (docs/qa/do-phu-IDEA_01_09_12/CHAN-DOAN.md): thoại 100% nhưng 24% hành động và 24 chữ trên màn hình rơi ở bước plan,
// vì gate beat-coverage của engine chỉ kiểm SỐ beat được nhận, không kiểm prompt có tả beat đó không.
// Chỉ đọc engine (import lettering.mjs như dialogue-lock.mjs import parse-source.mjs), không sửa.
//
//   node fidelity.mjs <engine-root> <film> <out.json>
// Ghi out.json: { segments: [{ order, id, scene, planFile, beats: [{ n, kind, who, text, direction }], prompt }], textMissing: [...] }
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [ROOT, FILM, OUT] = process.argv.slice(2);
const ws = join(ROOT, `production-${FILM}`);
const vf = join(ws, 'video-full');
const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));
let letteringSpans = () => [];
try {
  ({ letteringSpans } = await import(pathToFileURL(join(ROOT, 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts', 'lettering.mjs')).href));
} catch { /* engine cũ không có lettering.mjs: chỉ dùng mẫu TEXT: bên dưới */ }

const input = readJson(join(vf, 'input.json'));
const sceneOf = new Map((input.scenes ?? []).map((s) => [s.id ?? s.key, s]));

// file plan chứa segment (để giao sửa đúng file)
const planDir = join(ws, 'planning', 'full-plan');
const planOf = new Map();
if (existsSync(planDir)) for (const f of readdirSync(planDir).filter((x) => x.endsWith('.mjs'))) {
  const t = readFileSync(join(planDir, f), 'utf8');
  for (const m of t.matchAll(/seedId:\s*['"`]([A-Z0-9-]+)['"`]/g)) planOf.set(m[1], `planning/full-plan/${f}`);
}

const fold = (s) => String(s ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[‘’ʼ]/g, "'").replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** chữ trên màn hình của một beat hành động */
export function onScreen(text) {
  const out = [];
  for (const s of letteringSpans(text)) if (s.kind === 'text') out.push(s.text);
  // "TEXT: …", "TEXT MESSAGE (…): …", "ON SCREEN: …" (KB biên kịch hay viết dạng này; lettering.mjs không coi chữ TEXT là từ dẫn)
  for (const m of String(text).matchAll(/\b(?:TEXT(?:\s+MESSAGE)?|ON[ -]SCREEN|SCREEN TEXT|CAPTION|HEADLINE|EMAIL|SUBJECT)\b[^:\n]{0,80}:\s*(.+)$/gim)) {
    const body = m[1].trim();
    const q = [...body.matchAll(/[“"]([^”"]{2,400})[”"]/g)].map((x) => x[1]);
    if (q.length) out.push(...q); else out.push(body.replace(/[.”"]+$/, ''));
  }
  // chuỗi trong ngoặc kép đi sau từ chỉ chữ / màn hình (tin nhắn, bài đăng, thông báo…)
  for (const m of String(text).matchAll(/[“"]([^”"]{2,400})[”"]/g)) {
    const before = String(text).slice(Math.max(0, m.index - 80), m.index);
    if (/\b(text|message|messages|texts|post|posted|headline|notice|email|e-mail|screen|caption|title|titled|reads?|says|sign|banner|cover|label|slide|notification|comment|comments|typed|types|writes|written)\b/i.test(before)) out.push(m[1]);
  }
  // chuỗi trong ngoặc kép là chữ thật; đoạn dài (dạng "message: … tới hết beat") chứa ngoặc kép thì bỏ, giữ các chuỗi trong ngoặc
  const quoted = [...String(text).matchAll(/[“"]([^”"]{2,400})[”"]/g)].map((x) => fold(x[1]));
  const keep = out.map((x) => x.trim().replace(/^[“"]|[”"]$/g, '')).filter((x) => fold(x))
    .filter((x) => quoted.includes(fold(x)) || !quoted.some((q) => fold(x).includes(q) && fold(x) !== q));
  const uniq = [];
  for (const t of keep) if (!uniq.some((u) => fold(u) === fold(t))) uniq.push(t);
  return uniq.filter((t) => !uniq.some((u) => u !== t && fold(u).includes(fold(t))));
}

const dirs = existsSync(vf) ? readdirSync(vf).filter((d) => /^\d+$/.test(d)).sort((a, b) => Number(a) - Number(b)) : [];
const segments = [];
for (const d of dirs) {
  const sj = join(vf, d, 'source.json');
  if (!existsSync(sj)) continue;
  const src = readJson(sj);
  const pf = [join(vf, d, 'prompt.txt'), join(vf, d, 'prompt.DRAFT-GATE-FAILED.txt')].find((f) => existsSync(f));
  const prompt = pf ? readFileSync(pf, 'utf8').trim() : '';
  const sc = sceneOf.get(src.scene);
  const [a, b] = src.sourceBeats ?? [1, 0];
  const beats = (sc?.beats ?? []).filter((x) => x.n >= a && x.n <= b).map((x) => ({
    n: x.n, kind: x.kind, who: x.speakerLabel ?? x.speaker ?? '', text: x.text,
    direction: [x.parenthetical, x.deliveryNote].filter(Boolean).join('; '),
  }));
  segments.push({ order: src.position ?? Number(d), id: src.segmentId, scene: src.scene, heading: src.heading ?? '', planFile: planOf.get(src.segmentId) ?? '', beats, prompt });
}

// khóa chữ trên màn hình: chữ của beat phải có nguyên văn (bỏ qua hoa thường / dấu câu) trong prompt của segment phủ beat đó,
// hoặc của một segment khác cùng cảnh (chữ có thể hiện ở segment kế).
// 18/12/2026 (kịch bản đi trước): chữ trên ĐIỆN THOẠI / MÀN HÌNH không bao giờ nằm trong prompt — gate screen-words của engine chỉ cho tả ánh
// sáng màn hình (model vẽ chữ máy sai) và khâu dựng ghép chữ theo Cho dựng/CHU-MAN-HINH.csv. Trước đây máy kiểm này vẫn đòi chữ đó trong prompt,
// nên plan đúng luật engine bị gửi trả, sửa xong lại trượt gate: vòng sửa không bao giờ hết. Giờ chữ màn hình ghi ra planning/screen-text.json
// (EditorSheets gộp vào CHU-MAN-HINH.csv); chỉ chữ có thật trong cảnh (giấy, biển, thẻ, bìa hồ sơ) còn bị khóa nguyên văn.
const DEVICE = /\b(?:phones?|cell(?:phone)?|smartphone|screens?|laptop|monitor|tablet|ipad|computer|tv|television|text(?:s|ed| message)?|messages?|e-?mails?|inbox|notifications?|app|dms?|chat|caption|super|subtitles?|on[- ]screen)\b/i;
export function onDevice(beatText, t) {
  const at = String(beatText).indexOf(t);
  const ctx = at >= 0 ? String(beatText).slice(Math.max(0, at - 100), at) : String(beatText);
  return DEVICE.test(ctx);
}
const textMissing = [];
const screenText = [];
let textTotal = 0;
for (const s of segments) for (const bt of s.beats) {
  if (bt.kind !== 'action') continue;
  for (const t of onScreen(bt.text)) {
    textTotal++;
    const want = fold(t);
    if (onDevice(bt.text, t)) {
      if (!screenText.some((x) => x.scene === s.scene && fold(x.text) === want)) screenText.push({ order: s.order, id: s.id, scene: s.scene, beat: bt.n, text: t });
      continue;
    }
    const found = segments.some((o) => o.scene === s.scene && fold(o.prompt).includes(want));
    if (!found && !textMissing.some((x) => x.scene === s.scene && fold(x.text) === want)) textMissing.push({ order: s.order, id: s.id, scene: s.scene, beat: bt.n, planFile: s.planFile, text: t });
  }
}

if (OUT) {
  writeFileSync(OUT, JSON.stringify({ film: FILM, segments, textTotal, textMissing, screenText }));
  if (existsSync(join(ws, 'planning'))) writeFileSync(join(ws, 'planning', 'screen-text.json'), JSON.stringify({ film: FILM, screenText }, null, 1));
  console.log(JSON.stringify({ ok: true, segments: segments.length, textTotal, textMissing: textMissing.length, screenText: screenText.length }));
}
