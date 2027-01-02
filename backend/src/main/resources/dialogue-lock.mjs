// KHÓA THOẠI (app PAM Studio, không thuộc engine; cùng bản với Script-Studio-2): câu thoại giao đi phải đúng NGUYÊN VĂN kịch bản người dùng đã duyệt.
// Kịch bản gốc = input-<phim>/original (app chép từ kịch bản của dự án, Claude không được ghi vào đó). Đọc bằng CHÍNH bộ đọc của engine
// (production-template/tools/parse-source.mjs, chỉ import, không sửa), nên "câu thoại" ở đây đúng là câu engine đưa vào prompt.
//
//   node dialogue-lock.mjs <engine-root> <film> copy      bản sao input-<phim>/ (Claude làm việc trên đó) có đổi / bỏ / thêm câu thoại nào không
//   node dialogue-lock.mjs <engine-root> <film> deliver   + mọi câu trong file giao (FINAL_VIDEO_PROMPTS.txt, voice-overlay) đúng nguyên văn,
//                                                          và mọi câu của kịch bản đều có mặt
// In ra JSON { ok, lines, changedInCopy[], notInScript[], missing[], review[] }.
//  - KHÓA CỨNG (ok=false): câu của nhân vật trong characters.md và giọng đọc (nội tâm / dẫn chuyện).
//  - CHỈ BÁO (review[]): câu có cue chưa gán vai trong kịch bản gốc — vai phụ, hoặc dòng hành động bộ đọc tưởng là thoại
//    ("CLOSE ON THE PLAQUE: …"); Claude được viết lại dòng hành động, nên chỉ đưa ra cho người duyệt xem.
// So sánh PHÂN BIỆT hoa thường; chỉ bỏ qua khoảng trắng và KIỂU dấu nháy (' ‘ ’ " “ " coi là một): prompt bao câu thoại bằng "…", nên một câu có
// ngoặc kép bên trong ("by Friday") phải giao dưới dạng ‘by Friday’ — chữ không đổi (PAM test the-spare-key 08/12/2026: báo nhầm câu này).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [ROOT, FILM, MODE = 'deliver'] = process.argv.slice(2);
const { run } = await import(pathToFileURL(join(ROOT, 'production-template', 'tools', 'parse-source.mjs')).href);
// Một cặp nháy bọc trọn câu (GRACE: "…") là cách viết kịch bản, không phải chữ của câu: bước FIX của engine đòi bỏ nó, nên bỏ ở cả hai bên trước khi so.
const unwrap = (s) => (s.length > 2 && s.startsWith("'") && s.endsWith("'") ? s.slice(1, -1).trim() : s);
// Dấu đầu và dấu cuối chưa chắc là một cặp, và câu chia nhiều shot thì mỗi mảnh giữ một dấu: bản bỏ nháy chỉ dùng để so bằng nhau, tìm mảnh thì dùng bản còn nguyên (raw).
const plain = (s) => String(s ?? '').normalize('NFC').replace(/[‘’“”"]/g, "'").replace(/\s+/g, ' ').trim();
const both = (s) => ({ text: unwrap(plain(s)), raw: plain(s) });
/** mảnh nằm trong câu, kể cả khi mảnh tự bọc thêm một cặp nháy; trả về đúng đoạn chữ khớp */
const found = (raw, piece) => [piece.raw, piece.text].find((p) => p && raw.includes(p));
const letters = (s) => s.replace(/[^\p{L}\p{N}]+/gu, '');

/** câu nói (line) + giọng đọc (voice) theo thứ tự kịch bản; locked = người nói là nhân vật / giọng đọc */
function spoken(dir) {
  const d = run({ write: false, dir });
  const out = [];
  for (const sc of d.scenes ?? []) for (const b of sc.beats ?? []) {
    if (b.kind !== 'line' && b.kind !== 'voice') continue;
    out.push({ scene: sc.key, who: b.speakerLabel ?? b.speaker ?? '', ...both(b.text), locked: b.kind === 'voice' || !b.speakerUnmapped });
  }
  return out;
}
/** a − b theo số lần xuất hiện của text (giữ thứ tự của a) */
function minus(a, b) {
  const left = new Map();
  for (const x of b) left.set(x.text, (left.get(x.text) ?? 0) + 1);
  return a.filter((x) => { const n = left.get(x.text) ?? 0; if (n > 0) { left.set(x.text, n - 1); return false; } return true; });
}

const original = spoken(join(ROOT, `input-${FILM}`, 'original'));
const report = { ok: true, lines: original.filter((o) => o.locked).length, changedInCopy: [], notInScript: [], missing: [], review: [] };

// 1) bản sao làm việc: so theo câu (không theo vị trí, để một dòng hành động được viết lại không làm lệch cả dây)
const copyDir = join(ROOT, `input-${FILM}`);
if (existsSync(join(copyDir, 'original'))) {
  const copy = spoken(copyDir);
  const gone = minus(original, copy);   // câu gốc không còn nguyên văn trong bản sao
  const added = minus(copy, original);  // câu trong bản sao không có trong gốc
  const addedLocked = added.filter((c) => c.locked);
  for (const g of gone) {
    // ghép với câu mới cùng cảnh + cùng người nói (nếu có) để người duyệt thấy "gốc → bản sao"
    const i = addedLocked.findIndex((c) => c.scene === g.scene && c.who === g.who);
    const c = i >= 0 ? addedLocked.splice(i, 1)[0] : null;
    const item = { scene: g.scene, who: g.who, original: g.text, copy: c?.text ?? null };
    (g.locked ? report.changedInCopy : report.review).push(item);
  }
  for (const c of addedLocked) report.changedInCopy.push({ scene: c.scene, who: c.who, original: null, copy: c.text });
}

if (MODE === 'deliver') {
  // 2) câu trong file giao
  const delivered = [];
  const finalTxt = join(ROOT, 'output', FILM, 'FINAL_VIDEO_PROMPTS.txt');
  if (existsSync(finalTxt)) {
    readFileSync(finalTxt, 'utf8').split(/\r?\n/).forEach((row, i) => {
      const seg = row.match(/^(\d+)\./)?.[1] ?? String(i + 1);
      // mỗi khối "Dialogue:" chạy tới mốc shot kế tiếp "[a-bs]" / "[final hold]" hoặc hết prompt
      for (const block of row.split(/\bDialogue:\s*/).slice(1)) {
        const body = block.split(/\s\[(?:\d|final hold)/)[0];
        for (const m of body.matchAll(/(?:^|\s)- ([^"]{1,1500}?): "([^"]+)"/g)) delivered.push({ where: `prompt ${seg}`, ...both(m[2]) });
        for (const m of body.matchAll(/'s line[^:{]{0,400}:\s*\{([^}]+)\}/g)) delivered.push({ where: `prompt ${seg}`, ...both(m[1]) });
      }
    });
  } else report.notInScript.push({ where: 'output', text: `thiếu ${finalTxt}` });
  const overlay = join(ROOT, `production-${FILM}`, 'video-full', 'voice-overlay.json');
  if (existsSync(overlay)) {
    for (const r of JSON.parse(readFileSync(overlay, 'utf8')).rows ?? []) if (r?.text) delivered.push({ where: `voice-overlay ${r.segmentId ?? r.order}`, ...both(r.text) });
  }
  for (const d of delivered) if (!original.some((o) => o.text === d.text || found(o.raw, d))) report.notInScript.push({ where: d.where, text: d.text });
  // 3) độ phủ: mỗi câu kịch bản được ghép đủ từ các mảnh đã giao (một câu dài có thể chia qua nhiều shot)
  // mảnh dài trước: một mảnh ngắn của câu khác ("No.", "Monday.") gỡ trước sẽ cắt ngang mảnh dài làm nó không còn khớp
  const pieces = [...delivered].sort((a, b) => b.raw.length - a.raw.length);
  for (const o of original) {
    if (pieces.some((p) => p.text === o.text)) continue;
    let rest = o.raw;
    for (const p of pieces) { const hit = found(rest, p); if (hit) rest = rest.replace(hit, () => ' '); }
    if (!letters(rest)) continue;
    const item = { scene: o.scene, who: o.who, text: o.text };
    if (o.locked) report.missing.push(item);
    else if (!report.review.some((r) => r.original === o.text)) report.review.push({ scene: o.scene, who: o.who, original: o.text, copy: null });
  }
}

report.ok = !report.changedInCopy.length && !report.notInScript.length && !report.missing.length;
console.log(JSON.stringify(report));
