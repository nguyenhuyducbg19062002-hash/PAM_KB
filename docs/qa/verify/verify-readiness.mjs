// Verifier (quy trình RPI bước 4): bảng "🔎 Kiểm trước khi render" của tab ④ Giao & Render trên app PAM đang chạy.
// Chỉ đọc giao diện; kịch bản "ảnh bị camcheck loại" chỉ làm trên BẢN SAO thư mục giao (đường dẫn phải chứa "verify").
// Dùng: node verify-readiness.mjs --project <tên dự án> --deliver <bản sao thư mục giao> --bad <mã ảnh> [--url http://localhost:8097] [--out <thư mục>]
import { chromium } from 'playwright';
import { mkdirSync, renameSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const url = arg('url', 'http://localhost:8097');
const project = arg('project');
const deliver = arg('deliver');
const bad = arg('bad');
const out = arg('out', join(dirname(fileURLToPath(import.meta.url)), '..', 'proof', new Date().toISOString().slice(0, 10)));
if (!project || !deliver || !bad) { console.error('thiếu --project / --deliver / --bad'); process.exit(1); }
if (!/verify/i.test(deliver)) { console.error('--deliver phải là bản sao (đường dẫn chứa "verify"), không chạy trên thư mục giao thật'); process.exit(1); }
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: 'msedge' });
const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, recordVideo: { dir: out, size: { width: 1400, height: 900 } } });
const page = await ctx.newPage();
const box = () => page.locator('.check-box');
const shot = async (name) => { await box().scrollIntoViewIfNeeded(); await page.waitForTimeout(800); await box().screenshot({ path: join(out, name) }); return (await box().innerText()).replace(/\s+/g, ' ').trim(); };
const result = {};
try {
  await page.goto(url);
  await page.getByText(project, { exact: true }).first().click();
  await page.getByRole('tab', { name: /Giao & Render/ }).click();
  await box().waitFor({ timeout: 15000 });
  result.before = await shot('1-truoc.png');

  const img = join(deliver, 'Ảnh tham chiếu');
  mkdirSync(join(img, '_loi'), { recursive: true });
  if (existsSync(join(img, bad + '.png'))) renameSync(join(img, bad + '.png'), join(img, '_loi', bad + '.png'));
  writeFileSync(join(img, '_loi', bad + '.ly-do.txt'), 'MIRRORED: verifier — ảnh lật trái/phải so với sơ đồ máy', 'utf8');
  await box().getByRole('button', { name: /Kiểm lại/ }).click();
  await page.waitForTimeout(1500);
  result.after = await shot('2-sau-khi-loai-anh.png');
  await box().locator('.pill.bad').first().hover();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(out, '3-ly-do.png') });
  result.tooltip = (await page.locator('.el-popper:visible').last().innerText().catch(() => '')).trim();
} finally {
  await ctx.close();
  await browser.close();
}
// kết luận: ảnh bị loại phải hiện ở nhóm ảnh sai kèm lý do, và số clip đủ ảnh phải giảm
const ready = (s) => Number((/Đủ ảnh:\s*(\d+)/.exec(s || '') || [])[1]);
const fails = [];
if (!result.after?.includes(bad)) fails.push('sau khi loại, mã ' + bad + ' không hiện trong bảng');
if (!(ready(result.after) < ready(result.before))) fails.push('số clip đủ ảnh không giảm (' + ready(result.before) + ' → ' + ready(result.after) + '): app có đang đọc đúng bản sao --deliver không?');
if (!result.tooltip?.includes('MIRRORED')) fails.push('không thấy lý do loại ảnh');
result.pass = fails.length === 0;
result.fails = fails;
writeFileSync(join(out, 'ket-qua.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
if (!result.pass) process.exit(1);
