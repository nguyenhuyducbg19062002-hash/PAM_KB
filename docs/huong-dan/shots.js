// Screenshots for the Script Studio 2 user guide.
// Runs against an isolated instance (own studio.home in temp, port 18096) — never the installed app.
// The "TEARS" project shows a running Omni job: its /omni, /progress, /jobs responses are snapshots (mock/), no Claude is started.
const fs = require('fs'), path = require('path');
const [base, mockDir, out, pw] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const { chromium } = require(pw);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rd = (f) => fs.readFileSync(path.join(mockDir, f), 'utf8').replaceAll('ide-25', 'tears').replaceAll('IDE 25', "TEARS CAN'T BUY BACK LOVE")
  .replaceAll('D:\\\\Dev\\\\app test\\\\Script-Studio-2', 'C:\\\\Users\\\\ban\\\\AppData\\\\Local\\\\Programs\\\\Script-Studio-2')
  .replaceAll('D:/Dev/app test/Script-Studio-2', 'C:/Users/ban/AppData/Local/Programs/Script-Studio-2');

(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1.5 });
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  // ---- mocks for the running project
  const job = JSON.parse(rd('job.json'));
  await page.route('**/api/jobs/20a13629*', (r) => r.fulfill({ json: job }));
  await page.route('**/api/projects/tears/omni', (r) => r.fulfill({ body: rd('projects_ide-25_omni.json'), contentType: 'application/json' }));
  await page.route('**/api/projects/tears/progress', (r) => r.fulfill({ body: rd('projects_ide-25_progress.json'), contentType: 'application/json' }));
  await page.route('**/api/projects/tears', (r) => r.request().method() === 'GET'
    ? r.fulfill({ body: rd('projects_ide-25.json'), contentType: 'application/json' }) : r.continue());
  await page.route('**/api/projects', async (r) => {
    if (r.request().method() !== 'GET') return r.continue();
    const res = await r.fetch(); const list = await res.json();
    const run = JSON.parse(rd('projects.json')).find((x) => x.project.id === 'tears');
    for (const x of list) if (x.project.id === 'tears' && run) { x.running = run.running; x.cost = run.cost; }
    r.fulfill({ json: list });
  });
  const HOME = JSON.stringify(path.resolve(mockDir, '..', 'home')).slice(1, -1);
  await page.route('**/api/settings', async (r) => {
    if (r.request().method() !== 'GET') return r.fallback();
    const t = await (await r.fetch()).text();
    r.fulfill({ body: t.replaceAll(HOME, 'C:\\\\Users\\\\ban\\\\AppData\\\\Local\\\\Programs\\\\Script-Studio-2')
      .replaceAll('C:\\\\Users\\\\admin\\\\AppData\\\\Roaming\\\\npm\\\\node_modules\\\\@anthropic-ai\\\\claude-code\\\\bin\\\\claude.exe', 'C:\\\\Users\\\\ban\\\\.local\\\\bin\\\\claude.exe'), contentType: 'application/json' });
  });
  // never let anything start work by accident
  await page.route(/\/api\/projects\/[^/]+\/(omni|writer\/run|writer\/fix|bridge|idea\/.*|episodes\/suggest|input\/import-folder|progress\/next)$/, (r) =>
    r.request().method() === 'POST' ? r.fulfill({ status: 403, json: { error: 'blocked in guide' } }) : r.fallback());

  const shot = async (name, el, opts = {}) => {
    const o = { path: path.join(out, name + '.jpg'), type: 'jpeg', quality: 82, ...opts };
    if (el) await (await page.waitForSelector(el, { timeout: 5000 })).screenshot(o); else await page.screenshot(o);
    console.log('shot', name);
  };
  const step = async (name, fn) => { try { await fn(); } catch (e) { console.log('FAIL', name, e.message.split('\n')[0]); } };
  const openProject = async (name) => { await page.click(`.pitem:has-text("${name}")`); await wait(1800); };
  const tab = async (label) => { await page.click(`.el-tabs__item:has-text("${label}")`); await wait(1500); };
  const closeDialogs = async () => { await page.keyboard.press('Escape'); await wait(500); };

  await page.goto(base); await wait(2500);
  await step('overview', () => shot('01-overview'));
  await step('new', async () => {
    await page.click('button:has-text("Dự án mới")'); await wait(600);
    await page.fill('.el-dialog input', 'Bí Mật Tiệm Bánh'); await wait(300);
    await shot('02-new-project', '.el-dialog:visible'); await closeDialogs();
  });
  await step('settings', async () => {
    await page.setViewportSize({ width: 1440, height: 2300 });
    await page.click('button:has-text("Cài đặt")'); await wait(1500);
    await shot('03-settings', '.el-dialog:visible');
    await page.setViewportSize({ width: 1440, height: 960 });
    await closeDialogs();
  });
  await step('rules', async () => {
    await page.click('.side-foot button:has-text("Quy chuẩn")'); await wait(1200);
    await page.click('.el-dialog:visible .pitem >> nth=0').catch(() => {}); await wait(500);
    await shot('04-rules', '.el-dialog:visible'); await closeDialogs();
  });

  // ---- Kịch bản có sẵn: project mới chưa nhập
  await step('script-empty', async () => {
    await openProject('Hợp Đồng Mùa Đông'); await shot('05-script-empty');
    await page.click('button:has-text("Quy chuẩn (")'); await wait(700);
    await shot('06-project-rules', '.el-popover:visible'); await page.mouse.click(1400, 900); await wait(400);
  });
  await step('script-scan', async () => {
    const inp = await page.$('input[placeholder*="dán đường dẫn"]');
    await inp.fill('D:\\Phim-mau\\IDEA 30\\KICH-BAN-GOP.md'); await inp.press('Enter'); await wait(2500);
    await shot('07-script-scanned', '.card >> nth=0');
  });

  // ---- The Receipt: đầu vào, Omni xong, giao 6 file, bảng render
  await step('receipt-input', async () => {
    await openProject('THE RECEIPT'); await tab('② Kịch bản có sẵn');
    await page.click('.el-tabs__item:has-text("Nhân vật (characters.md)")'); await wait(600);
    await page.click('button:has-text("Kiểm bằng bộ đọc")'); await page.waitForSelector('.ok-box, .warn-box >> text=/Bộ đọc/', { timeout: 120000 }).catch(() => {}); await wait(1500);
    await page.$eval('.card >> nth=1', (e) => e.scrollIntoView({ block: 'start' })).catch(() => {});
    await shot('08-input-characters', '.card >> nth=1');
  });
  await step('receipt-omni', async () => {
    await tab('③ Prompt Omni'); await wait(1500);
    await page.evaluate(() => window.scrollTo(0, 0)); await shot('09-omni-done');
  });
  await step('receipt-render', async () => {
    await tab('④ Giao & Render'); await wait(1500);
    await shot('10-render-top');
    await page.evaluate(() => document.querySelector('.main').scrollTo(0, 99999)); await page.evaluate(() => window.scrollTo(0, 99999)); await wait(500);
    await shot('11-render-table');
  });
  await step('receipt-release', async () => { await page.evaluate(() => window.scrollTo(0, 0)); await tab('📣 Phát hành'); await shot('12-release'); });

  // ---- TEARS: đang chạy Omni, Claude hỏi
  await step('tears', async () => {
    await openProject('TEARS'); await wait(1500);
    await shot('13-running-top');
    await shot('13b-progress', '.pbar');
    const q = await page.$('text=Claude cần bạn quyết định');
    if (q) { await q.scrollIntoViewIfNeeded(); await wait(500); await shot('14-question', '.card:has-text("Claude cần bạn quyết định")'); }
    await page.$eval('.log', (e) => e.scrollIntoView({ block: 'center' })).catch(() => {}); await wait(500);
    await shot('15-joblog', '.card:has(.log)');
    await page.click('.el-tabs__item:has-text("Thống kê bước")').catch(() => {}); await wait(600);
    await shot('16-stage-stats', '.card:has(.el-tabs__item:has-text("Thống kê bước"))').catch(() => {});
    await page.evaluate(() => window.scrollTo(0, 0)); await tab('💰 Chi phí'); await shot('17-cost');
  });

  // ---- Mayfair: Trọn gói, Writer đã có QC-REPORT
  await step('writer', async () => {
    await openProject('Mayfair'); await page.evaluate(() => window.scrollTo(0, 0)); await wait(1500);
    await shot('18-writer-top');
    const ap = await page.$('.approve-box'); if (ap) { await ap.scrollIntoViewIfNeeded(); await wait(400); await shot('19-approve', '.approve-box'); }
    const rt = await page.$('.card:has-text("Ước tính thời lượng")'); if (rt) { await rt.scrollIntoViewIfNeeded(); await wait(400); await shot('20-runtime', '.card:has-text("Ước tính thời lượng")'); }
    const qc = await page.$('.card:has(.el-tabs__item:has-text("QC-REPORT"))'); if (qc) { await qc.scrollIntoViewIfNeeded(); await wait(400); await shot('21-qc-report', '.card:has(.el-tabs__item:has-text("QC-REPORT"))'); }
  });

  // ---- Trọn gói mới: IDEA + mục tiêu sản xuất
  await step('writer-new', async () => {
    await page.click('button:has-text("Dự án mới")'); await wait(600);
    await page.fill('.el-dialog input', 'Bí Mật Tiệm Bánh'); await page.click('.el-dialog .el-button--primary:has-text("Tạo")'); await wait(2500);
    await page.click('button:has-text("Tính")'); await wait(1200);
    await page.fill('textarea[placeholder*="Dán toàn bộ IDEA"]', 'Tên phim: Bí Mật Tiệm Bánh\nThời lượng: khoảng 30 phút\nNhân vật: Nora (29, kế toán tiệm bánh nhà chồng), Diane (56, mẹ chồng, chủ tiệm), Ryan (31, chồng)\nLời hứa cảm xúc: người bị vu oan lật ngược thế cờ bằng chính tờ hóa đơn\nKhoảnh khắc bắt buộc: Diane đổ túi xách của Nora ra quầy trước mặt khách\nKết quả: Diane mất tiệm, Ryan chọn đứng về phía vợ\nCẤM: bạo lực thể xác, cảnh nóng');
    await wait(400); await shot('22-writer-new');
    await page.click('.idea-tab-btn:has-text("AI gợi ý")'); await wait(500); await shot('23-idea-ai', '.card >> nth=1');
  });
  await browser.close();
  process.exit(0);
})();
